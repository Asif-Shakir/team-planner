import type { ComponentProps, MouseEvent, ReactNode } from 'react';
import { cn } from './cn';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link' | 'link-muted';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl' | 'responsive' | 'inline';

const base =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-sm border font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] duration-120 enabled:active:scale-[0.97] disabled:cursor-not-allowed';

const variants: Record<ButtonVariant, string> = {
  primary:
    'border-transparent bg-primary text-white shadow-xs enabled:hover:bg-primary-hover enabled:hover:shadow-sm enabled:active:bg-primary-active disabled:bg-sunken disabled:text-text-disabled disabled:shadow-none',
  secondary:
    'border-border-strong bg-surface text-text shadow-xs enabled:hover:bg-bg enabled:active:bg-sunken disabled:border-border disabled:text-text-disabled disabled:shadow-none',
  ghost:
    'border-transparent bg-transparent text-text-secondary enabled:hover:bg-sunken enabled:hover:text-text enabled:active:bg-border disabled:text-text-disabled',
  danger:
    'border-transparent bg-danger text-white shadow-xs enabled:hover:bg-danger-hover enabled:active:bg-danger-active disabled:bg-sunken disabled:text-text-disabled disabled:shadow-none',
  link: 'border-transparent bg-transparent text-primary-text enabled:hover:underline disabled:text-text-disabled',
  'link-muted':
    'border-transparent bg-transparent text-text-secondary enabled:hover:underline disabled:text-text-disabled',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-button-sm [&_svg]:size-3.5',
  md: 'h-9 px-3.5 text-button [&_svg]:size-4',
  lg: 'h-11 px-4 text-button [&_svg]:size-4.5',
  xl: 'h-12 px-4.5 text-button [&_svg]:size-4.5',
  responsive:
    'h-12 px-4.5 text-button md:h-10 md:px-4 lg:h-9 lg:px-3.5 [&_svg]:size-4.5 lg:[&_svg]:size-4',
  inline: 'h-6 px-0 text-button-sm [&_svg]:size-3.5',
};

interface ButtonStyle {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function buttonClasses({
  variant = 'secondary',
  size = 'md',
  className,
}: ButtonStyle = {}): string {
  return cn(base, variants[variant], sizes[size], className);
}

export type ButtonProps = ComponentProps<'button'> &
  ButtonStyle & {
    loading?: boolean;
    icon?: ReactNode;
  };

export function Button({
  variant,
  size,
  loading = false,
  icon,
  className,
  children,
  type = 'button',
  onClick,
  ...rest
}: ButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      {...rest}
      type={type}
      aria-busy={loading || undefined}
      onClick={handleClick}
      className={buttonClasses({ variant, size, className })}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
}
