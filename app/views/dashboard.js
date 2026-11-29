// Dashboard overview — designed so the entire household financial picture
// reads clearly at a glance on both desktop (1280x800) and mobile (390x844).

import { categoryColor, EXPENSE_CATEGORIES } from '../data.js';
import { renderCashFlowChart, renderDonutChart } from '../charts.js';
import { clamp, esc, formatShortDate, money, moneyWhole, monthLabel, pct } from '../format.js';
import {
  getBillsForMonth,
  getMonthSummary,
  getSixMonthTrend,
  getSpentByCategory,
  getState,
  monthOf,
  sortByDateDesc,
  toggleBillPaid,
} from '../store.js';

export function renderDashboard() {
  const state = getState();
  const ym = state.activeMonth;
  const summary = getMonthSummary(ym);
  const spent = getSpentByCategory(ym);
  const trend = getSixMonthTrend(ym);
  const bills = getBillsForMonth(ym);

  const unpaidBills = bills.filter((b) => !b.paid);
  const unpaidTotal = unpaidBills.reduce((s, b) => s + b.amount, 0);
  const overCats = EXPENSE_CATEGORIES.filter((c) => (spent[c] || 0) > (state.budgets[c] || 0));
  const usedBudgetPct = clamp(pct(summary.expenses, summary.totalBudgeted), 0, 100);

  const recentRows = sortByDateDesc(
    state.transactions.filter((t) => monthOf(t) === ym),
  ).slice(0, 4);

  const totalGoalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalGoalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  const topGoal = state.goals[0];

  return `
  <section class="page-head">
    <div>
      <p class="eyebrow">${esc(state.householdName)} · Monthly Book</p>
      <h1>${esc(monthLabel(ym))} Overview</h1>
    </div>
    <div class="head-status">
      <span class="pill ${summary.remainingBudget >= 0 ? 'pill-good' : 'pill-bad'}">
        Safe pace: <strong class="tabular">${moneyWhole(summary.dailySafeSpend)}/day</strong> (${summary.daysLeft}d left)
      </span>
      ${overCats.length > 0
        ? `<a class="pill pill-warn" href="#/budgets">${overCats.length} ${overCats.length === 1 ? 'category' : 'categories'} over limit</a>`
        : `<span class="pill pill-good">All envelopes on track</span>`}
    </div>
  </section>

  <section class="kpi-grid" aria-label="Monthly summary metrics">
    <article class="kpi-card kpi-featured">
      <span class="kpi-label">Available Cash Flow</span>
      <strong class="kpi-value tabular ${summary.availableToSpend >= 0 ? 'pos' : 'neg'}">${money(summary.availableToSpend)}</strong>
      <span class="kpi-meta">After ${moneyWhole(summary.savedTransfers)} moved to goals</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">Household Income</span>
      <strong class="kpi-value tabular pos">${money(summary.income)}</strong>
      <span class="kpi-meta">${summary.txCount} ledger entries in ${esc(monthLabel(ym, true))}</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">Total Expenses</span>
      <strong class="kpi-value tabular neg">${money(summary.expenses)}</strong>
      <span class="kpi-meta">${usedBudgetPct}% of ${moneyWhole(summary.totalBudgeted)} monthly plan</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">Savings Rate</span>
      <strong class="kpi-value tabular">${summary.savingsRate}%</strong>
      <span class="kpi-meta">Net surplus ${moneyWhole(summary.netCashFlow)}</span>
    </article>
  </section>

  <section class="grid-two charts-row">
    <article class="panel">
      <div class="panel-head">
        <h2>Spending by Category</h2>
        <a class="panel-link" href="#/budgets">Envelope limits →</a>
      </div>
      ${renderDonutChart(spent)}
    </article>
    <article class="panel">
      <div class="panel-head">
        <h2>6-Month Cash Flow</h2>
        <a class="panel-link" href="#/transactions">Full ledger →</a>
      </div>
      ${renderCashFlowChart(trend)}
    </article>
  </section>

  <section class="grid-asymmetric bottom-row">
    <article class="panel">
      <div class="panel-head">
        <h2>Recent ${esc(monthLabel(ym, true))} Activity</h2>
        <a class="panel-link" href="#/transactions">View all (${summary.txCount}) →</a>
      </div>
      ${recentRows.length === 0
        ? `<p class="muted">No transactions recorded in ${esc(monthLabel(ym))}. <a href="#/transactions?new=1">Add the first entry →</a></p>`
        : `<div class="table-wrap"><table class="ledger-table compact">
            <thead>
              <tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th></tr>
            </thead>
            <tbody>
              ${recentRows.map((t) => `<tr>
                <td class="muted nowrap">${formatShortDate(t.date)}</td>
                <td class="desc-cell">${esc(t.note)}</td>
                <td><span class="cat-badge"><i style="background:${categoryColor(t.category)}"></i>${esc(t.category)}</span></td>
                <td class="num tabular ${t.type === 'income' ? 'pos' : t.type === 'savings' ? 'teal' : 'neg'}">
                  ${t.type === 'income' ? '+' : '−'}${money(t.amount)}
                </td>
              </tr>`).join('')}
            </tbody>
          </table></div>`}
    </article>

    <div class="side-stack">
      <article class="panel">
        <div class="panel-head">
          <h2>Upcoming Bills</h2>
          <a class="panel-link" href="#/bills">${unpaidBills.length} due (${moneyWhole(unpaidTotal)}) →</a>
        </div>
        ${unpaidBills.length === 0
          ? `<p class="muted">Every scheduled bill for ${esc(monthLabel(ym, true))} is paid.</p>`
          : `<ul class="bill-mini-list">
              ${unpaidBills.slice(0, 2).map((b) => `<li class="bill-mini-item">
                <div>
                  <strong>${esc(b.name)}</strong>
                  <span class="muted">Due day ${b.dueDay} · ${b.autopay ? 'Autopay' : 'Manual'}</span>
                </div>
                <div class="bill-mini-right">
                  <span class="tabular strong">${moneyWhole(b.amount)}</span>
                  <button class="btn-xs" data-dash-pay="${b.id}" type="button">Mark paid</button>
                </div>
              </li>`).join('')}
            </ul>`}
      </article>

      <article class="panel">
        <div class="panel-head">
          <h2>Savings Goals</h2>
          <a class="panel-link" href="#/goals">${state.goals.length} active →</a>
        </div>
        <div class="goal-pulse">
          <div class="goal-pulse-top">
            <span>Combined Household Reserves</span>
            <strong class="tabular">${moneyWhole(totalGoalSaved)} / ${moneyWhole(totalGoalTarget)}</strong>
          </div>
          <div class="meter"><i style="width:${clamp(pct(totalGoalSaved, totalGoalTarget), 0, 100)}%"></i></div>
          <p class="muted small">Combined progress across ${state.goals.length} household reserves (${pct(totalGoalSaved, totalGoalTarget)}% funded).</p>
        </div>
      </article>
    </div>
  </section>`;
}

export function bindDashboard(container, { rerender, notify }) {
  container.querySelectorAll('[data-dash-pay]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const result = toggleBillPaid(btn.dataset.dashPay);
      if (result) {
        notify(`Marked ${result.bill.name} paid and logged ${money(result.bill.amount)} to ledger.`);
        rerender();
      }
    });
  });
}
