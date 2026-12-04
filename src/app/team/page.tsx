import type { Metadata } from 'next';
import { WorkspacePage } from '@/features/tasks/components/WorkspacePage';

export const metadata: Metadata = { title: 'Team' };

export default function TeamPage() {
  return <WorkspacePage workspaceId="team" />;
}
