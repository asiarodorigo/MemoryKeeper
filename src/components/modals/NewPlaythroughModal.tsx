import React, { useState } from 'react';
import { useMemoryKeeper } from '../../hooks/useMemoryKeeper';
import { IconClose, IconLayers } from '../common/Icons';

interface NewPlaythroughModalProps {
  isOpen: boolean;
  gameTitle: string;
  onClose: () => void;
  onCreate: (data: {
    name: string;
    buildOrStyle?: string;
    whereILeftOff?: string;
    hoursPlayed?: number;
  }) => void;
}

export const NewPlaythroughModal: React.FC<NewPlaythroughModalProps> = ({
  isOpen,
  gameTitle,
  onClose,
  onCreate,
}) => {
  const { t } = useMemoryKeeper();
  const [name, setName] = useState('');
  const [buildOrStyle, setBuildOrStyle] = useState('');
  const [hoursPlayed, setHoursPlayed] = useState(0);
  const [whereILeftOff, setWhereILeftOff] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate({
      name: name.trim(),
      buildOrStyle: buildOrStyle.trim() || undefined,
      whereILeftOff: whereILeftOff.trim() || undefined,
      hoursPlayed: Number(hoursPlayed) || 0,
    });
    setName('');
    setBuildOrStyle('');
    setHoursPlayed(0);
    setWhereILeftOff('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t('Inizia una nuova partita', 'Start a new playthrough')}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-3xl border border-white/15 bg-[#12121a] p-6 sm:p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
              Multi-Playthrough • {gameTitle}
            </p>
            <h2 className="mt-1 text-xl font-bold text-white">
              {t(
                'Apri una nuova partita indipendente',
                'Start a new independent playthrough'
              )}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-archive-muted hover:text-white"
            aria-label={t('Chiudi', 'Close')}
          >
            <IconClose className="h-4 w-4" />
          </button>
        </header>

        <p className="mt-3 text-xs leading-relaxed text-archive-muted">
          {t(
            'Ogni partita conserva un proprio box “Dove mi ero fermato” e un diario dei ricordi separato, senza sovrascrivere le tue run precedenti.',
            'Each playthrough preserves its own “Where I Left Off” box and a separate memory diary, without overwriting your previous runs.'
          )}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300">
              {t(
                'Nome identificativo della partita / run *',
                'Playthrough / Run identifier name *'
              )}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t(
                'Es. Run #3 — Magia Pura / NG+ Difficile',
                'e.g. Run #3 — Pure Sorcery / NG+ Hard'
              )}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-archive-subtle focus:border-adaptive-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-300">
                {t(
                  'Build, Archetipo o Stile (opzionale)',
                  'Build, Archetype or Style (optional)'
                )}
              </label>
              <input
                type="text"
                value={buildOrStyle}
                onChange={(e) => setBuildOrStyle(e.target.value)}
                placeholder={t(
                  'Es. Livello 45 • Astrologo',
                  'e.g. Level 45 • Astrologer'
                )}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-archive-subtle focus:border-adaptive-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t('Ore attuali', 'Current hours')}
              </label>
              <input
                type="number"
                min={0}
                value={hoursPlayed}
                onChange={(e) => setHoursPlayed(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-sm text-white focus:border-adaptive-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              {t(
                'Punto di partenza / Dove ti trovi ora (opzionale)',
                'Starting point / Where you are right now (optional)'
              )}
            </label>
            <textarea
              rows={3}
              value={whereILeftOff}
              onChange={(e) => setWhereILeftOff(e.target.value)}
              placeholder={t(
                "Es. Appena uscito dal tutorial, diretto verso l'Accademia di Raya Lucaria...",
                'e.g. Just finished the tutorial, heading toward Raya Lucaria Academy...'
              )}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-serif text-sm text-white placeholder:font-sans placeholder:text-archive-subtle focus:border-adaptive-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-archive-muted hover:text-white"
            >
              {t('Annulla', 'Cancel')}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-archive-indigo px-5 py-2.5 text-xs font-semibold text-white shadow-indigo-glow transition hover:brightness-110"
            >
              <IconLayers className="h-4 w-4" />
              <span>{t('Crea Partita', 'Create Playthrough')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
