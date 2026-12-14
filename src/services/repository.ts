import {
  createInitialDatabase,
  DEMO_ACTIVITIES,
  DEMO_COMMUNITY_COMMENTS,
  DEMO_GAMES,
} from '../data/demoData';
import {
  ActivityItem,
  AppPreferences,
  CommunityComment,
  DiaryCategory,
  DiaryEntry,
  Game,
  GameStatus,
  MemoryKeeperDatabase,
  Playthrough,
  ScreenshotSceneId,
  UserProfile,
} from '../types/domain';

const STORAGE_KEY = 'memorykeeper_archive_db_v1';

export interface AddGameInput {
  title: string;
  developer: string;
  releaseYear: number;
  genres: string[];
  platform: string;
  status: GameStatus;
  dominantColor: string;
  secondaryColor: string;
  customCoverUrl?: string;
  synopsis?: string;
  initialPlaythroughName?: string;
  whereILeftOff?: string;
}

export interface AddDiaryEntryInput {
  gameId: string;
  playthroughId: string;
  content: string;
  title?: string;
  category?: DiaryCategory;
  locationOrCharacter?: string;
  screenshotSceneId?: ScreenshotSceneId;
  customScreenshotUrl?: string;
  screenshotCaption?: string;
  isPinned?: boolean;
}

export interface CreatePlaythroughInput {
  gameId: string;
  name: string;
  buildOrStyle?: string;
  whereILeftOff?: string;
  hoursPlayed?: number;
}

export interface AddCommunityCommentInput {
  gameId: string;
  content: string;
  isSpoiler: boolean;
  spoilerContext?: string;
}

export interface MemoryKeeperRepository {
  loadDatabase(): MemoryKeeperDatabase;
  saveDatabase(db: MemoryKeeperDatabase): void;
  resetToDemoData(): MemoryKeeperDatabase;
  addGame(input: AddGameInput): MemoryKeeperDatabase;
  updateGameStatus(gameId: string, status: GameStatus): MemoryKeeperDatabase;
  selectPlaythrough(gameId: string, playthroughId: string): MemoryKeeperDatabase;
  createPlaythrough(input: CreatePlaythroughInput): MemoryKeeperDatabase;
  updateWhereILeftOff(
    gameId: string,
    playthroughId: string,
    whereILeftOff: string,
    nextGoal?: string,
    hoursPlayed?: number
  ): MemoryKeeperDatabase;
  addDiaryEntry(input: AddDiaryEntryInput): MemoryKeeperDatabase;
  togglePinDiaryEntry(gameId: string, playthroughId: string, entryId: string): MemoryKeeperDatabase;
  deleteDiaryEntry(gameId: string, playthroughId: string, entryId: string): MemoryKeeperDatabase;
  updateProfile(profile: Partial<UserProfile>): MemoryKeeperDatabase;
  updatePreferences(preferences: Partial<AppPreferences>): MemoryKeeperDatabase;
  addCommunityComment(input: AddCommunityCommentInput): MemoryKeeperDatabase;
}

const STATUS_LABELS: Record<GameStatus, { it: string; en: string }> = {
  not_started: { it: 'Da iniziare', en: 'Not Started' },
  in_progress: { it: 'In corso', en: 'In Progress' },
  completed: { it: 'Completato', en: 'Completed' },
  on_hold: { it: 'In pausa', en: 'On Hold' },
  dropped: { it: 'Abbandonato', en: 'Dropped' },
};

