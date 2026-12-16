import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { AlertTriangle, HelpCircle, Info } from 'lucide-react';

const DialogContext = createContext(null);

const TONES = {
  danger: { icon: AlertTriangle, badge: 'bg-red-100 text-red-700', button: 'rounded-full bg-red-600 px-6 py-2.5 font-semibold text-white shadow-card transition-colors hover:bg-red-700' },
  question: { icon: HelpCircle, badge: 'bg-primary-100 text-primary-700', button: 'btn-primary' },
  info: { icon: Info, badge: 'bg-primary-100 text-primary-700', button: 'btn-primary' }
};

function Dialog({ title, message, confirmLabel, cancelLabel, tone, onClose }) {
  const panelRef = useRef(null);
  const firstRef = useRef(null);
  const { icon: Icon, badge, button } = TONES[tone];

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    firstRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose(false);
      return;
    }
    if (event.key !== 'Tab') return;
    const buttons = panelRef.current.querySelectorAll('button');
    const edge = event.shiftKey ? buttons[0] : buttons[buttons.length - 1];
    if (document.activeElement === edge || document.activeElement === panelRef.current) {
      event.preventDefault();
      (event.shiftKey ? buttons[buttons.length - 1] : buttons[0]).focus();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-4 sm:items-center" onKeyDown={onKeyDown}>
      <div className="absolute inset-0 animate-fade-in bg-black/50 backdrop-blur-sm" aria-hidden="true" onClick={() => onClose(false)} />
      <div
        ref={panelRef}
        role="alertdialog"
        tabIndex={-1} // A click on the text keeps focus in here, so Escape and Tab still work.
        aria-modal="true"
        aria-labelledby="site-dialog-title"
        aria-describedby={message ? 'site-dialog-message' : undefined}
        className="relative max-h-full w-full max-w-md animate-scale-in overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl outline-none"
      >
        <div className="flex items-start gap-4">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${badge}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 pt-1">
            <h2 id="site-dialog-title" className="break-words text-lg font-semibold text-gray-900">{title}</h2>
            {message && <p id="site-dialog-message" className="mt-2 text-sm leading-relaxed text-gray-600">{message}</p>}
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {cancelLabel && (
            <button ref={firstRef} type="button" className="btn-outline" onClick={() => onClose(false)}>{cancelLabel}</button>
          )}
          <button ref={cancelLabel ? undefined : firstRef} type="button" className={button} onClick={() => onClose(true)}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

/** Themed replacement for window.confirm and window.alert. Must sit inside the Router. */
export const DialogProvider = ({ children }) => {
  const { pathname } = useLocation();
  const [dialog, setDialog] = useState(null);
  const resolver = useRef(null);

  const close = useCallback((answer) => {
    resolver.current?.(answer);
    resolver.current = null;
    setDialog(null);
  }, []);

  const open = useCallback((options) => new Promise((resolve) => {
    resolver.current?.(false);
    resolver.current = resolve;
    setDialog({ id: Date.now(), ...options });
  }), []);

  // Leaving the page, for example with the browser's back button, counts as Cancel.
  useEffect(() => () => close(false), [pathname, close]);

  const value = useMemo(() => ({
    /** Resolves to true when the person confirms. Set `danger` when the action removes something. */
    confirm: ({ title, message, confirmLabel = 'Continue', cancelLabel = 'Cancel', danger = false }) =>
      open({ title, message, confirmLabel, cancelLabel, tone: danger ? 'danger' : 'question' }),
    /** Shows a message with a single button. */
    notify: ({ title, message, confirmLabel = 'OK' }) => open({ title, message, confirmLabel, tone: 'info' })
  }), [open]);

  return (
    <DialogContext.Provider value={value}>
      {children}
      {dialog && createPortal(<Dialog key={dialog.id} {...dialog} onClose={close} />, document.body)}
    </DialogContext.Provider>
  );
};

export const useDialog = () => {
  const value = useContext(DialogContext);
  if (!value) throw new Error('useDialog needs a DialogProvider above it');
  return value;
};
