'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { Dialog, DialogBody, DialogFooter, DialogHeader } from '@/components/ui/Dialog';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { getTaskFieldErrors, TITLE_MAX_LENGTH } from '@/domain/task-schema';
import { isPastDate, PAST_DUE_DATE_MESSAGE } from '@/domain/due-date';
import { duplicateTitleMessage, isTitleTaken, normalizeTitle } from '@/domain/task-title';
import {
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Task,
  type TaskInput,
  type TaskStatus,
} from '@/domain/task';
import { WORKSPACE_LABELS, type WorkspaceId } from '@/domain/workspace';
import type { MutationResult } from '../hooks/useTaskBoard';
import type { UserFacingError } from '../user-facing-error';
import { StatusIcon } from './StatusIcon';

const STATUS_OPTIONS = TASK_STATUSES.map((status) => ({
  value: status,
  label: TASK_STATUS_LABELS[status],
}));

type FieldName = keyof TaskInput;

interface FormState {
  values: { title: string; dueDate: string; status: TaskStatus };
  /** Fields the person has left. Their errors show right away; the others wait for Save. */
  touched: Partial<Record<FieldName, true>>;
  submitted: boolean;
  saving: boolean;
  /** Set when the request failed. The typed values stay, and Save becomes Try again. */
  error: UserFacingError | null;
}

function initialState(task: Task | undefined, today: string): FormState {
  return {
    values: {
      title: task?.title ?? '',
      // A new task is due today unless the person picks another day.
      dueDate: task?.dueDate ?? today,
      status: task?.status ?? 'todo',
    },
    touched: {},
    submitted: false,
    saving: false,
    error: null,
  };
}

export interface TaskFormDialogProps {
  open: boolean;
  workspaceId: WorkspaceId;
  /** The task being edited. Leave out to add a new one. */
  task?: Task;
  /** Every task in this workspace, so a title that is already taken is caught as it is typed. */
  existingTasks: readonly Task[];
  /** Today as `YYYY-MM-DD`: the due date a new task starts with. Empty until it is known. */
  today: string;
  onClose: () => void;
  /** Resolves with the outcome. The parent closes the dialog when it succeeds. */
  onSubmit: (input: TaskInput) => Promise<MutationResult<unknown>>;
}

/**
 * One form for adding and editing. It checks the input with the same rules the service uses
 * (plus "is this title already taken?", using the tasks already on screen) and shows each
 * problem under its field. While the request runs, the fields lock; if it
 * fails, the dialog stays open with everything the person typed, plus a way to try again.
 */
export function TaskFormDialog({
  open,
  workspaceId,
  task,
  existingTasks,
  today,
  onClose,
  onSubmit,
}: TaskFormDialogProps) {
  const [form, setForm] = useState(() => initialState(task, today));
  const [wasOpen, setWasOpen] = useState(open);
  const titleRef = useRef<HTMLInputElement>(null);
  const dueDateRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLSelectElement>(null);

  // Every time the dialog opens it starts fresh, from the task being edited or from empty.
  // (Adjusting state while rendering is React's way to reset state when a prop changes.)
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setForm(initialState(task, today));
  }

  const { values, touched, submitted, saving, error } = form;
  const editing = task !== undefined;
  const fieldErrors = getTaskFieldErrors(values);
  // An edited task may keep its own title, even if older data already repeats it elsewhere.
  const titleChanged = !task || normalizeTitle(values.title) !== normalizeTitle(task.title);
  if (!fieldErrors.title && titleChanged && isTitleTaken(existingTasks, values.title, task?.id)) {
    fieldErrors.title = duplicateTitleMessage(workspaceId);
  }
  // Days that have gone cannot be picked. An overdue task keeps its old date if it is not changed.
  const dueDateChanged = !task || values.dueDate !== task.dueDate;
  if (!fieldErrors.dueDate && today && dueDateChanged && isPastDate(values.dueDate, today)) {
    fieldErrors.dueDate = PAST_DUE_DATE_MESSAGE;
  }
  // The save itself can also refuse a title (another tab got there first). Show that under the
  // field too, until the person changes it.
  const savedFieldErrors = error?.fieldErrors ?? {};
  const visibleError = (field: FieldName) =>
    (submitted || touched[field] ? fieldErrors[field] : undefined) ?? savedFieldErrors[field];

  function change(field: FieldName, value: string) {
    setForm((current) => ({
      ...current,
      values: { ...current.values, [field]: value },
      error: current.error?.kind === 'validation' ? null : current.error,
    }));
  }

  function leave(field: FieldName) {
    setForm((current) => ({ ...current, touched: { ...current.touched, [field]: true } }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const firstInvalid = (['title', 'dueDate', 'status'] as const).find(
      (field) => fieldErrors[field],
    );
    if (firstInvalid) {
      setForm((current) => ({ ...current, submitted: true }));
      const focusTargets = { title: titleRef, dueDate: dueDateRef, status: statusRef };
      focusTargets[firstInvalid].current?.focus();
      return;
    }

    setForm((current) => ({ ...current, submitted: true, saving: true, error: null }));
    const result = await onSubmit(values);
    // On success the parent closes the dialog and the form resets the next time it opens.
    if (!result.ok) {
      setForm((current) => ({ ...current, saving: false, error: result.error }));
      // Fields are locked while saving. Once they unlock, put the cursor on the one to fix.
      const refused = result.error.fieldErrors?.title ? titleRef : null;
      if (refused) requestAnimationFrame(() => refused.current?.focus());
    }
  }

  const workspaceLabel = WORKSPACE_LABELS[workspaceId];

  return (
    <Dialog open={open} onClose={onClose} size="form" dismissible={!saving}>
      <DialogHeader
        title={editing ? 'Edit task' : 'New task'}
        description={
          editing
            ? `Changes are saved to the ${workspaceLabel} workspace.`
            : `Adds a task to your ${workspaceLabel} workspace.`
        }
      />
      <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <DialogBody className="flex flex-col gap-4">
          {error && error.kind !== 'validation' && (
            <InlineAlert title={error.title} message={error.message} />
          )}
          <TextField
            ref={titleRef}
            data-autofocus
            label="Title"
            required
            counterMax={TITLE_MAX_LENGTH}
            placeholder="e.g. Review pricing page wireframes"
            helper="Keep it short and action led."
            autoComplete="off"
            value={values.title}
            error={visibleError('title')}
            disabled={saving}
            onChange={(event) => change('title', event.target.value)}
            onBlur={() => leave('title')}
          />
          <div className="grid gap-4 md:grid-cols-2 md:gap-3">
            <DateField
              ref={dueDateRef}
              label="Due date"
              required
              min={today || undefined}
              value={values.dueDate}
              error={visibleError('dueDate')}
              disabled={saving}
              onChange={(date) => change('dueDate', date)}
              onBlur={() => leave('dueDate')}
            />
            <SelectField
              ref={statusRef}
              label="Status"
              options={STATUS_OPTIONS}
              leadingIcon={<StatusIcon status={values.status} />}
              value={values.status}
              error={visibleError('status')}
              disabled={saving}
              onChange={(event) => change('status', event.target.value)}
              onBlur={() => leave('status')}
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <div className="flex gap-2 max-md:w-full max-md:flex-col-reverse md:ml-auto">
            <Button variant="secondary" size="responsive" disabled={saving} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="responsive" loading={saving}>
              {saving
                ? 'Saving…'
                : error?.retryable
                  ? 'Try again'
                  : editing
                    ? 'Update task'
                    : 'Save task'}
            </Button>
          </div>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
