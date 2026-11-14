// 3D 모델의 근육 구역(갈래)과 앱의 근육 이름을 잇는 표.
// 모델은 근육 갈래마다 구역이 나뉘어 있다(예: 상완이두근 장두·단두, 삼각근 앞·옆·뒤). 여기서 그 갈래들을
// 앱이 쓰는 세부 부위(Sub)로 묶고, 백과의 한국어 해부 이름(예: "대흉근 쇄골부")을 세부 부위로 바꾼다.
import type { Muscle } from '../types';
import type { Region } from './solve';

export type Sub =
  | 'pec_clav' | 'pec_sternal' | 'pec_abdominal' | 'pec_minor' | 'serratus'
  | 'delt_ant' | 'delt_lat' | 'delt_post' | 'supraspinatus' | 'infraspinatus' | 'teres_minor' | 'subscapularis'
  | 'lat' | 'trap_upper' | 'trap_mid' | 'trap_lower' | 'rhomboids' | 'teres_major' | 'levator_scapulae' | 'erector' | 'multifidus' | 'ql'
  | 'biceps_long' | 'biceps_short' | 'brachialis' | 'brachioradialis' | 'coracobrachialis'
  | 'triceps_long' | 'triceps_lat' | 'triceps_med' | 'anconeus' | 'forearm_flexors' | 'forearm_extensors'
  | 'rectus_abdominis' | 'ext_oblique' | 'int_oblique'
  | 'glute_max' | 'glute_med' | 'glute_min' | 'tfl' | 'iliopsoas'
  | 'rectus_femoris' | 'vastus_lat' | 'vastus_med' | 'vastus_int' | 'sartorius'
  | 'biceps_femoris' | 'semitendinosus' | 'semimembranosus' | 'adductors' | 'adductor_magnus'
  | 'gastrocnemius' | 'soleus' | 'tibialis_ant' | 'peroneals';

interface SubInfo {
  label: string;
  group: Muscle | 'other';
  /** 모델 구역 이름(끝의 _muscle 은 빼고 적음) */
  regions: string[];
  /** 겉에서 가려진 근육이면, 강조할 때 걷어 낼 덮개 [구역, 힘줄만?] */
  under?: [string, 'all' | 'tendon'][];
}

