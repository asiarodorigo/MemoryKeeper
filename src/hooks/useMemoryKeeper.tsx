import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_GAMES, DEMO_USER_PROFILE } from '../data/demoData';
import {
  DEMO_ACTIVITIES_EN_TRANSLATIONS,
  DEMO_GAME_EN_TRANSLATIONS,
  pickLang,
} from '../i18n/translations';
import { authService } from '../services/authService';
import {
  AddDiaryEntryInput,
  AddGameInput,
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
  Game,
  GameStatus,
  UserProfile,
} from '../types/domain';

interface MemoryKeeperContextValue {
  games: Game[];
  activities: ActivityItem[];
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

function localizeGamesForDisplay(games: Game[], lang: AppLanguage): Game[] {
  if (lang === 'it') return games;

  return games.map((game) => {
    const gameEn = DEMO_GAME_EN_TRANSLATIONS[game.id];
    const demoOriginalGame = DEMO_GAMES.find((dg) => dg.id === game.id);
    if (!gameEn || !demoOriginalGame) return game;

    return {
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
        if (!ptEn || !demoOriginalPt) return pt;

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
  });
}

function localizeActivitiesForDisplay(
  activities: ActivityItem[],
  lang: AppLanguage
): ActivityItem[] {
  if (lang === 'it') return activities;

  return activities.map((act) => {
    const actEn = DEMO_ACTIVITIES_EN_TRANSLATIONS[act.id];
    if (!actEn) return act;
    return {
      ...act,
      playthroughName: actEn.playthroughName ?? act.playthroughName,
      title: actEn.title,
      detail: actEn.detail,
      sourceLabel: actEn.sourceLabel ?? act.sourceLabel,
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

  const localizedProfile = useMemo(
    () => localizeProfileForDisplay(db.profile, language),
    [db.profile, language]
  );

  const value = useMemo<MemoryKeeperContextValue>(
    () => ({
      games: localizedGames,
      activities: localizedActivities,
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
      updateProfile,
      updatePreferences,
      resetDemoData,
    }),
    [
      localizedGames,
      localizedActivities,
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
