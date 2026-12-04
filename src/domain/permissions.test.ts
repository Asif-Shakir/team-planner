import { PermissionError } from './errors';
import {
  ROLES,
  assertCan,
  can,
  isRole,
  permissionsFor,
  resolveRole,
  type Role,
  type TaskAction,
} from './permissions';

const ACTIONS: TaskAction[] = ['create', 'edit', 'complete', 'delete'];

describe('role permissions', () => {
  it.each(ACTIONS)('the Owner can %s', (action) => {
    expect(can('owner', action)).toBe(true);
  });

  it.each(['create', 'edit', 'complete'] as TaskAction[])('the Member can %s', (action) => {
    expect(can('member', action)).toBe(true);
  });

  it('the Member cannot delete', () => {
    expect(can('member', 'delete')).toBe(false);
  });

  it.each(ACTIONS)('the Guest cannot %s', (action) => {
    expect(can('guest', action)).toBe(false);
  });

  it('exposes the same answers as a lookup for the UI', () => {
    for (const role of ROLES) {
      for (const action of ACTIONS) {
        expect(permissionsFor(role)[action]).toBe(can(role, action));
      }
    }
  });
});

describe('assertCan', () => {
  it('does nothing when the action is allowed', () => {
    expect(() => assertCan('member', 'edit')).not.toThrow();
  });

  it('throws a PermissionError naming the role and the action when it is not', () => {
    try {
      assertCan('member', 'delete');
      expect.unreachable('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(PermissionError);
      expect(error).toMatchObject({ role: 'member', action: 'delete' });
    }
  });
});

describe('isRole', () => {
  it.each(ROLES)('recognises %s', (role) => {
    expect(isRole(role)).toBe(true);
  });

  it.each(['admin', '', null, undefined, 3])('rejects %s', (value) => {
    expect(isRole(value)).toBe(false);
  });
});

describe('resolveRole', () => {
  it.each(ROLES)('gives full access in Personal even when the selector says %s', (role: Role) => {
    expect(resolveRole('personal', role)).toBe('owner');
  });

  it.each(ROLES)('keeps the selected role %s in Team', (role: Role) => {
    expect(resolveRole('team', role)).toBe(role);
  });
});
