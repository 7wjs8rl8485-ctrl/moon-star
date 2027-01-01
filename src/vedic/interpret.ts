/**
 * 차트에 맞춰 문장이 달라지는 깊은 풀이 (오락용)
 * 고전 베딕 규칙(집 주인, 위계, 다샤, 요가, 고차라)을 쓰고, 문장은 한국 사용자에게 맞게 새로 썼어요.
 * 건강·돈은 단정하지 않고 '흐름'으로만 말해요.
 */
import {
  type Chart, type Graha, type DashaPeriod, siderealLongitude, mahaDashas, antarDashas, DASHA_YEARS,
} from './engine';
import { GRAHA_KO, RASHI } from './texts';
import { j } from './josa';

// ───────── 기본 규칙 ─────────
export const SIGN_LORD: Graha[] = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
const EXALT: Partial<Record<Graha, number>> = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };
const OWN: Partial<Record<Graha, number[]>> = { Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5], Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10] };
const FRIENDS: Partial<Record<Graha, Graha[]>> = {
  Sun: ['Moon', 'Mars', 'Jupiter'], Moon: ['Sun', 'Mercury'], Mars: ['Sun', 'Moon', 'Jupiter'], Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'], Venus: ['Mercury', 'Saturn'], Saturn: ['Mercury', 'Venus'],
};
const ENEMIES: Partial<Record<Graha, Graha[]>> = {
  Sun: ['Venus', 'Saturn'], Moon: [], Mars: ['Mercury'], Mercury: ['Moon'], Jupiter: ['Mercury', 'Venus'], Venus: ['Sun', 'Moon'], Saturn: ['Sun', 'Moon', 'Mars'],
};
const BENEFIC = new Set<Graha>(['Jupiter', 'Venus', 'Moon', 'Mercury']);

export type Dignity = 'exalted' | 'own' | 'friend' | 'neutral' | 'enemy' | 'debilitated' | 'node';
export function dignity(g: Graha, rashi: number): Dignity {
  if (g === 'Rahu' || g === 'Ketu') return 'node';
  if (EXALT[g] === rashi) return 'exalted';
  if (EXALT[g] !== undefined && (EXALT[g]! + 6) % 12 === rashi) return 'debilitated';
  if (OWN[g]?.includes(rashi)) return 'own';
  const lord = SIGN_LORD[rashi];
  if (FRIENDS[g]?.includes(lord)) return 'friend';
  if (ENEMIES[g]?.includes(lord)) return 'enemy';
  return 'neutral';
}
export const DIGNITY_KO: Record<Dignity, { tag: string; line: string }> = {
  exalted: { tag: '가장 힘센 자리', line: '이 행성이 가장 힘을 내는 자리(고양)라서 장점이 크게 드러나요.' },
  own: { tag: '제 집처럼 편한 자리', line: '자기 별자리에 있어서 편안하게 제 힘을 써요.' },
  friend: { tag: '친한 자리', line: '사이좋은 별의 별자리라 무리 없이 힘이 나와요.' },
  neutral: { tag: '보통 자리', line: '특별히 돕지도 막지도 않는 무난한 자리예요.' },
  enemy: { tag: '불편한 자리', line: '사이가 안 좋은 별의 별자리라, 이 분야는 한 번 더 신경 쓰면 좋아요.' },
  debilitated: { tag: '힘이 약해지는 자리', line: '힘이 약해지는 자리(쇠약)라서, 이 분야는 서두르지 않고 천천히 다지는 게 좋아요.' },
  node: { tag: '그림자 별', line: '실제로 보이는 별이 아니라, 달이 지나는 길이 만드는 그림자 점이에요.' },
};

/** 기준 궁(상승궁, 없으면 달 별자리) */
export function baseSign(chart: Chart): number {
  return chart.ascendant ? chart.ascendant.rashi : chart.planets.Moon.rashi;
}
export function houseOf(chart: Chart, g: Graha): number {
  return ((chart.planets[g].rashi - baseSign(chart) + 12) % 12) + 1;
}
export function houseSign(chart: Chart, house: number): number {
  return (baseSign(chart) + house - 1) % 12;
}
export function lordOfHouse(chart: Chart, house: number): Graha {
  return SIGN_LORD[houseSign(chart, house)];
}
export function housesRuledBy(chart: Chart, g: Graha): number[] {
  const out: number[] = [];
  for (let h = 1; h <= 12; h++) if (lordOfHouse(chart, h) === g) out.push(h);
  return out;
}

