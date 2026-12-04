import { isRole, type Role } from '@/domain/permissions';
import type { KeyValueStorage } from './key-value-storage';

const ROLE_KEY = 'team-planner:v1:role';

export const DEFAULT_ROLE: Role = 'owner';

/**
 * The selected role, shaped for React's `useSyncExternalStore`:
 * `getRole` is the current value and `subscribe` announces changes.
 */
export interface RoleStore {
  getRole(): Role;
  setRole(role: Role): void;
  subscribe(listener: () => void): () => void;
}

/**
 * Remembers which role the tester picked, so a refresh does not reset it.
 *
 * Roles here are a testing aid, not security, and losing the choice costs nothing. So any
 * storage problem or unexpected stored value quietly falls back to the default instead of
 * raising an error. The chosen role is also held in memory, so a browser that blocks
 * storage can still switch roles during the visit; it just is not remembered afterwards.
 */
export function createRoleStore(storage: KeyValueStorage): RoleStore {
  let current: Role | null = null;
  const listeners = new Set<() => void>();

  function readStored(): Role {
    try {
      const stored = storage.getItem(ROLE_KEY);
      return isRole(stored) ? stored : DEFAULT_ROLE;
    } catch {
      return DEFAULT_ROLE;
    }
  }

  return {
    getRole() {
      current ??= readStored();
      return current;
    },
    setRole(role) {
      current = role;
      try {
        storage.setItem(ROLE_KEY, role);
      } catch {
        // Not remembering the role is harmless.
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
