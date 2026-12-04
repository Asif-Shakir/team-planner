'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { Button } from './Button';
import { cn } from './cn';
import { IconButton } from './IconButton';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastOptions {
  kind?: ToastKind;
  title: string;
  message?: string;
  /** A single follow-up, such as Retry. The toast closes after it is clicked. */
  action?: { label: string; onClick: () => void };
}

interface ToastItem extends ToastOptions {
  id: number;
  kind: ToastKind;
}

interface ToastApi {
  /** Shows a toast and returns its id. */
  show: (options: ToastOptions) => number;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const MAX_VISIBLE = 3;
const AUTO_DISMISS_MS = 5000;

const icons = {
  success: { Icon: CircleCheck, className: 'text-success' },
  error: { Icon: CircleAlert, className: 'text-error' },
  info: { Icon: Info, className: 'text-info' },
};

/**
 * Brief messages about something that just happened. Place it once, near the top of the app.
 * Plain confirmations disappear on their own. Errors and anything with an action stay until
 * dismissed, so nobody misses a Retry button.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback((options: ToastOptions) => {
    const id = nextId.current++;
    const toast: ToastItem = { ...options, kind: options.kind ?? 'info', id };
    // Keep only the newest few, so a burst of failures cannot cover the screen.
    setToasts((current) => [...current, toast].slice(-MAX_VISIBLE));
    return id;
  }, []);

  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext value={api}>
      {children}
      {/* Bottom right on desktop. On phones it spans the width, above the floating Add button. */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-60 flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:items-end"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} dismiss={dismiss} />
        ))}
      </div>
    </ToastContext>
  );
}

function ToastCard({ toast, dismiss }: { toast: ToastItem; dismiss: (id: number) => void }) {
  const { Icon, className } = icons[toast.kind];
  const staysUntilDismissed = toast.kind === 'error' || toast.action !== undefined;
  // Stable between renders. A new function every render would restart the auto-dismiss timer
  // each time another toast appeared, so a message could stay far longer than 5 seconds.
  const onDismiss = useCallback(() => dismiss(toast.id), [dismiss, toast.id]);

  useEffect(() => {
    if (staysUntilDismissed) return;
    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [staysUntilDismissed, onDismiss]);

  return (
    <div
      role={toast.kind === 'error' ? 'alert' : 'status'}
      className="animate-toast-in border-border bg-surface pointer-events-auto flex w-full max-w-90 items-start gap-3 rounded-lg border py-3.5 pr-2.5 pl-3.5 shadow-md"
    >
      <Icon aria-hidden="true" className={cn('mt-px size-5 shrink-0', className)} />
      <div className="min-w-0 flex-1">
        <p className="text-card-title text-text">{toast.title}</p>
        {toast.message && (
          <p className="text-body-sm text-text-secondary mt-0.5 wrap-break-word">{toast.message}</p>
        )}
        {toast.action && (
          <div className="mt-2 flex gap-3">
            <Button
              variant="link"
              size="inline"
              onClick={() => {
                toast.action?.onClick();
                onDismiss();
              }}
            >
              {toast.action.label}
            </Button>
            <Button variant="link-muted" size="inline" onClick={onDismiss}>
              Dismiss
            </Button>
          </div>
        )}
      </div>
      <IconButton
        label="Dismiss notification"
        size="xs"
        icon={<X />}
        onClick={onDismiss}
        tooltip={false}
        className="-mt-1"
      />
    </div>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast must be used inside <ToastProvider>');
  return api;
}
