'use client';

import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  addDays,
  addMonths,
  formatLong,
  formatMonth,
  formatShort,
  monthGrid,
  parseDateKey,
  todayKey,
  WEEKDAY_LABELS,
  weekday,
} from './calendar';
import { cn } from './cn';
import { controlClasses, describedBy, FieldFrame, useFieldIds } from './Field';
import { IconButton } from './IconButton';

export interface DateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  onBlur?: () => void;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  helper?: string;
  placeholder?: string;
  id?: string;
  ref?: Ref<HTMLButtonElement>;
}

export function DateField({
  label,
  value,
  onChange,
  onBlur,
  min,
  required,
  disabled,
  error,
  helper,
  placeholder = 'Select a date',
  id,
  ref,
}: DateFieldProps) {
  const ids = useFieldIds(id);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const calendarId = `${ids.id}-calendar`;
  useImperativeHandle(ref, () => triggerRef.current as HTMLButtonElement);
  const selected = parseDateKey(value) ? value : '';

  function close(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    } else {
      onBlur?.();
    }
  }

  return (
    <FieldFrame ids={ids} label={label} required={required} helper={helper} error={error}>
      <div
        className="relative"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) onBlur?.();
        }}
      >
        <button
          ref={triggerRef}
          id={ids.id}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? calendarId : undefined}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(ids, { error, helper })}
          onClick={() => setOpen((current) => !current)}
          className={cn(
            controlClasses(Boolean(error)),
            'flex cursor-pointer items-center justify-between gap-2 text-left',
            !selected && 'text-text-tertiary',
          )}
        >
          <span className="truncate">{selected ? formatShort(selected) : placeholder}</span>
          <Calendar aria-hidden="true" className="text-text-tertiary size-4 shrink-0" />
        </button>

        {open && (
          <CalendarPopup
            id={calendarId}
            label={label}
            anchor={triggerRef}
            value={selected}
            min={min && parseDateKey(min) ? min : ''}
            onSelect={(date) => {
              onChange(date);
              close(true);
            }}
            onClose={close}
          />
        )}
      </div>
    </FieldFrame>
  );
}

interface CalendarPopupProps {
  id: string;
  label: string;
  anchor: { current: HTMLElement | null };
  value: string;
  min: string;
  onSelect: (date: string) => void;
  onClose: (returnFocus: boolean) => void;
}

const GAP = 6;
const EDGE = 8;

