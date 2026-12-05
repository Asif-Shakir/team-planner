import { DEFAULT_TASK_FILTER, type TaskFilter } from '@/domain/task-filter';
import type { WorkspaceId } from '@/domain/workspace';
import { useTaskPlanner } from '../TaskPlannerProvider';
import { usePreference } from './usePreference';

export function useWorkspaceFilter(
  workspaceId: WorkspaceId,
): readonly [TaskFilter, (filter: TaskFilter) => void] {
  const { filterStores } = useTaskPlanner();
  return usePreference(filterStores[workspaceId], DEFAULT_TASK_FILTER);
}
