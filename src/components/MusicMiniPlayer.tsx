import React, { useEffect, useState } from 'react';
import {
  Disc3,
  ListMusic,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { MUSIC_TRACKS } from '../audio/musicTracks';
import { soundEngine, type MusicPlayerSnapshot } from '../audio/soundEngine';
import type { UiStrings } from '../game/i18n';
import type { LanguageCode } from '../game/types';

interface MusicMiniPlayerProps {
  ui: UiStrings;
  language: LanguageCode;
  variant: 'menu' | 'desktop-hud' | 'mobile-hud';
}

export const MusicMiniPlayer: React.FC<MusicMiniPlayerProps> = ({ ui, language, variant }) => {
  const [snap, setSnap] = useState<MusicPlayerSnapshot>(() => soundEngine.getMusicSnapshot());
  const [expanded, setExpanded] = useState(false);
  const isRu = language === 'ru' || language === 'uk';

  useEffect(() => {
    return soundEngine.subscribeMusic(setSnap);
  }, []);

  const trackTitle = isRu ? snap.track.titleRu : snap.track.titleEn;
  const trackSituation = isRu ? snap.track.situationRu : snap.track.situationEn;

  if (variant === 'menu') {
    return (
      <div
        data-testid="music-menu-player"
        className="iron-panel-subtle rounded-xs p-1.5 space-y-1"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Disc3
              className={`w-3 h-3 shrink-0 text-[#ff8c38] ${snap.isPlaying ? 'animate-spin' : ''}`}
              style={snap.isPlaying ? { animationDuration: '5s' } : undefined}
            />
            <span className="text-[9.5px] font-display font-bold uppercase tracking-wider text-[#cbd5e1] truncate">
              {ui.musicPlayerTitle}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick(true);
                soundEngine.setCarouselEnabled(!snap.carouselEnabled);
              }}
              className={`px-1.5 py-0.5 rounded-xs text-[9px] font-mono-num border flex items-center gap-1 transition-colors ${
                snap.carouselEnabled
                  ? 'bg-[#84cc16]/12 border-[#a3e635]/50 text-[#a3e635]'
                  : 'bg-[#0c0f14]/80 border-white/15 text-[#848d99]'
              }`}
              title={ui.musicCarousel}
            >
              <Repeat className="w-2.5 h-2.5" />
              <span>{ui.musicCarousel}</span>
            </button>
            <span
              className={`px-1.5 py-0.5 rounded-xs text-[9px] font-mono-num font-bold ${
                snap.isPlaying
                  ? 'bg-[#a3e635]/15 text-[#a3e635]'
                  : 'bg-white/5 text-[#848d99]'
              }`}
            >
              {snap.isPlaying ? ui.musicPlayingTag : ui.musicPausedTag}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 bg-[#080a0e]/80 rounded-xs px-2 py-1 border border-white/10">
          <div className="min-w-0 flex items-baseline gap-1.5">
            <span className="text-[10.5px] font-bold text-[#e2e8f0] truncate">
              {snap.trackIndex + 1}/{MUSIC_TRACKS.length} · {trackTitle}
            </span>
            <span className="text-[9px] text-[#848d99] truncate hidden sm:inline">{trackSituation}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick(true);
                soundEngine.prevTrack(true);
              }}
              aria-label="Previous track"
              className="iron-btn rounded-xs p-0.5"
            >
              <SkipBack className="w-3 h-3 text-[#cbd5e1]" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick(true);
                soundEngine.toggleMusicPlayback(!snap.isAvailable);
              }}
              aria-label={snap.isPlaying ? 'Pause music' : 'Play music'}
              className="gold-btn rounded-xs p-0.5"
            >
              {snap.isPlaying ? (
                <Pause className="w-3 h-3 text-[#ff8c38]" />
              ) : (
                <Play className="w-3 h-3 text-[#ff8c38] fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick(true);
                soundEngine.nextTrack(true);
              }}
              aria-label="Next track"
              className="iron-btn rounded-xs p-0.5"
            >
              <SkipForward className="w-3 h-3 text-[#cbd5e1]" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
          {MUSIC_TRACKS.map((t, idx) => {
            const active = idx === snap.trackIndex;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick(true);
                  soundEngine.selectTrack(idx, true);
                }}
                className={`text-left rounded-xs px-1.5 py-0.5 text-[10px] transition-colors flex items-center justify-between gap-1 ${
                  active
                    ? 'bg-[#1a1f28]/90 border border-[#ff6b1a]/75 text-[#f3ede4] font-bold'
                    : 'bg-[#090c10]/70 border border-white/10 text-[#cbd5e1] hover:border-white/25 hover:text-[#f3ede4]'
                }`}
              >
                <span className="truncate">
                  {idx + 1}. {isRu ? t.titleRu : t.titleEn}
                </span>
                {active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ff6b1a] shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {!snap.isAvailable && (
          <div className="flex items-center justify-between gap-2 text-[9.5px] text-[#848d99] pt-1 border-t border-white/10">
            <span className="leading-tight">{ui.musicRepoMissingHint}</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick(true);
                soundEngine.toggleMusicPlayback(true);
              }}
              className="iron-btn rounded-xs px-1.5 py-0.5 text-[9.5px] shrink-0 flex items-center gap-1 text-[#cbd5e1]"
            >
              <RefreshCw className="w-2.5 h-2.5" />
              <span>{ui.musicCheckRepoBtn}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'desktop-hud') {
    return (
      <div
        data-testid="music-mini-player-desktop"
        className="hidden md:flex fixed top-16 right-4 z-20 flex-col items-end gap-1.5 pointer-events-auto"
      >
        <div className="hud-crt-glass hc-surface rounded-xs px-2 py-1 flex items-center gap-1.5 max-w-[260px]">
          <Disc3
            className={`w-3.5 h-3.5 shrink-0 text-[#94a3b8] ${snap.isPlaying ? 'animate-spin text-[#ff8c38]' : ''}`}
            style={snap.isPlaying ? { animationDuration: '5s' } : undefined}
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setExpanded((v) => !v);
            }}
            className="min-w-0 text-left flex-1"
            title={trackSituation}
          >
            <div className="text-[10px] font-medium text-[#d6dbe0] truncate leading-tight">
              {trackTitle}
            </div>
            <div className="text-[9px] text-[#848d99] truncate leading-tight">
              {snap.trackIndex + 1}/{MUSIC_TRACKS.length} · {snap.isPlaying ? ui.musicPlayingTag : ui.musicPausedTag}
            </div>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                soundEngine.prevTrack(true);
              }}
              aria-label="Previous track"
              className="iron-btn rounded-xs p-0.5"
            >
              <SkipBack className="w-3 h-3 text-[#cbd5e1]" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                soundEngine.toggleMusicPlayback(!snap.isAvailable);
              }}
              aria-label={snap.isPlaying ? 'Pause music' : 'Play music'}
              className="crane-switch-btn rounded-xs p-0.5 border-[#ff6b1a]/65"
            >
              {snap.isPlaying ? (
                <Pause className="w-3 h-3 text-[#ff8c38]" />
              ) : (
                <Play className="w-3 h-3 text-[#ff8c38] fill-current" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                soundEngine.nextTrack(true);
              }}
              aria-label="Next track"
              className="iron-btn rounded-xs p-0.5"
            >
              <SkipForward className="w-3 h-3 text-[#cbd5e1]" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setExpanded((v) => !v);
              }}
              aria-label={ui.musicPlayerTitle}
              className="iron-btn rounded-xs p-0.5"
            >
              <ListMusic className="w-3 h-3 text-[#94a3b8]" />
            </button>
          </div>
        </div>

        {expanded && (
          <div className="hud-crt-glass hc-surface rounded-xs p-1.5 w-56 space-y-1">
            <div className="flex items-center justify-between text-[9.5px] uppercase tracking-wider text-[#cbd5e1] font-bold">
              <span>{ui.musicPlayerTitle}</span>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setExpanded(false)}
                aria-label={ui.close}
                className="text-[#848d99] hover:text-[#d6dbe0]"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-0.5">
              {MUSIC_TRACKS.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    soundEngine.selectTrack(idx, true);
                    setExpanded(false);
                  }}
                  className={`w-full text-left px-1.5 py-0.5 rounded-xs text-[10.5px] truncate ${
                    idx === snap.trackIndex
                      ? 'bg-[#1a1f28]/90 text-[#f3ede4] font-bold border border-[#ff6b1a]/70'
                      : 'bg-[#090b0e]/75 text-[#cbd5e1] border border-white/10 hover:border-white/25'
                  }`}
                >
                  {idx + 1}. {isRu ? t.titleRu : t.titleEn}
                </button>
              ))}
            </div>
            {!snap.isAvailable && (
              <div className="text-[9px] text-[#848d99] leading-snug pt-1 border-t border-white/10">
                {ui.musicRepoMissingHint}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Mobile HUD variant: whisper-thin smoked chip right below top-right cluster
  return (
    <div
      data-testid="music-mini-player-mobile"
      className="flex md:hidden fixed top-[74px] right-2.5 z-20 flex-col items-end gap-1 pointer-events-auto"
    >
      <div className="hud-crt-glass hc-surface rounded-xs px-1.5 py-0.5 flex items-center gap-1 opacity-90">
        <button
          type="button"
          tabIndex={-1}
          onClick={() => soundEngine.toggleMusicPlayback(!snap.isAvailable)}
          aria-label={snap.isPlaying ? 'Pause music' : 'Play music'}
          className="text-[#ff8c38] p-0.5"
        >
          {snap.isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setExpanded((v) => !v)}
          className="text-[9px] font-medium text-[#cbd5e1] max-w-[78px] truncate"
        >
          {trackTitle}
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={() => soundEngine.nextTrack(true)}
          aria-label="Next track"
          className="text-[#848d99] p-0.5"
        >
          <SkipForward className="w-3 h-3" />
        </button>
      </div>

      {expanded && (
        <div className="hud-crt-glass hc-surface rounded-xs p-1.5 w-48 space-y-0.5">
          <div className="flex items-center justify-between text-[9.5px] font-bold text-[#cbd5e1]">
            <span>{ui.musicPlayerTitle}</span>
            <button type="button" tabIndex={-1} onClick={() => setExpanded(false)} aria-label={ui.close}>
              <X className="w-3 h-3 text-[#848d99]" />
            </button>
          </div>
          {MUSIC_TRACKS.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              tabIndex={-1}
              onClick={() => {
                soundEngine.selectTrack(idx, true);
                setExpanded(false);
              }}
              className={`w-full text-left px-1.5 py-0.5 rounded-xs text-[10px] truncate ${
                idx === snap.trackIndex
                  ? 'bg-[#1a1f28]/90 text-[#f3ede4] font-bold border border-[#ff6b1a]/70'
                  : 'bg-[#090b0e]/75 text-[#cbd5e1]'
              }`}
            >
              {idx + 1}. {isRu ? t.titleRu : t.titleEn}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
