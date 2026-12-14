import React, { useState } from 'react';
import { useMemoryKeeper } from '../../hooks/useMemoryKeeper';
import { AppRoute } from '../../types/domain';
import { BrandLogo } from '../common/BrandLogo';
import {
  IconActivity,
  IconArrowLeft,
  IconArrowRight,
  IconClose,
  IconDiary,
  IconLibrary,
  IconLogout,
  IconMenu,
  IconSettings,
} from '../common/Icons';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { ThemeToggle } from '../common/ThemeToggle';

interface AppLayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  id: 'library' | 'diary' | 'activity' | 'settings';
  label: string;
  icon: React.FC<{ className?: string }>;
  targetRoute: AppRoute;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixHex(base: string, accent: string, weight: number): string {
  const [br, bg, bb] = hexToRgb(base);
  const [ar, ag, ab] = hexToRgb(accent);
  const toHex = (v: number) => Math.round(v).toString(16).padStart(2, '0');
  return `#${toHex(br + (ar - br) * weight)}${toHex(bg + (ag - bg) * weight)}${toHex(bb + (ab - bb) * weight)}`;
}

const THEME_BASE = {
  light: {
    surface: '#d6c39e',
    elevated: '#efe3ca',
    card: '#eadbc0',
    border: '#bba37a',
    borderStrong: '#a3895e',
    text: '#1e160e',
    muted: '#5e4c37',
  },
  dark: {
    surface: '#211e19',
    elevated: '#2a2620',
    card: '#211e19',
    border: '#3a342b',
    borderStrong: '#4a4338',
    text: '#f3efe6',
    muted: '#8a8377',
  },
} as const;

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const { route, navigate, profile, logout, t, preferences } = useMemoryKeeper();
  const [tabletCollapsed, setTabletCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const customTheme = preferences.customTheme;
  const customThemeActive = Boolean(customTheme?.enabled && customTheme.imageDataUrl);
  const customThemeStyle: React.CSSProperties | undefined = customThemeActive && customTheme.palette
    ? (() => {
        const base = THEME_BASE[preferences.theme];
        const accent = customTheme.palette!.accentMemory;
        const softAccent = customTheme.palette!.accent;
        const light = preferences.theme === 'light';
        return {
          ['--accent-ui' as string]: customTheme.palette!.accent,
          ['--accent-ui-soft' as string]: customTheme.palette!.accentSoft,
          ['--accent-memory' as string]: customTheme.palette!.accentMemory,
          ['--accent-memory-soft' as string]: customTheme.palette!.accentMemorySoft,
          ['--border-memory' as string]: customTheme.palette!.border,
          ['--mk-accent' as string]: customTheme.palette!.accentMemory,
          ['--mk-accent-soft' as string]: customTheme.palette!.accentMemorySoft,
          ['--mk-accent-ui' as string]: customTheme.palette!.accent,
          ['--mk-accent-ui-soft' as string]: customTheme.palette!.accentSoft,
          // Menu laterale, header/footer e card seguono la palette dell'immagine,
          // mantenendo il contrasto del tema chiaro/scuro di partenza.
          ['--bg-surface' as string]: mixHex(base.surface, accent, light ? 0.16 : 0.20),
          ['--bg-elevated' as string]: mixHex(base.elevated, softAccent, light ? 0.10 : 0.14),
          ['--bg-card' as string]: mixHex(base.card, accent, light ? 0.12 : 0.16),
          ['--border-glass' as string]: mixHex(base.border, accent, light ? 0.28 : 0.32),
          ['--border-glass-strong' as string]: mixHex(base.borderStrong, accent, light ? 0.32 : 0.38),
          ['--text-primary' as string]: base.text,
          ['--text-muted' as string]: mixHex(base.muted, accent, light ? 0.06 : 0.10),
        } as React.CSSProperties;
      })()
    : undefined;

  const navItems: NavItem[] = [
    {
      id: 'library',
      label: t('Libreria', 'Library'),
      icon: IconLibrary,
      targetRoute: { page: 'library' },
    },
    {
      id: 'diary',
      label: t('Diario', 'Diary'),
      icon: IconDiary,
      targetRoute: { page: 'diary' },
    },
    {
      id: 'activity',
      label: t('Esplora', 'Explore'),
      icon: IconActivity,
      targetRoute: { page: 'activity' },
    },
    {
      id: 'settings',
      label: t('Impostazioni', 'Settings'),
      icon: IconSettings,
      targetRoute: { page: 'settings' },
    },
  ];

  const isNavItemActive = (itemId: NavItem['id']): boolean => {
    if (itemId === 'library') {
      return route.page === 'library' || route.page === 'game-detail';
    }
    return route.page === itemId;
  };

  const handleNavClick = (target: AppRoute) => {
    navigate(target);
    setMobileDrawerOpen(false);
  };

  const renderNavItems = () =>
    navItems.map((item) => {
      const Icon = item.icon;
      const active = isNavItemActive(item.id);
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => handleNavClick(item.targetRoute)}
          title={item.label}
          aria-current={active ? 'page' : undefined}
          className={`flex min-h-[120px] w-24 flex-col items-center justify-center gap-3 rounded-full px-3 py-8 text-center text-sm font-medium transition ${
            active
              ? 'border border-archive-border bg-archive-elevated text-archive-text shadow-sm'
              : 'border border-transparent text-archive-muted hover:bg-archive-elevated/60 hover:text-archive-text'
          }`}
        >
          <Icon className="h-6 w-6 shrink-0" />
          <span className="leading-tight tracking-tight">
            {item.label}
          </span>
        </button>
      );
    });

  return (
    <div
      className="archive-noise min-h-screen bg-archive-bg text-archive-text flex flex-col md:flex-row"
      style={customThemeStyle}
      data-custom-theme={customThemeActive ? 'true' : 'false'}
    >
      {/* HEADER MOBILE (< md) */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-archive-border bg-archive-surface/90 backdrop-blur-md px-4 py-3 md:hidden">
        <BrandLogo onClick={() => handleNavClick({ page: 'library' })} />
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <ThemeToggle compact />
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-archive-border bg-archive-elevated text-archive-text transition hover:border-archive-border"
            aria-label={t('Apri menu di navigazione', 'Open navigation menu')}
          >
            <IconMenu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* DRAWER MOBILE */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t('Menu principale', 'Main menu')}
        >
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col justify-between border-r border-archive-border bg-archive-surface p-5 shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-archive-border pb-4">
                <BrandLogo onClick={() => handleNavClick({ page: 'library' })} />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-archive-border text-archive-muted hover:text-archive-text"
                  aria-label={t('Chiudi menu', 'Close menu')}
                >
                  <IconClose className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-6 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-archive-muted">
                {t('IL TUO SPAZIO', 'YOUR SPACE')}
              </p>

              <nav className="mt-3 flex flex-col items-center gap-2.5" aria-label={t('Menu mobile', 'Mobile menu')}>
                {renderNavItems()}
              </nav>
            </div>

            <div className="space-y-3 border-t border-archive-border pt-4">
              <div className="flex items-center justify-between rounded-xl border border-archive-border bg-archive-elevated px-3 py-2">
                <span className="text-xs text-archive-muted">
                  {t('Lingua', 'Language')}
                </span>
                <LanguageSwitcher compact />
              </div>

              <button
                type="button"
                onClick={() => handleNavClick({ page: 'profile' })}
                className="flex w-full items-center gap-3 rounded-xl border border-archive-border bg-archive-elevated p-3 text-left"
              >
                <Avatar name={profile.displayName} accent={profile.avatarAccent} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-archive-text">
                    {profile.displayName}
                  </p>
                  <p className="truncate text-[11px] text-archive-muted">
                    {profile.nickname}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={logout}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-archive-border bg-archive-elevated px-3 py-2 text-xs text-archive-muted hover:text-archive-text"
              >
                <IconLogout className="h-3.5 w-3.5" />
                <span>{t('Esci', 'Sign Out')}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* SIDEBAR SINISTRA (desktop / tablet) */}
      <aside
        aria-label={t('Barra laterale principale', 'Main sidebar')}
        className={`hidden md:sticky md:top-0 md:flex md:h-screen md:shrink-0 md:flex-col md:justify-between overflow-y-auto border-r border-archive-border bg-archive-surface transition-all duration-300 ${
          tabletCollapsed ? 'md:w-20 lg:w-64' : 'md:w-60 lg:w-64'
        }`}
      >
        <div className="p-4 lg:p-5">
          <div className="flex items-center justify-between px-1">
            <div className={tabletCollapsed ? 'hidden lg:block' : 'block'}>
              <BrandLogo onClick={() => navigate({ page: 'library' })} />
            </div>
            <div className={tabletCollapsed ? 'block lg:hidden mx-auto' : 'hidden'}>
              <BrandLogo compact onClick={() => navigate({ page: 'library' })} />
            </div>

            <button
              type="button"
              onClick={() => setTabletCollapsed((prev) => !prev)}
              className="hidden md:inline-flex lg:hidden h-7 w-7 items-center justify-center rounded-lg border border-archive-border bg-archive-elevated text-archive-muted hover:text-archive-text"
              title={
                tabletCollapsed
                  ? t('Espandi barra laterale', 'Expand sidebar')
                  : t('Comprimi barra laterale', 'Collapse sidebar')
              }
              aria-label={t(
                'Comprimi o espandi navigazione tablet',
                'Collapse or expand tablet navigation'
              )}
            >
              {tabletCollapsed ? (
                <IconArrowRight className="h-3.5 w-3.5" />
              ) : (
                <IconArrowLeft className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <p
            className={`mt-8 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-archive-muted ${
              tabletCollapsed ? 'hidden lg:block' : 'block'
            }`}
          >
            {t('IL TUO SPAZIO', 'YOUR SPACE')}
          </p>

          <nav className="mt-4 flex flex-col items-center gap-2.5" aria-label={t('Menu applicazione', 'Application menu')}>
            {renderNavItems()}
          </nav>
        </div>

        <div className="space-y-3 border-t border-archive-border p-4 lg:p-5">
          <div
            className={`flex items-center justify-between gap-2 rounded-xl border border-archive-border bg-archive-elevated px-2.5 py-2 ${
              tabletCollapsed ? 'justify-center lg:justify-between' : ''
            }`}
          >
            <span
              className={`text-[11px] font-medium text-archive-muted ${
                tabletCollapsed ? 'hidden lg:inline' : 'inline'
              }`}
            >
              {t('Lingua', 'Language')}
            </span>
            <LanguageSwitcher compact />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-archive-muted">
              {t('Tema', 'Theme')}
            </span>
            <ThemeToggle compact />
          </div>

          {/* Account */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => navigate({ page: 'profile' })}
              aria-current={route.page === 'profile' ? 'page' : undefined}
              className={`flex min-h-[120px] w-24 flex-col items-center justify-center gap-2.5 rounded-full px-3 py-8 text-center text-sm font-medium transition ${
                route.page === 'profile'
                  ? 'border border-archive-border bg-archive-elevated text-archive-text shadow-sm'
                  : 'border border-transparent text-archive-muted hover:bg-archive-elevated/60 hover:text-archive-text'
              }`}
            >
              <Avatar name={profile.displayName} accent={profile.avatarAccent} />
              <span className="leading-tight tracking-tight">
                {t('Account', 'Account')}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={logout}
            title={t('Esci dalla sessione', 'Sign out')}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-archive-border bg-archive-elevated px-2.5 py-1.5 text-[11px] text-archive-muted transition hover:text-archive-text"
          >
            <IconLogout className="h-3.5 w-3.5" />
            <span className={tabletCollapsed ? 'hidden lg:inline' : 'inline'}>
              {t('Esci', 'Sign Out')}
            </span>
          </button>
        </div>
      </aside>

      {/* CONTENUTO + FOOTER */}
      <div className="relative flex-1 min-w-0 flex flex-col">
        {customThemeActive && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url(${customTheme.imageDataUrl})`,
                filter: `blur(${customTheme.blurPx}px) saturate(0.9)`,
                transform: 'scale(1.04)',
                opacity: Math.max(0.12, Math.min(0.72, customTheme.intensity / 100)),
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  preferences.theme === 'dark'
                    ? `linear-gradient(to bottom, rgba(10,10,12,${0.35 + (100 - customTheme.intensity) * 0.002}) 0%, rgba(10,10,12,${0.62 + (100 - customTheme.intensity) * 0.002}) 100%)`
                    : `linear-gradient(to bottom, rgba(227,211,179,${0.30 + (100 - customTheme.intensity) * 0.002}) 0%, rgba(227,211,179,${0.62 + (100 - customTheme.intensity) * 0.002}) 100%)`,
              }}
            />
          </div>
        )}
        <div className="relative z-10 flex flex-1 flex-col min-w-0">
        <main className="flex-1 min-w-0">{children}</main>
        <footer className="w-full border-t border-archive-border bg-archive-surface/90 backdrop-blur-sm py-5 text-center text-sm text-archive-muted">
          {t('MemoryKeeper — Un posto per i tuoi ricordi.', 'MemoryKeeper — Un posto per i tuoi ricordi.')}
        </footer>
        </div>
      </div>
    </div>
  );
};

const Avatar: React.FC<{ name: string; accent: string }> = ({ name, accent }) => (
  <span
    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
    style={{ backgroundColor: accent || '#b08d4f' }}
  >
    {name.charAt(0).toUpperCase()}
  </span>
);
