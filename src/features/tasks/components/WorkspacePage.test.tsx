import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildTask } from '@/test/fixtures';
import { renderWithPlanner } from '@/test/render-with-planner';
import { createTestPlanner } from '@/test/test-planner';
import { WorkspacePage } from './WorkspacePage';

describe('WorkspacePage', () => {
  it('shows the workspace title and description', async () => {
    renderWithPlanner(<WorkspacePage workspaceId="personal" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Personal' })).toBeInTheDocument();
    expect(
      screen.getByText('Private tasks only you can see.', { selector: 'span.hidden' }),
    ).toBeInTheDocument();
    await screen.findByText(/tasks saved here/);
  });

  it('shows the Team members next to the Team title only', async () => {
    const { unmount } = renderWithPlanner(<WorkspacePage workspaceId="team" />);
    expect(screen.getByRole('img', { name: '4 team members' })).toBeInTheDocument();
    await screen.findByText(/tasks saved here/);
    unmount();

    renderWithPlanner(<WorkspacePage workspaceId="personal" />);
    expect(screen.queryByRole('img', { name: '4 team members' })).not.toBeInTheDocument();
    await screen.findByText(/tasks saved here/);
  });

  it('shows loading first, then how many tasks this workspace holds', async () => {
    const planner = createTestPlanner();
    await planner.store.create(buildTask({ id: 'a', workspaceId: 'team' }));
    await planner.store.create(buildTask({ id: 'b', workspaceId: 'team' }));

    renderWithPlanner(<WorkspacePage workspaceId="team" />, planner);

    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(
      await screen.findByText('2 of 5 tasks saved here. The task list is built next.'),
    ).toBeInTheDocument();
  });

  it('shows the failure and a Retry button that loads again', async () => {
    const planner = createTestPlanner();
    planner.failNext(2); // both workspaces fail to load

    renderWithPlanner(<WorkspacePage workspaceId="personal" />, planner);

    expect(await screen.findByText('We couldn’t load your tasks')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText(/0 of 5 tasks saved here/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });
});
