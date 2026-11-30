// Yest Budget router, theme controller, native <dialog> manager, and shell controller.
// Overview renders immediately on first load; secondary pages load on demand via
// static-specifier dynamic import() to keep first-load bytes lean.

import { DEFAULT_MONTH, EXPENSE_CATEGORIES, MEMBERS, TODAY_ISO } from './data.js';
import { esc, money, monthLabel } from './format.js';
import { addTransaction, getAvailableMonths, getState, setActiveMonth } from './store.js';
import { bindDashboard, renderDashboard } from './views/dashboard.js';

const THEME_KEY = 'yest-budget-theme';
const appEl = document.getElementById('app');
const monthSelect = document.getElementById('global-month');
const sidebarHousehold = document.getElementById('sidebar-household');
const topbarMeta = document.getElementById('topbar-meta');
const toastEl = document.getElementById('toast');
const toastMsgEl = document.getElementById('toast-msg');
const toastUndoBtn = document.getElementById('toast-undo');

const qrDialog = document.getElementById('quick-record-dialog');
const qrForm = document.getElementById('qr-form');
const qrError = document.getElementById('qr-error');
const qrType = document.getElementById('qr-type');
const qrCat = document.getElementById('qr-category');
const qrMember = document.getElementById('qr-member');
const qrDate = document.getElementById('qr-date');
const qrAmount = document.getElementById('qr-amount');
const qrNote = document.getElementById('qr-note');

const confirmDialog = document.getElementById('confirm-dialog');
const confirmTitle = document.getElementById('confirm-title');
const confirmMessage = document.getElementById('confirm-message');
const confirmAcceptBtn = document.getElementById('confirm-accept');

let toastTimer = null;
let pendingUndo = null;
let confirmResolve = null;
let renderSeq = 0;

const loadedModules = new Set();

const SUN_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
const MOON_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;

function getEffectiveTheme() {
  const explicit = document.documentElement.getAttribute('data-theme');
  if (explicit === 'dark' || explicit === 'light') return explicit;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function syncThemeControls() {
  const effective = getEffectiveTheme();
  const nextLabel = effective === 'dark' ? 'Light mode' : 'Dark mode';
  const icon = effective === 'dark' ? SUN_SVG : MOON_SVG;
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    const iconSlot = btn.querySelector('.theme-icon');
    const labelSlot = btn.querySelector('.theme-label');
    if (iconSlot) iconSlot.innerHTML = icon;
    if (labelSlot) labelSlot.textContent = nextLabel;
    btn.setAttribute('aria-label', `Switch to ${nextLabel.toLowerCase()}`);
    btn.setAttribute('aria-pressed', String(effective === 'dark'));
  });
}

function initTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.setAttribute('data-theme', saved);
    }
  } catch {
    // Ignore storage access restrictions.
  }
  syncThemeControls();

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // Ignore storage errors.
      }
      syncThemeControls();
      notify(`Switched to ${next} theme.`);
    });
  });

  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!document.documentElement.hasAttribute('data-theme')) {
      syncThemeControls();
    }
  });
}

function notify(message, { undo } = {}) {
  if (!toastEl || !toastMsgEl) return;
  toastMsgEl.textContent = message;
  pendingUndo = typeof undo === 'function' ? undo : null;
  if (toastUndoBtn) {
    toastUndoBtn.hidden = !pendingUndo;
  }
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
    pendingUndo = null;
  }, pendingUndo ? 5200 : 3200);
}

toastUndoBtn?.addEventListener('click', () => {
  if (pendingUndo) {
    const fn = pendingUndo;
    pendingUndo = null;
    toastEl.hidden = true;
    fn();
  }
});

function confirmAction({ title, message, confirmLabel = 'Remove', destructive = true }) {
  if (!confirmDialog || typeof confirmDialog.showModal !== 'function') {
    return Promise.resolve(true);
  }
  confirmTitle.textContent = title;
  confirmMessage.textContent = message;
  confirmAcceptBtn.textContent = confirmLabel;
  confirmAcceptBtn.className = destructive ? 'btn-danger' : 'btn-primary';

  return new Promise((resolve) => {
    confirmResolve = resolve;
    confirmDialog.showModal();
  });
}

function closeConfirm(result) {
  if (confirmDialog?.open) confirmDialog.close();
  if (confirmResolve) {
    const res = confirmResolve;
    confirmResolve = null;
    res(result);
  }
}

confirmAcceptBtn?.addEventListener('click', () => closeConfirm(true));
confirmDialog?.addEventListener('cancel', (e) => {
  e.preventDefault();
  closeConfirm(false);
});
confirmDialog?.addEventListener('click', (e) => {
  if (e.target === confirmDialog) closeConfirm(false);
});
confirmDialog?.querySelectorAll('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => closeConfirm(false));
});

function initQuickRecordDialog() {
  if (!qrDialog || !qrForm) return;
  qrCat.innerHTML = EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  qrMember.innerHTML = MEMBERS.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join('');

  const syncCat = () => {
    qrCat.disabled = qrType.value !== 'expense';
  };
  qrType.addEventListener('change', syncCat);
  syncCat();

  qrDialog.addEventListener('click', (e) => {
    if (e.target === qrDialog) qrDialog.close();
  });
  qrDialog.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => qrDialog.close());
  });

  qrForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(qrForm);
    const amount = Number(data.get('amount'));
    const note = String(data.get('note') || '').trim();
    const date = String(data.get('date') || '').trim();

    if (!amount || Number.isNaN(amount) || amount <= 0) {
      qrError.textContent = 'Enter a valid amount greater than $0.00.';
      qrError.hidden = false;
      qrAmount.focus();
      return;
    }
    if (!date) {
      qrError.textContent = 'Select a transaction date.';
      qrError.hidden = false;
      qrDate.focus();
      return;
    }
    if (!note) {
      qrError.textContent = 'Add a short description so this entry stays recognizable in your ledger.';
      qrError.hidden = false;
      qrNote.focus();
      return;
    }

    qrError.hidden = true;
    const created = addTransaction({
      type: data.get('type'),
      amount,
      category: data.get('category'),
      member: data.get('member'),
      date,
      note,
    });
    if (created) {
      qrForm.reset();
      qrDialog.close();
      notify(`Recorded ${created.note} (${money(created.amount)}).`);
      renderRoute();
    }
  });
}

