/** 차트와 오늘 날짜로 화면에 보여 줄 풀이를 만들어요 */
import {
  type Chart, computeChart, currentDasha, antarDashas, moonHouseFrom, panchanga, rahuKalam,
  sadeSatiPhase, sunriseSunset, taraBala, CHANDRA_GOOD_HOUSES, mahaDashas, siderealLongitude,
} from './engine';
import { birthInstant, koreaWeekday, CITIES } from './korea';
import { MOON_HOUSE, TARA, WEEKDAY_LORD, GRAHA_KO } from './texts';

export interface Profile {
  name: string;
  date: string; // YYYY-MM-DD
  time: string | null; // HH:mm, 모르면 null
  /** 시간이 대략(앞뒤 1시간 안)인지 */
  approx?: boolean;
  /** 출생지 이름 (예: 경기 파주시) */
  city: string;
  /** 직접 검색해서 고른 곳이면 좌표와 시간대가 함께 저장돼요 */
  lat?: number;
  lon?: number;
  tz?: string;
}

export function chartFor(p: Profile): Chart {
  const city = cityOf(p);
  return computeChart({
    instant: birthInstant(p.date, p.time, city.tz),
    timeKnown: p.time !== null,
    timeSpreadMin: p.time === null ? 0 : p.approx ? 60 : 5,
    lat: city.lat,
    lon: city.lon,
  });
}

export function cityOf(p: Profile): { name: string; lat: number; lon: number; tz?: string } {
  if (p.lat != null && p.lon != null) return { name: p.city, lat: p.lat, lon: p.lon, tz: p.tz };
  return CITIES.find((c) => c.name === p.city) ?? CITIES[0];
}

export interface DailyReading {
  stars: number; // 1~5
  tara: (typeof TARA)[number];
  house: number;
  houseText: (typeof MOON_HOUSE)[number];
  todayNakshatra: number;
  paksha: 'shukla' | 'krishna';
  luckyColor: string;
  weekdayLord: string;
  avoid?: { start: Date; end: Date };
  best?: { start: Date; end: Date };
  sunrise?: Date;
  sunset?: Date;
  /** 해와 달의 각거리 (달 모양 그리기용) */
  elongation: number;
  tithiNumber: number; // 1~15
}

export function dailyReading(chart: Chart, now: Date, lat: number, lon: number): DailyReading {
  const pc = panchanga(now);
  const t = taraBala(chart.planets.Moon.nakshatra, pc.moon.nakshatra);
  const house = moonHouseFrom(chart.planets.Moon.rashi, pc.moon.rashi);
  let score = 3;
  score += TARA[t].good ? 1 : -1;
  score += CHANDRA_GOOD_HOUSES.includes(house) ? 1 : 0;
  if (house === 8 || house === 12) score -= 1;
  if (t === 8) score += 1;
  const stars = Math.max(1, Math.min(5, score));
  const wd = koreaWeekday(now);
  const lord = WEEKDAY_LORD[wd];

  // 오늘 한국 날짜의 0시부터 해 뜨는 시각을 찾아요
  const k = new Date(now.getTime() + 9 * 3600000);
  const midnight = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - 9 * 3600000);
  const ss = sunriseSunset(midnight, lat, lon);
  let avoid, best;
  const elongation = (((siderealLongitude('Moon', now) - siderealLongitude('Sun', now)) % 360) + 360) % 360;
  if (ss) {
    avoid = rahuKalam(ss.sunrise, ss.sunset, wd);
    // 아비지트 무후르타: 낮 길이를 15로 나눈 8번째 구간 (한낮). 전통적으로 수요일은 쓰지 않아요.
    if (wd !== 3) {
      const seg = (ss.sunset.getTime() - ss.sunrise.getTime()) / 15;
      best = { start: new Date(ss.sunrise.getTime() + seg * 7), end: new Date(ss.sunrise.getTime() + seg * 8) };
    }
  }
  return {
    stars,
    tara: TARA[t],
    house,
    houseText: MOON_HOUSE[house - 1],
    todayNakshatra: pc.moon.nakshatra,
    paksha: pc.paksha as 'shukla' | 'krishna',
    luckyColor: GRAHA_KO[lord].color,
    weekdayLord: GRAHA_KO[lord].name,
    avoid,
    best,
    sunrise: ss?.sunrise,
    sunset: ss?.sunset,
    elongation,
    tithiNumber: (pc.tithi % 15) + 1,
  };
}

export function lifePeriods(chart: Chart, now: Date) {
  const cur = currentDasha(chart, now);
  return {
    maha: cur.maha,
    antar: cur.antar,
    antars: antarDashas(cur.maha),
    next: mahaDashas(chart).find((d) => d.start >= cur.maha.end),
    all: mahaDashas(chart),
    sadeSati: sadeSatiPhase(chart.planets.Moon.rashi, now),
  };
}
