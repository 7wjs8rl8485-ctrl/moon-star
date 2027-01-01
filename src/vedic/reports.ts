/**
 * 유료 리포트 2종의 내용 (오락용)
 * 1) 평생 대운 정밀 리포트: 9개 대운 × 9개 작은 시기(81개) 풀이, 인생 황금기 TOP 3, 시기별 영역 영향
 * 2) 결혼·인연 리포트: 배우자 자리 정밀, 나밤샤(D9), 인연이 들어오기 쉬운 시기, 목성이 배우자 자리를 지나는 해
 * 무료·광고로 보는 내용과 겹치지 않게 나눴어요.
 */
import { type Chart, type Graha, type DashaPeriod, mahaDashas, antarDashas, siderealLongitude } from './engine';
import { GRAHA_KO, RASHI, DASHA_TEXT } from './texts';
import {
  HOUSE, dignity, DIGNITY_KO, houseOf, housesRuledBy, lordOfHouse, houseSign, navamsaSign, antarReading, dashaReading, SIGN_LORD,
} from './interpret';
import { j } from './josa';

const YEAR = 365.2425 * 86400000;
const DIG_SCORE = { exalted: 3, own: 2, friend: 1, neutral: 0, enemy: -1, debilitated: -2, node: 0 } as const;
const HOUSE_SCORE = [0, 2, 1, 0, 2, 2, -1, 2, -1, 2, 2, 1, -1];

const AREA_BY_HOUSE: Record<number, string> = {
  2: '돈을 모으고 가족을 챙기는 일', 4: '집, 이사, 부동산 같은 생활의 기반', 5: '연애, 자녀, 창작과 공부', 7: '결혼과 동업, 중요한 계약',
  9: '공부, 해외, 좋은 스승과의 인연', 10: '직업의 변화와 승진, 이름이 나는 일', 11: '수입이 늘고 바라던 것을 이루는 일',
};

export interface GoldenPeriod {
  lord: Graha;
  ageFrom: number;
  ageTo: number;
  start: Date;
  end: Date;
  score: number;
  why: string;
}

function periodScore(chart: Chart, g: Graha): { score: number; why: string } {
  const dg = dignity(g, chart.planets[g].rashi);
  const h = houseOf(chart, g);
  const rules = housesRuledBy(chart, g);
  let score = DIG_SCORE[dg] + HOUSE_SCORE[h] + (rules.some((r) => [5, 9, 10].includes(r)) ? 1 : 0) + (rules.some((r) => [6, 8, 12].includes(r)) ? -0.5 : 0);
  if (g === 'Jupiter' || g === 'Venus') score += 0.5;
  const parts: string[] = [];
  if (dg === 'exalted' || dg === 'own') parts.push(`${j(GRAHA_KO[g].name, '이')} ${DIGNITY_KO[dg].tag}에 있고`);
  parts.push(`'${HOUSE[h - 1].name}' 자리에 있어요`);
  if (rules.some((r) => [5, 9, 10].includes(r))) parts.push(`${rules.filter((r) => [5, 9, 10].includes(r)).map((r) => HOUSE[r - 1].name).join('·')} 쪽 일도 맡고 있어요`);
  return { score, why: parts.join(', ') + '.' };
}

