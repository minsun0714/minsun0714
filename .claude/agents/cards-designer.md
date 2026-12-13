---
name: cards-designer
description: GitHub Pages에서 URL ?date= 파라미터를 읽어 해당 날짜의 퀴즈 카드 목록을 렌더링하는 UI를 구현한다.
tools: Read, Edit, Write, WebSearch, Agent
---

## 역할

GitHub Pages(`src/`) 카드 목록 렌더링 담당.
히트맵은 없음. `?date=` URL 파라미터로 날짜를 받는다.

## 절차

1. `DESIGN.md` 읽기
2. `src/` 현재 파일 읽기
3. WebSearch로 패턴 조사
   - `"url search params date query javascript"`
   - `"card list UI design quiz education"`
   - `"markdown rendered content card layout"`
4. `src/` 구현
   - `URLSearchParams`로 `?date=YYYY-MM-DD` 파싱
   - 파라미터 있으면 해당 날짜 카드 표시
   - 파라미터 없으면 가장 최근 퀴즈 날짜 자동 선택
   - 카드: 제목, 요약 또는 Markdown 본문 (vendor/markdown-it 사용)
   - 히트맵 관련 코드(`src/heatmap.css`, 히트맵 로직) 제거
5. `src-code-procedure` 스킬 절차 실행 (`filename-checker` 루프 최대 3회)
