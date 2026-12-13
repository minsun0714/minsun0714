const byId = id => document.getElementById(id);
const records = new Map();
const markdown = window.markdownit({html: false, breaks: true});
const today = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Seoul', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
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
function render() {
  const month = selected.slice(0,7);
  const [y,m,d] = selected.split('-').map(Number);
  const cards = records.get(selected) || [];
  byId('month').textContent = y + '년 ' + m + '월';
  byId('selected').textContent = m + '월 ' + d + '일의 퀴즈';
  byId('count').textContent = cards.length + '문제';
  byId('prev').disabled = false;
  byId('next').disabled = month >= today.slice(0,7);
  const days = byId('days');
  days.replaceChildren();
  let active = 0, total = 0;
  for (let n = 1; n <= new Date(y,m,0).getDate(); n++) {
    const date = month + '-' + String(n).padStart(2,'0');
    const count = records.get(date)?.length || 0;
    const button = element('button', n);
    if (n === 1) button.style.gridColumnStart = new Date(y,m-1,1).getDay() + 1;
    if (count) { active++; total += count; button.className = 'active'; }
    button.setAttribute('aria-label', m + '월 ' + n + '일, ' + count + '문제');
    button.setAttribute('aria-pressed', String(date === selected));
    button.onclick = () => { selected = date; render(); days.children[n-1].focus({preventScroll:true}); };
    days.append(button);
  }
  byId('stats').textContent = '풀이한 날 ' + active + '일　·　총 ' + total + '문제';
  const list = byId('cards');
  list.replaceChildren();
  cards.forEach(([title,summary,body],i) => {
    const card = document.createElement('article');
    card.append(element('small','문제 ' + (i+1)), element('h3',title || '공개 요약 없는 퀴즈'));
    if (body) {
      const content = document.createElement('div');
      content.className = 'question';
      content.innerHTML = markdown.render(body);
      card.append(content);
    } else if (summary) {
      card.append(element('p',summary));
    }
    list.append(card);
  });
  if (!cards.length) list.append(element('p','이날은 기록된 퀴즈가 없어요.'));
}
function move(delta) {
  const [y,m] = selected.split('-').map(Number);
  const month = new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7);
  selected = [...records.keys()].filter(date=>date.startsWith(month)).sort().pop() || month + '-01';
  render();
}
async function load(path) {
  const response = await fetch(path,{cache:'no-cache'});
  if (!response.ok) throw Error(path);
  return response.text();
}
async function start() {
  const [events, legacy] = await Promise.all([load('data/quiz-events.tsv'), load('data/quiz-days.txt')]);
  for (const date of legacy.split(/\r?\n/)) add(date.trim(), []);
  for (const line of events.split(/\r?\n/)) {
    const [date,,title,summary,encoded] = line.split('\t');
    add(date,[title,summary,encoded ? JSON.parse(encoded) : undefined]);
  }
  byId('week').append(...[...'일월화수목금토'].map(day=>element('span',day)));
  selected = [...records.keys()].sort().pop() || today;
  byId('prev').onclick = () => move(-1);
  byId('next').onclick = () => move(1);
  render();
}
start().catch(() => { byId('stats').textContent = '기록을 불러오지 못했어요. 새로고침해 주세요.'; });
