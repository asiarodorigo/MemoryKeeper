# MemoryKeeper Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete, interactive, modular prototype of MemoryKeeper ("Archivio Dark" aesthetic) in React + TypeScript + Vite with full `localStorage` persistence and zero superfluous dependencies.

**Architecture:** Modular frontend architecture separating strict TypeScript domain types (`src/types/`), curated Italian demo data (`src/data/`), `localStorage` repository & auth service abstractions (`src/services/`), central reactive state hook (`src/hooks/useMemoryKeeper.tsx`), bespoke inline SVG icons & generative editorial cover artwork (`src/components/visuals/`), and responsive public + private views (`src/pages/`).

**Tech Stack:** React 18, TypeScript 5, Vite, Tailwind CSS, CSS Custom Properties (`:root` design tokens).

**Spec:** `docs/superpowers/specs/2026-12-01-memorykeeper-design.md`

## Global Constraints
- Strict TypeScript (`tsc --noEmit` must pass with 0 errors, no `any`).
- Semantic HTML5 (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>`, `<figure>`, `<time>`).
- Zero external icon packages; all icons and game covers are clean inline SVGs (with fallback/support for custom image URLs).
- Full persistence in `localStorage` with instant demo reset capability.

## Review Focus
1. Creating a diary entry with only free text (no category or title selected) must succeed without validation friction and default to `'note'`.
2. Switching playthroughs on a multi-playthrough game (*Elden Ring*) must isolate "Dove mi ero fermato", hours, objective, and diary entries per playthrough.
3. Toggling "Ambient Glow" or "Tipografia Serif nel diario" in Settings must immediately update the UI styling across all views and persist across page refreshes.
4. Adding a new game via the modal (either from quick suggestions or custom input) must create an initial playthrough, persist to `localStorage`, and appear immediately in the library.
5. Resetting demo data in Settings must restore the initial 7 games, playthroughs, activities, and default preferences cleanly.

---

### Task 1: Project Scaffolding & Design System ("Archivio Dark")
- [x] Create `package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `index.html`, and `src/index.css` with `:root` tokens, noise texture overlay, and dual typography (Plus Jakarta Sans / Inter + Newsreader serif).

### Task 2: Strict Domain Types & Rich Demo Dataset
- [x] Create `src/types/domain.ts` defining `Game`, `Playthrough`, `DiaryEntry`, `ActivityItem`, `UserProfile`, `AppPreferences`, `AuthSession`, and view route types.
- [x] Create `src/data/demoData.ts` with 7 curated games (*Elden Ring* with 2 playthroughs, *Hollow Knight*, *Baldur's Gate 3*, *Disco Elysium*, *Cyberpunk 2077*, *Hades*, *Zelda: Tears of the Kingdom*), rich Italian narrative diary entries, screenshot memories, and initial activity items.

### Task 3: Services & Application State Hook
- [x] Create `src/services/repository.ts` (`MemoryKeeperRepository` interface + `LocalStorageMemoryKeeperRepository`).
- [x] Create `src/services/authService.ts` (`AuthService` interface + `LocalStorageAuthService`).
- [x] Create `src/hooks/useMemoryKeeper.tsx` exposing reactive state and actions for games, playthroughs, diary entries, activities, profile, preferences, and auth.

### Task 4: Visual Components, BrandLogo, SVG Icons & Generative Cover Art
- [x] Create `src/components/common/Icons.tsx`, `src/components/common/BrandLogo.tsx`, `src/components/common/StatusBadge.tsx`, and `src/components/common/LightboxModal.tsx`.
- [x] Create `src/components/visuals/GameCoverArt.tsx` (custom 2:3 SVG editorial posters and hero banners for the 7 demo games + dynamic fallback for user-added titles + custom URL image support) and `src/components/visuals/ScreenshotArt.tsx` (illustrated SVG in-game scenes clickable in full-screen Lightbox).

### Task 5: Public Showcase, Demo Auth & Adaptive App Shell
- [x] Create `src/components/layout/PublicNavbar.tsx`, `src/components/layout/PublicFooter.tsx`, and `src/components/layout/AppLayout.tsx` (fixed left sidebar on Desktop, collapsible rail on Tablet, hamburger drawer on Mobile).
- [x] Create `src/pages/LandingPage.tsx` and `src/pages/AuthPage.tsx`.

### Task 6: Private Views (Library, Game Detail, Activity, Profile, Settings) & Verification
- [x] Create `src/components/modals/AddGameModal.tsx` and `src/components/modals/NewPlaythroughModal.tsx`.
- [x] Create `src/pages/LibraryPage.tsx` (Poster 2:3 mode + Editorial mode, live search, status filter).
- [x] Create `src/pages/GameDetailPage.tsx` (Cinematic hero with Ambient Glow, playthrough selector, inline editable "Dove mi ero fermato", friction-free Diary/Scrapbook composer, Lightbox screenshots, and game activity log).
- [x] Create `src/pages/ActivityPage.tsx`, `src/pages/ProfilePage.tsx`, and `src/pages/SettingsPage.tsx`.
- [x] Wire everything in `src/App.tsx` and `src/main.tsx`, install dependencies, and verify with `tsc --noEmit` and `vite build`.
