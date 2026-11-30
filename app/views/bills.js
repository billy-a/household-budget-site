// Recurring bills schedule, autopay tracker, one-click Mark Paid synced to ledger,
// isolated removal confirmation, and end-of-month cash runway projection.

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
    <div class="page-head-title">
      <h1>Recurring Bills &amp; Runway</h1>
      <p class="page-sub">Scheduled commitments for ${esc(monthLabel(ym))}</p>
    </div>
    <div class="head-status">
      <span class="pill ${projectedMonthEnd >= 0 ? 'pill-good' : 'pill-bad'}">
        Month-end projection <strong class="tabular">${money(projectedMonthEnd)}</strong>
      </span>
    </div>
  </section>

  <section class="kpi-strip-3" aria-label="Recurring bills summary">
    <article class="metric-card metric-hero">
      <div class="metric-hero-top">
        <div>
          <span class="metric-label">After Remaining Bills</span>
          <div class="metric-figure ${projectedMonthEnd >= 0 ? 'pos' : 'neg'}">${money(projectedMonthEnd)}</div>
        </div>
        <span class="mono-meta">${bills.length} scheduled</span>
      </div>
      <span class="metric-meta">Fixed total <span class="tabular">${money(totalFixed)}</span> · safe discretionary cushion</span>
    </article>

    <article class="metric-card">
      <span class="metric-label">Paid This Month</span>
      <strong class="metric-figure pos">${money(paidTotal)}</strong>
      <span class="metric-meta">${bills.length - unpaidCount} of ${bills.length} cleared</span>
    </article>

    <article class="metric-card">
      <span class="metric-label">Still Due</span>
      <strong class="metric-figure ${unpaidTotal > 0 ? 'neg' : 'pos'}">${money(unpaidTotal)}</strong>
      <span class="metric-meta">${unpaidCount} upcoming ${unpaidCount === 1 ? 'bill' : 'bills'}</span>
    </article>
  </section>

  <section class="panel">
    <div class="panel-head">
      <h2>End-of-Month Cash Runway</h2>
      <span class="muted small">Starts from current available cash (<span class="tabular">${moneyWhole(summary.availableToSpend)}</span>) and subtracts unpaid due dates.</span>
    </div>
    ${renderRunwayChart(summary.availableToSpend, bills, currentDay, totalDays)}
  </section>

  <section class="grid-asymmetric">
    <article class="panel">
      <div class="panel-head">
        <h2>Bill Schedule</h2>
        <span class="muted small">Marking a bill paid logs it to the ledger automatically.</span>
      </div>
      ${bills.length === 0
        ? `<div class="empty-state">
            <h2>No recurring bills scheduled</h2>
            <p>Add rent, utilities, or subscriptions on the right to project your month-end cash runway.</p>
          </div>`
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
                <td class="muted tabular nowrap">Day ${b.dueDay}</td>
                <td>
                  <span class="desc-cell">${esc(b.name)}</span>
                  <div class="mono-meta">${esc(b.member || 'Shared')} · ${b.autopay ? 'Autopay' : 'Manual'}</div>
                </td>
                <td><span class="cat-badge"><i style="background:${categoryColor(b.category)}"></i>${esc(b.category)}</span></td>
                <td>
                  <span class="status-chip status-${b.status}">
                    ${b.status === 'paid' ? 'Paid' : b.status === 'soon' ? 'Due soon' : b.status === 'overdue' ? 'Overdue' : 'Upcoming'}
                  </span>
                </td>
                <td class="num tabular medium">${money(b.amount)}</td>
                <td class="num nowrap">
                  <div class="actions-wrap">
                    <button class="btn-xs ${b.paid ? 'btn-ghost' : 'btn-primary'}" data-toggle-bill="${b.id}" type="button">
                      ${b.paid ? 'Undo' : 'Mark paid'}
                    </button>
                    <button class="btn-xs btn-danger-ghost" data-del-bill="${b.id}" data-del-name="${esc(b.name)}" type="button">Remove</button>
                  </div>
                </td>
              </tr>`).join('')}
            </tbody>
          </table></div>`}
    </article>

    <article class="panel">
      <div class="panel-head">
        <h2>Add Recurring Bill</h2>
      </div>
      <div id="bill-form-error" class="form-alert" role="alert" hidden></div>
      <form class="stack-form" id="bill-form" novalidate>
        <label>
          <span>Bill Name</span>
          <input name="name" type="text" required placeholder="e.g. Home Insurance">
        </label>
        <div class="field-pair">
          <label>
            <span>Amount (USD)</span>
            <input name="amount" type="number" min="1" step="0.01" required placeholder="85.00" inputmode="decimal">
          </label>
          <label>
            <span>Due Day (1–31)</span>
            <input name="dueDay" type="number" min="1" max="31" required value="15" inputmode="numeric">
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

export function bindBills(container, { rerender, notify, confirmAction }) {
  container.querySelectorAll('[data-toggle-bill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleBill;
      const res = toggleBillPaid(id);
      if (!res) return;
      notify(
        res.paid
          ? `Paid ${res.bill.name} and added ${money(res.bill.amount)} to ledger.`
          : `Reopened ${res.bill.name} and removed scheduled ledger entry.`,
        {
          undo: () => {
            toggleBillPaid(id);
            notify(`Reverted status for ${res.bill.name}.`);
            rerender();
          },
        },
      );
      rerender();
    });
  });

  container.querySelectorAll('[data-del-bill]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const name = btn.dataset.delName || 'this bill';
      const ok = await confirmAction({
        title: 'Remove recurring bill?',
        message: `Remove "${name}" from your monthly schedule? Existing ledger entries stay intact.`,
        confirmLabel: 'Remove bill',
      });
      if (!ok) return;
      deleteBill(btn.dataset.delBill);
      notify(`Removed ${name} from bill schedule.`);
      rerender();
    });
  });

  const form = container.querySelector('#bill-form');
  const errEl = container.querySelector('#bill-form-error');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const amount = Number(data.get('amount'));
    const dueDay = Number(data.get('dueDay'));

    if (!name) {
      errEl.textContent = 'Enter a bill name before adding to the schedule.';
      errEl.hidden = false;
      form.querySelector('input[name="name"]')?.focus();
      return;
    }
    if (!amount || Number.isNaN(amount) || amount <= 0) {
      errEl.textContent = 'Enter a valid monthly amount greater than $0.00.';
      errEl.hidden = false;
      form.querySelector('input[name="amount"]')?.focus();
      return;
    }
    if (!dueDay || Number.isNaN(dueDay) || dueDay < 1 || dueDay > 31) {
      errEl.textContent = 'Due day must be between 1 and 31.';
      errEl.hidden = false;
      form.querySelector('input[name="dueDay"]')?.focus();
      return;
    }

    errEl.hidden = true;
    const created = addBill({
      name,
      amount,
      dueDay,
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
