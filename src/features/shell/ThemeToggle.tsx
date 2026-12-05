'use client';

import { Moon, Sun } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from './ThemeProvider';

/** Switches between the light and dark theme. The label says what pressing it will do. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';

  return (
    <IconButton
      label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      icon={dark ? <Sun /> : <Moon />}
      onClick={toggleTheme}
    />
  );
}
