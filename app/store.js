// Reactive offline store backed by localStorage. Holds transactions,
// category envelopes, recurring bills, savings goals, and derived selectors.

import {
  DEFAULT_MONTH,
  DEFAULT_BUDGETS,
  EXPENSE_CATEGORIES,
  SAMPLE_BILLS,
  SAMPLE_GOALS,
  SAMPLE_TRANSACTIONS,
  TODAY_ISO,
} from './data.js';
import { addMonthsToYM, daysInMonth } from './format.js';

const STORAGE_KEY = 'yest-budget-v2';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function defaultState() {
  return {
    version: 2,
    activeMonth: DEFAULT_MONTH,
    householdName: 'Hartono-Lin Home',
    transactions: clone(SAMPLE_TRANSACTIONS),
    budgets: clone(DEFAULT_BUDGETS),
    bills: clone(SAMPLE_BILLS),
    goals: clone(SAMPLE_GOALS),
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return defaultState();
    return {
      version: 2,
      activeMonth: parsed.activeMonth || DEFAULT_MONTH,
      householdName: parsed.householdName || 'Hartono-Lin Home',
      transactions: parsed.transactions,
      budgets: { ...DEFAULT_BUDGETS, ...(parsed.budgets || {}) },
      bills: Array.isArray(parsed.bills) ? parsed.bills : clone(SAMPLE_BILLS),
      goals: Array.isArray(parsed.goals) ? parsed.goals : clone(SAMPLE_GOALS),
    };
  } catch {
    return defaultState();
  }
}

let state = loadState();
const listeners = new Set();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted private browsing modes.
  }
  for (const fn of listeners) fn(state);
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export function setActiveMonth(ym) {
  if (!/^\d{4}-\d{2}$/.test(ym)) return;
  state.activeMonth = ym;
  persist();
}

export function getAvailableMonths() {
  const set = new Set([DEFAULT_MONTH, state.activeMonth]);
  for (const t of state.transactions) {
    if (t.date && t.date.length >= 7) set.add(t.date.slice(0, 7));
  }
  return Array.from(set).sort().reverse();
}

export function monthOf(tx) {
  return String(tx.date || '').slice(0, 7);
}

export function sortByDateDesc(rows) {
  return rows.slice().sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return String(b.id).localeCompare(String(a.id));
  });
}

export function getMonthSummary(ym = state.activeMonth) {
  const rows = state.transactions.filter((t) => monthOf(t) === ym);
  let income = 0;
  let expenses = 0;
  let savedTransfers = 0;
  for (const t of rows) {
    const amt = Number(t.amount) || 0;
    if (t.type === 'income') income += amt;
    else if (t.type === 'savings') savedTransfers += amt;
    else expenses += amt;
  }
  const netCashFlow = income - expenses;
  const availableToSpend = income - expenses - savedTransfers;
  const savingsRate = income > 0 ? Math.round(((income - expenses) / income) * 100) : 0;
  const totalBudgeted = EXPENSE_CATEGORIES.reduce((sum, c) => sum + (Number(state.budgets[c]) || 0), 0);
  const remainingBudget = totalBudgeted - expenses;

  const totalDays = daysInMonth(ym);
  const currentDay = ym === DEFAULT_MONTH ? Number(TODAY_ISO.slice(8, 10)) : totalDays;
  const daysLeft = Math.max(1, totalDays - currentDay + 1);
  const dailySafeSpend = Math.max(0, remainingBudget / daysLeft);

  return {
    month: ym,
    income,
    expenses,
    savedTransfers,
    netCashFlow,
    availableToSpend,
    savingsRate,
    totalBudgeted,
    remainingBudget,
    daysLeft,
    dailySafeSpend,
    txCount: rows.length,
  };
}

export function getSpentByCategory(ym = state.activeMonth) {
  const out = {};
  for (const c of EXPENSE_CATEGORIES) out[c] = 0;
  for (const t of state.transactions) {
    if (t.type === 'expense' && monthOf(t) === ym) {
      out[t.category] = (out[t.category] || 0) + (Number(t.amount) || 0);
    }
  }
  return out;
}

