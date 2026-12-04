# MemoryKeeper — Archivio Personale della Memoria Videoludica

> *"Il diario si adatta al giocatore, non il giocatore al diario."*

Prototipo frontend modulare sviluppato in **React + TypeScript + Vite + Tailwind CSS** con design system **"Archivio Dark"** e persistenza locale tramite `localStorage`.

---

## Avvio rapido (Visual Studio / VS Code / Terminale)

1. Apri il terminale nella cartella del progetto:
   ```bash
   npm install
   npm run dev
   ```
2. Apri nel browser l'indirizzo mostrato da Vite: **`http://localhost:5173`**
3. Per verificare la compilazione TypeScript e la build di produzione:
   ```bash
   npm run typecheck
   npm run build
   ```

---

## Architettura del Progetto

- `src/types/domain.ts` — Interfacce e tipi TypeScript rigorosi (`Game`, `Playthrough`, `DiaryEntry`, `ActivityItem`, `UserProfile`, `AppPreferences`, `AuthSession`).
- `src/data/demoData.ts` — Dataset dimostrativo iniziale con 7 titoli (*Elden Ring* con 2 partite multi-playthrough distinte, *Disco Elysium*, *Hollow Knight*, *Baldur's Gate 3*, *Cyberpunk 2077*, *Zelda: Tears of the Kingdom*, *Hades*), ricordi in serif, screenshot e feed attività.
- `src/services/repository.ts` & `src/services/authService.ts` — Astrazioni `MemoryKeeperRepository` e `AuthService` implementate su `localStorage`.
- `src/hooks/useMemoryKeeper.tsx` — Hook e Context provider che separa la logica applicativa dalla UI.
- `src/components/visuals/` — Artwork poster 2:3 in SVG editoriale (`GameCoverArt.tsx`) e scene illustrate per gli screenshot (`ScreenshotArt.tsx`), con pieno supporto per URL immagine personalizzati.
- `src/pages/` — Tutte le viste pubbliche e private:
  - `LandingPage.tsx` (Vetrina pubblica con Hero scenografica a livelli)
  - `AuthPage.tsx` (Login e Registrazione dimostrativi + Demo 1-Click)
  - `LibraryPage.tsx` (Modalità Poster 2:3, Vista Editoriale con *"Dove mi ero fermato"*, ricerca live, filtri per stato e modale *Aggiungi gioco*)
  - `GameDetailPage.tsx` (Hero cinematografico con Ambient Glow, selettore Multi-playthrough, box *"Dove mi ero fermato"* modificabile inline, Diario/Scrapbook senza campi obbligatori, Lightbox a schermo intero e cronologia attività del titolo)
  - `ActivityPage.tsx` (Feed cronologico filtrabile per sessioni, eventi, note manuali e fonti esterne dimostrative)
  - `ProfilePage.tsx` & `SettingsPage.tsx` (Modifica profilo, toggle reali per Ambient Glow e Tipografia Serif, Privacy, Account esterni come *Funzionalità futura* e ripristino dati dimostrativi).
