import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createTestPlanner, validInput } from '@/test/test-planner';
import { inAct } from '@/test/async-helpers';
import { useWorkspaceTasks } from './hooks/useWorkspaceTasks';
import { TaskPlannerProvider, useTaskPlanner } from './TaskPlannerProvider';

/** Renders both workspaces' views plus the role selector state, inside a real provider. */
async function setup(options: { role?: 'owner' | 'member' | 'guest'; teamTasks?: number } = {}) {
  const planner = createTestPlanner();
  if (options.role) planner.roleStore.setRole(options.role);
  for (let i = 1; i <= (options.teamTasks ?? 0); i++) {
    await planner.service.create(
      { workspaceId: 'team', role: 'owner' },
      { ...validInput, title: `Task ${i}` },
    );
  }

  const wrapper = ({ children }: { children: ReactNode }) => (
    <TaskPlannerProvider
      dependencies={{
        service: planner.service,
        roleStore: planner.roleStore,
        filterStores: planner.filterStores,
      }}
    >
      {children}
    </TaskPlannerProvider>
  );
  const view = renderHook(
    () => ({
      planner: useTaskPlanner(),
      personal: useWorkspaceTasks('personal'),
      team: useWorkspaceTasks('team'),
    }),
    { wrapper },
  );
  await waitFor(() => {
    expect(view.result.current.personal.status).toBe('ready');
    expect(view.result.current.team.status).toBe('ready');
  });
  return { ...planner, ...view };
}

describe('TaskPlannerProvider and useWorkspaceTasks', () => {
  it('throws a clear error when used outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useTaskPlanner())).toThrow(
      'useTaskPlanner must be used inside <TaskPlannerProvider>',
    );
  });

  describe('roles', () => {
    it('gives the selected role full access in Team as Owner', async () => {
      const { result } = await setup({ role: 'owner' });
      expect(result.current.team.role).toBe('owner');
      expect(result.current.team.permissions).toMatchObject({
        create: true,
        edit: true,
        complete: true,
        delete: true,
      });
    });

    it('stops a Member deleting in Team', async () => {
      const { result } = await setup({ role: 'member' });
      expect(result.current.team.permissions).toMatchObject({
        create: true,
        edit: true,
        complete: true,
        delete: false,
      });
    });

    it('lets a Guest only view in Team', async () => {
      const { result } = await setup({ role: 'guest' });
      expect(result.current.team.permissions).toMatchObject({
        create: false,
        edit: false,
        complete: false,
        delete: false,
      });
    });

    it('always gives full access in Personal, whichever role is selected', async () => {
      const { result } = await setup({ role: 'guest' });

      expect(result.current.planner.selectedRole).toBe('guest');
      expect(result.current.personal.role).toBe('owner');
      expect(result.current.personal.permissions).toMatchObject({
        create: true,
        edit: true,
        complete: true,
        delete: true,
      });
    });

    it('updates what each workspace allows as soon as the role changes', async () => {
      const { result } = await setup({ role: 'owner' });

      act(() => result.current.planner.setSelectedRole('guest'));

      expect(result.current.team.permissions.create).toBe(false);
      expect(result.current.personal.permissions.create).toBe(true);
    });

    it('makes a Guest’s actions in Team fail while Personal still works', async () => {
      const { result } = await setup({ role: 'guest' });

      const inTeam = await inAct(() => result.current.team.create(validInput));
      const inPersonal = await inAct(() => result.current.personal.create(validInput));

      expect(inTeam).toMatchObject({ ok: false, error: { kind: 'permission' } });
      expect(inPersonal.ok).toBe(true);
    });
  });

  describe('counts and the limit', () => {
    it('counts each workspace separately and flags only the full one', async () => {
      const { result } = await setup({ teamTasks: 5 });

      expect(result.current.team).toMatchObject({ count: 5, isAtLimit: true });
      expect(result.current.personal).toMatchObject({ count: 0, isAtLimit: false });
    });

    it('is at the limit exactly when the fifth task is added', async () => {
      const { result } = await setup({ teamTasks: 4 });
      expect(result.current.team.isAtLimit).toBe(false);

      await inAct(() => result.current.team.create(validInput));

      expect(result.current.team).toMatchObject({ count: 5, isAtLimit: true });
    });

    it('frees the limit when a task is deleted', async () => {
      const { result } = await setup({ teamTasks: 5 });

      await inAct(() => result.current.team.remove(result.current.team.tasks[0]));

      expect(result.current.team).toMatchObject({ count: 4, isAtLimit: false });
    });
  });

  describe('actions', () => {
    it('are already aimed at their own workspace', async () => {
      const { result } = await setup();

      await inAct(() => result.current.personal.create({ ...validInput, title: 'Mine' }));
      await inAct(() => result.current.team.create({ ...validInput, title: 'Ours' }));

      expect(result.current.personal.tasks.map((task) => task.title)).toEqual(['Mine']);
      expect(result.current.team.tasks.map((task) => task.title)).toEqual(['Ours']);
    });

    it('reload loads that workspace again', async () => {
      const { result, failNext } = await setup();
      failNext();
      await inAct(() => result.current.team.reload());
      expect(result.current.team.status).toBe('error');

      await inAct(() => result.current.team.reload());

      expect(result.current.team.status).toBe('ready');
    });

    it('completes and edits through the same hook', async () => {
      const { result } = await setup({ teamTasks: 1 });
      const [task] = result.current.team.tasks;

      await inAct(() => result.current.team.toggleDone(task));
      expect(result.current.team.tasks[0].status).toBe('done');

      await inAct(() =>
        result.current.team.update(result.current.team.tasks[0], {
          ...validInput,
          title: 'Edited',
        }),
      );
      expect(result.current.team.tasks[0].title).toBe('Edited');
    });
  });
});
