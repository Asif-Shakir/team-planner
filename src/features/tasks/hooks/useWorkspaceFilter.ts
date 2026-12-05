import { DEFAULT_TASK_FILTER, type TaskFilter } from '@/domain/task-filter';
import type { WorkspaceId } from '@/domain/workspace';
import { useTaskPlanner } from '../TaskPlannerProvider';
import { usePreference } from './usePreference';

/**
 * The status filter of one workspace. It lives above the pages and is saved, so it is still
 * there after visiting the other workspace, and after a refresh.
 */
export function useWorkspaceFilter(
  workspaceId: WorkspaceId,
): readonly [TaskFilter, (filter: TaskFilter) => void] {
  const { filterStores } = useTaskPlanner();
  return usePreference(filterStores[workspaceId], DEFAULT_TASK_FILTER);
}
