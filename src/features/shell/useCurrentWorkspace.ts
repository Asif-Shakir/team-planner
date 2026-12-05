import { usePathname } from 'next/navigation';
import { WORKSPACE_IDS, type WorkspaceId } from '@/domain/workspace';
import { WORKSPACE_META } from '@/features/tasks/workspace-meta';

export function useCurrentWorkspace(): WorkspaceId {
  const pathname = usePathname();
  return WORKSPACE_IDS.find((id) => WORKSPACE_META[id].href === pathname) ?? 'personal';
}
