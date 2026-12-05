'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from './cn';

/**
 * One shape for role selection, filters and the workspace switch: a white pill on a sunken
 * track marks the selection. `lg` (40) is the touch size, `md` (30) the desktop size, and
 * `responsive` is lg on phones, filling the width, then md from tablets up.
 */
export type SegmentedSize = 'md' | 'lg' | 'responsive';

const trackSizes: Record<SegmentedSize, string> = {
  md: 'inline-flex',
  lg: 'flex w-full',
  responsive: 'flex w-full md:inline-flex md:w-auto',
};

const segmentSizes: Record<SegmentedSize, string> = {
  md: 'h-7.5 px-3 text-button-sm',
  lg: 'h-10 min-w-0 flex-1 px-2.5 text-button',
  responsive:
    'h-10 min-w-0 flex-1 px-2.5 text-button md:h-7.5 md:flex-none md:px-3 md:text-button-sm',
};

export function segmentedTrackClasses(size: SegmentedSize = 'md', className?: string): string {
  return cn('gap-0.5 rounded-md bg-sunken p-0.75', trackSizes[size], className);
}

/** The look of one segment, so a link (the workspace switch) can wear it as well as a button. */
export function segmentClasses(active: boolean, size: SegmentedSize = 'md'): string {
  return cn(
    'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-sm border-0 font-medium whitespace-nowrap transition-colors duration-120 [&_svg]:size-4 [&_svg]:shrink-0',
    segmentSizes[size],
    active
      ? 'bg-surface text-text shadow-sm'
      : 'bg-transparent text-text-secondary hover:text-text',
  );
}

export interface SegmentedItem<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  /** A number shown after the label, such as how many tasks a filter holds. */
  count?: number;
}

/**
 * `radio` is a group where one option is chosen (role selector).
 * `tab` is a set of tabs that switch what is shown (status filter).
 * Both use one tab stop and arrow keys, like a native radio group.
 */
export type SegmentedKind = 'radio' | 'tab';

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  label,
  kind = 'radio',
  size = 'md',
  className,
}: {
  items: readonly SegmentedItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Names the group for screen readers, for example "Viewing as role". */
  label: string;
  kind?: SegmentedKind;
  size?: SegmentedSize;
  className?: string;
}) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = Math.max(
    0,
    items.findIndex((item) => item.value === value),
  );

  function handleKeyDown(event: KeyboardEvent) {
    const last = items.length - 1;
    const next = {
      ArrowRight: selectedIndex === last ? 0 : selectedIndex + 1,
      ArrowDown: selectedIndex === last ? 0 : selectedIndex + 1,
      ArrowLeft: selectedIndex === 0 ? last : selectedIndex - 1,
      ArrowUp: selectedIndex === 0 ? last : selectedIndex - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;

    event.preventDefault();
    onChange(items[next].value);
    buttons.current[next]?.focus();
  }

  return (
    <div
      role={kind === 'radio' ? 'radiogroup' : 'tablist'}
      aria-label={label}
      className={segmentedTrackClasses(size, className)}
      onKeyDown={handleKeyDown}
    >
      {items.map((item, index) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role={kind === 'radio' ? 'radio' : 'tab'}
            aria-checked={kind === 'radio' ? selected : undefined}
            aria-selected={kind === 'tab' ? selected : undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={segmentClasses(selected, size)}
          >
            {item.icon}
            {item.count === undefined ? (
              item.label
            ) : (
              // Label and count share a baseline, so the smaller number sits level with the text
              // instead of drifting up or down from it.
              <span className="inline-flex items-baseline gap-1.5">
                {item.label}
                {/* A real space, ignored by the layout but read by screen readers as "All 5". */}{' '}
                <span
                  className={cn(
                    'text-label tabular-nums',
                    selected ? 'text-text-secondary' : 'text-text-tertiary',
                  )}
                >
                  {item.count}
                </span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
