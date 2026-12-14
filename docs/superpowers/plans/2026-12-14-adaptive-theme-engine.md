# Adaptive Theme Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sincronizzare tutta l'interfaccia MemoryKeeper (area app, landing e login) ai colori dell'immagine personale caricata, mantenendo l'override cromatico per titolo di gioco.

**Architecture:** Un modulo puro `src/utils/adaptiveTheme.ts` estrae il colore dominante da un canvas 32×32 e calcola token CSS con contrasto WCAG; `MemoryKeeperProvider` applica/rimuove i token su `document.documentElement` per l'intero ciclo di vita. CSS e Tailwind consumano i token con fallback ai temi standard, mentre i componenti usano classi semantiche `mk-*`.

**Tech Stack:** React 18, TypeScript 5.6, Vite 5, Tailwind CSS 3.4, Vitest 2, jsdom 25.

**Spec:** `docs/superpowers/specs/2026-12-14-adaptive-theme-engine-design.md`

## Global Constraints

- Ambito globale: landing/login inclusi. `applyToWholeApp` deve essere `true` dopo il caricamento di un'immagine.
- `--accent-primary` è il colore dominante pieno; `--accent-primary-fg` è sempre `#FFFFFF` o `#1A1715` scelto per contrasto.
- `--bg-sidebar` = `rgba(r, g, b, 0.16)` con `backdrop-filter: blur(16px)`.
- `--bg-main-tint` = `rgba(r, g, b, 0.08)`.
- `--bg-surface` e `--bg-card` = `rgba(r, g, b, 0.12)` con `backdrop-filter: blur(12px)`.
- `--border-hairline` = `rgba(r, g, b, 0.25)`; `--border-strong` = `rgba(r, g, b, 0.40)`.
- Bianchi puri, neri puri e pixel quasi grigi devono essere esclusi dall'estrazione.
- I colori `dominantColor`/`secondaryColor` dei giochi restano override locali di priorità superiore nella pagina di dettaglio.
- Nessun token inline deve sopravvivere al reset o alla rimozione dell'immagine.
- Ogni task termina con `npx tsc --noEmit`, `npm test` (quando presente) e commit.

## Review Focus

- **Immagine completamente bianca/nera o grigia:** deve usare il fallback `[196, 163, 89]` senza generare colori invisibili — test in Task 1.
- **Colore dominante molto chiaro:** il foreground deve diventare `#1A1715`, non bianco — test in Task 1.
- **Immagine esterna non leggibile per canvas tainted:** `applyAdaptiveThemeFromImage` deve restituire `null` e non scrivere token parziali — test in Task 2.
- **Cambi rapidi di immagine:** un risultato async superato non deve sovrascrivere quello corrente — test in Task 3.
- **Dettaglio gioco aperto con tema adattivo attivo:** le variabili inline del titolo devono continuare a vincere sui token globali — verifica source-level in Task 5.

---

### Task 1: Utility pura di estrazione e generazione token

**Files:**
- Modify: `package.json`
- Create: `src/utils/adaptiveTheme.ts`
- Test: `src/utils/adaptiveTheme.test.ts`

**Interfaces:**
- Consumes: nessuna.
- Produces: `Rgb`, `AdaptiveThemeTokens`, `ADAPTIVE_CSS_KEYS`, `extractDominantRgb`, `relativeLuminance`, `computeForeground`, `computeAdaptiveTokens`.

- [ ] **Step 1: Installa Vitest/jsdom e aggiungi lo script di test**

Esegui:

```bash
npm install -D vitest@^2.1.8 jsdom@^25.0.1
```

Aggiungi a `package.json` inside `scripts`:

```json
"test": "vitest run"
```

Aggiungi anche:

```json
"test:watch": "vitest"
```

- [ ] **Step 2: Scrivi i test che falliscono**

Crea `src/utils/adaptiveTheme.test.ts`:

```ts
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
```

- [ ] **Step 3: Verifica che i test falliscano**

Run: `npm test`

