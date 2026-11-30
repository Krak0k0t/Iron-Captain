import type {
  AlmanacId,
  AmmoType,
  CampaignFlags,
  CampaignSave,
  ChapterId,
  DifficultyLevel,
  EndingId,
  Keybindings,
  PartyMemberId,
  PartyState,
  RelicBonuses,
} from './types';

export const CHAPTER_ORDER: ChapterId[] = [
  'prolog',
  '1_1',
  '1_2',
  '1_3',
  '2_1',
  '2_2',
  '2_3',
  '3_1',
  '3_2',
  '3_3',
  '4_1',
  '4_2',
];

export const DEFAULT_KEYBINDINGS: Keybindings = {
  moveForward: 'KeyW',
  moveBackward: 'KeyS',
  strafeLeft: 'KeyA',
  strafeRight: 'KeyD',
  jump: 'Space',
  attack: 'KeyF',
  dash: 'ShiftLeft',
  skillCrane: 'Digit1',
  skillGrapple: 'Digit2',
  skillSlam: 'Digit3',
  interact: 'KeyE',
  pause: 'Escape',
};

export function createInitialSave(): CampaignSave {
  return {
    version: 1,
    currentChapter: 'prolog',
    unlockedChapters: ['prolog'],
    completedChapters: [],
    rewards: {},
    capitalAK: 12000,
    lockedRealAK: 0,
    surgeryTargetAK: 2300000,
    windowWeeks: 40, // 10 months
    stakePercent: 18,
    fatigue: 0,
    party: {
      yaga: 58,
      nail: 52,
      ledger: 55,
      grandpa: 60,
      theo: 45,
    },
    unlockedAlmanac: ['crane_moment'],
    unlockedLore: [],
    flags: {
      theoJoined: false,
      archiveRecovered: false,
      gatewayFrozen: false,
      captainContractSigned: false,
      finalCranePerfect: false,
      yagaUltimatumTriggered: false,
      grandpaShipyardUpgraded: false,
    },
    bestScore: 0,
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatWindowWeeks(weeks: number): { months: number; remWeeks: number } {
  const safe = Math.max(0, Math.round(weeks));
  return {
    months: Math.floor(safe / 4),
    remWeeks: safe % 4,
  };
}

export function applyPartyApproval(
  party: PartyState,
  deltas?: Partial<PartyState>,
): PartyState {
  if (!deltas) return party;
  return {
    yaga: clamp(party.yaga + (deltas.yaga ?? 0), 0, 100),
    nail: clamp(party.nail + (deltas.nail ?? 0), 0, 100),
    ledger: clamp(party.ledger + (deltas.ledger ?? 0), 0, 100),
    grandpa: clamp(party.grandpa + (deltas.grandpa ?? 0), 0, 100),
    theo: clamp(party.theo + (deltas.theo ?? 0), 0, 100),
  };
}

export function getAveragePartyApproval(party: PartyState, includeTheo: boolean): number {
  const members: PartyMemberId[] = includeTheo
    ? ['yaga', 'nail', 'ledger', 'grandpa', 'theo']
    : ['yaga', 'nail', 'ledger', 'grandpa'];
  const sum = members.reduce((acc, id) => acc + party[id], 0);
  return Math.round(sum / members.length);
}

export function isPartyCouncilRevolting(party: PartyState, includeTheo: boolean): boolean {
  return getAveragePartyApproval(party, includeTheo) < 30;
}

export interface ReinvestResult {
  save: CampaignSave;
  netLockedGain: number;
  blockedByGateway: boolean;
}

/**
 * Applies the dual-economy Profit-Gateway lock-in or fleet reinvestment decision.
 * Profit-Gateway takes a 15% fee unless frozen in Act III.
 */
export function applyReinvestOrLock(
  save: CampaignSave,
  mode: 'lock' | 'reinvest',
  amount: number,
): ReinvestResult {
  const spend = clamp(Math.round(amount), 0, save.capitalAK);
  if (mode === 'lock') {
    if (save.flags.gatewayFrozen) {
      return {
        save: { ...save },
        netLockedGain: 0,
        blockedByGateway: true,
      };
    }
    const net = Math.round(spend * 0.85); // 15% Profit-Gateway commission
    const extraWeeks = Math.floor(net / 350000);
    return {
      save: {
        ...save,
        capitalAK: save.capitalAK - spend,
        lockedRealAK: save.lockedRealAK + net,
        stakePercent: clamp(save.stakePercent - 12, 5, 100),
        windowWeeks: clamp(save.windowWeeks + extraWeeks, 1, 48),
      },
      netLockedGain: net,
      blockedByGateway: false,
    };
  }

  // Reinvest grows stake & future yield capacity
  const stakeGain = Math.min(24, Math.max(6, Math.round(spend / 80000)));
  return {
    save: {
      ...save,
      capitalAK: save.capitalAK - spend,
      stakePercent: clamp(save.stakePercent + stakeGain, 5, 100),
      // Reinvesting unlocks higher contract yield on next chapter
      windowWeeks: clamp(save.windowWeeks - 1, 1, 48),
    },
    netLockedGain: 0,
    blockedByGateway: false,
  };
}

/**
 * Unlocks next chapter without erasing any already unlocked future chapters or rewards.
 */
export function completeChapterAndUnlockNext(
  save: CampaignSave,
  chapterId: ChapterId,
  rewardTag?: string,
): CampaignSave {
  const idx = CHAPTER_ORDER.indexOf(chapterId);
  const nextId = idx >= 0 && idx + 1 < CHAPTER_ORDER.length ? CHAPTER_ORDER[idx + 1] : null;

  const completed = save.completedChapters.includes(chapterId)
    ? save.completedChapters
    : [...save.completedChapters, chapterId];

  const unlocked =
    nextId && !save.unlockedChapters.includes(nextId)
      ? [...save.unlockedChapters, nextId]
      : [...save.unlockedChapters];

  const prevRewards = save.rewards[chapterId] ?? [];
  const nextRewards =
    rewardTag && !prevRewards.includes(rewardTag)
      ? { ...save.rewards, [chapterId]: [...prevRewards, rewardTag] }
      : save.rewards;

  return {
    ...save,
    completedChapters: completed,
    unlockedChapters: unlocked,
    rewards: nextRewards,
  };
}

/**
 * Launches a selected chapter safely while preserving all future unlocked chapters and rewards.
 */
export function startSelectedChapterSave(
  save: CampaignSave,
  chapterId: ChapterId,
  minCapitalForChapter: number,
  baselineWindowWeeks: number,
): CampaignSave {
  return {
    ...save,
    currentChapter: chapterId,
    capitalAK: Math.max(save.capitalAK, minCapitalForChapter),
    windowWeeks: Math.max(save.windowWeeks, Math.min(baselineWindowWeeks, save.windowWeeks)),
  };
}

export function unlockAlmanacEntry(
  list: AlmanacId[],
  entry?: AlmanacId,
): AlmanacId[] {
  if (!entry || list.includes(entry)) return list;
  return [...list, entry];
}

export function updateFlags(
  flags: CampaignFlags,
  patch?: Partial<CampaignFlags>,
): CampaignFlags {
  if (!patch) return flags;
  return { ...flags, ...patch };
}

/**
 * Computes camera-relative horizontal movement vector on XZ plane (Three.js right-handed coords).
 * Camera yaw = 0 looks toward -Z (forward = (-sin(yaw), 0, -cos(yaw))).
 * Right vector = (cos(yaw), 0, -sin(yaw)).
 */
export function computeCameraMovementVector(
  cameraYaw: number,
  forwardInput: number, // +1 for W, -1 for S
  rightInput: number,   // +1 for D (strafe right), -1 for A (strafe left)
): { x: number; z: number; speedScale: number } {
  const fwdX = -Math.sin(cameraYaw);
  const fwdZ = -Math.cos(cameraYaw);
  const rightX = Math.cos(cameraYaw);
  const rightZ = -Math.sin(cameraYaw);

  // Backpedal (S) moves slower than forward/strafe
  const effectiveFwd = forwardInput < 0 ? forwardInput * 0.62 : forwardInput;

  const rx = fwdX * effectiveFwd + rightX * rightInput;
  const rz = fwdZ * effectiveFwd + rightZ * rightInput;
  const len = Math.hypot(rx, rz);
  if (len < 1e-5) {
    return { x: 0, z: 0, speedScale: 0 };
  }
  const speedScale = forwardInput < 0 && rightInput === 0 ? 0.62 : 1.0;
  return {
    x: rx / len,
    z: rz / len,
    speedScale,
  };
}

export function computeCombatDamage(
  baseDamage: number,
  difficulty: DifficultyLevel,
  isFromPlayer: boolean,
  isCraneMoment = false,
): number {
  const diffMult =
    difficulty === 'story'
      ? isFromPlayer
        ? 1.35
        : 0.6
      : difficulty === 'hardcore'
        ? isFromPlayer
          ? 0.85
          : 1.45
        : 1.0;
  const craneMult = isCraneMoment ? 2.4 : 1.0;
  return Math.max(1, Math.round(baseDamage * diffMult * craneMult));
}

export function calculateEnding(save: CampaignSave): EndingId {
  const totalFunds = save.lockedRealAK + (save.flags.gatewayFrozen ? 0 : save.capitalAK * 0.85);
  const avgApproval = getAveragePartyApproval(save.party, save.flags.theoJoined);

  // E5 (Secret): Forgave Theo + Perfect Final Crane Moment + Archive Recovered
  if (
    save.flags.theoChoice === 'forgive' &&
    save.flags.finalCranePerfect &&
    save.flags.archiveRecovered &&
    !save.flags.captainContractSigned
  ) {
    return 'E5';
  }

  // E1: Signed Captain's Contract & high capital
  if (save.flags.captainContractSigned && (save.capitalAK + save.lockedRealAK) >= 1800000) {
    return 'E1';
  }

  // E2: Archive delivered + strong party + enough capital for discounted surgery
  if (save.flags.archiveRecovered && avgApproval >= 55 && (save.capitalAK + save.lockedRealAK) >= 1400000) {
    return 'E2';
  }

  // E3: Archive lost / vengeance route with Nail
  if (!save.flags.archiveRecovered && save.party.nail >= 50 && save.flags.theoChoice === 'kick') {
    return 'E3';
  }

  // E4: Critical Window or insufficient funds — party pools money to keep Artem alive
  if (totalFunds < save.surgeryTargetAK || save.windowWeeks <= 4) {
    return 'E4';
  }

  return 'E2';
}

export function getOwnedRelics(save: Pick<CampaignSave, 'rewards'>): string[] {
  const set = new Set<string>();
  for (const list of Object.values(save.rewards)) {
    if (Array.isArray(list)) {
      for (const r of list) set.add(r);
    }
  }
  return Array.from(set);
}

/**
 * Translates Catalogued Relics into concrete combat/navigation buffs & sector bypass routes.
 */
export function computeRelicBonuses(save: Pick<CampaignSave, 'rewards'>): RelicBonuses {
  const owned = getOwnedRelics(save);
  const has = (id: string) => owned.includes(id);

  let moveSpeedMult = 1.0;
  let maxHpBonus = 0;
  let craneCooldownMult = 1.0;
  let craneDamageMult = 1.0;
  let craneRadiusBonus = 0;
  let grappleCooldownMult = 1.0;
  let slamCooldownMult = 1.0;
  let interactRangeBonus = 0;
  let bonusAkMult = 1.0;
  const unlockedBypasses: string[] = [];

  if (has('dispatch_badge')) {
    interactRangeBonus += 0.9;
    bonusAkMult += 0.25;
    unlockedBypasses.push('dispatch_chute');
  }
  if (has('hand_truck')) {
    moveSpeedMult += 0.16;
    maxHpBonus += 15;
    unlockedBypasses.push('freight_ramp');
  }
  if (has('gantry_key')) {
    craneCooldownMult *= 0.76;
    craneDamageMult += 0.25;
    craneRadiusBonus += 1.4;
    unlockedBypasses.push('overhead_gantry');
  }
  if (has('polina_deed')) {
    grappleCooldownMult *= 0.8;
    maxHpBonus += 15;
    unlockedBypasses.push('polina_mooring');
  }
  if (has('auction_cipher')) {
    bonusAkMult += 0.25;
    slamCooldownMult *= 0.85;
  }
  if (has('tournament_pennant')) {
    slamCooldownMult *= 0.82;
    moveSpeedMult += 0.08;
  }
  if (has('abyssal_pass')) {
    maxHpBonus += 20;
    unlockedBypasses.push('caisson_seam');
  }
  if (has('centurion_manifest')) {
    grappleCooldownMult *= 0.85;
    craneDamageMult += 0.15;
  }
  if (has('broadcast_clip')) {
    bonusAkMult += 0.2;
  }
  if (has('atlas_archive')) {
    craneCooldownMult *= 0.88;
    slamCooldownMult *= 0.88;
    unlockedBypasses.push('archive_backdoor');
  }
  if (has('crew_oath')) {
    maxHpBonus += 25;
    moveSpeedMult += 0.06;
  }
  if (has('iron_crown')) {
    craneDamageMult += 0.2;
    grappleCooldownMult *= 0.85;
  }

  return {
    moveSpeedMult: Number(moveSpeedMult.toFixed(2)),
    maxHpBonus,
    craneCooldownMult: Number(craneCooldownMult.toFixed(2)),
    craneDamageMult: Number(craneDamageMult.toFixed(2)),
    craneRadiusBonus: Number(craneRadiusBonus.toFixed(2)),
    grappleCooldownMult: Number(grappleCooldownMult.toFixed(2)),
    slamCooldownMult: Number(slamCooldownMult.toFixed(2)),
    interactRangeBonus: Number(interactRangeBonus.toFixed(2)),
    bonusAkMult: Number(bonusAkMult.toFixed(2)),
    unlockedBypasses,
    ownedRelics: owned,
  };
}

export function computeComboMultiplier(comboCount: number): number {
  if (comboCount <= 1) return 1.0;
  return Number(Math.min(2.5, 1 + (comboCount - 1) * 0.15).toFixed(2));
}

export function computeOverchargeBonus(
  baseDamage: number,
  energy: number,
): { damage: number; overcharged: boolean; energyCost: number } {
  if (energy >= 80) {
    return {
      damage: Math.round(baseDamage * 1.25),
      overcharged: true,
      energyCost: 35,
    };
  }
  return {
    damage: baseDamage,
    overcharged: false,
    energyCost: 0,
  };
}

export function computeDashVector(
  moveX: number,
  moveZ: number,
  playerYaw: number,
): { x: number; z: number } {
  const len = Math.hypot(moveX, moveZ);
  if (len > 0.05) {
    return { x: moveX / len, z: moveZ / len };
  }
  return { x: -Math.sin(playerYaw), z: -Math.cos(playerYaw) };
}

export function unlockLoreEntry(
  list: ChapterId[] | undefined,
  chapterId?: ChapterId,
): ChapterId[] {
  const current = Array.isArray(list) ? list : [];
  if (!chapterId || current.includes(chapterId)) return current;
  return [...current, chapterId];
}

export function computeSubQuestBonus(triggerCount: number): number {
  if (triggerCount <= 0) return 0;
  return Math.min(25000, Math.round(triggerCount * 5000));
}

/**
 * Evaluates engineering counterweight rigging stability when hoisting/dropping a suspended beam.
 * Center sweet spot is [28..72] out of 100.
 */
export function evaluateCraneBalanceDrop(balanceVal: number): {
  stable: boolean;
  bonusMult: number;
  label: 'LOCKED' | 'TILTED';
} {
  const clamped = clamp(balanceVal, 0, 100);
  const offset = Math.abs(clamped - 50);
  if (offset <= 22) {
    return {
      stable: true,
      bonusMult: offset <= 10 ? 1.5 : 1.25,
      label: 'LOCKED',
    };
  }
  return {
    stable: false,
    bonusMult: 0.75,
    label: 'TILTED',
  };
}

/**
 * Generates deterministic Twin-4 Futures commodities reacting to Stake volatility.
 */
export function generateTwin4Ticker(stakePercent: number, tickIndex: number): Array<{
  symbol: string;
  price: number;
  deltaPct: number;
}> {
  const volFactor = 0.6 + (clamp(stakePercent, 5, 100) / 100) * 1.4;
  const wave = (seed: number) => Math.sin((tickIndex + seed) * 0.85) * volFactor;
  return [
    {
      symbol: 'H2-CELL',
      price: Math.round(420 + wave(1) * 34),
      deltaPct: Number((wave(1) * 4.8).toFixed(1)),
    },
    {
      symbol: 'SLING-FE',
      price: Math.round(185 + wave(2.4) * 19),
      deltaPct: Number((wave(2.4) * 5.6).toFixed(1)),
    },
    {
      symbol: 'CRANE-TON',
      price: Math.round(910 + wave(4.1) * 62),
      deltaPct: Number((wave(4.1) * 3.9).toFixed(1)),
    },
    {
      symbol: 'GATE-FEE',
      price: 15,
      deltaPct: stakePercent > 65 ? 2.5 : 0.0,
    },
  ];
}

/**
 * Adaptive PC <-> Mobile device check:
 * - Narrow screens (< 768px) or phone landscape (<= 520px height) always use Mobile UI.
 * - Hybrid/tablet viewports (<= 1280px width) switch dynamically on touch vs mouse/keyboard input.
 * - Wide desktop (> 1280px) defaults to PC UI, switching back on mouse/keyboard or on explicit touch.
 */
export function computeIsMobileDevice(
  width: number,
  hasTouch: boolean,
  height = 900,
  lastInput?: 'touch' | 'mouse_kb' | null,
): boolean {
  if (width < 768 || (height > 0 && height <= 520)) {
    return true;
  }
  if (width <= 1280) {
    if (lastInput === 'touch') return true;
    if (lastInput === 'mouse_kb') return false;
    return width < 1024 && hasTouch;
  }
  return false;
}

/**
 * Splits long dialogue/epilogue text into concise mobile-friendly pages on sentence/word boundaries.
 */
export function splitTextForMobilePages(text: string, maxChars = 165): string[] {
  const clean = text.trim();
  if (!clean) return [''];
  if (clean.length <= maxChars) return [clean];

  const sentences = clean.match(/[^.!?…]+(?:[.!?…]+|$)/g) ?? [clean];
  const pages: string[] = [];
  let current = '';

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    if (current && current.length + 1 + sentence.length <= maxChars) {
      current = `${current} ${sentence}`;
    } else if (!current && sentence.length <= maxChars) {
      current = sentence;
    } else {
      if (current) {
        pages.push(current);
        current = '';
      }
      if (sentence.length <= maxChars) {
        current = sentence;
      } else {
        const words = sentence.split(/\s+/);
        for (const word of words) {
          if (current && current.length + 1 + word.length <= maxChars) {
            current = `${current} ${word}`;
          } else if (!current) {
            current = word;
          } else {
            pages.push(current);
            current = word;
          }
        }
      }
    }
  }
  if (current) pages.push(current);
  return pages.length > 0 ? pages : [clean];
}

export function paginateItems<T>(
  items: readonly T[],
  page: number,
  pageSize: number,
): { items: T[]; page: number; totalPages: number } {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.max(0, Math.min(totalPages - 1, Math.floor(page)));
  const start = safePage * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page: safePage,
    totalPages,
  };
}

