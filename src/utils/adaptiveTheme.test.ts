import { describe, expect, it } from 'vitest';
import {
  computeAdaptiveTokens,
  computeForeground,
  extractDominantRgb,
  relativeLuminance,
} from './adaptiveTheme';

function pixels(colors: [number, number, number, number][]): Uint8ClampedArray {
  return new Uint8ClampedArray(colors.flat());
}

describe('extractDominantRgb', () => {
  it('estrae il rosso dominante ignorando bianco, nero e grigi', () => {
    const input = pixels([
      [255, 255, 255, 255],
      [0, 0, 0, 255],
      [120, 120, 120, 255],
      [220, 40, 40, 255],
      [220, 40, 40, 255],
      [220, 40, 40, 255],
    ]);

    expect(extractDominantRgb(input)).toEqual([220, 40, 40]);
  });

  it('usa il fallback quando non esiste un colore vivo', () => {
    const input = pixels([
      [255, 255, 255, 255],
      [0, 0, 0, 255],
      [128, 128, 128, 255],
    ]);

    expect(extractDominantRgb(input)).toEqual([196, 163, 89]);
  });
});

describe('relativeLuminance', () => {
  it('restituisce 1 per il bianco e 0 per il nero', () => {
    expect(relativeLuminance([255, 255, 255])).toBeCloseTo(1, 5);
    expect(relativeLuminance([0, 0, 0])).toBeCloseTo(0, 5);
  });
});

describe('computeForeground', () => {
  it('sceglie il bianco su colore scuro', () => {
    expect(computeForeground(relativeLuminance([20, 20, 20]))).toBe('#FFFFFF');
  });

  it('sceglie l’inchiostro scuro su colore chiaro', () => {
    expect(computeForeground(relativeLuminance([240, 240, 240]))).toBe('#1A1715');
  });
});

describe('computeAdaptiveTokens', () => {
  it('genera tutti i token richiesti', () => {
    const { cssVars } = computeAdaptiveTokens([220, 40, 40]);

    expect(cssVars).toEqual({
      '--accent-primary': 'rgb(220, 40, 40)',
      '--accent-primary-fg': '#FFFFFF',
      '--bg-sidebar': 'rgba(220, 40, 40, 0.16)',
      '--bg-main-tint': 'rgba(220, 40, 40, 0.08)',
      '--bg-surface': 'rgba(220, 40, 40, 0.12)',
      '--bg-card': 'rgba(220, 40, 40, 0.12)',
      '--border-hairline': 'rgba(220, 40, 40, 0.25)',
      '--border-strong': 'rgba(220, 40, 40, 0.40)',
      '--adaptive-image-url': expect.any(String),
    });
  });
});