export const SUBS: Record<Sub, SubInfo> = {
  pec_clav: { label: '대흉근 쇄골부(윗가슴)', group: 'chest', regions: ['clavicular_head_of_pectoralis_major'] },
  pec_sternal: { label: '대흉근 흉골부(가운데 가슴)', group: 'chest', regions: ['sternocostal_head_of_pectoralis_major'] },
  pec_abdominal: { label: '대흉근 복부(아랫가슴)', group: 'chest', regions: ['abdominal_part_of_pectoralis_major'] },
  pec_minor: { label: '소흉근', group: 'chest', regions: ['pectoralis_minor'], under: [['sternocostal_head_of_pectoralis_major', 'all'], ['abdominal_part_of_pectoralis_major', 'all']] },
  serratus: { label: '전거근', group: 'chest', regions: ['serratus_anterior'] },
  delt_ant: { label: '삼각근 앞쪽', group: 'shoulders', regions: ['clavicular_part_of_deltoid'] },
  delt_lat: { label: '삼각근 옆쪽', group: 'shoulders', regions: ['acromial_part_of_deltoid'] },
  delt_post: { label: '삼각근 뒤쪽', group: 'shoulders', regions: ['scapular_spinal_part_of_deltoid'] },
  supraspinatus: { label: '극상근', group: 'shoulders', regions: ['supraspinatus'], under: [['descending_part_of_trapezius', 'all'], ['transverse_part_of_trapezius', 'all']] },
  infraspinatus: { label: '극하근', group: 'shoulders', regions: ['infraspinatus'] },
  teres_minor: { label: '소원근', group: 'shoulders', regions: ['teres_minor'] },
  subscapularis: { label: '견갑하근', group: 'shoulders', regions: ['subscapularis'] },
  lat: { label: '광배근', group: 'back', regions: ['latissimus_dorsi'] },
  trap_upper: { label: '승모근 상부', group: 'back', regions: ['descending_part_of_trapezius'] },
  trap_mid: { label: '승모근 중부', group: 'back', regions: ['transverse_part_of_trapezius'] },
  trap_lower: { label: '승모근 하부', group: 'back', regions: ['ascending_part_of_trapezius'] },
  rhomboids: { label: '능형근', group: 'back', regions: ['rhomboid_major', 'rhomboid_minor'], under: [['transverse_part_of_trapezius', 'all'], ['ascending_part_of_trapezius', 'all']] },
  teres_major: { label: '대원근', group: 'back', regions: ['teres_major'] },
  levator_scapulae: { label: '견갑거근', group: 'back', regions: ['levator_scapulae'], under: [['descending_part_of_trapezius', 'all']] },
  erector: { label: '척추기립근', group: 'back', regions: ['iliocostalis_lumborum', 'iliocostalis_thoracis', 'longissimus_thoracis', 'spinalis_thoracis'], under: [['latissimus_dorsi', 'tendon']] },
  multifidus: { label: '다열근', group: 'back', regions: ['multifidus_lumborum'], under: [['latissimus_dorsi', 'tendon'], ['iliocostalis_lumborum', 'all'], ['longissimus_thoracis', 'all']] },
  ql: { label: '요방형근', group: 'core', regions: ['quadratus_lumborum'], under: [['latissimus_dorsi', 'tendon'], ['iliocostalis_lumborum', 'all'], ['longissimus_thoracis', 'all']] },
  biceps_long: { label: '상완이두근 장두', group: 'biceps', regions: ['long_head_of_biceps_brachii'] },
  biceps_short: { label: '상완이두근 단두', group: 'biceps', regions: ['short_head_of_biceps_brachii'] },
  brachialis: { label: '상완근', group: 'biceps', regions: ['brachialis'] },
  brachioradialis: { label: '상완요골근', group: 'biceps', regions: ['brachioradialis'] },
  coracobrachialis: { label: '오훼완근', group: 'biceps', regions: ['coracobrachialis'] },
  triceps_long: { label: '상완삼두근 장두', group: 'triceps', regions: ['long_head_of_triceps_brachii'] },
  triceps_lat: { label: '상완삼두근 외측두', group: 'triceps', regions: ['lateral_head_of_triceps_brachii'] },
  triceps_med: { label: '상완삼두근 내측두', group: 'triceps', regions: ['medial_head_of_triceps_brachii'] },
  anconeus: { label: '주근', group: 'triceps', regions: ['anconeus'] },
  forearm_flexors: {
    label: '전완 굴곡근',
    group: 'other',
    regions: ['flexor_carpi_radialis', 'humeral_head_of_flexor_carpi_ulnaris', 'ulnar_head_of_flexor_carpi_ulnaris', 'palmaris_longus', 'humero_ulnar_head_of_flexor_digitorum_superficialis', 'radial_head_of_flexor_digitorum_superficialis', 'flexor_digitorum_profundus', 'flexor_pollicis_longus', 'superficial_head_of_pronator_teres'],
  },
  forearm_extensors: {
    label: '전완 신전근',
    group: 'other',
    regions: ['extensor_carpi_radialis_brevis', 'extensor_carpi_radialis_longus', 'humeral_head_of_extensor_carpi_ulnaris', 'ulnar_head_of_extensor_carpi_ulnaris', 'extensor_digitorum', 'extensor_digiti_minimi'],
  },
  rectus_abdominis: { label: '복직근', group: 'core', regions: ['rectus_abdominis'] },
  ext_oblique: { label: '외복사근', group: 'core', regions: ['external_abdominal_oblique'] },
  int_oblique: { label: '내복사근·복횡근(깊은 층)', group: 'core', regions: ['internal_abdominal_oblique'], under: [['external_abdominal_oblique', 'all']] },
  glute_max: { label: '대둔근', group: 'glutes', regions: ['gluteus_maximus'] },
  glute_med: { label: '중둔근', group: 'glutes', regions: ['gluteus_medius'] },
  glute_min: { label: '소둔근', group: 'glutes', regions: ['gluteus_minimus'], under: [['gluteus_medius', 'all']] },
  tfl: { label: '대퇴근막장근', group: 'glutes', regions: ['tensor_fasciae_latae'] },
  iliopsoas: { label: '장요근', group: 'other', regions: ['psoas_major', 'iliacus'] },
  rectus_femoris: { label: '대퇴직근', group: 'quads', regions: ['rectus_femoris'] },
  vastus_lat: { label: '외측광근', group: 'quads', regions: ['vastus_lateralis'] },
  vastus_med: { label: '내측광근', group: 'quads', regions: ['vastus_medialis'] },
  vastus_int: { label: '중간광근', group: 'quads', regions: ['vastus_intermedius'], under: [['rectus_femoris', 'all']] },
  sartorius: { label: '봉공근', group: 'other', regions: ['sartorius'] },
  biceps_femoris: { label: '대퇴이두근', group: 'hamstrings', regions: ['long_head_of_biceps_femoris', 'short_head_of_biceps_femoris'] },
  semitendinosus: { label: '반건양근', group: 'hamstrings', regions: ['semitendinosus'] },
  semimembranosus: { label: '반막양근', group: 'hamstrings', regions: ['semimembranosus'] },
  adductors: { label: '내전근', group: 'other', regions: ['adductor_longus', 'adductor_brevis', 'adductor_magnus', 'adductor_minimus', 'gracilis', 'pectineus'] },
  adductor_magnus: { label: '대내전근', group: 'other', regions: ['adductor_magnus', 'adductor_minimus'] },
  gastrocnemius: { label: '비복근', group: 'calves', regions: ['lateral_head_of_gastrocnemius', 'medial_head_of_gastrocnemius'] },
  soleus: { label: '가자미근', group: 'calves', regions: ['soleus'] },
  tibialis_ant: { label: '전경골근', group: 'other', regions: ['tibialis_anterior'] },
  peroneals: { label: '비골근', group: 'other', regions: ['fibularis_longus', 'fibularis_brevis'] },
};

