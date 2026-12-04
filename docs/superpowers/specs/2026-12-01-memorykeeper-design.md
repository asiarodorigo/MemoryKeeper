# MemoryKeeper — Design Specification

**Date:** 2026-12-01
**Role:** Senior Frontend Engineer & UI/UX Designer
**Guiding Principle:** *"Il diario si adatta al giocatore, non il giocatore al diario."*

## 1. Overview & Vision
MemoryKeeper is a personal video game memory archive designed to preserve progress context, narrative notes, key moments, reminders ("Dove mi ero fermato"), and screenshots across multiple playthroughs.

## 2. Tech Stack & Modular Architecture
- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS + Custom CSS Design Tokens in `:root` ("Archivio Dark" theme)
- **Icons & Visuals:** Zero external icon libraries; custom clean inline SVGs and generative editorial SVG cover artwork + screenshot visuals (100% offline capable, supports custom image URLs)
- **Persistence:** `localStorage` abstracted via `MemoryKeeperRepository` and `AuthService`

### Folder Structure
- `src/types/domain.ts`: Strict TypeScript interfaces (`Game`, `Playthrough`, `DiaryEntry`, `ActivityItem`, `UserProfile`, `AppPreferences`, `AuthSession`, `GameStatus`, `DiaryCategory`, `ActivityType`)
- `src/data/demoData.ts`: Rich Italian demo dataset with 7 curated games (*Elden Ring* with 2 distinct playthroughs, *Hollow Knight*, *Baldur's Gate 3*, *Disco Elysium*, *Cyberpunk 2077*, *Hades*, *Zelda: Tears of the Kingdom*), diary entries, screenshots, and activity feed items
- `src/services/repository.ts` & `src/services/authService.ts`: Abstraction interfaces + `localStorage` implementations
- `src/hooks/useMemoryKeeper.tsx`: Central application state provider & domain actions
- `src/components/`:
  - `common/`: `BrandLogo`, `Icons`, `LightboxModal`, `StatusBadge`
  - `visuals/`: `GameCoverArt`, `ScreenshotArt`
  - `layout/`: `PublicNavbar`, `PublicFooter`, `AppLayout` (Adaptive Desktop Sidebar / Tablet rail / Mobile Drawer)
  - `modals/`: `AddGameModal`, `NewPlaythroughModal`
- `src/pages/`:
  - `LandingPage.tsx`: Public showcase with layered hero, problem statement, feature previews, narrative section
  - `AuthPage.tsx`: Demo Login and Registration pages
  - `LibraryPage.tsx`: Poster (2:3) & Editorial views, live search, status filter, Add Game modal trigger
  - `GameDetailPage.tsx`: Cinematic hero with dynamic Ambient Glow, multi-playthrough switcher, inline editable "Dove mi ero fermato" box, immediate friction-free Diary/Scrapbook composer, category filter, full-screen Lightbox for screenshots, and game-specific activity history
  - `ActivityPage.tsx`: Chronological feed filterable by sessions, events, manual notes, and external demo sources
  - `ProfilePage.tsx`: Editable user profile persisted in `localStorage`
  - `SettingsPage.tsx`: Live toggles for Ambient Glow, Serif Diary Typography, default library view, demo privacy controls, Future External Accounts section (Steam, PlayStation, Xbox, Nintendo), and Reset Demo Data button
