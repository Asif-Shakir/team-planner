import type { ComponentProps, ReactNode } from 'react';
import { ChevronsUpDown } from 'lucide-react';
import { cn } from './cn';
import { controlClasses, describedBy, FieldFrame, useFieldIds } from './Field';

export type SelectFieldProps = Omit<ComponentProps<'select'>, 'children'> & {
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  required?: boolean;
  error?: string;
  helper?: string;
  /** A small icon inside the left edge, for example the shape of the selected status. */
  leadingIcon?: ReactNode;
};

/**
 * A native select, styled to match. Native keeps keyboard use and the phone pickers reliable.
 * The arrows are decoration; the browser's own are hidden.
 */
export function SelectField({
  label,
  options,
  required,
  error,
  helper,
  leadingIcon,
  id,
  className,
  ...select
}: SelectFieldProps) {
  const ids = useFieldIds(id);

  return (
    <FieldFrame ids={ids} label={label} required={required} helper={helper} error={error}>
      <div className="relative">
        {leadingIcon && (
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 [&_svg]:size-4">
            {leadingIcon}
          </span>
        )}
        <select
          {...select}
          id={ids.id}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(ids, { error, helper })}
          className={cn(
            controlClasses(Boolean(error)),
            'cursor-pointer appearance-none pr-9',
            Boolean(leadingIcon) && 'pl-9',
            className,
          )}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronsUpDown
          aria-hidden="true"
          className="text-text-tertiary pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
        />
      </div>
    </FieldFrame>
  );
}
