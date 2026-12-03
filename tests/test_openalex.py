import io
import json
import threading
import urllib.error
from concurrent.futures import ThreadPoolExecutor

import pytest

from ua import fetch_openalex as oa


class Response(io.BytesIO):
    def __init__(self, count):
        super().__init__(json.dumps({"meta": {"count": count}}).encode())


def test_budget_stop_saves_partial_and_resume_skips_zero(tmp_path, monkeypatch):
    calls = []

    def fetch(request, **kwargs):
        calls.append(request.full_url)
        if len(calls) == 1:
            return Response(0)
        raise urllib.error.HTTPError(request.full_url, 429, "Too Many Requests", {},
                                     io.BytesIO(b'{"reason":"daily_budget"}'))

    monkeypatch.setattr(oa.urllib.request, "urlopen", fetch)
    monkeypatch.setattr(oa.OpenAlexClient, "_wait_turn", lambda self: None)
    out = tmp_path / "kr_counts.json"
    first = oa.collect(["https://ror.org/example"], out, oa.OpenAlexClient(), workers=1)
    assert first["status"] == "incomplete"
    assert first["new_requests"] == 1
    assert len(calls) == 2  # 일일 한도는 재시도하지 않는다.
    saved = json.loads(out.read_text(encoding="utf-8"))
    assert saved["https://ror.org/example"] == {"2021-2024|all": 0}
    calls.clear()

    def resumed(request, **kwargs):
        calls.append(request.full_url)
        return Response(10)

    monkeypatch.setattr(oa.urllib.request, "urlopen", resumed)
    second = oa.collect(["https://ror.org/example"], out, oa.OpenAlexClient(), workers=1)
    assert second["status"] == "complete"
    assert second["new_requests"] == len(oa.WINDOWS) * len(oa.KINDS) - 1
    assert json.loads(out.read_text(encoding="utf-8"))["https://ror.org/example"]["2021-2024|all"] == 0
    assert not out.with_name(out.name + ".tmp").exists()


def test_latest_window_is_completed_for_all_institutions_first(tmp_path):
    class Client:
        stop = threading.Event()

        def __init__(self):
            self.calls = []

        def count(self, ror, y0, y1, extra):
            self.calls.append((ror, y0))
            return 3

    client = Client()
    result = oa.collect(["one", "two"], tmp_path / "counts.json", client, workers=1)
    assert result["current_complete"] == result["all_windows_complete"] == 2
    assert all(year == 2021 for ror, year in client.calls[:6])
    assert {ror for ror, year in client.calls[:6]} == {"one", "two"}


def test_api_key_is_only_sent_in_authorization_header(monkeypatch):
    requests = []

    def fetch(request, **kwargs):
        requests.append(request)
        return Response(17)

    monkeypatch.setattr(oa.urllib.request, "urlopen", fetch)
    assert oa.OpenAlexClient("test-secret").count("https://ror.org/test", 2021, 2024, "") == 17
    assert requests[0].get_header("Authorization") == "Bearer test-secret"
    assert "test-secret" not in requests[0].full_url


def test_shared_pacing_across_workers(monkeypatch):
    now = [0.0]
    starts = []
    monkeypatch.setattr(oa.time, "monotonic", lambda: now[0])
    monkeypatch.setattr(oa.time, "sleep", lambda delay: now.__setitem__(0, now[0] + delay))
    client = oa.OpenAlexClient()

    def request(_):
        return client._wait_turn()

    with ThreadPoolExecutor(max_workers=4) as pool:
        starts = sorted(pool.map(request, range(8)))
    assert all(b - a >= 0.25 for a, b in zip(starts, starts[1:]))


@pytest.mark.parametrize("status", [400, 403])
def test_permission_and_invalid_requests_are_not_retried(monkeypatch, status):
    calls = []

    def fetch(request, **kwargs):
        calls.append(request)
        raise urllib.error.HTTPError(request.full_url, status, "Denied", {}, io.BytesIO(b'{}'))

    monkeypatch.setattr(oa.urllib.request, "urlopen", fetch)
    with pytest.raises(oa.CollectionStopped, match=f"HTTP {status}"):
        oa.OpenAlexClient().count("https://ror.org/test", 2021, 2024, "")
    assert len(calls) == 1


@pytest.mark.parametrize("partial", [{"all": 100}, {"all": 100, "top10": 10}])
def test_partial_citation_counts_remain_missing(partial):
    from ua.citations import citation_indicators

    row = citation_indicators({f"2021-2024|{k}": v for k, v in partial.items()}, '2021-2024')
    assert row["oa_pptop10"] is None
    assert row["oa_pptop1"] is None
    assert row["oa_works"] == 100


def test_complete_citation_zero_is_a_measured_zero():
    from ua.citations import citation_indicators

    row = citation_indicators({"2021-2024|all": 100, "2021-2024|top10": 0,
                               "2021-2024|top1": 0}, '2021-2024')
    assert row["oa_pptop10"] == row["oa_pptop1"] == 0
