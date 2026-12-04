"""Comparable endpoint changes with fixed transforms and an explicit lineage ledger.

Amounts are relative to each year's median, not CPI-deflated real amounts.
No unavailable previous score is imputed. Legacy transforms are reproduced here.
"""
from pathlib import Path
import numpy as np
from .atlas21_analysis import historical_z, save
from .atlas21_data import Dataset, YEARS, read
from .atlas21_math import competition_ranks, domains
from .atlas21_sources import registered_students


def crossed_events(events, unit, start, end):
    return [event for event in events if event['unit'] == unit and event.get('time_series') == 'break'
            and start < int(event['date'][:4]) <= end]


def main(directory=None):
    root = Path(__file__).resolve().parents[2]
    release = Path(directory) / 'atlas' if directory else root / 'web/public/data/atlas'
    ranking, model = read(release/'ranking.json'), read(release/'model.json')
    analysis = read(release.parent/'atlas21/analysis.json')
    event_document = read(root/'data/manual/institution_events.json')
    events = event_document['events']
    dataset = Dataset(root, legacy_money=True)
    specs, dk = model['indicators'], ranking['domains']
    keys = [s['key'] for s in specs]
    base_units = [u['unit'] for u in ranking['univ']]
    populations, zs, ds, medians = {}, {}, {}, {}
    for year in YEARS:
        rows, excluded = dataset.population(year, keys)
        populations[year] = rows
        zs[year], medians[year] = historical_z(rows, specs, model)
        ds[year] = domains(zs[year], specs, dk)
    outputs, prev = {}, {}
    degree_pop,degree_z,degree_d={}, {}, {}
    registered=registered_students(root)
    foreign_index=keys.index('foreign_ratio')
    degree_params=analysis['international']['degree_transform']
    for year,rows in populations.items():
        selected=[];values=[]
        for i,row in enumerate(rows):
            degree=row['values'].get('foreign_degree')
            denominator=sum((registered.get((code,year),{}).get('registered_in') or 0)+(registered.get((code,year),{}).get('registered_out') or 0) for code in dataset.members[row['unit']])
            if degree is not None and denominator:
                selected.append(i);values.append(100*degree/denominator)
        degree_pop[year]=[rows[i] for i in selected]
        degree_z[year]=zs[year][selected].copy()
        transformed=np.log1p(np.maximum(values,0)*100)
        degree_z[year][:,foreign_index]=(np.clip(transformed,degree_params['lo'],degree_params['hi'])-degree_params['mu'])/degree_params['sd']
        degree_d[year]=domains(degree_z[year],specs,dk)
    original_pop,original_z,original_d=populations,zs,ds
    for name in ['consensus','constrained','equal','pca','entropy','balanced','degree']:
        populations,zs,ds=(degree_pop,degree_z,degree_d) if name=='degree' else (original_pop,original_z,original_d)
        spec = analysis['models']['consensus' if name=='degree' else name]
        weights = np.array(list(spec['weights'].values()))
        scores = {year:(ds[year] if spec['level']=='domain' else zs[year]) @ weights for year in YEARS}
        indices = {year:{r['unit']:i for i,r in enumerate(rows)} for year,rows in populations.items()}
        current = scores[2025]
        mu, sd = float(current.mean()), float(current.std())
        ranks = {y:competition_ranks(s) for y,s in scores.items()}
        periods = {}
        for year in YEARS[1:]:
            common = [u for u in base_units if u in indices[year] and u in indices[2025]]
            comparable = [u for u in common if not crossed_events(events,u,year,2025)]
            excluded = [{'unit':u,'reason':'lineage_break','events':crossed_events(events,u,year,2025)} for u in common if u not in comparable]
            for u in base_units:
                if u not in indices[year] or u not in indices[2025]:
                    rec = dataset.population_record(u,year)
                    reason = 'minimum_students' if rec['students'] is not None and rec['students'] < 300 else 'missing_core'
                    excluded.append({'unit':u,'reason':reason,**rec})
            ci, pi = [indices[2025][u] for u in comparable], [indices[year][u] for u in comparable]
            cr, pr = competition_ranks(scores[2025][ci]), competition_ranks(scores[year][pi])
            rows = []
            for i,u in enumerate(comparable):
                a,b = indices[2025][u],indices[year][u]
                iw = np.array([weights[j] if spec['level']=='indicator' else weights[dk.index(ind['domain'])]/sum(s['domain']==ind['domain'] for s in specs) for j,ind in enumerate(specs)])
                contributions = 10*(zs[2025][a]-zs[year][b])*iw/sd
                dc = {d:float(sum(contributions[j] for j,s in enumerate(specs) if s['domain']==d)) for d in dk}
                delta = float(10*(scores[2025][a]-scores[year][b])/sd)
                assert abs(sum(dc.values())-delta)<1e-9
                rows.append({'unit':u,'current_score':float(50+10*(scores[2025][a]-mu)/sd),'past_score':float(50+10*(scores[year][b]-mu)/sd),
                             'd_score':delta,'d_domain':{d:float(10*(ds[2025][a,j]-ds[year][b,j])) for j,d in enumerate(dk)},
                             'contributions':dict(zip(keys,contributions.tolist())),'domain_contributions':dc,
                             'current_rank':int(ranks[2025][a]),'past_rank':int(ranks[year][b]),
                             'd_rank_all':int(ranks[year][b]-ranks[2025][a]),'current_common_rank':int(cr[i]),'past_common_rank':int(pr[i]),'d_rank':int(pr[i]-cr[i])})
            periods[str(2025-year)] = {'from':year,'to':2025,'n':len(rows),'n_current':len(populations[2025]),'n_past':len(populations[year]),
                                      'n_common_before_lineage':len(common),'rows':sorted(rows,key=lambda x:-x['d_score']),'excluded':excluded}
        outputs[name]=periods
        if name in ['consensus','equal','pca','entropy']:
            previous = {row['unit']:row for row in periods['1']['rows']}
            reasons = {row['unit']:row for row in periods['1']['excluded']}
            prev[name]={u:{'rank':previous[u]['past_rank'],'delta':previous[u]['d_rank_all'],'common_delta':previous[u]['d_rank'],'score_delta':previous[u]['d_score'],'reason':None} if u in previous else
                        {'rank':None,'delta':None,'common_delta':None,'score_delta':None,'reason':reasons.get(u,{}).get('reason','not_comparable'),'missing':reasons.get(u,{}).get('missing',[]),'newly_eligible':reasons.get(u,{}).get('reason')=='minimum_students'} for u in base_units}
    result={'version':'2.1.0-beta.1','year':2025,'models':outputs,'previous':prev,'events':events,
            'method':'2025 winsor/log/mean/SD and model weights fixed; annual national money median normalization. Not a real-price or causal measure.',
            'money_medians':medians,'unverified':['All indicator definitions have not been independently certified as invariant over 2015–2025.','Downloaded current school status is not an as-of-2025 legal census.'],
            'eligibility':{y:{'included':len(rows),'units':[r['unit'] for r in rows]} for y,rows in original_pop.items()},
            'degree_variant':'Same CONSENSUS domain weights, replace foreign_ratio by degree students / registered students. Fixed 2025 degree transform; matched complete endpoints only.'}
    save(release.parent/'atlas21/history.json',result)
    # Only presentation/availability annotations; official score/rank vectors remain unchanged.
    for u in ranking['univ']:
        u['previous']={k:v[u['unit']] for k,v in prev.items()}
        u['prev_rank']=u['previous']['consensus']['rank']
        u['aliases']=sorted(set(dataset.schools[u['unit']]['names'].values()))
        u['series_breaks']=[e for e in events if e['unit']==u['unit'] and e['time_series']=='break' and 2015<int(e['date'][:4])<=2025]
    save(release/'ranking.json',ranking)
    save(release/'momentum.json',outputs['consensus'])
    print({name:{period:data['n'] for period,data in periods.items()} for name,periods in outputs.items()})


if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data",type=Path)
    main(parser.parse_args().data)
