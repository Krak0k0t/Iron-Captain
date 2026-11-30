import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Globe, Settings, Volume2, VolumeX } from 'lucide-react';
import type { UiStrings } from '../game/i18n';
import type { LanguageCode } from '../game/types';
import { SUPPORTED_LANGUAGES } from '../game/i18n';
import { IronCaptainEmblem } from './SvgIcons';
import { soundEngine } from '../audio/soundEngine';

interface TitleScreenProps {
  ui: UiStrings;
  language: LanguageCode;
  hasProgress: boolean;
  muted: boolean;
  isMobile?: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onToggleMute: () => void;
}

interface RustFlakeSpec {
  id: number;
  leftPct: number;
  topPct: number;
  dx: number;
  dy: number;
  size: number;
  delayMs: number;
  color: string;
}

const RUST_FLAKES: RustFlakeSpec[] = [
  { id: 0, leftPct: 8, topPct: 35, dx: -16, dy: -6, size: 5, delayMs: 20, color: '#ef4444' },
  { id: 1, leftPct: 18, topPct: 55, dx: -9, dy: 4, size: 4, delayMs: 55, color: '#b45309' },
  { id: 2, leftPct: 27, topPct: 25, dx: -4, dy: -8, size: 6, delayMs: 10, color: '#9a3412' },
  { id: 3, leftPct: 36, topPct: 60, dx: 5, dy: 2, size: 4, delayMs: 75, color: '#dc2626' },
  { id: 4, leftPct: 45, topPct: 30, dx: -2, dy: -7, size: 5, delayMs: 40, color: '#7c2d12' },
  { id: 5, leftPct: 54, topPct: 52, dx: 9, dy: 3, size: 6, delayMs: 25, color: '#ea580c' },
  { id: 6, leftPct: 63, topPct: 28, dx: 12, dy: -5, size: 4, delayMs: 65, color: '#9a3412' },
  { id: 7, leftPct: 72, topPct: 58, dx: 14, dy: 4, size: 5, delayMs: 35, color: '#b91c1c' },
  { id: 8, leftPct: 82, topPct: 34, dx: 18, dy: -6, size: 4, delayMs: 50, color: '#78350f' },
  { id: 9, leftPct: 91, topPct: 48, dx: 20, dy: 2, size: 5, delayMs: 15, color: '#dc2626' },
  { id: 10, leftPct: 22, topPct: 44, dx: -11, dy: 6, size: 3, delayMs: 90, color: '#7c2d12' },
  { id: 11, leftPct: 49, topPct: 40, dx: 3, dy: 8, size: 3, delayMs: 80, color: '#b45309' },
  { id: 12, leftPct: 77, topPct: 42, dx: 15, dy: 5, size: 3, delayMs: 70, color: '#991b1b' },
];

