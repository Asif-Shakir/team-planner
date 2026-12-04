import { isRole, type Role } from '@/domain/permissions';
import type { KeyValueStorage } from './key-value-storage';

const ROLE_KEY = 'team-planner:v1:role';

export const DEFAULT_ROLE: Role = 'owner';

export interface RoleStore {
  load(): Role;
  save(role: Role): void;
}

/**
 * Remembers which role the tester picked, so a refresh does not reset it.
 *
 * Roles here are a testing aid, not security, and losing the choice costs nothing. So any
 * storage problem or unexpected stored value quietly falls back to the default instead of
 * raising an error the user would have to deal with.
 */
export function createRoleStore(storage: KeyValueStorage): RoleStore {
  return {
    load() {
      try {
        const stored = storage.getItem(ROLE_KEY);
        return isRole(stored) ? stored : DEFAULT_ROLE;
      } catch {
        return DEFAULT_ROLE;
      }
    },
    save(role) {
      try {
        storage.setItem(ROLE_KEY, role);
      } catch {
        // Not remembering the role is harmless.
      }
    },
  };
}
