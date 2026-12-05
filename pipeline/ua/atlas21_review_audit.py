"""Check the follow-up beta using the original transform and independent scalar sums."""
import statistics
import numpy as np
from .atlas_index import transform, pca_weights, entropy_weights


def ministry_unit_keys(rows):
    return {(str(r['KEDI학교코드']),'branch' if r['본분교'].startswith('분교') else 'main') for r in rows
            if str(r['연도'])=='2025' and r['학교종류']=='대학교' and r['학교상태'] in ['기존','신설','학교명변경']}


def scalar_ranks(values):
    order=sorted(range(len(values)),key=lambda i:-values[i]);result=[0]*len(values)
    previous=None;rank=0
    for position,index in enumerate(order,1):
        value=round(values[index],9)
        if value!=previous:rank=position
        result[index]=rank;previous=value
    return result


def check_scores(audit,rows,specs,domain_keys,models,scope):
    keys=[s['key'] for s in specs];source=[r['values'] for r in rows]
    medians={key:float(np.median([r[key] for r in source])) for key in ['edu_spend','scholarship','res_ext_pf','res_int_pf']}
    z,_=transform(source,keys,year_medians=medians)
    for name,spec in models.items():
        w=spec['weights'];audit.close('review.weights_total',1,sum(w.values()),field=scope+'/'+name)
        if spec['level']=='indicator':
            values=[sum(w[k]*float(z[i,j]) for j,k in enumerate(keys)) for i in range(len(rows))]
            expected=pca_weights(z,keys)[0] if name=='pca' else entropy_weights(z,keys)
            for k in keys:audit.close('review.statistical_weight',float(expected[k]),w[k],field=scope+'/'+name+'/'+k)
        else:
            values=[]
            for i in range(len(rows)):
                values.append(sum(w[d]*statistics.mean(float(z[i,j]) for j,s in enumerate(specs) if s['domain']==d) for d in domain_keys))
        ranks=scalar_ranks(values);mean=statistics.mean(values);sd=statistics.pstdev(values)
        for i,row in enumerate(rows):
            actual_rank=row['model_ranks'][name] if 'model_ranks' in row else row['rank']
            actual_score=row['model_scores'][name] if 'model_scores' in row else row['score']
            audit.equal('review.rank',ranks[i],actual_rank,target=row['unit'],field=scope+'/'+name)
            audit.close('review.score',50+10*(values[i]-mean)/sd,actual_score,tolerance=1e-8,target=row['unit'],field=scope+'/'+name)


def audit_source_review(audit,review,ranking):
    roster=review['roster'];records=roster['records'];pop=review['population']
    evidence=['data/manual/atlas_roster_2025.json','web/public/data/atlas21/source_review.json']
    audit.equal('review.roster_count',roster['n'],len(records),evidence=evidence)
    audit.equal('review.unique_legal_units',len(records),len({(r['kedi_code'],r['unit_kind']) for r in records}),evidence=evidence)
    audit.equal('review.unique_academy_units',len(records),len({r['unit'] for r in records}),evidence=evidence)
    audit.equal('review.branch_count',roster['branch_n'],sum(r['unit_kind']=='branch' for r in records),evidence=evidence)
    audit.equal('review.coverage',len(records),pop['evaluated']+pop['excluded'],evidence=evidence)
    audit.equal('review.evaluated_count',pop['evaluated'],len(review['rows']),evidence=evidence)
    audit.equal('review.public_baseline_unchanged',False,review['official_model_changed'],evidence=evidence)
    for agency,spec in review['agencies']['agencies'].items():
        audit.equal('review.agency_weight_total',240 if agency=='joongang' else 100,sum(i[2] for i in spec['items']),field=agency)
    audit.equal('review.raw_input_changes',[],review['changed_raw_inputs'],evidence=evidence)
    # Validate values against frozen public inputs where both populations contain the same school.
    old={r['unit']:r for r in ranking['univ']}
    for row in review['rows']:
        if row['unit'] not in old:continue
        for spec in review['indicator_specs']:
            key=spec['key'];audit.close('review.preserved_source_value',old[row['unit']]['values'][key],row['values'][key],tolerance=max(1e-8,abs(row['values'][key])*1e-12),target=row['unit'],field=key)
    check_scores(audit,review['rows'],review['indicator_specs'],ranking['domains'],review['models'],'roster18')
    for key in ['strict_candidate','candidate17']:
        candidate=review[key];specs=review['indicator_specs'] if key=='strict_candidate' else [s for s in review['indicator_specs'] if s['key']!='growth5']
        audit.equal('review.candidate_count',candidate['n'],len(candidate['rows']),field=key)
        check_scores(audit,candidate['rows'],specs,ranking['domains'],{'constrained':{'weights':candidate['weights'],'level':'domain'}},key)
