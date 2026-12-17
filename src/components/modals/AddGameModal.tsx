import React, { useEffect, useState } from 'react';
import { SUGGESTED_GAME_TEMPLATES } from '../../data/demoData';
import { useMemoryKeeper } from '../../hooks/useMemoryKeeper';
import { STATUS_LABELS_I18N } from '../../i18n/translations';
import { GameStatus, SuggestedGameTemplate } from '../../types/domain';
import { IconClose, IconPlus, IconSparkle } from '../common/Icons';
import { GAME_STATUS_META } from '../common/StatusBadge';

interface AddGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGameCreated?: (gameId: string) => void;
}

export const AddGameModal: React.FC<AddGameModalProps> = ({
  isOpen,
  onClose,
  onGameCreated,
}) => {
  const { addGame, language, apiError, clearApiError, t } = useMemoryKeeper();

  const [title, setTitle] = useState('');
  const [developer, setDeveloper] = useState('');
  const [releaseYear, setReleaseYear] = useState<number>(2024);
  const [platform, setPlatform] = useState('PC');
  const [genresText, setGenresText] = useState('Action RPG, Narrative');
  const [status, setStatus] = useState<GameStatus>('in_progress');
  const [dominantColor, setDominantColor] = useState('#c99b49');
  const [customCoverUrl, setCustomCoverUrl] = useState('');
  const [initialPlaythroughName, setInitialPlaythroughName] = useState('Prima Partita');
  const [whereILeftOff, setWhereILeftOff] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setInitialPlaythroughName(t('Prima Partita', 'First Playthrough'));
    }
  }, [isOpen, language]);

  if (!isOpen) return null;

  const applyTemplate = (tpl: SuggestedGameTemplate) => {
    setTitle(tpl.title);
    setDeveloper(tpl.developer);
    setReleaseYear(tpl.releaseYear);
    setPlatform(tpl.platform);
    setGenresText(tpl.genres.join(', '));
    setDominantColor(tpl.dominantColor);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    clearApiError();
    setIsSubmitting(true);

    const genres = genresText
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);

    try {
      const created = await addGame({
        title,
        developer: developer || t('Studio Indipendente', 'Independent Studio'),
        releaseYear: Number(releaseYear) || 2024,
        genres: genres.length > 0 ? genres : [t('Avventura', 'Adventure')],
        platform,
        status,
        dominantColor,
        secondaryColor: '#7c6af2',
        customCoverUrl: customCoverUrl.trim() || undefined,
        initialPlaythroughName,
        whereILeftOff,
      });

      if (created) {
        onClose();
        onGameCreated?.(created.id);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const statuses: GameStatus[] = [
    'in_progress',
    'not_started',
    'on_hold',
    'completed',
    'dropped',
  ];

  const colorPresets = [
    { label: t('Ambra Antico', 'Ancient Amber'), hex: '#c99b49' },
    { label: t('Indaco Notturno', 'Midnight Indigo'), hex: '#7c6af2' },
    { label: t('Cremisi Gotico', 'Gothic Crimson'), hex: '#b5483a' },
    { label: t('Turchese Celeste', 'Sky Turquoise'), hex: '#2ec4b6' },
    { label: t('Arancio Martinaise', 'Martinaise Orange'), hex: '#d97742' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t('Aggiungi gioco alla libreria', 'Add game to library')}
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#12121a] p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-adaptive-primary">
              {t('Nuovo Mondo in Archivio', 'New World in Archive')}
            </p>
            <h2 className="mt-1 text-xl font-bold text-white sm:text-2xl">
              {t(
                'Aggiungi un videogioco alla tua libreria',
                'Add a video game to your library'
              )}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-archive-muted hover:text-white"
            aria-label={t('Chiudi modale', 'Close modal')}
          >
            <IconClose className="h-5 w-5" />
          </button>
        </header>

        {/* Suggerimenti Rapidi */}
        <div className="mt-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-archive-muted">
            <IconSparkle className="h-3.5 w-3.5 text-adaptive-primary" />
            <span>
              {t(
                'Scelta rapida da titoli consigliati (precompila i campi):',
                'Quick pick from suggested titles (prefills fields):'
              )}
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {SUGGESTED_GAME_TEMPLATES.map((tpl) => (
              <button
                key={tpl.title}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  title === tpl.title
                    ? 'mk-filter-active border border-adaptive-strong'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:bg-white/[0.08]'
                }`}
              >
                + {tpl.title}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-5">
          {apiError && (
            <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-200">
              {apiError}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">
                {t('Titolo del videogioco *', 'Video game title *')}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t(
                  'Es. Alan Wake 2, Outer Wilds, Bloodborne...',
                  'e.g. Alan Wake 2, Outer Wilds, Bloodborne...'
                )}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-archive-subtle focus:border-adaptive-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t('Studio / Sviluppatore', 'Studio / Developer')}
              </label>
              <input
                type="text"
                value={developer}
                onChange={(e) => setDeveloper(e.target.value)}
                placeholder="Remedy Entertainment"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-archive-subtle focus:border-adaptive-primary focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  {t('Piattaforma', 'Platform')}
                </label>
                <input
                  type="text"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  placeholder="PC / PS5 / Switch"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-sm text-white focus:border-adaptive-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  {t('Anno', 'Year')}
                </label>
                <input
                  type="number"
                  min={1975}
                  max={2030}
                  value={releaseYear}
                  onChange={(e) => setReleaseYear(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-sm text-white focus:border-adaptive-primary focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Selettore Stato */}
          <div>
            <label className="block text-xs font-medium text-slate-300">
              {t('Stato attuale in libreria', 'Current library status')}
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {statuses.map((st) => {
                const meta = GAME_STATUS_META[st];
                const selected = status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                      selected
                        ? 'mk-filter-active border border-adaptive-strong shadow-[0_0_32px_-6px_var(--accent-primary)]'
                        : 'border-white/10 bg-white/[0.03] text-archive-muted hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                    <span>{STATUS_LABELS_I18N[st][language]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t(
                  'Nome della prima partita (Playthrough)',
                  'First playthrough name'
                )}
              </label>
              <input
                type="text"
                value={initialPlaythroughName}
                onChange={(e) => setInitialPlaythroughName(e.target.value)}
                placeholder={t(
                  'Es. Prima Run — Difficoltà Normale',
                  'e.g. First Run — Normal Difficulty'
                )}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-adaptive-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t('Colore Ambient Glow dominante', 'Dominant Ambient Glow color')}
              </label>
              <div className="mt-2 flex items-center gap-2">
                {colorPresets.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setDominantColor(preset.hex)}
                    title={preset.label}
                    className={`h-7 w-7 rounded-full border transition ${
                      dominantColor === preset.hex
                        ? 'scale-110 border-white ring-2 ring-adaptive-strong'
                        : 'border-white/20 opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              {t(
                'Dove mi ero fermato (opzionale — puoi scriverlo in qualsiasi momento)',
                'Where I left off (optional — you can write or edit this anytime)'
              )}
            </label>
            <textarea
              rows={2}
              value={whereILeftOff}
              onChange={(e) => setWhereILeftOff(e.target.value)}
              placeholder={t(
                'Es. Appena arrivato a Bright Falls, devo esaminare la scena del crimine...',
                'e.g. Just arrived in Bright Falls, need to inspect the crime scene...'
              )}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-serif text-sm text-white placeholder:font-sans placeholder:text-archive-subtle focus:border-adaptive-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              {t(
                'URL Copertina personalizzata (opzionale — altrimenti viene generato un Poster SVG editoriale)',
                'Custom Cover URL (optional — otherwise an editorial SVG poster is generated)'
              )}
            </label>
            <input
              type="url"
              value={customCoverUrl}
              onChange={(e) => setCustomCoverUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white placeholder:text-archive-subtle focus:border-adaptive-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-archive-muted hover:text-white"
            >
              {t('Annulla', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="mk-primary-button inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-xs font-semibold shadow-[0_0_32px_-6px_var(--accent-primary)] transition hover:brightness-110 sm:text-sm"
            >
              <IconPlus className="h-4 w-4" />
              <span>{t('Aggiungi alla Libreria', 'Add to Library')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
