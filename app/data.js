// Seed dataset for a realistic two-adult household ("The Hartono-Lin Home")
// across June–November 2026. All figures are USD and persisted in localStorage.

export const DEFAULT_MONTH = '2026-11';
export const TODAY_ISO = '2026-11-24';

export const MEMBERS = ['Shared', 'Billy', 'Maya'];

export const CATEGORY_META = [
  { name: 'Housing', color: 'var(--cat-housing)', group: 'Fixed' },
  { name: 'Groceries', color: 'var(--cat-groceries)', group: 'Essentials' },
  { name: 'Utilities', color: 'var(--cat-utilities)', group: 'Fixed' },
  { name: 'Transport', color: 'var(--cat-transport)', group: 'Essentials' },
  { name: 'Dining', color: 'var(--cat-dining)', group: 'Lifestyle' },
  { name: 'Health', color: 'var(--cat-health)', group: 'Essentials' },
  { name: 'Household', color: 'var(--cat-household)', group: 'Essentials' },
  { name: 'Education', color: 'var(--cat-education)', group: 'Growth' },
  { name: 'Leisure', color: 'var(--cat-leisure)', group: 'Lifestyle' },
  { name: 'Savings', color: 'var(--cat-savings)', group: 'Goals' },
  { name: 'Income', color: 'var(--cat-income)', group: 'Income' },
];

export const EXPENSE_CATEGORIES = CATEGORY_META
  .filter((c) => c.group !== 'Income' && c.group !== 'Goals')
  .map((c) => c.name);

export const ALL_CATEGORIES = CATEGORY_META.map((c) => c.name);

export function categoryColor(name) {
  return CATEGORY_META.find((c) => c.name === name)?.color || 'var(--cat-other)';
}

export const DEFAULT_BUDGETS = {
  Housing: 1450,
  Groceries: 620,
  Utilities: 280,
  Transport: 240,
  Dining: 220,
  Health: 160,
  Household: 180,
  Education: 150,
  Leisure: 140,
};

export const SAMPLE_BILLS = [
  { id: 'b01', name: 'Apartment Rent', category: 'Housing', amount: 1450, dueDay: 1, autopay: true, paidMonths: ['2026-11'], member: 'Shared' },
  { id: 'b02', name: 'Electric & Gas', category: 'Utilities', amount: 118, dueDay: 6, autopay: true, paidMonths: ['2026-11'], member: 'Shared' },
  { id: 'b03', name: 'Fiber Internet', category: 'Utilities', amount: 68, dueDay: 9, autopay: true, paidMonths: ['2026-11'], member: 'Shared' },
  { id: 'b04', name: 'Family Mobile Plan', category: 'Utilities', amount: 74, dueDay: 16, autopay: true, paidMonths: ['2026-11'], member: 'Shared' },
  { id: 'b05', name: 'Auto Insurance', category: 'Transport', amount: 112, dueDay: 27, autopay: false, paidMonths: [], member: 'Billy' },
  { id: 'b06', name: 'Water & Trash', category: 'Utilities', amount: 46, dueDay: 29, autopay: false, paidMonths: [], member: 'Shared' },
  { id: 'b07', name: 'Cloud Backup & Music', category: 'Leisure', amount: 24, dueDay: 30, autopay: true, paidMonths: [], member: 'Maya' },
];

export const SAMPLE_GOALS = [
  {
    id: 'g01',
    name: 'Emergency Cushion (6 Months)',
    category: 'Safety Net',
    target: 15000,
    saved: 10450,
    monthlyPlan: 650,
    color: 'var(--accent-primary)',
    note: 'High-yield liquid reserve covering core household expenses.',
  },
  {
    id: 'g02',
    name: 'Home Appliance & Repair Fund',
    category: 'Sinking Fund',
    target: 3000,
    saved: 1820,
    monthlyPlan: 200,
    color: 'var(--status-info)',
    note: 'Covers HVAC servicing, washer replacement, and annual upkeep.',
  },
  {
    id: 'g03',
    name: 'Family Summer Trip 2027',
    category: 'Planned Travel',
    target: 4200,
    saved: 1560,
    monthlyPlan: 250,
    color: 'var(--status-warn)',
    note: 'Flights, lodging, and local rail passes saved ahead of time.',
  },
];

