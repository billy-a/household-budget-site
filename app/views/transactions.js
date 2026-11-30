// Household Ledger: add, inline-edit, confirmed delete with undo, multi-facet filters,
// inline validation errors, and native <details> data backup/import/reset utilities.

import { ALL_CATEGORIES, categoryColor, EXPENSE_CATEGORIES, MEMBERS, TODAY_ISO } from '../data.js';
import { esc, formatShortDate, money, monthLabel, toCsv } from '../format.js';
import {
  addTransaction,
  deleteTransaction,
  exportStateJson,
  getAvailableMonths,
  getState,
  importStateJson,
  loadSampleData,
  monthOf,
  resetAllData,
  restoreTransaction,
  sortByDateDesc,
  updateTransaction,
} from '../store.js';

const filterState = {
  month: 'active', // 'active' | '' (all) | 'YYYY-MM'
  category: '',
  type: '',
  member: '',
  query: '',
  sort: 'date-desc',
  editingId: null,
};

let bannerError = '';
let outsideClickBound = false;

function ensureUtilityOutsideClose() {
  if (outsideClickBound) return;
  outsideClickBound = true;
  document.addEventListener('click', (e) => {
    const menu = document.getElementById('ledger-utilities');
    if (menu?.open && !menu.contains(e.target)) {
      menu.open = false;
    }
  }, true);
}

