import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceEmergencyQuest,
  applyPartyApproval,
  applyReinvestOrLock,
  calculateEnding,
  clampUiScale,
  completeChapterAndUnlockNext,
  computeAmmoAttackModifiers,
  computeCameraMovementVector,
  computeCameraShakeOffsets,
  computeCombatDamage,
  computeComboMultiplier,
  computeCounterReward,
  computeCrewFieldBuff,
  computeDashVector,
  computeFacialExpressionState,
  computeFingerCurlTargets,
  computeGaitKinematics,
  computeHitStopTimeScale,
  computeIsMobileDevice,
  computeOverchargeBonus,
  computePlayerProjectileSpec,
  computeRelicBonuses,
  computeSubQuestBonus,
  computeWardenFlankMultiplier,
  createEmergencyQuest,
  createInitialSave,
  evaluateCraneBalanceDrop,
  evaluateFieldDirective,
  formatWindowWeeks,
  generateTwin4Ticker,
  isPartyCouncilRevolting,
  paginateItems,
  splitTextForMobilePages,
  startSelectedChapterSave,
  stepVerletClothPoints,
  unlockLoreEntry,
  unlockRadioIntercept,
} from './rules';
import { CHAPTERS, CREW_RADIO_INTERCEPTS } from './storyData';
import { getNextCarouselTrackIndex, MUSIC_TRACKS } from '../audio/musicTracks';

test('formatWindowWeeks converts weeks into months and remaining weeks', () => {
  assert.deepEqual(formatWindowWeeks(40), { months: 10, remWeeks: 0 });
  assert.deepEqual(formatWindowWeeks(30), { months: 7, remWeeks: 2 });
  assert.deepEqual(formatWindowWeeks(3), { months: 0, remWeeks: 3 });
});

test('applyReinvestOrLock applies 15% Profit-Gateway fee when locking funds and respects gateway freeze', () => {
  const base = { ...createInitialSave(), capitalAK: 1000000 };
  const locked = applyReinvestOrLock(base, 'lock', 1000000);
  assert.equal(locked.blockedByGateway, false);
  assert.equal(locked.netLockedGain, 850000);
  assert.equal(locked.save.capitalAK, 0);
  assert.equal(locked.save.lockedRealAK, 850000);

  const frozen = { ...base, flags: { ...base.flags, gatewayFrozen: true } };
  const blocked = applyReinvestOrLock(frozen, 'lock', 500000);
  assert.equal(blocked.blockedByGateway, true);
  assert.equal(blocked.save.capitalAK, 1000000);
});

test('completeChapterAndUnlockNext and startSelectedChapterSave protect overall progress on replay', () => {
  let save = createInitialSave();
  save = completeChapterAndUnlockNext(save, 'prolog', 'cargo_tag');
  save = completeChapterAndUnlockNext(save, '1_1', 'hand_truck');
  save = completeChapterAndUnlockNext(save, '1_2', 'gantry_key');
  assert.ok(save.unlockedChapters.includes('1_3'));
  assert.ok(save.completedChapters.includes('1_2'));

  // Replaying an earlier chapter must NOT erase later unlocked chapters or rewards
  const replayed = startSelectedChapterSave(save, '1_1', 12000, 38);
  assert.equal(replayed.currentChapter, '1_1');
  assert.ok(replayed.unlockedChapters.includes('1_3'));
  assert.ok(replayed.completedChapters.includes('1_2'));
  assert.deepEqual(replayed.rewards['1_2'], ['gantry_key']);
});

test('computeCameraMovementVector computes camera-relative forward, strafe, and slower backpedal', () => {
  // At yaw = 0, camera looks along -Z, right is +X
  const fwd = computeCameraMovementVector(0, 1, 0);
  assert.ok(Math.abs(fwd.x) < 1e-6 && fwd.z < -0.99);
  assert.equal(fwd.speedScale, 1);

  const back = computeCameraMovementVector(0, -1, 0);
  assert.ok(Math.abs(back.x) < 1e-6 && back.z > 0.99);
  assert.equal(back.speedScale, 0.62);

  const strafeRight = computeCameraMovementVector(0, 0, 1);
  assert.ok(strafeRight.x > 0.99 && Math.abs(strafeRight.z) < 1e-6);
});

test('party approval clamping and council revolt threshold', () => {
  const save = createInitialSave();
  const dropped = applyPartyApproval(save.party, { yaga: -40, nail: -35, ledger: -35, grandpa: -40 });
  assert.equal(isPartyCouncilRevolting(dropped, false), true);
  assert.equal(dropped.yaga, 18);
});

