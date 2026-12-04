import { useId, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { cn } from './cn';

/** Ids that tie a field's label, helper text and error message to its control. */
export function useFieldIds(id?: string) {
  const generated = useId();
  const base = id ?? generated;
  return { id: base, helperId: `${base}-helper`, errorId: `${base}-error` };
}

/** What the control's aria-describedby should point at: the error if there is one, else the helper. */
export function describedBy(
  ids: ReturnType<typeof useFieldIds>,
  { error, helper }: { error?: string; helper?: string },
): string | undefined {
  if (error) return ids.errorId;
  if (helper) return ids.helperId;
  return undefined;
}

/**
 * Shared look of text, date and select controls: 44 tall with 16px text on phones and tablets
 * (so iOS does not zoom on focus), 36 tall with 14px text on desktop.
 */
export function controlClasses(invalid: boolean): string {
  return cn(
    'h-11 w-full rounded-sm border bg-surface px-3 text-input-sm text-text outline-none transition-[border-color,box-shadow] duration-120 placeholder:text-text-tertiary md:h-10 lg:h-9 lg:text-input',
    'disabled:cursor-not-allowed disabled:border-border disabled:bg-bg disabled:text-text-disabled',
    invalid
      ? 'border-danger shadow-[0_0_0_3px_rgb(201_48_31/0.12)]'
      : 'border-border-strong hover:border-border-hover focus:border-primary focus:shadow-[0_0_0_3px_rgb(59_79_224/0.18)]',
  );
}

/** Label above, control in the middle, then the error (which replaces the helper) below. */
export function FieldFrame({
  ids,
  label,
  required,
  counter,
  helper,
  error,
  children,
}: {
  ids: ReturnType<typeof useFieldIds>;
  label: string;
  required?: boolean;
  /** Text shown on the right of the label row, such as "21/80". */
  counter?: { text: string; over: boolean };
  helper?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={ids.id} className="text-body-sm text-text font-medium">
          {label}
          {required && (
            <span aria-hidden="true" className="text-error ml-0.5">
              *
            </span>
          )}
        </label>
        {counter && (
          <span
            className={cn(
              'text-label font-normal tabular-nums',
              counter.over ? 'text-error' : 'text-text-tertiary',
            )}
          >
            {counter.text}
          </span>
        )}
      </div>

      {children}

      {error ? (
        <p id={ids.errorId} className="text-label text-error flex items-center gap-1.5 font-medium">
          <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
          {error}
        </p>
      ) : (
        helper && (
          <p id={ids.helperId} className="text-label text-text-tertiary font-normal">
            {helper}
          </p>
        )
      )}
    </div>
  );
}
