// Multi-goal savings tracker, sinking funds, live transfers deducted from monthly cash flow,
// and an interactive monthly pace simulator.

import { addMonthsToYM, clamp, esc, money, moneyWhole, monthLabel, pct } from '../format.js';
import { addGoal, contributeToGoal, deleteGoal, getMonthSummary, getState } from '../store.js';

let simExtraMonthly = 200;

function targetEta(saved, target, monthlyPace, baseYM) {
  const left = Math.max(0, target - saved);
  if (left <= 0) return { months: 0, label: 'Funded!' };
  if (!monthlyPace || monthlyPace <= 0) return { months: Infinity, label: 'Set monthly plan' };
  const months = Math.ceil(left / monthlyPace);
  return { months, label: `${monthLabel(addMonthsToYM(baseYM, months), true)} (${months} mo)` };
}

export function renderGoals() {
  const state = getState();
  const ym = state.activeMonth;
  const summary = getMonthSummary(ym);

  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  const totalMonthlyPlan = state.goals.reduce((s, g) => s + (Number(g.monthlyPlan) || 0), 0);
  const totalRemaining = Math.max(0, totalTarget - totalSaved);

  const baseMonths = totalMonthlyPlan > 0 ? Math.ceil(totalRemaining / totalMonthlyPlan) : 0;
  const boostedMonths = (totalMonthlyPlan + simExtraMonthly) > 0
    ? Math.ceil(totalRemaining / (totalMonthlyPlan + simExtraMonthly))
    : 0;
  const monthsSaved = Math.max(0, baseMonths - boostedMonths);

  return `
  <section class="page-head">
    <div>
      <p class="eyebrow">Reserves &amp; Sinking Funds</p>
      <h1>Savings Goals</h1>
    </div>
    <div class="head-status">
      <span class="pill pill-good">
        Available cash to allocate: <strong class="tabular">${money(summary.availableToSpend)}</strong>
      </span>
    </div>
  </section>

  <section class="kpi-grid">
    <article class="kpi-card kpi-featured">
      <span class="kpi-label">Total Reserved</span>
      <strong class="kpi-value tabular pos">${money(totalSaved)}</strong>
      <span class="kpi-meta">${pct(totalSaved, totalTarget)}% of ${moneyWhole(totalTarget)} target</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">Remaining to Fund</span>
      <strong class="kpi-value tabular">${money(totalRemaining)}</strong>
      <span class="kpi-meta">Across ${state.goals.length} active reserves</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">Monthly Goal Plan</span>
      <strong class="kpi-value tabular teal">${money(totalMonthlyPlan)}</strong>
      <span class="kpi-meta">${money(summary.savedTransfers)} transferred in ${esc(monthLabel(ym, true))}</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">All Goals Funded By</span>
      <strong class="kpi-value tabular">${baseMonths > 0 ? esc(monthLabel(addMonthsToYM(ym, baseMonths), true)) : 'Funded'}</strong>
      <span class="kpi-meta">${baseMonths > 0 ? `${baseMonths} months at current pace` : 'Targets met'}</span>
    </article>
  </section>

  <section class="goals-grid">
    ${state.goals.map((g) => {
      const progress = clamp(pct(g.saved, g.target), 0, 100);
      const left = Math.max(0, g.target - g.saved);
      const eta = targetEta(g.saved, g.target, g.monthlyPlan, ym);
      return `<article class="panel goal-card">
        <div class="goal-card-head">
          <div>
            <span class="group-tag">${esc(g.category)}</span>
            <h2>${esc(g.name)}</h2>
          </div>
          <button class="btn-xs btn-danger-ghost" data-del-goal="${g.id}" type="button" aria-label="Delete ${esc(g.name)}">Remove</button>
        </div>
        <p class="muted small">${esc(g.note)}</p>
        <div class="goal-figures">
          <strong class="tabular">${money(g.saved)}</strong>
          <span class="muted tabular">of ${money(g.target)} (${progress}%)</span>
        </div>
        <div class="meter thick"><i style="width:${progress}%;background:${esc(g.color || '#0E6B4F')}"></i></div>
        <div class="goal-meta-row">
          <span>Left: <strong class="tabular">${moneyWhole(left)}</strong></span>
          <span>Plan: <strong class="tabular">${moneyWhole(g.monthlyPlan)}/mo</strong></span>
          <span>ETA: <strong>${esc(eta.label)}</strong></span>
        </div>
        <form class="contrib-form" data-contrib-goal="${g.id}">
          <label class="sr-only" for="add-${g.id}">Contribution amount</label>
          <input id="add-${g.id}" name="amount" type="number" min="1" step="1" value="${Math.min(250, Math.max(50, Math.round(g.monthlyPlan / 2)))}" required>
          <button class="btn-primary btn-sm" type="submit">Transfer from Cash</button>
        </form>
      </article>`;
    }).join('')}
  </section>

  <section class="grid-two">
    <article class="panel">
      <div class="panel-head">
        <h2>What-If Pace Simulator</h2>
        <span class="pill pill-good">Live calculator</span>
      </div>
      <p class="muted small">Slide to see how adding extra monthly savings accelerates every remaining household goal.</p>
      <label class="slider-field" for="sim-slider">
        <span>Extra monthly transfer: <strong id="sim-val" class="tabular pos">+${moneyWhole(simExtraMonthly)}/mo</strong></span>
        <input id="sim-slider" type="range" min="0" max="1000" step="50" value="${simExtraMonthly}">
      </label>
      <div class="sim-results" id="sim-results">
        <div>
          <span class="muted small">Combined pace</span>
          <strong class="tabular">${moneyWhole(totalMonthlyPlan + simExtraMonthly)}/mo</strong>
        </div>
        <div>
          <span class="muted small">Projected completion</span>
          <strong>${boostedMonths > 0 ? esc(monthLabel(addMonthsToYM(ym, boostedMonths), true)) : 'Funded'}</strong>
        </div>
        <div>
          <span class="muted small">Time saved</span>
          <strong class="pos">${monthsSaved > 0 ? `${monthsSaved} ${monthsSaved === 1 ? 'month' : 'months'} faster` : 'Baseline pace'}</strong>
        </div>
      </div>
    </article>

    <article class="panel">
      <div class="panel-head">
        <h2>Create New Goal</h2>
      </div>
      <form class="stack-form" id="goal-create-form">
        <div class="field-pair">
          <label>
            <span>Goal Name</span>
            <input name="name" type="text" required placeholder="e.g. Solar Battery Reserve">
          </label>
          <label>
            <span>Category</span>
            <input name="category" type="text" value="Sinking Fund" required>
          </label>
        </div>
        <div class="field-pair-3">
          <label>
            <span>Target (USD)</span>
            <input name="target" type="number" min="50" step="50" required placeholder="2500">
          </label>
          <label>
            <span>Already Saved</span>
            <input name="saved" type="number" min="0" step="10" value="0" required>
          </label>
          <label>
            <span>Monthly Plan</span>
            <input name="monthlyPlan" type="number" min="10" step="10" value="150" required>
          </label>
        </div>
        <label>
          <span>Purpose Note</span>
          <input name="note" type="text" placeholder="Short note about what this reserve covers">
        </label>
        <button class="btn-primary" type="submit">Add Goal</button>
      </form>
    </article>
  </section>`;
}

