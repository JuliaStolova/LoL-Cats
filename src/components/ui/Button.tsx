import type { ButtonHTMLAttributes } from 'react';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-violet-600 to-wine-600 text-white shadow-md shadow-violet-500/25 hover:brightness-110',
  soft: 'bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-violet-500/15 dark:text-violet-100 dark:hover:bg-violet-500/25',
  ghost: 'text-violet-700 hover:bg-violet-100 dark:text-violet-200 dark:hover:bg-white/5',
  wine: 'bg-wine-100 text-wine-800 hover:bg-wine-200 dark:bg-wine-500/20 dark:text-wine-100 dark:hover:bg-wine-500/30',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
}

export function Button({ variant = 'soft', className = '', children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={
        'btn inline-flex items-center justify-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm font-bold transition duration-200 active:scale-95 disabled:pointer-events-none disabled:opacity-40 ' +
        VARIANTS[variant] +
        ' ' +
        className
      }
    >
      {children}
    </button>
  );
}
