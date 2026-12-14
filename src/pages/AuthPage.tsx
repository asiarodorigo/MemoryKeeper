import React, { useState } from 'react';
import { BrandLogo } from '../components/common/BrandLogo';
import { IconArrowLeft, IconArrowRight, IconSparkle } from '../components/common/Icons';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { useMemoryKeeper } from '../hooks/useMemoryKeeper';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const { navigate, loginDemo, registerDemo, profile, t } = useMemoryKeeper();
  const [displayName, setDisplayName] = useState(
    mode === 'login' ? profile.displayName : ''
  );
  const [email, setEmail] = useState(
    mode === 'login' ? profile.email : ''
  );
  const [password, setPassword] = useState('••••••••••••');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      loginDemo(email || profile.email, displayName || profile.displayName);
    } else {
      registerDemo(
        displayName.trim() || t('Viaggiatore dell’Archivio', 'Archive Traveler'),
        email.trim() || 'player@memorykeeper.local'
      );
    }
  };

  return (
    <div className="archive-noise min-h-screen bg-archive-bg text-archive-text flex flex-col justify-between p-4 sm:p-8">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <BrandLogo onClick={() => navigate({ page: 'landing' })} />
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => navigate({ page: 'landing' })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-archive-muted transition hover:border-white/25 hover:text-white"
          >
            <IconArrowLeft className="h-4 w-4" />
            <span>{t('Torna alla vetrina', 'Back to showcase')}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto my-10 w-full max-w-md">
        <div className="glass-panel relative overflow-hidden rounded-3xl p-7 sm:p-9 shadow-glass">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-48 w-48 rounded-full bg-adaptive-surface blur-3xl"
          />

          <div className="inline-flex items-center gap-1.5 rounded-full border border-adaptive-strong bg-adaptive-surface px-3 py-1 text-[11px] font-medium text-adaptive-primary">
            <IconSparkle className="h-3.5 w-3.5" />
            <span>
              {t('Accesso Dimostrativo Istantaneo', 'Instant Demo Access')}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
            {mode === 'login'
              ? t('Bentornato nel tuo Archivio', 'Welcome Back to Your Archive')
              : t('Inizia il tuo Diario Personale', 'Start Your Personal Diary')}
          </h1>
          <p className="mt-2 text-sm text-archive-muted">
            {mode === 'login'
              ? t(
                  'Accedi per ritrovare le tue partite, i tuoi appunti in serif e i punti di ripresa salvati.',
                  'Sign in to access your playthroughs, serif diary notes, and saved resume points.'
                )
              : t(
                  'Crea un profilo locale dimostrativo. Tutti i dati restano salvati nel tuo browser.',
                  'Create a local demo profile. All data stays persisted in your browser.'
                )}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium text-slate-300"
                >
                  {t('Nome visualizzato nel diario', 'Display name in diary')}
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Valerio Moretti"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-archive-subtle focus:border-adaptive-primary focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-slate-300"
              >
                {t('Indirizzo Email', 'Email Address')}
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="valerio.moretti@memorykeeper.local"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-archive-subtle focus:border-adaptive-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-300"
              >
                {t('Chiave d’archivio (Simulata)', 'Archive Passkey (Simulated)')}
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-adaptive-primary focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl mk-primary-button border px-5 py-3 text-sm font-semibold shadow-[0_0_32px_-6px_var(--accent-primary)] transition hover:brightness-110"
            >
              <span>
                {mode === 'login'
                  ? t('Entra nella Libreria', 'Enter Your Library')
                  : t('Crea Archivio ed Entra', 'Create Archive & Enter')}
              </span>
              <IconArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => loginDemo()}
              className="w-full rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-4 py-2.5 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/20"
            >
              {t(
                'Accesso rapido 1-Click con il profilo dimostrativo (Valerio Moretti)',
                '1-Click Quick Sign In with demo profile (Valerio Moretti)'
              )}
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-archive-muted">
            {mode === 'login' ? (
              <>
                {t('Non hai ancora un diario?', 'Don’t have a diary yet?')}{' '}
                <button
                  type="button"
                  onClick={() => navigate({ page: 'register' })}
                  className="font-semibold text-adaptive-primary hover:underline"
                >
                  {t('Registrati qui', 'Sign up here')}
                </button>
              </>
            ) : (
              <>
                {t('Hai già un archivio attivo?', 'Already have an active archive?')}{' '}
                <button
                  type="button"
                  onClick={() => navigate({ page: 'login' })}
                  className="font-semibold text-adaptive-primary hover:underline"
                >
                  {t('Accedi qui', 'Sign in here')}
                </button>
              </>
            )}
          </p>
        </div>
      </main>

      <footer className="text-center text-xs text-archive-subtle">
        {t(
          'Autenticazione simulata per il prototipo MemoryKeeper • Stato persistito in localStorage',
          'Simulated authentication for the MemoryKeeper prototype • State persisted in localStorage'
        )}
      </footer>
    </div>
  );
};
