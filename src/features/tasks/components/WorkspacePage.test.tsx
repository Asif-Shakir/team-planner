import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Role } from '@/domain/permissions';
import type { WorkspaceId } from '@/domain/workspace';
import { createGate } from '@/test/async-helpers';
import { buildTask } from '@/test/fixtures';
import { renderWithPlanner } from '@/test/render-with-planner';
import { pickDate } from '@/test/pick-date';
import { createTestPlanner, validInput } from '@/test/test-planner';
import { WorkspacePage } from './WorkspacePage';

// Only the date is fixed, so timers and promises behave normally.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 5, 12));
});
afterEach(() => {
  vi.useRealTimers();
});

interface SetupOptions {
  workspace?: WorkspaceId;
  /** Titles to save first, in order. A string makes a To do task; an object overrides fields. */
  tasks?: Array<string | { title: string; status?: 'todo' | 'doing' | 'done'; dueDate?: string }>;
  role?: Role;
  gate?: ReturnType<typeof createGate>;
}

/** Renders a workspace with tasks already saved, and waits until they are shown. */
async function setup({ workspace = 'personal', tasks = [], role, gate }: SetupOptions = {}) {
  const planner = createTestPlanner({ wait: gate?.wait });
  for (const [index, item] of tasks.entries()) {
    const fields = typeof item === 'string' ? { title: item } : item;
    await planner.store.create(
      buildTask({ id: `seed-${index}`, workspaceId: workspace, ...fields }),
    );
  }
  if (role) planner.roleStore.setRole(role);

  const view = renderWithPlanner(<WorkspacePage workspaceId={workspace} />, planner);
  await waitFor(() => expect(screen.queryByText('Loading tasks…')).not.toBeInTheDocument());
  return { ...view, planner };
}

const row = (title: string) => screen.getByText(title).closest('li') as HTMLElement;
const rows = () => screen.queryAllByRole('listitem');
/** Phones and desktops each have an Add task button; both do the same thing. */
const addTask = () => userEvent.click(screen.getAllByRole('button', { name: 'Add task' })[0]);

async function fillForm(title: string, dueDate = '2026-12-10') {
  const dialog = screen.getByRole('dialog', { name: /task$/ });
  await userEvent.type(within(dialog).getByLabelText(/^Title/), title);
  await pickDate(dueDate, dialog);
  return dialog;
}

