import React, { useState } from 'react';
import { CoverThemeId } from '../../types/domain';

interface GameCoverArtProps {
  theme: CoverThemeId;
  title: string;
  developer?: string;
  releaseYear?: number;
  dominantColor?: string;
  secondaryColor?: string;
  customCoverUrl?: string;
  className?: string;
  variant?: 'poster' | 'hero';
}

export const GameCoverArt: React.FC<GameCoverArtProps> = ({
  theme,
  title,
  developer,
  releaseYear,
  dominantColor = '#7c6af2',
  secondaryColor = '#d4a359',
  customCoverUrl,
  className = '',
  variant = 'poster',
}) => {
  const [imgError, setImgError] = useState(false);

  if (customCoverUrl && !imgError) {
    return (
      <div className={`force-dark-context relative overflow-hidden bg-[#12121a] ${className}`}>
        <img
          src={customCoverUrl}
          alt={`Copertina di ${title}`}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
      </div>
    );
  }

  return (
    <div
      className={`force-dark-context relative select-none overflow-hidden bg-[#0e0e14] ${className}`}
      aria-label={`Artwork di ${title}`}
    >
      {theme === 'elden-ring' && (
        <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id="er-sky" cx="50%" cy="32%" r="75%">
              <stop offset="0%" stopColor="#f3c669" stopOpacity="0.65" />
              <stop offset="40%" stopColor="#735325" stopOpacity="0.85" />
              <stop offset="80%" stopColor="#1b221e" />
              <stop offset="100%" stopColor="#0a0c0b" />
            </radialGradient>
            <linearGradient id="er-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffe39f" />
              <stop offset="50%" stopColor="#d4a359" />
              <stop offset="100%" stopColor="#7a5723" />
            </linearGradient>
          </defs>
          <rect width="400" height="600" fill="url(#er-sky)" />
          {/* Albero Madre Luminoso */}
          <path
            d="M170 430 Q195 290 192 120 Q190 50 110 10 M230 430 Q205 290 208 120 Q210 50 290 10"
            stroke="url(#er-gold)"
            strokeWidth="12"
            fill="none"
            opacity="0.35"
          />
          {/* Archi Runa Maggiore */}
          <circle cx="200" cy="195" r="56" stroke="url(#er-gold)" strokeWidth="3.5" fill="none" opacity="0.9" />
          <circle cx="176" cy="212" r="52" stroke="url(#er-gold)" strokeWidth="2" fill="none" opacity="0.7" />
          <circle cx="224" cy="212" r="52" stroke="url(#er-gold)" strokeWidth="2" fill="none" opacity="0.7" />
          <path d="M120 148 Q200 185 280 148" stroke="url(#er-gold)" strokeWidth="3.5" fill="none" />
          <line x1="200" y1="120" x2="200" y2="310" stroke="url(#er-gold)" strokeWidth="3" opacity="0.85" />
          {/* Rupi e silhouette */}
          <path d="M0 470 L115 395 L180 435 L270 385 L400 455 L400 600 L0 600 Z" fill="#101311" />
          <path d="M188 420 L200 378 L212 420 Z" fill="#d4a359" opacity="0.85" />
        </svg>
      )}

      {theme === 'disco-elysium' && (
        <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <linearGradient id="de-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e353f" />
              <stop offset="45%" stopColor="#8f4326" />
              <stop offset="78%" stopColor="#d97742" />
              <stop offset="100%" stopColor="#14181f" />
            </linearGradient>
          </defs>
          <rect width="400" height="600" fill="url(#de-bg)" />
          {/* Pennellate espressioniste */}
          <polygon points="0,120 260,30 330,170 40,240" fill="#e99a5c" opacity="0.32" />
          <polygon points="120,250 400,150 380,360 150,330" fill="#274957" opacity="0.58" />
          <polygon points="30,360 290,290 250,490 0,460" fill="#f3c27e" opacity="0.22" />
          {/* Corona di pensieri / Inland Empire */}
          <circle cx="200" cy="235" r="78" stroke="#f6d8ae" strokeWidth="2.5" strokeDasharray="9 6" fill="none" opacity="0.7" />
          <circle cx="200" cy="235" r="52" stroke="#ffffff" strokeWidth="1.5" fill="rgba(18,22,28,0.45)" />
          <path d="M170 250 L200 185 L230 250 Z" fill="#f5b873" opacity="0.85" />
          <path d="M0 465 L400 415 L400 600 L0 600 Z" fill="#101318" />
        </svg>
      )}

      {theme === 'hollow-knight' && (
        <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id="hk-bg" cx="50%" cy="38%" r="72%">
              <stop offset="0%" stopColor="#6c8cff" stopOpacity="0.48" />
              <stop offset="45%" stopColor="#1d2849" />
              <stop offset="100%" stopColor="#080b14" />
            </radialGradient>
          </defs>
          <rect width="400" height="600" fill="url(#hk-bg)" />
          {/* Pioggia di Città delle Lacrime */}
          <g stroke="#9ab3ff" strokeWidth="1" opacity="0.35">
            <line x1="70" y1="40" x2="55" y2="140" />
            <line x1="150" y1="80" x2="135" y2="190" />
            <line x1="280" y1="50" x2="265" y2="160" />
            <line x1="330" y1="140" x2="315" y2="250" />
            <line x1="110" y1="260" x2="95" y2="360" />
          </g>
          {/* Vetrata Gotica e Corna del Cavaliere */}
          <circle cx="200" cy="220" r="88" stroke="#8da8ff" strokeWidth="2" fill="none" opacity="0.4" />
          <path
            d="M155 150 C140 195 162 245 200 245 C238 245 260 195 245 150 C235 182 222 206 200 206 C178 206 165 182 155 150 Z"
            fill="#eef2ff"
          />
          <circle cx="185" cy="223" r="7" fill="#090c15" />
          <circle cx="215" cy="223" r="7" fill="#090c15" />
          <path d="M0 460 Q200 410 400 460 L400 600 L0 600 Z" fill="#070910" />
        </svg>
      )}

      {theme === 'baldurs-gate-3' && (
        <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id="bg3-bg" cx="50%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#e06d53" stopOpacity="0.6" />
              <stop offset="48%" stopColor="#631d1b" />
              <stop offset="100%" stopColor="#10090c" />
            </radialGradient>
          </defs>
          <rect width="400" height="600" fill="url(#bg3-bg)" />
          {/* D20 Geometria Sacra */}
          <polygon
            points="200,115 278,160 278,250 200,295 122,250 122,160"
            stroke="#f3c77e"
            strokeWidth="3"
            fill="rgba(25, 10, 12, 0.55)"
          />
          <polygon
            points="200,115 278,250 122,250"
            stroke="#f3c77e"
            strokeWidth="1.75"
            fill="none"
            opacity="0.75"
          />
          <polygon
            points="122,160 278,160 200,295"
            stroke="#f3c77e"
            strokeWidth="1.5"
            fill="none"
            opacity="0.45"
          />
          <text
            x="200"
            y="222"
            textAnchor="middle"
            fill="#ffe2a8"
            fontSize="28"
            fontFamily="Georgia, serif"
            fontWeight="bold"
          >
            20
          </text>
          <path d="M0 460 L140 415 L260 435 L400 395 L400 600 L0 600 Z" fill="#0d0709" />
        </svg>
      )}

      {theme === 'cyberpunk-2077' && (
        <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <linearGradient id="cp-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f2cb1d" stopOpacity="0.82" />
              <stop offset="42%" stopColor="#202536" />
              <stop offset="80%" stopColor="#09131c" />
              <stop offset="100%" stopColor="#06080e" />
            </linearGradient>
          </defs>
          <rect width="400" height="600" fill="url(#cp-bg)" />
          {/* Griglia e circuiti Night City */}
          <g stroke="#00f0ff" strokeWidth="1.75" opacity="0.65">
            <path d="M40 180 L140 180 L170 210 L170 310" fill="none" />
            <path d="M360 140 L260 140 L225 175 L225 290" fill="none" />
            <rect x="155" y="160" width="90" height="90" stroke="#ff2a6d" strokeWidth="2.5" fill="rgba(10,14,22,0.7)" />
          </g>
          {/* Piramide di Dogtown */}
          <polygon points="200,150 285,310 115,310" fill="rgba(0, 240, 255, 0.16)" stroke="#00f0ff" strokeWidth="2" />
          <path d="M0 440 L400 400 L400 600 L0 600 Z" fill="#080a10" />
        </svg>
      )}

      {theme === 'zelda-totk' && (
        <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id="zt-bg" cx="50%" cy="32%" r="75%">
              <stop offset="0%" stopColor="#3ee0cf" stopOpacity="0.55" />
              <stop offset="45%" stopColor="#164247" />
              <stop offset="100%" stopColor="#081317" />
            </radialGradient>
          </defs>
          <rect width="400" height="600" fill="url(#zt-bg)" />
          {/* Ouroboros Zonau & Triforza */}
          <circle cx="200" cy="210" r="76" stroke="#4ff0df" strokeWidth="3" strokeDasharray="18 8" fill="none" opacity="0.85" />
          <circle cx="200" cy="210" r="56" stroke="#f0c869" strokeWidth="2" fill="none" opacity="0.75" />
          <polygon points="200,162 224,204 176,204" fill="#f0c869" opacity="0.9" />
          <polygon points="176,204 200,246 152,246" fill="#f0c869" opacity="0.75" />
          <polygon points="224,204 248,246 200,246" fill="#f0c869" opacity="0.75" />
          {/* Isole celesti */}
          <polygon points="85,120 135,120 118,142 98,138" fill="#d4a359" opacity="0.7" />
          <polygon points="275,140 330,140 310,165 290,158" fill="#d4a359" opacity="0.7" />
          <path d="M0 455 Q200 400 400 455 L400 600 L0 600 Z" fill="#071013" />
        </svg>
      )}

      {theme === 'hades' && (
        <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id="hd-bg" cx="50%" cy="38%" r="72%">
              <stop offset="0%" stopColor="#ff7b3b" stopOpacity="0.7" />
              <stop offset="45%" stopColor="#8c1c24" />
              <stop offset="100%" stopColor="#120709" />
            </radialGradient>
          </defs>
          <rect width="400" height="600" fill="url(#hd-bg)" />
          {/* Corona d'alloro infuocata */}
          <circle cx="200" cy="215" r="72" stroke="#ffb75e" strokeWidth="3" strokeDasharray="12 6" fill="none" />
          <polygon points="200,135 235,215 200,295 165,215" fill="#ffb75e" opacity="0.88" />
          <polygon points="200,160 220,215 200,270 180,215" fill="#8c1c24" />
          <path d="M0 460 L150 420 L270 440 L400 405 L400 600 L0 600 Z" fill="#100608" />
        </svg>
      )}

      {theme === 'custom-archive' && (
        <svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id={`cust-${title.length}`} cx="50%" cy="30%" r="75%">
              <stop offset="0%" stopColor={dominantColor} stopOpacity="0.65" />
              <stop offset="55%" stopColor={secondaryColor} stopOpacity="0.35" />
              <stop offset="100%" stopColor="#0b0b10" />
            </radialGradient>
          </defs>
          <rect width="400" height="600" fill={`url(#cust-${title.length})`} />
          <circle cx="200" cy="215" r="74" stroke={secondaryColor} strokeWidth="2" fill="none" opacity="0.65" />
          <circle cx="200" cy="215" r="46" stroke="#ffffff" strokeWidth="1.2" fill="none" opacity="0.3" />
          <polygon points="200,160 242,215 200,270 158,215" stroke={dominantColor} strokeWidth="2.5" fill="rgba(255,255,255,0.06)" />
          <path d="M0 465 L400 425 L400 600 L0 600 Z" fill="#09090d" />
        </svg>
      )}

      {/* Vignettatura e Tipografia Editoriale sul Poster */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07070a] via-[#07070a]/30 to-transparent" />

      {variant === 'poster' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-end p-4">
          {developer && (
            <span
              className="text-[10px] font-medium uppercase tracking-[0.18em]"
              style={{ color: dominantColor }}
            >
              {developer} {releaseYear ? `• ${releaseYear}` : ''}
            </span>
          )}
          <h4 className="mt-0.5 line-clamp-2 font-serif text-lg font-medium leading-snug text-white drop-shadow">
            {title}
          </h4>
        </div>
      )}
    </div>
  );
};
