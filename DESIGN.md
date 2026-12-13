# DESIGN.md

퀴즈 스트릭 시스템의 두 화면 설계를 기술합니다.

---

## README (github.com/minsun0714)

**연간 히트맵 SVG** — `scripts/quiz-streak.mjs`가 생성해 커밋.

- 1년치 날짜를 가로로 펼친 그리드 (GitHub 잔디 / 백준 스트릭 형태)
- 각 day cell = 퀴즈 수에 따라 색상 강도 변화 (0문제: 가장 연함, 많을수록 진함)
- 각 day cell = `<a href="https://minsun0714.github.io/minsun0714/?date=YYYY-MM-DD">` 링크
- 클릭 시 GitHub Pages 카드 목록 페이지로 이동

---

## GitHub Pages (minsun0714.github.io/minsun0714/)

**퀴즈 카드 목록** — 히트맵 없음.

- URL `?date=YYYY-MM-DD` 파라미터를 읽어 해당 날짜의 카드 목록 표시
- 파라미터 없으면 가장 최근 퀴즈 날짜 자동 선택
- 카드: 제목, 요약 또는 Markdown 본문 (markdown-it 렌더링)

---

## 역할 분담 (에이전트)

| 에이전트 | 타겟 | 작업 |
|---------|------|------|
| heatmap-designer | `scripts/quiz-streak.mjs` | year view SVG 생성, day cell에 링크 삽입 |
| cards-designer | `src/` | GitHub Pages 카드 목록, `?date=` 파라미터 파싱 |

---

## 제거되는 것

- GitHub Pages의 히트맵 (`src/heatmap.css`, `src/quiz-page.js`의 히트맵 로직)
- 월 단위 달력 (이미 제거됨)
