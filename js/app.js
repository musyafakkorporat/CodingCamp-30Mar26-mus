// Expense Tracker — app.js

// ── Constants ─────────────────────────────────────────────────────────────────

const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

// ── Storage ──────────────────────────────────────────────────────────────────

function loadTransactions() {
  try {
    const raw = localStorage.getItem('transactions');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch (e) {
    // SecurityError (storage blocked) or SyntaxError (corrupt JSON)
    const warning = document.getElementById('storage-warning');
    if (warning) {
      warning.classList.add('visible');
    }
    return [];
  }
}

function saveTransactions(transactions) {
  try {
    localStorage.setItem('transactions', JSON.stringify(transactions));
  } catch (e) {
    // SecurityError — storage unavailable; silently ignore writes
  }
}

function loadTheme() {
  try {
    const val = localStorage.getItem('theme');
    return (val === 'light' || val === 'dark') ? val : 'light';
  } catch (e) {
    return 'light';
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem('theme', theme);
  } catch (e) {
    // SecurityError — silently ignore
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    const label = theme === 'dark' ? 'Switch to light' : 'Switch to dark';
    btn.textContent = label;
    btn.setAttribute('aria-label', label);
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  saveTheme(next);
}

function loadSortOrder() {
  try {
    const raw = localStorage.getItem('sortOrder');
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      (parsed.field === 'amount' || parsed.field === 'category') &&
      (parsed.direction === 'asc' || parsed.direction === 'desc')
    ) {
      return parsed;
    }
    return null;
  } catch (e) {
    return null;
  }
}

function saveSortOrder(order) {
  try {
    localStorage.setItem('sortOrder', JSON.stringify(order));
  } catch (e) {
    // SecurityError — silently ignore
  }
}

function loadCustomCategories() {
  try {
    const raw = localStorage.getItem('customCategories');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(function (x) { return typeof x === 'string'; })) {
      return parsed;
    }
    return [];
  } catch (e) {
    return [];
  }
}

function saveCustomCategories(categories) {
  try {
    localStorage.setItem('customCategories', JSON.stringify(categories));
  } catch (e) {
    // SecurityError — silently ignore
  }
}

function populateCategorySelector(defaultCategories, customCategories) {
  const select = document.getElementById('category');
  if (!select) return;
  select.innerHTML = '';
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Select category';
  select.appendChild(placeholder);
  defaultCategories.concat(customCategories).forEach(function (cat) {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });
}

function addCustomCategory(name) {
  const trimmed = (name || '').trim();
  const errorEl = document.getElementById('category-error');
  if (!trimmed) {
    if (errorEl) errorEl.textContent = 'Category name cannot be empty.';
    return;
  }
  const allCategories = DEFAULT_CATEGORIES.concat(customCategories);
  const isDuplicate = allCategories.some(function (c) {
    return c.toLowerCase() === trimmed.toLowerCase();
  });
  if (isDuplicate) {
    if (errorEl) errorEl.textContent = 'Category already exists.';
    return;
  }
  customCategories.push(trimmed);
  saveCustomCategories(customCategories);
  populateCategorySelector(DEFAULT_CATEGORIES, customCategories);
  if (errorEl) errorEl.textContent = '';
}

function sortTransactions(transactions, order) {
  if (!order) return transactions.slice();
  const copy = transactions.slice();
  copy.sort(function (a, b) {
    if (order.field === 'amount') {
      return order.direction === 'asc' ? a.amount - b.amount : b.amount - a.amount;
    }
    // field === 'category'
    const cmp = a.category.localeCompare(b.category);
    return order.direction === 'asc' ? cmp : -cmp;
  });
  return copy;
}

// ── Controller ───────────────────────────────────────────────────────────────

let transactions = [];
let sortOrder = null;
let chartInstance = null;
let customCategories = [];

function applySortOrder(order) {
  sortOrder = order;
  saveSortOrder(order);
  renderList(transactions, sortOrder);
}

