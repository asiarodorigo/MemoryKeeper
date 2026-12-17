import React from 'react';
import { useMemoryKeeper } from '../../hooks/useMemoryKeeper';
import { BrandLogo } from '../common/BrandLogo';
import { IconArrowRight } from '../common/Icons';
import { LanguageSwitcher } from '../common/LanguageSwitcher';

export const PublicNavbar: React.FC = () => {
  const { navigate, session, loginDemo, authMode, t } = useMemoryKeeper();

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-archive-border bg-archive-surface/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <BrandLogo
          onClick={() => navigate({ page: 'landing' })}
          subtitle={t(
            'Archivio della memoria videoludica',
            'Personal Gaming Memory Archive'
          )}
        />

        <nav
          aria-label={t('Navigazione vetrina pubblica', 'Public showcase navigation')}
          className="hidden items-center gap-8 text-sm text-archive-muted md:flex"
        >
          <button
            type="button"
            onClick={() => scrollToSection('problema')}
            className="transition hover:text-white"
          >
            {t('Il Problema', 'The Problem')}
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('funzionalita')}
            className="transition hover:text-white"
          >
            {t('Funzionalità', 'Features')}
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('filosofia')}
            className="transition hover:text-white"
          >
            {t('Diario Libero', 'Freeform Diary')}
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />

          {session.isAuthenticated ? (
            <button
              type="button"
              onClick={() => navigate({ page: 'library' })}
              className="inline-flex items-center gap-2 rounded-xl border border-adaptive-strong bg-adaptive-surface px-4 py-2 text-sm font-medium text-adaptive-primary shadow-[0_0_32px_-6px_var(--accent-primary)] transition hover:bg-adaptive-surface"
            >
              <span>{t('Entra nella tua libreria', 'Go to your library')}</span>
              <IconArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate({ page: 'login' })}
                className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs sm:text-sm font-medium text-slate-200 transition hover:border-white/25 hover:bg-white/[0.07]"
              >
                {t('Accedi', 'Sign In')}
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'register' })}
                className="hidden rounded-xl bg-archive-indigo px-4 py-2 text-sm font-medium text-white shadow-indigo-glow transition hover:brightness-110 sm:inline-flex"
              >
                {t('Registrati', 'Sign Up')}
              </button>
              {authMode === 'demo' && (
                <button
                  type="button"
                  onClick={() => loginDemo()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-adaptive-strong bg-adaptive-surface px-3 py-2 text-xs font-medium text-adaptive-primary transition hover:bg-adaptive-surface sm:text-sm"
                  title={t(
                    'Accedi subito al prototipo con i dati dimostrativi',
                    'Enter the prototype immediately with demo data'
                  )}
                >
                  <span>{t('Demo Rapida', 'Quick Demo')}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
};
