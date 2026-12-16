'use client';

import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}

/**
 * Dialog rendered into <body>. Closes on Escape or a click on the backdrop.
 * The page behind it can't scroll while it is open (so it never drifts).
 */
export function Modal({ open, onClose, title, children, wide }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="anim-fade absolute inset-0 bg-[#1a0b1f]/55 backdrop-blur-sm" onClick={onClose} />
      <div
        className={
          'anim-pop relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-violet-200/60 bg-[#fdf9ff] shadow-2xl sm:rounded-3xl dark:border-violet-400/20 dark:bg-[#1d0f26] ' +
          (wide ? 'max-w-5xl' : 'max-w-lg')
        }
      >
        <div className="flex items-center justify-between border-b border-violet-200/60 px-5 py-3 dark:border-violet-400/15">
          <h3 className="font-display text-lg font-bold text-violet-900 dark:text-violet-50">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-violet-700 hover:bg-violet-100 dark:text-violet-200 dark:hover:bg-white/10"
            aria-label="Close"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
