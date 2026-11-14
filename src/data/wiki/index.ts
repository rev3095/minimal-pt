// 운동 백과 종목 데이터 묶음. 근육별 파일로 나눠 둔다.
import type { WikiEntry } from '../../lib/wiki';
import { BICEPS, TRICEPS } from './arms';
import { BACK } from './back';
import { CHEST } from './chest';
import { CALVES, CORE } from './core';
import { GLUTES } from './glutes';
import { HAMSTRINGS } from './hamstrings';
import { QUADS } from './quads';
import { SHOULDERS } from './shoulders';

export const WIKI_ENTRIES: WikiEntry[] = [...CHEST, ...BACK, ...SHOULDERS, ...QUADS, ...HAMSTRINGS, ...GLUTES, ...BICEPS, ...TRICEPS, ...CALVES, ...CORE];
