export type User = {
  id: number;
  username: string;
  password?: string;
  role: 'Admin' | 'Employé';
  warehouse?: string;
};

export type SessionPayload = {
  user: Omit<User, 'password'>;
  expires: Date;
};

export type Store = {
  id: number;
  store_name: string;
  location?: string;
  manager?: string;
  phone?: string;
};

export type InventoryItem = {
  id: number;
  item_name: string;
  category: string;
  ref?: string;
  barcode: string;
  qty: number;
  pmp: number; // price
  warehouse: string;
  supplier?: string;
  entry_date: string;
  image_path?: string;
  image_hint?: string;
  min_stock: number;
  max_stock?: number;
  unit: string;
  notes?: string;
};
