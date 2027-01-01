/**
 * 유료 리포트 결제 (앱인토스 인앱결제)
 * - 상품 ID(SKU)는 토스 콘솔에 상품을 등록한 뒤 받은 값을 .env에 넣어요.
 *   VITE_SKU_DASHA_REPORT, VITE_SKU_LOVE_REPORT
 * - 상품 ID가 없으면 그 상품 카드는 숨겨요 (굿모닝운세와 같은 방식).
 * - 토스 안에서 결제하면 실제로 돈이 나가요.
 */
import { IAP } from '@apps-in-toss/web-framework';
import { todayKorea } from '../vedic/korea';

export type ReportId = 'dasha' | 'love';

export interface ReportProduct {
  id: ReportId;
  sku: string;
  name: string;
  price: number; // 판매가(부가세 포함)
  listPrice: number; // 출시 기념 할인이 끝난 뒤의 정가
  supply: number; // 콘솔에 넣는 공급가
  summary: string;
  includes: string[];
}

const PREVIEW = import.meta.env.VITE_PREVIEW === '1';

export const PRODUCTS: ReportProduct[] = [
  {
    id: 'dasha',
    sku: import.meta.env.VITE_SKU_DASHA_REPORT || 'ait.0000134185.21d0ee7e.0ac806471a.8784829577',
    name: '평생 대운 정밀 리포트',
    price: 1100,
    listPrice: 4950,
    supply: 1000,
    summary: '태어나서 100세까지, 9개 대운과 그 안의 작은 시기 81개를 내 차트로 풀어 드려요.',
    includes: ['인생 황금기 TOP 3 시기와 이유', '대운마다 재물·일·인연 중 무엇이 움직이는지', '작은 시기 81개의 흐름 (좋은 때·조심할 때 표시)'],
  },
  {
    id: 'love',
    sku: import.meta.env.VITE_SKU_LOVE_REPORT || 'ait.0000134185.c71d439f.c8f5ab4737.8784884900',
    name: '결혼·인연 리포트',
    price: 1100,
    listPrice: 3850,
    supply: 1000,
    summary: '배우자 자리와 결혼을 보는 나밤샤 차트로, 끌리는 사람과 인연이 닿는 시기를 풀어 드려요.',
    includes: ['나와 맞는 배우자의 모습', '나밤샤(결혼 차트) 풀이', '인연이 들어오기 쉬운 시기와 목성이 배우자 자리를 지나는 해'],
  },
];

/**
 * 출시 기념 할인: 2027년 2월 10일(한국 날짜)까지 1,100원.
 * 2월 11일부터 앱은 정가를 보여 줘요. 그날 콘솔의 상품 가격도 정가로 꼭 바꿔야 결제 금액과 화면 가격이 맞아요.
 */
export const SALE_END = '2027-02-10';
export function onSale(): boolean {
  return todayKorea() <= SALE_END;
}
/** 지금 화면에 보여 줄 결제 금액 */
export function priceNow(p: ReportProduct): number {
  return onSale() ? p.price : p.listPrice;
}

const OWNED_KEY = 'vedic.owned.v1';
function readOwned(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(OWNED_KEY) || '{}');
  } catch {
    return {};
  }
}
function writeOwned(v: Record<string, boolean>) {
  try {
    localStorage.setItem(OWNED_KEY, JSON.stringify(v));
  } catch {
    /* 저장이 막힌 환경 */
  }
}

const listeners = new Set<() => void>();
export function onOwnedChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function emit() {
  listeners.forEach((f) => f());
}

export function isOwned(id: ReportId) {
  return !!readOwned()[id];
}
function setOwned(id: ReportId, v: boolean, at?: string) {
  const o = readOwned();
  o[id] = v;
  writeOwned(o);
  if (v) recordPurchase(id, at);
  else dropPurchase(id);
  emit();
}

// ───── 구매 내역 (검수 체크리스트: 사용자가 인앱결제 내역을 볼 수 있어야 해요) ─────
export interface PurchaseRecord {
  id: ReportId;
  at: string; // ISO 날짜, 모르면 ''
  price?: number; // 산 때의 금액
}
const HISTORY_KEY = 'vedic.purchases.v1';
function readHistory(): PurchaseRecord[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}
function writeHistory(v: PurchaseRecord[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(v));
  } catch {
    /* 저장이 막힌 환경 */
  }
}
function recordPurchase(id: ReportId, at?: string) {
  const h = readHistory();
  const cur = h.find((x) => x.id === id);
  if (cur) {
    if (!cur.at && at) cur.at = at;
  } else {
    const p = PRODUCTS.find((x) => x.id === id);
    h.push({ id, at: at || new Date().toISOString(), price: p ? priceNow(p) : undefined });
  }
  writeHistory(h);
}
function dropPurchase(id: ReportId) {
  writeHistory(readHistory().filter((x) => x.id !== id));
}
export function purchaseHistory(): (PurchaseRecord & { product: ReportProduct })[] {
  const owned = readOwned();
  return readHistory()
    .filter((r) => owned[r.id])
    .map((r) => ({ ...r, product: PRODUCTS.find((p) => p.id === r.id)! }))
    .filter((r) => r.product);
}

/** 상품을 보여 줄지: 상품 ID가 있고 결제가 되는 환경이거나, 웹 미리보기일 때 */
export function isSellable(p: ReportProduct): boolean {
  if (PREVIEW) return true;
  try {
    return !!p.sku && IAP.createOneTimePurchaseOrder.isSupported();
  } catch {
    return false;
  }
}

export type BuyResult = { ok: true } | { ok: false; message: string };

export function buy(p: ReportProduct): Promise<BuyResult> {
  if (PREVIEW) {
    setOwned(p.id, true);
    return Promise.resolve({ ok: true });
  }
  return new Promise((resolve) => {
    let cleanup: (() => void) | null = null;
    const done = (r: BuyResult) => {
      try { cleanup?.(); } catch { /* 무시 */ }
      resolve(r);
    };
    try {
      cleanup = IAP.createOneTimePurchaseOrder({
        options: {
          sku: p.sku,
          // 결제가 끝나면 토스가 지급을 확인해요. 여기서 리포트를 열어 줘요.
          processProductGrant: () => {
            setOwned(p.id, true);
            return true;
          },
        },
        onEvent: (e) => {
          if (e.type === 'success') done({ ok: true });
        },
        onError: (err) => {
          const code = (err as { code?: string })?.code;
          done({
            ok: false,
            message: code === 'USER_CANCELED' ? '결제를 취소했어요.' : code === 'NETWORK_ERROR' ? '인터넷 연결을 확인해 주세요.' : '결제를 끝내지 못했어요. 잠시 뒤 다시 해 주세요.',
          });
        },
      });
    } catch {
      done({ ok: false, message: '지금은 결제를 할 수 없어요.' });
    }
  });
}

/** 앱을 다시 깔았거나 기기를 바꿨을 때 산 리포트를 되찾아요 (환불된 건 닫아요) */
export async function restorePurchases(): Promise<void> {
  try {
    if (!IAP.getCompletedOrRefundedOrders.isSupported()) return;
    const res = await IAP.getCompletedOrRefundedOrders();
    for (const o of res.orders) {
      const p = PRODUCTS.find((x) => x.sku && x.sku === o.sku);
      const at = (o as { date?: string; purchasedAt?: string }).date || (o as { purchasedAt?: string }).purchasedAt || '';
      if (p) setOwned(p.id, o.status === 'COMPLETED', at);
    }
  } catch {
    /* 조회 실패는 조용히 넘어가요 */
  }
}
