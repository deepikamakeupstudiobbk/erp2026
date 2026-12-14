import React, { useState } from 'react';
import { ArrowLeft, Store, Shield, UserCheck } from 'lucide-react';
import type { ErpRoute, StudioSettings } from '../types/erp';
import {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  loadSettings,
  resetErpOperationalData,
  saveSettingsStore,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface SettingsPageProps {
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

export const SettingsPage: React.FC<SettingsPageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
  onConfirm,
}) => {
  const [settings, setSettings] = useState<StudioSettings>(() => loadSettings());

  const [newLoginUser, setNewLoginUser] = useState('');
  const [newLoginPass, setNewLoginPass] = useState('');

  const [empUser, setEmpUser] = useState('');
  const [empPass, setEmpPass] = useState('');

  const saveSettings = () => {
    saveSettingsStore(settings);
    onNotify('success', 'Studio settings saved');
  };

  const resetERP = () => {
    onConfirm({
      title: 'Reset ERP',
      message: 'Reset all operational records and restore default studio configuration?',
      confirmLabel: 'Reset',
      danger: true,
      onConfirm: () => {
        resetErpOperationalData();
        setSettings(DEFAULT_SETTINGS);
        saveSettingsStore(DEFAULT_SETTINGS);
        onNotify('warning', 'ERP settings & data reset');
      },
    });
  };

  const changeLogin = () => {
    const u = newLoginUser.trim();
    const p = newLoginPass.trim();
    if (!u || !p) {
      onNotify('warning', 'Enter both New Admin User ID and Password');
      return;
    }
    localStorage.setItem(STORAGE_KEYS.adminUser, u);
    localStorage.setItem(STORAGE_KEYS.adminPass, p);
    setNewLoginUser('');
    setNewLoginPass('');
    onNotify('success', 'Admin login credentials updated');
  };

  const changeEmployee = () => {
    const u = empUser.trim();
    const p = empPass.trim();
    if (!u || !p) {
      onNotify('warning', 'Enter both Employee User ID and Password');
      return;
    }
    localStorage.setItem(STORAGE_KEYS.empUser, u);
    localStorage.setItem(STORAGE_KEYS.empPass, p);
    setEmpUser('');
    setEmpPass('');
    onNotify('success', 'Employee login credentials updated');
  };

  return (
    <AppShell
      currentRoute="settings.html"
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Column 1: Studio Configuration */}
        <section className="erp-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="border-b border-slate-800/80 pb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#e5c158] flex items-center gap-2">
                <Store className="w-4 h-4" />
                Studio Configuration
              </h3>
            </div>

            <div className="space-y-3">
              <input
                id="studioName"
                value={settings.studioName}
                onChange={(e) => setSettings({ ...settings, studioName: e.target.value })}
                placeholder="Studio Name"
                className="erp-input text-xs"
              />
              <input
                id="ownerName"
                value={settings.ownerName}
                onChange={(e) => setSettings({ ...settings, ownerName: e.target.value })}
                placeholder="Owner Name"
                className="erp-input text-xs"
              />
              <input
                id="mobile"
                value={settings.mobile}
                onChange={(e) => setSettings({ ...settings, mobile: e.target.value })}
                placeholder="Mobile Number"
                className="erp-input text-xs font-mono-num"
              />
              <input
                id="address"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                placeholder="Address"
                className="erp-input text-xs"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  id="tax"
                  type="number"
                  value={settings.tax}
                  onChange={(e) => setSettings({ ...settings, tax: e.target.value })}
                  placeholder="Tax %"
                  className="erp-input text-xs font-mono-num"
                />
                <select
                  id="currency"
                  value={settings.currency}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                  className="erp-input text-xs cursor-pointer"
                >
                  <option value="₹" className="bg-[#0b1120]">₹ INR</option>
                  <option value="$" className="bg-[#0b1120]">$ USD</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-1 text-xs text-slate-300">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id="dark"
                  checked={settings.dark}
                  onChange={(e) => setSettings({ ...settings, dark: e.target.checked })}
                  className="rounded accent-[#d4af37] h-4 w-4"
                />
                <span>Dark Mode</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id="backup"
                  checked={settings.backup}
                  onChange={(e) => setSettings({ ...settings, backup: e.target.checked })}
                  className="rounded accent-[#d4af37] h-4 w-4"
                />
                <span>Auto Backup</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id="employee"
                  checked={settings.employee}
                  onChange={(e) => setSettings({ ...settings, employee: e.target.checked })}
                  className="rounded accent-[#d4af37] h-4 w-4"
                />
                <span>Employee Access</span>
              </label>
            </div>
          </div>

          <div className="flex gap-2.5 pt-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={saveSettings}
              className="flex-1 py-2.5 px-4 bg-gradient-to-r from-[#d4af37] to-[#e5c158] hover:from-[#e5c158] hover:to-[#f0d78c] text-[#070b14] font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              Save Settings
            </button>
            <button
              type="button"
              onClick={resetERP}
              className="px-4 py-2.5 bg-slate-800/80 hover:bg-rose-950/60 hover:text-rose-300 border border-slate-700/70 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>
        </section>

        {/* Column 2: Admin Gatekeeper */}
        <section className="erp-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="border-b border-slate-800/80 pb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Admin Gatekeeper
              </h3>
            </div>

            <div className="space-y-3">
              <input
                id="newLoginUser"
                value={newLoginUser}
                onChange={(e) => setNewLoginUser(e.target.value)}
                placeholder="New Admin User ID"
                className="erp-input text-xs"
              />
              <input
                type="password"
                id="newLoginPass"
                value={newLoginPass}
                onChange={(e) => setNewLoginPass(e.target.value)}
                placeholder="New Admin Password"
                className="erp-input text-xs"
              />
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Admin parameters controls data sync operations, system overrides and database purges.
            </p>
          </div>

          <button
            type="button"
            onClick={changeLogin}
            className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Update Login
          </button>
        </section>

        {/* Column 3: Staff Access */}
        <section className="erp-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="border-b border-slate-800/80 pb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <UserCheck className="w-4 h-4" />
                Staff Access
              </h3>
            </div>

            <div className="space-y-3">
              <input
                id="empUser"
                value={empUser}
                onChange={(e) => setEmpUser(e.target.value)}
                placeholder="Employee User ID"
                className="erp-input text-xs"
              />
              <input
                type="password"
                id="empPass"
                value={empPass}
                onChange={(e) => setEmpPass(e.target.value)}
                placeholder="Employee Password"
                className="erp-input text-xs"
              />
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Staff restricted accounts can perform booking alterations and expense tracking entries only.
            </p>
          </div>

          <button
            type="button"
            onClick={changeEmployee}
            className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Update Employee
          </button>
        </section>
      </div>
    </AppShell>
  );
};
