# Design Document: Vanilla Web App — Expense Tracker MVP

## Overview

A single-page expense tracker built with plain HTML, CSS, and JavaScript. No frameworks, no build tools, no backend. All state lives in the browser's Local Storage and is rendered directly to the DOM on every mutation.

The app has seven visible concerns:
- An input form for adding transactions
- A scrollable transaction list with per-item delete and sort controls
- A total balance display that stays in sync
- A Chart.js pie chart showing spending by category (including custom categories)
- A dark/light theme toggle persisted across sessions
- Sort controls (by amount or category) persisted across sessions
- A custom category manager for adding user-defined categories

All views update atomically whenever a transaction is added, removed, or the sort order changes.

---

## Architecture

The app is a single HTML page that loads one stylesheet and one script. There is no module bundler; the script tag is `defer`-loaded so the DOM is ready when it runs.

```
index.html          — markup skeleton, loads css/style.css and js/app.js
css/style.css       — all styles
js/app.js           — all application logic
```

State flow:

```
User action (submit / delete / sort / theme toggle / add category)
        │
        ▼
  Mutate in-memory state (transactions[], sortOrder, theme, customCategories[])
        │
        ▼
  Persist to Local Storage (JSON.stringify per key)
        │
        ▼
  Re-render DOM (list, balance, chart, category selector, theme attribute)
```

Every render is a full re-render of the affected region — no diffing, no virtual DOM. Given the scale of the app this is perfectly adequate and keeps the code simple.

```mermaid
flowchart TD
    A[Page Load] --> B[Read Local Storage]
    B -->|parse ok| C[Restore transactions, sortOrder, theme, customCategories]
    B -->|parse error / unavailable| D[Empty state + warning banner]
    C --> E[Apply theme to body]
    D --> E
    E --> F[Populate category selector]
    F --> G[Render list sorted + balance + chart]

    H[User fills form] --> I{Validate}
    I -->|invalid| J[Show inline error]
    I -->|valid| K[Push to transactions array]
    K --> L[Persist transactions]
    L --> G

    M[User clicks delete] --> N[Splice from transactions array]
    N --> L

    O[User changes sort] --> P[Update sortOrder]
    P --> Q[Persist sortOrder]
    Q --> G

    R[User clicks theme toggle] --> S[Toggle theme value]
    S --> T[Persist theme]
    T --> E

    U[User adds custom category] --> V{Validate category name}
    V -->|invalid| W[Show category error]
    V -->|valid| X[Push to customCategories]
    X --> Y[Persist customCategories]
    Y --> F
```

---

## Components and Interfaces

All components are plain functions that read from or write to the shared `transactions` array and the DOM.

### Storage module

```js
// storage.js-equivalent functions inside app.js

function loadTransactions(): Transaction[]
// Reads 'transactions' key from localStorage.
// Returns parsed array on success, empty array on failure.
// Side-effect: shows warning banner if storage is unavailable or JSON is corrupt.

function saveTransactions(transactions: Transaction[]): void
// Serializes array to JSON and writes to localStorage['transactions'].

function loadTheme(): 'light' | 'dark'
// Reads 'theme' key from localStorage.
// Returns stored value if 'light' or 'dark', otherwise returns 'light'.

function saveTheme(theme: 'light' | 'dark'): void
// Writes theme string to localStorage['theme'].

function loadSortOrder(): SortOrder
// Reads 'sortOrder' key from localStorage.
// Returns parsed SortOrder if valid, otherwise returns null (insertion order).

function saveSortOrder(sortOrder: SortOrder): void
// Writes SortOrder to localStorage['sortOrder'].

function loadCustomCategories(): string[]
// Reads 'customCategories' key from localStorage.
// Returns parsed string array on success, empty array on failure.

function saveCustomCategories(categories: string[]): void
// Writes custom categories array to localStorage['customCategories'].
```

### Form component

Owns the `<form>` element. On submit:
1. Reads name, amount, category values.
2. Validates: all fields non-empty, amount is a finite positive number.
3. On failure: sets an error message in a `<p id="form-error">` element.
4. On success: creates a `Transaction`, calls `addTransaction(t)`, resets the form.

### Transaction list component

```js
function renderList(transactions: Transaction[], sortOrder: SortOrder): void
// Sorts a copy of transactions according to sortOrder, then clears and rebuilds
// the <ul id="transaction-list">.
// Each <li> shows name, amount, category, and a delete <button data-id="...">.
// If transactions is empty, renders a single <li class="empty-state"> message.
```

