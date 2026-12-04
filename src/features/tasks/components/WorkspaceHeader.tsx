import type { ReactNode } from 'react';
import { AvatarStack } from '@/components/ui/Avatar';
import { WORKSPACE_LABELS, type WorkspaceId } from '@/domain/workspace';
import { TEAM_MEMBERS, WORKSPACE_META } from '../workspace-meta';

/** The title block at the top of a workspace page, with room on the right for its main action. */
export function WorkspaceHeader({
  workspaceId,
  actions,
}: {
  workspaceId: WorkspaceId;
  actions?: ReactNode;
}) {
  const { Icon, description, shortDescription } = WORKSPACE_META[workspaceId];

  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3.5">
        <span
          aria-hidden="true"
          className="bg-primary-subtle text-primary hidden size-10 shrink-0 place-items-center rounded-md md:grid"
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <h1 className="text-page-title-sm md:text-page-title">{WORKSPACE_LABELS[workspaceId]}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <p className="text-body text-text-secondary">
              <span className="md:hidden">{shortDescription}</span>
              <span className="hidden md:inline">{description}</span>
            </p>
            {workspaceId === 'team' && (
              <AvatarStack people={TEAM_MEMBERS} label={`${TEAM_MEMBERS.length} team members`} />
            )}
          </div>
        </div>
      </div>
      {actions}
    </header>
  );
}
