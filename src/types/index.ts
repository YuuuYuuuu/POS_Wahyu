// ─── Enums ──────────────────────────────────────────────────────────────────

export type UserRole = 'owner' | 'kasir'
export type BatchStatus = 'active' | 'expired' | 'depleted'
export type TransactionStatus = 'pending' | 'paid' | 'partial' | 'cancelled'
export type PaymentMethod = 'cash' | 'transfer' | 'qris'
export type ExpiredAlertLevel = 'expired' | 'critical' | 'warning' | 'soon' | 'safe'

// ─── Core Entities ───────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  full_name: string
  role: UserRole
  created_at: Date | string
}

export interface Category {
  id: string
  name: string
  user_id: string
}

export interface Product {
  id: string
  name: string
  category_id: string | null
  category?: Category | null
  sell_price: number
  stock: number
  min_stock: number
  unit: string
  image_url: string | null
  is_active: boolean
  slow_moving_days: number
  user_id: string
  created_at: Date | string
  updated_at: Date | string
}

export interface StockBatch {
  id: string
  product_id: string
  product?: Product
  quantity: number
  remaining_qty: number
  buy_price: number
  expired_date: Date | string | null
  received_date: Date | string
  batch_note: string | null
  status: BatchStatus
  user_id: string
  created_at: Date | string
}

export interface Customer {
  id: string
  name: string
  phone: string | null
  address: string | null
  user_id: string
  created_at: Date | string
}

export interface Transaction {
  id: string
  invoice_number: string
  customer_id: string | null
  customer?: Customer | null
  customer_name: string | null
  status: TransactionStatus
  total_amount: number
  paid_amount: number
  notes: string | null
  user_id: string
  created_at: Date | string
  due_date: Date | string | null
  items?: TransactionItem[]
  payments?: Payment[]
}

export interface TransactionItem {
  id: string
  transaction_id: string
  product_id: string | null
  product?: Product | null
  batch_id: string | null
  batch?: StockBatch | null
  product_name: string
  quantity: number
  unit_price: number
  subtotal: number
}

export interface Payment {
  id: string
  transaction_id: string
  amount: number
  payment_method: PaymentMethod
  notes: string | null
  created_at: Date | string
}

export interface AppSettings {
  id: string
  key: string
  value: string | null
  updated_at: Date | string
  user_id: string | null
}

// ─── Cart Types ───────────────────────────────────────────────────────────────

export interface CartItem {
  product_id: string
  product_name: string
  sell_price: number
  quantity: number
  batch_id: string | null
  unit: string
}

// ─── API Response Helpers ─────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
}
