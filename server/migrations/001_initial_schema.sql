CREATE TYPE game_status AS ENUM (
  'not_started',
  'in_progress',
  'completed',
  'on_hold',
  'dropped'
);

CREATE TYPE diary_category AS ENUM (
  'note',
  'event',
  'reminder',
  'lore',
  'screenshot'
);

CREATE TYPE content_visibility AS ENUM (
  'private',
  'friends',
  'public'
);

CREATE TYPE friendship_status AS ENUM (
  'pending',
  'accepted'
);

CREATE TYPE activity_type AS ENUM (
  'session',
  'event',
  'manual_note',
  'external_sync'
);

CREATE TABLE users (
  id uuid PRIMARY KEY,
  email text NOT NULL,
  password_hash text NOT NULL,
  display_name text NOT NULL,
  nickname text NOT NULL,
  bio text NOT NULL DEFAULT '',
  favorite_genre text NOT NULL DEFAULT '',
  primary_platform text NOT NULL DEFAULT '',
  avatar_accent text NOT NULL DEFAULT '#7c6af2',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX users_email_lower_unique ON users (lower(email));
CREATE UNIQUE INDEX users_nickname_lower_unique ON users (lower(nickname));

CREATE TABLE games (
  id uuid PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  developer text NOT NULL DEFAULT '',
  release_year smallint,
  genres text[] NOT NULL DEFAULT '{}',
  synopsis text NOT NULL DEFAULT '',
  dominant_color text NOT NULL DEFAULT '#7c6af2',
  secondary_color text NOT NULL DEFAULT '#d4a359',
  cover_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (release_year IS NULL OR release_year BETWEEN 1950 AND 2200)
);

CREATE INDEX games_title_lower_idx ON games (lower(title));

CREATE TABLE user_games (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id uuid NOT NULL REFERENCES games(id) ON DELETE RESTRICT,
  status game_status NOT NULL DEFAULT 'not_started',
  platform text NOT NULL DEFAULT '',
  active_playthrough_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, game_id),
  UNIQUE (id, user_id),
  UNIQUE (user_id, id),
  UNIQUE (id, game_id)
);

CREATE INDEX user_games_user_updated_idx
  ON user_games (user_id, updated_at DESC);

CREATE TABLE playthroughs (
  id uuid PRIMARY KEY,
  user_game_id uuid NOT NULL,
  user_id uuid NOT NULL,
  name text NOT NULL,
  build_or_style text,
  platform text NOT NULL DEFAULT '',
  started_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  hours_played numeric(8, 2) NOT NULL DEFAULT 0 CHECK (hours_played >= 0),
  where_left_off text NOT NULL DEFAULT '',
  next_goal text,
  is_completed boolean NOT NULL DEFAULT false,
  FOREIGN KEY (user_game_id, user_id)
    REFERENCES user_games (id, user_id) ON DELETE CASCADE,
  UNIQUE (user_game_id, id),
  UNIQUE (user_id, id),
  UNIQUE (user_id, user_game_id, id)
);

ALTER TABLE user_games
  ADD CONSTRAINT user_games_active_playthrough_fk
  FOREIGN KEY (id, active_playthrough_id)
  REFERENCES playthroughs (user_game_id, id)
  DEFERRABLE INITIALLY DEFERRED;

CREATE INDEX playthroughs_user_game_updated_idx
  ON playthroughs (user_game_id, updated_at DESC);

CREATE TABLE sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  playthrough_id uuid NOT NULL,
  started_at timestamptz NOT NULL,
  ended_at timestamptz,
  duration_minutes integer CHECK (duration_minutes IS NULL OR duration_minutes >= 0),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id, playthrough_id)
    REFERENCES playthroughs (user_id, id) ON DELETE CASCADE,
  CHECK (ended_at IS NULL OR ended_at >= started_at),
  UNIQUE (user_id, playthrough_id, id)
);

CREATE INDEX sessions_playthrough_started_idx
  ON sessions (playthrough_id, started_at DESC);

