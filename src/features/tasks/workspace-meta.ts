import { User, Users, type LucideIcon } from 'lucide-react';
import type { Person } from '@/components/ui/Avatar';
import type { WorkspaceId } from '@/domain/workspace';

/** How each workspace is presented: where it lives, what it is called, and what it is for. */
export interface WorkspaceMeta {
  href: string;
  Icon: LucideIcon;
  description: string;
  /** A shorter description for phones, where space is tight. */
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

/** The demo teammates shown next to the Team title. There are no real accounts in this app. */
export const TEAM_MEMBERS: readonly Person[] = [
  { initials: 'SR', tone: 'primary' },
  { initials: 'PN', tone: 'success' },
  { initials: 'LM', tone: 'warning' },
  { initials: 'AK', tone: 'neutral' },
];
