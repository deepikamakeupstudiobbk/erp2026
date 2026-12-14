export type ErpRoute =
  | 'index.html'
  | 'dashboard.html'
  | 'bookings.html'
  | 'customers.html'
  | 'expenses.html'
  | 'monthly-report.html'
  | 'profiles.html'
  | 'customer-profile.html'
  | 'employee.html'
  | 'employee-panel.html'
  | 'employee-control.html'
  | 'invoice.html'
  | 'backup.html'
  | 'notifications.html'
  | 'settings.html'
  | 'calendar.html';

export type UserRole = 'Admin' | 'Employee' | null;

export interface BookingRecord {
  id: string;
  client: string;
  mobile: string;
  eventDate: string;
  package: string;
  amount: number;
  advance: number;
  advDate: string;
  s1Dt: string;
  s1Svc: string;
  paid1: number;
  s2Dt: string;
  s2Svc: string;
  paid2: number;
  s3Dt: string;
  s3Svc: string;
  paid3: number;
  pending: number;
  status: string;
}

export interface CustomerRecord {
  id: string;
  date: string;
  client: string;
  mobile: string;
  service: string;
  staff: string;
  total: number;
  paid: number;
  s1Dt: string;
  s1Amt: number;
  s2Dt: string;
  s2Amt: number;
  pending: number;
  status: string;
  source?: 'local' | 'sheet';
}

export interface SalaryExpense {
  id: string;
  date: string;
  month: string;
  staff: string;
  amount: number;
  mode: string;
  notes: string;
}

export interface PurchaseExpense {
  id: string;
  date: string;
  item: string;
  cost: number;
  supplier: string;
  qty: string;
  notes: string;
}

export interface StaffProfile {
  id: number;
  name: string;
  role: string;
  phone: string;
  aadhaarNo?: string;
  aadhaarDoc?: string;
  aadhaarDocName?: string;
  photo?: string;
  details?: string;
}

export interface OwnerProfile {
  ownerName: string;
  studioName: string;
  phone: string;
  address: string;
  aadhaarNo: string;
  photo: string;
  aadhaarDoc: string;
  aadhaarDocName: string;
}

export interface CalendarSlot {
  id: string;
  date: string;
  time: string;
  customer: string;
  mobile: string;
  service: string;
  staff: string;
  status: 'Upcoming' | 'Completed';
}

export interface EmployeeWorkEntry {
  id: string;
  clientName: string;
  serviceName: string;
  amount: number;
  createdAt: string;
}

export interface EmployeeAccessItem {
  id: string;
  name: string;
  active: boolean;
  addedAt: string;
}

export interface StudioSettings {
  studioName: string;
  ownerName: string;
  mobile: string;
  address: string;
  tax: string;
  currency: string;
  dark: boolean;
  backup: boolean;
  employee: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}
