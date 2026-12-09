import React, { useEffect, useMemo, useState } from 'react';
import {
  IconBookmark,
  IconCompass,
  IconEditorial,
  IconGridPoster,
  IconLayers,
  IconNote,
  IconPlus,
  IconSearch,
} from '../components/common/Icons';
import { GAME_STATUS_META } from '../components/common/StatusBadge';
import { AddGameModal } from '../components/modals/AddGameModal';
import { GameCoverArt } from '../components/visuals/GameCoverArt';
import { useMemoryKeeper } from '../hooks/useMemoryKeeper';
import { STATUS_LABELS_I18N } from '../i18n/translations';
import { Game, GameStatus, LibraryViewMode } from '../types/domain';

type FilterStatus = 'all' | GameStatus;

export const LibraryPage: React.FC = () => {
  const { games, preferences, navigate, language, t } = useMemoryKeeper();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [viewMode, setViewMode] = useState<LibraryViewMode>(
    preferences.defaultLibraryView
  );
  const [hoveredGame, setHoveredGame] = useState<Game | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    setViewMode(preferences.defaultLibraryView);
  }, [preferences.defaultLibraryView]);

  const filteredGames = useMemo(() => {
    return games.filter((game) => {
      const matchesStatus =
        statusFilter === 'all' || game.status === statusFilter;
      const query = searchQuery.trim().toLowerCase();
      if (!query) return matchesStatus;

      const matchesTitle = game.title.toLowerCase().includes(query);
      const matchesDev = game.developer.toLowerCase().includes(query);
      const matchesGenre = game.genres.some((g) =>
        g.toLowerCase().includes(query)
      );
      return matchesStatus && (matchesTitle || matchesDev || matchesGenre);
    });
  }, [games, searchQuery, statusFilter]);

  const filterTabs: { id: FilterStatus; label: string }[] = [
    { id: 'all', label: t('Tutti', 'All') },
    { id: 'not_started', label: STATUS_LABELS_I18N.not_started[language] },
    { id: 'in_progress', label: STATUS_LABELS_I18N.in_progress[language] },
    { id: 'completed', label: STATUS_LABELS_I18N.completed[language] },
    { id: 'on_hold', label: STATUS_LABELS_I18N.on_hold[language] },
    { id: 'dropped', label: STATUS_LABELS_I18N.dropped[language] },
  ];

  const activeAmbientColor =
    preferences.ambientGlow && hoveredGame
      ? hoveredGame.dominantColor
      : 'transparent';

  return (
    <div className="relative min-h-screen pb-16">
      {/* Ambient Glow dinamico in base al titolo in hover */}
      {preferences.ambientGlow && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 right-0 z-0 h-[440px] w-[620px] rounded-full blur-[140px] transition-all duration-700"
          style={{
            backgroundColor: activeAmbientColor,
            opacity: hoveredGame ? 0.24 : 0.0,
          }}
        />
      )}

      {/* HEADER */}
      <header className="relative z-10 px-5 pt-8 sm:px-8 lg:px-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-archive-text sm:text-3xl">
              {t('La mia libreria', 'My Library')}
            </h1>
            <p className="mt-1.5 text-sm text-archive-muted">
              {t(
                'Le tue avventure, custodite in un unico posto.',
                'Your adventures, kept in one place.'
              )}
            </p>
          </div>
          <span className="mt-1 text-archive-muted" aria-hidden="true">
            <IconSearch className="h-5 w-5" />
          </span>
        </div>

        {/* Search bar a pillola piena */}
        <div className="mt-6 flex flex-col gap-3">
          <div className="relative w-full">
            <IconSearch className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-archive-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('Cerca nella tua libreria...', 'Search your library...')}
              aria-label={t('Cerca nella libreria', 'Search in library')}
              className="w-full rounded-full border border-archive-border bg-archive-elevated py-3 pl-11 pr-4 text-sm text-archive-text placeholder:text-archive-muted focus:outline-none focus:ring-1 focus:ring-archive-border"
            />
          </div>

          {/* Controlli (non rimossi): Poster/Editoriale + Aggiungi + filtri stato */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex items-center rounded-full border border-archive-border bg-archive-elevated p-1"
              role="group"
              aria-label={t('Selettore modalità di visualizzazione', 'View mode selector')}
            >
              <button
                type="button"
                onClick={() => setViewMode('poster')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === 'poster'
                    ? 'bg-archive-surface text-archive-text shadow-sm'
                    : 'text-archive-muted hover:text-archive-text'
                }`}
                title={t('Modalità Poster (Griglia 2:3)', 'Poster Mode (2:3 Grid)')}
              >
                <IconGridPoster className="h-3.5 w-3.5" />
                <span>Poster</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('editorial')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === 'editorial'
                    ? 'bg-archive-surface text-archive-text shadow-sm'
                    : 'text-archive-muted hover:text-archive-text'
                }`}
                title={t("Vista Editoriale (Con anteprima 'Dove mi ero fermato')", "Editorial View (With 'Where I left off' preview)")}
              >
                <IconEditorial className="h-3.5 w-3.5" />
                <span>{t('Editoriale', 'Editorial')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-archive-border bg-archive-elevated px-4 py-2 text-xs font-medium text-archive-text transition hover:bg-archive-surface"
            >
              <IconPlus className="h-4 w-4" />
              <span>{t('Aggiungi gioco', 'Add game')}</span>
            </button>
          </div>

          <nav
            aria-label={t('Filtra giochi per stato', 'Filter games by status')}
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.id;
              const count =
                tab.id === 'all'
                  ? games.length
                  : games.filter((g) => g.status === tab.id).length;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-archive-border bg-archive-elevated text-archive-text'
                      : 'border-transparent text-archive-muted hover:bg-archive-elevated/60 hover:text-archive-text'
                  }`}
                >
                  {tab.id !== 'all' && (
                    <span className={`h-1.5 w-1.5 rounded-full ${GAME_STATUS_META[tab.id].dotClass}`} />
                  )}
                  <span>{tab.label}</span>
                  <span className="text-archive-muted">{count}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* GRIGLIA GIOCHI */}
      <section className="relative z-10 px-5 pt-8 sm:px-8 lg:px-10">
        <div className="mb-5 flex items-baseline justify-between border-b border-archive-border pb-3">
          <h2 className="text-lg font-semibold text-archive-text">
            {t('I tuoi giochi', 'Your games')}
          </h2>
          <span className="text-sm text-archive-muted">
            {filteredGames.length} {t('titoli', 'titles')}
          </span>
        </div>

        {filteredGames.length === 0 ? (
          <div className="mx-auto mt-8 max-w-lg rounded-2xl border border-archive-border bg-archive-surface p-10 text-center">
            <p className="font-serif text-xl text-archive-text">
              {t('Nessun ricordo trovato con questi filtri', 'No memories found matching these filters')}
            </p>
            <p className="mt-2 text-sm text-archive-muted">
              {t(
                'Prova a cambiare lo stato selezionato o aggiungi un nuovo titolo al tuo archivio personale.',
                'Try changing the selected status filter or add a new title to your personal archive.'
              )}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => { setSearchQuery(''); setStatusFilter('all'); }}
                className="rounded-full border border-archive-border bg-archive-elevated px-4 py-2 text-xs font-medium text-archive-text hover:bg-archive-surface"
              >
                {t('Mostra tutti i titoli', 'Show all titles')}
              </button>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="rounded-full border border-archive-border bg-archive-elevated px-4 py-2 text-xs font-medium text-archive-text hover:bg-archive-surface"
              >
                + {t('Aggiungi gioco', 'Add game')}
              </button>
            </div>
          </div>
        ) : viewMode === 'poster' ? (
          /* Griglia 3 colonne per fila con copertine più piccole e ordinate */
          <div className="grid max-w-4xl grid-cols-3 gap-4 sm:gap-6">
            {filteredGames.map((game) => {
              const isHovered = hoveredGame?.id === game.id;
              return (
                <article
                  key={game.id}
                  onMouseEnter={() => setHoveredGame(game)}
                  onMouseLeave={() => setHoveredGame(null)}
                  onClick={() => navigate({ page: 'game-detail', gameId: game.id })}
                  className="group max-w-[220px] cursor-pointer"
                >
                  <div
                    className="poster-sheen relative aspect-[2/3] w-full overflow-hidden border bg-archive-surface transition-all duration-300 group-hover:-translate-y-1"
                    style={{
                      borderRadius: '12px',
                      borderColor: isHovered ? game.dominantColor : 'var(--border-glass)',
                      boxShadow: isHovered
                        ? `0 14px 32px -10px ${game.dominantColor}55`
                        : undefined,
                    }}
                  >
                    <GameCoverArt
                      theme={game.coverTheme}
                      title={game.title}
                      developer={game.developer}
                      releaseYear={game.releaseYear}
                      dominantColor={game.dominantColor}
                      secondaryColor={game.secondaryColor}
                      customCoverUrl={game.customCoverUrl}
                      className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="mt-2.5">
                    <h3
                      className="text-sm font-bold leading-snug text-archive-text transition-colors sm:text-base"
                      style={{ color: isHovered ? game.dominantColor : undefined }}
                    >
                      {game.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-archive-muted sm:text-sm">
                      {STATUS_LABELS_I18N[game.status][language]}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Vista Editoriale (mantenuta con palette abbinata al titolo) */
          <div className="grid gap-6 sm:grid-cols-2">
            {filteredGames.map((game) => {
              const activePt =
                game.playthroughs.find((pt) => pt.id === game.activePlaythroughId) ||
                game.playthroughs[0];
              const isHovered = hoveredGame?.id === game.id;
              return (
                <article
                  key={game.id}
                  onMouseEnter={() => setHoveredGame(game)}
                  onMouseLeave={() => setHoveredGame(null)}
                  onClick={() => navigate({ page: 'game-detail', gameId: game.id })}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-archive-surface p-4 transition-all duration-300 hover:-translate-y-1 sm:flex-row sm:p-5"
                  style={{
                    borderColor: isHovered ? `${game.dominantColor}88` : 'var(--border-glass)',
                  }}
                >
                  <div
                    className="poster-sheen relative mx-auto aspect-[2/3] w-36 shrink-0 overflow-hidden sm:mx-0"
                    style={{ borderRadius: '12px' }}
                  >
                    <GameCoverArt
                      theme={game.coverTheme}
                      title={game.title}
                      dominantColor={game.dominantColor}
                      secondaryColor={game.secondaryColor}
                      customCoverUrl={game.customCoverUrl}
                      variant="hero"
                      className="h-full w-full"
                    />
                  </div>

                  <div className="mt-4 flex flex-1 flex-col justify-between sm:mt-0 sm:pl-5">
                    <div>
                      <span className="text-[11px] font-medium uppercase tracking-wider text-archive-muted">
                        {game.developer} • {game.releaseYear} • {game.platform}
                      </span>
                      <h2 className="mt-1 text-xl font-bold text-archive-text">{game.title}</h2>
                      <p className="mt-1 text-sm text-archive-muted">
                        {STATUS_LABELS_I18N[game.status][language]}
                      </p>

                      {activePt && (
                        <div className="mt-1 flex items-center gap-2 text-xs text-archive-muted">
                          <IconLayers className="h-3.5 w-3.5" />
                          <span className="font-medium">{activePt.name}</span>
                        </div>
                      )}

                      {activePt && (
                        <div
                          className="mt-3.5 rounded-xl border bg-archive-bg p-3.5"
                          style={{
                            borderColor: `${game.dominantColor}45`,
                            backgroundColor: `${game.dominantColor}12`,
                          }}
                        >
                          <div
                            className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest"
                            style={{ color: game.dominantColor }}
                          >
                            <IconCompass className="h-3.5 w-3.5" />
                            <span>{t('Dove mi ero fermato', 'Where I left off')}</span>
                          </div>
                          <p className={`mt-1.5 line-clamp-3 text-sm text-archive-text ${preferences.serifDiaryFont ? 'diary-prose italic' : 'diary-prose-sans'}`}>
                            “{activePt.whereILeftOff}”
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-archive-border pt-3 text-xs text-archive-muted">
                      <span>
                        {activePt?.entries.length ?? 0} {t('ricordi in questa partita', 'memories in this playthrough')}
                      </span>
                      <span
                        className="font-medium"
                        style={{ color: game.dominantColor }}
                      >
                        {t('Apri diario →', 'Open diary →')}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SEZIONE: Dal tuo diario */}
      <section className="relative z-10 px-5 pt-12 sm:px-8 lg:px-10">
        <div className="mb-5 border-t border-archive-border pt-8">
          <h2 className="text-lg font-semibold text-archive-text">
            {t('Dal tuo diario', 'From your diary')}
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <article
            className="rounded-2xl"
            style={{ backgroundColor: 'var(--bg-diary-a)', padding: '20px' }}
          >
            <div className="mb-3 text-archive-muted">
              <IconNote className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-archive-text">
              {t('Una piccola nota', 'A small note')}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-archive-muted">
              {t(
                'Ricordati di esplorare la zona a nord prima di proseguire.',
                'Remember to explore the area to the north before proceeding.'
              )}
            </p>
          </article>

          <article
            className="rounded-2xl"
            style={{ backgroundColor: 'var(--bg-diary-b)', padding: '20px' }}
          >
            <div className="mb-3 text-archive-muted">
              <IconBookmark className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-archive-text">
              {t('Da ricordare', 'To remember')}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-archive-muted">
              {t(
                'Quel personaggio aveva qualcosa da raccontare...',
                'That character had something to say...'
              )}
            </p>
          </article>
        </div>
      </section>

      <AddGameModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onGameCreated={(newGameId) => navigate({ page: 'game-detail', gameId: newGameId })}
      />
    </div>
  );
};
