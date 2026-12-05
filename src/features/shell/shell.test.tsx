import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildTask } from '@/test/fixtures';
import { renderWithPlanner } from '@/test/render-with-planner';
import { createTestPlanner } from '@/test/test-planner';
import { AppHeader } from './AppHeader';
import { AppShell } from './AppShell';
import { MobileNav } from './MobileNav';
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
    planner.failNext();

    renderWithPlanner(<Sidebar />, planner);

    expect(await screen.findByText('0/5')).toBeInTheDocument();
    expect(screen.getAllByText('–/5')).toHaveLength(1);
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

  it('describes the plan limit at the bottom, where the profile used to be', () => {
    renderWithPlanner(<Sidebar />);
    expect(screen.getByText('Free plan')).toBeInTheDocument();
    expect(screen.getByText('Up to 5 tasks in each workspace.')).toBeInTheDocument();
    const aside = screen.getByRole('complementary');
    expect(aside.lastElementChild).toHaveTextContent('Free plan');
  });

  it('no longer shows who is signed in (that lives in the header)', () => {
    renderWithPlanner(<Sidebar />);
    expect(screen.queryByText('Sam Rivera')).not.toBeInTheDocument();
    expect(screen.queryByText('sam@example.com')).not.toBeInTheDocument();
  });

  it('has no control that does nothing: the only button is Upgrade plan', () => {
    renderWithPlanner(<Sidebar />);
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Upgrade plan',
    ]);
  });
});

describe('AppHeader', () => {
  it('names the app', () => {
    renderWithPlanner(<AppHeader />);
    expect(screen.getByRole('banner')).toHaveTextContent('Team Planner');
  });

  it('shows who is signed in, with name and email', () => {
    renderWithPlanner(<AppHeader />);
    const header = screen.getByRole('banner');
    expect(within(header).getByText('Sam Rivera')).toBeInTheDocument();
    expect(within(header).getByText('sam@example.com')).toBeInTheDocument();
  });

  describe('theme toggle', () => {
    it('starts light and offers dark', () => {
      renderWithPlanner(<AppHeader />);
      expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeInTheDocument();
    });

    it('switches the page to dark and back, and says what the next press does', async () => {
      renderWithPlanner(<AppHeader />);

      await userEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
      expect(document.documentElement.dataset.theme).toBe('dark');

      await userEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }));
      expect(document.documentElement.dataset.theme).toBe('light');
      expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeInTheDocument();
    });

    it('plays the icon swap only after the theme has been changed', async () => {
      renderWithPlanner(<AppHeader />);
      const toggle = screen.getByRole('button', { name: 'Switch to dark mode' });
      expect(toggle.querySelector('svg')).not.toHaveClass('animate-icon-swap');

      await userEvent.click(toggle);

      const after = screen.getByRole('button', { name: 'Switch to light mode' });
      expect(after.querySelector('svg')).toHaveClass('animate-icon-swap');
    });

    it('remembers the choice for the next visit', async () => {
      const first = renderWithPlanner(<AppHeader />);
      await userEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
      first.unmount();

      renderWithPlanner(<AppHeader />);
      expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
    });
  });
});

describe('MobileNav', () => {
  it('is a switch between the two workspaces, each its own link', () => {
    navigation.pathname = '/team';
    renderWithPlanner(<MobileNav />);

    const nav = screen.getByRole('navigation', { name: 'Workspaces' });

    expect(within(nav).getByRole('link', { name: 'Team' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Personal' })).not.toHaveAttribute('aria-current');
    expect(within(nav).getByRole('link', { name: 'Personal' })).toHaveAttribute(
      'href',
      '/personal',
    );
  });

  it('shows the plan and its limit, so phones can reach Upgrade too', () => {
    renderWithPlanner(<MobileNav />);
    expect(screen.getByText('Free plan')).toBeInTheDocument();
    expect(screen.getByText('Up to 5 tasks in each workspace.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upgrade plan' })).toBeInTheDocument();
  });

  it.each([
    ['/personal', 'Personal', 1],
    ['/team', 'Team', 2],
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
      renderWithPlanner(<MobileNav />, planner);

      await userEvent.click(screen.getByRole('button', { name: 'Upgrade plan' }));

      const dialog = await screen.findByRole('dialog', { name: 'Upgrade your plan' });
      await waitFor(() =>
        expect(dialog).toHaveTextContent(`Your ${name} workspace has ${count} of 5 tasks`),
      );
    },
  );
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