// ───────── 12개 집 ─────────
export const HOUSE = [
  { name: '나 자신', domain: '나 자신과 첫인상', soft: '타고난 매력과 자신감이 자연스럽게 드러나요.', hard: '스스로를 단련하며 강한 개성을 만들어 가요.', via: '자기 능력과 이름으로', meet: '내가 먼저 다가갈 때' },
  { name: '재물과 말', domain: '재물과 말, 가족', soft: '말에 힘이 있고 모으는 복이 있어요.', hard: '돈과 말을 아끼는 법을 배우며 단단해져요.', via: '저축과 말솜씨로', meet: '가족 소개나 식사 자리에서' },
  { name: '용기와 소통', domain: '용기와 소통, 형제', soft: '글과 말, 손재주로 기회를 만들어요.', hard: '용기와 추진력이 강해 경쟁에서 이기는 힘이 있어요.', via: '발로 뛰는 일과 소통으로', meet: '가까운 동네나 SNS, 짧은 여행에서' },
  { name: '집과 마음', domain: '집과 어머니, 마음의 안정', soft: '집과 가족에게서 편안함과 복을 얻어요.', hard: '마음의 안정을 스스로 만들어야 해서 오히려 내면이 깊어져요.', via: '집·부동산과 관련된 일로', meet: '집 근처나 가족 행사에서' },
  { name: '창작과 사랑', domain: '창작과 연애, 자녀, 공부', soft: '재치와 창의력이 빛나고 즐거움이 따라요.', hard: '연애와 창작에서 진지하게 파고드는 힘이 있어요.', via: '창작·교육·투자 감각으로', meet: '취미나 즐거운 모임에서' },
  { name: '일상과 경쟁', domain: '일상 업무와 경쟁, 컨디션', soft: '꾸준히 돕고 봉사하는 일에서 인정받아요.', hard: '경쟁과 어려움을 이겨 내는 힘이 강해요. 이 자리에서는 오히려 좋은 배치로 봐요.', via: '꾸준한 업무와 서비스로', meet: '직장이나 일하는 곳에서' },
  { name: '배우자와 동업', domain: '배우자와 동업, 계약', soft: '좋은 파트너를 통해 기회가 커져요.', hard: '관계에서 배우고 다듬으며 성숙해지는 배치예요.', via: '파트너와 거래로', meet: '소개나 공식적인 자리에서' },
  { name: '변화와 비밀', domain: '변화와 비밀, 물려받는 것', soft: '위기에서 뜻밖의 도움을 받는 복이 있어요.', hard: '큰 변화를 겪으며 다시 태어나듯 강해지는 배치예요.', via: '물려받거나 남의 자원을 다루는 일로', meet: '운명처럼 갑작스럽게' },
  { name: '행운과 스승', domain: '행운과 스승, 먼 여행, 신념', soft: '좋은 스승과 행운이 따르는 자리예요.', hard: '자기만의 신념을 세우기 위해 기존 생각에 질문을 던져요.', via: '배움과 해외, 멘토 덕분에', meet: '공부나 여행, 종교 모임에서' },
  { name: '직업과 명예', domain: '직업과 명예, 사회적 위치', soft: '일에서 이름이 나고 인정받기 쉬워요.', hard: '일에 대한 책임감이 강해 늦더라도 높은 자리에 올라요.', via: '직업과 명예로', meet: '일과 사회 활동에서' },
  { name: '얻음과 친구', domain: '수입과 친구, 바라는 것', soft: '사람들 덕분에 바라는 것을 이루기 쉬워요.', hard: '목표를 향한 집념이 강해서 결국 손에 넣어요. 이 자리에서는 좋은 배치로 봐요.', via: '인맥과 모임으로', meet: '친구의 친구나 모임에서' },
  { name: '휴식과 먼 곳', domain: '휴식과 해외, 비움', soft: '베풀고 쉬는 데서 마음의 복을 얻어요.', hard: '혼자만의 시간과 먼 곳에서 답을 찾는 배치예요.', via: '해외나 보이지 않는 곳에서', meet: '먼 곳이나 해외에서' },
];

const PLANET_FOCUS: Record<Graha, string> = {
  Sun: '이름과 자존심', Moon: '마음', Mars: '추진력', Mercury: '말과 머리', Jupiter: '행운과 배움',
  Venus: '사랑과 즐거움', Saturn: '책임과 인내', Rahu: '강한 욕망과 낯선 기회', Ketu: '내려놓음과 직관',
};

export interface PlacementReading {
  graha: Graha;
  house: number;
  dignity: Dignity;
  title: string;
  body: string;
}

