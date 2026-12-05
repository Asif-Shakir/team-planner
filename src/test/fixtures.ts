import { createTask, type Task } from '@/domain/task';

export function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    ...createTask({
      input: { title: 'Write report', dueDate: '2026-12-10', status: 'todo' },
      workspaceId: 'personal',
      id: 'task-1',
      now: new Date('2026-12-01T09:00:00.000Z'),
    }),
    ...overrides,
  };
}
