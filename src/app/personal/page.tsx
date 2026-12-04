import type { Metadata } from 'next';
import { WorkspacePage } from '@/features/tasks/components/WorkspacePage';

export const metadata: Metadata = { title: 'Personal' };

export default function PersonalPage() {
  return <WorkspacePage workspaceId="personal" />;
}
