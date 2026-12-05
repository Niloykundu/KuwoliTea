"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface CartItem {
  product_id: number;
  name: string;
  sku: string;
  weight: string;
  selected_weight?: string;
  category: string;
  price: number;
  image_url: string;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  lastAddedName: string | null;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQuantity: (productId: number, quantity: number, selectedWeight?: string) => void;
  removeItem: (productId: number, selectedWeight?: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [lastAddedName, setLastAddedName] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/cart")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.items)) {
          setItems(data.items);
        }
      })
      .catch(() => { });
  }, []);

  const playAddToCartSound = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [587.33, 880.0];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + idx * 0.06;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.1, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.2);
      });
    } catch {
      // ignore audio errors if blocked by browser policy
    }
  };

  const addItem = (item: Omit<CartItem, "quantity">, qty = 1) => {
    playAddToCartSound();
    const weightKey = item.selected_weight ?? "";
    setItems((prev) => {
      const existing = prev.find(
        (i) => i.product_id === item.product_id && (i.selected_weight ?? "") === weightKey
      );
      if (existing) {
        return prev.map((i) =>
          i.product_id === item.product_id && (i.selected_weight ?? "") === weightKey
            ? { ...i, quantity: i.quantity + qty }
            : i
        );
      }
      return [...prev, { ...item, selected_weight: weightKey, quantity: qty }];
    });

    setLastAddedName(`${item.name} (${item.weight})`);
    setTimeout(() => {
      setLastAddedName((curr) => (curr === `${item.name} (${item.weight})` ? null : curr));
    }, 2400);

    fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: item.product_id,
        quantity: qty,
        selected_weight: weightKey,
        unit_price: item.price,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.items)) setItems(data.items);
      })
      .catch(() => { });
  };

  const updateQuantity = (productId: number, quantity: number, selectedWeight?: string) => {
    if (quantity <= 0) {
      removeItem(productId, selectedWeight);
      return;
    }

    setItems((prev) =>
      prev.map((i) =>
        i.product_id === productId &&
        (selectedWeight === undefined || (i.selected_weight ?? "") === selectedWeight)
          ? { ...i, quantity }
          : i
      )
    );

    fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_id: productId, quantity, selected_weight: selectedWeight }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.items)) setItems(data.items);
      })
      .catch(() => { });
  };

  const removeItem = (productId: number, selectedWeight?: string) => {
    setItems((prev) =>
      prev.filter(
        (i) =>
          !(
            i.product_id === productId &&
            (selectedWeight === undefined || (i.selected_weight ?? "") === selectedWeight)
          )
      )
    );

    const qs =
      selectedWeight !== undefined
        ? `?productId=${productId}&selectedWeight=${encodeURIComponent(selectedWeight)}`
        : `?productId=${productId}`;
    fetch(`/api/cart${qs}`, { method: "DELETE" })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.items)) setItems(data.items);
      })
      .catch(() => { });
  };

  const clearCart = () => {
    setItems([]);
    fetch("/api/cart", { method: "DELETE" }).catch(() => { });
  };

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        lastAddedName,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