test('calculateEnding resolves secret E5, corporate E1, captain E2, and defeat-pool E4 accurately', () => {
  const base = createInitialSave();

  // E5 secret ending
  const e5Save = {
    ...base,
    capitalAK: 2100000,
    flags: {
      ...base.flags,
      theoJoined: true,
      theoChoice: 'forgive' as const,
      finalCranePerfect: true,
      archiveRecovered: true,
      captainContractSigned: false,
    },
  };
  assert.equal(calculateEnding(e5Save), 'E5');

  // E1 corporate contract ending
  const e1Save = {
    ...base,
    capitalAK: 2000000,
    flags: {
      ...base.flags,
      captainContractSigned: true,
      archiveRecovered: true,
    },
  };
  assert.equal(calculateEnding(e1Save), 'E1');

  // E4 fallback when capital/window critical
  const e4Save = {
    ...base,
    capitalAK: 300000,
    lockedRealAK: 200000,
    windowWeeks: 3,
  };
  assert.equal(calculateEnding(e4Save), 'E4');
});

test('computeCombatDamage scales by difficulty and Crane Moment multiplier', () => {
  assert.equal(computeCombatDamage(100, 'captain', true, false), 100);
  assert.equal(computeCombatDamage(100, 'captain', true, true), 240);
  assert.equal(computeCombatDamage(100, 'story', false, false), 60);
  assert.equal(computeCombatDamage(100, 'hardcore', false, false), 145);
});

test('computeRelicBonuses empowers skills, speed, HP, and bypass routes from collected relics', () => {
  let save = createInitialSave();
  save = completeChapterAndUnlockNext(save, 'prolog', 'dispatch_badge');
  save = completeChapterAndUnlockNext(save, '1_1', 'hand_truck');
  save = completeChapterAndUnlockNext(save, '1_2', 'gantry_key');

  const bonuses = computeRelicBonuses(save);
  assert.ok(bonuses.interactRangeBonus >= 0.9);
  assert.ok(bonuses.moveSpeedMult > 1.1);
  assert.ok(bonuses.maxHpBonus >= 15);
  assert.ok(bonuses.craneCooldownMult < 0.8);
  assert.ok(bonuses.craneDamageMult >= 1.25);
  assert.ok(bonuses.unlockedBypasses.includes('dispatch_chute'));
  assert.ok(bonuses.unlockedBypasses.includes('freight_ramp'));
  assert.ok(bonuses.unlockedBypasses.includes('overhead_gantry'));
});

test('all 12 chapters conform to unified goal -> physics obstacle -> stakes -> relic blueprint', () => {
  assert.equal(CHAPTERS.length, 12);
  const rewardIds = new Set<string>();
  for (const ch of CHAPTERS) {
    assert.ok(ch.blueprint.goalEn.length > 0 && ch.blueprint.goalRu.length > 0);
    assert.ok(ch.blueprint.obstacleCount >= 2);
    assert.ok(ch.blueprint.stakesEn.length > 0 && ch.blueprint.stakesRu.length > 0);
    assert.ok(ch.rewardId.length > 0);
    rewardIds.add(ch.rewardId);
  }
  assert.equal(rewardIds.size, 12);
});

test('computeComboMultiplier scales smoothly and caps at 2.5x', () => {
  assert.equal(computeComboMultiplier(0), 1);
  assert.equal(computeComboMultiplier(1), 1);
  assert.equal(computeComboMultiplier(3), 1.3);
  assert.equal(computeComboMultiplier(20), 2.5);
});

test('computeOverchargeBonus triggers at >= 80 hydraulics energy', () => {
  const low = computeOverchargeBonus(100, 50);
  assert.deepEqual(low, { damage: 100, overcharged: false, energyCost: 0 });

  const high = computeOverchargeBonus(100, 85);
  assert.deepEqual(high, { damage: 125, overcharged: true, energyCost: 35 });
});

test('computeDashVector normalizes movement direction or falls back to facing yaw', () => {
  const moving = computeDashVector(3, 4, 0);
  assert.ok(Math.abs(moving.x - 0.6) < 1e-6 && Math.abs(moving.z - 0.8) < 1e-6);

  const idle = computeDashVector(0, 0, 0);
  assert.ok(Math.abs(idle.x) < 1e-6 && idle.z < -0.99);
});

