import { PermissionError } from './errors';
import type { WorkspaceId } from './workspace';

export const ROLES = ['owner', 'member', 'guest'] as const;

export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return (ROLES as readonly unknown[]).includes(value);
}

/** Everything that changes a task. Viewing is allowed for every role, so it is not listed. */
export type TaskAction = 'create' | 'edit' | 'complete' | 'delete';

export type TaskPermissions = Readonly<Record<TaskAction, boolean>>;

/**
 * The single source of truth for who may do what.
 * The UI reads it to decide which buttons to show, and the task service reads it again
 * before every change, so hiding a button is never the only protection.
 */
const PERMISSIONS: Readonly<Record<Role, TaskPermissions>> = {
  owner: { create: true, edit: true, complete: true, delete: true },
  member: { create: true, edit: true, complete: true, delete: false },
  guest: { create: false, edit: false, complete: false, delete: false },
};

/**
 * Roles only exist in the Team workspace. Personal is private to one person, so that
 * person always has full access whatever the role selector shows.
 */
export function resolveRole(workspaceId: WorkspaceId, selectedRole: Role): Role {
  return workspaceId === 'personal' ? 'owner' : selectedRole;
}

export function permissionsFor(role: Role): TaskPermissions {
  return PERMISSIONS[role];
}

export function can(role: Role, action: TaskAction): boolean {
  return PERMISSIONS[role][action];
}

export function assertCan(role: Role, action: TaskAction): void {
  if (!can(role, action)) {
    throw new PermissionError(action, role);
  }
}
