"""Evidence-bearing input view, independent of atlas_index.py aggregation."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import math

YEARS = [2025, 2024, 2022, 2020, 2015]
WINDOWS = {year: f"{year-4}-{year-1}" for year in YEARS}
MONEY_UNIT_CUTOFF = {"tuition": 2020, "edu_spend": 2019, "edu_spend_total": 2019,
                     "scholarship": 2019, "scholarship_total": 2019}


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


class Dataset:
    def __init__(self, root, *, legacy_money=False):
        self.root = Path(root)
        self.schools = {row["code"]: row for row in read(self.root / "data/clean/academyinfo_schools.json")}
        self.links = read(self.root / "data/clean/links.json")
        self.keymap = read(self.root / "data/keymap.json")
        self.rors = {row["ror"]: row for row in read(self.root / "data/clean/ror.json")}
        self.ror_of = {row["src_id"]: row["ror"] for row in self.links.values()
                       if row["source"] == "academyinfo" and row.get("ror")}
        self.observations = read(self.root / "data/clean/academyinfo_values.json")
        self.oa = read(self.root / "data/raw/openalex/kr_counts.json")
        self.indicator_keys = [item["key"] for item in read(self.root / "web/public/data/atlas/model.json")["indicators"]]
        self.panel = defaultdict(dict)
        self.provenance = {}
        self.conflicts = []
        self.money_policy_differences = []
        groups = defaultdict(list)
        file_lags = defaultdict(Counter)
        for row in self.observations:
            if row["value"] is not None:
                groups[(row["code"], row["year"], row["key"])].append(row)
                if row.get("base_year") is not None:
                    file_lags[row["file"]][row["year"] - int(row["base_year"])] += 1
        typical_lag = {file: counter.most_common(1)[0][0] for file, counter in file_lags.items()}
        for (code, year, key), rows in groups.items():
            choices = [row for row in rows if row.get("base_year") is None or
                       year - int(row["base_year"]) == typical_lag.get(row["file"])]
            if not choices:
                choices = rows
            if len({row["value"] for row in choices}) > 1:
                self.conflicts.append({"code": code, "year": year, "key": key, "observations": choices})
            row = choices[-1]
            value = row["value"]
            if key in MONEY_UNIT_CUTOFF:
                explicit = value * (1000 if year < MONEY_UNIT_CUTOFF[key] else 1)
                threshold = 1e9 if "total" in key else 1e5
                legacy = value * (1000 if value < threshold else 1)
                if explicit != legacy:
                    self.money_policy_differences.append({"code": code, "year": year, "key": key,
                                                         "source": value, "year_rule": explicit, "legacy_rule": legacy})
                value = legacy if legacy_money else explicit
            self.panel[(code, year)][key] = value
            self.provenance[(code, year, key)] = {"file": row["file"], "column": row["col"],
                                                 "disclosure_year": year, "performance_year": row.get("base_year"),
                                                 "raw": row.get("raw"), "unit": row["unit"]}
        self.members = defaultdict(list)
        for code, school in self.schools.items():
            if school.get("kind") != "대학교" or school.get("status") != "기존":
                continue
            campus = school.get("campus", "")
            unit = school.get("rep") if "캠퍼스" in campus and self.schools.get(school.get("rep"), {}).get("campus") == "본교" else code
            self.members[unit].append(code)

    def sum_field(self, members, year, key):
        values = [self.panel[(code, year)].get(key) for code in members]
        present = [value for value in values if value is not None]
        return math.fsum(present) if present else None

    def weighted_field(self, members, year, key, denominator):
        pairs = []
        for code in members:
            row = self.panel[(code, year)]
            weight = sum(row.get(k) or 0 for k in denominator)
            if row.get(key) is not None and weight > 0:
                pairs.append((row[key], weight))
        return math.fsum(value * weight for value, weight in pairs) / math.fsum(weight for _, weight in pairs) if pairs else None

    def unit_values(self, unit, year):
        members = self.members[unit]
        if not any(self.panel.get((code, year)) for code in members):
            return None
        total = lambda key: self.sum_field(members, year, key)
        ratio = lambda a, b: 100 * a / b if a is not None and b else None
        students_in, students_out = total("students_in"), total("students_out")
        students = students_in + (students_out or 0) if students_in is not None else None
        faculty, paper_faculty = total("faculty"), total("faculty_papers")
        per = lambda key, denom: total(key) / denom if total(key) is not None and denom else None
        out = {"students": students_in, "students_total": students, "faculty": faculty,
               "paper_faculty": paper_faculty, "intake": total("intake"), "tuition": self.weighted_field(members, year, "tuition", ["students_in"]),
               "papers_sci": total("papers_sci"), "research_ext": total("research_ext"), "med_quota": total("med_quota"),
               "sci_pf": per("papers_sci", paper_faculty),
               "dom_pf": self.weighted_field(members, year, "papers_dom_pf", ["faculty_papers"]),
               "res_ext_pf": per("research_ext", faculty), "res_int_pf": per("research_int", faculty),
               "foreign": total("foreign"), "foreign_degree": total("foreign_degree"),
               "foreign_ratio": ratio(total("foreign"), students), "foreign_degree_ratio": ratio(total("foreign_degree"), students),
               "advance_rate": ratio(total("advance_n"), total("advance_grads")),
               "fill_rate": ratio(total("entrants"), total("recruit")),
               "dropout": ratio(total("dropouts"), total("registered"))}
        for key in ["edu_spend", "scholarship", "dorm", "building_ratio"]:
            out[key] = self.weighted_field(members, year, key, ["students_in", "students_out"])
        for key in ["faculty_ratio", "enrolled_fill"]:
            out[key] = self.weighted_field(members, year, key, ["students_in"])
        out["employment"] = self.weighted_field(members, year, "employment", ["graduates"])
        past_students = self.sum_field(members, year - 5, "students_in")
        out["growth5"] = 100 * (students_in / past_students - 1) if students_in and past_students else None
        ror = self.ror_of.get(unit)
        window = WINDOWS.get(year)
        aggregate = self.oa.get(ror, {})
        counts = [aggregate.get(f"{window}|{key}") for key in ["all", "top10", "top1"]]
        valid = all(isinstance(value, (int, float)) and value >= 0 for value in counts)
        valid = valid and counts[0] >= 50 and counts[2] <= counts[1] <= counts[0]
        out["oa_works"] = counts[0]
        out["oa_pptop10"] = 100 * counts[1] / counts[0] if valid else None
        out["oa_pptop1"] = 100 * counts[2] / counts[0] if valid else None
        return out

    def population(self, year, keys, *, minimum_students=300):
        included, excluded = [], []
        for unit in self.members:
            values = self.unit_values(unit, year)
            missing = list(keys) if values is None else [key for key in keys if values.get(key) is None]
            reason = "no_observation" if values is None else "minimum_students" if not values.get("students") or values["students"] < minimum_students else "missing_core" if missing else None
            record = {"unit": unit, "name": self.schools[unit]["name"], "values": values,
                      "missing": missing, "reason": reason}
            (excluded if reason else included).append(record)
        return included, excluded

    def identity_inventory(self, coverage, ranking):
        by_unit = {row["unit"]: row for row in ranking["univ"]}
        source_ids = defaultdict(list)
        for key, link in self.links.items():
            if link.get("ror"):
                source_ids[link["ror"]].append({"source": link["source"], "source_id": link["src_id"], "basis": link.get("basis"), "name": link.get("name")})
        inventory = []
        for candidate in coverage["universities"]:
            unit = candidate["unit"]
            school = self.schools[unit]
            ror = self.ror_of.get(unit)
            entity = self.rors.get(ror, {})
            inventory.append({"unit": unit, "school_codes": self.members[unit], "ror": ror,
                              "ror_status": entity.get("status"), "ror_relationships": entity.get("rel", []),
                              "english_names": [name["v"] for name in entity.get("names", []) if name.get("lang") == "en"],
                              "name": school["name"], "names_by_year": school["names"], "campus": school.get("campus"),
                              "representative_code": school.get("rep"), "estab": school.get("estab"),
                              "region_current_source": school.get("region"), "source_identifiers": source_ids.get(ror, []),
                              "eid": self.keymap.get(f"academyinfo:{unit}"), "evaluated": candidate["evaluated"],
                              "exclusion_reason": candidate.get("reason"), "history_years": list(by_unit.get(unit, {}).get("history", {})),
                              "annual_missing": {str(year): self.population_record(unit, year) for year in YEARS}})
        return inventory

    def population_record(self, unit, year):
        keys = self.indicator_keys
        values = self.unit_values(unit, year)
        return {"observed": values is not None,
                "missing": keys if values is None else [key for key in keys if values.get(key) is None],
                "students": values.get("students") if values else None}
