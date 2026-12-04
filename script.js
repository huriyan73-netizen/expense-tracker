const INITIAL_TX = [
  { id: 1, title: "Monthly Salary", amount: 180000, type: "income", category: "Income", date: "2026-12-01" },
  { id: 2, title: "House Rent", amount: 45000, type: "expense", category: "Housing", date: "2026-12-02" },
  { id: 3, title: "Grocery & Ration", amount: 18500, type: "expense", category: "Food", date: "2026-12-03" },
  { id: 4, title: "Electricity & Internet", amount: 14200, type: "expense", category: "Utilities", date: "2026-12-04" },
  { id: 5, title: "Fuel & Transport", amount: 9500, type: "expense", category: "Transport", date: "2026-12-04" }
];

const INITIAL_BUDGETS = {
  Housing: 55000,
  Food: 30000,
  Transport: 15000,
  Shopping: 20000,
  Utilities: 20000
};

// Purana dollar data ho to naya PKR sample load kar lo
const savedTxRaw = localStorage.getItem("spendwise_tx_pkr");
const savedBudgetsRaw = localStorage.getItem("spendwise_budgets_pkr");

let transactions = savedTxRaw ? JSON.parse(savedTxRaw) : INITIAL_TX;
let budgets = savedBudgetsRaw ? JSON.parse(savedBudgetsRaw) : INITIAL_BUDGETS;

// Elements
const navBtns = document.querySelectorAll(".nav-btn");
const pages = document.querySelectorAll(".page");
const pageTitle = document.getElementById("page-title");
const globalSearch = document.getElementById("global-search");
const notifBtn = document.getElementById("notif-btn");

const kpiBalance = document.getElementById("kpi-balance");
const kpiIncome = document.getElementById("kpi-income");
const kpiExpense = document.getElementById("kpi-expense");
const recentList = document.getElementById("recent-list");
const recentCount = document.getElementById("recent-count");
const allTxList = document.getElementById("all-tx-list");
const filterType = document.getElementById("filter-type");
const filterCategory = document.getElementById("filter-category");
const resetDataBtn = document.getElementById("reset-data-btn");
const viewAllTxBtn = document.getElementById("view-all-tx-btn");

const budgetList = document.getElementById("budget-list");
const analyticsBars = document.getElementById("analytics-bars");
const healthStats = document.getElementById("health-stats");

const modal = document.getElementById("tx-modal");
const openModalBtns = [document.getElementById("open-add-modal"), document.getElementById("open-add-modal-2")];
const closeModalBtn = document.getElementById("close-modal-btn");
const cancelModalBtn = document.getElementById("cancel-modal-btn");
const txForm = document.getElementById("tx-form");
const txDateInput = document.getElementById("tx-date");
const toastEl = document.getElementById("toast");

txDateInput.value = "2026-12-04";

