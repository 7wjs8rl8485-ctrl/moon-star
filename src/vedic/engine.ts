/**
 * 베딕(조티시) 차트 계산 엔진
 * - 행성 위치: astronomy-engine (MIT 라이선스)
 * - 아야남샤: 라히리(Lahiri, 인도 정부 공식) 근사식
 * - 라후/케투: 평균 달 교점
 * 오락용 운세 계산이며, 전문 점성 소프트웨어와 몇 분(각도) 차이가 날 수 있어요.
 */
import * as Astronomy from 'astronomy-engine';

export type Graha =
  | 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';

export const GRAHAS: Graha[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];

const DEG = Math.PI / 180;
const norm360 = (x: number) => ((x % 360) + 360) % 360;

/** 율리우스일 기준 J2000 이후 율리우스 세기 */
function centuriesSinceJ2000(date: Date): number {
  const jd = date.getTime() / 86400000 + 2440587.5;
  return (jd - 2451545.0) / 36525;
}

/**
 * 라히리(치트라팍샤) 아야남샤(도). 인도 달력개혁위원회(ICRC) 공식 정의:
 * 1956-03-21 0시(TT)에 23°15'00.658", 이후 IAU 2006 세차로 늘어나요.
 * 행성 위치가 '그날의 참 황도' 기준이라 장동(nutation)도 더해 같은 기준으로 맞춰요.
 */
const LAHIRI_T0 = (2435553.5 - 2451545.0) / 36525;
/** 스위스 에페메리스(JHora·아스트로세이지 등 인도 점성 앱 다수가 쓰는 계산기)의 라히리 값에 맞춘 보정 포함 */
const LAHIRI_AT_T0 = 23.250182778 - 0.004658035;
const precessionArcsec = (t: number) =>
  5028.796195 * t + 1.1054348 * t * t + 0.00007964 * t ** 3 - 0.000023857 * t ** 4;
export function lahiriAyanamsa(date: Date): number {
  const time = Astronomy.MakeTime(date);
  const t = time.tt / 36525;
  const mean = LAHIRI_AT_T0 + (precessionArcsec(t) - precessionArcsec(LAHIRI_T0)) / 3600;
  return mean + Astronomy.e_tilt(time).dpsi / 3600;
}

/** 평균 달 교점(라후) 열대 황경 */
function meanRahuTropical(date: Date): number {
  const t = centuriesSinceJ2000(date);
  return norm360(125.0445479 - 1934.1362891 * t + 0.0020754 * t * t + (t * t * t) / 467441);
}

const BODY: Partial<Record<Graha, Astronomy.Body>> = {
  Sun: Astronomy.Body.Sun,
  Mars: Astronomy.Body.Mars,
  Mercury: Astronomy.Body.Mercury,
  Jupiter: Astronomy.Body.Jupiter,
  Venus: Astronomy.Body.Venus,
  Saturn: Astronomy.Body.Saturn,
};

/** 열대(트로피컬) 황경, 지구 중심, 그날의 황도 기준 */
function tropicalLongitude(g: Graha, date: Date): number {
  if (g === 'Moon') return Astronomy.EclipticGeoMoon(date).lon;
  if (g === 'Rahu') return meanRahuTropical(date);
  if (g === 'Ketu') return norm360(meanRahuTropical(date) + 180);
  const vec = Astronomy.GeoVector(BODY[g]!, date, true);
  return Astronomy.Ecliptic(vec).elon;
}

/** 사이더리얼(베딕) 황경 */
export function siderealLongitude(g: Graha, date: Date): number {
  return norm360(tropicalLongitude(g, date) - lahiriAyanamsa(date));
}

/** 역행 여부 (하루 전후 위치 비교). 라후·케투는 늘 역행 */
export function isRetrograde(g: Graha, date: Date): boolean {
  if (g === 'Rahu' || g === 'Ketu') return true;
  if (g === 'Sun' || g === 'Moon') return false;
  const a = tropicalLongitude(g, new Date(date.getTime() - 43200000));
  const b = tropicalLongitude(g, new Date(date.getTime() + 43200000));
  let d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d < 0;
}

/** 사이더리얼 상승궁(라그나). 위도·경도는 도 단위, 동경 +, 북위 + */
export function siderealAscendant(date: Date, lat: number, lon: number): number {
  const gast = Astronomy.SiderealTime(date); // 시간 단위
  const ramc = norm360(gast * 15 + lon) * DEG;
  const eps = Astronomy.e_tilt(Astronomy.MakeTime(date)).tobl * DEG;
  const phi = lat * DEG;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)));
  return norm360(asc / DEG - lahiriAyanamsa(date));
}

// ───────── 라시(별자리) · 낙샤트라 ─────────

export const NAKSHATRA_SPAN = 360 / 27; // 13°20'

