/** 화면을 고급스럽게 만드는 그림 요소들 (모두 SVG, 외부 이미지 없음) */
import { useMemo } from 'react';
import type { Chart, Graha, DashaPeriod } from '../vedic/engine';
import { GRAHAS } from '../vedic/engine';
import { GRAHA_KO } from '../vedic/texts';

const DEG = Math.PI / 180;

// ───────── 탄생 하늘 휠 ─────────
const GRAHA_GLYPH: Record<Graha, string> = {
  Sun: '☉', Moon: '☽', Mars: '♂', Mercury: '☿', Jupiter: '♃', Venus: '♀', Saturn: '♄', Rahu: '☊', Ketu: '☋',
};
const RASHI_GLYPH = ['♈︎', '♉︎', '♊︎', '♋︎', '♌︎', '♍︎', '♎︎', '♏︎', '♐︎', '♑︎', '♒︎', '♓︎'];

/**
 * 원형 출생 차트. 상승궁(없으면 양자리 0°)이 왼쪽(동쪽)에 오고 시계 반대 방향으로 돌아요.
 * animate=true면 선이 그려지고 행성이 차례로 나타나요.
 */
export function BirthWheel({ chart, animate = false, size = 320 }: { chart: Chart; animate?: boolean; size?: number }) {
  const c = size / 2;
  const R = c - 6; // 바깥
  const rSign = R - 30; // 별자리 띠 안쪽
  const rNak = rSign - 12; // 낙샤트라 눈금 안쪽
  const rPlanet = rNak - 26;
  const start = chart.ascendant ? chart.ascendant.longitude : 0;
  // 황경 → 화면 각도 (왼쪽이 start, 반시계)
  const pos = (lon: number, r: number) => {
    const a = (180 + (lon - start)) * DEG;
    return [c + r * Math.cos(a), c - r * Math.sin(a)] as const;
  };

  // 가까운 행성은 안쪽으로 한 칸씩 밀어 겹침을 피해요
  const planets = useMemo(() => {
    const sorted = GRAHAS.map((g) => ({ g, lon: chart.planets[g].longitude })).sort((a, b) => a.lon - b.lon);
    const placed: { g: Graha; lon: number; lane: number }[] = [];
    for (const p of sorted) {
      let lane = 0;
      while (placed.some((q) => q.lane === lane && Math.abs(((q.lon - p.lon + 540) % 360) - 180) < 11)) lane++;
      placed.push({ ...p, lane });
    }
    return placed;
  }, [chart]);

  return (
    <svg className={`wheel ${animate ? 'animate' : ''}`} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="태어난 순간의 하늘">
      <defs>
        <radialGradient id="wheelBg" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#2a2d6b" />
          <stop offset="100%" stopColor="#0f1129" />
        </radialGradient>
      </defs>
      <circle cx={c} cy={c} r={R} fill="url(#wheelBg)" />
      <circle className="draw" cx={c} cy={c} r={R} fill="none" stroke="rgba(233,180,76,.55)" strokeWidth="1" />
      <circle className="draw" cx={c} cy={c} r={rSign} fill="none" stroke="rgba(233,180,76,.35)" strokeWidth="1" />
      <circle className="draw" cx={c} cy={c} r={rNak} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="1" />
      {Array.from({ length: 12 }, (_, i) => {
        const [x1, y1] = pos(i * 30, R);
        const [x2, y2] = pos(i * 30, rSign);
        const [tx, ty] = pos(i * 30 + 15, (R + rSign) / 2);
        const isMoonSign = chart.planets.Moon.rashi === i;
        return (
          <g key={i}>
            <line className="draw" x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(233,180,76,.35)" />
            <text x={tx} y={ty} className={`sign ${isMoonSign ? 'hl' : ''}`} textAnchor="middle" dominantBaseline="central">
              {RASHI_GLYPH[i]}
            </text>
          </g>
        );
      })}
      {Array.from({ length: 27 }, (_, i) => {
        const [x1, y1] = pos((i * 360) / 27, rSign);
        const [x2, y2] = pos((i * 360) / 27, rNak);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,.18)" />;
      })}
      {/* 달이 있는 낙샤트라 칸 강조 */}
      <NakArc pos={pos} nak={chart.planets.Moon.nakshatra} r1={rSign} r2={rNak} />
      {chart.ascendant && (
        <g className="asc">
          <line x1={pos(start, R)[0]} y1={pos(start, R)[1]} x2={c} y2={c} stroke="#E9B44C" strokeWidth="1.4" strokeDasharray="3 3" />
          <text x={pos(start, R + 0)[0] + 4} y={pos(start, R)[1] - 8} className="asc-label">ASC</text>
        </g>
      )}
      {planets.map((p, i) => {
        const [x, y] = pos(p.lon, rPlanet - p.lane * 22);
        const moon = p.g === 'Moon';
        return (
          <g key={p.g} className="planet" style={{ animationDelay: `${0.9 + i * 0.12}s` }}>
            <circle cx={x} cy={y} r={moon ? 11 : 9} className={moon ? 'p-moon' : 'p-dot'} />
            <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="central" className={moon ? 'p-glyph moon' : 'p-glyph'}>
              {GRAHA_GLYPH[p.g]}
            </text>
          </g>
        );
      })}
      <circle cx={c} cy={c} r={3} fill="#E9B44C" />
    </svg>
  );
}