export interface AmmoAttackModifiers {
  damageMult: number;
  rangeBonus: number;
  chainTargets: number;
  scatterCount: number;
  arcHex: number;
  knockbackMult: number;
}

/**
 * Proposal #3: 3-Mode Tactical Ordnance modifiers (Round / Chain / Grape).
 */
export function computeAmmoAttackModifiers(ammo: AmmoType): AmmoAttackModifiers {
  switch (ammo) {
    case 'chain':
      return {
        damageMult: 0.95,
        rangeBonus: 0.25,
        chainTargets: 2,
        scatterCount: 1,
        arcHex: 0xa3e635,
        knockbackMult: 0.85,
      };
    case 'grape':
      return {
        damageMult: 0.78,
        rangeBonus: -0.15,
        chainTargets: 0,
        scatterCount: 3,
        arcHex: 0xef4444,
        knockbackMult: 1.55,
      };
    case 'beacon':
      return {
        damageMult: 0.9,
        rangeBonus: 0.35,
        chainTargets: 1,
        scatterCount: 2,
        arcHex: 0x38bdf8,
        knockbackMult: 1.1,
      };
    case 'round':
    default:
      return {
        damageMult: 1.25,
        rangeBonus: 0.45,
        chainTargets: 0,
        scatterCount: 1,
        arcHex: 0xff8c38,
        knockbackMult: 1.2,
      };
  }
}

