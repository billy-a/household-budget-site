// Dashboard overview — asymmetric Bento hierarchy designed so household cash flow
// reads immediately on desktop (1280x800) and mobile (390x844) in Light & Dark modes.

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
  const rawBudgetPct = pct(summary.expenses, summary.totalBudgeted);
  const meterClass = rawBudgetPct > 100 ? 'is-over' : rawBudgetPct >= 85 ? 'is-tight' : '';

  const recentRows = sortByDateDesc(
    state.transactions.filter((t) => monthOf(t) === ym),
  ).slice(0, 4);

  const totalGoalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalGoalTarget = state.goals.reduce((s, g) => s + g.target, 0);

  return `
  <section class="page-head">
    <div class="page-head-title">
      <h1>${esc(monthLabel(ym))} Overview</h1>
    </div>
    <div class="head-status">
      <span class="pill ${summary.remainingBudget >= 0 ? 'pill-good' : 'pill-bad'}">
        Safe pace <strong class="tabular">${moneyWhole(summary.dailySafeSpend)}/day</strong> · ${summary.daysLeft}d left
      </span>
      ${overCats.length > 0
        ? `<a class="pill pill-warn" href="#/budgets">${overCats.length} ${overCats.length === 1 ? 'envelope' : 'envelopes'} over limit</a>`
        : `<span class="pill pill-good">All envelopes on track</span>`}
    </div>
  </section>

  <section class="bento-overview" aria-label="Monthly cash flow summary">
    <article class="metric-card metric-hero">
      <div class="metric-hero-top">
        <div>
          <span class="metric-label">Available Cash Flow</span>
          <div class="metric-figure ${summary.availableToSpend >= 0 ? 'pos' : 'neg'}">${money(summary.availableToSpend)}</div>
        </div>
        <span class="mono-meta">${summary.txCount} ${summary.txCount === 1 ? 'entry' : 'entries'}</span>
      </div>
      <div class="hero-breakdown">
        <div class="hero-stat">
          <span>Income</span>
          <strong class="pos">${money(summary.income)}</strong>
        </div>
        <div class="hero-stat">
          <span>Expenses</span>
          <strong class="neg">${money(summary.expenses)}</strong>
        </div>
        <div class="hero-stat">
          <span>To Goals</span>
          <strong class="info">${money(summary.savedTransfers)}</strong>
        </div>
      </div>
    </article>

    <article class="metric-card">
      <span class="metric-label">Monthly Plan Used</span>
      <strong class="metric-figure">${rawBudgetPct}%</strong>
      <div class="meter"><i class="${meterClass}" style="width:${usedBudgetPct}%"></i></div>
      <span class="metric-meta tabular">${moneyWhole(summary.expenses)} of ${moneyWhole(summary.totalBudgeted)} planned</span>
    </article>

    <article class="metric-card">
      <span class="metric-label">Savings Rate</span>
      <strong class="metric-figure">${summary.savingsRate}%</strong>
      <span class="metric-meta">Net surplus <span class="tabular ${summary.netCashFlow >= 0 ? 'pos' : 'neg'}">${moneyWhole(summary.netCashFlow)}</span></span>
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
        ? `<div class="empty-state">
            <p>No transactions recorded in ${esc(monthLabel(ym))}.</p>
            <div class="empty-actions">
              <button class="btn-primary btn-sm" type="button" data-open-record="expense">Record first entry</button>
            </div>
          </div>`
        : `<div class="table-wrap"><table class="ledger-table compact">
            <thead>
              <tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th></tr>
            </thead>
            <tbody>
              ${recentRows.map((t) => `<tr>
                <td class="muted tabular nowrap">${formatShortDate(t.date)}</td>
                <td class="desc-cell">${esc(t.note)}</td>
                <td><span class="cat-badge"><i style="background:${categoryColor(t.category)}"></i>${esc(t.category)}</span></td>
                <td class="num tabular ${t.type === 'income' ? 'pos' : t.type === 'savings' ? 'info' : 'neg'}">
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
          ? `<p class="muted small">Every scheduled bill for ${esc(monthLabel(ym, true))} is paid.</p>`
          : `<ul class="bill-mini-list">
              ${unpaidBills.slice(0, 2).map((b) => `<li class="bill-mini-item">
                <div>
                  <strong>${esc(b.name)}</strong>
                  <span class="mono-meta">Due day ${b.dueDay} · ${b.autopay ? 'Autopay' : 'Manual'}</span>
                </div>
                <div class="bill-mini-right">
                  <span class="tabular medium">${moneyWhole(b.amount)}</span>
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
        ${state.goals.length === 0
          ? `<p class="muted small">No reserves configured yet. <a href="#/goals">Create a goal →</a></p>`
          : `<div class="goal-pulse">
              <div class="goal-pulse-top">
                <span>Combined Reserves</span>
                <strong class="tabular">${moneyWhole(totalGoalSaved)} / ${moneyWhole(totalGoalTarget)}</strong>
              </div>
              <div class="meter"><i style="width:${clamp(pct(totalGoalSaved, totalGoalTarget), 0, 100)}%"></i></div>
              <p class="muted small">${pct(totalGoalSaved, totalGoalTarget)}% funded across ${state.goals.length} household reserves.</p>
            </div>`}
      </article>
    </div>
  </section>`;
}

export function bindDashboard(container, { rerender, notify, openQuickRecord }) {
  container.querySelectorAll('[data-dash-pay]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.dashPay;
      const result = toggleBillPaid(id);
      if (result) {
        notify(`Marked ${result.bill.name} paid (${money(result.bill.amount)}).`, {
          undo: () => {
            toggleBillPaid(id);
            notify(`Reopened ${result.bill.name}.`);
            rerender();
          },
        });
        rerender();
      }
    });
  });

  container.querySelectorAll('[data-open-record]').forEach((btn) => {
    btn.addEventListener('click', () => openQuickRecord({ type: btn.dataset.openRecord || 'expense' }));
  });
}
