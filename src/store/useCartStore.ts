import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CartItem, MenuItem } from "@/types";

interface CartState {
  tableNumber: string;
  items: CartItem[];
  setTableNumber: (table: string) => void;
  addItem: (menu: MenuItem) => void;
  decreaseItem: (id: string) => void;
  clearCart: () => void;
  getTotalPrice: () => number;
  getTotalItems: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      tableNumber: "01",
      items: [],
      setTableNumber: (table) => set({ tableNumber: table }),
      addItem: (menu) => {
        const current = get().items;
        const existing = current.find((item) => item.id === menu.id);
        if (existing) {
          set({
            items: current.map((item) => (item.id === menu.id ? { ...item, quantity: item.quantity + 1 } : item)),
          });
        } else {
          set({ items: [...current, { ...menu, quantity: 1 }] });
        }
      },
      decreaseItem: (id) => {
        const current = get().items;
        const existing = current.find((item) => item.id === id);
        if (!existing) return;
        if (existing.quantity === 1) {
          set({ items: current.filter((item) => item.id !== id) });
        } else {
          set({
            items: current.map((item) => (item.id === id ? { ...item, quantity: item.quantity - 1 } : item)),
          });
        }
      },
      clearCart: () => set({ items: [] }),
      getTotalPrice: () => get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      getTotalItems: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    { name: "foodie-qr-cart" },
  ),
);
