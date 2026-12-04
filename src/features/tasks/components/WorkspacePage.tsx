'use client';

import { Button } from '@/components/ui/Button';
import { TASK_LIMIT } from '@/domain/task-limit';
import type { WorkspaceId } from '@/domain/workspace';
import { useWorkspaceTasks } from '../hooks/useWorkspaceTasks';
import { WorkspaceHeader } from './WorkspaceHeader';

/**
 * One workspace screen. For now it holds the title and a plain placeholder where the task
 * list will go; the toolbar, list and dialogs replace the placeholder next.
 */
export function WorkspacePage({ workspaceId }: { workspaceId: WorkspaceId }) {
  const { status, count, error, reload } = useWorkspaceTasks(workspaceId);

  return (
    <>
      <WorkspaceHeader workspaceId={workspaceId} />
      <section
        aria-label="Tasks"
        className="border-border-strong bg-surface text-body text-text-secondary flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-8 text-center"
      >
        {status === 'loading' && <p>Loading…</p>}
        {status === 'ready' && (
          <p>
            {count} of {TASK_LIMIT} tasks saved here. The task list is built next.
          </p>
        )}
        {status === 'error' && (
          <>
            <p>{error?.title}</p>
            <Button onClick={() => void reload()}>Retry</Button>
          </>
        )}
      </section>
    </>
  );
}
