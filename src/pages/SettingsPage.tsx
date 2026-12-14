import React, { useState } from 'react';
import {
  IconCheck,
  IconEditorial,
  IconGridPoster,
  IconLinkExternal,
  IconSettings,
  IconSparkle,
  IconTrash,
} from '../components/common/Icons';
import { useMemoryKeeper } from '../hooks/useMemoryKeeper';
import { AppLanguage, CustomThemePalette, CustomThemeSettings, LibraryViewMode } from '../types/domain';
import {
  applyAdaptiveThemeFromImage,
  clearAdaptiveTheme,
} from '../utils/adaptiveTheme';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mixWithWhite(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return rgbToHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
}

function mixWithBlack(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return rgbToHex(r * (1 - amount), g * (1 - amount), b * (1 - amount));
}

function extractPaletteFromImage(img: HTMLImageElement): CustomThemePalette {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const size = 24;
  canvas.width = size;
  canvas.height = size;
  if (!ctx) {
    return {
      accent: '#8c5f20',
      accentSoft: 'rgba(140, 95, 32, 0.18)',
      accentMemory: '#8c5f20',
      accentMemorySoft: 'rgba(140, 95, 32, 0.18)',
      border: '#b09260',
    };
  }
  ctx.drawImage(img, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  let r = 0, g = 0, b = 0, count = 0;
  let r2 = 0, g2 = 0, b2 = 0, count2 = 0;
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha < 40) continue;
    const rr = data[i];
    const gg = data[i + 1];
    const bb = data[i + 2];
    const brightness = (rr + gg + bb) / 3;
    r += rr; g += gg; b += bb; count++;
    // Preferisce pixel colorati (non troppo scuri/chiari) per evitare palette "spente"
    if (brightness > 45 && brightness < 235) {
      r2 += rr; g2 += gg; b2 += bb; count2++;
    }
  }
  const use2 = count2 > 10;
  const ar = (use2 ? r2 : r) / Math.max(1, use2 ? count2 : count);
  const ag = (use2 ? g2 : g) / Math.max(1, use2 ? count2 : count);
  const ab = (use2 ? b2 : b) / Math.max(1, use2 ? count2 : count);
  // Accent principale più saturo/leggibile (usato per UI e dettagli)
  const accent = mixWithBlack(rgbToHex(ar, ag, ab), 0.05);
  const accentMemory = mixWithBlack(rgbToHex(ar, ag, ab), 0.18);
  const border = mixWithWhite(accentMemory, 0.18);
  return {
    accent,
    accentSoft: `rgba(${clamp(Math.round(ar),0,255)}, ${clamp(Math.round(ag),0,255)}, ${clamp(Math.round(ab),0,255)}, 0.22)`,
    accentMemory,
    accentMemorySoft: `rgba(${clamp(Math.round(ar * 0.82),0,255)}, ${clamp(Math.round(ag * 0.82),0,255)}, ${clamp(Math.round(ab * 0.82),0,255)}, 0.24)`,
    border,
  };
}

async function fileToCustomThemeImage(file: File): Promise<{ dataUrl: string; palette: CustomThemePalette }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('read-failed'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image-load-failed'));
    image.src = dataUrl;
  });

  const palette = extractPaletteFromImage(img);

  // Ridimensiona per salvare in localStorage senza esplodere la quota
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl, palette };
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const compressed = canvas.toDataURL('image/jpeg', 0.82);
  return { dataUrl: compressed, palette };
}

