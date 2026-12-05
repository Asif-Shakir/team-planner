'use client';

import { Moon, Sun } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { useHasChanged } from '@/features/tasks/hooks/useHasChanged';
import { useTheme } from './ThemeProvider';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  const changed = useHasChanged(theme);
  const swap = changed ? 'animate-icon-swap' : undefined;

  return (
    <IconButton
      label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      icon={dark ? <Sun key="sun" className={swap} /> : <Moon key="moon" className={swap} />}
      onClick={toggleTheme}
    />
  );
}