Expected: FAIL con `Failed to resolve import './adaptiveTheme'`.

- [ ] **Step 4: Implementa le funzioni pure**

Crea `src/utils/adaptiveTheme.ts`:

```ts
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
  const rgba = (alpha: number) => `rgba(${r}, ${g}, ${b}, ${alpha})`;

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
```

Nota: `--adaptive-image-url` è impostato a `'none'` dalle funzioni pure e viene sovrascritto con l'URL reale in Task 2.

- [ ] **Step 5: Verifica che i test passino**

Run: `npm test`

Expected: PASS — 7 test.

- [ ] **Step 6: Verifica tipi e committa**

Run: `npx tsc --noEmit`

```bash
git add package.json package-lock.json src/utils/adaptiveTheme.ts src/utils/adaptiveTheme.test.ts
git commit -m "test: add adaptive theme color extraction utilities"
```

---

### Task 2: Applicazione e rimozione dei token sul documentElement

**Files:**
- Modify: `src/utils/adaptiveTheme.ts`
- Modify: `src/utils/adaptiveTheme.test.ts`

**Interfaces:**
- Consumes: `ADAPTIVE_CSS_KEYS`, `computeAdaptiveTokens`, `extractDominantRgb` da Task 1.
- Produces: `applyAdaptiveThemeFromImage(imageUrl: string): Promise<AdaptiveThemeTokens | null>`, `clearAdaptiveTheme(): void`.

- [ ] **Step 1: Aggiungi i test DOM che falliscono**

Aggiungi in fondo a `src/utils/adaptiveTheme.test.ts`:

```ts
import { afterEach, vi } from 'vitest';
import { applyAdaptiveThemeFromImage, clearAdaptiveTheme } from './adaptiveTheme';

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
      getImageData: () =>
        new Uint8ClampedArray([
          220, 40, 40, 255,
          220, 40, 40, 255,
          255, 255, 255, 255,
          0, 0, 0, 255,
        ]),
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
```

- [ ] **Step 2: Verifica che i test falliscano**

Run: `npm test`

Expected: FAIL con `applyAdaptiveThemeFromImage is not a function` / `clearAdaptiveTheme is not a function`.

- [ ] **Step 3: Implementa DOM apply/clear**

Aggiungi in fondo a `src/utils/adaptiveTheme.ts`:

```ts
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
      const value = key === '--adaptive-image-url' ? `url("${escapedUrl}")` : tokens.cssVars[key];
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
```

- [ ] **Step 4: Verifica che i test passino**

Run: `npm test`

Expected: PASS — 10 test.

- [ ] **Step 5: Verifica tipi e committa**

Run: `npx tsc --noEmit`

```bash
git add src/utils/adaptiveTheme.ts src/utils/adaptiveTheme.test.ts
git commit -m "feat: apply adaptive theme tokens to document root"
```

---

### Task 3: Ciclo di vita nel provider, persistenza e toggle globale

**Files:**
- Modify: `src/hooks/useMemoryKeeper.tsx`
- Modify: `src/services/repository.ts`
- Modify: `src/data/demoData.ts`
- Modify: `src/pages/SettingsPage.tsx`
- Test: `src/utils/adaptiveTheme.lifecycle.test.ts`

**Interfaces:**
- Consumes: `applyAdaptiveThemeFromImage`, `clearAdaptiveTheme` da Task 2.
- Produces: comportamento di mount/upload/reset; `applyToWholeApp` attivo e default `true`.

- [ ] **Step 1: Scrivi il test della cancellazione che fallisce**

Crea `src/utils/adaptiveTheme.lifecycle.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { shouldApplyAdaptiveResult } from './adaptiveTheme';

describe('shouldApplyAdaptiveResult', () => {
  it('restituisce false quando il caricamento è stato annullato', () => {
    expect(shouldApplyAdaptiveResult(true)).toBe(false);
    expect(shouldApplyAdaptiveResult(false)).toBe(true);
  });
});
```

