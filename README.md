# 달의 별 (moon-star)

인도 베딕 점성학으로 보는 토스 미니앱이에요. 출생 차트, 인도 달력, 별 궁합, 인생 대운, 오늘 운세를 보여 줘요.

## 실행과 빌드
```
npm install
npm run dev        # 웹에서 미리 보기 (VITE_PREVIEW=1 이면 결제·광고 없이 열림)
npm run build      # 토스 콘솔에 올리는 moon-star.ait 만들기 (vite build 뒤 ait build)
```

## 넣어야 하는 값 (.env)
```
VITE_AD_REWARDED_ID=   # 보상형 광고 ID
VITE_AD_BANNER_ID=     # 배너 광고 ID
VITE_SKU_DASHA_REPORT= # 평생 대운 정밀 리포트 상품 ID
VITE_SKU_LOVE_REPORT=  # 결혼·인연 리포트 상품 ID
VITE_OG_BASE=          # 카톡 미리보기 이미지(og-images) 올린 주소
```

- 콘솔 등록 자료: `console/`
- 카톡 미리보기 이미지: `og-images/`