export function placementReading(chart: Chart, g: Graha): PlacementReading {
  const h = houseOf(chart, g);
  const p = chart.planets[g];
  const dg = dignity(g, p.rashi);
  const H = HOUSE[h - 1];
  const kind = BENEFIC.has(g) ? 'soft' : 'hard';
  const rules = housesRuledBy(chart, g);
  let body = `${PLANET_FOCUS[g]}의 별이 ${H.domain}의 자리에 있어요. ${H[kind]} ${DIGNITY_KO[dg].line}`;
  if (rules.length) {
    body += ` 이 별은 ${andJoin(rules.map((r) => `'${HOUSE[r - 1].name}'`))} 쪽 일도 맡고 있어요. 그래서 그 일들이 ${H.name} 쪽과 엮이기 쉬워요.`;
  }
  if (g === 'Rahu' || g === 'Ketu') {
    const disp = SIGN_LORD[p.rashi];
    body += ` 그래서 머무는 별자리(${RASHI[p.rashi].ko})를 맡은 ${GRAHA_KO[disp].name}의 성격을 따라가요.`;
  }
  if (p.retrograde && g !== 'Rahu' && g !== 'Ketu') body += ' 태어날 때 이 별이 하늘에서 뒤로 가는 것처럼 보이던 때(역행)라, 이 분야를 한 번 더 돌아보며 깊이를 쌓는 힘이 있어요.';
  return { graha: g, house: h, dignity: dg, title: `${GRAHA_KO[g].name} · ${H.name}`, body };
}

// ───────── 대운(다샤) ─────────
function relation(a: Graha, b: Graha): 'friend' | 'enemy' | 'neutral' {
  if (a === b) return 'friend';
  const nodes = (x: Graha) => x === 'Rahu' || x === 'Ketu';
  if (nodes(a) || nodes(b)) return 'neutral';
  if (FRIENDS[a]?.includes(b)) return 'friend';
  if (ENEMIES[a]?.includes(b)) return 'enemy';
  return 'neutral';
}

export interface DashaReading {
  lord: Graha;
  start: Date;
  end: Date;
  ageFrom: number;
  ageTo: number;
  focus: string; // 한 줄 요약
  body: string;
}

const YEAR = 365.2425 * 86400000;

export function dashaReading(chart: Chart, d: DashaPeriod): DashaReading {
  const g = d.lord;
  const h = houseOf(chart, g);
  const H = HOUSE[h - 1];
  const dg = dignity(g, chart.planets[g].rashi);
  const rules = housesRuledBy(chart, g);
  const birth = chart.input.instant.getTime();
  const ageFrom = Math.max(0, Math.floor((d.start.getTime() - birth) / YEAR));
  const ageTo = Math.min(100, Math.floor((d.end.getTime() - birth) / YEAR));
  const ruleText = rules.length ? `있고, ${andJoin(rules.map((r) => `'${HOUSE[r - 1].name}'`))} 쪽 일도 맡고 있어요` : '있어요';
  let body = `${j(GRAHA_KO[g].name, '은')} 내 차트에서 '${H.name}' 자리에 ${ruleText}. 그래서 이 ${DASHA_YEARS[g]}년 동안은 ${H.domain}${rules.length ? `, 그리고 ${HOUSE[rules[0] - 1].domain}` : ''} 쪽 일이 삶의 중심으로 올라와요. `;
  body += dg === 'exalted' || dg === 'own'
    ? `${j(GRAHA_KO[g].name, '이')} ${DIGNITY_KO[dg].tag}에 있어서 이 시기의 좋은 면이 크게 살아나기 쉬워요.`
    : dg === 'debilitated'
      ? `${j(GRAHA_KO[g].name, '이')} ${DIGNITY_KO[dg].tag}에 있어서, 욕심을 줄이고 기초를 다질수록 결과가 좋아지는 시기예요.`
      : dg === 'enemy'
        ? `${j(GRAHA_KO[g].name, '이')} ${DIGNITY_KO[dg].tag}에 있어서, 계획을 한 번 더 점검하면 흔들림이 줄어요.`
        : dg === 'node'
          ? `${RASHI[chart.planets[g].rashi].ko}에 있는 ${j(GRAHA_KO[g].name, '은')} 그 별자리를 맡은 ${GRAHA_KO[SIGN_LORD[chart.planets[g].rashi]].name}의 성격을 따라가요.`
          : `${j(GRAHA_KO[g].name, '이')} ${DIGNITY_KO[dg].tag}에 있어서 무리 없이 흐름을 탈 수 있어요.`;
  if ([6, 8, 12].includes(h)) body += ` '${H.name}' 자리는 원래 쉽지 않은 자리라, 이 시기의 고비를 넘기면 그만큼 단단해져요.`;
  if ([1, 4, 7, 10].includes(h)) body += ' 내 삶의 중심 기둥 같은 자리라, 눈에 보이는 변화가 많아요.';
  if ([5, 9].includes(h)) body += ' 복을 부르는 자리라 노력에 비해 운이 잘 따라 주는 편이에요.';
  return { lord: g, start: d.start, end: d.end, ageFrom, ageTo, focus: `${H.domain} 중심`, body };
}

