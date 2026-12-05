import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Task, TaskInput } from '@/domain/task';
import { buildTask } from '@/test/fixtures';
import { pickDate } from '@/test/pick-date';
import type { MutationResult } from '../hooks/useTaskBoard';
import { TaskFormDialog } from './TaskFormDialog';

/** What the page passes in as today's date. */
const TODAY = '2026-12-05';

const failure: MutationResult<never> = {
  ok: false,
  error: {
    kind: 'network',
    title: 'Couldn’t save this task',
    message: 'Your changes are still here. Check your connection and try again.',
    retryable: true,
  },
};

function Harness({
  task,
  existingTasks = [],
  today = TODAY,
  onSubmit,
  workspaceId = 'personal',
}: {
  task?: Task;
  existingTasks?: Task[];
  today?: string;
  onSubmit: (input: TaskInput) => Promise<MutationResult<unknown>>;
  workspaceId?: 'personal' | 'team';
}) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Reopen
      </button>
      <TaskFormDialog
        open={open}
        workspaceId={workspaceId}
        task={task}
        existingTasks={existingTasks}
        today={today}
        onClose={() => setOpen(false)}
        onSubmit={async (input) => {
          const result = await onSubmit(input);
          if (result.ok) setOpen(false);
          return result;
        }}
      />
    </>
  );
}

const ok: MutationResult<unknown> = { ok: true, value: undefined };

async function fill(title: string, dueDate = '2026-12-10') {
  await userEvent.type(screen.getByLabelText(/^Title/), title);
  if (dueDate !== TODAY) await pickDate(dueDate);
}

