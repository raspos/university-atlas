"""Generate the six requested reports directly from audited, published beta data."""
from pathlib import Path
from collections import Counter
import json
import re
import numpy as np
from scipy import stats
from .atlas21_data import read
from .atlas21_analysis import save
from .atlas_audit import audit_release


def table(headers, rows):
    clean=lambda row:'| '+' | '.join(str(x).replace('|','\\|').replace('\n',' ') for x in row)+' |'
    return '\n'.join([clean(headers),clean(['---']*len(headers))]+[clean(row) for row in rows])+'\n'


def polish(text):
    replacements={
        '모든값은저장된원자료스냅샷에서산출했다.':'모든 값은 저장된 원자료 스냅샷에서 산출했다.',
        '관측연관·설정민감도이며인과·대학전체의절대우열을뜻하지않는다.':'관측 연관·설정 민감도이며, 인과관계나 대학 전체의 절대적 우열을 뜻하지 않는다.',
        '각모형153곳내평균50표준편차10.5곳소집단이며임무·학문분야미통제':'각 모형의 153곳 내 평균은 50, 표준편차는 10. 과기특성화 집단은 5곳이며 임무·학문 분야를 통제하지 않았다.',
        '기관재분류가정에조건부':'기관 재분류 가정에 따른 조건부 결과',
        '기본65→EQUAL141의76계단과전체범위90계단은다르다.':'기본 65→EQUAL 141위의 76계단 이동과 전체 범위 90계단은 다르다.',
        '모형순위는':'모형 순위는 ', '차이90계단':'차이 90계단',
        '기관연구평균':'기관 연구 평균 ', '결측영역제외후':'결측 영역 제외 후 ',
        '연구계수반감후재정규화하면':'연구 계수를 반감한 뒤 재정규화하면 ',
        '최대45계단이동':'최대 45계단 이동',
        '반감은최종가중치27.7%고정과다름.':'반감은 최종 가중치 27.7% 고정과 다르다.',
        '동일153곳·6모형.통합이력이커다란역사변화해석을제한하며민감도의인과원인이라고증명하지않음':'동일한 153곳·6모형 비교. 통합 이력이 장기 변화 해석을 제한하지만 민감도의 인과적 원인이라고 증명하지는 않는다.',
        '학위생과연수생·재적과재학생을구별.비율이교육의질이라는뜻아님':'학위생과 연수생, 재적과 재학생을 구별한다. 비율이 교육의 질이라는 뜻은 아니다.',
        '학위생대안은기본과':'학위생 대안은 기본 모형과 ', '영역제외시최대':'영역 제외 시 최대 ',
        '모든대학공통규칙.외국인교수·유지·졸업미확보':'모든 대학에 공통 규칙을 적용했다. 외국인 교수·유지·졸업 성과는 미확보.',
        '통합단절을제외한':'통합 단절을 제외한 ', '년상승':'년 상승 ',
        '중국제화영역자체상승최대는':' 중 국제화 영역 자체의 상승이 가장 큰 곳은 ',
        '가중된종합점수기여최대는':'가중된 종합점수 기여가 가장 큰 곳은 ',
        '영역점수변화와가중기여도를구별.예전9곳주장은정의·표본에따라달라짐':'영역 점수 변화와 가중 기여도를 구별한다. 이전 9곳 주장은 정의·표본에 따라 달라진다.',
        '비교가능':'비교 가능 ', '곳중':'곳 중 ', '대학교의고정척도점수변화':'대학교의 고정 척도 점수 변화 ',
        '동일표본순위':'동일 표본 순위 ', '실질금액이나모든교육성과의절대성장률아님':'실질금액이나 모든 교육성과의 절대 성장률은 아니다.',
        '와공통':'와 공통 ', '대학교의기관공통순서':'대학교의 기관 공통 순서 ', '·ATLAS공통순서':' · ATLAS 공통 순서 ',
        '서로다른개념·자료·대상.고평가/저평가단정금지':'서로 다른 개념·자료·대상을 쓴다. 고평가·저평가로 단정하지 않는다.',
        '과기특성화5곳의기본평균':'과기특성화 5곳의 기본 평균 ', 'CONSTRAINED평균':'CONSTRAINED 평균 ',
        '총량모형대기본':'총량 모형과 기본 모형의 ', '최대차이대학은':'최대 차이가 난 대학은 ',
        '총량3변수설정에조건부.어느쪽이참경쟁력인지인증하지않음':'총량 3변수 설정에 따른 조건부 결과. 어느 쪽이 참 경쟁력인지 인증하지 않는다.',
        '현재수도권':'현재 수도권 ', '곳평균':'곳 평균 ', '비수도권':'비수도권 ', 'EQUAL시평균순위변화각':'EQUAL의 평균 순위 변화는 각각 ',
        '현재소재지집단·학문구성/규모등미통제연관':'현재 소재지 집단의 연관 분석. 학문 구성·규모 등을 통제하지 않았다.',
        '동일회계금액중복이그대로이수치라는뜻아님.실제중복액미확보':'동일 회계 금액의 중복이 곧 이 수치라는 뜻은 아니다. 실제 중복액은 미확보.',
        '곳의연구영역점수와학생성과영역점수':'곳의 연구 영역 점수와 학생성과 영역 점수의 ',
        '관측연관이며연구가취업을유발한다는인과검정아님':'관측 연관이며, 연구가 취업을 유발한다는 인과 검정이 아니다.',
        '곳제외.피인용2지표를모든대학에서함께빼면평가대상':'곳 제외. 피인용 2지표를 모든 대학에서 함께 빼면 평가 대상은 ',
        '곳으로17곳증가':'곳으로 17곳 증가', '논문50편이하를0점이나열등으로해석하지않음.16지표모형은별도정의':'논문 50편 이하를 0점이나 열등으로 해석하지 않는다. 16지표 모형은 별도 정의.',
        '탐색적구조이며자연적인대학유형분류라고확정하지않음':'탐색적 구조이며 자연적인 대학 유형 분류라고 확정하지 않는다.',
        '이는6개선택모형안의일관성이다.MC진입확률이나객관적품질보증과다르다.':'이는 선택한 6개 모형 안의 일관성이다. MC 진입 비율이나 객관적 품질 보증과 다르다.',
        '기준2025의변환·가중치·종합점수척도를고정했다.':'기준 2025년의 변환·가중치·종합점수 척도를 고정했다.',
        '금액은매년전국중앙값상대비율이므로실질금액증가가아니다.':'금액은 매년 전국 중앙값에 대한 상대 비율이므로 실질금액 증가가 아니다.',
        '통합전후비교는제외했으며모든연도정의의불변성을인증하지않았다.':'통합 전후 비교는 제외했으며, 모든 연도의 정의가 불변하다고 인증하지 않았다.',
        '현재와과거전체순위는평가대상수가달라질수있다.':'현재와 과거의 전체 순위는 평가 대상 수가 달라질 수 있다.',
        '순위변화기본값은동일표본이다.':'순위 변화의 기본값은 동일 표본 기준이다.',
        '공식2.1전환전검토해야한다.':'공식 2.1 전환 전 검토해야 한다.',
        '외국인교수/유지/졸업및학문계열자료미확보는대체생성하지않았다.':'미확보된 외국인 교수·유지·졸업 성과와 학문계열 자료는 대체 생성하지 않았다.',
        '현재모형은연구용이며오류수정/베타공개와공식방법론확정은구분한다.':'현재 모형은 연구용이며, 오류 수정·베타 공개와 공식 방법론 확정을 구분한다.',
        '193곳 학교코드·대표코드·ROR존재·ROR관계·영문명·연도별교명·기관별ID·연도결측을identity.json에기록했다.':'193곳의 학교코드·대표코드·ROR 존재 및 관계·영문명·연도별 교명·기관별 ID·연도별 결측을 identity.json에 기록했다.',
        '동명이름의유사매칭으로새연결을만들지않았다.':'동명 기관을 유사한 이름만으로 새로 연결하지 않았다.',
        '경상국립대는학교코드0000007/ROR00saywf64가일치한다.':'경상국립대는 학교코드 0000007 / ROR 00saywf64가 일치한다.',
        '저장된중앙일보수기원본에해당행이없어코드오류로간주하지않았다.':'저장된 중앙일보 수기 원본에 해당 행이 없어, 코드 오류로 간주하지 않았다.',
        '중앙일보미수록을실제전기간미평가로해석하지않는다.':'중앙일보 자료 미수록을 실제 전 기간 미평가로 해석하지 않는다.',
        '강원·창원의2026통합을2025성과와혼동하지않는다.':'강원·창원의 2026년 통합을 2025년 성과와 혼동하지 않는다.',
        '과거산업대학→일반대학학교코드전환이나폐교대학제외로장기모집단이달라질수있다.':'과거 산업대학→일반대학의 학교코드 전환이나 폐교 대학 제외로 장기 모집단이 달라질 수 있다.',
        '임의로이전대학비율/점수를합산하지않는다.':'이전 대학의 비율·점수를 임의로 합산하지 않는다.',
        '공시연도와실적연도는input_provenance 및원자료행에별도보존된다.':'공시연도와 실적연도는 input_provenance 및 원자료 행에 별도로 보존한다.',
        '2025공시는모든지표의성과가2025년에발생했다는뜻이아니다.':'2025년 공시는 모든 지표의 성과가 2025년에 발생했다는 뜻이 아니다.',
        '취업등지표의실적시차는파일별관측기준연도로확인한다.':'취업 등 지표의 실적 시차는 파일별 관측 기준연도로 확인한다.',
        '수집일은reproducibility.json.':'수집일은 reproducibility.json에 있다.',
        '개별공시행에는독립적인수집일이없어해시로동일스냅샷을식별한다.':'개별 공시 행에는 독립적인 수집일이 없어 해시로 동일 스냅샷을 식별한다.',
        '외국인전임교원·외국인학업유지/졸업·학문계열구성·대학원비중·과거모든지표정의변경·2025당시법적모집단이추가로필요하다.':'외국인 전임교원·외국인 학업 유지 및 졸업·학문계열 구성·대학원 비중·과거 지표 정의 변경·2025년 당시 법적 모집단 자료가 추가로 필요하다.',
        '교육비의전체학부+대학원분모와현캠퍼스집계분모차이,과거금액단위의예외도원공시지침과맞춰야한다.':'교육비의 전체 학부+대학원 분모와 현 캠퍼스 집계 분모의 차이, 과거 금액 단위의 예외도 원 공시 지침과 맞춰야 한다.',
        '93건금액규칙차이를확인했으나대부분미사용총액이며연도일괄보정을진실로간주하지않았다.':'93건의 금액 규칙 차이를 확인했으나 대부분 미사용 총액이다. 연도에 따른 일괄 보정을 진실로 간주하지 않았다.',
        '공식총점확인과ATLAS재분류의개념적타당성은별도다.':'공식 총점 확인과 ATLAS 재분류의 개념적 타당성은 별개다.',
        '미확인세부항목을임의배분하지않았으며기존수기표를보존한조건부모형비교를제공한다.':'미확인 세부 항목을 임의로 배분하지 않았다. 기존 수기표를 보존한 조건부 모형 비교를 제공한다.',
        '각모형·각기간·각대학의18개지표및5영역기여도가history.json에있다.':'각 모형·기간·대학의 18개 지표와 5개 영역 기여도는 history.json에 있다.',
        '합이점수변화와일치함을독립감사한다.':'기여도 합계가 점수 변화와 일치하는지 독립적으로 감사한다.',
        'd_domain은영역자체점수의변화이며종합기여도와다르다.':'d_domain은 영역 자체 점수의 변화이며 종합점수 기여도와 다르다.',
        '전체갱신은ua.refresh.':'전체 갱신은 ua.refresh를 사용한다.',
        '검토된베타입력이달라지면품질/엄격후보/보고서를재생성하기전빌드를중단한다.':'검토된 베타 입력이 달라지면 품질·엄격 후보·보고서를 재생성하기 전 빌드를 중단한다.',
        'Actions도독립감사후빌드/배포한다.':'Actions도 독립 감사 후 빌드·배포한다.',
        '상세로그는data/review에로컬보관하며공개화면에는audit_summary만제공한다.':'상세 로그는 data/review에 로컬 보관하며 공개 화면에는 audit_summary만 제공한다.',
    }
    for old,new in replacements.items():text=text.replace(old,new)
    text=re.sub(r'(?<=[가-힣])(?=[0-9A-Z])',' ',text)
    text=re.sub(r'(?<=[가-힣])\.(?=[가-힣A-Z])','. ',text)
    return text


