export type Role = 'super_admin' | 'owner' | 'manager' | 'cashier' | 'waiter' | 'kitchen' | 'inventory';

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  owner: 'Restaurant Owner',
  manager: 'Manager',
  cashier: 'Cashier',
  waiter: 'Waiter',
  kitchen: 'Kitchen Staff',
  inventory: 'Inventory Manager'
};

export interface User { id: string; name: string; email: string; password: string; role: Role; color: string; }
export interface Branch { id: string; name: string; address: string; phone: string; active: boolean; }
export interface Category { id: string; name: string; emoji: string; sortOrder: number; active: boolean; }
export interface ModifierOption { id: string; name: string; price: number; }
export interface ModifierGroup { id: string; name: string; categoryIds: string[]; required: boolean; maxSelect: number; options: ModifierOption[]; }
export interface MenuItem { id: string; name: string; sku: string; categoryId: string; description: string; price: number; cost: number; emoji: string; color: string; prepTime: number; available: boolean; featured: boolean; }
export interface RecipeLine { ingredientId: string; qty: number; }
export interface Recipe { menuItemId: string; lines: RecipeLine[]; }
export type TableStatus = 'available' | 'occupied' | 'reserved' | 'cleaning' | 'out';
export interface TableInfo { id: string; name: string; capacity: number; shape: 'square' | 'rect' | 'circle'; section: string; status: TableStatus; orderId: string | null; since: number | null; }
export interface Customer { id: string; name: string; phone: string; email: string; address: string; notes: string; loyalty: number; totalSpent: number; orderCount: number; lastOrder: number | null; createdAt: number; }
export interface Employee { id: string; code: string; name: string; email: string; phone: string; role: Role; department: string; hireDate: string; salary: number; active: boolean; }
export interface Shift { id: string; employeeId: string; date: string; start: string; end: string; }
export type Unit = 'kg' | 'g' | 'l' | 'ml' | 'pcs' | 'boxes' | 'packs';
export interface Ingredient { id: string; name: string; unit: Unit; stock: number; min: number; max: number; cost: number; supplierId: string | null; location: string; expiry: string | null; }
export interface Supplier { id: string; name: string; contact: string; phone: string; email: string; address: string; notes: string; active: boolean; }
export interface POLine { ingredientId: string; qty: number; cost: number; }
export interface PurchaseOrder { id: string; number: string; supplierId: string; date: number; expected: string; status: 'draft' | 'ordered' | 'received' | 'cancelled'; lines: POLine[]; notes: string; }
export type MovementType = 'purchase' | 'sale' | 'adjustment' | 'waste' | 'transfer';
export interface StockMovement { id: string; ingredientId: string; qty: number; type: MovementType; reason: string; user: string; date: number; }
export interface OrderItemMod { name: string; price: number; }
export interface OrderItem { id: string; menuItemId: string; name: string; price: number; qty: number; mods: OrderItemMod[]; notes: string; }
export type OrderType = 'dine-in' | 'takeaway' | 'delivery';
export type OrderStatus = 'draft' | 'confirmed' | 'preparing' | 'ready' | 'served' | 'out-for-delivery' | 'delivered' | 'completed' | 'cancelled';
export type PayMethod = 'cash' | 'card' | 'bank' | 'online';
export interface Payment { method: PayMethod; amount: number; }
export interface DeliveryInfo { name: string; phone: string; address: string; notes: string; }
export interface Order {
  id: string; number: string; type: OrderType; status: OrderStatus; items: OrderItem[];
  tableId: string | null; customerId: string | null; waiterId: string | null; notes: string;
  subtotal: number; discount: number; discountCode: string | null; tax: number; serviceCharge: number;
  deliveryFee: number; tip: number; total: number; payments: Payment[]; paid: boolean;
  invoiceNo: string | null; createdAt: number; completedAt: number | null; delivery: DeliveryInfo | null; branchId: string;
}
export type ResStatus = 'pending' | 'confirmed' | 'arrived' | 'seated' | 'completed' | 'cancelled' | 'no_show';
export interface Reservation { id: string; number: string; customerName: string; phone: string; date: string; time: string; guests: number; tableId: string | null; status: ResStatus; notes: string; createdAt: number; }
export interface Expense { id: string; title: string; category: string; amount: number; date: string; method: string; notes: string; createdBy: string; createdAt: number; }
export interface AppNotification { id: string; title: string; body: string; kind: string; read: boolean; date: number; }
export interface Discount { id: string; name: string; code: string; type: 'percent' | 'fixed'; value: number; minOrder: number; active: boolean; }
export interface LoyaltyTx { id: string; customerId: string; delta: number; reason: string; date: number; }
export interface AuditLog { id: string; user: string; action: string; module: string; date: number; }
export interface AppSettings {
  restaurantName: string; address: string; phone: string; currency: string;
  taxRate: number; serviceRate: number; deliveryFee: number; orderPrefix: string;
  lowStockAlerts: boolean; reservationReminders: boolean; orderAlerts: boolean;
  kitchenWarnMin: number; kitchenUrgentMin: number; loyaltyEarnPer: number; loyaltyRedeemValue: number;
}
export interface DB {
  users: User[]; branches: Branch[]; categories: Category[]; items: MenuItem[]; modifiers: ModifierGroup[]; recipes: Recipe[];
  tables: TableInfo[]; customers: Customer[]; employees: Employee[]; shifts: Shift[]; ingredients: Ingredient[]; suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[]; movements: StockMovement[]; orders: Order[]; reservations: Reservation[]; expenses: Expense[];
  notifications: AppNotification[]; discounts: Discount[]; loyaltyTxs: LoyaltyTx[]; auditLogs: AuditLog[]; settings: AppSettings;
  counters: { order: number; po: number; res: number; inv: number };
}
