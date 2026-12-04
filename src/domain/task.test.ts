import { createTask, toggleDone, updateTask, type Task } from './task';

const createdAt = new Date('2026-12-01T09:00:00.000Z');
const later = new Date('2026-12-03T15:30:00.000Z');

function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    ...createTask({
      input: { title: 'Plan sprint', dueDate: '2026-12-10', status: 'todo' },
      workspaceId: 'team',
      id: 'task-1',
      now: createdAt,
    }),
    ...overrides,
  };
}

describe('createTask', () => {
  it('builds a task with the given id, workspace and matching timestamps', () => {
    expect(buildTask()).toEqual({
      id: 'task-1',
      title: 'Plan sprint',
      dueDate: '2026-12-10',
      status: 'todo',
      workspaceId: 'team',
      createdAt: '2026-12-01T09:00:00.000Z',
      updatedAt: '2026-12-01T09:00:00.000Z',
    });
  });
});

describe('updateTask', () => {
  it('changes the edited fields and the update time only', () => {
    const original = buildTask();
    const updated = updateTask(
      original,
      { title: 'Plan next sprint', dueDate: '2026-12-11', status: 'doing' },
      later,
    );

    expect(updated).toMatchObject({
      title: 'Plan next sprint',
      dueDate: '2026-12-11',
      status: 'doing',
      updatedAt: '2026-12-03T15:30:00.000Z',
    });
    expect(updated.id).toBe(original.id);
    expect(updated.workspaceId).toBe(original.workspaceId);
    expect(updated.createdAt).toBe(original.createdAt);
  });

  it('leaves the original task untouched', () => {
    const original = buildTask();
    updateTask(original, { title: 'Other', dueDate: '2026-12-11', status: 'done' }, later);
    expect(original.title).toBe('Plan sprint');
  });
});

describe('toggleDone', () => {
  it.each(['todo', 'doing'] as const)('completes a task that is %s', (status) => {
    expect(toggleDone(buildTask({ status }), later).status).toBe('done');
  });

  it('puts a done task back to To do', () => {
    expect(toggleDone(buildTask({ status: 'done' }), later).status).toBe('todo');
  });

  it('keeps the title and due date, and records when it changed', () => {
    const result = toggleDone(buildTask(), later);
    expect(result).toMatchObject({
      title: 'Plan sprint',
      dueDate: '2026-12-10',
      updatedAt: '2026-12-03T15:30:00.000Z',
    });
  });
});
