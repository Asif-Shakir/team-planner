import type { ComponentProps, ReactNode } from 'react';
import { cn } from './cn';
import { Tooltip } from './Tooltip';

export type IconButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'responsive';

const sizes: Record<IconButtonSize, string> = {
  xs: 'size-7 [&_svg]:size-4',
  sm: 'size-8 [&_svg]:size-4',
  md: 'size-10 [&_svg]:size-5',
  lg: 'size-11 [&_svg]:size-5',
  responsive: 'size-11 md:size-10 lg:size-8 [&_svg]:size-5 lg:[&_svg]:size-4',
};

const tones = {
  neutral: 'enabled:hover:bg-sunken enabled:hover:text-text enabled:active:bg-border',
  danger: 'enabled:hover:bg-error-bg enabled:hover:text-error enabled:active:bg-error-bg',
};

export type IconButtonProps = Omit<ComponentProps<'button'>, 'children' | 'aria-label'> & {
  label: string;
  icon: ReactNode;
  size?: IconButtonSize;
  tone?: keyof typeof tones;
  tooltip?: boolean;
};

export function IconButton({
  label,
  icon,
  size = 'responsive',
  tone = 'neutral',
  tooltip = true,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const button = (
    <button
      {...rest}
      type={type}
      aria-label={label}
      className={cn(
        'text-text-tertiary disabled:text-text-disabled inline-grid shrink-0 cursor-pointer place-items-center rounded-sm border-0 bg-transparent transition-[color,background-color,transform] duration-120 enabled:active:scale-90 disabled:cursor-not-allowed',
        sizes[size],
        tones[tone],
        className,
      )}
    >
      {icon}
    </button>
  );

  return tooltip ? <Tooltip label={label}>{button}</Tooltip> : button;
}
