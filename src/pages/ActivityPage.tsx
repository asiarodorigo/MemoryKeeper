import React, { useMemo, useState } from 'react';
import {
  IconActivity,
  IconArrowRight,
  IconCompass,
  IconFeather,
  IconLinkExternal,
  IconSparkle,
} from '../components/common/Icons';
import { GameCoverArt } from '../components/visuals/GameCoverArt';
import { useMemoryKeeper } from '../hooks/useMemoryKeeper';
import {
  ACTIVITY_TYPE_LABELS_I18N,
  formatLocalizedDate,
} from '../i18n/translations';
import { ActivityType } from '../types/domain';

type FilterActivity = 'all' | ActivityType;

const ACTIVITY_TYPE_STYLES: Record<
  ActivityType,
  {
    badgeClass: string;
    borderClass: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  session: {
    badgeClass: 'border-adaptive-strong bg-adaptive-surface text-adaptive-primary',
    borderClass: 'border-l-4 border-l-adaptive-strong',
    icon: IconCompass,
  },
  event: {
    badgeClass: 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200',
    borderClass: 'border-l-4 border-l-indigo-400/70',
    icon: IconSparkle,
  },
  manual_note: {
    badgeClass: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
    borderClass: 'border-l-4 border-l-emerald-400/70',
    icon: IconFeather,
  },
  external_sync: {
    badgeClass: 'border-purple-400/35 bg-purple-500/15 text-purple-200',
    borderClass: 'border-l-4 border-l-purple-400/70',
    icon: IconLinkExternal,
  },
};

export const ActivityPage: React.FC = () => {
  const { activities, preferences, navigate, language, t } = useMemoryKeeper();
  const [filter, setFilter] = useState<FilterActivity>('all');

  const filteredActivities = useMemo(() => {
    return activities.filter(
      (item) => filter === 'all' || item.type === filter
    );
  }, [activities, filter]);

  const filterOptions: { id: FilterActivity; label: string }[] = [
    { id: 'all', label: t('Tutte le attività', 'All activity') },
    { id: 'session', label: ACTIVITY_TYPE_LABELS_I18N.session[language] },
    { id: 'event', label: ACTIVITY_TYPE_LABELS_I18N.event[language] },
    { id: 'manual_note', label: ACTIVITY_TYPE_LABELS_I18N.manual_note[language] },
    {
      id: 'external_sync',
      label: ACTIVITY_TYPE_LABELS_I18N.external_sync[language],
    },
  ];

  return (
    <div className="min-h-screen pb-20">
      <header className="border-b border-archive-border bg-archive-surface/90 backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-archive-muted">
            <IconActivity className="h-4 w-4" />
            <span>{t('Registro Cronologico', 'Chronological Log')}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-archive-text sm:text-3xl">
            {t('Attività recenti', 'Recent Activity')}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-archive-muted">
            {t(
              'Il flusso completo delle tue sessioni, degli eventi di partita, delle note scritte nel diario e dei traguardi rilevati.',
              'The complete stream of your play sessions, match events, manual diary notes, and detected milestones.'
            )}
          </p>

          <nav
            aria-label={t(
              'Filtra attività per tipologia',
              'Filter activity by type'
            )}
            className="mt-5 flex flex-wrap items-center gap-2"
          >
            {filterOptions.map((opt) => {
              const active = filter === opt.id;
              const count =
                opt.id === 'all'
                  ? activities.length
                  : activities.filter((a) => a.type === opt.id).length;

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                    active
                      ? 'mk-filter-active border border-adaptive-strong shadow-[0_0_32px_-6px_var(--accent-primary)]'
                      : 'border-white/10 bg-white/[0.03] text-archive-muted hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px]">
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            ['session', 'event', 'manual_note', 'external_sync'] as ActivityType[]
          ).map((type) => {
            const style = ACTIVITY_TYPE_STYLES[type];
            const Icon = style.icon;
            return (
              <div
                key={type}
                className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-xs"
              >
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${style.badgeClass}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="font-medium text-slate-300">
                  {ACTIVITY_TYPE_LABELS_I18N[type][language]}
                </span>
              </div>
            );
          })}
        </div>

        <div className="space-y-4">
          {filteredActivities.map((item) => {
            const style = ACTIVITY_TYPE_STYLES[item.type];
            const Icon = style.icon;
            const typeLabel = ACTIVITY_TYPE_LABELS_I18N[item.type][language];

            return (
              <article
                key={item.id}
                onClick={() =>
                  navigate({ page: 'game-detail', gameId: item.gameId })
                }
                className={`glass-panel group cursor-pointer rounded-2xl p-4 sm:p-5 transition hover:-translate-y-0.5 hover:border-white/25 ${style.borderClass}`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg border border-white/15">
                    <GameCoverArt
                      theme={item.gameCoverTheme}
                      title={item.gameTitle}
                      customCoverUrl={item.gameCustomCoverUrl}
                      variant="hero"
                      className="h-full w-full"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-[11px] font-medium ${style.badgeClass}`}
                        >
                          <Icon className="h-3 w-3" />
                          <span>{typeLabel}</span>
                        </span>

                        <span className="text-xs font-semibold text-white group-hover:text-adaptive-primary">
                          {item.gameTitle}
                        </span>

                        {item.playthroughName && (
                          <span className="text-xs text-archive-muted">
                            • {item.playthroughName}
                          </span>
                        )}
                      </div>

                      <time
                        dateTime={item.timestamp}
                        className="text-xs text-archive-subtle"
                      >
                        {formatLocalizedDate(item.timestamp, language, true)}
                      </time>
                    </div>

                    <h2 className="mt-2 text-base font-semibold text-white">
                      {item.title}
                    </h2>

                    <p
                      className={`mt-1 text-sm text-slate-300 ${
                        item.type === 'manual_note' && preferences.serifDiaryFont
                          ? 'diary-prose italic'
                          : ''
                      }`}
                    >
                      {item.detail}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-archive-muted">
                      <div className="flex items-center gap-3">
                        {item.sourceLabel && (
                          <span>
                            {t('Fonte:', 'Source:')} {item.sourceLabel}
                          </span>
                        )}
                        {item.durationMinutes && (
                          <span className="rounded bg-white/5 px-2 py-0.5 text-[11px] text-adaptive-primary">
                            {t('Durata sessione:', 'Session duration:')}{' '}
                            {item.durationMinutes} min
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 font-medium text-adaptive-primary group-hover:translate-x-0.5 transition">
                        <span>
                          {t('Vai alla scheda del gioco', 'Go to game card')}
                        </span>
                        <IconArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
