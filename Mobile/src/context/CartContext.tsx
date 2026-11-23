import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Food } from '../types';

export interface CartItem {
  food: Food;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  quantityOf: (foodId: number) => number;
  add: (food: Food) => void;
  remove: (foodId: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const MAX_PER_ITEM = 20;

/** Carrinho de lanches/combos (fica só na memória do app). */
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const add = useCallback((food: Food) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.food.id === food.id);
      if (!existing) return [...prev, { food, quantity: 1 }];
      return prev.map((i) =>
        i.food.id === food.id ? { ...i, quantity: Math.min(MAX_PER_ITEM, i.quantity + 1) } : i,
      );
    });
  }, []);

  const remove = useCallback((foodId: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.food.id === foodId ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      total: items.reduce((sum, i) => sum + i.quantity * i.food.price, 0),
      quantityOf: (foodId) => items.find((i) => i.food.id === foodId)?.quantity ?? 0,
      add,
      remove,
      clear,
    }),
    [items, add, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart deve ser usado dentro de <CartProvider>');
  return ctx;
}
