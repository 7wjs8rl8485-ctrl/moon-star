/**
 * 인도 달력(판창가): 날마다 해 뜨는 순간 기준으로 티티(음력일), 달의 별, 요가, 피할 시간을 계산해요.
 * 내 출생 차트와 겹쳐서 그날이 나에게 편한 날인지도 표시해요.
 */
import { type Chart, siderealLongitude, sunriseSunset, rahuKalam, taraBala, moonHouseFrom, NAKSHATRA_SPAN, TARA_GOOD } from './engine';

const norm360 = (x: number) => ((x % 360) + 360) % 360;

export const TITHI_NAMES = [
  '프라티파다', '드비티야', '트리티야', '차투르티', '판차미', '샤슈티', '삽타미', '아슈타미',
  '나바미', '다샤미', '에카다시', '드바다시', '트라요다시', '차투르다시',
];
export const YOGA_NAMES = [
  '비슈캄바', '프리티', '아유슈만', '사우바갸', '쇼바나', '아티간다', '수카르마', '드리티', '슐라',
  '간다', '브리디', '드루바', '뱌가타', '하르샤나', '바즈라', '싯디', '뱌티파타', '바리얀',
  '파리가', '시바', '싯다', '사디야', '슈바', '슈클라', '브라흐마', '인드라', '바이드리티',
];
const YOGA_HARD = new Set([0, 5, 8, 9, 12, 14, 16, 18, 26]);

export type Special = 'purnima' | 'amavasya' | 'ekadashi' | null;
export const SPECIAL_KO: Record<Exclude<Special, null>, { name: string; line: string }> = {
  purnima: { name: '보름', line: '달이 가득 찬 날이에요. 감사 인사, 마무리, 모임에 좋은 날로 여겨요.' },
  amavasya: { name: '그믐', line: '달이 보이지 않는 날이에요. 새 일보다 정리하고 쉬는 날로 여겨요.' },
  ekadashi: { name: '에카다시', line: '달의 11번째 날이에요. 인도에서는 가볍게 먹고 마음을 비우는 날로 지켜요.' },
};

export interface DayInfo {
  date: string; // YYYY-MM-DD (한국 날짜)
  weekday: number;
  sunrise?: Date;
  sunset?: Date;
  tithi: number; // 0~29
  tithiName: string;
  paksha: 'shukla' | 'krishna';
  nakshatra: number;
  yoga: number;
  yogaGood: boolean;
  elongation: number;
  special: Special;
  avoid?: { start: Date; end: Date };
  best?: { start: Date; end: Date };
  /** 내 차트 기준 */
  tara: number;
  taraGood: boolean;
  moonHouse: number;
}

/** 'YYYY-MM-DD' 한국 날짜의 0시(UTC 순간) */
function koreaMidnight(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) - 9 * 3600000);
}

export function dayInfo(date: string, lat: number, lon: number, chart: Chart): DayInfo {
  const mid = koreaMidnight(date);
  const ss = sunriseSunset(mid, lat, lon);
  const at = ss?.sunrise ?? new Date(mid.getTime() + 7 * 3600000);
  const sun = siderealLongitude('Sun', at);
  const moon = siderealLongitude('Moon', at);
  const elong = norm360(moon - sun);
  const tithi = Math.floor(elong / 12);
  const nak = Math.floor(moon / NAKSHATRA_SPAN);
  const yoga = Math.floor(norm360(moon + sun) / NAKSHATRA_SPAN);
  const weekday = new Date(mid.getTime() + 9 * 3600000).getUTCDay();
  const special: Special = tithi === 14 ? 'purnima' : tithi === 29 ? 'amavasya' : tithi === 10 || tithi === 25 ? 'ekadashi' : null;
  const tara = taraBala(chart.planets.Moon.nakshatra, nak);
  let avoid;
  let best;
  if (ss) {
    avoid = rahuKalam(ss.sunrise, ss.sunset, weekday);
    if (weekday !== 3) {
      const seg = (ss.sunset.getTime() - ss.sunrise.getTime()) / 15;
      best = { start: new Date(ss.sunrise.getTime() + seg * 7), end: new Date(ss.sunrise.getTime() + seg * 8) };
    }
  }
  return {
    date, weekday, sunrise: ss?.sunrise, sunset: ss?.sunset,
    tithi, tithiName: tithi === 14 ? '푸르니마' : tithi === 29 ? '아마바스야' : TITHI_NAMES[tithi % 15],
    paksha: tithi < 15 ? 'shukla' : 'krishna',
    nakshatra: nak, yoga, yogaGood: !YOGA_HARD.has(yoga), elongation: elong, special, avoid, best,
    tara, taraGood: TARA_GOOD[tara],
    moonHouse: moonHouseFrom(chart.planets.Moon.rashi, Math.floor(moon / 30)),
  };
}

export function monthDays(year: number, month: number): string[] {
  const n = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${year}-${String(month).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`);
}