### Sort controls component

Sort controls sit above the transaction list. They consist of a `<select>` (or pair of buttons) for choosing the sort field (amount / category) and direction (asc / desc).

```js
function applySortOrder(order: SortOrder): void
// Updates the module-level sortOrder variable, persists it, and calls renderList.

function sortTransactions(transactions: Transaction[], order: SortOrder): Transaction[]
// Returns a new sorted array without mutating the original.
// order === null → insertion order (original array order).
// order.field === 'amount' → numeric sort by amount.
// order.field === 'category' → alphabetical sort by category string.
```

### Theme toggle component

A single `<button id="theme-toggle">` (or `<input type="checkbox">`) in the page header.

```js
function applyTheme(theme: 'light' | 'dark'): void
// Sets data-theme="light|dark" on <html> (or <body>).
// CSS custom properties keyed on [data-theme] handle all color changes.

function toggleTheme(): void
// Reads current theme, flips it, calls applyTheme, persists via saveTheme.
```

CSS variables approach (no class toggling needed):
```css
:root { --bg: #f5f5f5; --fg: #222; ... }
[data-theme="dark"] { --bg: #1a1a1a; --fg: #eee; ... }
body { background: var(--bg); color: var(--fg); }
```

### Custom category component

A small inline form (separate from the transaction form) with a text input and an "Add Category" button.

```js
function addCustomCategory(name: string): void
// Validates name (non-empty after trim, case-insensitive unique across all categories).
// On success: pushes to customCategories array, persists, re-populates category selector.
// On failure: writes error to #category-error element.

function populateCategorySelector(defaultCategories: string[], customCategories: string[]): void
// Clears and rebuilds all <option> elements in <select id="category">.
// Default categories always appear first, custom categories appended after.
```

### Balance component

```js
function renderBalance(transactions: Transaction[]): void
// Sums all transaction amounts and writes to <span id="balance-amount">.
```

### Chart component

```js
function renderChart(transactions: Transaction[], allCategories: string[]): void
// Aggregates amounts by category across ALL categories (default + custom).
// If no transactions: destroys existing chart instance and shows placeholder text.
// Otherwise: creates or updates a Chart.js Pie chart on <canvas id="spending-chart">.
```

Chart.js is loaded via CDN `<script>` tag in `index.html`. The chart instance is held in a module-level variable so it can be `.destroy()`-ed before re-creation to avoid the "canvas already in use" warning.

### Controller

```js
function addTransaction(transaction: Transaction): void
// Pushes to array, saves, re-renders all three views (using current sortOrder).

function deleteTransaction(id: string): void
// Filters array, saves, re-renders all three views (using current sortOrder).
```

Event delegation on the list `<ul>` handles delete clicks — no per-item listener attachment.

---

## Data Models

### Transaction

```ts
interface Transaction {
  id: string;        // crypto.randomUUID() or Date.now().toString() fallback
  name: string;      // non-empty, user-supplied item name
  amount: number;    // positive finite number (euros / dollars, no currency conversion)
  category: string;  // one of the default categories or a user-defined custom category
}
```

### SortOrder

```ts
type SortField = 'amount' | 'category';
type SortDirection = 'asc' | 'desc';

interface SortOrder {
  field: SortField;
  direction: SortDirection;
}
// null means insertion order (no explicit sort applied)
type ActiveSortOrder = SortOrder | null;
```

### Storage schema

Four independent Local Storage keys:

| Key | Type | Description |
|---|---|---|
| `"transactions"` | `Transaction[]` | All recorded transactions |
| `"theme"` | `"light" \| "dark"` | Active color theme preference |
| `"sortOrder"` | `SortOrder \| null` | Active sort preference |
| `"customCategories"` | `string[]` | User-defined category names |

```json
// localStorage["transactions"]
[
  { "id": "1720000000000", "name": "Lunch", "amount": 12.5, "category": "Food" },
  { "id": "1720000001000", "name": "Bus pass", "amount": 30, "category": "Transport" }
]

// localStorage["theme"]
"dark"

// localStorage["sortOrder"]
{ "field": "amount", "direction": "desc" }

// localStorage["customCategories"]
["Groceries", "Healthcare"]
```

On load, each key is read independently. Parse failures fall back to safe defaults (empty array / `"light"` / `null`).

