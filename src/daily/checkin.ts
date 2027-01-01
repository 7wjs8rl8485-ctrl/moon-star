/**
 * 출석 도장 + 오늘의 미션 (기기 안에만 저장, 서버 없음)
 * - 앱을 연 날마다 도장 1개. 이어서 온 날 수(연속 출석)를 7일 한 바퀴로 세요.
 * - 3일째: 이번 주 나와 잘 맞는 날이 열려요. 7일째: 인생 황금기 TOP 3가 열려요(한 번 열면 계속).
 * - 보상은 앱 안의 풀이만 열어요. 포인트·현금 같은 보상은 없어요.
 */
import { todayKorea } from '../vedic/korea';

const KEY = 'vedic.checkin.v1';

interface Store {
  days: string[]; // 도장 찍은 날 (YYYY-MM-DD, 한국 날짜)
  missions: string[]; // 미션을 한 날
  golden: boolean; // 7일 보상을 한 번이라도 받았는지
}

function read(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { days: s.days || [], missions: s.missions || [], golden: !!s.golden };
  } catch {
    return { days: [], missions: [], golden: false };
  }
}
function write(s: Store) {
  try {
    // 오래된 기록은 60일만 남겨요
    s.days = s.days.slice(-60);
    s.missions = s.missions.slice(-60);
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 저장이 막힌 환경 */
  }
}

function prevDay(d: string): string {
  const t = new Date(`${d}T00:00:00Z`).getTime() - 86400000;
  return new Date(t).toISOString().slice(0, 10);
}

export interface CheckinState {
  today: string;
  streak: number; // 오늘까지 이어진 날 수
  cyclePos: number; // 7일 한 바퀴 중 오늘 자리 (1~7)
  week: { date: string; stamped: boolean; mission: boolean }[]; // 이번 바퀴 7칸
  missionDone: boolean;
  weekGoodUnlocked: boolean; // 3일째 보상
  goldenUnlocked: boolean; // 7일째 보상
  justStamped: boolean; // 오늘 처음 연 순간
  justGolden: boolean;
}

/** 오늘 도장을 찍고(이미 찍었으면 그대로) 상태를 돌려줘요 */
export function checkIn(): CheckinState {
  const s = read();
  const today = todayKorea();
  let justStamped = false;
  if (!s.days.includes(today)) {
    s.days.push(today);
    justStamped = true;
  }
  const set = new Set(s.days);
  let streak = 0;
  for (let d = today; set.has(d); d = prevDay(d)) streak++;
  const cyclePos = ((streak - 1) % 7) + 1;
  let justGolden = false;
  if (cyclePos === 7 && !s.golden) {
    s.golden = true;
    justGolden = true;
  }
  write(s);
  // 이번 바퀴의 7칸: 첫날부터 오늘까지 + 남은 날
  const start: string[] = [];
  let d = today;
  for (let i = 1; i < cyclePos; i++) d = prevDay(d);
  for (let i = 0; i < 7; i++) {
    start.push(d);
    d = new Date(new Date(`${d}T00:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10);
  }
  const mset = new Set(s.missions);
  return {
    today,
    streak,
    cyclePos,
    week: start.map((x, i) => ({ date: x, stamped: i < cyclePos, mission: mset.has(x) })),
    missionDone: mset.has(today),
    weekGoodUnlocked: cyclePos >= 3,
    goldenUnlocked: s.golden,
    justStamped,
    justGolden,
  };
}

export function completeMission(): void {
  const s = read();
  const today = todayKorea();
  if (!s.missions.includes(today)) s.missions.push(today);
  write(s);
}

/** 오늘 달이 지나는 자리(1~12번째)에 맞춘 작은 미션 */
export const MISSIONS: { title: string; line: string }[] = [
  { title: '나를 위한 10분', line: '오늘 달이 나 자신의 자리를 지나요. 좋아하는 차 한 잔이나 산책처럼 나만을 위한 10분을 가져 보세요.' },
  { title: '지갑 한 번 살펴보기', line: '돈의 자리를 지나는 날이에요. 이번 주에 쓴 돈을 한 번 훑어보거나 안 쓰는 구독 하나를 정리해 보세요.' },
  { title: '먼저 안부 보내기', line: '말과 연락의 자리예요. 한동안 연락 못 한 사람에게 짧은 안부 한 줄을 먼저 보내 보세요.' },
  { title: '집 한 곳 정리하기', line: '집과 마음의 자리예요. 책상 위나 서랍 하나처럼 작은 곳 한 군데만 정리해 보세요.' },
  { title: '좋아하는 것 하나 하기', line: '기쁨의 자리를 지나요. 노래 한 곡, 그림 하나처럼 순수하게 좋아서 하는 일을 해 보세요.' },
  { title: '미뤄 둔 일 하나 끝내기', line: '일상과 경쟁의 자리예요. 미뤄 둔 작은 일 하나를 오늘 끝내 보세요.' },
  { title: '가까운 사람에게 고맙다고 말하기', line: '인연의 자리를 지나요. 곁에 있는 사람에게 고맙다는 말을 한 번 전해 보세요.' },
  { title: '일찍 쉬기', line: '변화의 자리라 기운이 쉽게 빠질 수 있어요. 오늘은 평소보다 30분 일찍 쉬어 보세요.' },
  { title: '새로운 것 하나 배우기', line: '배움과 행운의 자리예요. 짧은 글 하나, 영상 하나로 새로운 걸 하나 배워 보세요.' },
  { title: '오늘 할 일 3개만 정하기', line: '일의 자리를 지나요. 오늘 꼭 할 일 3개만 적고 그것부터 끝내 보세요.' },
  { title: '친구에게 좋은 소식 나누기', line: '친구와 바람의 자리예요. 친구에게 요즘 좋았던 일을 하나 나눠 보세요.' },
  { title: '휴대폰 내려놓는 시간', line: '쉬고 비우는 자리예요. 자기 전 20분만 휴대폰을 내려놓고 마음을 비워 보세요.' },
];
