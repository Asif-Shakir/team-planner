import type { ComponentProps } from 'react';
import { cn } from './cn';
import { controlClasses, describedBy, FieldFrame, useFieldIds } from './Field';

export type TextFieldProps = Omit<ComponentProps<'input'>, 'type'> & {
  label: string;
  required?: boolean;
  error?: string;
  helper?: string;
  counterMax?: number;
};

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
