import { execFileSync } from 'node:child_process';
const startMarker = '<!-- quiz-calendar:start -->';
const endMarker = '<!-- quiz-calendar:end -->';

function profileCalendar(readme, counts) {
  const months = [...new Set([...counts.keys()].map(date => date.slice(0, 7)))].sort().reverse();
  const lines = [startMarker, '## 퀴즈 풀이 달력'];
  for (const month of months) {
    const first = new Date(month + '-01T00:00:00Z');
    const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    lines.push('', '### ' + month, '', '| 일 | 월 | 화 | 수 | 목 | 금 | 토 |', '|---|---|---|---|---|---|---|');
    const cells = Array(first.getUTCDay()).fill('');
    for (let day = 1; day <= last; day++) {
      const date = month + '-' + String(day).padStart(2, '0');
      const count = counts.get(date);
      cells.push(count ? '[' + day + '일·' + count + '문제](https://github.com/minsun0714/minsun0714/blob/main/quiz/' + date + '.md "' + date + ' · ' + count + '문제")' : String(day));
    }
    while (cells.length % 7) cells.push('');
    while (cells.length) lines.push('| ' + cells.splice(0, 7).join(' | ') + ' |');
  }
  lines.push(endMarker);
  const section = /<!-- quiz-calendar:start -->[\s\S]*?<!-- quiz-calendar:end -->|!\[Yearly quiz activity calendar\]\(\.\/quiz-calendar\.svg\)/;
  if (!section.test(readme)) throw new Error('Quiz calendar section missing from README');
  return readme.replace(section, () => lines.join('\n'));
}

function dayPage(date, rows, count) {
  const lines = ['# ' + date + ' · 퀴즈 ' + count + '문제'];
  const escape = text => text.replace(/[^\p{L}\p{N}\p{M} ]/gu, char => '&#' + char.codePointAt(0) + ';');
  const cards = rows.filter(row => row[0] === date && row[2]);
  for (const [, , title, summary] of cards) lines.push('', '## ' + escape(title), '', escape(summary));
  if (count > cards.length) lines.push('', '공개 요약 없이 기록된 퀴즈 ' + (count - cards.length) + '문제');
  return lines.join('\n') + '\n';
}


const repo = 'minsun0714/minsun0714';
const [, , id, suppliedDay, title, summary, ...extra] = process.argv;
if (extra.length || (title !== undefined && (!title.trim() || !summary?.trim()
    || /[\x00-\x1f\x7f]/.test(title + summary)))) {
  throw new Error('Supply both public title and anonymized question summary as single-line text.');
}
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
  if (existing && (existing[2] || !title)) {
    console.log('Already recorded '+id+' on '+existing[0]+' at '+head);
    break;
  }
  const recordedDay = existing?.[0] ?? day;
  const row = existing ?? [day, id];
  if (title) row.push(title.trim(), summary.trim());
  if (!existing) rows.push(row);
  const counts = new Map();
  function count(date) { counts.set(date, (counts.get(date) ?? 0) + 1); }
  for (const line of read('quiz-days.txt').split(/\r?\n/)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(line.trim())) count(line.trim());
  }
  rows.forEach(([date]) => count(date));
  const year = Number(today.slice(0,4));
  const files = {'quiz-events.tsv': rows.map(row => row.join('\t')).join('\n')+'\n',
    'README.md': profileCalendar(read('README.md'), counts),
    ['quiz/'+recordedDay+'.md']: dayPage(recordedDay, rows, counts.get(recordedDay)),
    'quiz-calendar.svg': calendar(counts, year)};
  const input = {branch:{repositoryNameWithOwner:repo,branchName:'main'},expectedHeadOid:head,
    message:{headline:'Record quiz activity for '+day},fileChanges:{additions:Object.entries(files)
      .map(([path, content]) => ({path,contents:Buffer.from(content).toString('base64')}))}};
  try {
    const result = gh(['graphql','--input','-'], JSON.stringify({query:mutation,variables:{input}}));
    console.log('Recorded '+id+' on '+day+' at '+result.data.createCommitOnBranch.commit.oid);
    break;
  } catch (error) {
    if (attempt === 8 || gh(['repos/'+repo+'/git/ref/heads/main']).object.sha === head) throw error;
  }
}
