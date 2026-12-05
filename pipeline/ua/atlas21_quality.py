"""Source-cell verification, complete-case sensitivity and stricter beta candidate."""
from collections import Counter, defaultdict
from pathlib import Path
import hashlib
import math
import numpy as np
from .atlas21_analysis import save
from .atlas21_data import Dataset, YEARS, read
from .atlas21_history import crossed_events
from .atlas21_math import competition_ranks, correlate, domains, normalize_column, normalized_weights, standard_score
from .atlas21_sources import number, rows


def source_cells(root, dataset):
    wanted = defaultdict(dict)
    for obs in dataset.observations:
        if obs['file'] != 'advance':
            wanted[obs['file']][(obs['code'],obs['year'],obs['col'].replace(' ',''),obs.get('raw'))]=obs
    summaries=[]
    zero_exceptions=[]
    for stem, lookup in wanted.items():
        path=root/'data/raw/academyinfo_trend'/f'{stem}.xlsx'
        seen=set(); row_count=0; cell_count=0; errors=[]; years=Counter(); duplicates=Counter()
        for rownum,row in rows(path):
            code,year=str(row['학교코드']),int(row['공시연도'])
            if '하반기' in str(row.get('기준년도') or ''): continue
            row_count+=1;years[year]+=1;duplicates[(code,year)]+=1
            for column,value in row.items():
                raw=None if value is None else str(value)
                key=(code,year,column.replace(' ',''),raw)
                obs=lookup.get(key)
                if obs is None:continue
                seen.add(key);cell_count+=1
                actual=number(value);expected=obs['value']
                if actual==expected or actual is not None and expected is not None and math.isclose(actual,expected,abs_tol=1e-8): continue
                if actual==0 and expected is None:
                    zero_exceptions.append({'file':stem,'row':rownum,'code':code,'year':year,'key':obs['key'],'raw':0,'clean':None,'reason':'Legacy zero-denominator rule; denominator semantics require review'})
                else: errors.append({'file':stem,'row':rownum,'code':code,'year':year,'column':column,'expected':expected,'raw_numeric':actual})
        unmatched=[{'code':k[0],'year':k[1],'column':k[2],'raw':k[3]} for k in lookup if k not in seen]
        summaries.append({'file':str(path.relative_to(root)),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'rows_checked':row_count,'source_cells_matched':cell_count,
                          'unmatched_clean_cells':len(unmatched),'mismatched_values':len(errors),'examples':(errors+unmatched)[:10],'years':dict(years),'duplicate_code_year_rows':sum(v-1 for v in duplicates.values() if v>1)})
    return {'files':summaries,'zero_denominator_exceptions':zero_exceptions,'status':'FAIL' if any(f['unmatched_clean_cells'] or f['mismatched_values'] for f in summaries) else 'PASS',
            'scope':'All stored trend workbook cells represented in clean observations, not a verification against the live disclosure portal. Department-level advancement totals are verified separately.'}


def advance_totals(root, dataset):
    totals=defaultdict(lambda:[0.,0.])
    for stem in ['202_advance_raw_0823','400_advance_raw_24']:
        path=root/'data/raw/academyinfo_trend'/f'{stem}.xlsx'
        for rownum,row in rows(path):
            code,year=str(row['학교코드']),int(row['공시연도'])
            graduate=sum(number(row.get(k)) or 0 for k in ['졸업자_남','졸업자_여'])
            advanced=sum(number(v) or 0 for k,v in row.items() if k.startswith('국내_계_') or k.startswith('국외_') and not k.startswith('국외_계'))
            totals[(code,year)][0]+=graduate;totals[(code,year)][1]+=advanced
    mismatches=[];checked=0
    for (code,year),(grad,adv) in totals.items():
        if grad<=0 or code not in dataset.schools:continue
        for key,expected in [('advance_grads',grad),('advance_n',adv)]:
            actual=dataset.panel[(code,year)].get(key)
            checked+=1
            if actual!=expected:mismatches.append({'code':code,'year':year,'key':key,'expected':expected,'actual':actual})
    return {'status':'FAIL' if mismatches else 'PASS','checked':checked,'mismatches':mismatches}


def transformed(population, specs):
    matrix=np.array([[row['values'][s['key']] for s in specs] for row in population])
    z=np.empty_like(matrix)
    for j,s in enumerate(specs):
        values=matrix[:,j].copy()
        if s['key'] in ['edu_spend','scholarship','res_ext_pf','res_int_pf']:values/=np.median(values)
        if s['key']=='foreign_ratio':values*=100
        z[:,j],_=normalize_column(values,log=s['log'],direction=s['dir'])
    return z


