import React from 'react';
import type { HudSnapshot } from '../game/types';

export interface MinimapProps {
  dots: NonNullable<HudSnapshot['minimapDots']>;
  label: string;
}

export const Minimap: React.FC<MinimapProps> = ({ dots, label }) => {
  return (
    <div
      data-testid="hud-minimap"
      className="relative w-14 h-14 sm:w-20 sm:h-20 rounded-full overflow-hidden hud-crt-glass border border-[#848d99]/40 shadow-lg hc-surface pointer-events-none opacity-85 sm:opacity-100"
      aria-label={label}
    >
      {/* Radar concentric rings & crosshairs */}
      <div className="absolute inset-1.5 sm:inset-2 rounded-full border border-white/10" />
      <div className="absolute inset-3.5 sm:inset-5 rounded-full border border-white/10" />
      <div className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-white/10" />

      {/* Blips from 3D world */}
      {dots.map((d) => {
        const leftPct = 50 + d.dx * 42;
        const topPct = 50 + d.dz * 42;
        const dotColor =
          d.kind === 'enemy'
            ? 'bg-[#ef4444] shadow-[0_0_5px_#ef4444]'
            : d.kind === 'emergency'
              ? 'bg-[#ff5a3c] shadow-[0_0_6px_#ff5a3c]'
              : d.kind === 'lore'
                ? 'bg-[#a78bfa] shadow-[0_0_5px_#a78bfa]'
                : d.kind === 'bypass'
                  ? 'bg-[#ff8c38] shadow-[0_0_5px_#ff8c38]'
                  : 'bg-[#a3e635] shadow-[0_0_5px_#a3e635]';
        return (
          <span
            key={d.id}
            className={`absolute w-1.5 h-1.5 rounded-full -translate-x-1/2 -translate-y-1/2 ${dotColor}`}
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
          />
        );
      })}

      {/* Center Player Blip */}
      <span className="absolute left-1/2 top-1/2 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-cyan-400 border border-white -translate-x-1/2 -translate-y-1/2 shadow-[0_0_8px_rgba(34,211,238,0.85)]" />

      <span className="hidden sm:block absolute bottom-1 left-1/2 -translate-x-1/2 text-[7px] font-mono-num font-bold tracking-widest text-[#848d99]">
        {label}
      </span>
    </div>
  );
};
