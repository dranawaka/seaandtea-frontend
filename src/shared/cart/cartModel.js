export const CART_STORAGE_KEY = 'seaandtea_cart_v1';

export function formatMoney(amount, currency = 'USD') {
  const value = Number(amount) || 0;
  const digits = Number.isInteger(value) ? 0 : 2;
  const code = currency || 'USD';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(value);
  } catch {
    return `${code} ${value.toFixed(digits)}`;
  }
}

export function productKey(id) {
  return `product:${id}`;
}

export function ticketKey(slug, occurrenceId) {
  return `ticket:${slug}:${occurrenceId || 'general'}`;
}

export function readStoredCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.key) : [];
  } catch {
    return [];
  }
}

export function writeStoredCart(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Private mode can reject storage. The cart still works for this visit.
  }
}

export function productItem(product, quantity = 1) {
  const id = product.id;
  return {
    key: productKey(id),
    kind: 'product',
    refId: id,
    title: product.title || product.name || 'Product',
    subtitle: product.subtitle || 'Shop',
    image: product.image || '',
    price: Number(product.price) || 0,
    currency: 'USD',
    quantity: Number(quantity) || 1,
    cartItemId: null,
    href: '/shop'
  };
}

export function buildTicketItem({ slug, name, image, price, currency, occurrenceId, subtitle, quantity = 1 }) {
  const amount = Number(price);
  if (!slug || !Number.isFinite(amount) || amount <= 0) return null;
  return {
    key: ticketKey(slug, occurrenceId),
    kind: 'ticket',
    refId: slug,
    title: name || 'Event ticket',
    subtitle: subtitle || 'Event ticket',
    image: image || '',
    price: amount,
    currency: (currency || 'LKR').toUpperCase(),
    quantity: Number(quantity) || 1,
    cartItemId: null,
    href: `/events/${slug}`
  };
}

export function mapApiItem(item) {
  return {
    key: productKey(item.productId),
    kind: 'product',
    refId: item.productId,
    title: item.productName || 'Product',
    subtitle: 'Shop',
    image: item.imageUrl || '',
    price: Number(item.unitPrice) || 0,
    currency: 'USD',
    quantity: Number(item.quantity) || 1,
    cartItemId: item.cartItemId,
    href: '/shop'
  };
}

export function mergeApiProducts(data, previous = []) {
  const tickets = previous.filter((item) => item.kind === 'ticket');
  const products = (data?.items || []).map(mapApiItem);
  return [...products, ...tickets];
}

export function upsertItem(items, nextItem) {
  const index = items.findIndex((item) => item.key === nextItem.key);
  if (index === -1) return [...items, nextItem];
  const copy = items.slice();
  const current = copy[index];
  copy[index] = {
    ...current,
    ...nextItem,
    quantity: (Number(current.quantity) || 0) + (Number(nextItem.quantity) || 0),
    cartItemId: nextItem.cartItemId || current.cartItemId
  };
  return copy;
}

export function setItemQuantity(items, key, quantity) {
  const nextQuantity = Number(quantity);
  if (!Number.isFinite(nextQuantity) || nextQuantity <= 0) {
    return items.filter((item) => item.key !== key);
  }
  return items.map((item) => (item.key === key ? { ...item, quantity: nextQuantity } : item));
}

export function totalsByCurrency(items) {
  const totals = new Map();
  items.forEach((item) => {
    const currency = item.currency || 'USD';
    const line = (Number(item.price) || 0) * (Number(item.quantity) || 0);
    totals.set(currency, (totals.get(currency) || 0) + line);
  });
  return [...totals.entries()].map(([currency, amount]) => ({ currency, amount }));
}

export function itemCount(items) {
  return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

export function unsyncedProducts(stored, serverItems) {
  const serverIds = new Set((serverItems || []).map((item) => Number(item.productId)));
  return stored.filter((item) => item.kind === 'product' && item.refId != null && !serverIds.has(Number(item.refId)));
}
