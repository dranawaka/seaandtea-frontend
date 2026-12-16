import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { addCartItemApi, getCartApi, removeCartItemApi, updateCartItemApi } from '../config/api';
import { useAuth } from './AuthContext';
import { useFeatures } from './FeaturesContext';
import {
  buildTicketItem,
  itemCount,
  mergeApiProducts,
  productItem,
  readStoredCart,
  setItemQuantity,
  totalsByCurrency,
  unsyncedProducts,
  upsertItem,
  writeStoredCart
} from '../cart/cartModel';

const CartContext = createContext(null);

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

export function CartProvider({ children }) {
  const { token } = useAuth();
  const { cart: cartEnabled } = useFeatures();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState(() => readStoredCart());
  const [isOpen, setIsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const commit = useCallback((next) => {
    itemsRef.current = next;
    writeStoredCart(next);
    setItems(next);
  }, []);

  useEffect(() => {
    if (searchParams.get('openCart') !== '1') return undefined;
    setIsOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('openCart');
    setSearchParams(next, { replace: true });
    return undefined;
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    let cancelled = false;

    async function sync() {
      const stored = readStoredCart();
      if (!token || !cartEnabled) {
        if (!cancelled) commit(stored);
        return;
      }
      try {
        let data = await getCartApi(token);
        const pending = unsyncedProducts(stored, data?.items);
        for (const item of pending) {
          data = await addCartItemApi(item.refId, item.quantity, token);
        }
        if (cancelled) return;
        commit(mergeApiProducts(data, stored));
      } catch {
        if (!cancelled) commit(stored);
      }
    }

    sync();
    return () => {
      cancelled = true;
    };
  }, [token, cartEnabled, commit]);

  const applyServerCart = useCallback((data) => {
    commit(mergeApiProducts(data, itemsRef.current));
  }, [commit]);

  const addProduct = useCallback(async (product, quantity = 1) => {
    if (!product || product.inStock === false) return;
    const draft = productItem(product, quantity);
    if (token) {
      try {
        setBusy(true);
        const data = await addCartItemApi(product.id, quantity, token);
        applyServerCart(data);
        setIsOpen(true);
        return;
      } catch {
        // Keep the item locally when the cart API is unavailable.
      } finally {
        setBusy(false);
      }
    }
    commit(upsertItem(itemsRef.current, draft));
    setIsOpen(true);
  }, [token, applyServerCart, commit]);

  const addTicket = useCallback((ticket) => {
    const draft = buildTicketItem(ticket);
    if (!draft) return;
    commit(upsertItem(itemsRef.current, draft));
    setIsOpen(true);
  }, [commit]);

  const updateQuantity = useCallback(async (key, quantity) => {
    const current = itemsRef.current.find((item) => item.key === key);
    if (!current) return;
    if (current.kind === 'product' && token && current.cartItemId) {
      try {
        setBusy(true);
        const data = Number(quantity) <= 0
          ? await removeCartItemApi(current.cartItemId, token)
          : await updateCartItemApi(current.cartItemId, quantity, token);
        if (data) applyServerCart(data);
        else commit(setItemQuantity(itemsRef.current, key, quantity));
        return;
      } catch {
        // Fall through to the local cart.
      } finally {
        setBusy(false);
      }
    }
    commit(setItemQuantity(itemsRef.current, key, quantity));
  }, [token, applyServerCart, commit]);

  const removeItem = useCallback((key) => updateQuantity(key, 0), [updateQuantity]);

  const value = useMemo(() => ({
    items,
    itemCount: itemCount(items),
    totals: totalsByCurrency(items),
    isOpen,
    busy,
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
    addProduct,
    addTicket,
    updateQuantity,
    removeItem
  }), [items, isOpen, busy, addProduct, addTicket, updateQuantity, removeItem]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
