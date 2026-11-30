// Zero-based monthly budget envelopes with live inline editing,
// over-budget warnings, member spending breakdown, and last-month autofill.

import { CATEGORY_META, categoryColor, EXPENSE_CATEGORIES } from '../data.js';
import { clamp, esc, money, moneyWhole, monthLabel, pct } from '../format.js';
import {
  getMemberBreakdown,
  getMonthSummary,
  getSpentByCategory,
  getState,
  matchBudgetsToPreviousMonth,
  setBudgetLimit,
} from '../store.js';

export function renderBudgets() {
  const state = getState();
  const ym = state.activeMonth;
  const summary = getMonthSummary(ym);
  const spent = getSpentByCategory(ym);
  const members = getMemberBreakdown(ym);

  const plannedGoals = state.goals.reduce((s, g) => s + (Number(g.monthlyPlan) || 0), 0);
  const totalAssigned = summary.totalBudgeted + plannedGoals;
  const unassigned = summary.income - totalAssigned;
  const assignedPct = clamp(pct(totalAssigned, summary.income), 0, 100);

  const overCount = EXPENSE_CATEGORIES.filter((c) => (spent[c] || 0) > (state.budgets[c] || 0)).length;

  const envelopeRows = EXPENSE_CATEGORIES.map((cat) => {
    const meta = CATEGORY_META.find((m) => m.name === cat);
    const actual = spent[cat] || 0;
    const limit = Number(state.budgets[cat]) || 0;
    const left = limit - actual;
    const ratio = limit > 0 ? Math.round((actual / limit) * 100) : actual > 0 ? 100 : 0;
    const isOver = actual > limit;
    const isTight = !isOver && ratio >= 85 && meta?.group !== 'Fixed';
    const barClass = isOver ? 'is-over' : isTight ? 'is-tight' : 'is-ok';

    return `<div class="envelope-row ${isOver ? 'row-over' : ''}">
      <div class="envelope-info">
        <div class="envelope-title">
          <span class="cat-dot" style="background:${categoryColor(cat)}"></span>
          <strong>${esc(cat)}</strong>
          <span class="group-tag">${esc(meta?.group || 'General')}</span>
          ${isOver ? `<span class="alert-chip">Over by ${moneyWhole(Math.abs(left))}</span>` : ''}
        </div>
        <div class="meter thick"><i class="${barClass}" style="width:${clamp(ratio, 0, 100)}%"></i></div>
        <div class="envelope-sub">
          <span class="tabular">Spent <strong>${money(actual)}</strong> (${ratio}%)</span>
          <span class="tabular ${isOver ? 'neg' : 'muted'}">
            ${isOver ? `${money(Math.abs(left))} above limit` : `${money(left)} remaining`}
          </span>
        </div>
      </div>
      <div class="envelope-edit">
        <label class="sr-only" for="limit-${esc(cat)}">${esc(cat)} monthly limit</label>
        <div class="currency-input">
          <span>$</span>
          <input id="limit-${esc(cat)}" type="number" min="0" step="1" value="${limit}" data-budget-cat="${esc(cat)}" inputmode="decimal">
        </div>
        <button class="btn-xs btn-ghost" type="button" data-save-cat="${esc(cat)}">Save</button>
      </div>
    </div>`;
  }).join('');

  const memberEntries = Object.entries(members).sort((a, b) => b[1] - a[1]);
  const totalMemberSpend = memberEntries.reduce((s, [, v]) => s + v, 0);

  return `
  <section class="page-head">
    <div class="page-head-title">
      <h1>Monthly Budgets</h1>
      <p class="page-sub">Zero-based envelope allocation for ${esc(monthLabel(ym))}</p>
    </div>
    <div class="head-actions">
      <button class="btn-ghost" id="btn-match-prev" type="button">Match Last Month</button>
      <button class="btn-primary" id="btn-budget-record" type="button">+ Log Expense</button>
    </div>
  </section>

  <section class="kpi-strip-3" aria-label="Budget allocation summary">
    <article class="metric-card metric-hero">
      <div class="metric-hero-top">
        <div>
          <span class="metric-label">${unassigned >= 0 ? 'Unassigned Buffer' : 'Over-Assigned'}</span>
          <div class="metric-figure ${unassigned >= 0 ? 'pos' : 'neg'}">${money(unassigned)}</div>
        </div>
        <span class="mono-meta">${assignedPct}% allocated</span>
      </div>
      <span class="metric-meta">From <span class="tabular pos">${money(summary.income)}</span> monthly household income</span>
    </article>

    <article class="metric-card">
      <span class="metric-label">Expense Envelopes</span>
      <strong class="metric-figure">${money(summary.totalBudgeted)}</strong>
      <span class="metric-meta tabular">${money(summary.expenses)} spent (${pct(summary.expenses, summary.totalBudgeted)}%)</span>
    </article>

    <article class="metric-card">
      <span class="metric-label">Planned Goal Transfers</span>
      <strong class="metric-figure info">${money(plannedGoals)}</strong>
      <span class="metric-meta tabular">${money(summary.savedTransfers)} transferred so far</span>
    </article>
  </section>

  <div id="budget-error" class="form-alert" role="alert" hidden></div>

  <section class="grid-asymmetric">
    <article class="panel">
      <div class="panel-head">
        <h2>Category Envelopes</h2>
        <span class="pill ${overCount > 0 ? 'pill-warn' : 'pill-good'}">
          ${overCount > 0 ? `${overCount} over limit` : 'All limits healthy'}
        </span>
      </div>
      <div class="envelope-list">${envelopeRows}</div>
    </article>

    <div class="side-stack">
      <article class="panel">
        <div class="panel-head">
          <h2>Income Allocation Plan</h2>
        </div>
        <div class="alloc-bar" aria-label="Income allocation breakdown">
          <span class="alloc-seg-exp" style="width:${clamp(pct(summary.totalBudgeted, summary.income), 0, 100)}%" title="Expense envelopes"></span>
          <span class="alloc-seg-goal" style="width:${clamp(pct(plannedGoals, summary.income), 0, 100)}%" title="Planned savings goals"></span>
        </div>
        <ul class="summary-list">
          <li><span>Expense Envelopes</span><strong class="tabular">${money(summary.totalBudgeted)}</strong></li>
          <li><span>Savings Goals Plan</span><strong class="tabular info">${money(plannedGoals)}</strong></li>
          <li><span>Remaining Unassigned</span><strong class="tabular ${unassigned >= 0 ? 'pos' : 'neg'}">${money(unassigned)}</strong></li>
        </ul>
        <p class="muted small">Adjust any category cap on the left to tune your monthly zero-based cushion.</p>
      </article>

      <article class="panel">
        <div class="panel-head">
          <h2>Household Spend Split</h2>
        </div>
        ${memberEntries.length === 0
          ? `<p class="muted small">No expenses recorded in ${esc(monthLabel(ym, true))}.</p>`
          : `<ul class="split-list">
              ${memberEntries.map(([name, val]) => {
                const share = pct(val, totalMemberSpend);
                return `<li>
                  <div class="split-row-top">
                    <span class="medium">${esc(name)}</span>
                    <span class="tabular">${money(val)} <span class="muted">(${share}%)</span></span>
                  </div>
                  <div class="meter"><i style="width:${share}%"></i></div>
                </li>`;
              }).join('')}
            </ul>`}
      </article>
    </div>
  </section>`;
}

