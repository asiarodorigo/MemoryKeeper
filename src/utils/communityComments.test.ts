import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_COMMUNITY_COMMENTS } from '../data/demoData';
import { DEMO_COMMENTS_EN_TRANSLATIONS } from '../i18n/translations';
import { LocalStorageMemoryKeeperRepository } from '../services/repository';

describe('Community comments data, persistence and i18n', () => {
  const store: Record<string, string> = {};

  beforeEach(() => {
    for (const key of Object.keys(store)) delete store[key];
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => (key in store ? store[key] : null),
        setItem: (key: string, value: string) => {
          store[key] = value;
        },
        removeItem: (key: string) => {
          delete store[key];
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('popola Elden Ring, Baldur’s Gate 3 e Hollow Knight con commenti visibili e spoiler con contesto', () => {
    for (const gameId of [
      'game-elden-ring',
      'game-baldurs-gate-3',
      'game-hollow-knight',
    ]) {
      const comments = DEMO_COMMUNITY_COMMENTS.filter((c) => c.gameId === gameId);
      expect(comments.length).toBeGreaterThanOrEqual(2);
      expect(comments.some((c) => !c.isSpoiler)).toBe(true);
      expect(
        comments.some((c) => c.isSpoiler && Boolean(c.spoilerContext?.trim()))
      ).toBe(true);
    }
  });

  it('fornisce traduzioni inglesi per tutti i commenti demo', () => {
    for (const comment of DEMO_COMMUNITY_COMMENTS) {
      const tr = DEMO_COMMENTS_EN_TRANSLATIONS[comment.id];
      expect(tr).toBeDefined();
      expect(tr.content.length).toBeGreaterThan(10);
      if (comment.spoilerContext) {
        expect(tr.spoilerContext?.length).toBeGreaterThan(2);
      }
    }
  });

  it('esegue il backfill dei commenti su database localStorage esistenti e permette di aggiungerne e resettarli', () => {
    const repo = new LocalStorageMemoryKeeperRepository();
    const initial = repo.loadDatabase();
    const legacy = { ...initial } as Record<string, unknown>;
    delete legacy.communityComments;
    store['memorykeeper_archive_db_v1'] = JSON.stringify(legacy);

    const reloaded = repo.loadDatabase();
    expect(Array.isArray(reloaded.communityComments)).toBe(true);
    expect(reloaded.communityComments.length).toBe(DEMO_COMMUNITY_COMMENTS.length);

    const updated = repo.addCommunityComment({
      gameId: 'game-elden-ring',
      content: 'Attenzione alla seconda fase di Malenia!',
      isSpoiler: true,
      spoilerContext: 'Boss finale di Elphael',
    });

    const added = updated.communityComments[0];
    expect(added.gameId).toBe('game-elden-ring');
    expect(added.content).toBe('Attenzione alla seconda fase di Malenia!');
    expect(added.isSpoiler).toBe(true);
    expect(added.spoilerContext).toBe('Boss finale di Elphael');
    expect(added.authorName).toBe(updated.profile.displayName);

    const afterReset = repo.resetToDemoData();
    expect(afterReset.communityComments.length).toBe(DEMO_COMMUNITY_COMMENTS.length);
  });
});
