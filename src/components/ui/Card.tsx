import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-slate-200/70 bg-white/82 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/78 ${className}`}>
      {children}
    </section>
  );
}
