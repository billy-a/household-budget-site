// Multi-goal savings tracker, sinking funds, live transfers deducted from monthly cash flow,
// confirmed removal, and an interactive monthly pace simulator.

import { addMonthsToYM, clamp, esc, money, moneyWhole, monthLabel, pct } from '../format.js';
import { addGoal, contributeToGoal, deleteGoal, getMonthSummary, getState } from '../store.js';

let simExtraMonthly = 200;

function targetEta(saved, target, monthlyPace, baseYM) {
  const left = Math.max(0, target - saved);
  if (left <= 0) return { months: 0, label: 'Funded' };
  if (!monthlyPace || monthlyPace <= 0) return { months: Infinity, label: 'Set plan' };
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
    <div class="page-head-title">
      <h1>Savings Goals</h1>
      <p class="page-sub">Household reserves and sinking funds</p>
    </div>
    <div class="head-status">
      <span class="pill ${summary.availableToSpend >= 0 ? 'pill-good' : 'pill-warn'}">
        Available cash <strong class="tabular">${money(summary.availableToSpend)}</strong>
      </span>
    </div>
  </section>

  <section class="kpi-strip-3" aria-label="Savings reserves summary">
    <article class="metric-card metric-hero">
      <div class="metric-hero-top">
        <div>
          <span class="metric-label">Total Reserved</span>
          <div class="metric-figure pos">${money(totalSaved)}</div>
        </div>
        <span class="mono-meta">${pct(totalSaved, totalTarget)}% funded</span>
      </div>
      <span class="metric-meta tabular">${moneyWhole(totalRemaining)} remaining of ${moneyWhole(totalTarget)} target across ${state.goals.length} reserves</span>
    </article>

    <article class="metric-card">
      <span class="metric-label">Monthly Goal Plan</span>
      <strong class="metric-figure info">${money(totalMonthlyPlan)}</strong>
      <span class="metric-meta tabular">${money(summary.savedTransfers)} transferred in ${esc(monthLabel(ym, true))}</span>
    </article>

    <article class="metric-card">
      <span class="metric-label">All Goals Funded By</span>
      <strong class="metric-figure">${baseMonths > 0 ? esc(monthLabel(addMonthsToYM(ym, baseMonths), true)) : 'Funded'}</strong>
      <span class="metric-meta">${baseMonths > 0 ? `${baseMonths} months at current pace` : 'All targets met'}</span>
    </article>
  </section>

  <div id="goal-contrib-error" class="form-alert" role="alert" hidden></div>

  ${state.goals.length === 0
    ? `<section class="panel empty-state">
        <h2>No savings goals yet</h2>
        <p>Create an emergency reserve or sinking fund below to track transfers directly from monthly cash flow.</p>
      </section>`
    : `<section class="goals-grid">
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
              <button class="btn-xs btn-danger-ghost" data-del-goal="${g.id}" data-del-name="${esc(g.name)}" type="button" aria-label="Remove ${esc(g.name)}">Remove</button>
            </div>
            <p class="muted small">${esc(g.note)}</p>
            <div class="goal-figures">
              <strong class="tabular">${money(g.saved)}</strong>
              <span class="muted tabular">of ${money(g.target)} (${progress}%)</span>
            </div>
            <div class="meter thick"><i style="width:${progress}%;background:${esc(g.color || 'var(--accent-primary)')}"></i></div>
            <div class="goal-meta-row">
              <span>Left <strong class="tabular">${moneyWhole(left)}</strong></span>
              <span>Plan <strong class="tabular">${moneyWhole(g.monthlyPlan)}/mo</strong></span>
              <span>ETA <strong class="tabular">${esc(eta.label)}</strong></span>
            </div>
            <form class="contrib-form" data-contrib-goal="${g.id}" novalidate>
              <label class="sr-only" for="add-${g.id}">Contribution amount</label>
              <input id="add-${g.id}" name="amount" type="number" min="1" step="1" inputmode="decimal" value="${Math.min(250, Math.max(50, Math.round(g.monthlyPlan / 2)))}" required>
              <button class="btn-primary btn-sm" type="submit">Transfer</button>
            </form>
          </article>`;
        }).join('')}
      </section>`}

  <section class="grid-two">
    <article class="panel">
      <div class="panel-head">
        <h2>What-If Pace Simulator</h2>
        <span class="pill pill-neutral">Live calculator</span>
      </div>
      <p class="muted small">Adjust extra monthly savings to see how much sooner every remaining household goal finishes.</p>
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
          <span class="muted small">Projected finish</span>
          <strong class="tabular">${boostedMonths > 0 ? esc(monthLabel(addMonthsToYM(ym, boostedMonths), true)) : 'Funded'}</strong>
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
      <div id="goal-form-error" class="form-alert" role="alert" hidden></div>
      <form class="stack-form" id="goal-create-form" novalidate>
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
            <input name="target" type="number" min="50" step="50" required placeholder="2500" inputmode="decimal">
          </label>
          <label>
            <span>Already Saved</span>
            <input name="saved" type="number" min="0" step="10" value="0" required inputmode="decimal">
          </label>
          <label>
            <span>Monthly Plan</span>
            <input name="monthlyPlan" type="number" min="10" step="10" value="150" required inputmode="decimal">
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

export function bindGoals(container, { rerender, notify, confirmAction }) {
  const contribErr = container.querySelector('#goal-contrib-error');

  container.querySelectorAll('[data-contrib-goal]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = Number(new FormData(form).get('amount'));
      if (!amount || Number.isNaN(amount) || amount <= 0) {
        if (contribErr) {
          contribErr.textContent = 'Enter a transfer amount greater than $0.';
          contribErr.hidden = false;
        }
        form.querySelector('input[name="amount"]')?.focus();
        return;
      }
      if (contribErr) contribErr.hidden = true;
      const goal = contributeToGoal(form.dataset.contribGoal, amount);
      if (goal) {
        notify(`Transferred ${money(amount)} into ${goal.name} and logged it in the ledger.`);
        rerender();
      }
    });
  });

  container.querySelectorAll('[data-del-goal]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const name = btn.dataset.delName || 'this goal';
      const ok = await confirmAction({
        title: 'Remove savings goal?',
        message: `Remove "${name}" from your reserves list? Past transfer records stay in your ledger.`,
        confirmLabel: 'Remove goal',
      });
      if (!ok) return;
      deleteGoal(btn.dataset.delGoal);
      notify(`Removed goal "${name}".`);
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
        <div><span class="muted small">Projected finish</span><strong class="tabular">${boosted > 0 ? esc(monthLabel(addMonthsToYM(state.activeMonth, boosted), true)) : 'Funded'}</strong></div>
        <div><span class="muted small">Time saved</span><strong class="pos">${savedMo > 0 ? `${savedMo} ${savedMo === 1 ? 'month' : 'months'} faster` : 'Baseline pace'}</strong></div>`;
    });
  }

  const createForm = container.querySelector('#goal-create-form');
  const formErr = container.querySelector('#goal-form-error');
  createForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(createForm);
    const name = String(data.get('name') || '').trim();
    const target = Number(data.get('target'));
    const saved = Number(data.get('saved'));
    const monthlyPlan = Number(data.get('monthlyPlan'));

    if (!name) {
      formErr.textContent = 'Enter a goal name before saving.';
      formErr.hidden = false;
      createForm.querySelector('input[name="name"]')?.focus();
      return;
    }
    if (!target || Number.isNaN(target) || target < 1) {
      formErr.textContent = 'Enter a valid target amount greater than $0.';
      formErr.hidden = false;
      createForm.querySelector('input[name="target"]')?.focus();
      return;
    }
    if (Number.isNaN(saved) || saved < 0) {
      formErr.textContent = 'Already saved amount cannot be negative.';
      formErr.hidden = false;
      createForm.querySelector('input[name="saved"]')?.focus();
      return;
    }

    formErr.hidden = true;
    const created = addGoal({
      name,
      category: data.get('category'),
      target,
      saved,
      monthlyPlan,
      note: data.get('note'),
    });
    if (created) {
      notify(`Created goal "${created.name}".`);
      rerender();
    }
  });
}
