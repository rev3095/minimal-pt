// 루틴 구성의 근거 문헌. 프로그램은 특정 매체의 루틴을 옮긴 것이 아니라,
// 아래 지침·메타분석의 처방 기준(빈도·주간 세트·부하)에 맞춰 직접 구성했다.
// 기준과 감사 결과는 docs/ROUTINE_SOURCES.md 에 있다.

import { WIKI_SOURCES } from './wikiSources';

export type SourceId =
  | 'acsm2026'
  | 'acsm2009'
  | 'volume2017'
  | 'freq2016'
  | 'load2021'
  | 'who2020'
  | 'nsca2019'
  | 'nsca_tech'
  | 'issn2017'
  | 'morton2018'
  | 'helms2014'
  | 'kdri'
  | 'rda_food'
  | 'refalo2023'
  | 'singer2024'
  | 'rest2016'
  | 'bell2023'
  | 'murphy2022'
  | 'iraki2019'
  | 'issn_creatine'
  | 'issn_caffeine'
  | 'aasm2015'
  | 'kdg2021'
  | 'williams2017'
  | 'moesgaard2022'
  | 'nsca_youth2009'
  | 'mcnulty2020'
  | 'acog2020'
  | 'aap2016'
  | 'roberts2020'
  | 'watson2018'
  | 'knhanes2022'
  | 'kdca_growth2017'
  | 'mfds_caffeine2015'
  | WikiSourceId;

/** 운동 백과(wiki.ts)에서 쓰는 종목별 근거 */
export type WikiSourceId =
  | 'schoenfeld2010'
  | 'kubo2019'
  | 'ridao2020'
  | 'maeo2021'
  | 'maeo2023'
  | 'plotkin2023'
  | 'contreras2015'
  | 'escamilla2000'
  | 'escamilla2001'
  | 'escamilla2006'
  | 'calatayud2015'
  | 'kotarsky2018'
  | 'snyder2009'
  | 'lehman2004'
  | 'oliveira2009'
  | 'schoenfeld2015h'
  | 'vandyk2019'
  | 'riemann2011'
  | 'kinoshita2023'
  | 'mcgill2010'
  | 'reinold2004'
  | 'rom2020'
  | 'pedrosa2022'
  | 'andersen2018'
  | 'campos2020'
  | 'larsen2025'
  | 'compendium2024';

export type SourceArea = 'training' | 'technique' | 'nutrition';

export interface Source {
  id: SourceId;
  /** 없으면 training */
  area?: SourceArea;
  /** 화면에 보이는 짧은 이름 */
  label: string;
  citation: string;
  url: string;
  /** 이 앱이 이 문헌에서 가져다 쓴 기준 */
  usedFor: string;
}

