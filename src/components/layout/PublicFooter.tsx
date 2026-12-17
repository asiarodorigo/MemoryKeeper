import React from 'react';
import { useMemoryKeeper } from '../../hooks/useMemoryKeeper';
import { BrandLogo } from '../common/BrandLogo';

export const PublicFooter: React.FC = () => {
  const { navigate, loginDemo, authMode, t } = useMemoryKeeper();

  return (
    <footer className="border-t border-archive-border bg-archive-surface py-14 text-sm text-archive-muted">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo onClick={() => navigate({ page: 'landing' })} />
            <p className="mt-4 max-w-sm font-serif text-base italic text-slate-300">
              {t(
                '“Il diario si adatta al giocatore, non il giocatore al diario.”',
                '“The diary adapts to the player, not the player to the diary.”'
              )}
            </p>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-archive-muted">
              {t(
                'MemoryKeeper è un archivio personale progettato per custodire i ricordi delle tue esperienze videoludiche, i punti di ripresa e le storie vissute in ogni partita.',
                'MemoryKeeper is a personal archive designed to preserve the memories of your gaming experiences, resume points, and stories lived across every playthrough.'
              )}
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white">
              {t('Esplora', 'Explore')}
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'landing' })}
                  className="transition hover:text-white"
                >
                  {t('Vetrina Pubblica', 'Public Showcase')}
                </button>
              </li>
              {authMode === 'demo' && (
                <li>
                  <button
                    type="button"
                    onClick={() => loginDemo()}
                    className="transition hover:text-adaptive-primary"
                  >
                    {t('Esplora Libreria Dimostrativa', 'Explore Demo Library')}
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'login' })}
                  className="transition hover:text-white"
                >
                  {t('Accedi all’Archivio', 'Sign In to Archive')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'register' })}
                  className="transition hover:text-white"
                >
                  {t('Crea Profilo Personale', 'Create Personal Profile')}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white">
              {authMode === 'api'
                ? t('Account e archivio', 'Account and archive')
                : t('Architettura & Privacy Locale', 'Architecture & Local Privacy')}
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-archive-muted">
              {authMode === 'api'
                ? t(
                    'Il tuo archivio è collegato a un account e salvato tramite il backend MemoryKeeper.',
                    'Your archive is connected to an account and saved through the MemoryKeeper backend.',
                  )
                : t(
                'Questo prototipo conserva tutti i tuoi ricordi, le partite multi-playthrough e le preferenze direttamente nel browser tramite ',
                'This prototype stores all your memories, multi-playthrough runs, and preferences directly in your browser via '
                  )}
              {authMode === 'demo' && (
                <>
                  <code className="rounded bg-white/5 px-1.5 py-0.5 text-adaptive-primary">
                    localStorage
                  </code>
                  {t(
                    '. Nessun modulo rigido, nessuna pressione sociale.',
                    '. No rigid forms, no social pressure.'
                  )}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-archive-subtle sm:flex-row">
          <p>
            © {new Date().getFullYear()} MemoryKeeper — Design System "Archivio Dark".
          </p>
          <p>
            {t(
              'Prototipo Frontend Modulare React + TypeScript',
              'Modular React + TypeScript Frontend Prototype'
            )}
          </p>
        </div>
      </div>
    </footer>
  );
};