export const SAMPLE_TRANSACTIONS = [
  // November 2026 — rich daily household ledger
  { id: 't01', type: 'income', amount: 3150, category: 'Income', member: 'Billy', date: '2026-11-01', note: 'Primary salary — November' },
  { id: 't02', type: 'income', amount: 2100, category: 'Income', member: 'Maya', date: '2026-11-01', note: 'Design studio payroll — November' },
  { id: 't03', type: 'expense', amount: 1450, category: 'Housing', member: 'Shared', date: '2026-11-01', note: 'Apartment rent — November' },
  { id: 't04', type: 'expense', amount: 142.50, category: 'Groceries', member: 'Shared', date: '2026-11-03', note: 'Greenmarket & weekly pantry run' },
  { id: 't05', type: 'expense', amount: 118, category: 'Utilities', member: 'Shared', date: '2026-11-06', note: 'Electric & gas utility bill' },
  { id: 't06', type: 'expense', amount: 54, category: 'Transport', member: 'Billy', date: '2026-11-07', note: 'Fuel refill — neighborhood station' },
  { id: 't07', type: 'expense', amount: 68, category: 'Utilities', member: 'Shared', date: '2026-11-09', note: 'Home fiber internet' },
  { id: 't08', type: 'expense', amount: 156.20, category: 'Groceries', member: 'Maya', date: '2026-11-10', note: 'Weekly groceries & fresh produce' },
  { id: 't09', type: 'expense', amount: 64.80, category: 'Dining', member: 'Shared', date: '2026-11-12', note: 'Friday noodle house dinner' },
  { id: 't10', type: 'expense', amount: 88, category: 'Health', member: 'Maya', date: '2026-11-13', note: 'Dental checkup copay & pharmacy' },
  { id: 't11', type: 'income', amount: 380, category: 'Income', member: 'Billy', date: '2026-11-14', note: 'Weekend advisory workshop' },
  { id: 't12', type: 'expense', amount: 74, category: 'Utilities', member: 'Shared', date: '2026-11-16', note: 'Family mobile plan (2 lines)' },
  { id: 't13', type: 'expense', amount: 129.40, category: 'Groceries', member: 'Shared', date: '2026-11-17', note: 'Mid-month supermarket restock' },
  { id: 't14', type: 'expense', amount: 72, category: 'Transport', member: 'Maya', date: '2026-11-18', note: 'Commuter rail pass top-up' },
  { id: 't15', type: 'expense', amount: 135, category: 'Household', member: 'Shared', date: '2026-11-19', note: 'Kitchen water filters & detergent' },
  { id: 't16', type: 'expense', amount: 165, category: 'Education', member: 'Billy', date: '2026-11-20', note: 'Annual systems engineering course' },
  { id: 't17', type: 'expense', amount: 178.60, category: 'Dining', member: 'Shared', date: '2026-11-21', note: 'Family birthday brunch & coffee' },
  { id: 't18', type: 'expense', amount: 94.50, category: 'Leisure', member: 'Shared', date: '2026-11-22', note: 'Museum passes & evening cinema' },
  { id: 't19', type: 'expense', amount: 138.90, category: 'Groceries', member: 'Billy', date: '2026-11-23', note: 'Fresh produce, rice & staples' },
  { id: 't20', type: 'expense', amount: 48, category: 'Health', member: 'Billy', date: '2026-11-24', note: 'Running clinic & vitamins' },
  { id: 't21', type: 'savings', amount: 650, category: 'Savings', member: 'Shared', date: '2026-11-05', note: 'Transfer to Emergency Cushion', goalId: 'g01' },
  { id: 't22', type: 'savings', amount: 200, category: 'Savings', member: 'Shared', date: '2026-11-15', note: 'Transfer to Home Repair Fund', goalId: 'g02' },

  // October 2026
  { id: 't30', type: 'income', amount: 5250, category: 'Income', member: 'Shared', date: '2026-10-01', note: 'Combined household payroll — Oct' },
  { id: 't31', type: 'expense', amount: 1450, category: 'Housing', member: 'Shared', date: '2026-10-01', note: 'Apartment rent — October' },
  { id: 't32', type: 'expense', amount: 598, category: 'Groceries', member: 'Shared', date: '2026-10-12', note: 'October groceries total' },
  { id: 't33', type: 'expense', amount: 302, category: 'Utilities', member: 'Shared', date: '2026-10-15', note: 'Power, fiber, mobile & water' },
  { id: 't34', type: 'expense', amount: 215, category: 'Transport', member: 'Billy', date: '2026-10-18', note: 'Fuel, transit & insurance' },
  { id: 't35', type: 'expense', amount: 268, category: 'Dining', member: 'Shared', date: '2026-10-21', note: 'Dining out & weekend coffee' },
  { id: 't36', type: 'expense', amount: 342, category: 'Household', member: 'Maya', date: '2026-10-24', note: 'Autumn linens, bulbs & supplies' },
  { id: 't37', type: 'expense', amount: 120, category: 'Leisure', member: 'Shared', date: '2026-10-27', note: 'Books & concert tickets' },
  { id: 't38', type: 'savings', amount: 900, category: 'Savings', member: 'Shared', date: '2026-10-05', note: 'Monthly goals transfer — Oct', goalId: 'g01' },

  // September 2026
  { id: 't40', type: 'income', amount: 5420, category: 'Income', member: 'Shared', date: '2026-09-01', note: 'Combined payroll + freelance — Sep' },
  { id: 't41', type: 'expense', amount: 1450, category: 'Housing', member: 'Shared', date: '2026-09-01', note: 'Apartment rent — September' },
  { id: 't42', type: 'expense', amount: 612, category: 'Groceries', member: 'Shared', date: '2026-09-14', note: 'September groceries' },
  { id: 't43', type: 'expense', amount: 288, category: 'Utilities', member: 'Shared', date: '2026-09-15', note: 'Monthly utilities' },
  { id: 't44', type: 'expense', amount: 230, category: 'Transport', member: 'Shared', date: '2026-09-18', note: 'Fuel & rail passes' },
  { id: 't45', type: 'expense', amount: 195, category: 'Dining', member: 'Shared', date: '2026-09-22', note: 'Neighborhood dinners' },
  { id: 't46', type: 'expense', amount: 265, category: 'Health', member: 'Shared', date: '2026-09-25', note: 'Annual optometry & glasses' },
  { id: 't47', type: 'savings', amount: 950, category: 'Savings', member: 'Shared', date: '2026-09-06', note: 'Monthly goals transfer — Sep', goalId: 'g01' },

  // August 2026
  { id: 't50', type: 'income', amount: 5250, category: 'Income', member: 'Shared', date: '2026-08-01', note: 'Combined household payroll — Aug' },
  { id: 't51', type: 'expense', amount: 1450, category: 'Housing', member: 'Shared', date: '2026-08-01', note: 'Apartment rent — August' },
  { id: 't52', type: 'expense', amount: 575, category: 'Groceries', member: 'Shared', date: '2026-08-12', note: 'August groceries' },
  { id: 't53', type: 'expense', amount: 318, category: 'Utilities', member: 'Shared', date: '2026-08-16', note: 'Summer cooling & internet' },
  { id: 't54', type: 'expense', amount: 248, category: 'Transport', member: 'Shared', date: '2026-08-19', note: 'Fuel & road trip tolls' },
  { id: 't55', type: 'expense', amount: 290, category: 'Leisure', member: 'Shared', date: '2026-08-23', note: 'Summer beach weekend' },
  { id: 't56', type: 'expense', amount: 174, category: 'Household', member: 'Shared', date: '2026-08-26', note: 'Home upkeep' },
  { id: 't57', type: 'savings', amount: 850, category: 'Savings', member: 'Shared', date: '2026-08-05', note: 'Monthly goals transfer — Aug', goalId: 'g01' },

  // July 2026
  { id: 't60', type: 'income', amount: 5250, category: 'Income', member: 'Shared', date: '2026-07-01', note: 'Combined household payroll — Jul' },
  { id: 't61', type: 'expense', amount: 1450, category: 'Housing', member: 'Shared', date: '2026-07-01', note: 'Apartment rent — July' },
  { id: 't62', type: 'expense', amount: 604, category: 'Groceries', member: 'Shared', date: '2026-07-11', note: 'July groceries' },
  { id: 't63', type: 'expense', amount: 310, category: 'Utilities', member: 'Shared', date: '2026-07-16', note: 'Summer utilities' },
  { id: 't64', type: 'expense', amount: 205, category: 'Transport', member: 'Shared', date: '2026-07-19', note: 'Commute & insurance' },
  { id: 't65', type: 'expense', amount: 235, category: 'Dining', member: 'Shared', date: '2026-07-23', note: 'Dinners with friends' },
  { id: 't66', type: 'expense', amount: 185, category: 'Education', member: 'Maya', date: '2026-07-26', note: 'Typography workshop' },
  { id: 't67', type: 'savings', amount: 850, category: 'Savings', member: 'Shared', date: '2026-07-05', note: 'Monthly goals transfer — Jul', goalId: 'g01' },

  // June 2026
  { id: 't70', type: 'income', amount: 5180, category: 'Income', member: 'Shared', date: '2026-06-01', note: 'Combined household payroll — Jun' },
  { id: 't71', type: 'expense', amount: 1450, category: 'Housing', member: 'Shared', date: '2026-06-01', note: 'Apartment rent — June' },
  { id: 't72', type: 'expense', amount: 585, category: 'Groceries', member: 'Shared', date: '2026-06-12', note: 'June groceries' },
  { id: 't73', type: 'expense', amount: 274, category: 'Utilities', member: 'Shared', date: '2026-06-15', note: 'Monthly utilities' },
  { id: 't74', type: 'expense', amount: 222, category: 'Transport', member: 'Shared', date: '2026-06-19', note: 'Fuel & maintenance' },
  { id: 't75', type: 'expense', amount: 210, category: 'Dining', member: 'Shared', date: '2026-06-22', note: 'Cafes & weekend takeout' },
  { id: 't76', type: 'expense', amount: 295, category: 'Household', member: 'Shared', date: '2026-06-26', note: 'Patio fan & pantry jars' },
  { id: 't77', type: 'savings', amount: 800, category: 'Savings', member: 'Shared', date: '2026-06-05', note: 'Monthly goals transfer — Jun', goalId: 'g01' },
];
