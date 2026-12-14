export type GameStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'on_hold'
  | 'dropped';

export type DiaryCategory =
  | 'note'
  | 'event'
  | 'reminder'
  | 'lore'
  | 'screenshot';

export type ActivityType =
  | 'session'
  | 'event'
  | 'manual_note'
  | 'external_sync';

export type LibraryViewMode = 'poster' | 'editorial';

export type AppLanguage = 'it' | 'en';

export type AppTheme = 'light' | 'dark';

export type CoverThemeId =
  | 'elden-ring'
  | 'hollow-knight'
  | 'baldurs-gate-3'
  | 'disco-elysium'
  | 'cyberpunk-2077'
  | 'hades'
  | 'zelda-totk'
  | 'custom-archive';

export type ScreenshotSceneId =
  | 'elden-siofra'
  | 'elden-haligtree'
  | 'hollow-city-of-tears'
  | 'bg3-shadowlands'
  | 'disco-martinaise'
  | 'cyberpunk-dogtown'
  | 'hades-asphodel'
  | 'zelda-sky-islands'
  | 'custom-url';

export interface DiaryEntry {
  id: string;
  playthroughId: string;
  gameId: string;
  category: DiaryCategory;
  title?: string;
  content: string;
  locationOrCharacter?: string;
  screenshotSceneId?: ScreenshotSceneId;
  customScreenshotUrl?: string;
  screenshotCaption?: string;
  createdAt: string; // ISO date string
  isPinned?: boolean;
}

export interface Playthrough {
  id: string;
  gameId: string;
  name: string;
  buildOrStyle?: string;
  startedAt: string;
  updatedAt: string;
  hoursPlayed: number;
  whereILeftOff: string;
  nextGoal?: string;
  isCompleted: boolean;
  entries: DiaryEntry[];
}

export interface Game {
  id: string;
  slug: string;
  title: string;
  developer: string;
  releaseYear: number;
  genres: string[];
  platform: string;
  status: GameStatus;
  dominantColor: string; // Hex or RGB for Ambient Glow
  secondaryColor: string;
  coverTheme: CoverThemeId;
  customCoverUrl?: string;
  synopsis: string;
  playthroughs: Playthrough[];
  activePlaythroughId: string;
  lastUpdatedAt: string;
}

export interface ActivityItem {
  id: string;
  gameId: string;
  gameTitle: string;
  gameCoverTheme: CoverThemeId;
  gameCustomCoverUrl?: string;
  playthroughName?: string;
  type: ActivityType;
  title: string;
  detail: string;
  sourceLabel?: string; // e.g., "Diario manuale", "Steam Deck (Simulato)", "PlayStation 5 (Simulato)"
  durationMinutes?: number;
  timestamp: string; // ISO date string
}

export interface UserProfile {
  id: string;
  displayName: string;
  nickname: string;
  email: string;
  bio: string;
  favoriteGenre: string;
  primaryPlatform: string;
  memberSince: string;
  avatarAccent: string;
}

export interface PrivacyPreferences {
  privateArchiveByDefault: boolean;
  hidePlaytimeOnSnapshots: boolean;
  localBackupReminder: boolean;
}

export interface CustomThemePalette {
  accent: string;
  accentSoft: string;
  accentMemory: string;
  accentMemorySoft: string;
  border: string;
}

export interface CustomThemeSettings {
  enabled: boolean;
  imageDataUrl?: string;
  applyToWholeApp: boolean; // applica il tema adattivo anche a landing/login
  intensity: number; // 0-100
  blurPx: number; // 0-12
  palette: CustomThemePalette | null;
}

export interface AppPreferences {
  language: AppLanguage;
  theme: AppTheme;
  ambientGlow: boolean;
  serifDiaryFont: boolean;
  defaultLibraryView: LibraryViewMode;
  privacy: PrivacyPreferences;
  customTheme: CustomThemeSettings;
}

export interface AuthSession {
  isAuthenticated: boolean;
  userId: string;
  email: string;
  displayName: string;
  lastLoginAt: string;
}

export interface CommunityComment {
  id: string;
  gameId: string;
  authorName: string;
  authorNickname: string;
  authorAccent?: string;
  content: string;
  isSpoiler: boolean;
  spoilerContext?: string;
  createdAt: string; // ISO date string
  isUserAuthored?: boolean;
}

export interface MemoryKeeperDatabase {
  version: number;
  games: Game[];
  activities: ActivityItem[];
  communityComments: CommunityComment[];
  profile: UserProfile;
  preferences: AppPreferences;
}

export type AppRoute =
  | { page: 'landing' }
  | { page: 'login' }
  | { page: 'register' }
  | { page: 'library' }
  | { page: 'diary' }
  | { page: 'game-detail'; gameId: string }
  | { page: 'activity' }
  | { page: 'profile' }
  | { page: 'settings' };

export interface SuggestedGameTemplate {
  title: string;
  developer: string;
  releaseYear: number;
  genres: string[];
  platform: string;
  dominantColor: string;
  secondaryColor: string;
  synopsis: string;
}