export class LocalStorageMemoryKeeperRepository implements MemoryKeeperRepository {
  loadDatabase(): MemoryKeeperDatabase {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createInitialDatabase();
        this.saveDatabase(initial);
        return initial;
      }
      const parsed = JSON.parse(raw) as MemoryKeeperDatabase;
      if (!parsed || !Array.isArray(parsed.games)) {
        const fallback = createInitialDatabase();
        this.saveDatabase(fallback);
        return fallback;
      }
      // Sincronizza copertine e palette colore dei titoli demo se mancanti in localStorage
      let didBackfill = false;
      if (!parsed.preferences.language) {
        parsed.preferences.language = 'it';
      }
      if (!parsed.preferences.theme) {
        parsed.preferences.theme = 'light';
      }
      if (!parsed.preferences.customTheme) {
        parsed.preferences.customTheme = {
          enabled: false,
          imageDataUrl: undefined,
          applyToWholeApp: false,
          intensity: 35,
          blurPx: 2,
          palette: null,
        };
        didBackfill = true;
      } else {
        const ct = parsed.preferences.customTheme as Partial<MemoryKeeperDatabase['preferences']['customTheme']>;
        if (typeof ct.enabled !== 'boolean') { ct.enabled = false; didBackfill = true; }
        if (typeof ct.applyToWholeApp !== 'boolean') {
          ct.applyToWholeApp = Boolean(ct.enabled && ct.imageDataUrl);
          didBackfill = true;
        }
        if (typeof ct.intensity !== 'number') { ct.intensity = 35; didBackfill = true; }
        if (typeof ct.blurPx !== 'number') { ct.blurPx = 2; didBackfill = true; }
        if (ct.palette === undefined) { ct.palette = null; didBackfill = true; }
        parsed.preferences.customTheme = ct as MemoryKeeperDatabase['preferences']['customTheme'];
      }
      parsed.games = parsed.games.map((game) => {
        const demoMatch = DEMO_GAMES.find(
          (dg) => dg.id === game.id || dg.slug === game.slug
        );
        if (!demoMatch) return game;
        const nextCover = game.customCoverUrl || demoMatch.customCoverUrl;
        const nextDominant = demoMatch.dominantColor || game.dominantColor;
        const nextSecondary = demoMatch.secondaryColor || game.secondaryColor;
        if (
          nextCover !== game.customCoverUrl ||
          nextDominant !== game.dominantColor ||
          nextSecondary !== game.secondaryColor
        ) {
          didBackfill = true;
          return {
            ...game,
            customCoverUrl: nextCover,
            dominantColor: nextDominant,
            secondaryColor: nextSecondary,
          };
        }
        return game;
      });

      if (Array.isArray(parsed.activities)) {
        parsed.activities = parsed.activities.map((act) => {
          const demoGame = DEMO_GAMES.find((dg) => dg.id === act.gameId);
          const demoAct = DEMO_ACTIVITIES.find((da) => da.id === act.id);
          const nextCover =
            act.gameCustomCoverUrl ||
            demoAct?.gameCustomCoverUrl ||
            demoGame?.customCoverUrl;
          if (nextCover && nextCover !== act.gameCustomCoverUrl) {
            didBackfill = true;
            return { ...act, gameCustomCoverUrl: nextCover };
          }
          return act;
        });
      }

      if (!Array.isArray(parsed.communityComments)) {
        parsed.communityComments = DEMO_COMMUNITY_COMMENTS.map((comment) => ({
          ...comment,
        }));
        didBackfill = true;
      }

      if (didBackfill) {
        this.saveDatabase(parsed);
      }

