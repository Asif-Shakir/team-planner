import { act, renderHook } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createRoleStore } from '@/data/role-store';
import { browserStorage } from '@/test/test-planner';
import { useRole } from './useRole';

function Probe({ store }: { store: ReturnType<typeof createRoleStore> }) {
  return <p>{useRole(store).role}</p>;
}

describe('useRole', () => {
  it('shows the saved role and changes it, remembering the choice', () => {
    window.localStorage.setItem('team-planner:v1:role', 'member');
    const roleStore = createRoleStore(browserStorage);

    const { result } = renderHook(() => useRole(roleStore));
    expect(result.current.role).toBe('member');

    act(() => result.current.setRole('guest'));

    expect(result.current.role).toBe('guest');
    expect(window.localStorage.getItem('team-planner:v1:role')).toBe('guest');
  });

  it('defaults to Owner when nothing is saved', () => {
    const roleStore = createRoleStore(browserStorage);
    const { result } = renderHook(() => useRole(roleStore));
    expect(result.current.role).toBe('owner');
  });

  it('still switches roles when the browser blocks storage', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    const roleStore = createRoleStore(blocked);
    const { result } = renderHook(() => useRole(roleStore));

    act(() => result.current.setRole('guest'));

    expect(result.current.role).toBe('guest');
  });

  it('updates every component using the same store', () => {
    const roleStore = createRoleStore(browserStorage);
    const first = renderHook(() => useRole(roleStore));
    const second = renderHook(() => useRole(roleStore));

    act(() => first.result.current.setRole('member'));

    expect(second.result.current.role).toBe('member');
  });

  describe('server rendering', () => {
    it('always renders Owner on the server, whatever role is saved in the browser', () => {
      window.localStorage.setItem('team-planner:v1:role', 'guest');

      const html = renderToString(<Probe store={createRoleStore(browserStorage)} />);

      expect(html).toContain('owner');
      expect(html).not.toContain('guest');
    });

    it('hydrates the server HTML without a mismatch, then shows the saved role', async () => {
      window.localStorage.setItem('team-planner:v1:role', 'guest');
      const roleStore = createRoleStore(browserStorage);
      const container = document.createElement('div');
      container.innerHTML = renderToString(<Probe store={roleStore} />);
      document.body.append(container);
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

      let root!: ReturnType<typeof hydrateRoot>;
      await act(async () => {
        root = hydrateRoot(container, <Probe store={roleStore} />);
      });

      expect(consoleError).not.toHaveBeenCalled();
      expect(container.textContent).toBe('guest');

      act(() => root.unmount());
      container.remove();
    });
  });
});