export const SettingsPage: React.FC = () => {
  const {
    preferences,
    language,
    setLanguage,
    t,
    updatePreferences,
    resetDemoData,
  } = useMemoryKeeper();
  const [resetConfirmedToast, setResetConfirmedToast] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const handleToggleAmbient = () => {
    updatePreferences({ ambientGlow: !preferences.ambientGlow });
  };

  const handleToggleSerif = () => {
    updatePreferences({ serifDiaryFont: !preferences.serifDiaryFont });
  };

  const handleDefaultViewChange = (view: LibraryViewMode) => {
    updatePreferences({ defaultLibraryView: view });
  };

  const handleLanguageChange = (lang: AppLanguage) => {
    setLanguage(lang);
  };

  const [customThemeError, setCustomThemeError] = useState<string | null>(null);
  const customTheme = preferences.customTheme;

  const patchCustomTheme = (patch: Partial<CustomThemeSettings>) => {
    updatePreferences({
      customTheme: {
        ...customTheme,
        ...patch,
      },
    });
  };

  const handleCustomThemeImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCustomThemeError(t('Seleziona un file immagine valido.', 'Please select a valid image file.'));
      return;
    }
    setCustomThemeError(null);
    try {
      const { dataUrl, palette } = await fileToCustomThemeImage(file);
      await applyAdaptiveThemeFromImage(dataUrl);
      patchCustomTheme({
        enabled: true,
        imageDataUrl: dataUrl,
        palette,
        applyToWholeApp: true,
      });
    } catch {
      setCustomThemeError(t('Impossibile caricare l\'immagine. Prova con un altro file.', 'Could not load the image. Try another file.'));
    }
  };

  const handleResetCustomTheme = () => {
    clearAdaptiveTheme();
    setCustomThemeError(null);
    patchCustomTheme({
      enabled: false,
      imageDataUrl: undefined,
      applyToWholeApp: false,
      palette: null,
      intensity: 35,
      blurPx: 2,
    });
  };

  const handlePrivacyToggle = (
    key: keyof typeof preferences.privacy
  ) => {
    updatePreferences({
      privacy: {
        ...preferences.privacy,
        [key]: !preferences.privacy[key],
      },
    });
  };

  const handleExecuteReset = () => {
    resetDemoData();
    setConfirmingReset(false);
    setResetConfirmedToast(true);
    setTimeout(() => setResetConfirmedToast(false), 3200);
  };

  const futureExternalAccounts = [
    {
      name: 'Steam',
      description: t(
        'Importazione libreria, ore di gioco e screenshot da Steam Cloud.',
        'Library import, playtime tracking, and Steam Cloud screenshots.'
      ),
      accent: 'border-sky-400/25 bg-sky-500/10 text-sky-200',
    },
    {
      name: 'PlayStation Network',
      description: t(
        'Sincronizzazione trofei e sessioni su PS5 e PS4.',
        'Trophy and play session synchronization across PS5 and PS4.'
      ),
      accent: 'border-indigo-400/25 bg-indigo-500/10 text-indigo-200',
    },
    {
      name: 'Xbox Network',
      description: t(
        'Collegamento partite Xbox Series X|S e catalogo PC Game Pass.',
        'Playthrough sync for Xbox Series X|S and PC Game Pass catalog.'
      ),
      accent: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200',
    },
    {
      name: 'Nintendo Account',
      description: t(
        'Registro attività e album catture da console Nintendo Switch.',
        'Activity log and capture album from Nintendo Switch consoles.'
      ),
      accent: 'border-rose-400/25 bg-rose-500/10 text-rose-200',
    },
  ];

  return (
    <div className="min-h-screen pb-24">
      <header className="border-b border-archive-border bg-archive-surface/90 backdrop-blur-xl">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-archive-muted">
            <IconSettings className="h-4 w-4" />
            <span>
              {t('Preferenze & Configurazione', 'Preferences & Configuration')}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-archive-text sm:text-3xl">
            {t('Impostazioni', 'Settings')}
          </h1>
          <p className="mt-1 text-sm text-archive-muted">
            {t(
              'Adatta l’esperienza visiva e la lingua di MemoryKeeper alle tue abitudini di lettura e scrittura.',
              'Tailor MemoryKeeper’s visual experience and language to your reading and writing habits.'
            )}
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        {/* 1. PREFERENZE ATTIVE (LINGUA, ASPETTO & TIPOGRAFIA) */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="border-b border-white/10 pb-4">
            <h2 className="text-lg font-semibold text-white">
              {t(
                'Lingua & Esperienza Visiva (“Archivio Dark”)',
                'Language & Visual Experience (“Archivio Dark”)'
              )}
            </h2>
            <p className="mt-0.5 text-xs text-archive-muted">
              {t(
                'Questi controlli modificano in tempo reale la lingua, l’interfaccia e lo stile del diario.',
                'These controls update the interface language, visual effects, and diary typography in real time.'
              )}
            </p>
          </div>

          <div className="mt-6 space-y-6">
            {/* Selettore Lingua Italiano / Inglese */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-white">
                  {t('Lingua dell’applicazione', 'Interface Language')}
                </p>
                <p className="mt-0.5 text-xs text-archive-muted">
                  {t(
                    'Passa istantaneamente dall’italiano all’inglese (e viceversa) in tutta l’applicazione e nei dati dimostrativi.',
                    'Switch instantaneously between Italian and English across the entire application and demo dataset.'
                  )}
                </p>
              </div>

              <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => handleLanguageChange('it')}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    language === 'it'
                      ? 'bg-amber-500 text-black shadow'
                      : 'text-archive-muted hover:text-white'
                  }`}
                >
                  <span>IT • Italiano</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageChange('en')}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    language === 'en'
                      ? 'bg-amber-500 text-black shadow'
                      : 'text-archive-muted hover:text-white'
                  }`}
                >
                  <span>EN • English</span>
                </button>
              </div>
            </div>

            {/* Toggle Ambient Glow */}
            <div className="flex items-center justify-between gap-4 border-t border-white/[0.07] pt-5">
              <div>
                <p className="text-sm font-medium text-white">
                  {t('Ambient Glow dinamico', 'Dynamic Ambient Glow')}
                </p>
                <p className="mt-0.5 text-xs text-archive-muted">
                  {t(
                    'Lo sfondo della pagina del singolo gioco e l’hover sulle copertine assorbono in modo soffuso il colore dominante dell’artwork.',
                    'The single game page background and cover hover softly absorb the dominant color of the cover artwork.'
                  )}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.ambientGlow}
                onClick={handleToggleAmbient}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition ${
                  preferences.ambientGlow
                    ? 'border-amber-300/50 bg-amber-500'
                    : 'border-white/15 bg-white/10'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-black shadow transition ${
                    preferences.ambientGlow ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Toggle Tipografia Serif nel Diario */}
            <div className="flex items-center justify-between gap-4 border-t border-white/[0.07] pt-5">
              <div>
                <p className="text-sm font-medium text-white">
                  {t(
                    'Tipografia Serif editoriale nel diario',
                    'Editorial Serif Typography in Diary'
                  )}
                </p>
                <p className="mt-0.5 text-xs text-archive-muted">
                  {t(
                    'Usa il carattere con grazie (Newsreader) per i ricordi, gli appunti e il promemoria “Dove mi ero fermato”.',
                    'Use the serif typeface (Newsreader) for memories, notes, and the “Where I Left Off” reminder.'
                  )}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.serifDiaryFont}
                onClick={handleToggleSerif}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition ${
                  preferences.serifDiaryFont
                    ? 'border-amber-300/50 bg-amber-500'
                    : 'border-white/15 bg-white/10'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-black shadow transition ${
                    preferences.serifDiaryFont
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Vista Predefinita della Libreria */}
            <div className="flex flex-col justify-between gap-4 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-white">
                  {t(
                    'Vista predefinita de “La mia libreria”',
                    'Default “My Library” view mode'
                  )}
                </p>
                <p className="mt-0.5 text-xs text-archive-muted">
                  {t(
                    'Scegli come mostrare la tua collezione all’apertura dell’applicazione.',
                    'Choose how your collection is displayed when opening the application.'
                  )}
                </p>
              </div>

              <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => handleDefaultViewChange('poster')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                    preferences.defaultLibraryView === 'poster'
                      ? 'bg-archive-indigo text-white shadow'
                      : 'text-archive-muted hover:text-white'
                  }`}
                >
                  <IconGridPoster className="h-3.5 w-3.5" />
                  <span>{t('Modalità Poster', 'Poster Mode')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDefaultViewChange('editorial')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                    preferences.defaultLibraryView === 'editorial'
                      ? 'bg-amber-500 font-semibold text-black shadow'
                      : 'text-archive-muted hover:text-white'
                  }`}
                >
                  <IconEditorial className="h-3.5 w-3.5" />
                  <span>{t('Vista Editoriale', 'Editorial View')}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 1b. PERSONALIZZAZIONE TEMA (IMMAGINE + PALETTE) */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-white">
                {t('Personalizzazione tema (immagine tua)', 'Theme Personalization (your image)')}
              </h2>
              <p className="mt-0.5 text-xs text-archive-muted">
                {t(
                  'Carica un\'immagine dal tuo dispositivo: verrà usata come sfondo dell\'area app e i colori del tema si adatteranno automaticamente. Per ora si applica solo all\'area app.',
                  'Upload an image from your device: it will be used as the app-area background and theme colors will adapt automatically. For now this applies to the app area only.'
                )}
              </p>
            </div>
            <span className="inline-flex items-center rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200">
              {t('Area app', 'App area')}
            </span>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
            <div>
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-archive-border bg-archive-elevated">
                {customTheme.imageDataUrl ? (
                  <>
                    <img
                      src={customTheme.imageDataUrl}
                      alt={t('Anteprima sfondo personalizzato', 'Custom background preview')}
                      className="h-full w-full object-cover"
                      style={{ filter: `blur(${customTheme.blurPx}px)`, transform: 'scale(1.04)' }}
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          preferences.theme === 'dark'
                            ? `linear-gradient(to bottom, rgba(10,10,12,${0.25 + customTheme.intensity / 180}), rgba(10,10,12,${0.55 + customTheme.intensity / 220}))`
                            : `linear-gradient(to bottom, rgba(227,211,179,${0.18 + customTheme.intensity / 220}), rgba(227,211,179,${0.45 + customTheme.intensity / 180}))`,
                      }}
                    />
                    <div className="absolute bottom-3 left-3 right-3 rounded-lg border border-white/15 bg-black/35 px-2.5 py-2 text-[10px] text-white backdrop-blur-sm">
                      {t('Anteprima sfondo', 'Background preview')}
                    </div>
                  </>
                ) : (
                  <div className="flex h-full items-center justify-center p-4 text-center text-xs text-archive-muted">
                    {t('Nessuna immagine selezionata', 'No image selected')}
                  </div>
                )}
              </div>

              <label className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-archive-border bg-archive-elevated px-4 py-2.5 text-xs font-semibold text-archive-text transition hover:bg-archive-surface">
                <span>{customTheme.imageDataUrl ? t('Cambia immagine', 'Change image') : t('Carica immagine', 'Upload image')}</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleCustomThemeImageUpload} />
              </label>

              <button
                type="button"
                onClick={handleResetCustomTheme}
                className="mt-2 inline-flex w-full items-center justify-center rounded-xl border border-white/10 bg-transparent px-4 py-2 text-xs text-archive-muted transition hover:text-archive-text"
              >
                {t('Ripristina tema predefinito', 'Reset to default theme')}
              </button>

              {customThemeError && (
                <p className="mt-2 text-[11px] text-rose-500">{customThemeError}</p>
              )}
            </div>

            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-white">
                    {t('Usa immagine come tema personale', 'Use image as personal theme')}
                  </p>
                  <p className="mt-0.5 text-xs text-archive-muted">
                    {t('Applica sfondo e palette estratta dall\'immagine.', 'Apply background and palette extracted from the image.')}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={customTheme.enabled && !!customTheme.imageDataUrl}
                  onClick={() => patchCustomTheme({ enabled: !(customTheme.enabled && !!customTheme.imageDataUrl) })}
                  disabled={!customTheme.imageDataUrl}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition ${
                    customTheme.enabled && customTheme.imageDataUrl
                      ? 'border-amber-300/50 bg-amber-500'
                      : 'border-white/15 bg-white/10'
                  } ${!customTheme.imageDataUrl ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-black shadow transition ${
                      customTheme.enabled && customTheme.imageDataUrl ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="border-t border-white/[0.07] pt-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-white">{t('Intensità sfondo', 'Background intensity')}</p>
                  <span className="text-xs text-archive-muted">{customTheme.intensity}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={70}
                  value={customTheme.intensity}
                  onChange={(e) => patchCustomTheme({ intensity: Number(e.target.value) })}
                  className="mt-2 w-full accent-amber-500"
                />
                <p className="mt-1 text-[11px] text-archive-muted">
                  {t('Più alto = immagine più visibile (con overlay per leggibilità).', 'Higher = more visible image (with readability overlay).')}
                </p>
              </div>

              <div className="border-t border-white/[0.07] pt-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-white">{t('Sfocatura sfondo', 'Background blur')}</p>
                  <span className="text-xs text-archive-muted">{customTheme.blurPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  value={customTheme.blurPx}
                  onChange={(e) => patchCustomTheme({ blurPx: Number(e.target.value) })}
                  className="mt-2 w-full accent-amber-500"
                />
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-start justify-between gap-3">
                  <label className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={customTheme.applyToWholeApp}
                      onChange={(e) => patchCustomTheme({ applyToWholeApp: e.target.checked })}
                      className="mt-0.5 h-4 w-4 rounded border-white/20 bg-black/20"
                      style={{ accentColor: 'var(--accent-primary)' }}
                    />
                    <span>
                      <span className="block text-sm font-medium text-white">
                        {t('Applica a tutta MemoryKeeper (anche landing/login)', 'Apply to all of MemoryKeeper (including landing/login)')}
                      </span>
                      <span className="mt-0.5 block text-xs text-archive-muted">
                        {t(
                          'Il tema adattivo colora anche landing, login e tutti i pulsanti dell\'app.',
                          'The adaptive theme also colors landing, login and all app buttons.'
                        )}
                      </span>
                    </span>
                  </label>
                  <span className="shrink-0 rounded-md border border-adaptive-strong bg-adaptive-surface px-2 py-1 text-[10px] font-medium text-adaptive-primary">
                    {t('Attivo', 'Active')}
                  </span>
                </div>
              </div>

              {customTheme.palette && (
                <div className="flex items-center gap-3 border-t border-white/[0.07] pt-4">
                  <span className="text-xs text-archive-muted">{t('Palette estratta:', 'Extracted palette:')}</span>
                  <span className="h-5 w-5 rounded-full border border-white/20" style={{ backgroundColor: customTheme.palette.accentMemory }} />
                  <span className="h-5 w-5 rounded-full border border-white/20" style={{ backgroundColor: customTheme.palette.accent }} />
                  <span className="h-5 w-5 rounded-full border border-white/20" style={{ backgroundColor: customTheme.palette.border }} />
                  <span className="text-[11px] text-archive-muted">{t('applicata automaticamente ai dettagli/accents', 'automatically applied to accents/details')}</span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2. SEZIONE PRIVACY */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="border-b border-white/10 pb-4">
            <h2 className="text-lg font-semibold text-white">
              {t('Privacy & Custodia Locale', 'Privacy & Local Custody')}
            </h2>
            <p className="mt-0.5 text-xs text-archive-muted">
              {t(
                'MemoryKeeper nasce come spazio intimo e personale, privo di classifiche o metriche sociali invadenti.',
                'MemoryKeeper is built as an intimate, personal space free of leaderboards or intrusive social metrics.'
              )}
            </p>
          </div>

          <div className="mt-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-white">
                  {t(
                    'Archivio rigorosamente privato di default',
                    'Strictly private archive by default'
                  )}
                </p>
                <p className="mt-0.5 text-xs text-archive-muted">
                  {t(
                    'Tutte le nuove partite e note del diario sono visibili esclusivamente a te.',
                    'All new playthroughs and diary notes are visible exclusively to you.'
                  )}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.privacy.privateArchiveByDefault}
                onClick={() => handlePrivacyToggle('privateArchiveByDefault')}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition ${
                  preferences.privacy.privateArchiveByDefault
                    ? 'border-indigo-400/50 bg-archive-indigo'
                    : 'border-white/15 bg-white/10'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    preferences.privacy.privateArchiveByDefault
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-white/[0.07] pt-4">
              <div>
                <p className="text-sm font-medium text-white">
                  {t(
                    'Nascondi contatore ore nelle anteprime rapide',
                    'Hide playtime counter on quick previews'
                  )}
                </p>
                <p className="mt-0.5 text-xs text-archive-muted">
                  {t(
                    'Concentrati sui ricordi narrativi senza mostrare il monte ore in primo piano.',
                    'Focus on narrative memories without displaying total hours upfront.'
                  )}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.privacy.hidePlaytimeOnSnapshots}
                onClick={() => handlePrivacyToggle('hidePlaytimeOnSnapshots')}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition ${
                  preferences.privacy.hidePlaytimeOnSnapshots
                    ? 'border-indigo-400/50 bg-archive-indigo'
                    : 'border-white/15 bg-white/10'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    preferences.privacy.hidePlaytimeOnSnapshots
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* 3. ACCOUNT ESTERNI */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-white">
                {t(
                  'Account esterni & Piattaforme',
                  'External Accounts & Platforms'
                )}
              </h2>
              <p className="mt-0.5 text-xs text-archive-muted">
                {t(
                  'Integrazioni opzionali previste nella roadmap evolutiva per affiancare il diario manuale.',
                  'Optional integrations planned on the product roadmap to complement the manual diary.'
                )}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200">
              <IconSparkle className="h-3.5 w-3.5" />
              <span>{t('Funzionalità futura', 'Future feature')}</span>
            </span>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {futureExternalAccounts.map((acc) => (
              <div
                key={acc.name}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 opacity-85"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">
                      {acc.name}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${acc.accent}`}
                    >
                      {t('Funzionalità futura', 'Future feature')}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-archive-muted">
                    {acc.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <span className="text-[11px] text-archive-subtle">
                    {t(
                      'Non disponibile nel prototipo locale',
                      'Not available in local prototype'
                    )}
                  </span>
                  <button
                    type="button"
                    disabled
                    className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-archive-muted opacity-60"
                  >
                    <IconLinkExternal className="h-3 w-3" />
                    <span>{t('Prossimamente', 'Coming soon')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. RIPRISTINO DATI DIMOSTRATIVI */}
        <section className="rounded-3xl border border-rose-500/25 bg-rose-500/[0.05] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-white">
                {t(
                  'Ripristina i dati dimostrativi originali',
                  'Restore original demo dataset'
                )}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-archive-muted">
                {t(
                  'Riporta la libreria ai 7 videogiochi iniziali (inclusa la doppia run di Elden Ring), i ricordi d’esempio e le preferenze predefinite.',
                  'Reset the library back to the initial 7 video games (including Elden Ring’s dual playthroughs), sample memories, and default preferences.'
                )}
              </p>
            </div>

            {resetConfirmedToast ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2.5 text-xs font-semibold text-emerald-200">
                <IconCheck className="h-4 w-4" />
                <span>
                  {t(
                    'Dati dimostrativi ripristinati!',
                    'Demo dataset restored!'
                  )}
                </span>
              </span>
            ) : !confirmingReset ? (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
              >
                <IconTrash className="h-4 w-4" />
                <span>{t('Ripristina dati demo', 'Restore demo data')}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-slate-300 hover:text-white"
                >
                  {t('Annulla', 'Cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleExecuteReset}
                  className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-400"
                >
                  {t('Conferma ripristino', 'Confirm reset')}
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
