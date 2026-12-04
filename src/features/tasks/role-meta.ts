import { Eye, ShieldCheck, User, type LucideIcon } from 'lucide-react';
import type { Role } from '@/domain/permissions';

/** How each Team role is presented in the role selector. What a role may do lives in the domain. */
export interface RoleMeta {
  label: string;
  Icon: LucideIcon;
  /** One sentence under the selector that says what this role can do. */
  hint: string;
}

export const ROLE_META: Record<Role, RoleMeta> = {
  owner: {
    label: 'Owner',
    Icon: ShieldCheck,
    hint: 'Full access. You can create, edit, complete and delete tasks.',
  },
  member: {
    label: 'Member',
    Icon: User,
    hint: 'You can create, edit and complete tasks. Only owners can delete.',
  },
  guest: {
    label: 'Guest',
    Icon: Eye,
    hint: 'View only. You can see tasks but not change them.',
  },
};
