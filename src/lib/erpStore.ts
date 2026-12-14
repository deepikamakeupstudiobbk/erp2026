import type {
  BookingRecord,
  CalendarSlot,
  CustomerRecord,
  EmployeeAccessItem,
  EmployeeWorkEntry,
  ErpRoute,
  OwnerProfile,
  PurchaseExpense,
  SalaryExpense,
  StudioSettings,
  StaffProfile,
  UserRole,
} from '../types/erp';
import {
  fetchAllFromSupabase,
  isSupabaseConfigured,
  syncBookingsToSupabase,
  syncCalendarToSupabase,
  syncCustomersToSupabase,
  syncOwnerToSupabase,
  syncPurchasesToSupabase,
  syncSalariesToSupabase,
  syncSettingsToSupabase,
  syncStaffToSupabase,
  uploadFileToSupabaseStorage,
} from './supabaseSync';

// Preserved Google Apps Script endpoint from original ERP
export const SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbys9QmsCv2d94PMC2V-dMKR5I1kKsnfdztVXCxcX41b5yD4l_AZrc0zxLwlv72GwPet/exec';

export const LOGO_PATH = '/assets/aistudio/logo_45e97536.jpg';

export const STORAGE_KEYS = {
  userRole: 'userRole',
  adminUser: 'adminUser',
  adminPass: 'adminPass',
  empUser: 'empUser',
  empPass: 'empPass',
  studioStaff: 'studioStaff',
  studioOwner: 'studioOwnerProfile',
  studioSettings: 'studioSettings',
  bookings: 'erp_bookings',
  customers: 'erp_customers',
  salaries: 'erp_salaries',
  purchases: 'erp_purchases',
  calendarSlots: 'erp_calendar_bookings',
  employeeEntries: 'erp_employee_entries',
  employeeAccess: 'erp_employee_access',
} as const;

export const DEFAULT_SETTINGS: StudioSettings = {
  studioName: 'Deepika Sharma Makeup Studio & Academy',
  ownerName: 'Deepika Sharma',
  mobile: '',
  address: '',
  tax: '0',
  currency: '₹',
  dark: true,
  backup: false,
  employee: true,
};

export function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getCurrencySymbol(): string {
  const settings = loadSettings();
  return settings.currency || '₹';
}

