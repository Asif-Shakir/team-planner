import type { Task } from '@/domain/task';
import type { WorkspaceId } from '@/domain/workspace';

export interface TaskRepository {
  list(workspaceId: WorkspaceId): Promise<Task[]>;
  create(task: Task): Promise<Task>;
  update(task: Task): Promise<Task>;
  remove(workspaceId: WorkspaceId, taskId: string): Promise<void>;
}
