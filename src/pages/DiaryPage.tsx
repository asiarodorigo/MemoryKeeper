import React, { useMemo, useState } from 'react';
import { IconDiary, IconSearch } from '../components/common/Icons';
import { DIARY_CATEGORY_LABELS_I18N } from '../i18n/translations';
import { useMemoryKeeper } from '../hooks/useMemoryKeeper';
import { DiaryCategory, DiaryEntry, Game } from '../types/domain';

interface FlatEntry {
  entry: DiaryEntry;
  game: Game;
  playthroughName: string;
}

export const DiaryPage: React.FC = () => {
  const { games, language, t, navigate, preferences } = useMemoryKeeper();
  const [query, setQuery] = useState('');

  const allEntries = useMemo<FlatEntry[]>(() => {
    const list: FlatEntry[] = [];
    for (const game of games) {
      for (const pt of game.playthroughs) {
        for (const entry of pt.entries) {
          list.push({ entry, game, playthroughName: pt.name });
        }
      }
    }
    list.sort(
      (a, b) => new Date(b.entry.createdAt).getTime() - new Date(a.entry.createdAt).getTime()
    );
    return list;
  }, [games]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allEntries;
    return allEntries.filter(
      ({ entry, game }) =>
        entry.content.toLowerCase().includes(q) ||
        (entry.title ?? '').toLowerCase().includes(q) ||
        game.title.toLowerCase().includes(q) ||
        (entry.locationOrCharacter ?? '').toLowerCase().includes(q)
    );
  }, [allEntries, query]);

  const catLabel = (c: DiaryCategory) => DIARY_CATEGORY_LABELS_I18N[c][language];

  return (
    <div className="min-h-screen px-5 py-8 sm:px-8 lg:px-10">
      <header className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-archive-muted">
            <IconDiary className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em]">
              {t('IL TUO SPAZIO', 'YOUR SPACE')}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-archive-text sm:text-3xl">
            {t('Diario', 'Diary')}
          </h1>
          <p className="mt-1.5 text-sm text-archive-muted">
            {t(
              'Tutti i tuoi ricordi, in ordine cronologico.',
              'All your memories, in chronological order.'
            )}
          </p>
        </div>
        <span className="text-archive-muted" aria-hidden="true">
          <IconSearch className="h-5 w-5" />
        </span>
      </header>

      <div className="relative mt-6 w-full">
        <IconSearch className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-archive-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('Cerca nei tuoi ricordi...', 'Search your memories...')}
          className="w-full rounded-full border border-archive-border bg-archive-elevated py-3 pl-11 pr-4 text-sm text-archive-text placeholder:text-archive-muted focus:outline-none focus:ring-1 focus:ring-archive-border"
        />
      </div>

      <div className="mt-8 space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-archive-border bg-archive-surface p-10 text-center">
            <p className="font-serif text-lg text-archive-text">
              {t('Nessun ricordo trovato.', 'No memories found.')}
            </p>
          </div>
        ) : (
          filtered.map(({ entry, game, playthroughName }) => (
            <article
              key={entry.id}
              onClick={() => navigate({ page: 'game-detail', gameId: game.id })}
              className="mk-note-card cursor-pointer rounded-2xl border border-archive-border bg-archive-surface p-5 transition hover:-translate-y-0.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-archive-muted">
                <span className="font-medium text-archive-text">{game.title}</span>
                <span>{playthroughName}</span>
                <span className="rounded-full border border-archive-border bg-archive-elevated px-2.5 py-0.5">
                  {catLabel(entry.category)}
                </span>
              </div>
              {entry.title && (
                <h3 className="mt-2 font-semibold text-archive-text">{entry.title}</h3>
              )}
              <p
                className={`mt-1.5 text-sm text-archive-text ${
                  preferences.serifDiaryFont ? 'diary-prose' : 'diary-prose-sans'
                }`}
              >
                {entry.content}
              </p>
              {entry.locationOrCharacter && (
                <p className="mt-2 text-xs text-archive-muted">{entry.locationOrCharacter}</p>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
};
