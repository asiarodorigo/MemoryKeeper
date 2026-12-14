import React, { useState } from 'react';

interface BrandLogoProps {
  onClick?: () => void;
  compact?: boolean;
  customLogoUrl?: string;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  onClick,
  compact = false,
  customLogoUrl = '/assets/logo.png',
  subtitle,
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex items-center gap-3 text-left focus:outline-none"
      aria-label="Torna alla pagina principale di MemoryKeeper"
    >
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-archive-border bg-archive-elevated shadow-glass transition-transform duration-300 group-hover:scale-105 group-hover:border-archive-amber">
        {!imageFailed && customLogoUrl ? (
          <img
            src={customLogoUrl}
            alt="Logo MemoryKeeper"
            onError={() => setImageFailed(true)}
            className="h-6 w-6 object-contain"
          />
        ) : (
          <svg
            viewBox="0 0 32 32"
            fill="none"
            className="h-6 w-6"
            aria-hidden="true"
          >
            {/* Segnalibro / Custodia della Memoria in Oro Antico & Indaco */}
            <path
              d="M8 5.5C8 4.67157 8.67157 4 9.5 4H22.5C23.3284 4 24 4.67157 24 5.5V27.2C24 27.85 23.25 28.22 22.73 27.83L16 22.8L9.27 27.83C8.75 28.22 8 27.85 8 27.2V5.5Z"
              stroke="url(#mk-grad)"
              strokeWidth="2"
              fill="rgba(212, 163, 89, 0.08)"
            />
            <path
              d="M16 8.5L17.45 12.05L21 13.5L17.45 14.95L16 18.5L14.55 14.95L11 13.5L14.55 12.05L16 8.5Z"
              fill="#d4a359"
            />
            <defs>
              <linearGradient id="mk-grad" x1="8" y1="4" x2="24" y2="28" gradientUnits="userSpaceOnUse">
                <stop stopColor="#d4a359" />
                <stop offset="0.55" stopColor="#b8926a" />
                <stop offset="1" stopColor="#7c6af2" />
              </linearGradient>
            </defs>
          </svg>
        )}
        <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-archive-amber ring-2 ring-archive-surface" />
      </span>

      {!compact && (
        <span className="flex flex-col">
          <span className="flex items-center gap-1.5 text-base font-semibold tracking-tight text-archive-text">
            <span>Memory</span>
            <span className="font-serif italic font-normal text-archive-amber">
              Keeper
            </span>
          </span>
          {subtitle && (
            <span className="text-[11px] tracking-wide text-archive-muted">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </button>
  );
};