export function antarReading(chart: Chart, maha: Graha, a: DashaPeriod): string {
  const g = a.lord;
  const h = houseOf(chart, g);
  const rel = relation(maha, g);
  const dist = ((chart.planets[g].rashi - chart.planets[maha].rashi + 12) % 12) + 1;
  let s = `큰 시기 ${GRAHA_KO[maha].name} 안에서 ${j(GRAHA_KO[g].name, '이')} 작은 시기를 맡아, ${HOUSE[h - 1].domain} 쪽 일이 두드러져요. `;
  s += rel === 'friend' ? '두 행성이 사이가 좋아서 흐름이 부드럽게 이어져요.' : rel === 'enemy' ? '두 행성의 성격이 달라서 조율이 필요한 때예요. 큰 결정은 한 번 더 생각해 보세요.' : '두 행성이 서로 무난한 사이라 큰 굴곡 없이 지나가요.';
  if ([6, 8, 12].includes(dist)) s += ` ${rel === 'enemy' ? '게다가' : '다만'} 차트에서 두 별이 서로 어긋난 곳에 있어서 잠깐 버거울 수 있어요. 지나고 나면 정리가 돼요.`;
  else if ([1, 5, 9].includes(dist)) s += ` ${rel === 'enemy' ? '그래도' : '게다가'} 차트에서 두 별이 서로 돕는 곳에 있어서 좋은 기회가 겹치기 쉬워요.`;
  return s;
}

export function allDashaReadings(chart: Chart): DashaReading[] {
  const birth = chart.input.instant.getTime();
  return mahaDashas(chart)
    .filter((d) => d.end.getTime() > birth && d.start.getTime() < birth + 100 * YEAR)
    .map((d) => dashaReading(chart, d));
}
export { antarDashas };

// ───────── 요가 ─────────
export interface Yoga {
  name: string;
  roman: string;
  line: string;
}

