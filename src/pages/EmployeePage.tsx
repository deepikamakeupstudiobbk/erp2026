import React, { useState } from 'react';
import { CalendarCheck2, ListChecks, LogOut, ShieldCheck } from 'lucide-react';
import type { EmployeeWorkEntry, ErpRoute } from '../types/erp';
import {
  formatCurrency,
  loadEmployeeEntries,
  saveEmployeeEntries,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface EmployeePageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export const EmployeePage: React.FC<EmployeePageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
}) => {
  const [entries, setEntries] = useState<EmployeeWorkEntry[]>(() => loadEmployeeEntries());
  const [clientName, setClientName] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [amount, setAmount] = useState('');

  const saveBooking = () => {
    if (!clientName.trim() || !serviceName.trim() || !amount) {
      onNotify('warning', 'Please fill all details!');
      return;
    }

    const entry: EmployeeWorkEntry = {
      id: `EMP_${Date.now()}`,
      clientName: clientName.trim(),
      serviceName: serviceName.trim(),
      amount: Number(amount),
      createdAt: new Date().toLocaleDateString('en-IN'),
    };

    const next = [entry, ...entries];
    setEntries(next);
    saveEmployeeEntries(next);
    setClientName('');
    setServiceName('');
    setAmount('');
    onNotify('success', 'Entry Saved Successfully!');
  };

  return (
    <AppShell
      currentRoute="employee.html"
      title="Employee Portal"
      subtitle="Staff Access Panel"
      onNavigate={onNavigate}
      onLogout={onLogout}
      headerActions={
        <div className="flex items-center gap-2">
          <a
            href="employee-control.html"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('employee-control.html');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-900/80 hover:bg-slate-800 text-[#e5c158] border border-[#d4af37]/25 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Employee Access</span>
          </a>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600/90 hover:bg-rose-500 text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Booking / Work Entry */}
        <section className="erp-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="border-b border-slate-800/80 pb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4" />
                New Booking / Work Entry
              </h3>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="clientName" className="block text-xs text-slate-400 mb-1">
                  Client Name
                </label>
                <input
                  id="clientName"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Client Name"
                  className="erp-input"
                />
              </div>

              <div>
                <label htmlFor="serviceName" className="block text-xs text-slate-400 mb-1">
                  Service Type
                </label>
                <input
                  id="serviceName"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  placeholder="Service Type (e.g. Bridal Makeup)"
                  className="erp-input"
                />
              </div>

              <div>
                <label htmlFor="amount" className="block text-xs text-slate-400 mb-1">
                  Amount Received
                </label>
                <input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount Received"
                  className="erp-input font-mono-num"
                />
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Staff restricted accounts can perform booking alterations and expense tracking entries here.
            </p>
          </div>

          <button
            type="button"
            onClick={saveBooking}
            className="w-full py-2.5 px-4 bg-gradient-to-r from-[#d4af37] to-[#e5c158] hover:from-[#e5c158] hover:to-[#f0d78c] text-[#070b14] font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            Submit Entry
          </button>
        </section>

        {/* Recent Work Entries */}
        <section className="erp-surface rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className="border-b border-slate-800/80 pb-3 mb-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#e5c158] flex items-center gap-2">
              <ListChecks className="w-4 h-4" />
              Recent Work Entries
            </h3>
          </div>

          <div id="entryList" className="flex-1 overflow-y-auto erp-scroll space-y-2.5 max-h-[380px]">
            {entries.length === 0 ? (
              <p className="text-center py-12 text-xs text-slate-500">
                No entries recorded yet.
              </p>
            ) : (
              entries.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-950/50 border border-slate-800/80 p-3.5 rounded-xl flex justify-between items-center text-xs"
                >
                  <div>
                    <strong className="text-white font-semibold">{item.clientName}</strong>
                    <span className="text-slate-400"> · {item.serviceName}</span>
                  </div>
                  <div className="text-emerald-400 font-bold font-mono-num">
                    {formatCurrency(item.amount)}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
};
