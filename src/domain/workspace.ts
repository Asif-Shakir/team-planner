/** The two independent task spaces. Tasks never move or show between them. */
export const WORKSPACE_IDS = ['personal', 'team'] as const;

export type WorkspaceId = (typeof WORKSPACE_IDS)[number];

export const WORKSPACE_LABELS: Record<WorkspaceId, string> = {
  personal: 'Personal',
  team: 'Team',
};

export function isWorkspaceId(value: string): value is WorkspaceId {
  return (WORKSPACE_IDS as readonly string[]).includes(value);
}
