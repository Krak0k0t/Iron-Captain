import React, { useRef, useState } from 'react';
import { Crosshair, X } from 'lucide-react';
import type { UiStrings } from '../game/i18n';
import type { AmmoType, HudSnapshot } from '../game/types';
import {
  AttackSkillIcon,
  CraneSkillIcon,
  DashSkillIcon,
  GrappleSkillIcon,
  InteractSkillIcon,
  JumpSkillIcon,
  SlamSkillIcon,
} from './SvgIcons';
import { soundEngine } from '../audio/soundEngine';

export interface MobileControlsProps {
  ui: UiStrings;
  hud: HudSnapshot;
  activeAmmo: AmmoType;
  onSelectAmmo: (ammo: AmmoType) => void;
  onAttack: () => void;
  onDash: () => void;
  onSkillCrane: () => void;
  onSkillGrapple: () => void;
  onSkillSlam: () => void;
  onInteract: () => void;
  onJump: () => void;
  onVirtualMove: (x: number, z: number) => void;
  onTouchOrbit: (dyaw: number, dpitch: number) => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  ui,
  hud,
  activeAmmo,
  onSelectAmmo,
  onAttack,
  onDash,
  onSkillCrane,
  onSkillGrapple,
  onSkillSlam,
  onInteract,
  onJump,
  onVirtualMove,
  onTouchOrbit,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const [stickKnob, setStickKnob] = useState({ x: 0, y: 0 });
  const touchOrbitLast = useRef<{ x: number; y: number } | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const handleStickMove = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const len = Math.hypot(dx, dy);
    const clamped = Math.min(len, maxR);
    const nx = len > 0 ? (dx / len) * (clamped / maxR) : 0;
    const ny = len > 0 ? (dy / len) * (clamped / maxR) : 0;
    setStickKnob({ x: nx * maxR, y: ny * maxR });
    onVirtualMove(nx, ny);
  };

  const ammoModes: Array<{
    id: AmmoType;
    label: string;
    short: string;
    desc: string;
    colorClass: string;
  }> = [
    { id: 'round', label: ui.ammoRound, short: 'RND', desc: ui.ammoRoundDesc, colorClass: 'border-[#ff6b1a]/80 text-[#ff8c38]' },
    { id: 'chain', label: ui.ammoChain, short: 'CHN', desc: ui.ammoChainDesc, colorClass: 'border-[#a3e635]/80 text-[#a3e635]' },
    { id: 'grape', label: ui.ammoGrape, short: 'GRP', desc: ui.ammoGrapeDesc, colorClass: 'border-[#ef4444]/80 text-[#fca5a5]' },
    { id: 'beacon', label: ui.ammoBeacon, short: 'BCN', desc: ui.ammoBeaconDesc, colorClass: 'border-[#38bdf8]/80 text-[#7dd3fc]' },
  ];

  const activeAmmoShort =
    activeAmmo === 'chain'
      ? 'CHN'
      : activeAmmo === 'grape'
        ? 'GRP'
        : activeAmmo === 'beacon'
          ? 'BCN'
          : 'RND';

  const activeAmmoColor =
    activeAmmo === 'chain'
      ? 'border-[#a3e635]/75 text-[#a3e635]'
      : activeAmmo === 'grape'
        ? 'border-[#ef4444]/75 text-[#fca5a5]'
        : activeAmmo === 'beacon'
          ? 'border-[#38bdf8]/75 text-[#7dd3fc]'
          : 'border-[#ff6b1a]/75 text-[#ff8c38]';

  const secondarySkills = [
    { id: 'crane', title: ui.skillCrane, cd: hud.craneCooldown, icon: <CraneSkillIcon className="w-5 h-5" />, onClick: onSkillCrane },
    { id: 'grapple', title: ui.skillGrapple, cd: hud.grappleCooldown, icon: <GrappleSkillIcon className="w-5 h-5" />, onClick: onSkillGrapple },
    { id: 'slam', title: ui.skillSlam, cd: hud.slamCooldown, icon: <SlamSkillIcon className="w-5 h-5" />, onClick: onSkillSlam },
    { id: 'dash', title: ui.skillDash, cd: hud.dashCooldown, icon: <DashSkillIcon className="w-5 h-5" />, onClick: onDash },
    { id: 'jump', title: ui.skillJump, cd: 0, icon: <JumpSkillIcon className="w-5 h-5" />, onClick: onJump },
  ];

  return (
    <div className="fixed inset-0 pointer-events-none z-30">
      {/* Right-Half Touch Orbit Zone */}
      <div
        className="fixed right-0 top-16 bottom-28 w-1/2 pointer-events-auto"
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (touch) touchOrbitLast.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          if (!touch || !touchOrbitLast.current) return;
          const dx = touch.clientX - touchOrbitLast.current.x;
          const dy = touch.clientY - touchOrbitLast.current.y;
          touchOrbitLast.current = { x: touch.clientX, y: touch.clientY };
          onTouchOrbit(dx * 0.008, dy * 0.006);
        }}
        onTouchEnd={() => {
          touchOrbitLast.current = null;
        }}
      />

      {/* Compact Virtual Thumbstick (Bottom-Left Corner) */}
      <div
        ref={stickRef}
        data-testid="touch-virtual-stick"
        className="fixed bottom-2.5 left-2.5 hud-scale-bl w-[74px] h-[74px] rounded-full bg-[#0e1218]/88 hc-surface flex items-center justify-center pointer-events-auto touch-none border border-[#3e4756] opacity-90 z-20"
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) handleStickMove(t.clientX, t.clientY);
        }}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (t) handleStickMove(t.clientX, t.clientY);
        }}
        onTouchEnd={() => {
          setStickKnob({ x: 0, y: 0 });
          onVirtualMove(0, 0);
        }}
      >
        <div className="w-7 h-7 rounded-full border border-[#475569]/60 pointer-events-none" />
        <div
          className="absolute w-6 h-6 rounded-full bg-[#222934] border border-[#ff6b1a]/85 shadow-md pointer-events-none"
          style={{ transform: `translate(${stickKnob.x}px, ${stickKnob.y}px)` }}
        />
      </div>

      {/* Compact Rectangular Bottom-Right Controls */}
      <div
        data-testid="touch-action-cluster"
        className="fixed bottom-2 right-2 hud-scale-br z-30 flex items-end gap-1 pointer-events-auto"
      >
        {hud.nearInteractable && (
          <button
            type="button"
            tabIndex={-1}
            onTouchStart={(e) => {
              e.preventDefault();
              onInteract();
            }}
            onClick={onInteract}
            aria-label={ui.skillInteract}
            className="w-9 h-8 rounded-xs gold-btn flex items-center justify-center shrink-0"
          >
            <InteractSkillIcon className="w-4 h-4" />
          </button>
        )}

        <div className="flex flex-col items-end gap-1">
          {/* Compact Rectangular RND / Skills Trigger */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-radial-toggle"
            onClick={() => {
              soundEngine.playUiClick(true);
              setSheetOpen((v) => !v);
            }}
            aria-label={`${ui.ammoWheelBtn} / ${ui.mobileSkillsDrawer}`}
            className={`px-2 py-1 rounded-xs bg-[#0e1218]/88 hc-surface border ${activeAmmoColor} flex items-center gap-1 active:scale-95 transition-transform`}
          >
            <Crosshair className="w-3 h-3" />
            <span className="text-[8px] font-mono-num font-bold uppercase leading-none">
              {activeAmmoShort}
            </span>
          </button>

          {/* Compact Rectangular FIRE Switch */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-fire-btn"
            onTouchStart={(e) => {
              e.preventDefault();
              onAttack();
            }}
            onClick={onAttack}
            aria-label={ui.skillAttack}
            className="px-2.5 py-1.5 rounded-xs gold-btn flex items-center gap-1 active:scale-95 transition-transform"
          >
            <AttackSkillIcon className="w-3.5 h-3.5 text-[#ff8c38]" />
            <span className="text-[9px] font-display font-bold tracking-wider text-[#f8fafc] leading-none">
              {ui.fireBtn}
            </span>
          </button>
        </div>
      </div>

      {/* Dense Rectangular Bottom Sheet (Rig Skills + 2-Column Ordnance Grid) */}
      {sheetOpen && (
        <div
          data-testid="mobile-ordnance-sheet"
          className="fixed inset-x-2 bottom-14 z-40 iron-panel hc-surface rounded-sm p-2 border border-[#3a4351] pointer-events-auto space-y-1.5"
        >
          <div className="flex items-center justify-between pb-1 border-b border-white/10">
            <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#f1f5f9]">
              {ui.mobileSkillsDrawer} · {ui.ammoWheelBtn}
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setSheetOpen(false)}
              aria-label={ui.close}
              className="iron-btn rounded-xs p-0.5"
            >
              <X className="w-3.5 h-3.5 text-[#f1f5f9]" />
            </button>
          </div>

          <div className="grid grid-cols-5 gap-1">
            {secondarySkills.map((slot) => (
              <button
                key={slot.id}
                type="button"
                tabIndex={-1}
                onTouchStart={(e) => {
                  e.preventDefault();
                  slot.onClick();
                  setSheetOpen(false);
                }}
                onClick={() => {
                  slot.onClick();
                  setSheetOpen(false);
                }}
                aria-label={slot.title}
                className="relative h-8 rounded-xs crane-switch-btn flex flex-col items-center justify-center"
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-1.5 h-1.5 rounded-full ${
                    slot.cd > 0 ? 'bg-[#ef4444]' : 'bg-[#a3e635]'
                  }`}
                />
                {slot.icon}
                {slot.cd > 0 && (
                  <span className="absolute inset-0 rounded-xs bg-black/82 flex items-center justify-center font-mono-num text-[9.5px] font-bold text-[#ff8c38]">
                    {slot.cd.toFixed(1)}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1 pt-1 border-t border-white/10">
            {ammoModes.map((m) => {
              const selected = activeAmmo === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`mobile-sheet-ammo-${m.id}`}
                  onClick={() => {
                    soundEngine.playUiClick(true);
                    onSelectAmmo(m.id);
                    setSheetOpen(false);
                  }}
                  className={`w-full rounded-xs px-2 py-1 border text-left flex items-center justify-between gap-1 active:scale-[0.99] transition-transform ${
                    selected
                      ? `bg-[#181e26] ${m.colorClass}`
                      : 'bg-[#0a0d11] border-white/12 text-[#cbd5e1]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-display text-[10.5px] font-bold flex items-center gap-1 truncate">
                      <span className="px-1 rounded-xs bg-black/60 text-[8.5px] font-mono-num shrink-0">
                        {m.short}
                      </span>
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div className="text-[9px] text-[#94a3b8] truncate leading-tight">{m.desc}</div>
                  </div>
                  {selected && (
                    <span className="text-[8.5px] font-mono-num font-bold uppercase text-[#a3e635] shrink-0">
                      ON
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
