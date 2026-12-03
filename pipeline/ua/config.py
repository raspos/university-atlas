"""경로·출처 설정. 대용량 원자료는 OneDrive 밖(~/.university-atlas/raw)에 둔다."""
from pathlib import Path
import os

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
RAW_SMALL = DATA / "raw"                      # 작은 원자료(git 제외, manifest 로 기록)
RAW_BIG = Path(os.environ.get("UA_RAW_BIG", Path.home() / ".university-atlas" / "raw"))
CLEAN = DATA / "clean"
QUARANTINE = DATA / "quarantine"
RELEASE = ROOT / "web" / "public" / "data"   # 배포 데이터(검증 통과분만)
CONSENT = ROOT / "consent"
DOCS = ROOT / "docs"
UA = "university-atlas-pipeline/0.1 (data journalism research; low-rate)"

# 수집일 기준. 갱신 때 바꾼다.
COLLECTED_AT = os.environ.get("UA_SNAPSHOT_DATE", "2026-12-03")

LEIDEN_EDITIONS = {
    # 판: (Zenodo record, 파일명)  — 모두 CC BY 4.0 (Zenodo 메타데이터로 확인)
    2026: ("23597012", "CWTS Leiden Ranking Traditional Edition 2026.xlsx"),
    2025: ("17473109", "CWTS Leiden Ranking Traditional Edition 2025.xlsx"),
    2024: ("12606083", "CWTS Leiden Ranking 2024.xlsx"),
    2023: ("8027120", "CWTS Leiden Ranking 2023.xlsx"),
    2022: ("6652118", "CWTS Leiden Ranking 2022.xlsx"),
    2021: ("4889279", "CWTS Leiden Ranking 2021.xlsx"),
    2020: ("4745545", "CWTS Leiden Ranking 2020.xlsx"),
    2019: ("3339177", "CWTS Leiden Ranking 2019.xlsx"),
}
ROR_RECORD = ("24378467", "v2.16-2026-11-19-ror-data.zip")

ACADEMYINFO_YEARS = [2024, 2025, 2026]          # 화면에서 제공하는 공시연도
ACADEMYINFO_DIVS = {"02": "대학", "01": "전문대학"}