/** 낙샤트라 지배 행성 순서 (아슈위니=케투부터 9개 반복) */
export const DASHA_ORDER: Graha[] = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
export const DASHA_YEARS: Record<Graha, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};

export interface Placement {
  graha: Graha;
  longitude: number; // 사이더리얼 0~360
  rashi: number; // 0=메샤(양) … 11=미나(물고기)
  degreeInRashi: number;
  nakshatra: number; // 0=아슈위니 … 26=레바티
  pada: number; // 1~4
  retrograde: boolean;
}

export function placementOf(graha: Graha, longitude: number, retrograde = false): Placement {
  const nak = Math.floor(longitude / NAKSHATRA_SPAN);
  const within = longitude - nak * NAKSHATRA_SPAN;
  return {
    graha,
    longitude,
    rashi: Math.floor(longitude / 30),
    degreeInRashi: longitude % 30,
    nakshatra: nak,
    pada: Math.floor(within / (NAKSHATRA_SPAN / 4)) + 1,
    retrograde,
  };
}

export function nakshatraLord(nakshatra: number): Graha {
  return DASHA_ORDER[nakshatra % 9];
}

// ───────── 출생 차트 ─────────

export interface BirthInput {
  /** 출생 순간 (UTC 기준 Date) */
  instant: Date;
  /** 출생 시간을 알면 true */
  timeKnown: boolean;
  /** 입력한 시각이 앞뒤로 몇 분 틀릴 수 있는지 (정확=5, 대략=60) */
  timeSpreadMin?: number;
  lat: number;
  lon: number;
}

export interface Chart {
  input: BirthInput;
  planets: Record<Graha, Placement>;
  /** 출생 시간을 알 때만 */
  ascendant?: Placement;
  /** 입력 시각이 조금 달라지면 상승궁 별자리가 바뀔 수 있을 때, 가능한 별자리들 */
  ascendantCandidates?: number[];
  /** 입력 시각 범위 안에서 달 낙샤트라가 바뀔 수 있을 때, 가능한 낙샤트라들 */
  moonCandidates?: number[];
  /** 출생 시간을 모를 때: 그날 0시~24시 사이 달 별자리·낙샤트라가 바뀌는지 */
  moonUncertain?: { rashiChanges: boolean; nakshatraChanges: boolean; possibleNakshatras: number[] };
}

export function computeChart(input: BirthInput): Chart {
  const planets = {} as Record<Graha, Placement>;
  for (const g of GRAHAS) {
    planets[g] = placementOf(g, siderealLongitude(g, input.instant), isRetrograde(g, input.instant));
  }
  const chart: Chart = { input, planets };
  if (input.timeKnown) {
    chart.ascendant = placementOf('Sun', siderealAscendant(input.instant, input.lat, input.lon));
    const spread = (input.timeSpreadMin ?? 5) * 60000;
    const ascSet = new Set<number>();
    const nakSet = new Set<number>();
    for (let k = -4; k <= 4; k++) {
      const at = new Date(input.instant.getTime() + (spread * k) / 4);
      ascSet.add(Math.floor(siderealAscendant(at, input.lat, input.lon) / 30));
      nakSet.add(placementOf('Moon', siderealLongitude('Moon', at)).nakshatra);
    }
    if (ascSet.size > 1) chart.ascendantCandidates = [...ascSet];
    if (nakSet.size > 1) chart.moonCandidates = [...nakSet];
  } else {
    // instant는 현지 정오로 들어온다고 가정 → 앞뒤 12시간 확인
    const start = new Date(input.instant.getTime() - 12 * 3600000);
    const end = new Date(input.instant.getTime() + 12 * 3600000 - 60000);
    const a = placementOf('Moon', siderealLongitude('Moon', start));
    const b = placementOf('Moon', siderealLongitude('Moon', end));
    const naks: number[] = [];
    for (let n = a.nakshatra; ; n = (n + 1) % 27) {
      naks.push(n);
      if (n === b.nakshatra || naks.length > 3) break;
    }
    chart.moonUncertain = {
      rashiChanges: a.rashi !== b.rashi,
      nakshatraChanges: a.nakshatra !== b.nakshatra,
      possibleNakshatras: naks,
    };
  }
  return chart;
}

// ───────── 빔쇼타리 다샤 (인생 시기) ─────────

export interface DashaPeriod {
  lord: Graha;
  start: Date;
  end: Date;
}

const YEAR_MS = 365.2425 * 86400000;

