import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { permissionsFor } from '@/domain/permissions';
import { buildTask } from '@/test/fixtures';
import { TaskItem, type TaskItemProps } from './TaskItem';

const TODAY = '2026-12-05';
const task = buildTask({ id: 'a', title: 'Fix date picker', dueDate: '2026-12-09' });

function renderItem(overrides: Partial<TaskItemProps> = {}) {
  const handlers = {
    onToggle: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onOpenActions: vi.fn(),
  };
  render(
    <ul>
      <TaskItem
        task={task}
        permissions={permissionsFor('owner')}
        today={TODAY}
        {...handlers}
        {...overrides}
      />
    </ul>,
  );
  return handlers;
}

describe('TaskItem', () => {
  it('shows the title, the status in words and the due date', () => {
    renderItem({ task: buildTask({ title: 'Fix date picker', status: 'doing' }) });

    expect(screen.getByText('Fix date picker')).toBeInTheDocument();
    expect(screen.getByText('Doing')).toBeInTheDocument();
    expect(screen.getByText('Dec 10')).toBeInTheDocument();
  });

  describe('due date', () => {
    it('says Today for a task due today', () => {
      renderItem({ task: buildTask({ dueDate: TODAY }) });
      expect(screen.getByText('Today')).toBeInTheDocument();
    });

    it('says Overdue for an unfinished task past its date', () => {
      renderItem({ task: buildTask({ dueDate: '2026-12-03', status: 'doing' }) });
      expect(screen.getByText('Dec 3 · Overdue')).toBeInTheDocument();
    });

    it('never calls a finished task overdue or due today', () => {
      renderItem({ task: buildTask({ dueDate: '2026-12-03', status: 'done' }) });
      expect(screen.getByText('Dec 3')).toBeInTheDocument();
      expect(screen.queryByText(/Overdue/)).not.toBeInTheDocument();
    });
  });

  describe('what each role can do', () => {
    it('gives an owner every action', async () => {
      const { onToggle, onEdit, onDelete, onOpenActions } = renderItem();

      await userEvent.click(screen.getByRole('button', { name: 'Mark “Fix date picker” as done' }));
      await userEvent.click(screen.getByRole('button', { name: 'Edit “Fix date picker”' }));
      await userEvent.click(screen.getByRole('button', { name: 'Delete “Fix date picker”' }));
      await userEvent.click(
        screen.getByRole('button', { name: 'More actions for “Fix date picker”' }),
      );

      expect(onToggle).toHaveBeenCalledWith(task);
      expect(onEdit).toHaveBeenCalledWith(task);
      expect(onDelete).toHaveBeenCalledWith(task);
      expect(onOpenActions).toHaveBeenCalledWith(task);
    });

    it('does not render Delete for a member, who can still edit and complete', () => {
      renderItem({ permissions: permissionsFor('member') });

      expect(screen.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Edit/ })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Mark/ })).toBeInTheDocument();
    });

    it('renders no buttons at all for a guest, only the status', () => {
      renderItem({ permissions: permissionsFor('guest') });

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.getByText('To do')).toBeInTheDocument();
    });
  });

  it('offers to mark a finished task as not done', () => {
    renderItem({ task: buildTask({ title: 'Ship it', status: 'done' }) });
    expect(screen.getByRole('button', { name: 'Mark “Ship it” as not done' })).toBeInTheDocument();
  });

  it('pops the status icon only after the status changes, not when first shown', () => {
    const props = {
      permissions: permissionsFor('owner'),
      today: TODAY,
      onToggle: vi.fn(),
      onEdit: vi.fn(),
      onDelete: vi.fn(),
      onOpenActions: vi.fn(),
    };
    const todo = buildTask({ id: 'p', title: 'Pop', status: 'todo' });
    const { rerender } = render(
      <ul>
        <TaskItem task={todo} {...props} />
      </ul>,
    );
    const icon = () => screen.getByRole('button', { name: /^Mark/ }).querySelector('svg');
    expect(icon()).not.toHaveClass('animate-pop');

    rerender(
      <ul>
        <TaskItem task={{ ...todo, status: 'done' }} {...props} />
      </ul>,
    );
    expect(icon()).toHaveClass('animate-pop');
  });

  describe('while a request is running', () => {
    it('locks the controls and says what is happening', () => {
      renderItem({ pending: 'toggle' });

      expect(screen.getByRole('status')).toHaveTextContent('Saving…');
      expect(screen.getByRole('button', { name: /^Mark/ })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.queryByRole('button', { name: /^Edit/ })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^More actions/ })).toBeDisabled();
    });

    it('keeps the toggle focusable, so keyboard users are not thrown out, but ignores clicks', async () => {
      const { onToggle } = renderItem({ pending: 'toggle' });
      const toggle = screen.getByRole('button', { name: /^Mark/ });

      toggle.focus();
      await userEvent.click(toggle);

      expect(toggle).toHaveFocus();
      expect(onToggle).not.toHaveBeenCalled();
    });

    it('says Deleting… while a task is being deleted', () => {
      renderItem({ pending: 'delete' });
      expect(screen.getByRole('status')).toHaveTextContent('Deleting…');
    });
  });
});
