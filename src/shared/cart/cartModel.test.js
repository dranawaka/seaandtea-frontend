const cart = require('./cartModel');

test('products and event tickets stay as separate lines and totals', () => {
  const withProduct = cart.upsertItem([], cart.productItem({ id: 4, title: 'Ceylon Orange Pekoe', price: 18, image: '' }, 1));
  const withMore = cart.upsertItem(withProduct, cart.productItem({ id: 4, title: 'Ceylon Orange Pekoe', price: 18 }, 1));
  const ticket = cart.buildTicketItem({
    slug: 'perahera',
    name: 'Kandy Perahera',
    price: 5000,
    currency: 'LKR',
    occurrenceId: 9,
    subtitle: 'Event ticket · Sat, 1 Aug 2026',
    quantity: 2
  });
  const items = cart.upsertItem(withMore, ticket);

  expect(items).toHaveLength(2);
  expect(items[0].quantity).toBe(2);
  expect(items[1].kind).toBe('ticket');
  expect(items[1].href).toBe('/events/perahera');
  expect(cart.totalsByCurrency(items)).toEqual([
    { currency: 'USD', amount: 36 },
    { currency: 'LKR', amount: 10000 }
  ]);
  expect(cart.itemCount(items)).toBe(4);
  expect(cart.formatMoney(18, 'USD')).toBe('$18');
  expect(cart.buildTicketItem({ slug: 'free-day', price: 0 })).toBeNull();
});

test('a server cart replaces product lines and keeps tickets', () => {
  const stored = [
    cart.productItem({ id: 1, title: 'Local tea', price: 10 }, 1),
    cart.buildTicketItem({ slug: 'vesak', name: 'Vesak', price: 1000, currency: 'LKR', occurrenceId: 2 })
  ];
  const merged = cart.mergeApiProducts({
    items: [{ productId: 7, productName: 'Silver Tips', unitPrice: 32, quantity: 1, cartItemId: 90, imageUrl: '' }]
  }, stored);

  expect(merged.map((item) => item.key)).toEqual(['product:7', 'ticket:vesak:2']);
  expect(merged[0].cartItemId).toBe(90);
  expect(cart.unsyncedProducts(stored, [{ productId: 7 }])).toHaveLength(1);
  expect(cart.setItemQuantity(merged, 'ticket:vesak:2', 0)).toHaveLength(1);
});
