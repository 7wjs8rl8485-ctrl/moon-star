import { generateHapticFeedback } from '@apps-in-toss/web-framework';

type Kind = 'tickWeak' | 'success' | 'tap';

/** 토스 안에서만 진동을 줘요. 밖에서는 조용히 넘어가요 */
export function haptic(type: Kind) {
  try {
    generateHapticFeedback({ type }).catch(() => {});
  } catch {
    /* 지원하지 않는 환경 */
  }
}
