import React from 'react';
import { useMemoryKeeper } from '../../hooks/useMemoryKeeper';
import { IconMoon, IconSun } from './Icons';

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  compact = false,
  className = '',
}) => {
  const { theme, setTheme, t } = useMemoryKeeper();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-pressed={isDark}
      title={isDark ? t('Passa a modalità chiara', 'Switch to light mode') : t('Passa a modalità scura', 'Switch to dark mode')}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-archive-border bg-archive-elevated text-archive-muted transition hover:text-archive-text ${
        compact ? 'h-8 w-8 p-0' : 'px-2.5 py-1.5 text-xs'
      } ${className}`}
    >
      {isDark ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
      {!compact && <span>{isDark ? t('Chiaro', 'Light') : t('Scuro', 'Dark')}</span>}
    </button>
  );
};