describe('WorkspacePage', () => {
  describe('header and loading', () => {
    it('shows the workspace title and description', async () => {
      await setup();

      expect(screen.getByRole('heading', { level: 1, name: 'Personal' })).toBeInTheDocument();
      expect(
        screen.getByText('Private tasks only you can see.', { selector: 'span.hidden' }),
      ).toBeInTheDocument();
    });

    it('shows the Team members next to the Team title only', async () => {
      const { unmount } = await setup({ workspace: 'team' });
      expect(screen.getByRole('img', { name: '4 team members' })).toBeInTheDocument();
      unmount();

      await setup({ workspace: 'personal' });
      expect(screen.queryByRole('img', { name: '4 team members' })).not.toBeInTheDocument();
    });

    it('shows a skeleton while the tasks load, then the tasks', async () => {
      const gate = createGate();
      gate.hold();
      const planner = createTestPlanner({ wait: gate.wait });
      await planner.store.create(buildTask({ id: 'a', title: 'Write report' }));

      renderWithPlanner(<WorkspacePage workspaceId="personal" />, planner);

      expect(screen.getByText('Loading tasks…')).toBeInTheDocument();
      expect(screen.queryByText('Write report')).not.toBeInTheDocument();

      gate.release();
      expect(await screen.findByText('Write report')).toBeInTheDocument();
      expect(screen.queryByText('Loading tasks…')).not.toBeInTheDocument();
    });

    it('shows the failure and a Retry button that loads again', async () => {
      const planner = createTestPlanner();
      planner.failNext(2); // both workspaces fail to load
      renderWithPlanner(<WorkspacePage workspaceId="personal" />, planner);

      expect(await screen.findByText('We couldn’t load your tasks')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

      expect(await screen.findByText('No tasks yet')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    });
  });

  describe('the list', () => {
    it('shows every task with its status and due date, and the counts', async () => {
      await setup({
        tasks: [
          { title: 'Prepare notes', status: 'doing', dueDate: '2026-12-07' },
          { title: 'Book dentist', status: 'todo', dueDate: '2026-12-05' },
          { title: 'Pay bill', status: 'done', dueDate: '2026-12-02' },
        ],
      });

      expect(rows()).toHaveLength(3);
      expect(within(row('Prepare notes')).getByText('Doing')).toBeInTheDocument();
      expect(within(row('Prepare notes')).getByText('Dec 7')).toBeInTheDocument();
      expect(within(row('Book dentist')).getByText('Today')).toBeInTheDocument();
      expect(within(row('Pay bill')).getByText('Dec 2')).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'All 3' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Done 1' })).toBeInTheDocument();
      expect(screen.getByRole('group', { name: '3 of 5 tasks used' })).toBeInTheDocument();
    });

    it('marks an unfinished task past its date as overdue', async () => {
      await setup({ tasks: [{ title: 'Late one', status: 'doing', dueDate: '2026-12-03' }] });
      expect(within(row('Late one')).getByText('Dec 3 · Overdue')).toBeInTheDocument();
    });

    it('filters by status and can show everything again', async () => {
      await setup({
        tasks: [{ title: 'A', status: 'todo' }, { title: 'B', status: 'done' }, 'C'],
      });

      await userEvent.click(screen.getByRole('tab', { name: 'Done 1' }));
      expect(rows().map((item) => item.textContent)).toEqual([expect.stringContaining('B')]);

      await userEvent.click(screen.getByRole('tab', { name: 'To do 2' }));
      expect(rows()).toHaveLength(2);

      await userEvent.click(screen.getByRole('tab', { name: 'All 3' }));
      expect(rows()).toHaveLength(3);
    });

    it('says so when no task has the chosen status, and offers all tasks', async () => {
      await setup({ tasks: ['A'] });

      await userEvent.click(screen.getByRole('tab', { name: 'Doing 0' }));
      expect(screen.getByText('No Doing tasks')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Show all tasks' }));
      expect(screen.getByText('A')).toBeInTheDocument();
    });

    it('invites the first task when the workspace is empty', async () => {
      await setup();

      expect(screen.getByText('No tasks yet')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Add your first task' }));
      expect(screen.getByRole('dialog', { name: 'New task' })).toBeInTheDocument();
    });
  });

  describe('Personal (always full access)', () => {
    it('adds a task, shows it, confirms with a toast and saves it', async () => {
      const { planner } = await setup();

      await addTask();
      const dialog = await fillForm('Write report');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save task' }));

      expect(await screen.findByText('Write report')).toBeInTheDocument();
      expect(screen.queryByRole('dialog', { name: 'New task' })).not.toBeInTheDocument();
      expect(screen.getByText('Task created')).toBeInTheDocument();
      expect(screen.getByText('“Write report” was added to Personal.')).toBeInTheDocument();
      expect(screen.getByRole('group', { name: '1 of 5 tasks used' })).toBeInTheDocument();
      expect(await planner.store.list('personal')).toHaveLength(1);
    });

    it('shows what is wrong and saves nothing when the form is empty', async () => {
      const { planner } = await setup();
      await addTask();

      await userEvent.click(screen.getByRole('button', { name: 'Save task' }));

      expect(screen.getByText('Enter a task title.')).toBeInTheDocument();
      expect(await planner.store.list('personal')).toHaveLength(0);
    });

    it('keeps the form open with the typed values when saving fails, then Try again works', async () => {
      const { planner } = await setup();
      await addTask();
      const dialog = await fillForm('Write report');
      planner.failNext();

      await userEvent.click(within(dialog).getByRole('button', { name: 'Save task' }));

      expect(await within(dialog).findByRole('alert')).toHaveTextContent('Couldn’t save this task');
      expect(within(dialog).getByLabelText(/^Title/)).toHaveValue('Write report');
      expect(await planner.store.list('personal')).toHaveLength(0);

      await userEvent.click(within(dialog).getByRole('button', { name: 'Try again' }));

      expect(await screen.findByText('Write report')).toBeInTheDocument();
      expect(await planner.store.list('personal')).toHaveLength(1);
    });

    it('edits a task', async () => {
      const { planner } = await setup({ tasks: ['Old title'] });

      await userEvent.click(screen.getByRole('button', { name: 'Edit “Old title”' }));
      const dialog = screen.getByRole('dialog', { name: 'Edit task' });
      const title = within(dialog).getByLabelText(/^Title/);
      await userEvent.clear(title);
      await userEvent.type(title, 'New title');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Update task' }));

      expect(await screen.findByText('New title')).toBeInTheDocument();
      expect(screen.queryByText('Old title')).not.toBeInTheDocument();
      expect(screen.getByText('Task updated')).toBeInTheDocument();
      expect((await planner.store.list('personal'))[0].title).toBe('New title');
    });

    it('completes a task and takes it back', async () => {
      const { planner } = await setup({ tasks: ['Write report'] });

      await userEvent.click(screen.getByRole('button', { name: 'Mark “Write report” as done' }));

      await waitFor(() =>
        expect(within(row('Write report')).getByText('Done')).toBeInTheDocument(),
      );
      expect((await planner.store.list('personal'))[0].status).toBe('done');

      await userEvent.click(
        screen.getByRole('button', { name: 'Mark “Write report” as not done' }),
      );

      await waitFor(() =>
        expect(within(row('Write report')).getByText('To do')).toBeInTheDocument(),
      );
    });

    it('reports a failed completion in a toast and Retry finishes it', async () => {
      const { planner } = await setup({ tasks: ['Write report'] });
      planner.failNext();

      await userEvent.click(screen.getByRole('button', { name: 'Mark “Write report” as done' }));

      expect(await screen.findByText('Couldn’t update task')).toBeInTheDocument();
      expect(screen.getByText(/“Write report” is still To do/)).toBeInTheDocument();
      expect(within(row('Write report')).getByText('To do')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

      await waitFor(() =>
        expect(within(row('Write report')).getByText('Done')).toBeInTheDocument(),
      );
      expect(screen.queryByText('Couldn’t update task')).not.toBeInTheDocument();
    });

    it('asks before deleting, then removes the task', async () => {
      const { planner } = await setup({ tasks: ['Write report', 'Keep me'] });

      await userEvent.click(screen.getByRole('button', { name: 'Delete “Write report”' }));
      const dialog = screen.getByRole('alertdialog', { name: 'Delete this task?' });
      expect(dialog).toHaveTextContent('“Write report” will be permanently deleted.');
      expect(dialog).not.toHaveTextContent('Team workspace');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Delete task' }));

      await waitFor(() => expect(screen.queryByText('Write report')).not.toBeInTheDocument());
      expect(screen.getByText('Keep me')).toBeInTheDocument();
      expect(screen.getByText('Task deleted')).toBeInTheDocument();
      expect(await planner.store.list('personal')).toHaveLength(1);
    });

    it('does nothing when the delete is cancelled', async () => {
      const { planner } = await setup({ tasks: ['Write report'] });

      await userEvent.click(screen.getByRole('button', { name: 'Delete “Write report”' }));
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(screen.getByText('Write report')).toBeInTheDocument();
      expect(await planner.store.list('personal')).toHaveLength(1);
    });

    it('keeps the task and offers Try again in the same dialog when delete fails', async () => {
      const { planner } = await setup({ tasks: ['Write report'] });
      await userEvent.click(screen.getByRole('button', { name: 'Delete “Write report”' }));
      planner.failNext();

      await userEvent.click(screen.getByRole('button', { name: 'Delete task' }));

      const dialog = screen.getByRole('alertdialog');
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(
        'Couldn’t delete this task',
      );
      expect(screen.getByText('Write report')).toBeInTheDocument();

      await userEvent.click(within(dialog).getByRole('button', { name: 'Try again' }));

      await waitFor(() => expect(screen.queryByText('Write report')).not.toBeInTheDocument());
      expect(await planner.store.list('personal')).toHaveLength(0);
    });

    it('has no role selector and ignores a stored Guest role', async () => {
      await setup({ tasks: ['Write report'], role: 'guest' });

      expect(screen.queryByRole('radiogroup', { name: 'Viewing as role' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Delete “Write report”' })).toBeInTheDocument();
      expect(screen.queryByText('View only')).not.toBeInTheDocument();
    });

    it('shows only Personal tasks', async () => {
      const planner = createTestPlanner();
      await planner.store.create(buildTask({ id: 'p', title: 'Mine', workspaceId: 'personal' }));
      await planner.store.create(buildTask({ id: 't', title: 'Theirs', workspaceId: 'team' }));

      renderWithPlanner(<WorkspacePage workspaceId="personal" />, planner);

      expect(await screen.findByText('Mine')).toBeInTheDocument();
      expect(screen.queryByText('Theirs')).not.toBeInTheDocument();
    });
  });

  describe('the 5 task limit', () => {
    const five = ['One', 'Two', 'Three', 'Four', 'Five'];

    it('opens the Upgrade dialog instead of the form for the sixth task', async () => {
      const { planner } = await setup({ tasks: five });
      expect(screen.getByText('Limit reached')).toBeInTheDocument();

      await addTask();

      const dialog = screen.getByRole('dialog', { name: 'You’ve reached your free plan limit' });
      expect(dialog).toHaveTextContent('Your workspace currently has 5 of 5 tasks.');
      expect(screen.queryByRole('dialog', { name: 'New task' })).not.toBeInTheDocument();

      await userEvent.click(within(dialog).getByRole('button', { name: 'Not now' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(await planner.store.list('personal')).toHaveLength(5);
    });

    it('opens the Upgrade dialog from the meter too, and explains there is no billing', async () => {
      await setup({ tasks: five });

      await userEvent.click(screen.getByRole('button', { name: 'Upgrade' }));
      await userEvent.click(screen.getByRole('button', { name: 'Upgrade plan' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByText('Upgrades aren’t available yet')).toBeInTheDocument();
    });

    it('allows the fifth task and then marks the workspace full', async () => {
      await setup({ tasks: five.slice(0, 4) });
      expect(screen.queryByText('Limit reached')).not.toBeInTheDocument();

      await addTask();
      const dialog = await fillForm('Five');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save task' }));

      expect(await screen.findByText('Limit reached')).toBeInTheDocument();
      expect(rows()).toHaveLength(5);
    });

    it('frees a slot when a task is deleted', async () => {
      await setup({ tasks: five });

      await userEvent.click(screen.getByRole('button', { name: 'Delete “One”' }));
      await userEvent.click(screen.getByRole('button', { name: 'Delete task' }));

      await waitFor(() => expect(screen.queryByText('Limit reached')).not.toBeInTheDocument());
      await addTask();
      expect(screen.getByRole('dialog', { name: 'New task' })).toBeInTheDocument();
    });
  });

  describe('Team roles', () => {
    it('lets an owner do everything', async () => {
      await setup({ workspace: 'team', tasks: ['Write report'], role: 'owner' });

      expect(screen.getByRole('radiogroup', { name: 'Viewing as role' })).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'Add task' }).length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: 'Edit “Write report”' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Delete “Write report”' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Mark “Write report” as done' })).toBeEnabled();
    });

    it('asks for the Team wording when an owner deletes', async () => {
      await setup({ workspace: 'team', tasks: ['Write report'] });

      await userEvent.click(screen.getByRole('button', { name: 'Delete “Write report”' }));

      expect(screen.getByRole('alertdialog')).toHaveTextContent(
        '“Write report” will be permanently deleted from the Team workspace for everyone.',
      );
    });

    it('lets a member add, edit and complete but never delete', async () => {
      await setup({ workspace: 'team', tasks: ['Write report'], role: 'member' });

      expect(screen.getAllByRole('button', { name: 'Add task' }).length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: 'Edit “Write report”' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Mark “Write report” as done' })).toBeEnabled();
      expect(screen.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Mark “Write report” as done' }));
      await waitFor(() =>
        expect(within(row('Write report')).getByText('Done')).toBeInTheDocument(),
      );
    });

    it('lets a guest only look', async () => {
      await setup({ workspace: 'team', tasks: ['Write report'], role: 'guest' });

      expect(screen.getByText('View only')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Add task' })).not.toBeInTheDocument();
      expect(within(row('Write report')).queryByRole('button')).not.toBeInTheDocument();
      expect(screen.getByText('Write report')).toBeInTheDocument();
    });

    it('tells a guest why an empty workspace is empty, without an Add button', async () => {
      await setup({ workspace: 'team', role: 'guest' });

      expect(screen.getByText('No team tasks yet')).toBeInTheDocument();
      expect(screen.getByText(/You have view-only access/)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Add/ })).not.toBeInTheDocument();
    });

    it('changes what is shown as soon as another role is chosen, and remembers it', async () => {
      const { planner } = await setup({ workspace: 'team', tasks: ['Write report'] });
      expect(screen.getByRole('button', { name: 'Delete “Write report”' })).toBeInTheDocument();

      await userEvent.click(screen.getByRole('radio', { name: 'Member' }));
      expect(screen.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('radio', { name: 'Guest' }));
      expect(screen.getByText('View only')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^Edit/ })).not.toBeInTheDocument();
      expect(planner.roleStore.getRole()).toBe('guest');

      await userEvent.click(screen.getByRole('radio', { name: 'Owner' }));
      expect(screen.getByRole('button', { name: 'Delete “Write report”' })).toBeInTheDocument();
    });

    it('shows only Team tasks', async () => {
      const planner = createTestPlanner();
      await planner.store.create(buildTask({ id: 'p', title: 'Mine', workspaceId: 'personal' }));
      await planner.store.create(buildTask({ id: 't', title: 'Theirs', workspaceId: 'team' }));

      renderWithPlanner(<WorkspacePage workspaceId="team" />, planner);

      expect(await screen.findByText('Theirs')).toBeInTheDocument();
      expect(screen.queryByText('Mine')).not.toBeInTheDocument();
    });
  });

  describe('on a phone (the More menu)', () => {
    it('completes a task from the action sheet', async () => {
      await setup({ tasks: ['Write report'] });

      await userEvent.click(
        screen.getByRole('button', { name: 'More actions for “Write report”' }),
      );
      const sheet = screen.getByRole('dialog', { name: 'Write report' });
      await userEvent.click(within(sheet).getByRole('button', { name: 'Mark as done' }));

      await waitFor(() =>
        expect(within(row('Write report')).getByText('Done')).toBeInTheDocument(),
      );
      expect(screen.queryByRole('dialog', { name: 'Write report' })).not.toBeInTheDocument();
    });

    it('edits a task from the action sheet', async () => {
      await setup({ tasks: ['Write report'] });

      await userEvent.click(
        screen.getByRole('button', { name: 'More actions for “Write report”' }),
      );
      await userEvent.click(screen.getByRole('button', { name: 'Edit task' }));

      expect(screen.getByRole('dialog', { name: 'Edit task' })).toBeInTheDocument();
      expect(screen.getByLabelText(/^Title/)).toHaveValue('Write report');
    });

    it('deletes a task from the action sheet, after confirming', async () => {
      await setup({ tasks: ['Write report'] });

      await userEvent.click(
        screen.getByRole('button', { name: 'More actions for “Write report”' }),
      );
      await userEvent.click(screen.getByRole('button', { name: 'Delete task' }));
      await userEvent.click(screen.getByRole('button', { name: 'Delete task' }));

      await waitFor(() => expect(screen.queryByText('Write report')).not.toBeInTheDocument());
    });

    it('tells a member that only owners can delete', async () => {
      await setup({ workspace: 'team', tasks: ['Write report'], role: 'member' });

      await userEvent.click(
        screen.getByRole('button', { name: 'More actions for “Write report”' }),
      );

      expect(screen.queryByRole('button', { name: 'Delete task' })).not.toBeInTheDocument();
      expect(screen.getByText('Only owners can delete tasks.')).toBeInTheDocument();
    });

    it('has no More button for a guest', async () => {
      await setup({ workspace: 'team', tasks: ['Write report'], role: 'guest' });
      expect(screen.queryByRole('button', { name: /More actions/ })).not.toBeInTheDocument();
    });
  });

  describe('while a request is running', () => {
    it('shows Saving… on that task only, then settles', async () => {
      const gate = createGate();
      await setup({ tasks: ['First', 'Second'], gate });
      gate.hold();

      await userEvent.click(screen.getByRole('button', { name: 'Mark “First” as done' }));

      expect(within(row('First')).getByRole('status')).toHaveTextContent('Saving…');
      expect(within(row('Second')).queryByRole('status')).not.toBeInTheDocument();
      expect(within(row('Second')).getByRole('button', { name: /^Mark/ })).toBeEnabled();

      gate.release();
      await waitFor(() =>
        expect(within(row('First')).queryByRole('status')).not.toBeInTheDocument(),
      );
      expect(within(row('First')).getByText('Done')).toBeInTheDocument();
    });

    it('shows Deleting… on the row and in the dialog', async () => {
      const gate = createGate();
      await setup({ tasks: ['First'], gate });
      await userEvent.click(screen.getByRole('button', { name: 'Delete “First”' }));
      gate.hold();

      await userEvent.click(screen.getByRole('button', { name: 'Delete task' }));

      expect(within(row('First')).getByRole('status')).toHaveTextContent('Deleting…');
      expect(screen.getByRole('button', { name: 'Deleting…' })).toHaveAttribute(
        'aria-busy',
        'true',
      );

      gate.release();
      await waitFor(() => expect(screen.queryByText('First')).not.toBeInTheDocument());
    });
  });

  describe('keyboard and focus', () => {
    const list = () => screen.getByRole('region', { name: 'Tasks' });

    it('opens the form with focus in Title and returns focus to Add task when it closes', async () => {
      await setup({ tasks: ['One'] });
      const add = screen.getAllByRole('button', { name: 'Add task' })[0];

      add.focus();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByLabelText(/^Title/)).toHaveFocus();

      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(add).toHaveFocus();
    });

    it('returns focus to the Edit button after a task is edited', async () => {
      await setup({ tasks: ['One'] });
      screen.getByRole('button', { name: 'Edit “One”' }).focus();

      await userEvent.keyboard('{Enter}');
      await userEvent.click(screen.getByRole('button', { name: 'Update task' }));

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      // The row's buttons were replaced while it saved, so this is the new Edit button.
      await waitFor(() => expect(screen.getByRole('button', { name: 'Edit “One”' })).toHaveFocus());
    });

    it('moves focus to the list when the task that had it is deleted', async () => {
      await setup({ tasks: ['Only'] });
      screen.getByRole('button', { name: 'Delete “Only”' }).focus();

      await userEvent.keyboard('{Enter}');
      await userEvent.click(screen.getByRole('button', { name: 'Delete task' }));

      await waitFor(() => expect(screen.queryByText('Only')).not.toBeInTheDocument());
      await waitFor(() => expect(list()).toHaveFocus());
    });

    it('moves focus to the list when "Add your first task" is replaced by the list', async () => {
      await setup();

      await userEvent.click(screen.getByRole('button', { name: 'Add your first task' }));
      const dialog = await fillForm('First task');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save task' }));

      await screen.findByText('First task');
      await waitFor(() => expect(list()).toHaveFocus());
    });

    it('keeps focus on the toggle while a task is saving', async () => {
      const gate = createGate();
      await setup({ tasks: ['One'], gate });
      const toggle = screen.getByRole('button', { name: 'Mark “One” as done' });
      toggle.focus();
      gate.hold();

      await userEvent.keyboard('{Enter}');

      expect(within(row('One')).getByRole('status')).toHaveTextContent('Saving…');
      expect(toggle).toHaveFocus();

      gate.release();
      await waitFor(() => expect(within(row('One')).getByText('Done')).toBeInTheDocument());
      expect(toggle).toHaveFocus();
    });

    it('reaches every control of a row with Tab, in reading order', async () => {
      await setup({ tasks: ['One'] });

      await userEvent.tab(); // the first control on the page is the Add task button
      const order: Array<string | null> = [];
      for (let step = 0; step < 12; step++) {
        const name = document.activeElement?.getAttribute('aria-label');
        if (name?.includes('“One”')) order.push(name);
        await userEvent.tab();
      }

      expect(order.slice(0, 4)).toEqual([
        'Mark “One” as done',
        'Edit “One”',
        'Delete “One”',
        'More actions for “One”',
      ]);
    });
  });

  describe('long titles', () => {
    const longTitle = 'x'.repeat(80);

    it('shows an 80 character title without spaces on the row and in the delete question', async () => {
      await setup({ tasks: [longTitle] });

      expect(screen.getByText(longTitle)).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: `Delete “${longTitle}”` }));
      expect(screen.getByRole('alertdialog')).toHaveTextContent(`“${longTitle}”`);
    });
  });

  it('keeps tasks after the page is opened again', async () => {
    const first = await setup();
    await addTask();
    const dialog = await fillForm('Write report', validInput.dueDate);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save task' }));
    await screen.findByText('Write report');
    first.unmount();

    // A fresh render reads what was saved, as a refresh would.
    renderWithPlanner(<WorkspacePage workspaceId="personal" />);

    expect(await screen.findByText('Write report')).toBeInTheDocument();
  });
  describe('choices that survive leaving the page', () => {
    const tab = (name: RegExp) => screen.getByRole('tab', { name });

    it('keeps the status filter and the role of each workspace after visiting the other', async () => {
      const team = await setup({ workspace: 'team', tasks: ['Ship it', 'Plan it'] });
      await userEvent.click(tab(/^Doing/));
      await userEvent.click(screen.getByRole('radio', { name: 'Guest' }));
      team.unmount();

      // Personal has its own filter, still on All.
      const personal = renderWithPlanner(<WorkspacePage workspaceId="personal" />, team.planner);
      await screen.findByRole('heading', { level: 1, name: 'Personal' });
      expect(tab(/^All/)).toHaveAttribute('aria-selected', 'true');
      await userEvent.click(tab(/^Done/));
      personal.unmount();

      // Back in Team, both choices are as they were left.
      renderWithPlanner(<WorkspacePage workspaceId="team" />, team.planner);
      await screen.findByRole('radiogroup', { name: 'Viewing as role' });
      expect(tab(/^Doing/)).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByRole('radio', { name: 'Guest' })).toBeChecked();
    });

    it('also keeps the status filter after a refresh', async () => {
      const first = await setup({ tasks: ['Write report'] });
      await userEvent.click(tab(/^Done/));
      first.unmount();

      // A new planner over the same browser storage is what a refresh gives.
      renderWithPlanner(<WorkspacePage workspaceId="personal" />);
      await screen.findByRole('tab', { name: /^Done/ });
      expect(tab(/^Done/)).toHaveAttribute('aria-selected', 'true');
    });
  });
});
