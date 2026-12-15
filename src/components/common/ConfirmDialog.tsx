import React, { useEffect } from 'react';
import { AlertTriangle, Info, ShieldAlert, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const icon =
    variant === 'danger' ? (
      <div className="w-9 h-9 rounded-lg bg-[#FCE8E6] dark:bg-rose-950/50 text-[#B91C1C] dark:text-rose-300 flex items-center justify-center shrink-0">
        <ShieldAlert className="w-5 h-5" />
      </div>
    ) : variant === 'warning' ? (
      <div className="w-9 h-9 rounded-lg bg-[#FEF7E0] dark:bg-amber-950/50 text-[#9A5500] dark:text-amber-300 flex items-center justify-center shrink-0">
        <AlertTriangle className="w-5 h-5" />
      </div>
    ) : (
      <div className="w-9 h-9 rounded-lg bg-light-primary-container dark:bg-dark-primary-container text-brand-primary dark:text-dark-primary flex items-center justify-center shrink-0">
        <Info className="w-5 h-5" />
      </div>
    );

  const confirmClass =
    variant === 'danger'
      ? 'bg-error text-white hover:opacity-90'
      : variant === 'warning'
        ? 'bg-warning text-white hover:opacity-90'
        : 'bg-brand-primary text-white hover:bg-brand-secondary';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-xl overflow-hidden">
        <div className="p-5 flex items-start gap-3.5">
          {icon}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 id="confirm-dialog-title" className="font-headline text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {title}
              </h3>
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                aria-label="Close confirmation dialog"
                className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p id="confirm-dialog-desc" className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1.5 leading-relaxed">
              {description}
            </p>
          </div>
        </div>
        <div className="px-5 py-3.5 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-3.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high disabled:opacity-40 whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-md text-xs font-medium disabled:opacity-40 whitespace-nowrap ${confirmClass}`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
