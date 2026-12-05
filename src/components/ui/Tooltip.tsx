'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from './cn';

type Side = 'top' | 'right' | 'bottom';

const placement: Record<Side, string> = {
  top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  right: 'top-1/2 left-full ml-2 -translate-y-1/2',
  bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
};

const SHOW_DELAY_MS = 400;

export function Tooltip({
  label,
  side = 'top',
  className,
  bubbleClassName,
  children,
}: {
  label: string;
  side?: Side;
  className?: string;
  bubbleClassName?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function showAfterDelay() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(true), SHOW_DELAY_MS);
  }

  function showNow() {
    clearTimeout(timer.current);
    setOpen(true);
  }

  function hide() {
    clearTimeout(timer.current);
    setOpen(false);
  }

  return (
    <span
      className={cn('relative inline-flex', className)}
      onMouseEnter={showAfterDelay}
      onMouseLeave={hide}
      onFocus={showNow}
      onBlur={hide}
      onKeyDown={(event) => event.key === 'Escape' && hide()}
    >
      {children}
      {open && (
        <span
          aria-hidden="true"
          className={cn(
            'animate-tooltip-in bg-secondary text-label pointer-events-none absolute z-50 w-max max-w-60 rounded-sm px-2 py-1 text-white pointer-coarse:hidden',
            placement[side],
            bubbleClassName,
          )}
        >
          {label}
        </span>
      )}
    </span>
  );
}