export function clampUiScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1;
  return Number(Math.max(0.8, Math.min(1.5, scale)).toFixed(2));
}

export interface CounterReward {
  energyGain: number;
  akGain: number;
  scoreGain: number;
  damageMult: number;
}

/**
 * Computes tactical rewards for interrupting or dashing through an enemy windup telegraph.
 */
export function computeCounterReward(comboCount: number): CounterReward {
  const safeCombo = Math.max(0, Math.floor(comboCount));
  return {
    energyGain: 25,
    akGain: 3000 + Math.min(4000, safeCombo * 250),
    scoreGain: 300 + Math.min(450, safeCombo * 25),
    damageMult: 1.4,
  };
}

export interface FieldDirectiveProgress {
  completed: boolean;
  progress: number;
  target: number;
  rewardAk: number;
}

/**
 * Evaluates live mid-shift Field Dispatch Directive progress from combat milestones.
 */
export function evaluateFieldDirective(
  kind: 'counter' | 'combo' | 'rig_drop',
  value: number,
): FieldDirectiveProgress {
  const target = kind === 'combo' ? 6 : kind === 'counter' ? 2 : 1;
  const clamped = Math.max(0, Math.min(target, Math.floor(value)));
  return {
    completed: clamped >= target,
    progress: clamped,
    target,
    rewardAk: 7500,
  };
}

