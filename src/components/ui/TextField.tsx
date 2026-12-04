import type { ComponentProps } from 'react';
import { cn } from './cn';
import { controlClasses, describedBy, FieldFrame, useFieldIds } from './Field';

export type TextFieldProps = Omit<ComponentProps<'input'>, 'type'> & {
  label: string;
  /**
   * Shows the red asterisk and sets aria-required. It does not set the native `required`
   * attribute, so the browser's own validation bubbles never compete with our messages.
   */
  required?: boolean;
  /** Shown instead of the helper text, and marks the field as invalid. */
  error?: string;
  helper?: string;
  /** Shows a live "21/80" count. It never blocks typing; going over is reported as an error. */
  counterMax?: number;
};

/** A single-line text input. Pass `ref` to focus it, for example the first invalid field. */
export function TextField({
  label,
  required,
  error,
  helper,
  counterMax,
  id,
  className,
  ...input
}: TextFieldProps) {
  const ids = useFieldIds(id);
  const length = typeof input.value === 'string' ? input.value.length : 0;

  return (
    <FieldFrame
      ids={ids}
      label={label}
      required={required}
      helper={helper}
      error={error}
      counter={
        counterMax === undefined
          ? undefined
          : { text: `${length}/${counterMax}`, over: length > counterMax }
      }
    >
      <input
        {...input}
        id={ids.id}
        type="text"
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(ids, { error, helper })}
        className={cn(controlClasses(Boolean(error)), className)}
      />
    </FieldFrame>
  );
}
