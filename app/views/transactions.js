// Full household ledger: add, inline-edit, delete, filter by month/category/type/member/search,
// plus CSV export, JSON backup/restore, load sample data, and reset controls.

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

  return `
  <section class="page-head">
    <div>
      <p class="eyebrow">Household Ledger</p>
      <h1>Transactions</h1>
    </div>
    <div class="head-actions">
      <button class="btn-ghost" id="btn-export-csv" type="button">Export CSV</button>
      <button class="btn-ghost" id="btn-export-json" type="button">Backup JSON</button>
      <label class="btn-ghost file-btn">Import JSON<input id="input-import-json" type="file" accept="application/json" hidden></label>
      <button class="btn-ghost" id="btn-load-sample" type="button">Sample Data</button>
      <button class="btn-danger-ghost" id="btn-reset-all" type="button">Clear All</button>
    </div>
  </section>

  <section class="panel form-panel">
    <div class="panel-head">
      <h2>${editing ? 'Edit Entry' : 'Record New Entry'}</h2>
      ${editing ? `<button class="btn-ghost btn-xs" id="btn-cancel-edit" type="button">Cancel editing</button>` : `<span class="muted small">Updates dashboard charts and category envelopes immediately.</span>`}
    </div>
    <form class="tx-form" id="tx-form">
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
        <input name="amount" type="number" min="0.01" step="0.01" required placeholder="42.50" value="${editing ? editing.amount : ''}">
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
      <button class="btn-ghost" id="f-clear" type="button">Reset</button>
    </div>

    <div class="ledger-strip">
      <span>Showing <strong>${rows.length}</strong> ${rows.length === 1 ? 'entry' : 'entries'}</span>
      <div class="ledger-strip-totals">
        <span>In: <strong class="pos tabular">${money(filteredIncome)}</strong></span>
        <span>Out: <strong class="neg tabular">${money(filteredExpense)}</strong></span>
        <span>Saved: <strong class="teal tabular">${money(filteredSavings)}</strong></span>
        <span>Net: <strong class="tabular ${(filteredIncome - filteredExpense) >= 0 ? 'pos' : 'neg'}">${money(filteredIncome - filteredExpense, { signed: true })}</strong></span>
      </div>
    </div>

    ${rows.length === 0
      ? `<div class="empty-state">No transactions match the current filters. <button class="link-btn" id="empty-reset" type="button">Clear filters</button></div>`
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
              <td class="muted nowrap">${formatShortDate(t.date)}</td>
              <td class="desc-cell">${esc(t.note)}</td>
              <td><span class="cat-badge"><i style="background:${categoryColor(t.category)}"></i>${esc(t.category)}</span></td>
              <td><span class="member-tag">${esc(t.member || 'Shared')}</span></td>
              <td class="num tabular ${t.type === 'income' ? 'pos' : t.type === 'savings' ? 'teal' : 'neg'}">
                ${t.type === 'income' ? '+' : '−'}${money(t.amount)}
              </td>
              <td class="num nowrap actions-cell">
                <button class="btn-xs btn-ghost" data-edit="${t.id}" type="button">Edit</button>
                <button class="btn-xs btn-danger-ghost" data-del="${t.id}" type="button">Delete</button>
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

export function bindTransactions(container, { rerender, notify }) {
  const form = container.querySelector('#tx-form');
  const typeSelect = container.querySelector('#tx-type');
  const catSelect = container.querySelector('#tx-category');

  const syncCatDisabled = () => {
    const isExp = typeSelect.value === 'expense';
    catSelect.disabled = !isExp;
  };
  syncCatDisabled();
  typeSelect.addEventListener('change', syncCatDisabled);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const payload = {
      type: data.get('type'),
      amount: data.get('amount'),
      category: data.get('category'),
      member: data.get('member'),
      date: data.get('date'),
      note: data.get('note'),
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

  container.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filterState.editingId = btn.dataset.edit;
      rerender();
      container.querySelector('#tx-form input[name="amount"]')?.focus();
    });
  });

  container.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (filterState.editingId === btn.dataset.del) filterState.editingId = null;
      if (deleteTransaction(btn.dataset.del)) {
        notify('Transaction removed.');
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
    downloadFile('yest-budget-backup.json', exportStateJson(), 'application/json');
    notify('Saved full JSON backup.');
  });

  container.querySelector('#input-import-json').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importStateJson(text);
      notify(`Imported backup from ${file.name}.`);
      rerender();
    } catch (err) {
      notify(`Import failed: ${err.message}`);
    }
  });

  container.querySelector('#btn-load-sample').addEventListener('click', () => {
    loadSampleData();
    filterState.editingId = null;
    notify('Restored November 2026 household sample data.');
    rerender();
  });

  container.querySelector('#btn-reset-all').addEventListener('click', () => {
    resetAllData();
    filterState.editingId = null;
    notify('Cleared household book. Ready for fresh entries.');
    rerender();
  });
}
