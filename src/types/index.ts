export type OrderStatus = 'paid' | 'preparing' | 'ready' | 'completed';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: 'Makanan' | 'Minuman' | 'Snack' | string;
  image_url: string;
  is_available: boolean;
  created_at?: string;
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export interface Order {
  id: string;
  table_number: string;
  customer_name: string;
  notes?: string | null;
  items: CartItem[];
  total_price: number;
  payment_method: string;
  status: OrderStatus;
  created_at: string;
}