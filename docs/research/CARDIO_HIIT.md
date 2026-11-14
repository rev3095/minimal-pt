# 유산소·HIIT 조사 요약 (P7-M15)

조사일 2026-11-15. 앱의 가이드 › 유산소·HIIT 탭(`src/lib/cardio.ts`, `src/pages/GuideCardio.tsx`)의 근거입니다.
문헌 서지는 모두 PubMed(eutils)로 저자·학술지·권·쪽을 대조했습니다. 본문 전문은 읽지 못한 것이 많아, 수치는 초록과 신뢰할 만한 2차 요약에서 가져왔고 그렇다고 표시했습니다.

## 1. 30분 안에 칼로리를 최대로 태우려면

| 결론 | 근거 |
| --- | --- |
| 소모량은 거의 "강도 × 시간"이다. 30분이면 30분 내내 유지할 수 있는 가장 센 강도로, 큰 근육(다리·엉덩이)을 많이 쓰는 운동이 가장 많이 태운다. | 2024 Adult Compendium MET (Herrmann 2024) |
| 운동 후 초과 산소 소비(EPOC, "애프터번")는 운동 중 순 소모의 **6–15%** 정도로 작다. 체중 관리는 운동 중 소모의 누적이 주된 몫. | LaForgia 2006 리뷰(초록) |
| HIIT와 지속 유산소의 체지방·허리둘레 감소는 **비슷**했다(과체중·비만 성인, 13개 시험). HIIT는 시간이 약 40% 적게 들었다. | Wewege 2017 메타분석(초록) |
| 인터벌이 체지방량(kg)을 약간 더 줄였다는 메타분석도 있다(28.5% 더, 1.58 vs 1.13kg). 체지방률은 차이 없음. **학술지가 자료 추출 오류 우려(Expression of concern)를 표시**해 약하게만 인용. | Viana 2019 |

### 체중 기준 30분 소모(앱 계산식)

kcal/분 = MET × 3.5 × 체중(kg) ÷ 200 (Compendium 공식, 운동 백과와 같은 식). 70kg 예시:

| 활동 (Compendium 코드) | MET | 30분 kcal |
| --- | --- | --- |
| 빠르게 걷기 5.6–6.3km/h (17200) | 4.8 | 176 |
| 서킷 운동 보통 (02035) | 5.0 | 184 |
| 실내 자전거 101–125W (01224) | 6.8 | 250 |
| 오르막 걷기 6–10% (17035) | 7.0 | 257 |
| 서킷 운동 격렬, 휴식 짧게 (02040) | 7.5 | 276 |
| 조깅 편한 속도 (12020) | 7.5 | 276 |
| 달리기 약 10km/h (12050) | 9.3 | 342 |
| 스텝밀 (02065) | 9.3 | 342 |
| HIIT 격렬(버피·점프 스쿼트·타바타) (02214) | 11.0 | 404* |

\* HIIT는 30분 내내 그 강도를 유지할 수 없다. 실제 세션(워밍업·회복 포함)은 앱 계산으로 70kg 기준 약 230–280kcal로, 센 지속 유산소와 비슷하다.

MET는 평균적인 성인 기준이라 개인차가 크다(±20% 이상 가능). 앱은 "약 N kcal"로만 표시한다.

## 2. 대표 HIIT 프로토콜과 강도

| 방식 | 구성 | 강도 | 근거 |
| --- | --- | --- | --- |
| 10×1분 | 1분 세게 ↔ 1분 가볍게 × 10, 워밍업·마무리 포함 약 25–30분 | 최대 심박수 85–90% | Little 2010(원 연구는 8–12회·75초 휴식), Gibala 2012 리뷰가 10×60초 모델 설명 |
| 4×4분 | 4분 힘들게 ↔ 3분 가볍게(능동 회복) × 4 | 최대 심박수 90–95% | Helgerud 2007: 같은 일량의 지속 운동보다 최대 산소 섭취량 증가가 큼 |
| 타바타 | 20초 ↔ 10초 × 8 = 4분 | 원 연구는 자전거로 최대 산소 섭취량 **170%**. 집에서 하는 "타바타식"은 시간 구조만 빌린 것 | Tabata 1996 |

