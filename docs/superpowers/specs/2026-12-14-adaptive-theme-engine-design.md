# Adaptive Theme Engine — Design

Data: 2026-12-14  
Repo: MemoryKeeper (`Sviluppo`)  
Stato: design approvato, in attesa di revisione dello spec

## 1. Contesto e problema

L'applicazione permette già di caricare un'immagine personale come sfondo, ma l'adattamento cromatico è parziale: l'immagine appare solo nell'area centrale, mentre sidebar, bordi, card delle note e pulsanti in evidenza restano ancorati alla palette ocra/beige della Pergamena o del Dark. L'utente ha richiesto un motore che sincronizzi **tutta l'interfaccia**, inclusi landing/login e pulsanti secondari come “Una piccola nota” e “Da ricordare”, ai colori dell'immagine scelta.

Decisione confermata dall'utente: l'ambito è globale (landing/login inclusi). Il vincolo esistente per cui ogni titolo di gioco mantiene il proprio colore nella pagina di dettaglio deve restare valido.

## 2. Obiettivi

1. Estrarre un colore dominante “vivo” da un'immagine caricata, escludendo bianco puro, nero puro e pixel poco saturi.
2. Calcolare automaticamente un colore di primo piano ad alto contrasto.
3. Derivare token CSS per sfondi semitrasparenti, velo sull'immagine, superfici card e bordi coordinati.
4. Applicare/rimuovere i token su `document.documentElement` durante tutto il ciclo di vita dell'app.
5. Sostituire i colori ocra/beige hardcoded nei componenti interattivi e nelle card con le nuove custom properties.
6. Mantenere i colori per-titolo dei giochi come override locale di priorità superiore.
7. Fornire test automatici per le funzioni pure del motore.

## 3. Non obiettivi

- Non tradurre o modificare i testi dell'interfaccia.
- Non alterare le illustrazioni delle copertine dei giochi (`GameCoverArt`), che sono identità visiva del titolo.
- Non introdurre un backend: la persistenza resta `localStorage` tramite repository esistente.
- Non cambiare il formato dei dati salvati se non per il valore predefinito di `applyToWholeApp`.

## 4. Architettura

### 4.1 Nuovo modulo `src/utils/adaptiveTheme.ts`

API pubblica:

```ts
export interface AdaptiveThemeTokens {
  dominantRgb: readonly [number, number, number];
  cssVars: Readonly<Record<string, string>>;
}

export function extractDominantRgb(
  pixels: Uint8ClampedArray
): readonly [number, number, number];

export function relativeLuminance(rgb: readonly [number, number, number]): number;

export function computeForeground(luminance: number): '#FFFFFF' | '#1A1715';

export function computeAdaptiveTokens(
  rgb: readonly [number, number, number]
): AdaptiveThemeTokens;

export async function applyAdaptiveThemeFromImage(
  imageUrl: string
): Promise<AdaptiveThemeTokens | null>;

export function clearAdaptiveTheme(): void;
```

Comportamento:

- `applyAdaptiveThemeFromImage` carica l'immagine in un `Image`, la disegna su un canvas off-screen `32x32`, legge `getImageData` e passa i pixel a `extractDominantRgb`.
- `extractDominantRgb`:
  - scarta pixel con `alpha < 128`;
  - scarta bianco puro (`r,g,b > 248`) e nero puro (`r,g,b < 12`);
  - scarta pixel quasi grigi (`max - min < 18`);
  - pesa ogni pixel per saturazione e vicinanza a luminanza media, accumulandolo in 12 bucket di hue;
  - sceglie il bucket con peso maggiore e restituisce la media RGB dei suoi pixel;
  - se non esiste alcun bucket valido, restituisce il colore non-grigio più frequente; in ultima istanza `[196, 163, 89]`.
