import React from 'react';

export function AuthFrame({ eyebrow, title, subtitle, children, footer }) {
  return (
    <div className="bg-sand px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-700">{eyebrow}</p>
          <h1 className="mt-2 font-display text-4xl font-medium text-primary-900">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-ink/70">{subtitle}</p>}
        </div>
        <div className="rounded-2xl border border-primary-100 bg-white p-6 shadow-card sm:p-8">
          {children}
        </div>
        {footer && <div className="mt-6 text-center text-sm text-ink/70">{footer}</div>}
      </div>
    </div>
  );
}

export function AuthAlert({ children }) {
  if (!children) return null;
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
      {children}
    </div>
  );
}

export function AuthField({ id, label, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export const authInputClass = (error) => (
  `input-field ${error ? 'border-red-500 focus:ring-red-500' : ''}`
);
