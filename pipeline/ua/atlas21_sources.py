"""Read-only source workbook access with row/column provenance."""
from pathlib import Path
import io
import re
import zipfile
import openpyxl


def number(value):
    if value is None:
        return None
    text = str(value).strip().replace(",", "").replace("%", "")
    if text in {"", "-", "–", "—", "N/A", "해당없음"}:
        return None
    try:
        result = float(text)
        return result if result == result else None
    except ValueError:
        return None


def workbook(path):
    try:
        return openpyxl.load_workbook(path, read_only=True, data_only=True)
    except zipfile.BadZipFile:
        # Only damaged document metadata is omitted; worksheet bytes are preserved.
        target = io.BytesIO()
        with zipfile.ZipFile(path) as source, zipfile.ZipFile(target, "w") as output:
            for name in source.namelist():
                if name != "docProps/core.xml":
                    output.writestr(name, source.read(name))
        target.seek(0)
        return openpyxl.load_workbook(target, read_only=True, data_only=True)


def rows(path):
    book = workbook(path)
    try:
        sheet = book.worksheets[0]
        sheet.reset_dimensions()
        iterator = sheet.iter_rows(values_only=True)
        header = [str(value).strip() if value is not None else "" for value in next(iterator)]
        for row_number, row in enumerate(iterator, 2):
            if row and row[0] is not None:
                yield row_number, dict(zip(header, row))
    finally:
        book.close()


def registered_students(root):
    path = Path(root) / "data/raw/academyinfo_trend/019_students.xlsx"
    result = {}
    for row_number, row in rows(path):
        code, year = str(row["학교코드"]), int(row["공시연도"])
        result[(code, year)] = {
            "registered_in": number(row.get("재적학생(정원내)")),
            "registered_out": number(row.get("재적학생(정원외)")),
            "students_in": number(row.get("재학생(정원내)")),
            "students_out": number(row.get("재학생(정원외)")),
            "name": row.get("학교명"), "kind": row.get("학교종류"), "campus": row.get("본분교명"),
            "rep": str(row.get("대표학교코드")), "status_as_downloaded": row.get("학교상태"),
            "region_as_downloaded": row.get("지역명"), "source_row": row_number,
            "file": str(path.relative_to(root)), "disclosure_year": year,
        }
    return result


def raw_foreign(root):
    path = Path(root) / "data/raw/academyinfo_trend/021_foreign.xlsx"
    result = {}
    for row_number, row in rows(path):
        code, year = str(row["학교코드"]), int(row["공시연도"])
        result[(code, year)] = {
            "degree": number(row.get("학위과정(대학) 소계")),
            "joint_program": number(row.get("교육과정공동운영생")),
            "training": number(row.get("연수과정 소계")), "total": number(row.get("외국인 유학생 계")),
            "source_row": row_number, "file": str(path.relative_to(root)), "name": row.get("학교명"),
        }
    return result


def performance_year(value):
    match = re.search(r"(?:19|20)\d{2}", str(value or ""))
    return int(match.group()) if match else None
