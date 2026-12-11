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

function monthFiles(month, counts, oldest, newest) {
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
  const nav = [];
  if (month > oldest) nav.push('[← 이전 달](' + root + 'quiz/months/' + shiftMonth(month, -1) + '.md)');
  if (month < newest) nav.push('[다음 달 →](' + root + 'quiz/months/' + shiftMonth(month, 1) + '.md)');
  const links = active.reverse().map(date => '[' + Number(date.slice(-2)) + '일 · ' + counts.get(date) + '문제](' + root + 'quiz/' + date + '.md)');
  const body = ['![ ' + label + ' · ' + total + '문제](https://raw.githubusercontent.com/' + repo + '/main/quiz/months/' + month + '.svg)', nav.join('　·　'), '### 날짜별 퀴즈', links.join('　·　') || '이달에 기록된 퀴즈가 없습니다.'].filter(Boolean).join('\n\n');
  return {body, svg: svg.concat('</svg>', '').join('\n')};
}

function xml(text) {
  return text.replace(/[&<>"']/g, char => '&#' + char.codePointAt(0) + ';');
}

function sheet(height, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="476" height="${height}" viewBox="0 0 476 ${height}" font-family="system-ui, Malgun Gothic, sans-serif" fill="#21334b"><title>${xml(title)}</title><rect x=".5" y=".5" width="475" height="${height - 1}" rx="14" fill="#fcfdff" stroke="#cbd5e3"/>`;
}

// Reserve a full em for Korean and wide glyphs. Wrap long identifiers too.
function wrap(text, limit) {
  const lines = [];
  let line = '';
  let width = 0;
  for (const word of text.trim().split(/\s+/u)) {
    const chars = [...word];
    const units = ch => /[a-z0-9]/.test(ch) ? 0.63 : ch === ' ' ? 0.35 : 1;
    const wordWidth = chars.reduce((sum, ch) => sum + units(ch), 0);
    if (line && width + 0.35 + wordWidth > limit) {
      lines.push(line);
      line = '';
      width = 0;
    }
    for (const ch of (line ? [' ', ...chars] : chars)) {
      if (width + units(ch) > limit) {
        lines.push(line);
        line = '';
        width = 0;
      }
      line += ch;
      width += units(ch);
    }
  }
  return [...lines, line];
}

function dayPage(date, rows, count, files) {
  const month = date.slice(0, 7);
  const lines = ['[← ' + Number(month.slice(-2)) + '월 달력](' + root + 'quiz/months/' + month + '.md)', '', '# ' + Number(month.slice(-2)) + '월 ' + Number(date.slice(-2)) + '일의 퀴즈', '', count + '문제'];
  const cards = rows.filter(row => row[0] === date && row[2]);
  cards.forEach(([, id, title, summary], index) => {
    const heading = wrap(title, 17);
    const body = wrap(summary, 22);
    const bodyY = 48 + heading.length * 30 + 23;
    const height = bodyY + (body.length - 1) * 28 + 26;
    const svg = [sheet(height, title),
      '<path d="M0 28H10" stroke="#2856b5" stroke-width="4"/>',
      `<text x="23" y="33" font-size="15" fill="#2856b5">문제 ${index + 1}</text>`];
    heading.forEach((line, i) => svg.push(`<text x="23" y="${65 + i * 30}" font-size="23" font-weight="700">${xml(line)}</text>`));
    body.forEach((line, i) => svg.push(`<text x="23" y="${bodyY + i * 28}" font-size="18" fill="#40506a">${xml(line)}</text>`));
    const path = 'quiz/cards/' + id + '.svg';
    files[path] = svg.concat('</svg>', '').join('\n');
    lines.push('', '<img src="./cards/' + id + '.svg" alt="' + xml(title + '. ' + summary) + '">');
  });
  if (count > cards.length) lines.push('', '공개 요약 없이 기록된 퀴즈 ' + (count - cards.length) + '문제');
  return lines.join('\n') + '\n';
}
function render(readme, rows, counts, today) {
  const newest = today.slice(0, 7);
  const oldest = [shiftMonth(newest, -1), ...[...counts.keys()].map(date => date.slice(0, 7))].sort()[0];
  const files = {};
  for (let month = oldest; month <= newest; month = shiftMonth(month, 1)) {
    const {body, svg} = monthFiles(month, counts, oldest, newest);
    files['quiz/months/' + month + '.svg'] = svg;
    const page = '## 퀴즈 풀이 달력\n\n' + body;
    files['quiz/months/' + month + '.md'] = page + '\n';
    if (month === newest) {
      const section = /<!-- quiz-calendar:start -->[\s\S]*?<!-- quiz-calendar:end -->|!\[Yearly quiz activity calendar\]\(\.\/quiz-calendar\.svg\)/;
      if (!section.test(readme)) throw new Error('Quiz calendar section missing from README');
      files['README.md'] = readme.replace(section, () => [startMarker, page, endMarker].join('\n'));
    }
  }
  for (const [date, count] of counts) files['quiz/' + date + '.md'] = dayPage(date, rows, count, files);
  return files;
}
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