- 강도 기준(ACSM 2011): 중간 강도 = 최대 심박수 64–76%, 센 강도 = 77–95%. 말하기(대화 가능/몇 마디만), 힘듦 점수(0–10에서 중간 5–6, 센 7–8)도 함께 쓴다.
- 최대 심박수 추정 = 208 − 0.7 × 나이 (Tanaka 2001). 220 − 나이보다 중장년에서 덜 치우친다. 개인차가 커서 참고용.
- 빈도: 중간 강도 주 150–300분 또는 센 강도 주 75–150분(WHO 2020, ACSM 2011). HIIT는 주 2–3회, 사이에 하루 이상(일반적 실무 권고, 단일 근거 수치 아님 — 앱 판단).

## 3. 근력 + 유산소: 순서와 간섭

| 결론 | 근거 |
| --- | --- |
| 근력 먼저 → 유산소 나중이 **하체 근력**(동적) 증가가 약 6.9% 더 컸다. 근비대·최대 산소 섭취량·체지방률은 순서 무관. | Eddens 2018 메타분석(10개 연구) |
| 근력 먼저일 때 하체 1RM이 약 3.96kg 더 늘었고, 유산소 능력은 순서와 무관. | Murlasits 2018 메타분석 |
| 함께 해도 근비대·최대 근력은 줄지 않음(SMD −0.01, −0.06). **순발력**만 조금 덜 늚(SMD −0.28), 특히 같은 세션일 때. 3시간 이상 떼면 차이 없음(하위 분석, 근거 약함). | Schumann 2022 메타분석(43개 연구) |
| 간섭은 유산소의 종류·빈도·시간에 따라 다르고, 달리기가 자전거보다 하체 근력 간섭이 컸다. | Wilson 2012 메타분석 |

**목표별 권장(앱 문구)**
- 근력·근육이 목표: 근력 먼저, 유산소 나중(또는 다른 날·3시간 이상 간격). 같은 날 하체 근력이 있으면 유산소는 자전거·걷기.
- 체중 감량·건강이 목표: 순서는 편한 대로. 총 운동량과 꾸준함, 식단이 더 중요.
- 순발력(점프·스프린트)이 중요한 운동선수: 같은 세션에 섞지 않는다.

## 4. 앱에 넣은 30분 루틴

초보(과체중 포함)는 점프·달리기 없이 관절 부담이 적은 것만 넣었다(테스트로 확인).

| 루틴 | 구성 | 수준 |
| --- | --- | --- |
| 걷기 인터벌 30분 | 워밍업 5분 → (빠르게 걷기 2분 ↔ 보통 걷기 3분) × 4 → 천천히 걷기 3분·스트레칭 2분 | 초보 |
| 실내 자전거 인터벌 30분 | 워밍업 5분 → (1분 조금 세게 ↔ 1분 30초 가볍게) × 8 → 마무리 5분 | 초보 |
| 집 저충격 서킷 30분 | 워밍업 4분 → 의자 스쿼트·벽 팔굽혀펴기·빠르게 제자리 걷기·뒤로 런지·옆으로 걷기 (40초/15초) × 4바퀴, 바퀴 사이 1분 → 마무리 5분 | 초보 |
| 선 근력 · 후 유산소 30분 | 워밍업 4분 → 머신 서킷(레그 프레스·체스트 프레스·랫 풀다운 각 45초) × 4 → 실내 자전거 9분 → 마무리 4분 | 초보 |
| 10×1분 인터벌 | 워밍업 5분 → (1분 세게 ↔ 1분 가볍게) × 10 → 마무리 5분 | 중급 |
| 4×4분 인터벌 | 워밍업 5분 → (4분 힘들게 ↔ 3분 가볍게) × 4 → 마무리 3분 (약 33분) | 중급 |
| 집 타바타식 서킷 | 워밍업 6분 → (20초/10초 × 8) × 4동작, 묶음 사이 1분 걷기 → 마무리 5분 | 중급 |

칼로리 계산 규칙: 걷기·자전거처럼 속도·와트로 강도가 정해지는 구간은 구간별 MET, Compendium의 서킷·HIIT 코드처럼 짧은 휴식을 포함한 활동은 그 묶음의 운동·휴식 구간 모두에 같은 MET를 쓴다(앱 판단).

## 5. 안전

