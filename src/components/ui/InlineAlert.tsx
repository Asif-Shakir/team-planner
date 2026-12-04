import { CircleAlert } from 'lucide-react';

/**
 * A short error shown inside a dialog, next to the thing that failed. It is announced to
 * screen readers when it appears. Use a toast instead for actions that start outside a dialog.
 */
export function InlineAlert({ title, message }: { title: string; message?: string }) {
  return (
    <div role="alert" className="bg-error-bg flex items-start gap-2.5 rounded-md p-3">
      <CircleAlert aria-hidden="true" className="text-error mt-px size-4.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-card-title text-error">{title}</p>
        {message && <p className="text-body-sm text-text-secondary mt-0.5">{message}</p>}
      </div>
    </div>
  );
}
