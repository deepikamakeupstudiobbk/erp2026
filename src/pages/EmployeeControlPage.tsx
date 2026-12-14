import React, { useState } from 'react';
import { ArrowLeft, UserPlus, Trash2 } from 'lucide-react';
import type { EmployeeAccessItem, ErpRoute } from '../types/erp';
import { loadEmployeeAccess, saveEmployeeAccess } from '../lib/erpStore';
import { AppShell } from '../components/AppShell';

interface EmployeeControlPageProps {
  onNavigate: (route: ErpRoute) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export const EmployeeControlPage: React.FC<EmployeeControlPageProps> = ({
  onNavigate,
  onLogout,
  onNotify,
}) => {
  const [list, setList] = useState<EmployeeAccessItem[]>(() => loadEmployeeAccess());
  const [emp, setEmp] = useState('');

  const addEmployee = () => {
    const name = emp.trim();
    if (!name) {
      onNotify('warning', 'Please enter Employee Name');
      return;
    }
    const item: EmployeeAccessItem = {
      id: `ACC_${Date.now()}`,
      name,
      active: true,
      addedAt: new Date().toLocaleDateString('en-IN'),
    };
    const next = [item, ...list];
    setList(next);
    saveEmployeeAccess(next);
    setEmp('');
    onNotify('success', `Access granted for ${name}`);
  };

  const toggleAccess = (id: string) => {
    const next = list.map((item) =>
      item.id === id ? { ...item, active: !item.active } : item
    );
    setList(next);
    saveEmployeeAccess(next);
  };

  const removeEmployee = (id: string) => {
    const next = list.filter((item) => item.id !== id);
    setList(next);
    saveEmployeeAccess(next);
    onNotify('info', 'Employee removed');
  };

  return (
    <AppShell
      currentRoute="employee-control.html"
      title="Employee Access"
      subtitle="Employee Control"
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
      <div className="max-w-2xl mx-auto space-y-6">
        <section className="erp-surface rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-white">Employee Access</h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="emp"
              value={emp}
              onChange={(e) => setEmp(e.target.value)}
              placeholder="Employee Name"
              className="erp-input flex-1"
            />
            <button
              type="button"
              onClick={addEmployee}
              className="px-5 py-2.5 bg-gradient-to-r from-[#d4af37] to-[#e5c158] hover:from-[#e5c158] hover:to-[#f0d78c] text-[#070b14] font-bold text-xs rounded-xl transition-all cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Employee</span>
            </button>
          </div>
        </section>

        <section id="list" className="erp-surface rounded-2xl divide-y divide-slate-800/70">
          {list.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No employees added to access control yet.
            </div>
          ) : (
            list.map((item) => (
              <div
                key={item.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-white">{item.name}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Added {item.addedAt} ·{' '}
                    <span className={item.active ? 'text-emerald-400' : 'text-rose-400'}>
                      {item.active ? 'Active' : 'Revoked'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleAccess(item.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                  >
                    {item.active ? 'Revoke' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeEmployee(item.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </AppShell>
  );
};
