import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  subtitle?: string;
  icon?: React.ReactNode;
  accent?: 'primary' | 'success' | 'warning' | 'error';
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  delta,
  trend = 'neutral',
  subtitle,
  icon,
}) => {
  return (
    <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-4 flex flex-col justify-between gap-2 transition-colors duration-100">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {title}
        </span>
        {icon && (
          <div className="w-8 h-8 rounded bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-brand-primary dark:text-dark-primary">
            {icon}
          </div>
        )}
      </div>
      <div className="flex items-baseline gap-2.5">
        <span className="font-headline text-2xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface tabular-nums">
          {value}
        </span>
        {delta && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
              trend === 'up'
                ? 'text-[#137333] dark:text-emerald-400'
                : trend === 'down'
                  ? 'text-[#C5221F] dark:text-rose-400'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            {trend === 'up' && <ArrowUpRight className="w-3.5 h-3.5" />}
            {trend === 'down' && <ArrowDownRight className="w-3.5 h-3.5" />}
            {delta}
          </span>
        )}
      </div>
      {subtitle && (
        <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {subtitle}
        </span>
      )}
    </div>
  );
};
