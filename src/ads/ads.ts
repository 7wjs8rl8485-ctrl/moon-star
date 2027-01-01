/**
 * 앱인토스 광고 (Ads 2.0)
 * - 보상형: 보상은 userEarnedReward 이벤트에서만 줘요.
 * - 광고를 볼 수 없으면(지원 안 함, 1005 제한, 재고 없음, 오류) 기능은 광고 없이 열어 줘요.
 * - 실패한 광고는 짧은 간격으로 다시 부르지 않아요.
 * 출시 전에 콘솔에서 받은 실제 광고 그룹 ID로 바꿔야 해요.
 */
import { Ads } from '@apps-in-toss/web-framework';

const PREVIEW = import.meta.env.VITE_PREVIEW === '1';

/**
 * 광고 ID는 콘솔에서 받아 .env에 넣어요. 토스는 자연 유입 500명이 넘어야 광고 ID를 만들어 줘요.
 * ID가 비어 있으면 광고를 아예 쓰지 않아요: 배너는 안 그리고, 광고 잠금은 모두 열린 상태로 보여요.
 * (웹 미리보기에서만 잠금 화면을 보이려고 테스트 ID를 써요. 토스 번들에는 들어가지 않아요.)
 */
export const AD_IDS = {
  rewarded: import.meta.env.VITE_AD_REWARDED_ID || (PREVIEW ? 'ait-ad-test-rewarded-id' : ''),
  banner: import.meta.env.VITE_AD_BANNER_ID || (PREVIEW ? 'ait-ad-test-banner-id' : ''),
};
const REWARD_ON = !!AD_IDS.rewarded;
const BANNER_ON = !!AD_IDS.banner;

type LoadState = 'idle' | 'loading' | 'loaded' | 'unavailable';
let state: LoadState = 'idle';
const limitListeners = new Set<() => void>();
/** 광고 운영 자격이 아직 없을 때(방문자 500명 전, 오류 1005) true. 이때는 잠금을 숨기고 내용을 다 보여 줘요 */
export function adsLimited() {
  return !REWARD_ON || state === 'unavailable';
}
export function onAdsLimitedChange(fn: () => void) {
  limitListeners.add(fn);
  return () => {
    limitListeners.delete(fn);
  };
}
let lastFailAt = 0;
const RETRY_GAP_MS = 60_000;

function supported(): boolean {
  try {
    return Ads.loadFullScreenAd.isSupported() && Ads.showFullScreenAd.isSupported();
  } catch {
    return false;
  }
}

/** 화면에 들어올 때 미리 불러 둬요 */
export function preloadReward(): void {
  if (!REWARD_ON || !supported() || state === 'loading' || state === 'loaded' || state === 'unavailable') return;
  if (Date.now() - lastFailAt < RETRY_GAP_MS) return;
  state = 'loading';
  try {
    Ads.loadFullScreenAd({
      options: { adGroupId: AD_IDS.rewarded },
      onEvent: (e) => {
        if (e.type === 'loaded') state = 'loaded';
      },
      onError: (err) => {
        const code = (err as { code?: number })?.code;
        state = code === 1005 ? 'unavailable' : 'idle';
        lastFailAt = Date.now();
        if (code === 1005) limitListeners.forEach((f) => f());
      },
    });
  } catch {
    state = 'idle';
    lastFailAt = Date.now();
  }
}

export type RewardResult =
  | { kind: 'rewarded' } // 광고를 끝까지 봤어요
  | { kind: 'free' } // 광고를 볼 수 없어서 그냥 열어요
  | { kind: 'closed' }; // 중간에 닫았어요

/**
 * 보상형 광고를 보여 줘요. 광고가 준비되지 않았으면 기다리지 않고 바로 열어요.
 */
export function showReward(): Promise<RewardResult> {
  if (!supported() || state !== 'loaded') {
    preloadReward();
    return Promise.resolve({ kind: 'free' });
  }
  return new Promise((resolve) => {
    let earned = false;
    let finished = false;
    const finish = (r: RewardResult) => {
      if (finished) return;
      finished = true;
      state = 'idle';
      resolve(r);
      setTimeout(preloadReward, 500);
    };
    try {
      Ads.showFullScreenAd({
        options: { adGroupId: AD_IDS.rewarded },
        onEvent: (e) => {
          if (e.type === 'userEarnedReward') {
            earned = true;
            finish({ kind: 'rewarded' });
          } else if (e.type === 'dismissed') {
            finish(earned ? { kind: 'rewarded' } : { kind: 'closed' });
          } else if (e.type === 'failedToShow') {
            finish({ kind: 'free' });
          }
        },
        onError: () => finish({ kind: 'free' }),
      });
    } catch {
      finish({ kind: 'free' });
    }
  });
}

// ───────── 배너 (한 화면에 하나만) ─────────
let bannerReady: Promise<boolean> | null = null;

function initBanner(): Promise<boolean> {
  if (bannerReady) return bannerReady;
  bannerReady = new Promise((resolve) => {
    try {
      if (!Ads.initializeBanner.isSupported()) return resolve(false);
      Ads.initializeBanner({
        callbacks: { onInitialized: () => resolve(true), onInitializationFailed: () => resolve(false) },
      });
    } catch {
      resolve(false);
    }
  });
  return bannerReady;
}

/** 배너를 붙이고, 떼는 함수를 돌려줘요. 실패하면 아무것도 안 붙여요. */
export function mountBanner(el: HTMLElement, onFail: () => void): () => void {
  if (!BANNER_ON) {
    onFail();
    return () => {};
  }
  let destroy: (() => void) | null = null;
  let alive = true;
  initBanner().then((ok) => {
    if (!alive) return;
    if (!ok) return onFail();
    try {
      destroy = Ads.attachBanner(AD_IDS.banner, el, {
        theme: 'auto',
        tone: 'grey',
        variant: 'card',
        callbacks: { onNoFill: onFail, onAdFailedToRender: onFail },
      }).destroy;
    } catch {
      onFail();
    }
  });
  return () => {
    alive = false;
    try { destroy?.(); } catch { /* 무시 */ }
  };
}