Questo test pinna il contratto usato dal provider per ignorare risultati async superati.

- [ ] **Step 2: Verifica che il test fallisca**

Run: `npm test`

Expected: FAIL con `shouldApplyAdaptiveResult is not exported`.

- [ ] **Step 3: Aggiungi l'helper di cancellazione**

In `src/utils/adaptiveTheme.ts` aggiungi:

```ts
export function shouldApplyAdaptiveResult(cancelled: boolean): boolean {
  return !cancelled;
}
```

- [ ] **Step 4: Verifica che il test passi**

Run: `npm test`

Expected: PASS — 11 test.

- [ ] **Step 5: Aggiungi l'effetto nel provider**

In `src/hooks/useMemoryKeeper.tsx` aggiungi gli import:

```ts
import {
  applyAdaptiveThemeFromImage,
  clearAdaptiveTheme,
  shouldApplyAdaptiveResult,
} from '../utils/adaptiveTheme';
```

Dopo l'effetto che imposta `document.documentElement.dataset.theme`, aggiungi:

```ts
useEffect(() => {
  const customTheme = db.preferences.customTheme;
  const active = Boolean(customTheme.enabled && customTheme.imageDataUrl);
  let cancelled = false;

  const syncAdaptiveTheme = async () => {
    if (!active || !customTheme.imageDataUrl) {
      clearAdaptiveTheme();
      return;
    }

    const tokens = await applyAdaptiveThemeFromImage(customTheme.imageDataUrl);
    if (!shouldApplyAdaptiveResult(cancelled)) return;

    if (!tokens) {
      clearAdaptiveTheme();
      return;
    }

    document.documentElement.dataset.adaptiveTheme = customTheme.applyToWholeApp
      ? 'all'
      : 'app';
    document.documentElement.style.setProperty(
      '--adaptive-opacity',
      String(Math.max(0.12, Math.min(0.72, customTheme.intensity / 100))),
    );
    document.documentElement.style.setProperty(
      '--adaptive-blur',
      `${customTheme.blurPx}px`,
    );
  };

  void syncAdaptiveTheme();

  return () => {
    cancelled = true;
  };
}, [
  db.preferences.customTheme.enabled,
  db.preferences.customTheme.imageDataUrl,
  db.preferences.customTheme.applyToWholeApp,
  db.preferences.customTheme.intensity,
  db.preferences.customTheme.blurPx,
]);
```

- [ ] **Step 6: Aggiorna default e backfill di `applyToWholeApp`**

In `src/data/demoData.ts`, nel default `customTheme`, porta `applyToWholeApp: false` a `applyToWholeApp: true`.

In `src/services/repository.ts`, sostituisci:

```ts
if (typeof ct.applyToWholeApp !== 'boolean') { ct.applyToWholeApp = false; didBackfill = true; }
```

con:

```ts
if (typeof ct.applyToWholeApp !== 'boolean') {
  ct.applyToWholeApp = Boolean(ct.enabled && ct.imageDataUrl);
  didBackfill = true;
}
```

- [ ] **Step 7: Abilita il toggle in SettingsPage e collega upload/reset**

In `src/pages/SettingsPage.tsx` aggiungi l'import:

```ts
import {
  applyAdaptiveThemeFromImage,
  clearAdaptiveTheme,
} from '../utils/adaptiveTheme';
```

In `handleCustomThemeImageUpload`, subito dopo `const { dataUrl, palette } = await fileToCustomThemeImage(file);`, aggiungi:

```ts
await applyAdaptiveThemeFromImage(dataUrl);
```

e sostituisci:

```ts
patchCustomTheme({ enabled: true, imageDataUrl: dataUrl, palette });
```

con:

```ts
patchCustomTheme({
  enabled: true,
  imageDataUrl: dataUrl,
  palette,
  applyToWholeApp: true,
});
```

In `handleResetCustomTheme`, aggiungi come prima istruzione:

```ts
clearAdaptiveTheme();
```

