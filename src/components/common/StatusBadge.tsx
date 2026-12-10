import React from 'react';

type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-[#E6F4EA] text-[#137333] dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-500/20',
  warning: 'bg-[#FEF7E0] text-[#AB5E00] dark:bg-amber-950/60 dark:text-amber-300 border-amber-500/20',
  error: 'bg-[#FCE8E6] text-[#C5221F] dark:bg-rose-950/60 dark:text-rose-300 border-rose-500/20',
  info: 'bg-[#E8F0FE] text-[#1967D2] dark:bg-blue-950/60 dark:text-blue-300 border-blue-500/20',
  neutral: 'bg-light-surface-container-low text-light-on-surface-variant dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant',
};

const STATUS_MAP: Record<string, BadgeVariant> = {
  ACTIVE: 'success',
  ALLOCATED: 'success',
  DELIVERED: 'success',
  APPROVED: 'success',
  MATCHED: 'success',
  RECONCILED: 'success',
  COMPLETED: 'success',
  PUBLISHED: 'success',
  HEALTHY: 'success',
  PASSED: 'success',
  IN_STOCK: 'success',
  RESTOCKED: 'success',
  PENDING: 'warning',
  PARTIALLY_ALLOCATED: 'warning',
  LOW_STOCK: 'warning',
  PICKING: 'info',
  IN_TRANSIT: 'info',
  PROCESSING: 'info',
  NEW: 'info',
  DRAFT: 'neutral',
  PAUSED: 'neutral',
  EXCEPTION: 'error',
  DELAYED: 'error',
  FAILED: 'error',
  SUSPENDED: 'error',
  CANCELLED: 'error',
  NDR: 'error',
  OUT_OF_STOCK: 'error',
  DISPUTED: 'error',
};

export const StatusBadge: React.FC<{ status: string; variant?: BadgeVariant }> = ({ status, variant }) => {
  const normalized = status.toUpperCase().replace(/\s+/g, '_');
  const resolved = variant ?? STATUS_MAP[normalized] ?? 'neutral';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${VARIANT_CLASSES[resolved]}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
};
