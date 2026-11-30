import React, { useMemo, useState } from 'react';
import { Anchor, ArrowLeft, ArrowRight, Disc3, Home, Layers, Play, RotateCcw, Settings } from 'lucide-react';
import type { UiStrings } from '../game/i18n';
import type { CampaignSave, EndingId, LanguageCode } from '../game/types';
import { ENDINGS } from '../game/storyData';
import { formatWindowWeeks, getAveragePartyApproval, splitTextForMobilePages } from '../game/rules';
import { soundEngine } from '../audio/soundEngine';
import { MusicMiniPlayer } from './MusicMiniPlayer';

interface PauseModalProps {
  ui: UiStrings;
  language: LanguageCode;
  isMobile?: boolean;
  onResume: () => void;
  onOpenCommandDeck: () => void;
  onOpenChapters: () => void;
  onOpenSettings: () => void;
  onRestartChapter: () => void;
  onReturnToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  ui,
  language,
  isMobile = false,
  onResume,
  onOpenCommandDeck,
  onOpenChapters,
  onOpenSettings,
  onRestartChapter,
  onReturnToTitle,
}) => {
  const [showMusicDeck, setShowMusicDeck] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2 sm:p-4 bg-black/70">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pause"
        className={`iron-panel rounded-sm max-w-sm w-full overflow-hidden ${
          isMobile ? 'max-h-[94dvh]' : 'max-h-[90vh] overflow-y-auto iron-scroll'
        }`}
      >
        <div className="hazard-stripe-bar h-0.5 w-full" />

        <div className="p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-1">
            <h2 className="font-display text-sm font-bold tracking-widest text-[#ff8c38]">
              {ui.gameTitle}
            </h2>
            <span className="text-[9.5px] font-mono-num uppercase text-[#848d99]">PAUSE</span>
          </div>

          {isMobile && showMusicDeck ? (
            <>
              <MusicMiniPlayer ui={ui} language={language} variant="menu" />
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick(true);
                  setShowMusicDeck(false);
                }}
                className="iron-btn rounded-xs px-2.5 py-1 text-[11px] font-medium flex items-center justify-center gap-1"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>{ui.prevPageBtn}</span>
              </button>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onResume();
                  }}
                  className="col-span-2 gold-btn rounded-xs px-2.5 py-1 text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{ui.resume}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onOpenCommandDeck();
                  }}
                  className="iron-btn rounded-xs px-2 py-1 text-[11px] font-medium flex items-center justify-center gap-1"
                >
                  <Anchor className="w-3 h-3 text-[#ff6b1a] shrink-0" />
                  <span className="truncate">{ui.commandDeck}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onOpenChapters();
                  }}
                  className="iron-btn rounded-xs px-2 py-1 text-[11px] font-medium flex items-center justify-center gap-1"
                >
                  <Layers className="w-3 h-3 text-[#ff6b1a] shrink-0" />
                  <span className="truncate">{ui.chapterSelect}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onOpenSettings();
                  }}
                  className="iron-btn rounded-xs px-2 py-1 text-[11px] font-medium flex items-center justify-center gap-1"
                >
                  <Settings className="w-3 h-3 text-[#ff6b1a] shrink-0" />
                  <span className="truncate">{ui.settings}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onRestartChapter();
                  }}
                  className="iron-btn rounded-xs px-2 py-1 text-[11px] font-medium flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3 h-3 text-[#ff6b1a] shrink-0" />
                  <span className="truncate">{ui.restartChapter}</span>
                </button>

                {isMobile && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick(true);
                      setShowMusicDeck(true);
                    }}
                    className="iron-btn rounded-xs px-2 py-1 text-[11px] font-medium flex items-center justify-center gap-1"
                  >
                    <Disc3 className="w-3 h-3 text-[#a3e635] shrink-0" />
                    <span className="truncate">{ui.musicPlayerTitle}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick(true);
                    onReturnToTitle();
                  }}
                  className={`${isMobile ? '' : 'col-span-2 '}iron-btn rounded-xs px-2 py-1 text-[11px] font-medium flex items-center justify-center gap-1`}
                >
                  <Home className="w-3 h-3 text-[#848d99] shrink-0" />
                  <span className="truncate">{ui.returnToMenu}</span>
                </button>
              </div>

              {!isMobile && (
                <div className="pt-1 border-t border-white/10">
                  <MusicMiniPlayer ui={ui} language={language} variant="menu" />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  ui: UiStrings;
  language: LanguageCode;
  outcome: 'defeat' | 'ending';
  endingId?: EndingId;
  save: CampaignSave;
  score: number;
  isMobile?: boolean;
  onRetry: () => void;
  onReturnToTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  ui,
  language,
  outcome,
  endingId,
  save,
  score,
  isMobile = false,
  onRetry,
  onReturnToTitle,
}) => {
  const [epiloguePage, setEpiloguePage] = useState(0);
  const isRu = language === 'ru' || language === 'uk';
  const ending = endingId ? ENDINGS[endingId] : null;
  const win = formatWindowWeeks(save.windowWeeks);
  const avgApproval = getAveragePartyApproval(save.party, save.flags.theoJoined);

  const epilogueText = ending ? (isRu ? ending.epilogueRu : ending.epilogueEn) : '';
  const epiloguePages = useMemo(
    () => (isMobile && epilogueText ? splitTextForMobilePages(epilogueText, 185) : [epilogueText]),
    [epilogueText, isMobile],
  );
  const safePage = Math.min(epiloguePage, epiloguePages.length - 1);
  const hasMoreEpilogue = isMobile && outcome === 'ending' && ending && safePage < epiloguePages.length - 1;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-black/80">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ending ? (isRu ? ending.titleRu : ending.titleEn) : ui.defeatTitle}
        className={`iron-panel rounded-sm max-w-md w-full overflow-hidden ${isMobile ? 'max-h-[94dvh]' : ''}`}
      >
        <div className="hazard-stripe-bar h-0.5 w-full" />
        <div className="p-2.5 space-y-2">
          <h2 className="font-display text-base sm:text-lg font-extrabold tracking-wide text-[#ff8c38] border-b border-white/10 pb-1">
            {outcome === 'ending' && ending
              ? isRu
                ? ending.titleRu
                : ending.titleEn
              : ui.defeatTitle}
          </h2>

          {outcome === 'ending' && ending && (
            <div className="space-y-1">
              <p className="font-serif-body text-[11px] sm:text-xs leading-snug text-[#d6dbe0]">
                {epiloguePages[safePage]}
              </p>
              {!hasMoreEpilogue && (
                <p className="font-display italic text-[10.5px] sm:text-xs text-[#a3e635]">
                  «{isRu ? ending.toastRu : ending.toastEn}»
                </p>
              )}
            </div>
          )}

          {hasMoreEpilogue ? (
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
              <span className="text-[10px] font-mono-num text-[#848d99]">
                {safePage + 1}/{epiloguePages.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick(true);
                  setEpiloguePage((p) => Math.min(epiloguePages.length - 1, p + 1));
                }}
                className="gold-btn rounded-xs px-3 py-1 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1"
              >
                <span>{ui.nextPageBtn}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-1.5 iron-panel-subtle rounded-xs p-1.5 text-center">
                <div>
                  <div className="text-[8.5px] uppercase tracking-wider text-[#848d99]">
                    {ui.capitalLabel}
                  </div>
                  <div className="font-mono-num text-[11px] font-bold text-[#a3e635]">
                    {(save.capitalAK + save.lockedRealAK).toLocaleString()} AK
                  </div>
                </div>
                <div>
                  <div className="text-[8.5px] uppercase tracking-wider text-[#848d99]">
                    {ui.windowLabel}
                  </div>
                  <div className="font-mono-num text-[11px] font-bold text-[#ef4444]">
                    {win.months}{ui.monthsShort} {win.remWeeks}{ui.weeksShort}
                  </div>
                </div>
                <div>
                  <div className="text-[8.5px] uppercase tracking-wider text-[#848d99]">
                    {outcome === 'ending' ? ui.approvalLabel : 'Score'}
                  </div>
                  <div className="font-mono-num text-[11px] font-bold text-[#ff8c38]">
                    {outcome === 'ending' ? `${avgApproval}/100` : score}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => {
                    soundEngine.playStartHorn();
                    onRetry();
                  }}
                  className="gold-btn rounded-xs px-3 py-1 text-xs font-display font-bold uppercase tracking-wider"
                >
                  {outcome === 'ending' ? ui.newGame : ui.playAgain}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick(true);
                    onReturnToTitle();
                  }}
                  className="iron-btn rounded-xs px-3 py-1 text-xs font-medium"
                >
                  {ui.returnToMenu}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
