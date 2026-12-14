import React from 'react';
import {
  ArrowLeft,
  Server,
  Download,
  Upload,
  AlertTriangle,
  Info,
} from 'lucide-react';
import type { ErpRoute } from '../types/erp';
import {
  exportFullBackupJson,
  importFullBackupJson,
  resetErpOperationalData,
  todayISO,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface BackupPageProps {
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

export const BackupPage: React.FC<BackupPageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
  onConfirm,
}) => {
  const exportData = () => {
    const json = exportFullBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deepika-studio-erp-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'System backup exported');
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importFullBackupJson(String(reader.result || ''));
      if (ok) {
        onNotify('success', 'Backup restored successfully');
      } else {
        onNotify('error', 'Invalid backup file format');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const resetData = () => {
    onConfirm({
      title: 'Reset ERP Ledger',
      message:
        'This action permanently purges the operational system ledger (bookings, customers, expenses, and calendar slots). Continue?',
      confirmLabel: 'Reset ERP',
      danger: true,
      onConfirm: () => {
        resetErpOperationalData();
        onNotify('warning', 'Operational ERP ledger has been reset');
      },
    });
  };

  return (
    <AppShell
      currentRoute="backup.html"
      title="Backup Center"
      subtitle="Database Administration & Recovery"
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
          <span>Exit</span>
        </a>
      }
    >
      <div className="max-w-2xl mx-auto erp-surface-gold rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3.5 border-b border-slate-800/80 pb-5">
          <div className="h-11 w-11 bg-[#d4af37]/12 border border-[#d4af37]/30 text-[#e5c158] rounded-xl flex items-center justify-center">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Backup Center</h2>
            <p className="text-xs text-slate-400">Database Administration &amp; Recovery</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={exportData}
            className="group py-4 px-5 bg-slate-950/50 hover:bg-slate-950/80 border border-slate-800 hover:border-[#d4af37]/45 text-left rounded-2xl transition-all cursor-pointer"
          >
            <div className="h-9 w-9 bg-[#d4af37]/12 text-[#e5c158] rounded-lg flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <Download className="w-4 h-4" />
            </div>
            <div className="text-sm font-bold text-white">Export Backup</div>
            <div className="text-xs text-slate-400 mt-1">
              Download entire system records to storage.
            </div>
          </button>

          <label className="group py-4 px-5 bg-slate-950/50 hover:bg-slate-950/80 border border-slate-800 hover:border-emerald-500/45 text-left rounded-2xl transition-all cursor-pointer">
            <input type="file" id="file" accept=".json,application/json" hidden onChange={handleFileImport} />
            <div className="h-9 w-9 bg-emerald-500/12 text-emerald-400 rounded-lg flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <Upload className="w-4 h-4" />
            </div>
            <div className="text-sm font-bold text-white">Import Backup</div>
            <div className="text-xs text-slate-400 mt-1">
              Restore and sync database from local file.
            </div>
          </label>
        </div>

        {/* Danger Zone */}
        <div className="border-t border-slate-800/80 pt-5">
          <div className="bg-rose-500/5 border border-rose-500/20 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Danger Zone</span>
              </div>
              <p className="text-xs text-slate-400">
                This action permanently purges the operational system ledger.
              </p>
            </div>
            <button
              type="button"
              onClick={resetData}
              className="w-full sm:w-auto px-5 py-2.5 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white font-bold text-xs rounded-xl border border-rose-500/35 transition-colors cursor-pointer"
            >
              Reset ERP
            </button>
          </div>
        </div>

        {/* Operation System Manual */}
        <div className="bg-slate-950/35 border border-slate-800/70 rounded-xl p-4 text-xs space-y-2.5 text-slate-400">
          <div className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] border-b border-slate-800 pb-2 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#e5c158]" />
            <span>Operation System Manual</span>
          </div>
          <div className="flex gap-2">
            <span className="text-[#e5c158] font-bold shrink-0">Export:</span>
            <span>Generates a backup copy of current metrics, records, and users onto your device.</span>
          </div>
          <div className="flex gap-2">
            <span className="text-emerald-400 font-bold shrink-0">Import:</span>
            <span>Overwrites the current working database session and restores prior structures completely.</span>
          </div>
          <div className="flex gap-2">
            <span className="text-rose-400 font-bold shrink-0">Reset:</span>
            <span>Wipes total structural tracking tables. Action cannot be undone. Recommended only before seasonal cycles.</span>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
