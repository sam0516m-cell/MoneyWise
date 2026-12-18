(() => {
  "use strict";

  const STORAGE_KEY = "moneywise_iaib_2026_v1";

  const CATEGORIES = {
    income: ["Pocket money", "Gift", "Allowance", "Other income"],
    expense: [
      "Food & snacks",
      "Travel",
      "Books & stationery",
      "Entertainment",
      "Shopping",
      "Other expense"
    ]
  };

  const COLORS = [
    "#2d8052",
    "#79b88a",
    "#e4ae54",
    "#6c91bd",
    "#b47caa",
    "#dc8277",
    "#8c9b91"
  ];

  const $ = id => document.getElementById(id);

  const todayISO = () => {
    const d = new Date();

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const parseDate = value => {
    const [y, m, d] = String(value).split("-").map(Number);
    return new Date(y, m - 1, d);
  };

  const dayDiff = (a, b) => {
    return Math.round((parseDate(b) - parseDate(a)) / 86400000);
  };

  const money = n => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format(Number(n) || 0);
  };

  const safeText = value => {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  };

  const validISODate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
      return false;
    }

    const [year, month, day] = value.split("-").map(Number);
    const d = new Date(year, month - 1, day);

    return !Number.isNaN(d.getTime()) &&
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day;
  };

  /* =====================================
     APPLICATION DATA
  ===================================== */

  const defaultState = () => ({
    transactions: [],
    goal: {
      name: "Headphones",
      target: 2000,
      date: ""
    },
    budget: 0
  });

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (!raw) {
        return defaultState();
      }

      const data = JSON.parse(raw);

      return {
        transactions: Array.isArray(data.transactions)
          ? data.transactions.filter(t =>
              t &&
              typeof t.id === "string" &&
              ["income", "expense"].includes(t.type) &&
              Number.isFinite(Number(t.amount)) &&
              Number(t.amount) > 0 &&
              validISODate(t.date)
            )
          : [],

        goal: data.goal && typeof data.goal === "object"
          ? data.goal
          : defaultState().goal,

        budget: Number(data.budget) || 0
      };

    } catch (error) {
      console.error("Could not load MoneyWise data:", error);
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save MoneyWise data:", error);
      showToast("Unable to save. Check your browser storage.");
    }
  }

  function totals() {
    const income = state.transactions
      .filter(t => t.type === "income")
      .reduce((s, t) => s + Number(t.amount), 0);

    const expense = state.transactions
      .filter(t => t.type === "expense")
      .reduce((s, t) => s + Number(t.amount), 0);

    return {
      income,
      expense,
      balance: income - expense
    };
  }

  function sortedTransactions() {
    return [...state.transactions].sort((a, b) =>
      b.date.localeCompare(a.date) ||
      (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)
    );
  }

  /* =====================================
     NOTIFICATIONS
  ===================================== */

  function showToast(message) {
    const el = $("toast");

    el.textContent = message;
    el.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
      el.classList.remove("show");
    }, 2600);
  }

  /* =====================================
     MOBILE NAVIGATION
  ===================================== */

  const sidebar = $("sidebar");
  const menuToggle = $("menuToggle");
  const sidebarBackdrop = $("sidebarBackdrop");

  function setMobileMenu(open) {
    if (!sidebar || !menuToggle || !sidebarBackdrop) return;

    sidebar.classList.toggle("open", open);
    sidebarBackdrop.classList.toggle("show", open);

    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute(
      "aria-label",
      open ? "Close navigation menu" : "Open navigation menu"
    );

    menuToggle.textContent = open ? "×" : "☰";

    document.body.classList.toggle("menu-open", open);
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = sidebar.classList.contains("open");
    setMobileMenu(!isOpen);
  });

  sidebarBackdrop.addEventListener("click", () => {
    setMobileMenu(false);
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      setMobileMenu(false);

      if ($("transactionDialog").open) {
        closeDialog();
      }
    }
  });

  sidebar.querySelectorAll("[data-nav]").forEach(link => {
    link.addEventListener("click", () => {
      setMobileMenu(false);
    });
  });

  /* =====================================
     PAGE NAVIGATION
  ===================================== */

  function setActivePage(page) {
    document.querySelectorAll(".page-section").forEach(section => {
      section.classList.toggle("active", section.id === page);
    });

    document.querySelectorAll("[data-nav]").forEach(link => {
      link.classList.toggle("active", link.dataset.nav === page);
    });

    const link = document.querySelector(`[data-nav="${page}"]`);

    $("pageTitle").textContent = link
      ? link.textContent.trim().replace(/^[^\w]+/, "")
      : "Overview";
  }

  function navigate() {
    const page = location.hash.replace("#", "") || "overview";

    const valid = [
      "overview",
      "transactions",
      "savings",
      "budget",
      "insights",
      "reports",
      "settings"
    ];

    setActivePage(valid.includes(page) ? page : "overview");
    setMobileMenu(false);
  }

  /* =====================================
     TRANSACTION DIALOG
  ===================================== */

  function openDialog(transaction = null) {
    $("transactionForm").reset();
    $("formError").textContent = "";

    $("entryId").value = transaction?.id || "";

    $("dialogTitle").textContent = transaction
      ? "Edit transaction"
      : "Add transaction";

    $("entryDate").value = transaction?.date || todayISO();

    document.querySelector(
      `input[name="entryType"][value="${transaction?.type || "income"}"]`
    ).checked = true;

    populateEntryCategories(
      transaction?.type || "income",
      transaction?.category
    );

    $("entryAmount").value = transaction?.amount ?? "";
    $("entryNote").value = transaction?.note || "";

    $("transactionDialog").showModal();
  }

  function closeDialog() {
    if ($("transactionDialog").open) {
      $("transactionDialog").close();
    }
  }

  function populateEntryCategories(type, selected) {
    const select = $("entryCategory");

    select.innerHTML = CATEGORIES[type]
      .map(c => `<option value="${safeText(c)}">${safeText(c)}</option>`)
      .join("");

    if (selected && CATEGORIES[type].includes(selected)) {
      select.value = selected;
    }
  }

  document.querySelectorAll('input[name="entryType"]').forEach(radio => {
    radio.addEventListener("change", event => {
      populateEntryCategories(event.target.value);
    });
  });

  /* =====================================
     SAVE TRANSACTION
  ===================================== */

  function saveTransaction(event) {
    event.preventDefault();

    const id = $("entryId").value;

    const type = document.querySelector(
      'input[name="entryType"]:checked'
    ).value;

    const date = $("entryDate").value;
    const category = $("entryCategory").value;
    const amount = Number($("entryAmount").value);
    const note = $("entryNote").value.trim();

    if (!validISODate(date)) {
      $("formError").textContent = "Please enter a real calendar date.";
      return;
    }

    if (date > todayISO()) {
      $("formError").textContent = "A transaction date cannot be in the future.";
      return;
    }

    if (!CATEGORIES[type].includes(category)) {
      $("formError").textContent = "Please choose a valid category.";
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      $("formError").textContent = "Enter an amount greater than ₹0.";
      return;
    }

    if (amount > 100000000) {
      $("formError").textContent = "Please enter a smaller, realistic amount.";
      return;
    }

    const previous = id
      ? state.transactions.find(t => t.id === id)
      : null;

    const record = {
      id: id || (
        crypto.randomUUID
          ? crypto.randomUUID()
          : String(Date.now()) + Math.random()
      ),

      createdAt: previous?.createdAt || Date.now(),
      date,
      type,
      category,
      amount: Math.round(amount * 100) / 100,
      note
    };

    if (id) {
      state.transactions = state.transactions.map(t =>
        t.id === id ? record : t
      );

      showToast("Transaction updated.");

    } else {
      state.transactions.push(record);
      showToast("Transaction saved.");
    }

    saveState();
    closeDialog();
    renderAll();
  }

  /* =====================================
     DELETE TRANSACTION
  ===================================== */

  function deleteTransaction(id) {
    if (!confirm("Delete this transaction? This cannot be undone.")) {
      return;
    }

    state.transactions = state.transactions.filter(t => t.id !== id);

    saveState();
    renderAll();

    showToast("Transaction deleted.");
  }

  /* =====================================
     DASHBOARD TOTALS
  ===================================== */

  function renderStats() {
    const t = totals();

    $("totalIncome").textContent = money(t.income);
    $("totalExpense").textContent = money(t.expense);
    $("balance").textContent = money(t.balance);

    $("reportCount").textContent = state.transactions.length;
    $("reportIncome").textContent = money(t.income);
    $("reportExpense").textContent = money(t.expense);
    $("reportBalance").textContent = money(t.balance);
  }

  /* =====================================
     CATEGORY CHART
  ===================================== */

  function renderChart() {
    const expenses = state.transactions.filter(
      t => t.type === "expense"
    );

    const sums = {};

    expenses.forEach(t => {
      sums[t.category] = (sums[t.category] || 0) + Number(t.amount);
    });

    const entries = Object.entries(sums)
      .sort((a, b) => b[1] - a[1]);

    const total = expenses.reduce(
      (s, t) => s + Number(t.amount),
      0
    );

    $("donutTotal").textContent = money(total);

    if (!total) {
      $("categoryDonut").style.background =
        "conic-gradient(#e5eee8 0 100%)";

      $("categoryLegend").innerHTML =
        '<p class="empty-note">Add expenses to see your chart.</p>';

      return;
    }

    let start = 0;

    const segments = entries.map(([name, value], i) => {
      const end = start + value / total * 100;

      const part =
        `${COLORS[i % COLORS.length]} ${start}% ${end}%`;

      start = end;

      return part;
    });

    $("categoryDonut").style.background =
      `conic-gradient(${segments.join(",")})`;

    $("categoryLegend").innerHTML = entries.map(([name, value], i) => `
      <div class="legend-item">
        <span class="legend-dot"
          style="background:${COLORS[i % COLORS.length]}"></span>
        <span>${safeText(name)}</span>
        <strong>${Math.round(value / total * 100)}%</strong>
      </div>
    `).join("");
  }

  /* =====================================
     RECENT TRANSACTIONS
  ===================================== */

  function renderTransactionItem(t) {
    return `
      <div class="transaction-item">
        <span class="transaction-symbol ${t.type}">
          ${t.type === "income" ? "↗" : "↘"}
        </span>

        <div class="transaction-info">
          <strong>${safeText(t.note || t.category)}</strong>
          <small>${safeText(t.category)} · ${safeText(t.date)}</small>
        </div>

        <strong class="transaction-amount ${
          t.type === "income" ? "positive" : "negative"
        }">
          ${t.type === "income" ? "+" : "−"}${money(t.amount)}
        </strong>
      </div>
    `;
  }

  function renderRecent() {
    const list = sortedTransactions().slice(0, 5);

    $("recentTransactions").innerHTML = list.length
      ? list.map(renderTransactionItem).join("")
      : '<p class="empty-note">No transactions yet. Add your first entry.</p>';
  }

  /* =====================================
     SEARCH AND FILTER
  ===================================== */

  function renderFilters() {
    const select = $("categoryFilter");
    const old = select.value;

    const categories = [
      ...new Set(Object.values(CATEGORIES).flat())
    ];

    select.innerHTML =
      '<option value="">All categories</option>' +
      categories.map(c =>
        `<option value="${safeText(c)}">${safeText(c)}</option>`
      ).join("");

    select.value = old;
  }

  function renderTable() {
    const q = $("searchInput").value.trim().toLowerCase();
    const cat = $("categoryFilter").value;
    const from = $("fromDate").value;
    const to = $("toDate").value;

    const rows = sortedTransactions().filter(t =>
      (!q || `${t.note} ${t.category} ${t.type}`.toLowerCase().includes(q)) &&
      (!cat || t.category === cat) &&
      (!from || t.date >= from) &&
      (!to || t.date <= to)
    );

    $("transactionRows").innerHTML = rows.length
      ? rows.map(t => `
        <tr>
          <td>${safeText(t.date)}</td>

          <td>
            <strong>${safeText(t.note || "—")}</strong>
          </td>

          <td>${safeText(t.category)}</td>

          <td>
            <span class="type-pill ${t.type}">
              ${t.type === "income" ? "Received" : "Spent"}
            </span>
          </td>

          <td class="align-right ${
            t.type === "income" ? "positive" : "negative"
          }">
            <strong>
              ${t.type === "income" ? "+" : "−"}${money(t.amount)}
            </strong>
          </td>

          <td>
            <div class="row-actions">
              <button class="tiny-btn" data-edit="${safeText(t.id)}">
                Edit
              </button>

              <button class="tiny-btn delete" data-delete="${safeText(t.id)}">
                Delete
              </button>
            </div>
          </td>
        </tr>
      `).join("")
      : `
        <tr>
          <td colspan="6" class="empty-cell">
            No matching transactions. Try changing your search or filters.
          </td>
        </tr>
      `;

    $("transactionCount").textContent =
      `${rows.length} of ${state.transactions.length} entries`;
  }

  /* =====================================
     SAVINGS GOALS
  ===================================== */

  function goalProgress() {
    const goal = state.goal || defaultState().goal;
    const t = totals();

    const target = Number(goal.target) || 0;

    const remaining = Math.max(
      0,
      target - Math.max(0, t.balance)
    );

    const percent = target > 0
      ? Math.min(100, Math.max(0, t.balance) / target * 100)
      : 0;

    const days = goal.date && validISODate(goal.date)
      ? dayDiff(todayISO(), goal.date)
      : null;

    const daily = days !== null && days > 0
      ? remaining / days
      : null;

    return {
      goal,
      target,
      saved: Math.max(0, t.balance),
      remaining,
      percent,
      days,
      daily
    };
  }

  function renderGoal() {
    const g = goalProgress();
    const p = Math.round(g.percent);

    $("overviewGoalName").textContent =
      g.goal.name || "My savings goal";

    $("overviewGoalSaved").textContent = money(g.saved);
    $("overviewGoalTarget").textContent = `of ${money(g.target)}`;

    $("overviewGoalBar").style.width = p + "%";
    $("overviewGoalPercent").textContent = p + "% complete";

    $("overviewGoalDate").textContent =
      g.goal.date ? `By ${g.goal.date}` : "No deadline";

    $("overviewGoalTip").textContent = g.target
      ? (
          g.remaining === 0
            ? "Goal reached! Great work."
            : g.days === null
              ? "Add a target date to calculate your daily savings pace."
              : g.days < 0
                ? "Your target date has passed. Update it to make a new plan."
                : g.days === 0
                  ? `Your goal is due today. You still need ${money(g.remaining)}.`
                  : `Save ${money(g.daily)} a day to reach your goal in ${g.days} days.`
        )
      : "Set a target and date to create your savings plan.";

    $("goalName").value = g.goal.name || "";
    $("goalTarget").value = g.target || "";
    $("goalDate").value = g.goal.date || "";

    $("goalDetailName").textContent =
      g.goal.name || "My savings goal";

    $("goalDetailPercent").textContent = p + "%";
    $("goalDetailBar").style.width = p + "%";

    $("goalDetailSaved").textContent = money(g.saved);
    $("goalDetailTarget").textContent = `of ${money(g.target)}`;
    $("goalRemaining").textContent = money(g.remaining);

    $("goalDays").textContent =
      g.days === null ? "—" :
      g.days < 0 ? "Passed" :
      String(g.days);

    $("dailyNeeded").textContent =
      g.daily === null
        ? (g.remaining === 0 ? "Achieved" : "—")
        : money(g.daily);

    $("goalStatus").textContent =
      g.remaining === 0
        ? "Your current balance meets this goal."
        : g.days !== null && g.days < 0
          ? "The deadline has passed. Choose a future date to recalculate."
          : "Savings progress uses your current balance (income minus expenses) as an estimate. It is not a separate bank account.";

    renderMilestones(g);
  }

  function renderMilestones(g) {
    const milestones = [
      {
        name: "First ₹500",
        desc: "Reach ₹500 balance",
        ok: g.saved >= 500,
        icon: "🌱"
      },
      {
        name: "Quarter way",
        desc: "Reach 25% of goal",
        ok: g.percent >= 25,
        icon: "🌿"
      },
      {
        name: "Halfway there",
        desc: "Reach 50% of goal",
        ok: g.percent >= 50,
        icon: "⭐"
      },
      {
        name: "Goal achieved",
        desc: "Reach 100% of goal",
        ok: g.target > 0 && g.percent >= 100,
        icon: "🏆"
      }
    ];

    $("milestones").innerHTML = milestones.map(m => `
      <div class="milestone ${m.ok ? "" : "locked"}">
        <div class="medal">${m.icon}</div>
        <strong>${m.name}</strong>
        <small>${m.ok ? "Unlocked" : m.desc}</small>
      </div>
    `).join("");
  }

  /* =====================================
     MONTHLY BUDGET
  ===================================== */

  function monthExpenses() {
    const now = todayISO();
    const month = now.slice(0, 7);

    return state.transactions
      .filter(t =>
        t.type === "expense" &&
        t.date.slice(0, 7) === month
      )
      .reduce((s, t) => s + Number(t.amount), 0);
  }

  function renderBudget() {
    const spent = monthExpenses();
    const budget = Number(state.budget) || 0;

    const left = budget - spent;
    const percent = budget > 0 ? spent / budget * 100 : 0;

    $("budgetAmount").value = budget || "";

    $("budgetMonth").textContent =
      new Date().toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
      });

    $("budgetSpent").textContent = money(spent);
    $("budgetBar").style.width = Math.min(100, percent) + "%";

    $("budgetUsed").textContent = budget
      ? `${Math.round(percent)}% of budget used`
      : "No budget set";

    $("budgetLeft").textContent = budget
      ? (
          left >= 0
            ? `${money(left)} left`
            : `${money(Math.abs(left))} over`
        )
      : "—";

    $("budgetMessage").textContent = !budget
      ? "Set a monthly budget to track your spending."
      : left < 0
        ? "You've passed your monthly limit. Review optional spending before making more purchases."
        : percent >= 80
          ? "You're getting close to your monthly limit. Keep an eye on the remaining amount."
          : "You're within your monthly budget. Keep recording expenses to stay on track.";
  }

  /* =====================================
     SPENDING INSIGHTS
  ===================================== */

  function spendingShare() {
    const expenses = state.transactions.filter(
      t => t.type === "expense"
    );

    const total = expenses.reduce(
      (s, t) => s + Number(t.amount),
      0
    );

    const by = {};

    expenses.forEach(t => {
      by[t.category] = (by[t.category] || 0) + Number(t.amount);
    });

    return { total, by };
  }

  /* =====================================
     NO-SPEND STREAK
  ===================================== */

  function dailyStreak() {
    if (!state.transactions.length) {
      return 0;
    }

    const expenseDates = new Set(
      state.transactions
        .filter(t => t.type === "expense")
        .map(t => t.date)
    );

    let count = 0;
    const d = new Date();

    d.setHours(0, 0, 0, 0);

    for (let i = 0; i < 366; i++) {
      const key =
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

      if (expenseDates.has(key)) {
        break;
      }

      count++;
      d.setDate(d.getDate() - 1);
    }

    return count;
  }

  function renderStreak() {
    const streak = dailyStreak();

    $("streakNumber").textContent = streak;

    $("streakMessage").textContent = streak
      ? `You've recorded no expenses for ${streak} consecutive day${streak === 1 ? "" : "s"}, counting back from today.`
      : "An expense is recorded today, or you have not started your tracker yet. A fresh no-spend streak can begin tomorrow.";

    const days = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();

      d.setDate(d.getDate() - i);

      const key =
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

      const spent = state.transactions.some(t =>
        t.type === "expense" && t.date === key
      );

      days.push(`
        <div class="streak-day ${spent ? "spent" : "good"}">
          ${d.toLocaleDateString("en-IN", { weekday: "short" })}
          <strong>${d.getDate()}</strong>
          ${spent ? "Spent" : "No spend"}
        </div>
      `);
    }

    $("streakCalendar").innerHTML = days.join("");
  }

  /* =====================================
     MONEY COACH
  ===================================== */

  function coachAdvice() {
    const t = totals();
    const { total, by } = spendingShare();

    const items = [];

    if (!state.transactions.length) {
      items.push([
        "Start with one entry",
        "Add fictional or sample income and expenses to see your dashboard and get useful suggestions."
      ]);

    } else {
      if (t.balance < 0) {
        items.push([
          "Your expenses are above your income",
          `Your recorded expenses exceed income by ${money(Math.abs(t.balance))}. Review your categories and consider a realistic spending plan.`
        ]);

      } else {
        items.push([
          "Your current balance",
          `You have ${money(t.balance)} remaining based on the entries recorded in this browser.`
        ]);
      }

      const top = Object.entries(by)
        .sort((a, b) => b[1] - a[1])[0];

      if (top && total > 0) {
        items.push([
          "Your biggest spending category",
          `${top[0]} makes up ${Math.round(top[1] / total * 100)}% of your recorded expenses. Check whether this matches your priorities.`
        ]);
      }

      const food = by["Food & snacks"] || 0;

      if (total > 0 && food / total >= 0.35) {
        items.push([
          "Check snack spending",
          `Food and snacks are ${Math.round(food / total * 100)}% of your recorded expenses. A small weekly limit may help you plan ahead.`
        ]);
      }

      const g = goalProgress();

      if (g.target > 0 && g.remaining > 0 &&
          g.days !== null && g.days > 0) {
        items.push([
          "Your daily savings pace",
          `Setting aside around ${money(g.daily)} per day would meet your goal in ${g.days} days, if your balance grows by that amount.`
        ]);
      }

      const budget = Number(state.budget) || 0;
      const spent = monthExpenses();

      if (budget > 0) {
        items.push([
          "Monthly budget check",
          spent > budget
            ? `You are ${money(spent - budget)} above your monthly limit.`
            : `You have ${money(budget - spent)} left in this month's budget.`
        ]);
      }
    }

    return items;
  }

  /* =====================================
     SMART ALERTS
  ===================================== */

  function renderAlerts() {
    const t = totals();
    const { total, by } = spendingShare();
    const g = goalProgress();

    const alerts = [];

    if (g.target > 0 && g.remaining === 0) {
      alerts.push("You've reached your savings goal. Well done!");

    } else if (g.target > 0 && g.days !== null && g.days > 0) {
      alerts.push(
        `Save ${money(g.daily)} a day to reach your goal in ${g.days} days.`
      );

    } else if (g.target > 0 && g.days === 0) {
      alerts.push("Your savings goal is due today. Check your remaining amount.");

    } else if (g.target > 0 && g.days < 0) {
      alerts.push("Your goal date has passed. Update the deadline to make a new plan.");

    } else {
      alerts.push("Set a savings target and date to get a daily savings plan.");
    }

    const top = Object.entries(by)
      .sort((a, b) => b[1] - a[1])[0];

    if (top && total > 0) {
      alerts.push(
        `${top[0]} are ${Math.round(top[1] / total * 100)}% of your spending.`
      );

    } else {
      alerts.push(
        "Add an expense to see which category takes the largest share of your spending."
      );
    }

    if (t.balance < 0) {
      alerts.push(
        "Your recorded expenses are higher than your recorded income."
      );
    }

    $("dashboardAlerts").innerHTML = alerts.map((a, i) => `
      <div class="alert-item">
        <span class="alert-bullet">${i === 0 ? "₹" : "✦"}</span>
        <span>${safeText(a)}</span>
      </div>
    `).join("");

    $("coachMessages").innerHTML = coachAdvice().map(([title, msg]) => `
      <div class="coach-message">
        <strong>${safeText(title)}</strong>
        <p>${safeText(msg)}</p>
      </div>
    `).join("");
  }

  /* =====================================
     REFRESH THE WHOLE APP
  ===================================== */

  function renderAll() {
    renderStats();
    renderChart();
    renderRecent();
    renderFilters();
    renderTable();
    renderGoal();
    renderBudget();
    renderStreak();
    renderAlerts();
  }

  /* =====================================
     CSV EXPORT
  ===================================== */

  function exportCSV() {
    if (!state.transactions.length) {
      showToast("There are no transactions to export yet.");
      return;
    }

    const rows = [
      ["Date", "Type", "Category", "Amount (INR)", "Note"],
      ...sortedTransactions().map(t => [
        t.date,
        t.type,
        t.category,
        Number(t.amount).toFixed(2),
        t.note || ""
      ])
    ];

    const csv = rows.map(row =>
      row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(",")
    ).join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "moneywise-transactions.csv";

    document.body.appendChild(a);
    a.click();
    a.remove();

    URL.revokeObjectURL(url);

    showToast("CSV report downloaded.");
  }

  /* =====================================
     FICTIONAL DEMO DATA
  ===================================== */

  function loadDemo() {
    if (
      state.transactions.length &&
      !confirm(
        "Replace your current transactions, goal and budget with fictional demo data?"
      )
    ) {
      return;
    }

    const today = parseDate(todayISO());

    const fmt = d =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    const ago = n => {
      const d = new Date(today);
      d.setDate(d.getDate() - n);
      return fmt(d);
    };

    state.transactions = [
      {
        id: "demo-1",
        date: ago(18),
        type: "income",
        category: "Pocket money",
        amount: 1500,
        note: "Monthly pocket money"
      },
      {
        id: "demo-2",
        date: ago(16),
        type: "expense",
        category: "Food & snacks",
        amount: 120,
        note: "Snacks"
      },
      {
        id: "demo-3",
        date: ago(14),
        type: "expense",
        category: "Travel",
        amount: 180,
        note: "Bus fare"
      },
      {
        id: "demo-4",
        date: ago(12),
        type: "expense",
        category: "Books & stationery",
        amount: 250,
        note: "Notebooks"
      },
      {
        id: "demo-5",
        date: ago(9),
        type: "income",
        category: "Gift",
        amount: 500,
        note: "Birthday gift"
      },
      {
        id: "demo-6",
        date: ago(7),
        type: "expense",
        category: "Food & snacks",
        amount: 160,
        note: "Lunch"
      },
      {
        id: "demo-7",
        date: ago(4),
        type: "expense",
        category: "Entertainment",
        amount: 100,
        note: "Movie ticket"
      },
      {
        id: "demo-8",
        date: ago(2),
        type: "expense",
        category: "Food & snacks",
        amount: 90,
        note: "Juice and snack"
      }
    ];

    const deadline = new Date(today);
    deadline.setDate(deadline.getDate() + 20);

    state.goal = {
      name: "New headphones",
      target: 2000,
      date: fmt(deadline)
    };

    state.budget = 1000;

    saveState();
    renderAll();

    showToast("Fictional demo data loaded.");
  }

  /* =====================================
     CLEAR DATA
  ===================================== */

  function clearAll() {
    if (
      !confirm(
        "Permanently clear all MoneyWise transactions, goal and budget from this browser?"
      )
    ) {
      return;
    }

    state = defaultState();

    saveState();
    renderAll();

    showToast("MoneyWise local data cleared.");
  }

  /* =====================================
     EVENT LISTENERS
  ===================================== */

  $("transactionForm").addEventListener("submit", saveTransaction);

  $("quickAddBtn").addEventListener("click", () => openDialog());

  $("addFromTransactions").addEventListener("click", () => openDialog());

  $("closeDialog").addEventListener("click", closeDialog);

  $("cancelDialog").addEventListener("click", closeDialog);

  $("transactionDialog").addEventListener("click", event => {
    if (event.target === $("transactionDialog")) {
      closeDialog();
    }
  });

  $("transactionRows").addEventListener("click", event => {
    const edit = event.target.closest("[data-edit]");
    const del = event.target.closest("[data-delete]");

    if (edit) {
      const transaction = state.transactions.find(
        t => t.id === edit.dataset.edit
      );

      if (transaction) {
        openDialog(transaction);
      }
    }

    if (del) {
      deleteTransaction(del.dataset.delete);
    }
  });

  [
    "searchInput",
    "categoryFilter",
    "fromDate",
    "toDate"
  ].forEach(id => {
    $(id).addEventListener("input", renderTable);
  });

  $("clearFilters").addEventListener("click", () => {
    $("searchInput").value = "";
    $("categoryFilter").value = "";
    $("fromDate").value = "";
    $("toDate").value = "";

    renderTable();
  });

  /* Savings goal form */

  $("goalForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("goalName").value.trim();
    const target = Number($("goalTarget").value);
    const date = $("goalDate").value;

    if (
      !name ||
      !Number.isFinite(target) ||
      target <= 0 ||
      !validISODate(date)
    ) {
      showToast("Enter a goal name, positive target and valid date.");
      return;
    }

    if (date < todayISO()) {
      showToast("Choose today or a future date for your goal.");
      return;
    }

    state.goal = {
      name,
      target: Math.round(target * 100) / 100,
      date
    };

    saveState();
    renderAll();

    showToast("Savings goal saved.");
  });

  /* Monthly budget form */

  $("budgetForm").addEventListener("submit", event => {
    event.preventDefault();

    const amount = Number($("budgetAmount").value);

    if (!Number.isFinite(amount) || amount <= 0) {
      showToast("Enter a monthly budget greater than ₹0.");
      return;
    }

    state.budget = Math.round(amount * 100) / 100;

    saveState();
    renderAll();

    showToast("Monthly budget saved.");
  });

  $("exportCsv").addEventListener("click", exportCSV);
  $("loadDemo").addEventListener("click", loadDemo);
  $("clearData").addEventListener("click", clearAll);

  window.addEventListener("hashchange", navigate);


  /* =====================================
     AERO THEME SWITCHER
  ===================================== */
  const THEME_KEY = "moneywise_theme_v1";

  function applyTheme(theme) {
    const chosen = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = chosen;
    document.documentElement.style.colorScheme = chosen;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", chosen === "dark" ? "#07182c" : "#0878c7");
    }

    const toggle = $("themeToggle");
    if (toggle) {
      toggle.textContent = chosen === "dark" ? "☀ Light mode" : "☾ Dark mode";
      toggle.setAttribute(
        "aria-label",
        chosen === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
      toggle.setAttribute("aria-pressed", String(chosen === "dark"));
    }

    try {
      localStorage.setItem(THEME_KEY, chosen);
    } catch (error) {
      console.warn("Theme preference could not be saved:", error);
    }
  }

  function initThemeSwitcher() {
    const quickAdd = $("quickAddBtn");
    if (!quickAdd) return;

    const themeButton = document.createElement("button");
    themeButton.type = "button";
    themeButton.id = "themeToggle";
    themeButton.className = "button button-theme";
    themeButton.textContent = "☾ Dark mode";
    themeButton.setAttribute("aria-label", "Switch to dark mode");
    themeButton.setAttribute("aria-pressed", "false");
    themeButton.addEventListener("click", () => {
      const current = document.documentElement.dataset.theme || "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });

    quickAdd.parentNode.insertBefore(themeButton, quickAdd);

    let savedTheme = "light";
    try {
      savedTheme = localStorage.getItem(THEME_KEY) || "light";
    } catch (error) {
      console.warn("Theme preference could not be read:", error);
    }
    applyTheme(savedTheme);
  }

  /* =====================================
     START APPLICATION
  ===================================== */

  $("todayLabel").textContent = new Date().toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  ).toUpperCase();

  $("dateChip").textContent = new Date().toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric"
    }
  );

  $("entryDate").max = todayISO();

  initThemeSwitcher();
  renderAll();
  navigate();

})();
