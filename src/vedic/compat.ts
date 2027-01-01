/**
 * 별 궁합 (아슈타 쿠타 36점, 오락용)
 * 두 사람의 달 별자리와 탄생 별(낙샤트라)만으로 8가지 항목을 매겨요.
 * 전통 표를 앱에 맞게 조금 단순하게 썼어요 (성별 방향 구분 없이 같은 점수).
 */
import { type Graha } from './engine';
import { SIGN_LORD } from './interpret';
import { NAKSHATRA_DETAIL } from './nakshatra-detail';

export interface MoonKey {
  nakshatra: number; // 0~26
  rashi: number; // 0~11
}

const FRIENDS: Partial<Record<Graha, Graha[]>> = {
  Sun: ['Moon', 'Mars', 'Jupiter'], Moon: ['Sun', 'Mercury'], Mars: ['Sun', 'Moon', 'Jupiter'], Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'], Venus: ['Mercury', 'Saturn'], Saturn: ['Mercury', 'Venus'],
};
const ENEMIES: Partial<Record<Graha, Graha[]>> = {
  Sun: ['Venus', 'Saturn'], Moon: [], Mars: ['Mercury'], Mercury: ['Moon'], Jupiter: ['Mercury', 'Venus'], Venus: ['Sun', 'Moon'], Saturn: ['Sun', 'Moon', 'Mars'],
};
const rel = (a: Graha, b: Graha) => (a === b || FRIENDS[a]?.includes(b) ? 2 : ENEMIES[a]?.includes(b) ? 0 : 1);

// 요니(본능의 동물)
const YONI = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
const YONI_NAME = ['말', '코끼리', '양', '뱀', '개', '고양이', '쥐', '소', '물소', '호랑이', '사슴', '원숭이', '몽구스', '사자'];
const YONI_ENEMY: [number, number][] = [[0, 8], [1, 13], [2, 11], [3, 12], [4, 10], [5, 6], [7, 9]];
// 바쉬야 무리: 0 네발, 1 사람, 2 물, 3 들짐승, 4 벌레
const VASHYA = [0, 0, 1, 2, 3, 1, 1, 4, 1, 0, 1, 2];
// 바르나: 3 브라만, 2 크샤트리아, 1 바이샤, 0 수드라
const VARNA = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3];
const NADI = [0, 1, 2, 2, 1, 0];

export interface KootaScore {
  key: string;
  name: string;
  max: number;
  score: number;
  line: string;
}