function addTransaction(transaction) {
  transactions.push(transaction);
  saveTransactions(transactions);
  renderList(transactions, sortOrder);
  renderBalance(transactions);
  renderChart(transactions);
}

function deleteTransaction(id) {
  transactions = transactions.filter(function (t) { return t.id !== id; });
  saveTransactions(transactions);
  renderList(transactions, sortOrder);
  renderBalance(transactions);
  renderChart(transactions);
}

// ── Render stubs (to be implemented in later tasks) ──────────────────────────

function renderList(txns, order) {
  const list = document.getElementById('transaction-list');
  if (!list) return;
  list.innerHTML = '';
  const sorted = sortTransactions(txns, order || null);
  if (sorted.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-state';
    li.textContent = 'No transactions recorded yet.';
    list.appendChild(li);
    return;
  }
  sorted.forEach(function (t) {
    const li = document.createElement('li');

    const nameSpan = document.createElement('span');
    nameSpan.className = 'tx-name';
    nameSpan.textContent = t.name;

    const amountSpan = document.createElement('span');
    amountSpan.className = 'tx-amount';
    amountSpan.textContent = t.amount;

    const categorySpan = document.createElement('span');
    categorySpan.className = 'tx-category';
    categorySpan.textContent = t.category;

    const btn = document.createElement('button');
    btn.dataset.id = t.id;
    btn.textContent = 'Delete';

    li.appendChild(nameSpan);
    li.appendChild(amountSpan);
    li.appendChild(categorySpan);
    li.appendChild(btn);

    list.appendChild(li);
  });
}

function renderBalance(txns) {
  const el = document.getElementById('balance-amount');
  if (!el) return;
  const total = txns.reduce(function (sum, t) { return sum + t.amount; }, 0);
  el.textContent = total.toFixed(2);
}

function renderChart(txns) {
  const canvas = document.getElementById('spending-chart');
  if (!canvas) return;

  // Guard: Chart.js unavailable (CDN failed to load)
  if (typeof Chart === 'undefined') {
    canvas.style.display = 'none';
    let fallback = canvas.parentElement.querySelector('.chart-fallback');
    if (!fallback) {
      fallback = document.createElement('p');
      fallback.className = 'chart-fallback';
      canvas.parentElement.insertBefore(fallback, canvas.nextSibling);
    }
    fallback.textContent = 'Chart unavailable.';
    return;
  }

  // Destroy existing instance before re-creation
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  // Empty state: show placeholder text
  if (txns.length === 0) {
    canvas.style.display = 'none';
    let placeholder = canvas.parentElement.querySelector('.chart-placeholder');
    if (!placeholder) {
      placeholder = document.createElement('p');
      placeholder.className = 'chart-placeholder';
      canvas.parentElement.insertBefore(placeholder, canvas.nextSibling);
    }
    placeholder.textContent = 'No spending data yet.';
    return;
  }

  // Remove placeholder if present
  const placeholder = canvas.parentElement.querySelector('.chart-placeholder');
  if (placeholder) placeholder.remove();

  // Aggregate amounts by category
  const allCategories = DEFAULT_CATEGORIES.concat(customCategories);
  const totals = {};
  allCategories.forEach(function (cat) { totals[cat] = 0; });
  txns.forEach(function (t) {
    if (totals.hasOwnProperty(t.category)) {
      totals[t.category] += t.amount;
    }
  });

  const labels = allCategories;
  const dataValues = allCategories.map(function (cat) { return totals[cat]; });
  const backgroundColors = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'];

  canvas.style.display = '';
  chartInstance = new Chart(canvas, {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: dataValues,
        backgroundColor: backgroundColors.slice(0, labels.length),
      }],
    },
    options: {
      responsive: true,
    },
  });
}

// ── Form submit handler ───────────────────────────────────────────────────────