test('unlockLoreEntry deduplicates sector logs and initializes empty', () => {
  const init = createInitialSave();
  assert.deepEqual(init.unlockedLore, []);
  const first = unlockLoreEntry(init.unlockedLore, 'prolog');
  assert.deepEqual(first, ['prolog']);
  const dup = unlockLoreEntry(first, 'prolog');
  assert.deepEqual(dup, ['prolog']);
  const second = unlockLoreEntry(dup, '1_2');
  assert.deepEqual(second, ['prolog', '1_2']);
});

test('computeSubQuestBonus scales tactical bonuses and caps safely', () => {
  assert.equal(computeSubQuestBonus(0), 0);
  assert.equal(computeSubQuestBonus(1), 5000);
  assert.equal(computeSubQuestBonus(3), 15000);
  assert.equal(computeSubQuestBonus(10), 25000);
});

test('evaluateCraneBalanceDrop rewards centered counterweight rigging and flags tilt', () => {
  const locked = evaluateCraneBalanceDrop(50);
  assert.equal(locked.stable, true);
  assert.equal(locked.label, 'LOCKED');
  assert.equal(locked.bonusMult, 1.5);

  const tilted = evaluateCraneBalanceDrop(92);
  assert.equal(tilted.stable, false);
  assert.equal(tilted.label, 'TILTED');
  assert.equal(tilted.bonusMult, 0.75);
});

test('generateTwin4Ticker returns deterministic commodities reacting to stake volatility', () => {
  const ticker = generateTwin4Ticker(75, 2);
  assert.equal(ticker.length, 4);
  assert.equal(ticker[0].symbol, 'H2-CELL');
  assert.equal(ticker[3].deltaPct, 2.5);
});

test('computeIsMobileDevice adapts correctly to touch and viewport breakpoints', () => {
  assert.equal(computeIsMobileDevice(1440, false), false);
  assert.equal(computeIsMobileDevice(1440, true), false);
  assert.equal(computeIsMobileDevice(900, true), true);
  assert.equal(computeIsMobileDevice(390, false), true);
});

test('computeAmmoAttackModifiers distinguishes Round, Chain, Grape, and Beacon ordnance', () => {
  const round = computeAmmoAttackModifiers('round');
  const chain = computeAmmoAttackModifiers('chain');
  const grape = computeAmmoAttackModifiers('grape');
  const beacon = computeAmmoAttackModifiers('beacon');
  assert.ok(round.damageMult > 1.2 && round.chainTargets === 0);
  assert.equal(chain.chainTargets, 2);
  assert.equal(grape.scatterCount, 3);
  assert.ok(grape.knockbackMult > round.knockbackMult);
  assert.equal(beacon.arcHex, 0x38bdf8);
  assert.equal(beacon.chainTargets, 1);
});

test('clampUiScale bounds scale within [0.8, 1.5] and handles NaN', () => {
  assert.equal(clampUiScale(0.4), 0.8);
  assert.equal(clampUiScale(1.25), 1.25);
  assert.equal(clampUiScale(2.1), 1.5);
  assert.equal(clampUiScale(Number.NaN), 1);
});

test('music carousel wraps smoothly forward and backward across all 6 tracks', () => {
  assert.equal(MUSIC_TRACKS.length, 6);
  assert.equal(getNextCarouselTrackIndex(5, MUSIC_TRACKS.length, 1), 0);
  assert.equal(getNextCarouselTrackIndex(0, MUSIC_TRACKS.length, -1), 5);
  assert.equal(getNextCarouselTrackIndex(2, MUSIC_TRACKS.length, 1), 3);
});

test('computeIsMobileDevice supports landscape phones and live touch/mouse auto-switching', () => {
  assert.equal(computeIsMobileDevice(844, false, 390), true);
  assert.equal(computeIsMobileDevice(1024, false, 768, 'touch'), true);
  assert.equal(computeIsMobileDevice(1024, true, 768, 'mouse_kb'), false);
  assert.equal(computeIsMobileDevice(1440, true, 900, 'mouse_kb'), false);
});

test('splitTextForMobilePages and paginateItems cleanly chunk long mobile dialogues and lists', () => {
  const longText =
    'Fluorescent flicker over cold linoleum. Your L4-L5 vertebrae burn down to your fingertips while the trial rig hums. Grandpa left old gantry schematics inside the client. Hold the counterweight green zone before dropping.';
  const pages = splitTextForMobilePages(longText, 110);
  assert.ok(pages.length >= 2);
  assert.ok(pages.every((p) => p.length <= 120));

  const page1 = paginateItems([1, 2, 3, 4, 5, 6, 7], 1, 3);
  assert.deepEqual(page1.items, [4, 5, 6]);
  assert.equal(page1.totalPages, 3);
  assert.equal(page1.page, 1);
});

