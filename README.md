# AI 추천 총선 개표방송

**"치킨 뭐 시킬까?"를 AI한테 물어보는 사람이, AI마다 왜 다른 답을 하는지 일요일 밤 개표방송처럼 보고 "어느 AI 말을 믿을지" 스스로 판단하게 해 주는 사이트입니다.**

지금은 AI 하나에 물어보고 그 답을 그대로 믿습니다. 그런데 같은 질문에도 GPT, 네이버 AI 브리핑, Claude, Gemini, 구글 AI 개요, 네이버 AI탭의 1위가 서로 다릅니다. 이 사이트는 [GenRank.com](https://www.genrank.com)이 매주 AI 6곳에 똑같이 던진 질문의 답을 **선거**로 바꿔 보여 줍니다.

| GenRank.com 데이터 | 방송에서 |
|---|---|
| 측정 질문 하나 (예: "치킨 프랜차이즈 순위 알려줘") | 선거구 |
| 그 질문에 답한 AI 6곳 | 투표소 |
| AI별 가중치 (`/models`) | 투표소별 선거인단 의석 (합계 100석) |
| AI 답의 순위 (`/questions/results`) | 투표지 — 1위에게 의석을 몰아줌 |
| 답이 들어온 시각 (`measured_at`) | 실제 개표 순서 |
| 답이 인용한 출처, 답변 원문 | 투표소를 누르면 보이는 근거 |
| 지난주 결과 (`/questions/{slug}/history`) | 출구조사, 현역·재선·교체 |
| 카테고리 공식 순위 (`/categories/{key}/rankings`) | 광역 집계 (GenRank.com 공식 순위 그대로) |
| 측정 방식 버전 (`/methodology`) | 선거법 개정 공지 |
| 지역 측정 질문 (`/regions`, "해운대 카페 추천해 줘") | 지방선거 지도: 75개 지역, 합의 당선인지 한 AI가 혼자 정했는지 |
| 측정 진행 상황 (`/runs`) | 일요일 밤 실시간 전국 개표율 |

## 공정성 원칙
- 선거구 당선자는 **이 방송의 개표 규칙**(투표소별 1위에게 의석 몰아주기)으로 정한 것이며 GenRank.com 공식 점수가 아닙니다. 화면에 규칙을 적어 둡니다.
- 광역 순위는 GenRank.com 공식 순위를 바꾸지 않고 그대로 씁니다.
- AI가 추천한 순위일 뿐 맛·품질·판매 순위가 아니라고 모든 화면에 적습니다. 모든 화면에 "출처: GenRank.com"과 측정 주를 표시합니다.
- 측정 방식의 큰 번호가 바뀐 주끼리는 재선·교체를 판정하지 않습니다.

## 구조
- `scripts/snapshot.mjs` — 한 주에 한 번 API를 불러 `public/data/{주}/broadcast.json`으로 저장 (약 100건 호출). 사이트는 이 파일만 읽으므로 방문자가 늘어도 API를 부르지 않습니다.
- `scripts/provinces.mjs` — 다루는 카테고리(광역)와 방송용 이름
- `src/election.ts` — 개표 규칙 (의석 배분, 당선 확실 판정, 재선·교체)
- `src/news.ts` — 하단 속보 자막 (데이터로 계산한 사실만)
- `.github/workflows/pages.yml` — 매주 일요일 02:30(KST) 자료 갱신 후 GitHub Pages 배포

## 실행
```bash
npm install
echo GENRANK_API_KEY=grk_... > .env   # 키는 저장소에 올리지 않습니다 (.gitignore)
npm run snapshot                       # 이번 주 개표 자료 받기
npm run dev
```

## AI 도구 사용
코드 작성과 기획 정리에 Claude(Anthropic)를 사용했습니다.

데이터 출처: GenRank.com