export function getMemberBreakdown(ym = state.activeMonth) {
  const out = {};
  for (const t of state.transactions) {
    if (t.type !== 'expense' || monthOf(t) !== ym) continue;
    const key = t.member || 'Shared';
    out[key] = (out[key] || 0) + (Number(t.amount) || 0);
  }
  return out;
}

export function getSixMonthTrend(endYM = state.activeMonth) {
  const months = [];
  for (let i = -5; i <= 0; i++) {
    const ym = addMonthsToYM(endYM, i);
    const s = getMonthSummary(ym);
    months.push({ ym, income: s.income, expenses: s.expenses, net: s.netCashFlow });
  }
  return months;
}

export function getBillsForMonth(ym = state.activeMonth) {
  const todayDay = ym === DEFAULT_MONTH ? Number(TODAY_ISO.slice(8, 10)) : 31;
  return state.bills
    .slice()
    .sort((a, b) => a.dueDay - b.dueDay)
    .map((bill) => {
      const paid = Array.isArray(bill.paidMonths) && bill.paidMonths.includes(ym);
      const status = paid ? 'paid' : bill.dueDay < todayDay ? 'overdue' : bill.dueDay <= todayDay + 5 ? 'soon' : 'upcoming';
      return { ...bill, paid, status };
    });
}

// Mutations

export function addTransaction(input) {
  const amount = Math.round((Number(input.amount) || 0) * 100) / 100;
  if (amount <= 0) return null;
  const tx = {
    id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    type: input.type === 'income' || input.type === 'savings' ? input.type : 'expense',
    amount,
    category: input.type === 'income' ? 'Income' : input.type === 'savings' ? 'Savings' : (input.category || 'Groceries'),
    member: input.member || 'Shared',
    date: input.date || TODAY_ISO,
    note: String(input.note || '').trim() || 'Household entry',
    ...(input.goalId ? { goalId: input.goalId } : {}),
  };
  state.transactions.push(tx);
  persist();
  return tx;
}

export function updateTransaction(id, patch) {
  const idx = state.transactions.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  const amount = Math.round((Number(patch.amount) || 0) * 100) / 100;
  if (amount <= 0) return false;
  const nextType = patch.type === 'income' || patch.type === 'savings' ? patch.type : 'expense';
  state.transactions[idx] = {
    ...state.transactions[idx],
    type: nextType,
    amount,
    category: nextType === 'income' ? 'Income' : nextType === 'savings' ? 'Savings' : (patch.category || state.transactions[idx].category),
    member: patch.member || 'Shared',
    date: patch.date || state.transactions[idx].date,
    note: String(patch.note || '').trim() || 'Household entry',
  };
  persist();
  return true;
}

export function deleteTransaction(id) {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) return null;
  const copy = clone(tx);
  if (tx.type === 'savings' && tx.goalId) {
    const goal = state.goals.find((g) => g.id === tx.goalId);
    if (goal) goal.saved = Math.max(0, Math.round((goal.saved - tx.amount) * 100) / 100);
  }
  state.transactions = state.transactions.filter((t) => t.id !== id);
  persist();
  return copy;
}

export function restoreTransaction(tx) {
  if (!tx || !tx.id) return false;
  if (state.transactions.some((t) => t.id === tx.id)) return false;
  state.transactions.push(clone(tx));
  if (tx.type === 'savings' && tx.goalId) {
    const goal = state.goals.find((g) => g.id === tx.goalId);
    if (goal) goal.saved = Math.round((goal.saved + tx.amount) * 100) / 100;
  }
  persist();
  return true;
}

export function setBudgetLimit(category, limit) {
  const num = Math.max(0, Math.round((Number(limit) || 0) * 100) / 100);
  state.budgets[category] = num;
  persist();
}

export function matchBudgetsToPreviousMonth(ym = state.activeMonth) {
  const prev = addMonthsToYM(ym, -1);
  const prevSpent = getSpentByCategory(prev);
  for (const cat of EXPENSE_CATEGORIES) {
    if (prevSpent[cat] > 0) {
      state.budgets[cat] = Math.ceil(prevSpent[cat] / 10) * 10;
    }
  }
  persist();
}

