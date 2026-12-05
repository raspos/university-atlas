from pathlib import Path
from copy import deepcopy
import json
import pytest
from ua.audit_core import Audit
from ua.atlas21_review_audit import audit_source_review, ministry_unit_keys

ROOT=Path(__file__).resolve().parents[1]
def load(p):return json.loads((ROOT/p).read_text(encoding='utf-8'))

def test_2025_roster_keeps_legal_branches_and_removes_retired_codes():
    roster=load('data/manual/atlas_roster_2025.json')
    assert roster['reference_date']=='2025-04-01'
    assert len(roster['records'])==roster['n']==189
    assert sum(r['unit_kind']=='branch' for r in roster['records'])==5
    assert len({(r['kedi_code'],r['unit_kind']) for r in roster['records']})==189
    actual={r['unit'] for r in roster['records']}
    assert {'0000001','0003193'}<=actual
    assert not actual.intersection(r['unit'] for r in roster['removed_from_legacy'])
    assert len(roster['removed_from_legacy'])==6

def test_ministry_units_merge_main_campuses_but_keep_branches_and_name_changes():
    row={'연도':'2025','학교종류':'대학교','학교상태':'기존','KEDI학교코드':'A','본분교':'본교(제1캠퍼스)'}
    records=[row,{**row,'본분교':'본교(제2캠퍼스)'},{**row,'본분교':'분교(제1캠퍼스)'},
             {**row,'KEDI학교코드':'B','학교상태':'학교명변경'},{**row,'KEDI학교코드':'C','학교상태':'폐교'},
             {**row,'KEDI학교코드':'D','학교종류':'전문대학'}]
    assert ministry_unit_keys(records)=={('A','main'),('A','branch'),('B','main')}

def test_verified_weights_do_not_invent_splits_or_substitute_total_size_for_pcp():
    mapping=load('data/manual/atlas_agencies_verified_20261205.json')
    assert sum(len(a['items']) for a in mapping['agencies'].values())==81
    assert mapping['agencies']['arwu']['items'][-1][1]=='composite_per_capita'
    hk=mapping['agencies']['hankyung']['items']
    assert not any(i[2] in [3.5,1.5] for i in hk)
    assert sum(i[2] for i in hk if i[1]=='industry')==10
    assert sum(i[2] for i in hk if i[1]=='outcomes')==5
    assert any(i[2]==0 for i in mapping['agencies']['the']['items'])

def test_population_change_is_separate_from_preserved_baseline():
    review=load('web/public/data/atlas21/source_review.json')
    assert review['official_model_changed'] is False
    assert tuple(review['population'][k] for k in ['candidates','evaluated','excluded','common_with_published'])==(189,154,35,153)
    assert review['changed_raw_inputs']==[]
    assert review['population']['newly_evaluated']==['0000001']
    assert review['strict_candidate']['n']==151
    assert review['candidate17']['n']==154
    assert review['candidate17']['removed_indicators']==['growth5']
    assert all('growth5' not in r['missing'] or r['unit']!='0000001' for r in review['population']['exclusions'])
    youngsan=next(r for r in review['population']['exclusions'] if r['unit']=='0003193')
    assert youngsan['missing'] and youngsan['reason']=='missing_core'

def test_followup_scores_are_reproduced_by_the_original_transform():
    audit=Audit('source-review')
    audit_source_review(audit,load('web/public/data/atlas21/source_review.json'),load('web/public/data/atlas/ranking.json'))
    audit.require_pass()

def test_followup_rank_corruption_stops_release():
    review=deepcopy(load('web/public/data/atlas21/source_review.json'))
    review['rows'][0]['model_ranks']['constrained']+=1
    audit=Audit('source-review')
    audit_source_review(audit,review,load('web/public/data/atlas/ranking.json'))
    with pytest.raises(RuntimeError):audit.require_pass()