function openQuickRecord(preset = {}) {
  if (!qrDialog || typeof qrDialog.showModal !== 'function') {
    location.hash = '#/transactions?new=1';
    return;
  }
  const state = getState();
  const defaultDate = state.activeMonth === DEFAULT_MONTH ? TODAY_ISO : `${state.activeMonth}-15`;
  qrError.hidden = true;
  qrType.value = preset.type || 'expense';
  qrCat.disabled = qrType.value !== 'expense';
  if (preset.category) qrCat.value = preset.category;
  qrDate.value = defaultDate;
  qrAmount.value = '';
  qrNote.value = '';
  qrDialog.showModal();
  qrAmount.focus();
}

document.getElementById('btn-open-record')?.addEventListener('click', () => openQuickRecord());

function syncChrome() {
  const state = getState();
  const months = getAvailableMonths();
  monthSelect.innerHTML = months
    .map((ym) => `<option value="${esc(ym)}" ${ym === state.activeMonth ? 'selected' : ''}>${esc(monthLabel(ym, true))}</option>`)
    .join('');
  if (sidebarHousehold) sidebarHousehold.textContent = state.householdName;
  if (topbarMeta) topbarMeta.textContent = `${state.householdName} · ${monthLabel(state.activeMonth)}`;
}

function parseRoute() {
  const raw = (location.hash || '#/').replace(/^#/, '');
  const [path, query = ''] = raw.split('?');
  const clean = path.replace(/\/+$/, '') || '/';
  return { path: clean, params: new URLSearchParams(query) };
}

function syncNav(activeKey) {
  document.querySelectorAll('[data-route]').forEach((link) => {
    const isActive = link.dataset.route === activeKey;
    link.classList.toggle('is-active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function renderLoadingSkeleton() {
  return `<section class="loading-shell" aria-label="Loading view">
    <div class="skeleton sk-title"></div>
    <div class="bento-hero-skeleton">
      <div class="skeleton sk-card-lg"></div>
      <div class="skeleton sk-card"></div>
      <div class="skeleton sk-card"></div>
    </div>
    <div class="skeleton sk-panel"></div>
  </section>`;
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
  syncChrome();
  syncThemeControls();

  const { path, params } = parseRoute();
  const helpers = {
    rerender: () => renderRoute(),
    notify,
    confirmAction,
    openQuickRecord,
  };

  if (path === '/' || path === '') {
    syncNav('dashboard');
    appEl.removeAttribute('aria-busy');
    appEl.innerHTML = renderDashboard();
    bindDashboard(appEl, helpers);
  } else if (path === '/transactions') {
    syncNav('transactions');
    if (!loadedModules.has('transactions')) {
      appEl.setAttribute('aria-busy', 'true');
      appEl.innerHTML = renderLoadingSkeleton();
    }
    const mod = await import('./views/transactions.js');
    loadedModules.add('transactions');
    if (seq !== renderSeq) return;
    appEl.removeAttribute('aria-busy');
    appEl.innerHTML = mod.renderTransactions();
    mod.bindTransactions(appEl, helpers);
    if (params.get('new') === '1') {
      appEl.querySelector('#tx-form input[name="amount"]')?.focus();
    }
  } else if (path === '/budgets') {
    syncNav('budgets');
    if (!loadedModules.has('budgets')) {
      appEl.setAttribute('aria-busy', 'true');
      appEl.innerHTML = renderLoadingSkeleton();
    }
    const mod = await import('./views/budgets.js');
    loadedModules.add('budgets');
    if (seq !== renderSeq) return;
    appEl.removeAttribute('aria-busy');
    appEl.innerHTML = mod.renderBudgets();
    mod.bindBudgets(appEl, helpers);
  } else if (path === '/bills') {
    syncNav('bills');
    if (!loadedModules.has('bills')) {
      appEl.setAttribute('aria-busy', 'true');
      appEl.innerHTML = renderLoadingSkeleton();
    }
    const mod = await import('./views/bills.js');
    loadedModules.add('bills');
    if (seq !== renderSeq) return;
    appEl.removeAttribute('aria-busy');
    appEl.innerHTML = mod.renderBills();
    mod.bindBills(appEl, helpers);
  } else if (path === '/goals') {
    syncNav('goals');
    if (!loadedModules.has('goals')) {
      appEl.setAttribute('aria-busy', 'true');
      appEl.innerHTML = renderLoadingSkeleton();
    }
    const mod = await import('./views/goals.js');
    loadedModules.add('goals');
    if (seq !== renderSeq) return;
    appEl.removeAttribute('aria-busy');
    appEl.innerHTML = mod.renderGoals();
    mod.bindGoals(appEl, helpers);
  } else {
    syncNav('');
    appEl.removeAttribute('aria-busy');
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

initTheme();
initQuickRecordDialog();
renderRoute();