test('computeCounterReward and evaluateFieldDirective calculate tactical rewards accurately', () => {
  const c0 = computeCounterReward(0);
  assert.equal(c0.energyGain, 25);
  assert.equal(c0.akGain, 3000);
  assert.equal(c0.damageMult, 1.4);

  const cHigh = computeCounterReward(40);
  assert.equal(cHigh.akGain, 7000);
  assert.equal(cHigh.scoreGain, 750);

  const dCounter = evaluateFieldDirective('counter', 2);
  assert.equal(dCounter.completed, true);
  assert.equal(dCounter.target, 2);
  assert.equal(dCounter.rewardAk, 7500);

  const dComboPending = evaluateFieldDirective('combo', 4);
  assert.equal(dComboPending.completed, false);
  assert.equal(dComboPending.progress, 4);
  assert.equal(dComboPending.target, 6);
});

test('computeWardenFlankMultiplier differentiates shielded front, flank, and heavy armor-break hits', () => {
  const shielded = computeWardenFlankMultiplier(0.85, false, false);
  assert.equal(shielded.tag, 'SHIELDED');
  assert.equal(shielded.mult, 0.65);
  assert.equal(shielded.breaksShield, false);

  const flank = computeWardenFlankMultiplier(-0.4, false, false);
  assert.equal(flank.tag, 'FLANK');
  assert.equal(flank.mult, 1.3);

  const breakHit = computeWardenFlankMultiplier(0.9, false, true);
  assert.equal(breakHit.tag, 'ARMOR_BREAK');
  assert.equal(breakHit.breaksShield, true);
  assert.equal(breakHit.mult, 1.45);
});

test('createEmergencyQuest, advanceEmergencyQuest, and unlockRadioIntercept manage timed shifts and radio logs', () => {
  const q = createEmergencyQuest('1_2', 1);
  assert.equal(q.status, 'active');
  assert.equal(q.kind, 'runaway_sling');

  const ticked = advanceEmergencyQuest(q, 5.5, false);
  assert.equal(ticked.status, 'active');
  assert.equal(ticked.timeLeftSec, q.maxTimeSec - 5.5);

  const done = advanceEmergencyQuest(ticked, 0.1, true);
  assert.equal(done.status, 'completed');

  const expired = advanceEmergencyQuest(ticked, 100, false);
  assert.equal(expired.status, 'expired');
  assert.equal(expired.timeLeftSec, 0);

  assert.ok(CREW_RADIO_INTERCEPTS.length >= 6);
  const r1 = unlockRadioIntercept(undefined, CREW_RADIO_INTERCEPTS[0].id);
  const r2 = unlockRadioIntercept(r1, CREW_RADIO_INTERCEPTS[0].id);
  assert.deepEqual(r2, [CREW_RADIO_INTERCEPTS[0].id]);
});

test('computeGaitKinematics blends idle, walk, sprint counter-rotation, and turn banking cleanly', () => {
  const idle = computeGaitKinematics(0, 0, 0, 0, true, 0.5);
  assert.ok(Math.abs(idle.hipSwingL) < 1e-6);
  assert.ok(Math.abs(idle.bankRoll) < 1e-6);

  const walk = computeGaitKinematics(0.45, Math.PI * 0.5, 0, 0.12, true, 1.0);
  const sprint = computeGaitKinematics(1.05, Math.PI * 0.5, 0, 0.25, true, 1.0);
  assert.ok(Math.abs(sprint.hipSwingL) > Math.abs(walk.hipSwingL));
  assert.ok(sprint.spinePitch < walk.spinePitch); // deeper athletic forward lean when sprinting
  assert.ok(sprint.chestCounterTwist * sprint.pelvisYaw < 0); // natural shoulder/hip counter-rotation
  assert.ok(sprint.bankRoll < 0); // rolls into positive turn delta
  assert.ok(Math.abs(sprint.pelvisSwayX) > 0.01); // lateral hip weight transfer
  assert.ok(sprint.armAdductL < 0 && sprint.armAdductR > 0); // shoulder clearance
  assert.ok(Math.abs(sprint.forearmTwistR) > Math.abs(idle.forearmTwistR));

  const airborne = computeGaitKinematics(0.8, 1.0, 5.2, 0, false, 1.0);
  assert.ok(airborne.kneeFlexL > 0.5 && airborne.anklePitchL < 0);

  const landed = computeGaitKinematics(0, 0, 0, 0, true, 0.5, 0.9);
  assert.ok(landed.kneeFlexL > idle.kneeFlexL + 0.4);
  assert.ok(landed.pelvisBob < idle.pelvisBob - 0.1);
  assert.ok(landed.spinePitch < idle.spinePitch - 0.15);
});

