import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Coins, Radio, Shield, Users, X } from 'lucide-react';
import type { UiStrings } from '../game/i18n';
import type { AuctionLot, CampaignSave, HudSnapshot, LanguageCode, PartyMemberId } from '../game/types';
import { ALMANAC_ENTRIES, CHAPTERS, CREW_RADIO_INTERCEPTS, PARTY_MEMBERS, SECTOR_LORE_CODEX } from '../game/storyData';
import {
  computeRelicBonuses,
  getAveragePartyApproval,
  isPartyCouncilRevolting,
  paginateItems,
} from '../game/rules';
import { Minimap } from './Minimap';
import { RelicPixelIcon } from './SvgIcons';
import { soundEngine } from '../audio/soundEngine';

interface CommandDeckModalProps {
  ui: UiStrings;
  language: LanguageCode;
  save: CampaignSave;
  lots: AuctionLot[];
  minimapDots?: HudSnapshot['minimapDots'];
  isMobile?: boolean;
  onTradeLot: (lotId: string) => void;
  onDualEconomyAction: (mode: 'lock' | 'reinvest', amount: number) => void;
  onClose: () => void;
}

type DeckTab = 'party' | 'almanac' | 'relics' | 'lore' | 'market';

export const CommandDeckModal: React.FC<CommandDeckModalProps> = ({
  ui,
  language,
  save,
  lots,
  minimapDots,
  isMobile = false,
  onTradeLot,
  onDualEconomyAction,
  onClose,
}) => {
  const [tab, setTab] = useState<DeckTab>('party');
  const [loreSubMode, setLoreSubMode] = useState<'blackbox' | 'radio'>('blackbox');
  const [page, setPage] = useState(0);
  const isRu = language === 'ru' || language === 'uk';

  const memberIds: PartyMemberId[] = save.flags.theoJoined
    ? ['yaga', 'nail', 'ledger', 'grandpa', 'theo']
    : ['yaga', 'nail', 'ledger', 'grandpa'];

  const avgApproval = getAveragePartyApproval(save.party, save.flags.theoJoined);
  const revolting = isPartyCouncilRevolting(save.party, save.flags.theoJoined);
  const surgeryPct = Math.min(100, Math.round((save.lockedRealAK / save.surgeryTargetAK) * 100));
  const bonuses = computeRelicBonuses(save);
  const unlockedLore = save.unlockedLore ?? [];
  const unlockedRadios = save.unlockedRadios ?? [];

  const switchTab = (next: DeckTab) => {
    soundEngine.playUiClick(true);
    setTab(next);
    setPage(0);
  };

  // Pagination calculations for mobile single-screen mode
  const partyPaged = paginateItems(memberIds, page, 2);
  const almanacPaged = paginateItems(ALMANAC_ENTRIES, page, 3);
  const relicsPaged = paginateItems(CHAPTERS, page, 4);
  const lorePaged = paginateItems(CHAPTERS, page, 3);
  const radioPaged = paginateItems(CREW_RADIO_INTERCEPTS, page, 3);
  const marketLotPages = Math.max(1, Math.ceil(lots.length / 3));
  const marketTotalPages = 1 + marketLotPages;
  const marketSafePage = Math.max(0, Math.min(marketTotalPages - 1, page));
  const marketLotsPaged = paginateItems(lots, Math.max(0, marketSafePage - 1), 3);

  const mobilePageInfo =
    tab === 'party'
      ? { page: partyPaged.page, total: partyPaged.totalPages }
      : tab === 'almanac'
        ? { page: almanacPaged.page, total: almanacPaged.totalPages }
        : tab === 'relics'
          ? { page: relicsPaged.page, total: relicsPaged.totalPages }
          : tab === 'lore'
            ? loreSubMode === 'radio'
              ? { page: radioPaged.page, total: radioPaged.totalPages }
              : { page: lorePaged.page, total: lorePaged.totalPages }
            : { page: marketSafePage, total: marketTotalPages };

  const visibleMemberIds = isMobile ? partyPaged.items : memberIds;
  const visibleAlmanac = isMobile ? almanacPaged.items : ALMANAC_ENTRIES;
  const visibleRelics = isMobile ? relicsPaged.items : CHAPTERS;
  const visibleLore = isMobile ? lorePaged.items : CHAPTERS;
  const visibleRadios = isMobile ? radioPaged.items : CREW_RADIO_INTERCEPTS;
  const visibleLots = isMobile ? marketLotsPaged.items : lots;

  const tabs: Array<{ id: DeckTab; label: string; icon: React.ReactNode }> = [
    { id: 'party', label: ui.partyTab, icon: <Users className="w-3 h-3" /> },
    { id: 'almanac', label: ui.almanacTab, icon: <BookOpen className="w-3 h-3" /> },
    { id: 'relics', label: `${ui.relicsTab} (${bonuses.ownedRelics.length}/12)`, icon: <Shield className="w-3 h-3" /> },
    { id: 'lore', label: `${ui.loreTab} (${unlockedLore.length}/12)`, icon: <Radio className="w-3 h-3" /> },
    { id: 'market', label: ui.marketTab, icon: <Coins className="w-3 h-3" /> },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-black/75">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ui.commandDeck}
        className={`iron-panel rounded-sm max-w-4xl w-full flex flex-col overflow-hidden ${
          isMobile ? 'max-h-[94dvh]' : 'max-h-[90vh]'
        }`}
      >
        <div className="hazard-stripe-bar h-0.5 w-full shrink-0" />
        <div className="flex items-center justify-between border-b border-white/15 px-2.5 py-1.5">
          <h2 className="font-display text-sm sm:text-base font-bold tracking-wider text-[#ff8c38]">
            {ui.commandDeck}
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

        {/* Text-line tabs with vertical dividers */}
        <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5 bg-[#090b0e]/85 border-b border-white/10 px-2.5 py-1 text-[10.5px] sm:text-[11px]">
          {tabs.map((t, idx) => {
            const active = tab === t.id;
            return (
              <React.Fragment key={t.id}>
                {idx > 0 && <span className="text-white/20 select-none">|</span>}
                <button
                  type="button"
                  onClick={() => switchTab(t.id)}
                  className={`px-1.5 py-0.5 font-display font-bold flex items-center gap-1 whitespace-nowrap border-b transition-colors ${
                    active
                      ? 'text-[#ff8c38] border-[#ff6b1a]'
                      : 'text-[#848d99] border-transparent hover:text-[#cbd5e1]'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div
          className={
            isMobile
              ? 'p-2 flex-1 flex flex-col justify-between gap-1.5 overflow-hidden'
              : 'p-2.5 overflow-y-auto iron-scroll flex-1 space-y-2'
          }
        >
          {tab === 'party' && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] pb-1 border-b border-white/10">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className="text-[#848d99]">
                    {ui.approvalLabel}:{' '}
                    <strong className="font-mono-num text-[#ff8c38]">{avgApproval}/100</strong>
                  </span>
                  <span className={revolting ? 'text-[#ef4444] font-bold' : 'text-[#a3e635] font-medium'}>
                    {revolting ? ui.councilMutiny : ui.councilHealthy}
                  </span>
                </div>
                {minimapDots && <Minimap dots={minimapDots} label={isRu ? 'РАДАР' : 'RADAR'} />}
              </div>

              <div className={isMobile ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 lg:grid-cols-3 gap-1.5'}>
                {visibleMemberIds.map((id) => {
                  const m = PARTY_MEMBERS[id];
                  const val = save.party[id];
                  return (
                    <div key={id} className="iron-panel-subtle rounded-xs p-2 space-y-0.5">
                      <div className="flex items-center justify-between gap-2 leading-tight">
                        <span className="font-display text-xs font-bold truncate" style={{ color: m.color }}>
                          {isRu ? m.nameRu : m.nameEn}
                        </span>
                        <span className="font-mono-num text-[10.5px] font-bold text-[#d6dbe0] shrink-0">
                          {val}%
                        </span>
                      </div>
                      <div className="text-[10.5px] text-[#cbd5e1] leading-tight truncate">
                        {isRu ? m.roleRu : m.roleEn}
                      </div>
                      <div className="text-[9.5px] text-[#848d99] leading-tight truncate">
                        {isRu ? m.realRu : m.realEn}
                      </div>
                      <div className="h-1 rounded-xs bg-[#080a0d] overflow-hidden border border-white/10 mt-1">
                        <div
                          className="h-full transition-all duration-300"
                          style={{ width: `${val}%`, backgroundColor: m.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'almanac' && (
            <div className={isMobile ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 lg:grid-cols-3 gap-1.5'}>
              {visibleAlmanac.map((entry) => {
                const unlocked = save.unlockedAlmanac.includes(entry.id);
                return (
                  <div
                    key={entry.id}
                    className={`rounded-xs border p-2 space-y-0.5 ${
                      unlocked
                        ? 'iron-panel-subtle border-[#ff6b1a]/40'
                        : 'bg-[#090b0e]/60 border-white/10 opacity-55'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[9.5px] text-[#848d99]">
                      <span>{entry.chapterHint}</span>
                      <span>{unlocked ? ui.statusAvailable : ui.statusLocked}</span>
                    </div>
                    <div className="font-display text-xs font-bold text-[#ff8c38] leading-tight">
                      {unlocked ? (isRu ? entry.titleRu : entry.titleEn) : '???'}
                    </div>
                    <p className="text-[10px] leading-tight text-[#cbd5e1]">
                      {unlocked ? (isRu ? entry.mechanicRu : entry.mechanicEn) : ui.lockedTitle}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'relics' && (
            <div className="space-y-1.5">
              <div className="iron-panel-subtle rounded-xs border border-[#ff6b1a]/30 px-2 py-1 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                <span className="uppercase tracking-wider text-[#ff8c38] font-bold text-[10px]">
                  {ui.relicBuffsLabel}:
                </span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-num">
                  <span>
                    <span className="text-[#848d99]">HP: </span>
                    <strong className="text-[#a3e635]">{100 + bonuses.maxHpBonus}</strong>
                  </span>
                  <span>
                    <span className="text-[#848d99]">SPD: </span>
                    <strong className="text-[#a3e635]">{Math.round(bonuses.moveSpeedMult * 100)}%</strong>
                  </span>
                  <span>
                    <span className="text-[#848d99]">CRN: </span>
                    <strong className="text-[#ff8c38]">x{bonuses.craneDamageMult}</strong>
                  </span>
                  <span>
                    <span className="text-[#848d99]">AK: </span>
                    <strong className="text-[#a3e635]">x{bonuses.bonusAkMult}</strong>
                  </span>
                </div>
              </div>

              <div className={isMobile ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 lg:grid-cols-3 gap-1.5'}>
                {visibleRelics.map((ch) => {
                  const owned = bonuses.ownedRelics.includes(ch.rewardId);
                  return (
                    <div
                      key={ch.id}
                      className={`rounded-xs border flex items-start gap-2 p-1.5 ${
                        owned
                          ? 'iron-panel-subtle border-[#ff6b1a]/45'
                          : 'bg-[#0b0d10] border-white/10 opacity-75'
                      }`}
                    >
                      <RelicPixelIcon relicId={ch.rewardId} locked={!owned} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 text-[9px] uppercase tracking-wider text-[#848d99]">
                          <span className="truncate">{isRu ? ch.titleRu : ch.titleEn}</span>
                          <span className={owned ? 'text-[#a3e635] font-bold shrink-0' : 'text-[#64748b] shrink-0'}>
                            {owned ? ui.statusAvailable : ui.statusLocked}
                          </span>
                        </div>
                        <div className="font-display text-[11px] font-bold text-[#ff8c38] leading-tight truncate">
                          {isRu ? ch.rewardLabelRu : ch.rewardLabelEn}
                        </div>
                        <div className="text-[9.5px] leading-tight text-[#cbd5e1]">
                          {isRu ? ch.rewardEffectRu : ch.rewardEffectEn}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'lore' && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-white/10">
                <div className="flex items-center gap-1.5 text-[10.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick(true);
                      setLoreSubMode('blackbox');
                      setPage(0);
                    }}
                    className={`px-2 py-0.5 rounded-xs font-display font-bold border ${
                      loreSubMode === 'blackbox'
                        ? 'bg-[#a78bfa]/15 border-[#a78bfa] text-[#ede9fe]'
                        : 'bg-[#090b0e] border-white/10 text-[#848d99]'
                    }`}
                  >
                    {ui.loreTab} ({unlockedLore.length}/12)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick(true);
                      setLoreSubMode('radio');
                      setPage(0);
                    }}
                    className={`px-2 py-0.5 rounded-xs font-display font-bold border ${
                      loreSubMode === 'radio'
                        ? 'bg-[#38bdf8]/15 border-[#38bdf8] text-[#e0f2fe]'
                        : 'bg-[#090b0e] border-white/10 text-[#848d99]'
                    }`}
                  >
                    {ui.radioInterceptTag} ({unlockedRadios.length}/{CREW_RADIO_INTERCEPTS.length})
                  </button>
                </div>
                {!isMobile && (
                  <span className="text-[10px] text-[#848d99] truncate">{ui.loreEmptyHint}</span>
                )}
              </div>

              {loreSubMode === 'blackbox' ? (
                <div className={isMobile ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 lg:grid-cols-3 gap-1.5'}>
                  {visibleLore.map((ch) => {
                    const entry = SECTOR_LORE_CODEX[ch.id];
                    const unlocked = unlockedLore.includes(ch.id);
                    const crew = PARTY_MEMBERS[entry.crewMember];
                    return (
                      <div
                        key={ch.id}
                        className={`rounded-xs border p-2 space-y-0.5 ${
                          unlocked
                            ? 'iron-panel-subtle border-[#a78bfa]/45'
                            : 'bg-[#090b0e]/60 border-white/10 opacity-55'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[9px] uppercase tracking-wider">
                          <span className="font-mono-num text-[#a78bfa]">{entry.code}</span>
                          <span style={{ color: unlocked ? crew.color : '#64748b' }}>
                            {unlocked ? (isRu ? entry.sourceRu : entry.sourceEn) : ui.statusLocked}
                          </span>
                        </div>
                        <div className="font-display text-[11px] font-bold text-[#ff8c38] leading-tight">
                          {unlocked ? (isRu ? entry.titleRu : entry.titleEn) : ui.lockedTitle}
                        </div>
                        <p className="text-[9.5px] leading-tight text-[#cbd5e1]">
                          {unlocked ? (isRu ? entry.bodyRu : entry.bodyEn) : '■■■■■ ■■■■■■■ ■■■■ ■■■■■■■■■'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className={isMobile ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 lg:grid-cols-3 gap-1.5'}>
                  {visibleRadios.map((radio) => {
                    const unlocked = unlockedRadios.includes(radio.id);
                    const crew = PARTY_MEMBERS[radio.speaker];
                    return (
                      <div
                        key={radio.id}
                        className={`rounded-xs border p-2 space-y-0.5 ${
                          unlocked
                            ? 'iron-panel-subtle border-[#38bdf8]/45'
                            : 'bg-[#090b0e]/60 border-white/10 opacity-55'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[9px] uppercase tracking-wider">
                          <span className="font-mono-num text-[#38bdf8]">{radio.freq}</span>
                          <span style={{ color: unlocked ? crew.color : '#64748b' }}>
                            {unlocked ? (isRu ? radio.callsignRu : radio.callsignEn) : ui.statusLocked}
                          </span>
                        </div>
                        <div className="font-display text-[11px] font-bold text-[#ff8c38] leading-tight">
                          {unlocked ? (isRu ? radio.summaryRu : radio.summaryEn) : ui.lockedTitle}
                        </div>
                        <p className="text-[9.5px] leading-tight text-[#cbd5e1]">
                          {unlocked ? (isRu ? radio.transcriptRu : radio.transcriptEn) : '■■■■■ ■■■■■■■ ■■■■ ■■■■■■■■■'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'market' && (
            <div className="space-y-1.5">
              {(!isMobile || marketSafePage === 0) && (
                <div className="iron-panel-subtle rounded-xs p-2 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span>
                      <span className="text-[#848d99]">{ui.surgeryGoalLabel}: </span>
                      <strong className="font-mono-num text-[#a3e635]">
                        {save.lockedRealAK.toLocaleString()} / {save.surgeryTargetAK.toLocaleString()} AK ({surgeryPct}%)
                      </strong>
                    </span>
                    <span>
                      <span className="text-[#848d99]">{ui.capitalLabel}: </span>
                      <strong className="font-mono-num text-[#ff8c38]">
                        {save.capitalAK.toLocaleString()} AK
                      </strong>
                    </span>
                  </div>

                  <div className="h-1.5 bg-[#080a0d] rounded-xs overflow-hidden border border-[#84cc16]/30">
                    <div
                      className="h-full bg-gradient-to-r from-[#4d7c0f] to-[#a3e635] transition-all duration-300"
                      style={{ width: `${surgeryPct}%` }}
                    />
                  </div>

                  {save.flags.gatewayFrozen ? (
                    <div className="text-[11px] font-bold text-[#ef4444]">{ui.gatewayFrozenMsg}</div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={save.capitalAK < 200000}
                        onClick={() => {
                          soundEngine.playInteractChime();
                          onDualEconomyAction('lock', 200000);
                        }}
                        className="gold-btn rounded-xs px-2.5 py-1 text-[10.5px] font-bold disabled:opacity-40"
                      >
                        {ui.lockFundsBtn}
                      </button>
                      <button
                        type="button"
                        disabled={save.capitalAK < 200000}
                        onClick={() => {
                          soundEngine.playUiClick();
                          onDualEconomyAction('reinvest', 200000);
                        }}
                        className="iron-btn rounded-xs px-2.5 py-1 text-[10.5px] font-bold disabled:opacity-40"
                      >
                        {ui.reinvestBtn}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {(!isMobile || marketSafePage > 0) && (
                <div className={isMobile ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 lg:grid-cols-3 gap-1.5'}>
                  {visibleLots.map((lot) => {
                    const canAfford = !lot.sold && save.capitalAK >= lot.buyPrice;
                    return (
                      <div key={lot.id} className="iron-panel-subtle rounded-xs p-2 flex flex-col justify-between gap-1.5">
                        <div className="space-y-0.5">
                          <div className="font-display text-xs font-bold text-[#d6dbe0] leading-tight truncate">
                            {isRu ? lot.titleRu : lot.titleEn}
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-[#848d99] font-mono-num">
                            <span>
                              B:<strong className="text-[#ff8c38]">{lot.buyPrice.toLocaleString()}</strong>
                            </span>
                            <span>
                              E:<strong className="text-[#a3e635]">{lot.estimatedValue.toLocaleString()}</strong>
                            </span>
                            <span>R:{lot.riskPercent}%</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            soundEngine.playInteractChime();
                            onTradeLot(lot.id);
                          }}
                          className="iron-btn rounded-xs px-2 py-0.5 text-[10.5px] font-bold disabled:opacity-40"
                        >
                          {lot.sold ? ui.statusCompleted : ui.buySellBtn}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {isMobile && mobilePageInfo.total > 1 && (
            <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10">
              <button
                type="button"
                disabled={mobilePageInfo.page === 0}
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
                {mobilePageInfo.page + 1}/{mobilePageInfo.total}
              </span>
              <button
                type="button"
                data-testid="deck-next-btn"
                disabled={mobilePageInfo.page >= mobilePageInfo.total - 1}
                onClick={() => {
                  soundEngine.playUiClick(true);
                  setPage((p) => Math.min(mobilePageInfo.total - 1, p + 1));
                }}
                className="gold-btn rounded-xs px-2.5 py-1 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
              >
                <span>{ui.nextPageBtn}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