export interface WardenHitEvaluation {
  mult: number;
  tag: 'SHIELDED' | 'FLANK' | 'ARMOR_BREAK' | 'NORMAL';
  breaksShield: boolean;
}

/**
 * Evaluates tactical directional & heavy armor-break hits against Duty-Bot Wardens.
 * Frontal hits on an intact shield deal reduced damage (0.65x); rear/flank attacks deal 1.3x;
 * Crane Moment or Overcharged strikes shatter the Riot Aegis Shield (1.45x + stagger).
 */
export function computeWardenFlankMultiplier(
  attackerDotFromFront: number,
  shieldBroken: boolean,
  isHeavyBreak: boolean,
): WardenHitEvaluation {
  if (isHeavyBreak) {
    return {
      mult: 1.45,
      tag: 'ARMOR_BREAK',
      breaksShield: !shieldBroken,
    };
  }
  if (shieldBroken) {
    return {
      mult: 1.35,
      tag: 'ARMOR_BREAK',
      breaksShield: false,
    };
  }
  if (attackerDotFromFront <= 0.35) {
    return {
      mult: 1.3,
      tag: 'FLANK',
      breaksShield: false,
    };
  }
  return {
    mult: 0.65,
    tag: 'SHIELDED',
    breaksShield: false,
  };
}

