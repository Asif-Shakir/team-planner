import type { ComponentProps } from 'react';
import { Calendar } from 'lucide-react';
import { cn } from './cn';
import { controlClasses, describedBy, FieldFrame, useFieldIds } from './Field';

export type DateFieldProps = Omit<ComponentProps<'input'>, 'type'> & {
  label: string;
  required?: boolean;
  error?: string;
  helper?: string;
};

/**
 * A native date input, so phones show their own date picker. The value is `YYYY-MM-DD`,
 * the same format the task rules use. The browser's own icon is stretched over the whole
 * field (invisibly) so a click anywhere opens the picker; the calendar icon is decoration.
 */
export function DateField({
  label,
  required,
  error,
  helper,
  id,
  className,
  ...input
}: DateFieldProps) {
  const ids = useFieldIds(id);

  return (
    <FieldFrame ids={ids} label={label} required={required} helper={helper} error={error}>
      <div className="relative">
        <input
          {...input}
          id={ids.id}
          type="date"
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(ids, { error, helper })}
          className={cn(
            controlClasses(Boolean(error)),
            'relative block min-w-0 pr-10 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0',
            className,
          )}
        />
        <Calendar
          aria-hidden="true"
          className="text-text-tertiary pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
        />
      </div>
    </FieldFrame>
  );
}
