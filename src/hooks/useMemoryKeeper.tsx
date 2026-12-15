import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_GAMES, DEMO_USER_PROFILE } from '../data/demoData';
import {
  DEMO_ACTIVITIES_EN_TRANSLATIONS,
  DEMO_COMMENTS_EN_TRANSLATIONS,
  DEMO_GAME_EN_TRANSLATIONS,
  STATUS_LABELS_I18N,
  pickLang,
} from '../i18n/translations';
import { authService } from '../services/authService';
import {
  AddDiaryEntryInput,
  AddGameInput,
  AddCommunityCommentInput,
  CreatePlaythroughInput,
  memoryKeeperRepository,
} from '../services/repository';
import {
  ActivityItem,
  AppLanguage,
  AppPreferences,
  AppRoute,
  AppTheme,
  AuthSession,
  CommunityComment,
  Game,
  GameStatus,
  UserProfile,
} from '../types/domain';
import {
  applyAdaptiveThemeFromImage,
  clearAdaptiveTheme,
  shouldApplyAdaptiveResult,
  syncNativeSelectTheme,
} from '../utils/adaptiveTheme';

interface MemoryKeeperContextValue {
  games: Game[];
  activities: ActivityItem[];
  communityComments: CommunityComment[];
  profile: UserProfile;
  preferences: AppPreferences;
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  t: <T>(itValue: T, enValue: T) => T;
  session: AuthSession;
  route: AppRoute;
  navigate: (nextRoute: AppRoute) => void;
  loginDemo: (email?: string, displayName?: string) => void;
  registerDemo: (displayName: string, email: string) => void;
  logout: () => void;
  addGame: (input: AddGameInput) => Game;
  updateGameStatus: (gameId: string, status: GameStatus) => void;
  selectPlaythrough: (gameId: string, playthroughId: string) => void;
  createPlaythrough: (input: CreatePlaythroughInput) => void;
  updateWhereILeftOff: (
    gameId: string,
    playthroughId: string,
    whereILeftOff: string,
    nextGoal?: string,
    hoursPlayed?: number
  ) => void;
  addDiaryEntry: (input: AddDiaryEntryInput) => void;
  togglePinDiaryEntry: (gameId: string, playthroughId: string, entryId: string) => void;
  deleteDiaryEntry: (gameId: string, playthroughId: string, entryId: string) => void;
  addCommunityComment: (input: AddCommunityCommentInput) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  updatePreferences: (updates: Partial<AppPreferences>) => void;
  resetDemoData: () => void;
}

const MemoryKeeperContext = createContext<MemoryKeeperContextValue | null>(null);

