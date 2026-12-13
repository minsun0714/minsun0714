# orca 봇 설정

퀴즈를 출제한 직후, 답변이나 채점 전에 아래 명령으로 기록합니다.

## 호출 명령

```sh
node scripts/quiz-streak.mjs <id> <YYYY-MM-DD> <title> --body-file <file>
```

또는 stdin으로:

```sh
echo "$body" | node scripts/quiz-streak.mjs <id> <YYYY-MM-DD> <title> --body-file -
```

## 인수

| 인수 | 설명 |
|------|------|
| `id` | 퀴즈 고유 식별자. **32자리 소문자 16진수** (예: `a3f1...`). 같은 퀴즈는 항상 동일한 ID를 사용해야 멱등성이 보장됨 |
| `YYYY-MM-DD` | 출제 날짜 (KST 기준). 생략하면 오늘 날짜로 자동 설정 |
| `title` | 퀴즈 제목. 한 줄, 제어 문자 없음 |
| `--body-file` | 퀴즈 본문 Markdown 파일 경로. `-`이면 stdin |

## 본문 형식

퀴즈 본문은 Markdown으로 작성합니다.

```markdown
**카테고리 · 주제**

상황 설명...

```코드 (있을 경우)```

**질문 내용은 굵게 표시합니다.**

힌트나 고려사항을 추가해도 좋습니다.
```

## 주의사항

- `gh` CLI가 `minsun0714`로 로그인되어 있어야 합니다 (`gh api user`로 확인)
- 동일 ID로 재실행해도 중복 기록되지 않습니다
- 스크립트가 커밋까지 직접 수행합니다 (별도 git 작업 불필요)
