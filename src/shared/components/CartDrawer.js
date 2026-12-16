import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useFeatures } from '../context/FeaturesContext';
import { formatMoney } from '../cart/cartModel';

function CartLine({ item, busy, onQuantity, onRemove }) {
  const line = (Number(item.price) || 0) * (Number(item.quantity) || 0);
  return (
    <div className="flex gap-3 border-b border-gray-100 py-4">
      {item.image ? (
        <img src={item.image} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
      ) : (
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-sand text-primary-700">
          <ShoppingBag className="h-5 w-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <Link to={item.href || '/shop'} className="block truncate text-sm font-semibold text-ink hover:text-primary-700">
          {item.title}
        </Link>
        <p className="mt-0.5 text-xs uppercase tracking-wide text-ink/50">{item.subtitle}</p>
        <p className="mt-1 text-sm text-ink/70">{formatMoney(item.price, item.currency)} each</p>
        <div className="mt-2 flex items-center gap-2">
          <button type="button" className="rounded-full border border-gray-200 p-1 hover:bg-sand disabled:opacity-50" aria-label={`Decrease ${item.title}`} disabled={busy} onClick={() => onQuantity(item.key, item.quantity - 1)}>
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
          <button type="button" className="rounded-full border border-gray-200 p-1 hover:bg-sand disabled:opacity-50" aria-label={`Increase ${item.title}`} disabled={busy} onClick={() => onQuantity(item.key, item.quantity + 1)}>
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="flex flex-col items-end">
        <p className="text-sm font-semibold text-ink">{formatMoney(line, item.currency)}</p>
        <button type="button" className="mt-2 text-red-600 hover:text-red-700 disabled:opacity-50" aria-label={`Remove ${item.title}`} disabled={busy} onClick={() => onRemove(item.key)}>
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function CartBody({ onNavigate }) {
  const { items, totals, busy, updateQuantity, removeItem, closeCart } = useCart();
  const products = items.filter((item) => item.kind === 'product');
  const tickets = items.filter((item) => item.kind === 'ticket');

  if (items.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center text-ink/60">
        <ShoppingBag className="mb-3 h-12 w-12 text-ink/30" />
        <p className="text-base font-semibold text-ink">Your cart is empty</p>
        <p className="mt-1 text-sm">Add a product from the shop, or tickets from an event.</p>
      </div>
    );
  }

  const go = () => {
    closeCart();
    if (onNavigate) onNavigate();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-5">
        {products.length > 0 && (
          <section>
            <h3 className="pt-4 text-xs font-semibold uppercase tracking-[0.16em] text-ink/50">Products</h3>
            {products.map((item) => (
              <CartLine key={item.key} item={item} busy={busy} onQuantity={updateQuantity} onRemove={removeItem} />
            ))}
          </section>
        )}
        {tickets.length > 0 && (
          <section>
            <h3 className="pt-4 text-xs font-semibold uppercase tracking-[0.16em] text-ink/50">Event tickets</h3>
            {tickets.map((item) => (
              <CartLine key={item.key} item={item} busy={busy} onQuantity={updateQuantity} onRemove={removeItem} />
            ))}
          </section>
        )}
      </div>
      <div className="border-t border-gray-200 px-5 py-4">
        <div className="space-y-1">
          {totals.map((total) => (
            <div key={total.currency} className="flex items-center justify-between text-base font-semibold text-ink">
              <span>{totals.length > 1 ? `Total (${total.currency})` : 'Total'}</span>
              <span>{formatMoney(total.amount, total.currency)}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-ink/60">
          This cart keeps the products and event tickets you want. Payment is not taken on the site yet.
        </p>
        <Link to="/shop" onClick={go} className="mt-4 inline-flex w-full items-center justify-center rounded-full border border-gray-300 py-3 text-sm font-semibold text-ink hover:bg-sand">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

const CartDrawer = () => {
  const { isOpen: open, closeCart, itemCount } = useCart();
  const { cart } = useFeatures();
  const isOpen = open && cart;

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') closeCart();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close cart" onClick={closeCart} />
      <div role="dialog" aria-modal="true" aria-labelledby="cart-title" className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 id="cart-title" className="font-display text-2xl text-ink">Cart ({itemCount})</h2>
          <button type="button" onClick={closeCart} className="rounded-full p-2 text-ink/60 hover:bg-sand hover:text-ink" aria-label="Close cart">
            <X className="h-5 w-5" />
          </button>
        </div>
        <CartBody />
      </div>
    </div>
  );
};

export default CartDrawer;
