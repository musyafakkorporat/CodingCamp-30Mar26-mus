# Requirements Document

## Introduction

A personal expense tracker web app built with vanilla HTML, CSS, and JavaScript. Users can log transactions by name, amount, and category, view a running total balance, and see a pie chart of spending by category. All data is stored client-side using the browser's Local Storage API.

## Glossary

- **App**: The expense tracker single-page web application.
- **Transaction**: A single expense entry recorded by the user, consisting of a name, amount, and category.
- **Category**: A classification for a transaction. The default set is: Food, Transport, Fun. Users may add custom categories.
- **Custom_Category**: A user-defined category name added beyond the default set.
- **Balance**: The sum of all transaction amounts currently stored.
- **Storage**: The browser's Local Storage API used to persist all app data.
- **Chart**: The pie chart visualizing spending distribution by category.
- **Theme**: The active color scheme of the App, either light or dark.
- **Sort_Order**: The current ordering applied to the transaction list, either by amount or by category.

---

## Requirements

### Requirement 1: Add a Transaction

**User Story:** As a user, I want to fill in a form with a name, amount, and category and submit it, so that the transaction is added to my list.

#### Acceptance Criteria

1. THE App SHALL provide a form with fields for item name (text), amount (numeric), and category (Food, Transport, Fun).
2. WHEN the user submits the form with all fields filled and a valid positive amount, THE App SHALL add the transaction to Storage and display it in the transaction list.
3. IF the user submits the form with any field empty, THEN THE App SHALL display a validation error and prevent saving.
4. IF the user submits the form with a non-positive or non-numeric amount, THEN THE App SHALL display a validation error and prevent saving.

---

### Requirement 2: View Transaction List

**User Story:** As a user, I want to see a scrollable list of all my transactions, so that I can review what I have recorded.

#### Acceptance Criteria

1. THE App SHALL display all stored transactions in a scrollable list, showing the name, amount, and category for each entry.
2. WHILE no transactions are stored, THE App SHALL display an empty-state message indicating no transactions have been recorded.

---

### Requirement 3: Delete a Transaction

**User Story:** As a user, I want to delete a transaction from the list, so that I can remove incorrect or unwanted entries.

#### Acceptance Criteria

1. THE App SHALL provide a delete action for each transaction in the list.
2. WHEN the user triggers the delete action on a transaction, THE App SHALL remove the transaction from Storage and update the transaction list, balance, and Chart.

---

### Requirement 4: Display Total Balance

**User Story:** As a user, I want to see the total balance at the top of the page, so that I always know my current spending total.

#### Acceptance Criteria

1. THE App SHALL display the sum of all transaction amounts as the total balance at the top of the page.
2. WHEN a transaction is added, THE App SHALL update the displayed balance to reflect the new total.
3. WHEN a transaction is deleted, THE App SHALL update the displayed balance to reflect the new total.

---

### Requirement 5: Visualize Spending by Category

**User Story:** As a user, I want to see a pie chart of my spending broken down by category, so that I can understand where my money is going.

#### Acceptance Criteria

1. THE App SHALL render a pie chart showing the proportion of total spending per Category using Chart.js or an equivalent client-side chart library.
2. WHEN a transaction is added, THE App SHALL update the pie chart to reflect the new spending distribution.
3. WHEN a transaction is deleted, THE App SHALL update the pie chart to reflect the new spending distribution.
4. WHILE no transactions are stored, THE App SHALL display a placeholder state for the pie chart.

---

### Requirement 6: Data Persistence

**User Story:** As a user, I want my transactions to be saved automatically, so that I don't lose my data when I close or refresh the browser.

#### Acceptance Criteria

1. WHEN the user adds a transaction, THE App SHALL immediately write the updated transaction list to Storage.
2. WHEN the user deletes a transaction, THE App SHALL immediately write the updated transaction list to Storage.
3. WHEN the App loads, THE App SHALL read all transactions from Storage and restore the previous list, balance, and Chart state.
4. IF Storage is unavailable or returns a parse error on load, THEN THE App SHALL initialize with an empty state and display a non-blocking warning to the user.

---

### Requirement 8: Dark/Light Mode Toggle

**User Story:** As a user, I want to switch between dark and light color themes, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL provide a toggle control that switches the active Theme between light and dark mode.
2. WHEN the user activates the Theme toggle, THE App SHALL apply the selected Theme to the entire page immediately without a page reload.
3. WHEN the user activates the Theme toggle, THE App SHALL persist the selected Theme to Storage so that the preference is retained across sessions.
4. WHEN the App loads, THE App SHALL read the persisted Theme from Storage and apply it before the page is rendered to the user.
5. IF no Theme preference is found in Storage, THEN THE App SHALL default to the light Theme.

---

### Requirement 9: Sort Transactions

**User Story:** As a user, I want to sort my transaction list by amount or by category, so that I can find and review entries more easily.

#### Acceptance Criteria

1. THE App SHALL provide sort controls above the transaction list that allow the user to sort by amount (ascending or descending) or by category (alphabetical ascending or descending).
2. WHEN the user selects a Sort_Order, THE App SHALL re-render the transaction list in the chosen order immediately.
3. WHILE a Sort_Order is active, THE App SHALL maintain that Sort_Order when new transactions are added or existing transactions are deleted.
4. THE App SHALL persist the active Sort_Order to Storage so that the preference is retained across sessions.
5. WHEN the App loads, THE App SHALL read the persisted Sort_Order from Storage and apply it to the initial transaction list render.
6. IF no Sort_Order preference is found in Storage, THEN THE App SHALL display transactions in the order they were added (insertion order).

---

### Requirement 10: Custom Categories

**User Story:** As a user, I want to add my own categories beyond the default set, so that I can classify transactions in a way that matches my personal spending habits.

#### Acceptance Criteria

1. THE App SHALL provide a form control that allows the user to create a Custom_Category by entering a non-empty name.
2. WHEN the user submits a valid Custom_Category name, THE App SHALL add the Custom_Category to the category selector in the transaction form and make it available for selection immediately.
3. IF the user submits an empty or whitespace-only Custom_Category name, THEN THE App SHALL display a validation error and prevent the category from being created.
4. IF the user submits a Custom_Category name that is identical (case-insensitive) to an existing category, THEN THE App SHALL display a validation error and prevent a duplicate from being created.
5. THE App SHALL persist all Custom_Category entries to Storage so that they are available across sessions.
6. WHEN the App loads, THE App SHALL read all persisted Custom_Category entries from Storage and populate the category selector with both the default categories and any custom ones.
7. THE App SHALL include Custom_Category totals in the spending Chart alongside the default categories.

---

### Requirement 7: Technical Constraints

**User Story:** As a developer, I want the app to use only vanilla web technologies with a simple file structure, so that there are no build tools or framework dependencies.

#### Acceptance Criteria

1. THE App SHALL be implemented using only HTML, CSS, and vanilla JavaScript with no frameworks or build tools.
2. THE App SHALL use a single CSS file located in a `css/` directory.
3. THE App SHALL use a single JavaScript file located in a `js/` directory.
4. THE App SHALL require no backend server and no test setup to run.
