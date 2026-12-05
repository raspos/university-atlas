"""Primary-edition review and 2025-population beta; published baseline is immutable."""
from pathlib import Path
from collections import Counter
from copy import deepcopy
import argparse
import hashlib
import urllib.request
import numpy as np
from .atlas21_data import Dataset, read
from .atlas21_analysis import native, save
from .atlas21_quality import transformed
from .atlas21_history import crossed_events
from .atlas21_math import domains, normalized_weights, pca_details, entropy_details, competition_ranks, standard_score, correlate
from .atlas21_sources import registered_students


def agency_priors(mapping):
    per={}
    for key,spec in mapping['agencies'].items():
        total=sum(item[2] for item in spec['items'])
        per[key]={d:sum(item[2] for item in spec['items'] if item[1]==d)/total for d in mapping['domains']}
    return {d:sum(p[d] for p in per.values())/len(per) for d in mapping['domains']},per


def calculate_models(pop, specs, dk, prior):
    z=transformed(pop,specs);d=domains(z,specs,dk)
    cons=normalized_weights([prior[k] for k in dk]);constrained=cons.copy()
    constrained[0]=prior['research'];constrained[1:]=normalized_weights(constrained[1:])*(1-constrained[0])
    pca=pca_details(z);entropy,_=entropy_details(z)
    models={
        'consensus':('domain',cons),'constrained':('domain',constrained),'equal':('domain',np.full(5,.2)),
        'pca':('indicator',pca['weights']),'entropy':('indicator',entropy),'balanced':('domain',np.array([.3,.3,.3,.05,.05]))}
    outputs={}
    for name,(level,w) in models.items():
        raw=(d if level=='domain' else z)@w
        outputs[name]={'level':level,'weights':dict(zip(dk if level=='domain' else [s['key'] for s in specs],w)),
                       'raw':raw,'scores':standard_score(raw),'ranks':competition_ranks(raw)}
    return outputs,z