/** 앱의 근육 카테고리 → 세부 부위 */
export const GROUP_SUBS: Record<Muscle, Sub[]> = {
  chest: ['pec_clav', 'pec_sternal', 'pec_abdominal'],
  back: ['lat', 'trap_mid', 'trap_lower', 'trap_upper', 'rhomboids', 'teres_major', 'erector'],
  shoulders: ['delt_ant', 'delt_lat', 'delt_post'],
  biceps: ['biceps_long', 'biceps_short', 'brachialis'],
  triceps: ['triceps_long', 'triceps_lat', 'triceps_med'],
  quads: ['rectus_femoris', 'vastus_lat', 'vastus_med', 'vastus_int'],
  hamstrings: ['biceps_femoris', 'semitendinosus', 'semimembranosus'],
  glutes: ['glute_max', 'glute_med'],
  calves: ['gastrocnemius', 'soleus'],
  core: ['rectus_abdominis', 'ext_oblique'],
};

/** 한국어 해부 이름에 든 낱말 → 세부 부위. 위에서부터 처음 맞는 줄을 쓴다(구체적인 것이 먼저) */
const NAME_RULES: [RegExp, Sub[]][] = [
  [/대흉근 (쇄골부|윗부분)/, ['pec_clav']],
  [/대흉근 (흉골·복부|아래쪽)/, ['pec_sternal', 'pec_abdominal']],
  [/대흉근/, ['pec_clav', 'pec_sternal', 'pec_abdominal']],
  [/삼각근 앞·뒤/, ['delt_ant', 'delt_post']],
  [/삼각근 앞/, ['delt_ant']],
  [/삼각근 옆/, ['delt_lat']],
  [/삼각근 뒤/, ['delt_post']],
  [/삼각근|어깨 주변/, ['delt_ant', 'delt_lat', 'delt_post']],
  [/상완삼두근 장두/, ['triceps_long']],
  [/상완삼두근/, ['triceps_long', 'triceps_lat', 'triceps_med']],
  [/상완이두근/, ['biceps_long', 'biceps_short']],
  [/상완근/, ['brachialis']],
  [/상완요골근/, ['brachioradialis']],
  [/광배근/, ['lat']],
  [/대원근/, ['teres_major']],
  [/능형근/, ['rhomboids']],
  [/승모근 상부/, ['trap_upper']],
  [/승모근 중·하부/, ['trap_mid', 'trap_lower']],
  [/승모근 중부/, ['trap_mid']],
  [/승모근 하부/, ['trap_lower']],
  [/승모근/, ['trap_upper', 'trap_mid', 'trap_lower']],
  [/견갑거근/, ['levator_scapulae']],
  [/극하근·소원근/, ['infraspinatus', 'teres_minor']],
  [/극상근/, ['supraspinatus']],
  [/극하근/, ['infraspinatus']],
  [/소원근/, ['teres_minor']],
  [/회전근개/, ['infraspinatus', 'teres_minor', 'supraspinatus']],
  [/전거근/, ['serratus']],
  // '비복근'에는 '복근'이 들어 있으므로 복근 규칙보다 먼저 본다
  [/비복근/, ['gastrocnemius']],
  [/척추기립근·다열근/, ['erector', 'multifidus']],
  [/복근·척추기립근/, ['rectus_abdominis', 'ext_oblique', 'erector']],
  [/척추기립근/, ['erector']],
  [/요방형근/, ['ql']],
  [/복직근·복사근/, ['rectus_abdominis', 'ext_oblique']],
  [/복직근/, ['rectus_abdominis']],
  [/복사근·복횡근|복횡근/, ['int_oblique']],
  [/복사근/, ['ext_oblique']],
  [/복근/, ['rectus_abdominis', 'ext_oblique']],
  [/대둔근/, ['glute_max']],
  [/중둔근/, ['glute_med']],
  [/소둔근/, ['glute_min']],
  [/둔근/, ['glute_max', 'glute_med']],
  [/대퇴근막장근/, ['tfl']],
  [/대퇴사두근/, ['rectus_femoris', 'vastus_lat', 'vastus_med', 'vastus_int']],
  [/햄스트링/, ['biceps_femoris', 'semitendinosus', 'semimembranosus']],
  [/대내전근/, ['adductor_magnus']],
  [/내전근/, ['adductors']],
  [/장요근/, ['iliopsoas']],
  [/가자미근/, ['soleus']],
  [/종아리/, ['gastrocnemius', 'soleus']],
  [/발목 주변/, ['tibialis_ant', 'peroneals']],
  [/전완 근육/, ['forearm_flexors', 'forearm_extensors']],
  [/전완|악력|손목/, ['forearm_flexors']],
];