export function compatibility(a: MoonKey, b: MoonKey): { total: number; items: KootaScore[] } {
  const items: KootaScore[] = [];

  const varna = VARNA[a.rashi] === VARNA[b.rashi] ? 1 : Math.abs(VARNA[a.rashi] - VARNA[b.rashi]) === 1 ? 0.5 : 0;
  items.push({ key: 'varna', name: '바르나 · 성향', max: 1, score: varna, line: varna === 1 ? '일과 삶을 대하는 태도가 닮았어요.' : '삶의 우선순위가 조금 달라서 서로에게 배울 게 많아요.' });

  const va = VASHYA[a.rashi], vb = VASHYA[b.rashi];
  const vashya = va === vb ? 2 : (va <= 1 && vb <= 1) ? 1 : 0.5;
  items.push({ key: 'vashya', name: '바쉬야 · 끌림', max: 2, score: vashya, line: vashya === 2 ? '서로에게 자연스럽게 끌리는 사이예요.' : '끌림은 천천히 자라는 편이에요.' });

  const t1 = ((b.nakshatra - a.nakshatra + 27) % 27) % 9;
  const t2 = ((a.nakshatra - b.nakshatra + 27) % 27) % 9;
  const bad = [2, 4, 6];
  const tara = (bad.includes(t1) ? 0 : 1.5) + (bad.includes(t2) ? 0 : 1.5);
  items.push({ key: 'tara', name: '타라 · 운의 흐름', max: 3, score: tara, line: tara >= 3 ? '함께 있으면 서로의 운이 살아나요.' : tara > 0 ? '한쪽이 힘들 때 다른 쪽이 받쳐 주는 흐름이에요.' : '서로의 리듬이 달라 일정을 맞추는 연습이 필요해요.' });

  const ya = YONI[a.nakshatra], yb = YONI[b.nakshatra];
  const enemy = YONI_ENEMY.some(([x, y]) => (x === ya && y === yb) || (x === yb && y === ya));
  const yoni = ya === yb ? 4 : enemy ? 0 : 2;
  items.push({ key: 'yoni', name: `요니 · 본능 (${YONI_NAME[ya]}·${YONI_NAME[yb]})`, max: 4, score: yoni, line: yoni === 4 ? '본능과 생활 습관이 아주 잘 맞아요.' : yoni === 0 ? '본능적인 반응이 정반대라, 서로의 방식을 존중하는 게 열쇠예요.' : '생활 리듬이 무난하게 맞아요.' });

  const la = SIGN_LORD[a.rashi], lb = SIGN_LORD[b.rashi];
  const r = rel(la, lb) + rel(lb, la); // 0~4
  const maitri = [0, 1, 3, 4, 5][r];
  items.push({ key: 'maitri', name: '그라하 마이트리 · 마음', max: 5, score: maitri, line: maitri >= 4 ? '생각과 마음이 잘 통하는 친구 같은 사이예요.' : maitri >= 3 ? '대화가 무난하게 이어져요.' : '생각하는 방식이 달라 오해가 생기기 쉬우니 자주 확인해요.' });

  const ga = NAKSHATRA_DETAIL[a.nakshatra].gana, gb = NAKSHATRA_DETAIL[b.nakshatra].gana;
  const gana = ga === gb ? 6 : (ga !== 'rakshasa' && gb !== 'rakshasa') ? 5 : (ga === 'deva' || gb === 'deva') ? 1 : 0;
  items.push({ key: 'gana', name: '가나 · 기질', max: 6, score: gana, line: gana >= 5 ? '타고난 기질이 잘 어울려요.' : '한 사람은 부드럽고 한 사람은 강한 조합이라, 역할을 나누면 잘 맞아요.' });

  const d = ((b.rashi - a.rashi + 12) % 12) + 1;
  const bhakoot = [2, 12, 5, 9, 6, 8].includes(d) ? 0 : 7;
  items.push({ key: 'bhakoot', name: '바쿠트 · 함께 이루는 것', max: 7, score: bhakoot, line: bhakoot === 7 ? '함께 살림과 목표를 키워 가기 좋은 사이예요.' : '바라는 것이 조금 달라서, 공동 목표를 분명히 정해 두면 좋아요.' });

  const nadi = NADI[a.nakshatra % 6] === NADI[b.nakshatra % 6] ? 0 : 8;
  items.push({ key: 'nadi', name: '나디 · 에너지', max: 8, score: nadi, line: nadi === 8 ? '서로 다른 에너지가 균형을 이뤄요.' : '에너지 결이 같아서 편하지만, 같은 때 같이 지치기 쉬워요. 쉬는 리듬을 따로 챙겨요.' });

  return { total: items.reduce((s, x) => s + x.score, 0), items };
}

export function compatLabel(total: number): { title: string; line: string } {
  if (total >= 28) return { title: '하늘이 맺어 준 사이', line: '전통 기준으로도 아주 좋은 궁합이에요.' };
  if (total >= 21) return { title: '잘 맞는 사이', line: '서로를 편하게 해 주는 좋은 궁합이에요.' };
  if (total >= 15) return { title: '맞춰 가는 사이', line: '다른 점이 있어서 오히려 서로를 채워 줄 수 있어요.' };
  return { title: '배우며 자라는 사이', line: '다른 점이 많은 만큼, 대화가 관계를 지켜 줘요.' };
}
