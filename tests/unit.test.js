const { renderList } = require('../js/app.js');

describe('renderList - empty state', () => {
  beforeEach(() => {
    document.body.innerHTML = `<ul id="transaction-list"></ul>`;
  });

  // Validates: Requirements 2.2
  test('renderList([]) produces exactly one <li class="empty-state"> element', () => {
    renderList([]);

    const list = document.getElementById('transaction-list');
    const emptyItems = list.querySelectorAll('li.empty-state');

    expect(emptyItems.length).toBe(1);
  });
});
