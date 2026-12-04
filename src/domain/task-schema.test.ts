import { ValidationError } from './errors';
import { TITLE_MAX_LENGTH, getTaskFieldErrors, taskSchema, validateTaskInput } from './task-schema';

const validInput = { title: 'Review pricing page', dueDate: '2026-12-12', status: 'todo' };

describe('validateTaskInput', () => {
  it('accepts valid input', () => {
    expect(validateTaskInput(validInput)).toEqual(validInput);
  });

  it('trims the title before saving it', () => {
    const result = validateTaskInput({ ...validInput, title: '  Write report  ' });
    expect(result.title).toBe('Write report');
  });

  it('accepts a title of exactly the maximum length and rejects one more character', () => {
    const atLimit = 'a'.repeat(TITLE_MAX_LENGTH);
    expect(validateTaskInput({ ...validInput, title: atLimit }).title).toBe(atLimit);
    expect(() => validateTaskInput({ ...validInput, title: atLimit + 'a' })).toThrow(
      ValidationError,
    );
  });

  it('accepts a due date in the past, because late work still needs tracking', () => {
    expect(() => validateTaskInput({ ...validInput, dueDate: '2020-01-01' })).not.toThrow();
  });

  it('throws a ValidationError that names every invalid field', () => {
    try {
      validateTaskInput({ title: '', dueDate: '', status: 'blocked' });
      expect.unreachable('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect(Object.keys((error as ValidationError).fieldErrors).sort()).toEqual([
        'dueDate',
        'status',
        'title',
      ]);
    }
  });
});

describe('getTaskFieldErrors', () => {
  it('returns no errors for valid input', () => {
    expect(getTaskFieldErrors(validInput)).toEqual({});
  });

  it('uses the wording from the design for empty required fields', () => {
    expect(getTaskFieldErrors({ ...validInput, title: '', dueDate: '' })).toEqual({
      title: 'Enter a task title.',
      dueDate: 'Choose a due date.',
    });
  });

  it('treats a whitespace-only title as empty', () => {
    expect(getTaskFieldErrors({ ...validInput, title: '    ' }).title).toBe('Enter a task title.');
  });

  it('rejects dates that do not exist, such as 30 February', () => {
    expect(getTaskFieldErrors({ ...validInput, dueDate: '2026-02-30' }).dueDate).toBe(
      'Enter a valid date.',
    );
  });

  it('rejects a date in the wrong format', () => {
    expect(getTaskFieldErrors({ ...validInput, dueDate: '12/12/2026' }).dueDate).toBe(
      'Enter a valid date.',
    );
  });

  it('rejects an unknown status', () => {
    expect(getTaskFieldErrors({ ...validInput, status: 'blocked' }).status).toBe(
      'Choose a status.',
    );
  });

  it('reports every field as missing when the input is not an object', () => {
    expect(Object.keys(getTaskFieldErrors(null)).sort()).toEqual(['dueDate', 'status', 'title']);
  });
});

describe('taskSchema (data read back from storage)', () => {
  const stored = {
    ...validInput,
    id: 'task-1',
    workspaceId: 'team',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-02T09:00:00.000Z',
  };

  it('accepts a complete task', () => {
    expect(taskSchema.safeParse(stored).success).toBe(true);
  });

  it.each([
    ['a missing id', { ...stored, id: undefined }],
    ['an unknown workspace', { ...stored, workspaceId: 'archive' }],
    ['a malformed timestamp', { ...stored, createdAt: 'yesterday' }],
    ['a wrong status', { ...stored, status: 'finished' }],
  ])('rejects %s', (_label, record) => {
    expect(taskSchema.safeParse(record).success).toBe(false);
  });
});
