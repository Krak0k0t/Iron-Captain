import React from 'react';
import type { HudSnapshot } from '../game/types';

export interface WorldPromptProps {
  prompt: NonNullable<HudSnapshot['worldPrompt']>;
  keyHint: string;
  bypassTag: string;
  onInteract: () => void;
}

export const WorldPrompt: React.FC<WorldPromptProps> = ({
  prompt,
  keyHint,
  bypassTag,
  onInteract,
}) => {
  return (
    <button
      type="button"
      tabIndex={-1}
      data-testid="world-space-prompt"
      onClick={onInteract}
      className="gold-btn rounded-lg px-3 py-1.5 text-[11px] font-display font-bold tracking-wide uppercase whitespace-nowrap flex items-center gap-1.5 pointer-events-auto shadow-[0_8px_22px_rgba(0,0,0,0.85)] drop-shadow-md transition-[left,top] duration-75"
      style={{
        position: 'absolute',
        left: `${prompt.x}px`,
        top: `${prompt.y}px`,
        transform: 'translate(-50%, -100%)',
      }}
    >
      <span className="px-1.5 py-0.5 rounded bg-[#0b0d10] text-[#ff8c38] font-mono-num text-[10px]">
        {keyHint}
      </span>
      {prompt.isBypass && (
        <span className="px-1 py-0.5 rounded bg-[#0b0d10] text-[#a3e635] text-[9px]">
          {bypassTag}
        </span>
      )}
      {prompt.isLore && (
        <span className="px-1 py-0.5 rounded bg-[#0b0d10] text-[#a78bfa] text-[9px]">
          LORE
        </span>
      )}
      {prompt.isEmergency && (
        <span className="px-1 py-0.5 rounded bg-[#0b0d10] text-[#ff5a3c] text-[9px]">
          SOS
        </span>
      )}
      <span>{prompt.text}</span>
    </button>
  );
};