function getFilteredRows(state) {
  const targetMonth = filterState.month === 'active' ? state.activeMonth : filterState.month;
  let rows = state.transactions.filter((t) => {
    if (targetMonth && monthOf(t) !== targetMonth) return false;
    if (filterState.category && t.category !== filterState.category) return false;
    if (filterState.type && t.type !== filterState.type) return false;
    if (filterState.member && (t.member || 'Shared') !== filterState.member) return false;
    if (filterState.query) {
      const q = filterState.query.toLowerCase();
      const hay = `${t.note} ${t.category} ${t.member || ''} ${t.date}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filterState.sort === 'date-desc') rows = sortByDateDesc(rows);
  else if (filterState.sort === 'date-asc') rows = sortByDateDesc(rows).reverse();
  else if (filterState.sort === 'amount-desc') rows = rows.slice().sort((a, b) => b.amount - a.amount);
  else if (filterState.sort === 'amount-asc') rows = rows.slice().sort((a, b) => a.amount - b.amount);
  return rows;
}

export function renderTransactions() {
  const state = getState();
  const months = getAvailableMonths();
  const rows = getFilteredRows(state);
  const editing = filterState.editingId
    ? state.transactions.find((t) => t.id === filterState.editingId)
    : null;

  let filteredIncome = 0;
  let filteredExpense = 0;
  let filteredSavings = 0;
  for (const r of rows) {
    if (r.type === 'income') filteredIncome += r.amount;
    else if (r.type === 'savings') filteredSavings += r.amount;
    else filteredExpense += r.amount;
  }

  const effectiveMonth = filterState.month === 'active' ? state.activeMonth : filterState.month;
  const defaultDate = effectiveMonth && effectiveMonth !== state.activeMonth
    ? `${effectiveMonth}-15`
    : TODAY_ISO;

  const hasAnyTransactions = state.transactions.length > 0;

  return `
  <section class="page-head">
    <div class="page-head-title">
      <h1>Household Ledger</h1>
    </div>
    <div class="head-actions">
      <button class="btn-ghost" id="btn-export-csv" type="button">Export CSV</button>
      <details class="utility-menu" id="ledger-utilities">
        <summary>
          <span>Data &amp; Backup</span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </summary>
        <div class="utility-dropdown" role="menu">
          <button class="utility-item" id="btn-export-json" type="button" role="menuitem">Backup JSON</button>
          <label class="utility-item" role="menuitem">Import JSON<input id="input-import-json" type="file" accept="application/json" hidden></label>
          <button class="utility-item" id="btn-load-sample" type="button" role="menuitem">Restore Sample Data</button>
          <div class="utility-divider" role="separator"></div>
          <button class="utility-item is-danger" id="btn-reset-all" type="button" role="menuitem">Clear All Data…</button>
        </div>
      </details>
    </div>
  </section>

  ${bannerError ? `<div class="form-alert" role="alert">${esc(bannerError)}</div>` : ''}

  <section class="panel form-panel">
    <div class="panel-head">
      <h2>${editing ? 'Edit Entry' : 'Record New Entry'}</h2>
      ${editing ? `<button class="btn-ghost btn-xs" id="btn-cancel-edit" type="button">Cancel editing</button>` : `<span class="muted small">Updates charts and budget envelopes immediately.</span>`}
    </div>
    <div id="tx-form-error" class="form-alert" role="alert" hidden></div>
    <form class="tx-form" id="tx-form" novalidate>
      <label>
        <span>Type</span>
        <select name="type" id="tx-type">
          <option value="expense" ${(!editing || editing.type === 'expense') ? 'selected' : ''}>Expense</option>
          <option value="income" ${editing?.type === 'income' ? 'selected' : ''}>Income</option>
          <option value="savings" ${editing?.type === 'savings' ? 'selected' : ''}>Savings Transfer</option>
        </select>
      </label>
      <label>
        <span>Amount (USD)</span>
        <input name="amount" type="number" min="0.01" step="0.01" required placeholder="42.50" inputmode="decimal" value="${editing ? editing.amount : ''}">
      </label>
      <label>
        <span>Category</span>
        <select name="category" id="tx-category">
          ${EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}" ${(editing?.category === c) ? 'selected' : ''}>${esc(c)}</option>`).join('')}
        </select>
      </label>
      <label>
        <span>Member</span>
        <select name="member">
          ${MEMBERS.map((m) => `<option value="${esc(m)}" ${(editing?.member || 'Shared') === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
        </select>
      </label>
      <label>
        <span>Date</span>
        <input name="date" type="date" required value="${editing ? esc(editing.date) : esc(defaultDate)}">
      </label>
      <label class="span-2">
        <span>Description</span>
        <input name="note" type="text" required placeholder="e.g. Farmers market groceries" value="${editing ? esc(editing.note) : ''}">
      </label>
      <div class="form-submit">
        <button class="btn-primary" type="submit">${editing ? 'Save Changes' : 'Add Entry'}</button>
      </div>
    </form>
  </section>

  <section class="panel">
    <div class="filter-bar">
      <label>
        <span class="sr-only">Filter by month</span>
        <select id="f-month">
          <option value="active" ${filterState.month === 'active' ? 'selected' : ''}>${esc(monthLabel(state.activeMonth))} (Active)</option>
          <option value="" ${filterState.month === '' ? 'selected' : ''}>All months (${months.length})</option>
          ${months.filter((m) => m !== state.activeMonth).map((m) => `<option value="${esc(m)}" ${filterState.month === m ? 'selected' : ''}>${esc(monthLabel(m))}</option>`).join('')}
        </select>
      </label>
      <label>
        <span class="sr-only">Filter by category</span>
        <select id="f-category">
          <option value="">All categories</option>
          ${ALL_CATEGORIES.map((c) => `<option value="${esc(c)}" ${filterState.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
        </select>
      </label>
      <label>
        <span class="sr-only">Filter by type</span>
        <select id="f-type">
          <option value="">All types</option>
          <option value="expense" ${filterState.type === 'expense' ? 'selected' : ''}>Expenses</option>
          <option value="income" ${filterState.type === 'income' ? 'selected' : ''}>Income</option>
          <option value="savings" ${filterState.type === 'savings' ? 'selected' : ''}>Savings</option>
        </select>
      </label>
      <label>
        <span class="sr-only">Filter by member</span>
        <select id="f-member">
          <option value="">All members</option>
          ${MEMBERS.map((m) => `<option value="${esc(m)}" ${filterState.member === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
        </select>
      </label>
      <label class="search-wrap">
        <span class="sr-only">Search descriptions</span>
        <input id="f-query" type="search" placeholder="Search notes or category..." value="${esc(filterState.query)}">
      </label>
      <label>
        <span class="sr-only">Sort order</span>
        <select id="f-sort">
          <option value="date-desc" ${filterState.sort === 'date-desc' ? 'selected' : ''}>Newest first</option>
          <option value="date-asc" ${filterState.sort === 'date-asc' ? 'selected' : ''}>Oldest first</option>
          <option value="amount-desc" ${filterState.sort === 'amount-desc' ? 'selected' : ''}>Largest amount</option>
          <option value="amount-asc" ${filterState.sort === 'amount-asc' ? 'selected' : ''}>Smallest amount</option>
        </select>
      </label>
      <button class="btn-ghost btn-reset-filters" id="f-clear" type="button">Reset</button>
    </div>

    <div class="ledger-strip">
      <span>Showing <strong class="tabular">${rows.length}</strong> ${rows.length === 1 ? 'entry' : 'entries'}</span>
      <div class="ledger-strip-totals">
        <span>In <strong class="pos tabular">${money(filteredIncome)}</strong></span>
        <span>Out <strong class="neg tabular">${money(filteredExpense)}</strong></span>
        <span>Saved <strong class="info tabular">${money(filteredSavings)}</strong></span>
        <span>Net <strong class="tabular ${(filteredIncome - filteredExpense) >= 0 ? 'pos' : 'neg'}">${money(filteredIncome - filteredExpense, { signed: true })}</strong></span>
      </div>
    </div>

    ${rows.length === 0
      ? `<div class="empty-state">
          <h2>${hasAnyTransactions ? 'No matching entries' : 'Your household book is empty'}</h2>
          <p>${hasAnyTransactions
            ? 'No transactions match the current filters.'
            : 'Add your first entry above or restore the sample household dataset to explore.'}</p>
          <div class="empty-actions">
            ${hasAnyTransactions
              ? `<button class="btn-ghost btn-sm" id="empty-reset" type="button">Clear filters</button>`
              : `<button class="btn-ghost btn-sm" id="empty-sample" type="button">Restore sample data</button>`}
          </div>
        </div>`
      : `<div class="table-wrap"><table class="ledger-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Category</th>
              <th>Member</th>
              <th class="num">Amount</th>
              <th class="num">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((t) => `<tr class="${filterState.editingId === t.id ? 'is-editing' : ''}">
              <td class="muted tabular nowrap">${formatShortDate(t.date)}</td>
              <td class="desc-cell">${esc(t.note)}</td>
              <td><span class="cat-badge"><i style="background:${categoryColor(t.category)}"></i>${esc(t.category)}</span></td>
              <td><span class="member-tag">${esc(t.member || 'Shared')}</span></td>
              <td class="num tabular ${t.type === 'income' ? 'pos' : t.type === 'savings' ? 'info' : 'neg'}">
                ${t.type === 'income' ? '+' : '−'}${money(t.amount)}
              </td>
              <td class="num nowrap">
                <div class="actions-wrap">
                  <button class="btn-xs btn-ghost" data-edit="${t.id}" type="button">Edit</button>
                  <button class="btn-xs btn-danger-ghost" data-del="${t.id}" data-del-name="${esc(t.note)}" type="button">Delete</button>
                </div>
              </td>
            </tr>`).join('')}
          </tbody>
        </table></div>`}
  </section>`;
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

export function bindTransactions(container, { rerender, notify, confirmAction }) {
  const form = container.querySelector('#tx-form');
  const formError = container.querySelector('#tx-form-error');
  const typeSelect = container.querySelector('#tx-type');
  const catSelect = container.querySelector('#tx-category');
  const utilityMenu = container.querySelector('#ledger-utilities');

  const syncCatDisabled = () => {
    catSelect.disabled = typeSelect.value !== 'expense';
  };
  syncCatDisabled();
  typeSelect.addEventListener('change', syncCatDisabled);

  ensureUtilityOutsideClose();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const amount = Number(data.get('amount'));
    const note = String(data.get('note') || '').trim();
    const date = String(data.get('date') || '').trim();

    if (!amount || Number.isNaN(amount) || amount <= 0) {
      formError.textContent = 'Enter a positive amount greater than $0.00.';
      formError.hidden = false;
      form.querySelector('input[name="amount"]')?.focus();
      return;
    }
    if (!date) {
      formError.textContent = 'Choose a valid entry date.';
      formError.hidden = false;
      form.querySelector('input[name="date"]')?.focus();
      return;
    }
    if (!note) {
      formError.textContent = 'Add a short description before saving this entry.';
      formError.hidden = false;
      form.querySelector('input[name="note"]')?.focus();
      return;
    }

    formError.hidden = true;
    bannerError = '';
    const payload = {
      type: data.get('type'),
      amount,
      category: data.get('category'),
      member: data.get('member'),
      date,
      note,
    };

    if (filterState.editingId) {
      if (updateTransaction(filterState.editingId, payload)) {
        filterState.editingId = null;
        notify('Transaction updated.');
        rerender();
      }
    } else {
      const created = addTransaction(payload);
      if (created) {
        notify(`Added ${created.note} (${money(created.amount)}).`);
        rerender();
      }
    }
  });

  container.querySelector('#btn-cancel-edit')?.addEventListener('click', () => {
    filterState.editingId = null;
    rerender();
  });

  container.querySelector('#f-month').addEventListener('change', (e) => {
    filterState.month = e.target.value;
    rerender();
  });
  container.querySelector('#f-category').addEventListener('change', (e) => {
    filterState.category = e.target.value;
    rerender();
  });
  container.querySelector('#f-type').addEventListener('change', (e) => {
    filterState.type = e.target.value;
    rerender();
  });
  container.querySelector('#f-member').addEventListener('change', (e) => {
    filterState.member = e.target.value;
    rerender();
  });
  container.querySelector('#f-sort').addEventListener('change', (e) => {
    filterState.sort = e.target.value;
    rerender();
  });

  const searchInput = container.querySelector('#f-query');
  searchInput.addEventListener('input', (e) => {
    filterState.query = e.target.value;
    const pos = e.target.selectionStart;
    rerender();
    const fresh = container.querySelector('#f-query');
    if (fresh) {
      fresh.focus();
      fresh.setSelectionRange(pos, pos);
    }
  });

  const resetFilters = () => {
    filterState.month = 'active';
    filterState.category = '';
    filterState.type = '';
    filterState.member = '';
    filterState.query = '';
    filterState.sort = 'date-desc';
    rerender();
  };
  container.querySelector('#f-clear').addEventListener('click', resetFilters);
  container.querySelector('#empty-reset')?.addEventListener('click', resetFilters);

  container.querySelector('#empty-sample')?.addEventListener('click', () => {
    loadSampleData();
    bannerError = '';
    notify('Restored November 2026 household sample data.');
    rerender();
  });

  container.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filterState.editingId = btn.dataset.edit;
      rerender();
      container.querySelector('#tx-form input[name="amount"]')?.focus();
    });
  });

  container.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.del;
      const name = btn.dataset.delName || 'this entry';
      const ok = await confirmAction({
        title: 'Delete transaction?',
        message: `Remove "${name}" from your household ledger? You can undo right after deleting.`,
        confirmLabel: 'Delete entry',
      });
      if (!ok) return;
      if (filterState.editingId === id) filterState.editingId = null;
      const removed = deleteTransaction(id);
      if (removed) {
        notify(`Deleted "${removed.note}".`, {
          undo: () => {
            if (restoreTransaction(removed)) {
              notify(`Restored "${removed.note}".`);
              rerender();
            }
          },
        });
        rerender();
      }
    });
  });

  container.querySelector('#btn-export-csv').addEventListener('click', () => {
    const rows = getFilteredRows(getState());
    downloadFile(`yest-budget-${getState().activeMonth}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
    notify(`Exported ${rows.length} rows to CSV.`);
  });

  container.querySelector('#btn-export-json').addEventListener('click', () => {
    if (utilityMenu) utilityMenu.open = false;
    downloadFile('yest-budget-backup.json', exportStateJson(), 'application/json');
    notify('Saved full JSON backup.');
  });

  container.querySelector('#input-import-json').addEventListener('change', async (e) => {
    if (utilityMenu) utilityMenu.open = false;
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importStateJson(text);
      bannerError = '';
      notify(`Imported backup from ${file.name}.`);
      rerender();
    } catch (err) {
      bannerError = `Could not import ${file.name}: ${err.message}. Check that the file is a valid Yest Budget JSON backup.`;
      rerender();
    }
  });

  container.querySelector('#btn-load-sample').addEventListener('click', () => {
    if (utilityMenu) utilityMenu.open = false;
    loadSampleData();
    filterState.editingId = null;
    bannerError = '';
    notify('Restored November 2026 household sample data.');
    rerender();
  });

  container.querySelector('#btn-reset-all').addEventListener('click', async () => {
    if (utilityMenu) utilityMenu.open = false;
    const ok = await confirmAction({
      title: 'Clear all household data?',
      message: 'This deletes all transactions, bills, and savings goals stored in this browser. Export a JSON backup first if you want to keep a copy.',
      confirmLabel: 'Clear all data',
    });
    if (!ok) return;
    resetAllData();
    filterState.editingId = null;
    bannerError = '';
    notify('Cleared household book. Ready for fresh entries.');
    rerender();
  });
}