test('computeFacialExpressionState and computeFingerCurlTargets respond to talking, combat, and idle blinking', () => {
  const talking = computeFacialExpressionState({
    elapsedSec: 1.25,
    seedPhase: 0,
    hpPct: 90,
    inCombat: false,
    isTalking: true,
    isAttacking: false,
    hitFlinch: 0,
    targetYawOffset: 0.2,
  });
  assert.ok(talking.jawOpen >= 0.05 && talking.lipPart >= 0.08);
  assert.ok(Math.abs(talking.eyeYaw) <= 0.28);
  assert.ok(talking.mouthSmile > 0.05);

  const combatHit = computeFacialExpressionState({
    elapsedSec: 0.5,
    seedPhase: 0,
    hpPct: 25,
    inCombat: true,
    isTalking: false,
    isAttacking: true,
    hitFlinch: 0.8,
  });
  assert.ok(combatHit.browTilt < -0.2);
  assert.ok(combatHit.blinkAmount >= 0.8);
  assert.ok(combatHit.mouthSmile < -0.2);

  const fist = computeFingerCurlTargets('attack', 1.0);
  const open = computeFingerCurlTargets('crane', 1.0);
  assert.ok(fist.rightFingersCurl > open.rightFingersCurl + 0.8);
  assert.ok(fist.rightIndexCurl > open.rightIndexCurl + 1.0);
  assert.ok(fist.leftTipCurl > open.leftTipCurl);
  assert.ok(fist.npcRightTipCurl > open.npcRightTipCurl);
  assert.ok(open.spreadAngle > fist.spreadAngle);

  const yagaBuff = computeCrewFieldBuff('yaga');
  const grandpaBuff = computeCrewFieldBuff('grandpa');
  const nailBuff = computeCrewFieldBuff('nail');
  assert.ok(yagaBuff.hpRestore > grandpaBuff.hpRestore);
  assert.ok(grandpaBuff.energyRestore > yagaBuff.energyRestore);
  assert.ok(nailBuff.akBonus > yagaBuff.akBonus);
});

test('computeGaitKinematics supports flight, swimming, fencing, and shooting biomechanics cleanly', () => {
  const flight = computeGaitKinematics(0.95, 0, 1.5, 0.2, false, 1.2, 0, 'flight');
  assert.ok(flight.bodyPitch < -0.5); // aerodynamic forward flight pitch
  assert.ok(flight.headStabilizePitch > 0.3); // head stays horizon-aligned
  assert.ok(flight.armSwingL > 0.3 && flight.armSwingR > 0.3);

  const swimA = computeGaitKinematics(0.7, 0, 0, 0, false, 0.25, 0, 'swim');
  const swimB = computeGaitKinematics(0.7, 0, 0, 0, false, 0.75, 0, 'swim');
  assert.ok(swimA.bodyPitch < -1.0); // horizontal swim posture
  assert.ok(swimA.headStabilizePitch > 0.8); // head lifted above water
  assert.notEqual(swimA.armSwingL, swimB.armSwingL); // rhythmic alternating crawl strokes

  const fence = computeGaitKinematics(0.05, 0, 0, 0, true, 1.0, 0, 'fence', 0.85);
  assert.ok(fence.footToeYawL > 0.4); // en-garde angled rear foot
  assert.ok(fence.armSwingR < -0.8); // extended fencing blade guard
  assert.ok(fence.kneeFlexR > fence.kneeFlexL); // deeper lead lunge knee

  const shoot = computeGaitKinematics(0, 0, 0, 0, true, 1.0, 0, 'shoot', 0.5);
  assert.ok(shoot.armSwingR < -1.0 && shoot.armSwingL < -0.5); // braced aiming posture

  const shootFingers = computeFingerCurlTargets('shoot', 1.0);
  const swimFingers = computeFingerCurlTargets('swim', 1.0);
  assert.ok(shootFingers.rightIndexCurl > 1.3);
  assert.ok(swimFingers.rightFingersCurl < 0.25);

  const roundSpec = computePlayerProjectileSpec('round', 30);
  const grapeSpec = computePlayerProjectileSpec('grape', 30);
  const chainSpec = computePlayerProjectileSpec('chain', 30);
  assert.equal(roundSpec.count, 1);
  assert.equal(grapeSpec.count, 3);
  assert.equal(chainSpec.count, 2);
  assert.ok(roundSpec.speed > grapeSpec.speed);

  const heelStrike = computeGaitKinematics(0.9, 0.15, 0, 0, true, 1.0);
  const pushOff = computeGaitKinematics(0.9, Math.PI + 0.15, 0, 0, true, 1.0);
  assert.notEqual(heelStrike.anklePitchL, pushOff.anklePitchL);
  assert.ok(Math.abs(heelStrike.hipSwingL - pushOff.hipSwingL) > 0.2);
});

