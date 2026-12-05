import { SegmentedControl, type SegmentedItem } from '@/components/ui/SegmentedControl';
import { TASK_STATUS_LABELS, type Task } from '@/domain/task';
import { TASK_FILTERS, type TaskFilter } from '@/domain/task-filter';

export type StatusFilterValue = TaskFilter;

/** Counts per filter, or undefined while the tasks have not loaded yet. */
export function countByFilter(tasks: readonly Task[]): Record<StatusFilterValue, number> {
  return {
    all: tasks.length,
    todo: tasks.filter((task) => task.status === 'todo').length,
    doing: tasks.filter((task) => task.status === 'doing').length,
    done: tasks.filter((task) => task.status === 'done').length,
  };
}

export function filterLabel(filter: StatusFilterValue): string {
  return filter === 'all' ? 'All' : TASK_STATUS_LABELS[filter];
}

export function StatusFilter({
  value,
  onChange,
  counts,
}: {
  value: StatusFilterValue;
  onChange: (value: StatusFilterValue) => void;
  /** Leave out until the tasks are loaded, so a wrong 0 is never shown. */
  counts?: Record<StatusFilterValue, number>;
}) {
  const items: SegmentedItem<StatusFilterValue>[] = TASK_FILTERS.map((filter) => ({
    value: filter,
    label: filterLabel(filter),
    count: counts?.[filter],
  }));

  return (
    <SegmentedControl
      kind="tab"
      items={items}
      value={value}
      onChange={onChange}
      label="Filter by status"
      size="responsive"
    />
  );
}
