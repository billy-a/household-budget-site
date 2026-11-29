// Yest Budget: state, routing and charts. The site is static files only:
// data.js holds the sample figures, views.js renders the pages, and this
// file keeps the household's edits in localStorage and draws the charts.
//
//   #/                dashboard, with summary cards and charts
//   #/transactions    add, filter, search, delete and export
//   #/budgets         monthly limits per category
//   #/goals           one savings goal
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { CATEGORIES, DEFAULT_BUDGETS, SAMPLE_TRANSACTIONS, DEFAULT_GOAL } from './data.js';
import { dashboard, transactionsPage, budgetsPage, goalsPage, notFound, money } from './views.js';

const KEY = 'yest-budget-v1';
const app = document.getElementById('app');
let filter = { cat: '', q: '' };

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (Array.isArray(s.transactions)) return s;
    }
  } catch { /* a broken save falls back to the sample data */ }
  return { transactions: SAMPLE_TRANSACTIONS, budgets: DEFAULT_BUDGETS, goal: DEFAULT_GOAL };
}

let state = load();
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

function monthOf(t) { return t.date.slice(0, 7); }
function totalsFor(month) {
  const rows = state.transactions.filter((t) => monthOf(t) === month);
  const income = rows.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0);
  const expenses = rows.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  return { income, expenses, balance: income - expenses };
}

function spentByCat(month) {
  const out = {};
  for (const t of state.transactions) {
    if (t.type === 'expense' && monthOf(t) === month) out[t.category] = (out[t.category] || 0) + t.amount;
  }
  return out;
}

function filteredTx() {
  return state.transactions.filter((t) => {
    if (filter.cat && t.category !== filter.cat) return false;
    if (filter.q && !t.note.toLowerCase().includes(filter.q.toLowerCase()) && !t.category.toLowerCase().includes(filter.q.toLowerCase())) return false;
    return true;
  }).slice().reverse();
}

function drawDonut(canvas, spent) {
  const ctx = canvas.getContext('2d');
  const total = Object.values(spent).reduce((a, b) => a + b, 0);
  const colors = ['#0b6e4f', '#2f80ed', '#e67e22', '#9b59b6', '#16a085', '#c0392b', '#7f8c8d', '#d4ac0d', '#5d6d7e'];
  let start = -Math.PI / 2;
  const cx = 130, cy = 130, r = 95, inner = 55;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  CATEGORIES.forEach((c, i) => {
    const v = spent[c] || 0;
    if (v <= 0) return;
    const a = (v / total) * Math.PI * 2;
    ctx.beginPath(); ctx.fillStyle = colors[i % colors.length];
    ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, start, start + a); ctx.closePath(); ctx.fill();
    start += a;
  });
  ctx.beginPath(); ctx.fillStyle = '#fff'; ctx.arc(cx, cy, inner, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#17202a'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(money(total), cx, cy + 6);
  let y = 30;
  ctx.textAlign = 'left'; ctx.font = '14px system-ui';
  CATEGORIES.forEach((c, i) => {
    const v = spent[c] || 0;
    if (v <= 0) return;
    ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(250, y - 11, 12, 12);
    ctx.fillStyle = '#17202a'; ctx.fillText(`${c} ${money(v)}`, 268, y);
    y += 24;
  });
}

function drawBars(canvas) {
  const ctx = canvas.getContext('2d');
  const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  const labels = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
  const vals = months.map((m) => totalsFor(m).expenses);
  const max = Math.max(...vals, 1);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const bw = 48, gap = 18, base = 220;
  months.forEach((m, i) => {
    const h = Math.round((vals[i] / max) * 170);
    const x = 20 + i * (bw + gap);
    ctx.fillStyle = i === months.length - 1 ? '#0b6e4f' : '#7fb8a4';
    ctx.fillRect(x, base - h, bw, h);
    ctx.fillStyle = '#17202a'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(money(vals[i]), x + bw / 2, base - h - 6);
    ctx.fillText(labels[i], x + bw / 2, base + 18);
  });
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  const totals = totalsFor('2026-11');
  if (hash === '#/' || hash === '') {
    app.innerHTML = dashboard(state, totals);
    drawDonut(document.getElementById('donut'), spentByCat('2026-11'));
    drawBars(document.getElementById('bars'));
  } else if (hash.startsWith('#/transactions')) {
    app.innerHTML = transactionsPage({ ...state, filtered: filteredTx() }, filter);
    bindTransactions();
  } else if (hash.startsWith('#/budgets')) {
    app.innerHTML = budgetsPage({ ...state, spentByCat: spentByCat('2026-11') });
    bindBudgets();
  } else if (hash.startsWith('#/goals')) {
    app.innerHTML = goalsPage(state);
    bindGoals();
  } else {
    app.innerHTML = notFound();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function bindTransactions() {
  const form = document.getElementById('add-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const amount = Number(f.get('amount'));
    if (!amount || amount <= 0) return;
    state.transactions.push({
      id: 't' + Date.now(), type: f.get('type'), amount,
      category: f.get('category'), date: f.get('date'), note: f.get('note') || 'No note',
    });
    save(); render();
  });
  document.getElementById('f-cat').addEventListener('change', (e) => { filter.cat = e.target.value; render(); });
  document.getElementById('f-q').addEventListener('input', (e) => { filter.q = e.target.value; render(); });
  document.getElementById('f-reset').addEventListener('click', () => { filter = { cat: '', q: '' }; render(); });
  document.getElementById('f-export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'yest-budget-backup.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  app.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', () => {
    state.transactions = state.transactions.filter((t) => t.id !== btn.dataset.del);
    save(); render();
  }));
}

function bindBudgets() {
  document.getElementById('budget-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    state.budgets[f.get('category')] = Number(f.get('limit'));
    save(); render();
  });
}

function bindGoals() {
  document.getElementById('goal-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Number(new FormData(e.target).get('amount'));
    if (!amount || amount <= 0) return;
    state.goal.saved += amount;
    save(); render();
  });
}

window.addEventListener('hashchange', render);
render();
