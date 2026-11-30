import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldAlert, Sparkles } from 'lucide-react';
import type { UiStrings } from '../game/i18n';
import type { DialogueChoice, DialogueNode, LanguageCode } from '../game/types';
import { splitTextForMobilePages } from '../game/rules';
import { soundEngine } from '../audio/soundEngine';

interface DialogueOverlayProps {
  ui: UiStrings;
  language: LanguageCode;
  node: DialogueNode;
  capitalAK: number;
  isMobile?: boolean;
  onSelectChoice: (choice: DialogueChoice) => void;
}

const SPEAKER_COLORS: Record<DialogueNode['speakerId'], string> = {
  narrator: '#848d99',
  artem: '#ff8c38',
  yaga: '#a3e635',
  nail: '#ff6b1a',
  ledger: '#84cc16',
  grandpa: '#ff9c59',
  theo: '#a78bfa',
  stremya: '#fb7185',
  myakish: '#f97316',
  stern: '#ef4444',
  duty: '#a3e635',
};

export const DialogueOverlay: React.FC<DialogueOverlayProps> = ({
  ui,
  language,
  node,
  capitalAK,
  isMobile = false,
  onSelectChoice,
}) => {
  const [page, setPage] = useState(0);
  const isRu = language === 'ru' || language === 'uk';
  const speakerName = isRu ? node.speakerNameRu : node.speakerNameEn;
  const location = isRu ? node.locationRu : node.locationEn;
  const bodyText = isRu ? node.textRu : node.textEn;
  const accent = SPEAKER_COLORS[node.speakerId] ?? '#ff8c38';

  const mobilePages = useMemo(
    () => (isMobile ? splitTextForMobilePages(bodyText, 190) : [bodyText]),
    [bodyText, isMobile],
  );

  useEffect(() => {
    setPage(0);
  }, [node.id]);

  const safePage = Math.min(page, mobilePages.length - 1);
  const hasMoreText = isMobile && safePage < mobilePages.length - 1;
  const displayedBody = isMobile ? mobilePages[safePage] : bodyText;

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center p-1.5 sm:p-3 bg-black/45">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={speakerName}
        className={`iron-panel rounded-sm max-w-2xl w-full overflow-hidden flex flex-col ${
          isMobile ? 'max-h-[92dvh]' : ''
        }`}
      >
        <div className="hazard-stripe-bar h-0.5 w-full shrink-0" />
        <div className={isMobile ? 'px-2.5 py-2 space-y-1.5' : 'px-3.5 py-2.5 space-y-2'}>
          {/* Compact Single-Line Speaker Header */}
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider shrink-0" style={{ color: accent }}>
                {node.isRealWorld ? (
                  <ShieldAlert className="w-3 h-3 shrink-0" />
                ) : (
                  <Sparkles className="w-3 h-3 shrink-0" />
                )}
              </span>
              <h2
                className="font-display text-xs sm:text-sm font-bold tracking-wide leading-none truncate"
                style={{ color: accent }}
              >
                {speakerName}
              </h2>
              <span className="text-[9.5px] uppercase tracking-wider text-[#848d99] shrink-0">
                · {node.isRealWorld ? ui.realWorldTag : ui.hydrogenTag}
              </span>
            </div>
            <span className="font-mono-num text-[9.5px] text-[#848d99] truncate max-w-[42%] shrink-0">
              {location}
            </span>
          </div>

          {/* Dense Narrative Text Block */}
          <p
            className={`font-serif-body text-[#d6dbe0] leading-snug ${
              isMobile ? 'text-[11px]' : 'text-xs'
            }`}
          >
            {displayedBody}
          </p>

          {hasMoreText ? (
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
              <div className="flex items-center gap-1.5">
                {safePage > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick(true);
                      setPage((p) => Math.max(0, p - 1));
                    }}
                    className="iron-btn rounded-xs px-2 py-1 text-[11px] flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>{ui.prevPageBtn}</span>
                  </button>
                )}
                <span className="text-[10px] font-mono-num text-[#848d99]">
                  {safePage + 1}/{mobilePages.length}
                </span>
              </div>
              <button
                type="button"
                data-testid="dialogue-next-btn"
                onClick={() => {
                  soundEngine.playUiClick(true);
                  setPage((p) => Math.min(mobilePages.length - 1, p + 1));
                }}
                className="gold-btn rounded-xs px-3 py-1 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1"
              >
                <span>{ui.nextPageBtn}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1 pt-1 border-t border-white/10">
              {isMobile && mobilePages.length > 1 && (
                <div className="flex items-center justify-between text-[10px] font-mono-num text-[#848d99]">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick(true);
                      setPage((p) => Math.max(0, p - 1));
                    }}
                    className="iron-btn rounded-xs px-2 py-0.5 text-[10px] flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>{ui.prevPageBtn}</span>
                  </button>
                  <span>
                    {safePage + 1}/{mobilePages.length}
                  </span>
                </div>
              )}

              {node.choices.map((choice, idx) => {
                const label = isRu ? choice.labelRu : choice.labelEn;
                const hint = isRu ? choice.hintRu : choice.hintEn;
                const disabled =
                  choice.minCapital !== undefined && capitalAK < choice.minCapital;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onSelectChoice(choice);
                    }}
                    className={`${
                      idx === 0 ? 'gold-btn' : 'iron-btn'
                    } rounded-xs px-2.5 py-1 text-left flex items-center justify-between gap-2 disabled:opacity-45`}
                  >
                    <span className="text-[11px] sm:text-xs font-bold leading-tight truncate">
                      {label}
                    </span>
                    {hint && (
                      <span
                        className={`text-[9.5px] sm:text-[10.5px] shrink-0 leading-tight ${
                          idx === 0 ? 'text-[#cbd5e1] font-medium' : 'text-[#848d99]'
                        }`}
                      >
                        {hint}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
