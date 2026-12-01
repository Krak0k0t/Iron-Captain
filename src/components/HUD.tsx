import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  ChevronDown,
  ChevronUp,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Radio,
  Settings,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { UiStrings } from '../game/i18n';
import type {
  AmmoType,
  CampaignSave,
  ChapterBlueprint,
  HudSnapshot,
  Keybindings,
  LanguageCode,
  RealWorldAlert,
  RelicBonuses,
} from '../game/types';
import { formatWindowWeeks } from '../game/rules';
import { PARTY_MEMBERS, SECTOR_LORE_CODEX } from '../game/storyData';
import { soundEngine } from '../audio/soundEngine';
import { DesktopControls } from './DesktopControls';
import { MobileControls } from './MobileControls';
import { RadialMenu } from './RadialMenu';
import { WorldPrompt } from './WorldPrompt';

export interface HudProps {
  ui: UiStrings;
  language: LanguageCode;
  save: CampaignSave;
  hud: HudSnapshot;
  chapterTitle: string;
  chapterBlueprint: ChapterBlueprint;
  relicBonuses: RelicBonuses;
  realWorldAlert: RealWorldAlert | null;
  onDismissRealWorldAlert: () => void;
  isMobile: boolean;
  activeAmmo: AmmoType;
  onSelectAmmo: (ammo: AmmoType) => void;
  onTriggerOrdnance: () => void;
  keybindings: Keybindings;
  isFullscreen: boolean;
  muted: boolean;
  onAttack: () => void;
  onDash: () => void;
  onSkillCrane: () => void;
  onSkillGrapple: () => void;
  onSkillSlam: () => void;
  onInteract: () => void;
  onJump: () => void;
  onVirtualMove: (x: number, z: number) => void;
  onTouchOrbit: (dyaw: number, dpitch: number) => void;
  onOpenCommandDeck: () => void;
  onOpenChapters: () => void;
  onOpenSettings: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

function formatInteractKey(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code.slice(0, 3).toUpperCase();
}

export const HUD: React.FC<HudProps> = ({
  ui,
  language,
  save,
  hud,
  chapterTitle,
  realWorldAlert,
  onDismissRealWorldAlert,
  isMobile,
  activeAmmo,
  onSelectAmmo,
  onTriggerOrdnance,
  keybindings,
  isFullscreen,
  muted,
  onAttack,
  onDash,
  onSkillCrane,
  onSkillGrapple,
  onSkillSlam,
  onInteract,
  onJump,
  onVirtualMove,
  onTouchOrbit,
  onOpenCommandDeck,
  onOpenChapters,
  onOpenSettings,
  onPause,
  onToggleMute,
  onToggleFullscreen,
}) => {
  const [ghostHp, setGhostHp] = useState(hud.hp);
  const [radialOpen, setRadialOpen] = useState(false);
  const [expandedRadio, setExpandedRadio] = useState(false);
  const radialOpenRef = useRef(false);
  const [radialPos, setRadialPos] = useState({ x: 640, y: 400 });
  const mousePosRef = useRef({
    x: typeof window !== 'undefined' ? Math.round(window.innerWidth * 0.5) : 640,
    y: typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.5) : 400,
  });
  const isRu = language === 'ru' || language === 'uk';

  useEffect(() => {
    setExpandedRadio(false);
  }, [hud.activeRadioIntercept?.id]);

  useEffect(() => {
    const t = window.setTimeout(() => setGhostHp(hud.hp), 240);
    return () => window.clearTimeout(t);
  }, [hud.hp]);

