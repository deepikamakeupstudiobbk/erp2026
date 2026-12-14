import React, { useState } from 'react';
import { ArrowLeft, CalendarDays, Plus, Save, Trash2 } from 'lucide-react';
import type { BookingRecord, ErpRoute } from '../types/erp';
import {
  computeBookingPending,
  formatCurrency,
  loadBookings,
  postToSheet,
  saveBookings,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface BookingsPageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
  }) => void;
}

export const BookingsPage: React.FC<BookingsPageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
  onConfirm,
}) => {
  const [bookings, setBookings] = useState<BookingRecord[]>(() => loadBookings());
  const [bookingId, setBookingId] = useState('');
  const [client, setClient] = useState('');
  const [mobile, setMobile] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [pkg, setPkg] = useState('');
  const [amount, setAmount] = useState('');
  const [advance, setAdvance] = useState('');
  const [advDate, setAdvDate] = useState('');

  const generateAutoId = () => {
    if (!bookingId) {
      const code = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
      setBookingId(code);
    }
  };

  const saveBooking = () => {
    if (!client.trim()) {
      onNotify('warning', 'Please enter client name');
      return;
    }
    const id = bookingId || `BK-${Math.floor(1000 + Math.random() * 9000)}`;
    const amtNum = Number(amount || 0);
    const advNum = Number(advance || 0);
    const calc = computeBookingPending({ amount: amtNum, advance: advNum });

    const newRecord: BookingRecord = {
      id,
      client: client.trim(),
      mobile: mobile.trim(),
      eventDate,
      package: pkg.trim(),
      amount: amtNum,
      advance: advNum,
      advDate,
      s1Dt: '',
      s1Svc: '',
      paid1: 0,
      s2Dt: '',
      s2Svc: '',
      paid2: 0,
      s3Dt: '',
      s3Svc: '',
      paid3: 0,
      pending: calc.pending,
      status: calc.status,
    };

    const next = [newRecord, ...bookings];
    setBookings(next);
    saveBookings(next);

    void postToSheet('Bookings', [
      newRecord.id,
      newRecord.client,
      newRecord.mobile,
      newRecord.eventDate,
      newRecord.package,
      newRecord.amount,
      newRecord.advance,
      newRecord.advDate,
      '',
      '',
      0,
      '',
      '',
      0,
      '',
      '',
      0,
      newRecord.pending,
      newRecord.status,
    ]);

    setBookingId('');
    setClient('');
    setMobile('');
    setEventDate('');
    setPkg('');
    setAmount('');
    setAdvance('');
    setAdvDate('');
    onNotify('success', `Booking ${id} saved successfully`);
  };

  const updateRowField = (
    idx: number,
    field: keyof BookingRecord,
    value: string | number
  ) => {
    setBookings((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const updated = { ...row, [field]: value };
        const calc = computeBookingPending(updated);
        return { ...updated, pending: calc.pending, status: calc.status };
      })
    );
  };

  const commitRowUpdate = (idx: number) => {
    saveBookings(bookings);
    const row = bookings[idx];
    if (row) {
      void postToSheet('Bookings', [
        row.id,
        row.client,
        row.mobile,
        row.eventDate,
        row.package,
        row.amount,
        row.advance,
        row.advDate,
        row.s1Dt,
        row.s1Svc,
        row.paid1,
        row.s2Dt,
        row.s2Svc,
        row.paid2,
        row.s3Dt,
        row.s3Svc,
        row.paid3,
        row.pending,
        row.status,
      ]);
      onNotify('success', `Booking ${row.id} updated`);
    }
  };

  const deleteRow = (idx: number) => {
    const target = bookings[idx];
    onConfirm({
      title: 'Delete Booking',
      message: `Remove booking ${target?.id || ''} for ${target?.client || 'client'}?`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        const next = bookings.filter((_, i) => i !== idx);
        setBookings(next);
        saveBookings(next);
        onNotify('info', 'Booking removed');
      },
    });
  };

  return (
    <AppShell
      currentRoute="bookings.html"
      title="Deepika Sharma Makeup Studio"
      subtitle="Bookings & Package Schedule"
      onNavigate={onNavigate}
      onLogout={onLogout}
      headerActions={
        <div className="flex items-center gap-2">
          <a
            href="calendar.html"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('calendar.html');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-900/80 hover:bg-slate-800 text-[#e5c158] border border-[#d4af37]/25 transition-colors whitespace-nowrap"
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Calendar</span>
          </a>
          <a
            href="dashboard.html"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('dashboard.html');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700/70 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </a>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Booking Creation Form (Exact 8 Fields + Button) */}
        <section className="erp-surface rounded-2xl p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#e5c158]" />
            New Booking Entry
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="bookingId" className="block text-xs font-medium text-slate-400 mb-1.5">
                ID
              </label>
              <input
                type="text"
                id="bookingId"
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
                placeholder="ID"
                readOnly
                className="erp-input font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="client" className="block text-xs font-medium text-slate-400 mb-1.5">
                Client
              </label>
              <input
                type="text"
                id="client"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="Client"
                className="erp-input"
              />
            </div>

            <div>
              <label htmlFor="mobile" className="block text-xs font-medium text-slate-400 mb-1.5">
                Mobile
              </label>
              <input
                type="number"
                id="mobile"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="Mobile"
                className="erp-input font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="eventDate" className="block text-xs font-medium text-slate-400 mb-1.5">
                Event Date
              </label>
              <input
                type="date"
                id="eventDate"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="erp-input font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="package" className="block text-xs font-medium text-slate-400 mb-1.5">
                Package
              </label>
              <input
                type="text"
                id="package"
                value={pkg}
                onChange={(e) => setPkg(e.target.value)}
                onBlur={generateAutoId}
                placeholder="Package"
                className="erp-input"
              />
            </div>

            <div>
              <label htmlFor="amount" className="block text-xs font-medium text-slate-400 mb-1.5">
                Total
              </label>
              <input
                type="number"
                id="amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Total"
                className="erp-input font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="advance" className="block text-xs font-medium text-slate-400 mb-1.5">
                Advance
              </label>
              <input
                type="number"
                id="advance"
                value={advance}
                onChange={(e) => setAdvance(e.target.value)}
                placeholder="Advance"
                className="erp-input font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="advDate" className="block text-xs font-medium text-slate-400 mb-1.5">
                Advance Date
              </label>
              <input
                type="date"
                id="advDate"
                value={advDate}
                onChange={(e) => setAdvDate(e.target.value)}
                className="erp-input font-mono-num"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-1">
              <button
                type="button"
                onClick={saveBooking}
                className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-[#d4af37] to-[#e5c158] hover:from-[#e5c158] hover:to-[#f0d78c] text-[#070b14] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-[#d4af37]/15 transition-all cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>SAVE BOOKING</span>
              </button>
            </div>
          </div>
        </section>

        {/* Bookings Ledger Table (Exact 20 Columns Preserved) */}
        <section className="erp-surface rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Bookings Ledger</h2>
            <span className="text-xs font-mono-num text-slate-400">
              {bookings.length} records
            </span>
          </div>
          <div className="overflow-x-auto erp-scroll">
            <table className="w-full border-collapse text-xs min-w-[1560px]">
              <thead>
                <tr className="bg-[#0e1526] border-b border-[#d4af37]/25 text-[#e5c158] uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-2.5 text-left font-semibold">ID</th>
                  <th className="py-3 px-2.5 text-left font-semibold">Client</th>
                  <th className="py-3 px-2.5 text-left font-semibold">Mobile</th>
                  <th className="py-3 px-2.5 text-left font-semibold">Event</th>
                  <th className="py-3 px-2.5 text-left font-semibold">Pkg</th>
                  <th className="py-3 px-2.5 text-right font-semibold">Total</th>
                  <th className="py-3 px-2.5 text-right font-semibold">Adv</th>
                  <th className="py-3 px-2.5 text-left font-semibold">Adv Dt</th>
                  <th className="py-3 px-2.5 text-left font-semibold">S1 Dt</th>
                  <th className="py-3 px-2.5 text-left font-semibold">S1 Svc</th>
                  <th className="py-3 px-2.5 text-right font-semibold">Paid1</th>
                  <th className="py-3 px-2.5 text-left font-semibold">S2 Dt</th>
                  <th className="py-3 px-2.5 text-left font-semibold">S2 Svc</th>
                  <th className="py-3 px-2.5 text-right font-semibold">Paid2</th>
                  <th className="py-3 px-2.5 text-left font-semibold">S3 Dt</th>
                  <th className="py-3 px-2.5 text-left font-semibold">S3 Svc</th>
                  <th className="py-3 px-2.5 text-right font-semibold">Paid3</th>
                  <th className="py-3 px-2.5 text-right font-semibold">Pending</th>
                  <th className="py-3 px-2.5 text-center font-semibold">Status</th>
                  <th className="py-3 px-2.5 text-center font-semibold">Action</th>
                </tr>
              </thead>
              <tbody id="rows" className="divide-y divide-slate-800/70">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={20} className="py-10 text-center text-slate-500">
                      No bookings recorded yet. Use the form above to add a booking.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b, idx) => (
                    <tr key={b.id} className="hover:bg-slate-800/35 transition-colors">
                      <td className="py-2.5 px-2.5 font-mono-num text-[#e5c158] font-medium whitespace-nowrap">
                        {b.id}
                      </td>
                      <td className="py-2.5 px-2.5 font-medium text-white whitespace-nowrap">
                        {b.client}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono-num text-slate-300 whitespace-nowrap">
                        {b.mobile}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono-num text-slate-300 whitespace-nowrap">
                        {b.eventDate || '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-200 whitespace-nowrap">{b.package}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono-num text-white whitespace-nowrap">
                        {formatCurrency(b.amount)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono-num text-emerald-400 whitespace-nowrap">
                        {formatCurrency(b.advance)}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono-num text-slate-400 whitespace-nowrap">
                        {b.advDate || '-'}
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="date"
                          value={b.s1Dt}
                          onChange={(e) => updateRowField(idx, 's1Dt', e.target.value)}
                          className="w-28 bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="text"
                          value={b.s1Svc}
                          onChange={(e) => updateRowField(idx, 's1Svc', e.target.value)}
                          placeholder="Svc 1"
                          className="w-24 bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="number"
                          value={b.paid1 || ''}
                          onChange={(e) => updateRowField(idx, 'paid1', Number(e.target.value || 0))}
                          placeholder="0"
                          className="w-20 text-right bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="date"
                          value={b.s2Dt}
                          onChange={(e) => updateRowField(idx, 's2Dt', e.target.value)}
                          className="w-28 bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="text"
                          value={b.s2Svc}
                          onChange={(e) => updateRowField(idx, 's2Svc', e.target.value)}
                          placeholder="Svc 2"
                          className="w-24 bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="number"
                          value={b.paid2 || ''}
                          onChange={(e) => updateRowField(idx, 'paid2', Number(e.target.value || 0))}
                          placeholder="0"
                          className="w-20 text-right bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="date"
                          value={b.s3Dt}
                          onChange={(e) => updateRowField(idx, 's3Dt', e.target.value)}
                          className="w-28 bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="text"
                          value={b.s3Svc}
                          onChange={(e) => updateRowField(idx, 's3Svc', e.target.value)}
                          placeholder="Svc 3"
                          className="w-24 bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="number"
                          value={b.paid3 || ''}
                          onChange={(e) => updateRowField(idx, 'paid3', Number(e.target.value || 0))}
                          placeholder="0"
                          className="w-20 text-right bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                        />
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono-num font-semibold text-amber-400 whitespace-nowrap">
                        {formatCurrency(b.pending)}
                      </td>
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        <span
                          className={`text-[11px] font-semibold ${
                            b.status === 'PAID' ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => commitRowUpdate(idx)}
                            className="px-2.5 py-1 rounded-md bg-[#d4af37]/15 hover:bg-[#d4af37]/30 text-[#e5c158] border border-[#d4af37]/30 font-semibold text-[11px] cursor-pointer transition-colors"
                          >
                            Update
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRow(idx)}
                            className="p-1.5 rounded-md bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/20 cursor-pointer transition-colors"
                            aria-label="Delete booking"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
};
