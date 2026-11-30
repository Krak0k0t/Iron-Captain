import React, { useEffect, useState } from 'react';
import type { UiStrings } from '../game/i18n';
import type { AmmoType, HudSnapshot, Keybindings } from '../game/types';
import { useAutoHide } from '../hooks/useAutoHide';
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

export interface DesktopControlsProps {
  ui: UiStrings;
  hud: HudSnapshot;
  keybindings: Keybindings;
  activeAmmo: AmmoType;
  onSelectAmmo: (ammo: AmmoType) => void;
  onAttack: () => void;
  onDash: () => void;
  onSkillCrane: () => void;
  onSkillGrapple: () => void;
  onSkillSlam: () => void;
  onInteract: () => void;
  onJump: () => void;
}

function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Space') return 'SPC';
  if (code === 'Escape') return 'ESC';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHF';
  return code.slice(0, 4).toUpperCase();
}

export const DesktopControls: React.FC<DesktopControlsProps> = ({
  ui,
  hud,
  keybindings,
  activeAmmo,
  onSelectAmmo,
  onAttack,
  onDash,
  onSkillCrane,
  onSkillGrapple,
  onSkillSlam,
  onInteract,
  onJump,
}) => {
  const [hoveredTip, setHoveredTip] = useState<{ title: string; desc: string } | null>(null);
  const { isVisible, reveal, holdOpen, releaseHold } = useAutoHide(1500, true);

  // Reveal horizontal action bar when player presses 1-4 or combat keys, auto-fading after 1500ms
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code) ||
        e.code === keybindings.attack ||
        e.code === keybindings.dash ||
        e.code === keybindings.interact ||
        e.code === keybindings.jump
      ) {
        reveal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keybindings.attack, keybindings.dash, keybindings.interact, keybindings.jump, reveal]);

  const ammoModes: Array<{
    id: AmmoType;
    label: string;
    desc: string;
    dotColor: string;
    activeClass: string;
  }> = [
    {
      id: 'round',
      label: ui.ammoRound,
      desc: ui.ammoRoundDesc,
      dotColor: 'bg-[#ff8c38]',
      activeClass: 'border-[#ff6b1a]/85 bg-[#1b2028]/90 text-[#f3ede4]',
    },
    {
      id: 'chain',
      label: ui.ammoChain,
      desc: ui.ammoChainDesc,
      dotColor: 'bg-[#a3e635]',
      activeClass: 'border-[#a3e635]/80 bg-[#18211b]/90 text-[#d9f99d]',
    },
    {
      id: 'grape',
      label: ui.ammoGrape,
      desc: ui.ammoGrapeDesc,
      dotColor: 'bg-[#ef4444]',
      activeClass: 'border-[#ef4444]/80 bg-[#231719]/90 text-[#fecaca]',
    },
    {
      id: 'beacon',
      label: ui.ammoBeacon,
      desc: ui.ammoBeaconDesc,
      dotColor: 'bg-[#38bdf8]',
      activeClass: 'border-[#38bdf8]/80 bg-[#151e27]/90 text-[#bae6fd]',
    },
  ];

  const slots = [
    {
      id: 'attack',
      key: formatKeyCode(keybindings.attack),
      title: ui.skillAttack,
      desc: ui.skillAttackDesc,
      cd: 0,
      icon: <AttackSkillIcon className="w-5 h-5" />,
      onClick: onAttack,
    },
    {
      id: 'crane',
      key: formatKeyCode(keybindings.skillCrane),
      title: ui.skillCrane,
      desc: ui.skillCraneDesc,
      cd: hud.craneCooldown,
      icon: <CraneSkillIcon className="w-5 h-5" />,
      onClick: onSkillCrane,
    },
    {
      id: 'grapple',
      key: formatKeyCode(keybindings.skillGrapple),
      title: ui.skillGrapple,
      desc: ui.skillGrappleDesc,
      cd: hud.grappleCooldown,
      icon: <GrappleSkillIcon className="w-5 h-5" />,
      onClick: onSkillGrapple,
    },
    {
      id: 'slam',
      key: formatKeyCode(keybindings.skillSlam),
      title: ui.skillSlam,
      desc: ui.skillSlamDesc,
      cd: hud.slamCooldown,
      icon: <SlamSkillIcon className="w-5 h-5" />,
      onClick: onSkillSlam,
    },
    {
      id: 'dash',
      key: formatKeyCode(keybindings.dash),
      title: ui.skillDash,
      desc: ui.skillDashDesc,
      cd: hud.dashCooldown,
      icon: <DashSkillIcon className="w-5 h-5" />,
      onClick: onDash,
    },
    {
      id: 'interact',
      key: formatKeyCode(keybindings.interact),
      title: ui.skillInteract,
      desc: ui.skillInteractDesc,
      cd: 0,
      icon: <InteractSkillIcon className="w-5 h-5" />,
      onClick: onInteract,
    },
    {
      id: 'jump',
      key: formatKeyCode(keybindings.jump),
      title: ui.skillJump,
      desc: ui.skillJumpDesc,
      cd: 0,
      icon: <JumpSkillIcon className="w-5 h-5" />,
      onClick: onJump,
    },
  ];

  return (
    <div className="block fixed inset-0 pointer-events-none">
      {/* Subtle bottom hotzone strip so hovering bottom reveals auto-hidden console */}
      <div
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-[640px] h-6 pointer-events-auto"
        onMouseEnter={holdOpen}
        onMouseLeave={releaseHold}
      />

      {/* Skill Hover Tooltip */}
      {isVisible && hoveredTip && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-60 bg-[#0b0e14]/88 hc-surface hud-text-stroke rounded-md px-2.5 py-1.5 text-left pointer-events-none">
          <div className="font-display text-[11px] font-bold text-[#ff8c38] mb-0.5">{hoveredTip.title}</div>
          <div className="text-[10px] leading-tight text-[#e2e8f0]">{hoveredTip.desc}</div>
        </div>
      )}

      {/* Translucent CRT-Glass Crane-Console Switch Deck with Auto-Hide */}
      <div
        data-testid="desktop-action-bar"
        onMouseEnter={holdOpen}
        onMouseLeave={releaseHold}
        className={`fixed bottom-3.5 left-1/2 hud-scale-bc hud-crt-glass hc-surface rounded-lg overflow-hidden flex flex-col transition-opacity duration-500 ${
          isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="px-2.5 py-2 flex items-center gap-1.5">
          {/* 4-Mode Tactical Ordnance Selector */}
          <div
            data-testid="desktop-ammo-selector"
            className="flex items-center gap-1 pr-2 mr-0.5 border-r border-white/12"
          >
            {ammoModes.map((m) => {
              const active = activeAmmo === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    soundEngine.playUiClick(true);
                    reveal();
                    onSelectAmmo(m.id);
                  }}
                  onMouseEnter={() => setHoveredTip({ title: `${ui.ammoWheelBtn}: ${m.label}`, desc: m.desc })}
                  onMouseLeave={() => setHoveredTip(null)}
                  aria-label={`${ui.ammoWheelBtn}: ${m.label}`}
                  className={`px-2 py-1.5 rounded text-[10px] font-display font-bold uppercase tracking-wider border transition-colors flex items-center gap-1.5 ${
                    active ? m.activeClass : 'crane-switch-btn text-[#94a3b8]'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${active ? m.dotColor : 'bg-[#475569]'}`} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {slots.map((slot) => (
            <button
              key={slot.id}
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                reveal();
                slot.onClick();
              }}
              onMouseEnter={() => setHoveredTip({ title: slot.title, desc: slot.desc })}
              onMouseLeave={() => setHoveredTip(null)}
              aria-label={slot.title}
              className="relative w-11 h-11 rounded crane-switch-btn flex items-center justify-center shrink-0"
            >
              <span
                className={`absolute top-1 left-1 w-1.5 h-1.5 rounded-full ${
                  slot.cd > 0 ? 'bg-[#ef4444]' : 'bg-[#a3e635]/85'
                }`}
              />
              {slot.icon}
              <span className="absolute -top-1 -right-1 px-1 rounded bg-[#090b0e] border border-[#49525e] text-[8px] font-mono-num text-[#cbd5e1]">
                {slot.key}
              </span>
              {slot.cd > 0 && (
                <span className="absolute inset-0 rounded bg-black/82 flex items-center justify-center font-mono-num text-[11px] font-bold text-[#ff8c38]">
                  {slot.cd.toFixed(1)}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="hazard-stripe-bar h-0.5 w-full opacity-75" />
      </div>

      {/* Discrete keybind hint when bar fades */}
      {!isVisible && (
        <button
          type="button"
          tabIndex={-1}
          onClick={reveal}
          className="fixed bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-[#0b0e14]/80 hc-surface hud-text-stroke text-[10px] font-mono-num text-[#cbd5e1] hover:text-white pointer-events-auto transition-colors"
        >
          {ui.radialHint}
        </button>
      )}
    </div>
  );
};
