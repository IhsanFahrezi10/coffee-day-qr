export type OrderStatus = 'paid' | 'preparing' | 'ready' | 'completed';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export interface Order {
  id: string;
  table_number: string;
  customer_name: string;
  items: CartItem[];
  total_price: number;
  payment_method: string;
  status: OrderStatus;
  created_at: string;
}