export function unlockRadioIntercept(
  list: string[] | undefined,
  radioId?: string,
): string[] {
  const current = Array.isArray(list) ? list : [];
  if (!radioId || current.includes(radioId)) return current;
  return [...current, radioId];
}

export function createEmergencyQuest(
  chapterId: ChapterId,
  variantIndex = 0,
): {
  id: string;
  kind: 'manifold_leak' | 'runaway_sling' | 'relay_jam';
  titleEn: string;
  titleRu: string;
  timeLeftSec: number;
  maxTimeSec: number;
  rewardAk: number;
  status: 'active';
} {
  const defs = [
    {
      kind: 'manifold_leak' as const,
      titleEn: 'H2 Manifold Leak · Seal Valve',
      titleRu: 'Утечка H2 · Перекрыть клапан',
      maxTimeSec: 28,
      rewardAk: 18000,
    },
    {
      kind: 'runaway_sling' as const,
      titleEn: 'Runaway Gantry Sling · Lock Pin',
      titleRu: 'Срыв стропы · Зафиксировать гак',
      maxTimeSec: 26,
      rewardAk: 21000,
    },
    {
      kind: 'relay_jam' as const,
      titleEn: 'Atlas Jammer Buoy · Purge Signal',
      titleRu: 'Глушилка Атласа · Сбить помеху',
      maxTimeSec: 30,
      rewardAk: 24000,
    },
  ];
  const pick = defs[Math.abs(variantIndex) % defs.length];
  return {
    id: `emg_${chapterId}_${pick.kind}`,
    kind: pick.kind,
    titleEn: pick.titleEn,
    titleRu: pick.titleRu,
    timeLeftSec: pick.maxTimeSec,
    maxTimeSec: pick.maxTimeSec,
    rewardAk: pick.rewardAk,
    status: 'active',
  };
}

export function advanceEmergencyQuest<
  T extends { timeLeftSec: number; status: 'active' | 'completed' | 'expired' },
>(quest: T, dt: number, completedNow: boolean): T {
  if (quest.status !== 'active') return quest;
  if (completedNow) {
    return { ...quest, status: 'completed' };
  }
  const nextTime = Math.max(0, quest.timeLeftSec - Math.max(0, dt));
  if (nextTime <= 0) {
    return { ...quest, timeLeftSec: 0, status: 'expired' };
  }
  return { ...quest, timeLeftSec: nextTime };
}

export interface GaitKinematics {
  hipSwingL: number;
  hipSwingR: number;
  kneeFlexL: number;
  kneeFlexR: number;
  anklePitchL: number;
  anklePitchR: number;
  pelvisBob: number;
  pelvisRoll: number;
  pelvisYaw: number;
  pelvisSwayX: number;
  spinePitch: number;
  spineTwist: number;
  chestCounterTwist: number;
  bankRoll: number;
  armSwingL: number;
  armSwingR: number;
  armAdductL: number;
  armAdductR: number;
  forearmTwistL: number;
  forearmTwistR: number;
  shoulderShrugL: number;
  shoulderShrugR: number;
  elbowFlexL: number;
  elbowFlexR: number;
  footToeYawL: number;
  footToeYawR: number;
  headStabilizePitch: number;
}

/**
 * Pure 10-pass biomechanical locomotion solver:
 * blends idle weight-shift -> natural heel-toe walk -> sprint run cycle with spine-pelvis
 * counter-rotation, turn banking roll, and airborne tuck.
 */
