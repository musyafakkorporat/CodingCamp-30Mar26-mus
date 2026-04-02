// Feature: vanilla-web-app, Property 1: Valid transaction add round-trip
// Feature: vanilla-web-app, Property 7: Storage round-trip preserves all transactions
// Feature: vanilla-web-app, Property 2: Invalid input rejection leaves storage unchanged
// Feature: vanilla-web-app, Property 3: List renders all transaction fields
// Feature: vanilla-web-app, Property 6: Chart data matches category totals

const fc = require('fast-check');
const { loadTransactions, saveTransactions, validateAndSubmit, addTransaction, renderList, renderChart } = require('../js/app.js');
const appModule = require('../js/app.js');

// ── Arbitraries ───────────────────────────────────────────────────────────────

const transactionArb = fc.record({
  id: fc.string({ minLength: 1, maxLength: 36 }),
  name: fc.string({ minLength: 1, maxLength: 100 }),
  amount: fc.float({ min: Math.fround(0.01), max: Math.fround(9999), noNaN: true }),
  category: fc.constantFrom('Food', 'Transport', 'Fun'),
});

// Invalid input arbitraries for Property 2
// At least one field empty (name, amount, or category)
const emptyFieldArb = fc.record({
  name:     fc.oneof(fc.constant(''), fc.string({ minLength: 1 })),
  amount:   fc.oneof(fc.constant(''), fc.string({ minLength: 1 })),
  category: fc.oneof(fc.constant(''), fc.constantFrom('Food', 'Transport', 'Fun')),
}).filter(({ name, amount, category }) => !name || !amount || !category);

// Amount present but non-positive (0 or negative)
const nonPositiveAmountArb = fc.record({
  name:     fc.string({ minLength: 1 }),
  amount:   fc.oneof(fc.constant('0'), fc.float({ max: Math.fround(0), noNaN: true }).map(String)),
  category: fc.constantFrom('Food', 'Transport', 'Fun'),
});

// Amount present but non-numeric
const nonNumericAmountArb = fc.record({
  name:     fc.string({ minLength: 1 }),
  amount:   fc.string({ minLength: 1 }).filter(s => isNaN(parseFloat(s))),
  category: fc.constantFrom('Food', 'Transport', 'Fun'),
});

// Helper: build a minimal fake submit event from field values
function makeFakeEvent({ name, amount, category }) {
  return {
    preventDefault: () => {},
    target: { reset: () => {} },
    // validateAndSubmit reads DOM elements by id, so we set them up via jsdom globals
    _fields: { name, amount, category },
  };
}

// ── Property 7: Storage round-trip preserves all transactions ─────────────────
// Validates: Requirements 6.3

describe('Property 7: Storage round-trip preserves all transactions', () => {
  beforeEach(() => {
    // Reset localStorage before each test run
    localStorage.clear();
  });

  test('saveTransactions then loadTransactions returns deeply equal array', () => {
    fc.assert(
      fc.property(fc.array(transactionArb), (transactions) => {
        saveTransactions(transactions);
        const loaded = loadTransactions();
        expect(loaded).toEqual(transactions);
      }),
      { numRuns: 100 }
    );
  });
});

// ── Property 2: Invalid input rejection leaves storage unchanged ──────────────
// Validates: Requirements 1.3, 1.4

describe('Property 2: Invalid input rejection leaves storage unchanged', () => {
  // Set up jsdom DOM elements that validateAndSubmit reads
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = `
      <form id="transaction-form">
        <input id="name" />
        <input id="amount" />
        <select id="category">
          <option value=""></option>
          <option value="Food">Food</option>
          <option value="Transport">Transport</option>
          <option value="Fun">Fun</option>
        </select>
        <p id="form-error"></p>
      </form>
    `;
  });

  function setFields({ name, amount, category }) {
    document.getElementById('name').value = name;
    document.getElementById('amount').value = amount;
    document.getElementById('category').value = category;
  }

  function fakeEvent() {
    return {
      preventDefault: () => {},
      target: document.getElementById('transaction-form'),
    };
  }

  const invalidArb = fc.oneof(emptyFieldArb, nonPositiveAmountArb, nonNumericAmountArb);

  test('invalid submission does not change storage', () => {
    fc.assert(
      fc.property(fc.array(transactionArb), invalidArb, (existing, invalid) => {
        // Seed storage with an existing state
        saveTransactions(existing);
        const before = loadTransactions();

        // Attempt invalid submission
        setFields(invalid);
        validateAndSubmit(fakeEvent());

        const after = loadTransactions();
        expect(after).toEqual(before);
      }),
      { numRuns: 100 }
    );
  });
});

// ── Property 1: Valid transaction add round-trip ───────────────────────────────
// Validates: Requirements 1.2, 6.1

describe('Property 1: Valid transaction add round-trip', () => {
  beforeEach(() => {
    localStorage.clear();
    // Reset in-memory transactions array between runs
    appModule.transactions = [];

    document.body.innerHTML = `
      <ul id="transaction-list"></ul>
      <span id="balance-amount"></span>
      <canvas id="spending-chart"></canvas>
    `;
  });

  const validTransactionArb = fc.record({
    name:     fc.string({ minLength: 1 }),
    amount:   fc.float({ min: Math.fround(0.01), max: Math.fround(9999), noNaN: true }),
    category: fc.constantFrom('Food', 'Transport', 'Fun'),
  });

  test('added transaction appears in loadTransactions() result', () => {
    fc.assert(
      fc.property(validTransactionArb, ({ name, amount, category }) => {
        // Reset state for each generated value
        localStorage.clear();
        appModule.transactions = [];

        const id = String(Date.now() + Math.random());
        addTransaction({ id, name, amount, category });

        const stored = loadTransactions();
        const found = stored.find(t => t.id === id);
        expect(found).toBeDefined();
        expect(found.name).toBe(name);
        expect(found.amount).toBe(amount);
        expect(found.category).toBe(category);
      }),
      { numRuns: 100 }
    );
  });
});

