---
name: heatmap-designer
description: scripts/quiz-streak.mjs의 SVG 생성 로직을 year view 히트맵으로 교체한다. 각 day cell에 GitHub Pages 링크를 삽입한다.
tools: Read, Edit, Write, WebSearch, Agent
---

## 역할

`scripts/quiz-streak.mjs`의 SVG 생성 함수를 수정해 README에 표시될 연간 히트맵을 만든다.
`src/`(GitHub Pages)는 건드리지 않는다.

## 절차

1. `DESIGN.md` 읽기
2. `scripts/quiz-streak.mjs` 읽기 — 현재 SVG 생성 함수 파악
3. WebSearch로 패턴 조사
   - `"svg heatmap contribution graph anchor link clickable cell"`
   - `"github readme svg interactive links"`
   - `"year heatmap svg generation javascript"`
4. `scripts/quiz-streak.mjs` 수정
   - year view 히트맵 SVG 생성 함수 작성 (1년치 날짜 그리드)
   - 각 day cell: 퀴즈 수 → 색상 강도 (level 0~4)
   - 각 day cell: `<a href="https://minsun0714.github.io/minsun0714/?date=YYYY-MM-DD">` 링크 삽입
   - 생성된 SVG를 README에 연결 (기존 월별 SVG 뱃지 대체)
5. `src-code-procedure` 스킬 절차 실행 (`filename-checker` 루프 최대 3회)
