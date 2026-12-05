import { isRole, type Role } from '@/domain/permissions';
import type { KeyValueStorage } from './key-value-storage';
import { createPreferenceStore } from './preference-store';

const ROLE_KEY = 'team-planner:v1:role';

export const DEFAULT_ROLE: Role = 'owner';

/** The selected role, in the shape the role hook and its tests use. */
export interface RoleStore {
  getRole(): Role;
  setRole(role: Role): void;
  subscribe(listener: () => void): () => void;
}

/**
 * Remembers which role the tester picked. Roles here are a testing aid, not security.
 * An unexpected stored value falls back to Owner (see `createPreferenceStore`).
 */
export function createRoleStore(storage: KeyValueStorage): RoleStore {
  const store = createPreferenceStore<Role>({
    storage,
    key: ROLE_KEY,
    isValid: isRole,
    fallback: () => DEFAULT_ROLE,
  });
  return { getRole: store.get, setRole: store.set, subscribe: store.subscribe };
}