export function bindGoals(container, { rerender, notify }) {
  container.querySelectorAll('[data-contrib-goal]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = Number(new FormData(form).get('amount'));
      const goal = contributeToGoal(form.dataset.contribGoal, amount);
      if (goal) {
        notify(`Transferred ${money(amount)} into ${goal.name} and logged it in the ledger.`);
        rerender();
      }
    });
  });

  container.querySelectorAll('[data-del-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deleteGoal(btn.dataset.delGoal);
      notify('Removed savings goal.');
      rerender();
    });
  });

  const slider = container.querySelector('#sim-slider');
  if (slider) {
    slider.addEventListener('input', (e) => {
      simExtraMonthly = Number(e.target.value) || 0;
      const state = getState();
      const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
      const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
      const totalMonthlyPlan = state.goals.reduce((s, g) => s + (Number(g.monthlyPlan) || 0), 0);
      const remaining = Math.max(0, totalTarget - totalSaved);
      const baseMonths = totalMonthlyPlan > 0 ? Math.ceil(remaining / totalMonthlyPlan) : 0;
      const boosted = (totalMonthlyPlan + simExtraMonthly) > 0
        ? Math.ceil(remaining / (totalMonthlyPlan + simExtraMonthly))
        : 0;
      const savedMo = Math.max(0, baseMonths - boosted);

      container.querySelector('#sim-val').textContent = `+${moneyWhole(simExtraMonthly)}/mo`;
      container.querySelector('#sim-results').innerHTML = `
        <div><span class="muted small">Combined pace</span><strong class="tabular">${moneyWhole(totalMonthlyPlan + simExtraMonthly)}/mo</strong></div>
        <div><span class="muted small">Projected completion</span><strong>${boosted > 0 ? esc(monthLabel(addMonthsToYM(state.activeMonth, boosted), true)) : 'Funded'}</strong></div>
        <div><span class="muted small">Time saved</span><strong class="pos">${savedMo > 0 ? `${savedMo} ${savedMo === 1 ? 'month' : 'months'} faster` : 'Baseline pace'}</strong></div>`;
    });
  }

  container.querySelector('#goal-create-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const created = addGoal({
      name: data.get('name'),
      category: data.get('category'),
      target: data.get('target'),
      saved: data.get('saved'),
      monthlyPlan: data.get('monthlyPlan'),
      note: data.get('note'),
    });
    if (created) {
      notify(`Created goal "${created.name}".`);
      rerender();
    }
  });
}
