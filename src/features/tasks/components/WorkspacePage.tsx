'use client';

import { useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { toDateKey } from '@/domain/due-date';
import type { Task, TaskInput } from '@/domain/task';
import { WORKSPACE_LABELS, type WorkspaceId } from '@/domain/workspace';
import { useWorkspaceFilter } from '../hooks/useWorkspaceFilter';
import { useWorkspaceTasks } from '../hooks/useWorkspaceTasks';
import { useTaskPlanner } from '../TaskPlannerProvider';
import type { UserFacingError } from '../user-facing-error';
import { useUpgrade } from '../UpgradeProvider';
import { AddTaskButton, FloatingAddTaskButton } from './AddTaskButton';
import { CapacityMeter } from './CapacityMeter';
import { RolePanel } from './RolePanel';
import { countByFilter, filterLabel, StatusFilter } from './StatusFilter';
import { TaskActionSheet } from './TaskActionSheet';
import { TaskFormDialog } from './TaskFormDialog';
import { TaskList, TaskListCard } from './TaskList';
import {
  EmptyFilterState,
  EmptyWorkspaceState,
  LoadErrorState,
  TaskListSkeleton,
} from './TaskListStates';
import { WorkspaceHeader } from './WorkspaceHeader';

/** Which task the form is for. `task` is set when editing and left out when adding. */
type FormTarget = { task?: Task } | null;

/**
 * One workspace screen: header, role panel (Team), filters and capacity, then the list or
 * whichever state stands in for it. It owns the dialogs and decides what each result of an
 * action looks like (a toast, an inline message, or the Upgrade dialog).
 */
export function WorkspacePage({ workspaceId }: { workspaceId: WorkspaceId }) {
  const tasks = useWorkspaceTasks(workspaceId);
  const { selectedRole, setSelectedRole } = useTaskPlanner();
  const { openUpgrade } = useUpgrade();
  const toast = useToast();

  // Kept above the pages and saved, so it survives visiting the other workspace and a refresh.
  const [filter, setFilter] = useWorkspaceFilter(workspaceId);
  const [form, setForm] = useState<FormTarget>(null);
  const [sheetTask, setSheetTask] = useState<Task | null>(null);
  const [deleteTask, setDeleteTask] = useState<Task | null>(null);
  const [deleteError, setDeleteError] = useState<UserFacingError | null>(null);
  const listRef = useRef<HTMLElement>(null);

  const { status, permissions } = tasks;
  const workspaceLabel = WORKSPACE_LABELS[workspaceId];
  const ready = status === 'ready';
  const counts = ready ? countByFilter(tasks.tasks) : undefined;
  const visibleTasks =
    filter === 'all' ? tasks.tasks : tasks.tasks.filter((t) => t.status === filter);
  // The clock is only read in the browser, after tasks have loaded or the form was opened by a
  // click. Reading it while the page is prepared on the server would freeze one day into the
  // page (Next rejects that).
  const today = ready || form !== null ? toDateKey(new Date()) : '';

  /**
   * A closing dialog hands focus back to the button that opened it. But a task's buttons are
   * replaced while it saves, and a deleted task's buttons are gone, so that button can be
   * missing and focus would fall to the top of the page. Put it back on the same task's own
   * button (`actions`, in order of preference: on phones only the More button is on screen),
   * or on the list when the task no longer exists.
   */
  function keepFocus(taskId?: string, actions: string[] = []) {
    requestAnimationFrame(() => {
      const lost = () => !document.activeElement || document.activeElement === document.body;
      if (!lost()) return;

      const row = [
        ...(listRef.current?.querySelectorAll<HTMLElement>('[data-task-id]') ?? []),
      ].find((element) => element.dataset.taskId === taskId);
      for (const action of actions) {
        row?.querySelector<HTMLElement>(`[data-action="${action}"]`)?.focus();
        if (!lost()) return;
      }
      listRef.current?.focus();
    });
  }

  function closeForm() {
    setForm(null);
    keepFocus(form?.task?.id, ['edit', 'more']);
  }

  function startAdding() {
    if (!permissions.create) return;
    // The sixth task opens the Upgrade dialog instead of the form.
    if (tasks.isAtLimit) openUpgrade(workspaceId);
    else setForm({});
  }

  async function submitForm(input: TaskInput) {
    const editing = form?.task;
    const result = editing ? await tasks.update(editing, input) : await tasks.create(input);

    if (result.ok) {
      closeForm();
      toast.show({
        kind: 'success',
        title: editing ? 'Task updated' : 'Task created',
        message: editing
          ? `“${result.value.title}” was saved.`
          : `“${result.value.title}” was added to ${workspaceLabel}.`,
      });
    } else if (result.error.kind === 'limit') {
      // Another tab filled the workspace after this form opened.
      closeForm();
      openUpgrade(workspaceId);
    }
    return result;
  }

  async function toggle(task: Task) {
    const result = await tasks.toggleDone(task);
    if (result.ok || result.error.kind === 'busy') return;

    toast.show({
      kind: 'error',
      title: result.error.title,
      message: result.error.message,
      action: result.error.retryable
        ? { label: 'Retry', onClick: () => void toggle(task) }
        : undefined,
    });
  }

  function closeDeleteDialog() {
    setDeleteTask(null);
    setDeleteError(null);
    keepFocus(deleteTask?.id, ['delete', 'more']);
  }

  async function confirmDelete() {
    if (!deleteTask) return;
    setDeleteError(null);
    const result = await tasks.remove(deleteTask);

    if (result.ok) {
      toast.show({
        kind: 'success',
        title: 'Task deleted',
        message: `“${deleteTask.title}” was removed from ${workspaceLabel}.`,
      });
      closeDeleteDialog();
    } else {
      setDeleteError(result.error);
    }
  }

  const showFilterEmpty = ready && tasks.count > 0 && visibleTasks.length === 0;

  return (
    <div>
      {/*
        One card holds the whole workspace on tablet and desktop: title and main action, then
        (Team) the role panel, then the filters and meter, then the list, each part divided by a
        hairline. On phones there is no outer card: the pieces stack on the page background and
        each task is its own card, so the order below is rearranged with `order`.
      */}
      <div className="md:border-border md:bg-surface flex flex-col gap-4 md:gap-0 md:overflow-hidden md:rounded-xl md:border md:shadow-xs">
        <div className="md:border-border md:border-b md:px-6 md:py-5">
          <WorkspaceHeader
            workspaceId={workspaceId}
            actions={
              permissions.create ? (
                <AddTaskButton onClick={startAdding} />
              ) : (
                <Badge size="xl" icon={<Eye aria-hidden="true" className="size-3.5" />}>
                  View only
                </Badge>
              )
            }
          />
        </div>

        {workspaceId === 'team' && (
          <div className="max-md:order-2">
            <RolePanel role={selectedRole} onChange={setSelectedRole} />
          </div>
        )}

        <div className="md:border-border flex flex-wrap items-center justify-between gap-x-6 gap-y-3 max-md:contents md:border-b md:px-6 md:py-3">
          <div className="max-md:order-3">
            <StatusFilter value={filter} onChange={setFilter} counts={counts} />
          </div>
          {ready && (
            <div className="max-md:order-1">
              <CapacityMeter count={tasks.count} onUpgrade={() => openUpgrade(workspaceId)} />
            </div>
          )}
        </div>

        <div className="max-md:order-4">
          <TaskListCard ref={listRef}>
            {status === 'loading' && <TaskListSkeleton />}
            {status === 'error' && (
              <LoadErrorState error={tasks.error} onRetry={() => void tasks.reload()} />
            )}
            {ready && tasks.count === 0 && (
              <EmptyWorkspaceState
                workspaceLabel={workspaceLabel}
                canCreate={permissions.create}
                onAdd={startAdding}
              />
            )}
            {showFilterEmpty && (
              <EmptyFilterState
                filterName={filterLabel(filter)}
                onShowAll={() => setFilter('all')}
              />
            )}
            {ready && visibleTasks.length > 0 && (
              <TaskList
                tasks={visibleTasks}
                permissions={permissions}
                pending={tasks.pending}
                today={today}
                onToggle={(task) => void toggle(task)}
                onEdit={(task) => setForm({ task })}
                onDelete={setDeleteTask}
                onOpenActions={setSheetTask}
              />
            )}
          </TaskListCard>
        </div>
      </div>

      {permissions.create && <FloatingAddTaskButton onClick={startAdding} />}

      <TaskFormDialog
        open={form !== null}
        workspaceId={workspaceId}
        task={form?.task}
        existingTasks={tasks.tasks}
        today={today}
        onClose={closeForm}
        onSubmit={submitForm}
      />

      <TaskActionSheet
        task={sheetTask}
        permissions={permissions}
        today={today}
        onClose={() => setSheetTask(null)}
        onToggle={(task) => void toggle(task)}
        onEdit={(task) => setForm({ task })}
        onDelete={setDeleteTask}
      />

      <ConfirmDialog
        open={deleteTask !== null}
        onClose={closeDeleteDialog}
        onConfirm={() => void confirmDelete()}
        title="Delete this task?"
        description={
          <>
            <strong className="text-text font-semibold">“{deleteTask?.title}”</strong> will be
            permanently deleted
            {workspaceId === 'team' ? ' from the Team workspace for everyone' : ''}. This can’t be
            undone.
          </>
        }
        confirmLabel={deleteError ? 'Try again' : 'Delete task'}
        loadingLabel="Deleting…"
        loading={deleteTask !== null && tasks.pending[deleteTask.id] === 'delete'}
        error={deleteError}
      />
    </div>
  );
}
