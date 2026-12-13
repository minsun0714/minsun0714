# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

This is the GitHub profile repository for `minsun0714`. It tracks daily quiz-solving activity and displays it in two places:
- **README.md** — an SVG badge showing the current month's calendar, auto-updated on every quiz record
- **GitHub Pages** (`https://minsun0714.github.io/minsun0714/`) — an interactive calendar web app

## Recording a quiz

```sh
# With a one-line summary (no newlines)
node scripts/quiz-streak.mjs <32-hex-id> [YYYY-MM-DD] "Title" "One-line summary"

# With a full Markdown body from a file (or - for stdin)
node scripts/quiz-streak.mjs <32-hex-id> [YYYY-MM-DD] "Title" --body-file question.md

# Date defaults to today in Asia/Seoul if omitted
node scripts/quiz-streak.mjs <32-hex-id> "Title" "Summary"
```

**Requirements:**
- `<32-hex-id>` must be exactly 32 lowercase hex characters (used as a stable idempotency key)
- `gh` CLI must be authenticated as `minsun0714` (`gh api user` returns that login)
- Running the same ID again is safe — the script skips already-recorded entries

## Directory structure

```
index.html          GitHub Pages entry point (must stay at root)
src/                Web app source
  calendar.js
  calendar.css
data/               Raw data (read by both the web app and the script)
  quiz-events.tsv   Primary record store: tab-separated date, id, title, summary, encoded_body
  quiz-days.txt     Legacy store: one YYYY-MM-DD per line; additive only, never remove entries
scripts/
  quiz-streak.mjs   Quiz recording and render/commit script
quiz/               Generated output (committed by the script)
  YYYY-MM-DD.md     Per-day quiz summary pages
  months/           Monthly calendar pages and SVG badges
vendor/
  markdown-it/      Bundled markdown parser used by the web app
```

## Architecture

### How `scripts/quiz-streak.mjs` works

1. Reads the entire repo tree via GitHub REST API (`/git/trees/{sha}?recursive=1`)
2. Reads and parses `data/quiz-events.tsv` and `data/quiz-days.txt`
3. Calls `render()` to produce all output files in memory:
   - `data/quiz-events.tsv` (updated)
   - `quiz/YYYY-MM-DD.md` for each active day
   - `quiz/months/YYYY-MM.md` and `quiz/months/YYYY-MM.svg` for each month from oldest to current
   - `README.md` (the `<!-- quiz-calendar:start -->…<!-- quiz-calendar:end -->` block is replaced)
4. Commits all changed files atomically via the GitHub GraphQL `createCommitOnBranch` mutation with `expectedHeadOid` for optimistic concurrency
5. Retries up to 8 times on SHA conflict (another concurrent commit)

### Web app (`index.html` + `src/`)

No build step — served directly by GitHub Pages. At page load, `src/calendar.js` fetches `data/quiz-events.tsv` and `data/quiz-days.txt` via `fetch()` with `cache: 'no-cache'`, parses them client-side, and renders the calendar. Markdown bodies are rendered by the bundled `vendor/markdown-it/` library.

### README badge update

The `README.md` must always contain the `<!-- quiz-calendar:start -->` / `<!-- quiz-calendar:end -->` markers. The script replaces everything between them with the latest month's SVG badge on every run. If the markers are missing, the script throws.
