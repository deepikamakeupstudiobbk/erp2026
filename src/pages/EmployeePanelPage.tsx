import React, { useState } from 'react';
import { LogOut, RefreshCw, Save } from 'lucide-react';
import type { CustomerRecord, ErpRoute } from '../types/erp';
import {
  LOGO_PATH,
  computeCustomerPending,
  fetchDailyCustomersFromSheet,
  formatCurrency,
  loadCustomers,
  mergeCustomersWithSheet,
  postToSheet,
  saveCustomers,
  todayISO,
} from '../lib/erpStore';

interface EmployeePanelPageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export const EmployeePanelPage: React.FC<EmployeePanelPageProps> = ({
  onLogout,
  onNotify,
}) => {
  const [rows, setRows] = useState<CustomerRecord[]>(() => loadCustomers());
  const [loading, setLoading] = useState(false);
  const [logoErr, setLogoErr] = useState(false);

  const [date, setDate] = useState(() => todayISO());
  const [client, setClient] = useState('');
  const [mobile, setMobile] = useState('');
  const [service, setService] = useState('');
  const [staff, setStaff] = useState('Staff 1');
  const [total, setTotal] = useState('');
  const [paid, setPaid] = useState('');

  const loadSheet = async () => {
    setLoading(true);
    const sheetRows = await fetchDailyCustomersFromSheet();
    if (sheetRows.length > 0) {
      setRows(mergeCustomersWithSheet(loadCustomers(), sheetRows));
    }
    setLoading(false);
  };

  const saveEntry = async () => {
    if (!client.trim()) {
      onNotify('warning', 'Please enter Client Name');
      return;
    }

    const t = Number(total || 0);
    const p = Number(paid || 0);
    const pending = Math.max(0, t - p);
    const id = `ID_${Date.now()}`;

    const record: CustomerRecord = {
      id,
      date,
      client: client.trim(),
      mobile: mobile.trim(),
      service: service.trim(),
      staff,
      total: t,
      paid: p,
      s1Dt: '',
      s1Amt: 0,
      s2Dt: '',
      s2Amt: 0,
      pending,
      status: 'PENDING',
      source: 'local',
    };

    const next = [record, ...rows];
    setRows(next);
    saveCustomers(next.filter((r) => r.source !== 'sheet'));

    await postToSheet('Daily Customer', [
      record.id,
      record.date,
      record.client,
      record.mobile,
      record.service,
      record.staff,
      t,
      p,
      '',
      '',
      '',
      '',
      pending,
      'PENDING',
    ]);

    setClient('');
    setMobile('');
    setService('');
    setTotal('');
    setPaid('');
    onNotify('success', 'Entry Saved Successfully!');
  };

  const updateRowField = (
    idx: number,
    field: 's1Dt' | 's1Amt' | 's2Dt' | 's2Amt',
    value: string | number
  ) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const updated = { ...row, [field]: value };
        const calc = computeCustomerPending(updated);
        return { ...updated, pending: calc.pending, status: calc.status };
      })
    );
  };

  const handleRowAction = async (idx: number, action: string) => {
    const row = rows[idx];
    if (!row || action !== 'Update') return;

    await postToSheet('Daily Customer', [
      row.id,
      row.date,
      row.client,
      row.mobile,
      row.service,
      row.staff,
      row.total,
      row.paid,
      row.s1Dt,
      row.s1Amt,
      row.s2Dt,
      row.s2Amt,
      row.pending,
      row.status,
    ]);
    saveCustomers(rows.filter((r) => r.source !== 'sheet'));
    onNotify('success', `Updated ${row.client}`);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6 erp-enter">
      {/* Header */}
      <header className="erp-surface rounded-2xl px-5 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-[#141210] border border-[#d4af37]/35 flex items-center justify-center overflow-hidden shrink-0">
            {!logoErr ? (
              <img
                src={LOGO_PATH}
                alt="Logo"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                onError={() => setLogoErr(true)}
              />
            ) : (
              <span className="font-serif-brand font-bold text-[#e5c158]">DS</span>
            )}
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Employee Panel ERP
            </h2>
            <p className="text-xs text-[#d4af37]/85">Daily Customer Entry & Ledger</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadSheet()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#e5c158]' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Form Card */}
      <section className="erp-surface rounded-2xl p-5 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="date" className="block text-xs text-slate-400 mb-1">
              Date
            </label>
            <input
              type="date"
              id="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="erp-input font-mono-num"
            />
          </div>
          <div>
            <label htmlFor="client" className="block text-xs text-slate-400 mb-1">
              Client Name
            </label>
            <input
              type="text"
              id="client"
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="Client Name"
              className="erp-input"
            />
          </div>
          <div>
            <label htmlFor="mobile" className="block text-xs text-slate-400 mb-1">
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
            <label htmlFor="service" className="block text-xs text-slate-400 mb-1">
              Service
            </label>
            <input
              type="text"
              id="service"
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="Service"
              className="erp-input"
            />
          </div>
          <div>
            <label htmlFor="staff" className="block text-xs text-slate-400 mb-1">
              Staff
            </label>
            <select
              id="staff"
              value={staff}
              onChange={(e) => setStaff(e.target.value)}
              className="erp-input cursor-pointer"
            >
              <option value="Staff 1" className="bg-[#0b1120]">Staff 1</option>
              <option value="Staff 2" className="bg-[#0b1120]">Staff 2</option>
              <option value="na" className="bg-[#0b1120]">na</option>
            </select>
          </div>
          <div>
            <label htmlFor="total" className="block text-xs text-slate-400 mb-1">
              Total Amount
            </label>
            <input
              type="number"
              id="total"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              placeholder="Total Amount"
              className="erp-input font-mono-num"
            />
          </div>
          <div>
            <label htmlFor="paid" className="block text-xs text-slate-400 mb-1">
              Paid Amount
            </label>
            <input
              type="number"
              id="paid"
              value={paid}
              onChange={(e) => setPaid(e.target.value)}
              placeholder="Paid Amount"
              className="erp-input font-mono-num"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => void saveEntry()}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-[#d4af37] to-[#e5c158] hover:from-[#e5c158] hover:to-[#f0d78c] text-[#070b14] font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>SAVE CUSTOMER</span>
            </button>
          </div>
        </div>
      </section>

      {/* Table Card */}
      <section className="erp-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto erp-scroll">
          <table className="w-full border-collapse text-xs min-w-[1160px]">
            <thead>
              <tr className="bg-[#0e1526] border-b border-[#d4af37]/25 text-[#e5c158] uppercase tracking-wider text-[11px]">
                <th className="py-3 px-2.5 text-left font-semibold">Date</th>
                <th className="py-3 px-2.5 text-left font-semibold">Client</th>
                <th className="py-3 px-2.5 text-left font-semibold">Mobile</th>
                <th className="py-3 px-2.5 text-left font-semibold">Service</th>
                <th className="py-3 px-2.5 text-left font-semibold">Staff</th>
                <th className="py-3 px-2.5 text-right font-semibold">Total</th>
                <th className="py-3 px-2.5 text-right font-semibold">Paid</th>
                <th className="py-3 px-2.5 text-left font-semibold">S1 Dt</th>
                <th className="py-3 px-2.5 text-right font-semibold">S1 Amt</th>
                <th className="py-3 px-2.5 text-left font-semibold">S2 Dt</th>
                <th className="py-3 px-2.5 text-right font-semibold">S2 Amt</th>
                <th className="py-3 px-2.5 text-right font-semibold">Pending</th>
                <th className="py-3 px-2.5 text-center font-semibold">Status</th>
                <th className="py-3 px-2.5 text-center font-semibold">Action</th>
              </tr>
            </thead>
            <tbody id="rows" className="divide-y divide-slate-800/70">
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={14} className="py-10 text-center text-slate-400">
                    Loading data...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={14} className="py-10 text-center text-slate-500">
                    No Data Found
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr key={row.id} className="hover:bg-slate-800/35 transition-colors">
                    <td className="py-2.5 px-2.5 font-mono-num text-slate-300">{row.date}</td>
                    <td className="py-2.5 px-2.5 font-medium text-white">{row.client}</td>
                    <td className="py-2.5 px-2.5 font-mono-num text-slate-300">{row.mobile}</td>
                    <td className="py-2.5 px-2.5 text-slate-200">{row.service}</td>
                    <td className="py-2.5 px-2.5 text-slate-300">{row.staff}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono-num text-white">
                      {formatCurrency(row.total)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono-num text-emerald-400">
                      {formatCurrency(row.paid)}
                    </td>
                    <td className="py-2 px-1.5">
                      <input
                        type="date"
                        id={`s1dt_${index}`}
                        value={row.s1Dt}
                        onChange={(e) => updateRowField(index, 's1Dt', e.target.value)}
                        className="w-28 bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                      />
                    </td>
                    <td className="py-2 px-1.5">
                      <input
                        type="number"
                        id={`s1amt_${index}`}
                        value={row.s1Amt || ''}
                        onChange={(e) =>
                          updateRowField(index, 's1Amt', Number(e.target.value || 0))
                        }
                        className="w-20 text-right bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                      />
                    </td>
                    <td className="py-2 px-1.5">
                      <input
                        type="date"
                        id={`s2dt_${index}`}
                        value={row.s2Dt}
                        onChange={(e) => updateRowField(index, 's2Dt', e.target.value)}
                        className="w-28 bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                      />
                    </td>
                    <td className="py-2 px-1.5">
                      <input
                        type="number"
                        id={`s2amt_${index}`}
                        value={row.s2Amt || ''}
                        onChange={(e) =>
                          updateRowField(index, 's2Amt', Number(e.target.value || 0))
                        }
                        className="w-20 text-right bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                      />
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono-num font-semibold text-amber-400">
                      {formatCurrency(row.pending)}
                    </td>
                    <td className="py-2.5 px-2.5 text-center">
                      <span
                        className={`text-[11px] font-semibold ${
                          row.status === 'PAID' ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-center">
                      <select
                        id={`action_${index}`}
                        value=""
                        onChange={(e) => {
                          const val = e.target.value;
                          e.target.value = '';
                          void handleRowAction(index, val);
                        }}
                        className="action-select bg-[#070b14] text-[#e5c158] border border-[#d4af37]/40 rounded-lg px-2 py-1 text-[11px] font-medium cursor-pointer"
                      >
                        <option value="">Select</option>
                        <option value="Update">Update</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      </div>
      <footer className="sticky bottom-0 z-20 py-2.5 px-6 border-t border-slate-800/80 bg-[#080d18]/90 backdrop-blur-md text-center text-xs text-slate-400">
        Powered by <span className="font-semibold text-[#e5c158]">dswebcraft</span>
      </footer>
    </div>
  );
};
