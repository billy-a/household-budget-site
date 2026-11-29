// Sample household data for November 2026. Everything is in US dollars and
// lives in the browser: the app loads these figures on first run, then the
// household edits them and the edits are saved in localStorage.

export const CATEGORIES = [
  'Food', 'Housing', 'Transport', 'Bills', 'Shopping',
  'Entertainment', 'Health', 'Education', 'Other',
];

export const DEFAULT_BUDGETS = {
  Food: 420, Housing: 900, Transport: 180, Bills: 260, Shopping: 200,
  Entertainment: 120, Health: 100, Education: 80, Other: 60,
};

export const SAMPLE_TRANSACTIONS = [
  { id: 't01', type: 'income', amount: 3200, category: 'Other', date: '2026-11-01', note: 'Salary — November' },
  { id: 't02', type: 'income', amount: 240, category: 'Other', date: '2026-11-14', note: 'Freelance design work' },
  { id: 't03', type: 'expense', amount: 900, category: 'Housing', date: '2026-11-02', note: 'Rent' },
  { id: 't04', type: 'expense', amount: 132, category: 'Food', date: '2026-11-03', note: 'Weekly groceries' },
  { id: 't05', type: 'expense', amount: 48, category: 'Transport', date: '2026-11-05', note: 'Fuel' },
  { id: 't06', type: 'expense', amount: 86, category: 'Bills', date: '2026-11-06', note: 'Electricity' },
  { id: 't07', type: 'expense', amount: 64, category: 'Bills', date: '2026-11-07', note: 'Internet' },
  { id: 't08', type: 'expense', amount: 118, category: 'Food', date: '2026-11-10', note: 'Weekly groceries' },
  { id: 't09', type: 'expense', amount: 42, category: 'Entertainment', date: '2026-11-11', note: 'Movie night' },
  { id: 't10', type: 'expense', amount: 75, category: 'Shopping', date: '2026-11-13', note: 'New shoes for school' },
  { id: 't11', type: 'expense', amount: 58, category: 'Health', date: '2026-11-15', note: 'Pharmacy' },
  { id: 't12', type: 'expense', amount: 96, category: 'Food', date: '2026-11-17', note: 'Weekly groceries' },
  { id: 't13', type: 'expense', amount: 35, category: 'Transport', date: '2026-11-18', note: 'Bus passes' },
  { id: 't14', type: 'expense', amount: 120, category: 'Education', date: '2026-11-20', note: 'Online course' },
  { id: 't15', type: 'expense', amount: 54, category: 'Food', date: '2026-11-22', note: 'Market run' },
  { id: 't16', type: 'expense', amount: 89, category: 'Shopping', date: '2026-11-24', note: 'Household supplies' },
  // Earlier months, so the six-month chart has real history to show.
  { id: 't17', type: 'income', amount: 3200, category: 'Other', date: '2026-06-01', note: 'Salary — June' },
  { id: 't18', type: 'expense', amount: 1740, category: 'Housing', date: '2026-06-05', note: 'Rent and bills, June' },
  { id: 't19', type: 'expense', amount: 380, category: 'Food', date: '2026-06-12', note: 'Groceries, June' },
  { id: 't20', type: 'income', amount: 3200, category: 'Other', date: '2026-07-01', note: 'Salary — July' },
  { id: 't21', type: 'expense', amount: 1680, category: 'Housing', date: '2026-07-05', note: 'Rent and bills, July' },
  { id: 't22', type: 'expense', amount: 410, category: 'Food', date: '2026-07-12', note: 'Groceries, July' },
  { id: 't23', type: 'income', amount: 3200, category: 'Other', date: '2026-08-01', note: 'Salary — August' },
  { id: 't24', type: 'expense', amount: 1710, category: 'Housing', date: '2026-08-05', note: 'Rent and bills, August' },
  { id: 't25', type: 'expense', amount: 395, category: 'Food', date: '2026-08-12', note: 'Groceries, August' },
  { id: 't26', type: 'income', amount: 3350, category: 'Other', date: '2026-09-01', note: 'Salary — September' },
  { id: 't27', type: 'expense', amount: 1690, category: 'Housing', date: '2026-09-05', note: 'Rent and bills, September' },
  { id: 't28', type: 'expense', amount: 430, category: 'Food', date: '2026-09-12', note: 'Groceries, September' },
  { id: 't29', type: 'income', amount: 3200, category: 'Other', date: '2026-10-01', note: 'Salary — October' },
  { id: 't30', type: 'expense', amount: 1720, category: 'Housing', date: '2026-10-05', note: 'Rent and bills, October' },
  { id: 't31', type: 'expense', amount: 405, category: 'Food', date: '2026-10-12', note: 'Groceries, October' },
];

export const DEFAULT_GOAL = { name: 'Emergency fund', target: 5000, saved: 1850 };