export function computeGaitKinematics(
  speedNorm: number,
  walkPhase: number,
  verticalVel: number,
  turnDeltaRad: number,
  onGround: boolean,
  elapsedSec: number,
  landingCompression = 0,
): GaitKinematics {
  const spd = clamp(speedNorm, 0, 1.35);
  const lc = onGround ? clamp(landingCompression, 0, 1) : 0;
  const runWeight = clamp((spd - 0.55) / 0.55, 0, 1);
  const moveWeight = clamp(spd / 0.35, 0, 1);
  const s = Math.sin(walkPhase);
  const c = Math.cos(walkPhase);

  // Idle subtle breathing & weight shift when stationary
  const breath = Math.sin(elapsedSec * 2.1);
  const weightShift = Math.sin(elapsedSec * 0.95) * 0.035 * (1 - moveWeight);

  // Stride amplitude scales smoothly from walk to energetic sprint
  const strideAmp = (0.48 + runWeight * 0.34) * moveWeight;
  const hipSwingL = (onGround ? s * strideAmp : clamp(-verticalVel * 0.03, -0.35, 0.32) + 0.18) - lc * 0.24;
  const hipSwingR = (onGround ? -s * strideAmp : clamp(-verticalVel * 0.03, -0.35, 0.32) - 0.14) - lc * 0.24;

  // Knee bends deeply during swing recovery, lightly cushions stance, and absorbs heavy landings
  const swingRecoverL = Math.max(0, -c) * 0.55 + Math.max(0, -s) * 0.48;
  const swingRecoverR = Math.max(0, c) * 0.55 + Math.max(0, s) * 0.48;
  const kneeFlexL =
    (onGround
      ? (0.06 + swingRecoverL * (0.65 + runWeight * 0.42)) * moveWeight + 0.05 * (1 - moveWeight)
      : 0.62) +
    lc * 0.62;
  const kneeFlexR =
    (onGround
      ? (0.06 + swingRecoverR * (0.65 + runWeight * 0.42)) * moveWeight + 0.05 * (1 - moveWeight)
      : 0.48) +
    lc * 0.62;

  // Heel-strike (toe up when forward), push-off plantarflexion, and landing ankle dorsiflexion
  const anklePitchL = onGround
    ? clamp(-s * 0.36 * moveWeight + Math.max(0, c) * 0.14 * moveWeight + lc * 0.26, -0.48, 0.58)
    : -0.25;
  const anklePitchR = onGround
    ? clamp(s * 0.36 * moveWeight + Math.max(0, -c) * 0.14 * moveWeight + lc * 0.26, -0.48, 0.58)
    : -0.2;

  // Double-frequency vertical center-of-mass bounce + heavy iron landing compression drop
  const pelvisBob =
    (onGround
      ? (Math.abs(s) * (0.055 + runWeight * 0.045) - 0.018 * moveWeight) * moveWeight + breath * 0.018 * (1 - moveWeight)
      : clamp(verticalVel * 0.008, -0.04, 0.04)) -
    lc * 0.16;

  // Natural hip list, lateral weight-transfer sway & yaw torsion balanced by counter-rotating upper chest
  const pelvisRoll = (onGround ? s * 0.055 * moveWeight : 0) + weightShift;
  const pelvisYaw = onGround ? s * (0.08 + runWeight * 0.05) * moveWeight : 0;
  const pelvisSwayX = (onGround ? -s * (0.028 + runWeight * 0.012) * moveWeight : 0) - weightShift * 0.52;
  const spineTwist = -pelvisYaw * 0.55;
  const chestCounterTwist = -pelvisYaw * 0.85;

  // Forward athletic lean on acceleration/sprint/landing + lateral roll into turns
  const spinePitch = -(0.045 + runWeight * 0.16) * moveWeight - breath * 0.012 * (1 - moveWeight) - lc * 0.22;
  const bankRoll = clamp(-turnDeltaRad * (0.45 + runWeight * 0.35), -0.28, 0.28);

  // Opposite-phase arm pump, shoulder adduction clearance, clavicle breath/sprint heave & forearm pronation
  const armAmp = (0.42 + runWeight * 0.44) * moveWeight;
  const armSwingL = (onGround ? -s * armAmp : -0.45) + breath * 0.025 * (1 - moveWeight) + lc * 0.24;
  const armSwingR = (onGround ? s * armAmp : 0.35) + breath * 0.025 * (1 - moveWeight) + lc * 0.24;
  const armAdductL = -0.075 - runWeight * 0.045 * moveWeight + Math.max(0, -s) * 0.04 * moveWeight - lc * 0.12;
  const armAdductR = 0.075 + runWeight * 0.045 * moveWeight - Math.max(0, s) * 0.04 * moveWeight + lc * 0.12;
  const forearmTwistL = (onGround ? -s * (0.14 + runWeight * 0.12) * moveWeight : 0.12) + 0.06;
  const forearmTwistR = (onGround ? s * (0.14 + runWeight * 0.12) * moveWeight : -0.12) - 0.06;
  const shoulderShrugL = breath * 0.012 * (1 - moveWeight) + (onGround ? Math.max(0, -s) * 0.014 * moveWeight : 0.02) - lc * 0.015;
  const shoulderShrugR = breath * 0.012 * (1 - moveWeight) + (onGround ? Math.max(0, s) * 0.014 * moveWeight : 0.02) - lc * 0.015;
  const elbowFlexL = -0.22 - (0.34 + runWeight * 0.52) * moveWeight - Math.max(0, -s) * 0.28 * moveWeight - lc * 0.26;
  const elbowFlexR = -0.26 - (0.38 + runWeight * 0.52) * moveWeight - Math.max(0, s) * 0.28 * moveWeight - lc * 0.26;

  // Natural slight toe-out stance & mid-swing clearance yaw
  const footToeYawL = 0.065 + (onGround ? s * 0.035 * moveWeight : 0.04);
  const footToeYawR = -0.065 - (onGround ? -s * 0.035 * moveWeight : 0.04);

  // Vestibulo-ocular head pitch compensation so head keeps horizon steady while torso leans forward
  const headStabilizePitch = -spinePitch * 0.65;

  return {
    hipSwingL,
    hipSwingR,
    kneeFlexL,
    kneeFlexR,
    anklePitchL,
    anklePitchR,
    pelvisBob,
    pelvisRoll,
    pelvisYaw,
    pelvisSwayX,
    spinePitch,
    spineTwist,
    chestCounterTwist,
    bankRoll,
    armSwingL,
    armSwingR,
    armAdductL,
    armAdductR,
    forearmTwistL,
    forearmTwistR,
    shoulderShrugL,
    shoulderShrugR,
    elbowFlexL,
    elbowFlexR,
    footToeYawL,
    footToeYawR,
    headStabilizePitch,
  };
}