def main(directory=None):
    root=Path(__file__).resolve().parents[2];data=Path(directory) if directory else root/'web/public/data'
    target=data/'atlas21';release=data/'atlas'
    roster=read(root/'data/manual/atlas_roster_2025.json')
    snapshot=root/'data/raw/source_review/moe2025_roster.xlsx'
    if not snapshot.exists():
        snapshot.parent.mkdir(parents=True,exist_ok=True)
        with urllib.request.urlopen(roster['source_download_url'],timeout=40) as response:snapshot.write_bytes(response.read())
    if hashlib.sha256(snapshot.read_bytes()).hexdigest()!=roster['source_sha256']:
        raise RuntimeError('The ministry workbook changed; review the new source before publication')
    from .atlas21_sources import workbook
    from .atlas21_review_audit import ministry_unit_keys
    book=workbook(snapshot);sheet=book.worksheets[0];sheet.reset_dimensions();iterator=sheet.iter_rows(values_only=True)
    for _ in range(5):next(iterator)
    header=next(iterator);official=ministry_unit_keys(dict(zip(header,row)) for row in iterator if row and row[0]);book.close()
    if official!={(r['kedi_code'],r['unit_kind']) for r in roster['records']}:
        raise RuntimeError('2025 ministry units and the reviewed crosswalk differ')
    mapping=read(root/'data/manual/atlas_agencies_verified_20261205.json')
    model,ranking=read(release/'model.json'),read(release/'ranking.json')
    frozen=read(target/'analysis.json');events=read(root/'data/manual/institution_events.json')['events']
    specs,dk=model['indicators'],ranking['domains'];keys=[s['key'] for s in specs]
    dataset=Dataset(root,legacy_money=True)
    legacy_members=deepcopy(dataset.members)
    dataset.members={r['unit']:r['members_2025'] for r in roster['records']}
    pop,excluded=dataset.population(2025,keys)
    prior,per_agency=agency_priors(mapping)
    original=read(root/'data/manual/atlas_weight_map.json');old_prior,_=agency_priors(original)
    assert all(abs(prior[d]-old_prior[d])<1e-12 for d in dk)
    models,z=calculate_models(pop,specs,dk,prior)
    old_by={u['unit']:u for u in ranking['univ']};old_beta={u['unit']:u for u in frozen['universities']}
    roster_by={u['unit']:u for u in roster['records']}
    common=[i for i,r in enumerate(pop) if r['unit'] in old_by]
    comparisons={key:correlate(np.array([old_beta[pop[i]['unit']]['model_scores'][key] for i in common]),spec['raw'][common]) for key,spec in models.items()}
    raw_changed=[]
    for row in pop:
        if row['unit'] not in old_by:continue
        for key in keys:
            if not np.isclose(row['values'][key],old_by[row['unit']]['values'][key],rtol=1e-12,atol=1e-8):
                raw_changed.append({'unit':row['unit'],'key':key,'before':old_by[row['unit']]['values'][key],'after':row['values'][key]})
    common_ranks={key:dict(zip([pop[i]['unit'] for i in common],competition_ranks(spec['raw'][common]))) for key,spec in models.items()}
    rows=[]
    for i,row in enumerate(pop):
        unit=row['unit'];s=roster_by[unit]
        rows.append({'unit':unit,'eid':dataset.keymap.get(f'academyinfo:{unit}'),'name':s.get('display_name',s['name_as_of_2025']),
                     'unit_kind':s['unit_kind'],'model_ranks':{key:int(spec['ranks'][i]) for key,spec in models.items()},
                     'model_scores':{key:float(spec['scores'][i]) for key,spec in models.items()},
                     'baseline_rank':old_by.get(unit,{}).get('rank'),'baseline_model_ranks':old_by.get(unit,{}).get('model_ranks'),
                     'new_common_ranks':{key:common_ranks[key].get(unit) for key in models},'values':row['values']})
    registered=registered_students(root)
    strict=[];strict_excluded=[]
    for row in pop:
        unit=row['unit'];breaks=crossed_events(events,unit,2020,2025)
        if breaks:strict_excluded.append({'unit':unit,'reason':'growth5_crosses_merger','events':breaks});continue
        denominator=sum((registered.get((code,2025),{}).get('registered_in') or 0)+(registered.get((code,2025),{}).get('registered_out') or 0) for code in dataset.members[unit])
        degree=row['values'].get('foreign_degree')
        if degree is None or denominator<=0:strict_excluded.append({'unit':unit,'reason':'degree_or_denominator_missing'});continue
        rec=deepcopy(row);rec['values']['foreign_ratio']=100*degree/denominator;strict.append(rec)
    strict_models,strict_z=calculate_models(strict,specs,dk,prior)
    chosen=strict_models['constrained']
    strict_rows=[{'unit':r['unit'],'name':roster_by[r['unit']].get('display_name',roster_by[r['unit']]['name_as_of_2025']),'eid':dataset.keymap.get(f"academyinfo:{r['unit']}"),'rank':int(chosen['ranks'][i]),'score':float(chosen['scores'][i]),'baseline_rank':old_by.get(r['unit'],{}).get('rank'),'values':r['values']} for i,r in enumerate(strict)]
    specs17=[s for s in specs if s['key']!='growth5']
    pop17,excluded17=dataset.population(2025,[s['key'] for s in specs17])
    degree17=[]
    for row in pop17:
        denominator=sum((registered.get((code,2025),{}).get('registered_in') or 0)+(registered.get((code,2025),{}).get('registered_out') or 0) for code in dataset.members[row['unit']])
        degree=row['values'].get('foreign_degree')
        if degree is not None and denominator>0:
            rec=deepcopy(row);rec['values']['foreign_ratio']=100*degree/denominator;degree17.append(rec)
    models17,z17=calculate_models(degree17,specs17,dk,prior)
    chosen17=models17['constrained']
    rows17=[{'unit':r['unit'],'name':roster_by[r['unit']].get('display_name',roster_by[r['unit']]['name_as_of_2025']),'eid':dataset.keymap.get(f"academyinfo:{r['unit']}"),'rank':int(chosen17['ranks'][i]),'score':float(chosen17['scores'][i]),'baseline_rank':old_by.get(r['unit'],{}).get('rank'),'values':r['values']} for i,r in enumerate(degree17)]
    result={'version':'2.1.0-beta.2','reviewed_at':'2026-12-05','official_model_changed':False,
            'roster':roster,'source_snapshot':{'sha256_verified':True,'ministry_units_verified':len(official)},'agencies':mapping,'agency_prior':prior,'per_agency':per_agency,
            'population':{'candidates':roster['n'],'evaluated':len(pop),'excluded':len(excluded),'common_with_published':len(common),
                          'newly_evaluated':[r['unit'] for r in pop if r['unit'] not in old_by],
                          'exclusions':[{'unit':r['unit'],'name':roster_by[r['unit']].get('display_name',roster_by[r['unit']]['name_as_of_2025']),'reason':r['reason'],'missing':r['missing']} for r in excluded]},
            'models':{key:{k:v for k,v in spec.items() if k not in ['raw','scores','ranks']} for key,spec in models.items()},'indicator_specs':[{k:v for k,v in spec.items() if k not in ['desc','vif']} for spec in specs],
            'rows':rows,'common_sample_comparisons':comparisons,'changed_raw_inputs':raw_changed,
            'strict_candidate':{'name':'CONSTRAINED + DEGREE STUDENTS / 2025 ROSTER','n':len(strict),'weights':chosen['weights'],'rows':sorted(strict_rows,key=lambda r:r['rank']),'excluded':strict_excluded},
            'candidate17':{'name':'CONSTRAINED + DEGREE STUDENTS / 17 SHARED INDICATORS','n':len(degree17),'weights':chosen17['weights'],'removed_indicators':['growth5'],'rows':sorted(rows17,key=lambda r:r['rank']),
                           'reason':'Remove merger-sensitive five-year enrollment growth for every university, rather than excluding only merged institutions or changing individual weights.'},
            'closed_code_policy':'2025 legal units are distinct from latest available disclosure status. Retired school codes are not treated as universities with missing performance. New Yeongsan codes are retained with honest historical missingness; no growth5 values are spliced.',
            'limits':['The 2025-04-01 legal roster does not certify the comparability of every indicator performance year.','The revised population is a separate beta; original 153-university scores and ranks are preserved.','Foreign-faculty, student retention/graduation, discipline and graduate-composition data remain unavailable.','Campus source denominators and historical unit exceptions still need substantive review.']}
    save(target/'source_review.json',result)
    from .atlas21_followup_report import write_followup
    write_followup(root,target,result)
    print({'roster':roster['n'],'evaluated':len(pop),'excluded':len(excluded),'common':len(common),'new':[r['name'] for r in rows if r['baseline_rank'] is None],'strict':len(strict),'candidate17':len(degree17),'changed_raw_inputs':raw_changed,'excluded_reasons':dict(Counter(r['reason'] for r in excluded))},flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--data',type=Path)
    main(parser.parse_args().data)
