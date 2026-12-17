ALTER TABLE games
  ADD COLUMN cover_theme text NOT NULL DEFAULT 'custom-archive',
  ADD COLUMN custom_cover_url text;

ALTER TABLE diary_entries
  ADD COLUMN screenshot_scene_id text,
  ADD COLUMN screenshot_caption text;

ALTER TABLE user_games
  DROP CONSTRAINT user_games_active_playthrough_fk;

ALTER TABLE user_games
  ADD CONSTRAINT user_games_active_playthrough_fk
  FOREIGN KEY (id, active_playthrough_id)
  REFERENCES playthroughs (user_game_id, id)
  ON DELETE SET NULL (active_playthrough_id)
  DEFERRABLE INITIALLY DEFERRED;
