// 토스 콘솔의 '분석 > 이벤트'와 '핵심 지표(전환 지표)'에 쓰일 기록, 그리고 리뷰 요청.
// 개인정보(이름, 생일, 태어난 곳)는 절대 담지 않아요.
import { Analytics, requestReview } from '@apps-in-toss/web-framework';

export type EventName =
  | 'chart_created' // 출생 정보를 넣고 내 차트를 처음(또는 다시) 만든 순간: 대표 전환 추천
  | 'checkin_stamp' // 오늘 출석 도장을 찍은 순간
  | 'mission_complete' // 오늘의 미션 '했어요'
  | 'compat_result_view' // 궁합 결과를 본 순간
  | 'share_send' // 메시지로 공유를 보낸 순간 (kind: star / invite / compat_result)
  | 'report_purchase_complete'; // 유료 리포트 결제가 끝난 순간

export function track(name: EventName, params: Record<string, string | number | boolean> = {}): void {
  try {
    void Analytics.log({ log_name: name, log_type: 'event', params }).catch(() => {});
  } catch {
    /* 토스 밖(미리보기)에서는 조용히 넘어가요 */
  }
}

// 리뷰 요청: 만족한 순간에만, 한 번 켠 동안(세션) 한 번, 30일에 한 번까지.
// 보상이나 화면 이동은 리뷰와 전혀 묶지 않아요. 토스가 피로도에 따라 안 띄울 수도 있어요.
const REVIEW_KEY = 'vedic.review.v1';
let askedThisSession = false;

export function askReview(reason: 'purchase' | 'streak'): void {
  if (askedThisSession) return;
  try {
    const last = Number(localStorage.getItem(REVIEW_KEY) || 0);
    if (Date.now() - last < 30 * 24 * 3600 * 1000) return;
    if (!requestReview.isSupported()) return;
    askedThisSession = true;
    localStorage.setItem(REVIEW_KEY, String(Date.now()));
    track_review(reason);
    void requestReview().catch(() => {});
  } catch {
    /* 무시 */
  }
}

function track_review(reason: string) {
  try {
    void Analytics.log({ log_name: 'review_prompt', log_type: 'event', params: { reason } }).catch(() => {});
  } catch {
    /* 무시 */
  }
}