function pkr(val) {
  const num = Number(val) || 0;
  const formatted = Math.abs(num).toLocaleString("en-PK", {
    maximumFractionDigits: 0
  });
  return `${num < 0 ? "-" : ""}PKR ${formatted}`;
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

function saveAll() {
  localStorage.setItem("spendwise_tx_pkr", JSON.stringify(transactions));
  localStorage.setItem("spendwise_budgets_pkr", JSON.stringify(budgets));
}

function switchPage(pageName) {
  navBtns.forEach((btn) => btn.classList.toggle("active", btn.dataset.page === pageName));
  pages.forEach((sec) => sec.classList.toggle("active", sec.id === `page-${pageName}`));
  const label = pageName.charAt(0).toUpperCase() + pageName.slice(1);
  pageTitle.textContent = label;
  renderAll();
}

function openModal() {
  modal.classList.remove("hidden");
}

function closeModal() {
  modal.classList.add("hidden");
  txForm.reset();
  txDateInput.value = "2026-12-04";
}

function deleteTransaction(id) {
  transactions = transactions.filter((t) => t.id !== id);
  saveAll();
  renderAll();
  showToast("Transaction removed");
}

function renderKPIs() {
  const income = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  kpiBalance.textContent = pkr(balance);
  kpiIncome.textContent = pkr(income);
  kpiExpense.textContent = pkr(expense);
}

function renderRow(tx) {
  const row = document.createElement("div");
  row.className = "tx-row";
  row.innerHTML = `
    <div class="tx-info">
      <strong>${tx.title}</strong>
      <span>${tx.category} • ${tx.date}</span>
    </div>
    <div class="tx-right">
      <span class="tx-amt ${tx.type}">${tx.type === "income" ? "+" : "-"}${pkr(tx.amount)}</span>
      <button class="del-btn" type="button" title="Delete">✕</button>
    </div>
  `;
  row.querySelector(".del-btn").addEventListener("click", () => deleteTransaction(tx.id));
  return row;
}

function renderRecent() {
  const q = globalSearch.value.trim().toLowerCase();
  const list = transactions
    .filter((t) => !q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
    .slice(0, 5);

  recentCount.textContent = `${list.length} shown`;
  recentList.innerHTML = "";
  if (list.length === 0) {
    recentList.innerHTML = `<p class="muted">No matching transactions.</p>`;
    return;
  }
  list.forEach((tx) => recentList.appendChild(renderRow(tx)));
}

function renderAllTransactions() {
  const q = globalSearch.value.trim().toLowerCase();
  const typeVal = filterType.value;
  const catVal = filterCategory.value;

  const list = transactions.filter((t) => {
    const matchQ = !q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
    const matchT = typeVal === "all" || t.type === typeVal;
    const matchC = catVal === "all" || t.category === catVal;
    return matchQ && matchT && matchC;
  });

  allTxList.innerHTML = "";
  if (list.length === 0) {
    allTxList.innerHTML = `<p class="muted">No transactions found.</p>`;
    return;
  }
  list.forEach((tx) => allTxList.appendChild(renderRow(tx)));
}

function renderBudgets() {
  budgetList.innerHTML = "";
  Object.entries(budgets).forEach(([cat, limit]) => {
    const spent = transactions
      .filter((t) => t.type === "expense" && t.category === cat)
      .reduce((s, t) => s + t.amount, 0);
    const pct = Math.min(100, Math.round((spent / Math.max(1, limit)) * 100));

    const card = document.createElement("div");
    card.className = "budget-card";
    card.innerHTML = `
      <h4>${cat}</h4>
      <p class="muted">${pkr(spent)} spent of ${pkr(limit)} (${pct}%)</p>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${pct}%;background:${pct > 90 ? "#dc2626" : "#7c3aed"}"></div>
      </div>
      <div class="budget-edit">
        <input type="number" min="100" step="500" value="${limit}" aria-label="${cat} budget" />
        <button class="btn-outline" type="button">Update</button>
      </div>
    `;

    const input = card.querySelector("input");
    card.querySelector("button").addEventListener("click", () => {
      const nextVal = parseFloat(input.value);
      if (!isNaN(nextVal) && nextVal > 0) {
        budgets[cat] = nextVal;
        saveAll();
        renderBudgets();
        showToast(`${cat} budget updated`);
      }
    });

    budgetList.appendChild(card);
  });
}

function renderAnalytics() {
  const expenses = transactions.filter((t) => t.type === "expense");
  const totalExp = expenses.reduce((s, t) => s + t.amount, 0);
  const totalInc = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const net = totalInc - totalExp;
  const rate = totalInc > 0 ? Math.max(0, Math.round((net / totalInc) * 100)) : 0;

  const grouped = {};
  expenses.forEach((t) => {
    grouped[t.category] = (grouped[t.category] || 0) + t.amount;
  });

  analyticsBars.innerHTML = "";
  const entries = Object.entries(grouped).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    analyticsBars.innerHTML = `<p class="muted">No expense data yet.</p>`;
  } else {
    entries.forEach(([cat, amt]) => {
      const pct = Math.round((amt / Math.max(1, totalExp)) * 100);
      const div = document.createElement("div");
      div.innerHTML = `
        <div class="bar-row-top"><span>${cat}</span><span>${pkr(amt)} (${pct}%)</span></div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      `;
      analyticsBars.appendChild(div);
    });
  }

  healthStats.innerHTML = `
    <div class="tx-row"><span>Savings Rate</span><strong>${rate}%</strong></div>
    <div class="tx-row"><span>Net Cashflow</span><strong>${pkr(net)}</strong></div>
    <div class="tx-row"><span>Total Entries</span><strong>${transactions.length}</strong></div>
  `;
}

function renderChart() {
  const canvas = document.getElementById("trend-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const points = transactions
    .slice()
    .reverse()
    .map((t) => (t.type === "income" ? t.amount : -t.amount));

  if (points.length < 2) {
    ctx.fillStyle = "#6b7280";
    ctx.font = "14px sans-serif";
    ctx.fillText("Add at least 2 transactions to view trend line.", 24, h / 2);
    return;
  }

  const maxVal = Math.max(...points, 1000);
  const minVal = Math.min(...points, 0);
  const span = Math.max(1, maxVal - minVal);
  const padX = 40;
  const padY = 26;

  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padY + ((h - padY * 2) / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(w - padX, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#7c3aed";
  ctx.lineWidth = 3;
  ctx.beginPath();
  points.forEach((val, idx) => {
    const x = padX + (idx / (points.length - 1)) * (w - padX * 2);
    const y = h - padY - ((val - minVal) / span) * (h - padY * 2);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function renderAll() {
  renderKPIs();
  renderRecent();
  renderAllTransactions();
  renderBudgets();
  renderAnalytics();
  renderChart();
}

// Events
navBtns.forEach((btn) => btn.addEventListener("click", () => switchPage(btn.dataset.page)));
viewAllTxBtn.addEventListener("click", () => switchPage("transactions"));
openModalBtns.forEach((btn) => btn && btn.addEventListener("click", openModal));
closeModalBtn.addEventListener("click", closeModal);
cancelModalBtn.addEventListener("click", closeModal);

modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});

txForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = document.getElementById("tx-title").value.trim();
  const amount = parseFloat(document.getElementById("tx-amount").value);
  const type = document.getElementById("tx-type").value;
  const category = document.getElementById("tx-category").value;
  const date = txDateInput.value;

  if (!title || isNaN(amount) || amount <= 0) return;

  transactions.unshift({
    id: Date.now(),
    title,
    amount,
    type,
    category,
    date
  });

  saveAll();
  closeModal();
  renderAll();
  showToast("Transaction added");
});

globalSearch.addEventListener("input", () => {
  renderRecent();
  renderAllTransactions();
});

filterType.addEventListener("change", renderAllTransactions);
filterCategory.addEventListener("change", renderAllTransactions);

resetDataBtn.addEventListener("click", () => {
  transactions = INITIAL_TX.slice();
  budgets = { ...INITIAL_BUDGETS };
  saveAll();
  renderAll();
  showToast("Sample PKR data restored");
});

notifBtn.addEventListener("click", () => {
  showToast("All category budgets are up to date");
});

renderAll();