export function formatCurrency(val: number): string {
  const symbol = getCurrencySymbol();
  const num = Number.isFinite(val) ? val : 0;
  return `${symbol}${num.toLocaleString('en-IN')}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

// --- Settings & Auth ---
export function loadSettings(): StudioSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...safeJsonParse<Partial<StudioSettings>>(
      localStorage.getItem(STORAGE_KEYS.studioSettings),
      {}
    ),
  };
}

export function saveSettingsStore(settings: StudioSettings): void {
  localStorage.setItem(STORAGE_KEYS.studioSettings, JSON.stringify(settings));
  void syncSettingsToSupabase(settings);
}

export function getUserRole(): UserRole {
  const role = localStorage.getItem(STORAGE_KEYS.userRole);
  if (role === 'Admin' || role === 'Employee') return role;
  return null;
}

export function setUserRole(role: UserRole): void {
  if (role) {
    localStorage.setItem(STORAGE_KEYS.userRole, role);
  } else {
    localStorage.removeItem(STORAGE_KEYS.userRole);
  }
}

export function validateLogin(role: string, user: string, pass: string): boolean {
  const savedAdminUser = localStorage.getItem(STORAGE_KEYS.adminUser) || 'admin';
  const savedAdminPass = localStorage.getItem(STORAGE_KEYS.adminPass) || 'admin123';
  const savedEmpUser = localStorage.getItem(STORAGE_KEYS.empUser) || 'staff';
  const savedEmpPass = localStorage.getItem(STORAGE_KEYS.empPass) || 'staff123';

  if (role === 'Admin' && user === savedAdminUser && pass === savedAdminPass) {
    setUserRole('Admin');
    return true;
  }
  if (role === 'Employee' && user === savedEmpUser && pass === savedEmpPass) {
    setUserRole('Employee');
    return true;
  }
  return false;
}

// --- Calculations ---
export function computeBookingPending(b: Partial<BookingRecord>): { pending: number; status: string } {
  const total = Number(b.amount || 0);
  const settled =
    Number(b.advance || 0) +
    Number(b.paid1 || 0) +
    Number(b.paid2 || 0) +
    Number(b.paid3 || 0);
  const pending = Math.max(0, total - settled);
  return {
    pending,
    status: pending <= 0 && total > 0 ? 'PAID' : 'PENDING',
  };
}

export function computeCustomerPending(c: Partial<CustomerRecord>): { pending: number; status: string } {
  const total = Number(c.total || 0);
  const settled =
    Number(c.paid || 0) +
    Number(c.s1Amt || 0) +
    Number(c.s2Amt || 0);
  const pending = Math.max(0, total - settled);
  return {
    pending,
    status: pending <= 0 && total > 0 ? 'PAID' : 'PENDING',
  };
}

// --- Local Collections ---
export function loadBookings(): BookingRecord[] {
  return safeJsonParse<BookingRecord[]>(localStorage.getItem(STORAGE_KEYS.bookings), []);
}

export function saveBookings(list: BookingRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(list));
  void syncBookingsToSupabase(list);
}

export function loadCustomers(): CustomerRecord[] {
  return safeJsonParse<CustomerRecord[]>(localStorage.getItem(STORAGE_KEYS.customers), []);
}

export function saveCustomers(list: CustomerRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(list));
  void syncCustomersToSupabase(list);
}

export function loadSalaries(): SalaryExpense[] {
  return safeJsonParse<SalaryExpense[]>(localStorage.getItem(STORAGE_KEYS.salaries), []);
}

export function saveSalaries(list: SalaryExpense[]): void {
  localStorage.setItem(STORAGE_KEYS.salaries, JSON.stringify(list));
  void syncSalariesToSupabase(list);
}

export function loadPurchases(): PurchaseExpense[] {
  return safeJsonParse<PurchaseExpense[]>(localStorage.getItem(STORAGE_KEYS.purchases), []);
}

export function savePurchases(list: PurchaseExpense[]): void {
  localStorage.setItem(STORAGE_KEYS.purchases, JSON.stringify(list));
  void syncPurchasesToSupabase(list);
}

export function loadStaffProfiles(): StaffProfile[] {
  return safeJsonParse<StaffProfile[]>(localStorage.getItem(STORAGE_KEYS.studioStaff), []);
}

export function saveStaffProfiles(list: StaffProfile[]): void {
  localStorage.setItem(STORAGE_KEYS.studioStaff, JSON.stringify(list));
  void syncStaffToSupabase(list);
}

export function loadOwnerProfile(): OwnerProfile {
  const settings = loadSettings();
  const saved = safeJsonParse<Partial<OwnerProfile>>(
    localStorage.getItem(STORAGE_KEYS.studioOwner),
    {}
  );
  return {
    ownerName: saved.ownerName ?? settings.ownerName ?? 'Deepika Sharma',
    studioName: saved.studioName ?? settings.studioName ?? 'Deepika Sharma Makeup Studio & Academy',
    phone: saved.phone ?? settings.mobile ?? '',
    address: saved.address ?? settings.address ?? '',
    aadhaarNo: saved.aadhaarNo ?? '',
    photo: saved.photo ?? '',
    aadhaarDoc: saved.aadhaarDoc ?? '',
    aadhaarDocName: saved.aadhaarDocName ?? '',
  };
}

export function saveOwnerProfile(profile: OwnerProfile): void {
  localStorage.setItem(STORAGE_KEYS.studioOwner, JSON.stringify(profile));
  void syncOwnerToSupabase(profile);
  const settings = loadSettings();
  saveSettingsStore({
    ...settings,
    ownerName: profile.ownerName,
    studioName: profile.studioName,
    mobile: profile.phone,
    address: profile.address,
  });
}

export async function processUploadedFile(
  file: File,
  maxDim = 900,
  folder: 'owner' | 'staff' = 'staff'
): Promise<{ dataUrl: string; fileName: string }> {
  if (isSupabaseConfigured()) {
    const uploaded = await uploadFileToSupabaseStorage(file, folder);
    if (uploaded) {
      return { dataUrl: uploaded.url, fileName: uploaded.fileName };
    }
  }

  if (file.type.startsWith('image/')) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image format'));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({ dataUrl: String(reader.result || ''), fileName: file.name });
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.8);
          resolve({ dataUrl: compressed, fileName: file.name });
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  // PDF or other document scan (limit 1.5 MB for localStorage safety)
  if (file.size > 1.5 * 1024 * 1024) {
    throw new Error('File exceeds 1.5 MB limit. Please upload a smaller scan or image.');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      resolve({ dataUrl: String(reader.result || ''), fileName: file.name });
    };
    reader.readAsDataURL(file);
  });
}

export function loadCalendarSlots(): CalendarSlot[] {
  return safeJsonParse<CalendarSlot[]>(localStorage.getItem(STORAGE_KEYS.calendarSlots), []);
}

export function saveCalendarSlots(list: CalendarSlot[]): void {
  localStorage.setItem(STORAGE_KEYS.calendarSlots, JSON.stringify(list));
  void syncCalendarToSupabase(list);
}

export async function hydrateFromSupabase(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const remote = await fetchAllFromSupabase();
  if (!remote) return false;

  localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(remote.bookings));
  localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(remote.customers));
  localStorage.setItem(STORAGE_KEYS.salaries, JSON.stringify(remote.salaries));
  localStorage.setItem(STORAGE_KEYS.purchases, JSON.stringify(remote.purchases));
  localStorage.setItem(STORAGE_KEYS.studioStaff, JSON.stringify(remote.staffProfiles));
  if (remote.ownerProfile) {
    localStorage.setItem(STORAGE_KEYS.studioOwner, JSON.stringify(remote.ownerProfile));
  }
  if (remote.settings) {
    localStorage.setItem(STORAGE_KEYS.studioSettings, JSON.stringify(remote.settings));
  }
  localStorage.setItem(STORAGE_KEYS.calendarSlots, JSON.stringify(remote.calendarSlots));
  return true;
}

export function loadEmployeeEntries(): EmployeeWorkEntry[] {
  return safeJsonParse<EmployeeWorkEntry[]>(localStorage.getItem(STORAGE_KEYS.employeeEntries), []);
}

export function saveEmployeeEntries(list: EmployeeWorkEntry[]): void {
  localStorage.setItem(STORAGE_KEYS.employeeEntries, JSON.stringify(list));
}

export function loadEmployeeAccess(): EmployeeAccessItem[] {
  return safeJsonParse<EmployeeAccessItem[]>(localStorage.getItem(STORAGE_KEYS.employeeAccess), []);
}

export function saveEmployeeAccess(list: EmployeeAccessItem[]): void {
  localStorage.setItem(STORAGE_KEYS.employeeAccess, JSON.stringify(list));
}

// --- Google Apps Script Integration (Preserved) ---
export async function fetchDailyCustomersFromSheet(): Promise<CustomerRecord[]> {
  try {
    const res = await fetch(SCRIPT_URL);
    if (!res.ok) return [];
    const resData = await res.json();
    const dataRows = resData?.['Daily Customer'];
    if (!Array.isArray(dataRows) || dataRows.length <= 1) return [];

    const validRows = dataRows.slice(1).filter((row: unknown[]) => Array.isArray(row) && row[1]);
    const parsed: CustomerRecord[] = validRows.map((row: unknown[], idx: number) => {
      const total = Number(row[6] || 0);
      const paid = Number(row[7] || 0);
      const s1Amt = Number(row[9] || 0);
      const s2Amt = Number(row[11] || 0);
      const calc = computeCustomerPending({ total, paid, s1Amt, s2Amt });
      return {
        id: String(row[0] || `SHEET_${idx}`),
        date: row[1] ? String(row[1]).substring(0, 10) : '',
        client: String(row[2] || ''),
        mobile: String(row[3] || ''),
        service: String(row[4] || ''),
        staff: String(row[5] || ''),
        total,
        paid,
        s1Dt: row[8] ? String(row[8]).substring(0, 10) : '',
        s1Amt,
        s2Dt: row[10] ? String(row[10]).substring(0, 10) : '',
        s2Amt,
        pending: row[12] !== '' && row[12] !== undefined ? Number(row[12]) : calc.pending,
        status: String(row[13] || calc.status),
        source: 'sheet',
      };
    });
    return parsed.reverse();
  } catch {
    return [];
  }
}

export async function postToSheet(sheetName: string, values: (string | number)[]): Promise<void> {
  try {
    await fetch(SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetName, values }),
    });
  } catch {
    // Graceful fallback when offline
  }
}

export function mergeCustomersWithSheet(local: CustomerRecord[], sheet: CustomerRecord[]): CustomerRecord[] {
  const byId = new Map<string, CustomerRecord>();
  for (const item of sheet) {
    byId.set(item.id, item);
  }
  for (const item of local) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values());
}

// --- Backup Export / Import / Reset ---
export function exportFullBackupJson(): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'Deepika Studio ERP',
    data: {
      bookings: loadBookings(),
      customers: loadCustomers(),
      salaries: loadSalaries(),
      purchases: loadPurchases(),
      studioStaff: loadStaffProfiles(),
      studioOwner: loadOwnerProfile(),
      studioSettings: loadSettings(),
      calendarSlots: loadCalendarSlots(),
      employeeEntries: loadEmployeeEntries(),
      employeeAccess: loadEmployeeAccess(),
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function importFullBackupJson(rawText: string): boolean {
  try {
    const parsed = JSON.parse(rawText);
    const data = parsed?.data ?? parsed;
    if (!data || typeof data !== 'object') return false;

    if (Array.isArray(data.bookings)) saveBookings(data.bookings);
    if (Array.isArray(data.customers)) saveCustomers(data.customers);
    if (Array.isArray(data.salaries)) saveSalaries(data.salaries);
    if (Array.isArray(data.purchases)) savePurchases(data.purchases);
    if (Array.isArray(data.studioStaff)) saveStaffProfiles(data.studioStaff);
    if (data.studioOwner && typeof data.studioOwner === 'object') {
      saveOwnerProfile(data.studioOwner);
    }
    if (data.studioSettings && typeof data.studioSettings === 'object') {
      saveSettingsStore({ ...DEFAULT_SETTINGS, ...data.studioSettings });
    }
    if (Array.isArray(data.calendarSlots)) saveCalendarSlots(data.calendarSlots);
    if (Array.isArray(data.employeeEntries)) saveEmployeeEntries(data.employeeEntries);
    if (Array.isArray(data.employeeAccess)) saveEmployeeAccess(data.employeeAccess);
    return true;
  } catch {
    return false;
  }
}

export function resetErpOperationalData(): void {
  localStorage.removeItem(STORAGE_KEYS.bookings);
  localStorage.removeItem(STORAGE_KEYS.customers);
  localStorage.removeItem(STORAGE_KEYS.salaries);
  localStorage.removeItem(STORAGE_KEYS.purchases);
  localStorage.removeItem(STORAGE_KEYS.calendarSlots);
  localStorage.removeItem(STORAGE_KEYS.employeeEntries);
}

export function applyFreshStartBaselineOnce(): void {
  const marker = 'erp_fresh_baseline_2026_12';
  if (!localStorage.getItem(marker)) {
    resetErpOperationalData();
    localStorage.setItem(marker, '1');
  }
}

export function routeFromLocation(): ErpRoute {
  const path = window.location.pathname.replace(/^\/+/, '').toLowerCase();
  const validRoutes: ErpRoute[] = [
    'index.html',
    'dashboard.html',
    'bookings.html',
    'customers.html',
    'expenses.html',
    'monthly-report.html',
    'profiles.html',
    'customer-profile.html',
    'employee.html',
    'employee-panel.html',
    'employee-control.html',
    'invoice.html',
    'backup.html',
    'notifications.html',
    'settings.html',
    'calendar.html',
  ];
  const matched = validRoutes.find((r) => r === path);
  if (matched) return matched;
  if (!path || path === '/') {
    const role = getUserRole();
    if (role === 'Admin') return 'dashboard.html';
    if (role === 'Employee') return 'employee-panel.html';
    return 'index.html';
  }
  return 'index.html';
}