  // PC Radial Ordnance Menu (Q hold -> release triggers ordnance; Tab reserved for Command Deck)
  useEffect(() => {
    if (isMobile) return;
    const onMouseMove = (e: MouseEvent) => {
      mousePosRef.current = { x: e.clientX, y: e.clientY };
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.code === 'KeyQ' && !e.repeat) {
        e.preventDefault();
        setRadialPos({ x: mousePosRef.current.x, y: mousePosRef.current.y });
        radialOpenRef.current = true;
        setRadialOpen(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyQ') {
        e.preventDefault();
        if (radialOpenRef.current) {
          radialOpenRef.current = false;
          setRadialOpen(false);
          onTriggerOrdnance();
        }
      }
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isMobile, onTriggerOrdnance]);

  const win = formatWindowWeeks(save.windowWeeks);
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (ghostHp / hud.maxHp) * 100));
  const lowHp = hpPct <= 30;
  const rigStability = hud.rigStability ?? 50;
  const rigInGreen = rigStability >= 28 && rigStability <= 72;
  const hydPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Peripheral critical HP alert only when HP <= 30% */}
      {lowHp && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-300"
          style={{ boxShadow: 'inset 0 0 90px rgba(239, 68, 68, 0.48)' }}
        />
      )}

      {/* Subtle in-world Objective Diamond Indicators (on-screen only, no edge clutter) */}
      {hud.objectiveMarkers
        .filter((m) => !m.offscreen)
        .map((m) => {
          const isLore = m.markerKind === 'lore';
          const isEmergency = m.markerKind === 'emergency';
          const dotClass = isEmergency
            ? 'bg-[#ff5a3c]/95 border-[#ffe4de] animate-pulse'
            : isLore
              ? 'bg-[#a78bfa]/90 border-[#ede9fe]'
              : m.isBypass
                ? 'bg-[#ff6b1a]/90 border-[#ffedd5]'
                : 'bg-[#a3e635]/90 border-[#ecfccb]';
          return (
            <div
              key={m.id}
              className="fixed pointer-events-none flex items-center justify-center"
              style={{
                left: `${m.x}px`,
                top: `${m.y}px`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <div className={`w-3 h-3 rotate-45 border-2 shadow-md ${dotClass}`} />
            </div>
          );
        })}

      {/* World-Space Enemy HP Bars */}
      {hud.enemyBars.map((eb) => (
        <div
          key={eb.id}
          data-targeted={eb.isTargeted ? 'true' : undefined}
          className="fixed pointer-events-none flex flex-col items-center gap-0.5"
          style={{
            left: `${eb.x}px`,
            top: `${eb.y}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="flex items-center gap-0.5">
            {eb.isTargeted && (
              <span className="font-mono-num text-[8px] font-bold px-1 rounded bg-[#f2cb77] text-[#081018] leading-tight">
                TGT
              </span>
            )}
            {eb.windup && (
              <span className="font-display text-[10px] font-bold px-1 rounded bg-[#ef4444] text-white leading-tight animate-pulse">
                !
              </span>
            )}
            {eb.shieldBroken && (
              <span className="font-mono-num text-[8px] font-bold px-1 rounded bg-[#38bdf8] text-[#081018] leading-tight">
                BRK
              </span>
            )}
          </div>
          <div className={`w-12 h-1.5 rounded-xs overflow-hidden bg-black/90 border ${eb.windup ? 'border-[#ff6b1a]' : eb.isTargeted ? 'border-[#f2cb77] ring-1 ring-[#f2cb77]/70' : eb.shieldBroken ? 'border-[#38bdf8]' : 'border-white/30'}`}>
            <div
              className={`h-full transition-all duration-75 ${eb.windup ? 'bg-[#ff6b1a]' : eb.shieldBroken ? 'bg-[#38bdf8]' : 'bg-[#ef4444]'}`}
              style={{ width: `${eb.hpPct}%` }}
            />
          </div>
        </div>
      ))}

      {/* Projected Floating Combat Text */}
      {hud.floatingTexts.map((ft) => (
        <div
          key={ft.id}
          className="fixed font-display font-bold text-base sm:text-lg hud-text-stroke pointer-events-none"
          style={{
            left: `${ft.x}px`,
            top: `${ft.y}px`,
            color: ft.color,
            opacity: Math.min(1, ft.life * 1.4),
            transform: 'translate(-50%, -50%)',
          }}
        >
          {ft.text}
        </div>
      ))}

      {/* World-Space Interact Prompt following 3D props */}
      {hud.worldPrompt && (
        <WorldPrompt
          prompt={hud.worldPrompt}
          keyHint={isMobile ? 'TAP' : formatInteractKey(keybindings.interact)}
          bypassTag={ui.bypassReadyTag}
          onInteract={onInteract}
        />
      )}

      {/* Top-Left Frameless, Transparent, Ultra-Compact Telemetry Strip */}
      <div
        data-testid="hud-telemetry"
        className={`fixed hud-scale-tl pointer-events-auto bg-black/42 rounded-md hud-text-stroke hc-surface ${
          isMobile
            ? 'top-1.5 left-2 w-[158px] px-1.5 py-1 space-y-0.5'
            : 'top-3 left-3 w-[214px] px-2 py-1.5 space-y-1'
        }`}
      >
        {/* Row 1: Chapter + Capital AK */}
        <div className="flex items-center justify-between gap-1.5 leading-none">
          <span
            className={`truncate font-display font-bold uppercase tracking-wider text-[#f1f5f9] ${
              isMobile ? 'text-[8.5px]' : 'text-[10px]'
            }`}
          >
            {chapterTitle}
          </span>
          <span
            className={`font-mono-num font-bold text-[#a3e635] shrink-0 ${
              isMobile ? 'text-[8.5px]' : 'text-[10px]'
            }`}
          >
            {save.capitalAK.toLocaleString()} AK
          </span>
        </div>

        {/* Row 2: Compact Window · Stake · Objectives · Hostiles */}
        <div
          className={`flex items-center justify-between gap-1 font-mono-num leading-none ${
            isMobile ? 'text-[8.5px]' : 'text-[9.5px]'
          }`}
        >
          <span className="flex items-center gap-1 truncate">
            <span className="text-[#f87171] font-semibold" title={ui.windowLabel}>
              {win.months}{ui.monthsShort} {win.remWeeks}{ui.weeksShort}
            </span>
            <span className="text-white/35">·</span>
            <span className="text-[#ff8c38] font-semibold" title={ui.stakeLabel}>
              {save.stakePercent}%
            </span>
          </span>
          <span className="flex items-center gap-1 shrink-0 text-[#cbd5e1]">
            <span title={ui.objectivesLabel}>
              <strong className="text-[#a3e635]">
                {hud.objectivesDone}/{hud.objectivesTotal}
              </strong>
            </span>
            <span className="text-white/35">·</span>
            <span title={ui.enemiesLabel}>
              {!isMobile && <span className="text-[#94a3b8] mr-0.5">{ui.enemiesLabel}:</span>}
              <strong className="text-[#ff8c38]">{isMobile ? `⚔${hud.enemiesRemaining}` : hud.enemiesRemaining}</strong>
            </span>
          </span>
        </div>

        {/* Row 3: Borderless Integrity (HP) Bar */}
        <div className="flex items-center gap-1.5" title={ui.hpLabel}>
          <div className="relative flex-1 h-1.5 bg-black/45 rounded-full overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-[#ff6b1a]/55 transition-all duration-300"
              style={{ width: `${ghostPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-[#ef4444] transition-all duration-100"
              style={{ width: `${hpPct}%` }}
            />
          </div>
          <span
            className={`font-mono-num font-bold text-[#fca5a5] leading-none shrink-0 ${
              isMobile ? 'text-[8.5px] min-w-[20px] text-right' : 'text-[9.5px] min-w-[38px] text-right'
            }`}
          >
            {isMobile ? hud.hp : `${hud.hp}/${hud.maxHp}`}
          </span>
        </div>

        {/* Row 4: Borderless Hydraulics Bar */}
        <div
          data-testid="hydraulics-bar"
          className="flex items-center gap-1.5"
          title={`${ui.energyLabel}${hud.overcharged ? ` · ${ui.overchargeLabel}` : ''}`}
        >
          <div className="relative flex-1 h-1 bg-black/45 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                hud.overcharged ? 'bg-cyan-300' : 'bg-cyan-400/85'
              }`}
              style={{ width: `${hydPct}%` }}
            />
          </div>
          <span
            className={`font-mono-num font-bold text-[#67e8f9] leading-none shrink-0 ${
              isMobile ? 'text-[8.5px] min-w-[20px] text-right' : 'text-[9.5px] min-w-[38px] text-right'
            }`}
          >
            {isMobile ? hud.energy : `${hud.energy}/${hud.maxEnergy}`}
          </span>
        </div>

        {/* Row 5: Borderless Hoist Counterweight Strip (only during active crane balance) */}
        {hud.rigTargetActive && (
          <div className="flex items-center gap-1.5 pt-0.5" title={ui.rigBalanceDesc}>
            <div className="relative flex-1 h-1 bg-black/45 rounded-full overflow-hidden">
              <div
                className="absolute inset-y-0 bg-[#84cc16]/35"
                style={{ left: '28%', width: '44%' }}
              />
              <div
                className={`absolute top-0 bottom-0 w-1.5 -translate-x-1/2 ${
                  rigInGreen ? 'bg-[#a3e635]' : 'bg-[#ff6b1a]'
                }`}
                style={{ left: `${rigStability}%` }}
              />
            </div>
            <span
              className={`font-mono-num font-bold leading-none shrink-0 ${
                rigInGreen ? 'text-[#a3e635]' : 'text-[#ff8c38]'
              } ${isMobile ? 'text-[8px] min-w-[20px] text-right' : 'text-[9px] min-w-[38px] text-right'}`}
            >
              {rigStability}%
            </span>
          </div>
        )}
      </div>

      {/* Top-Right Compact Metal Icon Cluster */}
      <div
        className={`fixed hud-scale-tr flex items-center pointer-events-auto ${
          isMobile ? 'top-1.5 right-2 gap-1' : 'top-3 right-3 gap-1.5'
        }`}
      >
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            soundEngine.playUiClick();
            onOpenCommandDeck();
          }}
          className={`iron-btn flex items-center justify-center shrink-0 ${
            isMobile ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-lg'
          }`}
          title={`${ui.commandDeck} [Tab]`}
          aria-label={ui.commandDeck}
        >
          <Anchor className={`${isMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#ff8c38]`} />
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            soundEngine.playUiClick();
            onOpenChapters();
          }}
          aria-label={ui.chapterSelect}
          title={ui.chapterSelect}
          className={`iron-btn flex items-center justify-center shrink-0 ${
            isMobile ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-lg'
          }`}
        >
          <Layers className={`${isMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#e2e8f0]`} />
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute' : 'Mute'}
          title={muted ? 'Unmute [M]' : 'Mute [M]'}
          className={`iron-btn flex items-center justify-center shrink-0 ${
            isMobile ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-lg'
          }`}
        >
          {muted ? (
            <VolumeX className={`${isMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#ef4444]`} />
          ) : (
            <Volume2 className={`${isMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#a3e635]`} />
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            soundEngine.playUiClick();
            onOpenSettings();
          }}
          aria-label={ui.settings}
          title={ui.settings}
          className={`iron-btn flex items-center justify-center shrink-0 ${
            isMobile ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-lg'
          }`}
        >
          <Settings className={`${isMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#e2e8f0]`} />
        </button>

        {!isMobile && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              soundEngine.playUiClick(true);
              onToggleFullscreen();
            }}
            aria-label={isFullscreen ? ui.exitFullscreen : ui.fullscreen}
            title={isFullscreen ? ui.exitFullscreen : ui.fullscreen}
            className="iron-btn w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-[#e2e8f0]" />
            ) : (
              <Maximize2 className="w-4 h-4 text-[#e2e8f0]" />
            )}
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            soundEngine.playUiClick();
            onPause();
          }}
          aria-label="Pause"
          title="Pause [Esc]"
          className={`iron-btn flex items-center justify-center shrink-0 ${
            isMobile ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-lg'
          }`}
        >
          <Pause className={`${isMobile ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#e2e8f0]`} />
        </button>
      </div>

      {/* Top-Right Frameless Transparent Smartphone Push Notification */}
      {realWorldAlert && (
        <div
          data-testid="real-world-alert"
          className={`fixed pointer-events-auto z-20 bg-black/42 rounded-md hud-text-stroke hc-surface ${
            isMobile
              ? 'top-10 right-2 w-[174px] px-2 py-1'
              : 'top-12 right-3 w-[228px] px-2.5 py-1.5'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-0.5">
            <span
              className={`inline-flex items-center gap-1 font-mono-num font-bold uppercase tracking-wider text-[#ff8c38] truncate ${
                isMobile ? 'text-[7.5px]' : 'text-[8.5px]'
              }`}
            >
              <Smartphone className={`${isMobile ? 'w-2.5 h-2.5' : 'w-3 h-3'} text-[#ff6b1a] shrink-0`} />
              <span className="truncate">{ui.realPhoneTag}</span>
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={onDismissRealWorldAlert}
              aria-label={ui.close}
              className="text-[#cbd5e1] hover:text-[#f8fafc] p-0.5 shrink-0"
            >
              <X className={isMobile ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
            </button>
          </div>
          <div
            className={`font-display font-bold text-[#a3e635] truncate ${
              isMobile ? 'text-[9px]' : 'text-[10px]'
            }`}
          >
            {isRu ? realWorldAlert.senderRu : realWorldAlert.senderEn}
          </div>
          <div
            className={`text-[#f1f5f9] ${
              isMobile ? 'text-[8.5px] leading-tight' : 'text-[10px] leading-snug'
            }`}
          >
            {isRu ? realWorldAlert.bodyRu : realWorldAlert.bodyEn}
          </div>
        </div>
      )}

      {/* Timed Emergency Side-Mission & Expandable Crew Radio Intercept Ribbon */}
      {(hud.emergencyQuest || hud.activeRadioIntercept) && (
        <div
          className={`fixed z-20 flex flex-col gap-1 pointer-events-none ${
            isMobile
              ? 'top-[88px] left-2 w-[166px]'
              : 'top-3 left-1/2 -translate-x-1/2 w-[310px] items-center'
          }`}
        >
          {hud.emergencyQuest && (
            <div
              data-testid="emergency-quest-strip"
              className="w-full rounded-md bg-[#090d14]/80 border border-[#ff5a3c]/45 px-2.5 py-1 shadow-md hc-surface"
            >
              <div className="flex items-center justify-between gap-1.5 leading-none">
                <span className="inline-flex items-center gap-1 font-display font-bold uppercase tracking-wider text-[#ff5a3c] truncate text-[8.5px] sm:text-[9.5px]">
                  <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">
                    {hud.emergencyQuest.status === 'completed'
                      ? ui.emergencyDoneTag
                      : hud.emergencyQuest.status === 'expired'
                        ? ui.emergencyExpiredTag
                        : ui.emergencyQuestTag}
                  </span>
                </span>
                <span className="font-mono-num font-bold text-[#f1f5f9] text-[8.5px] sm:text-[9.5px] shrink-0">
                  {hud.emergencyQuest.status === 'active'
                    ? `${Math.ceil(hud.emergencyQuest.timeLeftSec)}s`
                    : hud.emergencyQuest.status === 'completed'
                      ? `+${hud.emergencyQuest.rewardAk.toLocaleString()}`
                      : '0 AK'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1.5 mt-0.5 leading-tight">
                <span className="text-[#f1f5f9] truncate text-[8.5px] sm:text-[9.5px]">
                  {isRu ? hud.emergencyQuest.titleRu : hud.emergencyQuest.titleEn}
                </span>
              </div>
              {hud.emergencyQuest.status === 'active' && (
                <div className="h-0.5 mt-1 bg-black/60 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#ff5a3c] transition-all duration-150"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, (hud.emergencyQuest.timeLeftSec / hud.emergencyQuest.maxTimeSec) * 100),
                      )}%`,
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {hud.activeRadioIntercept && (() => {
            const radio = hud.activeRadioIntercept;
            const speakerMeta = PARTY_MEMBERS[radio.speaker];
            return (
              <div
                data-testid="crew-radio-chip"
                className="w-full pointer-events-auto rounded-md bg-[#090d14]/80 border border-[#38bdf8]/40 px-2.5 py-1 shadow-md hc-surface"
              >
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    soundEngine.playUiClick(true);
                    setExpandedRadio((v) => !v);
                  }}
                  className="w-full flex items-center justify-between gap-1 text-left"
                >
                  <span className="inline-flex items-center gap-1 min-w-0">
                    <Radio className="w-2.5 h-2.5 text-[#38bdf8] shrink-0" />
                    <span className="font-mono-num text-[8px] text-[#38bdf8] shrink-0">{radio.freq}</span>
                    <span
                      className="font-display font-bold truncate text-[8.5px] sm:text-[9.5px]"
                      style={{ color: speakerMeta.color }}
                    >
                      {isRu ? radio.callsignRu : radio.callsignEn}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[8px] text-[#cbd5e1] shrink-0">
                    {!isMobile && <span>{expandedRadio ? ui.radioCollapseBtn : ui.radioExpandBtn}</span>}
                    {expandedRadio ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </span>
                </button>
                <div className="text-[8.5px] sm:text-[9.5px] text-[#cbd5e1] leading-tight truncate mt-0.5">
                  {isRu ? radio.summaryRu : radio.summaryEn}
                </div>
                {expandedRadio && (
                  <p className="text-[8.5px] sm:text-[9.5px] text-[#f1f5f9] leading-snug mt-1 pt-1 border-t border-white/10">
                    {isRu ? radio.transcriptRu : radio.transcriptEn}
                  </p>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Non-blocking Frameless Transparent Lore Banner & Sub-Quest Hint */}
      {(hud.loreToast || hud.subQuestHint) && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none z-20 ${
            isMobile ? 'bottom-28 max-w-[260px] w-[72vw]' : 'top-20 max-w-sm w-[70vw]'
          }`}
        >
          {hud.subQuestHint && (
            <div
              className={`px-2 py-0.5 rounded bg-black/42 hud-text-stroke hc-surface font-display font-bold tracking-wider text-[#ff8c38] ${
                isMobile ? 'text-[9px]' : 'text-[10px]'
              }`}
            >
              {ui.subQuestLabel}: {hud.subQuestHint}
            </div>
          )}
          {hud.loreToast && (() => {
            const matched = isRu
              ? Object.values(SECTOR_LORE_CODEX).find((e) => hud.loreToast!.title.startsWith(e.code))
              : undefined;
            const toastTitle = matched ? `${matched.code} · ${matched.titleRu}` : hud.loreToast.title;
            const toastBody = matched ? matched.bodyRu : hud.loreToast.text;
            return (
              <div className="bg-black/46 hud-text-stroke hc-surface rounded-md px-2.5 py-1.5 text-left w-full">
                <div className="text-[8.5px] font-bold uppercase tracking-widest text-[#a78bfa]">
                  {ui.loreUnlockedTag}
                </div>
                <div className={`font-display font-bold text-[#ff8c38] ${isMobile ? 'text-[10px]' : 'text-[11px]'}`}>
                  {toastTitle}
                </div>
                <div className={`text-[#f1f5f9] ${isMobile ? 'text-[9px] leading-tight' : 'text-[10px] leading-snug'}`}>
                  {toastBody}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Fallback Proximity Interact Prompt when projected WorldPrompt is off-frame */}
      {hud.nearInteractable && !hud.worldPrompt && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            type="button"
            onClick={onInteract}
            className="gold-btn rounded-md px-3.5 py-1.5 text-xs font-display font-bold tracking-wider uppercase whitespace-nowrap flex items-center gap-2"
          >
            {hud.nearIsBypass && (
              <span className="px-1.5 py-0.5 rounded bg-[#0b0d10] text-[#a3e635] text-[10px]">
                {ui.bypassReadyTag}
              </span>
            )}
            {hud.nearIsLore && (
              <span className="px-1.5 py-0.5 rounded bg-[#0b0d10] text-[#a78bfa] text-[10px]">
                LORE
              </span>
            )}
            {hud.nearIsEmergency && (
              <span className="px-1.5 py-0.5 rounded bg-[#0b0d10] text-[#ff5a3c] text-[10px]">
                SOS
              </span>
            )}
            <span>
              {hud.nearInteractable} · {isMobile ? ui.touchInteractPrompt : ui.interactPrompt}
            </span>
          </button>
        </div>
      )}

      {/* PC 4-Sector SVG Radial Ordnance Wheel (Q hold) */}
      {!isMobile && (
        <RadialMenu
          isOpen={radialOpen}
          centerX={radialPos.x}
          centerY={radialPos.y}
          activeAmmo={activeAmmo}
          ui={ui}
          onSelectOrdnance={onSelectAmmo}
          onCloseAndTrigger={() => {
            radialOpenRef.current = false;
            setRadialOpen(false);
            onTriggerOrdnance();
          }}
        />
      )}

      {/* Adaptive Controls Deck: MobileControls vs DesktopControls */}
      {isMobile ? (
        <MobileControls
          ui={ui}
          hud={hud}
          activeAmmo={activeAmmo}
          onSelectAmmo={onSelectAmmo}
          onAttack={onAttack}
          onDash={onDash}
          onSkillCrane={onSkillCrane}
          onSkillGrapple={onSkillGrapple}
          onSkillSlam={onSkillSlam}
          onInteract={onInteract}
          onJump={onJump}
          onVirtualMove={onVirtualMove}
          onTouchOrbit={onTouchOrbit}
        />
      ) : (
        <DesktopControls
          ui={ui}
          hud={hud}
          keybindings={keybindings}
          activeAmmo={activeAmmo}
          onSelectAmmo={onSelectAmmo}
          onAttack={onAttack}
          onDash={onDash}
          onSkillCrane={onSkillCrane}
          onSkillGrapple={onSkillGrapple}
          onSkillSlam={onSkillSlam}
          onInteract={onInteract}
          onJump={onJump}
        />
      )}
    </div>
  );
};
