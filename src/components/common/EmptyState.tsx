import React from 'react';
import { Inbox } from 'lucide-react';

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-14 px-6 text-center rounded-lg border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container">
    <div className="w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
      <Inbox className="w-5 h-5" />
    </div>
    <h3 className="font-headline text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">{title}</h3>
    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-sm">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
