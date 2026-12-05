import type { ReactNode } from 'react';
import { cn } from './cn';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'error' | 'info';

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-sunken text-sunken-text',
  primary: 'bg-primary-subtle text-primary-text',
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  error: 'bg-error-bg text-error',
  info: 'bg-info-bg text-info',
};

export type BadgeSize = 'xs' | 'md' | 'lg' | 'xl';

const sizes: Record<BadgeSize, string> = {
  xs: 'h-4.5 rounded-xs px-1.5 text-[10px] leading-3 font-semibold tracking-[0.06em] uppercase',
  md: 'h-5.5 gap-1.5 rounded-sm px-2 text-label',
  lg: 'h-6 gap-1.5 rounded-sm px-2.25 text-button-sm',
  xl: 'h-7 gap-1.5 rounded-sm px-2.5 text-button-sm',
};

export function Badge({
  tone = 'neutral',
  size = 'md',
  icon,
  className,
  children,
}: {
  tone?: BadgeTone;
  size?: BadgeSize;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center whitespace-nowrap [&_svg]:size-3 [&_svg]:shrink-0',
        tones[tone],
        sizes[size],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
