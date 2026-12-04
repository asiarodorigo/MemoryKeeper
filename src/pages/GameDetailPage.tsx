import React, { useEffect, useMemo, useState } from 'react';
import {
  IconActivity,
  IconArrowLeft,
  IconBookmark,
  IconCamera,
  IconCheck,
  IconCompass,
  IconEdit,
  IconExpand,
  IconFeather,
  IconLayers,
  IconPin,
  IconPlus,
  IconSparkle,
  IconTrash,
} from '../components/common/Icons';
import { LightboxItem, LightboxModal } from '../components/common/LightboxModal';
import { StatusBadge } from '../components/common/StatusBadge';
import { NewPlaythroughModal } from '../components/modals/NewPlaythroughModal';
import { GameCoverArt } from '../components/visuals/GameCoverArt';
import { ScreenshotArt } from '../components/visuals/ScreenshotArt';
import { useMemoryKeeper } from '../hooks/useMemoryKeeper';
import {
  DIARY_CATEGORY_LABELS_I18N,
  STATUS_LABELS_I18N,
  formatLocalizedDate,
} from '../i18n/translations';
import {
  DiaryCategory,
  GameStatus,
  ScreenshotSceneId,
} from '../types/domain';

interface GameDetailPageProps {
  gameId: string;
}

const DIARY_CATEGORY_STYLES: Record<DiaryCategory, string> = {
  note: 'border-white/15 bg-white/[0.06] text-slate-200',
  event: 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200',
  reminder: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
  lore: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  screenshot: 'border-purple-400/35 bg-purple-500/15 text-purple-200',
};

