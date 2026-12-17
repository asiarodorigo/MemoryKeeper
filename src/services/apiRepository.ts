import { memoryKeeperRepository } from './repository';
import { apiRequest } from './apiClient';
import {
  ActivityItem,
  AppPreferences,
  AuthSession,
  CommunityComment,
  Game,
  UserProfile,
} from '../types/domain';
import {
  AddCommunityCommentInput,
  AddDiaryEntryInput,
  AddGameInput,
  CreatePlaythroughInput,
} from './repository';

interface ApiUser {
  id: string;
  email: string;
  displayName: string;
  nickname: string;
  bio: string;
  favoriteGenre: string;
  primaryPlatform: string;
  avatarAccent: string;
  createdAt: string;
}

interface AuthResponse {
  user: ApiUser;
}

interface AuthSessionResponse {
  authenticated: boolean;
  user: ApiUser | null;
}

interface ApiArchiveResponse {
  games: Game[];
  activities: ActivityItem[];
  communityComments: CommunityComment[];
  profile: UserProfile;
  preferences: AppPreferences;
}

function toProfile(user: ApiUser): UserProfile {
  return {
    id: user.id,
    displayName: user.displayName,
    nickname: user.nickname,
    email: user.email,
    bio: user.bio,
    favoriteGenre: user.favoriteGenre,
    primaryPlatform: user.primaryPlatform,
    memberSince: user.createdAt.slice(0, 10),
    avatarAccent: user.avatarAccent,
  };
}

export function toAuthSession(user: ApiUser): AuthSession {
  return {
    isAuthenticated: true,
    userId: user.id,
    email: user.email,
    displayName: user.displayName,
    lastLoginAt: new Date().toISOString(),
  };
}

export async function getApiSession(): Promise<AuthSession | null> {
  const response = await apiRequest<AuthSessionResponse>('/auth/session');
  if (!response.authenticated || !response.user) return null;
  return toAuthSession(response.user);
}

export async function loginWithApi(
  email: string,
  password: string,
): Promise<AuthSession> {
  const response = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  return toAuthSession(response.user);
}

export async function registerWithApi(
  displayName: string,
  email: string,
  password: string,
): Promise<AuthSession> {
  const response = await apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: { displayName, email, password },
  });
  return toAuthSession(response.user);
}

export async function logoutFromApi(): Promise<void> {
  await apiRequest<void>('/auth/logout', { method: 'POST' });
}

export async function loadApiArchive(
  preferences: AppPreferences,
): Promise<ApiArchiveResponse & { user: ApiUser }> {
  const [library, activity, profile] = await Promise.all([
    apiRequest<{ games: Game[] }>('/library'),
    apiRequest<{ activities: ActivityItem[] }>('/activity'),
    apiRequest<{ user: ApiUser }>('/users/me'),
  ]);
  const commentsByGame = await Promise.all(
    library.games.map((game) =>
      apiRequest<{ comments: CommunityComment[] }>(
        `/comments?gameId=${encodeURIComponent(game.id)}`,
      ),
    ),
  );
  return {
    games: library.games,
    activities: activity.activities,
    communityComments: commentsByGame.flatMap((result) => result.comments),
    profile: toProfile(profile.user),
    preferences,
    user: profile.user,
  };
}

export async function addGameToApi(input: AddGameInput): Promise<Game> {
  const response = await apiRequest<{ game: Game }>('/library', {
    method: 'POST',
    body: input,
  });
  return response.game;
}

export async function updateGameStatusApi(
  gameId: string,
  status: Game['status'],
): Promise<void> {
  await apiRequest<void>(`/library/${encodeURIComponent(gameId)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

export async function selectPlaythroughApi(
  gameId: string,
  playthroughId: string,
): Promise<void> {
  await apiRequest<void>(
    `/library/${encodeURIComponent(gameId)}/active-playthrough`,
    { method: 'PATCH', body: { playthroughId } },
  );
}

export async function createPlaythroughApi(
  input: CreatePlaythroughInput,
): Promise<void> {
  await apiRequest<void>(
    `/library/${encodeURIComponent(input.gameId)}/playthroughs`,
    {
      method: 'POST',
      body: {
        name: input.name,
        platform: input.buildOrStyle ?? '',
        whereLeftOff: input.whereILeftOff ?? '',
      },
    },
  );
}

export async function updatePlaythroughApi(
  playthroughId: string,
  whereILeftOff: string,
  nextGoal?: string,
  hoursPlayed?: number,
): Promise<void> {
  await apiRequest<void>(`/playthroughs/${encodeURIComponent(playthroughId)}`, {
    method: 'PATCH',
    body: { whereLeftOff: whereILeftOff, nextGoal, hoursPlayed },
  });
}

export async function addDiaryEntryApi(input: AddDiaryEntryInput): Promise<void> {
  await apiRequest<void>(
    `/playthroughs/${encodeURIComponent(input.playthroughId)}/diary`,
    {
      method: 'POST',
      body: {
        category: input.category,
        title: input.title,
        content: input.content,
        locationOrCharacter: input.locationOrCharacter,
        screenshotSceneId: input.screenshotSceneId,
        screenshotCaption: input.screenshotCaption,
        isPinned: input.isPinned,
        visibility: 'private',
      },
    },
  );
}

export async function updateDiaryEntryApi(
  entryId: string,
  updates: { isPinned?: boolean },
): Promise<void> {
  await apiRequest<void>(`/diary/${encodeURIComponent(entryId)}`, {
    method: 'PATCH',
    body: updates,
  });
}

export async function deleteDiaryEntryApi(entryId: string): Promise<void> {
  await apiRequest<void>(`/diary/${encodeURIComponent(entryId)}`, {
    method: 'DELETE',
  });
}

export async function addCommentApi(
  input: AddCommunityCommentInput,
): Promise<void> {
  await apiRequest<void>('/comments', {
    method: 'POST',
    body: { ...input, visibility: 'public' },
  });
}

export async function updateProfileApi(
  updates: Partial<UserProfile>,
): Promise<void> {
  const {
    displayName,
    nickname,
    bio,
    favoriteGenre,
    primaryPlatform,
    avatarAccent,
  } = updates;
  await apiRequest<void>('/users/me', {
    method: 'PATCH',
    body: {
      displayName,
      nickname,
      bio,
      favoriteGenre,
      primaryPlatform,
      avatarAccent,
    },
  });
}

export async function importLocalArchive(): Promise<{
  imported: boolean;
  summary: Record<string, unknown>;
}> {
  const local = memoryKeeperRepository.loadDatabase();
  const games = local.games.map((game) => ({
    ...game,
    customCoverUrl: isDataUrl(game.customCoverUrl) ? undefined : game.customCoverUrl,
    playthroughs: game.playthroughs.map((playthrough) => ({
      ...playthrough,
      entries: playthrough.entries.map((entry) => ({
        ...entry,
        customScreenshotUrl: isDataUrl(entry.customScreenshotUrl)
          ? undefined
          : entry.customScreenshotUrl,
      })),
    })),
  }));
  const response = await apiRequest<{
    imported: boolean;
    summary: Record<string, unknown>;
  }>('/import/local-archive', {
    method: 'POST',
    body: {
      version: local.version,
      games,
      activities: local.activities,
      communityComments: local.communityComments,
      profile: local.profile,
    },
  });
  return response;
}

function isDataUrl(value: string | undefined): boolean {
  return Boolean(value && /^data:/i.test(value));
}
