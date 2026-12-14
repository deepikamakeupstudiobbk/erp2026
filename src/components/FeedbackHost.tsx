import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import type { ToastMessage } from '../types/erp';

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

interface FeedbackHostProps {
  toasts: ToastMessage[];
  onDismissToast: (id: string) => void;
  confirmState: ConfirmState | null;
  onCloseConfirm: () => void;
}

export const FeedbackHost: React.FC<FeedbackHostProps> = ({
  toasts,
  onDismissToast,
  confirmState,
  onCloseConfirm,
}) => {
  return (
    <>
      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0 no-print"
      >
        {toasts.map((t) => {
          const styles =
            t.type === 'success'
              ? 'border-emerald-500/30 bg-[#0d1915]/95 text-emerald-200'
              : t.type === 'error'
                ? 'border-rose-500/30 bg-[#1c0f14]/95 text-rose-200'
                : t.type === 'warning'
                  ? 'border-amber-500/30 bg-[#1c160c]/95 text-amber-200'
                  : 'border-[#d4af37]/30 bg-[#0e1525]/95 text-slate-100';

          const Icon =
            t.type === 'success'
              ? CheckCircle2
              : t.type === 'error'
                ? AlertCircle
                : t.type === 'warning'
                  ? AlertTriangle
                  : Info;

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-xl shadow-2xl erp-enter ${styles}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <p className="text-xs font-medium flex-1 leading-relaxed">{t.text}</p>
              <button
                type="button"
                onClick={() => onDismissToast(t.id)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Confirmation Modal */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm no-print"
        >
          <div className="w-full max-w-md erp-surface-gold rounded-2xl p-6 erp-enter">
            <h3 className="text-base font-semibold text-white mb-2">
              {confirmState.title}
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              {confirmState.message}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onCloseConfirm}
                className="px-4 py-2 text-xs font-semibold text-slate-300 bg-slate-800/80 hover:bg-slate-700 rounded-lg border border-slate-700/60 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmState.onConfirm();
                  onCloseConfirm();
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  confirmState.danger
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-[#d4af37] hover:bg-[#e5c158] text-[#070b14]'
                }`}
              >
                {confirmState.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