Sostituisci il blocco del checkbox disabilitato con:

```tsx
<input
  type="checkbox"
  checked={customTheme.applyToWholeApp}
  onChange={(e) => patchCustomTheme({ applyToWholeApp: e.target.checked })}
  className="mt-0.5 h-4 w-4 rounded border-white/20 bg-black/20"
/>
```

e il badge “Futuro sviluppo” con:

```tsx
<span className="shrink-0 rounded-md border border-adaptive-strong bg-adaptive-surface px-2 py-1 text-[10px] font-medium text-adaptive-primary">
  {t('Attivo', 'Active')}
</span>
```

- [ ] **Step 8: Verifica, committa**

Run: `npm test`

Expected: PASS — 11 test.

Run: `npx tsc --noEmit`

```bash
git add src/hooks/useMemoryKeeper.tsx src/services/repository.ts src/data/demoData.ts src/pages/SettingsPage.tsx src/utils/adaptiveTheme.ts src/utils/adaptiveTheme.lifecycle.test.ts
git commit -m "feat: sync adaptive theme lifecycle with stored image"
```

---

### Task 4: Token CSS globali, Tailwind e classi semantiche nel guscio app

**Files:**
- Modify: `src/index.css`
- Modify: `tailwind.config.js`
- Modify: `src/App.tsx`
- Modify: `src/components/layout/AppLayout.tsx`
- Modify: `src/components/common/BrandLogo.tsx`

**Interfaces:**
- Consumes: `data-adaptive-theme` e le variabili scritte in Task 2/3.
- Produces: classi `app-shell`, `mk-sidebar`, `mk-main-tint`, `mk-surface`, `mk-bookmark-card`, `mk-note-card`, `mk-primary-button`, `mk-filter-active`.

- [ ] **Step 1: Aggiungi i fallback dei token in `src/index.css`**

Subito dopo `@tailwind utilities;`, aggiungi:

```css
:root {
  --accent-primary: var(--accent-memory);
  --accent-primary-fg: #ffffff;
  --surface-base: var(--bg-surface);
  --card-base: var(--bg-card);
  --bg-sidebar: transparent;
  --bg-main-tint: transparent;
  --border-hairline: var(--border-glass);
  --border-strong: var(--border-glass-strong);
  --adaptive-image-url: none;
  --adaptive-opacity: 0.35;
  --adaptive-blur: 2px;
}
```

- [ ] **Step 2: Rimuovi il vecchio blocco `[data-custom-theme='true']`**

Elimina dal file `src/index.css` l'intero blocco che inizia con:

```css
/* Quando è attivo un tema personalizzato (immagine), mappa gli accenti amber/indigo ... */
[data-custom-theme='true'] {
```

e termina prima di `/* Superfici */`. Le nuove regole sostituiscono quel mapping.

- [ ] **Step 3: Aggiungi le regole adattive globali**

Aggiungi prima di `/* Superfici */`:

```css
html[data-adaptive-theme='all'] body {
  background-color: transparent;
  background-image: none;
}

.app-shell {
  position: relative;
  isolation: isolate;
}

html[data-adaptive-theme='all'] body::before,
html[data-adaptive-theme='app'] .app-shell::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-image: var(--adaptive-image-url);
  background-size: cover;
  background-position: center;
  filter: blur(var(--adaptive-blur)) saturate(0.95);
  opacity: var(--adaptive-opacity);
  transform: scale(1.04);
}

html[data-adaptive-theme='all'] :is(.mk-sidebar),
html[data-adaptive-theme='app'] .app-shell :is(.mk-sidebar) {
  background-color: var(--surface-base);
  background-image: linear-gradient(var(--bg-sidebar), var(--bg-sidebar));
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  border-color: var(--border-hairline);
}

html[data-adaptive-theme='all'] :is(.mk-surface, .mk-bookmark-card, .mk-note-card),
html[data-adaptive-theme='app'] .app-shell :is(.mk-surface, .mk-bookmark-card, .mk-note-card) {
  background: linear-gradient(var(--bg-surface), var(--bg-surface)), var(--card-base);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  border-color: var(--border-hairline);
}

html[data-adaptive-theme='all'] :is(.mk-primary-button, .mk-filter-active),
html[data-adaptive-theme='app'] .app-shell :is(.mk-primary-button, .mk-filter-active) {
  background-color: var(--accent-primary);
  color: var(--accent-primary-fg);
  border-color: var(--border-strong);
}

html[data-adaptive-theme='all'] :is(.text-amber-100, .text-amber-200, .text-amber-300, .text-amber-400, .text-indigo-200, .text-indigo-300),
html[data-adaptive-theme='app'] .app-shell :is(.text-amber-100, .text-amber-200, .text-amber-300, .text-amber-400, .text-indigo-200, .text-indigo-300) {
  color: var(--accent-primary) !important;
}

html[data-adaptive-theme='all'] .archive-noise {
  background-color: transparent;
}
```