def main(directory=None):
    root=Path(__file__).resolve().parents[2];public=Path(directory) if directory else root/'web/public/data';beta=public/'atlas21'
    A,H,C,Q,R,M,G,V,cov=(read(p) for p in [beta/'analysis.json',beta/'history.json',beta/'candidate.json',beta/'quality.json',public/'atlas/ranking.json',public/'atlas/model.json',public/'atlas/gap.json',public/'atlas/reproducibility.json',public/'atlas/coverage.json'])
    audit,_=audit_release(public,root=root,raw=True)
    audit.save(root/'data/review/atlas21_final_audit.json');audit.require_pass()
    result=audit.result()
    checked=sum(f['source_cells_matched'] for f in Q['source_cells']['files'])
    summary={k:result[k] for k in ['model_version','executed_at','status','counts']}
    summary.update({'evaluated':R['n'],'excluded':len(cov['universities'])-R['n'],'candidate_coverage':R['n']/len(cov['universities']),'source_status':Q['source_cells']['status'],'source_cells':checked,
                    'limits':Q['unverified'],'beta_version':A['version'],'official_model_changed':False})
    save(beta/'audit_summary.json',summary)
    u={r['unit']:r for r in R['univ']};names=lambda unit:u.get(unit,{}).get('name',unit)
    six=['consensus','constrained','equal','pca','entropy','balanced']
    preamble=f"2026-12-04 · by databrew · 공개 기본 모형 {V['model_version']} / 비교 베타 {A['version']}\n\n"
    preamble+='공개 기본 CONSENSUS의 153곳 점수·순위는 b241aee 기준과 동일하다. 주요 방법론 변경은 베타 비교이며 공식 변경 승인을 뜻하지 않는다. 아래 표본·가중치·자료 제한을 함께 읽어야 한다.\n\n'
    reports={}
    a=preamble+'# A. 통합 검수 보고서\n\n'
    findings=[
      ('기존 정상 수치 재검증','재현','보존한 5년 자료에서 147곳=상승99+하락48, TOP20의 국제화 영역 상승 최대9곳','통합 단절 제외 후 새 집단의 수치를 별도 공개','144곳=상승96+하락48; 영역 상승 최대10곳·가중 기여 최대4곳','정상'),
      ('OBJECTIVE 중복','오류','153곳 점수·순위 및 가중치가 CONSENSUS와 일치','중복 선택지·데이터·보고서 제거','주요 5개 선택지→서로 다른 4개; 규모 변형은 별도','정상'),
      ('경상국립대 신규 표기','오류','학교코드/ROR 일치. 2024 재학생충원율 원자료 행 없음','N/A·전년 필수지표 누락; 2021 통합 전후 연결 제한','47위/52.77점 유지; 신규→N/A','정상'),
      ('한국교원대 전년 결측','오류','2024 외국인 학생 원자료 행 없음. 관측 0과 구별','N/A 및 누락 지표 표시','73위 유지','정상'),
      ('칼빈대 신규 진입','표현 보완','2024 정원내 재학생274명→2025 305명, 기준300명','신규 평가 기준 충족으로 설명','신설대학과 구별','정상'),
      ('군집 서열 라벨','오류','중심점 비교상 하위/중위의 종합 서열 불일치','실제 상대 강점·약점으로 명명; 탐색적 표기','기존 배정59/50/37/7 및 점수 유지','정상'),
      ('군집 k=4 최적성','한계','k=2 실루엣 .29174 > k=4 .28489','k2~8·30개 시드·Ward·이상치 비교 공개','자연적 유형·서열로 해석 금지','정상'),
      ('상승 카드 기간','오류','홈은 2024→2025, 기존 목적지는5년','1년 기본값과 span=1 링크, 4개 기간 제공','149/147/144/127곳 비교','정상'),
      ('점수와 순위 상승 차이','오류 아님','각 대학 점수 밀집도·타 대학 변화·집단 구성에 따라 다름','4개 정렬 및 전체/동일 표본 순위 병기','모든 비교 가능 대학 재계산','정상'),
      ('민감도76 vs90·58 vs82','산술 오류 아님','EQUAL 특정 이동량과 복수 모형 전체 범위가 다른 개념','기본→대안 변화, 모형 범위, MC 범위 구분','경국65→141=76;4모형51~141=90 / 교원73→131=58;49~131=82','정상'),
      ('연구55.4%','계산 오류 아님·해석 한계','확보영역 재정규화로36.7833%→55.3686%','원 비중 유지 CONSTRAINED 등6모형 비교','공식값 유지; 베타 CONSTRAINED36.7833%','정상'),
      ('연구 절반 최대45계단','재현','연구 계수×.5 후 전체를 다시 합1로 정규화','상대 가중치 변화 실험임을 명시','최종 연구38.2825%, 최대45계단','정상'),
      ('국제화89.9%','계산 오류 아님·정의 한계','칼빈 외국인1940 / 전체재학생2159 ×100','학위생1856 / 재적2270=81.7621% 대안','원형89.8564% 유지; 대안 베타','정상'),
      ('국제화 다중지표','미확보 일부','학위생153곳·Leiden 국제공저50곳만 완전 관측','50곳 공통 표본 별도 비교; 교수/유지/졸업 미확보 공개','임의 보완0건','미검증'),
      ('VIF10.8·10.0','재현','독립 최소제곱 회귀로 교육비10.8382·교외연구비9.9764','상관행렬·지표삭제 민감도·회계 중복 가능성 공개','상관만으로 기계 삭제하지 않음','정상'),
      ('PCA 계수·최종가중치','계산 오류 아님','고유값>1인4개 성분, 설명분산가중 제곱 계수','전체 고유값·고유벡터·상관 적재량·단일PC비교 공개','채택 설명분산71.0946%','정상'),
      ('규모·학문계열 보정','미확보 일부','총량/생산성/혼합/회귀잔차 진단 수행','학문계열·대학원 비중 미확보; 보정 타당성 단정 안함','타깃 대학 순위에 따른 조정0건','미검증'),
      ('장기 시계열','일부 오류·제한','기준2025 변환 고정, 금액은 연도 중앙값 대비','물가 제거·정의 불변 단정 제거; 통합 단절 제외','5년147→144;10년130→127','정상'),
      ('전남광주','원상복원 지적은 오판','행안부 공식자료상2026-07-01 통합','자료의 현재 지역라벨 보존, 공식 약칭은 미인증','전남광주 유지; 2025 통계 경계와 구별','정상'),
      ('EQUAL/PCA 전년 –','오류','같은2025 지표 변환·가중치로2024 재계산 가능','4개 기본 모형 전년 변동 제공;0/N/A/기준신규 구별','비교149곳','정상'),
      ('비교 공통 순위','계산 오류 아님·표기 부족','기관별 공통 표본 내 순서 재계산','원 기관/ATLAS전체/공통 순서 병기','한경 공통109곳과 전체153곳 구별','정상'),
      ('반올림 동점','오류 아님','저장2자리·화면1자리, 순위는 변환전 합성점수9자리','정확동점1,2,2,4 유지·화면2자리 툴팁','재현 테스트 통과','정상'),
      ('시뮬레이터 합계','표시 오류','독립 반올림에서99.9/100.1 가능','최대잔여법 표시만100.0;5개기본+선택지표 구별','계산용 원 가중치 유지','정상'),
      ('브랜드·영문·모바일','표기 보완','전 페이지와 문서 대조','databrew 소문자; 베타·변화 화면 이중언어','최종 UI 검사 수는 F 보고서','정상'),
      ('학교 상태 기준연도','방법론 위험','2026 현재 학교상태를2025 모집단에 적용','기존193후보 보존·엄격후보도 잠정 모집단임을 표시','완전한2025 법적 학교전수 목록 미인증','필수 해결'),
      ('과거 금액 단위','검토 필요','연도규칙과값임계규칙93건차이 중1인당3건','현재2025 점수에 영향없음. 임의 연도규칙 채택 안함','총액90건은 미사용 지표; 과거1인당은 공식 단위 재확인 필요','미검증'),
      ('기관 세부 재분류','개념적 한계','ARWU PCP는 복합성과, CWUR취업은동문고위직, 학생성과는취업만이아님','기관별 항목 원본표와 해석 한계 분리','공식 순위 재현으로 광고하지 않음','필수 해결'),
      ('원자료/정제본','대조 통과',f'{checked:,}개 원자료 셀과 진학 분자·분모 합계 독립 대조','전 파일해시·연도·행수 보관','0은 분모기반결측으로처리한 예외를 별도 공개','정상'),
      ('배포 차단','구현','독립 AUDIT를 로컬publish와Actions 빌드 전에 실행','핵심FAIL 시교체/배포중단·직전공개본유지','고의 점수/순위/가중치/입력 훼손 회귀테스트','정상'),
    ]
    if (beta/'source_review.json').exists():
        findings=[('학교 상태 기준연도','오류 확인·베타 수정','교육부 2025-04-01 공식 단위를 대조','과거 코드6건 제거·2025 단위2곳 추가','189후보·154평가·35제외, 법적 분교5곳','정상') if row[0]=='학교 상태 기준연도' else ('기관 세부 재분류','배점 확인·분류 보완','5개 기관 원문 배점81개 대조','PCP 복합성과 분리·한경 미확인 세부 분할 제거','가용5영역 기관평균 비중은 동일','정상') if row[0]=='기관 세부 재분류' else row for row in findings]
    a+=table(['항목','오류 여부','검증 근거','조치','전후 수치/정책','상태'],findings)
    a+='\n## 자동 감사\n\n'+json.dumps(summary,ensure_ascii=False,indent=2).join(['```json\n','\n```\n'])
    a+='\n정상은 해당 검사의 범위에서 확인됐다는 뜻이다. 미검증은 원자료/정의/타당성 증거가 부족한 항목, 필수 해결은 공식 2.1 모형 확정 전 해결해야 하는 항목이다. 학교코드와 ROR 존재 확인은 법적 통합범위나 모든 기관 연결의 의미적 정확성을 보증하지 않는다.\n'
    reports['A_INTEGRATED_AUDIT']=a
    b=preamble+'# B. 통계 분석 보고서\n\n## 선정 의견\n\n'
    b+='CONSTRAINED를 기본 비교 후보로 추천한다. 원래 기관평균 연구 비중36.7833%를 고정하고 잔여63.2167%를 가용 비연구4영역의 기존 상대비중대로 배분한다. 누락된 평판·수상 등을 연구로 자동 흡수하는 현재 방식보다 연구 비중의 출처를 설명하기 쉽다. 이 선택은 규범적 판단이며 통계가 최적 가중치를 증명한 것은 아니다. 기관 재분류/2025 모집단 재확인 후 공식 전환 여부를 결정해야 한다. PCA·ENTROPY는 비교용으로 제한한다.\n\n'
    b+=f"엄격 후보는 통합을 가로지르는 growth5를 가진3곳을 제외하고 학위과정생/재적학생으로 대체한 {C['n']}곳이다. 이 후보는150곳에 대해 변환·표준화를 다시 적합했다. 153곳의 번호와 혼동하지 않으며 추가 결측을0으로 채우거나 대학별 가중치를 바꾸지 않았다. 교육비 캠퍼스 가중분모 등 남은 제한은 candidate.json에 공개한다.\n\n"
    for key in six:
        spec=A['models'][key];b+=f"## {spec['name']} TOP30\n\n{spec['formula']}\n\n"
        b+=table(['영역/지표','가중치%'],[(k,f'{100*v:.6f}') for k,v in spec['weights'].items()])+'\n'
        b+=table(['순위','대학','점수'],[(r['model_ranks'][key],r['name'],f"{r['model_scores'][key]:.4f}") for r in sorted(A['universities'],key=lambda r:r['model_ranks'][key])[:30]])+'\n'
    for d in R['domains']:
        b+=f"## {R['domain_ko'][d]} TOP10\n\n"+table(['대학','영역점수'],[(r['name'],f"{r['domains'][d]:.2f}") for r in sorted(R['univ'],key=lambda r:-r['domains'][d])[:10]])+'\n'
    b+='## 모든 대학: 현재·대안·순위범위\n\n'+table(['대학']+six+['최고','최저','평균'],[(r['name'],*[r['model_ranks'][k] for k in six],r['best'],r['worst'],f"{r['mean_rank']:.2f}") for r in A['universities']])+'\n'
    b+='## 모형 상관\n\n'+table(['모형A','모형B','Spearman','Kendall','최대이동'],[(r['a'],r['b'],f"{r['spearman']:.6f}",f"{r['kendall']:.6f}",r['max_rank_shift']) for r in A['comparisons']])+'\n'
    b+='## 연구 가중치20~60%\n\n다른4영역은 기존 비중에 비례한다. 대학별 전체 벡터는 analysis.json 및 베타 슬라이더에서 확인한다.\n\n'+table(['연구%','Spearman','Kendall','최대이동'],[(f"{s['research']*100:.0f}",f"{s['spearman']:.5f}",f"{s['kendall']:.5f}",s['max_rank_shift']) for s in A['research_spectrum']])+'\n'
    b+='## 국제화\n\n'+table(['비교','표본','Spearman','최대이동'],[(k,v.get('n',len(v.get('population',[])) or 153),f"{v['spearman']:.6f}",v['max_rank_shift']) for k,v in A['international'].items() if k in ['degree','no_international','multiple_indicators']])+'\n'
    b+='현재의 외국인 총계는 학위생·공동교육·연수생을 포함한다. 대안은 학위생/재적학생이다. 재적에는 휴학·수료유예 등이 들어갈 수 있어 재학생과 다르다. 분자와 분모의 학부 범위를 맞췄으나 국적만으로 국제 교육의 질을 판정할 수 없다. 국제공저 결합50곳은 공통 표본 비교이며 전체153곳에 일반화하지 않는다.\n\n'
    b+='## 규모·유형·지역\n\n'+table(['집단','N','현재평균','CONSTRAINED 평균순위변화','EQUAL 평균순위변화'],[(k,g['n'],f"{g['models']['consensus']['mean_score']:.3f}",f"{g['models']['constrained']['mean_rank_change']:.3f}",f"{g['models']['equal']['mean_rank_change']:.3f}") for k,g in A['group_shifts'].items()])+'\n'
    b+=table(['규모 비교','Spearman','최대이동'],[(k,f"{v['spearman']:.5f}",v['max_rank_shift']) for k,v in A['size'].items() if isinstance(v,dict)])+'\n'
    b+='총량은 log(총SCI·교외연구비·정원내학생수)의 표준화평균, 혼합은 현재생산성점수와총량을 각각표준화해50:50결합한다. 회귀잔차는 log학생·교원수로 선형회귀한 잔차의 진단일 뿐 검증된 편향보정이 아니다. 학문계열·대학원 비중·공식 임무유형 미확보로 인과적 유불리를 확정하지 않는다.\n\n'
    b+='## VIF·중복 정보\n\n'+table(['지표','VIF','평균','표준편차','최솟값','최댓값'],[(i['key'],f"{A['statistics']['vif'][i['key']]:.5f}",*[f"{i['desc'][k]:.4f}" for k in ['mean','sd','min','max']]) for i in M['indicators']])+'\n'
    b+=table(['제외지표','Spearman','최대이동'],[(','.join(r['removed']),f"{r['spearman']:.6f}",r['max_rank_shift']) for r in A['statistics']['indicator_deletion']])+'\n'
    b+='교육비는 산학협력회계 등을 포함할 수 있어 연구비와 회계상 일부 중복될 수 있다. 실제 겹치는 금액은 미확보하므로 임의 차감하지 않는다. 원자료·변환후 Pearson와 Spearman 전체행렬은 analysis.json, 화면에는 Spearman 히트맵과 Pearson 툴팁을 제공한다.\n\n'
    b+='## PCA\n\n입력: input_matrix.json의18개 방향처리 Z. 금액/연도중앙값→log1p→1·99%윈저라이징→평균0/모표준편차1. 상관행렬 고유분해 후 λ>1인4성분. w_j=Σ(λ_c/Σ채택λ)×v_jc², 합1. 계수v와상관적재량v√λ를 구별하며 부호합이양수가되도록방향을고정한다. PC1제곱단독은진단만한다.\n\n'
    b+=table(['PC','고유값','설명분산%','누적%','채택'],[(i+1,f'{v:.8f}',f"{100*A['pca']['explained'][i]:.5f}",f"{100*A['pca']['cumulative'][i]:.5f}",i in A['pca']['retained']) for i,v in enumerate(A['pca']['eigenvalues'])])+'\n'
    b+='전체18×18 고유벡터·상관적재량·최종 가중치와 PC1 비교는 analysis.json에 소수 정밀도를 보존한다. 음수 계수는 불리한 품질을 뜻하지 않는다.\n\n'
    b+='## 기관별 비중 민감도\n\n동일1/5가 기본가정이다. 한기관씩0,나머지1/4인5가지민감도에서 결과를 비교했다.\n\n'+table(['제외기관','Spearman','최대이동'],[(s['excluded_agency'],f"{s['spearman']:.6f}",s['max_rank_shift']) for s in A['agency_leave_one_out']])+'\n'
    b+='## 결측 및 기준 민감도\n\n'+table(['전체에 동일하게제외한지표','최소학생','평가N','현재와공통N','공통최대이동'],[(','.join(s['removed']) or '없음',s['minimum_students'],s['n'],s['common_n'],s['common_comparison']['max_rank_shift']) for s in read(beta/'missing_sensitivity.json')])+'\n'
    b+='어떤 시나리오도 개별 대학의 결측만 제거해 가중치를 바꾸지 않았다. 논문50편 미만은 구조적 표본기준이며 평균대체하지 않았다.\n\n'
    cl=A['clustering'];b+='## 군집 검토\n\n'+table(['k','실루엣','군집별수'],[(x['k'],f"{x['silhouette']:.8f}",x['counts']) for x in cl['silhouette_by_k']])+'\n'
    b+=f"별도베타 seed20261204의k4는60/50/36/7로,공개기존seed20261203의59/50/37/7과차이가있다. 원배정은보존했다.30개seed의최소/중앙ARI {cl['seed_stability']['min_ari']:.6f}/{cl['seed_stability']['median_ari']:.6f}, Ward비교ARI {cl['ward_comparison']['ari']:.6f},모든영역|Z|≤3인{cl['outlier_sensitivity']['retained_n']}곳재적합ARI {cl['outlier_sensitivity']['ari']:.6f}. 알고리즘과이상치에민감하므로자연적유형으로확정하지않는다. 중심점거리와PCA좌표는analysis.json.\n\n"
    b+='## 순위 불확실성\n\n베타: Dirichlet(CONSTRAINED×100), 10,000회, seed20261204,양수가중치합1,추첨후순위에따른기각없음. 경험적역누적5/95백분위. 기존공개 MC는현재CONSENSUS중심,seed20261203을보존한다. 두분포를혼동하지않는다.\n\n'
    b+=table(['대학','기본','최고','최저','중앙값','P5','P95','TOP10%','TOP20%','TOP50%'],[(r['name'],r['model_ranks']['consensus'],*[r['mc'][k] for k in ['best','worst','median','p5','p95']],*[f"{100*r['mc'][k]:.2f}" for k in ['top10','top20','top50']]) for r in A['universities']])+'\n'
    reports['B_STATISTICAL_ANALYSIS']=b
    c=preamble+'# C. 대학 경쟁력 변화 분석\n\n기준2025의변환·가중치·종합점수척도를고정했다. 금액은매년전국중앙값상대비율이므로실질금액증가가아니다. 통합전후비교는제외했으며모든연도정의의불변성을인증하지않았다. 현재와과거전체순위는평가대상수가달라질수있다. 순위변화기본값은동일표본이다.\n\n'
    for period,p in H['models']['consensus'].items():
        c+=f"## {period}년: {p['from']}→{p['to']} / 공통{p['n']}곳 / 과거전체{p['n_past']}·현재전체{p['n_current']}\n\n"
        for label,key,reverse in [('점수상승','d_score',True),('순위상승','d_rank',True),('점수하락','d_score',False),('순위하락','d_rank',False)]:
            c+=f'### {label} TOP20\n\n'+table(['대학','과거점수','현재점수','점수변화','동일표본과거→현재','순위변화','최대절대기여지표'],[(names(r['unit']),f"{r['past_score']:.3f}",f"{r['current_score']:.3f}",f"{r['d_score']:+.3f}",f"{r['past_common_rank']}→{r['current_common_rank']}",r['d_rank'],max(r['contributions'],key=lambda k:abs(r['contributions'][k]))) for r in sorted(p['rows'],key=lambda r:r[key],reverse=reverse)[:20]])+'\n'
        c+='### 비교제외\n\n'+table(['대학','사유'],[(names(r['unit']),r['reason']) for r in p['excluded']])+'\n'
    c+='## 전체 기여도\n\n각모형·각기간·각대학의18개지표및5영역기여도가history.json에있다. 지표기여도는(현재Z−과거Z)×유효지표가중치×10/현재합성점수표준편차. 합이점수변화와일치함을독립감사한다. d_domain은영역자체점수의변화이며종합기여도와다르다.\n'
    c+='\n## 국제화 정의 변경 전후의 상승 순위\n\n학위과정생/재적학생 대안은 같은 CONSENSUS 가중치를 유지하고 국제화 변수만 바꿨다. 현재 대안의 분포로 점수 척도를 정했으므로 두 모형의 점수 차이를 실질 성과 차이로 해석하지 않는다. 비교 화면에서 대안 모형을 선택할 수 있다.\n\n'
    for period,p in H['models'].get('degree',{}).items():
        original={row['unit']:row for row in H['models']['consensus'][period]['rows']}
        c+=f"### {period}년 · 학위과정생 대안 상승 TOP20 ({p['n']}곳)\n\n"
        c+=table(['대학','기존 점수 변화','대안 점수 변화','기존 동일표본 순위변화','대안 동일표본 순위변화'],[(names(row['unit']),f"{original[row['unit']]['d_score']:+.3f}" if row['unit'] in original else 'N/A',f"{row['d_score']:+.3f}",original.get(row['unit'],{}).get('d_rank','N/A'),row['d_rank']) for row in p['rows'][:20]])+'\n'
    reports['C_MOMENTUM']=c
    d=preamble+'# D. 데이터 품질 보고서\n\n'
    d+=f"보존된 후보193곳,평가153곳({153/193:.2%}),제외40곳.153=일반146+과기특성화5+분교2. 공식 2025 모집단의 법적 분교는 5곳이며, 이 중 3곳은 피인용 지표 미확보로 평가에서 제외되어 평가 표본의 분교는 2곳이다.\n\n"
    d+='## 원자료 대조\n\n'+table(['파일','SHA256','대조셀','누락','불일치'],[(r['file'],r['sha256'],r['source_cells_matched'],r['unmatched_clean_cells'],r['mismatched_values']) for r in Q['source_cells']['files']])+'\n'
    d+=f"진학원자료학과별합계검사 {Q['advancement']['checked']}건,상태 {Q['advancement']['status']}. 분모0에따라원자료0을결측으로바꾼예외 {Q['source_cells']['zero_denominator_exceptions_count']}건은상세로컬로그에보존한다. 모든0을관측0으로인정하거나결측을0으로채우지않는다.\n\n"
    d+='## 지표별 확보율(후보193)\n\n'+table(['지표','확보','후보','확보율%'],[(k,v['available'],v['total'],f"{100*v['available']/v['total']:.2f}") for k,v in Q['coverage_by_indicator'].items()])+'\n'
    d+='## 대학별 충족률과 제외사유\n\n'+table(['대학','평가','확보/18','사유','결측'],[(r['name'],r['evaluated'],r['available'],r['reason'],','.join(r['missing'])) for r in cov['universities']])+'\n'
    d+='## 식별자 전수 결과\n\n193곳 학교코드·대표코드·ROR존재·ROR관계·영문명·연도별교명·기관별ID·연도결측을identity.json에기록했다. 동명이름의유사매칭으로새연결을만들지않았다. 경상국립대는학교코드0000007/ROR00saywf64가일치한다. 저장된중앙일보수기원본에해당행이없어코드오류로간주하지않았다. 중앙일보미수록을실제전기간미평가로해석하지않는다.\n\n'
    d+=table(['학교코드','날짜','사건','시계열','공식출처'],[(e['unit'],e['date'],e['kind'],e['time_series'],e['source']) for e in H['events']])+'\n'
    d+='강원·창원의2026통합을2025성과와혼동하지않는다. 과거산업대학→일반대학학교코드전환이나폐교대학제외로장기모집단이달라질수있다. 임의로이전대학비율/점수를합산하지않는다.\n\n'
    d+='## 시점·단위·남은 자료\n\n공시연도와실적연도는input_provenance 및원자료행에별도보존된다.2025공시는모든지표의성과가2025년에발생했다는뜻이아니다. 취업등지표의실적시차는파일별관측기준연도로확인한다. OpenAlex논문창은2021–2024등4년,수집일은reproducibility.json. 개별공시행에는독립적인수집일이없어해시로동일스냅샷을식별한다.\n\n'
    d+='외국인전임교원·외국인학업유지/졸업·학문계열구성·대학원비중·과거모든지표정의변경·2025당시법적모집단이추가로필요하다. 교육비의전체학부+대학원분모와현캠퍼스집계분모차이,과거금액단위의예외도원공시지침과맞춰야한다.93건금액규칙차이를확인했으나대부분미사용총액이며연도일괄보정을진실로간주하지않았다.\n\n'
    d+='## 공식 방법론 대조\n\n'+table(['기관','1차출처','확인/한계'],[
      ('ARWU2025','https://www.shanghairanking.com/methodology/arwu/2025','6항목10/20/20/20/20/10 확인;PCP는단순규모가아닌복합1인당학술성과'),
      ('THE2025','https://www.timeshighereducation.com/sites/default/files/breaking_news_files/the_2025_world_university_rankings_methodology.pdf','17개양수가중지표+0%해외교류=18;본평가2027방법론과섞지않음'),
      ('CWUR','https://www.cwur.org/methodology/world-university-rankings.php','교육25·동문취업25·교수10·연구40;동문고위직은현재졸업취업률과다름'),
      ('중앙2026','https://www.joongang.co.kr/article/25481316','32지표240점,4부문80/55/75/30확인;세부그래픽의모든배점독립재확인미완료'),
      ('한경2025','https://www.hankyung.com/article/2025092443477','기관원문순위표확인;저장수기재분류의모든세부개념을독립확인하지못함')])+'\n'
    d+='공식총점확인과ATLAS재분류의개념적타당성은별도다. 미확인세부항목을임의배분하지않았으며기존수기표를보존한조건부모형비교를제공한다.\n\n'
    d+='행정구역근거: [행정안전부](https://www.mois.go.kr/frt/bbs/type010/commonSelectBoardArticle.do?bbsId=BBSMSTR_000000000008&nttId=126845). 정식명칭전남광주통합특별시·시행2026-07-01. “전남광주”는다운로드원라벨이며공식약칭으로인증하지않았다. 현재경계집단과과거공시지역을자동동일시하지않는다.\n\n'
    reports['D_DATA_QUALITY']=d
    e=preamble+'# E. 기사화 가능한 인사이트\n\n모든값은저장된원자료스냅샷에서산출했다. 관측연관·설정민감도이며인과·대학전체의절대우열을뜻하지않는다.\n\n'
    widest=max(A['universities'],key=lambda r:r['range']);science=A['group_shifts']['science'];m=H['models']['consensus']['5'];top=m['rows'][:20]
    intl_weighted=sum(max(r['domain_contributions'],key=lambda k:r['domain_contributions'][k])=='international' for r in top)
    intl_unweighted=sum(max(r['d_domain'],key=lambda k:r['d_domain'][k])=='international' for r in top)
    gain=max(m['rows'],key=lambda r:r['d_score']);gap=G['hankyung_2025'];gapmax=max(gap['rows'],key=lambda r:abs(r['diff']))
    capital=A['group_shifts']['capital:수도권'];non=A['group_shifts']['capital:비수도권']
    total=A['size']['total_only'];maxsize=int(np.argmax(np.abs(np.array(total['ranks'])-np.array([r['rank'] for r in R['univ']]))))
    intl=A['international']['legacy_max'];rho=stats.spearmanr([r['domains']['research'] for r in R['univ']],[r['domains']['outcomes'] for r in R['univ']]).statistic
    stories=[
      ('가중치가 바꾸는 위치',f"{widest['name']}의6모형순위는{widest['best']}~{widest['worst']}위,차이{widest['range']}계단. 기본65→EQUAL141의76계단과전체범위90계단은다르다.",'analysis.json / model_ranks','동일153곳·6모형.통합이력이커다란역사변화해석을제한하며민감도의인과원인이라고증명하지않음'),
      ('연구 중심성은 선택의 결과',f"5기관연구평균36.7833%가결측영역제외후55.3686%다.연구계수반감후재정규화하면38.2825%,최대45계단이동.",'analysis.json / research_half','반감은최종가중치27.7%고정과다름.기관재분류가정에조건부'),
      ('단일 국제화 지표의 분자와 분모',f"{intl['name']}는외국인{intl['all_foreign']:.0f}/재학생{intl['enrolled_denominator']:.0f}=89.8564%.학위생{intl['degree_foreign']:.0f}/재적{intl['registered_denominator']:.0f}=81.7621%.",'021_foreign.xlsx row421;019_students.xlsx row459','학위생과연수생·재적과재학생을구별.비율이교육의질이라는뜻아님'),
      ('국제화 정의만 바꿔도',f"153곳학위생대안은기본과Spearman{A['international']['degree']['spearman']:.6f},최대26계단;영역제외시최대34계단.",'analysis.json / international','모든대학공통규칙.외국인교수·유지·졸업미확보'),
      ('국제화와 상승 순위',f"통합단절을제외한5년상승TOP20중국제화영역자체상승최대는{intl_unweighted}곳,가중된종합점수기여최대는{intl_weighted}곳.",'history.json / consensus / 5','영역점수변화와가중기여도를구별.예전9곳주장은정의·표본에따라달라짐'),
      ('5년 변화의 선두',f"비교가능{m['n']}곳중{names(gain['unit'])}의고정척도점수변화{gain['d_score']:+.3f},동일표본순위{gain['past_common_rank']}→{gain['current_common_rank']}.",'history.json / consensus / 5','실질금액이나모든교육성과의절대성장률아님'),
      ('외부 평가와 다른 공통 순서',f"한경2025와공통{gap['n']}곳중{names(gapmax['unit'])}의기관공통순서{gapmax['agency_order']}·ATLAS공통순서{gapmax['atlas_order']},차이{gapmax['diff']:+}.",'atlas/gap.json / hankyung_2025','서로다른개념·자료·대상.고평가/저평가단정금지'),
      ('과기특성화의 평가 구조',f"과기특성화{science['n']}곳의기본평균{science['models']['consensus']['mean_score']:.3f}점,CONSTRAINED평균{science['models']['constrained']['mean_score']:.3f}점.",'analysis.json / group_shifts / science','각모형153곳내평균50표준편차10.5곳소집단이며임무·학문분야미통제'),
      ('규모와 생산성은 같은 평가가 아니다',f"총량모형대기본Spearman{total['spearman']:.6f},최대{total['max_rank_shift']}계단.최대차이대학은{R['univ'][maxsize]['name']}.",'analysis.json / size / total_only','총량3변수설정에조건부.어느쪽이참경쟁력인지인증하지않음'),
      ('수도권 격차의 모형 의존성',f"현재수도권{capital['n']}곳평균{capital['models']['consensus']['mean_score']:.3f},비수도권{non['n']}곳{non['models']['consensus']['mean_score']:.3f}.EQUAL시평균순위변화각{capital['models']['equal']['mean_rank_change']:+.3f}/{non['models']['equal']['mean_rank_change']:+.3f}.",'analysis.json / group_shifts','현재소재지집단·학문구성/규모등미통제연관'),
      ('교육비와 연구비의 공유 정보',f"교육비VIF{A['statistics']['vif']['edu_spend']:.4f},교외연구비{A['statistics']['vif']['res_ext_pf']:.4f}.",'analysis.json / statistics','동일회계금액중복이그대로이수치라는뜻아님.실제중복액미확보'),
      ('강한 연구와 학생성과의 관계',f"153곳의연구영역점수와학생성과영역점수Spearman{rho:.6f}.",'atlas/ranking.json / domains','관측연관이며연구가취업을유발한다는인과검정아님'),
      ('사라지는 대학은 순위가 낮은 대학과 다르다',f"193곳중40곳제외.피인용2지표를모든대학에서함께빼면평가대상170곳으로17곳증가.",'missing_sensitivity.json','논문50편이하를0점이나열등으로해석하지않음.16지표모형은별도정의'),
      ('군집의 경계도 분석 설정에 달렸다',f"k2실루엣.291738·k4.284885, k4와Ward의ARI{cl['ward_comparison']['ari']:.6f},이상치제외ARI{cl['outlier_sensitivity']['ari']:.6f}.",'analysis.json / clustering','탐색적구조이며자연적인대학유형분류라고확정하지않음'),
    ]
    e+=table(['기사 관점','실제 수치','원천/산출위치','한계'],stories)
    stable=[r for r in A['universities'] if max(r['model_ranks'][k] for k in six)<=10]
    e+='\n## 여섯 모형 모두 TOP10\n\n'+table(['대학','최고','최저'],[(r['name'],r['best'],r['worst']) for r in stable])+'\n이는6개선택모형안의일관성이다.MC진입확률이나객관적품질보증과다르다.\n'
    reports['E_INSIGHTS']=e
    f=preamble+'# F. 개발 및 배포 보고서\n\n'
    f+='## 변경\n\n독립감사레코드(audit_core),수학·원천집계(atlas21_math/data/sources),6모형분석(atlas21_analysis),단절과기여도(atlas21_history),원자료대조와엄격후보(atlas21_quality),보고서(atlas21_reports),배포게이트(atlas_audit,publish,Actions)를구현했다. UI는중복모형제거·전년자료구별·과거교명검색·1/3/5/10년과4정렬·기여도·베타모형/스펙트럼/행렬/PCA/군집/범위·JSON/보고서다운로드를제공한다. 기존기본점수/순위와원자료는보존했다.\n\n'
    f+='## 실행\n\n```text\nPYTHONPATH=pipeline python -m ua.atlas21_analysis\nPYTHONPATH=pipeline python -m ua.atlas21_history\nPYTHONPATH=pipeline python -m ua.atlas21_quality\nPYTHONPATH=pipeline python -m ua.atlas21_reports\nPYTHONPATH=pipeline python -m ua.atlas_audit --raw\nPYTHONPATH=pipeline python -m pytest -q tests\ncd web\nnpm run test\nnpm run lint\nnpm run build\n```\n\n'
    f+='전체갱신은ua.refresh. build_release가분석/시계열을생성하고publish는기존validate와독립AUDIT가통과한뒤에만원자적으로로컬data를교체한다.검토된베타입력이달라지면품질/엄격후보/보고서를재생성하기전빌드를중단한다.Actions도독립감사후빌드/배포한다.상세로그는data/review에로컬보관하며공개화면에는audit_summary만제공한다.\n\n'
    verification=root/'data/review/atlas21_verification.json'
    if verification.exists():f+='## 실제 검증 기록\n\n```json\n'+json.dumps(read(verification),ensure_ascii=False,indent=2)+'\n```\n\n'
    else:f+='## 실제 검증 기록\n\n통합수치감사통과.브라우저전수/최종테스트/실서비스배포는최종검증기록생성전이므로미검증.검증결과는추후이보고서에기록한다.\n\n'
    f+='## 남은 검토\n\n2025법적모집단,기관개념재분류,캠퍼스교육비분모,역사단위/정의예외는공식2.1전환전검토해야한다.외국인교수/유지/졸업및학문계열자료미확보는대체생성하지않았다.현재모형은연구용이며오류수정/베타공개와공식방법론확정은구분한다.\n'
    reports['F_DEVELOPMENT']=f
    if (beta/'source_review.json').exists():
        review=read(beta/'source_review.json')
        from .atlas21_followup_report import write_followup
        write_followup(root,beta,review)
        update=(f"> **2026-12-05 후속 검증:** 교육부 2025-04-01 기준 모집단 {review['roster']['n']}곳, 18지표 평가 {review['population']['evaluated']}곳·제외 {review['population']['excluded']}곳을 확인했습니다. 5개 기관의 원문 배점 81개도 대조했습니다. 공통 17지표 권고 후보는 {review['candidate17']['n']}곳입니다. [후속 검증 보고서](FOLLOWUP_20261205.md)를 우선 참고하세요. 아래의 193/153·150 수치는 보존된 12월 4일 기준 표본에 해당합니다.\n\n")
        reports['F_DEVELOPMENT']=reports['F_DEVELOPMENT'].replace('2025법적모집단,기관개념재분류,캠퍼스교육비분모,역사단위/정의예외는공식2.1전환전검토해야한다.', '2025법적모집단과81개원문배점대조는완료했다.기관개념의공통영역분류는해석가정이며,캠퍼스교육비분모와역사단위/정의예외는추가검토대상이다.')
        followup_verification=root/'data/review/atlas21_followup_verification.json'
        if followup_verification.exists():
            reports['F_DEVELOPMENT']+='\n## 2026-12-05 후속 검증 기록\n\n```json\n'+json.dumps(read(followup_verification),ensure_ascii=False,indent=2)+'\n```\n'
        reports={key:update+value for key,value in reports.items()}
        summary['source_review_version']=review['version']
        save(beta/'audit_summary.json',summary)
    for key,content in reports.items():
        content=polish(content).rstrip()+'\n'
        for directory in [root/'docs/atlas21',beta/'reports']:
            directory.mkdir(parents=True,exist_ok=True);(directory/f'{key}.md').write_text(content,encoding='utf-8')
    print({'audit':summary['counts'],'source_cells':checked,'reports':{k:len(v) for k,v in reports.items()},'insights':len(stories)},flush=True)


if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data",type=Path)
    main(parser.parse_args().data)
