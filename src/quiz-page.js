const byId = id => document.getElementById(id);
const records = new Map();
const markdown = window.markdownit({html: false, breaks: true});

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function add(date, card) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  if (!records.has(date)) records.set(date, []);
  records.get(date).push(card);
}

function renderCards(cards) {
  const list = byId('cards');
  list.replaceChildren();
  cards.forEach(([title, summary, body], i) => {
    const card = document.createElement('article');
    card.append(element('small', '문제 ' + (i + 1)), element('h3', title || '공개 요약 없는 퀴즈'));
    if (body) {
      const content = document.createElement('div');
      content.className = 'question';
      content.innerHTML = markdown.render(body);
      card.append(content);
    } else if (summary) {
      card.append(element('p', summary));
    }
    list.append(card);
  });
  if (!cards.length) list.append(element('p', '이날은 기록된 퀴즈가 없어요.'));
}

function selectDate(dateStr) {
  const [, m, d] = dateStr.split('-').map(Number);
  byId('selected').textContent = m + '월 ' + d + '일의 퀴즈';
  const cards = records.get(dateStr) || [];
  byId('count').textContent = cards.length + '문제';
  renderCards(cards);
}

function renderYear(year) {
  byId('selected').textContent = year + '년 퀴즈';
  byId('count').textContent = '';
  const list = byId('cards');
  list.replaceChildren();

  const dates = [...records.keys()].filter(d => d.startsWith(year)).sort();
  if (!dates.length) { list.append(element('p', '이 연도의 퀴즈 기록이 없어요.')); return; }

  let curMonth = '';
  for (const dateStr of dates) {
    const [, m, d] = dateStr.split('-').map(Number);
    const monthKey = year + '-' + String(m).padStart(2,'0');
    if (monthKey !== curMonth) {
      curMonth = monthKey;
      list.append(element('h3', m + '월'));
    }
    const count = (records.get(dateStr) || []).length;
    const link = document.createElement('a');
    link.href = '?date=' + dateStr;
    link.textContent = d + '일 (' + count + '문제)';
    link.style.display = 'block';
    list.append(link);
  }
}

async function load(path) {
  const response = await fetch(path, {cache: 'no-cache'});
  if (!response.ok) throw Error(path);
  return response.text();
}

async function start() {
  const [events, legacy] = await Promise.all([
    load('data/quiz-events.tsv'),
    load('data/quiz-days.txt')
  ]);
  for (const date of legacy.split(/\r?\n/)) add(date.trim(), []);
  for (const line of events.split(/\r?\n/)) {
    const [date,, title, summary, encoded] = line.split('\t');
    add(date, [title, summary, encoded ? JSON.parse(encoded) : undefined]);
  }

  const params = new URLSearchParams(location.search);
  const paramYear = params.get('year');
  const paramDate = params.get('date');

  if (paramYear && /^\d{4}$/.test(paramYear)) {
    renderYear(paramYear);
  } else {
    const mostRecent = [...records.keys()].sort().pop();
    const dateStr = (paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate))
      ? paramDate
      : mostRecent;
    if (dateStr) {
      selectDate(dateStr);
    } else {
      byId('cards').append(element('p', '아직 퀴즈 기록이 없어요.'));
    }
  }
}

start().catch(() => {
  byId('cards').textContent = '기록을 불러오지 못했어요. 새로고침해 주세요.';
});
