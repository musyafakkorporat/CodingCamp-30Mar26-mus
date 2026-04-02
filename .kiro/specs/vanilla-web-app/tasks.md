  # Implementation Plan: Vanilla Web App — Expense Tracker MVP

## Overview

Implement the expense tracker as three files (`index.html`, `css/style.css`, `js/app.js`) with no build tools. Each task builds incrementally toward a fully wired, working app.

## Tasks

- [x] 1. Scaffold project structure
  - Create `index.html` with the full HTML skeleton: `<form>` with name/amount/category fields and a submit button, `<p id="form-error">`, `<div id="storage-warning">`, `<span id="balance-amount">`, `<ul id="transaction-list">`, and `<canvas id="spending-chart">`
  - Add `<link>` to `css/style.css` and `<script defer src="js/app.js">` in `index.html`
  - Add Chart.js CDN `<script>` tag before `app.js`
  - Create empty `css/style.css` and `js/app.js` files
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 2. Implement the storage module
  - [x] 2.1 Write `loadTransactions()` and `saveTransactions(transactions)` in `js/app.js`
    - `loadTransactions` reads `localStorage['transactions']`, parses JSON, returns array or `[]` on failure, shows `#storage-warning` on error
    - `saveTransactions` serializes to JSON and writes to `localStorage['transactions']`
    - Guard both functions with try/catch for `SecurityError` and corrupt JSON
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [x] 2.2 Write property test for storage round-trip (Property 7)
    - **Property 7: Storage round-trip preserves all transactions**
    - **Validates: Requirements 6.3**
    - Use `fc.array(transactionArb)` — call `saveTransactions` then `loadTransactions`, assert deep equality

- [x] 3. Implement form validation and transaction creation
  - [x] 3.1 Write the form submit handler in `js/app.js`
    - Read name, amount, category from form fields
    - Validate: all fields non-empty, amount is a finite positive number
    - On failure: write error message to `#form-error`, return early
    - On success: generate id via `crypto.randomUUID()` with `Date.now()+Math.random()` fallback, clear `#form-error`, call `addTransaction(transaction)`, reset form
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [x] 3.2 Write property test for invalid input rejection (Property 2)
    - **Property 2: Invalid input rejection leaves storage unchanged**
    - **Validates: Requirements 1.3, 1.4**
    - Use `fc.oneof(emptyFieldArb, nonPositiveAmountArb, nonNumericAmountArb)` — assert storage is unchanged after failed validation

  - [x] 3.3 Write property test for valid transaction add round-trip (Property 1)
    - **Property 1: Valid transaction add round-trip**
    - **Validates: Requirements 1.2, 6.1**
    - Use `fc.record({ name: fc.string({minLength:1}), amount: fc.float({min:0.01, max:9999}), category: fc.constantFrom('Food','Transport','Fun') })` — assert transaction appears in `loadTransactions()` result

- [x] 4. Implement transaction list rendering
  - [x] 4.1 Write `renderList(transactions)` in `js/app.js`
    - Clear and rebuild `<ul id="transaction-list">`
    - Each `<li>` shows name, amount, category, and a `<button data-id="...">Delete</button>`
    - If array is empty, render a single `<li class="empty-state">` with a no-transactions message
    - _Requirements: 2.1, 2.2, 3.1_

  - [x] 4.2 Write property test for list rendering (Property 3)
    - **Property 3: List renders all transaction fields**
    - **Validates: Requirements 2.1, 3.1**
    - Use `fc.array(transactionArb, {minLength:1})` — assert one `<li>` per transaction, each containing name, amount, and category

  - [x] 4.3 Write unit test for empty-state rendering
    - Assert that `renderList([])` produces exactly one `<li class="empty-state">` element
    - _Requirements: 2.2_

- [x] 5. Implement balance rendering
  - [x] 5.1 Write `renderBalance(transactions)` in `js/app.js`
    - Sum all `amount` fields and write the result to `<span id="balance-amount">`
    - Display `0` when the array is empty
    - _Requirements: 4.1, 4.2, 4.3_

  - [ ]* 5.2 Write property test for balance correctness (Property 5)
    - **Property 5: Balance equals sum of all transaction amounts**
    - **Validates: Requirements 4.1, 4.2, 4.3**
    - Use `fc.array(transactionArb)` — assert displayed value equals `amounts.reduce((s, t) => s + t.amount, 0)`