/** 'A', 'B' → 'A'와 'B' (받침에 맞춰) */
function andJoin(items: string[]): string {
  if (items.length <= 1) return items[0] || '';
  return items.slice(0, -1).map((x) => j(x.replace(/'$/, ''), '과') .replace(/(과|와)$/, "'$1")).join(' ') + ' ' + items[items.length - 1];
}

export function findYogas(chart: Chart): Yoga[] {
  const out: Yoga[] = [];
  const P = chart.planets;
  const fromMoon = (g: Graha) => ((P[g].rashi - P.Moon.rashi + 12) % 12) + 1;
  const kendra = [1, 4, 7, 10];

  if (kendra.includes(fromMoon('Jupiter'))) {
    out.push({ name: '코끼리와 사자의 복', roman: 'Gaja Kesarī · 가자케사리', line: '행운의 별 목성이 달을 든든하게 받쳐 주는 자리에 있어요. 코끼리처럼 지혜롭고 사자처럼 용감해서, 사람들에게 좋은 말을 듣기 쉬워요.' });
  }
  if (P.Sun.rashi === P.Mercury.rashi) {
    out.push({ name: '똑똑한 말솜씨의 복', roman: 'Budha-Āditya · 부다아디탸', line: '태양과 수성이 나란히 있어요. 머리가 빨리 돌고, 말과 글로 인정받기 쉬워요.' });
  }
  if (P.Moon.rashi === P.Mars.rashi) {
    out.push({ name: '스스로 버는 힘', roman: 'Candra-Maṅgala · 찬드라 망갈라', line: '마음의 별 달과 행동의 별 화성이 함께 있어요. 마음먹은 걸 바로 실천하고, 내 힘으로 돈을 버는 재주가 있어요.' });
  }
  const MAHA: [Graha, string, string, string][] = [
    ['Mars', '앞장서는 리더의 복', 'Rucaka · 루차카', '용기와 리더십이 강해 앞장서는 사람이 돼요.'],
    ['Mercury', '똑똑한 사람의 복', 'Bhadra · 바드라', '말과 지식이 뛰어나 똑똑하다는 평을 받아요.'],
    ['Jupiter', '믿음 받는 어른의 복', 'Haṃsa · 함사', '지혜롭고 너그러워 사람들이 믿고 따르는 사람이 돼요.'],
    ['Venus', '풍요와 매력의 복', 'Mālavya · 말라비야', '매력과 감각이 뛰어나 풍요롭고 아름다운 삶을 누리기 쉬워요.'],
    ['Saturn', '큰 조직을 이끄는 복', 'Śaśa · 샤샤', '끈기와 조직력이 강해 큰 조직을 이끄는 힘이 있어요.'],
  ];
  if (chart.ascendant) {
    for (const [g, name, roman, line] of MAHA) {
      const dg = dignity(g, P[g].rashi);
      if ((dg === 'exalted' || dg === 'own') && kendra.includes(houseOf(chart, g))) {
        out.push({ name, roman, line: `${j(GRAHA_KO[g].name, '이')} 힘이 아주 센 곳에 있고, 내 차트의 중심 기둥에 서 있어요. ${line}` });
      }
    }
    // 라자 요가: 기둥 자리 주인과 복의 자리 주인이 함께 있을 때
    const kLords = new Set([1, 4, 7, 10].map((h) => lordOfHouse(chart, h)));
    const tLords = new Set([1, 5, 9].map((h) => lordOfHouse(chart, h)));
    const raja = new Set<string>();
    for (const a of kLords) for (const b of tLords) {
      if (a !== b && P[a].rashi === P[b].rashi) raja.add([a, b].sort().join('+'));
    }
    if (raja.size) {
      const [a, b] = [...raja][0].split('+') as Graha[];
      out.push({ name: '높은 자리에 오르는 복', roman: 'Rāja Yoga · 라자 요가', line: `노력을 맡은 별과 복을 맡은 별(${GRAHA_KO[a].name}·${GRAHA_KO[b].name})이 한자리에 모였어요. 애쓴 만큼 높은 자리와 인정으로 돌아오기 쉬워요. 인도 점성학에서 가장 반기는 조합 중 하나예요.` });
    }
    // 다나 요가: 재물 자리(2·11) 주인과 복의 자리(5·9) 주인이 함께
    const wealth = [2, 11].map((h) => lordOfHouse(chart, h));
    const luck = [5, 9].map((h) => lordOfHouse(chart, h));
    if (wealth.some((a) => luck.some((b) => a !== b && P[a].rashi === P[b].rashi))) {
      out.push({ name: '재물이 모이는 복', roman: 'Dhana Yoga · 다나 요가', line: '돈을 맡은 별과 복을 맡은 별이 한자리에 모였어요. 돈이 모이는 흐름을 타기 쉬워요.' });
    }
    // 비파리타 라자 요가: 6·8·12 주인이 6·8·12에
    const dusthana = [6, 8, 12];
    if (dusthana.some((h) => { const l = lordOfHouse(chart, h); return l !== 'Rahu' && dusthana.includes(houseOf(chart, l)) && houseOf(chart, l) !== h; })) {
      out.push({ name: '위기가 기회로 바뀌는 복', roman: 'Viparīta Rāja · 비파리타 라자', line: '힘든 일을 맡은 별이 또 다른 힘든 자리에 들어가, 나쁜 기운끼리 서로 힘을 빼는 배치예요. 어려운 일이 오히려 기회로 바뀌고, 늦게 크게 피는 사람이 많아요.' });
    }
  }
  // 달 양옆의 행성
  const others: Graha[] = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const second = others.some((g) => fromMoon(g) === 2);
  const twelfth = others.some((g) => fromMoon(g) === 12);
  if (second && twelfth) out.push({ name: '양쪽에서 돕는 복', roman: 'Durudharā · 두루다라', line: '마음의 별 달 양옆에 다른 별들이 있어요. 주변 사람들 도움으로 넉넉하게 지내기 쉬워요.' });
  else if (second) out.push({ name: '스스로 일어서는 복', roman: 'Sunaphā · 수나파', line: '마음의 별 달 바로 뒤에 다른 별이 있어요. 남의 덕보다 내가 쌓은 것으로 자리를 잡아요.' });
  else if (twelfth) out.push({ name: '품위 있는 자기 관리의 복', roman: 'Anaphā · 아나파', line: '마음의 별 달 바로 앞에 다른 별이 있어요. 품위가 있고 스스로를 잘 챙기는 사람이에요.' });
  // 고양된 행성
  for (const g of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as Graha[]) {
    if (dignity(g, P[g].rashi) === 'exalted' && !out.some((y) => !y.roman.startsWith('Ucca') && y.line.startsWith(j(GRAHA_KO[g].name, '이')))) {
      out.push({ name: `가장 센 ${GRAHA_KO[g].name}`, roman: 'Ucca · 고양', line: `${j(GRAHA_KO[g].name, '이')} 가장 힘을 내는 별자리에 있어요. ${GRAHA_KO[g].theme} 쪽에 타고난 강점이 있어요.` });
    }
  }
  return out;
}

// ───────── 올해 흐름 (목성·토성·라후 트랜짓) ─────────
const JUPITER_FROM_MOON = [
  '목성이 내 달 별자리 바로 위를 지나요. 마음이 넓어지지만 들뜨기 쉬우니 약속을 줄여요.',
  '목성이 돈과 가족의 자리를 지나요. 수입과 집안에 좋은 소식이 들어오기 쉬운 해예요.',
  '목성이 잠시 쉬어 가는 자리를 지나요. 크게 벌이기보다 지금 가진 것을 다듬어요.',
  '목성이 집과 마음의 자리를 지나요. 이사나 집안일에 신경 쓸 일이 생기기 쉬워요.',
  '목성이 기쁨의 자리를 지나요. 연애, 취미, 공부에 좋은 기운이 들어와요.',
  '목성이 일이 많아지는 자리를 지나요. 몸 리듬만 잘 지키면 무난히 지나가요.',
  '목성이 인연의 자리를 지나요. 좋은 사람을 만나거나 함께하는 일이 잘 풀리는 해예요.',
  '목성이 변화의 자리를 지나요. 무리한 투자보다 지키는 쪽이 좋아요.',
  '목성이 행운의 자리를 지나요. 배움, 여행, 도와주는 사람이 따르는 좋은 해예요.',
  '목성이 일의 자리를 지나요. 일이 커지지만 책임도 함께 커져요.',
  '목성이 바라는 것을 이루는 자리를 지나요. 한 해 중 가장 반가운 흐름이에요.',
  '목성이 쓰고 비우는 자리를 지나요. 베풀고 쉬면 다음 해가 가벼워져요.',
];
const SATURN_FROM_MOON = [
  '토성이 내 달 별자리 바로 위를 지나요. 7년 반 고비의 한가운데라 책임이 무겁지만, 그만큼 단단해지는 때예요.',
  '토성이 돈과 가족의 자리를 지나요. 7년 반 고비의 마무리라, 지출을 정리하면 흐름이 가벼워져요.',
  '토성이 노력이 열매 맺는 자리를 지나요. 애쓴 만큼 결과가 나오는 좋은 흐름이에요.',
  '토성이 집과 마음의 자리를 지나요. 마음이 편하도록 생활을 단순하게 해 보세요.',
  '토성이 기쁨의 자리를 지나요. 연애와 취미에 시간이 걸리니 서두르지 않는 게 좋아요.',
  '토성이 경쟁의 자리를 지나요. 경쟁에서 이기기 좋은 흐름이니 밀린 일을 정리해요.',
  '토성이 인연의 자리를 지나요. 관계에 책임이 커지고, 진지한 약속을 하기 쉬워요.',
  '토성이 변화의 자리를 지나요. 무리하면 지치기 쉬우니 쉬는 시간을 꼭 챙겨요.',
  '토성이 믿음과 방향의 자리를 지나요. 앞으로 갈 길을 다시 세우기 좋은 때예요.',
  '토성이 일의 자리를 지나요. 일의 무게가 커지지만 실력을 인정받는 때예요.',
  '토성이 바라는 것을 이루는 자리를 지나요. 꾸준히 해 온 것이 열매를 맺어요.',
  '토성이 쓰고 비우는 자리를 지나요. 7년 반 고비가 시작되는 때라, 정리하고 비우는 일부터 하면 좋아요.',
];

function nextSignChange(g: Graha, from: Date): Date | null {
  const start = Math.floor(siderealLongitude(g, from) / 30);
  let t = from.getTime();
  for (let i = 0; i < 1200; i++) {
    t += 86400000;
    if (Math.floor(siderealLongitude(g, new Date(t)) / 30) !== start) {
      // 하루 안으로 좁혀요
      let lo = t - 86400000;
      let hi = t;
      for (let k = 0; k < 12; k++) {
        const mid = (lo + hi) / 2;
        if (Math.floor(siderealLongitude(g, new Date(mid)) / 30) === start) lo = mid;
        else hi = mid;
      }
      return new Date(hi);
    }
  }
  return null;
}

export interface TransitReading {
  graha: Graha;
  sign: number;
  houseFromMoon: number;
  line: string;
  nextChange: Date | null;
}

export function transits(chart: Chart, now: Date): TransitReading[] {
  const moon = chart.planets.Moon.rashi;
  return (['Jupiter', 'Saturn', 'Rahu'] as Graha[]).map((g) => {
    const sign = Math.floor(siderealLongitude(g, now) / 30);
    const h = ((sign - moon + 12) % 12) + 1;
    const line = g === 'Jupiter' ? JUPITER_FROM_MOON[h - 1] : g === 'Saturn' ? SATURN_FROM_MOON[h - 1]
      : `욕심을 키우는 그림자 별 라후가 '${HOUSE[h - 1].name}' 자리를 지나요. ${[3, 6, 10, 11].includes(h) ? '낯선 기회를 잡기 좋은 흐름이에요.' : '이쪽에서 새로운 욕심이 커지기 쉬우니 속도를 조절해요.'}`;
    return { graha: g, sign, houseFromMoon: h, line, nextChange: nextSignChange(g, now) };
  });
}

// ───────── 영역별 풀이 ─────────
const ELEMENT_OF = (sign: number) => sign % 4; // 0 불, 1 흙, 2 바람, 3 물
const CAREER_BY_SIGN = [
  '스스로 길을 내는 일, 스포츠·군·경찰처럼 몸과 결단이 필요한 일', '금융, 음식, 뷰티, 부동산처럼 실물과 감각을 다루는 일',
  '미디어, 글, 영업, 교육처럼 말과 정보를 다루는 일', '돌봄, 교육, 요식업, 부동산처럼 사람을 품는 일',
  '경영, 공직, 예술, 무대처럼 앞에 서는 일', '분석, 의료 보조, 회계, 편집처럼 꼼꼼함이 필요한 일',
  '디자인, 법, 상담, 중개처럼 균형과 관계를 다루는 일', '연구, 심리, 보안, 투자처럼 깊이 파고드는 일',
  '교육, 출판, 여행, 법처럼 넓히고 가르치는 일', '관리, 공공, 건설, 대기업처럼 오래 쌓아 올리는 일',
  'IT, 과학, 사회사업, 플랫폼처럼 새롭고 여럿이 하는 일', '예술, 치유, 종교, 해외 관련처럼 마음과 상상을 다루는 일',
];
const LOVE_BY_VENUS_ELEMENT = [
  '사랑에 빠지면 직진해요. 설렘과 열정이 오래가도록 함께 새로운 일을 벌이는 연애가 잘 맞아요.',
  '천천히 믿음을 쌓는 사랑을 해요. 함께 먹고 쉬는 편안한 시간이 관계를 지켜 줘요.',
  '대화가 통해야 마음이 열려요. 웃음과 이야기가 끊이지 않는 관계가 오래가요.',
  '깊이 공감하고 보살피는 사랑을 해요. 감정을 솔직하게 나누는 관계에서 행복해요.',
];
const RHYTHM_BY_ELEMENT = [
  '에너지가 한꺼번에 타오르는 편이라, 바쁜 날 뒤에는 일부러 쉬는 날을 넣어 주면 좋아요.',
  '익숙한 생활 리듬이 무너지면 쉽게 지쳐요. 규칙적인 식사와 잠이 가장 큰 힘이 돼요.',
  '생각이 많아지면 몸까지 피곤해져요. 산책이나 가벼운 운동으로 머리를 비워 주세요.',
  '감정이 몸 상태에 바로 나타나는 편이에요. 마음이 편한 사람과 시간을 보내면 회복이 빨라요.',
];

/** 나밤샤(D9) 별자리: 결혼과 성숙한 운을 보는 차트 */
export function navamsaSign(longitude: number): number {
  return Math.floor(longitude / (30 / 9)) % 12;
}

export interface AreaReading {
  key: 'money' | 'love' | 'career' | 'rhythm';
  title: string;
  lines: string[];
}

function occupants(chart: Chart, h: number): Graha[] {
  return (Object.keys(chart.planets) as Graha[]).filter((g) => houseOf(chart, g) === h);
}

function lordLine(chart: Chart, h: number, label: string): string {
  const l = lordOfHouse(chart, h);
  const lh = houseOf(chart, l);
  const dg = dignity(l, chart.planets[l].rashi);
  return `${label}을 보는 자리는 ${RASHI[houseSign(chart, h)].ko}예요. 이 자리를 맡은 ${j(GRAHA_KO[l].name, '은')} '${HOUSE[lh - 1].name}' 자리에 있고, 그곳은 ${j(DIGNITY_KO[dg].tag, '이에요')}.`;
}

export function areaReadings(chart: Chart): AreaReading[] {
  const P = chart.planets;
  const out: AreaReading[] = [];

  // 재물
  {
    const l2 = lordOfHouse(chart, 2);
    const l11 = lordOfHouse(chart, 11);
    const lines = [
      lordLine(chart, 2, '재물'),
      `그래서 돈은 ${HOUSE[houseOf(chart, l2) - 1].via} 모으는 흐름이 잘 맞고, 수입은 ${HOUSE[houseOf(chart, l11) - 1].via} 들어오기 쉬워요.`,
    ];
    const occ = occupants(chart, 2).concat(occupants(chart, 11)).filter((g) => g !== 'Rahu' && g !== 'Ketu');
    if (occ.length) lines.push(`재물과 수입의 자리에 ${j(occ.map((g) => GRAHA_KO[g].name).join(', '), '이')} 있어서 ${j(occ.map((g) => GRAHA_KO[g].theme.split(',')[0]).join(', '), '과')} 관련된 일이 돈의 흐름과 이어져요.`);
    const jd = dignity('Jupiter', P.Jupiter.rashi);
    lines.push(jd === 'exalted' || jd === 'own' ? '복과 재물을 상징하는 목성이 힘센 자리에 있어서 길게 보면 넉넉해지는 흐름이에요.' : jd === 'debilitated' ? '목성이 힘이 약한 자리라, 큰 한 방보다 꾸준히 모으는 쪽이 더 잘 맞아요.' : '목성은 무난한 자리라, 계획을 세워 꾸준히 모을수록 결과가 좋아요.');
    out.push({ key: 'money', title: '재물의 흐름', lines });
  }
  // 연애·결혼
  {
    const l7 = lordOfHouse(chart, 7);
    const vd = dignity('Venus', P.Venus.rashi);
    const venusNav = navamsaSign(P.Venus.longitude);
    const l7Nav = navamsaSign(P[l7].longitude);
    const lines = [
      lordLine(chart, 7, '배우자'),
      `인연은 ${HOUSE[houseOf(chart, l7) - 1].meet} 만나기 쉬운 배치예요.`,
      `사랑의 별 금성이 ${RASHI[P.Venus.rashi].ko}에 있어요. ${LOVE_BY_VENUS_ELEMENT[ELEMENT_OF(P.Venus.rashi)]}`,
    ];
    const occ = occupants(chart, 7);
    if (occ.length) lines.push(`배우자의 자리에 ${j(occ.map((g) => GRAHA_KO[g].name).join(', '), '이')} 있어서, 상대에게서 ${occ.map((g) => GRAHA_KO[g].theme.split(',')[0]).join(', ')}의 느낌을 찾게 돼요.`);
    const navGood = (g: Graha, s: number) => ['exalted', 'own', 'friend'].includes(dignity(g, s));
    lines.push(`결혼 뒤의 삶을 보는 차트(나밤샤)에서는 사랑의 별 금성이 ${RASHI[venusNav].ko}, 배우자 자리를 맡은 ${j(GRAHA_KO[l7].name, '이')} ${RASHI[l7Nav].ko}에 있어요. ${navGood('Venus', venusNav) || navGood(l7, l7Nav) ? '결혼 뒤에 관계가 더 안정되고 깊어지는 흐름으로 봐요.' : '서로 맞춰 가는 시간이 필요하지만, 그만큼 단단한 관계가 되는 흐름이에요.'}`);
    if (vd === 'debilitated') lines.push('금성이 힘이 약한 자리라 사랑에 너무 많은 것을 기대하기보다, 작은 표현을 자주 하는 편이 관계를 지켜 줘요.');
    out.push({ key: 'love', title: '연애와 결혼', lines });
  }
  // 직업
  {
    const l10 = lordOfHouse(chart, 10);
    const s10 = houseSign(chart, 10);
    const lines = [
      lordLine(chart, 10, '직업'),
      `일은 ${HOUSE[houseOf(chart, l10) - 1].via} 인정받는 흐름이에요.`,
      `직업 자리가 ${RASHI[s10].ko}라서 ${CAREER_BY_SIGN[s10]}에 잘 맞아요.`,
    ];
    const occ = occupants(chart, 10);
    if (occ.length) lines.push(`직업의 자리에 ${j(occ.map((g) => GRAHA_KO[g].name).join(', '), '이')} 있어서 일에서 ${j(occ.map((g) => GRAHA_KO[g].theme.split(',')[0]).join(', '), '이')} 크게 드러나요.`);
    const sd = dignity('Saturn', P.Saturn.rashi);
    if (sd === 'exalted' || sd === 'own') lines.push('일의 끈기를 뜻하는 토성이 힘센 자리라, 오래 할수록 크게 쌓이는 경력운이에요.');
    out.push({ key: 'career', title: '직업과 일', lines });
  }
  // 컨디션 리듬 (건강 단정 없이)
  {
    const l1 = lordOfHouse(chart, 1);
    const lines = [
      `나 자신을 맡은 별 ${j(GRAHA_KO[l1].name, '이')} '${HOUSE[houseOf(chart, l1) - 1].name}' 자리에 있어요. ${RHYTHM_BY_ELEMENT[ELEMENT_OF(baseSign(chart))]}`,
      ...(ELEMENT_OF(P.Moon.rashi) !== ELEMENT_OF(baseSign(chart)) ? [`달이 ${RASHI[P.Moon.rashi].ko}에 있어서 ${RHYTHM_BY_ELEMENT[ELEMENT_OF(P.Moon.rashi)]}`] : []),
      '운세는 재미로 보는 것이고, 몸이 불편하면 꼭 전문가와 상담해 주세요.',
    ];
    out.push({ key: 'rhythm', title: '컨디션 리듬', lines });
  }
  return out;
}

export function basisNote(chart: Chart): string | null {
  return chart.ascendant ? null : '태어난 시간을 몰라서, 첫인상 별자리 대신 달이 있던 별자리를 기준으로 풀었어요.';
}
