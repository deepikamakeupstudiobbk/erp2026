import React, { useState } from 'react';
import {
  LayoutDashboard,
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
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from 'lucide-react';
import type { ErpRoute } from '../types/erp';
import { LOGO_PATH, getUserRole } from '../lib/erpStore';

interface NavItem {
  label: string;
  route: ErpRoute;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', route: 'dashboard.html', icon: LayoutDashboard },
  { label: 'Booking', route: 'bookings.html', icon: CalendarCheck2 },
  { label: 'Customers', route: 'customers.html', icon: Users },
  { label: 'Expenses', route: 'expenses.html', icon: Wallet },
  { label: 'Reports', route: 'monthly-report.html', icon: BarChart3 },
  { label: 'Profiles', route: 'profiles.html', icon: UserCircle2 },
  { label: 'Invoice', route: 'invoice.html', icon: FileText },
  { label: 'Backup Center', route: 'backup.html', icon: DatabaseBackup },
  { label: 'Notifications', route: 'notifications.html', icon: Bell },
  { label: 'Settings', route: 'settings.html', icon: Settings },
];

interface AppShellProps {
  currentRoute: ErpRoute;
  title: string;
  subtitle?: string;
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  currentRoute,
  title,
  subtitle,
  onNavigate,
  onLogout,
  headerActions,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const role = getUserRole() || 'Admin';

  const handleNavClick = (e: React.MouseEvent, route: ErpRoute) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <div className="min-h-screen flex bg-transparent text-slate-100">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-40 h-screen flex flex-col border-r border-slate-800/80 bg-[#090e1a]/95 backdrop-blur-2xl transition-all duration-200 ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-[252px]'
        } ${
          mobileOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Lockup */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 shrink-0">
          <a
            href="dashboard.html"
            onClick={(e) => handleNavClick(e, 'dashboard.html')}
            className="flex items-center gap-3 min-w-0"
          >
            <div className="h-10 w-10 rounded-xl bg-[#141210] border border-[#d4af37]/35 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              {!logoError ? (
                <img
                  src={LOGO_PATH}
                  alt="Deepika Studio Logo"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <span className="font-serif-brand text-base font-bold text-[#e5c158]">DS</span>
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white tracking-tight truncate">
                  Deepika Studio
                </div>
                <div className="text-[11px] text-[#d4af37]/85 font-medium truncate">
                  ERP Suite
                </div>
              </div>
            )}
          </a>

          {/* Desktop Collapse Button */}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="hidden lg:flex items-center justify-center h-8 w-8 rounded-lg text-slate-400 hover:text-[#e5c158] hover:bg-slate-800/60 transition-colors cursor-pointer"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden flex items-center justify-center h-8 w-8 rounded-lg text-slate-400 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links (Exact Preserved Items) */}
        <nav className="flex-1 overflow-y-auto erp-scroll py-3 px-2.5 space-y-1" aria-label="Primary Navigation">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => handleNavClick(e, item.route)}
                title={collapsed ? item.label : undefined}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-[#d4af37]/14 text-[#f0d78c] border border-[#d4af37]/30 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/55 border border-transparent'
                } ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    active ? 'text-[#e5c158]' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Footer / Session & Logout */}
        <div className="p-3 border-t border-slate-800/80 space-y-2 shrink-0">
          {!collapsed && (
            <div className="px-2.5 py-1.5 flex items-center justify-between text-xs text-slate-400">
              <span>Role</span>
              <span className="font-medium text-[#e5c158]">{role}</span>
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            title="Logout"
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-300 bg-rose-950/35 hover:bg-rose-900/50 border border-rose-500/20 transition-colors cursor-pointer whitespace-nowrap ${
              collapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className={collapsed ? 'lg:hidden' : ''}>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Top Header Bar */}
        <header className="no-print sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#080d18]/85 backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden flex items-center justify-center h-10 w-10 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white cursor-pointer shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-white tracking-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-400 truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerActions}
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto erp-enter print-only-full">
          {children}
        </main>

        {/* Footer */}
        <footer className="no-print sticky bottom-0 z-20 py-2.5 px-6 border-t border-slate-800/80 bg-[#080d18]/90 backdrop-blur-md text-center text-xs text-slate-400">
          Powered by <span className="font-semibold text-[#e5c158]">dswebcraft</span>
        </footer>
      </div>
    </div>
  );
};
