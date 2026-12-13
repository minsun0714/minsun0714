const byId = id => document.getElementById(id);
const records = new Map();
const markdown = window.markdownit({html: false, breaks: true});
const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());
let selected;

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

function toYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

function levelOf(count) {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  if (count <= 6) return 3;
  return 4;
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
  selected = dateStr;

  // Update heatmap button states
  document.querySelectorAll('#heatmap button.day').forEach(btn => {
    const isSel = btn.dataset.date === dateStr;
    btn.setAttribute('aria-pressed', String(isSel));
    btn.classList.toggle('selected', isSel);
  });

  // Update heading and count
  const [, m, d] = dateStr.split('-').map(Number);
  byId('selected').textContent = m + '월 ' + d + '일의 퀴즈';
  const cards = records.get(dateStr) || [];
  byId('count').textContent = cards.length + '문제';

  // Render cards (fallback; cards-designer may override via quiz:dateselect)
  renderCards(cards);

  // Dispatch event for cards-designer
  document.dispatchEvent(new CustomEvent('quiz:dateselect', {
    detail: { date: dateStr, cards }
  }));
}

function buildHeatmap() {
  const heatmap = byId('heatmap');

  // Calculate start: Sunday on or before 1 year ago
  const [ty, tm, td] = today.split('-').map(Number);
  const yearAgo = new Date(ty - 1, tm - 1, td);
  yearAgo.setDate(yearAgo.getDate() - yearAgo.getDay()); // back to Sunday

  // Month labels row (one span per week column)
  const monthLabels = document.createElement('div');
  monthLabels.className = 'month-labels';
  monthLabels.setAttribute('aria-hidden', 'true');

  // Cells grid
  const cellsGrid = document.createElement('div');
  cellsGrid.className = 'cells-grid';

  let cur = new Date(yearAgo);
  let lastLabeledMonth = -1;

  while (toYMD(cur) <= today) {
    // Per-week: determine month label for this column
    const weekStart = new Date(cur);
    let monthLabel = '';
    for (let d = 0; d < 7; d++) {
      const checkDay = new Date(weekStart);
      checkDay.setDate(checkDay.getDate() + d);
      if (toYMD(checkDay) > today) break;
      const mo = checkDay.getMonth();
      if (mo !== lastLabeledMonth) {
        lastLabeledMonth = mo;
        monthLabel = (mo + 1) + '월';
        break;
      }
    }
    const labelSpan = document.createElement('span');
    labelSpan.textContent = monthLabel;
    monthLabels.append(labelSpan);

    // Per-week: add 7 day cells (Sun–Sat)
    for (let d = 0; d < 7; d++) {
      const dayDate = new Date(cur);
      dayDate.setDate(dayDate.getDate() + d);
      const dateStr = toYMD(dayDate);

      if (dateStr > today) {
        // Placeholder for days after today in the final incomplete week
        const ph = document.createElement('div');
        ph.className = 'day placeholder';
        ph.setAttribute('aria-hidden', 'true');
        cellsGrid.append(ph);
      } else {
        const count = records.get(dateStr)?.length || 0;
        const btn = document.createElement('button');
        btn.className = 'day level-' + levelOf(count);
        btn.dataset.date = dateStr;
        const [, bm, bd] = dateStr.split('-').map(Number);
        btn.setAttribute('aria-label', bm + '월 ' + bd + '일, ' + count + '문제');
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', () => selectDate(dateStr));
        cellsGrid.append(btn);
      }
    }

    // Advance to next Sunday
    cur.setDate(cur.getDate() + 7);
  }

  const scroll = document.createElement('div');
  scroll.className = 'heatmap-scroll';
  scroll.append(monthLabels, cellsGrid);
  heatmap.append(scroll);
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

  buildHeatmap();

  // Auto-select most recent date with quizzes
  selected = [...records.keys()].sort().pop() || today;
  selectDate(selected);
}

start().catch(() => {
  byId('heatmap').textContent = '기록을 불러오지 못했어요. 새로고침해 주세요.';
});
