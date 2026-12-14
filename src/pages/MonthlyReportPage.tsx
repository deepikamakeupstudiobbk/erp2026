import React, { useMemo, useState } from 'react';
import { ArrowLeft, Printer, Download, Filter } from 'lucide-react';
import type { ErpRoute } from '../types/erp';
import {
  formatCurrency,
  loadBookings,
  loadCustomers,
  loadPurchases,
  loadSalaries,
  todayISO,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface MonthlyReportPageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export const MonthlyReportPage: React.FC<MonthlyReportPageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
}) => {
  const bookings = useMemo(() => loadBookings(), []);
  const customers = useMemo(() => loadCustomers(), []);
  const salaries = useMemo(() => loadSalaries(), []);
  const purchases = useMemo(() => loadPurchases(), []);

  const [monthFilter, setMonthFilter] = useState('All Months');
  const [staffFilter, setStaffFilter] = useState('All Staff');
  const [serviceFilter, setServiceFilter] = useState('All Services');
  const [applied, setApplied] = useState({
    month: 'All Months',
    staff: 'All Staff',
    service: 'All Services',
  });

  const unifiedRows = useMemo(() => {
    const custRows = customers.map((c) => ({
      date: c.date || '',
      customer: c.client || '',
      service: c.service || '',
      staff: c.staff || '',
      total: Number(c.total || 0),
      paid: Number(c.paid || 0) + Number(c.s1Amt || 0) + Number(c.s2Amt || 0),
      pending: Number(c.pending || 0),
    }));
    const bookRows = bookings.map((b) => ({
      date: b.eventDate || b.advDate || '',
      customer: b.client || '',
      service: b.package || 'Booking',
      staff: 'Studio',
      total: Number(b.amount || 0),
      paid:
        Number(b.advance || 0) +
        Number(b.paid1 || 0) +
        Number(b.paid2 || 0) +
        Number(b.paid3 || 0),
      pending: Number(b.pending || 0),
    }));
    return [...custRows, ...bookRows].sort((a, b) => b.date.localeCompare(a.date));
  }, [customers, bookings]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    unifiedRows.forEach((r) => {
      if (r.date && r.date.length >= 7) set.add(r.date.slice(0, 7));
    });
    return Array.from(set).sort().reverse();
  }, [unifiedRows]);

  const staffOptions = useMemo(() => {
    const set = new Set<string>();
    unifiedRows.forEach((r) => {
      if (r.staff) set.add(r.staff);
    });
    return Array.from(set).sort();
  }, [unifiedRows]);

  const serviceOptions = useMemo(() => {
    const set = new Set<string>();
    unifiedRows.forEach((r) => {
      if (r.service) set.add(r.service);
    });
    return Array.from(set).sort();
  }, [unifiedRows]);

  const filtered = useMemo(() => {
    return unifiedRows.filter((r) => {
      if (applied.month !== 'All Months' && !r.date.startsWith(applied.month)) return false;
      if (applied.staff !== 'All Staff' && r.staff !== applied.staff) return false;
      if (applied.service !== 'All Services' && r.service !== applied.service) return false;
      return true;
    });
  }, [unifiedRows, applied]);

  const summary = useMemo(() => {
    const rev = filtered.reduce((s, r) => s + r.total, 0);
    const rec = filtered.reduce((s, r) => s + r.paid, 0);
    const pending = filtered.reduce((s, r) => s + r.pending, 0);
    const salExp = salaries
      .filter((s) => applied.month === 'All Months' || (s.date || '').startsWith(applied.month))
      .reduce((sum, s) => sum + Number(s.amount || 0), 0);
    const purExp = purchases
      .filter((p) => applied.month === 'All Months' || (p.date || '').startsWith(applied.month))
      .reduce((sum, p) => sum + Number(p.cost || 0), 0);
    const exp = salExp + purExp;
    const profit = rec - exp;
    return { rev, rec, exp, profit, pending, count: filtered.length };
  }, [filtered, salaries, purchases, applied.month]);

  const loadReport = () => {
    setApplied({
      month: monthFilter,
      staff: staffFilter,
      service: serviceFilter,
    });
    onNotify('info', 'Report updated');
  };

  const exportJSON = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      filters: applied,
      summary,
      rows: filtered,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deepika-studio-report-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'Report exported as JSON');
  };

  return (
    <AppShell
      currentRoute="monthly-report.html"
      title="Deepika Sharma"
      subtitle="Monthly Analytics"
      onNavigate={onNavigate}
      onLogout={onLogout}
      headerActions={
        <a
          href="dashboard.html"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('dashboard.html');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700/70 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </a>
      }
    >
      <div className="space-y-6">
        {/* Filters Bar */}
        <section className="erp-surface rounded-2xl p-4 sm:p-5 no-print">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label htmlFor="month" className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Month
              </label>
              <select
                id="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="erp-input text-xs py-2 cursor-pointer"
              >
                <option value="All Months" className="bg-[#0b1120]">All Months</option>
                {monthOptions.map((m) => (
                  <option key={m} value={m} className="bg-[#0b1120]">
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="staff" className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Staff
              </label>
              <select
                id="staff"
                value={staffFilter}
                onChange={(e) => setStaffFilter(e.target.value)}
                className="erp-input text-xs py-2 cursor-pointer"
              >
                <option value="All Staff" className="bg-[#0b1120]">All Staff</option>
                {staffOptions.map((s) => (
                  <option key={s} value={s} className="bg-[#0b1120]">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="service" className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Service
              </label>
              <select
                id="service"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                className="erp-input text-xs py-2 cursor-pointer"
              >
                <option value="All Services" className="bg-[#0b1120]">All Services</option>
                {serviceOptions.map((svc) => (
                  <option key={svc} value={svc} className="bg-[#0b1120]">
                    {svc}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={loadReport}
              className="py-2.5 px-4 bg-[#d4af37] hover:bg-[#e5c158] text-[#070b14] font-bold text-xs rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Generate</span>
            </button>
          </div>
        </section>

        {/* 6 Summary Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <div className="erp-surface rounded-2xl p-4 text-center">
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Revenue</h3>
            <div id="rev" className="mt-1.5 text-lg font-bold text-sky-300 font-mono-num">
              {formatCurrency(summary.rev)}
            </div>
          </div>

          <div className="erp-surface rounded-2xl p-4 text-center">
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Received</h3>
            <div id="rec" className="mt-1.5 text-lg font-bold text-emerald-400 font-mono-num">
              {formatCurrency(summary.rec)}
            </div>
          </div>

          <div className="erp-surface rounded-2xl p-4 text-center">
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Expense</h3>
            <div id="exp" className="mt-1.5 text-lg font-bold text-rose-400 font-mono-num">
              {formatCurrency(summary.exp)}
            </div>
          </div>

          <div className="erp-surface rounded-2xl p-4 text-center">
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Profit</h3>
            <div id="profit" className="mt-1.5 text-lg font-bold text-[#e5c158] font-mono-num">
              {formatCurrency(summary.profit)}
            </div>
          </div>

          <div className="erp-surface rounded-2xl p-4 text-center">
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Pending</h3>
            <div id="pending" className="mt-1.5 text-lg font-bold text-amber-400 font-mono-num">
              {formatCurrency(summary.pending)}
            </div>
          </div>

          <div className="erp-surface rounded-2xl p-4 text-center">
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Clients</h3>
            <div id="count" className="mt-1.5 text-lg font-bold text-white font-mono-num">
              {summary.count}
            </div>
          </div>
        </section>

        {/* Data Table (Exact 7 Columns Preserved) */}
        <section className="erp-surface rounded-2xl overflow-hidden flex flex-col">
          <div className="overflow-x-auto erp-scroll">
            <table className="w-full text-left text-xs border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-[#0e1526] border-b border-[#d4af37]/25 text-[#e5c158] uppercase tracking-wider text-[11px]">
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Service</th>
                  <th className="px-4 py-3 font-semibold">Staff</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 text-right font-semibold">Paid</th>
                  <th className="px-4 py-3 text-right font-semibold">Pending</th>
                </tr>
              </thead>
              <tbody id="rows" className="divide-y divide-slate-800/70">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No report rows found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r, i) => (
                    <tr key={`${r.customer}-${i}`} className="hover:bg-slate-800/35 transition-colors">
                      <td className="px-4 py-3 font-mono-num text-slate-300">{r.date || '-'}</td>
                      <td className="px-4 py-3 font-medium text-white">{r.customer}</td>
                      <td className="px-4 py-3 text-slate-300">{r.service}</td>
                      <td className="px-4 py-3 text-slate-300">{r.staff}</td>
                      <td className="px-4 py-3 text-right font-mono-num text-white">
                        {formatCurrency(r.total)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-emerald-400">
                        {formatCurrency(r.paid)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-amber-400">
                        {formatCurrency(r.pending)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-slate-800/80 flex flex-col sm:flex-row gap-3 bg-[#090e1a]/60 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-xs font-semibold border border-slate-700/70 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print Report</span>
            </button>
            <button
              type="button"
              onClick={exportJSON}
              className="flex-1 py-2.5 px-4 bg-[#d4af37] hover:bg-[#e5c158] text-[#070b14] rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Export Data</span>
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
};
