import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  UserCheck,
  ShoppingBag,
  Clock,
  Search,
  BarChart2,
  FileSpreadsheet,
  Plus,
  Trash2,
} from 'lucide-react';
import type { ErpRoute, PurchaseExpense, SalaryExpense } from '../types/erp';
import {
  formatCurrency,
  loadPurchases,
  loadSalaries,
  savePurchases,
  saveSalaries,
  todayISO,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface ExpensesPageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export const ExpensesPage: React.FC<ExpensesPageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
}) => {
  const [salaries, setSalaries] = useState<SalaryExpense[]>(() => loadSalaries());
  const [purchases, setPurchases] = useState<PurchaseExpense[]>(() => loadPurchases());
  const [search, setSearch] = useState('');

  // Salary form state
  const [sDate, setSDate] = useState(() => todayISO());
  const [sMonth, setSMonth] = useState('');
  const [sStaff, setSStaff] = useState('');
  const [sAmount, setSAmount] = useState('');
  const [sMode, setSMode] = useState('');
  const [sNotes, setSNotes] = useState('');

  // Purchase form state
  const [pDate, setPDate] = useState(() => todayISO());
  const [pItem, setPItem] = useState('');
  const [pCost, setPCost] = useState('');
  const [pSupplier, setPSupplier] = useState('');
  const [pQty, setPQty] = useState('');
  const [pNotes, setPNotes] = useState('');

  const addSalary = () => {
    if (!sStaff.trim() || !sAmount) {
      onNotify('warning', 'Please enter Staff Name and Amount');
      return;
    }
    const item: SalaryExpense = {
      id: `SAL_${Date.now()}`,
      date: sDate,
      month: sMonth.trim(),
      staff: sStaff.trim(),
      amount: Number(sAmount),
      mode: sMode.trim() || 'Cash',
      notes: sNotes.trim(),
    };
    const next = [item, ...salaries];
    setSalaries(next);
    saveSalaries(next);
    setSMonth('');
    setSStaff('');
    setSAmount('');
    setSMode('');
    setSNotes('');
    onNotify('success', 'Salary expense recorded');
  };

  const addPurchase = () => {
    if (!pItem.trim() || !pCost) {
      onNotify('warning', 'Please enter Item Name and Cost');
      return;
    }
    const item: PurchaseExpense = {
      id: `PUR_${Date.now()}`,
      date: pDate,
      item: pItem.trim(),
      cost: Number(pCost),
      supplier: pSupplier.trim(),
      qty: pQty.trim(),
      notes: pNotes.trim(),
    };
    const next = [item, ...purchases];
    setPurchases(next);
    savePurchases(next);
    setPItem('');
    setPCost('');
    setPSupplier('');
    setPQty('');
    setPNotes('');
    onNotify('success', 'Material purchase recorded');
  };

  const removeSalary = (id: string) => {
    const next = salaries.filter((s) => s.id !== id);
    setSalaries(next);
    saveSalaries(next);
    onNotify('info', 'Salary entry removed');
  };

  const removePurchase = (id: string) => {
    const next = purchases.filter((p) => p.id !== id);
    setPurchases(next);
    savePurchases(next);
    onNotify('info', 'Purchase entry removed');
  };

  const totals = useMemo(() => {
    const salaryTotal = salaries.reduce((sum, s) => sum + Number(s.amount || 0), 0);
    const purchaseTotal = purchases.reduce((sum, p) => sum + Number(p.cost || 0), 0);
    const grandTotal = salaryTotal + purchaseTotal;
    return { salaryTotal, purchaseTotal, grandTotal };
  }, [salaries, purchases]);

  const combinedHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = [
      ...salaries.map((s) => ({
        id: s.id,
        type: 'Salary' as const,
        date: s.date,
        title: s.staff,
        meta: [s.month, s.mode, s.notes].filter(Boolean).join(' · '),
        amount: s.amount,
      })),
      ...purchases.map((p) => ({
        id: p.id,
        type: 'Purchase' as const,
        date: p.date,
        title: p.item,
        meta: [p.supplier, p.qty ? `Qty: ${p.qty}` : '', p.notes].filter(Boolean).join(' · '),
        amount: p.cost,
      })),
    ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.meta.toLowerCase().includes(q) ||
        r.type.toLowerCase().includes(q) ||
        r.date.includes(q)
    );
  }, [salaries, purchases, search]);

  const monthReportText = useMemo(() => {
    const count = salaries.length + purchases.length;
    if (count === 0) return 'No active operational log rows compute.';
    return `${salaries.length} salary entries & ${purchases.length} material purchases · Grand Total ${formatCurrency(
      totals.grandTotal
    )}`;
  }, [salaries.length, purchases.length, totals.grandTotal]);

  const downloadCSV = () => {
    const headers = ['Type', 'Date', 'Title', 'Details', 'Amount'];
    const lines = [
      headers.join(','),
      ...combinedHistory.map((r) =>
        [
          r.type,
          r.date,
          `"${r.title.replace(/"/g, '""')}"`,
          `"${r.meta.replace(/"/g, '""')}"`,
          r.amount,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deepika-studio-expenses-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'Expense CSV downloaded');
  };

  return (
    <AppShell
      currentRoute="expenses.html"
      title="Expense Command Center"
      subtitle="Outflow Architecture"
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
        {/* 3 Summary KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="erp-surface rounded-2xl p-4">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Payroll Distributed
            </div>
            <div id="salaryValue" className="text-2xl font-bold text-white mt-1.5 font-mono-num">
              {formatCurrency(totals.salaryTotal)}
            </div>
          </div>

          <div className="erp-surface rounded-2xl p-4">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Material Procurement
            </div>
            <div id="purchaseValue" className="text-2xl font-bold text-[#e5c158] mt-1.5 font-mono-num">
              {formatCurrency(totals.purchaseTotal)}
            </div>
          </div>

          <div className="erp-surface rounded-2xl p-4 border-rose-500/25">
            <div className="text-[11px] font-semibold text-rose-400 uppercase tracking-wider">
              Grand Total Accumulation
            </div>
            <div id="grandValue" className="text-2xl font-bold text-rose-400 mt-1.5 font-mono-num">
              {formatCurrency(totals.grandTotal)}
            </div>
          </div>
        </section>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Forms */}
          <div className="lg:col-span-5 space-y-5">
            {/* Staff Salary Log */}
            <section className="erp-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#e5c158]" />
                  Staff Salary Log
                </h2>
                <button
                  type="button"
                  onClick={addSalary}
                  aria-label="Add Salary"
                  className="h-8 px-3 rounded-lg bg-[#d4af37] hover:bg-[#e5c158] text-[#070b14] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="sDate" className="block text-[11px] text-slate-400 mb-1">
                    Date
                  </label>
                  <input
                    id="sDate"
                    type="date"
                    value={sDate}
                    onChange={(e) => setSDate(e.target.value)}
                    className="erp-input text-xs py-2 font-mono-num"
                  />
                </div>
                <div>
                  <label htmlFor="sMonth" className="block text-[11px] text-slate-400 mb-1">
                    Month
                  </label>
                  <input
                    id="sMonth"
                    type="text"
                    value={sMonth}
                    onChange={(e) => setSMonth(e.target.value)}
                    placeholder="Month"
                    className="erp-input text-xs py-2"
                  />
                </div>
                <div>
                  <label htmlFor="sStaff" className="block text-[11px] text-slate-400 mb-1">
                    Staff Name
                  </label>
                  <input
                    id="sStaff"
                    type="text"
                    value={sStaff}
                    onChange={(e) => setSStaff(e.target.value)}
                    placeholder="Staff Name"
                    className="erp-input text-xs py-2"
                  />
                </div>
                <div>
                  <label htmlFor="sAmount" className="block text-[11px] text-slate-400 mb-1">
                    Amount (₹)
                  </label>
                  <input
                    id="sAmount"
                    type="number"
                    value={sAmount}
                    onChange={(e) => setSAmount(e.target.value)}
                    placeholder="Amount (₹)"
                    className="erp-input text-xs py-2 font-mono-num"
                  />
                </div>
                <div>
                  <label htmlFor="sMode" className="block text-[11px] text-slate-400 mb-1">
                    Cash / UPI
                  </label>
                  <input
                    id="sMode"
                    type="text"
                    value={sMode}
                    onChange={(e) => setSMode(e.target.value)}
                    placeholder="Cash / UPI"
                    className="erp-input text-xs py-2"
                  />
                </div>
                <div>
                  <label htmlFor="sNotes" className="block text-[11px] text-slate-400 mb-1">
                    Notes Summary
                  </label>
                  <input
                    id="sNotes"
                    type="text"
                    value={sNotes}
                    onChange={(e) => setSNotes(e.target.value)}
                    placeholder="Notes Summary"
                    className="erp-input text-xs py-2"
                  />
                </div>
              </div>

              <div
                id="salaryList"
                className="max-h-28 overflow-y-auto erp-scroll border-t border-slate-800/70 pt-2.5 space-y-1.5 text-xs"
              >
                {salaries.length === 0 ? (
                  <p className="text-slate-500">No salary logs added yet.</p>
                ) : (
                  salaries.slice(0, 5).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between text-slate-300 py-1"
                    >
                      <span className="truncate pr-2">
                        {s.staff} · {s.date}
                      </span>
                      <span className="font-mono-num text-white shrink-0">
                        {formatCurrency(s.amount)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Material Procurement */}
            <section className="erp-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#e5c158]" />
                  Material Procurement
                </h2>
                <button
                  type="button"
                  onClick={addPurchase}
                  aria-label="Add Purchase"
                  className="h-8 px-3 rounded-lg bg-[#d4af37] hover:bg-[#e5c158] text-[#070b14] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="pDate" className="block text-[11px] text-slate-400 mb-1">
                    Date
                  </label>
                  <input
                    id="pDate"
                    type="date"
                    value={pDate}
                    onChange={(e) => setPDate(e.target.value)}
                    className="erp-input text-xs py-2 font-mono-num"
                  />
                </div>
                <div>
                  <label htmlFor="pItem" className="block text-[11px] text-slate-400 mb-1">
                    Item Name
                  </label>
                  <input
                    id="pItem"
                    type="text"
                    value={pItem}
                    onChange={(e) => setPItem(e.target.value)}
                    placeholder="Item Name"
                    className="erp-input text-xs py-2"
                  />
                </div>
                <div>
                  <label htmlFor="pCost" className="block text-[11px] text-slate-400 mb-1">
                    Cost (₹)
                  </label>
                  <input
                    id="pCost"
                    type="number"
                    value={pCost}
                    onChange={(e) => setPCost(e.target.value)}
                    placeholder="Cost (₹)"
                    className="erp-input text-xs py-2 font-mono-num"
                  />
                </div>
                <div>
                  <label htmlFor="pSupplier" className="block text-[11px] text-slate-400 mb-1">
                    Supplier Vendor
                  </label>
                  <input
                    id="pSupplier"
                    type="text"
                    value={pSupplier}
                    onChange={(e) => setPSupplier(e.target.value)}
                    placeholder="Supplier Vendor"
                    className="erp-input text-xs py-2"
                  />
                </div>
                <div>
                  <label htmlFor="pQty" className="block text-[11px] text-slate-400 mb-1">
                    Qty Count
                  </label>
                  <input
                    id="pQty"
                    type="text"
                    value={pQty}
                    onChange={(e) => setPQty(e.target.value)}
                    placeholder="Qty Count"
                    className="erp-input text-xs py-2"
                  />
                </div>
                <div>
                  <label htmlFor="pNotes" className="block text-[11px] text-slate-400 mb-1">
                    Procure Notes
                  </label>
                  <input
                    id="pNotes"
                    type="text"
                    value={pNotes}
                    onChange={(e) => setPNotes(e.target.value)}
                    placeholder="Procure Notes"
                    className="erp-input text-xs py-2"
                  />
                </div>
              </div>

              <div
                id="purchaseList"
                className="max-h-28 overflow-y-auto erp-scroll border-t border-slate-800/70 pt-2.5 space-y-1.5 text-xs"
              >
                {purchases.length === 0 ? (
                  <p className="text-slate-500">No purchase logs added yet.</p>
                ) : (
                  purchases.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between text-slate-300 py-1"
                    >
                      <span className="truncate pr-2">
                        {p.item} · {p.date}
                      </span>
                      <span className="font-mono-num text-[#e5c158] shrink-0">
                        {formatCurrency(p.cost)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Registry Log History */}
          <section className="lg:col-span-7 erp-surface rounded-2xl p-5 flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-2">
                <Clock className="w-4 h-4 text-rose-400" />
                Registry Log History
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter parameters..."
                  className="erp-input pl-9 py-1.5 text-xs"
                />
              </div>
            </div>

            <div
              id="historyList"
              className="flex-1 overflow-y-auto erp-scroll mt-3 max-h-[460px] divide-y divide-slate-800/70"
            >
              {combinedHistory.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-500">
                  No expense registry records match your filter.
                </div>
              ) : (
                combinedHistory.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 px-2 flex items-center justify-between gap-3 hover:bg-slate-800/30 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold text-white">
                        <span>{item.title}</span>
                        <span className="text-slate-500 font-normal">·</span>
                        <span
                          className={`text-[11px] font-medium ${
                            item.type === 'Salary' ? 'text-sky-300' : 'text-[#e5c158]'
                          }`}
                        >
                          {item.type}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {item.date} {item.meta ? `· ${item.meta}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-bold font-mono-num text-rose-300">
                        {formatCurrency(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          item.type === 'Salary'
                            ? removeSalary(item.id)
                            : removePurchase(item.id)
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        aria-label="Delete expense"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Footer Report Bar */}
        <footer className="erp-surface rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <BarChart2 className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="font-semibold text-slate-400 uppercase tracking-wider text-[11px]">
              Report Analytics:
            </span>
            <span id="monthReport" className="text-slate-200 font-medium">
              {monthReportText}
            </span>
          </div>

          <button
            type="button"
            onClick={downloadCSV}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export (.CSV)</span>
          </button>
        </footer>
      </div>
    </AppShell>
  );
};
