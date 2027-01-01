import { defineConfig } from '@apps-in-toss/web-framework/config';

// appName은 토스 콘솔에 등록할 앱 ID로 바꿔야 해요. 앱 이름과 아이콘은 콘솔에서 정해요.
export default defineConfig({
  appName: 'moon-star',
  permissions: [],
  navigationBar: { withBackButton: true, withHomeButton: false },
  webBundleDir: 'dist',
});
