import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applyAdaptiveThemeFromImage,
  clearAdaptiveTheme,
  computeAdaptiveTokens,
  computeForeground,
  extractDominantRgb,
  relativeLuminance,
  syncNativeSelectTheme,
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

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('applyAdaptiveThemeFromImage', () => {
  it('scrive i token sul documentElement e restituisce i valori calcolati', async () => {
    const setProperty = vi.fn();
    const removeProperty = vi.fn();
    const dataset: Record<string, string> = {};

    class FakeImage {
      crossOrigin = '';
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private source = '';

      set src(value: string) {
        this.source = value;
        queueMicrotask(() => this.onload?.());
      }

      get src(): string {
        return this.source;
      }
    }

    const ctx = {
      drawImage: vi.fn(),
      getImageData: () => ({
        data: new Uint8ClampedArray([
          220, 40, 40, 255,
          220, 40, 40, 255,
          255, 255, 255, 255,
          0, 0, 0, 255,
        ]),
      }),
    };
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ctx,
    };

    vi.stubGlobal('Image', FakeImage);
    vi.stubGlobal('document', {
      createElement: () => canvas,
      documentElement: {
        style: { setProperty, removeProperty },
        dataset,
      },
    });

    const tokens = await applyAdaptiveThemeFromImage('data:image/png;base64,AAA');

    expect(tokens?.dominantRgb).toEqual([220, 40, 40]);
    expect(setProperty).toHaveBeenCalledWith('--accent-primary', 'rgb(220, 40, 40)');
    expect(setProperty).toHaveBeenCalledWith('--accent-primary-fg', '#FFFFFF');
    expect(setProperty).toHaveBeenCalledWith(
      '--adaptive-image-url',
      'url("data:image/png;base64,AAA")',
    );
    expect(dataset.adaptiveTheme).toBe('all');
  });

  it('non scrive token se il canvas è tainted', async () => {
    const setProperty = vi.fn();
    class FakeImage {
      crossOrigin = '';
      onload: (() => void) | null = null;
      set src(_value: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    const ctx = {
      drawImage: vi.fn(),
      getImageData: () => {
        throw new DOMException('tainted canvas', 'SecurityError');
      },
    };
    vi.stubGlobal('Image', FakeImage);
    vi.stubGlobal('document', {
      createElement: () => ({ getContext: () => ctx }),
      documentElement: { style: { setProperty }, dataset: {} },
    });

    await expect(applyAdaptiveThemeFromImage('https://example.com/bg.png')).resolves.toBeNull();
    expect(setProperty).not.toHaveBeenCalled();
  });
});

describe('clearAdaptiveTheme', () => {
  it('rimuove tutte le proprietà inline e l’attributo', () => {
    const removeProperty = vi.fn();
    const dataset: Record<string, string> = { adaptiveTheme: 'all' };
    vi.stubGlobal('document', {
      documentElement: { style: { removeProperty }, dataset },
    });

    clearAdaptiveTheme();

    expect(removeProperty).toHaveBeenCalledTimes(11);
    expect(dataset.adaptiveTheme).toBeUndefined();
  });
});

describe('syncNativeSelectTheme', () => {
  function stubRoot() {
    const setProperty = vi.fn();
    const style = { setProperty, colorScheme: '' } as unknown as CSSStyleDeclaration;
    vi.stubGlobal('document', { documentElement: { style } });
    return { style, setProperty };
  }

  it('usa lo schema chiaro nel tema light', () => {
    const { style, setProperty } = stubRoot();

    syncNativeSelectTheme('light');

    expect(style.colorScheme).toBe('light');
    expect(setProperty).toHaveBeenCalledWith('--native-option-bg', '#f9f7f1');
    expect(setProperty).toHaveBeenCalledWith('--native-option-fg', '#2c2825');
  });

  it('usa lo schema scuro nel tema dark', () => {
    const { style, setProperty } = stubRoot();

    syncNativeSelectTheme('dark');

    expect(style.colorScheme).toBe('dark');
    expect(setProperty).toHaveBeenCalledWith('--native-option-bg', '#1e1b18');
    expect(setProperty).toHaveBeenCalledWith('--native-option-fg', '#f5efe6');
  });

  it('deriva lo schema dal colore dominante dell’immagine', () => {
    const dark = stubRoot();
    syncNativeSelectTheme('light', [20, 20, 20]);
    expect(dark.style.colorScheme).toBe('dark');

    vi.unstubAllGlobals();
    const light = stubRoot();
    syncNativeSelectTheme('dark', [240, 240, 240]);
    expect(light.style.colorScheme).toBe('light');
  });
});
