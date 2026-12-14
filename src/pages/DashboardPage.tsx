import React, { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  Users,
  Wallet,
  BarChart3,
  UserCircle2,
  FileText,
  DatabaseBackup,
  Bell,
  Settings,
  LogOut,
  TrendingUp,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import type { BookingRecord, CustomerRecord, ErpRoute } from '../types/erp';
import {
  fetchDailyCustomersFromSheet,
  formatCurrency,
  loadBookings,
  loadCustomers,
  loadPurchases,
  loadSalaries,
  mergeCustomersWithSheet,
  todayISO,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface DashboardPageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
}

const DASHBOARD_PANELS: { label: string; route: ErpRoute; icon: React.ComponentType<{ className?: string }> }[] = [
  { label: 'Booking', route: 'bookings.html', icon: CalendarCheck2 },
  { label: 'Customers', route: 'customers.html', icon: Users },
  { label: 'Expenses', route: 'expenses.html', icon: Wallet },
  { label: 'Reports', route: 'monthly-report.html', icon: BarChart3 },
  { label: 'Profiles', route: 'profiles.html', icon: UserCircle2 },
  { label: 'Invoice', route: 'invoice.html', icon: FileText },
  { label: 'Backup Center', route: 'backup.html', icon: DatabaseBackup },
  { label: 'Notifications', route: 'notifications.html', icon: Bell },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate, onLogout }) => {
  const [bookings, setBookings] = useState<BookingRecord[]>(() => loadBookings());
  const [customers, setCustomers] = useState<CustomerRecord[]>(() => loadCustomers());
  const [syncing, setSyncing] = useState(false);

  const salaries = useMemo(() => loadSalaries(), []);
  const purchases = useMemo(() => loadPurchases(), []);

  const syncRemote = async () => {
    setSyncing(true);
    const sheetRows = await fetchDailyCustomersFromSheet();
    if (sheetRows.length > 0) {
      setCustomers(mergeCustomersWithSheet(loadCustomers(), sheetRows));
    }
    setBookings(loadBookings());
    setSyncing(false);
  };

  const metrics = useMemo(() => {
    const today = todayISO();
    const bookingRev = bookings.reduce((sum, b) => sum + Number(b.amount || 0), 0);
    const bookingRec = bookings.reduce(
      (sum, b) =>
        sum +
        Number(b.advance || 0) +
        Number(b.paid1 || 0) +
        Number(b.paid2 || 0) +
        Number(b.paid3 || 0),
      0
    );
    const bookingPend = bookings.reduce((sum, b) => sum + Number(b.pending || 0), 0);

    const custRev = customers.reduce((sum, c) => sum + Number(c.total || 0), 0);
    const custRec = customers.reduce(
      (sum, c) => sum + Number(c.paid || 0) + Number(c.s1Amt || 0) + Number(c.s2Amt || 0),
      0
    );
    const custPend = customers.reduce((sum, c) => sum + Number(c.pending || 0), 0);

    const totalSalary = salaries.reduce((sum, s) => sum + Number(s.amount || 0), 0);
    const totalPurchase = purchases.reduce((sum, p) => sum + Number(p.cost || 0), 0);
    const totalExpenses = totalSalary + totalPurchase;

    const totalRevenue = bookingRev + custRev;
    const totalReceived = bookingRec + custRec;
    const netProfit = totalReceived - totalExpenses;
    const totalPending = bookingPend + custPend;
    const todayBooking = bookings.filter((b) => b.eventDate === today).length;
    const customerCount = customers.length + bookings.length;

    const currentMonth = today.slice(0, 7);
    const monthlyBookingRec = bookings
      .filter((b) => (b.advDate || b.eventDate || '').startsWith(currentMonth))
      .reduce(
        (sum, b) =>
          sum +
          Number(b.advance || 0) +
          Number(b.paid1 || 0) +
          Number(b.paid2 || 0) +
          Number(b.paid3 || 0),
        0
      );
    const monthlyCustRec = customers
      .filter((c) => (c.date || '').startsWith(currentMonth))
      .reduce((sum, c) => sum + Number(c.paid || 0) + Number(c.s1Amt || 0) + Number(c.s2Amt || 0), 0);
    const monthlySalary = salaries
      .filter((s) => (s.date || '').startsWith(currentMonth))
      .reduce((sum, s) => sum + Number(s.amount || 0), 0);
    const monthlyPurchase = purchases
      .filter((p) => (p.date || '').startsWith(currentMonth))
      .reduce((sum, p) => sum + Number(p.cost || 0), 0);
    const monthlyProfit = monthlyBookingRec + monthlyCustRec - (monthlySalary + monthlyPurchase);

    const pendingList = [
      ...bookings
        .filter((b) => Number(b.pending || 0) > 0)
        .map((b) => ({
          name: b.client,
          mobile: b.mobile,
          service: b.package || 'Booking',
          pending: Number(b.pending || 0),
          route: 'bookings.html' as ErpRoute,
        })),
      ...customers
        .filter((c) => Number(c.pending || 0) > 0)
        .map((c) => ({
          name: c.client,
          mobile: c.mobile,
          service: c.service || 'Service',
          pending: Number(c.pending || 0),
          route: 'customers.html' as ErpRoute,
        })),
    ];

    return {
      totalRevenue,
      totalReceived,
      netProfit,
      totalPending,
      todayBooking,
      customerCount,
      monthlyProfit,
      totalSalary,
      totalPurchase,
      totalExpenses,
      pendingList,
    };
  }, [bookings, customers, salaries, purchases]);

  // Real chart proportions (only rendered from actual loaded figures)
  const maxBar = Math.max(metrics.totalRevenue, metrics.totalReceived, metrics.totalExpenses, 1);
  const salaryPct =
    metrics.totalExpenses > 0 ? Math.round((metrics.totalSalary / metrics.totalExpenses) * 100) : 0;
  const purchasePct =
    metrics.totalExpenses > 0 ? 100 - salaryPct : 0;

  return (
    <AppShell
      currentRoute="dashboard.html"
      title="Deepika Studio ERP"
      subtitle="Business Dashboard"
      onNavigate={onNavigate}
      onLogout={onLogout}
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void syncRemote()}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-[#e5c158]' : ''}`} />
            <span>Sync</span>
          </button>
          <a
            href="settings.html"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('settings.html');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700/70 transition-colors whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 text-[#e5c158]" />
            <span>Settings</span>
          </a>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600/90 hover:bg-rose-500 text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Metrics Grid (Exact 6 Metrics Preserved) */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="erp-surface rounded-2xl p-4 transition-transform duration-150 hover:-translate-y-0.5">
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Total Revenue
            </label>
            <span
              id="totalRevenue"
              className="mt-2 block text-xl sm:text-2xl font-bold text-white font-mono-num"
            >
              {formatCurrency(metrics.totalRevenue)}
            </span>
          </div>

          <div className="erp-surface rounded-2xl p-4 transition-transform duration-150 hover:-translate-y-0.5">
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Total Received
            </label>
            <span
              id="totalReceived"
              className="mt-2 block text-xl sm:text-2xl font-bold text-sky-300 font-mono-num"
            >
              {formatCurrency(metrics.totalReceived)}
            </span>
          </div>

          <div className="erp-surface rounded-2xl p-4 border-emerald-500/25 transition-transform duration-150 hover:-translate-y-0.5">
            <label className="block text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
              Net Profit
            </label>
            <span
              id="netProfit"
              className="mt-2 block text-xl sm:text-2xl font-bold text-emerald-400 font-mono-num"
            >
              {formatCurrency(metrics.netProfit)}
            </span>
          </div>

          <div className="erp-surface rounded-2xl p-4 border-amber-500/25 transition-transform duration-150 hover:-translate-y-0.5">
            <label className="block text-[11px] font-semibold text-amber-400 uppercase tracking-wider">
              Pending
            </label>
            <span
              id="totalPending"
              className="mt-2 block text-xl sm:text-2xl font-bold text-amber-400 font-mono-num"
            >
              {formatCurrency(metrics.totalPending)}
            </span>
          </div>

          <div className="erp-surface rounded-2xl p-4 transition-transform duration-150 hover:-translate-y-0.5">
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Today&apos;s Booking
            </label>
            <span
              id="todayBooking"
              className="mt-2 block text-xl sm:text-2xl font-bold text-white font-mono-num"
            >
              {metrics.todayBooking}
            </span>
          </div>

          <div className="erp-surface rounded-2xl p-4 transition-transform duration-150 hover:-translate-y-0.5">
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Total Customers
            </label>
            <span
              id="customerCount"
              className="mt-2 block text-xl sm:text-2xl font-bold text-[#e5c158] font-mono-num"
            >
              {metrics.customerCount}
            </span>
          </div>
        </section>

        {/* Monthly Profit, Expense Distribution & Pending Customers */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Monthly Profit Card */}
          <div className="erp-surface rounded-2xl p-5 flex flex-col justify-between gap-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#e5c158]">
                  Monthly Profit
                </h2>
                <h3
                  id="monthlyProfitDisplay"
                  className={`mt-2 text-3xl font-bold font-mono-num ${
                    metrics.monthlyProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatCurrency(metrics.monthlyProfit)}
                </h3>
              </div>
              <div className="h-9 w-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>

            {/* Real Data Financial Breakdown Bars */}
            <div className="space-y-3 pt-2 border-t border-slate-800/80">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Total Revenue</span>
                  <span className="font-mono-num text-slate-200">{formatCurrency(metrics.totalRevenue)}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#d4af37] transition-all duration-500"
                    style={{ width: `${Math.min(100, (metrics.totalRevenue / maxBar) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Total Received</span>
                  <span className="font-mono-num text-sky-300">{formatCurrency(metrics.totalReceived)}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, (metrics.totalReceived / maxBar) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Total Outflow</span>
                  <span className="font-mono-num text-rose-400">{formatCurrency(metrics.totalExpenses)}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-rose-400 transition-all duration-500"
                    style={{ width: `${Math.min(100, (metrics.totalExpenses / maxBar) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Expense Distribution Card */}
          <div
            id="expenseDistributionDisplay"
            className="erp-surface rounded-2xl p-5 flex flex-col justify-between gap-5"
          >
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#e5c158]">
                Expense Distribution
              </h2>
              <h3 className="mt-2 text-3xl font-bold text-rose-400 font-mono-num">
                {formatCurrency(metrics.totalExpenses)}
              </h3>
            </div>

            <div className="flex items-center gap-5 pt-2 border-t border-slate-800/80">
              {/* SVG Donut Chart driven strictly by real data */}
              <svg viewBox="0 0 36 36" className="w-20 h-20 shrink-0 -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="rgba(148,163,184,0.14)"
                  strokeWidth="4.5"
                />
                {metrics.totalExpenses > 0 && (
                  <>
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#d4af37"
                      strokeWidth="4.5"
                      strokeDasharray={`${(salaryPct / 100) * 87.96} 87.96`}
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#fb7185"
                      strokeWidth="4.5"
                      strokeDasharray={`${(purchasePct / 100) * 87.96} 87.96`}
                      strokeDashoffset={-((salaryPct / 100) * 87.96)}
                    />
                  </>
                )}
              </svg>

              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#d4af37]" />
                    Payroll
                  </span>
                  <span className="font-mono-num text-white">
                    {formatCurrency(metrics.totalSalary)} ({salaryPct}%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-rose-400" />
                    Purchases
                  </span>
                  <span className="font-mono-num text-white">
                    {formatCurrency(metrics.totalPurchase)} ({purchasePct}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Pending Customers Card */}
          <div className="erp-surface rounded-2xl p-5 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#e5c158]">
                Pending Customers
              </h2>
              <span className="text-xs font-mono-num text-slate-400">
                {metrics.pendingList.length} due
              </span>
            </div>

            <div className="flex-1 overflow-x-auto max-h-48 overflow-y-auto erp-scroll">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-2 font-medium">Client</th>
                    <th className="py-2 pr-2 font-medium">Service</th>
                    <th className="py-2 text-right font-medium">Pending</th>
                  </tr>
                </thead>
                <tbody id="pendingRows" className="divide-y divide-slate-800/60">
                  {metrics.pendingList.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-slate-500">
                        No pending customer dues recorded.
                      </td>
                    </tr>
                  ) : (
                    metrics.pendingList.slice(0, 12).map((row, idx) => (
                      <tr
                        key={`${row.name}-${idx}`}
                        onClick={() => onNavigate(row.route)}
                        className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 pr-2 font-medium text-slate-100 truncate max-w-[110px]">
                          {row.name}
                        </td>
                        <td className="py-2.5 pr-2 text-slate-400 truncate max-w-[100px]">
                          {row.service}
                        </td>
                        <td className="py-2.5 text-right font-mono-num font-semibold text-amber-400">
                          {formatCurrency(row.pending)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Navigation Panels (Exact Preserved 9 Panels) */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Studio Modules
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {DASHBOARD_PANELS.map((panel) => {
              const Icon = panel.icon;
              const isNotifications = panel.route === 'notifications.html';
              return (
                <a
                  key={panel.route}
                  href={panel.route}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(panel.route);
                  }}
                  className={`group erp-surface rounded-2xl p-4 flex items-center justify-between gap-3 transition-all duration-150 hover:-translate-y-0.5 ${
                    isNotifications
                      ? 'border-sky-500/35 hover:border-sky-400/60'
                      : 'hover:border-[#d4af37]/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        isNotifications
                          ? 'bg-sky-500/10 border-sky-500/25 text-sky-400'
                          : 'bg-[#d4af37]/10 border-[#d4af37]/20 text-[#e5c158]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-sm font-semibold truncate ${
                        isNotifications ? 'text-sky-300' : 'text-slate-100'
                      }`}
                    >
                      {panel.label}
                    </span>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-[#e5c158] transition-colors shrink-0" />
                </a>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
};
