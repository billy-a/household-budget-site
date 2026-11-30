// Pure SVG chart renderers — crisp at every zoom level, accessible, zero dependencies.
// Every color resolves through semantic CSS custom properties in tokens.css so charts
// adapt seamlessly to both Light and Dark themes.

import { categoryColor } from './data.js';
import { esc, money, moneyWhole, monthShortName } from './format.js';

export function renderDonutChart(spentMap) {
  const entries = Object.entries(spentMap)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]);

  const total = entries.reduce((sum, [, v]) => sum + v, 0);
  if (total <= 0) {
    return `<div class="empty-chart">
      <span>No expenses logged for this month yet.</span>
      <button class="btn-ghost btn-sm" type="button" data-open-record="expense">Record first expense</button>
    </div>`;
  }

  const radius = 72;
  const stroke = 22;
  const cx = 96;
  const cy = 96;
  const circumference = 2 * Math.PI * radius;
  const gap = entries.length > 1 ? 2.4 : 0;

  let offset = 0;
  const segments = entries.map(([cat, value]) => {
    const share = value / total;
    const len = Math.max(1, share * circumference - gap);
    const dashArray = `${len.toFixed(2)} ${(circumference - len).toFixed(2)}`;
    const dashOffset = (-offset).toFixed(2);
    offset += share * circumference;
    const color = categoryColor(cat);
    const pctText = Math.round(share * 100);
    return `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-dasharray="${dashArray}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 ${cx} ${cy})"><title>${esc(cat)}: ${money(value)} (${pctText}%)</title></circle>`;
  }).join('');

  const topSix = entries.slice(0, 6);
  const restTotal = entries.slice(6).reduce((s, [, v]) => s + v, 0);
  const legendItems = topSix.map(([cat, value]) => {
    const share = Math.round((value / total) * 100);
    return `<li class="legend-item">
      <span class="legend-dot" style="background:${categoryColor(cat)}"></span>
      <span class="legend-name">${esc(cat)}</span>
      <span class="legend-pct">${share}%</span>
      <span class="legend-val tabular">${moneyWhole(value)}</span>
    </li>`;
  });
  if (restTotal > 0) {
    legendItems.push(`<li class="legend-item">
      <span class="legend-dot" style="background:var(--cat-other)"></span>
      <span class="legend-name">Other (${entries.length - 6})</span>
      <span class="legend-pct">${Math.round((restTotal / total) * 100)}%</span>
      <span class="legend-val tabular">${moneyWhole(restTotal)}</span>
    </li>`);
  }

  return `<div class="donut-layout">
    <svg class="donut-svg" viewBox="0 0 192 192" role="img" aria-label="Monthly spending by category totaling ${money(total)}">
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="var(--chart-track)" stroke-width="${stroke}"/>
      ${segments}
      <text x="${cx}" y="${cy - 8}" text-anchor="middle" class="donut-kicker">SPENT</text>
      <text x="${cx}" y="${cy + 15}" text-anchor="middle" class="donut-total">${moneyWhole(total)}</text>
      <text x="${cx}" y="${cy + 32}" text-anchor="middle" class="donut-sub">${entries.length} categories</text>
    </svg>
    <ul class="donut-legend">${legendItems.join('')}</ul>
  </div>`;
}

export function renderCashFlowChart(trend) {
  const hasAny = trend.some((m) => m.income > 0 || m.expenses > 0);
  if (!hasAny) {
    return `<div class="empty-chart">
      <span>No 6-month cash flow history yet.</span>
      <button class="btn-ghost btn-sm" type="button" data-open-record="income">Record income or expense</button>
    </div>`;
  }

  const maxVal = Math.max(
    1000,
    ...trend.map((m) => Math.max(m.income, m.expenses)),
  );
  const ceilMax = Math.ceil(maxVal / 1000) * 1000;
  const width = 460;
  const height = 200;
  const padLeft = 44;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const y = padTop + plotH * (1 - t);
    const val = ceilMax * t;
    const label = val === 0 ? '$0' : `$${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`;
    return `<line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" stroke="${t === 0 ? 'var(--chart-axis)' : 'var(--chart-grid)'}" stroke-dasharray="${t === 0 ? '' : '3 3'}"/>
      <text x="${padLeft - 7}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="axis-label">${label}</text>`;
  }).join('');

  const slotW = plotW / trend.length;
  const barW = Math.min(20, slotW * 0.28);
  const gap = 4;

  const bars = trend.map((m, idx) => {
    const cx = padLeft + slotW * (idx + 0.5);
    const incH = (m.income / ceilMax) * plotH;
    const expH = (m.expenses / ceilMax) * plotH;
    const incY = padTop + plotH - incH;
    const expY = padTop + plotH - expH;
    const isLatest = idx === trend.length - 1;
    const incFill = isLatest ? 'var(--chart-income)' : 'var(--chart-income-muted)';
    const expFill = isLatest ? 'var(--chart-expense)' : 'var(--chart-expense-muted)';

    return `<g>
      <rect x="${(cx - barW - gap / 2).toFixed(1)}" y="${incY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, incH).toFixed(1)}" rx="3" fill="${incFill}">
        <title>${monthShortName(m.ym)} Income: ${money(m.income)}</title>
      </rect>
      <rect x="${(cx + gap / 2).toFixed(1)}" y="${expY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, expH).toFixed(1)}" rx="3" fill="${expFill}">
        <title>${monthShortName(m.ym)} Expenses: ${money(m.expenses)} · Net: ${money(m.net, { signed: true })}</title>
      </rect>
      <text x="${cx.toFixed(1)}" y="${height - 13}" text-anchor="middle" class="axis-month ${isLatest ? 'is-latest' : ''}">${monthShortName(m.ym)}</text>
      <text x="${cx.toFixed(1)}" y="${(Math.min(incY, expY) - 5).toFixed(1)}" text-anchor="middle" class="bar-net ${m.net >= 0 ? 'pos' : 'neg'}">${m.net >= 0 ? '+' : '−'}${money(Math.abs(m.net), { compact: true })}</text>
    </g>`;
  }).join('');

  return `<div class="cashflow-wrap">
    <div class="chart-key">
      <span><i class="key-swatch" style="background:var(--chart-income)"></i>Income</span>
      <span><i class="key-swatch" style="background:var(--chart-expense)"></i>Expenses</span>
      <span class="chart-key-note">Labels show monthly net</span>
    </div>
    <svg class="cashflow-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Six-month income versus expenses chart">
      ${gridLines}
      ${bars}
    </svg>
  </div>`;
}