/** 마하다샤 목록 (출생부터 120년) */
export function mahaDashas(chart: Chart): DashaPeriod[] {
  const moon = chart.planets.Moon;
  const lordIdx = moon.nakshatra % 9;
  const traversed = (moon.longitude - moon.nakshatra * NAKSHATRA_SPAN) / NAKSHATRA_SPAN;
  const firstLord = DASHA_ORDER[lordIdx];
  const balanceYears = DASHA_YEARS[firstLord] * (1 - traversed);
  // 첫 다샤의 "시작"을 가상으로 출생 이전에 둔다
  let start = new Date(chart.input.instant.getTime() - (DASHA_YEARS[firstLord] - balanceYears) * YEAR_MS);
  const out: DashaPeriod[] = [];
  for (let i = 0; i < 10; i++) {
    const lord = DASHA_ORDER[(lordIdx + i) % 9];
    const end = new Date(start.getTime() + DASHA_YEARS[lord] * YEAR_MS);
    out.push({ lord, start, end });
    start = end;
  }
  return out;
}

/** 한 마하다샤 안의 안타르다샤(세부 시기) */
export function antarDashas(maha: DashaPeriod): DashaPeriod[] {
  const total = maha.end.getTime() - maha.start.getTime();
  const startIdx = DASHA_ORDER.indexOf(maha.lord);
  let start = maha.start;
  const out: DashaPeriod[] = [];
  for (let i = 0; i < 9; i++) {
    const lord = DASHA_ORDER[(startIdx + i) % 9];
    const end = new Date(start.getTime() + (total * DASHA_YEARS[lord]) / 120);
    out.push({ lord, start, end });
    start = end;
  }
  return out;
}

export function currentDasha(chart: Chart, at: Date): { maha: DashaPeriod; antar: DashaPeriod } {
  const maha = mahaDashas(chart).find((d) => d.start <= at && at < d.end)!;
  const antar = antarDashas(maha).find((d) => d.start <= at && at < d.end)!;
  return { maha, antar };
}

// ───────── 오늘의 흐름 (트랜짓) ─────────

/** 타라 발라: 출생 낙샤트라에서 오늘 달 낙샤트라까지 세어 9가지 별 중 하나 */
export const TARA_GOOD = [false, true, false, true, false, true, false, true, true];
export function taraBala(birthNak: number, todayNak: number): number {
  return ((todayNak - birthNak + 27) % 27) % 9; // 0=잔마 … 8=파라마 미트라
}

/** 찬드라 발라: 출생 달 별자리에서 오늘 달 별자리가 몇 번째 집인지 (1~12) */
export function moonHouseFrom(birthRashi: number, todayRashi: number): number {
  return ((todayRashi - birthRashi + 12) % 12) + 1;
}
export const CHANDRA_GOOD_HOUSES = [1, 3, 6, 7, 10, 11];

/** 사데사티(토성 7년 반): 토성이 출생 달 별자리의 12·1·2번째 집에 있을 때 */
export function sadeSatiPhase(birthMoonRashi: number, at: Date): 0 | 1 | 2 | 3 {
  const sat = Math.floor(siderealLongitude('Saturn', at) / 30);
  const h = moonHouseFrom(birthMoonRashi, sat);
  if (h === 12) return 1;
  if (h === 1) return 2;
  if (h === 2) return 3;
  return 0;
}

/** 판창가 요소: 티티(음력일), 요일 지배성, 오늘 달 낙샤트라 */
export function panchanga(at: Date) {
  const sun = siderealLongitude('Sun', at);
  const moon = siderealLongitude('Moon', at);
  const tithi = Math.floor(norm360(moon - sun) / 12); // 0~29
  const yoga = Math.floor(norm360(moon + sun) / NAKSHATRA_SPAN); // 0~26
  return {
    tithi, // 0~14 슈클라(차오르는 달), 15~29 크리슈나(기우는 달)
    paksha: tithi < 15 ? 'shukla' : 'krishna',
    yoga,
    moon: placementOf('Moon', moon),
  };
}

/**
 * 라후 칼람: 일출~일몰을 8등분한 구간 중 요일별 하나 (전통적으로 새 일을 피하는 시간)
 * 요일 인덱스: 0=일 … 6=토
 */
const RAHU_KALAM_SEGMENT = [8, 2, 7, 5, 6, 4, 3]; // 일:8번째, 월:2번째, 화:7, 수:5, 목:6, 금:4, 토:3
export function rahuKalam(sunrise: Date, sunset: Date, weekday: number): { start: Date; end: Date } {
  const seg = (sunset.getTime() - sunrise.getTime()) / 8;
  const k = RAHU_KALAM_SEGMENT[weekday] - 1;
  return { start: new Date(sunrise.getTime() + seg * k), end: new Date(sunrise.getTime() + seg * (k + 1)) };
}

export function sunriseSunset(day: Date, lat: number, lon: number): { sunrise: Date; sunset: Date } | null {
  const obs = new Astronomy.Observer(lat, lon, 0);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, day, 1);
  if (!rise) return null;
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, rise.date, 1);
  if (!set) return null;
  return { sunrise: rise.date, sunset: set.date };
}
