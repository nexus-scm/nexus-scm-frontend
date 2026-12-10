import React from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { useApp } from '../../app/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const icon =
          t.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#34A853] shrink-0 mt-0.5" />
          ) : t.kind === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-[#FBBC04] shrink-0 mt-0.5" />
          ) : t.kind === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#EA4335] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#1A73E8] shrink-0 mt-0.5" />
          );

        return (
          <div
            key={t.id}
            className="pointer-events-auto bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-xl p-3.5 flex items-start gap-3"
          >
            {icon}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">{t.title}</span>
                {t.simulated && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
                    UI Demo
                  </span>
                )}
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">{t.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
