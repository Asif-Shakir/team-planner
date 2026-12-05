import { useSyncExternalStore } from 'react';
import { DEFAULT_ROLE, type RoleStore } from '@/data/role-store';
import type { Role } from '@/domain/permissions';

export function useRole(roleStore: RoleStore): { role: Role; setRole: (role: Role) => void } {
  const role = useSyncExternalStore(roleStore.subscribe, roleStore.getRole, () => DEFAULT_ROLE);
  return { role, setRole: roleStore.setRole };
}