- `relativeLuminance` usa la formula WCAG con linearizzazione sRGB.
- `computeForeground` confronta il contrasto di `--accent-primary` con `#FFFFFF` e `#1A1715` e restituisce quello con ratio maggiore.
- `computeAdaptiveTokens` produce:
  - `--accent-primary`: `rgb(r, g, b)`;
  - `--accent-primary-fg`: valore restituito da `computeForeground`;
  - `--bg-sidebar`: `rgba(r, g, b, 0.16)`;
  - `--bg-main-tint`: `rgba(r, g, b, 0.08)`;
  - `--bg-surface`: `rgba(r, g, b, 0.12)`;
  - `--bg-card`: `rgba(r, g, b, 0.12)`;
  - `--border-hairline`: `rgba(r, g, b, 0.25)`;
  - `--border-strong`: `rgba(r, g, b, 0.40)`;
  - `--adaptive-image-url`: `url("...")` con l'URL dell'immagine.
- `applyAdaptiveThemeFromImage` scrive ogni chiave con `document.documentElement.style.setProperty`, imposta `document.documentElement.dataset.adaptiveTheme = 'all'` e restituisce i token. In caso di errore (immagine non caricabile o canvas non leggibile) restituisce `null` e non lascia token parziali.
- `clearAdaptiveTheme` rimuove tutte le proprietà inline e l'attributo `data-adaptive-theme`.

### 4.2 Ciclo di vita in `MemoryKeeperProvider`

- Un `useEffect` dipende da `preferences.customTheme.enabled`, `.imageDataUrl`, `.applyToWholeApp`.
- Se tema personalizzato attivo e immagine presente: chiama `applyAdaptiveThemeFromImage(imageDataUrl)`; usa un flag di cancellazione per ignorare risultati di caricamenti superati.
- Se tema disattivato, immagine rimossa o reset: chiama `clearAdaptiveTheme()`.
- Il provider è montato prima del router, quindi l'effetto copre anche landing/login e il mount iniziale con dati già salvati in `localStorage`.
- `SettingsPage.handleCustomThemeImageUpload` chiama il motore subito dopo la lettura del file (anteprima immediata) e poi aggiorna il database con `patchCustomTheme`.
- `SettingsPage.handleResetCustomTheme` chiama `clearAdaptiveTheme()` oltre a ripristinare i valori predefiniti.

### 4.3 Persistenza e opzione globale

- `customTheme.applyToWholeApp` diventa un controllo attivo: al caricamento di un'immagine viene impostato a `true`; l'utente può disattivarlo per limitare il tema all'area app.
- `repository.ts` backfill: per database esistenti con `imageDataUrl` e tema abilitato ma `applyToWholeApp` non impostato, imposta `true`.
- `data-adaptive-theme` vale `'all'` quando `applyToWholeApp` è `true`, altrimenti `'app'`. Le regole CSS globali usano `html[data-adaptive-theme='all']`; quelle limitate al guscio app usano `html[data-adaptive-theme='app'] .app-shell`.

## 5. Token CSS e mappatura

Valori di fallback standard definiti in `:root`:

```css
--accent-primary: var(--accent-memory);
--accent-primary-fg: #ffffff;
--surface-base: var(--bg-surface);
--card-base: var(--bg-card);
--bg-sidebar: transparent;
--bg-main-tint: transparent;
--border-hairline: var(--border-glass);
--border-strong: var(--border-glass-strong);
--adaptive-image-url: none;
```

Regole chiave sotto `html[data-adaptive-theme]`:

- layer immagine globale (`body::before` per `all`, `.app-shell::before` per `app`) con `background-image: var(--adaptive-image-url)`, `background-size: cover`, `filter: blur(var(--adaptive-blur, 2px))`, `opacity: var(--adaptive-opacity, 0.35)`;
- `.mk-sidebar`: `background-color: var(--surface-base)`, `background-image: linear-gradient(var(--bg-sidebar), var(--bg-sidebar))`, `backdrop-filter: blur(16px)`, `border-color: var(--border-hairline)`;
- `.mk-main-tint`: velo `var(--bg-main-tint)` sopra l'immagine nell'area contenuto;
- `.mk-surface`, `.mk-bookmark-card`, `.mk-note-card`: `background: linear-gradient(var(--bg-surface), var(--bg-surface)), var(--card-base)`, `backdrop-filter: blur(12px)`, `border-color: var(--border-hairline)`;
- `.mk-primary-button`, `.mk-filter-active`: `background-color: var(--accent-primary)`, `color: var(--accent-primary-fg)`, `border-color: var(--border-strong)`;
- override delle classi Tailwind amber/indigo esistenti per farle risolvere a `var(--accent-primary)` quando il tema adattivo è attivo.