- [ ] **Step 4: Aggiungi i colori Tailwind**

In `tailwind.config.js`, dentro `extend.colors`, aggiungi:

```js
adaptive: {
  primary: 'var(--accent-primary)',
  primaryFg: 'var(--accent-primary-fg)',
  sidebar: 'var(--bg-sidebar)',
  surface: 'var(--bg-surface)',
  card: 'var(--bg-card)',
  hairline: 'var(--border-hairline)',
  strong: 'var(--border-strong)',
},
```

- [ ] **Step 5: Aggiungi `app-shell` al router**

In `src/App.tsx`, nel ramo app:

```tsx
return (
  <div className="app-shell">
    <AppLayout>
      {route.page === 'library' && <LibraryPage />}
      {route.page === 'diary' && <DiaryPage />}
      {route.page === 'game-detail' && (
        <GameDetailPage gameId={route.gameId} />
      )}
      {route.page === 'activity' && <ActivityPage />}
      {route.page === 'profile' && <ProfilePage />}
      {route.page === 'settings' && <SettingsPage />}
    </AppLayout>
  </div>
);
```

- [ ] **Step 6: Semplifica `AppLayout.tsx`**

Rimuovi le funzioni `hexToRgb`, `mixHex`, la costante `THEME_BASE`, il calcolo `customThemeStyle` e l'attributo `style={customThemeStyle}`. Rimuovi anche il blocco JSX dell'overlay immagine locale (`customThemeActive && ...`) perché ora è gestito dal layer globale.

Mantieni:

```tsx
const customThemeActive = Boolean(customTheme?.enabled && customTheme.imageDataUrl);
```

Aggiungi `app-shell` non serve qui perché è già sul wrapper del router.

Sostituisci il div root con:

```tsx
<div
  className="archive-noise min-h-screen bg-archive-bg text-archive-text flex flex-col md:flex-row"
  data-custom-theme={customThemeActive ? 'true' : 'false'}
>
```

Aggiungi `mk-sidebar` ai due `<aside>` e all'header mobile, e `mk-main-tint` al contenitore del contenuto:

```tsx
<aside className="mk-sidebar relative z-10 flex w-72 ...">
...
<aside className="mk-sidebar hidden md:sticky ...">
...
<div className="mk-main-tint relative z-10 flex flex-1 flex-col min-w-0">
```

- [ ] **Step 7: Aggiorna BrandLogo**

In `src/components/common/BrandLogo.tsx`, sostituisci:

```tsx
<span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-archive-border bg-archive-elevated shadow-glass transition-transform duration-300 group-hover:scale-105 group-hover:border-archive-amber">
```

con:

```tsx
<span className="mk-surface relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-archive-border shadow-glass transition-transform duration-300 group-hover:scale-105 group-hover:border-adaptive-strong">
```

e:

```tsx
<span className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-archive-amber ring-2 ring-archive-surface" />
```

con:

```tsx
<span className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-adaptive-primary ring-2 ring-archive-surface" />
```

