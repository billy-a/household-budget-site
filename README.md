# Yest Budget, household budget tracker

A household budget site that works completely offline in a web browser on desktop and on a phone, from its own files.

Author: Billy (billy-a, also known as Yest)
Make.fun name: Yest
Solana wallet (for claiming, if this entry wins): 2HoT8ESupXWZ7puwQpnFuJRAZnYFazE3d4NNWavQGNH9

## How to open it offline

1. Download or copy this folder.
2. Double-click `index.html`.
3. It opens in your browser. No server, no internet, no account, no install needed.

It also works from `file://` on a phone if you copy the file to the phone and open it in a browser.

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

- One single self-contained `index.html` file
- All CSS and JavaScript are inline
- No external CDN, fonts, images, scripts, or network requests
- No tracking, no account, no server

## License

MIT, see `LICENSE`.