- [x] 6. Implement chart rendering
  - [x] 6.1 Write `renderChart(transactions)` in `js/app.js`
    - Aggregate amounts by category (Food, Transport, Fun)
    - Guard with `typeof Chart !== 'undefined'`; show fallback text in chart area if Chart.js is unavailable
    - If array is empty: destroy existing chart instance and show placeholder text
    - Otherwise: destroy existing instance and create a new `Chart` Pie instance on `<canvas id="spending-chart">`
    - Hold chart instance in a module-level variable to enable `.destroy()` before re-creation
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [x] 6.2 Write property test for chart data correctness (Property 6)
    - **Property 6: Chart data matches category totals**
    - **Validates: Requirements 5.1, 5.2, 5.3**
    - Use `fc.array(transactionArb)` — assert chart dataset values equal a direct `reduce` over the array grouped by category

  - [ ]* 6.3 Write unit test for empty chart placeholder
    - Assert that `renderChart([])` shows placeholder text and no Chart instance is active
    - _Requirements: 5.4_

- [ ] 7. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement controller and event wiring
  - [x] 8.1 Write `addTransaction(transaction)` and `deleteTransaction(id)` in `js/app.js`
    - `addTransaction`: push to in-memory `transactions` array, call `saveTransactions`, call `renderList`, `renderBalance`, `renderChart`
    - `deleteTransaction`: filter array by id, call `saveTransactions`, call `renderList`, `renderBalance`, `renderChart`
    - _Requirements: 1.2, 3.2, 4.2, 4.3, 5.2, 5.3, 6.1, 6.2_

  - [x] 8.2 Wire delete via event delegation on `<ul id="transaction-list">`
    - Attach a single `click` listener to the `<ul>`; read `data-id` from the clicked button and call `deleteTransaction(id)`
    - _Requirements: 3.1, 3.2_

  - [ ]* 8.3 Write property test for delete correctness (Property 4)
    - **Property 4: Delete removes transaction from storage and all views**
    - **Validates: Requirements 3.2, 6.2**
    - Use `fc.array(transactionArb, {minLength:1})` + random index pick — assert id absent from `loadTransactions()`, list DOM, balance, and chart data after delete

- [x] 9. Implement page load / init
  - Write an `init()` function that calls `loadTransactions()`, populates the in-memory array, then calls `renderList`, `renderBalance`, and `renderChart`
  - Call `init()` at the bottom of `js/app.js` (runs after `defer` script executes)
  - Attach the form `submit` listener inside `init()`
  - _Requirements: 6.3, 6.4_

- [x] 10. Apply CSS styling
  - Style the layout in `css/style.css`: centered container, form row, scrollable transaction list (max-height + overflow-y), balance display, chart canvas sizing
  - Style `#storage-warning` as a non-blocking banner (hidden by default, shown via a `.visible` class toggled by JS)
  - Style `.empty-state` list item and `#form-error` paragraph
  - _Requirements: 2.1, 7.2_