const TowerCraneFigure: React.FC<{
  slewDir: 1 | -1;
  sharpTurn: boolean;
  departing: boolean;
  owlEyesFlash: boolean;
  beakClicking: boolean;
  className?: string;
}> = ({ slewDir, sharpTurn, departing, owlEyesFlash, beakClicking, className = '' }) => (
  <svg
    viewBox="0 0 120 116"
    className={`overflow-visible drop-shadow-[0_10px_22px_rgba(0,0,0,0.88)] ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="crane-steel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#94a3b8" />
        <stop offset="55%" stopColor="#475569" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>
      <linearGradient id="crane-orange" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffa25b" />
        <stop offset="50%" stopColor="#ff6b1a" />
        <stop offset="100%" stopColor="#b44009" />
      </linearGradient>
      <radialGradient id="owl-eye-flare" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fef08a" stopOpacity="1" />
        <stop offset="45%" stopColor="#ff4500" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Subtle Ground Shadow / Rail Line */}
    <line
      x1="10"
      y1="110"
      x2="86"
      y2="110"
      stroke="#ff8c38"
      strokeOpacity="0.45"
      strokeWidth="2"
      strokeLinecap="round"
    />

    {/* Rolling Bogie Chassis & Rail Wheels */}
    <rect
      x="22"
      y="96"
      width="50"
      height="7"
      rx="2"
      fill="url(#crane-steel)"
      stroke="#0b0d10"
      strokeWidth="1.5"
    />
    <rect x="33" y="90" width="28" height="6" rx="1" fill="#334155" stroke="#0b0d10" strokeWidth="1.2" />

    {/* Left Wheel */}
    <g style={{ transformOrigin: '29px 104.5px' }} className={departing ? 'animate-spin' : ''}>
      <circle cx="29" cy="104.5" r="5" fill="#1e293b" stroke="#ff8c38" strokeWidth="1.8" />
      <line x1="29" y1="100.5" x2="29" y2="108.5" stroke="#cbd5e1" strokeWidth="1.2" />
      <line x1="25" y1="104.5" x2="33" y2="104.5" stroke="#cbd5e1" strokeWidth="1.2" />
    </g>

    {/* Right Wheel */}
    <g style={{ transformOrigin: '65px 104.5px' }} className={departing ? 'animate-spin' : ''}>
      <circle cx="65" cy="104.5" r="5" fill="#1e293b" stroke="#ff8c38" strokeWidth="1.8" />
      <line x1="65" y1="100.5" x2="65" y2="108.5" stroke="#cbd5e1" strokeWidth="1.2" />
      <line x1="61" y1="104.5" x2="69" y2="104.5" stroke="#cbd5e1" strokeWidth="1.2" />
    </g>

    {/* Vertical Lattice Tower Mast */}
    <line x1="42" y1="36" x2="40" y2="90" stroke="url(#crane-orange)" strokeWidth="2.6" />
    <line x1="52" y1="36" x2="54" y2="90" stroke="url(#crane-orange)" strokeWidth="2.6" />
    <path
      d="M42 42 L52 52 M52 42 L42 52 M41.5 54 L52.5 64 M52.5 54 L41.5 64 M41 66 L53 76 M53 66 L41 76 M40.5 78 L53.5 88 M53.5 78 L40.5 88"
      stroke="#ff9c59"
      strokeWidth="1.4"
      strokeLinecap="round"
    />

    {/* Slewing Ring Collar */}
    <rect x="39" y="34" width="16" height="4" rx="1" fill="#64748b" stroke="#0b0d10" strokeWidth="1" />

    {/* Slewing Upper Turret, Counterweight, Jib, Hook & Perched Harbor Owl */}
    <g
      style={{
        transformOrigin: '47px 34px',
        transform: `scaleX(${slewDir})`,
        transition: sharpTurn
          ? 'transform 190ms cubic-bezier(0.22, 1.32, 0.36, 1)'
          : 'transform 1050ms cubic-bezier(0.45, 0.05, 0.55, 0.95)',
      }}
    >
      {/* A-Frame Apex & Guy Cables */}
      <polygon
        points="42,27 47,12 52,27"
        fill="none"
        stroke="url(#crane-orange)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="47" cy="11" r="2.2" fill="#a3e635" />
      <line x1="47" y1="12" x2="106" y2="25" stroke="#94a3b8" strokeWidth="1.2" />
      <line x1="47" y1="12" x2="16" y2="25" stroke="#94a3b8" strokeWidth="1.2" />

      {/* Counterweight Arm & Ballast Blocks */}
      <rect x="14" y="25" width="28" height="4.5" fill="url(#crane-steel)" stroke="#0b0d10" strokeWidth="1" />
      <rect x="11" y="27" width="11" height="8" rx="1" fill="#334155" stroke="#ff6b1a" strokeWidth="1.2" />

      {/* Operator Cab */}
      <rect x="41" y="26" width="13" height="8.5" rx="1.5" fill="#1e293b" stroke="#ff8c38" strokeWidth="1.4" />
      <rect x="48" y="28" width="4.5" height="4" rx="0.5" fill="#38bdf8" />

      {/* Main Lattice Jib / Boom */}
      <line x1="52" y1="24" x2="112" y2="24" stroke="url(#crane-orange)" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="52" y1="29.5" x2="108" y2="29.5" stroke="url(#crane-orange)" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M54 24 L62 29.5 L70 24 L78 29.5 L86 24 L94 29.5 L102 24 L108 29.5"
        fill="none"
        stroke="#ff9c59"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Trolley, Hoist Cable & Hook */}
      <rect x="85" y="29" width="9" height="4" rx="1" fill="#e2e8f0" stroke="#0b0d10" strokeWidth="1" />
      <line x1="89.5" y1="33" x2="89.5" y2="57" stroke="#e2e8f0" strokeWidth="1.4" />
      <rect x="86.5" y="55" width="6" height="4.5" rx="1" fill="#ff8c38" stroke="#0b0d10" strokeWidth="1" />
      <path
        d="M89.5 59.5 V64 C89.5 67 93 68 94.5 65.5 C95.5 64 94 62.5 92.5 63"
        fill="none"
        stroke="#a3e635"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Perched Harbor Owl sitting watch over the jib/counterweight collar */}
      <g transform="translate(56, 12)">
        {/* Talons gripping the upper jib chord */}
        <path d="M4.5 11.5 L3.8 13 M6 11.5 L6 13 M10 11.5 L9.5 13 M11.5 11.5 L12 13" stroke="#f59e0b" strokeWidth="1" strokeLinecap="round" />
        {/* Feathered Body & Folded Wing */}
        <ellipse cx="8" cy="7.5" rx="5.2" ry="4.8" fill="#2c2420" stroke="#0b0d10" strokeWidth="0.9" />
        <path d="M4 5.5 Q2 8.5 5 11 Q8.5 10.5 9.2 6.8 Z" fill="#443831" stroke="#1c1917" strokeWidth="0.7" />
        {/* Breast feather markings */}
        <path d="M6.8 6.8 L8.2 7.4 M8.8 7.6 L10.2 8.2 M7.2 8.8 L9 9.4" stroke="#9ca3af" strokeWidth="0.7" strokeLinecap="round" opacity="0.65" />
        {/* Owl Head & Ear Tufts */}
        <circle cx="8.2" cy="3.1" r="4.1" fill="#3a2f2a" stroke="#0b0d10" strokeWidth="0.9" />
        <polygon points="4.8,0.8 4,-1.8 6.4,0.4" fill="#2c2420" stroke="#0b0d10" strokeWidth="0.6" />
        <polygon points="10.2,0.4 12.6,-1.8 11.6,0.8" fill="#2c2420" stroke="#0b0d10" strokeWidth="0.6" />
        {/* Facial Disc */}
        <ellipse cx="6.7" cy="3.2" rx="1.75" ry="1.85" fill="#574840" />
        <ellipse cx="10.0" cy="3.2" rx="1.75" ry="1.85" fill="#574840" />
        {/* Flashing Owl Eye Halos */}
        {owlEyesFlash && (
          <>
            <circle cx="6.7" cy="3.2" r="4.6" fill="url(#owl-eye-flare)" />
            <circle cx="10.0" cy="3.2" r="4.6" fill="url(#owl-eye-flare)" />
          </>
        )}
        {/* Eyeballs & Pupils */}
        <circle
          cx="6.7"
          cy="3.2"
          r={owlEyesFlash ? 1.45 : 1.2}
          fill={owlEyesFlash ? '#fef08a' : '#d97706'}
        />
        <circle
          cx="10.0"
          cy="3.2"
          r={owlEyesFlash ? 1.45 : 1.2}
          fill={owlEyesFlash ? '#fef08a' : '#d97706'}
        />
        <circle cx="6.7" cy="3.2" r={owlEyesFlash ? 0.52 : 0.62} fill="#111827" />
        <circle cx="10.0" cy="3.2" r={owlEyesFlash ? 0.52 : 0.62} fill="#111827" />
        {/* Articulated Hooked Beak (snaps apart subtly during irritated beak click) */}
        <polygon
          points="7.8,3.6 9.1,3.6 8.45,5.0"
          fill="#f59e0b"
          style={{
            transform: beakClicking ? 'translateY(-0.6px) rotate(-8deg)' : 'translateY(0)',
            transformOrigin: '8.45px 3.6px',
            transition: 'transform 80ms ease',
          }}
        />
        <polygon
          points="7.95,4.6 8.95,4.6 8.45,5.35"
          fill="#b45309"
          style={{
            transform: beakClicking ? 'translateY(0.8px) rotate(12deg)' : 'translateY(0)',
            transformOrigin: '8.45px 4.6px',
            transition: 'transform 80ms ease',
          }}
        />
      </g>
    </g>
  </svg>
);

export const TitleScreen: React.FC<TitleScreenProps> = ({
  ui,
  language,
  hasProgress,
  muted,
  isMobile = false,
  onStartNew,
  onContinue,
  onOpenSettings,
  onChangeLanguage,
  onToggleMute,
}) => {
  const [langOpen, setLangOpen] = useState(false);
  const [topTip, setTopTip] = useState<string | null>(null);
  const [slewDir, setSlewDir] = useState<1 | -1>(1);
  const [sharpTurn, setSharpTurn] = useState(false);
  const [hoverCount, setHoverCount] = useState(0);
  const [hasWarned, setHasWarned] = useState(false);
  const [owlEyesFlash, setOwlEyesFlash] = useState(false);
  const [beakClicking, setBeakClicking] = useState(false);
  const [subFlicker, setSubFlicker] = useState(false);
  const [craneDeparting, setCraneDeparting] = useState(false);

  const departTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const beakTimerRef = useRef<number | null>(null);
  const sharpTurnTimerRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const isRu = language === 'ru' || language === 'uk';

  // Idle crane slew every 2.4 - 3.5 seconds when not departing
  useEffect(() => {
    if (craneDeparting) return;
    let cancelled = false;
    let timerId = 0;
    const scheduleNextSlew = () => {
      const delayMs = 2400 + Math.round(Math.random() * 1100);
      timerId = window.setTimeout(() => {
        if (cancelled) return;
        setSharpTurn(false);
        setSlewDir((prev) => (prev === 1 ? -1 : 1));
        scheduleNextSlew();
      }, delayMs);
    };
    scheduleNextSlew();
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [craneDeparting]);

  useEffect(() => {
    return () => {
      if (departTimerRef.current !== null) window.clearTimeout(departTimerRef.current);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (beakTimerRef.current !== null) window.clearTimeout(beakTimerRef.current);
      if (sharpTurnTimerRef.current !== null) window.clearTimeout(sharpTurnTimerRef.current);
    };
  }, []);

  const triggerOwlEyeFlash = useCallback((durationMs = 1100) => {
    setOwlEyesFlash(true);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setOwlEyesFlash(false);
      flashTimerRef.current = null;
    }, durationMs);
  }, []);

  const triggerBeakClick = useCallback((softFirst = false) => {
    soundEngine.playOwlBeakClick(softFirst);
    setBeakClicking(true);
    if (beakTimerRef.current !== null) window.clearTimeout(beakTimerRef.current);
    beakTimerRef.current = window.setTimeout(() => {
      setBeakClicking(false);
      beakTimerRef.current = null;
    }, 220);
  }, []);

  const handleCraneApproachOrHover = useCallback(() => {
    if (craneDeparting) return;
    setHoverCount((prev) => {
      const next = prev + 1;
      if (next === 1) {
        // First hover: Owl flashes eyes, "Danger!" -> "You Were Warned...", click unlocked!
        setHasWarned(true);
        triggerOwlEyeFlash(1250);
        triggerBeakClick(true);
      } else {
        // 2nd+ hover: Crane whips around sharply, horn blasts, sub-label flickers, owl clicks beak
        setHasWarned(true);
        setSubFlicker(true);
        setSharpTurn(true);
        setSlewDir((d) => (d === 1 ? -1 : 1));
        if (sharpTurnTimerRef.current !== null) window.clearTimeout(sharpTurnTimerRef.current);
        sharpTurnTimerRef.current = window.setTimeout(() => {
          setSharpTurn(false);
          sharpTurnTimerRef.current = null;
        }, 320);
        triggerOwlEyeFlash(950);
        soundEngine.playCraneWarningHorn();
        triggerBeakClick(false);
      }
      return next;
    });
  }, [craneDeparting, triggerBeakClick, triggerOwlEyeFlash]);

  const triggerCraneStart = useCallback(() => {
    if (craneDeparting) return;
    // Enforce "only after the first warning hover does click launch the game"
    if (!hasWarned) {
      handleCraneApproachOrHover();
      return;
    }
    setLangOpen(false);
    setTopTip(null);
    setSubFlicker(false);
    setCraneDeparting(true);
    triggerOwlEyeFlash(1500);
    soundEngine.playStartHorn();
    departTimerRef.current = window.setTimeout(() => {
      departTimerRef.current = null;
      if (hasProgress) onContinue();
      else onStartNew();
    }, 3000);
  }, [craneDeparting, handleCraneApproachOrHover, hasProgress, hasWarned, onContinue, onStartNew, triggerOwlEyeFlash]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && langOpen) {
        setLangOpen(false);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'SELECT' || activeTag === 'INPUT' || activeTag === 'BUTTON') return;
        e.preventDefault();
        triggerCraneStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [langOpen, triggerCraneStart]);

  const startTooltip = hasProgress ? ui.continueGame : ui.startGame;
  const soundTooltip = isRu
    ? muted
      ? 'Звук: выкл'
      : 'Звук: вкл'
    : muted
      ? 'Sound: Off'
      : 'Sound: On';

  return (
    <div
      className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden"
      onClick={() => {
        if (langOpen) setLangOpen(false);
      }}
    >
      {/* Centered Monumental Serif Game Title with zero overlapping elements or subtitles */}
      <div className="fixed inset-0 pointer-events-none flex items-center justify-center px-4">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-5 max-w-[92vw] text-center">
          <IronCaptainEmblem
            className={`shrink-0 drop-shadow-[0_8px_24px_rgba(0,0,0,0.92)] ${
              isMobile ? 'w-10 h-10 min-[520px]:w-12 min-[520px]:h-12' : 'w-14 h-14 md:w-20 md:h-20'
            }`}
          />
          <h1
            data-testid="title-heading"
            className={`font-serif-title font-black tracking-[0.06em] text-[#f8f5ef] leading-[0.98] text-balance [text-shadow:0_4px_22px_rgba(0,0,0,0.96),0_2px_0_rgba(255,107,26,0.45)] ${
              isMobile
                ? 'text-4xl min-[420px]:text-5xl'
                : 'text-6xl md:text-7xl lg:text-8xl'
            }`}
          >
            {ui.gameTitle}
          </h1>
        </div>
      </div>

      {/* Top-Right Icon-Only Controls: Language, Sound (Mute), Settings */}
      <div
        className={`fixed z-30 flex flex-col items-end gap-1.5 pointer-events-auto ${
          isMobile ? 'top-2.5 right-3' : 'top-5 right-6 md:top-7 md:right-8'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`flex items-center ${isMobile ? 'gap-1' : 'gap-1.5'}`}>
          {/* 1. Language Selector */}
          <button
            type="button"
            data-testid="title-lang-btn"
            title={ui.language}
            aria-label={ui.language}
            aria-expanded={langOpen}
            onMouseEnter={() => setTopTip(ui.language)}
            onMouseLeave={() => setTopTip(null)}
            onFocus={() => setTopTip(ui.language)}
            onBlur={() => setTopTip(null)}
            onClick={() => {
              soundEngine.playUiClick(true);
              setLangOpen((v) => !v);
            }}
            className={`iron-btn rounded-xs flex items-center justify-center shrink-0 ${
              isMobile ? 'w-8 h-8' : 'w-9 h-9'
            } ${langOpen ? 'border-[#ff6b1a]' : ''}`}
          >
            <Globe className="w-4 h-4 text-[#e2e8f0]" />
          </button>

          {/* 2. Sound Mute/Unmute (NOT Music Player) */}
          <button
            type="button"
            data-testid="title-sound-btn"
            title={soundTooltip}
            aria-label={soundTooltip}
            onMouseEnter={() => setTopTip(soundTooltip)}
            onMouseLeave={() => setTopTip(null)}
            onFocus={() => setTopTip(soundTooltip)}
            onBlur={() => setTopTip(null)}
            onClick={() => {
              soundEngine.playUiClick(true);
              onToggleMute();
            }}
            className={`iron-btn rounded-xs flex items-center justify-center shrink-0 ${
              isMobile ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#ef4444]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#a3e635]" />
            )}
          </button>

          {/* 3. Settings */}
          <button
            type="button"
            data-testid="title-settings-btn"
            title={ui.settings}
            aria-label={ui.settings}
            onMouseEnter={() => setTopTip(ui.settings)}
            onMouseLeave={() => setTopTip(null)}
            onFocus={() => setTopTip(ui.settings)}
            onBlur={() => setTopTip(null)}
            onClick={() => {
              soundEngine.playUiClick();
              setLangOpen(false);
              onOpenSettings();
            }}
            className={`iron-btn rounded-xs flex items-center justify-center shrink-0 ${
              isMobile ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          >
            <Settings className="w-4 h-4 text-[#e2e8f0]" />
          </button>
        </div>

        {/* Floating Tooltip for Top-Right Buttons */}
        {topTip && !langOpen && (
          <div
            role="status"
            className="px-2 py-0.5 rounded-xs bg-[#0e1218]/95 border border-[#3c4553] text-[10.5px] font-display font-bold tracking-wider uppercase text-[#f1f5f9] shadow-lg pointer-events-none"
          >
            {topTip}
          </div>
        )}

        {/* Right-Aligned Dense 3-Column Language Popover */}
        {langOpen && (
          <div
            data-testid="title-lang-popover"
            className={`iron-panel rounded-sm grid gap-1 shadow-2xl p-1.5 ${
              isMobile ? 'w-[260px] grid-cols-3' : 'w-[330px] grid-cols-3'
            }`}
          >
            {SUPPORTED_LANGUAGES.map((l) => {
              const active = language === l.code;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick(true);
                    onChangeLanguage(l.code);
                    setLangOpen(false);
                  }}
                  className={`rounded-xs truncate transition-colors px-1.5 py-0.5 text-[10.5px] ${
                    active
                      ? 'gold-btn font-bold text-[#ff8c38]'
                      : 'iron-btn text-[#cbd5e1]'
                  }`}
                >
                  {l.nativeName}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive Tower Crane Figure + Perched Owl + Danger Sign Sequence */}
      <div
        className={`fixed pointer-events-auto flex flex-col items-start ${
          isMobile
            ? 'bottom-3 left-5 min-[520px]:bottom-3 min-[520px]:left-7'
            : 'bottom-8 left-12 md:bottom-11 md:left-16'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Overhead Stencil Sign: dimly glowing "Danger!" -> "You Were Warned..." on 1st hover -> Crimson flash & rust shatter on click */}
        <div className="relative mb-0.5 pl-1 pointer-events-none select-none">
          {!craneDeparting && (
            <span
              aria-hidden="true"
              className={`absolute -inset-x-2 -inset-y-1 rounded-full blur-md pointer-events-none transition-opacity duration-300 ${
                hasWarned
                  ? 'bg-[#f97316]/30 opacity-85'
                  : 'bg-[#ef4444]/26 animate-danger-dim'
              }`}
            />
          )}
          <div
            data-testid="crane-danger-sign"
            className={`relative font-display font-extrabold uppercase tracking-[0.14em] ${
              isMobile ? 'text-[11px]' : 'text-[13px] md:text-[14px]'
            } ${
              craneDeparting
                ? 'animate-danger-shatter'
                : subFlicker
                  ? 'text-[#ff453a] animate-interface-warn'
                  : hasWarned
                    ? 'text-[#f97316] [text-shadow:0_0_12px_rgba(249,115,22,0.72),0_2px_4px_rgba(0,0,0,0.95)]'
                    : 'text-[#f87171] animate-danger-dim'
            }`}
          >
            {craneDeparting ? 'Danger!' : hasWarned ? 'You Were Warned...' : 'Danger!'}
          </div>

          {/* Rust flakes & crimson sparks bursting off the shattered sign upon click */}
          {craneDeparting && (
            <div className="absolute inset-0 overflow-visible pointer-events-none" aria-hidden="true">
              {RUST_FLAKES.map((f) => (
                <span
                  key={f.id}
                  className="absolute block rounded-[1px] animate-rust-flake"
                  style={
                    {
                      left: `${f.leftPct}%`,
                      top: `${f.topPct}%`,
                      width: `${f.size}px`,
                      height: `${Math.max(2, f.size - 1)}px`,
                      backgroundColor: f.color,
                      boxShadow: '0 0 6px rgba(239, 68, 68, 0.75)',
                      animationDelay: `${f.delayMs}ms`,
                      '--rx': `${f.dx}px`,
                      '--ry': `${f.dy}px`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Outer Moving Crane Wrapper (drives off-screen over 3 seconds) */}
        <div
          className="p-2 -m-2"
          style={{
            transform: craneDeparting ? 'translateX(115vw)' : 'translateX(0)',
            transition: craneDeparting
              ? 'transform 3000ms cubic-bezier(0.32, 0.04, 0.85, 0.55)'
              : 'transform 220ms ease-out',
          }}
          onMouseEnter={() => {
            if (lastPointerTypeRef.current !== 'touch') {
              handleCraneApproachOrHover();
            }
          }}
          onMouseLeave={() => {
            setSubFlicker(false);
          }}
        >
          {/* Inner Scale Wrapper (+50% crisp zoom immediately on click while driving off-screen) */}
          <div
            data-testid="crane-scale-wrapper"
            style={{
              transformOrigin: 'left bottom',
              transform: craneDeparting ? 'scale(1.5)' : 'scale(1)',
              transition: 'transform 240ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <button
              type="button"
              data-start="true"
              data-testid="title-crane-start"
              data-crane-departing={craneDeparting ? 'true' : 'false'}
              data-crane-warned={hasWarned ? 'true' : 'false'}
              data-crane-hover-count={String(hoverCount)}
              data-crane-slew={String(slewDir)}
              title={startTooltip}
              aria-label={startTooltip}
              disabled={craneDeparting}
              onPointerDown={(e) => {
                lastPointerTypeRef.current = e.pointerType || 'mouse';
              }}
              onClick={() => {
                if (!hasWarned) {
                  // Only after first hover/warning reveal does click engage the crane departure
                  handleCraneApproachOrHover();
                  return;
                }
                triggerCraneStart();
              }}
              className="group relative bg-transparent border-0 p-1 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8c38] transition-transform duration-150"
            >
              <TowerCraneFigure
                slewDir={slewDir}
                sharpTurn={sharpTurn}
                departing={craneDeparting}
                owlEyesFlash={owlEyesFlash}
                beakClicking={beakClicking}
                className={isMobile ? 'w-24 h-24 min-[520px]:w-24 min-[520px]:h-24' : 'w-36 h-36 md:w-44 md:h-44'}
              />
            </button>
          </div>
        </div>

        {/* Flickering Warning Label Beneath Crane on 2nd+ Hover (interface attempting to warn the player) */}
        {subFlicker && !craneDeparting && (
          <div
            role="status"
            data-testid="crane-sub-warning"
            className="mt-0.5 pl-1 font-mono-num text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-[#ff453a] animate-interface-warn pointer-events-none"
          >
            {isRu ? '⚠ Вы были предупреждены...' : '⚠ You Were Warned...'}
          </div>
        )}
      </div>
    </div>
  );
};
