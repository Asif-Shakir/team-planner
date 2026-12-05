import { PermissionError } from './errors';
import type { WorkspaceId } from './workspace';

export const ROLES = ['owner', 'member', 'guest'] as const;

export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return (ROLES as readonly unknown[]).includes(value);
}

export type TaskAction = 'create' | 'edit' | 'complete' | 'delete';

export type TaskPermissions = Readonly<Record<TaskAction, boolean>>;

const PERMISSIONS: Readonly<Record<Role, TaskPermissions>> = {
  owner: { create: true, edit: true, complete: true, delete: true },
  member: { create: true, edit: true, complete: true, delete: false },
  guest: { create: false, edit: false, complete: false, delete: false },
};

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
