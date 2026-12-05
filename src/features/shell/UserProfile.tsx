import { Avatar } from '@/components/ui/Avatar';
import { CURRENT_USER } from './current-user';

/**
 * Who is signed in, in the header. Not a menu: there are no accounts, so nothing to open.
 * On phones only the initials fit, and the name stays available to screen readers.
 */
export function UserProfile() {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar initials={CURRENT_USER.initials} />
      <span className="flex min-w-0 flex-col">
        <span className="text-body-sm text-text sr-only leading-4.5 font-semibold sm:not-sr-only">
          {CURRENT_USER.name}
        </span>
        <span className="text-label text-text-tertiary hidden truncate font-normal sm:block">
          {CURRENT_USER.email}
        </span>
      </span>
    </div>
  );
}
