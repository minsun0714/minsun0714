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
function profilePreview(month, counts) {
  const first = new Date(month + '-01T00:00:00Z');
  const offset = first.getUTCDay();
  const days = new Date(Date.parse(shiftMonth(month, 1) + '-01') - 86400000).getUTCDate();
  const dates = Array.from({length: days}, (_, i) => month + '-' + String(i + 1).padStart(2, '0'));
  const active = dates.filter(date => counts.has(date));
  const total = active.reduce((sum, date) => sum + counts.get(date), 0);
  const height = 145 + Math.ceil((days + offset) / 7) * 47;
  const label = first.getUTCFullYear() + '년 ' + (first.getUTCMonth() + 1) + '월';
  const svg = [sheet(height, label),
    '<path d="M25 81H451" stroke="#cbd5e3"/>',
    `<text x="24" y="37" font-size="15" fill="#506078">${first.getUTCFullYear()}년</text>`,
    `<text x="22" y="69" font-size="35" font-weight="750">${first.getUTCMonth() + 1}월</text>`,
    `<text x="452" y="64" text-anchor="end" font-size="17">${active.length}일 동안 ${total}문제</text>`];
  [...'일월화수목금토'].forEach((name, i) => svg.push(`<text x="${46 + i * 64}" y="112" text-anchor="middle" fill="#53647a" font-size="16">${name}</text>`));
  dates.forEach((date, i) => {
    const pos = offset + i;
    const x = 46 + pos % 7 * 64;
    const y = 148 + Math.floor(pos / 7) * 47;
    if (counts.has(date)) {
      svg.push(`<g transform="translate(${x} ${y - 6}) rotate(-8)"><ellipse rx="23" ry="17" fill="#e7efff"/><path d="M13 -14C-10 -24 -29 -9 -21 8C-13 22 18 18 22 4C26 -8 15 -16 2 -16" fill="none" stroke="#2856b5" stroke-width="2.5" stroke-linecap="round"/></g>`);
    }
    svg.push(`<text x="${x}" y="${y}" text-anchor="middle" font-size="19">${i + 1}</text>`);
  });
  return svg.concat('</svg>', '').join('\n');
}