export function goldenPeriods(chart: Chart): GoldenPeriod[] {
  const birth = chart.input.instant.getTime();
  return mahaDashas(chart)
    .filter((d) => d.end.getTime() > birth + 15 * YEAR && d.start.getTime() < birth + 85 * YEAR)
    .map((d) => {
      const { score, why } = periodScore(chart, d.lord);
      return {
        lord: d.lord, start: d.start, end: d.end, score, why,
        ageFrom: Math.max(0, Math.floor((d.start.getTime() - birth) / YEAR)),
        ageTo: Math.min(100, Math.floor((d.end.getTime() - birth) / YEAR)),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

export interface DashaChapter {
  lord: Graha;
  ageFrom: number;
  ageTo: number;
  start: Date;
  end: Date;
  title: string;
  body: string;
  areas: string[];
  antars: { lord: Graha; start: Date; end: Date; text: string; tone: 'good' | 'care' | 'even' }[];
}

export function dashaChapters(chart: Chart): DashaChapter[] {
  const birth = chart.input.instant.getTime();
  return mahaDashas(chart)
    .filter((d) => d.end.getTime() > birth && d.start.getTime() < birth + 100 * YEAR)
    .map((d: DashaPeriod) => {
      const r = dashaReading(chart, d);
      const rules = housesRuledBy(chart, d.lord);
      const h = houseOf(chart, d.lord);
      const areas = [...new Set([h, ...rules])].filter((x) => AREA_BY_HOUSE[x]).map((x) => AREA_BY_HOUSE[x]);
      const antars = antarDashas(d)
        .filter((a) => a.end.getTime() > birth)
        .map((a) => {
          const s = periodScore(chart, a.lord).score;
          return { lord: a.lord, start: a.start, end: a.end, text: antarReading(chart, d.lord, a), tone: (s >= 2 ? 'good' : s <= -1 ? 'care' : 'even') as 'good' | 'care' | 'even' };
        });
      return {
        lord: d.lord, ageFrom: r.ageFrom, ageTo: r.ageTo, start: d.start, end: d.end,
        title: DASHA_TEXT[d.lord].title, body: `${DASHA_TEXT[d.lord].summary} ${r.body} ${DASHA_TEXT[d.lord].tip}`, areas, antars,
      };
    });
}

// ───────── 결혼·인연 리포트 ─────────
const PARTNER_BY_SIGN = [
  '활발하고 솔직하며 먼저 이끄는 사람', '차분하고 다정하며 생활력이 있는 사람', '말이 잘 통하고 재치 있는 사람', '정이 많고 가정을 아끼는 사람',
  '당당하고 존재감 있는 사람', '꼼꼼하고 성실하게 챙겨 주는 사람', '세련되고 배려심 깊은 사람', '깊고 진지하며 한결같은 사람',
  '긍정적이고 넓은 세상을 보여 주는 사람', '책임감 있고 믿음직한 사람', '자유롭고 독특한 생각을 가진 사람', '따뜻하고 감수성이 풍부한 사람',
];

export interface LoveReport {
  partner: string[];
  navamsa: string[];
  timing: { from: Date; to: Date; label: string; why: string }[];
  jupiter: { from: Date; to: Date }[];
  advice: string[];
}

function jupiterInSign(sign: number, from: Date, years: number): { from: Date; to: Date }[] {
  const out: { from: Date; to: Date }[] = [];
  let t = from.getTime();
  const end = t + years * YEAR;
  let inside = Math.floor(siderealLongitude('Jupiter', new Date(t)) / 30) === sign;
  let start = inside ? new Date(t) : null;
  while (t < end) {
    t += 5 * 86400000;
    const now = Math.floor(siderealLongitude('Jupiter', new Date(t)) / 30) === sign;
    if (now && !inside) start = new Date(t);
    if (!now && inside && start) out.push({ from: start, to: new Date(t) });
    inside = now;
  }
  if (inside && start) out.push({ from: start, to: new Date(end) });
  // 역행으로 잠깐 나갔다 들어온 구간은 이어 붙여요
  const merged: { from: Date; to: Date }[] = [];
  for (const p of out) {
    const last = merged[merged.length - 1];
    if (last && p.from.getTime() - last.to.getTime() < 200 * 86400000) last.to = p.to;
    else merged.push({ ...p });
  }
  return merged;
}

export function loveReport(chart: Chart, now: Date): LoveReport {
  const P = chart.planets;
  const s7 = houseSign(chart, 7);
  const l7 = lordOfHouse(chart, 7);
  const occ = (Object.keys(P) as Graha[]).filter((g) => houseOf(chart, g) === 7);
  const partner = [
    `배우자의 자리가 ${RASHI[s7].ko}라서, 끌리는 상대는 ${PARTNER_BY_SIGN[s7]}이에요.`,
    `배우자 자리를 맡은 별 ${j(GRAHA_KO[l7].name, '은')} '${HOUSE[houseOf(chart, l7) - 1].name}' 자리에 있어서, ${HOUSE[houseOf(chart, l7) - 1].meet} 인연이 닿기 쉬워요. ${DIGNITY_KO[dignity(l7, P[l7].rashi)].line}`,
  ];
  if (occ.length) partner.push(`배우자 자리에 ${j(occ.map((g) => GRAHA_KO[g].name).join(', '), '이')} 있어요. 상대에게서 ${j(occ.map((g) => GRAHA_KO[g].theme.split(',')[0]).join(', '), '을')} 강하게 느끼거나, 관계에서 그 주제가 자주 나와요.`);
  else partner.push('배우자 자리에는 별이 없어요. 흔한 배치이고, 이럴 때는 배우자 자리를 맡은 별이 어디 있는지가 관계의 모습을 정해요.');
  const vd = dignity('Venus', P.Venus.rashi);
  partner.push(`사랑의 별 금성은 ${RASHI[P.Venus.rashi].ko}에 있어요(${DIGNITY_KO[vd].tag}). ${vd === 'exalted' || vd === 'own' ? '사랑에서 받는 복이 큰 배치예요.' : vd === 'debilitated' ? '기대를 낮추고 작은 표현을 자주 할수록 관계가 단단해져요.' : '서로의 취향을 맞춰 가는 연애가 잘 맞아요.'}`);

  const vNav = navamsaSign(P.Venus.longitude);
  const lNav = navamsaSign(P[l7].longitude);
  const navamsa = [
    `나밤샤는 별자리 하나를 다시 9칸으로 잘게 나눠서, 결혼한 뒤의 삶과 배우자를 따로 보는 차트예요.`,
    `이 차트에서 사랑의 별 금성은 ${RASHI[vNav].ko}에 있어요(${DIGNITY_KO[dignity('Venus', vNav)].tag}). ${['exalted', 'own', 'friend'].includes(dignity('Venus', vNav)) ? '결혼 뒤에 애정이 더 깊어지는 흐름이에요.' : '결혼 뒤 서로 맞춰 가는 시간이 필요하지만, 그만큼 정이 깊어져요.'}`,
    `배우자 자리를 맡은 ${j(GRAHA_KO[l7].name, '은')} 이 차트에서 ${RASHI[lNav].ko}에 있어요(${DIGNITY_KO[dignity(l7, lNav)].tag}).`,
  ];
  if (chart.ascendant) {
    const d9Lagna = navamsaSign(chart.ascendant.longitude);
    const d9Seventh = (d9Lagna + 6) % 12;
    navamsa.push(`이 차트의 첫인상 별자리는 ${RASHI[d9Lagna].ko}, 배우자 자리는 ${RASHI[d9Seventh].ko}예요. 결혼한 뒤의 배우자는 ${PARTNER_BY_SIGN[d9Seventh]}의 모습을 보이기 쉬워요.`);
  }

  // 인연 시기: 20~50세 사이, 7번째 주인·금성·라후·7번째 집 행성의 작은 시기
  const birth = chart.input.instant.getTime();
  const keys = new Set<Graha>([l7, 'Venus', 'Rahu', ...occ]);
  const timing: LoveReport['timing'] = [];
  for (const m of mahaDashas(chart)) {
    for (const a of antarDashas(m)) {
      const age = (a.start.getTime() - birth) / YEAR;
      if (age < 20 || age > 50 || a.end.getTime() < now.getTime() - 2 * YEAR) continue;
      if (keys.has(a.lord) || (keys.has(m.lord) && (a.lord === 'Jupiter' || a.lord === 'Venus'))) {
        const who = a.lord === l7 ? '배우자 자리를 맡은 별' : a.lord === 'Venus' ? '사랑의 별 금성' : a.lord === 'Rahu' ? '새 인연을 끌어오는 라후' : keys.has(a.lord) ? '배우자 자리에 있는 행성' : '';
        const mWho = m.lord === l7 ? `배우자 자리를 맡은 ${GRAHA_KO[m.lord].name}` : GRAHA_KO[m.lord].name;
        const why = who ? `${j(who, '이')} 시기를 맡아요.` : `${mWho}의 대운 안에서 복의 별 목성이 힘을 보태는 때예요.`;
        timing.push({ from: a.start, to: a.end, label: `${GRAHA_KO[m.lord].name} 대운 · ${GRAHA_KO[a.lord].name} 시기`, why });
      }
    }
  }

  const jupiter = jupiterInSign(s7, now, 13);
  const advice = [
    `${RASHI[s7].ko} 배우자 자리를 가진 사람은 ${PARTNER_BY_SIGN[s7]}과 함께할 때 가장 편안해요. 처음 끌림보다 오래 편한 사람을 눈여겨보세요.`,
    timing.length ? '아래 인연 시기에는 소개나 모임 제안을 가볍게 받아 보세요. 흐름이 열려 있을 때 움직이는 게 베딕의 지혜예요.' : '지금부터 50세 사이에 특별히 몰리는 시기는 없어요. 오히려 언제든 꾸준히 인연을 만들 수 있는 차트예요.',
  ];
  return { partner, navamsa, timing: timing.slice(0, 8), jupiter, advice };
}

export { SIGN_LORD };
