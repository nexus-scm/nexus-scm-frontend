import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, MinusCircle } from 'lucide-react';

type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';

const VARIANT_TEXT: Record<BadgeVariant, string> = {
  success: 'text-[#137333] dark:text-emerald-400',
  warning: 'text-[#9A5500] dark:text-amber-400',
  error: 'text-[#B91C1C] dark:text-rose-400',
  info: 'text-[#174EA6] dark:text-blue-400',
  neutral: 'text-light-on-surface-variant dark:text-dark-on-surface-variant',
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
  DEPARTED: 'success',
  READY: 'success',
  PENDING: 'warning',
  PARTIALLY_ALLOCATED: 'warning',
  LOW_STOCK: 'warning',
  SCHEDULED: 'warning',
  INVOICED: 'warning',
  REQUESTED: 'warning',
  PICKING: 'info',
  IN_TRANSIT: 'info',
  PROCESSING: 'info',
  NEW: 'info',
  CHECKED_IN: 'info',
  AT_DOCK: 'info',
  REPLAYED: 'info',
  DRAFT: 'neutral',
  PAUSED: 'neutral',
  CANCELLED: 'neutral',
  REVOKED: 'neutral',
  EXCEPTION: 'error',
  DELAYED: 'error',
  FAILED: 'error',
  SUSPENDED: 'error',
  NDR: 'error',
  RTO: 'error',
  OUT_OF_STOCK: 'error',
  DISPUTED: 'error',
  QUARANTINED: 'error',
};

export const StatusBadge: React.FC<{ status: string; variant?: BadgeVariant }> = ({ status, variant }) => {
  const normalized = status.toUpperCase().replace(/\s+/g, '_');
  const resolved = variant ?? STATUS_MAP[normalized] ?? 'neutral';

  const icon =
    resolved === 'success' ? (
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ) : resolved === 'warning' ? (
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ) : resolved === 'error' ? (
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ) : resolved === 'info' ? (
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ) : (
      <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    );

  const label = status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${VARIANT_TEXT[resolved]}`}>
      {icon}
      <span>{label}</span>
    </span>
  );
};
