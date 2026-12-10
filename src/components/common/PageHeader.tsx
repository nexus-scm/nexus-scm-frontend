import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, breadcrumbs, actions }) => (
  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
    <div>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
          {breadcrumbs.map((b, idx) => (
            <React.Fragment key={b.label}>
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5" />}
              {b.to ? (
                <Link to={b.to} className="hover:text-brand-primary dark:hover:text-dark-primary">
                  {b.label}
                </Link>
              ) : (
                <span className="text-light-on-surface dark:text-dark-on-surface font-medium">{b.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}
      <h1 className="font-headline text-[22px] font-semibold leading-7 tracking-[-0.2px] text-light-on-surface dark:text-dark-on-surface">
        {title}
      </h1>
      {subtitle && (
        <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
          {subtitle}
        </p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);