function xml(text) {
  return text.replace(/[&<>"']/g, char => '&#' + char.codePointAt(0) + ';');
}

function sheet(height, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="476" height="${height}" viewBox="0 0 476 ${height}" font-family="system-ui, Malgun Gothic, sans-serif" fill="#21334b"><title>${xml(title)}</title><rect x=".5" y=".5" width="475" height="${height - 1}" rx="14" fill="#fcfdff" stroke="#cbd5e3"/>`;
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
      const section = /<!-- quiz-calendar:start -->[\s\S]*?<!-- quiz-calendar:end -->|!\[Yearly quiz activity calendar\]\(\.\/quiz-calendar\.svg\)/;
      if (!section.test(readme)) throw new Error('Quiz calendar section missing from README');
      const latest = [...counts.keys()].sort().pop();
      const previewMonth = (latest || today).slice(0, 7);
      const previewPath = 'quiz/months/' + previewMonth + '.svg';
      files[previewPath] = profilePreview(previewMonth, counts);
      const label = previewMonth + ' 퀴즈 달력 열기' + (latest ? ' · 최근 풀이 ' + latest : '');
      const profile = '## 퀴즈 풀이 달력\n\n[![' + label + '](https://raw.githubusercontent.com/' +
        repo + '/main/' + previewPath + ')](https://minsun0714.github.io/minsun0714/)';
      files['README.md'] = readme.replace(section, () => [startMarker, profile, endMarker].join('\n'));
    }
  }
  for (const [date, count] of counts) files['quiz/' + date + '.md'] = dayPage(date, rows, count);
  return files;
}
const [, , id, suppliedDay, title, argument, ...extra] = process.argv;
// The issuing bot passes the public question exactly as shown, before answers or grading.
// node quiz-streak.mjs ID YYYY-MM-DD TITLE --body-file question.md  (use - for stdin)
const fileMode = argument === '--body-file';
if (extra.length !== (fileMode ? 1 : 0)) throw Error('Unexpected arguments; use TITLE --body-file FILE.');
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
if (!/^[0-9a-f]{32}$/.test(id ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(day)
    || new Date(day).toISOString().slice(0, 10) !== day || day > today) {
  throw new Error('Usage: node quiz-streak.mjs <stable 32 lowercase hex ID> [YYYY-MM-DD in KST]');
}

function gh(args, input) {
  return JSON.parse(execFileSync('gh', ['api', ...args], {
    encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe']
  }));
}

function calendar(counts, year) {
  const start = Date.UTC(year, 0, 1);
  const offset = new Date(start).getUTCDay();
  const colors = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];
  const parts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 758 155" role="img">',
    '<title>' + year + ' quiz activity</title><rect width="100%" height="100%" fill="white"/>',
    '<g font-family="sans-serif" fill="#24292f"><text x="4" y="17">' + year + ' quiz activity</text>'];
  for (let i = 0; start + i * 86400000 < Date.UTC(year + 1, 0, 1); i++) {
    const d = new Date(start + i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const count = counts.get(key) ?? 0;
    const x = 4 + Math.floor((i + offset) / 7) * 14;
    const y = 39 + d.getUTCDay() * 14;
    if (d.getUTCDate() === 1) parts.push('<text x="'+x+'" y="33" font-size="11">'+d.toLocaleString('en', {month:'short',timeZone:'UTC'})+'</text>');
    parts.push('<rect x="'+x+'" y="'+y+'" width="12" height="12" rx="2" fill="'+colors[Math.min(count,4)]+'"><title>'+key+': '+count+'</title></rect>');
  }
  parts.push('<text x="4" y="151" font-size="11">Answered quizzes per day</text>');
  colors.forEach((color, i) => parts.push('<rect x="'+(145+i*42)+'" y="141" width="12" height="12" fill="'+color+'"/><text x="'+(160+i*42)+'" y="151" font-size="11">'+i+(i===4?'+':'')+'</text>'));
  return parts.join('\n')+'\n</g></svg>\n';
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
  const events = read('quiz-events.tsv');
  const rows = events.trim() ? events.trim().split(/\r?\n/).map(line => line.split('\t')) : [];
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
  const counts = new Map();
  function count(date) { counts.set(date, (counts.get(date) ?? 0) + 1); }
  for (const line of read('quiz-days.txt').split(/\r?\n/)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(line.trim())) count(line.trim());
  }
  rows.forEach(([date]) => count(date));
  const year = Number(today.slice(0,4));
  const files = {'quiz-events.tsv': rows.map(row => row.join('\t')).join('\n')+'\n',
    ...render(read('README.md'), rows, counts, today),
    'quiz-calendar.svg': calendar(counts, year)};
  const input = {branch:{repositoryNameWithOwner:repo,branchName:'main'},expectedHeadOid:head,
    message:{headline:'Record quiz activity for '+day},fileChanges:{additions:Object.entries(files)
      .filter(([path, content]) => {
        const blob = createHash('sha1').update('blob ' + Buffer.byteLength(content) + '\0').update(content).digest('hex');
        return tree.find(entry => entry.path === path)?.sha !== blob;
      })
      .map(([path, content]) => ({path,contents:Buffer.from(content).toString('base64')}))}};
  try {
    const result = gh(['graphql','--input','-'], JSON.stringify({query:mutation,variables:{input}}));
    console.log('Recorded '+id+' on '+day+' at '+result.data.createCommitOnBranch.commit.oid);
    break;
  } catch (error) {
    if (attempt === 8 || gh(['repos/'+repo+'/git/ref/heads/main']).object.sha === head) throw error;
  }
}