- [x] 11. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests use [fast-check](https://github.com/dubzzz/fast-check) and require Node + `npx` or a browser test harness with jsdom
- Each property test must include a comment: `// Feature: vanilla-web-app, Property N: <property text>`
- Unit tests live in `tests/unit.test.js`, property tests in `tests/property.test.js`
- All rendering functions do a full re-render of their region on every call — no diffing needed at this scale

- [x] 12. Add HTML markup for theme toggle, sort controls, and custom category form
  - [x] 12.1 Add theme toggle button to `index.html`
    - Add `<button id="theme-toggle">` in the page header (above or beside the `<h1>`)
    - _Requirements: 8.1_

  - [x] 12.2 Add sort controls above the transaction list in `index.html`
    - Add a `<div id="sort-controls">` containing a `<select id="sort-field">` (options: amount, category) and a `<select id="sort-direction">` (options: asc, desc) above `<ul id="transaction-list">`
    - _Requirements: 9.1_

  - [x] 12.3 Add custom category form to `index.html`
    - Add a `<div id="custom-category-section">` with a text `<input id="custom-category-input">`, an "Add Category" `<button id="add-category-btn">`, and a `<p id="category-error">` for validation messages
    - _Requirements: 10.1_

- [x] 13. Add CSS for theme variables, sort controls, and custom category form
  - [x] 13.1 Introduce CSS custom properties for theming in `css/style.css`
    - Define `:root { --bg: #f5f5f5; --fg: #222; --border: #ddd; --card-bg: #fff; ... }` and `[data-theme="dark"] { --bg: #1a1a1a; --fg: #eee; --border: #444; --card-bg: #2a2a2a; ... }`
    - Replace all hard-coded color values in existing rules with the corresponding CSS variables so both themes work without class toggling
    - Style `#theme-toggle` button (positioned in header, minimal padding)
    - _Requirements: 8.1, 8.2_

  - [x] 13.2 Style sort controls and custom category form in `css/style.css`
    - Style `#sort-controls` as a flex row with a small gap, matching the form row aesthetic
    - Style `#custom-category-section` similarly (flex row, input + button)
    - Style `#category-error` to match `#form-error` (red, small font)
    - _Requirements: 9.1, 10.1_

- [x] 14. Implement theme toggle feature in `js/app.js`
  - [x] 14.1 Write `loadTheme()`, `saveTheme(theme)`, and `applyTheme(theme)` in `js/app.js`
    - `loadTheme`: reads `localStorage['theme']`; returns `'light'` if value is not `'light'` or `'dark'`
    - `saveTheme`: writes theme string to `localStorage['theme']`
    - `applyTheme`: sets `document.documentElement.setAttribute('data-theme', theme)` and updates the toggle button label/aria-label
    - _Requirements: 8.2, 8.3, 8.4, 8.5_

  - [x] 14.2 Write `toggleTheme()` and wire the toggle button in `init()`
    - `toggleTheme`: reads current theme from `document.documentElement`, flips it, calls `applyTheme` and `saveTheme`
    - In `init()`: call `applyTheme(loadTheme())` on load; attach `click` listener on `#theme-toggle` to call `toggleTheme()`
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

  - [ ]* 14.3 Write property test for theme persistence round-trip (Property 8)
    - **Property 8: Theme persistence round-trip**
    - **Validates: Requirements 8.2, 8.3, 8.4**
    - Use `fc.constantFrom('light', 'dark')` — call `saveTheme(theme)` then `loadTheme()`, assert returned value equals input

  - [ ]* 14.4 Write unit tests for theme toggle edge cases
    - Assert `loadTheme()` returns `'light'` when localStorage has no `'theme'` key (Requirement 8.5)
    - Assert `loadTheme()` returns `'light'` when localStorage `'theme'` value is corrupt/unexpected
    - Assert `toggleTheme()` flips `'light'` → `'dark'` and `'dark'` → `'light'`
    - _Requirements: 8.2, 8.5_

- [x] 15. Implement sort transactions feature in `js/app.js`
  - [x] 15.1 Write `loadSortOrder()`, `saveSortOrder(order)`, and `sortTransactions(transactions, order)` in `js/app.js`
    - `loadSortOrder`: reads `localStorage['sortOrder']`; returns parsed `SortOrder` if `field` is `'amount'` or `'category'` and `direction` is `'asc'` or `'desc'`; otherwise returns `null`
    - `saveSortOrder`: writes `SortOrder` to `localStorage['sortOrder']`
    - `sortTransactions(transactions, order)`: returns a new sorted array (does not mutate); `null` order → original order; `field === 'amount'` → numeric sort; `field === 'category'` → locale-aware string sort
    - _Requirements: 9.2, 9.4, 9.5, 9.6_

  - [x] 15.2 Write `applySortOrder(order)` and update `renderList` to accept sort order
    - Add module-level `let sortOrder = null`
    - `applySortOrder(order)`: updates `sortOrder`, calls `saveSortOrder`, calls `renderList(transactions, sortOrder)`
    - Update `renderList(txns, order)` to sort a copy of `txns` via `sortTransactions` before rendering
    - Update all `renderList` call sites (`addTransaction`, `deleteTransaction`, `init`) to pass `sortOrder`
    - _Requirements: 9.2, 9.3_

  - [x] 15.3 Wire sort controls in `init()`
    - On load: call `sortOrder = loadSortOrder()` and set the `#sort-field` / `#sort-direction` select values to match
    - Attach `change` listeners on both selects; on change read both values and call `applySortOrder({ field, direction })`
    - _Requirements: 9.1, 9.4, 9.5_

  - [ ]* 15.4 Write property test for sort order correctness (Property 9)
    - **Property 9: Sort order correctness**
    - **Validates: Requirements 9.2**
    - Use `fc.array(transactionArb, {minLength:1})` + `fc.record({ field: fc.constantFrom('amount','category'), direction: fc.constantFrom('asc','desc') })` — assert every adjacent pair in the result satisfies the ordering invariant

  - [ ]* 15.5 Write property test for sort order preserved across mutations (Property 10)
    - **Property 10: Sort order preserved across mutations**
    - **Validates: Requirements 9.3**
    - Use `fc.array(transactionArb, {minLength:1})` + sortOrderArb + a sequence of add/delete operations — assert the rendered list remains sorted after each mutation

  - [ ]* 15.6 Write property test for sort order persistence round-trip (Property 11)
    - **Property 11: Sort order persistence round-trip**
    - **Validates: Requirements 9.4, 9.5**
    - Use `fc.record({ field: fc.constantFrom('amount','category'), direction: fc.constantFrom('asc','desc') })` — call `saveSortOrder(order)` then `loadSortOrder()`, assert deep equality

  - [ ]* 15.7 Write unit tests for sort edge cases
    - Assert `loadSortOrder()` returns `null` when no key is in localStorage (Requirement 9.6)
    - Assert sort controls exist in DOM above the transaction list (Requirement 9.1)
    - _Requirements: 9.1, 9.6_

- [x] 16. Implement custom categories feature in `js/app.js`
  - [x] 16.1 Write `loadCustomCategories()`, `saveCustomCategories(categories)`, and `populateCategorySelector(defaultCategories, customCategories)` in `js/app.js`
    - `loadCustomCategories`: reads `localStorage['customCategories']`; returns parsed string array or `[]` on failure
    - `saveCustomCategories`: writes array to `localStorage['customCategories']`
    - `populateCategorySelector`: clears and rebuilds all `<option>` elements in `<select id="category">`; default categories first, custom categories appended after
    - _Requirements: 10.5, 10.6_

  - [x] 16.2 Write `addCustomCategory(name)` in `js/app.js`
    - Trim the input; if empty/whitespace-only, write error to `#category-error` and return
    - Check case-insensitive uniqueness against default categories + existing custom categories; if duplicate, write error to `#category-error` and return
    - On success: push to `customCategories` array, call `saveCustomCategories`, call `populateCategorySelector`, clear `#category-error`
    - _Requirements: 10.2, 10.3, 10.4_

  - [x] 16.3 Update `renderChart` to include custom categories
    - Accept `customCategories` parameter (or read from module-level variable)
    - Build `totals` object from all categories (default + custom) before aggregating
    - Pass all category labels and data values to the Chart.js instance
    - _Requirements: 10.7, 5.1, 5.2, 5.3_

  - [x] 16.4 Wire custom category form and update `init()` for custom categories
    - Add module-level `let customCategories = []`
    - In `init()`: call `customCategories = loadCustomCategories()` and `populateCategorySelector(DEFAULT_CATEGORIES, customCategories)`
    - Attach `click` listener on `#add-category-btn`; read `#custom-category-input` value and call `addCustomCategory(name)`
    - Update `addTransaction`, `deleteTransaction`, and `renderChart` call sites to pass `customCategories`
    - _Requirements: 10.1, 10.2, 10.5, 10.6_

  - [ ]* 16.5 Write property test for custom category add round-trip (Property 12)
    - **Property 12: Custom category add round-trip**
    - **Validates: Requirements 10.2, 10.5, 10.6**
    - Use `fc.string({minLength:1})` filtered to non-duplicate — call `addCustomCategory(name)`, assert name appears in `loadCustomCategories()` and as an `<option>` in `#category`

  - [ ]* 16.6 Write property test for invalid custom category rejected (Property 13)
    - **Property 13: Invalid custom category rejected**
    - **Validates: Requirements 10.3, 10.4**
    - Use `fc.oneof(fc.constant(''), fc.string().filter(s => s.trim() === ''), existingCategoryArb)` — assert `customCategories` array is unchanged and `#category-error` is non-empty

  - [ ]* 16.7 Write unit tests for custom category edge cases
    - Assert custom category input and button exist in DOM (Requirement 10.1)
    - Assert custom category appears in chart data after being added (Requirement 10.7)
    - _Requirements: 10.1, 10.7_

  - [x] 16.8 Update property test for chart data (Property 6) to cover custom categories
    - Extend the existing Property 6 test to pass a `customCategories` array and assert chart totals include custom category amounts
    - **Validates: Requirements 5.1, 5.2, 5.3, 10.7**

- [x] 17. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