- [ ] **Step 8: Verifica, committa**

Run: `npx tsc --noEmit`

Run: `npm run build`

Expected: build success.

```bash
git add src/index.css tailwind.config.js src/App.tsx src/components/layout/AppLayout.tsx src/components/common/BrandLogo.tsx
git commit -m "feat: add adaptive theme CSS tokens and layout hooks"
```

---

### Task 5: Sostituzione dei colori hardcoded nei componenti

**Files:**
- Modify: `src/pages/LibraryPage.tsx`
- Modify: `src/pages/GameDetailPage.tsx`
- Modify: `src/pages/SettingsPage.tsx`
- Modify: `src/pages/LandingPage.tsx`
- Modify: `src/pages/AuthPage.tsx`
- Modify: `src/components/layout/PublicNavbar.tsx`
- Modify: `src/components/layout/PublicFooter.tsx`
- Modify: `src/pages/ActivityPage.tsx`
- Modify: `src/pages/ProfilePage.tsx`
- Modify: `src/components/common/StatusBadge.tsx`
- Test: `src/utils/adaptiveTheme.source.test.ts`

**Interfaces:**
- Consumes: classi `mk-*` e colori Tailwind `adaptive.*` da Task 4.
- Produces: UI interamente coordinata al colore dominante, con override per-titolo preservato.

- [ ] **Step 1: Scrivi il test source-level per l'override per-titolo**

Crea `src/utils/adaptiveTheme.source.test.ts`:

```ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('per-title color override', () => {
  it('mantiene l’override inline del colore del gioco nel dettaglio', () => {
    const source = readFileSync('src/pages/GameDetailPage.tsx', 'utf8');
    expect(source).toContain("'--accent-memory': accentText");
    expect(source).toContain("'--accent-memory-soft': hexToRgba(dominant");
  });
});
```

- [ ] **Step 2: Verifica che il test passi già**

Run: `npm test`

Expected: PASS — 12 test.

- [ ] **Step 3: Aggiorna LibraryPage**

In `src/pages/LibraryPage.tsx`:

- al `<div>` della card “Dove mi ero fermato” (riga ~334), aggiungi la classe `mk-bookmark-card` e rimuovi l'attributo `style` con `borderColor`/`backgroundColor`;
- alle due card “Una piccola nota” e “Da ricordare” (riga ~383 e ~401), sostituisci:

```tsx
className="rounded-2xl"
style={{ backgroundColor: 'var(--bg-diary-a)', padding: '20px' }}
```

con:

```tsx
className="mk-note-card rounded-2xl p-5"
```

e analogamente per `--bg-diary-b`.

- ai pulsanti “Apri diario →” e badge di stato, quando usano `game.dominantColor`, mantieni lo stile inline del titolo; altrove usa `text-adaptive-primary`.

- [ ] **Step 4: Aggiorna GameDetailPage**

In `src/pages/GameDetailPage.tsx`:

- aggiungi `mk-primary-button` al pulsante primario con `bg-amber-500 text-black` (riga ~174) e rimuovi quelle due classi;
- aggiungi `mk-bookmark-card` alla `<section>` del promemoria (riga ~556). L'inline style esistente con `accentText` e `hexToRgba(dominant, ...)` resta: è l'override per-titolo;
- sostituisci gli altri `bg-amber-500`/`text-amber-*` dei pulsanti di salvataggio/modifica con `bg-adaptive-primary`, `text-adaptive-primaryFg`, `border-adaptive-strong`.

- [ ] **Step 5: Aggiorna SettingsPage**

In `src/pages/SettingsPage.tsx` applica queste sostituzioni:

- `bg-amber-500 text-black shadow` → `mk-primary-button`;
- `border-amber-300/50 bg-amber-500` → `mk-primary-button`;
- `border-amber-400/35 bg-amber-500/10 ... text-amber-200` → `border-adaptive-strong bg-adaptive-surface ... text-adaptive-primary`;
- `accent-amber-500` → `accent-adaptive-primary` non esiste in Tailwind, quindi usa `style={{ accentColor: 'var(--accent-primary)' }}` sugli `<input type="range">`;
- `<h2 className="text-lg font-semibold text-white">` nel pannello tema → `text-archive-text`;
- `<p className="text-sm font-medium text-white">` nel pannello tema → `text-archive-text`.

