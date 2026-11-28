import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem } from '@/types'

interface CartState {
  items: CartItem[]
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void
  removeItem: (product_id: string, batch_id?: string | null) => void
  updateQuantity: (product_id: string, quantity: number, batch_id?: string | null) => void
  clearCart: () => void
  getTotal: () => number
  getItemCount: () => number
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (incomingItem) => {
        const { product_id, batch_id = null } = incomingItem
        set((state) => {
          const existing = state.items.find(
            (i) => i.product_id === product_id && i.batch_id === batch_id
          )
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.product_id === product_id && i.batch_id === batch_id
                  ? { ...i, quantity: i.quantity + (incomingItem.quantity ?? 1) }
                  : i
              ),
            }
          }
          return {
            items: [
              ...state.items,
              {
                ...incomingItem,
                batch_id,
                quantity: incomingItem.quantity ?? 1,
              },
            ],
          }
        })
      },

      removeItem: (product_id, batch_id = null) => {
        set((state) => ({
          items: state.items.filter(
            (i) => !(i.product_id === product_id && i.batch_id === batch_id)
          ),
        }))
      },

      updateQuantity: (product_id, quantity, batch_id = null) => {
        if (quantity <= 0) {
          get().removeItem(product_id, batch_id)
          return
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.product_id === product_id && i.batch_id === batch_id
              ? { ...i, quantity }
              : i
          ),
        }))
      },

      clearCart: () => set({ items: [] }),

      getTotal: () => {
        return get().items.reduce(
          (sum, item) => sum + item.sell_price * item.quantity,
          0
        )
      },

      getItemCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0)
      },
    }),
    {
      name: 'ada-aja-cart',
    }
  )
)
