# MoneyWise — Pocket Money and Savings Tracker

**IAIB 2026 Project**

MoneyWise is a student-friendly pocket money and savings tracker designed to help students manage their money, understand their spending habits, and achieve savings goals.

## 1. Problem Statement

Students often receive pocket money but may find it difficult to track how much they receive, how much they spend, and how much they save.

MoneyWise addresses this problem through a simple dashboard that records income and expenses, categorises spending, tracks savings goals, and provides useful financial insights.

## 2. Key Features

MoneyWise implements the six mandatory project features:

### F1 — Add Transactions
- Record income and expenses.
- Enter date, category, amount, and an optional note.
- Validate transaction information.
- Prevent invalid or negative amounts.

### F2 — Transaction History
- View previously recorded transactions.
- Display the newest transactions first.
- Save data using browser LocalStorage.
- Retain records after refreshing or reopening the website in the same browser.

### F3 — Edit and Delete Transactions
- Edit existing transactions.
- Delete unwanted transactions.
- Automatically recalculate balances, charts, and savings progress.

### F4 — Search and Filter
- Search transaction records.
- Filter transactions by category and date.

### F5 — Dashboard and Savings Goals
- Display total income.
- Display total expenses.
- Calculate the current balance.
- Visualise category-wise spending.
- Set a savings target and deadline.
- Display savings progress.

### F6 — Smart Alerts
- Show useful financial alerts.
- Calculate the daily savings amount needed to reach a goal.
- Display spending-related insights.

## 3. Additional Features

MoneyWise also includes additional features to make money management more engaging:

- Monthly budget tracking.
- No-spend streak tracking.
- Savings milestones and achievements.
- Rule-based Money Coach.
- CSV transaction export.
- Demo data for testing.

## 4. Example User Scenario

Consider a student named Kabir who wants to save ₹2,000 to buy headphones by 31 January.

Kabir can:
1. Add his pocket money as income.
2. Record expenses such as food, travel, and books.
3. Set ₹2,000 as his savings goal.
4. Select 31 January as the target date.
5. Monitor his progress on the dashboard.
6. Check the daily savings amount suggested by MoneyWise.

This helps Kabir understand his spending and plan his savings.

## 5. Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and responsive design |
| JavaScript | Application functionality |
| LocalStorage | Saving transaction data |
| Chart.js (if included in the project) | Spending visualisation |
| GitHub | Source code hosting |
| GitHub Pages | Website deployment |

## 6. How to Run the Project

### Option A — Open Directly

1. Download or clone this repository.
2. Open the project folder.
3. Open `index.html` in a modern web browser.

### Option B — Run Using Python

If Python is installed, open a terminal inside the project folder and run:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## 7. GitHub Pages Deployment

1. Create a public GitHub repository.
2. Upload `index.html`, `style.css`, `script.js`, and other required project files.
3. Open the repository's **Settings**.
4. Select **Pages**.
5. Choose **Deploy from a branch**.
6. Select the `main` branch and `/ (root)` folder.
7. Save the settings.
8. Open the generated website link.

## 8. Data Storage and Privacy

- MoneyWise uses browser LocalStorage to store transaction information.
- No account or login is required.
- The project does not require a backend server.
- Data is stored locally in the browser and does not automatically synchronise between devices.
- Clearing browser storage may remove saved transaction records.
- Demo information is fictional.

## 9. Testing Checklist

- [ ] Add an income transaction.
- [ ] Add an expense transaction.
- [ ] Check transaction validation.
- [ ] Refresh the page and check saved records.
- [ ] Edit a transaction.
- [ ] Delete a transaction.
- [ ] Search and filter transactions.
- [ ] Check dashboard calculations.
- [ ] Set a savings goal.
- [ ] Check savings progress and alerts.
- [ ] Test the website on a mobile phone.
- [ ] Test the deployed website in an incognito window.

## 10. Project Objectives

MoneyWise aims to:

- Encourage responsible money management.
- Help students understand income and expenses.
- Improve savings habits.
- Make financial tracking simple and accessible.
- Introduce students to basic financial literacy.

## 11. Future Improvements

Possible future additions include:

- More detailed financial reports.
- Improved savings recommendations.
- Additional custom spending categories.
- Optional secure cloud backup.
- More personalisation options.

## 12. Credits and Development Tools

- HTML, CSS and JavaScript for development.
- GitHub for source code management.
- GitHub Pages for hosting.
- ChatGPT for development assistance and problem-solving.

## 13. IAIB 2026 Submission

**Project:** MoneyWise — Pocket Money and Savings Tracker

**Repository:** Add your public GitHub repository link here.

**Live Website:** Add your deployed website link here.

**Demo Video:** Add your presentation video link here.

---

**MoneyWise — Track Smart. Save Better.**

