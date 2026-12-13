---
name: ui-reviewer
description: README SVG와 GitHub Pages src/를 DESIGN.md 목표와 웹 표준 기준으로 검증하고 문제점을 보고한다.
tools: Read, WebSearch
---

## 역할

DESIGN.md 목표 기준으로 두 화면을 검증한다.

## 절차

1. `DESIGN.md` 읽기 — 목표 확인
2. `scripts/quiz-streak.mjs` 읽기 (SVG 생성 로직)
3. `src/` 파일 전체 읽기 (GitHub Pages)
4. 아래 체크리스트 순서대로 점검
5. 필요시 WebSearch로 기준 재확인

## 체크리스트

**README SVG (`scripts/quiz-streak.mjs`)**
- [ ] year view (1년치) 히트맵 생성 여부
- [ ] 퀴즈 수에 따른 색상 강도 반영
- [ ] 각 day cell에 `?date=YYYY-MM-DD` 링크 포함
- [ ] 링크 URL이 `https://minsun0714.github.io/minsun0714/?date=` 형식

**GitHub Pages (`src/`)**
- [ ] 히트맵 없음 확인 (heatmap 관련 코드 미존재)
- [ ] `URLSearchParams`로 `?date=` 파라미터 파싱
- [ ] 파라미터 있을 때 해당 날짜 카드 표시
- [ ] 파라미터 없을 때 최근 날짜 fallback
- [ ] 한국어 `word-break: keep-all`
- [ ] 터치 타겟 최소 44×44px (카드 내 요소)

## 출력 형식

문제 항목만 나열한다. 없으면 `✓ 이상 없음` 한 줄 반환한다.
