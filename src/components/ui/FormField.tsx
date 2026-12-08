import React from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  unit?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  id,
  label,
  required,
  error,
  hint,
  unit,
  children,
}) => {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="text-[12px] sm:text-[13px] font-medium text-[var(--text-primary)]"
        >
          {label}
          {required && <span className="text-[#DC5252] ml-0.5" aria-hidden="true">*</span>}
        </label>
        {unit && (
          <span className="text-[12px] text-[var(--text-secondary)]">
            {unit}
          </span>
        )}
      </div>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[12px] text-[var(--text-secondary)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[12px] text-[#DC5252]">
          {error}
        </p>
      )}
    </div>
  );
};

export const inputBaseClass =
  'w-full px-3 py-2 text-sm rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[#176B87]/30 focus:border-[#176B87] disabled:opacity-60 disabled:bg-[var(--bg-elevated)] transition-colors';

export const inputErrorClass =
  'border-[#DC5252] focus:ring-[#DC5252]/25 focus:border-[#DC5252]';