### Chart data shape (derived, not stored)

```ts
interface CategoryTotals {
  [category: string]: number;  // dynamic — includes default + custom categories
}
```

Computed on every render by reducing the `transactions` array over all known categories (default + custom). Never persisted separately.


---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid transaction add round-trip

*For any* valid transaction (non-empty name, positive finite amount, valid category), after calling `addTransaction`, the transaction should appear in the array returned by `loadTransactions()` and be present in the rendered list DOM.

**Validates: Requirements 1.2, 6.1**

---

### Property 2: Invalid input rejection leaves storage unchanged

*For any* form submission where at least one field is empty, or the amount is non-positive, zero, or non-numeric, the validation function should return an error and the transactions array in Storage should remain identical to its state before the submission attempt.

**Validates: Requirements 1.3, 1.4**

---

### Property 3: List renders all transaction fields

*For any* non-empty array of transactions, the rendered transaction list should contain exactly one list item per transaction, and each item's text content should include that transaction's name, amount, and category.

**Validates: Requirements 2.1, 3.1**

---

### Property 4: Delete removes transaction from storage and all views

*For any* array of transactions and any transaction within it, after calling `deleteTransaction(id)`, the transaction with that id should not appear in `loadTransactions()`, the rendered list, the computed balance, or the chart data.

**Validates: Requirements 3.2, 6.2**

---

### Property 5: Balance equals sum of all transaction amounts

*For any* array of transactions, the value displayed in the balance element should equal the arithmetic sum of all `amount` fields in the array (including after any add or delete operation).

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 6: Chart data matches category totals

*For any* array of transactions and any set of categories (default and custom), the data values passed to the Chart.js instance should equal the sum of amounts grouped by category, matching what a direct reduce over the array produces. Categories with no transactions should contribute zero.

**Validates: Requirements 5.1, 5.2, 5.3, 10.7**

---

### Property 7: Storage round-trip preserves all transactions

*For any* array of transactions, calling `saveTransactions(arr)` followed by `loadTransactions()` should return an array that is deeply equal to `arr`.

**Validates: Requirements 6.3**

---

### Property 8: Theme persistence round-trip

*For any* theme value (`'light'` or `'dark'`), calling `saveTheme(theme)` followed by `loadTheme()` should return the same theme value. On app load with a persisted theme, `applyTheme` should set the matching `data-theme` attribute on the document root.

**Validates: Requirements 8.2, 8.3, 8.4**

---

### Property 9: Sort order correctness

*For any* non-empty array of transactions and any valid `SortOrder`, the array returned by `sortTransactions(transactions, order)` should satisfy the ordering invariant: for every adjacent pair `[a, b]`, `a[field] <= b[field]` (ascending) or `a[field] >= b[field]` (descending), where string comparison is used for `category` and numeric comparison for `amount`.

**Validates: Requirements 9.2**

---

### Property 10: Sort order preserved across mutations

*For any* active `SortOrder` and any sequence of add or delete operations, the rendered transaction list should remain sorted according to that `SortOrder` after each mutation.

**Validates: Requirements 9.3**

---

### Property 11: Sort order persistence round-trip

*For any* `SortOrder` value, calling `saveSortOrder(order)` followed by `loadSortOrder()` should return a value deeply equal to `order`.

**Validates: Requirements 9.4, 9.5**

---

### Property 12: Custom category add round-trip

*For any* valid custom category name (non-empty, non-duplicate), after calling `addCustomCategory(name)`, the name should appear in `loadCustomCategories()` and as an `<option>` in the category selector.

**Validates: Requirements 10.2, 10.5, 10.6**

---

### Property 13: Invalid custom category rejected

*For any* string that is empty, whitespace-only, or case-insensitively identical to an existing category, calling `addCustomCategory(name)` should leave the custom categories array unchanged and display a validation error.

**Validates: Requirements 10.3, 10.4**

---

## Error Handling

