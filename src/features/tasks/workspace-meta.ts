import { User, Users, type LucideIcon } from 'lucide-react';
import type { Person } from '@/components/ui/Avatar';
import type { WorkspaceId } from '@/domain/workspace';

export interface WorkspaceMeta {
  href: string;
  Icon: LucideIcon;
  description: string;
  shortDescription: string;
}

export const WORKSPACE_META: Record<WorkspaceId, WorkspaceMeta> = {
  personal: {
    href: '/personal',
    Icon: User,
    description: 'Private tasks only you can see.',
    shortDescription: 'Private tasks only you can see.',
  },
  team: {
    href: '/team',
    Icon: Users,
    description: 'Product team · Shared with 4 members',
    shortDescription: 'Product team · 4 members',
  },
};

export const TEAM_MEMBERS: readonly Person[] = [
  { initials: 'SR', tone: 'primary' },
  { initials: 'PN', tone: 'success' },
  { initials: 'LM', tone: 'warning' },
  { initials: 'AK', tone: 'neutral' },
];
