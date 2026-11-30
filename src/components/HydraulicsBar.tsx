import React, { useEffect, useRef, useState } from 'react';
import { Droplet } from 'lucide-react';

export interface HydraulicsBarProps {
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  overcharged: boolean;
  label: string;
  overchargeLabel: string;
}

export const HydraulicsBar: React.FC<HydraulicsBarProps> = ({
  hp,
  energy,
  maxEnergy,
  overcharged,
  label,
  overchargeLabel,
}) => {
  const prevHpRef = useRef(hp);
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (hp < prevHpRef.current) {
      setShaking(true);
      const t = window.setTimeout(() => setShaking(false), 360);
      prevHpRef.current = hp;
      return () => window.clearTimeout(t);
    }
    prevHpRef.current = hp;
    return undefined;
  }, [hp]);

  const pct = Math.max(0, Math.min(100, (energy / Math.max(1, maxEnergy)) * 100));

  return (
    <div className={`mb-1.5 ${shaking ? 'animate-damage-shake' : ''}`} data-testid="hydraulics-bar">
      <div className="flex justify-between text-[10px] uppercase tracking-wide drop-shadow-md mb-0.5">
        <span className={overcharged ? 'text-[#67e8f9] font-bold' : 'text-[#848d99]'}>
          {label} {overcharged ? `· ${overchargeLabel}` : ''}
        </span>
        <span className="font-mono-num text-[#67e8f9]">
          {energy} / {maxEnergy}
        </span>
      </div>
      <div className="relative h-2 bg-[#080a0d] rounded-sm overflow-hidden border border-cyan-400/35">
        <div
          className={`h-full bg-cyan-400/65 transition-all duration-300 ${
            overcharged ? 'shadow-[0_0_12px_rgba(34,211,238,0.65)] bg-cyan-300/80' : ''
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export interface ComposureDropletsProps {
  hp: number;
  maxHp: number;
}

export const ComposureDroplets: React.FC<ComposureDropletsProps> = ({ hp, maxHp }) => {
  const ratio = hp / Math.max(1, maxHp);
  const activeCount = ratio > 0.66 ? 3 : ratio > 0.33 ? 2 : ratio > 0 ? 1 : 0;

  return (
    <div className="flex items-center gap-1" aria-label={`Rig Seals: ${activeCount}/3`}>
      {[0, 1, 2].map((idx) => {
        const filled = idx < activeCount;
        return (
          <Droplet
            key={idx}
            className={`w-3.5 h-3.5 transition-all duration-300 ${
              filled
                ? 'text-cyan-400 fill-cyan-400/75 drop-shadow-[0_0_5px_rgba(34,211,238,0.75)]'
                : 'text-[#475569] fill-transparent'
            }`}
          />
        );
      })}
    </div>
  );
};

export interface QuestTrackerProps {
  goalText: string;
  hazardText: string;
  hazardLabel: string;
}

export const QuestTracker: React.FC<QuestTrackerProps> = ({
  goalText,
  hazardText,
  hazardLabel,
}) => {
  const [typedGoal, setTypedGoal] = useState(goalText);

  useEffect(() => {
    let idx = 0;
    setTypedGoal('');
    const interval = window.setInterval(() => {
      idx += 2;
      if (idx >= goalText.length) {
        setTypedGoal(goalText);
        window.clearInterval(interval);
      } else {
        setTypedGoal(goalText.slice(0, idx));
      }
    }, 18);
    return () => window.clearInterval(interval);
  }, [goalText]);

  return (
    <div className="mt-1 pt-1 border-t border-white/10 text-[10px] leading-snug space-y-0.5 tracking-wide">
      <div className="line-clamp-2 text-[#e2e8f0] drop-shadow-md hud-text-stroke">
        {typedGoal}
      </div>
      <div className="line-clamp-2 text-[#ff6b1a] font-medium drop-shadow-md hud-text-stroke">
        {hazardLabel}: {hazardText}
      </div>
    </div>
  );
};