export const SOURCES: Source[] = [
  {
    id: 'acsm2026',
    label: 'ACSM 2026 저항운동 지침',
    citation:
      'American College of Sports Medicine Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews. Med Sci Sports Exerc. 2026.',
    url: 'https://journals.lww.com/acsm-msse/fulltext/2026/04000/american_college_of_sports_medicine_position.21.aspx',
    usedFor: '주요 근육군 주 2회 이상, 근비대는 부위당 주 10세트 안팎, 머신·프리웨이트·맨몸 모두 유효',
  },
  {
    id: 'acsm2009',
    label: 'ACSM 2009 진행 모델',
    citation:
      'Ratamess NA, et al. American College of Sports Medicine position stand. Progression models in resistance training for healthy adults. Med Sci Sports Exerc. 2009;41(3):687-708.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19204579/',
    usedFor: '목표 횟수를 1–2회 넘길 수 있으면 부하를 2–10% 올림 (앱은 약 5%, 최소 원판 단위)',
  },
  {
    id: 'volume2017',
    label: '주간 세트 수 메타분석',
    citation:
      'Schoenfeld BJ, Ogborn D, Krieger JW. Dose-response relationship between weekly resistance training volume and increases in muscle mass: a systematic review and meta-analysis. J Sports Sci. 2017;35(11):1073-1082.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/27433992/',
    usedFor: '부위당 주간 세트가 많을수록 근육 증가가 큼(5세트 미만 < 5–9세트 < 10세트 이상)',
  },
  {
    id: 'freq2016',
    label: '훈련 빈도 메타분석',
    citation:
      'Schoenfeld BJ, Ogborn D, Krieger JW. Effects of Resistance Training Frequency on Measures of Muscle Hypertrophy: A Systematic Review and Meta-Analysis. Sports Med. 2016;46(11):1689-1697.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/27102172/',
    usedFor: '같은 볼륨이면 부위당 주 2회가 주 1회보다 근비대에 유리',
  },
  {
    id: 'load2021',
    label: '부하·반복 수 리뷰',
    citation:
      'Schoenfeld BJ, Grgic J, Van Every DW, Plotkin DL. Loading Recommendations for Muscle Strength, Hypertrophy, and Local Endurance: A Re-Examination of the Repetition Continuum. Sports. 2021;9(2):32.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7927075/',
    usedFor: '복합 종목은 무겁게 5–10회, 보조·고립 종목은 8–15회로 반복 범위를 나눔',
  },
  {
    id: 'who2020',
    label: 'WHO 2020 신체활동 지침',
    citation: 'Bull FC, et al. World Health Organization 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med. 2020;54(24):1451-1462.',
    url: 'https://bjsm.bmj.com/content/54/24/1451',
    usedFor: '주 150–300분 중강도 유산소, 주 2일 이상 전신 근력 운동',
  },
  {
    id: 'nsca2019',
    label: 'NSCA 고령자 저항운동 성명',
    citation:
      'Fragala MS, et al. Resistance Training for Older Adults: Position Statement From the National Strength and Conditioning Association. J Strength Cond Res. 2019;33(8):2019-2052.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/31343601/',
    usedFor: '50대 이상은 회복을 고려해 빈도·볼륨 상한을 낮추고 머신·관절 친화 종목을 우선',
  },
  {
    id: 'nsca_tech',
    area: 'technique',
    label: 'NSCA 근력 트레이닝 교본',
    citation: 'Haff GG, Triplett NT, eds. Essentials of Strength Training and Conditioning. 4th ed. National Strength and Conditioning Association. Human Kinetics; 2016.',
    url: 'https://www.nsca.com/',
    usedFor: '종목별 자세 요령의 일반 원칙(중립 척추, 관절 정렬, 통제된 동작 범위). 문장은 앱이 직접 썼습니다',
  },
  {
    id: 'issn2017',
    area: 'nutrition',
    label: 'ISSN 단백질·운동 성명',
    citation: 'Jäger R, et al. International Society of Sports Nutrition Position Stand: protein and exercise. J Int Soc Sports Nutr. 2017;14:20.',
    url: 'https://jissn.biomedcentral.com/articles/10.1186/s12970-017-0177-8',
    usedFor: '운동하는 사람은 하루 1.4–2.0g/kg, 끼니당 20–40g을 3–4시간 간격으로',
  },
  {
    id: 'morton2018',
    area: 'nutrition',
    label: '단백질 섭취 메타분석',
    citation:
      'Morton RW, et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. Br J Sports Med. 2018;52(6):376-384.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28698222/',
    usedFor: '근력 운동 중 제지방 증가는 하루 약 1.6g/kg에서 정체(95% 신뢰구간 상한 2.2g/kg)',
  },
  {
    id: 'helms2014',
    area: 'nutrition',
    label: '감량기 영양 권고',
    citation:
      'Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. J Int Soc Sports Nutr. 2014;11:20.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/24864135/',
    usedFor: '감량은 주당 체중의 0.5–1%, 지방은 열량의 15–30%, 감량 중 단백질은 더 높게',
  },
  {
    id: 'kdri',
    area: 'nutrition',
    label: '한국인 영양소 섭취기준',
    citation: '보건복지부·한국영양학회. 한국인 영양소 섭취기준(2020, 2025 개정). 에너지적정비율.',
    url: 'https://www.kns.or.kr/',
    usedFor: '지방 에너지 비율 15–30%',
  },
  {
    id: 'rda_food',
    area: 'nutrition',
    label: '국가표준식품성분표',
    citation: '농촌진흥청 국립농업과학원. 국가표준식품성분표.',
    url: 'https://koreanfood.rda.go.kr/',
    usedFor: '식단 예시의 식품별 열량·단백질 근사치(반올림 값)',
  },
  // ── 운동 수행: 세트 강도·휴식·디로드 ──
  {
    id: 'refalo2023',
    label: '실패 지점 메타분석',
    citation:
      'Refalo MC, Helms ER, Trexler ET, Hamilton DL, Fyfe JJ. Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis. Sports Med. 2023;53(3):649-665.',
    url: 'https://doi.org/10.1007/s40279-023-01946-6',
    usedFor: '근비대에 세트를 실패까지 할 필요는 없음(차이 거의 없음). 실패와의 거리와 효과는 비선형일 수 있음',
  },
  {
    id: 'singer2024',
    label: '세트 간 휴식 메타분석',
    citation:
      'Singer A, et al. Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy. Front Sports Act Living. 2024;6:1429789.',
    url: 'https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2024.1429789/full',
    usedFor: '60초보다 긴 휴식이 근비대에 약간 유리, 90초를 넘어서는 추가 이득이 뚜렷하지 않음',
  },
  {
    id: 'rest2016',
    label: '휴식 1분 대 3분 실험',
    citation:
      'Schoenfeld BJ, et al. Longer Interset Rest Periods Enhance Muscle Strength and Hypertrophy in Resistance-Trained Men. J Strength Cond Res. 2016;30(7):1805-1812.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/26605807/',
    usedFor: '훈련 경력자에서 3분 휴식이 1분보다 근력·근비대 모두 더 큼 → 복합 종목은 2–3분',
  },
  {
    id: 'bell2023',
    label: '디로드 전문가 합의',
    citation:
      'Bell L, et al. Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach. Sports Med Open. 2023;9:87.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10511399/',
    usedFor: '디로드는 볼륨(세트·횟수)을 줄이고 실패에서 더 멀리 멈춤. 보통 4–8주마다 약 1주(간격 자체는 합의 없음)',
  },
  {
    id: 'williams2017',
    label: '주기화와 근력 메타분석',
    citation: 'Williams TD, Tolusso DV, Fedewa MV, Esco MR. Comparison of Periodized and Non-Periodized Resistance Training on Maximal Strength: A Meta-Analysis. Sports Med. 2017;47(10):2083-2100.',
    url: 'https://doi.org/10.1007/s40279-017-0734-y',
    usedFor: '주기화한 훈련이 1RM을 더 늘림(효과 크기 0.43). 물결형 주기화가 특히 유리',
  },
  {
    id: 'moesgaard2022',
    label: '볼륨을 맞춘 주기화 메타분석',
    citation:
      'Moesgaard L, et al. Effects of Periodization on Strength and Muscle Hypertrophy in Volume-Equated Resistance Training Programs: A Systematic Review and Meta-analysis. Sports Med. 2022;52(7):1647-1666.',
    url: 'https://doi.org/10.1007/s40279-021-01636-1',
    usedFor: '같은 볼륨이면 주기화는 근력만 조금 더 늘리고(0.31) 근비대에는 차이 없음 → 블록은 근력 목적에 권장',
  },
  // ── 여성·청소년·임신 ──
  {
    id: 'roberts2020',
    label: '근력 운동 성별 차이 메타분석',
    citation: 'Roberts BM, Nuckols G, Krieger JW. Sex Differences in Resistance Training: A Systematic Review and Meta-Analysis. J Strength Cond Res. 2020;34(5):1448-1460.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/32218059/',
    usedFor: '근육 증가율·하체 근력 증가율은 남녀 비슷, 상체 상대 근력 증가는 여성이 더 큼 → 성별로 볼륨을 바꾸지 않음',
  },
  {
    id: 'kdca_growth2017',
    area: 'nutrition',
    label: '2017 소아청소년 성장도표',
    citation: 'Kim JH, Yun S, Hwang SS, et al. The 2017 Korean National Growth Charts for children and adolescents: development, improvement, and prospects. Korean J Pediatr. 2018;61(5):135-149. (질병관리청·대한소아과학회)',
    url: 'https://doi.org/10.3345/kjp.2018.61.5.135',
    usedFor: '만 19세 미만 BMI 판정(5 미만 저체중, 85–95 과체중, 95 이상 비만)과 비교 화면의 10대 BMI 중앙값',
  },
  {
    id: 'mfds_caffeine2015',
    area: 'nutrition',
    label: '식약처 카페인 최대 일일섭취권고량',
    citation: '식품의약품안전처. 우리나라 카페인 섭취 안전한 수준 – 카페인 섭취량 평가 결과. 2015-06-30. (성인 400mg, 임산부 300mg, 어린이·청소년 체중 1kg당 2.5mg 이하)',
    url: 'https://impfood.mfds.go.kr/CFBBB02F02/getCntntsDetail?cntntsSn=281601',
    usedFor: '청소년 보충제 안내의 카페인 상한(체중 1kg당 하루 2.5mg)',
  },
  {
    id: 'knhanes2022',
    area: 'nutrition',
    label: '국민건강영양조사 2022 체성분(DXA)',
    citation: 'Hong YH, Kim H, Kim JH, et al. Percentage Body Fat Corresponding to Korean BMI Classification for Obesity in a Nationally Representative Population. Nutrients. 2026;18(12):1935. (KNHANES 2022·2023 DXA)',
    url: 'https://doi.org/10.3390/nu18121935',
    usedFor: '비교 화면의 연령대·성별 체지방률·BMI 평균과 표준편차(19세 이상). 골격근 비율은 이 체지방률에서 환산',
  },
  {
    id: 'mcnulty2020',
    label: '생리 주기와 운동 수행 메타분석',
    citation:
      'McNulty KL, et al. The Effects of Menstrual Cycle Phase on Exercise Performance in Eumenorrheic Women: A Systematic Review and Meta-Analysis. Sports Med. 2020;50(10):1813-1827.',
    url: 'https://doi.org/10.1007/s40279-020-01319-3',
    usedFor: '주기에 따른 수행 차이는 미미(초기 난포기에 아주 조금 낮을 수 있음), 근거 질 낮음 → 주기별 처방 대신 개인 반응에 맞춤',
  },
  {
    id: 'acog2020',
    label: '임신·출산 후 운동(ACOG)',
    citation: 'American College of Obstetricians and Gynecologists. Physical Activity and Exercise During Pregnancy and the Postpartum Period. ACOG Committee Opinion No. 804. Obstet Gynecol. 2020.',
    url: 'https://read.qxmd.com/read/32217980/physical-activity-and-exercise-during-pregnancy-and-the-postpartum-period-acog-committee-opinion-number-804',
    usedFor: '합병증이 없으면 임신 중 운동은 안전하고 권장, 시작 전 진료 권장, 운동하던 사람은 대체로 이어 갈 수 있음',
  },
  {
    id: 'watson2018',
    label: '폐경 후 고강도 근력 운동 RCT(LIFTMOR)',
    citation:
      'Watson SL, et al. High-Intensity Resistance and Impact Training Improves Bone Mineral Density and Physical Function in Postmenopausal Women With Osteopenia and Osteoporosis: The LIFTMOR Randomized Controlled Trial. J Bone Miner Res. 2018.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28975661/',
    usedFor: '전문가 감독 하 고강도 근력·충격 운동이 골밀도와 기능을 개선 → 감독이 필요한 정보로만 안내',
  },
  {
    id: 'nsca_youth2009',
    label: 'NSCA 청소년 저항운동 성명',
    citation:
      'Faigenbaum AD, et al. Youth Resistance Training: Updated Position Statement Paper From the National Strength and Conditioning Association. J Strength Cond Res. 2009;23(5 Suppl):S60-S79.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19620931/',
    usedFor: '적절히 설계하고 감독하면 청소년 근력 운동은 비교적 안전하고 이로움 → 지도자 감독, 자세 우선 안내',
  },
  {
    id: 'aap2016',
    area: 'nutrition',
    label: '청소년 비만·섭식장애 예방(AAP)',
    citation: 'Golden NH, Schneider M, Wood C; AAP Committee on Nutrition, et al. Preventing Obesity and Eating Disorders in Adolescents. Pediatrics. 2016.',
    url: 'https://doi.org/10.1542/peds.2016-1649',
    usedFor: '청소년의 다이어트는 비만·섭식장애 위험을 모두 키울 수 있음 → 열량 제한 대신 활동·가족 식사',
  },
  // ── 식단: 감량·증량 속도, 보충제, 생활 습관 ──
  {
    id: 'murphy2022',
    area: 'nutrition',
    label: '열량 부족과 근육 메타분석',
    citation:
      'Murphy C, Koehler K. Energy deficiency impairs resistance training gains in lean mass but not strength: A meta-analysis and meta-regression. Scand J Med Sci Sports. 2022;32(1):125-137.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/34623696/',
    usedFor: '하루 약 500kcal 부족이면 근력 운동을 해도 제지방이 늘지 않음 → 리컴포지션은 부족 폭을 작게',
  },
  {
    id: 'iraki2019',
    area: 'nutrition',
    label: '증량기 영양 리뷰',
    citation: 'Iraki J, Fitschen P, Espinar S, Helms E. Nutrition Recommendations for Bodybuilders in the Off-Season: A Narrative Review. Sports. 2019;7(7):154.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/31247944/',
    usedFor: '증량은 유지 열량보다 10–20% 더, 체중은 천천히(주당 체중의 약 0.25–0.5%). 경력이 많을수록 더 보수적으로',
  },
  {
    id: 'issn_creatine',
    area: 'nutrition',
    label: 'ISSN 크레아틴 성명',
    citation:
      'Kreider RB, et al. International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation in exercise, sport, and medicine. J Int Soc Sports Nutr. 2017;14:18.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5469049/',
    usedFor: '크레아틴 일수화물 하루 3–5g 유지, 건강한 성인에게 안전',
  },
  {
    id: 'issn_caffeine',
    area: 'nutrition',
    label: 'ISSN 카페인 성명',
    citation: 'Guest NS, et al. International society of sports nutrition position stand: caffeine and exercise performance. J Int Soc Sports Nutr. 2021;18:1.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7777221/',
    usedFor: '운동 약 60분 전 체중 1kg당 3–6mg. 9mg/kg 안팎에서는 부작용이 잦음',
  },
  {
    id: 'aasm2015',
    area: 'nutrition',
    label: '성인 수면 권고(AASM·SRS)',
    citation:
      'Watson NF, et al. Recommended Amount of Sleep for a Healthy Adult: A Joint Consensus Statement of the American Academy of Sleep Medicine and Sleep Research Society. Sleep. 2015;38(6):843-844.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/',
    usedFor: '성인은 규칙적으로 하루 7시간 이상 수면',
  },
  {
    id: 'kdg2021',
    area: 'nutrition',
    label: '한국인을 위한 식생활지침',
    citation: '보건복지부·농림축산식품부·식품의약품안전처. 한국인을 위한 식생활지침. 2021.',
    url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148886239',
    usedFor: '채소·과일 충분히, 덜 짜게·달게·기름지게, 물 충분히, 아침 거르지 않기, 술 절제',
  },
  ...WIKI_SOURCES,
];

export const sourcesIn = (area: SourceArea) => SOURCES.filter((s) => (s.area ?? 'training') === area);

const BY_ID = new Map(SOURCES.map((s) => [s.id, s]));
export const sourceById = (id: SourceId): Source => BY_ID.get(id)!;
