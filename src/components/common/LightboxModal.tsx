import React, { useEffect } from 'react';
import { useMemoryKeeper } from '../../hooks/useMemoryKeeper';
import { ScreenshotSceneId } from '../../types/domain';
import { ScreenshotArt } from '../visuals/ScreenshotArt';
import { IconClose } from './Icons';

export interface LightboxItem {
  title: string;
  caption?: string;
  gameTitle: string;
  dateLabel: string;
  sceneId?: ScreenshotSceneId;
  customUrl?: string;
}

interface LightboxModalProps {
  item: LightboxItem | null;
  onClose: () => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({ item, onClose }) => {
  const { t } = useMemoryKeeper();

  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      className="force-dark-context fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('Screenshot a schermo intero', 'Full-screen screenshot')}: ${item.title}`}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#101016] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <p className="text-xs uppercase tracking-widest text-adaptive-primary">
              {item.gameTitle} • {t('Ricordo Visivo', 'Visual Memory')}
            </p>
            <h3 className="text-base font-semibold text-white">{item.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-archive-muted transition hover:border-white/25 hover:text-white"
            aria-label={t('Chiudi Lightbox', 'Close Lightbox')}
          >
            <IconClose className="h-5 w-5" />
          </button>
        </header>

        <figure className="relative flex-1 overflow-hidden bg-black">
          <div className="aspect-video w-full">
            <ScreenshotArt
              sceneId={item.sceneId}
              customUrl={item.customUrl}
              title={item.title}
              className="h-full w-full"
            />
          </div>
          {item.caption && (
            <figcaption className="border-t border-white/10 bg-[#13131b] px-6 py-4">
              <p className="font-serif text-base italic text-slate-200">
                “{item.caption}”
              </p>
              <p className="mt-1 text-xs text-archive-muted">
                {t('Conservato il', 'Archived on')} {item.dateLabel}
              </p>
            </figcaption>
          )}
        </figure>
      </div>
    </div>
  );
};
