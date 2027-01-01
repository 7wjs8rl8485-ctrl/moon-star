/** 공유용 카드 이미지 (1080×1350, 인스타 세로 비율). 캔버스로 직접 그려요 */
import { NAKSHATRA } from '../vedic/texts';
import { NAKSHATRA_DETAIL } from '../vedic/nakshatra-detail';

const SANS = "'Toss Product Sans', -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
const SERIF = "'Cormorant Garamond', serif";

function seeded(n: number) {
  let s = (n + 1) * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? `${line} ${word}` : word;
    if (ctx.measureText(t).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lh;
    } else line = t;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lh;
}

export async function drawStarCard(nak: number, name: string): Promise<string> {
  try {
    await document.fonts?.ready;
  } catch {
    /* 글꼴 준비를 못 기다려도 그려요 */
  }
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(W * 0.8, 0, 50, W * 0.6, H * 0.4, H);
  g.addColorStop(0, '#2b3079');
  g.addColorStop(1, '#0f1129');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rnd = seeded(nak + 40);
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = 0.2 + rnd() * 0.7;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(rnd() * W, rnd() * H, 0.8 + rnd() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 별자리 문양
  const cx = W / 2, cy = 420, R = 230;
  ctx.strokeStyle = 'rgba(233,180,76,.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([3, 14]);
  ctx.strokeStyle = 'rgba(233,180,76,.25)';
  ctx.beginPath();
  ctx.arc(cx, cy, R - 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const r2 = seeded(nak);
  const n = 4 + Math.floor(r2() * 3);
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + r2() * 0.9;
    const rr = (22 + r2() * 30) * 3.4;
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, (1.6 + r2() * 2.2) * 3] as const;
  });
  ctx.strokeStyle = 'rgba(255,233,190,.6)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  for (const [x, y, r] of pts) {
    ctx.fillStyle = 'rgba(255,233,190,.25)';
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9be';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const N = NAKSHATRA[nak];
  const D = NAKSHATRA_DETAIL[nak];
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,.65)';
  ctx.font = `500 40px ${SANS}`;
  ctx.fillText(name ? `${name}님의 탄생 별` : '나의 탄생 별', cx, 760);
  ctx.fillStyle = '#E9B44C';
  let size = 118;
  ctx.font = `800 ${size}px ${SANS}`;
  while (ctx.measureText(N.name).width > 880 && size > 70) {
    size -= 6;
    ctx.font = `800 ${size}px ${SANS}`;
  }
  ctx.fillText(N.name, cx, 890);
  ctx.fillStyle = '#f6dfa8';
  ctx.font = `italic 500 56px ${SERIF}`;
  ctx.fillText(D.roman, cx, 960);
  ctx.fillStyle = '#fff';
  ctx.font = `600 46px ${SANS}`;
  ctx.fillText(`“${N.nick}”`, cx, 1050);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.font = `400 36px ${SANS}`;
  wrap(ctx, N.line, cx, 1120, 860, 52);

  ctx.fillStyle = 'rgba(233,180,76,.9)';
  ctx.font = `600 32px ${SANS}`;
  ctx.fillText(`${String(nak + 1).padStart(2, '0')} / 27 · #${N.key}`, cx, 1262);
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.font = `500 28px ${SANS}`;
  ctx.fillText('달의 별 · 토스에서 내 탄생 별 찾기', cx, 1310);
  return c.toDataURL('image/png');
}
