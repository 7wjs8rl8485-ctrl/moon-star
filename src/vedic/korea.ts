/**
 * 한국 출생 시각 → 실제 순간(UTC) 변환과 출생 도시 목록
 * 한국 표준시 역사: 1954-03-21 ~ 1961-08-09 는 UTC+8:30, 1948~1960 과 1987·1988 은 여름 서머타임(+1시간)
 */

export interface City {
  name: string;
  lat: number;
  lon: number;
  /** IANA 시간대. 없으면 한국 */
  tz?: string;
}

export const CITIES: City[] = [
  { name: '서울', lat: 37.5665, lon: 126.978 },
  { name: '인천', lat: 37.4563, lon: 126.7052 },
  { name: '경기 수원', lat: 37.2636, lon: 127.0286 },
  { name: '경기 파주', lat: 37.7599, lon: 126.7802 },
  { name: '강원 춘천', lat: 37.8813, lon: 127.7298 },
  { name: '강원 강릉', lat: 37.7519, lon: 128.8761 },
  { name: '충북 청주', lat: 36.6424, lon: 127.489 },
  { name: '충남 천안', lat: 36.8151, lon: 127.1139 },
  { name: '대전', lat: 36.3504, lon: 127.3845 },
  { name: '세종', lat: 36.48, lon: 127.289 },
  { name: '전북 전주', lat: 35.8242, lon: 127.148 },
  { name: '광주', lat: 35.1595, lon: 126.8526 },
  { name: '전남 목포', lat: 34.8118, lon: 126.3922 },
  { name: '대구', lat: 35.8714, lon: 128.6014 },
  { name: '경북 포항', lat: 36.019, lon: 129.3435 },
  { name: '울산', lat: 35.5384, lon: 129.3114 },
  { name: '부산', lat: 35.1796, lon: 129.0756 },
  { name: '경남 창원', lat: 35.2281, lon: 128.6811 },
  { name: '제주', lat: 33.4996, lon: 126.5312 },
  { name: '해외 · 일본 도쿄', lat: 35.6762, lon: 139.6503, tz: 'Asia/Tokyo' },
  { name: '해외 · 일본 오사카', lat: 34.6937, lon: 135.5023, tz: 'Asia/Tokyo' },
  { name: '해외 · 중국 베이징', lat: 39.9042, lon: 116.4074, tz: 'Asia/Shanghai' },
  { name: '해외 · 중국 상하이', lat: 31.2304, lon: 121.4737, tz: 'Asia/Shanghai' },
  { name: '해외 · 대만 타이베이', lat: 25.033, lon: 121.5654, tz: 'Asia/Taipei' },
  { name: '해외 · 베트남 호찌민', lat: 10.8231, lon: 106.6297, tz: 'Asia/Ho_Chi_Minh' },
  { name: '해외 · 미국 뉴욕', lat: 40.7128, lon: -74.006, tz: 'America/New_York' },
  { name: '해외 · 미국 로스앤젤레스', lat: 34.0522, lon: -118.2437, tz: 'America/Los_Angeles' },
  { name: '해외 · 캐나다 토론토', lat: 43.6532, lon: -79.3832, tz: 'America/Toronto' },
  { name: '해외 · 영국 런던', lat: 51.5074, lon: -0.1278, tz: 'Europe/London' },
  { name: '해외 · 호주 시드니', lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney' },
];

type Range = [string, string]; // 'YYYY-MM-DDTHH:mm' 현지 표준시 기준

/** 서머타임 기간 (현지 시계 기준 대략값) */
const DST: Range[] = [
  ['1948-06-01T00:00', '1948-09-13T00:00'],
  ['1949-04-03T00:00', '1949-09-11T00:00'],
  ['1950-04-01T00:00', '1950-09-10T00:00'],
  ['1951-05-06T00:00', '1951-09-09T00:00'],
  ['1955-05-05T00:00', '1955-09-09T00:00'],
  ['1956-05-20T00:00', '1956-09-30T00:00'],
  ['1957-05-05T00:00', '1957-09-22T00:00'],
  ['1958-05-04T00:00', '1958-09-21T00:00'],
  ['1959-05-03T00:00', '1959-09-20T00:00'],
  ['1960-05-01T00:00', '1960-09-18T00:00'],
  ['1987-05-10T02:00', '1987-10-11T03:00'],
  ['1988-05-08T02:00', '1988-10-09T03:00'],
];

/** 현지 시계 시각의 UTC 오프셋(분) */
export function koreaOffsetMinutes(local: string): number {
  const base = local >= '1954-03-21T00:00' && local < '1961-08-10T00:00' ? 510 : 540;
  const dst = DST.some(([a, b]) => local >= a && local < b);
  return base + (dst ? 60 : 0);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 기기의 시간대 데이터(IANA)로 그 순간의 UTC 오프셋(분)을 구해요 */
function intlOffsetMinutes(tz: string, utcMs: number): number {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
  const p = Object.fromEntries(f.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - utcMs) / 60000;
}

/**
 * 생년월일·시간(현지)을 UTC 순간으로 바꿔요. 시간을 모르면 정오로 계산해요.
 * 과거 서머타임·표준시 변경을 반영해요 (기기 시간대 데이터, 안 되면 한국 표만 사용).
 */
export function birthInstant(date: string, time: string | null, tz = 'Asia/Seoul'): Date {
  const hhmm = time ?? '12:00';
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  const asUtc = Date.UTC(y, m - 1, d, hh, mm);
  try {
    // 두 번 맞춰 보면 서머타임 경계에서도 맞아요
    let off = intlOffsetMinutes(tz, asUtc - 9 * 3600000);
    off = intlOffsetMinutes(tz, asUtc - off * 60000);
    return new Date(asUtc - off * 60000);
  } catch {
    const off = koreaOffsetMinutes(`${date}T${hhmm}`);
    return new Date(asUtc - off * 60000);
  }
}

/** 지금 한국 날짜 'YYYY-MM-DD' */
export function todayKorea(now = new Date()): string {
  const k = new Date(now.getTime() + 9 * 3600000);
  return `${k.getUTCFullYear()}-${pad(k.getUTCMonth() + 1)}-${pad(k.getUTCDate())}`;
}

/** 한국 시각 'HH:mm' 표기 */
export function formatKoreaTime(d: Date): string {
  const k = new Date(d.getTime() + 9 * 3600000);
  const h = k.getUTCHours();
  const ampm = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ampm} ${h12}:${pad(k.getUTCMinutes())}`;
}

export function formatKoreaDate(d: Date): string {
  const k = new Date(d.getTime() + 9 * 3600000);
  return `${k.getUTCFullYear()}년 ${k.getUTCMonth() + 1}월`;
}

/** 한국 기준 요일 (0=일) */
export function koreaWeekday(d: Date): number {
  return new Date(d.getTime() + 9 * 3600000).getUTCDay();
}