- **멈춰야 할 신호**: 가슴 통증·압박감, 심한 숨참, 어지러움·실신할 것 같음, 불규칙한 심장 박동, 식은땀. 계속되면 119. (ACSM 일반 안내 — 앱 문구는 요약)
- **의사 상담**: ACSM 2015 운동 전 확인 기준은 평소 활동량, 심장·대사(당뇨)·신장 질환이나 그 증상 유무, 원하는 강도를 본다. 증상이 있거나, 질환이 있는데 평소 운동하지 않던 사람이 센 강도를 시작하려면 먼저 의사와 상의. (Riebe 2015)
- **HIIT 위험**: 감독 하 심장 재활 환자에서 사고는 드묾 — 고강도 23,182시간당 1건, 중강도 129,456시간당 1건(사건 수가 적어 비교는 불확실). 혼자 하는 HIIT는 몸 상태가 좋을 때만. (Rognmo 2012, 초록·2차 요약)
- **과체중 초보**: 처음에는 걷기·자전거·저충격 서킷으로 관절을 보호하고 4주 이상 기초를 쌓은 뒤 HIIT. 이 기간과 "저충격 우선"은 실무 권고를 바탕으로 한 앱 판단이며, 이를 직접 비교한 시험은 찾지 못했다.

## 확인하지 못한 것

- Little 2010의 정확한 원 프로토콜(8–12회·75초 휴식)은 2차 자료로 확인. "10×1분, 1분 회복"은 Gibala 2012와 후속 연구의 형태.
- 운동 중단 신호 목록은 ACSM 지침의 일반 내용을 요약한 것으로, 이번에 원문 표와 줄 단위로 대조하지는 않았다.
- Viana 2019의 우려 표명 이후 정정 여부는 확인하지 못했다.

## 참고 문헌

1. Garber CE, et al. ACSM position stand: Quantity and quality of exercise… Med Sci Sports Exerc. 2011;43(7):1334-1359. PMID 21694556
2. Riebe D, et al. Updating ACSM's recommendations for exercise preparticipation health screening. Med Sci Sports Exerc. 2015;47(11):2473-2479. PMID 26473759
3. Bull FC, et al. WHO 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med. 2020;54(24):1451-1462.
4. Herrmann SD, et al. 2024 Adult Compendium of Physical Activities. J Sport Health Sci. 2024;13(1):6-12. https://pacompendium.com
5. LaForgia J, Withers RT, Gore CJ. Effects of exercise intensity and duration on the excess post-exercise oxygen consumption. J Sports Sci. 2006;24(12):1247-1264. PMID 17101527
6. Wewege M, et al. HIIT vs MICT on body composition in overweight and obese adults. Obes Rev. 2017;18(6):635-646. PMID 28401638
7. Viana RB, et al. Is interval training the magic bullet for fat loss? Br J Sports Med. 2019;53(10):655-664. PMID 30765340
8. Eddens L, van Someren K, Howatson G. The role of intra-session exercise sequence in the interference effect. Sports Med. 2018;48(1):177-188. PMID 28917030
9. Murlasits Z, Kneffel Z, Thalib L. The physiological effects of concurrent strength and endurance training sequence. J Sports Sci. 2018;36(11):1212-1219. PMID 28783467
10. Schumann M, et al. Compatibility of concurrent aerobic and strength training… Sports Med. 2022;52(3):601-612. PMID 34757594
11. Wilson JM, et al. Concurrent training: a meta-analysis examining interference of aerobic and resistance exercises. J Strength Cond Res. 2012;26(8):2293-2307. PMID 22002517
12. Little JP, et al. A practical model of low-volume high-intensity interval training… J Physiol. 2010;588(6):1011-1022. PMID 20100740
13. Gibala MJ, et al. Physiological adaptations to low-volume, high-intensity interval training in health and disease. J Physiol. 2012;590(5):1077-1084. PMID 22289907
14. Helgerud J, et al. Aerobic high-intensity intervals improve VO2max more than moderate training. Med Sci Sports Exerc. 2007;39(4):665-671. PMID 17414804
15. Tabata I, et al. Effects of moderate-intensity endurance and high-intensity intermittent training… Med Sci Sports Exerc. 1996;28(10):1327-1330. PMID 8897392
16. Tanaka H, Monahan KD, Seals DR. Age-predicted maximal heart rate revisited. J Am Coll Cardiol. 2001;37(1):153-156. PMID 11153730
17. Rognmo Ø, et al. Cardiovascular risk of high- versus moderate-intensity aerobic exercise in coronary heart disease patients. Circulation. 2012;126(12):1436-1440. PMID 22879367
