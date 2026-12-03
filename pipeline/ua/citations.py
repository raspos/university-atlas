"""OpenAlex 집계의 결측을 보존하는 피인용 지표 계산(표준 라이브러리만 사용)."""


def citation_indicators(record, window):
    n_all = record.get(f"{window}|all")
    n_top10 = record.get(f"{window}|top10")
    n_top1 = record.get(f"{window}|top1")
    complete = n_all is not None and n_all >= 50 and n_top10 is not None and n_top1 is not None
    return {
        "oa_pptop10": 100 * n_top10 / n_all if complete else None,
        "oa_pptop1": 100 * n_top1 / n_all if complete else None,
        "oa_works": n_all,
    }
