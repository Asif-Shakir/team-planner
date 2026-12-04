import { Info } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { SegmentedControl, type SegmentedItem } from '@/components/ui/SegmentedControl';
import { ROLES, type Role } from '@/domain/permissions';
import { ROLE_META } from '../role-meta';

const ROLE_ITEMS: readonly SegmentedItem<Role>[] = ROLES.map((role) => {
  const { label, Icon } = ROLE_META[role];
  return { value: role, label, icon: <Icon aria-hidden="true" /> };
});

/**
 * The role selector for the Team workspace. There are no accounts in this app, so this lets a
 * reviewer see the screen as each role. It is labelled DEMO for that reason. A card of its own
 * on phones; a tinted band inside the workspace card from tablet up.
 */
export function RolePanel({ role, onChange }: { role: Role; onChange: (role: Role) => void }) {
  return (
    <section
      aria-label="Role preview"
      className="border-border bg-surface md:bg-surface-subtle flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 max-md:rounded-lg max-md:border max-md:shadow-xs md:border-b md:px-6 md:py-2.5"
    >
      <div className="flex items-center gap-2 max-md:w-full">
        <span className="text-body-sm text-text-secondary font-medium">Viewing as</span>
        <Badge size="xs">Demo</Badge>
      </div>
      <SegmentedControl
        items={ROLE_ITEMS}
        value={role}
        onChange={onChange}
        label="Viewing as role"
        size="responsive"
      />
      <p className="text-body-sm text-text-secondary flex min-w-0 flex-1 basis-60 items-start gap-2">
        <Info aria-hidden="true" className="text-text-tertiary mt-px size-4 shrink-0" />
        {ROLE_META[role].hint}
      </p>
    </section>
  );
}
