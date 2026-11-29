// Pure formatting, date, and safe HTML utilities shared across all views.

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

export function money(amount, { signed = false, compact = false } = {}) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  let body;
  if (compact && abs >= 1000) {
    body = '$' + (abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1) + 'k';
  } else {
    body = '$' + abs.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  if (num < 0) return '−' + body;
  if (signed && num > 0) return '+' + body;
  return body;
}

export function moneyWhole(amount) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const body = '$' + Math.round(abs).toLocaleString('en-US');
  return num < 0 ? '−' + body : body;
}

export function pct(part, whole) {
  if (!whole || whole <= 0) return 0;
  return Math.round((part / whole) * 100);
}

export function monthLabel(ym, short = false) {
  const [year, month] = String(ym || '2026-11').split('-').map(Number);
  const idx = (month || 1) - 1;
  return `${(short ? MONTH_SHORT : MONTH_NAMES)[idx] || 'Nov'} ${year || 2026}`;
}

export function monthShortName(ym) {
  const month = Number(String(ym || '2026-11').split('-')[1]) || 1;
  return MONTH_SHORT[month - 1] || 'Nov';
}

export function formatShortDate(iso) {
  if (!iso || iso.length < 10) return esc(iso);
  const [, m, d] = iso.split('-').map(Number);
  return `${MONTH_SHORT[(m || 1) - 1]} ${d}`;
}

export function daysInMonth(ym) {
  const [y, m] = String(ym || '2026-11').split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function addMonthsToYM(ym, delta) {
  const [y, m] = String(ym || '2026-11').split('-').map(Number);
  const d = new Date(Date.UTC(y, (m - 1) + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function toCsv(rows) {
  const header = ['Date', 'Type', 'Category', 'Member', 'Note', 'Amount'];
  const escapeCell = (v) => {
    const s = String(v ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push([
      r.date,
      r.type,
      r.category,
      r.member || 'Shared',
      r.note,
      r.type === 'expense' ? (-Math.abs(r.amount)).toFixed(2) : Math.abs(r.amount).toFixed(2),
    ].map(escapeCell).join(','));
  }
  return lines.join('\r\n');
}
