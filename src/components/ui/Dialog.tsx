'use client';

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';
import { cn } from './cn';
import { IconButton } from './IconButton';

/** Widest the dialog gets on tablet and desktop: form 480, upgrade 440, confirm 420. */
export type DialogSize = 'form' | 'upgrade' | 'confirm';

const widths: Record<DialogSize, string> = {
  form: 'md:max-w-120',
  upgrade: 'md:max-w-110',
  confirm: 'max-w-85.5 md:max-w-105',
};

interface DialogContextValue {
  titleId: string;
  descriptionId: string;
  close: () => void;
  dismissible: boolean;
}

const DialogContext = createContext<DialogContextValue | null>(null);

function useDialogContext(): DialogContextValue {
  const context = useContext(DialogContext);
  if (!context) throw new Error('Dialog parts must be used inside <Dialog>');
  return context;
}

export interface DialogProps {
  open: boolean;
  /** Called when the user asks to close: Esc, the close button or a click outside. */
  onClose: () => void;
  size?: DialogSize;
  /**
   * What the dialog becomes on phones. A `sheet` slides up from the bottom (forms), `center`
   * stays a centred card (confirmations). From tablets up it is always centred.
   */
  mobile?: 'sheet' | 'center';
  /** `alertdialog` is for confirmations that interrupt the user. */
  role?: 'dialog' | 'alertdialog';
  /** Set to false while a request is running, so it cannot be dismissed half way. */
  dismissible?: boolean;
  children: ReactNode;
}

/**
 * A modal built on the native <dialog> element. The browser provides what is hard to get
 * right by hand: focus moves in and is trapped, Tab cannot reach the page behind, and focus
 * returns to the button that opened it. This component adds the design and a controlled
 * `open` prop; the parent decides when it closes.
 *
 * Compose it with DialogHeader, DialogBody and DialogFooter (or DialogTitle and
 * DialogDescription for a custom layout).
 */
export function Dialog({
  open,
  onClose,
  size = 'form',
  mobile = 'sheet',
  role = 'dialog',
  dismissible = true,
  children,
}: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressStartedOnBackdrop = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      // React does not write the HTML autofocus attribute, so the browser would focus the
      // first control (the Close button). Content can opt in to a better starting point.
      element.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!open && element.open) element.close();
  }, [open]);

  function requestClose() {
    if (dismissible) onClose();
  }

  // A click only counts as "outside" when it both started and ended on the backdrop. Otherwise
  // selecting text in a field and letting go outside the dialog would close it.
  function handleMouseDown(event: MouseEvent<HTMLDialogElement>) {
    pressStartedOnBackdrop.current = event.target === event.currentTarget;
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget && pressStartedOnBackdrop.current) requestClose();
    pressStartedOnBackdrop.current = false;
  }

  return (
    <DialogContext value={{ titleId, descriptionId, close: onClose, dismissible }}>
      <dialog
        ref={dialog}
        role={role}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onMouseDown={handleMouseDown}
        onClick={handleClick}
        // Esc. Stop the browser closing it itself: the parent owns the open state.
        onCancel={(event) => {
          event.preventDefault();
          requestClose();
        }}
        // The browser closed it anyway (for example Esc pressed twice). Keep the parent in step.
        onClose={() => open && onClose()}
        className={cn(
          'bg-surface text-text m-auto w-[calc(100%-3rem)] overflow-hidden rounded-xl border-0 p-0 text-left shadow-lg',
          'open:animate-dialog-in max-h-[90dvh] open:flex open:flex-col',
          widths[size],
          mobile === 'sheet' &&
            'max-md:animate-sheet-in max-md:mt-auto max-md:mb-0 max-md:w-full max-md:max-w-none max-md:rounded-t-2xl max-md:rounded-b-none max-md:pb-[env(safe-area-inset-bottom)]',
        )}
      >
        {mobile === 'sheet' && (
          <div
            aria-hidden="true"
            className="bg-border-strong mx-auto mt-2 h-1 w-9 shrink-0 rounded-full md:hidden"
          />
        )}
        {children}
      </dialog>
    </DialogContext>
  );
}

export function DialogTitle({ children, className }: { children: ReactNode; className?: string }) {
  const { titleId } = useDialogContext();
  return (
    <h2 id={titleId} className={cn('text-dialog-title text-text', className)}>
      {children}
    </h2>
  );
}

export function DialogDescription({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { descriptionId } = useDialogContext();
  return (
    <div id={descriptionId} className={cn('text-body-sm text-text-secondary', className)}>
      {children}
    </div>
  );
}

/** Title, optional description and the close button. */
export function DialogHeader({ title, description }: { title: string; description?: string }) {
  const { close, dismissible } = useDialogContext();
  return (
    <div className="flex shrink-0 items-start justify-between gap-4 pt-5 pr-4 pl-6">
      <div className="min-w-0">
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription className="mt-0.5">{description}</DialogDescription>}
      </div>
      <IconButton
        label="Close"
        size="sm"
        icon={<X />}
        onClick={close}
        disabled={!dismissible}
        tooltip={false}
      />
    </div>
  );
}

/** The scrolling middle. Long content scrolls here while the header and footer stay visible. */
export function DialogBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-h-0 flex-1 overflow-y-auto px-6 pt-5 pb-6', className)}>{children}</div>
  );
}

export function DialogFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'border-border bg-surface-subtle flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-6 py-3.5',
        className,
      )}
    >
      {children}
    </div>
  );
}
