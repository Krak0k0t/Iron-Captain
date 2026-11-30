import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, X } from 'lucide-react';
import { SUPPORTED_LANGUAGES, type UiStrings } from '../game/i18n';
import type {
  DifficultyLevel,
  GameSettings,
  GraphicsQuality,
  KeybindAction,
  LanguageCode,
} from '../game/types';
import { DEFAULT_KEYBINDINGS, paginateItems } from '../game/rules';
import { soundEngine } from '../audio/soundEngine';
import { MusicMiniPlayer } from './MusicMiniPlayer';

interface SettingsModalProps {
  ui: UiStrings;
  settings: GameSettings;
  isMobile?: boolean;
  onUpdateSettings: (next: GameSettings) => void;
  onClose: () => void;
}

const KEYBIND_LABELS: Array<{ action: KeybindAction; labelEn: string; labelRu: string }> = [
  { action: 'moveForward', labelEn: 'Forward', labelRu: 'Вперёд' },
  { action: 'moveBackward', labelEn: 'Backpedal', labelRu: 'Назад' },
  { action: 'strafeLeft', labelEn: 'Strafe L', labelRu: 'Влево' },
  { action: 'strafeRight', labelEn: 'Strafe R', labelRu: 'Вправо' },
  { action: 'jump', labelEn: 'Jump', labelRu: 'Прыжок' },
  { action: 'attack', labelEn: 'Strike', labelRu: 'Удар' },
  { action: 'dash', labelEn: 'Dash', labelRu: 'Рывок' },
  { action: 'skillCrane', labelEn: 'Crane', labelRu: 'Кран' },
  { action: 'skillGrapple', labelEn: 'Sling', labelRu: 'Стропа' },
  { action: 'skillSlam', labelEn: 'Weight', labelRu: 'Вес' },
  { action: 'interact', labelEn: 'Interact', labelRu: 'Действ.' },
  { action: 'pause', labelEn: 'Pause', labelRu: 'Пауза' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  ui,
  settings,
  isMobile = false,
  onUpdateSettings,
  onClose,
}) => {
  const [listeningAction, setListeningAction] = useState<KeybindAction | null>(null);
  const [mobilePage, setMobilePage] = useState(0);
  const [keybindSubPage, setKeybindSubPage] = useState(0);
  const isRu = settings.language === 'ru' || settings.language === 'uk';

  useEffect(() => {
    if (!listeningAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      soundEngine.playUiClick(true);
      onUpdateSettings({
        ...settings,
        keybindings: {
          ...settings.keybindings,
          [listeningAction]: e.code,
        },
      });
      setListeningAction(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [listeningAction, settings, onUpdateSettings]);

  const difficulties: Array<{ id: DifficultyLevel; label: string }> = [
    { id: 'story', label: ui.diffStory },
    { id: 'captain', label: ui.diffCaptain },
    { id: 'hardcore', label: ui.diffHardcore },
  ];

  const graphicsLevels: Array<{ id: GraphicsQuality; label: string }> = [
    { id: 'low', label: ui.gfxLow },
    { id: 'balanced', label: ui.gfxBalanced },
    { id: 'high', label: ui.gfxHigh },
    { id: 'cinematic', label: ui.gfxCinematic },
  ];

  const mobileTabs = [
    isRu ? 'Общие' : 'General',
    isRu ? 'Звук' : 'Audio',
    ui.language,
    isRu ? 'Клавиши' : 'Keys',
  ];

  const pagedKeybinds = paginateItems(KEYBIND_LABELS, keybindSubPage, 6);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-black/75">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ui.settings}
        className={`iron-panel rounded-sm max-w-3xl w-full flex flex-col overflow-hidden ${
          isMobile ? 'max-h-[94dvh]' : 'max-h-[90vh]'
        }`}
      >
        <div className="hazard-stripe-bar h-0.5 w-full shrink-0" />
        <div className="flex items-center justify-between border-b border-white/15 px-2.5 py-1.5">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="font-display text-sm sm:text-base font-bold tracking-wider text-[#ff8c38] truncate">
              {ui.settings}
            </h2>
            <span className="text-[9.5px] font-mono-num text-[#a3e635] shrink-0">
              {isMobile ? ui.autoModeMobileTag : ui.autoModeDesktopTag}
            </span>
          </div>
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

        {/* Text-line tabs with dividers on mobile */}
        {isMobile && (
          <div className="flex items-center gap-1 px-2.5 py-1 bg-[#090b0e]/85 border-b border-white/10 text-[11px]">
            {mobileTabs.map((label, idx) => (
              <React.Fragment key={label}>
                {idx > 0 && <span className="text-white/20 select-none">|</span>}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick(true);
                    setMobilePage(idx);
                  }}
                  className={`px-1.5 py-0.5 font-display font-bold uppercase tracking-wide truncate border-b transition-colors ${
                    mobilePage === idx
                      ? 'text-[#ff8c38] border-[#ff6b1a]'
                      : 'text-[#848d99] border-transparent hover:text-[#cbd5e1]'
                  }`}
                >
                  {label}
                </button>
              </React.Fragment>
            ))}
          </div>
        )}

        <div
          className={
            isMobile
              ? 'p-2 flex-1 flex flex-col justify-between gap-1.5 overflow-hidden'
              : 'p-2.5 overflow-y-auto iron-scroll divide-y divide-white/10'
          }
        >
          {/* Section 0: Difficulty + Graphics + Visual Toggles */}
          {(!isMobile || mobilePage === 0) && (
            <div className={isMobile ? 'space-y-1.5' : 'pb-2 space-y-1.5'}>
              <div className="grid grid-cols-1 sm:grid-cols-[1.25fr_1fr] gap-1.5">
                <div>
                  <div className="text-[9.5px] uppercase tracking-wider text-[#848d99] mb-0.5">
                    {ui.difficultyLabel}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {difficulties.map((d) => {
                      const active = settings.difficulty === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          title={d.label}
                          onClick={() => {
                            soundEngine.playUiClick(true);
                            onUpdateSettings({ ...settings, difficulty: d.id });
                          }}
                          className={`rounded-xs px-1 py-1 text-[10px] font-bold transition-colors truncate ${
                            active
                              ? 'bg-[#ff6b1a] text-[#0b0d10] border border-[#ff9f66]'
                              : 'iron-btn'
                          }`}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[9.5px] uppercase tracking-wider text-[#848d99] mb-0.5">
                    {ui.graphicsLabel}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {graphicsLevels.map((g) => {
                      const active = settings.graphics === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          title={g.label}
                          onClick={() => {
                            soundEngine.playUiClick(true);
                            onUpdateSettings({ ...settings, graphics: g.id });
                          }}
                          className={`rounded-xs px-1 py-1 text-[10px] font-bold transition-colors truncate ${
                            active
                              ? 'bg-[#84cc16] text-[#0b0d10] border border-[#bef264]'
                              : 'iron-btn'
                          }`}
                        >
                          {g.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Single-row UI Scale + Inline Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                <label className="grid grid-cols-[auto_34px_1fr] items-center gap-1.5 iron-panel-subtle rounded-xs px-2 py-1 text-[10.5px]">
                  <span className="font-bold text-[#d6dbe0] truncate">{ui.uiScaleLabel}:</span>
                  <span className="font-mono-num text-[#ff8c38] text-right">
                    {Math.round((settings.uiScale ?? 1) * 100)}%
                  </span>
                  <input
                    data-testid="settings-ui-scale"
                    type="range"
                    min={80}
                    max={150}
                    step={5}
                    value={Math.round((settings.uiScale ?? 1) * 100)}
                    onChange={(e) => {
                      soundEngine.playSliderRustle();
                      onUpdateSettings({ ...settings, uiScale: Number(e.target.value) / 100 });
                    }}
                    className="accent-[#ff6b1a] w-full min-w-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 text-[#cbd5e1] iron-panel-subtle rounded-xs px-2 py-1 text-[10.5px]">
                  <span className="font-bold text-[#d6dbe0] truncate" title={ui.crtHint}>
                    {ui.crtLabel}
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.crtScanlines}
                    onChange={(e) => {
                      soundEngine.playUiClick(true);
                      onUpdateSettings({ ...settings, crtScanlines: e.target.checked });
                    }}
                    className="accent-[#ff6b1a] w-3.5 h-3.5 shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 text-[#cbd5e1] iron-panel-subtle rounded-xs px-2 py-1 text-[10.5px]">
                  <span className="font-bold text-[#d6dbe0] truncate" title={ui.highContrastHint}>
                    {ui.highContrastLabel}
                  </span>
                  <input
                    data-testid="settings-high-contrast"
                    type="checkbox"
                    checked={settings.isHighContrast}
                    onChange={(e) => {
                      soundEngine.playUiClick(true);
                      onUpdateSettings({ ...settings, isHighContrast: e.target.checked });
                    }}
                    className="accent-[#ff6b1a] w-3.5 h-3.5 shrink-0"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Section 1: Audio Mix + Polina L. Music Deck (Parameter + Value on same line) */}
          {(!isMobile || mobilePage === 1) && (
            <div className={isMobile ? 'space-y-1.5' : 'py-2 space-y-1.5'}>
              <div className="text-[9.5px] uppercase tracking-wider text-[#848d99]">
                {ui.audioLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 iron-panel-subtle rounded-xs p-1.5">
                {[
                  { key: 'musicVolume' as const, label: ui.musicVol, val: settings.musicVolume },
                  { key: 'sfxVolume' as const, label: ui.sfxVol, val: settings.sfxVolume },
                  { key: 'ambientVolume' as const, label: ui.ambientVol, val: settings.ambientVolume },
                ].map((s) => (
                  <label
                    key={s.key}
                    className="grid grid-cols-[minmax(68px,auto)_32px_1fr] items-center gap-1.5 text-[10.5px] px-1"
                  >
                    <span className="text-[#cbd5e1] truncate">{s.label}:</span>
                    <span className="font-mono-num text-[#ff8c38] text-right">
                      {Math.round(s.val * 100)}%
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(s.val * 100)}
                      onChange={(e) => {
                        soundEngine.playSliderRustle();
                        onUpdateSettings({
                          ...settings,
                          [s.key]: Number(e.target.value) / 100,
                        });
                      }}
                      className="accent-[#ff6b1a] w-full min-w-0"
                    />
                  </label>
                ))}
              </div>

              <MusicMiniPlayer ui={ui} language={settings.language} variant="menu" />
            </div>
          )}

          {/* Section 2: 16 Languages */}
          {(!isMobile || mobilePage === 2) && (
            <div className={isMobile ? 'space-y-1' : 'py-2 space-y-1'}>
              <div className="text-[9.5px] uppercase tracking-wider text-[#848d99]">
                {ui.language} (16)
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1">
                {SUPPORTED_LANGUAGES.map((l) => {
                  const active = settings.language === l.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick(true);
                        onUpdateSettings({ ...settings, language: l.code as LanguageCode });
                      }}
                      className={`rounded-xs px-1.5 py-1 text-[10.5px] font-medium truncate transition-colors ${
                        active ? 'gold-btn font-bold' : 'iron-btn'
                      }`}
                    >
                      {l.nativeName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 3: Keybindings */}
          {(!isMobile || mobilePage === 3) && (
            <div className={isMobile ? 'space-y-1' : 'pt-2 space-y-1'}>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[9.5px] uppercase tracking-wider text-[#848d99]">
                  {ui.keybindsLabel}
                </span>
                <div className="flex items-center gap-1">
                  {isMobile && pagedKeybinds.totalPages > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiClick(true);
                        setKeybindSubPage((p) => (p + 1) % pagedKeybinds.totalPages);
                      }}
                      className="iron-btn rounded-xs px-1.5 py-0.5 text-[10px] font-mono-num"
                    >
                      {pagedKeybinds.page + 1}/{pagedKeybinds.totalPages} · {ui.nextPageBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick(true);
                      onUpdateSettings({ ...settings, keybindings: { ...DEFAULT_KEYBINDINGS } });
                    }}
                    className="iron-btn rounded-xs px-2 py-0.5 text-[10px] flex items-center gap-1"
                  >
                    <RotateCcw className="w-2.5 h-2.5 text-[#ff6b1a]" />
                    <span>{ui.resetDefaults}</span>
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 text-[#cbd5e1] iron-panel-subtle rounded-xs px-2 py-1 text-[10.5px]">
                <span className="truncate">{ui.rmbJumpHint}</span>
                <input
                  type="checkbox"
                  checked={settings.rmbJumpTap}
                  onChange={(e) => {
                    soundEngine.playUiClick(true);
                    onUpdateSettings({ ...settings, rmbJumpTap: e.target.checked });
                  }}
                  className="accent-[#ff6b1a] w-3.5 h-3.5 shrink-0"
                />
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                {(isMobile ? pagedKeybinds.items : KEYBIND_LABELS).map((item) => {
                  const isListening = listeningAction === item.action;
                  return (
                    <div
                      key={item.action}
                      className="flex items-center justify-between gap-1 iron-panel-subtle rounded-xs px-2 py-0.5 text-[10.5px]"
                    >
                      <span className="text-[#cbd5e1] truncate">{isRu ? item.labelRu : item.labelEn}</span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiClick(true);
                          setListeningAction(item.action);
                        }}
                        className={`px-1.5 py-0.5 rounded-xs font-mono-num text-[9.5px] min-w-[56px] text-center shrink-0 ${
                          isListening ? 'gold-btn font-bold' : 'iron-btn'
                        }`}
                      >
                        {isListening ? ui.pressAnyKey : settings.keybindings[item.action]}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {isMobile && (
            <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10">
              <button
                type="button"
                disabled={mobilePage === 0}
                onClick={() => {
                  soundEngine.playUiClick(true);
                  setMobilePage((p) => Math.max(0, p - 1));
                }}
                className="iron-btn rounded-xs px-2.5 py-1 text-[11px] flex items-center gap-1 disabled:opacity-40"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>{ui.prevPageBtn}</span>
              </button>
              <span className="font-mono-num text-[10px] text-[#cbd5e1]">
                {mobilePage + 1}/{mobileTabs.length}
              </span>
              {mobilePage < mobileTabs.length - 1 ? (
                <button
                  type="button"
                  data-testid="settings-next-btn"
                  onClick={() => {
                    soundEngine.playUiClick(true);
                    setMobilePage((p) => Math.min(mobileTabs.length - 1, p + 1));
                  }}
                  className="gold-btn rounded-xs px-2.5 py-1 text-[11px] font-bold flex items-center gap-1"
                >
                  <span>{ui.nextPageBtn}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick(true);
                    onClose();
                  }}
                  className="gold-btn rounded-xs px-2.5 py-1 text-[11px] font-bold"
                >
                  {ui.close}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
