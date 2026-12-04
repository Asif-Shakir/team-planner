import { cn } from './cn';

export type AvatarTone = 'primary' | 'success' | 'warning' | 'neutral';

const tones: Record<AvatarTone, string> = {
  primary: 'bg-primary-subtle text-primary-text',
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  neutral: 'bg-sunken text-sunken-text',
};

export interface Person {
  initials: string;
  tone: AvatarTone;
}

const sizes = {
  sm: 'size-6 text-[10px]',
  md: 'size-8 text-button-sm',
};

/** A person's initials in a circle. Decorative: the name always appears next to it or in a label. */
export function Avatar({
  initials,
  tone = 'primary',
  size = 'md',
  className,
}: {
  initials: string;
  tone?: AvatarTone;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full font-semibold tracking-[0.01em]',
        tones[tone],
        sizes[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}

/** Overlapping avatars, announced as one picture with a single label. */
export function AvatarStack({ people, label }: { people: readonly Person[]; label: string }) {
  return (
    <span role="img" aria-label={label} className="inline-flex items-center">
      {people.map((person, index) => (
        <Avatar
          key={person.initials}
          {...person}
          size="sm"
          className={cn('ring-bg ring-2', index > 0 && '-ml-1.5')}
        />
      ))}
    </span>
  );
}
