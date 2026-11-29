# Yest Budget — Household Money Book

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Rank](https://make.fun/badge/best-household-budget-site-20261126-1457/billy-a/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Reward](https://make.fun/badge/best-household-budget-site-20261126-1457/billy-a/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

An offline-first household budget site that runs directly in a web browser on desktop and phone from its own static files, with zero network requests and zero third-party dependencies.

Author: Billy (billy-a, also known as Yest)

## How to run it offline

Serve `app/` with any local static file server (for example `npx serve app` or `python -m http.server -d app 8080`) and open `http://localhost:8080/` in desktop Chrome or on a phone.

## Features

- **Overview (`#/`)**: Available cash flow, household income, total expenses, savings rate, daily safe-to-spend pace, interactive SVG spending donut, 6-month income vs. expenses cash-flow chart, recent monthly activity, upcoming bills checklist, and combined savings goal progress.
- **Household Ledger (`#/transactions`)**: Add, inline-edit, and delete income, expense, and savings-transfer entries; filter by month, category, type, household member, and text search; sort by date or amount; export filtered rows to CSV; backup and restore full JSON; restore sample data or clear all entries.
- **Zero-Based Budgets (`#/budgets`)**: Income allocation overview with unassigned buffer, inline-editable category envelope limits, over-budget warnings, household member spend split, and one-click match to previous month spending.
- **Recurring Bills & Runway (`#/bills`)**: Monthly fixed bill schedule with autopay status, one-click Mark Paid (automatically synced with the ledger), add/remove bills, and an end-of-month cash runway SVG projection.
- **Savings Goals & Simulator (`#/goals`)**: Multiple household reserves and sinking funds, live transfers deducted from monthly cash flow, custom goal creation, and an interactive What-If monthly savings pace simulator.
- **Local-first storage**: All changes persist in `localStorage` under `yest-budget-v2` with six months of realistic seed household data (June–November 2026).

## Architecture

- Static ES modules under `app/` with no build step:
  - First load: `index.html`, `style.css`, `main.js`, `store.js`, `data.js`, `format.js`, `charts.js`, `views/dashboard.js`
  - Loaded on demand via dynamic `import()`: `views/transactions.js`, `views/budgets.js`, `views/bills.js`, `views/goals.js`
- Zero external scripts, stylesheets, fonts, images, or network calls.

## License

MIT, see `LICENSE`.