| Scenario | Handling |
|---|---|
| Empty name field on submit | Inline error message in `#form-error`; form not submitted |
| Empty amount field on submit | Inline error message; form not submitted |
| Non-positive or non-numeric amount | Inline error message; form not submitted |
| `localStorage` unavailable (SecurityError) | `loadTransactions` returns `[]`; non-blocking warning banner shown |
| `localStorage` contains corrupt JSON | `JSON.parse` wrapped in try/catch; returns `[]`; warning banner shown |
| Chart.js CDN fails to load | `renderChart` guards with `typeof Chart !== 'undefined'`; chart area shows fallback text |
| `crypto.randomUUID` unavailable | Falls back to `Date.now().toString() + Math.random()` for id generation |
| Empty or whitespace-only custom category name | Inline error in `#category-error`; category not added |
| Duplicate custom category name (case-insensitive) | Inline error in `#category-error`; category not added |
| Corrupt `theme` value in localStorage | `loadTheme` returns `'light'` as safe default |
| Corrupt `sortOrder` value in localStorage | `loadSortOrder` returns `null` (insertion order) as safe default |
| Corrupt `customCategories` value in localStorage | `loadCustomCategories` returns `[]` as safe default |

Error messages are written to a single `#form-error` paragraph element (transaction form) or `#category-error` paragraph element (custom category form), each cleared on each new submission attempt. The storage warning uses a separate `#storage-warning` banner that is shown once on load and does not block interaction.

---

## Testing Strategy

### Dual approach

Both unit tests and property-based tests are required. They are complementary:
- Unit tests cover specific examples, edge cases, and integration points.
- Property tests verify universal correctness across randomized inputs.

### Property-based testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript, no build tools required — can be loaded via CDN in a test HTML file, or run with Node + `npx`).

Each property test runs a minimum of **100 iterations**.

Every test must include a comment tag in the format:
```
// Feature: vanilla-web-app, Property N: <property text>
```

| Property | Test description | fast-check arbitraries |
|---|---|---|
| P1 | Add valid transaction → appears in storage and list | `fc.record({ name: fc.string({minLength:1}), amount: fc.float({min:0.01, max:9999}), category: fc.constantFrom('Food','Transport','Fun') })` |
| P2 | Invalid input → storage unchanged | `fc.oneof(emptyFieldArb, nonPositiveAmountArb, nonNumericAmountArb)` |
| P3 | List renders all fields | `fc.array(transactionArb, {minLength:1})` |
| P4 | Delete → removed from all views | `fc.array(transactionArb, {minLength:1})` + pick random index |
| P5 | Balance = sum of amounts | `fc.array(transactionArb)` |
| P6 | Chart data = category totals (default + custom) | `fc.array(transactionArb)` + `fc.array(fc.string({minLength:1}))` for custom categories |
| P7 | Transactions storage round-trip | `fc.array(transactionArb)` |
| P8 | Theme persistence round-trip | `fc.constantFrom('light', 'dark')` |
| P9 | Sort order correctness | `fc.array(transactionArb, {minLength:1})` + `fc.record({ field: fc.constantFrom('amount','category'), direction: fc.constantFrom('asc','desc') })` |
| P10 | Sort order preserved across mutations | `fc.array(transactionArb, {minLength:1})` + sortOrderArb + sequence of add/delete ops |
| P11 | Sort order persistence round-trip | `fc.record({ field: fc.constantFrom('amount','category'), direction: fc.constantFrom('asc','desc') })` |
| P12 | Custom category add round-trip | `fc.string({minLength:1})` filtered to non-duplicate |
| P13 | Invalid custom category rejected | `fc.oneof(fc.constant(''), fc.string().filter(s => s.trim() === ''), existingCategoryArb)` |

### Unit tests (examples and edge cases)

- Empty transaction list renders empty-state message (Requirement 2.2)
- Empty transaction list shows chart placeholder (Requirement 5.4)
- Corrupt localStorage JSON → empty state + warning banner visible (Requirement 6.4)
- Unavailable localStorage → empty state + warning banner visible (Requirement 6.4)
- Form error element is cleared before each new validation attempt
- Balance displays `0` when no transactions exist
- No theme in localStorage → defaults to light mode (Requirement 8.5, edge case)
- No sortOrder in localStorage → insertion order preserved (Requirement 9.6, edge case)
- Theme toggle button flips theme from light → dark and dark → light
- Sort controls exist in DOM above transaction list (Requirement 9.1, example)
- Custom category input exists in DOM (Requirement 10.1, example)
- Custom category appears in chart data after being added (Requirement 10.7)

### Test file structure

```
tests/
  unit.test.js       — example-based and edge-case tests
  property.test.js   — fast-check property tests
```

Tests import functions directly from `js/app.js` (exported via `module.exports` when running under Node). For DOM-dependent tests, use [jsdom](https://github.com/jsdom/jsdom) or run in a browser test harness.
