import React from 'react';
import { AlertCircle, Inbox, Loader2, X } from 'lucide-react';

export const StatusBadge: React.FC<{ value: string }> = ({ value }) => {
  const v = value.toUpperCase();
  let cls = 'bg-slate-800 text-slate-300 border-slate-700';
  if (['ACTIVE', 'ALLOCATED', 'APPROVED', 'DELIVERED', 'RECEIVED', 'RELEASED', 'QC_PASSED', 'RESTOCKED', 'INVOICE_MATCHED'].includes(v)) {
    cls = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  } else if (['NEW', 'PLANNED', 'PENDING', 'IN_TRANSIT', 'PICKING', 'REQUESTED', 'DRAFT'].includes(v)) {
    cls = 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
  } else if (['PARTIALLY_ALLOCATED', 'PARTIALLY_RECEIVED', 'ONBOARDING', 'TRIAL'].includes(v)) {
    cls = 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  } else if (['EXCEPTION', 'CANCELLED', 'SUSPENDED', 'LOCKED', 'NDR_EXCEPTION', 'QC_FAILED', 'FAILING', 'DISPUTED'].includes(v)) {
    cls = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {value.replace(/_/g, ' ')}
    </span>
  );
};

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading data...' }) => (
  <div className="flex items-center justify-center py-16 text-slate-400 gap-3">
    <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
    <span className="text-sm">{label}</span>
  </div>
);

export const ErrorBanner: React.FC<{ message: string; onDismiss?: () => void }> = ({ message, onDismiss }) => (
  <div className="flex items-center justify-between gap-3 bg-rose-950/60 border border-rose-500/40 text-rose-200 px-4 py-3 rounded-lg text-sm">
    <div className="flex items-center gap-2">
      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
      <span>{message}</span>
    </div>
    {onDismiss && (
      <button onClick={onDismiss} className="text-rose-300 hover:text-white">
        <X className="w-4 h-4" />
      </button>
    )}
  </div>
);

export const EmptyState: React.FC<{ title: string; subtitle: string; action?: React.ReactNode }> = ({ title, subtitle, action }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-slate-800 rounded-xl bg-slate-900/40">
    <Inbox className="w-10 h-10 text-slate-600 mb-3" />
    <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
    <p className="text-xs text-slate-400 mt-1 max-w-sm">{subtitle}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Modal: React.FC<{ open: boolean; title: string; onClose: () => void; children: React.ReactNode }> = ({
  open,
  title,
  onClose,
  children,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <h3 className="text-base font-semibold text-slate-100">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};
