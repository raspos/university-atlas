"""OpenAlex(CC0) 논문·피인용 집계. 완료한 요청마다 저장하고 한도에서 중단한다.

선택적 OPENALEX_API_KEY는 Authorization 헤더로만 전송한다.
전체 스레드가 요청 간격 0.25초를 공유하며, 최신 논문 기간부터 수집한다.
"""
import json
import os
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

from . import config
from .common import read_json

WINDOWS = {"2021-2024": (2021, 2024), "2020-2023": (2020, 2023), "2018-2021": (2018, 2021), "2016-2019": (2016, 2019), "2011-2014": (2011, 2014)}
KINDS = {"all": "", "top10": ",citation_normalized_percentile.is_in_top_10_percent:true",
         "top1": ",citation_normalized_percentile.is_in_top_1_percent:true"}


class CollectionStopped(Exception):
    """서비스 제한이나 재시도 실패. 원문 URL·비밀값은 메시지에 넣지 않는다."""


class OpenAlexClient:
    def __init__(self, api_key=None):
        self.api_key = api_key
        self.stop = threading.Event()
        self._pace = threading.Lock()
        self._last_start = None

    def _wait_turn(self):
        with self._pace:
            if self.stop.is_set():
                raise CollectionStopped("stopped")
            if self._last_start is not None:
                delay = 0.25 - (time.monotonic() - self._last_start)
                if delay > 0:
                    time.sleep(delay)
            if self.stop.is_set():
                raise CollectionStopped("stopped")
            self._last_start = time.monotonic()
            return self._last_start

    def count(self, ror, y0, y1, extra):
        flt = f"institutions.ror:{ror},publication_year:{y0}-{y1},type:article|review{extra}"
        url = "https://api.openalex.org/works?per_page=1&select=id&filter=" + urllib.parse.quote(flt, safe=":,|")
        headers = {"User-Agent": config.UA}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        req = urllib.request.Request(url, headers=headers)
        for attempt in range(4):
            self._wait_turn()
            try:
                with urllib.request.urlopen(req, timeout=30) as response:
                    value = json.load(response)["meta"]["count"]
                if not isinstance(value, int) or isinstance(value, bool) or value < 0:
                    raise CollectionStopped("invalid_count")
                return value
            except urllib.error.HTTPError as error:
                try:
                    body = json.loads(error.read())
                except (ValueError, UnicodeDecodeError):
                    body = {}
                if not isinstance(body, dict):
                    body = {}
                reason = str(body.get("reason", ""))
                message = str(body.get("message", "")).lower()
                if error.code == 429 and (reason == "daily_budget" or "daily budget" in message or "daily limit" in message or error.headers.get("X-RateLimit-Remaining") == "0"):
                    self.stop.set()
                    raise CollectionStopped("daily_budget: 한국시간 09:00 초기화 후 재개") from None
                if error.code not in (429, 500, 502, 503, 504):
                    self.stop.set()
                    raise CollectionStopped(f"HTTP {error.code}: 요청·권한 확인 필요") from None
                try:
                    delay = max(2 ** attempt, float(error.headers.get("Retry-After", 0)))
                except (TypeError, ValueError):
                    delay = 2 ** attempt
                if delay > 30 or attempt == 3:
                    self.stop.set()
                    raise CollectionStopped(f"HTTP {error.code}: 다음 실행에서 재개") from None
            except (urllib.error.URLError, TimeoutError):
                if attempt == 3:
                    self.stop.set()
                    raise CollectionStopped("network_error: 다음 실행에서 재개") from None
                delay = 2 ** attempt
            except (ValueError, KeyError, TypeError):
                self.stop.set()
                raise CollectionStopped("invalid_response: 응답 형식 확인 필요") from None
            if self.stop.wait(delay):
                raise CollectionStopped("stopped")


def save_atomic(path, data):
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    os.replace(temporary, path)


def collect(rors, out_p, client=None, workers=4):
    client = client or OpenAlexClient(os.environ.get("OPENALEX_API_KEY"))
    out_p.parent.mkdir(parents=True, exist_ok=True)
    got = read_json(out_p) if out_p.exists() else {}
    lock = threading.Lock()
    new_requests = 0
    failures = []

    # 기간을 바깥에서 순회해 모든 대학의 최신 기간부터 확보한다.
    for window, (y0, y1) in WINDOWS.items():
        def work(ror):
            nonlocal new_requests
            for kind, extra in KINDS.items():
                key = f"{window}|{kind}"
                if client.stop.is_set():
                    return
                if key in got.get(ror, {}):
                    continue
                try:
                    value = client.count(ror, y0, y1, extra)
                except CollectionStopped as error:
                    with lock:
                        if str(error) != "stopped":
                            failures.append(str(error))
                    client.stop.set()
                    return
                with lock:
                    got.setdefault(ror, {})[key] = value
                    save_atomic(out_p, got)
                    new_requests += 1

        with ThreadPoolExecutor(max_workers=workers) as executor:
            list(executor.map(work, rors))
        if client.stop.is_set():
            break

    expected = [f"{window}|{kind}" for window in WINDOWS for kind in KINDS]
    complete = sum(all(key in got.get(ror, {}) for key in expected) for ror in rors)
    current = sum(all(f"2021-2024|{kind}" in got.get(ror, {}) for kind in KINDS) for ror in rors)
    meta = {"collected_at": datetime.now(timezone.utc).isoformat(), "windows": WINDOWS,
            "kinds": list(KINDS), "source": "https://api.openalex.org/works (CC0)",
            "institutions": len(got), "target_institutions": len(rors),
            "current_complete": current, "all_windows_complete": complete,
            "new_requests": new_requests, "status": "complete" if complete == len(rors) else "incomplete",
            "stop_reasons": sorted(set(failures))}
    save_atomic(out_p.with_name("meta.json"), meta)
    return meta


def main():
    links = read_json(config.CLEAN / "links.json")
    rors = sorted({v["ror"] for v in links.values() if v["source"] == "academyinfo" and v["ror"]})
    meta = collect(rors, config.RAW_SMALL / "openalex" / "kr_counts.json")
    print(json.dumps(meta, ensure_ascii=False))
    return 0 if meta["status"] == "complete" else 2


if __name__ == "__main__":
    raise SystemExit(main())
