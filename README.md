# MemoryKeeper — Archivio Personale della Memoria Videoludica

> *"Il diario si adatta al giocatore, non il giocatore al diario."*

Prototipo **frontend** (demo, senza backend) sviluppato in **React 18 + TypeScript + Vite + Tailwind CSS 3**, con estetica editoriale "pargamena", persistenza esclusivamente locale via `localStorage` e motore di tema adattivo.

---

## Indice

- [Descrizione del progetto](#descrizione-del-progetto)
- [Requisiti](#requisiti)
- [Come aprire il progetto](#come-aprire-il-progetto)
- [Comandi npm](#comandi-npm)
- [Struttura del repository](#struttura-del-repository)
- [Funzionalità principali](#funzionalità-principali)
- [Architettura](#architettura)
- [Temi e design system](#temi-e-design-system)
- [Internazionalizzazione](#internazionalizzazione)
- [Persistenza e dati](#persistenza-e-dati)
- [Test](#test)
- [Documentazione di progetto](#documentazione-di-progetto)
- [Note e limiti della demo](#note-e-limi-della-demo)

---

## Descrizione del progetto

**MemoryKeeper** è un archivio personale per la memoria videoludica: un diario strutturato attorno alle partite, pensato per conservare **ricordi, progressi, screenshot, note e contesto** di ogni titolo giocato, senza imporre al giocatore un metodo di annotazione rigido.

Il progetto è una **demo funzionale completa** di un frontend: dati, persistenza, sessione e contenuti sono dimostrativi e vivono interamente nel browser.

Il concept di fondo:

- **Multi-playthrough** — ogni titolo può avere più partite distinte (build, obiettivo, punto di ripresa) gestibili dalla barra laterale della scheda.
- **Memoria tattile** — ogni ricordo può essere fissato come *bookmark* con il proprio contesto ("Dove mi ero fermato"), e riletto in form serif editoriale.
- **Scrapbook** — screenshot e note si alternano in una timeline cronologica, non in un form con campi obbligatori.
- **Tema adattivo** — caricando un'immagine personale, l'intera interfaccia (sidebar, bordi, card, pulsanti, landing e login) si sincronizza al colore dominante di quell'immagine.

---

## Requisiti

| Requisito | Versione | Note |
| --- | --- | --- |
| **Node.js** | ≥ 18 (consigliata 20 LTS) | Richiesto da Vite 5 |
| **npm** | ≥ 9 |Incluso in Node.js 18+ |
| Browser moderno | Chrome / Edge / Firefox / Safari recenti | Necessario `backdrop-filter`, `color-mix`, CSS custom properties |

> Non serve alcun database, account o server: la demo è **100% client-side**.

---

## Come aprire il progetto

### 1. Ottenere i sorgenti

```bash
git clone <url-del-repository>
cd MemoryKeeper
```

Se il progetto è già in locale, basta posizionarsi nella cartella che contiene `package.json`.

### 2. Installare le dipendenze

```bash
npm install
```

Il comando legge `package.json` e `package-lock.json` e popola `node_modules/`.

### 3. Avviare il server di sviluppo

```bash
npm run dev
```

Vite stampa l'URL locale: apri **http://localhost:5173** nel browser. Il server esegue l'HMR: le modifiche al codice vengono applicate immediatamente senza ricaricare la pagina.

### 4. In Visual Studio / VS Code

1. Apri la cartella del progetto (`File → Open Folder…`).
2. Apri il terminale integrato (`Ctrl+` / `Ctrl+Shift+`).
3. Esegui `npm install` e poi `npm run dev`.
4. Clicca l'indirizzo `http://localhost:5173/` mostrato nel terminale.

### 5. Build di produzione

```bash
npm run build     # typecheck + bundle in dist/
npm run preview   # serve dist/ localmente per la verifica
```

### 6. Accesso alla demo

La vetrina pubblica (`LandingPage`) è aperta. Usa **"Prova tutte le viste dal vivo"** oppure il pulsante di login per entrare con la **Demo 1-Click**: la sessione dimostrativa è già pronta, non serve registrarsi.

---

## Comandi npm

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | Avvia il server di sviluppo Vite con HMR su `http://localhost:5173` |
| `npm run build` | Esegue `tsc --noEmit` e genera il bundle di produzione in `dist/` |
| `npm run typecheck` | Verifica i tipi TypeScript senza emettere file |
| `npm run preview` | Serve localmente la build di produzione |
| `npm test` | Esegue la suite di test Vitest una sola volta |
| `npm run test:watch` | Esegue Vitest in modalità watch |

---

## Struttura del repository

```
MemoryKeeper/
├── index.html                 # Entry HTML, font Google (Newsreader + Plus Jakarta Sans)
├── package.json               # Dipendenze e script npm
├── tailwind.config.js         # Token Tailwind (archive.* e adaptive.*) → CSS custom properties
├── postcss.config.js          # Pipeline PostCSS
├── tsconfig.json              # Configurazione TypeScript strict
├── vite.config.ts             # Configurazione Vite
├── src/
│   ├── main.tsx               # Bootstrap React
│   ├── App.tsx                # Router basato su hash + guscio .app-shell
│   ├── index.css              # Design system, temi Pergamena/Dark, motore adattivo
│   ├── types/domain.ts        # Tipi di dominio (Game, DiaryEntry, CommunityComment, …)
│   ├── data/demoData.ts       # Dataset dimostrativo (7 titoli, commenti community, attività)
│   ├── i18n/translations.ts   # Etichette IT/EN e traduzioni dei contenuti demo
│   ├── services/
│   │   ├── repository.ts      # Persistenza localStorage + backfill + reset
│   │   └── authService.ts     # Sessione dimostrativa su localStorage
│   ├── hooks/useMemoryKeeper.tsx   # Context provider: stato, routing, preferenze, tema adattivo
│   ├── utils/adaptiveTheme.ts      # Motore di tema adattivo (canvas 32×32 → CSS tokens)
│   ├── components/
│   │   ├── common/            # BrandLogo, Icons, LanguageSwitcher, ThemeToggle, StatusBadge, LightboxModal
│   │   ├── layout/            # AppLayout (sidebar a capsule), PublicNavbar, PublicFooter
│   │   ├── modals/            # AddGameModal, NewPlaythroughModal
│   │   └── visuals/           # GameCoverArt (SVG 2:3), ScreenshotArt (scene illustrate)
│   └── pages/                 # Landing, Auth, Library, GameDetail, Diary, Activity, Profile, Settings
├── docs/superpowers/
│   ├── specs/                 # Specifiche di progetto
│   └── plans/                 # Piani di implementazione
├── MemoryKeeper.docx          # Documento di progetto
└── progetto-09-libero.pdf     # Brief di progetto
```

---

## Funzionalità principali

### Vetrina e autenticazione
- **Landing page** editoriale a livelli, con anteprima live delle funzioni chiave.
- **Login / Registrazione** dimostrativi, con accesso **Demo 1-Click**.
- **Header e footer pubblici** separati dal guscio applicativo.

### Libreria
- **Modalità Poster 2:3** — griglia di copertine verticali con hover e bordo che assume il colore del titolo.
- **Vista Editoriale** — anteprima affiancata del box *"Dove mi ero fermato"*.
- **Ricerca live** e **filtri per stato**, **Ambient Glow** dinamico sul titolo in hover.
- **Modale *Aggiungi gioco*** con template di titoli suggeriti.

### Scheda del singolo gioco (`GameDetailPage`)
- **Hero cinematografico** con palette dedotta dall'artwork.
- **Selettore Multi-Playthrough** per passare fra partite diverse dello stesso titolo.
- **Box *"Dove mi ero fermato"*** modificabile inline, con promemoria e obiettivo.
- **Diario / Scrapbook** in timeline: note, eventi, reminder, lore e screenshot con **Lightbox** a schermo intero.
- **Note della community / Commenti dei giocatori** con **sistema anti-spoiler**:
  - checkbox *«Contiene spoiler»* e campo opzionale di contesto (es. *"Atto 2"*, *"Boss finale"*);
  - i commenti spoiler restano illeggibili (`blur(7px)` + `user-select: none`) finché non vengono sbloccati;
  - overlay con lucchetto e pulsante **«Potrebbe contenere spoiler · Visualizzare comunque?»**;
  - **dialog di conferma** dedicato con *«Annulla»* / *«Mostra commento»*;
  - dopo lo sblocco, sfocatura rimossa in transizione e pulsante **«Nascondi di nuovo»**.
- **Cronologia attività** del titolo e pannello *«Consiglio d'archivio»*.

### Diario, Attività, Profilo, Impostazioni
- **Diario** unificato di tutte le partite, con ricerca e filtro per categoria.
- **Attività** — feed cronologico filtrabile per sessioni, eventi, note manuali e fonti esterne dimostrative.
- **Profilo** — modifica di nome, nickname, bio, genere preferito, piattaforma e palette avatar.
- **Impostazioni** — lingua IT/EN, tema chiaro/scuro, Ambient Glow, tipografia serif, modalità predefinita della libreria, **personalizzazione del tema con immagine**, privacy, account esterni e **ripristino dei dati dimostrativi**.

---

## Architettura

```
App.tsx
 └── MemoryKeeperProvider (useMemoryKeeper.tsx)   ← stato, routing hash, preferenze, tema adattivo
      ├── AppLayout  (sidebar a capsule + contenuto)
      │    └── pages/*
      ├── LandingPage / AuthPage
      └── service layer
           └── LocalStorageMemoryKeeperRepository (repository.ts)  ← unica fonte di verità persistita
                └── demoData.ts (dataset iniziale) + backfill automatico
```

Principi adottati:

- **Unica fonte di verità** — il provider possiede lo stato; i componenti ricevono dati e azioni dal context.
- **Repository pattern** — la UI non conosce `localStorage`; tutto passa da `MemoryKeeperRepository`.
- **Routing hash-based** — `useMemoryKeeper` traduce `#/library`, `#/game/:id`, `#/diary`… in route tipizzate, senza librerie esterne.
- **CSS custom properties come design system** — i token (`--accent-primary`, `--bg-surface`, `--border-hairline`, …) sono l'unico canale tra tema e componenti.
- **Override locali** — le pagine che devono mantenere un colore specifico (es. la palette del singolo titolo) impostano variabili inline su un elemento discendente, che vanno sempre a vincere sui token globali.

---

## Temi e design system

I token vivono in `src/index.css` e sono esposti a Tailwind in `tailwind.config.js`:

| Token | Significato |
| --- | --- |
| `--bg-primary`, `--bg-surface`, `--bg-elevated`, `--bg-card` | Superfici di base |
| `--text-primary`, `--text-secondary`, `--text-muted` | Testo con contrasto verificato |
| `--border-glass`, `--border-glass-strong`, `--border-memory` | Bordi e divisori |
| `--accent-primary`, `--accent-primary-fg` | **Colore principale e testo a contrasto automatico** |
| `--bg-sidebar`, `--bg-main-tint` | Tinta della sidebar e velo sull'area principale |
| `--border-hairline`, `--border-strong` | Bordi coordinati al tema adattivo |
| `--adaptive-image-url`, `--adaptive-opacity`, `--adaptive-blur` | Immagine di sfondo personalizzata |

### Adaptive Theme Engine

`src/utils/adaptiveTheme.ts` implementa il motore di tema adattivo:

1. `applyAdaptiveThemeFromImage(imageUrl)` carica l'immagine su un `<canvas>` **off-screen 32×32**, ne analizza i pixel **escludendo bianco puro, nero puro e pixel quasi grigi**, e ricava il **colore dominante vivo**.
2. Da quel colore deriva i token: `--accent-primary` (colore pieno), `--accent-primary-fg` (`#FFFFFF` o `#1A1715` scelto dalla **luminanza relativa WCAG**, per garantire leggibilità), `--bg-sidebar` (alpha `0.16`), `--bg-main-tint` (`0.08`), `--bg-surface` / `--bg-card` (`0.12`), `--border-hairline` (`0.25`) e `--border-strong` (`0.40`).
3. I token vengono scritti su `document.documentElement.style` e ricalcolati automaticamente al **mount** (sfondo salvato in `localStorage`), a ogni **nuova immagine** e a ogni cambio di intensità/sfocatura.
4. `clearAdaptiveTheme()` rimuove tutte le proprietà inline: al **reset** o alla rimozione dell'immagine l'app torna pulitamente a **Pergamena** o **Dark**.

Classi semantiche disponibili: `mk-sidebar`, `mk-main-tint`, `mk-surface`, `mk-note-card`, `mk-bookmark-card`, `mk-primary-button`, `mk-filter-active`.

> La **palette per-titolo** (colore dominante di ciascun gioco) resta **sempre prioritaria** nella scheda del singolo titolo: l'override è locale e vince sui token globali.

---

## Internazionalizzazione

- Interruttore **IT / EN** disponibile in sidebar, header mobile e vetrina pubblica.
- L'interfaccia, i messaggi di sistema e i contenuti dimostrativi (titoli, partite, note, attività e commenti community) vengono tradotti quando si passa all'inglese.
- **I testi scritti dall'utente non vengono tradotti automaticamente**: restano nella lingua in cui sono stati inseriti.
- Etichette e dizionari: `src/i18n/translations.ts`.

---

## Persistenza e dati

- Persistenza **solo nel browser**, chiave `localStorage`: `memorykeeper_archive_db_v1`.
- Il **repository** esegue un **backfill automatico** all'avvio: se mancano dati introdotti da versioni successive (copertine, palette, commenti community, preferenze), vengono ricostruiti **senza perdere i dati già salvati**.
- Il pulsante **«Ripristina dati demo»** in Impostazioni ricrea il dataset iniziale (titoli, partite, note, attività, commenti community).
- Per ripartire da zero: pulsante di reset, oppure cancellare la chiave `memorykeeper_archive_db_v1` dalla DevTools del browser.

---

## Test

Suite **Vitest** (19 test in 4 file) a copertura del motore di tema adattivo e dei commenti community:

```bash
npm test
```

| File | Copertura |
| --- | --- |
| `src/utils/adaptiveTheme.test.ts` | Estrazione del colore dominante, esclusione di bianco/nero/grigi, luminanza, scelta del foreground, generazione dei token, applicazione/rimozione sul DOM, allineamento dello schema delle `<select>` native |
| `src/utils/adaptiveTheme.lifecycle.test.ts` | Contratto di cancellazione dei risultati asincroni superati |
| `src/utils/adaptiveTheme.source.test.ts` | Presenza dell'override per-titolo e dei contratti CSS/JSX del tema adattivo |
| `src/utils/communityComments.test.ts` | Dati demo, traduzioni IT/EN, backfill e persistenza dei commenti |

---

## Documentazione di progetto

| Documento | Contenuto |
| --- | --- |
| `MemoryKeeper.docx` | Documento di progetto |
| `progetto-09-libero.pdf` | Brief di progetto |
| `docs/superpowers/specs/2026-12-01-memorykeeper-design.md` | Specifica di design del progetto |
| `docs/superpowers/plans/2026-12-01-memorykeeper-plan.md` | Piano di implementazione iniziale |
| `docs/superpowers/specs/2026-12-14-adaptive-theme-engine-design.md` | Specifica dell'Adaptive Theme Engine |
| `docs/superpowers/plans/2026-12-14-adaptive-theme-engine.md` | Piano di implementazione del motore di tema |

---

## Note e limiti della demo

- **Nessun backend**: login, profilo, salvataggi e commenti sono simulati lato client. I "commenti della community" sono dati dimostrativi locali, non una chat reale.
- **Dati dimostrativi**: titoli, autori, recensioni e immagini remote di copertina sono di esempio.
- **Le `<select>` native** seguono il tema tramite `color-scheme` e `--native-option-bg` / `--native-option-fg`.
- **Il tema adattivo è globale** per impostazione predefinita (landing e login inclusi); l'opzione *"Applica a tutta MemoryKeeper"* può essere disattivata per limitare l'effetto all'area app.
- **Il repository Git** principale è `Sviluppo`; `main` non viene usata per il lavoro corrente.