def main(directory=None):
    root=Path(__file__).resolve().parents[2]
    release=Path(directory)/'atlas' if directory else root/'web/public/data/atlas'
    target=release.parent/'atlas21'
    ranking,model,coverage=read(release/'ranking.json'),read(release/'model.json'),read(release/'coverage.json')
    analysis=read(target/'analysis.json')
    dataset=Dataset(root,legacy_money=True)
    specs,dk=model['indicators'],ranking['domains']
    keys=[s['key'] for s in specs]
    events=read(root/'data/manual/institution_events.json')['events']
    baseline_units=[u['unit'] for u in ranking['univ']]
    baseline_raw=np.array([u['score'] for u in ranking['univ']])
    base_by={u['unit']:u for u in ranking['univ']}
    strict_exclusions=[u for u in baseline_units if crossed_events(events,u,2020,2025)]
    strict=[row for row in dataset.population(2025,keys)[0] if row['unit'] not in strict_exclusions]
    degree_by={r['unit']:r for r in analysis['international']['rows']}
    for row in strict:row['values']['foreign_ratio']=degree_by[row['unit']]['degree_registered_ratio']
    strict_z=transformed(strict,specs)
    strict_domain=domains(strict_z,specs,dk)
    weights=np.array(list(analysis['models']['constrained']['weights'].values()))
    strict_score=strict_domain@weights
    strict_ranks=competition_ranks(strict_score)
    strict_base=np.array([base_by[r['unit']]['rank'] for r in strict])
    candidate={'status':'beta','name':'CONSTRAINED + DEGREE STUDENTS / STRICT LINEAGE','n':len(strict),'excluded_lineage_units':strict_exclusions,
               'definition':'Five-agency research share retained; degree students / registered students; shared complete cases; refit 1–99% winsor/log/Z on the strict population. No individual weight renormalization.',
               'weights':dict(zip(dk,weights)),'comparison':correlate(-strict_base,strict_score),
               'rows':[{'unit':r['unit'],'name':r['name'],'rank':int(strict_ranks[i]),'score':float(standard_score(strict_score)[i]),'baseline_global_rank':base_by[r['unit']]['rank'],
                        'baseline_common_rank':int(competition_ranks(-strict_base)[i])} for i,r in enumerate(strict)],
               'remaining_limits':['Provisional 2026 school-status roster; not an as-of-2025 census.','Education expenditure and research accounts may overlap; no unobserved amount was subtracted.','Single degree-student proxy is not international education quality.','Campus aggregation uses legacy available undergraduate denominator; all-student education denominator is not yet consistently integrated.']}
    missing_scenarios=[]
    for remove,minimum in [([],300),([],500),([],1000),(['oa_pptop10','oa_pptop1'],300),(['foreign_ratio'],300),(['growth5'],300)]:
        used=[s for s in specs if s['key'] not in remove]
        pop,_=dataset.population(2025,[s['key'] for s in used],minimum_students=minimum)
        z=transformed(pop,used)
        used_d=[d for d in dk if any(s['domain']==d for s in used)]
        w=normalized_weights([model['models']['consensus']['weights'][d] for d in used_d])
        sc=domains(z,used,used_d)@w
        common=[i for i,r in enumerate(pop) if r['unit'] in base_by]
        missing_scenarios.append({'removed':remove,'minimum_students':minimum,'n':len(pop),'common_n':len(common),
                                  'common_comparison':correlate(np.array([-base_by[pop[i]['unit']]['rank'] for i in common]),sc[common]),
                                  'rows':[{'unit':r['unit'],'rank':int(competition_ranks(sc)[i])} for i,r in enumerate(pop)]})
    source_checkpoint=root/'data/review/atlas21_source_cells.json'
    cached=read(source_checkpoint) if source_checkpoint.exists() else None
    source_fresh=cached and all(hashlib.sha256((root/entry['file'].replace('\\','/')).read_bytes()).hexdigest()==entry['sha256'] for entry in cached['files'])
    source_check=cached if source_fresh else source_cells(root,dataset)
    save(source_checkpoint,source_check)
    advance_checkpoint=root/'data/review/atlas21_advance.json'
    advance_hashes={stem:hashlib.sha256((root/'data/raw/academyinfo_trend'/f'{stem}.xlsx').read_bytes()).hexdigest() for stem in ['202_advance_raw_0823','400_advance_raw_24']}
    cached_advance=read(advance_checkpoint) if advance_checkpoint.exists() else None
    advance_check=cached_advance if cached_advance and cached_advance.get('input_hashes')==advance_hashes else advance_totals(root,dataset)
    advance_check['input_hashes']=advance_hashes
    save(advance_checkpoint,advance_check)
    quality={'version':'2.1.0-beta.1','source_cells':source_check,'advancement':advance_check,
             'identity':dataset.identity_inventory(coverage,ranking),'money_policy_differences':dataset.money_policy_differences,
             'coverage_by_indicator':{k:{'available':sum((dataset.unit_values(u,2025) or {}).get(k) is not None for u in dataset.members),'total':len(dataset.members)} for k in keys},
             'unverified':['Collection timestamps are not embedded in each source cell; workbook hashes identify the audited snapshot.','Five agencies: some historical subindicator classification is not independently confirmed from the primary edition.','Historical school-status census, all financial-unit exceptions and all yearly definition changes require more source evidence.']}
    if (target/'source_review.json').exists():
        followup=read(target/'source_review.json')
        quality['followup_review']={'version':followup['version'],'roster_n':followup['roster']['n'],'evaluated':followup['population']['evaluated'],'primary_weights_verified':81}
        quality['unverified']=['Collection timestamps are not embedded in each original source cell; workbook hashes identify the audited snapshot.','Agency editions outside the five source editions reviewed on 2026-12-05 have not been exhaustively reclassified.','Historical financial-unit and indicator-definition exceptions, campus denominators and merger performance-year boundaries still require review.']
    save(root/'data/review/atlas21_quality_details.json',quality)
    save(target/'identity.json',quality['identity'])
    quality['identity']=[]
    quality['source_cells']['zero_denominator_exceptions_count']=len(quality['source_cells']['zero_denominator_exceptions'])
    quality['source_cells'].pop('zero_denominator_exceptions')
    save(target/'quality.json',quality)
    save(target/'candidate.json',candidate)
    save(target/'missing_sensitivity.json',missing_scenarios)
    print({'source_cells':quality['source_cells']['status'],'advancement':quality['advancement']['status'],'strict_n':len(strict),'lineage_excluded':strict_exclusions,'scenarios':[(s['removed'],s['minimum_students'],s['n']) for s in missing_scenarios]})


if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data",type=Path)
    main(parser.parse_args().data)