export interface FacialExpressionState {
  blinkAmount: number; // 0 = open, 1 = closed
  squintAmount: number;
  browTilt: number; // negative = focused/angry furrow, positive = surprised/alert
  browLift: number;
  jawOpen: number; // 0..1
  lipPart: number; // 0..1
  mouthSmile: number; // -1 (tense grimace) .. +1 (warm confident talk/smile)
  eyeYaw: number;
  eyePitch: number;
}

/**
 * Pure facial expression & micro-saccade solver for Hero and Dockside Crew NPCs.
 * Drives natural irregular blinking, eye scanning/tracking, brow emotion, lip corners, and phonetic jaw/lip cadence.
 */
export function computeFacialExpressionState(params: {
  elapsedSec: number;
  seedPhase: number;
  hpPct: number;
  inCombat: boolean;
  isTalking: boolean;
  isAttacking: boolean;
  hitFlinch: number;
  targetYawOffset?: number;
  targetPitchOffset?: number;
}): FacialExpressionState {
  const t = params.elapsedSec + params.seedPhase;
  // Natural double/single blink every ~3.4s with realistic 140ms blink envelope
  const blinkCycle = (t % 3.4) / 3.4;
  let blinkAmount = 0;
  if (blinkCycle > 0.94) {
    const u = (blinkCycle - 0.94) / 0.06;
    blinkAmount = Math.sin(u * Math.PI);
  }
  if (params.hitFlinch > 0.2) {
    blinkAmount = Math.max(blinkAmount, clamp(params.hitFlinch, 0, 0.95));
  }

  const squintAmount = params.isAttacking
    ? 0.35
    : params.inCombat || params.hpPct < 35
      ? 0.22
      : 0.06;

  // Brow angle: focused furrow in combat/sprint, sharp flinch lift when hurt, attentive lift when speaking
  const browTilt = params.isAttacking
    ? -0.24
    : params.inCombat
      ? -0.14
      : params.isTalking
        ? 0.06 + Math.sin(t * 4.2) * 0.05
        : -0.03;
  const browLift = params.hitFlinch > 0.1
    ? 0.015 * params.hitFlinch
    : params.isTalking
      ? 0.008 * (0.5 + 0.5 * Math.sin(t * 3.1))
      : 0;

  // Phonetic multi-harmonic speech jaw/lip movement or combat exertion breath
  let jawOpen = 0.02 + Math.max(0, Math.sin(t * 2.1)) * 0.025;
  let lipPart = 0.02;
  if (params.isTalking) {
    const syllable = Math.abs(Math.sin(t * 11.4)) * 0.65 + Math.abs(Math.sin(t * 17.3)) * 0.35;
    jawOpen = clamp(0.08 + syllable * 0.42, 0.05, 0.52);
    lipPart = clamp(0.12 + Math.abs(Math.cos(t * 14.1)) * 0.38, 0.08, 0.5);
  } else if (params.isAttacking) {
    jawOpen = 0.24;
    lipPart = 0.22;
  } else if (params.hitFlinch > 0.1) {
    jawOpen = 0.3 * clamp(params.hitFlinch, 0, 1);
    lipPart = 0.25 * clamp(params.hitFlinch, 0, 1);
  }

  const mouthSmile =
    params.hitFlinch > 0.1
      ? -0.45 * clamp(params.hitFlinch, 0, 1)
      : params.isAttacking
        ? -0.38
        : params.inCombat
          ? -0.18
          : params.isTalking
            ? 0.24 + Math.sin(t * 2.6) * 0.14
            : 0.08;

  // Micro-saccade eye darting blended with target gaze offset
  const saccadeStep = Math.floor(t * 1.3);
  const saccadeX = Math.sin(saccadeStep * 12.7 + params.seedPhase) * 0.09;
  const saccadeY = Math.cos(saccadeStep * 7.3 + params.seedPhase) * 0.04;
  const eyeYaw = clamp((params.targetYawOffset ?? 0) * 0.55 + saccadeX, -0.28, 0.28);
  const eyePitch = clamp((params.targetPitchOffset ?? 0) * 0.45 + saccadeY, -0.16, 0.16);

  return {
    blinkAmount,
    squintAmount,
    browTilt,
    browLift,
    jawOpen,
    lipPart,
    mouthSmile,
    eyeYaw,
    eyePitch,
  };
}

export interface FingerCurlTargets {
  leftFingersCurl: number;
  leftIndexCurl: number;
  leftTipCurl: number;
  leftThumbCurl: number;
  rightFingersCurl: number;
  rightIndexCurl: number;
  rightThumbCurl: number;
  rightTipCurl: number;
  npcLeftTipCurl: number;
  npcRightTipCurl: number;
  spreadAngle: number;
}

/**
 * Computes realistic finger & thumb articulation angles (radians) for Hero & Crew hands:
 * open expressive hand with index-to-pinky wave -> poised PDA/tool grip -> tight Pile-Driver combat fist clench.
 */