      return parsed;
    } catch {
      return createInitialDatabase();
    }
  }

  saveDatabase(db: MemoryKeeperDatabase): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors in private mode
    }
  }

  resetToDemoData(): MemoryKeeperDatabase {
    const fresh = createInitialDatabase();
    this.saveDatabase(fresh);
    return fresh;
  }

  addGame(input: AddGameInput): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const lang = db.preferences.language || 'it';
    const now = new Date().toISOString();
    const gameId = `game-${Date.now()}`;
    const playthroughId = `pt-${Date.now()}`;
    const slug = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const initialPlaythrough: Playthrough = {
      id: playthroughId,
      gameId,
      name:
        input.initialPlaythroughName?.trim() ||
        (lang === 'en' ? 'First Playthrough' : 'Prima Partita'),
      buildOrStyle: input.platform,
      startedAt: now,
      updatedAt: now,
      hoursPlayed: 0,
      whereILeftOff:
        input.whereILeftOff?.trim() ||
        (lang === 'en'
          ? 'Just added to your personal archive. Write your first resume point here when you start playing.'
          : 'Appena aggiunto all’archivio personale. Annota qui il tuo primo punto di ripresa quando inizi la sessione.'),
      nextGoal:
        lang === 'en'
          ? 'Start exploring and record your first impressions.'
          : 'Iniziare l’esplorazione e registrare le prime impressioni.',
      isCompleted: input.status === 'completed',
      entries: [],
    };

    const newGame: Game = {
      id: gameId,
      slug: slug || gameId,
      title: input.title.trim(),
      developer: input.developer.trim() || (lang === 'en' ? 'Independent Studio' : 'Studio Indipendente'),
      releaseYear: input.releaseYear || new Date().getFullYear(),
      genres: input.genres.length > 0 ? input.genres : [lang === 'en' ? 'Adventure' : 'Avventura'],
      platform: input.platform.trim() || 'PC',
      status: input.status,
      dominantColor: input.dominantColor || '#7c6af2',
      secondaryColor: input.secondaryColor || '#d4a359',
      coverTheme: 'custom-archive',
      customCoverUrl: input.customCoverUrl?.trim() || undefined,
      synopsis:
        input.synopsis?.trim() ||
        'Archivio di memoria personale dedicato a questo titolo. Ogni partita mantiene i propri ricordi e punti di ripresa.',
      playthroughs: [initialPlaythrough],
      activePlaythroughId: playthroughId,
      lastUpdatedAt: now,
    };

    const statusLabel = STATUS_LABELS[input.status][lang];
    const newActivity: ActivityItem = {
      id: `act-${Date.now()}`,
      gameId,
      gameTitle: newGame.title,
      gameCoverTheme: newGame.coverTheme,
      gameCustomCoverUrl: newGame.customCoverUrl,
      playthroughName: initialPlaythrough.name,
      type: 'event',
      title:
        lang === 'en'
          ? `Added "${newGame.title}" to library (${statusLabel})`
          : `Aggiunto "${newGame.title}" alla libreria (${statusLabel})`,
      detail:
        lang === 'en'
          ? `Memory card initialized with run "${initialPlaythrough.name}".`
          : `Inizializzata la scheda di memoria con la run "${initialPlaythrough.name}".`,
      sourceLabel: lang === 'en' ? 'Personal library' : 'Libreria personale',
      timestamp: now,
    };

    const nextDb: MemoryKeeperDatabase = {
      ...db,
      games: [newGame, ...db.games],
      activities: [newActivity, ...db.activities],
    };

    this.saveDatabase(nextDb);
    return nextDb;
  }

  updateGameStatus(gameId: string, status: GameStatus): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const lang = db.preferences.language || 'it';
    const now = new Date().toISOString();
    let targetGame: Game | undefined;

    const games = db.games.map((game) => {
      if (game.id !== gameId) return game;
      targetGame = {
        ...game,
        status,
        lastUpdatedAt: now,
      };
      return targetGame;
    });

    const activities = [...db.activities];
    if (targetGame) {
      const statusLabel = STATUS_LABELS[status][lang];
      activities.unshift({
        id: `act-${Date.now()}`,
        gameId: targetGame.id,
        gameTitle: targetGame.title,
        gameCoverTheme: targetGame.coverTheme,
        gameCustomCoverUrl: targetGame.customCoverUrl,
        type: 'event',
        title:
          lang === 'en'
            ? `Status updated to "${statusLabel}"`
            : `Stato aggiornato in "${statusLabel}"`,
        detail:
          lang === 'en'
            ? `Library status for ${targetGame.title} was updated by the player.`
            : `Lo stato in libreria di ${targetGame.title} è stato modificato dal giocatore.`,
        sourceLabel: lang === 'en' ? 'Library status' : 'Stato libreria',
        timestamp: now,
      });
    }

    const nextDb: MemoryKeeperDatabase = { ...db, games, activities };
    this.saveDatabase(nextDb);
    return nextDb;
  }

  selectPlaythrough(gameId: string, playthroughId: string): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const games = db.games.map((game) => {
      if (game.id !== gameId) return game;
      const exists = game.playthroughs.some((pt) => pt.id === playthroughId);
      if (!exists) return game;
      return {
        ...game,
        activePlaythroughId: playthroughId,
      };
    });

    const nextDb: MemoryKeeperDatabase = { ...db, games };
    this.saveDatabase(nextDb);
    return nextDb;
  }

  createPlaythrough(input: CreatePlaythroughInput): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const lang = db.preferences.language || 'it';
    const now = new Date().toISOString();
    const newPtId = `pt-${Date.now()}`;
    let targetGame: Game | undefined;

    const games = db.games.map((game) => {
      if (game.id !== input.gameId) return game;
      const newPt: Playthrough = {
        id: newPtId,
        gameId: game.id,
        name: input.name.trim(),
        buildOrStyle: input.buildOrStyle?.trim() || undefined,
        startedAt: now,
        updatedAt: now,
        hoursPlayed: input.hoursPlayed ?? 0,
        whereILeftOff:
          input.whereILeftOff?.trim() ||
          (lang === 'en'
            ? 'New playthrough started. Write where you left off at the end of the session here.'
            : 'Nuova partita avviata. Scrivi qui dove ti sei fermato al termine della sessione.'),
        nextGoal:
          lang === 'en'
            ? 'Define the initial direction for this playthrough.'
            : 'Definire la direzione iniziale di questa partita.',
        isCompleted: false,
        entries: [],
      };
      targetGame = {
        ...game,
        playthroughs: [...game.playthroughs, newPt],
        activePlaythroughId: newPtId,
        lastUpdatedAt: now,
      };
      return targetGame;
    });

    const activities = [...db.activities];
    if (targetGame) {
      activities.unshift({
        id: `act-${Date.now()}`,
        gameId: targetGame.id,
        gameTitle: targetGame.title,
        gameCoverTheme: targetGame.coverTheme,
        gameCustomCoverUrl: targetGame.customCoverUrl,
        playthroughName: input.name.trim(),
        type: 'session',
        title:
          lang === 'en'
            ? `Started new playthrough: "${input.name.trim()}"`
            : `Iniziata nuova partita: "${input.name.trim()}"`,
        detail: input.buildOrStyle
          ? (lang === 'en' ? `Setup / Style: ${input.buildOrStyle}` : `Configurazione / Stile: ${input.buildOrStyle}`)
          : (lang === 'en' ? 'New separate multi-playthrough diary.' : 'Nuovo diario multi-playthrough separato.'),
        sourceLabel: lang === 'en' ? 'Playthrough management' : 'Gestione partite',
        timestamp: now,
      });
    }

    const nextDb: MemoryKeeperDatabase = { ...db, games, activities };
    this.saveDatabase(nextDb);
    return nextDb;
  }

  updateWhereILeftOff(
    gameId: string,
    playthroughId: string,
    whereILeftOff: string,
    nextGoal?: string,
    hoursPlayed?: number
  ): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const lang = db.preferences.language || 'it';
    const now = new Date().toISOString();
    let targetGame: Game | undefined;
    let targetPtName = '';

    const games = db.games.map((game) => {
      if (game.id !== gameId) return game;
      const playthroughs = game.playthroughs.map((pt) => {
        if (pt.id !== playthroughId) return pt;
        targetPtName = pt.name;
        return {
          ...pt,
          whereILeftOff: whereILeftOff.trim(),
          nextGoal: nextGoal !== undefined ? nextGoal.trim() : pt.nextGoal,
          hoursPlayed: hoursPlayed !== undefined ? hoursPlayed : pt.hoursPlayed,
          updatedAt: now,
        };
      });
      targetGame = {
        ...game,
        playthroughs,
        lastUpdatedAt: now,
      };
      return targetGame;
    });

    const activities = [...db.activities];
    if (targetGame) {
      activities.unshift({
        id: `act-${Date.now()}`,
        gameId: targetGame.id,
        gameTitle: targetGame.title,
        gameCoverTheme: targetGame.coverTheme,
        gameCustomCoverUrl: targetGame.customCoverUrl,
        playthroughName: targetPtName,
        type: 'session',
        title:
          lang === 'en'
            ? 'Updated "Where I left off" reminder'
            : 'Aggiornato promemoria "Dove mi ero fermato"',
        detail: whereILeftOff.trim().slice(0, 140) + (whereILeftOff.trim().length > 140 ? '…' : ''),
        sourceLabel: lang === 'en' ? 'Quick resume' : 'Ripresa rapida',
        timestamp: now,
      });
    }

    const nextDb: MemoryKeeperDatabase = { ...db, games, activities };
    this.saveDatabase(nextDb);
    return nextDb;
  }

  addDiaryEntry(input: AddDiaryEntryInput): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const lang = db.preferences.language || 'it';
    const now = new Date().toISOString();
    const category: DiaryCategory = input.category || 'note';

    const newEntry: DiaryEntry = {
      id: `entry-${Date.now()}`,
      playthroughId: input.playthroughId,
      gameId: input.gameId,
      category,
      title: input.title?.trim() || undefined,
      content: input.content.trim(),
      locationOrCharacter: input.locationOrCharacter?.trim() || undefined,
      screenshotSceneId: input.screenshotSceneId,
      customScreenshotUrl: input.customScreenshotUrl?.trim() || undefined,
      screenshotCaption: input.screenshotCaption?.trim() || undefined,
      createdAt: now,
      isPinned: Boolean(input.isPinned),
    };

    let targetGame: Game | undefined;
    let targetPtName = '';

    const games = db.games.map((game) => {
      if (game.id !== input.gameId) return game;
      const playthroughs = game.playthroughs.map((pt) => {
        if (pt.id !== input.playthroughId) return pt;
        targetPtName = pt.name;
        return {
          ...pt,
          updatedAt: now,
          entries: [newEntry, ...pt.entries],
        };
      });
      targetGame = {
        ...game,
        playthroughs,
        lastUpdatedAt: now,
      };
      return targetGame;
    });

    const activities = [...db.activities];
    if (targetGame) {
      const activityType = category === 'event' ? 'event' : 'manual_note';
      const heading = newEntry.title
        ? (lang === 'en' ? `New diary memory: "${newEntry.title}"` : `Nuovo ricordo nel diario: "${newEntry.title}"`)
        : (lang === 'en' ? 'Added a new personal diary memory' : 'Annotato un nuovo ricordo nel diario personale');

      activities.unshift({
        id: `act-${Date.now()}`,
        gameId: targetGame.id,
        gameTitle: targetGame.title,
        gameCoverTheme: targetGame.coverTheme,
        gameCustomCoverUrl: targetGame.customCoverUrl,
        playthroughName: targetPtName,
        type: activityType,
        title: heading,
        detail:
          newEntry.content.slice(0, 145) + (newEntry.content.length > 145 ? '…' : ''),
        sourceLabel: lang === 'en' ? 'Personal diary' : 'Diario personale',
        timestamp: now,
      });
    }

    const nextDb: MemoryKeeperDatabase = { ...db, games, activities };
    this.saveDatabase(nextDb);
    return nextDb;
  }

  togglePinDiaryEntry(
    gameId: string,
    playthroughId: string,
    entryId: string
  ): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const games = db.games.map((game) => {
      if (game.id !== gameId) return game;
      return {
        ...game,
        playthroughs: game.playthroughs.map((pt) => {
          if (pt.id !== playthroughId) return pt;
          return {
            ...pt,
            entries: pt.entries.map((entry) =>
              entry.id === entryId ? { ...entry, isPinned: !entry.isPinned } : entry
            ),
          };
        }),
      };
    });

    const nextDb: MemoryKeeperDatabase = { ...db, games };
    this.saveDatabase(nextDb);
    return nextDb;
  }

  deleteDiaryEntry(
    gameId: string,
    playthroughId: string,
    entryId: string
  ): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const games = db.games.map((game) => {
      if (game.id !== gameId) return game;
      return {
        ...game,
        playthroughs: game.playthroughs.map((pt) => {
          if (pt.id !== playthroughId) return pt;
          return {
            ...pt,
            entries: pt.entries.filter((entry) => entry.id !== entryId),
          };
        }),
      };
    });

    const nextDb: MemoryKeeperDatabase = { ...db, games };
    this.saveDatabase(nextDb);
    return nextDb;
  }

  addCommunityComment(input: AddCommunityCommentInput): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const now = new Date().toISOString();
    const comment: CommunityComment = {
      id: `comm-user-${Date.now()}`,
      gameId: input.gameId,
      authorName: db.profile.displayName,
      authorNickname: db.profile.nickname,
      authorAccent: db.profile.avatarAccent,
      content: input.content.trim(),
      isSpoiler: input.isSpoiler,
      spoilerContext: input.isSpoiler
        ? input.spoilerContext?.trim() || undefined
        : undefined,
      createdAt: now,
      isUserAuthored: true,
    };

    if (!comment.content) return db;

    const nextDb: MemoryKeeperDatabase = {
      ...db,
      communityComments: [comment, ...db.communityComments],
    };
    this.saveDatabase(nextDb);
    return nextDb;
  }

  updateProfile(profileUpdates: Partial<UserProfile>): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const nextDb: MemoryKeeperDatabase = {
      ...db,
      profile: {
        ...db.profile,
        ...profileUpdates,
      },
    };
    this.saveDatabase(nextDb);
    return nextDb;
  }

  updatePreferences(prefUpdates: Partial<AppPreferences>): MemoryKeeperDatabase {
    const db = this.loadDatabase();
    const nextDb: MemoryKeeperDatabase = {
      ...db,
      preferences: {
        ...db.preferences,
        ...prefUpdates,
        privacy: {
          ...db.preferences.privacy,
          ...(prefUpdates.privacy || {}),
        },
      },
    };
    this.saveDatabase(nextDb);
    return nextDb;
  }
}

export const memoryKeeperRepository = new LocalStorageMemoryKeeperRepository();
