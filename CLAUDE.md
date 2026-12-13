# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

orca 봇 연동 퀴즈 스트릭 트래커. `data/`에 기록이 쌓이고 `scripts/quiz-streak.mjs`가 렌더링해 커밋. GitHub Pages(`src/`)로 히트맵 캘린더 표시. **현재 UI/UX 재정비 중** — 목표: `DESIGN.md` 참고.

## 핵심 동작

- `scripts/quiz-streak.mjs`는 GitHub REST/GraphQL API로 직접 커밋한다 (로컬 git 없음). `expectedHeadOid`로 낙관적 동시성 제어, 충돌 시 최대 8회 재시도.
- `README.md`에 `<!-- quiz-calendar:start -->`/`<!-- quiz-calendar:end -->` 마커가 반드시 있어야 한다. 없으면 스크립트가 throw.
- `data/quiz-days.txt`는 레거시. 항목을 삭제하면 카운트가 줄어드니 추가만 한다.
- 웹앱은 빌드 없음. `index.html`은 루트에 고정 (GitHub Pages 요구사항).
- 퀴즈 호출 방법: `orca.md` 참고.
