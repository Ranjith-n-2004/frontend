import React from 'react';

interface PageHeaderProps {
  title: string;
  description: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border-color)]">
      <div className="min-w-0">
        <h1 className="text-[28px] sm:text-[30px] font-bold text-[var(--text-primary)] leading-tight tracking-tight">
          {title}
        </h1>
        <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] mt-1.5 max-w-3xl leading-relaxed">
          {description}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
};