export function toggleBillPaid(billId, ym = state.activeMonth) {
  const bill = state.bills.find((b) => b.id === billId);
  if (!bill) return null;
  if (!Array.isArray(bill.paidMonths)) bill.paidMonths = [];
  const alreadyPaid = bill.paidMonths.includes(ym);
  if (alreadyPaid) {
    bill.paidMonths = bill.paidMonths.filter((m) => m !== ym);
    state.transactions = state.transactions.filter((t) => t.billRef !== `${billId}:${ym}`);
    persist();
    return { paid: false, bill };
  }
  bill.paidMonths.push(ym);
  const day = String(Math.min(bill.dueDay, daysInMonth(ym))).padStart(2, '0');
  state.transactions.push({
    id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    type: 'expense',
    amount: bill.amount,
    category: bill.category,
    member: bill.member || 'Shared',
    date: `${ym}-${day}`,
    note: `${bill.name} (scheduled bill)`,
    billRef: `${billId}:${ym}`,
  });
  persist();
  return { paid: true, bill };
}

export function addBill(input) {
  const amount = Math.round((Number(input.amount) || 0) * 100) / 100;
  const dueDay = Math.max(1, Math.min(31, Math.round(Number(input.dueDay) || 1)));
  if (!input.name || amount <= 0) return null;
  const bill = {
    id: 'b' + Date.now().toString(36),
    name: String(input.name).trim(),
    category: input.category || 'Utilities',
    amount,
    dueDay,
    autopay: Boolean(input.autopay),
    paidMonths: [],
    member: input.member || 'Shared',
  };
  state.bills.push(bill);
  persist();
  return bill;
}

export function deleteBill(billId) {
  state.bills = state.bills.filter((b) => b.id !== billId);
  persist();
}

export function contributeToGoal(goalId, amount, ym = state.activeMonth) {
  const num = Math.round((Number(amount) || 0) * 100) / 100;
  if (num <= 0) return null;
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) return null;
  goal.saved = Math.round((goal.saved + num) * 100) / 100;
  const date = ym === DEFAULT_MONTH ? TODAY_ISO : `${ym}-15`;
  state.transactions.push({
    id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    type: 'savings',
    amount: num,
    category: 'Savings',
    member: 'Shared',
    date,
    note: `Transfer to ${goal.name}`,
    goalId: goal.id,
  });
  persist();
  return goal;
}

export function addGoal(input) {
  const target = Math.max(1, Math.round((Number(input.target) || 0) * 100) / 100);
  const saved = Math.max(0, Math.round((Number(input.saved) || 0) * 100) / 100);
  const monthlyPlan = Math.max(10, Math.round((Number(input.monthlyPlan) || 100) * 100) / 100);
  if (!input.name) return null;
  const palette = ['var(--accent-primary)', 'var(--status-info)', 'var(--status-warn)', 'var(--cat-household)', 'var(--status-error)'];
  const goal = {
    id: 'g' + Date.now().toString(36),
    name: String(input.name).trim(),
    category: String(input.category || 'Sinking Fund').trim(),
    target,
    saved,
    monthlyPlan,
    color: palette[state.goals.length % palette.length],
    note: String(input.note || '').trim() || 'Dedicated household reserve.',
  };
  state.goals.push(goal);
  persist();
  return goal;
}

export function deleteGoal(goalId) {
  state.goals = state.goals.filter((g) => g.id !== goalId);
  persist();
}

export function exportStateJson() {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(rawText) {
  const parsed = JSON.parse(rawText);
  if (!parsed || !Array.isArray(parsed.transactions)) {
    throw new Error('JSON must contain a transactions array.');
  }
  state = {
    version: 2,
    activeMonth: parsed.activeMonth || DEFAULT_MONTH,
    householdName: parsed.householdName || 'Hartono-Lin Home',
    transactions: parsed.transactions,
    budgets: { ...DEFAULT_BUDGETS, ...(parsed.budgets || {}) },
    bills: Array.isArray(parsed.bills) ? parsed.bills : clone(SAMPLE_BILLS),
    goals: Array.isArray(parsed.goals) ? parsed.goals : clone(SAMPLE_GOALS),
  };
  persist();
}

export function loadSampleData() {
  state = defaultState();
  persist();
}

export function resetAllData() {
  state = {
    version: 2,
    activeMonth: DEFAULT_MONTH,
    householdName: 'My Household',
    transactions: [],
    budgets: clone(DEFAULT_BUDGETS),
    bills: [],
    goals: [],
  };
  persist();
}
