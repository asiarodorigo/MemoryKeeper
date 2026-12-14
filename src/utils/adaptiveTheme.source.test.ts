import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('per-title color override and adaptive classes', () => {
  it('mantiene l’override inline del colore del gioco nel dettaglio', () => {
    const source = readFileSync('src/pages/GameDetailPage.tsx', 'utf8');
    expect(source).toContain("'--accent-memory': accentText");
    expect(source).toContain("'--accent-memory-soft': hexToRgba(dominant");
  });

  it('usa mk-bookmark-card e mk-note-card in LibraryPage senza bg-diary hardcoded', () => {
    const source = readFileSync('src/pages/LibraryPage.tsx', 'utf8');
    expect(source).toContain('mk-bookmark-card');
    expect(source).toContain('mk-note-card');
    expect(source).not.toContain('--bg-diary-a');
    expect(source).not.toContain('--bg-diary-b');
  });

  it('collega sidebar, card e bottoni alle custom properties in index.css', () => {
    const css = readFileSync('src/index.css', 'utf8');
    expect(css).toContain('var(--bg-sidebar)');
    expect(css).toContain('blur(16px)');
    expect(css).toContain('blur(12px)');
    expect(css).toContain('var(--accent-primary)');
    expect(css).toContain('var(--accent-primary-fg)');
  });
});
