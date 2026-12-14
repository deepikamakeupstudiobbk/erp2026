import React, { useState } from 'react';
import { User, Lock, ChevronDown, ArrowRight, Eye, EyeOff } from 'lucide-react';
import type { ErpRoute } from '../types/erp';
import { LOGO_PATH, validateLogin } from '../lib/erpStore';

interface LoginPageProps {
  onNavigate: (route: ErpRoute) => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate, onNotify }) => {
  const [role, setRole] = useState<'Admin' | 'Employee'>('Admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [logoErr, setLogoErr] = useState(false);

  const login = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');

    const ok = validateLogin(role, email.trim(), password.trim());
    if (ok) {
      onNotify('success', `Signed in as ${role}`);
      if (role === 'Admin') {
        onNavigate('dashboard.html');
      } else {
        onNavigate('employee-panel.html');
      }
    } else {
      setErrorMsg('Invalid Username or Password!');
      onNotify('error', 'Invalid Username or Password!');
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-between px-4 py-3 relative overflow-x-hidden">
      {/* Subtle Ambient Accent Orbs */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#d4af37]/8 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-sky-500/8 rounded-full blur-3xl pointer-events-none" />

      <div className="flex-1 w-full flex items-center justify-center py-1 relative z-10">
        <div className="w-full max-w-[410px] erp-surface-gold rounded-2xl p-5 sm:p-6 erp-enter">
          {/* Brand Header */}
          <div className="text-center mb-4">
            <div className="inline-flex items-center justify-center h-14 w-14 bg-[#141210] rounded-xl p-1 border border-[#d4af37]/35 shadow-xl mb-2.5 overflow-hidden">
              {!logoErr ? (
                <img
                  src={LOGO_PATH}
                  alt="Deepika Studio Logo"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover rounded-lg"
                  onError={() => setLogoErr(true)}
                />
              ) : (
                <span className="font-serif-brand text-xl font-bold text-[#e5c158]">DS</span>
              )}
            </div>

            <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold tracking-tight text-[#f8f5ee]">
              Deepika Studio ERP
            </h1>
            <p className="text-[11px] text-[#d4af37]/85 mt-1 tracking-widest uppercase font-medium">
              Studio Management System
            </p>
          </div>

          {/* Sign-In Form */}
          <form onSubmit={login} className="space-y-3">
            <div>
              <label
                htmlFor="role"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Select System Role
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#d4af37]/80 pointer-events-none">
                  <User className="w-4 h-4" />
                </span>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'Admin' | 'Employee')}
                  className="erp-input pl-11 pr-10 appearance-none cursor-pointer font-medium"
                >
                  <option value="Admin" className="bg-[#0b1120] text-slate-100">
                    Admin
                  </option>
                  <option value="Employee" className="bg-[#0b1120] text-slate-100">
                    Employee
                  </option>
                </select>
                <span className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 pointer-events-none">
                  <ChevronDown className="w-4 h-4" />
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Username / Email
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  className="erp-input pl-11"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="erp-input pl-11 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-gradient-to-r from-[#d4af37] to-[#e5c158] hover:from-[#e5c158] hover:to-[#f0d78c] text-[#070b14] font-bold text-sm rounded-xl shadow-lg shadow-[#d4af37]/15 transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer mt-1"
            >
              <span>Sign In to System</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      <footer className="relative z-10 py-1.5 text-center text-xs text-slate-400 shrink-0">
        Powered by <span className="font-semibold text-[#e5c158]">dswebcraft</span>
      </footer>
    </div>
  );
};