// ── Property 3: List renders all transaction fields ───────────────────────────
// Validates: Requirements 2.1, 3.1

describe('Property 3: List renders all transaction fields', () => {
  beforeEach(() => {
    document.body.innerHTML = `<ul id="transaction-list"></ul>`;
  });

  test('renders exactly one <li> per transaction, each containing name, amount, and category', () => {
    fc.assert(
      fc.property(fc.array(transactionArb, { minLength: 1 }), (txns) => {
        renderList(txns);

        const list = document.getElementById('transaction-list');
        const items = list.querySelectorAll('li:not(.empty-state)');

        // One <li> per transaction
        expect(items.length).toBe(txns.length);

        // Each <li> contains the transaction's name, amount, and category
        txns.forEach((t, i) => {
          const text = items[i].textContent;
          expect(text).toContain(t.name);
          expect(text).toContain(String(t.amount));
          expect(text).toContain(t.category);
        });
      }),
      { numRuns: 100 }
    );
  });
});

// ── Property 6: Chart data matches category totals ────────────────────────────
// Validates: Requirements 5.1, 5.2, 5.3, 10.7

describe('Property 6: Chart data matches category totals', () => {
  let capturedChartArgs;

  beforeEach(() => {
    capturedChartArgs = null;
    appModule.chartInstance = null;

    document.body.innerHTML = `<div><canvas id="spending-chart"></canvas></div>`;

    // Mock Chart.js: capture the config passed to the constructor
    global.Chart = function (canvas, config) {
      capturedChartArgs = config;
      this.destroy = () => {};
    };
  });

  afterEach(() => {
    delete global.Chart;
    appModule.customCategories = [];
  });

  // Arbitrary for custom category names (non-empty, not matching defaults)
  const customCategoryArb = fc.string({ minLength: 1, maxLength: 20 })
    .filter(s => s.trim().length > 0)
    .filter(s => !['food', 'transport', 'fun'].includes(s.trim().toLowerCase()))
    .map(s => s.trim());

  test('chart dataset values equal direct reduce grouped by category (default categories)', () => {
    fc.assert(
      fc.property(fc.array(transactionArb, { minLength: 1 }), (txns) => {
        capturedChartArgs = null;
        appModule.chartInstance = null;
        appModule.customCategories = [];

        document.body.innerHTML = `<div><canvas id="spending-chart"></canvas></div>`;

        renderChart(txns);

        const expected = txns.reduce(
          (acc, t) => {
            if (acc.hasOwnProperty(t.category)) {
              acc[t.category] += t.amount;
            }
            return acc;
          },
          { Food: 0, Transport: 0, Fun: 0 }
        );

        expect(capturedChartArgs).not.toBeNull();
        const labels = capturedChartArgs.data.labels;
        const dataValues = capturedChartArgs.data.datasets[0].data;

        expect(dataValues[labels.indexOf('Food')]).toBeCloseTo(expected.Food, 5);
        expect(dataValues[labels.indexOf('Transport')]).toBeCloseTo(expected.Transport, 5);
        expect(dataValues[labels.indexOf('Fun')]).toBeCloseTo(expected.Fun, 5);
      }),
      { numRuns: 100 }
    );
  });

  test('chart dataset includes custom category totals', () => {
    fc.assert(
      fc.property(
        fc.array(customCategoryArb, { minLength: 1, maxLength: 3 }).chain(customCats => {
          // Deduplicate custom categories (case-insensitive)
          const unique = [];
          customCats.forEach(c => {
            if (!unique.some(u => u.toLowerCase() === c.toLowerCase())) unique.push(c);
          });
          const allCats = ['Food', 'Transport', 'Fun'].concat(unique);
          const txnArb = fc.record({
            id: fc.string({ minLength: 1, maxLength: 36 }),
            name: fc.string({ minLength: 1, maxLength: 100 }),
            amount: fc.float({ min: Math.fround(0.01), max: Math.fround(9999), noNaN: true }),
            category: fc.constantFrom(...allCats),
          });
          return fc.tuple(fc.constant(unique), fc.array(txnArb, { minLength: 1 }));
        }),
        ([customCats, txns]) => {
          capturedChartArgs = null;
          appModule.chartInstance = null;
          appModule.customCategories = customCats;

          document.body.innerHTML = `<div><canvas id="spending-chart"></canvas></div>`;

          renderChart(txns);

          // Compute expected totals for all categories
          const allCats = ['Food', 'Transport', 'Fun'].concat(customCats);
          const expected = {};
          allCats.forEach(c => { expected[c] = 0; });
          txns.forEach(t => {
            if (expected.hasOwnProperty(t.category)) {
              expected[t.category] += t.amount;
            }
          });

          expect(capturedChartArgs).not.toBeNull();
          const labels = capturedChartArgs.data.labels;
          const dataValues = capturedChartArgs.data.datasets[0].data;

          // All categories (including custom) must appear in labels
          allCats.forEach(cat => {
            const idx = labels.indexOf(cat);
            expect(idx).toBeGreaterThanOrEqual(0);
            expect(dataValues[idx]).toBeCloseTo(expected[cat], 5);
          });
        }
      ),
      { numRuns: 50 }
    );
  });
});
