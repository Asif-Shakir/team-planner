'use client';

import type { ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button } from './Button';
import { Dialog, DialogDescription, DialogTitle } from './Dialog';
import { InlineAlert } from './InlineAlert';

/**
 * Asks the user to confirm an action before it happens, such as deleting a task.
 * Focus starts on Cancel, so pressing Enter right away never confirms by accident.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  loadingLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  error,
  icon = <TriangleAlert />,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  /** Shown on the confirm button while the request runs, such as "Deleting…". */
  loadingLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  /** Why the last attempt failed. The dialog stays open so the person can try again. */
  error?: { title: string; message?: string } | null;
  icon?: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="confirm"
      mobile="center"
      role="alertdialog"
      dismissible={!loading}
    >
      <div className="flex flex-col gap-4 p-6">
        <span
          aria-hidden="true"
          className={
            tone === 'danger'
              ? 'bg-error-bg text-error grid size-10 place-items-center rounded-lg [&_svg]:size-5'
              : 'bg-primary-subtle text-primary grid size-10 place-items-center rounded-lg [&_svg]:size-5'
          }
        >
          {icon}
        </span>
        <div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-body mt-1.5 wrap-break-word">
            {description}
          </DialogDescription>
        </div>
        {error && <InlineAlert title={error.title} message={error.message} />}
      </div>
      <div className="flex flex-col-reverse gap-2 px-6 pb-6 md:flex-row md:justify-end">
        <Button
          variant="secondary"
          size="responsive"
          autoFocus
          disabled={loading}
          onClick={onClose}
          className="max-md:w-full"
        >
          {cancelLabel}
        </Button>
        <Button
          variant={tone}
          size="responsive"
          loading={loading}
          onClick={onConfirm}
          className="max-md:w-full"
        >
          {loading && loadingLabel ? loadingLabel : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
