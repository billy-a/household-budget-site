// Recurring bills calendar, autopay tracker, one-click Mark Paid synced to ledger,
// and end-of-month cash runway projection.

import { renderRunwayChart } from '../charts.js';
import { categoryColor, DEFAULT_MONTH, EXPENSE_CATEGORIES, MEMBERS, TODAY_ISO } from '../data.js';
import { daysInMonth, esc, money, moneyWhole, monthLabel } from '../format.js';
import {
  addBill,
  deleteBill,
  getBillsForMonth,
  getMonthSummary,
  getState,
  toggleBillPaid,
} from '../store.js';

export function renderBills() {
  const state = getState();
  const ym = state.activeMonth;
  const summary = getMonthSummary(ym);
  const bills = getBillsForMonth(ym);

  const totalFixed = bills.reduce((s, b) => s + b.amount, 0);
  const paidTotal = bills.filter((b) => b.paid).reduce((s, b) => s + b.amount, 0);
  const unpaidTotal = totalFixed - paidTotal;
  const unpaidCount = bills.filter((b) => !b.paid).length;
  const projectedMonthEnd = summary.availableToSpend - unpaidTotal;

  const currentDay = ym === DEFAULT_MONTH ? Number(TODAY_ISO.slice(8, 10)) : 1;
  const totalDays = daysInMonth(ym);

  return `
  <section class="page-head">
    <div>
      <p class="eyebrow">Scheduled Commitments · ${esc(monthLabel(ym))}</p>
      <h1>Recurring Bills &amp; Runway</h1>
    </div>
    <div class="head-status">
      <span class="pill ${projectedMonthEnd >= 0 ? 'pill-good' : 'pill-bad'}">
        Projected month-end cash: <strong class="tabular">${money(projectedMonthEnd)}</strong>
      </span>
    </div>
  </section>

  <section class="kpi-grid">
    <article class="kpi-card">
      <span class="kpi-label">Fixed Monthly Bills</span>
      <strong class="kpi-value tabular">${money(totalFixed)}</strong>
      <span class="kpi-meta">${bills.length} recurring items</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">Paid This Month</span>
      <strong class="kpi-value tabular pos">${money(paidTotal)}</strong>
      <span class="kpi-meta">${bills.length - unpaidCount} of ${bills.length} cleared</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">Still Due</span>
      <strong class="kpi-value tabular ${unpaidTotal > 0 ? 'neg' : 'pos'}">${money(unpaidTotal)}</strong>
      <span class="kpi-meta">${unpaidCount} upcoming ${unpaidCount === 1 ? 'bill' : 'bills'}</span>
    </article>
    <article class="kpi-card kpi-featured">
      <span class="kpi-label">After Remaining Bills</span>
      <strong class="kpi-value tabular ${projectedMonthEnd >= 0 ? 'pos' : 'neg'}">${money(projectedMonthEnd)}</strong>
      <span class="kpi-meta">Safe discretionary cushion</span>
    </article>
  </section>

  <section class="panel">
    <div class="panel-head">
      <h2>End-of-Month Cash Runway</h2>
      <span class="muted small">Starts from current available cash (${moneyWhole(summary.availableToSpend)}) and subtracts unpaid due dates.</span>
    </div>
    ${renderRunwayChart(summary.availableToSpend, bills, currentDay, totalDays)}
  </section>

  <section class="grid-asymmetric">
    <article class="panel">
      <div class="panel-head">
        <h2>Bill Schedule</h2>
        <span class="muted small">Marking a bill paid automatically records it in the ledger.</span>
      </div>
      ${bills.length === 0
        ? `<p class="muted">No recurring bills added yet.</p>`
        : `<div class="table-wrap"><table class="ledger-table">
            <thead>
              <tr>
                <th>Due</th>
                <th>Bill</th>
                <th>Category</th>
                <th>Status</th>
                <th class="num">Amount</th>
                <th class="num">Action</th>
              </tr>
            </thead>
            <tbody>
              ${bills.map((b) => `<tr>
                <td class="muted nowrap">Day ${b.dueDay}</td>
                <td>
                  <strong>${esc(b.name)}</strong>
                  <div class="muted small">${esc(b.member || 'Shared')} · ${b.autopay ? 'Autopay' : 'Manual pay'}</div>
                </td>
                <td><span class="cat-badge"><i style="background:${categoryColor(b.category)}"></i>${esc(b.category)}</span></td>
                <td>
                  <span class="status-chip status-${b.status}">
                    ${b.status === 'paid' ? 'Paid' : b.status === 'soon' ? 'Due soon' : b.status === 'overdue' ? 'Overdue' : 'Upcoming'}
                  </span>
                </td>
                <td class="num tabular strong">${money(b.amount)}</td>
                <td class="num nowrap actions-cell">
                  <button class="btn-xs ${b.paid ? 'btn-ghost' : 'btn-primary'}" data-toggle-bill="${b.id}" type="button">
                    ${b.paid ? 'Undo' : 'Mark paid'}
                  </button>
                  <button class="btn-xs btn-danger-ghost" data-del-bill="${b.id}" type="button">Remove</button>
                </td>
              </tr>`).join('')}
            </tbody>
          </table></div>`}
    </article>

    <article class="panel">
      <div class="panel-head">
        <h2>Add Recurring Bill</h2>
      </div>
      <form class="stack-form" id="bill-form">
        <label>
          <span>Bill Name</span>
          <input name="name" type="text" required placeholder="e.g. Home Insurance">
        </label>
        <div class="field-pair">
          <label>
            <span>Amount (USD)</span>
            <input name="amount" type="number" min="1" step="0.01" required placeholder="85.00">
          </label>
          <label>
            <span>Due Day (1–31)</span>
            <input name="dueDay" type="number" min="1" max="31" required value="15">
          </label>
        </div>
        <div class="field-pair">
          <label>
            <span>Category</span>
            <select name="category">
              ${EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}" ${c === 'Utilities' ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
          </label>
          <label>
            <span>Member</span>
            <select name="member">
              ${MEMBERS.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
            </select>
          </label>
        </div>
        <label class="checkbox-row">
          <input name="autopay" type="checkbox">
          <span>Enrolled in automatic bank payment</span>
        </label>
        <button class="btn-primary" type="submit">Add to Schedule</button>
      </form>
    </article>
  </section>`;
}

export function bindBills(container, { rerender, notify }) {
  container.querySelectorAll('[data-toggle-bill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = toggleBillPaid(btn.dataset.toggleBill);
      if (!res) return;
      notify(res.paid
        ? `Paid ${res.bill.name} and added ${money(res.bill.amount)} to ledger.`
        : `Reopened ${res.bill.name} and removed scheduled ledger entry.`);
      rerender();
    });
  });

  container.querySelectorAll('[data-del-bill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deleteBill(btn.dataset.delBill);
      notify('Removed recurring bill.');
      rerender();
    });
  });

  container.querySelector('#bill-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const created = addBill({
      name: data.get('name'),
      amount: data.get('amount'),
      dueDay: data.get('dueDay'),
      category: data.get('category'),
      member: data.get('member'),
      autopay: data.get('autopay') === 'on',
    });
    if (created) {
      notify(`Scheduled ${created.name} for day ${created.dueDay} of each month.`);
      rerender();
    }
  });
}
