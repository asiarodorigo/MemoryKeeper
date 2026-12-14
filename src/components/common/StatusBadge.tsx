import React from 'react';
import { useMemoryKeeper } from '../../hooks/useMemoryKeeper';
import { STATUS_LABELS_I18N } from '../../i18n/translations';
import { GameStatus } from '../../types/domain';

export const GAME_STATUS_META: Record<
  GameStatus,
  {
    label: string;
    labelEn: string;
    dotClass: string;
    badgeClass: string;
  }
> = {
  in_progress: {
    label: 'In corso',
    labelEn: 'In Progress',
    dotClass: 'bg-adaptive-primary shadow-[0_0_8px_var(--accent-primary)]',
    badgeClass: 'bg-adaptive-surface text-adaptive-primary border-adaptive-strong',
  },
  completed: {
    label: 'Completato',
    labelEn: 'Completed',
    dotClass: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]',
    badgeClass: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
  },
  on_hold: {
    label: 'In pausa',
    labelEn: 'On Hold',
    dotClass: 'bg-indigo-400',
    badgeClass: 'bg-indigo-500/15 text-indigo-200 border-indigo-400/30',
  },
  not_started: {
    label: 'Da iniziare',
    labelEn: 'Not Started',
    dotClass: 'bg-slate-400',
    badgeClass: 'bg-white/10 text-slate-200 border-white/15',
  },
  dropped: {
    label: 'Abbandonato',
    labelEn: 'Dropped',
    dotClass: 'bg-rose-400',
    badgeClass: 'bg-rose-500/15 text-rose-200 border-rose-400/30',
  },
};

interface StatusBadgeProps {
  status: GameStatus;
  compact?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  compact = false,
}) => {
  const { language } = useMemoryKeeper();
  const meta = GAME_STATUS_META[status];
  const label = STATUS_LABELS_I18N[status][language];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border backdrop-blur-md ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } font-medium ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      <span>{label}</span>
    </span>
  );
};
