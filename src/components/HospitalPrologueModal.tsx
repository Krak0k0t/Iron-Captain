import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, ArrowLeft, ArrowRight, Smartphone, Wrench } from 'lucide-react';
import type { UiStrings } from '../game/i18n';
import type { LanguageCode } from '../game/types';
import { evaluateCraneBalanceDrop } from '../game/rules';
import { soundEngine } from '../audio/soundEngine';

interface HospitalPrologueModalProps {
  ui: UiStrings;
  language: LanguageCode;
  isMobile?: boolean;
  onEnterHydrogen: (calibrationBonusAK: number) => void;
}

export const HospitalPrologueModal: React.FC<HospitalPrologueModalProps> = ({
  ui,
  language,
  isMobile = false,
  onEnterHydrogen,
}) => {
  const isRu = language === 'ru' || language === 'uk';
  const [ticketNow, setTicketNow] = useState(41);
  const [balanceVal, setBalanceVal] = useState(50);
  const [hoistsAttempted, setHoistsAttempted] = useState(0);
  const [hoistsLocked, setHoistsLocked] = useState(0);
  const [lastResult, setLastResult] = useState<'idle' | 'locked' | 'tipped'>('idle');
  const [smsArrived, setSmsArrived] = useState(false);
  const [mobileStep, setMobileStep] = useState<0 | 1>(0);

  useEffect(() => {
    const start = performance.now();
    const raf = { id: 0 };
    const step = (now: number) => {
      const sec = (now - start) / 1000;
      const val = Math.round(50 + Math.sin(sec * 2.4) * 46);
      setBalanceVal(val);
      raf.id = requestAnimationFrame(step);
    };
    raf.id = requestAnimationFrame(step);

    const queueTimer = window.setInterval(() => {
      setTicketNow((prev) => (prev < 47 ? prev + 1 : prev));
    }, 1800);

    const smsTimer = window.setTimeout(() => {
      setSmsArrived(true);
    }, 4500);

    return () => {
      cancelAnimationFrame(raf.id);
      window.clearInterval(queueTimer);
      window.clearTimeout(smsTimer);
    };
  }, []);

  const handleTestHoist = () => {
    soundEngine.unlock();
    const evalRes = evaluateCraneBalanceDrop(balanceVal);
    setHoistsAttempted((c) => c + 1);
    if (evalRes.stable) {
      soundEngine.playInteractChime();
      setHoistsLocked((c) => c + 1);
      setLastResult('locked');
    } else {
      soundEngine.playHurt();
      setLastResult('tipped');
    }
    if (!smsArrived) {
      window.setTimeout(() => setSmsArrived(true), 450);
    }
  };

  const trialBonusAK = hoistsLocked * 10000;

  const corridorText = isRu
    ? 'Холодный линолеум больничного коридора. Спина ноет в пояснице L4–L5 — но на треснувшем экране телефона уже крутится «Водород». Дед оставил схемы крана.'
    : 'Fluorescent flicker over cold linoleum. Your L4–L5 spine burns—yet on a cracked phone screen, the Hydrogen trial client hums with Grandpa’s crane schematics.';

  const phoneCard = (
    <div className="iron-panel-subtle rounded-xs p-2 flex flex-col justify-between gap-1.5 border border-[#84cc16]/30">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#a3e635] truncate">
            <Smartphone className="w-3 h-3 shrink-0" />
            <span className="truncate">{ui.hospPhoneTitle}</span>
          </span>
        </div>
        <p className="text-[10.5px] text-[#848d99] leading-tight">{ui.hospPhoneHint}</p>

        {/* Compact Live Counterweight Gauge */}
        <div>
          <div className="flex items-center justify-between text-[9.5px] font-mono-num mb-0.5">
            <span className="text-[#848d99]">{ui.hospBalanceLabel}</span>
            <span
              className={
                balanceVal >= 28 && balanceVal <= 72 ? 'text-[#a3e635] font-bold' : 'text-[#ff6b1a] font-bold'
              }
            >
              {balanceVal}% · {balanceVal >= 28 && balanceVal <= 72 ? 'SAFE' : 'TIP'}
            </span>
          </div>
          <div className="relative h-3 rounded-xs bg-[#080a0d] border border-[#49525e] overflow-hidden">
            <div
              className="absolute inset-y-0 bg-[#84cc16]/20 border-x border-[#a3e635]/60"
              style={{ left: '28%', width: '44%' }}
            />
            <div
              className={`absolute top-0 bottom-0 w-1.5 -translate-x-1/2 transition-none ${
                balanceVal >= 28 && balanceVal <= 72 ? 'bg-[#a3e635]' : 'bg-[#ff6b1a]'
              }`}
              style={{ left: `${balanceVal}%` }}
            />
          </div>
        </div>

        {lastResult !== 'idle' && (
          <div
            className={`text-[10px] font-mono-num font-bold leading-tight ${
              lastResult === 'locked' ? 'text-[#a3e635]' : 'text-[#ef4444]'
            }`}
          >
            {lastResult === 'locked'
              ? isRu
                ? `ЗАФИКСИРОВАНО (${hoistsLocked}) · +${trialBonusAK.toLocaleString()} AK`
                : `LOCKED (${hoistsLocked}) · +${trialBonusAK.toLocaleString()} AK`
              : isRu
                ? 'ПЕРЕКОС! Лови [28–72].'
                : 'TIPPED! Catch [28–72].'}
          </div>
        )}
      </div>

      <button
        type="button"
        data-testid="hosp-test-hoist-btn"
        onClick={handleTestHoist}
        className="crane-switch-btn rounded-xs px-2.5 py-1 text-[11px] font-display font-bold uppercase tracking-wider text-[#d6dbe0] flex items-center justify-center gap-1.5"
      >
        <Wrench className="w-3 h-3 text-[#ff6b1a]" />
        <span>{ui.hospTestHoistBtn}</span>
      </button>
    </div>
  );

  const smsCard = (
    <div
      className={`rounded-xs p-2 border flex flex-col justify-between gap-1.5 transition-all duration-300 ${
        smsArrived
          ? 'iron-panel-subtle border-[#ef4444]/60'
          : 'bg-[#0b0d10]/70 border-white/10 opacity-85'
      }`}
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#ef4444]">
            <AlertTriangle className="w-3 h-3 shrink-0" />
            {ui.realPhoneTag}
          </span>
          <span className="font-mono-num text-[9.5px] text-[#848d99]">
            {smsArrived ? 'SMS · NOW' : 'WAIT...'}
          </span>
        </div>

        {smsArrived || isMobile ? (
          <>
            <div className="font-display font-bold text-xs text-[#ff8c38] leading-tight">
              {ui.hospDoctorAlertTitle}
            </div>
            <p className="text-[10.5px] leading-snug text-[#d6dbe0]">
              {ui.hospDoctorAlertBody}
            </p>
          </>
        ) : (
          <p className="text-[10.5px] leading-snug text-[#848d99]">
            {isRu
              ? 'Проверь строповку на пробном кране, пока регистратура обрабатывает направление №089...'
              : 'Test the counterweight rig on the trial screen while the clinic registry processes referral #089...'}
          </p>
        )}
      </div>

      <div className="text-[10px] leading-tight text-[#ff8c38] border-t border-white/10 pt-1">
        {ui.hospChoiceLine}
      </div>
    </div>
  );

  return (
    <div
      data-testid="hospital-prologue-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#07090c]/92"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ui.hospTitle}
        className={`iron-panel rounded-sm max-w-2xl w-full flex flex-col overflow-hidden ${
          isMobile ? 'max-h-[94dvh]' : 'max-h-[90vh]'
        }`}
      >
        <div className="hazard-stripe-bar h-0.5 w-full shrink-0" />

        {isMobile ? (
          <div className="p-2 flex flex-col justify-between gap-1.5 overflow-hidden">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/10">
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-[#848d99]">
                  <Activity className="w-2.5 h-2.5 text-[#ef4444] animate-pulse shrink-0" />
                  <span className="truncate">{ui.realWorldTag}</span>
                </div>
                <h2 className="font-display text-xs font-bold tracking-wide text-[#d6dbe0] truncate leading-tight">
                  {ui.hospTitle}
                </h2>
              </div>
              <div className="iron-panel-subtle rounded-xs px-1.5 py-0.5 shrink-0 font-mono-num text-[10px]">
                <span className="text-[#a3e635]">#0{ticketNow}</span>
                <span className="text-[#64748b] mx-0.5">/</span>
                <span className="text-[#ef4444]">#089</span>
              </div>
            </div>

            {mobileStep === 0 ? (
              <>
                <p className="text-[10.5px] leading-snug text-[#b8c0ca]">{corridorText}</p>
                {phoneCard}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                  <span className="text-[10px] font-mono-num text-[#848d99]">1/2</span>
                  <button
                    type="button"
                    data-testid="hosp-next-step-btn"
                    onClick={() => {
                      soundEngine.playUiClick(true);
                      setSmsArrived(true);
                      setMobileStep(1);
                    }}
                    className="gold-btn rounded-xs px-3 py-1 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1"
                  >
                    <span>{ui.nextPageBtn}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </>
            ) : (
              <>
                {smsCard}
                <div className="text-[10px] font-mono-num text-[#a3e635] text-center">
                  {hoistsAttempted > 0
                    ? isRu
                      ? `Бонус: +${trialBonusAK.toLocaleString()} AK`
                      : `Bonus: +${trialBonusAK.toLocaleString()} AK`
                    : isRu
                      ? 'Окно: 10 мес. · Цель: 2 300 000 AK'
                      : 'Window: 10 mo · Target: 2,300,000 AK'}
                </div>
                <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick(true);
                      setMobileStep(0);
                    }}
                    className="iron-btn rounded-xs px-2.5 py-1 text-[11px] font-medium flex items-center gap-1 shrink-0"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>{ui.prevPageBtn}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="hosp-enter-hydrogen-btn"
                    onClick={() => {
                      soundEngine.playStartHorn();
                      onEnterHydrogen(trialBonusAK);
                    }}
                    className="gold-btn flex-1 rounded-xs px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1"
                  >
                    <span className="truncate">{ui.hospEnterHydrogenBtn}</span>
                    <ArrowRight className="w-3 h-3 shrink-0" />
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="p-3 space-y-2 overflow-y-auto iron-scroll">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[#848d99]">
                  <Activity className="w-3 h-3 text-[#ef4444] animate-pulse" />
                  <span>{ui.realWorldTag}</span>
                </div>
                <h2 className="font-display text-base font-bold tracking-wide text-[#d6dbe0] leading-tight">
                  {ui.hospTitle}
                </h2>
              </div>

              <div className="iron-panel-subtle rounded-xs px-2.5 py-1 flex items-center gap-3 font-mono-num text-xs shrink-0">
                <span className="text-[#848d99] text-[10px] uppercase">{ui.hospQueueLabel}:</span>
                <span className="text-[#a3e635]">
                  {ui.hospTicketNow}: <strong>#0{ticketNow}</strong>
                </span>
                <span className="text-[#ef4444]">
                  {ui.hospTicketYours}: <strong>#089</strong>
                </span>
              </div>
            </div>

            <p className="text-xs leading-snug text-[#b8c0ca]">{corridorText}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {phoneCard}
              {smsCard}
            </div>

            <div className="flex flex-row items-center justify-between gap-2 pt-1.5 border-t border-white/10">
              <div className="text-[11px] font-mono-num text-[#848d99]">
                {hoistsAttempted > 0
                  ? isRu
                    ? `Стартовый бонус с телефона: +${trialBonusAK.toLocaleString()} AK`
                    : `Phone trial credit: +${trialBonusAK.toLocaleString()} AK`
                  : isRu
                    ? 'Окно операции: 10 месяцев · Цель: 2 300 000 AK'
                    : 'Surgical Window: 10 months · Target: 2,300,000 AK'}
              </div>

              <button
                type="button"
                data-testid="hosp-enter-hydrogen-btn"
                onClick={() => {
                  soundEngine.playStartHorn();
                  onEnterHydrogen(trialBonusAK);
                }}
                className="gold-btn rounded-xs px-3.5 py-1 font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <span>{ui.hospEnterHydrogenBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