export const GameDetailPage: React.FC<GameDetailPageProps> = ({ gameId }) => {
  const {
    games,
    activities,
    preferences,
    language,
    t,
    navigate,
    updateGameStatus,
    selectPlaythrough,
    createPlaythrough,
    updateWhereILeftOff,
    addDiaryEntry,
    togglePinDiaryEntry,
    deleteDiaryEntry,
  } = useMemoryKeeper();

  const game = useMemo(
    () => games.find((g) => g.id === gameId || g.slug === gameId),
    [games, gameId]
  );

  const activePlaythrough = useMemo(() => {
    if (!game) return undefined;
    return (
      game.playthroughs.find((pt) => pt.id === game.activePlaythroughId) ||
      game.playthroughs[0]
    );
  }, [game]);

  const [isEditingWhere, setIsEditingWhere] = useState(false);
  const [whereDraft, setWhereDraft] = useState('');
  const [goalDraft, setGoalDraft] = useState('');
  const [hoursDraft, setHoursDraft] = useState<number>(0);
  const [whereSavedFeedback, setWhereSavedFeedback] = useState(false);

  const [noteContent, setNoteContent] = useState('');
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<DiaryCategory>('note');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteLocation, setNoteLocation] = useState('');
  const [attachScreenshot, setAttachScreenshot] = useState(false);
  const [screenshotSceneId, setScreenshotSceneId] =
    useState<ScreenshotSceneId>('elden-siofra');
  const [customScreenshotUrl, setCustomScreenshotUrl] = useState('');
  const [screenshotCaption, setScreenshotCaption] = useState('');

  const [categoryFilter, setCategoryFilter] = useState<'all' | DiaryCategory>('all');
  const [lightboxItem, setLightboxItem] = useState<LightboxItem | null>(null);
  const [isNewPlaythroughOpen, setIsNewPlaythroughOpen] = useState(false);

  useEffect(() => {
    if (activePlaythrough) {
      setWhereDraft(activePlaythrough.whereILeftOff);
      setGoalDraft(activePlaythrough.nextGoal || '');
      setHoursDraft(activePlaythrough.hoursPlayed);
      setIsEditingWhere(false);
    }
  }, [activePlaythrough]);

  const presetScenes: { id: ScreenshotSceneId; label: string }[] = [
    {
      id: 'elden-siofra',
      label: t('Cielo stellato di Siofra', 'Starry sky of Siofra'),
    },
    {
      id: 'elden-haligtree',
      label: t('Rami dorati di Elphael', 'Golden boughs of Elphael'),
    },
    {
      id: 'hollow-city-of-tears',
      label: t('Vetrata Città delle Lacrime', 'City of Tears stained glass'),
    },
    {
      id: 'bg3-shadowlands',
      label: t('Varco nella Coltre Oscura', 'Threshold in the Shadowfell'),
    },
    {
      id: 'disco-martinaise',
      label: t('Costa di Martinaise al tramonto', 'Martinaise coast at sunset'),
    },
    {
      id: 'cyberpunk-dogtown',
      label: t('Piramide neon di Dogtown', 'Dogtown neon pyramid'),
    },
    {
      id: 'zelda-sky-islands',
      label: t('Arcipelago Celeste all’alba', 'Sky Archipelago at dawn'),
    },
    {
      id: 'hades-asphodel',
      label: t('Radura vulcanica d’Asfodelo', 'Volcanic glade of Asphodel'),
    },
  ];

  if (!game || !activePlaythrough) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="font-serif text-2xl italic text-white">
          {t(
            'Scheda videogioco non trovata nell’archivio',
            'Video game card not found in archive'
          )}
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'library' })}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-black"
        >
          <IconArrowLeft className="h-4 w-4" />
          <span>{t('Torna alla tua libreria', 'Back to your library')}</span>
        </button>
      </div>
    );
  }

  const handleSaveWhereILeftOff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whereDraft.trim()) return;
    updateWhereILeftOff(
      game.id,
      activePlaythrough.id,
      whereDraft,
      goalDraft,
      Number(hoursDraft) || activePlaythrough.hoursPlayed
    );
    setIsEditingWhere(false);
    setWhereSavedFeedback(true);
    setTimeout(() => setWhereSavedFeedback(false), 2400);
  };

  const handleQuickAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;

    const finalCategory: DiaryCategory = attachScreenshot
      ? 'screenshot'
      : selectedCategory;

    addDiaryEntry({
      gameId: game.id,
      playthroughId: activePlaythrough.id,
      content: noteContent,
      title: noteTitle.trim() || undefined,
      category: finalCategory,
      locationOrCharacter: noteLocation.trim() || undefined,
      screenshotSceneId: attachScreenshot ? screenshotSceneId : undefined,
      customScreenshotUrl:
        attachScreenshot && customScreenshotUrl.trim()
          ? customScreenshotUrl.trim()
          : undefined,
      screenshotCaption:
        attachScreenshot && screenshotCaption.trim()
          ? screenshotCaption.trim()
          : undefined,
    });

    setNoteContent('');
    setNoteTitle('');
    setNoteLocation('');
    setCustomScreenshotUrl('');
    setScreenshotCaption('');
    setAttachScreenshot(false);
    setSelectedCategory('note');
  };

  const filteredEntries = useMemo(() => {
    const list = activePlaythrough.entries.filter(
      (entry) => categoryFilter === 'all' || entry.category === categoryFilter
    );
    return [...list].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [activePlaythrough.entries, categoryFilter]);

  const gameActivities = useMemo(
    () => activities.filter((act) => act.gameId === game.id).slice(0, 8),
    [activities, game.id]
  );

  const statuses: GameStatus[] = [
    'in_progress',
    'not_started',
    'on_hold',
    'completed',
    'dropped',
  ];

  const diaryFontClass = preferences.serifDiaryFont
    ? 'diary-prose'
    : 'diary-prose-sans';

  return (
    <div className="relative min-h-screen pb-24">
      {/* HERO CINEMATOGRAFICO */}
      <section className="relative overflow-hidden border-b border-white/[0.08] pt-6 pb-10 lg:pt-10 lg:pb-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-30 blur-2xl scale-110"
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

        {preferences.ambientGlow && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/4 z-0 h-[440px] w-[780px] rounded-full blur-[140px] transition-all duration-700"
            style={{
              backgroundColor: game.dominantColor,
              opacity: 0.34,
            }}
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-t from-[#09090c] via-[#09090c]/80 to-[#09090c]/40"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate({ page: 'library' })}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition hover:border-white/25 hover:text-white"
            >
              <IconArrowLeft className="h-4 w-4" />
              <span>{t('La mia libreria', 'My Library')}</span>
            </button>

            <div className="flex items-center gap-2">
              <label
                htmlFor="game-status-select"
                className="text-xs text-archive-muted"
              >
                {t('Stato in libreria:', 'Library status:')}
              </label>
              <select
                id="game-status-select"
                value={game.status}
                onChange={(e) =>
                  updateGameStatus(game.id, e.target.value as GameStatus)
                }
                className="rounded-xl border border-white/15 bg-[#12121a]/90 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md focus:border-amber-400/60 focus:outline-none"
              >
                {statuses.map((st) => (
                  <option key={st} value={st} className="bg-[#12121a] text-white">
                    {STATUS_LABELS_I18N[st][language]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-7 md:flex-row md:items-end">
            <div className="poster-sheen mx-auto aspect-[2/3] w-44 shrink-0 overflow-hidden rounded-2xl border border-white/20 shadow-poster sm:w-52 md:mx-0">
              <GameCoverArt
                theme={game.coverTheme}
                title={game.title}
                developer={game.developer}
                releaseYear={game.releaseYear}
                dominantColor={game.dominantColor}
                secondaryColor={game.secondaryColor}
                customCoverUrl={game.customCoverUrl}
                variant="hero"
                className="h-full w-full"
              />
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge status={game.status} />
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-200">
                  {game.platform}
                </span>
                <span className="text-xs text-archive-muted">
                  {game.developer} • {game.releaseYear}
                </span>
              </div>

              <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {game.title}
              </h1>

              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
                {game.synopsis}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {game.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs text-archive-muted"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* BARRA MULTI-PLAYTHROUGH */}
          <div className="mt-9 rounded-2xl border border-white/10 bg-[#111118]/90 p-4 backdrop-blur-xl">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
                  <IconLayers className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                    {t('Archivio Multi-Playthrough', 'Multi-Playthrough Archive')} (
                    {game.playthroughs.length}{' '}
                    {game.playthroughs.length === 1
                      ? t('partita', 'playthrough')
                      : t('partite', 'playthroughs')}
                    )
                  </p>
                  <p className="text-xs text-archive-muted">
                    {t(
                      'Seleziona una run per visualizzare il suo punto di ripresa e i suoi ricordi dedicati:',
                      'Select a run to view its dedicated resume point and diary memories:'
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {game.playthroughs.map((pt) => {
                  const isSelected = pt.id === activePlaythrough.id;
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => selectPlaythrough(game.id, pt.id)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                        isSelected
                          ? 'border-amber-400/60 bg-amber-500/20 text-white shadow-amber-glow'
                          : 'border-white/10 bg-white/[0.03] text-archive-muted hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <span>{pt.name}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                          isSelected
                            ? 'bg-amber-400/25 text-amber-200'
                            : 'bg-white/5 text-archive-subtle'
                        }`}
                      >
                        {pt.hoursPlayed}h • {pt.entries.length}{' '}
                        {t('note', 'notes')}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setIsNewPlaythroughOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-indigo-400/40 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-200 transition hover:border-indigo-400 hover:bg-indigo-500/20"
                >
                  <IconPlus className="h-3.5 w-3.5" />
                  <span>{t('Nuova Run', 'New Run')}</span>
                </button>
              </div>
            </div>

            {activePlaythrough.buildOrStyle && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3 text-xs text-archive-muted">
                <span>
                  {t('Configurazione partita attiva:', 'Active playthrough loadout:')}{' '}
                  <strong className="font-medium text-slate-200">
                    {activePlaythrough.buildOrStyle}
                  </strong>
                </span>
                <span>
                  {t('Ultimo aggiornamento:', 'Last updated:')}{' '}
                  <time dateTime={activePlaythrough.updatedAt}>
                    {formatLocalizedDate(activePlaythrough.updatedAt, language)}
                  </time>
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CORPO PRINCIPALE */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* COLONNA PRINCIPALE (8 col) */}
          <div className="space-y-8 lg:col-span-8">
            {/* BOX "DOVE MI ERO FERMATO" MODIFICABILE INLINE */}
            <section
              aria-label={t('Promemoria Dove mi ero fermato', 'Where I left off reminder')}
              className="glass-panel-memory rounded-3xl p-6 sm:p-7 shadow-glass"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                    <IconCompass className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold uppercase tracking-wider text-amber-300">
                        {t('Dove mi ero fermato', 'Where I left off')}
                      </h2>
                      {whereSavedFeedback && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                          <IconCheck className="h-3 w-3" />
                          {t('Salvato', 'Saved')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-amber-100/70">
                      {activePlaythrough.name} • {activePlaythrough.hoursPlayed}{' '}
                      {t('ore registrate', 'hours logged')}
                    </p>
                  </div>
                </div>

                {!isEditingWhere && (
                  <button
                    type="button"
                    onClick={() => setIsEditingWhere(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/30 bg-amber-500/15 px-3.5 py-2 text-xs font-medium text-amber-100 transition hover:bg-amber-500/25"
                  >
                    <IconEdit className="h-3.5 w-3.5" />
                    <span>
                      {t('Aggiorna punto di ripresa', 'Update resume point')}
                    </span>
                  </button>
                )}
              </div>

              {!isEditingWhere ? (
                <div className="mt-4">
                  <p
                    className={`text-base sm:text-lg text-amber-50/95 ${diaryFontClass} ${
                      preferences.serifDiaryFont ? 'italic' : ''
                    }`}
                  >
                    “{activePlaythrough.whereILeftOff}”
                  </p>

                  {activePlaythrough.nextGoal && (
                    <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300/15 bg-black/30 px-4 py-2.5 text-xs text-amber-200/90">
                      <span className="font-semibold uppercase tracking-wider text-amber-300 shrink-0">
                        {t('Prossimo obiettivo:', 'Next objective:')}
                      </span>
                      <span>{activePlaythrough.nextGoal}</span>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSaveWhereILeftOff} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-amber-200">
                      {t(
                        'Punto esatto, posizione o contesto narrativo per quando riprenderai la partita:',
                        'Exact spot, location, or narrative context for when you resume this playthrough:'
                      )}
                    </label>
                    <textarea
                      rows={3}
                      value={whereDraft}
                      onChange={(e) => setWhereDraft(e.target.value)}
                      className={`mt-1.5 w-full rounded-xl border border-amber-400/40 bg-black/55 p-3.5 text-sm text-white focus:border-amber-300 focus:outline-none ${diaryFontClass}`}
                      placeholder={t(
                        'Scrivi dove ti trovi, chi devi incontrare o cosa stavi preparando...',
                        'Write where you are, who you need to meet, or what you were preparing...'
                      )}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-amber-200/80">
                        {t(
                          'Prossimo passo immediato (opzionale)',
                          'Immediate next step (optional)'
                        )}
                      </label>
                      <input
                        type="text"
                        value={goalDraft}
                        onChange={(e) => setGoalDraft(e.target.value)}
                        placeholder={t(
                          'Es. Parlare con Millicent dopo il boss',
                          'e.g. Talk to Millicent after the boss'
                        )}
                        className="mt-1 w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-amber-200/80">
                        {t('Ore giocate nella run', 'Hours played in run')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={hoursDraft}
                        onChange={(e) => setHoursDraft(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setWhereDraft(activePlaythrough.whereILeftOff);
                        setGoalDraft(activePlaythrough.nextGoal || '');
                        setHoursDraft(activePlaythrough.hoursPlayed);
                        setIsEditingWhere(false);
                      }}
                      className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-slate-300 hover:text-white"
                    >
                      {t('Annulla', 'Cancel')}
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-black shadow-amber-glow hover:bg-amber-400"
                    >
                      <IconCheck className="h-4 w-4" />
                      <span>{t('Salva promemoria', 'Save reminder')}</span>
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* COMPOSER DIARIO SENZA ATTRITO */}
            <section
              aria-label={t(
                'Scrivi un nuovo ricordo nel diario',
                'Write a new memory in the diary'
              )}
              className="glass-panel rounded-3xl p-6 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-amber-300">
                    <IconFeather className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      {t(
                        'Annota un ricordo nel diario',
                        'Jot down a memory in your diary'
                      )}
                    </h2>
                    <p className="text-xs text-archive-muted">
                      {t(
                        'Scrivi liberamente: nessun titolo o tag è obbligatorio.',
                        'Write freely: no title or tag is mandatory.'
                      )}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowOptionalFields((prev) => !prev)}
                  className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-archive-muted transition hover:border-white/25 hover:text-white"
                >
                  {showOptionalFields
                    ? t('Nascondi dettagli opzionali', 'Hide optional details')
                    : t(
                        '+ Titolo, Luogo o Screenshot (Opzionali)',
                        '+ Title, Place, or Screenshot (Optional)'
                      )}
                </button>
              </div>

              <form onSubmit={handleQuickAddEntry} className="mt-4 space-y-4">
                <textarea
                  rows={3}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder={t(
                    `Scrivi un pensiero, un indizio, una citazione o cosa è appena successo in ${game.title}...`,
                    `Write a thought, a clue, a quote, or what just happened in ${game.title}...`
                  )}
                  className={`w-full rounded-2xl border border-white/15 bg-black/45 p-4 text-sm sm:text-base text-white placeholder:font-sans placeholder:text-archive-subtle focus:border-amber-400/60 focus:outline-none ${diaryFontClass}`}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] text-archive-subtle">
                      {t('Tag opzionale:', 'Optional tag:')}
                    </span>
                    {(
                      [
                        'note',
                        'event',
                        'reminder',
                        'lore',
                        'screenshot',
                      ] as DiaryCategory[]
                    ).map((cat) => {
                      const active =
                        (attachScreenshot && cat === 'screenshot') ||
                        (!attachScreenshot && selectedCategory === cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat);
                            if (cat === 'screenshot') {
                              setAttachScreenshot(true);
                              setShowOptionalFields(true);
                            } else {
                              setAttachScreenshot(false);
                            }
                          }}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                            active
                              ? DIARY_CATEGORY_STYLES[cat]
                              : 'border-white/[0.07] bg-white/[0.02] text-archive-muted hover:text-white'
                          }`}
                        >
                          {DIARY_CATEGORY_LABELS_I18N[cat][language]}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="submit"
                    disabled={!noteContent.trim()}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-black shadow-amber-glow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <IconBookmark className="h-4 w-4" />
                    <span>
                      {t('Custodisci nel diario', 'Save to diary')}
                    </span>
                  </button>
                </div>

                {showOptionalFields && (
                  <div className="space-y-4 rounded-2xl border border-white/10 bg-black/30 p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs text-archive-muted">
                          {t('Titolo breve (opzionale)', 'Short title (optional)')}
                        </label>
                        <input
                          type="text"
                          value={noteTitle}
                          onChange={(e) => setNoteTitle(e.target.value)}
                          placeholder={t(
                            "Es. L'incontro sulla balconata...",
                            'e.g. The meeting on the balcony...'
                          )}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-400/50 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-archive-muted">
                          {t(
                            'Luogo o Personaggio (opzionale)',
                            'Location or Character (optional)'
                          )}
                        </label>
                        <input
                          type="text"
                          value={noteLocation}
                          onChange={(e) => setNoteLocation(e.target.value)}
                          placeholder="Elphael • Millicent"
                          className="mt-1 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-400/50 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="border-t border-white/[0.07] pt-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-200">
                        <input
                          type="checkbox"
                          checked={attachScreenshot}
                          onChange={(e) => setAttachScreenshot(e.target.checked)}
                          className="rounded border-white/20 bg-black text-amber-500 focus:ring-0"
                        />
                        <IconCamera className="h-4 w-4 text-purple-300" />
                        <span>
                          {t(
                            'Allega uno screenshot al ricordo (apribile in Lightbox)',
                            'Attach a screenshot to this memory (opens in Lightbox)'
                          )}
                        </span>
                      </label>

                      {attachScreenshot && (
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-[11px] text-archive-muted">
                              {t(
                                'Scena artistica predefinita',
                                'Preset artistic scene'
                              )}
                            </label>
                            <select
                              value={screenshotSceneId}
                              onChange={(e) =>
                                setScreenshotSceneId(
                                  e.target.value as ScreenshotSceneId
                                )
                              }
                              className="mt-1 w-full rounded-xl border border-white/15 bg-[#12121a] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                            >
                              {presetScenes.map((sc) => (
                                <option key={sc.id} value={sc.id}>
                                  {sc.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] text-archive-muted">
                              {t(
                                'Oppure incolla URL immagine esterno (opzionale)',
                                'Or paste external image URL (optional)'
                              )}
                            </label>
                            <input
                              type="url"
                              value={customScreenshotUrl}
                              onChange={(e) =>
                                setCustomScreenshotUrl(e.target.value)
                              }
                              placeholder="https://..."
                              className="mt-1 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[11px] text-archive-muted">
                              {t(
                                'Didascalia dello screenshot (opzionale)',
                                'Screenshot caption (optional)'
                              )}
                            </label>
                            <input
                              type="text"
                              value={screenshotCaption}
                              onChange={(e) =>
                                setScreenshotCaption(e.target.value)
                              }
                              placeholder={t(
                                'Es. Uno scorcio catturato prima dello scontro...',
                                'e.g. A view captured right before the boss fight...'
                              )}
                              className="mt-1 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </form>
            </section>

            {/* CRONOLOGIA VERTICALE DEI RICORDI (TIMELINE / SCRAPBOOK) */}
            <section
              aria-label={t(
                'Cronologia ricordi del diario',
                'Diary memories timeline'
              )}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-bold text-white">
                    {t('Diario della Partita', 'Playthrough Diary')} (
                    {activePlaythrough.entries.length})
                  </h2>
                  <p className="text-xs text-archive-muted">
                    {t('Ricordi custoditi in', 'Memories archived in')}{' '}
                    <span className="text-slate-300 font-medium">
                      {activePlaythrough.name}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      categoryFilter === 'all'
                        ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                        : 'border-white/10 bg-white/[0.02] text-archive-muted hover:text-white'
                    }`}
                  >
                    {t('Tutti', 'All')}
                  </button>
                  {(
                    [
                      'note',
                      'reminder',
                      'event',
                      'lore',
                      'screenshot',
                    ] as DiaryCategory[]
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        categoryFilter === cat
                          ? DIARY_CATEGORY_STYLES[cat]
                          : 'border-white/10 bg-white/[0.02] text-archive-muted hover:text-white'
                      }`}
                    >
                      {DIARY_CATEGORY_LABELS_I18N[cat][language]}
                    </button>
                  ))}
                </div>
              </div>

              {filteredEntries.length === 0 ? (
                <div className="glass-panel mt-6 rounded-2xl p-10 text-center">
                  <p className="font-serif text-lg italic text-slate-300">
                    {t(
                      'Questa pagina del diario è ancora bianca.',
                      'This diary page is still blank.'
                    )}
                  </p>
                  <p className="mt-1 text-xs text-archive-muted">
                    {t(
                      'Scrivi una nota libera qui sopra per conservare il primo ricordo di questa partita.',
                      'Write a freeform note above to preserve the first memory of this playthrough.'
                    )}
                  </p>
                </div>
              ) : (
                <div className="relative mt-6 space-y-6 before:absolute before:bottom-4 before:left-4 before:top-4 before:w-px before:bg-gradient-to-b before:from-amber-400/50 before:via-white/15 before:to-transparent sm:before:left-6">
                  {filteredEntries.map((entry) => {
                    const catBadge = DIARY_CATEGORY_STYLES[entry.category];
                    const catLabel =
                      DIARY_CATEGORY_LABELS_I18N[entry.category][language];
                    const hasVisual =
                      Boolean(entry.screenshotSceneId) ||
                      Boolean(entry.customScreenshotUrl);

                    return (
                      <article
                        key={entry.id}
                        className="relative pl-11 sm:pl-16"
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute left-2.5 top-5 flex h-3.5 w-3.5 items-center justify-center rounded-full border sm:left-4 ${
                            entry.isPinned
                              ? 'border-amber-300 bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]'
                              : 'border-white/30 bg-[#14141d]'
                          }`}
                        />

                        <div
                          className={`glass-panel rounded-2xl p-5 sm:p-6 transition ${
                            entry.isPinned
                              ? 'border-amber-400/35 bg-gradient-to-br from-amber-500/[0.06] to-[#14141d]/90'
                              : 'hover:border-white/20'
                          }`}
                        >
                          <header className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-md border px-2.5 py-0.5 text-[11px] font-medium ${catBadge}`}
                              >
                                {catLabel}
                              </span>

                              {entry.locationOrCharacter && (
                                <span className="rounded-md bg-white/[0.04] px-2.5 py-0.5 text-xs text-slate-300">
                                  {entry.locationOrCharacter}
                                </span>
                              )}

                              {entry.isPinned && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                                  <IconPin className="h-3 w-3" />
                                  {t('In evidenza', 'Pinned')}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <time
                                dateTime={entry.createdAt}
                                className="text-xs text-archive-subtle"
                              >
                                {formatLocalizedDate(entry.createdAt, language)}
                              </time>

                              <button
                                type="button"
                                onClick={() =>
                                  togglePinDiaryEntry(
                                    game.id,
                                    activePlaythrough.id,
                                    entry.id
                                  )
                                }
                                title={
                                  entry.isPinned
                                    ? t('Rimuovi dall’evidenza', 'Unpin memory')
                                    : t(
                                        'Fissa in alto nel diario',
                                        'Pin to top of diary'
                                      )
                                }
                                className={`rounded-lg p-1.5 transition ${
                                  entry.isPinned
                                    ? 'text-amber-300 hover:bg-amber-500/15'
                                    : 'text-archive-subtle hover:bg-white/5 hover:text-white'
                                }`}
                              >
                                <IconPin className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  deleteDiaryEntry(
                                    game.id,
                                    activePlaythrough.id,
                                    entry.id
                                  )
                                }
                                title={t(
                                  'Elimina nota dal diario',
                                  'Delete diary note'
                                )}
                                className="rounded-lg p-1.5 text-archive-subtle transition hover:bg-rose-500/15 hover:text-rose-300"
                              >
                                <IconTrash className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </header>

                          {entry.title && (
                            <h3 className="mt-3 text-lg font-semibold text-white">
                              {entry.title}
                            </h3>
                          )}

                          <p
                            className={`mt-2.5 whitespace-pre-line text-base text-slate-200 ${diaryFontClass}`}
                          >
                            {entry.content}
                          </p>

                          {hasVisual && (
                            <figure className="mt-4 overflow-hidden rounded-xl border border-white/15 bg-black/50">
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() =>
                                  setLightboxItem({
                                    title:
                                      entry.title ||
                                      `${t('Screenshot da', 'Screenshot from')} ${game.title}`,
                                    caption:
                                      entry.screenshotCaption || entry.content,
                                    gameTitle: game.title,
                                    dateLabel: formatLocalizedDate(
                                      entry.createdAt,
                                      language
                                    ),
                                    sceneId: entry.screenshotSceneId,
                                    customUrl: entry.customScreenshotUrl,
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    setLightboxItem({
                                      title:
                                        entry.title ||
                                        `${t('Screenshot da', 'Screenshot from')} ${game.title}`,
                                      caption:
                                        entry.screenshotCaption || entry.content,
                                      gameTitle: game.title,
                                      dateLabel: formatLocalizedDate(
                                        entry.createdAt,
                                        language
                                      ),
                                      sceneId: entry.screenshotSceneId,
                                      customUrl: entry.customScreenshotUrl,
                                    });
                                  }
                                }}
                                className="group relative aspect-video w-full cursor-zoom-in overflow-hidden"
                              >
                                <ScreenshotArt
                                  sceneId={entry.screenshotSceneId}
                                  customUrl={entry.customScreenshotUrl}
                                  title={entry.title || game.title}
                                  className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
                                />
                                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                                  <span className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-black/75 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md">
                                    <IconExpand className="h-4 w-4 text-amber-300" />
                                    <span>
                                      {t(
                                        'Apri Lightbox a schermo intero',
                                        'Open full-screen Lightbox'
                                      )}
                                    </span>
                                  </span>
                                </div>
                              </div>

                              {entry.screenshotCaption && (
                                <figcaption className="border-t border-white/10 px-4 py-2.5 font-serif text-xs italic text-archive-muted">
                                  {entry.screenshotCaption}
                                </figcaption>
                              )}
                            </figure>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* COLONNA LATERALE (4 col) */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                  {t('Dettagli Partita Attiva', 'Active Playthrough Details')}
                </h3>
                <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-archive-muted">
                  ID: {activePlaythrough.id}
                </span>
              </div>

              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex justify-between border-b border-white/[0.06] pb-2">
                  <dt className="text-archive-muted">
                    {t('Nome Run', 'Run Name')}
                  </dt>
                  <dd className="font-medium text-white text-right">
                    {activePlaythrough.name}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-white/[0.06] pb-2">
                  <dt className="text-archive-muted">
                    {t('Tempo investito', 'Time Invested')}
                  </dt>
                  <dd className="font-medium text-amber-200">
                    {activePlaythrough.hoursPlayed} {t('ore', 'hours')}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-white/[0.06] pb-2">
                  <dt className="text-archive-muted">
                    {t('Ricordi salvati', 'Saved Memories')}
                  </dt>
                  <dd className="font-medium text-white">
                    {activePlaythrough.entries.length}{' '}
                    {t('annotazioni', 'entries')}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-archive-muted">
                    {t('Iniziata il', 'Started on')}
                  </dt>
                  <dd className="text-slate-300">
                    {formatLocalizedDate(activePlaythrough.startedAt, language)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IconActivity className="h-4 w-4 text-indigo-300" />
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-white">
                    {t(
                      'Cronologia Attività del Titolo',
                      'Title Activity History'
                    )}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'activity' })}
                  className="text-[11px] text-indigo-300 hover:underline"
                >
                  {t('Vedi tutte →', 'View all →')}
                </button>
              </div>

              {gameActivities.length === 0 ? (
                <p className="mt-4 text-xs text-archive-muted">
                  {t(
                    'Nessuna attività recente registrata per questo titolo.',
                    'No recent activity recorded for this title.'
                  )}
                </p>
              ) : (
                <ul className="mt-4 space-y-3.5">
                  {gameActivities.map((act) => (
                    <li
                      key={act.id}
                      className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between text-[10px] text-archive-subtle">
                        <span className="font-medium text-amber-300/90">
                          {act.sourceLabel || t('Archivio', 'Archive')}
                        </span>
                        <time dateTime={act.timestamp}>
                          {formatLocalizedDate(act.timestamp, language)}
                        </time>
                      </div>
                      <p className="mt-1 font-medium text-slate-200">
                        {act.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-archive-muted">
                        {act.detail}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-amber-400/20 bg-amber-500/[0.04] p-4 text-xs text-archive-muted">
              <div className="flex items-center gap-1.5 font-medium text-amber-200">
                <IconSparkle className="h-3.5 w-3.5" />
                <span>{t('Consiglio d’archivio', 'Archive Tip')}</span>
              </div>
              <p className="mt-1.5 leading-relaxed">
                {t(
                  'Puoi passare da una partita all’altra in qualsiasi momento dalla barra Multi-Playthrough in alto senza perdere alcuna nota.',
                  'You can switch between playthroughs anytime using the Multi-Playthrough bar at the top without losing any notes.'
                )}
              </p>
            </div>
          </aside>
        </div>
      </div>

      <LightboxModal
        item={lightboxItem}
        onClose={() => setLightboxItem(null)}
      />

      <NewPlaythroughModal
        isOpen={isNewPlaythroughOpen}
        gameTitle={game.title}
        onClose={() => setIsNewPlaythroughOpen(false)}
        onCreate={(data) =>
          createPlaythrough({
            gameId: game.id,
            ...data,
          })
        }
      />
    </div>
  );
};
