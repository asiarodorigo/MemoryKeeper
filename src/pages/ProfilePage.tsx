import React, { useEffect, useState } from 'react';
import {
  IconBookmark,
  IconCheck,
  IconFeather,
  IconLayers,
  IconUser,
} from '../components/common/Icons';
import { useMemoryKeeper } from '../hooks/useMemoryKeeper';

export const ProfilePage: React.FC = () => {
  const { profile, games, updateProfile, t } = useMemoryKeeper();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [nickname, setNickname] = useState(profile.nickname);
  const [email, setEmail] = useState(profile.email);
  const [bio, setBio] = useState(profile.bio);
  const [favoriteGenre, setFavoriteGenre] = useState(profile.favoriteGenre);
  const [primaryPlatform, setPrimaryPlatform] = useState(
    profile.primaryPlatform
  );
  const [avatarAccent, setAvatarAccent] = useState(profile.avatarAccent);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setNickname(profile.nickname);
    setEmail(profile.email);
    setBio(profile.bio);
    setFavoriteGenre(profile.favoriteGenre);
    setPrimaryPlatform(profile.primaryPlatform);
    setAvatarAccent(profile.avatarAccent);
  }, [profile]);

  const totalPlaythroughs = games.reduce(
    (sum, g) => sum + g.playthroughs.length,
    0
  );
  const totalMemories = games.reduce(
    (sum, g) =>
      sum + g.playthroughs.reduce((acc, pt) => acc + pt.entries.length, 0),
    0
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      displayName: displayName.trim() || profile.displayName,
      nickname: nickname.trim() || profile.nickname,
      email: email.trim() || profile.email,
      bio: bio.trim(),
      favoriteGenre: favoriteGenre.trim(),
      primaryPlatform: primaryPlatform.trim(),
      avatarAccent,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2600);
  };

  const accentOptions = [
    { label: t('Oro Antico', 'Ancient Gold'), hex: '#d4a359' },
    { label: t('Indaco Archivio', 'Archive Indigo'), hex: '#7c6af2' },
    { label: t('Cremisi Reami', 'Realms Crimson'), hex: '#e06d53' },
    { label: t('Turchese Zonau', 'Zonai Turquoise'), hex: '#2ec4b6' },
    { label: t('Blu Nidosacro', 'Hallownest Blue'), hex: '#5c7cfa' },
  ];

  return (
    <div className="min-h-screen pb-20">
      <header className="border-b border-archive-border bg-archive-surface/90 backdrop-blur-xl">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-archive-muted">
            <IconUser className="h-4 w-4" />
            <span>{t('Identità del Custode', 'Keeper Identity')}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-archive-text sm:text-3xl">
            {t('Il mio profilo', 'My Profile')}
          </h1>
          <p className="mt-1 text-sm text-archive-muted">
            {t(
              'Personalizza le informazioni del tuo archivio personale. Tutte le modifiche sono salvate localmente.',
              'Customize your personal archive details. All changes are saved locally.'
            )}
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 pt-8 sm:px-6 lg:px-8">
        <section className="glass-panel-memory rounded-3xl p-6 sm:p-8 shadow-glass">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <div
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl font-serif text-3xl font-bold text-black shadow-lg"
              style={{ backgroundColor: avatarAccent }}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-bold text-white">{displayName}</h2>
                <span className="rounded-full border border-adaptive-strong bg-adaptive-surface px-3 py-0.5 text-xs font-medium text-adaptive-primary">
                  {nickname}
                </span>
              </div>
              <p className="mt-2 font-serif text-base italic text-slate-200">
                “{bio}”
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-archive-muted">
                <span>
                  {t('Custode da:', 'Keeper since:')} {profile.memberSince}
                </span>
                <span>•</span>
                <span>
                  {t('Piattaforme:', 'Platforms:')} {primaryPlatform}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-3 gap-4 border-t border-adaptive-hairline pt-5 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <span className="mx-auto sm:mx-0 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-adaptive-surface text-adaptive-primary">
                <IconBookmark className="h-4 w-4" />
              </span>
              <div>
                <p className="text-lg font-bold text-white">{games.length}</p>
                <p className="text-xs text-archive-muted">
                  {t('Titoli in libreria', 'Titles in library')}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <span className="mx-auto sm:mx-0 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                <IconLayers className="h-4 w-4" />
              </span>
              <div>
                <p className="text-lg font-bold text-white">
                  {totalPlaythroughs}
                </p>
                <p className="text-xs text-archive-muted">
                  {t('Partite / Run', 'Playthroughs / Runs')}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <span className="mx-auto sm:mx-0 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                <IconFeather className="h-4 w-4" />
              </span>
              <div>
                <p className="text-lg font-bold text-white">{totalMemories}</p>
                <p className="text-xs text-archive-muted">
                  {t('Ricordi nel diario', 'Diary memories')}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="glass-panel mt-8 rounded-3xl p-6 sm:p-8">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="text-lg font-semibold text-white">
              {t('Modifica informazioni profilo', 'Edit profile information')}
            </h2>
            {savedToast && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-200">
                <IconCheck className="h-3.5 w-3.5" />
                <span>
                  {t(
                    'Profilo aggiornato in localStorage',
                    'Profile updated in localStorage'
                  )}
                </span>
              </span>
            )}
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  {t('Nome visualizzato', 'Display name')}
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-adaptive-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Nickname
                </label>
                <input
                  type="text"
                  required
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-adaptive-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  {t('Email account', 'Account email')}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-adaptive-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  {t('Colore sigillo avatar', 'Avatar seal color')}
                </label>
                <div className="mt-2.5 flex items-center gap-2.5">
                  {accentOptions.map((opt) => (
                    <button
                      key={opt.hex}
                      type="button"
                      onClick={() => setAvatarAccent(opt.hex)}
                      title={opt.label}
                      className={`h-7 w-7 rounded-full border transition ${
                        avatarAccent === opt.hex
                          ? 'scale-110 border-white ring-2 ring-adaptive-strong'
                          : 'border-white/20 opacity-75 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: opt.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t(
                  'Biografia / Il mio manifesto di giocatore',
                  'Bio / My player manifesto'
                )}
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 p-3.5 font-serif text-sm text-white focus:border-adaptive-primary focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  {t('Generi prediletti', 'Favorite genres')}
                </label>
                <input
                  type="text"
                  value={favoriteGenre}
                  onChange={(e) => setFavoriteGenre(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-adaptive-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  {t('Piattaforme principali', 'Primary platforms')}
                </label>
                <input
                  type="text"
                  value={primaryPlatform}
                  onChange={(e) => setPrimaryPlatform(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-adaptive-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-white/10 pt-4">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl mk-primary-button border px-6 py-2.5 text-sm font-semibold shadow-[0_0_32px_-6px_var(--accent-primary)] transition hover:brightness-110"
              >
                <IconCheck className="h-4 w-4" />
                <span>
                  {t('Salva modifiche profilo', 'Save profile changes')}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
