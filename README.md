# MoneyWise — Pocket Money & Savings Tracker

MoneyWise is a responsive, browser-based finance tracker designed for students to record pocket money, understand expenses, and plan savings goals. The interface uses a Windows 7 Aero-inspired blue glass theme, with a customisable local display profile.

## Features
- **First-time tutorial:** A five-step welcome guide opens on first launch and can be reopened with the “How to use” button.
- **Customisable profile:** Set a display name and matching initial avatar in Settings; the name is stored locally.
- **Windows 7 Aero-inspired design:** Glossy blue gradients, glass-like panels, classic-style controls and responsive layout.

### Six mandatory features
- **F1 Add an entry:** Record income and expenses with required-field, amount and date validation.
- **F2 Saved history:** Transactions are saved in browser LocalStorage and shown newest first.
- **F3 Edit and delete:** Correct or remove a transaction; dashboard figures recalculate immediately.
- **F4 Filter and search:** Search notes/categories and filter by category and date range.
- **F5 Goal and dashboard:** Income, expenses, balance, category chart, goal deadline and progress bar.
- **F6 Smart alerts:** Daily savings pace and category spending share update from recorded entries.

### Five bonus features
- **B1 Monthly budget:** Set a monthly spending limit and see remaining/over-budget status.
- **B2 No-spend streak:** Count consecutive calendar days without a recorded expense.
- **B3 Savings milestones:** Unlock visual badges for balance and goal progress.
- **B4 Money Coach:** Personalised, transparent suggestions based on the user's balance, spending categories, savings goal and deadline. It suggests practical next steps such as a category limit and a daily savings pace; it is rule-based rather than a generative AI service.
- **B5 CSV reports:** Export transactions to a spreadsheet-friendly CSV file.

## Run locally

1. Download or clone this repository.
2. Open a terminal in the project folder.
3. Run `python3 -m http.server 8000`.
4. Visit `http://localhost:8000` in a browser.

You can also open `index.html` directly, but using a local server is recommended.

## Demonstration scenario

The Settings page loads a fictional student profile named **Kabir**. The sample includes pocket money, a gift, and expenses such as snacks, travel, books and entertainment. Kabir's goal is to save **₹2,000 for headphones by 31 January 2027**. MoneyWise calculates his current balance, category spending shares, remaining goal amount and suggested daily savings pace from those sample records. Loading the sample replaces the current transactions, goal, budget and display name in this browser; it does not affect other browsers or devices.

## Data and privacy

- No login or backend server is required.
- Transactions, goal, budget and display profile name are stored in this browser's LocalStorage.
- Data is local to the browser/device. It does not automatically sync between devices.
- Do not enter real sensitive financial or personal information for the project demonstration.
- The Settings page includes fictional demo data and a clear-data option.

## Technologies and tools

- HTML5
- CSS3
- Vanilla JavaScript (no external JavaScript libraries)
- Browser LocalStorage
- SVG-like CSS conic-gradient for the category chart
- Git and GitHub (for version control and repository hosting)
- GitHub Pages (for static hosting)
- AI assistance: OpenAI ChatGPT (GPT-6) for planning, code generation and troubleshooting, if used in the submitted build.

If additional tools, libraries, app builders or AI systems are used, list them here and in the submission form.

## Screenshots

Add screenshots of the running application to `assets/screenshots/` and embed them here, for example:

`![MoneyWise dashboard](assets/screenshots/dashboard.png)`

## Important calculation notes

- Current balance = total income minus total expenses.
- Savings progress uses a non-negative current balance as an estimate of available savings; it is not a separate bank account.
- Daily savings required = remaining goal amount divided by days remaining.
- Category share = category expense total divided by all recorded expenses.
- The no-spend streak counts backwards from today and treats a date with no expense record as a no-spend day.
- “This month” means the current calendar month.

## Project limitations

LocalStorage can be cleared by browser settings and is not a cloud backup. The Money Coach is a simple rule-based helper, not a generative AI financial adviser. This application is an educational project, not a banking service.

## MoneyWise Intelligence (hybrid Money Coach)

The Insights page now includes an interactive Money Coach:

- **Offline mode:** analyses the transactions already saved in this browser and answers common questions about balance, spending categories, savings pace, budget and simple spending estimates. It works without an internet connection and uses transparent calculations/rules rather than claiming to be a generative AI model.
- **Optional cloud mode:** in `Insights → Ask your Money Coach → Cloud AI settings`, enter an OpenAI-compatible API base URL (normally ending in `/v1`), the model name and an API key, then enable cloud AI. The key is held in page memory only and is not written to LocalStorage. It is cleared when the page is refreshed or closed.
- Cloud requests send only a compact summary of totals, category aggregates, goal and budget plus the student's question. Transaction notes and the complete transaction list are not sent.
- A provider must allow browser requests from this app (CORS). If the provider blocks browser requests, use offline mode or set up a private server-side proxy. Never publish a real API key in a public static website or repository; a server-side proxy is the safer approach for a public deployment.
- If cloud mode is unavailable or fails, the assistant falls back to the offline answer.

The assistant is an educational budgeting aid, not a bank, investment tool or professional financial adviser. Goal progress continues to use the recorded balance (income minus expenses) as an estimate; it is not a separate savings account.

## Change the display currency

Open **Settings → Currency** and choose INR, USD, EUR, GBP, CAD, AUD, SGD, AED or JPY. The preference is saved separately in this browser, so changing it does not erase your transactions, profile, budget or savings goal. Dashboard totals, transaction amounts, savings goals, budget figures, Money Coach summaries and CSV column labels use the selected currency.

**Important:** This is a display-currency setting, not an exchange-rate converter. Existing numeric amounts are relabelled in the selected currency; MoneyWise does not convert them using live exchange rates. If your records are in Indian rupees, leave INR selected. Choose another currency when your recorded amounts are actually in that currency.

### Aero blue wallpaper
The interface includes a bundled Windows Aero-inspired blue wallpaper with a slow screensaver-style effect: tiny floating particles drift over the wallpaper, while separate blue glow fields move gently in the background. The particle cycle takes about 96 seconds and the ambient glow cycle about 110 seconds, keeping movement calm rather than distracting. The image is stored locally at `assets/backgrounds/aero-blue-wallpaper.png`, so it works without an internet connection. The animation respects the device's reduced-motion preference and is toned down on smaller screens.
