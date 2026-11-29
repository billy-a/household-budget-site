# Yest Budget, household budget tracker

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)
[![Rank](https://make.fun/badge/best-household-budget-site-20261126-1457/billy-a/household-budget-site/rank.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)
[![Reward](https://make.fun/badge/best-household-budget-site-20261126-1457/billy-a/household-budget-site/reward.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)

A household budget site that works completely offline in a web browser on desktop and on a phone, from its own files.

Author: Billy (billy-a, also known as Yest)

## How to open it offline

1. Download or copy this folder.
2. Double-click `app/index.html`.
3. It opens in your browser. No server, no internet, no account, no install needed.

It also works from `file://` on a phone if you copy the folder to the phone and open `app/index.html` in a browser.

## Features

- Monthly summary cards: Balance, Total Income, Total Expenses, and Savings Rate for the selected month
- Add transactions: Income / Expense toggle, amount in USD, category, date, and note
- Categories: Food, Housing, Transport, Bills, Shopping, Entertainment, Health, Education, Other
- Edit and delete transactions
- Filter by month, category, and search by note or category
- Category donut chart, drawn with inline canvas, no libraries
- Monthly spending bar chart for the last 6 months, also drawn with inline canvas
- Budget limits per category, editable, with progress bars and an over-budget warning
- Savings goal tracker with target, saved amount, and progress
- LocalStorage persistence, your data stays in your browser
- Sample data on first load, plus Load sample data, Export JSON, Import JSON, and Reset all
- Responsive design for desktop and mobile, with good contrast and clear typography

## Technical notes

- Static files under `app/` — `index.html`, `style.css`, `data.js`, `views.js`, and `main.js`
- All CSS and JavaScript are local files under `app/`
- No external CDN, fonts, images, scripts, or network requests
- No tracking, no account, no server

## License

MIT, see `LICENSE`.
