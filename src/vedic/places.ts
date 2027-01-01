/**
 * 출생지 검색 (앱 안에 든 지명 목록, 인터넷 없이 동작)
 * - 한국 시·군·구 264곳 (경계 데이터 korea-sigungu-geocoding, MIT의 중심점)
 * - 해외 주요 도시 133곳 한국어 이름 + 인구 30만 이상 도시 영어 이름 (city-timezones, MIT)
 */
import data from './places-data.json';

export interface Place {
  name: string;
  lat: number;
  lon: number;
  /** IANA 시간대. 없으면 한국 */
  tz?: string;
}

type Row = [string, number, number, string?, string?];
const KO = (data.ko as Row[]).map(([name, lat, lon, tz, en]) => ({
  name, lat, lon, tz, key: norm(name), short: norm(stripSuffix(name)), en: en ? norm(en) : '',
}));
const EN = (data.en as Row[]).map(([name, lat, lon, tz]) => ({ name, lat, lon, tz, key: norm(name) }));

function norm(s: string) {
  return s.toLowerCase().replace(/[\s,.·'-]/g, '');
}
function stripSuffix(s: string) {
  return s.replace(/(특별자치시|특별자치도|광역시|특별시|시|군|구)(?=\s|$)/g, '');
}

export function searchPlaces(query: string, limit = 8): Place[] {
  const q = norm(query);
  if (!q) return [];
  const scored: { p: Place; s: number }[] = [];
  for (const r of KO) {
    const words = r.name.split(' ').map((w) => norm(stripSuffix(w)));
    let s = 0;
    if (words.some((w) => w === q)) s = 100;
    else if (words.some((w) => w.startsWith(q))) s = 80;
    else if (r.key.includes(q) || r.short.includes(q)) s = 50;
    else if (r.en && r.en.startsWith(q)) s = 60;
    else if (r.en && r.en.includes(q)) s = 30;
    if (s) scored.push({ p: r, s: s - r.name.length / 100 });
  }
  if (/[a-z]/.test(q)) {
    for (const r of EN) {
      const s = r.key.startsWith(q) ? 40 : r.key.includes(q) ? 20 : 0;
      if (s) scored.push({ p: r, s: s - r.name.length / 100 });
    }
  }
  return scored
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map(({ p }) => ({ name: p.name, lat: p.lat, lon: p.lon, tz: p.tz }));
}
