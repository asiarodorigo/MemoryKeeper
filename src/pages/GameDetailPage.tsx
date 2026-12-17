import React, { useEffect, useMemo, useState } from 'react';
import {
  IconActivity,
  IconArrowLeft,
  IconBookmark,
  IconCamera,
  IconCheck,
  IconCompass,
  IconEdit,
  IconEyeOff,
  IconExpand,
  IconFeather,
  IconLayers,
  IconLock,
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
  COMMUNITY_COMMENTS_I18N,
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

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return `var(--accent-primary)`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `var(--accent-primary)`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getReadableAccent(hex: string, isLight: boolean): string {
  if (!isLight) return hex;
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return '#784b10';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#784b10';
  // Scurisce il colore dominante su sfondo pergamena mantenendone la tinta cromatica
  const factor = 0.56;
  const dr = Math.round(r * factor);
  const dg = Math.round(g * factor);
  const db = Math.round(b * factor);
  return `rgb(${dr}, ${dg}, ${db})`;
}

export const GameDetailPage: React.FC<GameDetailPageProps> = ({ gameId }) => {
  const {
    games,
    activities,
    communityComments,
    profile,
    preferences,
    language,
    authMode,
    t,
    navigate,
    updateGameStatus,
    selectPlaythrough,
    createPlaythrough,
    updateWhereILeftOff,
    addDiaryEntry,
    togglePinDiaryEntry,
    deleteDiaryEntry,
    addCommunityComment,
  } = useMemoryKeeper();
  const communityText = (key: keyof typeof COMMUNITY_COMMENTS_I18N) =>
    COMMUNITY_COMMENTS_I18N[key][language];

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
  const [communityDraft, setCommunityDraft] = useState('');
  const [communityHasSpoiler, setCommunityHasSpoiler] = useState(false);
  const [communitySpoilerContext, setCommunitySpoilerContext] = useState('');
  const [pendingSpoilerId, setPendingSpoilerId] = useState<string | null>(null);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<string>>(
    () => new Set()
  );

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
          className="mk-primary-button mt-6 inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold"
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

  const handleCommunitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!communityDraft.trim()) return;

    addCommunityComment({
      gameId: game?.id || gameId,
      content: communityDraft,
      isSpoiler: communityHasSpoiler,
      spoilerContext: communityHasSpoiler
        ? communitySpoilerContext
        : undefined,
    });
    setCommunityDraft('');
    setCommunityHasSpoiler(false);
    setCommunitySpoilerContext('');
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

  const gameCommunityComments = useMemo(
    () =>
      communityComments
        .filter((comment) => comment.gameId === game?.id)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
    [communityComments, game?.id]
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

  const dominant = game.dominantColor || '#c99b49';
  const secondary = game.secondaryColor || '#3a5445';
  const isLight = preferences.theme === 'light';
  const accentText = getReadableAccent(dominant, isLight);

  return (
    <div
      className="relative min-h-screen pb-24"
      style={
        {
          '--accent-memory': accentText,
          '--accent-memory-soft': hexToRgba(dominant, isLight ? 0.24 : 0.22),
          '--border-memory': hexToRgba(dominant, isLight ? 0.55 : 0.45),
        } as React.CSSProperties
      }
    >
      {/* HERO CINEMATOGRAFICO */}
      <section className="force-dark-context relative overflow-hidden border-b border-archive-border pt-6 pb-10 lg:pt-10 lg:pb-14">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-0 blur-2xl scale-110 ${
            isLight ? 'opacity-35' : 'opacity-30'
          }`}
        >
          <GameCoverArt
            theme={game.coverTheme}
            title={game.title}
            dominantColor={dominant}
            secondaryColor={secondary}
            customCoverUrl={game.customCoverUrl}
            variant="hero"
            className="h-full w-full"
          />
        </div>

        {preferences.ambientGlow && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/4 z-0 h-[440px] w-[780px] rounded-full blur-[140px] transition-all duration-700"
              style={{
                backgroundColor: dominant,
                opacity: isLight ? 0.32 : 0.42,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-1/4 z-0 h-[340px] w-[540px] rounded-full blur-[130px] transition-all duration-700"
              style={{
                backgroundColor: secondary,
                opacity: isLight ? 0.22 : 0.28,
              }}
            />
          </>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background: isLight
              ? `linear-gradient(to top, #120f0b 0%, rgba(27, 22, 16, 0.72) 42%, rgba(36, 28, 18, 0.42) 72%, ${hexToRgba(
                  dominant,
                  0.2
                )} 100%)`
              : `linear-gradient(to top, #09090c 0%, rgba(9, 9, 12, 0.82) 55%, ${hexToRgba(
                  dominant,
                  0.22
                )} 100%)`,
          }}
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
                style={{
                  backgroundColor: 'rgba(9, 9, 12, 0.78)',
                  borderColor: 'var(--border-strong)',
                  color: '#f5f1e8',
                  colorScheme: 'dark',
                }}
                className="rounded-xl border px-3 py-1.5 text-xs font-medium backdrop-blur-md focus:outline-none"
              >
                {statuses.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS_I18N[st][language]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-7 md:flex-row md:items-end">
            <div
              className="poster-sheen mx-auto aspect-[2/3] w-44 shrink-0 overflow-hidden rounded-2xl border sm:w-52 md:mx-0"
              style={{
                borderColor: hexToRgba(dominant, 0.5),
                boxShadow: `0 22px 48px -12px ${hexToRgba(dominant, 0.55)}`,
              }}
            >
              <GameCoverArt
                theme={game.coverTheme}
                title={game.title}
                developer={game.developer}
                releaseYear={game.releaseYear}
                dominantColor={dominant}
                secondaryColor={secondary}
                customCoverUrl={game.customCoverUrl}
                variant="hero"
                className="h-full w-full"
              />
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge status={game.status} />
                <span
                  className="rounded-full border px-3 py-1 text-xs font-medium text-slate-100"
                  style={{
                    borderColor: hexToRgba(dominant, 0.4),
                    backgroundColor: hexToRgba(dominant, 0.16),
                  }}
                >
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
                    className="rounded-lg border px-2.5 py-1 text-xs text-slate-200"
                    style={{
                      borderColor: hexToRgba(dominant, 0.28),
                      backgroundColor: hexToRgba(dominant, 0.1),
                    }}
                  >
                    {genre}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* BARRA MULTI-PLAYTHROUGH */}
          <div
            className="mt-9 rounded-2xl border bg-[#111118]/90 p-4 backdrop-blur-xl"
            style={{ borderColor: hexToRgba(dominant, 0.3) }}
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
                  style={{
                    borderColor: hexToRgba(dominant, 0.4),
                    backgroundColor: hexToRgba(dominant, 0.18),
                    color: accentText,
                  }}
                >
                  <IconLayers className="h-4 w-4" />
                </span>
                <div>
                  <p
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: accentText }}
                  >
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
                      style={
                        isSelected
                          ? {
                              borderColor: hexToRgba(dominant, 0.75),
                              backgroundColor: hexToRgba(dominant, 0.22),
                              boxShadow: `0 10px 28px -10px ${hexToRgba(dominant, 0.65)}`,
                            }
                          : undefined
                      }
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                        isSelected
                          ? 'text-white'
                          : 'border-white/10 bg-white/[0.03] text-archive-muted hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <span>{pt.name}</span>
                      <span
                        style={
                          isSelected
                            ? {
                                backgroundColor: hexToRgba(dominant, 0.32),
                                color: isLight ? '#1e160e' : '#ffffff',
                              }
                            : undefined
                        }
                        className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                          isSelected ? '' : 'bg-white/5 text-archive-subtle'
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
                  style={{
                    borderColor: hexToRgba(dominant, 0.5),
                    backgroundColor: hexToRgba(dominant, 0.14),
                    color: accentText,
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed px-3 py-2 text-xs font-medium transition hover:brightness-110"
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
              className="mk-bookmark-card glass-panel-memory rounded-3xl p-6 sm:p-7 shadow-glass"
              style={{
                background: `linear-gradient(145deg, ${hexToRgba(dominant, 0.22)} 0%, var(--bg-card) 100%)`,
                borderColor: hexToRgba(dominant, 0.45),
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: hexToRgba(dominant, 0.22),
                      color: accentText,
                    }}
                  >
                    <IconCompass className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2
                        className="text-sm font-bold uppercase tracking-wider"
                        style={{ color: accentText }}
                      >
                        {t('Dove mi ero fermato', 'Where I left off')}
                      </h2>
                      {whereSavedFeedback && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                          <IconCheck className="h-3 w-3" />
                          {t('Salvato', 'Saved')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-archive-muted">
                      {activePlaythrough.name} • {activePlaythrough.hoursPlayed}{' '}
                      {t('ore registrate', 'hours logged')}
                    </p>
                  </div>
                </div>

                {!isEditingWhere && (
                  <button
                    type="button"
                    onClick={() => setIsEditingWhere(true)}
                    style={{
                      borderColor: hexToRgba(dominant, 0.45),
                      backgroundColor: hexToRgba(dominant, 0.16),
                      color: accentText,
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition hover:brightness-110"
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
                    className={`text-base sm:text-lg text-archive-text ${diaryFontClass} ${
                      preferences.serifDiaryFont ? 'italic' : ''
                    }`}
                  >
                    “{activePlaythrough.whereILeftOff}”
                  </p>

                  {activePlaythrough.nextGoal && (
                    <div
                      className="mt-4 flex items-start gap-2 rounded-xl border px-4 py-2.5 text-xs text-archive-text"
                      style={{
                        borderColor: hexToRgba(dominant, 0.35),
                        backgroundColor: hexToRgba(dominant, 0.12),
                      }}
                    >
                      <span
                        className="shrink-0 font-semibold uppercase tracking-wider"
                        style={{ color: accentText }}
                      >
                        {t('Prossimo obiettivo:', 'Next objective:')}
                      </span>
                      <span>{activePlaythrough.nextGoal}</span>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSaveWhereILeftOff} className="mt-4 space-y-4">
                  <div>
                    <label
                      className="block text-xs font-medium"
                      style={{ color: accentText }}
                    >
                      {t(
                        'Punto esatto, posizione o contesto narrativo per quando riprenderai la partita:',
                        'Exact spot, location, or narrative context for when you resume this playthrough:'
                      )}
                    </label>
                    <textarea
                      rows={3}
                      value={whereDraft}
                      onChange={(e) => setWhereDraft(e.target.value)}
                      style={{ borderColor: hexToRgba(dominant, 0.5) }}
                      className={`mt-1.5 w-full rounded-xl border bg-black/55 p-3.5 text-sm text-white focus:outline-none ${diaryFontClass}`}
                      placeholder={t(
                        'Scrivi dove ti trovi, chi devi incontrare o cosa stavi preparando...',
                        'Write where you are, who you need to meet, or what you were preparing...'
                      )}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label
                        className="block text-xs font-medium"
                        style={{ color: accentText }}
                      >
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
                        style={{ borderColor: hexToRgba(dominant, 0.35) }}
                        className="mt-1 w-full rounded-xl border bg-black/45 px-3 py-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        className="block text-xs font-medium"
                        style={{ color: accentText }}
                      >
                        {t('Ore giocate nella run', 'Hours played in run')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={hoursDraft}
                        onChange={(e) => setHoursDraft(Number(e.target.value))}
                        style={{ borderColor: hexToRgba(dominant, 0.35) }}
                        className="mt-1 w-full rounded-xl border bg-black/45 px-3 py-2 text-xs text-white focus:outline-none"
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
                      className="rounded-xl border border-archive-border bg-archive-elevated px-3.5 py-2 text-xs text-archive-muted hover:text-archive-text"
                    >
                      {t('Annulla', 'Cancel')}
                    </button>
                    <button
                      type="submit"
                      style={{
                        backgroundColor: dominant,
                        color: '#09090c',
                        boxShadow: `0 10px 28px -8px ${hexToRgba(dominant, 0.65)}`,
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition hover:brightness-110"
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
              style={{ borderColor: hexToRgba(dominant, 0.28) }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border"
                    style={{
                      borderColor: hexToRgba(dominant, 0.35),
                      backgroundColor: hexToRgba(dominant, 0.16),
                      color: accentText,
                    }}
                  >
                    <IconFeather className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-archive-text">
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
                  style={{
                    borderColor: hexToRgba(dominant, 0.3),
                    color: accentText,
                  }}
                  className="rounded-xl border bg-archive-elevated px-3 py-1.5 text-xs font-medium transition hover:brightness-110"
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
                  style={{ borderColor: hexToRgba(dominant, 0.35) }}
                  className={`w-full rounded-2xl border bg-archive-elevated p-4 text-sm sm:text-base text-archive-text placeholder:font-sans placeholder:text-archive-muted focus:outline-none ${diaryFontClass}`}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] text-archive-muted">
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
                          style={
                            active
                              ? {
                                  borderColor: hexToRgba(dominant, 0.6),
                                  backgroundColor: hexToRgba(dominant, 0.2),
                                  color: accentText,
                                }
                              : undefined
                          }
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                            active
                              ? ''
                              : 'border-archive-border bg-archive-elevated text-archive-muted hover:text-archive-text'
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
                    style={{
                      backgroundColor: dominant,
                      color: '#09090c',
                      boxShadow: `0 10px 28px -8px ${hexToRgba(dominant, 0.6)}`,
                    }}
                    className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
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
                          className="mt-1 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-adaptive-primary focus:outline-none"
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
                          className="mt-1 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-adaptive-primary focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="border-t border-white/[0.07] pt-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-200">
                        <input
                          type="checkbox"
                          checked={attachScreenshot}
                          onChange={(e) => setAttachScreenshot(e.target.checked)}
                          className="rounded border-white/20 bg-black text-adaptive-primary focus:ring-0"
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
                              className="mt-1 w-full rounded-xl border px-3 py-2 text-xs focus:border-adaptive-primary focus:outline-none"
                            >
                              {presetScenes.map((sc) => (
                                <option key={sc.id} value={sc.id}>
                                  {sc.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {authMode === 'demo' ? (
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
                                className="mt-1 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-adaptive-primary focus:outline-none"
                              />
                            </div>
                          ) : (
                            <p className="self-end text-[11px] leading-relaxed text-archive-subtle">
                              {t(
                                'In modalità account puoi salvare la scena e la didascalia; il caricamento di immagini personali non è ancora disponibile.',
                                'In account mode, you can save the scene and caption; uploading personal images is not available yet.',
                              )}
                            </p>
                          )}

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
                              className="mt-1 w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-adaptive-primary focus:outline-none"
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
                  <h2 className="text-xl font-bold text-archive-text">
                    {t('Diario della Partita', 'Playthrough Diary')} (
                    {activePlaythrough.entries.length})
                  </h2>
                  <p className="text-xs text-archive-muted">
                    {t('Ricordi custoditi in', 'Memories archived in')}{' '}
                    <span
                      className="font-medium"
                      style={{ color: accentText }}
                    >
                      {activePlaythrough.name}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    style={
                      categoryFilter === 'all'
                        ? {
                            borderColor: hexToRgba(dominant, 0.55),
                            backgroundColor: hexToRgba(dominant, 0.18),
                            color: accentText,
                          }
                        : undefined
                    }
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      categoryFilter === 'all'
                        ? ''
                        : 'border-archive-border bg-archive-elevated text-archive-muted hover:text-archive-text'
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
                  ).map((cat) => {
                    const isCatActive = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        style={
                          isCatActive
                            ? {
                                borderColor: hexToRgba(dominant, 0.55),
                                backgroundColor: hexToRgba(dominant, 0.18),
                                color: accentText,
                              }
                            : undefined
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                          isCatActive
                            ? ''
                            : 'border-archive-border bg-archive-elevated text-archive-muted hover:text-archive-text'
                        }`}
                      >
                        {DIARY_CATEGORY_LABELS_I18N[cat][language]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredEntries.length === 0 ? (
                <div className="glass-panel mt-6 rounded-2xl p-10 text-center">
                  <p className="font-serif text-lg italic text-archive-text">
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
                <div className="relative mt-6 space-y-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-4 left-4 top-4 w-px sm:left-6"
                    style={{
                      background: `linear-gradient(to bottom, ${hexToRgba(
                        dominant,
                        0.7
                      )}, var(--border-glass), transparent)`,
                    }}
                  />
                  {filteredEntries.map((entry) => {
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
                          style={
                            entry.isPinned
                              ? {
                                  borderColor: dominant,
                                  backgroundColor: dominant,
                                  boxShadow: `0 0 10px ${hexToRgba(dominant, 0.85)}`,
                                }
                              : undefined
                          }
                          className={`absolute left-2.5 top-5 flex h-3.5 w-3.5 items-center justify-center rounded-full border sm:left-4 ${
                            entry.isPinned
                              ? ''
                              : 'border-archive-border bg-archive-surface'
                          }`}
                        />

                        <div
                          style={
                            entry.isPinned
                              ? {
                                  borderColor: hexToRgba(dominant, 0.45),
                                  background: `linear-gradient(135deg, ${hexToRgba(
                                    dominant,
                                    0.12
                                  )} 0%, var(--bg-card) 100%)`,
                                }
                              : undefined
                          }
                          className="glass-panel rounded-2xl p-5 sm:p-6 transition"
                        >
                          <header className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="rounded-md border px-2.5 py-0.5 text-[11px] font-medium"
                                style={{
                                  borderColor: hexToRgba(dominant, 0.4),
                                  backgroundColor: hexToRgba(dominant, 0.14),
                                  color: accentText,
                                }}
                              >
                                {catLabel}
                              </span>

                              {entry.locationOrCharacter && (
                                <span className="rounded-md border border-archive-border bg-archive-elevated px-2.5 py-0.5 text-xs text-archive-muted">
                                  {entry.locationOrCharacter}
                                </span>
                              )}

                              {entry.isPinned && (
                                <span
                                  className="inline-flex items-center gap-1 text-[11px] font-medium"
                                  style={{ color: accentText }}
                                >
                                  <IconPin className="h-3 w-3" />
                                  {t('In evidenza', 'Pinned')}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <time
                                dateTime={entry.createdAt}
                                className="text-xs text-archive-muted"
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
                                style={
                                  entry.isPinned
                                    ? { color: dominant }
                                    : undefined
                                }
                                className={`rounded-lg p-1.5 transition ${
                                  entry.isPinned
                                    ? 'hover:bg-archive-elevated'
                                    : 'text-archive-muted hover:bg-archive-elevated hover:text-archive-text'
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
                                className="rounded-lg p-1.5 text-archive-muted transition hover:bg-rose-500/15 hover:text-rose-400"
                              >
                                <IconTrash className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </header>

                          {entry.title && (
                            <h3 className="mt-3 text-lg font-semibold text-archive-text">
                              {entry.title}
                            </h3>
                          )}

                          <p
                            className={`mt-2.5 whitespace-pre-line text-base text-archive-text ${diaryFontClass}`}
                          >
                            {entry.content}
                          </p>

                          {hasVisual && (
                            <figure
                              className="mt-4 overflow-hidden rounded-xl border bg-black/50"
                              style={{ borderColor: hexToRgba(dominant, 0.3) }}
                            >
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
                                <div className="force-dark-context absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                                  <span className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-black/75 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md">
                                    <span style={{ color: dominant }}>
                                      <IconExpand className="h-4 w-4" />
                                    </span>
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

            <section
              aria-label={communityText('title')}
              className="space-y-5 rounded-3xl border p-5 sm:p-7"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p
                    className="text-[10px] font-semibold uppercase tracking-[0.2em]"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    {communityText('community')}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-semibold">
                    {communityText('title')}
                    <span className="ml-2 align-middle font-sans text-sm font-normal">
                      ({gameCommunityComments.length})
                    </span>
                  </h2>
                  <p
                    className="mt-1 text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {communityText('subtitle')}
                  </p>
                </div>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <IconFeather className="h-3.5 w-3.5" />
                  {communityText('community')}
                </span>
              </header>

              <form
                onSubmit={handleCommunitySubmit}
                className="space-y-3 rounded-2xl border p-4 sm:p-5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-fg)',
                    }}
                  >
                    {(profile.displayName || profile.nickname || '?')
                      .slice(0, 1)
                      .toLocaleUpperCase()}
                  </span>
                  <span className="font-medium">{profile.displayName}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {profile.nickname}
                  </span>
                  <span
                    className="ml-auto hidden sm:inline"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {communityText('composerTitle')}
                  </span>
                </div>

                <label className="sr-only" htmlFor="community-comment">
                  {communityText('placeholder')}
                </label>
                <textarea
                  id="community-comment"
                  rows={3}
                  required
                  value={communityDraft}
                  onChange={(e) => setCommunityDraft(e.target.value)}
                  placeholder={communityText('placeholder')}
                  className="w-full resize-y rounded-xl border px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                    outlineColor: 'var(--accent-primary)',
                  }}
                />

                <div
                  className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold">
                      <input
                        type="checkbox"
                        checked={communityHasSpoiler}
                        onChange={(e) =>
                          setCommunityHasSpoiler(e.target.checked)
                        }
                        className="h-4 w-4 rounded"
                        style={{ accentColor: 'var(--accent-primary)' }}
                      />
                      <IconEyeOff
                        className="h-4 w-4"
                      />
                      {communityText('spoilerCheckbox')}
                    </label>
                    {communityHasSpoiler && (
                      <div className="pl-6">
                        <label
                          className="sr-only"
                          htmlFor="community-spoiler-context"
                        >
                          {communityText('spoilerContext')}
                        </label>
                        <input
                          id="community-spoiler-context"
                          type="text"
                          value={communitySpoilerContext}
                          onChange={(e) =>
                            setCommunitySpoilerContext(e.target.value)
                          }
                          placeholder={communityText(
                            'spoilerContextPlaceholder'
                          )}
                          className="w-full rounded-lg border px-3 py-1.5 text-xs focus:outline-none sm:w-64"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        />
                      </div>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!communityDraft.trim()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      borderColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-fg)',
                    }}
                  >
                    <IconPlus className="h-4 w-4" />
                    {communityText('submit')}
                  </button>
                </div>
              </form>

              {gameCommunityComments.length === 0 ? (
                <p
                  className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {communityText('empty')}
                </p>
              ) : (
                <div className="space-y-3">
                  {gameCommunityComments.map((comment) => {
                    const isSpoilerHidden =
                      comment.isSpoiler &&
                      !revealedSpoilers.has(comment.id);

                    return (
                      <article
                        key={comment.id}
                        className="rounded-2xl border p-4 sm:p-5"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <header className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold"
                            style={{
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-primary-fg)',
                            }}
                          >
                            {(comment.authorName || comment.authorNickname)
                              .slice(0, 1)
                              .toLocaleUpperCase()}
                          </span>
                          <span className="font-semibold">
                            {comment.authorName}
                          </span>
                          <span style={{ color: 'var(--text-secondary)' }}>
                            {comment.authorNickname}
                          </span>
                          <time
                            className="ml-auto"
                            dateTime={comment.createdAt}
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {formatLocalizedDate(
                              comment.createdAt,
                              language,
                              true
                            )}
                          </time>
                          {comment.isSpoiler && (
                            <span
                              className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold"
                              style={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--accent-primary)',
                                color: 'var(--accent-primary)',
                              }}
                            >
                              <IconLock className="h-3 w-3" />
                              {communityText('spoilerBadge')}
                              {comment.spoilerContext &&
                                ` · ${comment.spoilerContext}`}
                            </span>
                          )}
                        </header>

                        <div className="relative mt-3 overflow-hidden rounded-xl">
                          <p
                            aria-hidden={isSpoilerHidden}
                            className="whitespace-pre-line text-sm leading-relaxed transition-[filter] duration-500"
                            style={{
                              color: 'var(--text-primary)',
                              filter: isSpoilerHidden
                                ? 'blur(7px)'
                                : 'blur(0)',
                              userSelect: isSpoilerHidden ? 'none' : 'text',
                            }}
                          >
                            {comment.content}
                          </p>
                          {isSpoilerHidden && (
                            <div
                              className="absolute inset-0 flex items-center justify-center p-3 text-center backdrop-blur-sm"
                              style={{
                                backgroundColor: 'var(--bg-surface)',
                                opacity: 0.94,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingSpoilerId(comment.id)
                                }
                                className="inline-flex max-w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition hover:brightness-105"
                                style={{
                                  backgroundColor: 'var(--bg-surface)',
                                  borderColor: 'var(--accent-primary)',
                                  color: 'var(--accent-primary)',
                                }}
                              >
                                <IconEyeOff className="h-4 w-4 shrink-0" />
                                <span>{communityText('viewSpoiler')}</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {comment.isSpoiler &&
                          !isSpoilerHidden &&
                          revealedSpoilers.has(comment.id) && (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedSpoilers((previous) => {
                                  const next = new Set(previous);
                                  next.delete(comment.id);
                                  return next;
                                })
                              }
                              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition hover:brightness-105"
                              style={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-hairline)',
                                color: 'var(--accent-primary)',
                              }}
                            >
                              <IconEyeOff className="h-3.5 w-3.5" />
                              {communityText('hideAgain')}
                            </button>
                          )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* COLONNA LATERALE (4 col) */}
          <aside className="space-y-6 lg:col-span-4">
            <div
              className="glass-panel rounded-2xl p-5"
              style={{ borderColor: hexToRgba(dominant, 0.28) }}
            >
              <div className="flex items-center justify-between">
                <h3
                  className="text-xs font-semibold uppercase tracking-widest"
                  style={{ color: accentText }}
                >
                  {t('Dettagli Partita Attiva', 'Active Playthrough Details')}
                </h3>
                <span className="rounded-md bg-archive-elevated px-2 py-0.5 text-[11px] text-archive-muted">
                  ID: {activePlaythrough.id}
                </span>
              </div>

              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex justify-between border-b border-archive-border pb-2">
                  <dt className="text-archive-muted">
                    {t('Nome Run', 'Run Name')}
                  </dt>
                  <dd className="text-right font-medium text-archive-text">
                    {activePlaythrough.name}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-archive-border pb-2">
                  <dt className="text-archive-muted">
                    {t('Tempo investito', 'Time Invested')}
                  </dt>
                  <dd
                    className="font-semibold"
                    style={{ color: accentText }}
                  >
                    {activePlaythrough.hoursPlayed} {t('ore', 'hours')}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-archive-border pb-2">
                  <dt className="text-archive-muted">
                    {t('Ricordi salvati', 'Saved Memories')}
                  </dt>
                  <dd className="font-medium text-archive-text">
                    {activePlaythrough.entries.length}{' '}
                    {t('annotazioni', 'entries')}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-archive-muted">
                    {t('Iniziata il', 'Started on')}
                  </dt>
                  <dd className="text-archive-muted">
                    {formatLocalizedDate(activePlaythrough.startedAt, language)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span style={{ color: dominant }}>
                    <IconActivity className="h-4 w-4" />
                  </span>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-archive-text">
                    {t(
                      'Cronologia Attività del Titolo',
                      'Title Activity History'
                    )}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'activity' })}
                  style={{ color: accentText }}
                  className="text-[11px] font-medium hover:underline"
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
                      className="rounded-xl border border-archive-border bg-archive-elevated p-3 text-xs"
                    >
                      <div className="flex items-center justify-between text-[10px] text-archive-muted">
                        <span
                          className="font-semibold"
                          style={{ color: accentText }}
                        >
                          {act.sourceLabel || t('Archivio', 'Archive')}
                        </span>
                        <time dateTime={act.timestamp}>
                          {formatLocalizedDate(act.timestamp, language)}
                        </time>
                      </div>
                      <p className="mt-1 font-medium text-archive-text">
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

            <div
              className="rounded-2xl border p-4 text-xs text-archive-muted"
              style={{
                borderColor: hexToRgba(dominant, 0.35),
                backgroundColor: hexToRgba(dominant, 0.09),
              }}
            >
              <div
                className="flex items-center gap-1.5 font-semibold"
                style={{ color: dominant }}
              >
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

      {pendingSpoilerId && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="spoiler-confirm-title"
          aria-describedby="spoiler-confirm-message"
          onClick={() => setPendingSpoilerId(null)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setPendingSpoilerId(null);
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundColor: 'var(--bg-primary)',
              opacity: 0.88,
            }}
          />
          <div
            className="relative w-full max-w-md rounded-3xl border p-6 shadow-2xl sm:p-7"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--accent-primary)',
                color: 'var(--accent-primary)',
              }}
            >
              <IconEyeOff className="h-5 w-5" />
            </div>
            <h2
              id="spoiler-confirm-title"
              className="font-serif text-xl font-semibold"
            >
              {communityText('confirmTitle')}
            </h2>
            <p
              id="spoiler-confirm-message"
              className="mt-2 text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {communityText('confirmMessage')}
            </p>
            <div className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row">
              <button
                type="button"
                autoFocus
                onClick={() => setPendingSpoilerId(null)}
                className="rounded-xl border px-4 py-2.5 text-sm font-medium transition hover:brightness-105"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {communityText('cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRevealedSpoilers((previous) =>
                    new Set(previous).add(pendingSpoilerId)
                  );
                  setPendingSpoilerId(null);
                }}
                className="rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:brightness-105"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  borderColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-fg)',
                }}
              >
                {communityText('showComment')}
              </button>
            </div>
          </div>
        </div>
      )}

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
