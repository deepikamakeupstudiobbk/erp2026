import React, { useState } from 'react';
import { ArrowLeft, RefreshCw, Save, UserPlus, Users } from 'lucide-react';
import type { CustomerRecord, ErpRoute } from '../types/erp';
import {
  computeCustomerPending,
  fetchDailyCustomersFromSheet,
  formatCurrency,
  loadCustomers,
  mergeCustomersWithSheet,
  postToSheet,
  saveCustomers,
  todayISO,
} from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface CustomersPageProps {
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

export const CustomersPage: React.FC<CustomersPageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
  onConfirm,
}) => {
  const [customers, setCustomers] = useState<CustomerRecord[]>(() => loadCustomers());
  const [loadingSheet, setLoadingSheet] = useState(false);

  const [date, setDate] = useState(() => todayISO());
  const [client, setClient] = useState('');
  const [mobile, setMobile] = useState('');
  const [service, setService] = useState('');
  const [staff, setStaff] = useState('Staff 1');
  const [total, setTotal] = useState('');
  const [paid, setPaid] = useState('');

  const syncFromSheet = async () => {
    setLoadingSheet(true);
    const sheetRows = await fetchDailyCustomersFromSheet();
    if (sheetRows.length > 0) {
      setCustomers(mergeCustomersWithSheet(loadCustomers(), sheetRows));
    }
    setLoadingSheet(false);
  };

  const saveCustomer = async () => {
    if (!client.trim()) {
      onNotify('warning', 'Please enter Client Name');
      return;
    }

    const tNum = Number(total || 0);
    const pNum = Number(paid || 0);
    const calc = computeCustomerPending({ total: tNum, paid: pNum });
    const id = `ID_${Date.now()}`;

    const record: CustomerRecord = {
      id,
      date,
      client: client.trim(),
      mobile: mobile.trim(),
      service: service.trim(),
      staff,
      total: tNum,
      paid: pNum,
      s1Dt: '',
      s1Amt: 0,
      s2Dt: '',
      s2Amt: 0,
      pending: calc.pending,
      status: calc.status,
      source: 'local',
    };

    const next = [record, ...customers];
    setCustomers(next);
    saveCustomers(next.filter((c) => c.source !== 'sheet' || localStorage.getItem('erp_customers')?.includes(c.id)));

    await postToSheet('Daily Customer', [
      record.id,
      record.date,
      record.client,
      record.mobile,
      record.service,
      record.staff,
      record.total,
      record.paid,
      '',
      '',
      '',
      '',
      record.pending,
      record.status,
    ]);

    setClient('');
    setMobile('');
    setService('');
    setTotal('');
    setPaid('');
    onNotify('success', 'Customer saved successfully!');
  };

  const updateRowField = (
    idx: number,
    field: 's1Dt' | 's1Amt' | 's2Dt' | 's2Amt',
    value: string | number
  ) => {
    setCustomers((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const updated = { ...row, [field]: value };
        const calc = computeCustomerPending(updated);
        return { ...updated, pending: calc.pending, status: calc.status };
      })
    );
  };

  const handleActionChange = async (idx: number, action: string) => {
    const row = customers[idx];
    if (!row || !action) return;

    if (action === 'Update') {
      const localOnly = customers.map((c) =>
        c.id === row.id ? { ...c, source: 'local' as const } : c
      );
      setCustomers(localOnly);
      saveCustomers(localOnly.filter((c) => c.source !== 'sheet'));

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
      onNotify('success', `Updated ${row.client}`);
    } else if (action === 'Delete') {
      onConfirm({
        title: 'Delete Customer Record',
        message: `Remove daily customer entry for ${row.client}?`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => {
          const next = customers.filter((_, i) => i !== idx);
          setCustomers(next);
          saveCustomers(next.filter((c) => c.source !== 'sheet'));
          onNotify('info', `Removed ${row.client}`);
        },
      });
    }
  };

  return (
    <AppShell
      currentRoute="customers.html"
      title="Daily Customers"
      subtitle="Daily Customer Entries & Payment Settlements"
      onNavigate={onNavigate}
      onLogout={onLogout}
      headerActions={
        <div className="flex items-center gap-2">
          <a
            href="customer-profile.html"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('customer-profile.html');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-900/80 hover:bg-slate-800 text-[#e5c158] border border-[#d4af37]/25 transition-colors whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Customer Profiles</span>
          </a>
          <button
            type="button"
            onClick={() => void syncFromSheet()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingSheet ? 'animate-spin text-[#e5c158]' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <a
            href="dashboard.html"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('dashboard.html');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700/70 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </a>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Daily Customer Entry Form (Exact 7 Fields + Button) */}
        <section className="erp-surface rounded-2xl p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#e5c158]" />
            Daily Customer Entry
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="date" className="block text-xs font-medium text-slate-400 mb-1.5">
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
              <label htmlFor="client" className="block text-xs font-medium text-slate-400 mb-1.5">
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
              <label htmlFor="service" className="block text-xs font-medium text-slate-400 mb-1.5">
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
              <label htmlFor="staff" className="block text-xs font-medium text-slate-400 mb-1.5">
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
              </select>
            </div>

            <div>
              <label htmlFor="total" className="block text-xs font-medium text-slate-400 mb-1.5">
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
              <label htmlFor="paid" className="block text-xs font-medium text-slate-400 mb-1.5">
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
                onClick={() => void saveCustomer()}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-[#d4af37] to-[#e5c158] hover:from-[#e5c158] hover:to-[#f0d78c] text-[#070b14] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-[#d4af37]/15 transition-all cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>SAVE CUSTOMER</span>
              </button>
            </div>
          </div>
        </section>

        {/* Daily Customers Table (Exact 14 Columns Preserved) */}
        <section className="erp-surface rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Customer Records</h2>
            <span className="text-xs font-mono-num text-slate-400">
              {customers.length} entries
            </span>
          </div>

          <div className="overflow-x-auto erp-scroll">
            <table className="w-full border-collapse text-xs min-w-[1160px]">
              <thead>
                <tr className="bg-[#0e1526] border-b border-[#d4af37]/25 text-[#e5c158] uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-3 text-left font-semibold">Date</th>
                  <th className="py-3 px-3 text-left font-semibold">Client</th>
                  <th className="py-3 px-3 text-left font-semibold">Mobile</th>
                  <th className="py-3 px-3 text-left font-semibold">Service</th>
                  <th className="py-3 px-3 text-left font-semibold">Staff</th>
                  <th className="py-3 px-3 text-right font-semibold">Total</th>
                  <th className="py-3 px-3 text-right font-semibold">Paid</th>
                  <th className="py-3 px-3 text-left font-semibold">S1 Dt</th>
                  <th className="py-3 px-3 text-right font-semibold">S1 Amt</th>
                  <th className="py-3 px-3 text-left font-semibold">S2 Dt</th>
                  <th className="py-3 px-3 text-right font-semibold">S2 Amt</th>
                  <th className="py-3 px-3 text-right font-semibold">Pending</th>
                  <th className="py-3 px-3 text-center font-semibold">Status</th>
                  <th className="py-3 px-3 text-center font-semibold">Action</th>
                </tr>
              </thead>
              <tbody id="rows" className="divide-y divide-slate-800/70">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="py-10 text-center text-slate-500">
                      {loadingSheet ? 'Loading customer ledger...' : 'No customer entries found.'}
                    </td>
                  </tr>
                ) : (
                  customers.map((c, idx) => (
                    <tr key={c.id} className="hover:bg-slate-800/35 transition-colors">
                      <td className="py-2.5 px-3 font-mono-num text-slate-300 whitespace-nowrap">
                        {c.date}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-white whitespace-nowrap">
                        {c.client}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-slate-300 whitespace-nowrap">
                        {c.mobile}
                      </td>
                      <td className="py-2.5 px-3 text-slate-200 whitespace-nowrap">
                        {c.service}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">{c.staff}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-white whitespace-nowrap">
                        {formatCurrency(c.total)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-emerald-400 whitespace-nowrap">
                        {formatCurrency(c.paid)}
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="date"
                          value={c.s1Dt}
                          onChange={(e) => updateRowField(idx, 's1Dt', e.target.value)}
                          className="w-28 bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          value={c.s1Amt || ''}
                          onChange={(e) => updateRowField(idx, 's1Amt', Number(e.target.value || 0))}
                          placeholder="0"
                          className="w-20 text-right bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="date"
                          value={c.s2Dt}
                          onChange={(e) => updateRowField(idx, 's2Dt', e.target.value)}
                          className="w-28 bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          value={c.s2Amt || ''}
                          onChange={(e) => updateRowField(idx, 's2Amt', Number(e.target.value || 0))}
                          placeholder="0"
                          className="w-20 text-right bg-slate-950/60 border border-slate-700/70 rounded px-1.5 py-1 text-[11px] text-slate-200 font-mono-num"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-amber-400 whitespace-nowrap">
                        {formatCurrency(c.pending)}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span
                          className={`text-[11px] font-semibold ${
                            c.status === 'PAID' ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <select
                          className="action-select bg-[#070b14] text-[#e5c158] border border-[#d4af37]/40 rounded-lg px-2 py-1 text-[11px] font-medium cursor-pointer focus:outline-none focus:border-[#d4af37]"
                          value=""
                          onChange={(e) => {
                            const val = e.target.value;
                            e.target.value = '';
                            void handleActionChange(idx, val);
                          }}
                        >
                          <option value="">Select</option>
                          <option value="Update">Update</option>
                          <option value="Delete">Delete</option>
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
    </AppShell>
  );
};
