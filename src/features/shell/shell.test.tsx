import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildTask } from '@/test/fixtures';
import { renderWithPlanner } from '@/test/render-with-planner';
import { createTestPlanner } from '@/test/test-planner';
import { AppShell } from './AppShell';
import { MobileHeader } from './MobileHeader';
import { Sidebar } from './Sidebar';

const navigation = vi.hoisted(() => ({ pathname: '/personal' }));
vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname }));

beforeEach(() => {
  navigation.pathname = '/personal';
});

describe('Sidebar', () => {
  it('links to both workspaces', () => {
    renderWithPlanner(<Sidebar />);

    const nav = screen.getByRole('navigation', { name: 'Workspaces' });

    expect(within(nav).getByRole('link', { name: /Personal/ })).toHaveAttribute(
      'href',
      '/personal',
    );
    expect(within(nav).getByRole('link', { name: /Team/ })).toHaveAttribute('href', '/team');
  });

  it.each([
    ['/personal', 'Personal', 'Team'],
    ['/team', 'Team', 'Personal'],
  ])('marks %s as the current page', (pathname, current, other) => {
    navigation.pathname = pathname;
    renderWithPlanner(<Sidebar />);

    expect(screen.getByRole('link', { name: new RegExp(current) })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: new RegExp(other) })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('shows a dash, never a wrong 0, until the tasks have loaded', async () => {
    renderWithPlanner(<Sidebar />);

    expect(screen.getAllByText('–/5')).toHaveLength(2);
    expect(await screen.findAllByText('0/5')).toHaveLength(2);
  });

  it('shows how many tasks each workspace holds, counted separately', async () => {
    const planner = createTestPlanner();
    await planner.store.create(buildTask({ id: 'p1', workspaceId: 'personal' }));
    for (const id of ['t1', 't2', 't3']) {
      await planner.store.create(buildTask({ id, title: `Team ${id}`, workspaceId: 'team' }));
    }

    renderWithPlanner(<Sidebar />, planner);

    expect(await screen.findByText('1/5')).toBeInTheDocument();
    expect(await screen.findByText('3/5')).toBeInTheDocument();
  });

  it('shows a dash for a workspace that failed to load, and the other still counts', async () => {
    const planner = createTestPlanner();
    await planner.store.create(buildTask({ id: 'p1', workspaceId: 'personal' }));
    planner.failNext(); // the first request, Personal's, fails

    renderWithPlanner(<Sidebar />, planner);

    expect(await screen.findByText('0/5')).toBeInTheDocument(); // Team
    expect(screen.getAllByText('–/5')).toHaveLength(1); // Personal
  });

  it.each([
    ['/personal', 'Personal', 1],
    ['/team', 'Team', 3],
  ])(
    'opens the Upgrade dialog for the workspace being viewed (%s)',
    async (pathname, name, count) => {
      navigation.pathname = pathname;
      const planner = createTestPlanner();
      for (let index = 0; index < count; index++) {
        await planner.store.create(
          buildTask({
            id: `${name}-${index}`,
            title: `${name} task ${index}`,
            workspaceId: name === 'Team' ? 'team' : 'personal',
          }),
        );
      }
      renderWithPlanner(<Sidebar />, planner);
      await screen.findByText(`${count}/5`);

      await userEvent.click(screen.getByRole('button', { name: 'Upgrade plan' }));

      const dialog = await screen.findByRole('dialog', { name: 'Upgrade your plan' });
      expect(dialog).toHaveTextContent(`Your ${name} workspace has ${count} of 5 tasks`);
      await userEvent.click(within(dialog).getByRole('button', { name: 'Not now' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    },
  );

  it('describes the plan limit and who is signed in', () => {
    renderWithPlanner(<Sidebar />);
    expect(screen.getByText('Free plan')).toBeInTheDocument();
    expect(screen.getByText('Up to 5 tasks in each workspace.')).toBeInTheDocument();
    expect(screen.getByText('Sam Rivera')).toBeInTheDocument();
  });

  it('has no control that does nothing: the profile is not a button', () => {
    renderWithPlanner(<Sidebar />);
    // The only button is Upgrade plan, which opens the Upgrade dialog.
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Upgrade plan',
    ]);
  });
});

describe('MobileHeader', () => {
  it('is a switch between the two workspaces, each its own link', () => {
    navigation.pathname = '/team';
    renderWithPlanner(<MobileHeader />);

    const nav = screen.getByRole('navigation', { name: 'Workspaces' });

    expect(within(nav).getByRole('link', { name: 'Team' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Personal' })).not.toHaveAttribute('aria-current');
    expect(within(nav).getByRole('link', { name: 'Personal' })).toHaveAttribute(
      'href',
      '/personal',
    );
  });

  it('names the app', () => {
    renderWithPlanner(<MobileHeader />);
    expect(screen.getByText('Team Planner')).toBeInTheDocument();
  });
});

describe('AppShell', () => {
  it('wraps the page in a main area and offers a way to skip the navigation', () => {
    renderWithPlanner(
      <AppShell>
        <h1>Personal</h1>
      </AppShell>,
    );

    const main = screen.getByRole('main');

    expect(main).toHaveAttribute('id', 'main');
    expect(within(main).getByRole('heading', { name: 'Personal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
  });

  it('puts the skip link before everything else, so it is the first Tab stop', () => {
    renderWithPlanner(<AppShell>content</AppShell>);
    const [first] = screen.getAllByRole('link');
    expect(first).toHaveAccessibleName('Skip to content');
  });
});
