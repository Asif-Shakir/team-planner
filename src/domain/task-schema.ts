import { z } from 'zod';
import { isValidDateKey } from './due-date';
import { ValidationError, type TaskFieldErrors } from './errors';
import { TASK_STATUSES, type Task, type TaskInput } from './task';
import { WORKSPACE_IDS } from './workspace';

export const TITLE_MAX_LENGTH = 80;

// Messages follow the "Task form states" screen in the design.
const TITLE_REQUIRED = 'Enter a task title.';
const DUE_DATE_REQUIRED = 'Choose a due date.';

/** The rules for what a person may type into the task form. */
export const taskInputSchema = z.object({
  title: z
    .string({ error: TITLE_REQUIRED })
    .trim()
    .min(1, TITLE_REQUIRED)
    .max(TITLE_MAX_LENGTH, `Use ${TITLE_MAX_LENGTH} characters or fewer.`),
  dueDate: z
    .string({ error: DUE_DATE_REQUIRED })
    .min(1, DUE_DATE_REQUIRED)
    .refine(isValidDateKey, 'Enter a valid date.'),
  status: z.enum(TASK_STATUSES, { error: 'Choose a status.' }),
});

/**
 * The shape of a task read back from storage. Typing it as `ZodType<Task>` makes the
 * compiler fail if this schema and the `Task` type ever drift apart.
 */
export const taskSchema: z.ZodType<Task> = taskInputSchema.extend({
  id: z.string().min(1),
  workspaceId: z.enum(WORKSPACE_IDS),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

const FIELDS: readonly string[] = Object.keys(taskInputSchema.shape);

/**
 * Returns a message for every invalid field, or an empty object when the input is valid.
 * The form uses this to show all problems at once under their fields.
 */
export function getTaskFieldErrors(raw: unknown): TaskFieldErrors {
  // Anything that is not an object (null, a string...) counts as an empty form,
  // so every field gets its "required" message instead of no message at all.
  const source = typeof raw === 'object' && raw !== null ? raw : {};
  const result = taskInputSchema.safeParse(source);
  if (result.success) return {};

  const errors: TaskFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0]);
    // Keep the first message per field: that is the most basic rule it broke.
    if (FIELDS.includes(field) && !errors[field as keyof TaskInput]) {
      errors[field as keyof TaskInput] = issue.message;
    }
  }
  return errors;
}

/** Returns clean input (title trimmed) or throws a ValidationError. Used by the task service. */
export function validateTaskInput(raw: unknown): TaskInput {
  const fieldErrors = getTaskFieldErrors(raw);
  if (Object.keys(fieldErrors).length > 0) {
    throw new ValidationError(fieldErrors);
  }
  return taskInputSchema.parse(raw);
}