CREATE TABLE diary_entries (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  user_game_id uuid NOT NULL,
  playthrough_id uuid NOT NULL,
  session_id uuid,
  category diary_category NOT NULL DEFAULT 'note',
  title text,
  content text NOT NULL,
  location_or_character text,
  is_pinned boolean NOT NULL DEFAULT false,
  visibility content_visibility NOT NULL DEFAULT 'private',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id, user_game_id, playthrough_id)
    REFERENCES playthroughs (user_id, user_game_id, id) ON DELETE CASCADE,
  FOREIGN KEY (user_id, playthrough_id, session_id)
    REFERENCES sessions (user_id, playthrough_id, id)
    ON DELETE SET NULL (session_id),
  UNIQUE (id, user_id)
);

CREATE INDEX diary_entries_user_created_idx
  ON diary_entries (user_id, created_at DESC);
CREATE INDEX diary_entries_playthrough_created_idx
  ON diary_entries (playthrough_id, created_at DESC);
CREATE INDEX diary_entries_visibility_idx
  ON diary_entries (visibility, created_at DESC);

CREATE TABLE screenshots (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  user_game_id uuid NOT NULL,
  playthrough_id uuid,
  diary_entry_id uuid,
  storage_path text NOT NULL UNIQUE,
  caption text NOT NULL DEFAULT '',
  visibility content_visibility NOT NULL DEFAULT 'private',
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id, user_game_id)
    REFERENCES user_games (user_id, id) ON DELETE CASCADE,
  FOREIGN KEY (user_id, user_game_id, playthrough_id)
    REFERENCES playthroughs (user_id, user_game_id, id) ON DELETE CASCADE,
  FOREIGN KEY (diary_entry_id, user_id)
    REFERENCES diary_entries (id, user_id) ON DELETE CASCADE
);

CREATE INDEX screenshots_user_created_idx
  ON screenshots (user_id, created_at DESC);
CREATE INDEX screenshots_game_idx
  ON screenshots (user_game_id, created_at DESC);

CREATE TABLE comments (
  id uuid PRIMARY KEY,
  game_id uuid NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  author_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  playthrough_id uuid,
  content text NOT NULL,
  visibility content_visibility NOT NULL DEFAULT 'public',
  is_spoiler boolean NOT NULL DEFAULT false,
  spoiler_context text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (author_user_id, playthrough_id)
    REFERENCES playthroughs (user_id, id)
    ON DELETE SET NULL (playthrough_id)
);

CREATE INDEX comments_game_created_idx
  ON comments (game_id, created_at DESC);
CREATE INDEX comments_author_created_idx
  ON comments (author_user_id, created_at DESC);
CREATE INDEX comments_visibility_idx
  ON comments (visibility, created_at DESC);

CREATE TABLE friends (
  user_low uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_high uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_by_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status friendship_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_low, user_high),
  CHECK (user_low < user_high),
  CHECK (requested_by_user_id = user_low OR requested_by_user_id = user_high)
);

CREATE INDEX friends_user_low_status_idx ON friends (user_low, status);
CREATE INDEX friends_user_high_status_idx ON friends (user_high, status);

CREATE TABLE activity_events (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_game_id uuid,
  playthrough_id uuid,
  type activity_type NOT NULL,
  title text NOT NULL,
  detail text NOT NULL DEFAULT '',
  source_label text,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id, user_game_id)
    REFERENCES user_games (user_id, id) ON DELETE CASCADE,
  FOREIGN KEY (user_id, user_game_id, playthrough_id)
    REFERENCES playthroughs (user_id, user_game_id, id) ON DELETE CASCADE
);

CREATE INDEX activity_events_user_occurred_idx
  ON activity_events (user_id, occurred_at DESC);

CREATE TABLE auth_sessions (
  sid text PRIMARY KEY,
  sess jsonb NOT NULL,
  expire timestamptz NOT NULL
);

CREATE INDEX auth_sessions_expire_idx ON auth_sessions (expire);