export function bindBudgets(container, { rerender, notify, openQuickRecord }) {
  const errEl = container.querySelector('#budget-error');

  const saveCategory = (cat) => {
    const input = container.querySelector(`[data-budget-cat="${cat}"]`);
    if (!input) return;
    const val = Number(input.value);
    if (input.value === '' || Number.isNaN(val) || val < 0) {
      if (errEl) {
        errEl.textContent = `Enter a valid non-negative limit for ${cat}.`;
        errEl.hidden = false;
      }
      input.focus();
      return;
    }
    if (errEl) errEl.hidden = true;
    setBudgetLimit(cat, val);
    notify(`Updated ${cat} monthly limit to ${money(val)}.`);
    rerender();
  };

  container.querySelectorAll('[data-save-cat]').forEach((btn) => {
    btn.addEventListener('click', () => saveCategory(btn.dataset.saveCat));
  });

  container.querySelectorAll('[data-budget-cat]').forEach((input) => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveCategory(input.dataset.budgetCat);
      }
    });
  });

  container.querySelector('#btn-match-prev').addEventListener('click', () => {
    matchBudgetsToPreviousMonth();
    notify('Matched envelope limits to previous month actual spending.');
    rerender();
  });

  container.querySelector('#btn-budget-record')?.addEventListener('click', () => {
    openQuickRecord({ type: 'expense' });
  });
}
