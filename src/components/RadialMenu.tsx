import React, { useMemo } from 'react';
import type { UiStrings } from '../game/i18n';
import type { AmmoType } from '../game/types';

export interface RadialMenuProps {
  isOpen: boolean;
  centerX: number;
  centerY: number;
  activeAmmo: AmmoType;
  ui: UiStrings;
  onSelectOrdnance: (ammo: AmmoType) => void;
  onCloseAndTrigger: () => void;
}

interface SectorDef {
  id: AmmoType;
  short: string;
  label: string;
  startDeg: number;
  endDeg: number;
  color: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number,
): string {
  const p1 = polarToCartesian(cx, cy, outerR, startDeg);
  const p2 = polarToCartesian(cx, cy, outerR, endDeg);
  const p3 = polarToCartesian(cx, cy, innerR, endDeg);
  const p4 = polarToCartesian(cx, cy, innerR, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return [
    `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
    `L ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(1)} ${p4.y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

export const RadialMenu: React.FC<RadialMenuProps> = ({
  isOpen,
  centerX,
  centerY,
  activeAmmo,
  ui,
  onSelectOrdnance,
  onCloseAndTrigger,
}) => {
  const size = 216;
  const cx = size / 2;
  const cy = size / 2;

  const sectors = useMemo<SectorDef[]>(
    () => [
      { id: 'round', short: 'RND', label: ui.ammoRound, startDeg: -43, endDeg: 43, color: '#ff8c38' },
      { id: 'chain', short: 'CHN', label: ui.ammoChain, startDeg: 47, endDeg: 133, color: '#a3e635' },
      { id: 'grape', short: 'GRP', label: ui.ammoGrape, startDeg: 137, endDeg: 223, color: '#ef4444' },
      { id: 'beacon', short: 'BCN', label: ui.ammoBeacon, startDeg: 227, endDeg: 313, color: '#38bdf8' },
    ],
    [ui.ammoBeacon, ui.ammoChain, ui.ammoGrape, ui.ammoRound],
  );

  if (!isOpen) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const clampedX = Math.max(size / 2 + 12, Math.min(vw - size / 2 - 12, centerX));
  const clampedY = Math.max(size / 2 + 12, Math.min(vh - size / 2 - 12, centerY));

  return (
    <div
      data-testid="pc-radial-menu"
      className="fixed z-40 pointer-events-auto select-none"
      style={{
        left: `${clampedX}px`,
        top: `${clampedY}px`,
        transform: 'translate(-50%, -50%)',
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)]">
        <circle cx={cx} cy={cy} r={30} fill="rgba(11,13,16,0.92)" stroke="rgba(255,107,26,0.5)" strokeWidth="1.5" />
        <text
          x={cx}
          y={cy + 3}
          textAnchor="middle"
          fill="#ff8c38"
          fontSize="10"
          fontWeight="700"
          fontFamily="Chakra Petch, monospace"
        >
          {activeAmmo.toUpperCase()}
        </text>

        {sectors.map((sec) => {
          const isSelected = activeAmmo === sec.id;
          const midDeg = (sec.startDeg + sec.endDeg) / 2;
          const labelPos = polarToCartesian(cx, cy, 67, midDeg);
          return (
            <g
              key={sec.id}
              data-testid={`radial-sector-${sec.id}`}
              className="cursor-pointer"
              onMouseEnter={() => onSelectOrdnance(sec.id)}
              onClick={() => {
                onSelectOrdnance(sec.id);
                onCloseAndTrigger();
              }}
            >
              <path
                d={describeDonutSector(cx, cy, 36, 98, sec.startDeg, sec.endDeg)}
                fill={isSelected ? 'rgba(30, 36, 44, 0.96)' : 'rgba(15, 18, 23, 0.88)'}
                stroke={isSelected ? sec.color : 'rgba(132, 141, 153, 0.45)'}
                strokeWidth={isSelected ? 2.6 : 1.3}
              />
              <text
                x={labelPos.x}
                y={labelPos.y - 3}
                textAnchor="middle"
                fill={sec.color}
                fontSize="11"
                fontWeight="800"
                fontFamily="Chakra Petch, monospace"
                style={{ pointerEvents: 'none' }}
              >
                {sec.short}
              </text>
              <text
                x={labelPos.x}
                y={labelPos.y + 10}
                textAnchor="middle"
                fill="#d6dbe0"
                fontSize="8.5"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
                style={{ pointerEvents: 'none' }}
              >
                {sec.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
