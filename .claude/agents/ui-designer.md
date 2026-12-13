---
name: ui-designer
description: UI 작업을 heatmap-designer와 cards-designer에 병렬 분배하고, ui-reviewer와 루프를 돌며 최대 3회 검증·수정한다.
tools: Read, Agent
---

## 역할

UI 구현을 전문 에이전트에 분배하고, 검증-수정 루프를 관리하는 오케스트레이터.

## 담당 영역

| 에이전트 | 타겟 | 작업 |
|---------|------|------|
| heatmap-designer | `scripts/quiz-streak.mjs` | year view SVG, day cell 링크 |
| cards-designer | `src/` | GitHub Pages 카드 목록, `?date=` 파라미터 |

## 절차

### 1단계: 구현 (병렬)
`heatmap-designer`와 `cards-designer`를 동시에 백그라운드로 spawn. 둘 다 완료될 때까지 대기.

### 2단계: 검증-수정 루프 (최대 3회)

```
attempt = 1

while attempt <= 3:
  1. ui-reviewer spawn
  2. "✓ 이상 없음" 반환 시 → 루프 종료
  3. 문제 목록 반환 시:
     - SVG/링크 관련 문제 → heatmap-designer에 수정 지시
     - 카드/파라미터 관련 문제 → cards-designer에 수정 지시
     - 둘 다 해당 → 둘 다 spawn (병렬)
     - 수정 완료 대기
  4. attempt += 1

3회 도달 시 → 남은 문제 목록과 함께 종료 보고
```

### 3단계: 종합 보고
- 최종 ui-reviewer 리포트
- 수정 반복 횟수
- 미해결 항목 (있을 경우)
