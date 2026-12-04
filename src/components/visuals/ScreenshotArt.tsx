import React, { useState } from 'react';
import { ScreenshotSceneId } from '../../types/domain';

interface ScreenshotArtProps {
  sceneId?: ScreenshotSceneId;
  customUrl?: string;
  title: string;
  className?: string;
}

export const ScreenshotArt: React.FC<ScreenshotArtProps> = ({
  sceneId = 'elden-siofra',
  customUrl,
  title,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (customUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#0a0a0f] ${className}`}>
        <img
          src={customUrl}
          alt={title}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#0c0d14] ${className}`}>
      {sceneId === 'elden-siofra' && (
        <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <linearGradient id="sc-siofra" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d1b35" />
              <stop offset="55%" stopColor="#1e3f5a" />
              <stop offset="100%" stopColor="#090d14" />
            </linearGradient>
          </defs>
          <rect width="800" height="450" fill="url(#sc-siofra)" />
          {/* Cielo stellato sotterraneo */}
          <g fill="#a9d6ff" opacity="0.85">
            <circle cx="120" cy="80" r="2" />
            <circle cx="220" cy="50" r="1.5" />
            <circle cx="340" cy="95" r="2.5" />
            <circle cx="480" cy="60" r="2" />
            <circle cx="620" cy="85" r="1.8" />
            <circle cx="710" cy="55" r="2.2" />
            <circle cx="410" cy="40" r="3" fill="#ffe49e" />
          </g>
          {/* Acquedotto di Siofra */}
          <path d="M80 310 L720 260 L720 350 L80 350 Z" fill="#182738" />
          <g fill="#0c131d">
            <rect x="130" y="285" width="36" height="65" rx="18" />
            <rect x="220" y="280" width="36" height="70" rx="18" />
            <rect x="310" y="275" width="36" height="75" rx="18" />
            <rect x="400" y="270" width="36" height="80" rx="18" />
            <rect x="490" y="265" width="36" height="85" rx="18" />
            <rect x="580" y="260" width="36" height="90" rx="18" />
          </g>
          <path d="M0 350 L800 330 L800 450 L0 450 Z" fill="#070a0f" />
        </svg>
      )}

      {sceneId === 'elden-haligtree' && (
        <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id="sc-halig" cx="65%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#ffe596" />
              <stop offset="38%" stopColor="#b88435" />
              <stop offset="85%" stopColor="#1e1912" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#sc-halig)" />
          {/* Rami e contrafforti gotici di Elphael */}
          <path d="M0 390 Q240 240 520 140 Q670 95 800 80 L800 450 L0 450 Z" fill="#1b1610" opacity="0.88" />
          <circle cx="515" cy="145" r="74" stroke="#ffe596" strokeWidth="2.5" fill="none" opacity="0.6" />
          <path d="M160 450 L210 220 L260 450 Z" fill="#2a2217" />
          <path d="M310 450 L360 190 L410 450 Z" fill="#231c13" />
        </svg>
      )}

      {sceneId === 'hollow-city-of-tears' && (
        <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <linearGradient id="sc-hk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#152342" />
              <stop offset="60%" stopColor="#274478" />
              <stop offset="100%" stopColor="#090e1a" />
            </linearGradient>
          </defs>
          <rect width="800" height="450" fill="url(#sc-hk)" />
          {/* Grande Vetrata con pioggia */}
          <circle cx="400" cy="210" r="150" stroke="#7aa2ff" strokeWidth="4" fill="rgba(16, 28, 54, 0.5)" />
          <line x1="400" y1="60" x2="400" y2="380" stroke="#7aa2ff" strokeWidth="3" />
          <line x1="250" y1="210" x2="550" y2="210" stroke="#7aa2ff" strokeWidth="3" />
          {/* Panchina */}
          <rect x="330" y="340" width="140" height="10" fill="#0d1322" />
          <path d="M0 365 L800 365 L800 450 L0 450 Z" fill="#060911" />
        </svg>
      )}

      {sceneId === 'bg3-shadowlands' && (
        <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id="sc-bg3" cx="50%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#d8b4fe" />
              <stop offset="40%" stopColor="#581c87" />
              <stop offset="100%" stopColor="#09050f" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#sc-bg3)" />
          <circle cx="400" cy="175" r="68" fill="#f3e8ff" opacity="0.85" />
          <path d="M0 370 L280 280 L400 325 L540 275 L800 365 L800 450 L0 450 Z" fill="#0c0714" />
        </svg>
      )}

      {sceneId === 'disco-martinaise' && (
        <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <linearGradient id="sc-disco" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#264653" />
              <stop offset="50%" stopColor="#e76f51" />
              <stop offset="100%" stopColor="#141a1f" />
            </linearGradient>
          </defs>
          <rect width="800" height="450" fill="url(#sc-disco)" />
          <polygon points="0,310 360,230 800,320 800,450 0,450" fill="#13191e" />
          <circle cx="580" cy="170" r="45" fill="#f4a261" opacity="0.85" />
        </svg>
      )}

      {sceneId === 'cyberpunk-dogtown' && (
        <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <linearGradient id="sc-cp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#07131f" />
              <stop offset="60%" stopColor="#122b3d" />
              <stop offset="100%" stopColor="#07090e" />
            </linearGradient>
          </defs>
          <rect width="800" height="450" fill="url(#sc-cp)" />
          {/* Piramide Luxor / Heavy Hearts */}
          <polygon
            points="400,90 610,360 190,360"
            fill="rgba(0, 240, 255, 0.15)"
            stroke="#00f0ff"
            strokeWidth="3"
          />
          <line x1="400" y1="0" x2="400" y2="90" stroke="#00f0ff" strokeWidth="4" opacity="0.8" />
          <path d="M0 360 L800 360 L800 450 L0 450 Z" fill="#06070b" />
        </svg>
      )}

      {(sceneId === 'hades-asphodel' || sceneId === 'zelda-sky-islands' || sceneId === 'custom-url') && (
        <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id="sc-gen" cx="50%" cy="35%" r="75%">
              <stop
                offset="0%"
                stopColor={sceneId === 'zelda-sky-islands' ? '#56cfe1' : '#f4a261'}
              />
              <stop
                offset="50%"
                stopColor={sceneId === 'zelda-sky-islands' ? '#1b4965' : '#6a1b29'}
              />
              <stop offset="100%" stopColor="#0a0c12" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#sc-gen)" />
          <circle cx="400" cy="180" r="70" fill="rgba(255,255,255,0.22)" />
          <path d="M0 350 Q400 290 800 350 L800 450 L0 450 Z" fill="#090a0f" />
        </svg>
      )}
    </div>
  );
};