/** "대흉근 쇄골부(가슴 윗부분)" → ['pec_clav'] */
export function subsOfName(name: string): Sub[] {
  for (const [re, subs] of NAME_RULES) if (re.test(name)) return subs;
  return [];
}

const norm = (k: string) => k.replace(/_muscles?$/, '');

/** 세부 부위 → 모델 구역 번호(양쪽) */
export function regionsOf(regions: Region[], sub: Sub): number[] {
  const want = new Set(SUBS[sub].regions);
  return regions.filter((r) => r.kind === 'muscle' && want.has(norm(r.key))).map((r) => r.i);
}

export interface Targets {
  primary: Sub[];
  synergists: Sub[];
  stabilizers: Sub[];
}

/** 백과 항목의 근육 이름(주동근·협응근·안정근) → 세부 부위. 같은 부위가 겹치면 앞 단계가 이긴다 */
export function targetsOf(m: { primary: string[]; synergists: string[]; stabilizers: string[] }, fallback: Muscle): Targets {
  const seen = new Set<Sub>();
  const take = (names: string[]) => {
    const out: Sub[] = [];
    for (const n of names) {
      for (const s of subsOfName(n)) {
        if (seen.has(s)) continue;
        seen.add(s);
        out.push(s);
      }
    }
    return out;
  };
  let primary = take(m.primary);
  if (primary.length === 0) {
    primary = GROUP_SUBS[fallback].filter((s) => !seen.has(s));
    for (const s of primary) seen.add(s);
  }
  return { primary, synergists: take(m.synergists), stabilizers: take(m.stabilizers) };
}

export interface Paint {
  /** 구역 번호 → 1 주동근, 2 협응근, 3 안정근 */
  levels: Map<number, 1 | 2 | 3>;
  /** 걷어 낼 덮개: 구역 번호 → 'all' | 'tendon' */
  peel: Map<number, 'all' | 'tendon'>;
}

/** 강조 색과, 속근육을 보이게 하려고 걷어 낼 덮개를 정한다 */
export function paintOf(regions: Region[], t: Targets, focus: Sub[] = []): Paint {
  const levels = new Map<number, 1 | 2 | 3>();
  const tiers: [Sub[], 1 | 2 | 3][] = [
    [t.stabilizers, 3],
    [t.synergists, 2],
    [t.primary, 1],
  ];
  for (const [subs, lv] of tiers) for (const s of subs) for (const i of regionsOf(regions, s)) levels.set(i, lv);
  const peel = new Map<number, 'all' | 'tendon'>();
  const byKey = new Map<string, number[]>();
  for (const r of regions) {
    const k = norm(r.key);
    byKey.set(k, [...(byKey.get(k) ?? []), r.i]);
  }
  // 주동근·협응근·지금 짚는 부위가 가려져 있으면 덮개를 걷는다(덮개 자신이 강조된 근육이면 그대로 둔다)
  for (const s of [...t.primary, ...t.synergists, ...focus]) {
    for (const [key, how] of SUBS[s].under ?? []) {
      for (const i of byKey.get(key) ?? []) {
        if (how === 'all' && levels.has(i)) continue;
        if (peel.get(i) !== 'all') peel.set(i, how);
      }
    }
  }
  return { levels, peel };
}