function validateAndSubmit(e) {
  e.preventDefault();

  const nameEl     = document.getElementById('name');
  const amountEl   = document.getElementById('amount');
  const categoryEl = document.getElementById('category');
  const errorEl    = document.getElementById('form-error');

  const name     = nameEl     ? nameEl.value.trim()     : '';
  const amountRaw = amountEl  ? amountEl.value.trim()   : '';
  const category = categoryEl ? categoryEl.value        : '';

  // Clear previous error
  if (errorEl) errorEl.textContent = '';

  // Validate
  if (!name) {
    if (errorEl) errorEl.textContent = 'Item name is required.';
    return;
  }
  if (!amountRaw) {
    if (errorEl) errorEl.textContent = 'Amount is required.';
    return;
  }
  const amount = parseFloat(amountRaw);
  if (!isFinite(amount) || amount <= 0) {
    if (errorEl) errorEl.textContent = 'Amount must be a positive number.';
    return;
  }
  if (!category) {
    if (errorEl) errorEl.textContent = 'Please select a category.';
    return;
  }

  // Generate id
  const id = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    ? crypto.randomUUID()
    : String(Date.now() + Math.random());

  addTransaction({ id, name, amount, category });

  // Reset form
  e.target.reset();
}

// ── Init ─────────────────────────────────────────────────────────────────────

function init() {
  applyTheme(loadTheme());

  sortOrder = loadSortOrder();

  customCategories = loadCustomCategories();
  populateCategorySelector(DEFAULT_CATEGORIES, customCategories);

  transactions = loadTransactions();
  renderList(transactions, sortOrder);
  renderBalance(transactions);
  renderChart(transactions);

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }

  const form = document.getElementById('transaction-form');
  if (form) {
    form.addEventListener('submit', validateAndSubmit);
  }

  const list = document.getElementById('transaction-list');
  if (list) {
    list.addEventListener('click', function (e) {
      const id = e.target.dataset && e.target.dataset.id;
      if (id) {
        deleteTransaction(id);
      }
    });
  }

  const addCategoryBtn = document.getElementById('add-category-btn');
  if (addCategoryBtn) {
    addCategoryBtn.addEventListener('click', function () {
      const input = document.getElementById('custom-category-input');
      const name = input ? input.value : '';
      addCustomCategory(name);
      if (input) input.value = '';
    });
  }

  const sortFieldEl = document.getElementById('sort-field');
  const sortDirectionEl = document.getElementById('sort-direction');

  if (sortOrder && sortFieldEl) sortFieldEl.value = sortOrder.field;
  if (sortOrder && sortDirectionEl) sortDirectionEl.value = sortOrder.direction;

  function onSortChange() {
    const field = sortFieldEl ? sortFieldEl.value : 'amount';
    const direction = sortDirectionEl ? sortDirectionEl.value : 'asc';
    applySortOrder({ field, direction });
  }

  if (sortFieldEl) sortFieldEl.addEventListener('change', onSortChange);
  if (sortDirectionEl) sortDirectionEl.addEventListener('change', onSortChange);
}

if (typeof document !== 'undefined') {
  init();
}

// ── Exports (for testing under Node/Jest) ────────────────────────────────────
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    loadTransactions,
    saveTransactions,
    loadTheme,
    saveTheme,
    applyTheme,
    toggleTheme,
    loadSortOrder,
    saveSortOrder,
    sortTransactions,
    applySortOrder,
    addTransaction,
    deleteTransaction,
    validateAndSubmit,
    renderList,
    renderBalance,
    renderChart,
    loadCustomCategories,
    saveCustomCategories,
    populateCategorySelector,
    addCustomCategory,
    DEFAULT_CATEGORIES,
    init,
    get transactions() { return transactions; },
    set transactions(v) { transactions = v; },
    get sortOrder() { return sortOrder; },
    set sortOrder(v) { sortOrder = v; },
    get chartInstance() { return chartInstance; },
    set chartInstance(v) { chartInstance = v; },
    get customCategories() { return customCategories; },
    set customCategories(v) { customCategories = v; },
  };
}
