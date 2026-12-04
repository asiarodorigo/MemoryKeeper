import React from 'react';
import { useMemoryKeeper } from '../../hooks/useMemoryKeeper';
import { AppLanguage } from '../../types/domain';

interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  compact = false,
  className = '',
}) => {
  const { language, setLanguage, t } = useMemoryKeeper();

  const options: { id: AppLanguage; label: string; fullLabel: string }[] = [
    { id: 'it', label: 'IT', fullLabel: 'Italiano' },
    { id: 'en', label: 'EN', fullLabel: 'English' },
  ];

  return (
    <div
      role="group"
      aria-label={t('Selettore lingua', 'Language selector')}
      className={`inline-flex items-center rounded-full border border-archive-border bg-archive-elevated p-0.5 ${className}`}
    >
      {options.map((opt) => {
        const active = language === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setLanguage(opt.id)}
            title={opt.fullLabel}
            aria-pressed={active}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold tracking-wider transition ${
              active
                ? 'bg-archive-surface text-archive-text shadow-sm'
                : 'text-archive-muted hover:text-archive-text'
            } ${compact ? 'px-2 py-0.5 text-[11px]' : ''}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