function NakArc({ pos, nak, r1, r2 }: { pos: (l: number, r: number) => readonly [number, number]; nak: number; r1: number; r2: number }) {
  const a = (nak * 360) / 27;
  const b = ((nak + 1) * 360) / 27;
  const [x1, y1] = pos(a, r1);
  const [x2, y2] = pos(b, r1);
  const [x3, y3] = pos(b, r2);
  const [x4, y4] = pos(a, r2);
  return (
    <path
      d={`M${x1} ${y1} A${r1} ${r1} 0 0 0 ${x2} ${y2} L${x3} ${y3} A${r2} ${r2} 0 0 1 ${x4} ${y4} Z`}
      fill="rgba(233,180,76,.55)"
    />
  );
}

export function WheelLegend() {
  return (
    <div className="legend">
      {GRAHAS.map((g) => (
        <span key={g}>
          <i>{GRAHA_GLYPH[g]}</i>
          {GRAHA_KO[g].name}
        </span>
      ))}
    </div>
  );
}

// ───────── 달 모양 ─────────
/** elongation: 해와 달의 각거리(0=그믐/삭, 180=보름). 북반구 기준 오른쪽부터 차요 */
export function MoonPhase({ elongation, size = 96 }: { elongation: number; size?: number }) {
  const r = size / 2 - 2;
  const c = size / 2;
  const e = ((elongation % 360) + 360) % 360;
  const waxing = e < 180;
  const k = Math.cos(e * DEG); // 1=삭, -1=보름
  const rx = Math.abs(k) * r;
  // 밝은 쪽 반원 + 경계 타원
  const litRight = waxing;
  const outerSweep = litRight ? 1 : 0;
  const innerSweep = (k > 0) === litRight ? 0 : 1;
  const d = `M${c} ${c - r} A${r} ${r} 0 0 ${outerSweep} ${c} ${c + r} A${rx} ${r} 0 0 ${innerSweep} ${c} ${c - r} Z`;
  return (
    <svg className="moonphase" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <defs>
        <radialGradient id="moonLit" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fff6dc" />
          <stop offset="100%" stopColor="#e9c27a" />
        </radialGradient>
        <filter id="moonGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <circle cx={c} cy={c} r={r} fill="#1c1f4a" />
      <path d={d} fill="#f3d38f" filter="url(#moonGlow)" opacity=".55" />
      <path d={d} fill="url(#moonLit)" />
      <circle cx={c} cy={c} r={r} fill="none" stroke="rgba(255,255,255,.12)" />
    </svg>
  );
}

// ───────── 낙샤트라 엠블럼 ─────────
function seeded(n: number) {
  let s = (n + 1) * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
/** 낙샤트라마다 고유한 별자리 무늬 (같은 별이면 늘 같은 모양) */
export function NakshatraEmblem({ index, size = 132 }: { index: number; size?: number }) {
  const pts = useMemo(() => {
    const rnd = seeded(index);
    const n = 4 + Math.floor(rnd() * 3);
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.9;
      const rr = 22 + rnd() * 30;
      return [66 + Math.cos(a) * rr, 66 + Math.sin(a) * rr, 1.6 + rnd() * 2.2] as const;
    });
  }, [index]);
  return (
    <svg className="emblem" width={size} height={size} viewBox="0 0 132 132" aria-hidden>
      <circle cx="66" cy="66" r="63" fill="none" stroke="rgba(233,180,76,.5)" />
      <circle cx="66" cy="66" r="56" fill="none" stroke="rgba(233,180,76,.18)" strokeDasharray="1 4" />
      <polyline
        className="constel"
        points={pts.map(([x, y]) => `${x},${y}`).join(' ')}
        fill="none"
        stroke="rgba(255,233,190,.55)"
        strokeWidth="1"
      />
      {pts.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#ffe9be" className="twinkle" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
      <text x="66" y="122" textAnchor="middle" className="emblem-num">
        {String(index + 1).padStart(2, '0')} / 27
      </text>
    </svg>
  );
}

