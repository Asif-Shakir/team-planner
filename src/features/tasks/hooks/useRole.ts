import { useSyncExternalStore } from 'react';
import { DEFAULT_ROLE, type RoleStore } from '@/data/role-store';
import type { Role } from '@/domain/permissions';

/**
 * The role picked in the role selector.
 *
 * The server cannot know what the visitor picked, so it always renders the default. React
 * uses that same default while hydrating and only then switches to the saved role. That is
 * what keeps the server and browser HTML identical and avoids hydration errors.
 */
export function useRole(roleStore: RoleStore): { role: Role; setRole: (role: Role) => void } {
  const role = useSyncExternalStore(
    roleStore.subscribe,
    roleStore.getRole,
    () => DEFAULT_ROLE, // what the server renders
  );
  return { role, setRole: roleStore.setRole };
}