export function renderRunwayChart(startingCash, bills, currentDay, totalDays) {
  const points = [];
  let running = startingCash;
  const startDay = Math.min(currentDay, totalDays);
  const unpaidByDay = new Map();
  for (const b of bills) {
    if (!b.paid && b.dueDay >= startDay) {
      unpaidByDay.set(b.dueDay, (unpaidByDay.get(b.dueDay) || 0) + b.amount);
    }
  }

  for (let d = startDay; d <= totalDays; d++) {
    if (unpaidByDay.has(d)) running -= unpaidByDay.get(d);
    points.push({ day: d, balance: running, hit: unpaidByDay.has(d) });
  }
  if (points.length === 1) {
    points.push({ day: totalDays, balance: running, hit: false });
  }

  const values = points.map((p) => p.balance);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(500, ...values) * 1.08;
  const span = Math.max(1, maxVal - minVal);

  const w = 520;
  const h = 152;
  const padL = 54;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const coords = points.map((p, i) => {
    const x = padL + (i / Math.max(1, points.length - 1)) * plotW;
    const y = padT + plotH - ((p.balance - minVal) / span) * plotH;
    return { ...p, x, y };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const dots = coords.filter((c) => c.hit || c === coords[0] || c === coords[coords.length - 1]).map((c) =>
    `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${c.hit ? 4.5 : 3.5}" fill="${c.hit ? 'var(--chart-expense)' : 'var(--chart-income)'}" stroke="var(--chart-dot-stroke)" stroke-width="1.5">
      <title>Day ${c.day}: ${money(c.balance)}</title>
    </circle>`
  ).join('');

  const yTop = padT;
  const yMid = padT + plotH / 2;
  const yBot = padT + plotH;

  return `<svg class="runway-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Projected end-of-month cash runway after unpaid bills">
    <line x1="${padL}" y1="${yTop}" x2="${w - padR}" y2="${yTop}" stroke="var(--chart-grid)" stroke-dasharray="3 3"/>
    <line x1="${padL}" y1="${yMid}" x2="${w - padR}" y2="${yMid}" stroke="var(--chart-grid)" stroke-dasharray="3 3"/>
    <line x1="${padL}" y1="${yBot}" x2="${w - padR}" y2="${yBot}" stroke="var(--chart-axis)"/>
    <text x="${padL - 8}" y="${yTop + 4}" text-anchor="end" class="axis-label">${moneyWhole(maxVal)}</text>
    <text x="${padL - 8}" y="${yMid + 4}" text-anchor="end" class="axis-label">${moneyWhole((maxVal + minVal) / 2)}</text>
    <text x="${padL - 8}" y="${yBot + 4}" text-anchor="end" class="axis-label">${moneyWhole(minVal)}</text>
    <path d="${areaPath}" fill="var(--chart-runway-fill)"/>
    <path d="${linePath}" fill="none" stroke="var(--chart-income)" stroke-width="2.25" stroke-linejoin="round"/>
    ${dots}
    <text x="${coords[0].x.toFixed(1)}" y="${h - 8}" text-anchor="start" class="axis-month">Day ${coords[0].day}</text>
    <text x="${coords[coords.length - 1].x.toFixed(1)}" y="${h - 8}" text-anchor="end" class="axis-month">Day ${coords[coords.length - 1].day} (${moneyWhole(running)})</text>
  </svg>`;
}