describe('TaskFormDialog', () => {
  describe('adding', () => {
    it('opens with an empty title, due today, Status on To do, and focus in Title', () => {
      render(<Harness onSubmit={vi.fn()} />);

      expect(screen.getByRole('dialog', { name: 'New task' })).toBeInTheDocument();
      expect(screen.getByText('Adds a task to your Personal workspace.')).toBeInTheDocument();
      expect(screen.getByLabelText(/^Title/)).toHaveValue('');
      expect(screen.getByLabelText(/^Due date/)).toHaveTextContent('Dec 5, 2026');
      expect(screen.getByLabelText('Status')).toHaveValue('todo');
      expect(screen.getByLabelText(/^Title/)).toHaveFocus();
    });

    it('names the workspace in the description', () => {
      render(<Harness onSubmit={vi.fn()} workspaceId="team" />);
      expect(screen.getByText('Adds a task to your Team workspace.')).toBeInTheDocument();
    });

    it('shows a message for every empty required field on Save and focuses the first', async () => {
      const onSubmit = vi.fn();
      render(<Harness onSubmit={onSubmit} today="" />);

      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

      expect(screen.getByText('Enter a task title.')).toBeInTheDocument();
      expect(screen.getByText('Choose a due date.')).toBeInTheDocument();
      expect(screen.getByLabelText(/^Title/)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText(/^Title/)).toHaveFocus();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('focuses the due date when only the date is missing', async () => {
      render(<Harness onSubmit={vi.fn()} today="" />);
      await userEvent.type(screen.getByLabelText(/^Title/), 'Write report');

      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

      expect(screen.getByLabelText(/^Due date/)).toHaveFocus();
    });

    it('shows a field’s error once it has been left, before Save', async () => {
      render(<Harness onSubmit={vi.fn()} />);
      expect(screen.queryByText('Enter a task title.')).not.toBeInTheDocument();

      await userEvent.click(screen.getByLabelText(/^Title/));
      await userEvent.tab();

      expect(screen.getByText('Enter a task title.')).toBeInTheDocument();
      expect(screen.queryByText('Choose a due date.')).not.toBeInTheDocument();
    });

    it('clears an error as soon as the field is fixed', async () => {
      render(<Harness onSubmit={vi.fn()} />);
      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

      await userEvent.type(screen.getByLabelText(/^Title/), 'Write report');

      expect(screen.queryByText('Enter a task title.')).not.toBeInTheDocument();
    });

    it('rejects a title over 80 characters', async () => {
      render(<Harness onSubmit={vi.fn()} />);
      await fill('x'.repeat(81));

      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

      expect(screen.getByText('Use 80 characters or fewer.')).toBeInTheDocument();
    });

    it('sends the typed values and closes when it works', async () => {
      const onSubmit = vi.fn().mockResolvedValue(ok);
      render(<Harness onSubmit={onSubmit} />);
      await fill('Write report', '2026-12-10');
      await userEvent.selectOptions(screen.getByLabelText('Status'), 'doing');

      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Write report',
        dueDate: '2026-12-10',
        status: 'doing',
      });
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('starts empty again the next time it opens', async () => {
      render(<Harness onSubmit={vi.fn().mockResolvedValue(ok)} />);
      await fill('Write report');
      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

      await userEvent.click(screen.getByRole('button', { name: 'Reopen' }));

      expect(screen.getByLabelText(/^Title/)).toHaveValue('');
      expect(screen.queryByText('Enter a task title.')).not.toBeInTheDocument();
    });
  });

  describe('editing', () => {
    const task = buildTask({
      title: 'Fix date picker',
      dueDate: '2026-12-03',
      status: 'doing',
      workspaceId: 'team',
    });

    it('starts from the task’s own values', () => {
      render(<Harness task={task} workspaceId="team" onSubmit={vi.fn()} />);

      expect(screen.getByRole('dialog', { name: 'Edit task' })).toBeInTheDocument();
      expect(screen.getByText('Changes are saved to the Team workspace.')).toBeInTheDocument();
      expect(screen.getByLabelText(/^Title/)).toHaveValue('Fix date picker');
      expect(screen.getByLabelText(/^Due date/)).toHaveTextContent('Dec 3, 2026');
      expect(screen.getByLabelText('Status')).toHaveValue('doing');
      expect(screen.getByRole('button', { name: 'Update task' })).toBeInTheDocument();
    });

    it('sends the changed values', async () => {
      const onSubmit = vi.fn().mockResolvedValue(ok);
      render(<Harness task={task} onSubmit={onSubmit} />);

      await userEvent.type(screen.getByLabelText(/^Title/), ' again');
      await userEvent.click(screen.getByRole('button', { name: 'Update task' }));

      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Fix date picker again',
        dueDate: '2026-12-03',
        status: 'doing',
      });
    });
  });

  describe('when the request fails', () => {
    it('stays open with what was typed, explains, and offers Try again', async () => {
      render(<Harness onSubmit={vi.fn().mockResolvedValue(failure)} />);
      await fill('Write report');

      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t save this task');
      expect(screen.getByRole('alert')).toHaveTextContent('Your changes are still here.');
      expect(screen.getByRole('dialog', { name: 'New task' })).toBeInTheDocument();
      expect(screen.getByLabelText(/^Title/)).toHaveValue('Write report');
      expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
    });

    it('sends the same values again on Try again, and closes when it works', async () => {
      const onSubmit = vi.fn().mockResolvedValueOnce(failure).mockResolvedValueOnce(ok);
      render(<Harness onSubmit={onSubmit} />);
      await fill('Write report');
      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

      await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

      expect(onSubmit).toHaveBeenCalledTimes(2);
      expect(onSubmit.mock.calls[1][0]).toEqual(onSubmit.mock.calls[0][0]);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });
  });

  describe('while saving', () => {
    it('locks the fields, Cancel and Close', async () => {
      let finish!: (result: MutationResult<unknown>) => void;
      const onSubmit = vi.fn(() => new Promise<MutationResult<unknown>>((r) => (finish = r)));
      render(<Harness onSubmit={onSubmit} />);
      await fill('Write report');

      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

      expect(screen.getByRole('button', { name: 'Saving…' })).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByLabelText(/^Title/)).toBeDisabled();
      expect(screen.getByLabelText(/^Due date/)).toBeDisabled();
      expect(screen.getByLabelText('Status')).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();

      finish(ok);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('cannot send the same task twice', async () => {
      const onSubmit = vi.fn(() => new Promise<MutationResult<unknown>>(() => {}));
      render(<Harness onSubmit={onSubmit} />);
      await fill('Write report');

      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));
      await userEvent.click(screen.getByRole('button', { name: 'Saving…' }));

      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });
});

describe('TaskFormDialog: titles must be unique in a workspace', () => {
  const taken = buildTask({ id: 'a', title: 'Write report' });
  const other = buildTask({ id: 'b', title: 'Book flights' });

  it('says so under the title once it is left, and does not save', async () => {
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} existingTasks={[taken, other]} />);

    await userEvent.type(screen.getByLabelText(/^Title/), 'Write report');
    await userEvent.tab();

    expect(
      screen.getByText('Personal already has a task with this title. Use a different title.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Title/)).toHaveAttribute('aria-invalid', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Title/)).toHaveFocus();
  });

  it('ignores capital letters and extra spaces, and names the workspace', async () => {
    render(<Harness onSubmit={vi.fn()} workspaceId="team" existingTasks={[taken]} />);

    await userEvent.type(screen.getByLabelText(/^Title/), '  WRITE   report ');
    await userEvent.tab();

    expect(
      screen.getByText('Team already has a task with this title. Use a different title.'),
    ).toBeInTheDocument();
  });

  it('clears the message as soon as the title is different', async () => {
    render(<Harness onSubmit={vi.fn()} existingTasks={[taken]} />);
    await userEvent.type(screen.getByLabelText(/^Title/), 'Write report');
    await userEvent.tab();

    await userEvent.type(screen.getByLabelText(/^Title/), ' v2');

    expect(screen.queryByText(/already has a task with this title/)).not.toBeInTheDocument();
  });

  it('lets a task keep its own title when it is edited', async () => {
    const onSubmit = vi.fn().mockResolvedValue(ok);
    render(<Harness task={taken} onSubmit={onSubmit} existingTasks={[taken, other]} />);

    await userEvent.click(screen.getByRole('button', { name: 'Update task' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/already has a task with this title/)).not.toBeInTheDocument();
  });

  it('refuses an edit that renames a task to another one’s title', async () => {
    const onSubmit = vi.fn();
    render(<Harness task={other} onSubmit={onSubmit} existingTasks={[taken, other]} />);

    await userEvent.clear(screen.getByLabelText(/^Title/));
    await userEvent.type(screen.getByLabelText(/^Title/), 'write report');
    await userEvent.click(screen.getByRole('button', { name: 'Update task' }));

    expect(screen.getByText(/already has a task with this title/)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not block an old task that already shares a title, when its title is unchanged', async () => {
    const twin = buildTask({ id: 'c', title: 'Write report' });
    const onSubmit = vi.fn().mockResolvedValue(ok);
    render(<Harness task={twin} onSubmit={onSubmit} existingTasks={[taken, twin]} />);

    await userEvent.click(screen.getByRole('button', { name: 'Update task' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it('shows a title the save itself refused under the field, not as a generic alert', async () => {
    const refused: MutationResult<never> = {
      ok: false,
      error: {
        kind: 'validation',
        title: 'Check the highlighted fields',
        message: 'Some details need fixing before this task can be saved.',
        retryable: false,
        fieldErrors: {
          title: 'Personal already has a task with this title. Use a different title.',
        },
      },
    };
    render(<Harness onSubmit={vi.fn().mockResolvedValue(refused)} />);
    await fill('Sneaky duplicate');

    await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

    expect(await screen.findByText(/already has a task with this title/)).toBeInTheDocument();
    expect(screen.queryByText('Check the highlighted fields')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save task' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText(/^Title/)).toHaveFocus());

    await userEvent.type(screen.getByLabelText(/^Title/), ' 2');
    expect(screen.queryByText(/already has a task with this title/)).not.toBeInTheDocument();
  });
});

describe('TaskFormDialog: past dates', () => {
  it('shows the days before today as disabled in the calendar', async () => {
    render(<Harness onSubmit={vi.fn()} />);
    await userEvent.click(screen.getByLabelText(/^Due date/));
    const calendar = await screen.findByRole('dialog', { name: 'Choose due date' });

    expect(
      within(calendar).getByRole('button', { name: 'Friday, December 4, 2026' }),
    ).toBeDisabled();
    expect(
      within(calendar).getByRole('button', { name: 'Saturday, December 5, 2026' }),
    ).toBeEnabled();
  });

  it('does not flag an overdue task whose date was left alone', async () => {
    const overdue = buildTask({ id: 'o', title: 'Old one', dueDate: '2026-11-20' });
    const onSubmit = vi.fn().mockResolvedValue(ok);
    render(<Harness task={overdue} onSubmit={onSubmit} existingTasks={[overdue]} />);

    await userEvent.click(screen.getByRole('button', { name: 'Update task' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Choose today or a later date.')).not.toBeInTheDocument();
  });

  it('refuses a past date for a task whose date was changed (for example after midnight)', async () => {
    const onSubmit = vi.fn();
    const { rerender } = render(<Harness onSubmit={onSubmit} today="2026-12-05" />);
    await userEvent.type(screen.getByLabelText(/^Title/), 'Write report');
    // The page's clock moves on while the form is open: the chosen day is now behind it.
    rerender(<Harness onSubmit={onSubmit} today="2026-12-06" />);

    await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

    expect(screen.getByText('Choose today or a later date.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Due date/)).toHaveFocus();
  });
});
