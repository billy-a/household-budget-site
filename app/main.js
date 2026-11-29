// Yest Budget router and app shell controller.
// The overview renders immediately on first load; secondary pages load on
// demand via static-specifier dynamic import() to keep first-load bytes lean.

import { esc, monthLabel } from './format.js';
import { getAvailableMonths, getState, setActiveMonth } from './store.js';
import { bindDashboard, renderDashboard } from './views/dashboard.js';

const appEl = document.getElementById('app');
const monthSelect = document.getElementById('global-month');
const toastEl = document.getElementById('toast');
let toastTimer = null;
let renderSeq = 0;

function notify(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3200);
}

function syncMonthSelector() {
  const state = getState();
  const months = getAvailableMonths();
  monthSelect.innerHTML = months
    .map((ym) => `<option value="${esc(ym)}" ${ym === state.activeMonth ? 'selected' : ''}>${esc(monthLabel(ym, true))}</option>`)
    .join('');
}

function parseRoute() {
  const raw = (location.hash || '#/').replace(/^#/, '');
  const [path, query = ''] = raw.split('?');
  const clean = path.replace(/\/+$/, '') || '/';
  return { path: clean, params: new URLSearchParams(query) };
}

function syncNav(activeKey) {
  document.querySelectorAll('.nav a[data-route]').forEach((link) => {
    const isActive = link.dataset.route === activeKey;
    link.classList.toggle('is-active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function renderNotFound() {
  return `<section class="panel empty-state">
    <h1>Page not found</h1>
    <p class="muted">That section does not exist in Yest Budget.</p>
    <p><a class="btn-primary" href="#/">Return to Overview</a></p>
  </section>`;
}

async function renderRoute() {
  const seq = ++renderSeq;
  window.__shotReady = false;
  syncMonthSelector();

  const { path, params } = parseRoute();
  const helpers = { rerender: () => renderRoute(), notify };

  if (path === '/' || path === '') {
    syncNav('dashboard');
    appEl.innerHTML = renderDashboard();
    bindDashboard(appEl, helpers);
  } else if (path === '/transactions') {
    syncNav('transactions');
    const mod = await import('./views/transactions.js');
    if (seq !== renderSeq) return;
    appEl.innerHTML = mod.renderTransactions();
    mod.bindTransactions(appEl, helpers);
    if (params.get('new') === '1') {
      appEl.querySelector('#tx-form input[name="amount"]')?.focus();
    }
  } else if (path === '/budgets') {
    syncNav('budgets');
    const mod = await import('./views/budgets.js');
    if (seq !== renderSeq) return;
    appEl.innerHTML = mod.renderBudgets();
    mod.bindBudgets(appEl, helpers);
  } else if (path === '/bills') {
    syncNav('bills');
    const mod = await import('./views/bills.js');
    if (seq !== renderSeq) return;
    appEl.innerHTML = mod.renderBills();
    mod.bindBills(appEl, helpers);
  } else if (path === '/goals') {
    syncNav('goals');
    const mod = await import('./views/goals.js');
    if (seq !== renderSeq) return;
    appEl.innerHTML = mod.renderGoals();
    mod.bindGoals(appEl, helpers);
  } else {
    syncNav('');
    appEl.innerHTML = renderNotFound();
  }

  window.scrollTo(0, 0);
  window.__shotReady = true;
}

monthSelect.addEventListener('change', (e) => {
  setActiveMonth(e.target.value);
  notify(`Switched active month to ${monthLabel(e.target.value)}.`);
  renderRoute();
});

window.addEventListener('hashchange', () => {
  renderRoute();
});

renderRoute();
