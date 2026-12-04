import json
from pathlib import Path
import shutil
import numpy as np
import pytest
from ua.atlas_audit import audit_release
from ua.atlas21_math import competition_ranks, pca_details, entropy_details, weight_simulation
from ua.audit_core import Audit

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'web/public/data'

def test_independent_release_audit_has_no_core_failure():
    audit,_=audit_release(DATA)
    audit.require_pass()

@pytest.mark.parametrize('mutation',['score','rank','weight','raw'])
def test_audit_catches_a_corrupted_public_claim(tmp_path,mutation):
    shutil.copytree(DATA/'atlas',tmp_path/'atlas')
    file=tmp_path/'atlas'/('model.json' if mutation=='weight' else 'ranking.json')
    doc=json.loads(file.read_text(encoding='utf-8'))
    if mutation=='weight':doc['models']['consensus']['weights']['research']+=.05
    else:
        row=doc['univ'][0]
        if mutation=='score':row['model_scores']['consensus']+=1
        elif mutation=='rank':row['model_ranks']['consensus']+=1
        else:row['values']['employment']=1
    file.write_text(json.dumps(doc),encoding='utf-8')
    audit,_=audit_release(tmp_path)
    with pytest.raises(RuntimeError):audit.require_pass()

def test_competition_ties_use_full_precision_and_skip_positions():
    assert competition_ranks(np.array([.500000001,.5,.5,.499])).tolist()==[1,2,2,4]

def test_pca_uses_multiple_squared_eigenvectors_and_preserves_weight_sum():
    rng=np.random.default_rng(17)
    z=rng.normal(size=(300,5))
    z[:,1]=z[:,0]+rng.normal(size=300)*.1
    result=pca_details(z)
    assert len(result['retained'])>1
    assert np.isclose(sum(result['weights']),1)
    assert np.all(result['weights']>=0)
    assert not np.allclose(result['weights'],result['pc1_squared_weights'])

def test_entropy_weight_is_finite_with_zero_values():
    w,_=entropy_details(np.array([[0.,1.],[0.,2.],[0.,4.],[0.,8.]]))
    assert np.all(np.isfinite(w)) and np.isclose(w.sum(),1)

def test_dirichlet_seed_reproduces_ranks_without_outcome_rejection():
    d=np.random.default_rng(9).normal(size=(12,5))
    a=weight_simulation(d,np.full(5,.2),draws=100)
    b=weight_simulation(d,np.full(5,.2),draws=100)
    assert np.array_equal(a[1],b[1])
    assert np.allclose(a[0].sum(axis=1),1)

def test_major_methodology_has_not_replaced_published_scores():
    baseline=json.loads((ROOT/'data/manual/atlas_baseline_20261204.json').read_text(encoding='utf-8'))
    current=json.loads((DATA/'atlas/ranking.json').read_text(encoding='utf-8'))
    assert {u['unit']:(u['score'],u['rank']) for u in current['univ']}=={u['unit']:(u['score'],u['rank']) for u in baseline['universities']}
    assert 'objective' not in current['univ'][0]['model_ranks']

def test_all_beta_outputs_are_shipped_and_lineage_aware():
    for name in ['analysis','history','candidate','quality','missing_sensitivity','audit_summary','identity']:
        assert (DATA/'atlas21'/f'{name}.json').is_file(),name
    h=json.loads((DATA/'atlas21/history.json').read_text(encoding='utf-8'))
    assert set(h['models']['consensus'])=={'1','3','5','10'}
    assert all(not any(r['unit']=='0000021' for r in sample['rows']) for sample in h['models']['consensus'].values())
    assert h['previous']['consensus']['0000007']['reason']=='missing_core'
    assert h['previous']['consensus']['0000031']['reason']=='missing_core'
    assert h['previous']['consensus']['0000184']['newly_eligible']

def test_warning_records_do_not_block_but_failures_do():
    audit=Audit('test')
    audit.add('interpretation',False,warning=True)
    audit.require_pass()
    audit.equal('calculation',3,4)
    with pytest.raises(RuntimeError):audit.require_pass()


def test_publish_does_not_replace_previous_release_when_independent_audit_fails(tmp_path,monkeypatch):
    from ua import publish
    import ua.atlas_audit as module
    sentinel=tmp_path/'public/data/last_verified.txt'
    sentinel.parent.mkdir(parents=True)
    sentinel.write_text('preserved',encoding='utf-8')
    audit=Audit('test');audit.equal('score',1,2)
    monkeypatch.setattr(publish.validate,'main',lambda **kwargs:0)
    monkeypatch.setattr(module,'audit_release',lambda *args,**kwargs:(audit,None))
    monkeypatch.setattr(publish.config,'DATA',tmp_path/'data')
    monkeypatch.setattr(publish.config,'RELEASE',sentinel.parent)
    with pytest.raises(RuntimeError):publish.main()
    assert sentinel.read_text(encoding='utf-8')=='preserved'
