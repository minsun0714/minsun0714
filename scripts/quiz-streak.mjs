import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const repo = 'minsun0714/minsun0714';
const root = 'https://github.com/' + repo + '/blob/main/';
const startMarker = '<!-- quiz-calendar:start -->';
const endMarker = '<!-- quiz-calendar:end -->';

function shiftMonth(month, delta) {
  const date = new Date(month + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}

function monthPage(month, counts, oldest, newest) {
  const first = new Date(month + '-01T00:00:00Z');
  const days = new Date(Date.parse(shiftMonth(month, 1) + '-01') - 86400000).getUTCDate();
  const cells = Array(first.getUTCDay()).fill('');
  let total = 0;
  let active = 0;
  for (let day = 1; day <= days; day++) {
    const date = month + '-' + String(day).padStart(2, '0');
    const count = counts.get(date);
    if (count) {
      cells.push(`**[${day}](${root}quiz/${date}.md "${date} 퀴즈 ${count}문제")**`);
      total += count;
      active++;
    } else {
      cells.push(String(day));
    }
  }
  while (cells.length % 7) cells.push('');
  const lines = ['### ' + first.getUTCFullYear() + '년 ' + (first.getUTCMonth() + 1) + '월', '',
    active ? active + '일 동안 ' + total + '문제' : '이달에는 기록된 퀴즈가 없습니다.', '',
    '| 일 | 월 | 화 | 수 | 목 | 금 | 토 |', '|:---:|:---:|:---:|:---:|:---:|:---:|:---:|'];
  while (cells.length) lines.push('| ' + cells.splice(0, 7).join(' | ') + ' |');
  const nav = [];
  if (month > oldest) nav.push('[← 이전 달](' + root + 'quiz/months/' + shiftMonth(month, -1) + '.md)');
  if (month < newest) nav.push('[다음 달 →](' + root + 'quiz/months/' + shiftMonth(month, 1) + '.md)');
  return lines.concat('', nav.join('　')).join('\n');
}

function dayPage(date, rows, count) {
  const month = date.slice(0, 7);
  const lines = ['[← ' + Number(month.slice(-2)) + '월 달력](' + root + 'quiz/months/' + month + '.md)', '',
    '# ' + Number(month.slice(-2)) + '월 ' + Number(date.slice(-2)) + '일의 퀴즈', '', count + '문제'];
  const cards = rows.filter(row => row[0] === date && row[2]);
  const escape = text => text.replace(/[^\p{L}\p{M}\p{N} ]/gu, ch => '&#' + ch.codePointAt(0) + ';');
  cards.forEach(([, , title, summary], index) => {
    lines.push('', '<table><tbody><tr><td>', '<sub>문제 ' + (index + 1) + '</sub>',
      '<h3>' + escape(title) + '</h3>', '<p>' + (summary ? escape(summary) : '<a href="https://minsun0714.github.io/minsun0714/">퀴즈 달력에서 문제 본문 보기</a>') + '</p>', '</td></tr></tbody></table>');
  });
  if (count > cards.length) lines.push('', '공개 요약 없이 기록된 퀴즈 ' + (count - cards.length) + '문제');
  return lines.join('\n') + '\n';
}

function xml(text) {
  return text.replace(/[&<>"']/g, char => '&#' + char.codePointAt(0) + ';');
}

function yearHeatmap(counts, today) {
  const year = today.slice(0, 4);
  const janFirst = new Date(year + '-01-01T00:00:00Z');
  const todayDate = new Date(today + 'T00:00:00Z');
  const janDow = janFirst.getUTCDay();
  const startDate = new Date(janFirst);
  startDate.setUTCDate(startDate.getUTCDate() - janDow);
  const totalDays = Math.round((todayDate - startDate) / 86400000) + 1;
  const totalWeeks = Math.ceil(totalDays / 7);

  const BASE = 'https://minsun0714.github.io/minsun0714/';
  // 모든 셀을 <a href>EMOJI</a>로 통일 → 너비가 완전히 동일하게 보장
  // 월 표시: 1️⃣–9️⃣, 🔟(10월), 🕚(11월), 🕛(12월)
  const MONTH_EMOJI = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟','🕚','🕛'];
  const monthFirstWeek = new Map(); // 'YYYY-MM' -> week index
  const grid = Array.from({length: 7}, () => []);

  for (let d = 0; d < totalDays; d++) {
    const date = new Date(startDate);
    date.setUTCDate(date.getUTCDate() + d);
    const dateStr = date.toISOString().slice(0, 10);
    const dow = d % 7;
    const week = Math.floor(d / 7);
    const mk = dateStr.slice(0, 7);
    // 그 달의 1일이 속한 주(week) 기록
    if (dateStr.endsWith('-01') && dateStr >= year + '-01-01') monthFirstWeek.set(mk, week);
    // 모든 셀 동일 구조: <a href>EMOJI</a> → 연간 범위 밖은 ⬛
    if (dateStr < year + '-01-01') {
      grid[dow].push(`<a href="${BASE}?date=${dateStr}">⬛</a>`);
    } else {
      const n = counts.get(dateStr) ?? 0;
      const emoji = n === 0 ? '⬜' : n <= 2 ? '🟩' : n <= 4 ? '💚' : '🌲';
      grid[dow].push(`<a href="${BASE}?date=${dateStr}">${emoji}</a>`);
    }
  }

  // 월 헤더 행: 모든 슬롯을 <a href>EMOJI</a>로 통일 → 데이터 셀과 동폭 보장
  const yearUrl = `${BASE}?year=${year}`;
  const PAD = '    '; // 행 레이블 너비(4칸)
  let monthHeader = PAD;
  for (let w = 0; w < totalWeeks; w++) {
    let found = false;
    for (const [mk, fw] of monthFirstWeek) {
      if (fw === w) {
        const monthIdx = parseInt(mk.slice(5,7),10) - 1;
        monthHeader += `<a href="${BASE}?date=${year}-${mk.slice(5,7)}-01">${MONTH_EMOJI[monthIdx]}</a>`;
        found = true; break;
      }
    }
    if (!found) monthHeader += `<a href="${yearUrl}">⬛</a>`;
  }

  // 행 레이블: Mon/Wed/Fri만 표시
  const ROW_LABELS = ['   ','Mon','   ','Wed','   ','Fri','   '];
  const dataRows = [0,1,2,3,4,5,6].map(dow =>
    ROW_LABELS[dow] + ' ' + grid[dow].join('')
  );

  const heatmapPre = '<pre>\n' + monthHeader + '\n' + dataRows.join('\n') + '\n</pre>';

  // 연도 선택기: 데이터가 있는 연도 목록 (최신순)
  const years = [...new Set([...counts.keys()].map(d => d.slice(0,4)))].sort().reverse();
  if (!years.includes(year)) years.unshift(year);
  const yearLinks = years.map(y =>
    y === year ? `**${y}**` : `[${y}](https://minsun0714.github.io/minsun0714/?year=${y})`
  ).join('<br>');

  // 테이블로 히트맵(좌) + 연도(우) 배치
  return `<table><tr><td>\n\n${heatmapPre}\n\n</td><td valign="top">\n\n${yearLinks}\n\n</td></tr></table>`;
}

function render(readme, rows, counts, today) {
  const newest = today.slice(0, 7);
  const oldest = [shiftMonth(newest, -1), ...[...counts.keys()].map(date => date.slice(0, 7))].sort()[0];
  const files = {};
  for (let month = oldest; month <= newest; month = shiftMonth(month, 1)) {
    const body = monthPage(month, counts, oldest, newest);
    const page = '## 퀴즈 풀이 달력\n\n' + body;
    files['quiz/months/' + month + '.md'] = page + '\n';
    if (month === newest) {
      const section = /<!-- quiz-calendar:start -->[\s\S]*?<!-- quiz-calendar:end -->/;
      if (!section.test(readme)) throw new Error('Quiz calendar section missing from README');
      const svgContent = yearHeatmap(counts, today);
      const profile = '## 퀴즈 풀이 히트맵\n\n' + svgContent + '\n';
      files['README.md'] = readme.replace(section, () => [startMarker, profile, endMarker].join('\n'));
    }
  }
  for (const [date, count] of counts) files['quiz/' + date + '.md'] = dayPage(date, rows, count);
  return files;
}

const [, , id, suppliedDay, title, argument, ...extra] = process.argv;
// The issuing bot passes the public question exactly as shown, before answers or grading.
// node scripts/quiz-streak.mjs ID YYYY-MM-DD TITLE --body-file question.md  (use - for stdin)
// node scripts/quiz-streak.mjs --rerender  (re-render README with existing data, no new entry)
const rerenderMode = id === '--rerender';
const fileMode = argument === '--body-file';
if (!rerenderMode && extra.length !== (fileMode ? 1 : 0)) throw Error('Unexpected arguments; use TITLE --body-file FILE.');
const body = fileMode ? readFileSync(extra[0] === '-' ? 0 : extra[0], 'utf8') : argument;
if (title !== undefined && (!title.trim() || /[\x00-\x1f\x7f]/.test(title) || !body?.trim())) {
  throw Error('Supply a public title and question text.');
}
const fullBody = fileMode || /[\r\n\t]/.test(body ?? '');
const encoded = fullBody ? JSON.stringify(body) : undefined;
const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());
const day = suppliedDay ?? today;
if (!rerenderMode && (!/^[0-9a-f]{32}$/.test(id ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(day)
    || new Date(day).toISOString().slice(0, 10) !== day || day > today)) {
  throw new Error('Usage: node scripts/quiz-streak.mjs <stable 32 lowercase hex ID> [YYYY-MM-DD in KST]');
}

function gh(args, input) {
  return JSON.parse(execFileSync('gh', ['api', ...args], {
    encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe']
  }));
}

if (gh(['user']).login !== repo.split('/')[0]) throw new Error('Sign in to gh as the profile owner.');
const mutation = 'mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}';
for (let attempt = 1; attempt <= 8; attempt++) {
  const head = gh(['repos/'+repo+'/git/ref/heads/main']).object.sha;
  const tree = gh(['repos/'+repo+'/git/trees/'+head+'?recursive=1']).tree;
  function read(path) {
    const entry = tree.find(e => e.path === path);
    return entry ? Buffer.from(gh(['repos/'+repo+'/git/blobs/'+entry.sha]).content, 'base64').toString('utf8') : '';
  }
  const events = read('data/quiz-events.tsv');
  const rows = events.trim() ? events.trim().split(/\r?\n/).map(line => line.split('\t')) : [];
  const counts = new Map();
  function count(date) { counts.set(date, (counts.get(date) ?? 0) + 1); }
  for (const line of read('data/quiz-days.txt').split(/\r?\n/)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(line.trim())) count(line.trim());
  }
  rows.forEach(([date]) => count(date));

  if (!rerenderMode) {
    const existing = rows.find(row => row[1] === id);
    if (existing && (existing[4] || (!encoded && (existing[2] || !title)))) {
      console.log('Already recorded '+id+' on '+existing[0]+' at '+head);
      break;
    }
    const row = existing ?? [day, id];
    if (title && !row[2]) {
      row[2] = title.trim();
      row[3] = fullBody ? '' : body.trim();
    }
    if (encoded) row[4] = encoded;
    if (!existing) rows.push(row);
  }

  const baseFiles = rerenderMode ? {} : {'data/quiz-events.tsv': rows.map(row => row.join('\t')).join('\n')+'\n'};
  const files = {...baseFiles, ...render(read('README.md'), rows, counts, today)};
  const headline = rerenderMode ? 'Re-render README heatmap' : 'Record quiz activity for '+day;
  const input = {branch:{repositoryNameWithOwner:repo,branchName:'main'},expectedHeadOid:head,
    message:{headline},fileChanges:{additions:Object.entries(files)
      .filter(([path, content]) => {
        const blob = createHash('sha1').update('blob ' + Buffer.byteLength(content) + '\0').update(content).digest('hex');
        return tree.find(entry => entry.path === path)?.sha !== blob;
      })
      .map(([path, content]) => ({path,contents:Buffer.from(content).toString('base64')}))}};
  try {
    const result = gh(['graphql','--input','-'], JSON.stringify({query:mutation,variables:{input}}));
    console.log((rerenderMode ? 'Re-rendered README at ' : 'Recorded '+id+' on '+day+' at ')+result.data.createCommitOnBranch.commit.oid);
    break;
  } catch (error) {
    if (attempt === 8 || gh(['repos/'+repo+'/git/ref/heads/main']).object.sha === head) throw error;
  }
}
