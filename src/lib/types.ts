export type User = {
  id: number;
  username: string;
  password: string;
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

export type Unit = {
  id: number;
  name: string;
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

export type Beneficiary = {
  id: number;
  name: string;
};

export type Vehicle = {
  id: number;
  registrationNumber: string;
  type: string;
};

export type DeliveryNoteItem = {
  inventoryItem: InventoryItem;
  quantity: number;
  vehicleRegistration: string;
};

export type DeliveryNote = {
  id: string;
  beneficiary: string;
  date: Date;
  items: DeliveryNoteItem[];
  warehouseId: string;
  status: 'valid' | 'cancelled' | 'partially-cancelled';
};

export type CancellationNote = {
  id: string;
  date: Date;
  originalNoteId: string;
  warehouseId: string;
  reason: string;
  itemsReturned: DeliveryNoteItem[];
  beneficiary: string;
};

export type Supplier = {
  id: number;
  name: string;
};

export type PurchaseOrderItem = {
  id: number;
  itemName: string;
  category: string;
  reference: string;
  quantity: number;
  unit: string;
  unitPrice: number;
};

export type PurchaseOrder = {
  id: string;
  date: Date;
  items: PurchaseOrderItem[];
  warehouseId: string;
  status: 'pending' | 'completed';
};

export type ConsumptionReportItem = {
  itemName: string;
  category: string;
  quantity: number;
  price: number; // pmp at time of consumption
  totalPrice: number;
  unit: string;
  deliveryNoteId: string;
  deliveryNoteDate: Date;
  vehicleRegistration?: string;
  beneficiary: string;
};

export type Report = {
  startDate: Date;
  endDate: Date;
  warehouseName: string;
  filter: {
    type: 'vehicle' | 'item' | 'warehouse' | 'beneficiary';
    value: string;
  };
  items: ConsumptionReportItem[];
  totalConsumptionValue: number;
};

export type WarehouseEvent = {
  date: Date;
  type: 'Entrée' | 'Sortie' | 'Ajustement';
  description: string;
  details: string;
};

export type CountedItemForReport = {
    id: number;
    name: string;
    category: string;
    unit: string;
    pmp: number;
    systemQty: number;
    countedQty: number;
    difference: number;
};

export type InventoryCountReport = {
    date: Date;
    warehouseName: string;
    items: CountedItemForReport[];
    totalDifferenceValue: number;
};
