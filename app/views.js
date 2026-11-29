// Views: pure HTML strings for each page. The state lives in main.js, these
// functions only turn it into markup the browser shows.

import { CATEGORIES } from './data.js';

export const money = (n) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function dashboard(state, totals) {
  const rate = totals.income > 0 ? Math.round(((totals.income - totals.expenses) / totals.income) * 100) : 0;
  return `
  <h1>Household budget — November 2026</h1>
  <p class="lede">One household, one month, every dollar accounted for. Add a transaction below and the totals, charts and budgets update at once.</p>
  <section class="cards">
    <div class="card"><div class="label">Balance</div><div class="value ${totals.balance >= 0 ? 'good' : 'bad'}">${money(totals.balance)}</div></div>
    <div class="card"><div class="label">Income</div><div class="value good">${money(totals.income)}</div></div>
    <div class="card"><div class="label">Expenses</div><div class="value bad">${money(totals.expenses)}</div></div>
    <div class="card"><div class="label">Savings rate</div><div class="value">${rate}%</div></div>
  </section>
  <div class="grid2">
    <section class="panel"><h2>Spending by category</h2><canvas id="donut" width="420" height="260"></canvas><p class="muted">Food is the biggest everyday cost this month, after rent.</p></section>
    <section class="panel"><h2>Last 6 months</h2><canvas id="bars" width="420" height="260"></canvas><p class="muted">Monthly spending, June to November 2026.</p></section>
  </div>
  <section class="panel"><h2>Recent transactions</h2>${txTable(state.transactions.slice(-6).reverse(), false)}</section>
  <p><a href="#/transactions">See all transactions →</a> &nbsp;·&nbsp; <a href="#/budgets">Check budgets →</a> &nbsp;·&nbsp; <a href="#/goals">Savings goal →</a></p>`;
}

export function txTable(rows, withDelete) {
  if (rows.length === 0) return '<p class="muted">No transactions match.</p>';
  const body = rows.map((t) => `<tr>
    <td>${esc(t.date)}</td><td>${esc(t.note)}</td><td>${esc(t.category)}</td>
    <td class="num ${t.type === 'income' ? 'pos' : 'neg'}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td>
    ${withDelete ? `<td><button class="danger" data-del="${t.id}">Delete</button></td>` : ''}
  </tr>`).join('');
  return `<table><thead><tr><th>Date</th><th>Note</th><th>Category</th><th class="num">Amount</th>${withDelete ? '<th></th>' : ''}</tr></thead><tbody>${body}</tbody></table>`;
}

export function addForm() {
  const opts = CATEGORIES.map((c) => `<option>${c}</option>`).join('');
  return `<section class="panel"><h2>Add a transaction</h2>
  <form class="add" id="add-form">
    <label>Type<select name="type"><option value="expense">Expense</option><option value="income">Income</option></select></label>
    <label>Amount (USD)<input name="amount" type="number" min="0.01" step="0.01" value="25" required></label>
    <label>Category<select name="category">${opts}</select></label>
    <label>Date<input name="date" type="date" value="2026-11-29" required></label>
    <label>Note<input name="note" type="text" placeholder="What was it for?" value=""></label>
    <button type="submit">Add</button>
  </form></section>`;
}

export function transactionsPage(state, filter) {
  return `<h1>Transactions</h1><p class="lede">Every income and expense, newest first. Filter by month or category, or search by note.</p>
  ${addForm()}
  <section class="panel"><div class="toolbar">
    <label>Month <select id="f-month"><option value="2026-11">November 2026</option><option value="">All months</option></select></label>
    <label>Category <select id="f-cat"><option value="">All categories</option>${CATEGORIES.map((c) => `<option ${filter.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label>Search <input id="f-q" type="search" placeholder="Search notes" value="${esc(filter.q)}"></label>
    <button class="ghost" id="f-reset">Reset</button>
    <button class="ghost" id="f-export">Export JSON</button>
  </div>${txTable(state.filtered, true)}</section>`;
}

export function budgetsPage(state) {
  const rows = CATEGORIES.map((c) => {
    const spent = state.spentByCat[c] || 0;
    const limit = state.budgets[c] || 0;
    const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
    const over = spent > limit;
    return `<div class="bar-row"><span>${c}</span><div class="bar"><i class="${over ? 'over' : ''}" style="width:${pct}%"></i></div>
    <span>${money(spent)} / ${money(limit)}${over ? ' — over budget' : ''}</span></div>`;
  }).join('');
  return `<h1>Budgets</h1><p class="lede">Monthly limits per category for November 2026. A red bar means the household has spent more than the limit.</p>
  <section class="panel"><h2>November limits</h2>${rows}
  <p class="muted">Total budget: ${money(Object.values(state.budgets).reduce((a, b) => a + b, 0))}. Total spent: ${money(Object.values(state.spentByCat).reduce((a, b) => a + b, 0))}.</p></section>
  <section class="panel"><h2>Edit a limit</h2><form class="add" id="budget-form">
    <label>Category<select name="category">${CATEGORIES.map((c) => `<option>${c}</option>`).join('')}</select></label>
    <label>New limit (USD)<input name="limit" type="number" min="0" step="1" value="200" required></label>
    <button type="submit">Save limit</button></form></section>`;
}

export function goalsPage(state) {
  const g = state.goal;
  const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
  const left = Math.max(0, g.target - g.saved);
  return `<h1>Savings goal</h1><p class="lede">One goal at a time, with a clear target and real progress.</p>
  <section class="panel"><h2>${esc(g.name)}</h2>
  <p>${money(g.saved)} saved of ${money(g.target)} — ${pct}% there, ${money(left)} to go.</p>
  <div class="progress"><i style="width:${pct}%"></i></div>
  <form class="add" id="goal-form" style="margin-top:16px">
    <label>Add savings (USD)<input name="amount" type="number" min="1" step="1" value="50" required></label>
    <button type="submit">Add to savings</button></form>
  <p class="muted">Adding savings moves money from this month's balance into the goal.</p></section>`;
}

export function notFound() {
  return `<h1>Page not found</h1><p class="lede">That page does not exist in this budget site.</p><p><a href="#/">Back to the dashboard →</a></p>`;
}
