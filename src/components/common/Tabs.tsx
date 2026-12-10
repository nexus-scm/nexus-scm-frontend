import React from 'react';

export interface TabOption {
  id: string;
  label: string;
  count?: number;
}

export const Tabs: React.FC<{
  tabs: TabOption[];
  activeTab: string;
  onChange: (id: string) => void;
}> = ({ tabs, activeTab, onChange }) => (
  <div className="flex items-center gap-1 border-b border-light-outline-variant dark:border-dark-outline-variant overflow-x-auto">
    {tabs.map((tab) => {
      const active = tab.id === activeTab;
      return (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors ${
            active
              ? 'border-brand-primary text-brand-primary dark:border-dark-primary dark:text-dark-primary'
              : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <span>{tab.label}</span>
          {tab.count !== undefined && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[11px] bg-light-surface-container-low dark:bg-dark-surface-container-high tabular-nums">
              {tab.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
