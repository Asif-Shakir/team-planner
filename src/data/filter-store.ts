import { DEFAULT_TASK_FILTER, isTaskFilter, type TaskFilter } from '@/domain/task-filter';
import { WORKSPACE_IDS, type WorkspaceId } from '@/domain/workspace';
import type { KeyValueStorage } from './key-value-storage';
import { createPreferenceStore, type PreferenceStore } from './preference-store';

const FILTER_KEY_PREFIX = 'team-planner:v1:filter:';

export type FilterStores = Record<WorkspaceId, PreferenceStore<TaskFilter>>;

/**
 * One remembered status filter per workspace, so choosing "Doing" in Team stays chosen when
 * you visit Personal and come back, and after a refresh. Each workspace has its own, like its
 * tasks.
 */
export function createFilterStores(storage: KeyValueStorage): FilterStores {
  return Object.fromEntries(
    WORKSPACE_IDS.map((workspaceId) => [
      workspaceId,
      createPreferenceStore<TaskFilter>({
        storage,
        key: `${FILTER_KEY_PREFIX}${workspaceId}`,
        isValid: isTaskFilter,
        fallback: () => DEFAULT_TASK_FILTER,
      }),
    ]),
  ) as FilterStores;
}
