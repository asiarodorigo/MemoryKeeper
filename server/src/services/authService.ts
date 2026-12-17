import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { config } from '../config/env.js';
import { pool } from '../database/pool.js';
import { HttpError } from '../middleware/errors.js';

const registerSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(1).max(80),
  nickname: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .regex(/^@?[a-zA-Z0-9_]+$/)
    .optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
});

export interface PublicUser {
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

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  nickname: string;
  bio: string;
  favorite_genre: string;
  primary_platform: string;
  avatar_accent: string;
  created_at: Date;
}

interface AuthenticatedUserRow extends UserRow {
  password_hash: string;
}

function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    nickname: row.nickname,
    bio: row.bio,
    favoriteGenre: row.favorite_genre,
    primaryPlatform: row.primary_platform,
    avatarAccent: row.avatar_accent,
    createdAt: row.created_at.toISOString(),
  };
}

function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HttpError(400, 'Please check the supplied information.', 'VALIDATION_ERROR');
  }
  return result.data;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505'
  );
}

export async function registerUser(body: unknown): Promise<PublicUser> {
  const input = parseBody(registerSchema, body);
  const id = randomUUID();
  const generatedNickname = `@player_${id.slice(0, 8)}`;
  const nickname = (input.nickname ?? generatedNickname).replace(/^@?/, '@');
  const passwordHash = await bcrypt.hash(input.password, config.bcryptRounds);

  try {
    const result = await pool.query<UserRow>(
      `INSERT INTO users (id, email, password_hash, display_name, nickname)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, display_name, nickname, bio, favorite_genre,
                 primary_platform, avatar_accent, created_at`,
      [id, input.email, passwordHash, input.displayName, nickname],
    );
    return toPublicUser(result.rows[0]);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new HttpError(
        409,
        'Unable to create an account with those details.',
        'ACCOUNT_CONFLICT',
      );
    }
    throw error;
  }
}

export async function authenticateUser(body: unknown): Promise<PublicUser> {
  const input = parseBody(loginSchema, body);
  const result = await pool.query<AuthenticatedUserRow>(
    `SELECT id, email, password_hash, display_name, nickname, bio,
            favorite_genre, primary_platform, avatar_accent, created_at
     FROM users
     WHERE lower(email) = $1`,
    [input.email],
  );

  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(input.password, user.password_hash))) {
    throw new HttpError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS');
  }
  return toPublicUser(user);
}

export async function getUserById(userId: string): Promise<PublicUser | null> {
  const result = await pool.query<UserRow>(
    `SELECT id, email, display_name, nickname, bio, favorite_genre,
            primary_platform, avatar_accent, created_at
     FROM users
     WHERE id = $1`,
    [userId],
  );
  const user = result.rows[0];
  return user ? toPublicUser(user) : null;
}

export async function updateUserProfile(
  userId: string,
  input: {
    displayName?: string;
    nickname?: string;
    bio?: string;
    favoriteGenre?: string;
    primaryPlatform?: string;
    avatarAccent?: string;
  },
): Promise<PublicUser> {
  const nickname = input.nickname?.replace(/^@?/, '@');
  try {
    const result = await pool.query<UserRow>(
      `UPDATE users SET
         display_name = CASE WHEN $2 THEN $3 ELSE display_name END,
         nickname = CASE WHEN $4 THEN $5 ELSE nickname END,
         bio = CASE WHEN $6 THEN $7 ELSE bio END,
         favorite_genre = CASE WHEN $8 THEN $9 ELSE favorite_genre END,
         primary_platform = CASE WHEN $10 THEN $11 ELSE primary_platform END,
         avatar_accent = CASE WHEN $12 THEN $13 ELSE avatar_accent END,
         updated_at = now()
       WHERE id = $1
       RETURNING id, email, display_name, nickname, bio, favorite_genre,
                 primary_platform, avatar_accent, created_at`,
      [
        userId,
        input.displayName !== undefined,
        input.displayName?.trim() ?? null,
        input.nickname !== undefined,
        nickname ?? null,
        input.bio !== undefined,
        input.bio?.trim() ?? null,
        input.favoriteGenre !== undefined,
        input.favoriteGenre?.trim() ?? null,
        input.primaryPlatform !== undefined,
        input.primaryPlatform?.trim() ?? null,
        input.avatarAccent !== undefined,
        input.avatarAccent?.trim() ?? null,
      ],
    );
    if (!result.rows[0]) {
      throw new HttpError(404, 'The account was not found.', 'USER_NOT_FOUND');
    }
    return toPublicUser(result.rows[0]);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new HttpError(409, 'That nickname is already in use.', 'NICKNAME_CONFLICT');
    }
    throw error;
  }
}
