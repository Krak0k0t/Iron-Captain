import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Lock, Play, X } from 'lucide-react';
import type { UiStrings } from '../game/i18n';
import type { CampaignSave, ChapterId, LanguageCode } from '../game/types';
import { CHAPTERS } from '../game/storyData';
import { paginateItems } from '../game/rules';
import { RelicPixelIcon } from './SvgIcons';
import { soundEngine } from '../audio/soundEngine';

interface ChapterSelectModalProps {
  ui: UiStrings;
  language: LanguageCode;
  save: CampaignSave;
  inActiveGameplay: boolean;
  isMobile?: boolean;
  onSelectChapter: (chapterId: ChapterId) => void;
  onClose: () => void;
}

export const ChapterSelectModal: React.FC<ChapterSelectModalProps> = ({
  ui,
  language,
  save,
  inActiveGameplay,
  isMobile = false,
  onSelectChapter,
  onClose,
}) => {
  const [pendingChapter, setPendingChapter] = useState<ChapterId | null>(null);
  const [page, setPage] = useState(0);
  const isRu = language === 'ru' || language === 'uk';

  const handleCardClick = (chapterId: ChapterId) => {
    soundEngine.playUiClick();
    if (inActiveGameplay) {
      setPendingChapter(chapterId);
    } else {
      onSelectChapter(chapterId);
    }
  };

  const pageSize = isMobile
    ? typeof window !== 'undefined' && window.innerHeight <= 520
      ? 2
      : 4
    : CHAPTERS.length;

  const paged = paginateItems(CHAPTERS, page, pageSize);
  const visibleChapters = isMobile ? paged.items : CHAPTERS;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-black/75">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ui.chapterSelect}
        className={`iron-panel rounded-sm max-w-4xl w-full flex flex-col overflow-hidden ${
          isMobile ? 'max-h-[94dvh]' : 'max-h-[90vh]'
        }`}
      >
        <div className="hazard-stripe-bar h-0.5 w-full shrink-0" />
        <div className="flex items-center justify-between border-b border-white/15 px-2.5 py-1.5">
          <h2 className="font-display text-sm sm:text-base font-bold tracking-wider text-[#ff8c38]">
            {ui.chapterSelect}
          </h2>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick(true);
              onClose();
            }}
            aria-label={ui.close}
            className="iron-btn rounded-xs p-1"
          >
            <X className="w-3.5 h-3.5 text-[#d6dbe0]" />
          </button>
        </div>

        <div
          className={
            isMobile
              ? 'p-2 flex-1 flex flex-col justify-between gap-1.5 overflow-hidden'
              : 'p-2.5 overflow-y-auto iron-scroll flex-1'
          }
        >
          <div className={isMobile ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 lg:grid-cols-3 gap-1.5'}>
            {visibleChapters.map((ch) => {
              const isCompleted = save.completedChapters.includes(ch.id);
              const isUnlocked = save.unlockedChapters.includes(ch.id);
              const rewards = save.rewards[ch.id] ?? [];

              const statusLabel = isCompleted
                ? ui.statusCompleted
                : isUnlocked
                  ? ui.statusAvailable
                  : ui.statusLocked;

              const actBadge =
                ch.actNumber === 0 ? ui.prologLabel : `${ui.actLabel} ${ch.actNumber}`;

              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => handleCardClick(ch.id)}
                  className={`text-left rounded-xs border flex flex-col justify-between p-2 gap-1 ${
                    isUnlocked
                      ? 'iron-btn border-[#ff6b1a]/35 hover:border-[#ff8c38]'
                      : 'bg-[#0b0d10] border-white/10 text-[#64748b] cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] uppercase tracking-wider leading-tight ${
                          isUnlocked ? 'text-[#848d99]' : 'text-[#5b6678]'
                        }`}
                      >
                        {actBadge} · {statusLabel}
                      </div>
                      <div
                        className={`font-display text-xs font-bold truncate leading-tight ${
                          isUnlocked ? 'text-[#d6dbe0]' : 'text-[#7c8798]'
                        }`}
                      >
                        {isUnlocked ? (isRu ? ch.titleRu : ch.titleEn) : `${ui.lockedTitle} #${ch.orderIndex + 1}`}
                      </div>
                      {isUnlocked && (
                        <div className="text-[10px] text-[#848d99] truncate leading-tight">
                          {isRu ? ch.subtitleRu : ch.subtitleEn}
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 mt-0.5">
                      {isCompleted ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#a3e635]" />
                      ) : isUnlocked ? (
                        <Play className="w-3.5 h-3.5 text-[#ff8c38]" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#5b6678]" />
                      )}
                    </div>
                  </div>

                  {isUnlocked && rewards.length > 0 && (
                    <div className="flex items-center gap-1.5 text-[#a3e635] pt-1 border-t border-white/10 text-[9.5px]">
                      <RelicPixelIcon relicId={ch.rewardId} className="w-4 h-4 shrink-0" />
                      <span className="font-bold truncate">
                        {ui.rewardLabel}: {isRu ? ch.rewardLabelRu : ch.rewardLabelEn}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {isMobile && paged.totalPages > 1 && (
            <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10">
              <button
                type="button"
                disabled={paged.page === 0}
                onClick={() => {
                  soundEngine.playUiClick(true);
                  setPage((p) => Math.max(0, p - 1));
                }}
                className="iron-btn rounded-xs px-2.5 py-1 text-[11px] flex items-center gap-1 disabled:opacity-40"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>{ui.prevPageBtn}</span>
              </button>
              <span className="font-mono-num text-[10px] text-[#cbd5e1]">
                {paged.page + 1}/{paged.totalPages}
              </span>
              <button
                type="button"
                data-testid="chapters-next-btn"
                disabled={paged.page >= paged.totalPages - 1}
                onClick={() => {
                  soundEngine.playUiClick(true);
                  setPage((p) => Math.min(paged.totalPages - 1, p + 1));
                }}
                className="gold-btn rounded-xs px-2.5 py-1 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
              >
                <span>{ui.nextPageBtn}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Confirmation overlay if opened during active gameplay */}
        {pendingChapter && (
          <div className="absolute inset-0 z-10 bg-black/85 flex items-center justify-center p-3">
            <div className="iron-panel rounded-sm max-w-sm w-full p-2.5 text-center space-y-2">
              <p className="font-serif-body text-xs text-[#d6dbe0] leading-snug">
                {ui.confirmChapterLeave}
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick(true);
                    setPendingChapter(null);
                  }}
                  className="iron-btn rounded-xs px-3 py-1 text-xs font-medium"
                >
                  {ui.confirmNo}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    const ch = pendingChapter;
                    setPendingChapter(null);
                    onSelectChapter(ch);
                  }}
                  className="gold-btn rounded-xs px-3 py-1 text-xs font-bold"
                >
                  {ui.confirmYes}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
