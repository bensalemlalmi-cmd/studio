export type User = {
  id: string;
  username: string;
  email: string;
  role: 'Admin' | 'Employé';
  warehouse?: string;
};

export type SessionPayload = {
  user: User;
  expires: Date;
};

export type Store = {
  id: string;
  storeName: string;
};

export type Unit = {
  id: string;
  name: string;
};

export type InventoryItem = {
  id: string;
  itemName: string;
  brand?: string;
  category: string;
  ref?: string;
  barcode: string;
  qty: number;
  pmp: number; // price
  warehouse: string;
  supplier?: string;
  entryDate: string;
  imagePath?: string;
  imageHint?: string;
  minStock: number;
  maxStock?: number;
  unit: string;
  notes?: string;
};

export type Beneficiary = {
  id: string;
  name: string;
};

export type Vehicle = {
  id: string;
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
  sequentialId: number;
  year: number;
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
  id: string;
  name: string;
};

export type PurchaseOrderItem = {
  id: string; // This can be a temporary client-side ID
  itemName: string;
  category: string;
  reference: string;
  quantity: number;
  unit: string;
  vehicleRegistration: string;
};

export type PurchaseOrder = {
  id: string;
  date: Date;
  items: PurchaseOrderItem[];
  warehouseId: string;
  status: 'pending' | 'completed';
  sequentialId: number;
  year: number;
};

export type SupplierInvoiceItem = {
  id: string; // This can be a temporary client-side ID
  itemName: string;
  category: string;
  reference: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  minStock?: number;
  receptionHistory: {
    date: string;
    quantity: number;
  }[];
};

export type SupplierInvoice = {
  id: string;
  supplierName: string;
  invoiceNumber: string;
  invoiceDate: Date;
  items: SupplierInvoiceItem[];
  warehouseId: string;
  status: 'pending-reception' | 'partially-received' | 'completed';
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
    id: string;
    name: string;
    category: string;
    unit: string;
    pmp: number;
    systemQty: number;
    countedQty: number;
    difference: number;
};

export type InventoryCountReport = {
    id?: string;
    date: Date;
    warehouseName: string;
    items: CountedItemForReport[];
    totalDifferenceValue: number;
};