function CalendarPopup({ id, label, anchor, value, min, onSelect, onClose }: CalendarPopupProps) {
  const [today] = useState(todayKey);
  const [focused, setFocused] = useState(() => {
    const start = value || today;
    return min && start < min ? min : start;
  });
  const allowed = (date: string) => (min && date < min ? min : date);
  const atEarliestMonth = Boolean(min) && focused.slice(0, 7) <= min.slice(0, 7);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const popup = useRef<HTMLDivElement>(null);
  const focusDayNext = useRef(true);

  const { year, month } = parseDateKey(focused) ?? { year: 1970, month: 1 };
  const weeks = monthGrid(year, month);
  const headingId = `calendar-heading-${year}-${month}`;

  useLayoutEffect(() => {
    popup.current?.showPopover?.();

    function place() {
      const trigger = anchor.current?.getBoundingClientRect();
      const box = popup.current?.getBoundingClientRect();
      if (!trigger || !box) return;
      const below = trigger.bottom + GAP;
      const fitsBelow = below + box.height <= window.innerHeight - EDGE;
      const top = fitsBelow ? below : Math.max(EDGE, trigger.top - GAP - box.height);
      const left = Math.min(
        Math.max(EDGE, trigger.left),
        Math.max(EDGE, window.innerWidth - box.width - EDGE),
      );
      setPosition({ top, left });
    }

    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [anchor]);

  useEffect(() => {
    function handlePress(event: PointerEvent) {
      const target = event.target as Node;
      if (popup.current?.contains(target) || anchor.current?.contains(target)) return;
      onClose(false);
    }
    document.addEventListener('pointerdown', handlePress);
    return () => document.removeEventListener('pointerdown', handlePress);
  }, [anchor, onClose]);

  useEffect(() => {
    if (!focusDayNext.current || !position) return;
    focusDayNext.current = false;
    popup.current?.querySelector<HTMLElement>(`[data-date="${focused}"]`)?.focus();
  }, [focused, position]);

  function moveTo(date: string, keepFocusOnDay = true) {
    focusDayNext.current = keepFocusOnDay;
    setFocused(date);
  }

  function handleGridKeyDown(event: KeyboardEvent) {
    const moves: Record<string, string> = {
      ArrowLeft: addDays(focused, -1),
      ArrowRight: addDays(focused, 1),
      ArrowUp: addDays(focused, -7),
      ArrowDown: addDays(focused, 7),
      Home: addDays(focused, -weekday(focused)),
      End: addDays(focused, 6 - weekday(focused)),
      PageUp: addMonths(focused, event.shiftKey ? -12 : -1),
      PageDown: addMonths(focused, event.shiftKey ? 12 : 1),
    };
    if (event.key in moves) {
      event.preventDefault();
      moveTo(allowed(moves[event.key]));
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
    }
  }

  return (
    <div
      ref={popup}
      id={id}
      popover="manual"
      role="dialog"
      aria-label={`Choose ${label.toLowerCase()}`}
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (next && !event.currentTarget.contains(next) && !anchor.current?.contains(next)) {
          onClose(false);
        }
      }}
      style={position ?? { top: 0, left: 0, visibility: 'hidden' }}
      className="animate-popover-in border-border bg-surface text-text inset-auto m-0 w-max overflow-visible rounded-lg border p-3 shadow-md"
    >
      <div className="mb-2 flex items-center justify-between">
        <IconButton
          label="Previous month"
          size="sm"
          icon={<ChevronLeft />}
          tooltip={false}
          disabled={atEarliestMonth}
          onClick={() => moveTo(allowed(addMonths(focused, -1)), false)}
        />
        <h3 id={headingId} aria-live="polite" className="text-card-title text-text">
          {formatMonth(focused)}
        </h3>
        <IconButton
          label="Next month"
          size="sm"
          icon={<ChevronRight />}
          tooltip={false}
          onClick={() => moveTo(addMonths(focused, 1), false)}
        />
      </div>

      <div role="grid" aria-labelledby={headingId} onKeyDown={handleGridKeyDown}>
        <div role="row" className="grid grid-cols-7">
          {WEEKDAY_LABELS.map((day) => (
            <span
              key={day}
              role="columnheader"
              className="text-label text-text-tertiary grid h-8 place-items-center font-medium"
            >
              {day}
            </span>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0].key} role="row" className="grid grid-cols-7">
            {week.map(({ key, day, inMonth }) => {
              const isSelected = key === value;
              const isToday = key === today;
              return (
                <span key={key} role="gridcell" aria-selected={isSelected}>
                  <button
                    type="button"
                    data-date={key}
                    disabled={Boolean(min) && key < min}
                    tabIndex={key === focused ? 0 : -1}
                    aria-label={formatLong(key)}
                    aria-current={isToday ? 'date' : undefined}
                    onClick={() => onSelect(key)}
                    className={cn(
                      'text-body-sm disabled:text-text-disabled grid size-10 cursor-pointer place-items-center rounded-md tabular-nums transition-colors duration-120 disabled:cursor-not-allowed disabled:line-through disabled:hover:bg-transparent md:size-9',
                      isSelected
                        ? 'bg-primary hover:bg-primary-hover font-semibold text-white'
                        : cn(
                            'hover:bg-sunken',
                            inMonth ? 'text-text' : 'text-text-tertiary',
                            isToday && 'bg-primary-subtle text-primary-text font-semibold',
                          ),
                    )}
                  >
                    {day}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>

      <div className="border-border mt-2 flex justify-end border-t pt-2">
        <button
          type="button"
          onClick={() => onSelect(today)}
          className="text-body-sm text-primary-text hover:bg-primary-subtle cursor-pointer rounded-sm px-2 py-1 font-medium transition-colors duration-120"
        >
          Today
        </button>
      </div>
    </div>
  );
}
