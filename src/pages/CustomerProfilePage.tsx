import React, { useMemo, useState } from 'react';
import { ArrowLeft, Search, Plus } from 'lucide-react';
import type { ErpRoute } from '../types/erp';
import {
  computeBookingPending,
  computeCustomerPending,
  formatCurrency,
  loadBookings,
  loadCustomers,
  saveBookings,
  saveCustomers,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface CustomerProfilePageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

interface ProfileCardData {
  id: string;
  kind: 'booking' | 'customer';
  name: string;
  mobile: string;
  totalBill: number;
  paid: number;
  pending: number;
  status: string;
}

export const CustomerProfilePage: React.FC<CustomerProfilePageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
}) => {
  const [query, setQuery] = useState('');
  const [bookings, setBookings] = useState(() => loadBookings());
  const [customers, setCustomers] = useState(() => loadCustomers());
  const [activePayTarget, setActivePayTarget] = useState<ProfileCardData | null>(null);
  const [payAmount, setPayAmount] = useState('');

  const profiles = useMemo<ProfileCardData[]>(() => {
    const fromBookings = bookings.map((b) => {
      const paid =
        Number(b.advance || 0) +
        Number(b.paid1 || 0) +
        Number(b.paid2 || 0) +
        Number(b.paid3 || 0);
      return {
        id: b.id,
        kind: 'booking' as const,
        name: b.client,
        mobile: b.mobile,
        totalBill: Number(b.amount || 0),
        paid,
        pending: Number(b.pending || 0),
        status: b.status || (Number(b.pending || 0) <= 0 ? 'PAID' : 'PENDING'),
      };
    });

    const fromCustomers = customers.map((c) => {
      const paid = Number(c.paid || 0) + Number(c.s1Amt || 0) + Number(c.s2Amt || 0);
      return {
        id: c.id,
        kind: 'customer' as const,
        name: c.client,
        mobile: c.mobile,
        totalBill: Number(c.total || 0),
        paid,
        pending: Number(c.pending || 0),
        status: c.status || (Number(c.pending || 0) <= 0 ? 'PAID' : 'PENDING'),
      };
    });

    const all = [...fromCustomers, ...fromBookings];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (p) => p.name.toLowerCase().includes(q) || p.mobile.toLowerCase().includes(q)
    );
  }, [bookings, customers, query]);

  const handleReceivePayment = () => {
    if (!activePayTarget) return;
    const amt = Number(payAmount || 0);
    if (amt <= 0) {
      onNotify('warning', 'Enter a valid payment amount');
      return;
    }

    if (activePayTarget.kind === 'customer') {
      const next = customers.map((c) => {
        if (c.id !== activePayTarget.id) return c;
        const updated = { ...c, paid: Number(c.paid || 0) + amt };
        const calc = computeCustomerPending(updated);
        return { ...updated, pending: calc.pending, status: calc.status };
      });
      setCustomers(next);
      saveCustomers(next);
    } else {
      const next = bookings.map((b) => {
        if (b.id !== activePayTarget.id) return b;
        const updated = { ...b, advance: Number(b.advance || 0) + amt };
        const calc = computeBookingPending(updated);
        return { ...updated, pending: calc.pending, status: calc.status };
      });
      setBookings(next);
      saveBookings(next);
    }

    onNotify('success', `Recorded ${formatCurrency(amt)} payment for ${activePayTarget.name}`);
    setActivePayTarget(null);
    setPayAmount('');
  };

  return (
    <AppShell
      currentRoute="customer-profile.html"
      title="Customer Profiles"
      subtitle="Manage history, payments, and ledgers"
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
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer by name or mobile..."
            className="erp-input pl-10 py-3"
          />
        </div>

        {profiles.length === 0 ? (
          <div className="erp-surface rounded-2xl p-10 text-center text-sm text-slate-400">
            No customer profiles found. Add entries in Daily Customers or Bookings to view ledgers here.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {profiles.map((p) => (
              <div
                key={`${p.kind}-${p.id}`}
                className="erp-surface rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#d4af37]/40 transition-colors"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-base text-white truncate">{p.name}</h2>
                    <p className="text-slate-400 text-xs font-mono-num mt-0.5">{p.mobile || '-'}</p>
                  </div>
                  <span
                    className={`text-[11px] font-bold tracking-wider uppercase ${
                      p.status === 'PAID' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800/80">
                  <div>
                    <p className="text-[11px] text-slate-400 uppercase">Total Bill</p>
                    <p className="font-bold text-white font-mono-num mt-0.5">
                      {formatCurrency(p.totalBill)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400 uppercase">Paid</p>
                    <p className="font-bold text-emerald-400 font-mono-num mt-0.5">
                      {formatCurrency(p.paid)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActivePayTarget(p);
                    setPayAmount(String(p.pending > 0 ? p.pending : ''));
                  }}
                  className="w-full py-2.5 px-4 bg-[#d4af37] hover:bg-[#e5c158] text-[#070b14] rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Receive Payment</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Receive Payment Modal */}
      {activePayTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm erp-surface-gold rounded-2xl p-6 erp-enter space-y-4">
            <h3 className="text-base font-semibold text-white">
              Receive Payment · {activePayTarget.name}
            </h3>
            <div>
              <label htmlFor="receiveAmt" className="block text-xs text-slate-400 mb-1.5">
                Payment Amount
              </label>
              <input
                id="receiveAmt"
                type="number"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="Enter amount"
                className="erp-input font-mono-num"
              />
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActivePayTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReceivePayment}
                className="px-4 py-2 text-xs font-bold bg-[#d4af37] hover:bg-[#e5c158] text-[#070b14] rounded-lg cursor-pointer"
              >
                Save Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
