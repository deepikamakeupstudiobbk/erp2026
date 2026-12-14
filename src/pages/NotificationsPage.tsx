import React, { useMemo } from 'react';
import { ArrowLeft, BellRing, Repeat, Clock } from 'lucide-react';
import type { ErpRoute } from '../types/erp';
import {
  formatCurrency,
  loadBookings,
  loadCalendarSlots,
  loadCustomers,
  todayISO,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface NotificationsPageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  onNavigate,
  onLogout,
}) => {
  const bookings = useMemo(() => loadBookings(), []);
  const customers = useMemo(() => loadCustomers(), []);
  const calendarSlots = useMemo(() => loadCalendarSlots(), []);

  const computed = useMemo(() => {
    const today = todayISO();
    const pendingItems = [
      ...bookings
        .filter((b) => Number(b.pending || 0) > 0)
        .map((b) => ({
          id: `pb_${b.id}`,
          category: 'Pending Payment',
          title: b.client,
          detail: `${b.package || 'Booking'} · Pending ${formatCurrency(Number(b.pending || 0))}`,
          route: 'bookings.html' as ErpRoute,
        })),
      ...customers
        .filter((c) => Number(c.pending || 0) > 0)
        .map((c) => ({
          id: `pc_${c.id}`,
          category: 'Pending Payment',
          title: c.client,
          detail: `${c.service || 'Service'} · Pending ${formatCurrency(Number(c.pending || 0))}`,
          route: 'customers.html' as ErpRoute,
        })),
    ];

    const followUps = [
      ...bookings
        .filter((b) => b.eventDate && b.eventDate >= today)
        .map((b) => ({
          id: `fb_${b.id}`,
          category: 'Follow Up',
          title: b.client,
          detail: `Upcoming event on ${b.eventDate} · ${b.package || 'Booking'}`,
          route: 'bookings.html' as ErpRoute,
        })),
      ...calendarSlots
        .filter((s) => s.status === 'Upcoming' && s.date >= today)
        .map((s) => ({
          id: `fc_${s.id}`,
          category: 'Follow Up',
          title: s.customer,
          detail: `Scheduled slot ${s.date} ${s.time} · ${s.service}`,
          route: 'calendar.html' as ErpRoute,
        })),
    ];

    // Repeat clients by mobile or lowercase name
    const counts = new Map<string, number>();
    [...customers.map((c) => c.mobile || c.client), ...bookings.map((b) => b.mobile || b.client)]
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean)
      .forEach((k) => counts.set(k, (counts.get(k) || 0) + 1));

    const repeatKeys = Array.from(counts.entries()).filter(([, c]) => c > 1);
    const repeatItems = repeatKeys.map(([key, cnt]) => ({
      id: `rep_${key}`,
      category: 'Repeat Client',
      title: key,
      detail: `${cnt} studio visits recorded`,
      route: 'customer-profile.html' as ErpRoute,
    }));

    return {
      pendingCount: pendingItems.length,
      followCount: followUps.length,
      repeatCount: repeatItems.length,
      allNotifications: [...pendingItems, ...followUps, ...repeatItems],
    };
  }, [bookings, customers, calendarSlots]);

  return (
    <AppShell
      currentRoute="notifications.html"
      title="Deepika Sharma"
      subtitle="Makeup Studio & Academy"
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
        {/* Stats Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="erp-surface rounded-2xl p-5 border-rose-500/25">
            <p className="text-xs uppercase font-semibold text-rose-400 tracking-wider">Pending</p>
            <div id="pendingCount" className="text-3xl font-bold text-white mt-1.5 font-mono-num">
              {computed.pendingCount}
            </div>
          </div>

          <div className="erp-surface rounded-2xl p-5 border-amber-500/25">
            <p className="text-xs uppercase font-semibold text-amber-400 tracking-wider">Follow Ups</p>
            <div id="followCount" className="text-3xl font-bold text-white mt-1.5 font-mono-num">
              {computed.followCount}
            </div>
          </div>

          <div className="erp-surface rounded-2xl p-5 border-emerald-500/25">
            <p className="text-xs uppercase font-semibold text-emerald-400 tracking-wider">Repeats</p>
            <div id="repeatCount" className="text-3xl font-bold text-white mt-1.5 font-mono-num">
              {computed.repeatCount}
            </div>
          </div>
        </section>

        {/* Notifications List */}
        <section
          id="notifyList"
          className="erp-surface rounded-2xl p-5 space-y-3 min-h-[260px]"
        >
          {computed.allNotifications.length === 0 ? (
            <div className="py-16 flex items-center justify-center text-slate-500 text-xs">
              No active notifications.
            </div>
          ) : (
            computed.allNotifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onNavigate(n.route)}
                className="w-full text-left bg-slate-950/45 hover:bg-slate-900/80 border border-slate-800/80 hover:border-[#d4af37]/35 rounded-xl p-4 flex items-center justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-[#d4af37]/10 border border-[#d4af37]/25 flex items-center justify-center text-[#e5c158] shrink-0">
                    {n.category === 'Pending Payment' ? (
                      <BellRing className="w-4 h-4 text-rose-400" />
                    ) : n.category === 'Follow Up' ? (
                      <Clock className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Repeat className="w-4 h-4 text-emerald-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{n.title}</div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">{n.detail}</div>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#e5c158] shrink-0">
                  {n.category}
                </span>
              </button>
            ))
          )}
        </section>
      </div>
    </AppShell>
  );
};
