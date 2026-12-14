import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import type { CalendarSlot, ErpRoute } from '../types/erp';
import {
  loadCalendarSlots,
  saveCalendarSlots,
  todayISO,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface CalendarPageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
}) => {
  const [slots, setSlots] = useState<CalendarSlot[]>(() => loadCalendarSlots());
  const [bDate, setBDate] = useState(() => todayISO());
  const [bTime, setBTime] = useState('');
  const [bCustomer, setBCustomer] = useState('');
  const [bMobile, setBMobile] = useState('');
  const [bService, setBService] = useState('');
  const [bStaff, setBStaff] = useState('');

  const counts = useMemo(() => {
    const today = todayISO();
    const todayCount = slots.filter((s) => s.date === today).length;
    const upcoming = slots.filter((s) => s.status === 'Upcoming').length;
    const completed = slots.filter((s) => s.status === 'Completed').length;
    return { todayCount, upcoming, completed };
  }, [slots]);

  const saveBooking = () => {
    if (!bDate || !bCustomer.trim()) {
      onNotify('warning', 'Please enter Appointment Date and Customer Name');
      return;
    }

    const slot: CalendarSlot = {
      id: `CAL_${Date.now()}`,
      date: bDate,
      time: bTime || '10:00',
      customer: bCustomer.trim(),
      mobile: bMobile.trim(),
      service: bService.trim() || 'Studio Service',
      staff: bStaff.trim() || 'Studio Artist',
      status: 'Upcoming',
    };

    const next = [slot, ...slots].sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
    );
    setSlots(next);
    saveCalendarSlots(next);
    setBTime('');
    setBCustomer('');
    setBMobile('');
    setBService('');
    setBStaff('');
    onNotify('success', 'Appointment slot reserved');
  };

  const toggleStatus = (id: string) => {
    const next = slots.map((s) =>
      s.id === id
        ? { ...s, status: s.status === 'Upcoming' ? ('Completed' as const) : ('Upcoming' as const) }
        : s
    );
    setSlots(next);
    saveCalendarSlots(next);
  };

  const removeSlot = (id: string) => {
    const next = slots.filter((s) => s.id !== id);
    setSlots(next);
    saveCalendarSlots(next);
    onNotify('info', 'Appointment removed');
  };

  return (
    <AppShell
      currentRoute="calendar.html"
      title="Booking Calendar"
      subtitle="Appointments · Schedule · Customer Flow"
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
        {/* 3 Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="erp-surface rounded-2xl p-5 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Today&apos;s Bookings
              </h3>
              <div id="todayCount" className="text-3xl font-bold text-white mt-1 font-mono-num">
                {counts.todayCount}
              </div>
            </div>
            <Calendar className="w-8 h-8 text-slate-700" />
          </div>

          <div className="erp-surface rounded-2xl p-5 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Upcoming Slots
              </h3>
              <div id="upcoming" className="text-3xl font-bold text-[#e5c158] mt-1 font-mono-num">
                {counts.upcoming}
              </div>
            </div>
            <CalendarClock className="w-8 h-8 text-slate-700" />
          </div>

          <div className="erp-surface rounded-2xl p-5 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Completed Sessions
              </h3>
              <div id="completed" className="text-3xl font-bold text-emerald-400 mt-1 font-mono-num">
                {counts.completed}
              </div>
            </div>
            <CalendarCheck className="w-8 h-8 text-slate-700" />
          </div>
        </section>

        {/* Book / Schedule New Slot */}
        <section className="erp-surface rounded-2xl p-5 sm:p-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#e5c158] mb-4 flex items-center gap-2">
            <CalendarPlus className="w-4 h-4" />
            Book / Schedule New Slot
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="bDate" className="block text-xs font-medium text-slate-400 mb-1.5">
                Appointment Date
              </label>
              <input
                type="date"
                id="bDate"
                value={bDate}
                onChange={(e) => setBDate(e.target.value)}
                className="erp-input font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="bTime" className="block text-xs font-medium text-slate-400 mb-1.5">
                Slot Time
              </label>
              <input
                type="time"
                id="bTime"
                value={bTime}
                onChange={(e) => setBTime(e.target.value)}
                className="erp-input font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="bCustomer" className="block text-xs font-medium text-slate-400 mb-1.5">
                Customer Name
              </label>
              <input
                type="text"
                id="bCustomer"
                value={bCustomer}
                onChange={(e) => setBCustomer(e.target.value)}
                placeholder="Customer Name"
                className="erp-input"
              />
            </div>

            <div>
              <label htmlFor="bMobile" className="block text-xs font-medium text-slate-400 mb-1.5">
                Mobile Number
              </label>
              <input
                type="number"
                id="bMobile"
                value={bMobile}
                onChange={(e) => setBMobile(e.target.value)}
                placeholder="Mobile Number"
                className="erp-input font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="bService" className="block text-xs font-medium text-slate-400 mb-1.5">
                Required Service
              </label>
              <input
                type="text"
                id="bService"
                value={bService}
                onChange={(e) => setBService(e.target.value)}
                placeholder="Service"
                className="erp-input"
              />
            </div>

            <div>
              <label htmlFor="bStaff" className="block text-xs font-medium text-slate-400 mb-1.5">
                Assigned Staff / Artist
              </label>
              <input
                type="text"
                id="bStaff"
                value={bStaff}
                onChange={(e) => setBStaff(e.target.value)}
                placeholder="Staff"
                className="erp-input"
              />
            </div>

            <div className="sm:col-span-2 md:col-span-3 flex justify-end pt-1">
              <button
                type="button"
                onClick={saveBooking}
                className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-[#d4af37] to-[#e5c158] hover:from-[#e5c158] hover:to-[#f0d78c] text-[#070b14] font-bold text-xs rounded-xl transition-all cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Reserve Appointment Slot</span>
              </button>
            </div>
          </div>
        </section>

        {/* Active Schedule Stream */}
        <section className="erp-surface rounded-2xl p-5 sm:p-6">
          <div className="border-b border-slate-800/80 pb-3 mb-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Active Schedule Stream
            </h3>
          </div>

          <div id="bookingList" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {slots.length === 0 ? (
              <div className="col-span-full text-center py-10 border border-dashed border-slate-800 rounded-xl bg-slate-950/20 text-slate-500 text-xs">
                No active appointment cards mapped for selected period timeline view.
              </div>
            ) : (
              slots.map((s) => (
                <div
                  key={s.id}
                  className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <span className="truncate">{s.customer}</span>
                      <span
                        className={`text-[11px] font-medium ${
                          s.status === 'Completed' ? 'text-emerald-400' : 'text-[#e5c158]'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 truncate">
                      <span className="font-mono-num">{s.date} · {s.time}</span> · {s.service} · {s.staff}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleStatus(s.id)}
                      className="p-2 rounded-lg bg-slate-900 hover:bg-emerald-950/60 text-slate-300 hover:text-emerald-400 border border-slate-800 cursor-pointer"
                      title={s.status === 'Completed' ? 'Mark Upcoming' : 'Mark Completed'}
                      aria-label="Toggle appointment status"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSlot(s.id)}
                      className="p-2 rounded-lg bg-slate-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 border border-slate-800 cursor-pointer"
                      aria-label="Remove appointment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