function parseHashToRoute(hash: string, isAuthenticated: boolean): AppRoute {
  const cleaned = hash.replace(/^#\/?/, '');
  if (!cleaned) {
    return isAuthenticated ? { page: 'library' } : { page: 'landing' };
  }
  const parts = cleaned.split('/');
  const head = parts[0];

  if (head === 'landing') return { page: 'landing' };
  if (head === 'login') return { page: 'login' };
  if (head === 'register') return { page: 'register' };
  if (head === 'library') return { page: 'library' };
  if (head === 'diary') return { page: 'diary' };
  if (head === 'game' && parts[1]) return { page: 'game-detail', gameId: parts[1] };
  if (head === 'activity') return { page: 'activity' };
  if (head === 'profile') return { page: 'profile' };
  if (head === 'settings') return { page: 'settings' };

  return isAuthenticated ? { page: 'library' } : { page: 'landing' };
}

function routeToHash(route: AppRoute): string {
  switch (route.page) {
    case 'landing':
      return '#/landing';
    case 'login':
      return '#/login';
    case 'register':
      return '#/register';
    case 'library':
      return '#/library';
    case 'diary':
      return '#/diary';
    case 'game-detail':
      return `#/game/${route.gameId}`;
    case 'activity':
      return '#/activity';
    case 'profile':
      return '#/profile';
    case 'settings':
      return '#/settings';
  }
}

function localizeGeneratedGameText(game: Game, lang: AppLanguage): Game {
  if (lang === 'it') return game;

  const defaultSynopsisIt =
    'Archivio di memoria personale dedicato a questo titolo. Ogni partita mantiene i propri ricordi e punti di ripresa.';
  const defaultSynopsisEn =
    'A personal memory archive dedicated to this title. Each playthrough keeps its own memories and resume points.';

  return {
    ...game,
    developer:
      game.developer === 'Studio Indipendente' ? 'Independent Studio' : game.developer,
    genres: game.genres.length === 1 && game.genres[0] === 'Avventura' ? ['Adventure'] : game.genres,
    synopsis: game.synopsis === defaultSynopsisIt ? defaultSynopsisEn : game.synopsis,
    playthroughs: game.playthroughs.map((pt) => ({
      ...pt,
      name: pt.name === 'Prima Partita' ? 'First Playthrough' : pt.name,
      whereILeftOff:
        pt.whereILeftOff ===
        'Appena aggiunto all’archivio personale. Annota qui il tuo primo punto di ripresa quando inizi la sessione.'
          ? 'Just added to your personal archive. Write your first resume point here when you start playing.'
          : pt.whereILeftOff ===
              'Nuova partita avviata. Scrivi qui dove ti sei fermato al termine della sessione.'
            ? 'New playthrough started. Write where you left off at the end of the session here.'
            : pt.whereILeftOff,
      nextGoal:
        pt.nextGoal === 'Iniziare l’esplorazione e registrare le prime impressioni.'
          ? 'Start exploring and record your first impressions.'
          : pt.nextGoal === 'Definire la direzione iniziale di questa partita.'
            ? 'Define the initial direction for this playthrough.'
            : pt.nextGoal,
    })),
  };
}

function localizeGamesForDisplay(games: Game[], lang: AppLanguage): Game[] {
  if (lang === 'it') return games;

  return games.map((game) => {
    const gameEn = DEMO_GAME_EN_TRANSLATIONS[game.id];
    const demoOriginalGame = DEMO_GAMES.find((dg) => dg.id === game.id);
    if (!gameEn || !demoOriginalGame) {
      return localizeGeneratedGameText(game, lang);
    }

    const localizedDemo: Game = {
      ...game,
      synopsis:
        game.synopsis === demoOriginalGame.synopsis
          ? gameEn.synopsis
          : game.synopsis,
      playthroughs: game.playthroughs.map((pt) => {
        const ptEn = gameEn.playthroughs?.[pt.id];
        const demoOriginalPt = demoOriginalGame.playthroughs.find(
          (dpt) => dpt.id === pt.id
        );
        if (!ptEn || !demoOriginalPt) return localizeGeneratedGameText({ ...game, playthroughs: [pt] }, lang).playthroughs[0];

        return {
          ...pt,
          name: pt.name === demoOriginalPt.name ? ptEn.name : pt.name,
          buildOrStyle:
            pt.buildOrStyle === demoOriginalPt.buildOrStyle && ptEn.buildOrStyle
              ? ptEn.buildOrStyle
              : pt.buildOrStyle,
          whereILeftOff:
            pt.whereILeftOff === demoOriginalPt.whereILeftOff
              ? ptEn.whereILeftOff
              : pt.whereILeftOff,
          nextGoal:
            pt.nextGoal === demoOriginalPt.nextGoal && ptEn.nextGoal
              ? ptEn.nextGoal
              : pt.nextGoal,
          entries: pt.entries.map((entry) => {
            const entryEn = ptEn.entries?.[entry.id];
            const demoOriginalEntry = demoOriginalPt.entries.find(
              (de) => de.id === entry.id
            );
            if (!entryEn || !demoOriginalEntry) return entry;

            return {
              ...entry,
              title:
                entry.title === demoOriginalEntry.title && entryEn.title
                  ? entryEn.title
                  : entry.title,
              content:
                entry.content === demoOriginalEntry.content
                  ? entryEn.content
                  : entry.content,
              locationOrCharacter:
                entry.locationOrCharacter ===
                  demoOriginalEntry.locationOrCharacter &&
                entryEn.locationOrCharacter
                  ? entryEn.locationOrCharacter
                  : entry.locationOrCharacter,
              screenshotCaption:
                entry.screenshotCaption ===
                  demoOriginalEntry.screenshotCaption &&
                entryEn.screenshotCaption
                  ? entryEn.screenshotCaption
                  : entry.screenshotCaption,
            };
          }),
        };
      }),
    };
    return localizeGeneratedGameText(localizedDemo, lang);
  });
}

function localizeGeneratedActivityText(act: ActivityItem, lang: AppLanguage): ActivityItem {
  if (lang === 'it') return act;

  const sourceMap: Record<string, string> = {
    'Libreria personale': 'Personal library',
    'Stato libreria': 'Library status',
    'Gestione partite': 'Playthrough management',
    'Ripresa rapida': 'Quick resume',
    'Diario personale': 'Personal diary',
  };

  let title = act.title;
  let detail = act.detail;

  const added = title.match(/^Aggiunto "(.+)" alla libreria \((.+)\)$/);
  if (added) {
    const statusIt = added[2];
    const statusEntry = Object.values(STATUS_LABELS_I18N).find((s) => s.it === statusIt);
    title = `Added "${added[1]}" to library (${statusEntry ? statusEntry.en : statusIt})`;
  }

  const statusUpdated = title.match(/^Stato aggiornato in "(.+)"$/);
  if (statusUpdated) {
    const statusIt = statusUpdated[1];
    const statusEntry = Object.values(STATUS_LABELS_I18N).find((s) => s.it === statusIt);
    title = `Status updated to "${statusEntry ? statusEntry.en : statusIt}"`;
  }

  const newPt = title.match(/^Iniziata nuova partita: "(.+)"$/);
  if (newPt) title = `Started new playthrough: "${newPt[1]}"`;

  if (title === 'Aggiornato promemoria "Dove mi ero fermato"') {
    title = 'Updated "Where I left off" reminder';
  }

  const newMemory = title.match(/^Nuovo ricordo nel diario: "(.+)"$/);
  if (newMemory) title = `New diary memory: "${newMemory[1]}"`;
  if (title === 'Annotato un nuovo ricordo nel diario personale') {
    title = 'Added a new personal diary memory';
  }

  const initDetail = detail.match(/^Inizializzata la scheda di memoria con la run "(.+)".$/);
  if (initDetail) detail = `Memory card initialized with run "${initDetail[1]}".`;

  const statusDetail = detail.match(/^Lo stato in libreria di (.+) è stato modificato dal giocatore\.$/);
  if (statusDetail) detail = `Library status for ${statusDetail[1]} was updated by the player.`;

  const setupDetail = detail.match(/^Configurazione \/ Stile: (.+)$/);
  if (setupDetail) detail = `Setup / Style: ${setupDetail[1]}`;
  if (detail === 'Nuovo diario multi-playthrough separato.') {
    detail = 'New separate multi-playthrough diary.';
  }

  return {
    ...act,
    playthroughName: act.playthroughName === 'Prima Partita' ? 'First Playthrough' : act.playthroughName,
    title,
    detail,
    sourceLabel: act.sourceLabel ? (sourceMap[act.sourceLabel] ?? act.sourceLabel) : act.sourceLabel,
  };
}

function localizeActivitiesForDisplay(
  activities: ActivityItem[],
  lang: AppLanguage
): ActivityItem[] {
  if (lang === 'it') return activities;

  return activities.map((act) => {
    const actEn = DEMO_ACTIVITIES_EN_TRANSLATIONS[act.id];
    if (actEn) {
      return {
        ...act,
        playthroughName: actEn.playthroughName ?? act.playthroughName,
        title: actEn.title,
        detail: actEn.detail,
        sourceLabel: actEn.sourceLabel ?? act.sourceLabel,
      };
    }
    return localizeGeneratedActivityText(act, lang);
  });
}

function localizeCommentsForDisplay(
  comments: CommunityComment[],
  lang: AppLanguage
): CommunityComment[] {
  if (lang === 'it') return comments;
  return comments.map((comment) => {
    const translation = DEMO_COMMENTS_EN_TRANSLATIONS[comment.id];
    if (!translation || comment.isUserAuthored) return comment;
    return {
      ...comment,
      content: translation.content,
      spoilerContext: translation.spoilerContext,
    };
  });
}

function localizeProfileForDisplay(
  profile: UserProfile,
  lang: AppLanguage
): UserProfile {
  if (lang === 'it') return profile;
  return {
    ...profile,
    bio:
      profile.bio === DEMO_USER_PROFILE.bio
        ? 'I collect narrative worlds, choice-heavy RPGs, and atmospheric metroidvanias. I use MemoryKeeper so I never lose the thread of my playthroughs when work keeps me away from the screen for weeks.'
        : profile.bio,
    favoriteGenre:
      profile.favoriteGenre === DEMO_USER_PROFILE.favoriteGenre
        ? 'CRPGs & Explorative Action RPGs'
        : profile.favoriteGenre,
    memberSince:
      profile.memberSince === DEMO_USER_PROFILE.memberSince
        ? 'March 2024'
        : profile.memberSince,
  };
}

export const MemoryKeeperProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [db, setDb] = useState(() => memoryKeeperRepository.loadDatabase());
  const [session, setSession] = useState<AuthSession>(() => authService.getSession());
  const [route, setRoute] = useState<AppRoute>(() =>
    parseHashToRoute(window.location.hash, authService.getSession().isAuthenticated)
  );

  const language: AppLanguage = db.preferences.language || 'it';
  const theme: AppTheme = db.preferences.theme || 'light';

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const customTheme = db.preferences.customTheme;
    const active = Boolean(customTheme.enabled && customTheme.imageDataUrl);
    let cancelled = false;

    const syncAdaptiveTheme = async () => {
      if (!active || !customTheme.imageDataUrl) {
        clearAdaptiveTheme();
        syncNativeSelectTheme(theme);
        return;
      }

      const tokens = await applyAdaptiveThemeFromImage(customTheme.imageDataUrl);
      if (!shouldApplyAdaptiveResult(cancelled)) return;

      if (!tokens) {
        clearAdaptiveTheme();
        syncNativeSelectTheme(theme);
        return;
      }

      syncNativeSelectTheme(theme, tokens.dominantRgb);
      document.documentElement.dataset.adaptiveTheme = customTheme.applyToWholeApp
        ? 'all'
        : 'app';
      document.documentElement.style.setProperty(
        '--adaptive-opacity',
        String(Math.max(0.12, Math.min(0.72, customTheme.intensity / 100))),
      );
      document.documentElement.style.setProperty(
        '--adaptive-blur',
        `${customTheme.blurPx}px`,
      );
    };

    void syncAdaptiveTheme();

    return () => {
      cancelled = true;
    };
  }, [
    db.preferences.customTheme.enabled,
    db.preferences.customTheme.imageDataUrl,
    db.preferences.customTheme.applyToWholeApp,
    db.preferences.customTheme.intensity,
    db.preferences.customTheme.blurPx,
    theme,
  ]);

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashToRoute(window.location.hash, session.isAuthenticated));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [session.isAuthenticated]);

  const navigate = (nextRoute: AppRoute) => {
    const targetHash = routeToHash(nextRoute);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setLanguage = (nextLang: AppLanguage) => {
    setDb(memoryKeeperRepository.updatePreferences({ language: nextLang }));
  };

  const setTheme = (nextTheme: AppTheme) => {
    setDb(memoryKeeperRepository.updatePreferences({ theme: nextTheme }));
  };

  const t = <T,>(itValue: T, enValue: T): T =>
    pickLang(language, itValue, enValue);

  const loginDemo = (email?: string, displayName?: string) => {
    const nextSession = authService.loginDemo(email, displayName);
    setSession(nextSession);
    if (displayName?.trim()) {
      const updated = memoryKeeperRepository.updateProfile({
        displayName: displayName.trim(),
        email: email?.trim() || db.profile.email,
      });
      setDb(updated);
    }
    navigate({ page: 'library' });
  };

  const registerDemo = (displayName: string, email: string) => {
    const nextSession = authService.registerDemo(displayName, email);
    setSession(nextSession);
    const nickname =
      '@' +
      displayName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/(^_|_$)/g, '');
    const updated = memoryKeeperRepository.updateProfile({
      displayName: displayName.trim(),
      email: email.trim(),
      nickname: nickname || '@player_archive',
    });
    setDb(updated);
    navigate({ page: 'library' });
  };

  const logout = () => {
    const nextSession = authService.logout();
    setSession(nextSession);
    navigate({ page: 'landing' });
  };

  const addGame = (input: AddGameInput): Game => {
    const nextDb = memoryKeeperRepository.addGame(input);
    setDb(nextDb);
    return nextDb.games[0];
  };

  const updateGameStatus = (gameId: string, status: GameStatus) => {
    setDb(memoryKeeperRepository.updateGameStatus(gameId, status));
  };

  const selectPlaythrough = (gameId: string, playthroughId: string) => {
    setDb(memoryKeeperRepository.selectPlaythrough(gameId, playthroughId));
  };

  const createPlaythrough = (input: CreatePlaythroughInput) => {
    setDb(memoryKeeperRepository.createPlaythrough(input));
  };

  const updateWhereILeftOff = (
    gameId: string,
    playthroughId: string,
    whereILeftOff: string,
    nextGoal?: string,
    hoursPlayed?: number
  ) => {
    setDb(
      memoryKeeperRepository.updateWhereILeftOff(
        gameId,
        playthroughId,
        whereILeftOff,
        nextGoal,
        hoursPlayed
      )
    );
  };

  const addDiaryEntry = (input: AddDiaryEntryInput) => {
    setDb(memoryKeeperRepository.addDiaryEntry(input));
  };

  const togglePinDiaryEntry = (
    gameId: string,
    playthroughId: string,
    entryId: string
  ) => {
    setDb(memoryKeeperRepository.togglePinDiaryEntry(gameId, playthroughId, entryId));
  };

  const deleteDiaryEntry = (
    gameId: string,
    playthroughId: string,
    entryId: string
  ) => {
    setDb(memoryKeeperRepository.deleteDiaryEntry(gameId, playthroughId, entryId));
  };

  const addCommunityComment = (input: AddCommunityCommentInput) => {
    setDb(memoryKeeperRepository.addCommunityComment(input));
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    setDb(memoryKeeperRepository.updateProfile(updates));
  };

  const updatePreferences = (updates: Partial<AppPreferences>) => {
    setDb(memoryKeeperRepository.updatePreferences(updates));
  };

  const resetDemoData = () => {
    const currentLang = db.preferences.language;
    const fresh = memoryKeeperRepository.resetToDemoData();
    if (currentLang && currentLang !== fresh.preferences.language) {
      setDb(memoryKeeperRepository.updatePreferences({ language: currentLang }));
    } else {
      setDb(fresh);
    }
  };

  const localizedGames = useMemo(
    () => localizeGamesForDisplay(db.games, language),
    [db.games, language]
  );

  const localizedActivities = useMemo(
    () => localizeActivitiesForDisplay(db.activities, language),
    [db.activities, language]
  );

  const localizedCommunityComments = useMemo(
    () => localizeCommentsForDisplay(db.communityComments, language),
    [db.communityComments, language]
  );

  const localizedProfile = useMemo(
    () => localizeProfileForDisplay(db.profile, language),
    [db.profile, language]
  );

  const value = useMemo<MemoryKeeperContextValue>(
    () => ({
      games: localizedGames,
      activities: localizedActivities,
      communityComments: localizedCommunityComments,
      profile: localizedProfile,
      preferences: db.preferences,
      language,
      setLanguage,
      theme,
      setTheme,
      t,
      session,
      route,
      navigate,
      loginDemo,
      registerDemo,
      logout,
      addGame,
      updateGameStatus,
      selectPlaythrough,
      createPlaythrough,
      updateWhereILeftOff,
      addDiaryEntry,
      togglePinDiaryEntry,
      deleteDiaryEntry,
      addCommunityComment,
      updateProfile,
      updatePreferences,
      resetDemoData,
    }),
    [
      localizedGames,
      localizedActivities,
      localizedCommunityComments,
      localizedProfile,
      db.preferences,
      language,
      theme,
      session,
      route,
    ]
  );

  return (
    <MemoryKeeperContext.Provider value={value}>
      {children}
    </MemoryKeeperContext.Provider>
  );
};

export function useMemoryKeeper(): MemoryKeeperContextValue {
  const ctx = useContext(MemoryKeeperContext);
  if (!ctx) {
    throw new Error('useMemoryKeeper must be used inside MemoryKeeperProvider');
  }
  return ctx;
}
