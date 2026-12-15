import { AppTheme } from '../types/domain';

export type Rgb = readonly [number, number, number];

export interface AdaptiveThemeTokens {
  dominantRgb: Rgb;
  cssVars: Readonly<Record<string, string>>;
}

export const ADAPTIVE_CSS_KEYS = [
  '--accent-primary',
  '--accent-primary-fg',
  '--bg-sidebar',
  '--bg-main-tint',
  '--bg-surface',
  '--bg-card',
  '--border-hairline',
  '--border-strong',
  '--adaptive-image-url',
  '--adaptive-opacity',
  '--adaptive-blur',
] as const;

const FALLBACK_RGB: Rgb = [196, 163, 89];
const DARK_FG: Rgb = [26, 23, 21];

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function boostLowSaturation(rgb: Rgb): Rgb {
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const saturation = max === 0 ? 0 : (max - min) / max;
  if (saturation >= 0.35) return rgb;
  const avg = (r + g + b) / 3;
  return [
    clampByte(avg + (r - avg) * 1.12),
    clampByte(avg + (g - avg) * 1.12),
    clampByte(avg + (b - avg) * 1.12),
  ];
}

export function extractDominantRgb(pixels: Uint8ClampedArray): Rgb {
  const buckets = Array.from({ length: 12 }, () => ({
    weight: 0,
    r: 0,
    g: 0,
    b: 0,
    count: 0,
  }));

  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3];
    if (alpha < 128) continue;

    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];

    if (r > 248 && g > 248 && b > 248) continue;
    if (r < 12 && g < 12 && b < 12) continue;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max - min < 18) continue;

    const lightness = (max + min) / (2 * 255);
    const saturation = (max - min) / max;

    let hue = 0;
    if (max === r) hue = ((g - b) / (max - min)) % 6;
    else if (max === g) hue = (b - r) / (max - min) + 2;
    else hue = (r - g) / (max - min) + 4;
    hue = (hue * 60 + 360) % 360;

    const index = Math.floor(hue / 30) % 12;
    const weight = saturation * Math.max(0.2, 1 - Math.abs(lightness - 0.5));

    buckets[index].weight += weight;
    buckets[index].r += r;
    buckets[index].g += g;
    buckets[index].b += b;
    buckets[index].count += 1;
  }

  let best = buckets[0];
  for (const bucket of buckets) {
    if (bucket.weight > best.weight) best = bucket;
  }

  if (best.count === 0) return FALLBACK_RGB;

  return boostLowSaturation([
    clampByte(best.r / best.count),
    clampByte(best.g / best.count),
    clampByte(best.b / best.count),
  ]);
}

export function relativeLuminance(rgb: Rgb): number {
  const channel = (value: number): number => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = rgb;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function computeForeground(luminance: number): '#FFFFFF' | '#1A1715' {
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  const contrastWithDark = (luminance + 0.05) / (relativeLuminance(DARK_FG) + 0.05);
  return contrastWithWhite >= contrastWithDark ? '#FFFFFF' : '#1A1715';
}

export function computeAdaptiveTokens(rgb: Rgb): AdaptiveThemeTokens {
  const [r, g, b] = [clampByte(rgb[0]), clampByte(rgb[1]), clampByte(rgb[2])] as const;
  const solid = `rgb(${r}, ${g}, ${b})`;
  const rgba = (alpha: number) => `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;

  return {
    dominantRgb: [r, g, b],
    cssVars: {
      '--accent-primary': solid,
      '--accent-primary-fg': computeForeground(relativeLuminance([r, g, b])),
      '--bg-sidebar': rgba(0.16),
      '--bg-main-tint': rgba(0.08),
      '--bg-surface': rgba(0.12),
      '--bg-card': rgba(0.12),
      '--border-hairline': rgba(0.25),
      '--border-strong': rgba(0.40),
      '--adaptive-image-url': 'none',
    },
  };
}

function loadImage(imageUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (/^https?:/i.test(imageUrl)) image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image-load-failed'));
    image.src = imageUrl;
  });
}

export async function applyAdaptiveThemeFromImage(
  imageUrl: string,
): Promise<AdaptiveThemeTokens | null> {
  try {
    const image = await loadImage(imageUrl);
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas-context-unavailable');

    ctx.drawImage(image, 0, 0, 32, 32);
    const data = ctx.getImageData(0, 0, 32, 32).data;
    const tokens = computeAdaptiveTokens(extractDominantRgb(data));
    const escapedUrl = imageUrl.replace(/"/g, '\\"');

    for (const key of ADAPTIVE_CSS_KEYS) {
      const value =
        key === '--adaptive-image-url'
          ? `url("${escapedUrl}")`
          : tokens.cssVars[key];
      if (value !== undefined) document.documentElement.style.setProperty(key, value);
    }

    document.documentElement.dataset.adaptiveTheme = 'all';
    return tokens;
  } catch {
    return null;
  }
}

export function clearAdaptiveTheme(): void {
  for (const key of ADAPTIVE_CSS_KEYS) {
    document.documentElement.style.removeProperty(key);
  }
  delete document.documentElement.dataset.adaptiveTheme;
}

export function shouldApplyAdaptiveResult(cancelled: boolean): boolean {
  return !cancelled;
}

/**
 * Allinea lo schema colore delle `<select>` native (e delle loro `<option>`)
 * al tema attivo: i menu a tendina nativi vengono disegnati dal sistema
 * operativo e non ereditano il CSS della pagina.
 */
export function syncNativeSelectTheme(
  theme: AppTheme,
  adaptiveRgb?: Rgb
): void {
  const isDark = adaptiveRgb
    ? relativeLuminance(adaptiveRgb) < 0.45
    : theme === 'dark';
  const root = document.documentElement;
  root.style.colorScheme = isDark ? 'dark' : 'light';
  root.style.setProperty(
    '--native-option-bg',
    isDark ? '#1e1b18' : '#f9f7f1'
  );
  root.style.setProperty(
    '--native-option-fg',
    isDark ? '#f5efe6' : '#2c2825'
  );
}
