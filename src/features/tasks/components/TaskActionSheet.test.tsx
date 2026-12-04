import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { permissionsFor, type Role } from '@/domain/permissions';
import { buildTask } from '@/test/fixtures';
import { TaskActionSheet } from './TaskActionSheet';

const task = buildTask({ title: 'Fix date picker', dueDate: '2026-12-03', status: 'doing' });

function renderSheet(role: Role, shown = task) {
  const handlers = {
    onClose: vi.fn(),
    onToggle: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
  };
  render(
    <TaskActionSheet
      task={shown}
      permissions={permissionsFor(role)}
      today="2026-12-05"
      {...handlers}
    />,
  );
  return handlers;
}

describe('TaskActionSheet', () => {
  it('stays closed without a task', () => {
    render(
      <TaskActionSheet
        task={null}
        permissions={permissionsFor('owner')}
        today="2026-12-05"
        onClose={() => {}}
        onToggle={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('names the task and shows its status and due date', () => {
    renderSheet('owner');

    const sheet = screen.getByRole('dialog', { name: 'Fix date picker' });
    expect(sheet).toHaveTextContent('Doing');
    expect(sheet).toHaveTextContent('Dec 3 · Overdue');
  });

  it('gives an owner Mark as done, Edit and Delete', () => {
    renderSheet('owner');

    expect(screen.getByRole('button', { name: 'Mark as done' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit task' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete task' })).toBeInTheDocument();
  });

  it('offers Mark as not done for a finished task', () => {
    renderSheet('owner', buildTask({ status: 'done' }));
    expect(screen.getByRole('button', { name: 'Mark as not done' })).toBeInTheDocument();
  });

  it('leaves Delete out for a member and says why', () => {
    renderSheet('member');

    expect(screen.queryByRole('button', { name: 'Delete task' })).not.toBeInTheDocument();
    expect(screen.getByText('Only owners can delete tasks.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit task' })).toBeInTheDocument();
  });

  it.each([
    ['Mark as done', 'onToggle'],
    ['Edit task', 'onEdit'],
    ['Delete task', 'onDelete'],
  ] as const)('%s closes the sheet and then acts on the task', async (name, handler) => {
    const handlers = renderSheet('owner');

    await userEvent.click(screen.getByRole('button', { name }));

    expect(handlers.onClose).toHaveBeenCalledTimes(1);
    expect(handlers[handler]).toHaveBeenCalledWith(task);
  });

  it('closes with Cancel without acting', async () => {
    const handlers = renderSheet('owner');

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(handlers.onClose).toHaveBeenCalled();
    expect(handlers.onEdit).not.toHaveBeenCalled();
  });
});