export function computeFingerCurlTargets(
  action: 'idle' | 'move' | 'attack' | 'crane' | 'interact' | 'talk',
  elapsedSec: number,
  seedPhase = 0,
): FingerCurlTargets {
  const wave = Math.sin(elapsedSec * 2.4 + seedPhase) * 0.07;
  const indexWave = Math.sin(elapsedSec * 2.4 + seedPhase + 0.85) * 0.09;
  if (action === 'attack') {
    return {
      leftFingersCurl: 1.05,
      leftIndexCurl: 1.02,
      leftTipCurl: 0.94,
      leftThumbCurl: 0.72,
      rightFingersCurl: 1.38,
      rightIndexCurl: 1.34,
      rightThumbCurl: 0.92,
      rightTipCurl: 1.18,
      npcLeftTipCurl: 0.85,
      npcRightTipCurl: 0.9,
      spreadAngle: 0.01,
    };
  }
  if (action === 'crane') {
    return {
      leftFingersCurl: 0.92,
      leftIndexCurl: 0.54,
      leftTipCurl: 0.68,
      leftThumbCurl: 0.65,
      rightFingersCurl: 0.24,
      rightIndexCurl: 0.08,
      rightThumbCurl: 0.14,
      rightTipCurl: 0.18,
      npcLeftTipCurl: 0.35,
      npcRightTipCurl: 0.32,
      spreadAngle: 0.12,
    };
  }
  if (action === 'interact') {
    return {
      leftFingersCurl: 0.78,
      leftIndexCurl: 0.42,
      leftTipCurl: 0.62,
      leftThumbCurl: 0.55,
      rightFingersCurl: 0.85,
      rightIndexCurl: 0.36,
      rightThumbCurl: 0.62,
      rightTipCurl: 0.72,
      npcLeftTipCurl: 0.58,
      npcRightTipCurl: 0.64,
      spreadAngle: 0.04,
    };
  }
  if (action === 'talk') {
    const gesture = (Math.sin(elapsedSec * 5.2 + seedPhase) + 1) * 0.5;
    return {
      leftFingersCurl: 0.38 + gesture * 0.28,
      leftIndexCurl: 0.18 + (1 - gesture) * 0.22,
      leftTipCurl: 0.32 + gesture * 0.26,
      leftThumbCurl: 0.25 + gesture * 0.18,
      rightFingersCurl: 0.32 + (1 - gesture) * 0.34,
      rightIndexCurl: 0.14 + gesture * 0.24,
      rightThumbCurl: 0.22 + (1 - gesture) * 0.2,
      rightTipCurl: 0.25 + (1 - gesture) * 0.32,
      npcLeftTipCurl: 0.28 + gesture * 0.26,
      npcRightTipCurl: 0.26 + (1 - gesture) * 0.28,
      spreadAngle: 0.08 + gesture * 0.05,
    };
  }
  if (action === 'move') {
    return {
      leftFingersCurl: 0.68 + wave * 0.5,
      leftIndexCurl: 0.54 + indexWave * 0.5,
      leftTipCurl: 0.62 + wave * 0.4,
      leftThumbCurl: 0.44,
      rightFingersCurl: 0.82 - wave * 0.5,
      rightIndexCurl: 0.66 - indexWave * 0.5,
      rightThumbCurl: 0.54,
      rightTipCurl: 0.74,
      npcLeftTipCurl: 0.52 + wave * 0.4,
      npcRightTipCurl: 0.58 - wave * 0.4,
      spreadAngle: 0.03,
    };
  }
  // Natural relaxed semi-flexed resting hand with subtle independent index-to-pinky wave
  return {
    leftFingersCurl: 0.44 + wave,
    leftIndexCurl: 0.28 + indexWave,
    leftTipCurl: 0.38 + wave * 0.7,
    leftThumbCurl: 0.28 + wave * 0.5,
    rightFingersCurl: 0.5 - wave,
    rightIndexCurl: 0.32 - indexWave,
    rightThumbCurl: 0.34 - wave * 0.5,
    rightTipCurl: 0.42 + wave * 0.8,
    npcLeftTipCurl: 0.34 + wave * 0.6,
    npcRightTipCurl: 0.4 - wave * 0.6,
    spreadAngle: 0.055,
  };
}

export interface CrewFieldBuff {
  role: 'yaga' | 'grandpa' | 'nail';
  hpRestore: number;
  energyRestore: number;
  akBonus: number;
  labelEn: string;
  labelRu: string;
}

/**
 * Pure Crew Pier Support reward calculator when Artem checks in with dockside allies.
 */
export function computeCrewFieldBuff(role: 'yaga' | 'grandpa' | 'nail'): CrewFieldBuff {
  if (role === 'yaga') {
    return {
      role,
      hpRestore: 22,
      energyRestore: 15,
      akBonus: 2000,
      labelEn: 'YAGA TRIAGE · +22 HP',
      labelRu: 'ТРИАЖ ЯГИ · +22 HP',
    };
  }
  if (role === 'grandpa') {
    return {
      role,
      hpRestore: 10,
      energyRestore: 45,
      akBonus: 3500,
      labelEn: 'GRANDPA HYDRO-TUNE · +45 HYD',
      labelRu: 'ДЕД: ПОДКАЧКА · +45 HYD',
    };
  }
  return {
    role,
    hpRestore: 8,
    energyRestore: 25,
    akBonus: 6500,
    labelEn: 'NAIL STASH CUT · +6,500 AK',
    labelRu: 'ГВОЗДЬ: ДОЛЯ · +6 500 AK',
  };
}



