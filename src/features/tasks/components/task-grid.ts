/**
 * Column widths shared by the list header and every row, so they always line up.
 * Columns: toggle, title, status, due date and (when the role can change tasks) actions.
 * On phones there is no grid of columns: each row is a card laid out inside TaskItem.
 */
export const TASK_GRID_WITH_ACTIONS =
  'md:grid-cols-[2.5rem_minmax(0,1fr)_7rem_7.5rem_5.5rem] lg:grid-cols-[2rem_minmax(0,1fr)_7rem_9.75rem_4.75rem]';

export const TASK_GRID_READ_ONLY =
  'md:grid-cols-[2.5rem_minmax(0,1fr)_7rem_7.5rem] lg:grid-cols-[2rem_minmax(0,1fr)_7rem_9.75rem]';

export function taskGridClasses(hasActions: boolean): string {
  return hasActions ? TASK_GRID_WITH_ACTIONS : TASK_GRID_READ_ONLY;
}