`tailwind.config.js` aggiunge:

```js
adaptive: {
  primary: 'var(--accent-primary)',
  primaryFg: 'var(--accent-primary-fg)',
  sidebar: 'var(--bg-sidebar)',
  surface: 'var(--bg-surface)',
  card: 'var(--bg-card)',
  hairline: 'var(--border-hairline)',
  strong: 'var(--border-strong)',
}
```

## 6. Modifiche ai componenti

| File | Modifica |
| --- | --- |
| `src/App.tsx` | aggiunge la classe `app-shell` al contenitore dell'area app e mantiene il provider come unico punto di applicazione del tema |
| `src/components/layout/AppLayout.tsx` | rimuove il calcolo locale `mixHex`/`THEME_BASE` e lo stile inline duplicato; usa classi `mk-sidebar`, `mk-main-tint`; conserva il solo overlay immagine legacy come fallback se il motore non è ancora applicato |
| `src/pages/SettingsPage.tsx` | rimuove `extractPaletteFromImage` locale a favore del motore; abilita il toggle “Applica a tutta MemoryKeeper”; pulsanti, badge e slider leggono i nuovi token; reset chiama `clearAdaptiveTheme()` |
| `src/pages/GameDetailPage.tsx` | CTA primaria e box “Dove mi ero fermato” usano i token adattivi come default; gli override inline per-titolo restano e hanno priorità |
| `src/pages/LibraryPage.tsx` | card editoriale “Dove mi ero fermato”, “Una piccola nota” e “Da ricordare” usano i token adattivi |
| `src/pages/LandingPage.tsx`, `src/pages/AuthPage.tsx`, `src/components/layout/PublicNavbar.tsx`, `src/components/layout/PublicFooter.tsx` | bottoni primari, badge e accenti amber hardcoded sostituiti dai token adattivi |
| `src/pages/ActivityPage.tsx`, `src/pages/ProfilePage.tsx`, `src/components/common/StatusBadge.tsx` | filtri attivi, badge e bottoni primari sostituiti |
| `src/components/common/BrandLogo.tsx` | il gradiente del marchio resta decorativo; testo e bordo del contenitore passano ai token adattivi con fallback |

I colori `dominantColor`/`secondaryColor` dei giochi restano esclusivamente nelle pagine/copertine del titolo.

## 7. Test e verifica

- Nuovo devDependency `vitest`; script `npm test`.
- Test unitari in `src/utils/adaptiveTheme.test.ts`:
  - esclusione di bianco/nero puro e pixel grigi;
  - dominanza di un array rosso;
  - luminanza e scelta del foreground per campioni chiaro/scuro;
  - generazione dei otto token attesi;
  - `clearAdaptiveTheme()` con `document.documentElement.style` mockato.
- Verifica statica: `npx tsc --noEmit`.
- Verifica build: `npm run build`.
- Verifica manuale: caricare immagine rossa, controllare sidebar/bordi/card/bottoni in libreria e landing; rimuoverla e verificare il ritorno pulito a Pergamena/Dark; aprire un gioco e verificare che il colore del titolo continui a vincere.

## 8. Rischi e mitigazioni

- **Canvas tainted per URL esterni**: le immagini caricate dall'utente sono data URL; per URL http si imposta `crossOrigin='anonymous'` e si gestisce l'errore senza lasciare token parziali.
- **Contrasto insufficiente su immagini molto chiare**: scelta del foreground per massimo ratio WCAG; i valori RGB dominanti vengono saturi minimamente per evitare palette spente.
- **Conflitto con override per-titolo**: gli stili inline di `GameDetailPage` sono applicati su un elemento discendente e vincono sempre sulle variabili globali.
- **Translucidità delle card**: ogni superficie adattiva ha un `--card-base`/`--surface-base` solido sottostante, quindi il blur e l'alpha non generano trasparenze indesiderate.
