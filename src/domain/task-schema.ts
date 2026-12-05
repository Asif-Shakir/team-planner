import { z } from 'zod';
import { isValidDateKey } from './due-date';
import { ValidationError, type TaskFieldErrors } from './errors';
import { TASK_STATUSES, type Task, type TaskInput } from './task';
import { WORKSPACE_IDS } from './workspace';

export const TITLE_MAX_LENGTH = 80;

const TITLE_REQUIRED = 'Enter a task title.';
const DUE_DATE_REQUIRED = 'Choose a due date.';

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

export const taskSchema: z.ZodType<Task> = taskInputSchema.extend({
  id: z.string().min(1),
  workspaceId: z.enum(WORKSPACE_IDS),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

const FIELDS: readonly string[] = Object.keys(taskInputSchema.shape);

export function getTaskFieldErrors(raw: unknown): TaskFieldErrors {
  const source = typeof raw === 'object' && raw !== null ? raw : {};
  const result = taskInputSchema.safeParse(source);
  if (result.success) return {};

  const errors: TaskFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0]);
    if (FIELDS.includes(field) && !errors[field as keyof TaskInput]) {
      errors[field as keyof TaskInput] = issue.message;
    }
  }
  return errors;
}

export function validateTaskInput(raw: unknown): TaskInput {
  const fieldErrors = getTaskFieldErrors(raw);
  if (Object.keys(fieldErrors).length > 0) {
    throw new ValidationError(fieldErrors);
  }
  return taskInputSchema.parse(raw);
}