- [ ] **Step 6: Aggiorna landing, auth e componenti pubblici**

Applica le sostituzioni seguenti in `LandingPage.tsx`, `AuthPage.tsx`, `PublicNavbar.tsx`, `PublicFooter.tsx`:

- pulsanti con `bg-gradient-to-r from-amber-500 to-amber-600 ... text-black shadow-amber-glow` → `mk-primary-button`;
- pulsanti con `bg-amber-500 ... text-black` → `mk-primary-button`;
- badge/pill con `border-amber-400/* bg-amber-500/10 text-amber-*` → `border-adaptive-strong bg-adaptive-surface text-adaptive-primary`;
- testi `text-amber-100/200/300` → `text-adaptive-primary`;
- `shadow-amber-glow` → `shadow-[0_0_32px_-6px_var(--accent-primary)]`.

In `StatusBadge.tsx`, `ActivityPage.tsx`, `ProfilePage.tsx`:

- stati attivi/filtri con `border-amber-* bg-amber-500/* text-amber-*` → `mk-filter-active` oppure `border-adaptive-strong bg-adaptive-surface text-adaptive-primary`;
- pulsanti primari con gradiente amber → `mk-primary-button`.

- [ ] **Step 7: Verifica osservabile**

Run: `npm test`

Expected: PASS — 12 test.

Run: `npx tsc --noEmit`

Run: `npx tailwindcss -i src/index.css -o /tmp/mk-tailwind-check.css` (se il binario è disponibile) oppure `npm run build`.

Expected: build success e nessun errore di classe sconosciuta.

- [ ] **Step 8: Committa**

```bash
git add src/pages/LibraryPage.tsx src/pages/GameDetailPage.tsx src/pages/SettingsPage.tsx src/pages/LandingPage.tsx src/pages/AuthPage.tsx src/components/layout/PublicNavbar.tsx src/components/layout/PublicFooter.tsx src/pages/ActivityPage.tsx src/pages/ProfilePage.tsx src/components/common/StatusBadge.tsx src/utils/adaptiveTheme.source.test.ts
git commit -m "feat: replace hardcoded ochre accents with adaptive tokens"
```

---

### Task 6: Verifica finale, push e controllo manuale

**Files:**
- Nessun nuovo file.

**Interfaces:**
- Consumes: tutti i task precedenti.
- Produces: branch `Sviluppo` aggiornato e verificato.

- [ ] **Step 1: Esegui la suite completa**

Run: `npm test`

Expected: PASS — 12 test.

- [ ] **Step 2: Esegui typecheck e build**

Run: `npx tsc --noEmit && npm run build`

Expected: exit code 0.

- [ ] **Step 3: Controllo manuale con immagine rossa**

Avvia `npm run dev -- --open`, carica un'immagine prevalentemente rossa in Impostazioni e verifica:

1. sidebar, header e footer diventano rosa/rossi traslucidi con blur;
2. bordi e divisori coordinati;
3. card “Una piccola nota” e “Da ricordare” tinte;
4. pulsanti primari rossi con testo bianco o scuro in base al contrasto;
5. landing e login seguono lo stesso tema;
6. aprendo un gioco, il colore del titolo continua a prevalere nel dettaglio.

- [ ] **Step 4: Controllo manuale di reset**

Clicca “Ripristina tema predefinito” e verifica che `document.documentElement.style` non contenga più `--accent-primary`, `--bg-sidebar`, `--adaptive-image-url` e che l'app torni a Pergamena/Dark.

- [ ] **Step 5: Push**

```bash
git push origin Sviluppo
```

Expected: `Sviluppo -> Sviluppo` aggiornato.
