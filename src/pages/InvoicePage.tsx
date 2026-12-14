import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  UserCheck,
  Sparkles,
  Printer,
  Share2,
} from 'lucide-react';
import type { ErpRoute } from '../types/erp';
import { LOGO_PATH, formatCurrency, loadBookings, loadCustomers, todayISO } from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface InvoicePageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

interface InvoiceOption {
  key: string;
  label: string;
  name: string;
  mobile: string;
  service: string;
  date: string;
  total: number;
  paid: number;
  pending: number;
}

export const InvoicePage: React.FC<InvoicePageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
}) => {
  const [logoErr, setLogoErr] = useState(false);

  const options = useMemo<InvoiceOption[]>(() => {
    const customers = loadCustomers().map((c) => {
      const paid = Number(c.paid || 0) + Number(c.s1Amt || 0) + Number(c.s2Amt || 0);
      return {
        key: `cust_${c.id}`,
        label: `${c.client} (${c.service || 'Service'})`,
        name: c.client,
        mobile: c.mobile,
        service: c.service || 'Studio Service',
        date: c.date || todayISO(),
        total: Number(c.total || 0),
        paid,
        pending: Number(c.pending || 0),
      };
    });
    const bookings = loadBookings().map((b) => {
      const paid =
        Number(b.advance || 0) +
        Number(b.paid1 || 0) +
        Number(b.paid2 || 0) +
        Number(b.paid3 || 0);
      return {
        key: `book_${b.id}`,
        label: `${b.client} (${b.package || 'Booking'})`,
        name: b.client,
        mobile: b.mobile,
        service: b.package || 'Bridal Package',
        date: b.eventDate || b.advDate || todayISO(),
        total: Number(b.amount || 0),
        paid,
        pending: Number(b.pending || 0),
      };
    });
    return [...customers, ...bookings];
  }, []);

  const [selectedKey, setSelectedKey] = useState('');
  const selected = useMemo(
    () => options.find((o) => o.key === selectedKey) || null,
    [options, selectedKey]
  );

  const [invoiceNo, setInvoiceNo] = useState('INV-2026-001');
  const [invoiceDate, setInvoiceDate] = useState(() => todayISO());
  const [generated, setGenerated] = useState<{
    name: string;
    mobile: string;
    service: string;
    total: number;
    paid: number;
    pending: number;
  }>({
    name: '-',
    mobile: '-',
    service: '-',
    total: 0,
    paid: 0,
    pending: 0,
  });

  const generateInvoice = () => {
    if (!selected) {
      onNotify('warning', 'Please select a customer first');
      return;
    }
    const num = Math.floor(100 + Math.random() * 900);
    setInvoiceNo(`INV-${new Date().getFullYear()}-${num}`);
    setInvoiceDate(selected.date || todayISO());
    setGenerated({
      name: selected.name,
      mobile: selected.mobile || '-',
      service: selected.service,
      total: selected.total,
      paid: selected.paid,
      pending: selected.pending,
    });
    onNotify('success', `Invoice generated for ${selected.name}`);
  };

  const customPrint = () => {
    window.print();
  };

  const shareWA = () => {
    const targetName = generated.name !== '-' ? generated.name : selected?.name || '';
    const targetMobile = generated.mobile !== '-' ? generated.mobile : selected?.mobile || '';
    if (!targetName) {
      onNotify('warning', 'Generate an invoice before sharing');
      return;
    }

    const msg = `Deepika Makeup Studio - ${invoiceNo}\nDate: ${invoiceDate}\nClient: ${targetName}\nService: ${
      generated.name !== '-' ? generated.service : selected?.service
    }\nTotal: ${formatCurrency(
      generated.name !== '-' ? generated.total : selected?.total || 0
    )}\nPaid: ${formatCurrency(
      generated.name !== '-' ? generated.paid : selected?.paid || 0
    )}\nPending: ${formatCurrency(
      generated.name !== '-' ? generated.pending : selected?.pending || 0
    )}\nThank you for letting us make you shine!`;

    if (navigator.clipboard) {
      void navigator.clipboard.writeText(msg);
    }

    const cleanDigits = targetMobile.replace(/\D/g, '');
    const waHref = cleanDigits
      ? `https://wa.me/${cleanDigits}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;

    const link = document.createElement('a');
    link.href = waHref;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
    onNotify('success', 'Invoice summary copied & WhatsApp link opened');
  };

  return (
    <AppShell
      currentRoute="invoice.html"
      title="Invoice Studio Vault"
      subtitle="Billing Operations"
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Panel: Selection & Controls */}
        <section className="lg:col-span-5 erp-surface rounded-2xl p-5 sm:p-6 space-y-5 no-print">
          <div className="border-b border-slate-800/80 pb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#e5c158]" />
              Target Parameters Selection
            </h2>
          </div>

          <div className="space-y-3.5">
            <div>
              <label htmlFor="customer" className="block text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
                Select Customer Registry
              </label>
              <select
                id="customer"
                value={selectedKey}
                onChange={(e) => setSelectedKey(e.target.value)}
                className="erp-input cursor-pointer"
              >
                <option value="" className="bg-[#0b1120]">Select Customer</option>
                {options.map((opt) => (
                  <option key={opt.key} value={opt.key} className="bg-[#0b1120]">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="mobile" className="block text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
                Registered Mobile Link
              </label>
              <input
                id="mobile"
                value={selected?.mobile || ''}
                placeholder="Mobile profile link"
                readOnly
                className="erp-input font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="service" className="block text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
                Assigned Premium Service
              </label>
              <input
                id="service"
                value={selected?.service || ''}
                placeholder="Service tag mapping"
                readOnly
                className="erp-input"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="total" className="block text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
                  Gross Gross
                </label>
                <input
                  id="total"
                  value={selected ? String(selected.total) : ''}
                  placeholder="Total"
                  readOnly
                  className="erp-input text-center font-mono-num"
                />
              </div>
              <div>
                <label htmlFor="paid" className="block text-[11px] font-semibold text-emerald-400 uppercase mb-1.5">
                  Total Settled
                </label>
                <input
                  id="paid"
                  value={selected ? String(selected.paid) : ''}
                  placeholder="Paid"
                  readOnly
                  className="erp-input text-center font-mono-num text-emerald-400"
                />
              </div>
              <div>
                <label htmlFor="pending" className="block text-[11px] font-semibold text-rose-400 uppercase mb-1.5">
                  Deficit Dues
                </label>
                <input
                  id="pending"
                  value={selected ? String(selected.pending) : ''}
                  placeholder="Pending"
                  readOnly
                  className="erp-input text-center font-mono-num text-rose-400"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={generateInvoice}
              className="py-2.5 px-2.5 bg-gradient-to-r from-[#d4af37] to-[#e5c158] hover:from-[#e5c158] hover:to-[#f0d78c] text-[#070b14] text-xs font-bold rounded-xl transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate</span>
            </button>
            <button
              type="button"
              onClick={customPrint}
              className="py-2.5 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold rounded-xl border border-slate-700/70 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Receipt</span>
            </button>
            <button
              type="button"
              onClick={shareWA}
              className="py-2.5 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          </div>
        </section>

        {/* Right Panel: Printable Receipt */}
        <section className="lg:col-span-7 erp-surface rounded-2xl p-5 sm:p-8 flex items-center justify-center print-only-full">
          <div
            id="invoice"
            className="w-full max-w-md bg-white text-slate-900 p-6 sm:p-7 rounded-2xl shadow-2xl border border-slate-300 flex flex-col gap-4"
          >
            <div className="text-center space-y-1.5 border-b-2 border-dashed border-slate-400 pb-4">
              <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-[#141210] border border-[#d4af37]/50 p-1 mx-auto mb-1 overflow-hidden">
                {!logoErr ? (
                  <img
                    src={LOGO_PATH}
                    alt="Deepika Studio Logo"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover rounded-xl"
                    onError={() => setLogoErr(true)}
                  />
                ) : (
                  <span className="font-serif-brand text-xl font-bold text-[#e5c158]">DS</span>
                )}
              </div>
              <h2 className="font-serif-brand text-2xl font-bold text-black tracking-tight uppercase">
                Deepika Makeup Studio
              </h2>
              <p className="text-xs text-slate-700 font-semibold">
                Premium Hair &amp; Bridal Makeover Zone
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1.5">
                <div
                  id="invoiceNo"
                  className="inline-block text-xs font-mono-num font-bold bg-slate-100 text-black px-3 py-1 rounded-md border border-slate-300"
                >
                  Invoice ID: {invoiceNo}
                </div>
                <div
                  id="invoiceDate"
                  className="inline-block text-xs font-mono-num font-bold bg-slate-100 text-black px-3 py-1 rounded-md border border-slate-300"
                >
                  Date: {invoiceDate}
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-200 text-xs sm:text-sm">
              <div className="flex justify-between items-center py-2.5">
                <span className="font-semibold text-slate-700">Invoice Date</span>
                <span id="showDate" className="font-bold text-black font-mono-num">
                  {invoiceDate}
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <span className="font-semibold text-slate-700">Valued Client</span>
                <span id="showName" className="font-bold text-black">
                  {generated.name}
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <span className="font-semibold text-slate-700">Contact Connection</span>
                <span id="showMobile" className="font-bold text-black font-mono-num">
                  {generated.mobile}
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <span className="font-semibold text-slate-700">Availed Service Plan</span>
                <span id="showService" className="font-bold text-black">
                  {generated.service}
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <span className="font-semibold text-slate-700">Gross Account</span>
                <span id="showTotal" className="font-extrabold text-black font-mono-num">
                  {formatCurrency(generated.total)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <span className="font-semibold text-slate-700">Total Settled Cleared</span>
                <span id="showPaid" className="font-bold text-emerald-700 font-mono-num">
                  {formatCurrency(generated.paid)}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 bg-slate-50 px-2.5 rounded-lg border border-slate-200 mt-1">
                <span className="font-bold text-black">Outstanding Deficit</span>
                <span id="showPending" className="font-extrabold text-rose-600 font-mono-num">
                  {formatCurrency(generated.pending)}
                </span>
              </div>
            </div>

            <div className="text-center pt-3 border-t border-slate-300">
              <p className="text-xs font-semibold text-slate-800 italic">
                Thank you for letting us make you shine! Sparkle on ✨
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
};
