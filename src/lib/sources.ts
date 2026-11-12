// 루틴 구성의 근거 문헌. 프로그램은 특정 매체의 루틴을 옮긴 것이 아니라,
// 아래 지침·메타분석의 처방 기준(빈도·주간 세트·부하)에 맞춰 직접 구성했다.
// 기준과 감사 결과는 docs/ROUTINE_SOURCES.md 에 있다.

export type SourceId = 'acsm2026' | 'acsm2009' | 'volume2017' | 'freq2016' | 'load2021' | 'who2020' | 'nsca2019';

export interface Source {
  id: SourceId;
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
    usedFor: '50대 이상은 회복을 고려해 빈도·볼륨 상한을 낮춤',
  },
];

const BY_ID = new Map(SOURCES.map((s) => [s.id, s]));
export const sourceById = (id: SourceId): Source => BY_ID.get(id)!;