// ───────── 점수 링 ─────────
export function ScoreRing({ value, max = 5, label }: { value: number; max?: number; label: string }) {
  const r = 30;
  const len = 2 * Math.PI * r;
  return (
    <div className="score-ring">
      <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden>
        <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="5" />
        <circle
          cx="38" cy="38" r={r} fill="none" stroke="#E9B44C" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={len} strokeDashoffset={len * (1 - value / max)} transform="rotate(-90 38 38)" className="ring-fill"
        />
      </svg>
      <div className="score-num">
        <b>{value}</b>
        <span>/{max}</span>
      </div>
      <p>{label}</p>
    </div>
  );
}

// ───────── 하루 시간 막대 (일출~일몰) ─────────
export function DayBar({
  sunrise, sunset, avoid, best, now, fmt,
}: {
  sunrise: Date; sunset: Date; avoid?: { start: Date; end: Date }; best?: { start: Date; end: Date }; now: Date;
  fmt: (d: Date) => string;
}) {
  const span = sunset.getTime() - sunrise.getTime();
  const pct = (d: Date) => Math.max(0, Math.min(100, ((d.getTime() - sunrise.getTime()) / span) * 100));
  const nowIn = now > sunrise && now < sunset;
  return (
    <div className="daybar">
      <div className="track">
        {avoid && <span className="seg avoid" style={{ left: `${pct(avoid.start)}%`, width: `${pct(avoid.end) - pct(avoid.start)}%` }} />}
        {best && <span className="seg best" style={{ left: `${pct(best.start)}%`, width: `${pct(best.end) - pct(best.start)}%` }} />}
        {nowIn && <span className="now" style={{ left: `${pct(now)}%` }} />}
      </div>
      <div className="ends">
        <span>해 뜸 {fmt(sunrise)}</span>
        <span>해 짐 {fmt(sunset)}</span>
      </div>
    </div>
  );
}

// ───────── 120년 다샤 막대 ─────────
const LORD_COLOR: Record<Graha, string> = {
  Ketu: '#8d7b68', Venus: '#e7a6b8', Sun: '#e8792b', Moon: '#d9dbe6', Mars: '#c9473b',
  Rahu: '#7d8597', Jupiter: '#E9B44C', Saturn: '#3b4a8a', Mercury: '#5aa17f',
};
export function DashaBar({ periods, birth, now }: { periods: DashaPeriod[]; birth: Date; now: Date }) {
  const startMs = birth.getTime();
  const endMs = startMs + 100 * 365.2425 * 86400000; // 100세까지 보여 줘요
  const pct = (ms: number) => Math.max(0, Math.min(100, ((ms - startMs) / (endMs - startMs)) * 100));
  const age = (d: Date) => Math.floor((d.getTime() - startMs) / (365.2425 * 86400000));
  return (
    <div className="dashabar">
      <div className="track">
        {periods
          .filter((p) => p.end.getTime() > startMs && p.start.getTime() < endMs)
          .map((p) => (
            <span
              key={p.start.toISOString()}
              className="seg"
              style={{ left: `${pct(p.start.getTime())}%`, width: `${pct(p.end.getTime()) - pct(p.start.getTime())}%`, background: LORD_COLOR[p.lord] }}
              title={GRAHA_KO[p.lord].name}
            />
          ))}
        <span className="now" style={{ left: `${pct(now.getTime())}%` }}>
          <em>지금 {age(now)}세</em>
        </span>
      </div>
      <div className="names">
        {periods
          .filter((p) => p.end.getTime() > startMs && p.start.getTime() < endMs)
          .map((p) => {
            const w = pct(p.end.getTime()) - pct(p.start.getTime());
            return (
              <span key={p.start.toISOString()} style={{ width: `${w}%` }}>
                {w > 7 ? GRAHA_KO[p.lord].name : ''}
              </span>
            );
          })}
      </div>
      <div className="ends">
        <span>태어남</span>
        <span>100세</span>
      </div>
    </div>
  );
}