test('computeHitStopTimeScale and computeCameraShakeOffsets deliver tactile impact dilation and damped rotational shake', () => {
  assert.equal(computeHitStopTimeScale(0), 1);
  assert.equal(computeHitStopTimeScale(0.075), 0.08);

  const idleShake = computeCameraShakeOffsets(0, 1.2);
  assert.equal(idleShake.posX, 0);
  assert.equal(idleShake.rotRoll, 0);

  const lightShake = computeCameraShakeOffsets(0.35, 1.2);
  const heavyShake = computeCameraShakeOffsets(0.85, 1.2);
  assert.ok(Math.hypot(heavyShake.posX, heavyShake.posY) > Math.hypot(lightShake.posX, lightShake.posY));
  assert.ok(Math.abs(heavyShake.rotRoll) > Math.abs(lightShake.rotRoll));
});

test('stepVerletClothPoints pins top shoulder row, preserves constraints, and reacts to wind and floor clamping', () => {
  const cols = 4;
  const rows = 5;
  const restH = 0.22;
  const restV = 0.24;
  const curr = new Float32Array(cols * rows * 3);
  const prev = new Float32Array(cols * rows * 3);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3;
      curr[i] = (c - (cols - 1) * 0.5) * restH;
      curr[i + 1] = 1.6 - r * restV;
      curr[i + 2] = 0.35;
      prev[i] = curr[i];
      prev[i + 1] = curr[i + 1];
      prev[i + 2] = curr[i + 2];
    }
  }

  for (let step = 0; step < 12; step++) {
    stepVerletClothPoints({
      cols,
      rows,
      curr,
      prev,
      restHorizontal: restH,
      restVertical: restV,
      dt: 0.016,
      windX: 2.8,
      windY: 0.5,
      windZ: 9.5,
      gravity: -14.5,
      damping: 0.96,
      floorY: 0.08,
      iterations: 2,
    });
  }

  // Row 0 shoulder pins remain anchored
  assert.equal(curr[1], Math.fround(1.6));
  // Bottom hem trails backward (+Z) and right (+X) under harbor wind, stays finite and above floorY
  const bottomIdx = ((rows - 1) * cols + 1) * 3;
  assert.ok(Number.isFinite(curr[bottomIdx]) && Number.isFinite(curr[bottomIdx + 1]) && Number.isFinite(curr[bottomIdx + 2]));
  assert.ok(curr[bottomIdx + 2] > 0.36);
  assert.ok(curr[bottomIdx + 1] >= 0.08);
});

test('computeFacingYawToTarget and resolveMovementAxes align hero toward target and combine input sources', async () => {
  const { computeFacingYawToTarget, resolveMovementAxes } = await import('./rules');

  // Target straight ahead along -Z => yaw = 0
  assert.ok(Math.abs(computeFacingYawToTarget(0, 0, 0, -10, 1.2)) < 1e-6);
  // Target to the right (+X) => local -Z rotated by -PI/2 faces +X
  assert.ok(Math.abs(computeFacingYawToTarget(0, 0, 10, 0, 0) + Math.PI / 2) < 1e-6);
  // Degenerate zero distance keeps fallbackYaw
  assert.equal(computeFacingYawToTarget(5, 5, 5, 5, 0.75), 0.75);

  const axes = resolveMovementAxes({
    reactInput: { forward: true, backward: false, left: false, right: true },
    keyForward: false,
    keyBackward: false,
    keyLeft: false,
    keyRight: false,
    mouseBothRun: false,
    virtualMoveX: 0,
    virtualMoveZ: 0,
  });
  assert.deepEqual(axes, { fwd: 1, right: 1 });
});
