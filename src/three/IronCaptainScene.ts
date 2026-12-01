import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  advanceEmergencyQuest,
  computeAmmoAttackModifiers,
  computeCameraMovementVector,
  computeCameraShakeOffsets,
  computeCombatDamage,
  computeComboMultiplier,
  computeCounterReward,
  computeCrewFieldBuff,
  computeDashVector,
  computeFacingYawToTarget,
  computeFacialExpressionState,
  computeFingerCurlTargets,
  computeGaitKinematics,
  computeHitStopTimeScale,
  computeOverchargeBonus,
  computePlayerProjectileSpec,
  computeSubQuestBonus,
  computeWardenFlankMultiplier,
  createEmergencyQuest,
  evaluateCraneBalanceDrop,
  evaluateFieldDirective,
  resolveMovementAxes,
  type DirectionalInputState,
  type LocomotionStance,
} from '../game/rules';
import { CREW_RADIO_INTERCEPTS, SECTOR_LORE_CODEX } from '../game/storyData';
import type {
  AmmoType,
  ArenaTheme,
  ChapterBlueprint,
  ChapterId,
  CrewRadioIntercept,
  DifficultyLevel,
  EmergencyQuestSnapshot,
  GameModeState,
  GraphicsQuality,
  HudSnapshot,
  InputMode,
  Keybindings,
  PartyMemberId,
  RelicBonuses,
} from '../game/types';
import { soundEngine } from '../audio/soundEngine';
import type { ProceduralTexturePack } from './proceduralTextures';
import { loadGameTexturesAsync } from './textureManager';
import { VerletCapeSimulation } from './clothSimulation';
import { CameraController } from './cameraController';
import {
  createAirshipLOD,
  createArenaObstacle,
  createArenaPickup,
  createAssistDrone,
  createCrewNpcModel,
  createDistantHarborRing,
  createEmergencyNode,
  createEnemyModel,
  createGantryCrane,
  createHeroModel,
  createInteractableNode,
  createLoreBeaconNode,
  createPolinaShipLOD,
  disposeObjectTree,
  type ArenaObstacle,
  type ArenaPickup,
  type AssistDroneRig,
  type CrewNpcRig,
  type EnemyRig,
  type FaceRig,
  type GantryCraneRig,
  type HeroRig,
  type InteractableNode,
} from './proceduralModels';

export interface SceneCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onChapterObjectivesCleared: () => void;
  onPlayerDefeated: () => void;
  onPauseRequested: () => void;
  onInteractBonusAK: (ak: number) => void;
  onLoreUnlocked?: (chapterId: ChapterId, crewMember: PartyMemberId) => void;
  onRadioUnlocked?: (radioId: string, speaker: PartyMemberId) => void;
  onLoadProgress?: (progress: number, stage: string) => void;
}

interface SparkParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface DebrisParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
}

interface ProjectileBolt {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  active: boolean;
  fromPlayer: boolean;
}

interface FloatingWorldText {
  id: number;
  worldPos: THREE.Vector3;
  text: string;
  color: string;
  life: number;
}

interface ThemePalette {
  bg: number;
  fogColor: number;
  fogDensity: number;
  keyColor: number;
  keyIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  waterColor: number;
  godRayColor: number;
  nodeAccent: number;
}

const THEME_PALETTES: Record<ArenaTheme, ThemePalette> = {
  basement: {
    bg: 0x0b1019,
    fogColor: 0x101826,
    fogDensity: 0.011,
    keyColor: 0xffb870,
    keyIntensity: 3.1,
    hemiSky: 0x456384,
    hemiGround: 0x1e1915,
    hemiIntensity: 0.82,
    waterColor: 0x091622,
    godRayColor: 0xffc878,
    nodeAccent: 0xf59e0b,
  },
  port_gravel: {
    bg: 0x111a26,
    fogColor: 0x172434,
    fogDensity: 0.0085,
    keyColor: 0xffd28e,
    keyIntensity: 3.4,
    hemiSky: 0x6284a8,
    hemiGround: 0x261f18,
    hemiIntensity: 0.92,
    waterColor: 0x0c2234,
    godRayColor: 0xffd790,
    nodeAccent: 0x38bdf8,
  },
  ring_masts: {
    bg: 0x141828,
    fogColor: 0x1b2035,
    fogDensity: 0.0085,
    keyColor: 0xffdc9c,
    keyIntensity: 3.5,
    hemiSky: 0x7283b8,
    hemiGround: 0x28201b,
    hemiIntensity: 0.95,
    waterColor: 0x0f1d30,
    godRayColor: 0xffe09e,
    nodeAccent: 0xf59e0b,
  },
  abyssal_archive: {
    bg: 0x07131d,
    fogColor: 0x0a1c2a,
    fogDensity: 0.012,
    keyColor: 0x7ce0ff,
    keyIntensity: 2.9,
    hemiSky: 0x25627d,
    hemiGround: 0x0a1720,
    hemiIntensity: 0.78,
    waterColor: 0x05121d,
    godRayColor: 0x38bdf8,
    nodeAccent: 0x34d399,
  },
  zero_mooring: {
    bg: 0x171321,
    fogColor: 0x1f192b,
    fogDensity: 0.008,
    keyColor: 0xffe4a6,
    keyIntensity: 3.7,
    hemiSky: 0x7d88be,
    hemiGround: 0x2a1c18,
    hemiIntensity: 0.98,
    waterColor: 0x111a2c,
    godRayColor: 0xffe59d,
    nodeAccent: 0xf2cb77,
  },
};

// Module-level scratch vectors/matrices (zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _slerpCurQuat = new THREE.Quaternion();
const _slerpTargetQuat = new THREE.Quaternion();
const _camFwdXZ = new THREE.Vector3();
const _camRightXZ = new THREE.Vector3();
const _moveDirXZ = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _ftOffset = new THREE.Vector3();

const DEFAULT_RELIC_BONUSES: RelicBonuses = {
  moveSpeedMult: 1,
  maxHpBonus: 0,
  craneCooldownMult: 1,
  craneDamageMult: 1,
  craneRadiusBonus: 0,
  grappleCooldownMult: 1,
  slamCooldownMult: 1,
  interactRangeBonus: 0,
  bonusAkMult: 1,
  unlockedBypasses: [],
  ownedRelics: [],
};

export class IronCaptainScene {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private lastTimeMs = performance.now();
  private elapsedSec = 0;

  private textures: ProceduralTexturePack | null = null;
  private arenaGroup = new THREE.Group();
  private hero!: HeroRig;
  private heroCape: VerletCapeSimulation | null = null;
  private assistDrone!: AssistDroneRig;
  private polinaShip!: THREE.LOD;
  private crane!: GantryCraneRig;
  private airships: THREE.LOD[] = [];
  private godRays: THREE.Mesh[] = [];
  private mistPlanes: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }> = [];
  private groundMistTex: THREE.CanvasTexture | null = null;
  private isSceneReady = false;
  private initCancelSignal = { cancelled: false };
  private pendingArenaArgs:
    | [
        ArenaTheme,
        number,
        number,
        RelicBonuses | undefined,
        ChapterBlueprint | undefined,
        ChapterId | undefined,
        ChapterId[] | undefined,
      ]
    | null = null;
  private pendingExternalState: {
    isMobile?: boolean;
    inputMode?: InputMode;
    activeAmmo?: AmmoType;
    isRu?: boolean;
  } | null = null;
  private pendingMode: GameModeState | null = null;
  private pendingOrdnance: AmmoType | null = null;
  private waterMesh: THREE.Mesh;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private combatLight: THREE.PointLight;
  private combatLightIntensity = 0;
  private titlePortraitLight: THREE.PointLight;
  private searchSpotLight: THREE.SpotLight;
  private flickerLights: THREE.PointLight[] = [];

  // Instanced foliage/cargo/dust/rain/debris/harbor buoys
  private containerInstances: THREE.InstancedMesh | null = null;
  private buoyInstanced: THREE.InstancedMesh | null = null;
  private buoyBasePos: Array<{ x: number; z: number; phase: number }> = [];
  private dustInstanced: THREE.InstancedMesh;
  private dustOffsets: Float32Array;
  private rainInstanced: THREE.InstancedMesh;
  private rainDrops: Float32Array;
  private readonly maxRainCount = 140;
  private sparkInstanced: THREE.InstancedMesh;
  private sparks: SparkParticle[] = [];
  private sparkCursor = 0;
  private sparksActive = false;
  private sparksNeedClear = false;
  private debrisInstanced: THREE.InstancedMesh;
  private debris: DebrisParticle[] = [];
  private debrisCursor = 0;
  private debrisActive = false;
  private debrisNeedClear = false;

  // Sky Dome & Distant Horizon Ring
  private skyDome: THREE.Mesh;
  private skyUniforms = {
    uTopColor: { value: new THREE.Color(0x101824) },
    uHorizonColor: { value: new THREE.Color(0x142030) },
    uGlowColor: { value: new THREE.Color(0xffd58a) },
  };
  private harborRing: THREE.Group;

  // Shockwave, Strike Arc, Finisher Wave, Crane Preview & Grapple visuals
  private shockwaveRing: THREE.Mesh;
  private shockwaveTimer = 0;
  private craneShockDome: THREE.Mesh;
  private craneShockTimer = 0;
  private strikeArcMesh: THREE.Mesh;
  private strikeArcTimer = 0;
  private finisherWaveMesh: THREE.Mesh;
  private finisherWaveTimer = 0;
  private finisherWaveDir = new THREE.Vector2(0, -1);
  private cranePreviewRing: THREE.Mesh;
  private targetLockRing: THREE.Mesh;
  private grappleLine: THREE.Line;
  private grappleTimer = 0;

  // Gameplay state
  private mode: GameModeState = 'title';
  private quality: GraphicsQuality = 'high';
  private difficulty: DifficultyLevel = 'captain';
  private keybindings: Keybindings;
  private rmbJumpTap = true;
  private currentTheme: ArenaTheme = 'port_gravel';
  private isMobile = false;
  private inputMode: InputMode = 'keyboard';
  private activeAmmo: AmmoType = 'round';
  private isRu = false;

  // Player kinematics & biomechanical state
  private playerPos = new THREE.Vector3(0, 0, 12);
  private playerVelY = 0;
  private playerYaw = 0;
  private prevPlayerYaw = 0;
  private smoothTurnDelta = 0;
  private moveSpeedNorm = 0;
  private sprintRamp = 0;
  private landingCompression = 0;
  private onGround = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private walkPhase = 0;
  private squashX = 1;
  private squashY = 1;
  private hitFlinchTimer = 0;
  private craneGestureTimer = 0;
  private interactGestureTimer = 0;
  private isFlying = false;
  private isSwimming = false;
  private wasSwimming = false;
  private swimSplashTimer = 0;
  private flightSparkTimer = 0;
  private fencingStanceTimer = 0;
  private shootRecoilTimer = 0;
  private muzzleFlashTimer = 0;
  private hp = 100;
  private maxHp = 100;
  private energy = 100;
  private maxEnergy = 100;
  private score = 0;
  private objectivesCleared = 0;
  private objectivesTotal = 3;

  // Cooldowns & combat feel
  private craneCooldown = 0;
  private grappleCooldown = 0;
  private slamCooldown = 0;
  private attackCooldown = 0;
  private comboStep = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private dashCooldown = 0;
  private dashTimer = 0;
  private dashInvulnTimer = 0;
  private dashDir = new THREE.Vector2(0, -1);
  private hitstopTimer = 0;
  private trauma = 0;
  private craneDropAnim = 0;
  private rigStability = 50;
  private rigOscPhase = 0;

  // WoW-style Orbit Camera & Auto-Targeting
  private cameraCtrl = new CameraController();
  private currentTarget: THREE.Object3D | null = null;

  // Input state
  private controlsActive = true;
  private keysDown = new Set<string>();
  private reactInput: DirectionalInputState = { forward: false, backward: false, left: false, right: false };
  private lmbDown = false;
  private lmbDownAt = 0;
  private lmbDragDist = 0;
  private rmbDown = false;
  private rmbDownAt = 0;
  private rmbDragDist = 0;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private virtualMoveX = 0;
  private virtualMoveZ = 0;

  // Pooled projectile geometry/material & shader uniforms
  private boltGeo: THREE.SphereGeometry;
  private boltMat: THREE.MeshBasicMaterial;
  private boltPool: ProjectileBolt[] = [];
  private waterUniforms = { uTime: { value: 0 } };
  private fovKick = 0;
  private relicBonuses: RelicBonuses = DEFAULT_RELIC_BONUSES;
  private currentChapterId: ChapterId = 'prolog';
  private loreToast: { title: string; text: string } | null = null;
  private loreToastTimer = 0;
  private subQuestHint: string | null = null;
  private subQuestHintTimer = 0;
  private subQuestTriggerCount = 0;
  private interruptCount = 0;
  private counterCount = 0;
  private rigDropsCompleted = 0;
  private directiveCompleted = false;
  private arenaObstacles: ArenaObstacle[] = [];
  private obstacleHitCooldown = 0;

  // Entities
  private enemies: EnemyRig[] = [];
  private crewNpcs: CrewNpcRig[] = [];
  private interactables: InteractableNode[] = [];
  private pickups: ArenaPickup[] = [];
  private emergencyQuest: EmergencyQuestSnapshot | null = null;
  private emergencySpawnDelay = 0;
  private emergencyVariant = 0;
  private activeRadioIntercept: CrewRadioIntercept | null = null;
  private radioBannerTimer = 0;
  private triggeredChapterRadios = new Set<string>();
  private nextPickupId = 1;
  private floatingTexts: FloatingWorldText[] = [];
  private nextTextId = 1;
  private nextEnemyId = 1;
  private arenaRadius = 46;
  private sharedArenaMats = new Set<THREE.Material>();
  private deckMat!: THREE.MeshStandardMaterial;
  private puddleMat!: THREE.MeshPhysicalMaterial;
  private walkwayMat!: THREE.MeshStandardMaterial;
  private contMat!: THREE.MeshStandardMaterial;
  private postMat!: THREE.MeshStandardMaterial;
  private bulbMat!: THREE.MeshStandardMaterial;
  private bollardMat!: THREE.MeshStandardMaterial;
  private buoyMat!: THREE.MeshStandardMaterial;
  private stanchionMat!: THREE.MeshStandardMaterial;
  private pipeMat!: THREE.MeshStandardMaterial;
  private palletMat!: THREE.MeshStandardMaterial;
  private fenderMat!: THREE.MeshStandardMaterial;
  private spoolMat!: THREE.MeshStandardMaterial;
  private obstacles: Array<{ x: number; z: number; rx: number; rz: number }> = [];

  private frameId = 0;
  private destroyed = false;
  private lastHudPush = 0;
  private lastHudSignature = '';
  private chapterDoneEmitted = false;
  private defeatEmitted = false;
  private titleOrbitAngle = 0;

  constructor(
    container: HTMLElement,
    initialQuality: GraphicsQuality,
    initialDifficulty: DifficultyLevel,
    initialKeybindings: Keybindings,
    callbacks: SceneCallbacks,
  ) {
    this.container = container;
    this.quality = initialQuality;
    this.difficulty = initialDifficulty;
    this.keybindings = { ...initialKeybindings };
    this.callbacks = callbacks;

    this.isSoftwareGl = this.detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x101824);
    this.scene.fog = new THREE.FogExp2(0x142030, 0.013);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(54, w / h, 0.15, 420);

    // Three-point / warm-cool contrast lighting
    this.hemiLight = new THREE.HemisphereLight(0x5c80a6, 0x241c15, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffcf87, 2.7);
    this.keyLight.position.set(28, 42, 22);
    const shadowRes = this.isSoftwareGl ? 1024 : 2048;
    this.keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 135;
    const d = 48;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Cool/cyan rim backlight for sharp metallic edge separation on hero exosuit & containers
    this.rimLight = new THREE.DirectionalLight(0x5ea9ff, 1.45);
    this.rimLight.position.set(-24, 16, -26);
    this.scene.add(this.rimLight);

    // Pooled zero-GC dynamic combat impact PointLight
    this.combatLight = new THREE.PointLight(0xff8c38, 0, 15, 1.7);
    this.combatLight.position.set(0, 1.6, 12);
    this.scene.add(this.combatLight);

    // Warm cinematic portrait fill light active solely on Title Screen to sculpt Hero face & copper coils cleanly
    this.titlePortraitLight = new THREE.PointLight(0xffdcb2, 1.4, 9.5, 1.35);
    this.titlePortraitLight.position.set(1.3, 2.25, 10.1);
    this.titlePortraitLight.castShadow = false;
    this.scene.add(this.titlePortraitLight);

    // Overhead pier floodlight spotlights casting real illumination pools onto wet floor
    for (const [sx, sz, tx, tz] of [
      [-14, -10, -5, 2],
      [15, -8, 7, 4],
    ] as const) {
      const spot = new THREE.SpotLight(0xffdca3, 42, 56, Math.PI * 0.28, 0.65, 1.35);
      spot.position.set(sx, 19, sz);
      spot.target.position.set(tx, 0, tz);
      this.scene.add(spot);
      this.scene.add(spot.target);
    }

    // Harbor Gantry Sweeping Searchlight for atmospheric dockyard depth
    this.searchSpotLight = new THREE.SpotLight(0xa5d8ff, 36, 88, Math.PI * 0.17, 0.72, 1.35);
    this.searchSpotLight.position.set(-26, 24, -26);
    this.searchSpotLight.target.position.set(0, 0, -6);
    this.scene.add(this.searchSpotLight);
    this.scene.add(this.searchSpotLight.target);

    // Outer ocean plane (extends to expanded fog horizon so arena never floats in void)
    const waterGeo = new THREE.PlaneGeometry(720, 720);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0b2030,
      metalness: 0.58,
      roughness: 0.24,
    });
    waterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.waterUniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vWorldPos;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float wave1 = sin(vWorldPos.x * 0.24 + uTime * 1.15) * cos(vWorldPos.z * 0.22 - uTime * 0.85);
           float wave2 = sin((vWorldPos.x + vWorldPos.z) * 0.14 - uTime * 0.7);
           diffuseColor.rgb += vec3(0.015, 0.042, 0.062) * (0.5 + 0.5 * (wave1 * 0.65 + wave2 * 0.35));`,
        );
    };
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.y = -0.82;
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // Procedural Horizon Sky Dome + Distant Harbor Archipelago Ring
    const skyGeo = new THREE.SphereGeometry(300, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGlowColor;
        varying vec3 vDir;
        void main() {
          vec3 base = mix(uHorizonColor, uTopColor, clamp(vDir.y * 1.4, 0.0, 1.0));
          float rim = pow(max(0.0, 1.0 - abs(vDir.y) * 3.5), 3.0);
          gl_FragColor = vec4(base + uGlowColor * rim * 0.28, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    this.harborRing = createDistantHarborRing();
    this.scene.add(this.harborRing);

    // Shared pre-allocated projectile pool (zero per-shot allocations)
    this.boltGeo = new THREE.SphereGeometry(0.22, 8, 8);
    this.boltMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    for (let i = 0; i < 28; i++) {
      const mat = this.boltMat.clone();
      const mesh = new THREE.Mesh(this.boltGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.boltPool.push({
        mesh,
        pos: mesh.position,
        vel: new THREE.Vector3(),
        life: 0,
        damage: 9,
        active: false,
        fromPlayer: false,
      });
    }

    // Atmosphere meshes (mist & god-rays) created during initSceneAsync alongside character rigs

    // Fine atmospheric dust motes across expanded harbor (delicate small motes, zero white blobs)
    const dustCount = 110;
    const dustGeo = new THREE.SphereGeometry(0.034, 5, 5);
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xffdda0,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dustInstanced = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    this.dustInstanced.frustumCulled = false;
    this.dustOffsets = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      this.dustOffsets[i * 3] = (Math.random() - 0.5) * 84;
      this.dustOffsets[i * 3 + 1] = 1.2 + Math.random() * 14;
      this.dustOffsets[i * 3 + 2] = (Math.random() - 0.5) * 84;
    }
    this.scene.add(this.dustInstanced);

    // Instanced wind-slanted harbor rain streaks (1 single draw call, quality-scaled)
    const rainGeo = new THREE.BoxGeometry(0.016, 0.72, 0.016);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xaad4f5,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.rainInstanced = new THREE.InstancedMesh(rainGeo, rainMat, this.maxRainCount);
    this.rainInstanced.frustumCulled = false;
    this.rainDrops = new Float32Array(this.maxRainCount * 4);
    for (let i = 0; i < this.maxRainCount; i++) {
      this.rainDrops[i * 4] = (Math.random() - 0.5) * 80;
      this.rainDrops[i * 4 + 1] = 1 + Math.random() * 18;
      this.rainDrops[i * 4 + 2] = (Math.random() - 0.5) * 80;
      this.rainDrops[i * 4 + 3] = 17 + Math.random() * 7;
    }
    this.scene.add(this.rainInstanced);

    // Pooled sparks (InstancedMesh, zero GC)
    const sparkCount = 96;
    const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.24);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.sparkInstanced = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    this.sparkInstanced.frustumCulled = false;
    for (let i = 0; i < sparkCount; i++) {
      this.sparks.push({
        pos: new THREE.Vector3(0, -50, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        scale: 0,
        color: new THREE.Color(0xffc04d),
      });
      _v1.set(0, -100, 0);
      _quat.identity();
      _scale.setScalar(0);
      _mat4.compose(_v1, _quat, _scale);
      this.sparkInstanced.setMatrixAt(i, _mat4);
    }
    this.sparkInstanced.instanceMatrix.needsUpdate = true;
    this.scene.add(this.sparkInstanced);

    // Pooled physical metal debris shards (InstancedMesh, zero GC)
    const debrisCount = 48;
    const debrisGeo = new THREE.BoxGeometry(0.18, 0.08, 0.22);
    const debrisMat = new THREE.MeshStandardMaterial({
      color: 0x9aa4b2,
      metalness: 0.84,
      roughness: 0.34,
    });
    this.debrisInstanced = new THREE.InstancedMesh(debrisGeo, debrisMat, debrisCount);
    this.debrisInstanced.frustumCulled = false;
    for (let i = 0; i < debrisCount; i++) {
      this.debris.push({
        pos: new THREE.Vector3(0, -50, 0),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        rotVel: new THREE.Vector3(),
        life: 0,
        maxLife: 1.0,
        scale: 0,
      });
      _v1.set(0, -100, 0);
      _quat.identity();
      _scale.setScalar(0);
      _mat4.compose(_v1, _quat, _scale);
      this.debrisInstanced.setMatrixAt(i, _mat4);
    }
    this.debrisInstanced.instanceMatrix.needsUpdate = true;
    this.scene.add(this.debrisInstanced);

    // Shockwave ring (Slam [3])
    const swGeo = new THREE.RingGeometry(0.8, 1.35, 32);
    swGeo.rotateX(-Math.PI / 2);
    const swMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shockwaveRing = new THREE.Mesh(swGeo, swMat);
    this.shockwaveRing.position.y = 0.15;
    this.scene.add(this.shockwaveRing);

    // Crane impact expanding ring
    const cswGeo = new THREE.RingGeometry(0.9, 1.75, 32);
    cswGeo.rotateX(-Math.PI / 2);
    const cswMat = new THREE.MeshBasicMaterial({
      color: 0xf2cb77,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.craneShockDome = new THREE.Mesh(cswGeo, cswMat);
    this.craneShockDome.position.y = 0.16;
    this.scene.add(this.craneShockDome);

    // Iron Gauntlet Melee Strike Arc
    const arcGeo = new THREE.RingGeometry(0.95, 2.55, 18, 1, Math.PI * 0.05, Math.PI * 0.9);
    arcGeo.rotateX(-Math.PI / 2);
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xf7dc94,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.strikeArcMesh = new THREE.Mesh(arcGeo, arcMat);
    this.strikeArcMesh.visible = false;
    this.scene.add(this.strikeArcMesh);

    // 3rd-Hit Hydraulic Finisher Forward Shock Wave
    const fwGeo = new THREE.RingGeometry(0.55, 1.35, 20, 1, Math.PI * 0.15, Math.PI * 0.7);
    fwGeo.rotateX(-Math.PI / 2);
    const fwMat = new THREE.MeshBasicMaterial({
      color: 0xff8c38,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.finisherWaveMesh = new THREE.Mesh(fwGeo, fwMat);
    this.finisherWaveMesh.visible = false;
    this.scene.add(this.finisherWaveMesh);

    // Crane target preview ring (shows front drop spot 5.2m ahead of Artem)
    const cpGeo = new THREE.RingGeometry(1.35, 1.85, 24);
    cpGeo.rotateX(-Math.PI / 2);
    const cpMat = new THREE.MeshBasicMaterial({
      color: 0xf2cb77,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.cranePreviewRing = new THREE.Mesh(cpGeo, cpMat);
    this.cranePreviewRing.position.y = 0.06;
    this.cranePreviewRing.visible = false;
    this.scene.add(this.cranePreviewRing);

    // Active Auto-Target ground lock reticle
    const tlGeo = new THREE.RingGeometry(0.92, 1.24, 28);
    tlGeo.rotateX(-Math.PI / 2);
    const tlMat = new THREE.MeshBasicMaterial({
      color: 0xf2cb77,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.targetLockRing = new THREE.Mesh(tlGeo, tlMat);
    this.targetLockRing.position.y = 0.07;
    this.targetLockRing.visible = false;
    this.scene.add(this.targetLockRing);

    // Grapple line
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(0, 1, 0),
    ]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xf2cb77 });
    this.grappleLine = new THREE.Line(lineGeo, lineMat);
    this.grappleLine.visible = false;
    this.scene.add(this.grappleLine);

    this.scene.add(this.arenaGroup);
    this.setupComposer(w, h);
    this.attachEvents();
    void this.initSceneAsync();
  }

  private async initSceneAsync(): Promise<void> {
    const yieldFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

    this.callbacks.onLoadProgress?.(0.04, 'textures');
    const textures = await loadGameTexturesAsync(this.renderer, {
      onProgress: (p, stage) => this.callbacks.onLoadProgress?.(p, stage),
      signal: this.initCancelSignal,
    });
    if (this.destroyed) {
      textures.dispose();
      return;
    }
    this.textures = textures;

    // Studio environment reflections + shared arena PBR materials
    this.callbacks.onLoadProgress?.(0.6, 'environment');
    await yieldFrame();
    if (this.destroyed) return;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    this.deckMat = new THREE.MeshStandardMaterial({
      map: textures.deckAlbedo,
      roughnessMap: textures.deckRoughness,
      normalMap: textures.deckNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.48,
      metalness: 0.48,
      color: 0xffffff,
    });
    this.puddleMat = new THREE.MeshPhysicalMaterial({
      color: 0x203a52,
      roughness: 0.02,
      metalness: 0.96,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.2,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.puddleMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.waterUniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPuddleWorld;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvPuddleWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vPuddleWorld;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float r1 = sin(length(vPuddleWorld.xz - vec2(-6.5, 4.2)) * 9.0 - uTime * 5.2);
           float r2 = sin(length(vPuddleWorld.xz - vec2(7.4, -3.5)) * 8.5 - uTime * 4.7);
           float ripple = smoothstep(0.65, 1.0, (r1 + r2) * 0.5);
           diffuseColor.rgb += vec3(0.08, 0.14, 0.18) * ripple;`,
        );
    };
    this.walkwayMat = new THREE.MeshStandardMaterial({
      map: textures.rustMetalAlbedo,
      roughnessMap: textures.rustMetalRoughness,
      normalMap: textures.rustNormal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.7,
      metalness: 0.58,
      color: 0xffffff,
    });
    this.contMat = new THREE.MeshStandardMaterial({
      map: textures.rustMetalAlbedo,
      roughnessMap: textures.rustMetalRoughness,
      normalMap: textures.rustNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.62,
      metalness: 0.55,
    });
    this.postMat = new THREE.MeshStandardMaterial({ color: 0x242b35, metalness: 0.8, roughness: 0.4 });
    this.bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffd28e,
      emissive: 0xffd28e,
      emissiveIntensity: 2.2,
    });
    this.bollardMat = new THREE.MeshStandardMaterial({
      color: 0x3b4452,
      metalness: 0.85,
      roughness: 0.38,
      normalMap: textures.rustNormal,
    });
    this.buoyMat = new THREE.MeshStandardMaterial({
      color: 0xd96b27,
      roughness: 0.48,
      metalness: 0.35,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.42,
    });
    this.stanchionMat = new THREE.MeshStandardMaterial({
      map: textures.hazardAlbedo,
      roughness: 0.48,
      metalness: 0.6,
    });
    this.pipeMat = new THREE.MeshStandardMaterial({
      color: 0x3b4452,
      metalness: 0.86,
      roughness: 0.34,
      normalMap: textures.rustNormal,
    });
    this.palletMat = new THREE.MeshStandardMaterial({
      color: 0x6b4c32,
      roughness: 0.86,
      metalness: 0.08,
      normalMap: textures.deckNormal,
    });
    this.fenderMat = new THREE.MeshStandardMaterial({
      color: 0x171a20,
      roughness: 0.88,
      metalness: 0.1,
    });
    this.spoolMat = new THREE.MeshStandardMaterial({
      color: 0x3f4754,
      metalness: 0.72,
      roughness: 0.48,
      normalMap: textures.rustNormal,
    });
    [
      this.deckMat,
      this.puddleMat,
      this.walkwayMat,
      this.contMat,
      this.postMat,
      this.bulbMat,
      this.bollardMat,
      this.buoyMat,
      this.stanchionMat,
      this.pipeMat,
      this.palletMat,
      this.fenderMat,
      this.spoolMat,
    ].forEach((m) => this.sharedArenaMats.add(m));

    // Character rigs, Verlet Hero Cape, Polina L., Crane, Crew NPCs & Harbor Atmosphere
    this.callbacks.onLoadProgress?.(0.72, 'models');
    await yieldFrame();
    if (this.destroyed) return;

    this.hero = createHeroModel(textures);
    this.scene.add(this.hero.group);

    this.heroCape = new VerletCapeSimulation(textures.fabricNormal);
    this.scene.add(this.heroCape.mesh);

    this.assistDrone = createAssistDrone(textures);
    this.assistDrone.group.position.set(-1.5, 1.85, 13);
    this.scene.add(this.assistDrone.group);

    this.polinaShip = createPolinaShipLOD(textures);
    this.polinaShip.position.set(-41, -1.0, -18);
    this.polinaShip.rotation.y = 0.35;
    this.scene.add(this.polinaShip);

    this.crane = createGantryCrane(textures);
    this.crane.group.position.set(0, 0, -6);
    this.scene.add(this.crane.group);

    const crewSpecs: Array<{ role: 'yaga' | 'grandpa' | 'nail'; x: number; z: number; yaw: number }> = [
      { role: 'grandpa', x: -9.8, z: -5.2, yaw: -Math.PI * 0.45 },
      { role: 'yaga', x: -32.5, z: -9.5, yaw: -0.95 },
      { role: 'nail', x: -31.5, z: 8.5, yaw: -1.2 },
    ];
    for (const spec of crewSpecs) {
      const npc = createCrewNpcModel(spec.role, textures);
      npc.group.position.set(spec.x, 0, spec.z);
      npc.homePos.set(spec.x, 0, spec.z);
      npc.baseYaw = spec.yaw;
      npc.group.rotation.y = spec.yaw;
      this.scene.add(npc.group);
      this.crewNpcs.push(npc);
    }

    for (let i = 0; i < 3; i++) {
      const airship = createAirshipLOD(textures);
      airship.position.set(-52 + i * 54, 24 + (i % 2) * 6, -48 - i * 18);
      airship.rotation.y = i % 2 === 0 ? 0.25 : -0.4;
      this.scene.add(airship);
      this.airships.push(airship);
    }

    const mistCanvas = document.createElement('canvas');
    mistCanvas.width = 128;
    mistCanvas.height = 128;
    const mCtx = mistCanvas.getContext('2d');
    if (mCtx) {
      const grad = mCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
      grad.addColorStop(0, 'rgba(160, 195, 225, 0.20)');
      grad.addColorStop(0.5, 'rgba(120, 155, 188, 0.08)');
      grad.addColorStop(1, 'rgba(90, 120, 150, 0)');
      mCtx.fillStyle = grad;
      mCtx.fillRect(0, 0, 128, 128);
    }
    this.groundMistTex = new THREE.CanvasTexture(mistCanvas);

    const mistGeo = new THREE.PlaneGeometry(30, 30);
    mistGeo.rotateX(-Math.PI / 2);
    const mistCoords: Array<[number, number, number]> = [
      [-18, 0.14, -14],
      [17, 0.18, -13],
      [-8, 0.14, 9],
      [18, 0.2, 12],
      [0, 0.16, -3],
      [-28, 0.18, 18],
      [8, 0.15, 24],
      [-32, 0.17, -26],
      [29, 0.16, -24],
      [26, 0.19, 26],
    ];
    mistCoords.forEach(([mx, my, mz], idx) => {
      const mMat = new THREE.MeshBasicMaterial({
        map: this.groundMistTex,
        color: 0x9bb8d3,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      });
      const mistMesh = new THREE.Mesh(mistGeo, mMat);
      mistMesh.position.set(mx, my, mz);
      this.scene.add(mistMesh);
      this.mistPlanes.push({ mesh: mistMesh, baseX: mx, baseZ: mz, phase: idx * 1.15 });
    });

    const outerRayGeo = new THREE.ConeGeometry(10.5, 44, 20, 1, true);
    const innerRayGeo = new THREE.ConeGeometry(5.2, 42, 16, 1, true);
    for (let i = 0; i < 3; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xffd58a,
        transparent: true,
        opacity: 0.024,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const outerRay = new THREE.Mesh(outerRayGeo, outerMat);
      outerRay.position.set(-11 + i * 11, 21, -10 + (i % 2) * 7);
      outerRay.rotation.z = -0.22;
      outerRay.rotation.x = 0.14;
      this.scene.add(outerRay);
      this.godRays.push(outerRay);

      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xffe4aa,
        transparent: true,
        opacity: 0.03,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const innerRay = new THREE.Mesh(innerRayGeo, innerMat);
      innerRay.position.copy(outerRay.position);
      innerRay.rotation.copy(outerRay.rotation);
      this.scene.add(innerRay);
      this.godRays.push(innerRay);
    }

    this.callbacks.onLoadProgress?.(0.88, 'arena');
    await yieldFrame();
    if (this.destroyed) return;

    this.isSceneReady = true;
    if (this.pendingExternalState) {
      this.syncExternalState(this.pendingExternalState);
      this.pendingExternalState = null;
    }
    this.applyGraphicsQuality(this.quality);
    if (this.pendingOrdnance) {
      this.setOrdnance(this.pendingOrdnance);
      this.pendingOrdnance = null;
    }
    if (this.pendingMode) {
      this.setMode(this.pendingMode);
      this.pendingMode = null;
    }
    if (this.pendingArenaArgs) {
      const args = this.pendingArenaArgs;
      this.pendingArenaArgs = null;
      this.loadArena(...args);
    } else {
      this.loadArena('port_gravel', 3, 2);
    }

    // Warm up initial Hero cape & Title/Arena frame so first paint is crisp
    this.update(0.016, 0.25);
    this.heroCape.resetToAnchor(this.hero.chestPivot);
    this.renderer.render(this.scene, this.camera);

    this.callbacks.onLoadProgress?.(1, 'ready');
    this.lastTimeMs = performance.now();
    this.startLoop();
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private setupComposer(w: number, h: number): void {
    if (this.isSoftwareGl) {
      this.composer = null;
      return;
    }
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(w / 2), Math.floor(h / 2)),
      0.26,
      0.4,
      0.94,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  public setMode(mode: GameModeState): void {
    this.mode = mode;
    if (!this.isSceneReady) {
      this.pendingMode = mode;
      return;
    }
    if (mode === 'playing') {
      this.hero.bodyPivot.rotation.y = this.playerYaw;
      this.hero.headPivot.rotation.y = 0;
    } else {
      this.keysDown.clear();
      this.lmbDown = false;
      this.rmbDown = false;
      this.virtualMoveX = 0;
      this.virtualMoveZ = 0;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public setDifficulty(diff: DifficultyLevel): void {
    this.difficulty = diff;
  }

  public setKeybindings(kb: Keybindings, rmbJumpTap: boolean): void {
    this.keybindings = { ...kb };
    this.rmbJumpTap = rmbJumpTap;
  }

  public setOrdnance(ammo: AmmoType): void {
    this.activeAmmo = ammo;
    if (!this.isSceneReady) {
      this.pendingOrdnance = ammo;
      return;
    }
    const mod = computeAmmoAttackModifiers(ammo);
    this.hero.gauntletCoreMat.color.setHex(mod.arcHex);
    this.hero.gauntletCoreMat.emissive.setHex(mod.arcHex);
  }

  public triggerOrdnance(): void {
    this.triggerAttack();
  }

  public syncExternalState(state: {
    isMobile?: boolean;
    inputMode?: InputMode;
    activeAmmo?: AmmoType;
    isRu?: boolean;
  }): void {
    if (!this.isSceneReady) {
      this.pendingExternalState = { ...(this.pendingExternalState ?? {}), ...state };
    }
    if (typeof state.isMobile === 'boolean' && state.isMobile !== this.isMobile) {
      this.isMobile = state.isMobile;
      this.cameraCtrl.setTargetDistance(state.isMobile ? Math.max(this.cameraCtrl.targetDistance, 12.6) : 11.5);
    }
    if (state.inputMode) {
      this.inputMode = state.inputMode;
    }
    if (state.activeAmmo) {
      this.setOrdnance(state.activeAmmo);
    }
    if (typeof state.isRu === 'boolean') {
      this.isRu = state.isRu;
    }
  }

  public applyGraphicsQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    const dprCap = this.isSoftwareGl
      ? 1
      : quality === 'low'
        ? 1
        : quality === 'balanced'
          ? 1.25
          : quality === 'high'
            ? 1.5
            : 2.0;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));

    const enableLights = !this.isSoftwareGl && (quality === 'high' || quality === 'cinematic');
    this.renderer.shadowMap.enabled = enableLights;
    this.keyLight.castShadow = enableLights;
    if (this.hero) {
      this.hero.helmetSpotLight.visible = enableLights;
      this.hero.helmetBeam.visible = enableLights;
    }
    this.searchSpotLight.visible = enableLights;

    const showRays = quality === 'high' || quality === 'cinematic';
    for (const ray of this.godRays) {
      ray.visible = showRays;
    }
    for (const mist of this.mistPlanes) {
      mist.mesh.visible = quality !== 'low';
    }
    this.dustInstanced.visible = quality !== 'low';

    if (this.isSoftwareGl || quality === 'low') {
      this.rainInstanced.visible = false;
    } else {
      this.rainInstanced.visible = true;
      this.rainInstanced.count = quality === 'balanced' ? 56 : this.maxRainCount;
    }

    if (this.bloomPass) {
      this.bloomPass.enabled = quality === 'cinematic' || quality === 'high';
      this.bloomPass.strength = quality === 'cinematic' ? 0.34 : 0.22;
      this.bloomPass.threshold = 0.94;
    }
  }

  private clearArenaGroup(): void {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    this.arenaGroup.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
        mesh.geometry.dispose();
        disposedGeos.add(mesh.geometry);
      }
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (!this.sharedArenaMats.has(m) && !disposedMats.has(m)) {
            m.dispose();
            disposedMats.add(m);
          }
        }
      }
    });
    while (this.arenaGroup.children.length > 0) {
      this.arenaGroup.remove(this.arenaGroup.children[0]);
    }
  }

  public loadArena(
    theme: ArenaTheme,
    objectiveCount: number,
    enemyWaves: number,
    bonuses: RelicBonuses = DEFAULT_RELIC_BONUSES,
    blueprint?: ChapterBlueprint,
    chapterId: ChapterId = 'prolog',
    unlockedLore: ChapterId[] = [],
  ): void {
    if (!this.isSceneReady || !this.textures) {
      this.pendingArenaArgs = [theme, objectiveCount, enemyWaves, bonuses, blueprint, chapterId, unlockedLore];
      return;
    }
    this.currentTheme = theme;
    this.currentChapterId = chapterId;
    this.relicBonuses = bonuses;
    this.loreToast = null;
    this.loreToastTimer = 0;
    this.subQuestHint = null;
    this.subQuestHintTimer = 0;
    this.subQuestTriggerCount = 0;
    this.interruptCount = 0;
    this.counterCount = 0;
    this.rigDropsCompleted = 0;
    this.directiveCompleted = false;
    this.emergencyQuest = null;
    this.emergencySpawnDelay = 0.45;
    this.activeRadioIntercept = null;
    this.radioBannerTimer = 0;
    this.finisherWaveTimer = 0;
    this.finisherWaveMesh.visible = false;
    this.combatLightIntensity = 0;
    this.combatLight.intensity = 0;
    const matchedRadio = CREW_RADIO_INTERCEPTS.find((r) => r.chapterId === chapterId) ?? null;
    if (matchedRadio) {
      this.activeRadioIntercept = matchedRadio;
      this.radioBannerTimer = 15.0;
      if (!this.triggeredChapterRadios.has(matchedRadio.id)) {
        this.triggeredChapterRadios.add(matchedRadio.id);
        this.callbacks.onRadioUnlocked?.(matchedRadio.id, matchedRadio.speaker);
      }
    }
    const pal = THEME_PALETTES[theme];

    (this.scene.background as THREE.Color).setHex(pal.bg);
    this.skyUniforms.uTopColor.value.setHex(pal.bg);
    this.skyUniforms.uHorizonColor.value.setHex(pal.fogColor);
    this.skyUniforms.uGlowColor.value.setHex(pal.godRayColor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(pal.fogColor);
      this.scene.fog.density = pal.fogDensity;
    }
    this.keyLight.color.setHex(pal.keyColor);
    this.keyLight.intensity = pal.keyIntensity;
    this.rimLight.color.setHex(theme === 'abyssal_archive' ? 0x34d399 : 0x5ea9ff);
    this.rimLight.intensity = theme === 'zero_mooring' ? 1.75 : 1.48;
    this.hemiLight.color.setHex(pal.hemiSky);
    this.hemiLight.groundColor.setHex(pal.hemiGround);
    this.hemiLight.intensity = pal.hemiIntensity;
    (this.waterMesh.material as THREE.MeshStandardMaterial).color.setHex(pal.waterColor);
    for (const ray of this.godRays) {
      (ray.material as THREE.MeshBasicMaterial).color.setHex(pal.godRayColor);
    }
    for (const mist of this.mistPlanes) {
      (mist.mesh.material as THREE.MeshBasicMaterial).color.setHex(pal.fogColor).lerp(_color.setHex(0xffffff), 0.38);
    }

    // Clear & dispose previous dynamic arena props cleanly
    this.clearArenaGroup();
    this.buoyInstanced = null;
    this.buoyBasePos = [];
    this.isFlying = false;
    this.isSwimming = false;
    this.wasSwimming = false;
    this.fencingStanceTimer = 0;
    this.shootRecoilTimer = 0;
    this.muzzleFlashTimer = 0;
    this.flickerLights = [];
    this.enemies.forEach((e) => {
      this.scene.remove(e.group);
      disposeObjectTree(e.group);
    });
    this.enemies = [];
    for (const b of this.boltPool) {
      b.active = false;
      b.fromPlayer = false;
      b.mesh.visible = false;
    }
    this.interactables.forEach((n) => {
      this.scene.remove(n.group);
      disposeObjectTree(n.group);
    });
    this.interactables = [];
    this.arenaObstacles.forEach((o) => {
      this.scene.remove(o.group);
      disposeObjectTree(o.group);
    });
    this.arenaObstacles = [];
    this.pickups.forEach((p) => {
      this.scene.remove(p.group);
      disposeObjectTree(p.group);
    });
    this.pickups = [];
    this.obstacles = [];
    this.obstacleHitCooldown = 0;

    // Update shared arena material tints in-place (instant chapter load)
    this.bulbMat.color.setHex(pal.keyColor);
    this.bulbMat.emissive.setHex(pal.keyColor);
    this.buoyMat.emissive.setHex(pal.nodeAccent);

    // Expanded main pier / platform deck (92m x 92m wet industrial steel catching spotlight reflections)
    const deckGeo = new THREE.BoxGeometry(92, 1.8, 92);
    const mainDeck = new THREE.Mesh(deckGeo, this.deckMat);
    mainDeck.position.y = -0.9;
    mainDeck.receiveShadow = true;
    mainDeck.updateMatrix();
    mainDeck.matrixAutoUpdate = false;
    this.arenaGroup.add(mainDeck);

    // Subtle specular rainwater sheen patches with animated raindrop ripples
    const puddleGeo = new THREE.CircleGeometry(1, 20);
    puddleGeo.rotateX(-Math.PI / 2);
    const puddlePlacements: Array<[number, number, number, number, number]> = [
      [-6.5, 4.2, 2.8, 1.9, 0.4],
      [7.4, -3.5, 3.3, 2.2, -0.5],
      [-11.2, -7.8, 2.4, 1.5, 0.8],
      [2.1, 8.6, 3.1, 1.8, -0.2],
      [11.8, 5.4, 2.5, 2.0, 0.9],
      [-2.8, -11.4, 3.6, 2.1, 0.15],
      [-13.8, 11.2, 2.2, 1.7, -0.7],
      [14.2, -10.6, 2.7, 1.8, 0.5],
      [0.4, 0.9, 2.3, 1.4, -0.35],
      [-8.4, 13.5, 2.9, 1.6, 0.6],
      [8.9, 14.1, 2.4, 1.9, -0.45],
      [-16.0, -1.2, 2.6, 1.5, 0.25],
      [-26.5, 16.0, 3.4, 2.1, 0.3],
      [27.2, 15.4, 3.1, 2.0, -0.4],
      [-25.4, -22.8, 3.5, 2.3, 0.6],
      [26.0, -21.5, 3.2, 1.9, -0.55],
      [0.0, -29.0, 4.0, 2.2, 0.1],
      [0.0, 29.5, 3.8, 2.0, -0.15],
    ];
    puddlePlacements.forEach(([px, pz, sx, sz, rot]) => {
      const puddle = new THREE.Mesh(puddleGeo, this.puddleMat);
      puddle.position.set(px, 0.014, pz);
      puddle.scale.set(sx, 1, sz);
      puddle.rotation.y = rot;
      puddle.receiveShadow = true;
      this.arenaGroup.add(puddle);
    });

    // Outer lower pier catwalks & north cargo apron pier
    for (const sx of [-49, 49]) {
      const cat = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.7, 76), this.walkwayMat);
      cat.position.set(sx, -0.55, 0);
      cat.receiveShadow = true;
      cat.updateMatrix();
      cat.matrixAutoUpdate = false;
      this.arenaGroup.add(cat);
    }
    const northApron = new THREE.Mesh(new THREE.BoxGeometry(82, 0.7, 5.5), this.walkwayMat);
    northApron.position.set(0, -0.55, -49);
    northApron.receiveShadow = true;
    northApron.updateMatrix();
    northApron.matrixAutoUpdate = false;
    this.arenaGroup.add(northApron);

    // Instanced Cargo Containers (36 containers across expanded tactical bays & perimeter, keeping center clear)
    const contGeo = new THREE.BoxGeometry(4.4, 2.5, 2.2);
    const contPositions: Array<[number, number, number]> = [
      [-18, -18, 0.1], [-18, -15.3, -0.05], [17, -18, -0.1], [19, -12, 1.5],
      [-20, 6, 1.55], [20, 8, 1.58], [-12, -21, 0.0], [11, -21, 0.08],
      [-14, 18, 0.2], [14, 17, -0.15], [-9, -11, 0.15], [10, -11, -0.2],
      [-26, -4, 1.57], [26, -2, 1.57], [0, -31, 0], [-27, 17, 0.4],
      [27, 17, -0.35], [-10, 27, 0.05], [10, 27, -0.08],
      [-34, -26, 0.08], [-34, -23.2, -0.04], [34, -26, -0.08], [35, -18, 1.52],
      [-36, 4, 1.56], [36, 5, 1.58], [-35, 26, 0.24], [34, 26, -0.22],
      [-24, -34, 0.02], [24, -34, -0.04], [-11, -35, 0.12], [12, -35, -0.1],
      [-24, 34, 0.15], [24, 34, -0.14], [-38, -11, 1.57], [38, -10, 1.57],
      [-34, -26, 0.08],
    ];
    this.containerInstances = new THREE.InstancedMesh(contGeo, this.contMat, contPositions.length);
    this.containerInstances.castShadow = true;
    this.containerInstances.receiveShadow = true;
    const paletteHex = [0x6e3528, 0x2c4863, 0x735b2a, 0x2f5446, 0x4b4f58];

    contPositions.forEach(([x, z, rot], idx) => {
      const isUpper = idx === contPositions.length - 1;
      const y = isUpper ? 3.75 : 1.25;
      _v1.set(x, y, z);
      _quat.setFromAxisAngle(_upAxis, rot);
      const s = 0.94 + (idx % 3) * 0.04;
      _scale.set(s, s, s);
      _mat4.compose(_v1, _quat, _scale);
      this.containerInstances!.setMatrixAt(idx, _mat4);
      _color.setHex(paletteHex[idx % paletteHex.length]);
      this.containerInstances!.setColorAt(idx, _color);

      if (!isUpper && Math.abs(x) < 42 && Math.abs(z) < 42) {
        const hw = Math.abs(Math.cos(rot)) * 2.2 + Math.abs(Math.sin(rot)) * 1.1;
        const hd = Math.abs(Math.sin(rot)) * 2.2 + Math.abs(Math.cos(rot)) * 1.1;
        this.obstacles.push({ x, z, rx: hw + 0.45, rz: hd + 0.45 });
      }
    });
    this.containerInstances.instanceMatrix.needsUpdate = true;
    if (this.containerInstances.instanceColor) this.containerInstances.instanceColor.needsUpdate = true;
    this.containerInstances.computeBoundingSphere();
    this.containerInstances.updateMatrix();
    this.containerInstances.matrixAutoUpdate = false;
    this.arenaGroup.add(this.containerInstances);

    // Instanced Lantern Posts (8 posts across inner & outer quadrants, 4 active PointLights for low shader cost)
    const postGeo = new THREE.CylinderGeometry(0.14, 0.2, 4.2, 8);
    const bulbGeo = new THREE.SphereGeometry(0.28, 10, 10);
    const lanternSpots: Array<[number, number]> = [
      [-18, -18],
      [18, -18],
      [-18, 18],
      [18, 18],
      [-34, -32],
      [34, -32],
      [-34, 32],
      [34, 32],
    ];
    const postInst = new THREE.InstancedMesh(postGeo, this.postMat, lanternSpots.length);
    const bulbInst = new THREE.InstancedMesh(bulbGeo, this.bulbMat, lanternSpots.length);
    _quat.identity();
    _scale.set(1, 1, 1);
    lanternSpots.forEach(([lx, lz], idx) => {
      _v1.set(lx, 2.1, lz);
      _mat4.compose(_v1, _quat, _scale);
      postInst.setMatrixAt(idx, _mat4);
      _v1.set(lx, 4.3, lz);
      _mat4.compose(_v1, _quat, _scale);
      bulbInst.setMatrixAt(idx, _mat4);

      if (idx < 4) {
        const pt = new THREE.PointLight(pal.keyColor, 7.2, 28, 1.5);
        pt.position.set(lx, 4.2, lz);
        this.arenaGroup.add(pt);
        this.flickerLights.push(pt);
      }
    });
    postInst.instanceMatrix.needsUpdate = true;
    bulbInst.instanceMatrix.needsUpdate = true;
    postInst.computeBoundingSphere();
    bulbInst.computeBoundingSphere();
    postInst.updateMatrix();
    postInst.matrixAutoUpdate = false;
    bulbInst.updateMatrix();
    bulbInst.matrixAutoUpdate = false;
    this.arenaGroup.add(postInst, bulbInst);

    // Instanced Steel Mooring Bollards around expanded 92x92 dock perimeter (1 draw call for 24 cleats)
    const bollardGeo = new THREE.CylinderGeometry(0.28, 0.38, 0.88, 10);
    const bollardCoords: Array<[number, number]> = [
      [-42, -40], [-26, -43], [-10, -43], [10, -43], [26, -43], [42, -40],
      [-42, 40], [-26, 43], [-10, 43], [10, 43], [26, 43], [42, 40],
      [-44, -28], [-44, -14], [-44, 0], [-44, 14], [-44, 28],
      [44, -28], [44, -14], [44, 0], [44, 14], [44, 28],
      [-34, -43], [34, 43],
    ];
    const bollardInst = new THREE.InstancedMesh(bollardGeo, this.bollardMat, bollardCoords.length);
    bollardInst.castShadow = true;
    bollardInst.receiveShadow = true;
    bollardCoords.forEach(([bx, bz], idx) => {
      _v1.set(bx, 0.44, bz);
      _quat.identity();
      _scale.setScalar(1);
      _mat4.compose(_v1, _quat, _scale);
      bollardInst.setMatrixAt(idx, _mat4);
    });
    bollardInst.instanceMatrix.needsUpdate = true;
    bollardInst.computeBoundingSphere();
    bollardInst.updateMatrix();
    bollardInst.matrixAutoUpdate = false;
    this.arenaGroup.add(bollardInst);

    // Instanced Bobbing Harbor Channel Buoys around outer basin (1 draw call for 24 beacons)
    const buoyGeo = new THREE.CylinderGeometry(0.24, 0.42, 1.35, 10);
    const buoyCount = 24;
    this.buoyInstanced = new THREE.InstancedMesh(buoyGeo, this.buoyMat, buoyCount);
    this.buoyInstanced.castShadow = false;
    this.buoyInstanced.receiveShadow = true;
    _quat.identity();
    _scale.setScalar(1);
    for (let bi = 0; bi < buoyCount; bi++) {
      const ang = (bi / buoyCount) * Math.PI * 2 + 0.14;
      const dist = 54 + (bi % 2) * 5.5;
      const bx = Math.cos(ang) * dist;
      const bz = Math.sin(ang) * dist;
      this.buoyBasePos.push({ x: bx, z: bz, phase: bi * 0.72 });
      _v1.set(bx, -0.58, bz);
      _mat4.compose(_v1, _quat, _scale);
      this.buoyInstanced.setMatrixAt(bi, _mat4);
    }
    this.buoyInstanced.instanceMatrix.needsUpdate = true;
    this.buoyInstanced.computeBoundingSphere();
    this.arenaGroup.add(this.buoyInstanced);

    // Instanced Yellow-Black Hazard Stanchions framing the expanded dock edges (1 draw call for 28 posts)
    const stanchionGeo = new THREE.BoxGeometry(0.24, 1.05, 0.24);
    const stanchionCoords: Array<[number, number]> = [
      [-45, -36], [-45, -24], [-45, -12], [-45, 0], [-45, 12], [-45, 24], [-45, 36],
      [45, -36], [45, -24], [45, -12], [45, 0], [45, 12], [45, 24], [45, 36],
      [-36, 44.8], [-24, 44.8], [-12, 44.8], [0, 44.8], [12, 44.8], [24, 44.8], [36, 44.8],
      [-36, -44.8], [-24, -44.8], [-12, -44.8], [0, -44.8], [12, -44.8], [24, -44.8], [36, -44.8],
    ];
    const stanchionInst = new THREE.InstancedMesh(stanchionGeo, this.stanchionMat, stanchionCoords.length);
    stanchionInst.castShadow = true;
    stanchionInst.receiveShadow = true;
    stanchionCoords.forEach(([sx, sz], idx) => {
      _v1.set(sx, 0.52, sz);
      _quat.identity();
      _scale.setScalar(1);
      _mat4.compose(_v1, _quat, _scale);
      stanchionInst.setMatrixAt(idx, _mat4);
    });
    stanchionInst.instanceMatrix.needsUpdate = true;
    stanchionInst.computeBoundingSphere();
    stanchionInst.updateMatrix();
    stanchionInst.matrixAutoUpdate = false;
    this.arenaGroup.add(stanchionInst);

    // Instanced Harbor Steam Conduits along expanded pier flanks (1 single draw call for 14 pipe spans)
    const pipeGeo = new THREE.CylinderGeometry(0.18, 0.18, 12, 10);
    pipeGeo.rotateX(Math.PI / 2);
    const pipeCoords: Array<[number, number]> = [
      [-45.6, -34], [-45.6, -21], [-45.6, -8], [-45.6, 5], [-45.6, 18], [-45.6, 31],
      [45.6, -34], [45.6, -21], [45.6, -8], [45.6, 5], [45.6, 18], [45.6, 31],
      [-45.6, 40], [45.6, 40],
    ];
    const pipeInst = new THREE.InstancedMesh(pipeGeo, this.pipeMat, pipeCoords.length);
    pipeInst.castShadow = true;
    pipeInst.receiveShadow = true;
    pipeCoords.forEach(([px, pz], idx) => {
      _v1.set(px, 0.32, pz);
      _quat.identity();
      _scale.setScalar(1);
      _mat4.compose(_v1, _quat, _scale);
      pipeInst.setMatrixAt(idx, _mat4);
    });
    pipeInst.instanceMatrix.needsUpdate = true;
    pipeInst.computeBoundingSphere();
    pipeInst.updateMatrix();
    pipeInst.matrixAutoUpdate = false;
    this.arenaGroup.add(pipeInst);

    // Instanced Wooden Pier Cargo Pallets & Rubber Dock Edge Fenders
    const palletGeo = new THREE.BoxGeometry(1.6, 0.18, 1.3);
    const palletCoords: Array<[number, number, number]> = [
      [-15.2, 8.8, 0.2], [15.4, 9.2, -0.35], [-16.2, -9.8, 0.55], [14.8, -9.2, -0.18],
      [-7.2, 17.5, 0.1], [7.8, 17.8, -0.25], [-19.4, 1.2, 1.4], [19.6, 2.4, -1.2],
      [-28.4, -14.2, 0.45], [28.6, -13.4, -0.3], [-29.2, 19.6, -0.2], [29.4, 20.1, 0.35],
      [-14.5, -28.0, 0.6], [14.8, -28.4, -0.42],
    ];
    const palletInst = new THREE.InstancedMesh(palletGeo, this.palletMat, palletCoords.length);
    palletInst.receiveShadow = true;
    palletCoords.forEach(([px, pz, rot], idx) => {
      _v1.set(px, 0.09, pz);
      _quat.setFromAxisAngle(_upAxis, rot);
      _scale.setScalar(1);
      _mat4.compose(_v1, _quat, _scale);
      palletInst.setMatrixAt(idx, _mat4);
    });
    palletInst.instanceMatrix.needsUpdate = true;
    palletInst.computeBoundingSphere();
    palletInst.updateMatrix();
    palletInst.matrixAutoUpdate = false;
    this.arenaGroup.add(palletInst);

    const fenderGeo = new THREE.BoxGeometry(0.42, 0.72, 2.4);
    const fenderCoords: Array<[number, number]> = [
      [-46.2, -34], [-46.2, -22], [-46.2, -10], [-46.2, 2], [-46.2, 14], [-46.2, 26], [-46.2, 38],
      [46.2, -34], [46.2, -22], [46.2, -10], [46.2, 2], [46.2, 14], [46.2, 26], [46.2, 38],
    ];
    const fenderInst = new THREE.InstancedMesh(fenderGeo, this.fenderMat, fenderCoords.length);
    fenderInst.receiveShadow = true;
    fenderCoords.forEach(([fx, fz], idx) => {
      _v1.set(fx, -0.2, fz);
      _quat.identity();
      _scale.setScalar(1);
      _mat4.compose(_v1, _quat, _scale);
      fenderInst.setMatrixAt(idx, _mat4);
    });
    fenderInst.instanceMatrix.needsUpdate = true;
    fenderInst.computeBoundingSphere();
    fenderInst.updateMatrix();
    fenderInst.matrixAutoUpdate = false;
    this.arenaGroup.add(fenderInst);

    // Instanced Steel Mooring Cable Spools along outer pier berth (1 draw call for 14 heavy drums)
    const spoolGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.68, 12);
    spoolGeo.rotateZ(Math.PI / 2);
    const spoolCoords: Array<[number, number, number]> = [
      [-39.2, -24.5, 0.3], [-39.5, 16.5, -0.4], [39.2, -23.5, 0.5], [39.0, 17.5, -0.25],
      [-24.8, -39.4, 1.4], [24.5, -39.2, 1.55], [-24.2, 39.4, 1.5], [24.4, 39.2, -1.4],
      [-31.2, -12.4, 0.7], [31.0, -10.8, -0.6],
      [-40.5, -2.5, 0.2], [40.5, 3.2, -0.35], [-12.0, 39.5, 1.3], [12.0, -39.5, 1.45],
    ];
    const spoolInst = new THREE.InstancedMesh(spoolGeo, this.spoolMat, spoolCoords.length);
    spoolInst.castShadow = true;
    spoolInst.receiveShadow = true;
    spoolCoords.forEach(([sx, sz, rot], idx) => {
      _v1.set(sx, 0.46, sz);
      _quat.setFromAxisAngle(_upAxis, rot);
      _scale.setScalar(1);
      _mat4.compose(_v1, _quat, _scale);
      spoolInst.setMatrixAt(idx, _mat4);
    });
    spoolInst.instanceMatrix.needsUpdate = true;
    spoolInst.computeBoundingSphere();
    spoolInst.updateMatrix();
    spoolInst.matrixAutoUpdate = false;
    this.arenaGroup.add(spoolInst);

    // Position Polina L. & dockside crew on left harbor berth & calibrate crane reticle
    const dockCrewVisible = theme !== 'abyssal_archive';
    this.polinaShip.visible = dockCrewVisible;
    for (const npc of this.crewNpcs) {
      npc.group.visible = dockCrewVisible;
    }
    this.crane.group.position.set(0, 0, -4);
    const reticleScale = (6.2 + bonuses.craneRadiusBonus) / 6.2;
    this.crane.dropReticle.scale.setScalar(reticleScale);

    // Reset player in open clear path facing the crane & objective vista
    this.maxHp = 100 + bonuses.maxHpBonus;
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;
    this.playerPos.set(0, 0, 13);
    this.playerVelY = 0;
    this.playerYaw = 0;
    this.cameraCtrl.yaw = 0;
    this.cameraCtrl.lookPos.set(0, 1.55, 13);
    this.setTarget(null);
    this.onGround = true;
    this.objectivesCleared = 0;
    this.objectivesTotal = objectiveCount;
    this.chapterDoneEmitted = false;
    this.defeatEmitted = false;
    this.craneCooldown = 0;
    this.grappleCooldown = 0;
    this.slamCooldown = 0;
    this.attackCooldown = 0;
    this.comboStep = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.dashInvulnTimer = 0;

    // Spawn Blueprint Physics/Timing Obstacles across expanded tactical lanes
    if (blueprint && blueprint.obstacleCount > 0) {
      const obstacleSpots: Array<[number, number, 'x' | 'z']> = [
        [-8, 5, 'x'],
        [9, -4, 'z'],
        [0, -14, 'x'],
        [-17, -9, 'z'],
      ];
      for (let i = 0; i < blueprint.obstacleCount; i++) {
        const [ox, oz, axis] = obstacleSpots[i % obstacleSpots.length];
        const ob = createArenaObstacle(
          blueprint.obstacleKind,
          new THREE.Vector3(ox, 0, oz),
          axis,
          i * 1.7,
          blueprint.obstacleSpeed,
          this.textures,
        );
        this.scene.add(ob.group);
        this.arenaObstacles.push(ob);
      }
    }

    // Spawn Interactable Objectives (Cargo Crates / Dispatch Levers) across expanded pier zones
    const objSpots = [
      new THREE.Vector3(-18, 0, 3),
      new THREE.Vector3(18, 0, 2),
      new THREE.Vector3(0, 0, -24),
      new THREE.Vector3(-22, 0, -19),
    ];
    for (let i = 0; i < objectiveCount; i++) {
      const node = createInteractableNode(
        `obj_${i}`,
        this.isRu ? `Контракт-груз #${i + 1}` : `Contract Crate #${i + 1}`,
        objSpots[i % objSpots.length],
        pal.nodeAccent,
        this.isSoftwareGl,
        false,
      );
      this.scene.add(node.group);
      this.interactables.push(node);
    }

    // Spawn Relic-Unlocked Bypass Shortcut Relay if player owns the sector's bypass relic
    if (blueprint?.bypassRelicId && bonuses.ownedRelics.includes(blueprint.bypassRelicId)) {
      const bypassNode = createInteractableNode(
        'bypass_shortcut',
        this.isRu ? 'Обходной ретранслятор' : 'Relic Bypass Relay',
        new THREE.Vector3(-23, 0, 10),
        0xf2cb77,
        this.isSoftwareGl,
        true,
      );
      this.scene.add(bypassNode.group);
      this.interactables.push(bypassNode);
    }

    // Spawn Sector Black-Box Lore Beacon on right dock flank if not yet decoded
    if (!unlockedLore.includes(chapterId)) {
      const loreEntry = SECTOR_LORE_CODEX[chapterId];
      const loreNode = createLoreBeaconNode(
        `lore_${chapterId}`,
        loreEntry ? loreEntry.code : this.isRu ? 'ЧЁРНЫЙ ЯЩИК' : 'BLACK BOX LOG',
        new THREE.Vector3(23, 0, 10),
        this.isSoftwareGl,
      );
      this.scene.add(loreNode.group);
      this.interactables.push(loreNode);
    }

    // Spawn Enemy Squad across 3 distinct archetypes
    const archetypes: Array<'enforcer' | 'skimmer' | 'warden'> = ['enforcer', 'skimmer', 'warden'];
    const totalEnemies = Math.max(3, enemyWaves * 2 + 1);
    const enemySpots = [
      [-7, -6], [7, -6], [0, -16], [-19, -5], [19, -5], [-9, -22], [10, -21],
    ];
    for (let i = 0; i < totalEnemies; i++) {
      const arch = archetypes[i % archetypes.length];
      const baseHp = arch === 'warden' ? 140 : arch === 'enforcer' ? 105 : 75;
      const diffHp =
        this.difficulty === 'story' ? Math.round(baseHp * 0.75) : this.difficulty === 'hardcore' ? Math.round(baseHp * 1.25) : baseHp;
      const enemy = createEnemyModel(this.nextEnemyId++, arch, this.textures, diffHp);
      enemy.group.userData.enemyId = enemy.id;
      const [ex, ez] = enemySpots[i % enemySpots.length];
      enemy.group.position.set(ex + (i > 6 ? 3 : 0), 0, ez);
      enemy.homePos.copy(enemy.group.position);
      this.scene.add(enemy.group);
      this.enemies.push(enemy);
    }

    this.hero.group.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.hero.bodyPivot.position.y = this.playerPos.y;
    this.hero.bodyPivot.rotation.y = this.playerYaw;
    this.heroCape?.resetToAnchor(this.hero.chestPivot);

    if (this.mode === 'playing') {
      this.updateCamera(1);
    }
    this.pushHud(true);
  }

  public triggerAttack(): void {
    if (!this.isSceneReady || !this.controlsActive || this.mode !== 'playing' || this.attackCooldown > 0) return;
    // Auto-target facing: orient Hero toward locked target when attacking (camera stays steady)
    const activeTarget = this.getValidTargetEnemy();
    if (activeTarget) {
      this.playerYaw = computeFacingYawToTarget(
        this.playerPos.x,
        this.playerPos.z,
        activeTarget.group.position.x,
        activeTarget.group.position.z,
        this.playerYaw,
      );
      this.hero.bodyPivot.rotation.y = this.playerYaw;
    }

    this.attackCooldown = 0.34;
    this.comboStep = (this.comboStep % 3) + 1;
    const isFinisher = this.comboStep === 3;
    const ammoMod = computeAmmoAttackModifiers(this.activeAmmo);

    this.fencingStanceTimer = 1.65;
    this.shootRecoilTimer = 0.24;
    this.muzzleFlashTimer = 0.085;
    this.hero.muzzleFlashMesh.visible = true;
    (this.hero.muzzleFlashMesh.material as THREE.MeshBasicMaterial).color.setHex(ammoMod.arcHex);
    soundEngine.playCutlassSlash(this.comboStep);
    soundEngine.playOrdnanceShot(this.activeAmmo);

    this.strikeArcTimer = 0.18;
    this.strikeArcMesh.position.set(this.playerPos.x, this.playerPos.y + 1.05, this.playerPos.z);
    this.strikeArcMesh.rotation.y = this.playerYaw;
    const arcScale = (isFinisher ? 1.24 : 1.0) * (this.activeAmmo === 'grape' ? 1.18 : 1.0);
    this.strikeArcMesh.scale.setScalar(arcScale);
    const arcColorHex = isFinisher ? 0xf2cb77 : ammoMod.arcHex;
    (this.strikeArcMesh.material as THREE.MeshBasicMaterial).color.setHex(arcColorHex);
    this.strikeArcMesh.visible = true;

    this.squashX = isFinisher ? 1.22 : 1.14;
    this.squashY = isFinisher ? 0.84 : 0.92;
    this.hero.rightArm.rotation.x = this.comboStep === 2 ? -1.15 : -1.52;
    this.hero.leftArm.rotation.x = isFinisher ? -1.25 : 0.55;

    const fx = -Math.sin(this.playerYaw);
    const fz = -Math.cos(this.playerYaw);
    const rx = Math.cos(this.playerYaw);
    const rz = -Math.sin(this.playerYaw);
    const reach = (isFinisher ? 3.55 : 3.2) + ammoMod.rangeBonus;
    const rawBaseDmg = computeCombatDamage(isFinisher ? 44 : 28, this.difficulty, true, false);
    const baseDmg = Math.max(1, Math.round(rawBaseDmg * ammoMod.damageMult));

    // Fire pooled Hero Ordnance Projectiles from right gauntlet emitter barrel
    const projSpec = computePlayerProjectileSpec(this.activeAmmo, rawBaseDmg);
    for (let k = 0; k < projSpec.count; k++) {
      let slot = this.boltPool.find((b) => !b.active);
      if (!slot) slot = this.boltPool[0];
      const spreadOff = projSpec.count > 1 ? (k - (projSpec.count - 1) * 0.5) * projSpec.spreadRad : 0;
      const shotYaw = this.playerYaw + spreadOff;
      const sx = -Math.sin(shotYaw);
      const sz = -Math.cos(shotYaw);
      slot.active = true;
      slot.fromPlayer = true;
      slot.mesh.visible = true;
      slot.mesh.scale.setScalar(projSpec.scale);
      (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(projSpec.colorHex);
      slot.pos.set(this.playerPos.x + fx * 0.85 + rx * 0.36, this.playerPos.y + 1.22, this.playerPos.z + fz * 0.85 + rz * 0.36);
      slot.vel.set(sx * projSpec.speed, 0, sz * projSpec.speed);
      slot.life = projSpec.lifeSec;
      slot.damage = projSpec.damage;
    }

    const minDot = this.activeAmmo === 'grape' ? -0.25 : 0.15;
    const dmgColor =
      this.activeAmmo === 'grape'
        ? '#ef4444'
        : this.activeAmmo === 'chain'
          ? '#a3e635'
          : isFinisher
            ? '#f2cb77'
            : '#ff8c38';
    let hitAny = false;
    const primaryHits: EnemyRig[] = [];

    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const dx = enemy.group.position.x - this.playerPos.x;
      const dz = enemy.group.position.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= reach) {
        const dot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
        if (dot > minDot || dist < 1.35) {
          hitAny = true;
          primaryHits.push(enemy);
          if (enemy.windupActive) {
            enemy.windupActive = false;
            (enemy.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
            this.score += 100;
            this.interruptCount++;
            this.addFloatingText(enemy.group.position, this.isRu ? 'ПРЕРВАНО!' : 'INTERRUPTED!', '#38bdf8');
            if (this.interruptCount === 2) {
              this.triggerSubQuestBonus(this.isRu ? 'КОНТР-ПРЕРЫВАНИЕ' : 'COUNTER-INTERRUPT');
            }
          }
          const kb = (isFinisher ? 1.85 : 0.75) * ammoMod.knockbackMult;
          if (dist > 0.01) {
            enemy.group.position.x = THREE.MathUtils.clamp(enemy.group.position.x + (dx / dist) * kb, -43, 43);
            enemy.group.position.z = THREE.MathUtils.clamp(enemy.group.position.z + (dz / dist) * kb, -43, 43);
          }
          this.comboCount++;
          this.comboTimer = 4.2;
          this.energy = Math.min(this.maxEnergy, this.energy + 10);
          this.damageEnemy(enemy, baseDmg, dmgColor, isFinisher);
        }
      }
    }

    // Chain & Beacon ordnance: voltaic/sonic pulse jumping to nearby enemies
    if (ammoMod.chainTargets > 0 && primaryHits.length > 0) {
      const origin = primaryHits[0];
      let chained = 0;
      const chainColor = this.activeAmmo === 'beacon' ? '#38bdf8' : '#a3e635';
      const chainHex = this.activeAmmo === 'beacon' ? 0x38bdf8 : 0xa3e635;
      const chainDmg = Math.max(1, Math.round(baseDmg * 0.58));
      for (const other of this.enemies) {
        if (other.dead || primaryHits.includes(other)) continue;
        if (other.group.position.distanceTo(origin.group.position) <= 6.8) {
          chained++;
          this.damageEnemy(other, chainDmg, chainColor, false);
          this.spawnSparks(other.group.position.x, 1.2, other.group.position.z, 10, chainHex);
          if (chained === 1) {
            this.grappleTimer = 0.18;
            const posAttr = this.grappleLine.geometry.getAttribute('position') as THREE.BufferAttribute;
            posAttr.setXYZ(0, origin.group.position.x, 1.2, origin.group.position.z);
            posAttr.setXYZ(1, other.group.position.x, 1.2, other.group.position.z);
            posAttr.needsUpdate = true;
            this.grappleLine.visible = true;
          }
          if (chained >= ammoMod.chainTargets) break;
        }
      }
    }

    if (this.activeAmmo === 'beacon') {
      this.spawnSparks(this.playerPos.x + fx * 2.1, 1.0, this.playerPos.z + fz * 2.1, 14, 0x38bdf8);
    }

    // 3rd-Hit Hydraulic Arc Wave: forward shockwave sweeping 5.5m ahead
    if (isFinisher) {
      this.finisherWaveTimer = 0.34;
      this.finisherWaveDir.set(fx, fz);
      this.finisherWaveMesh.position.set(this.playerPos.x + fx * 0.9, 0.75, this.playerPos.z + fz * 0.9);
      this.finisherWaveMesh.rotation.y = this.playerYaw;
      this.finisherWaveMesh.scale.setScalar(1);
      (this.finisherWaveMesh.material as THREE.MeshBasicMaterial).color.setHex(ammoMod.arcHex);
      this.finisherWaveMesh.visible = true;

      const waveDmg = Math.max(1, Math.round(baseDmg * 0.6));
      for (const other of this.enemies) {
        if (other.dead || primaryHits.includes(other)) continue;
        const wx = other.group.position.x - this.playerPos.x;
        const wz = other.group.position.z - this.playerPos.z;
        const wDist = Math.hypot(wx, wz);
        if (wDist <= 5.5 && wDist > 0.01) {
          const wDot = (wx * fx + wz * fz) / wDist;
          if (wDot > 0.25) {
            this.damageEnemy(other, waveDmg, dmgColor, false);
            this.spawnSparks(other.group.position.x, 1.1, other.group.position.z, 10, ammoMod.arcHex);
            hitAny = true;
          }
        }
      }
      this.triggerCombatFlash(this.playerPos.x + fx * 1.8, 1.3, this.playerPos.z + fz * 1.8, arcColorHex, 8.5);
    } else if (hitAny) {
      this.triggerCombatFlash(this.playerPos.x + fx * 1.5, 1.2, this.playerPos.z + fz * 1.5, ammoMod.arcHex, 5.5);
    }

    if (this.comboCount >= 8) {
      this.checkFieldDirective('combo', this.comboCount);
    }

    soundEngine.playGauntletSwing(this.comboStep, hitAny);
    if (hitAny) {
      this.hitstopTimer = Math.max(this.hitstopTimer, isFinisher ? 0.088 : 0.052);
      this.trauma = Math.min(1, this.trauma + (isFinisher ? 0.34 : 0.16));
      this.fovKick = Math.max(this.fovKick, isFinisher ? 2.2 : 1.1);
      this.spawnSparks(
        this.playerPos.x + fx * 1.6,
        1.1,
        this.playerPos.z + fz * 1.6,
        (isFinisher ? 16 : 8) * ammoMod.scatterCount,
        isFinisher ? 0xf2cb77 : ammoMod.arcHex,
      );
    }
    this.pushHud(true);
  }

  public triggerDash(): void {
    if (!this.isSceneReady || !this.controlsActive || this.mode !== 'playing' || this.dashCooldown > 0 || this.energy < 30) return;
    const axes = resolveMovementAxes({
      reactInput: this.reactInput,
      keyForward: this.keysDown.has(this.keybindings.moveForward) || this.keysDown.has('ArrowUp'),
      keyBackward: this.keysDown.has(this.keybindings.moveBackward) || this.keysDown.has('ArrowDown'),
      keyLeft: this.keysDown.has(this.keybindings.strafeLeft) || this.keysDown.has('ArrowLeft'),
      keyRight: this.keysDown.has(this.keybindings.strafeRight) || this.keysDown.has('ArrowRight'),
      mouseBothRun: this.lmbDown && this.rmbDown,
      virtualMoveX: this.virtualMoveX,
      virtualMoveZ: this.virtualMoveZ,
    });

    const moveVec = computeCameraMovementVector(this.cameraCtrl.yaw, axes.fwd, axes.right);
    const dv = computeDashVector(moveVec.x, moveVec.z, this.playerYaw);

    this.energy = Math.max(0, this.energy - 30);
    this.dashTimer = 0.18;
    this.dashCooldown = 1.1;
    this.dashInvulnTimer = 0.28;
    this.dashDir.set(dv.x, dv.z);
    this.playerYaw = Math.atan2(-dv.x, -dv.z);
    this.squashX = 0.8;
    this.squashY = 1.18;
    this.fovKick = Math.max(this.fovKick, 2.5);
    this.trauma = Math.min(1, this.trauma + 0.16);
    soundEngine.playDash();
    this.spawnSparks(this.playerPos.x, 0.9, this.playerPos.z, 14, 0x38bdf8);

    // Perfect Counter-Dash: interrupt enemy telegraph windups within 5.5m
    let counteredAny = false;
    for (const enemy of this.enemies) {
      if (enemy.dead || !enemy.windupActive) continue;
      if (enemy.group.position.distanceTo(this.playerPos) <= 5.5) {
        counteredAny = true;
        enemy.windupActive = false;
        (enemy.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
        this.counterCount++;
        const reward = computeCounterReward(this.comboCount);
        this.comboCount++;
        this.comboTimer = 4.2;
        this.energy = Math.min(this.maxEnergy, this.energy + reward.energyGain);
        this.score += reward.scoreGain;
        this.callbacks.onInteractBonusAK(reward.akGain);
        const counterDmg = computeCombatDamage(Math.round(36 * reward.damageMult), this.difficulty, true, false);
        this.damageEnemy(enemy, counterDmg, '#38bdf8', true);
        this.spawnSparks(enemy.group.position.x, 1.3, enemy.group.position.z, 18, 0x38bdf8);
      }
    }
    if (counteredAny) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
      this.trauma = Math.min(1, this.trauma + 0.28);
      this.triggerCombatFlash(this.playerPos.x, 1.4, this.playerPos.z, 0x38bdf8, 10.5);
      this.addFloatingText(this.playerPos, this.isRu ? 'ИДЕАЛЬНЫЙ КОНТР!' : 'PERFECT COUNTER!', '#38bdf8');
      this.checkFieldDirective('counter', this.counterCount);
    }

    this.pushHud(true);
  }

  public triggerCraneMoment(): void {
    if (!this.isSceneReady || !this.controlsActive || this.mode !== 'playing' || this.craneCooldown > 0) return;
    const activeTarget = this.getValidTargetEnemy();
    if (activeTarget) {
      this.playerYaw = computeFacingYawToTarget(
        this.playerPos.x,
        this.playerPos.z,
        activeTarget.group.position.x,
        activeTarget.group.position.z,
        this.playerYaw,
      );
      this.hero.bodyPivot.rotation.y = this.playerYaw;
    }
    this.craneCooldown = Number((4.5 * this.relicBonuses.craneCooldownMult).toFixed(2));
    this.craneDropAnim = 1.0;
    this.craneGestureTimer = 0.55;

    // Target 5.2m in front of Artem
    const tx = this.playerPos.x - Math.sin(this.playerYaw) * 5.2;
    const tz = this.playerPos.z - Math.cos(this.playerYaw) * 5.2;
    this.crane.trolley.position.x = THREE.MathUtils.clamp(tx, -5, 5);
    this.crane.beamGroup.position.x = this.crane.trolley.position.x;

    this.craneShockTimer = 0.42;
    this.craneShockDome.position.set(tx, 0.16, tz);
    this.craneShockDome.scale.setScalar(1);

    const rawDmg = computeCombatDamage(72, this.difficulty, true, true);
    const rigEval = evaluateCraneBalanceDrop(this.rigStability);
    const scaledDmg = Math.round(rawDmg * this.relicBonuses.craneDamageMult * rigEval.bonusMult);
    const oc = computeOverchargeBonus(scaledDmg, this.energy);
    if (rigEval.stable) {
      this.callbacks.onInteractBonusAK(5000);
      this.rigDropsCompleted++;
      this.addFloatingText(
        this.playerPos,
        this.isRu ? 'ТАКЕЛАЖ 1.35x · +5 000 AK' : 'RIG LOCKED 1.35x · +5,000 AK',
        '#a3e635',
      );
      this.checkFieldDirective('rig_drop', this.rigDropsCompleted);
    } else {
      this.addFloatingText(this.playerPos, this.isRu ? 'СРЫВ ПРОТИВОВЕСА' : 'COUNTERWEIGHT SLIP', '#ff6b1a');
    }
    if (oc.overcharged) {
      this.energy = Math.max(0, this.energy - oc.energyCost);
      this.addFloatingText(this.playerPos, this.isRu ? 'ПЕРЕГРУЗКА!' : 'OVERCHARGE!', '#a3e635');
    }

    soundEngine.playCraneImpact();
    this.trauma = Math.min(1, this.trauma + (oc.overcharged ? 0.9 : 0.76));
    this.fovKick = Math.max(this.fovKick, oc.overcharged ? 4.2 : 3.2);
    this.hitstopTimer = oc.overcharged ? 0.075 : 0.055;
    this.triggerCombatFlash(tx, 1.4, tz, oc.overcharged ? 0xa3e635 : 0xf2cb77, 13.0);
    this.spawnSparks(tx, 0.6, tz, oc.overcharged ? 32 : 24, oc.overcharged ? 0xa3e635 : 0xff6b1a);
    this.spawnDebris(tx, 0.5, tz, 14);

    const impactRadius = 6.2 + this.relicBonuses.craneRadiusBonus;
    let hits = 0;
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const dist = Math.hypot(enemy.group.position.x - tx, enemy.group.position.z - tz);
      if (dist <= impactRadius) {
        this.comboCount++;
        this.comboTimer = 4.2;
        this.damageEnemy(enemy, oc.damage, oc.overcharged ? '#a3e635' : '#ff8c38', true);
        hits++;
      }
    }
    if (hits > 0) {
      this.score += Math.round(hits * 150 * computeComboMultiplier(this.comboCount));
      if (hits >= 2 && this.subQuestTriggerCount === 0) {
        this.triggerSubQuestBonus(this.isRu ? 'КРАН: МУЛЬТИ-УДАР' : 'CRANE MULTI-HIT');
      }
    }
    this.pushHud(true);
  }

  public triggerGrapple(): void {
    if (!this.isSceneReady || !this.controlsActive || this.mode !== 'playing' || this.grappleCooldown > 0) return;
    this.grappleCooldown = Number((2.4 * this.relicBonuses.grappleCooldownMult).toFixed(2));
    soundEngine.playGrapple();
    this.trauma = Math.min(1, this.trauma + 0.2);
    this.fovKick = Math.max(this.fovKick, 2.0);

    let best: EnemyRig | null = this.getValidTargetEnemy();
    let bestDist = best ? best.group.position.distanceTo(this.playerPos) : 14.0;
    if (!best || bestDist > 14.0) {
      best = null;
      bestDist = 14.0;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = e.group.position.distanceTo(this.playerPos);
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      }
    }
    if (best) {
      this.setTarget(best.group);
      this.playerYaw = computeFacingYawToTarget(
        this.playerPos.x,
        this.playerPos.z,
        best.group.position.x,
        best.group.position.z,
        this.playerYaw,
      );
      this.hero.bodyPivot.rotation.y = this.playerYaw;
      this.grappleTimer = 0.28;
      const posAttr = this.grappleLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      posAttr.setXYZ(0, this.playerPos.x, 1.3, this.playerPos.z);
      posAttr.setXYZ(1, best.group.position.x, 1.2, best.group.position.z);
      posAttr.needsUpdate = true;
      this.grappleLine.visible = true;

      // Yank target closer
      _v1.subVectors(this.playerPos, best.group.position).setY(0).normalize();
      best.group.position.addScaledVector(_v1, Math.min(3.5, Math.max(0, bestDist - 2.2)));
      best.windupActive = false;
      (best.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;

      this.comboCount++;
      this.comboTimer = 4.2;
      const dmg = computeCombatDamage(52, this.difficulty, true, false);
      this.damageEnemy(best, dmg, '#38bdf8', false);
      this.triggerCombatFlash(best.group.position.x, 1.3, best.group.position.z, 0x38bdf8, 7.5);
      this.spawnSparks(best.group.position.x, 1.2, best.group.position.z, 12, 0x38bdf8);
    }
    this.pushHud(true);
  }

  public triggerSlam(): void {
    if (!this.isSceneReady || this.mode !== 'playing' || this.slamCooldown > 0) return;
    this.slamCooldown = Number((3.2 * this.relicBonuses.slamCooldownMult).toFixed(2));
    this.shockwaveTimer = 0.45;
    this.shockwaveRing.position.set(this.playerPos.x, 0.14, this.playerPos.z);
    this.shockwaveRing.scale.setScalar(1);

    const baseDmg = computeCombatDamage(58, this.difficulty, true, false);
    const oc = computeOverchargeBonus(baseDmg, this.energy);
    if (oc.overcharged) {
      this.energy = Math.max(0, this.energy - oc.energyCost);
      this.addFloatingText(this.playerPos, this.isRu ? 'ПЕРЕГРУЗКА!' : 'OVERCHARGE!', '#38bdf8');
    }

    soundEngine.playSlam();
    this.trauma = Math.min(1, this.trauma + (oc.overcharged ? 0.6 : 0.48));
    this.fovKick = Math.max(this.fovKick, 2.8);
    this.triggerCombatFlash(this.playerPos.x, 1.2, this.playerPos.z, 0x38bdf8, 10.5);
    this.spawnSparks(this.playerPos.x, 0.4, this.playerPos.z, oc.overcharged ? 26 : 18, 0x38bdf8);
    this.spawnDebris(this.playerPos.x, 0.35, this.playerPos.z, 10);

    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = e.group.position.distanceTo(this.playerPos);
      if (d <= (oc.overcharged ? 6.4 : 5.5)) {
        _v1.subVectors(e.group.position, this.playerPos).setY(0).normalize();
        e.group.position.addScaledVector(_v1, 2.4);
        this.comboCount++;
        this.comboTimer = 4.2;
        this.damageEnemy(e, oc.damage, '#60efff', oc.overcharged);
      }
    }
    this.pushHud(true);
  }

  public triggerJump(): void {
    if (!this.isSceneReady || this.mode !== 'playing') return;
    this.jumpBufferTimer = 0.12;
  }

  public triggerInteract(): void {
    if (!this.isSceneReady || this.mode !== 'playing') return;
    const range = 3.6 + this.relicBonuses.interactRangeBonus;
    for (const node of this.interactables) {
      if (node.completed) continue;
      if (node.position.distanceTo(this.playerPos) <= range) {
        this.interactGestureTimer = 0.45;
        node.completed = true;
        node.leverProgress = 1;
        const mat = node.coreOrb.material as THREE.MeshPhysicalMaterial;
        mat.color.setHex(0x34d399);
        mat.emissive.setHex(0x34d399);
        (node.groundRing.material as THREE.MeshBasicMaterial).color.setHex(0x34d399);
        (node.beaconSpire.material as THREE.MeshBasicMaterial).opacity = 0.04;

        soundEngine.playRelaySwitch();
        soundEngine.playInteractChime();
        this.trauma = Math.min(1, this.trauma + 0.24);

        if (node.isEmergency) {
          this.emergencyQuest = this.emergencyQuest
            ? advanceEmergencyQuest(this.emergencyQuest, 0, true)
            : null;
          const reward = Math.round((this.emergencyQuest?.rewardAk ?? 12000) * this.relicBonuses.bonusAkMult);
          this.score += 480;
          this.energy = Math.min(this.maxEnergy, this.energy + 35);
          this.craneCooldown = Math.max(0, Number((this.craneCooldown - 1.2).toFixed(2)));
          this.shockwaveTimer = 0.45;
          this.shockwaveRing.position.set(node.position.x, 0.14, node.position.z);
          this.shockwaveRing.scale.setScalar(1);
          this.spawnSparks(node.position.x, 1.4, node.position.z, 22, 0xff5a3c);
          this.callbacks.onInteractBonusAK(reward);
          this.addFloatingText(
            node.position,
            this.isRu ? `ЛОКАЛИЗОВАНО +${reward.toLocaleString()} AK` : `CONTAINED +${reward.toLocaleString()} AK`,
            '#a3e635',
          );
          this.pushHud(true);
          return;
        }

        if (node.isLore) {
          const loreEntry = SECTOR_LORE_CODEX[this.currentChapterId];
          this.score += 450;
          this.hp = Math.min(this.maxHp, this.hp + 15);
          this.energy = Math.min(this.maxEnergy, this.energy + 40);
          this.shockwaveTimer = 0.45;
          this.shockwaveRing.position.set(node.position.x, 0.14, node.position.z);
          this.shockwaveRing.scale.setScalar(1);
          this.spawnSparks(node.position.x, 1.4, node.position.z, 22, 0xa78bfa);
          this.callbacks.onInteractBonusAK(10000);
          if (loreEntry) {
            this.loreToast = {
              title: `${loreEntry.code} · ${this.isRu ? loreEntry.titleRu : loreEntry.titleEn}`,
              text: this.isRu ? loreEntry.bodyRu : loreEntry.bodyEn,
            };
            this.loreToastTimer = 5.2;
            this.callbacks.onLoreUnlocked?.(this.currentChapterId, loreEntry.crewMember);
          }
          this.addFloatingText(node.position, this.isRu ? 'ЧЁРНЫЙ ЯЩИК +10 000 AK' : 'BLACK BOX +10,000 AK', '#a78bfa');
          this.pushHud(true);
          return;
        }

        const rigBonus = evaluateCraneBalanceDrop(this.rigStability);
        const stepGain = node.isBypass ? 2 : 1;
        this.objectivesCleared = Math.min(this.objectivesTotal, this.objectivesCleared + stepGain);
        this.score += node.isBypass ? 550 : rigBonus.stable ? 400 : 300;
        this.hp = Math.min(this.maxHp, this.hp + (node.isBypass ? 25 : 15));

        this.spawnSparks(node.position.x, 1.4, node.position.z, 20, node.isBypass ? 0xff6b1a : 0xa3e635);

        const rawAk = (node.isBypass ? 25000 : 15000) + (rigBonus.stable ? 5000 : 0);
        const akGain = Math.round(rawAk * this.relicBonuses.bonusAkMult);
        this.addFloatingText(
          node.position,
          node.isBypass
            ? `${this.isRu ? 'ОБХОД' : 'BYPASS'} +${akGain.toLocaleString()} AK`
            : rigBonus.stable
              ? `${this.isRu ? 'ТАКЕЛАЖ' : 'RIG LOCKED'} +${akGain.toLocaleString()} AK`
              : `+${akGain.toLocaleString()} AK`,
          node.isBypass ? '#ff8c38' : '#a3e635',
        );
        this.callbacks.onInteractBonusAK(akGain);
        this.checkObjectiveCompletion();
        this.pushHud(true);
        return;
      }
    }
  }

  public setVirtualMove(x: number, z: number): void {
    this.virtualMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualMoveZ = THREE.MathUtils.clamp(z, -1, 1);
  }

  public setInputState(state: Partial<DirectionalInputState>): void {
    this.reactInput = { ...this.reactInput, ...state };
  }

  public setControlsActive(active: boolean): void {
    this.controlsActive = active;
    if (!active) {
      this.keysDown.clear();
      this.reactInput = { forward: false, backward: false, left: false, right: false };
      this.lmbDown = false;
      this.rmbDown = false;
      this.virtualMoveX = 0;
      this.virtualMoveZ = 0;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  public setTarget(targetObject: THREE.Object3D | null): void {
    if (!targetObject) {
      this.currentTarget = null;
      if (this.targetLockRing) this.targetLockRing.visible = false;
      return;
    }
    const enemy = this.findEnemyByObject(targetObject);
    if (enemy && enemy.dead) {
      this.currentTarget = null;
      if (this.targetLockRing) this.targetLockRing.visible = false;
      return;
    }
    this.currentTarget = enemy ? enemy.group : targetObject;
  }

  public cycleTarget(): void {
    const alive = this.enemies
      .filter((e) => !e.dead)
      .sort(
        (a, b) =>
          a.group.position.distanceToSquared(this.playerPos) -
          b.group.position.distanceToSquared(this.playerPos),
      );
    if (alive.length === 0) {
      this.setTarget(null);
      return;
    }
    const curIdx = alive.findIndex((e) => e.group === this.currentTarget);
    const next = curIdx >= 0 ? alive[(curIdx + 1) % alive.length] : alive[0];
    this.setTarget(next.group);
    this.pushHud(true);
  }

  private findEnemyByObject(obj: THREE.Object3D | null): EnemyRig | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const id = cur.userData?.enemyId;
      if (typeof id === 'number') {
        return this.enemies.find((e) => e.id === id) ?? null;
      }
      if (cur === this.scene) break;
      cur = cur.parent;
    }
    return null;
  }

  private getValidTargetEnemy(): EnemyRig | null {
    if (!this.currentTarget) return null;
    const enemy = this.findEnemyByObject(this.currentTarget);
    if (!enemy || enemy.dead) {
      this.setTarget(null);
      return null;
    }
    return enemy;
  }

  public orbitBy(deltaYaw: number, deltaPitch: number): void {
    this.cameraCtrl.orbitBy(deltaYaw, deltaPitch);
  }

  private damageEnemy(enemy: EnemyRig, rawDmg: number, color: string, isHeavy: boolean): void {
    let dmg = rawDmg;
    let displayColor = color;
    if (enemy.archetype === 'warden') {
      const fx = -Math.sin(enemy.bodyGroup.rotation.y);
      const fz = -Math.cos(enemy.bodyGroup.rotation.y);
      const tx = this.playerPos.x - enemy.group.position.x;
      const tz = this.playerPos.z - enemy.group.position.z;
      const tLen = Math.hypot(tx, tz) || 1;
      const dotFromFront = (fx * tx + fz * tz) / tLen;
      const mod = computeWardenFlankMultiplier(dotFromFront, Boolean(enemy.shieldBroken), isHeavy);
      dmg = Math.max(1, Math.round(rawDmg * mod.mult));
      if (mod.breaksShield && !enemy.shieldBroken) {
        enemy.shieldBroken = true;
        enemy.shieldBrokenTimer = 4.6;
        this.addFloatingText(enemy.group.position, this.isRu ? 'ПРОБОЙ БРОНИ!' : 'ARMOR BREAK!', '#38bdf8');
        this.spawnSparks(enemy.group.position.x, 1.35, enemy.group.position.z, 14, 0x38bdf8);
      } else if (mod.tag === 'SHIELDED') {
        displayColor = '#94a3b8';
        this.addFloatingText(enemy.group.position, this.isRu ? 'ЩИТ' : 'SHIELDED', '#94a3b8');
      } else if (mod.tag === 'FLANK') {
        displayColor = '#a3e635';
        this.addFloatingText(enemy.group.position, this.isRu ? 'ФЛАНГ!' : 'FLANK!', '#a3e635');
      }
    }

    enemy.hp = Math.max(0, enemy.hp - dmg);
    enemy.hitFlashTimer = 0.08;
    for (const m of enemy.baseMaterialList) {
      m.emissive.setHex(0xffffff);
    }
    this.addFloatingText(enemy.group.position, `-${dmg}`, displayColor);

    if (isHeavy) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
    }

    if (enemy.hp <= 0 && !enemy.dead) {
      enemy.dead = true;
      enemy.koTimer = 0.42;
      enemy.windupActive = false;
      if (this.currentTarget === enemy.group) {
        this.setTarget(null);
      }
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.072);
      this.trauma = Math.min(1, this.trauma + 0.28);
      (enemy.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
      this.score += Math.round(200 * computeComboMultiplier(this.comboCount));
      this.spawnSparks(enemy.group.position.x, 1.1, enemy.group.position.z, 20, 0xf2cb77);
      this.spawnDebris(enemy.group.position.x, 0.9, enemy.group.position.z, 8);
      if (enemy.archetype === 'warden' || Math.random() < 0.55) {
        const kind = this.hp < this.maxHp * 0.72 ? 'hp' : 'energy';
        const pickup = createArenaPickup(this.nextPickupId++, kind, enemy.group.position);
        this.scene.add(pickup.group);
        this.pickups.push(pickup);
      }
      this.checkObjectiveCompletion();
    }
  }

  private triggerCombatFlash(x: number, y: number, z: number, colorHex: number, intensity: number): void {
    this.combatLight.position.set(x, y, z);
    this.combatLight.color.setHex(colorHex);
    this.combatLightIntensity = Math.max(this.combatLightIntensity, intensity);
    this.combatLight.intensity = this.combatLightIntensity;
  }

  private checkFieldDirective(kind: 'counter' | 'combo' | 'rig_drop', value: number): void {
    if (this.directiveCompleted) return;
    const evalRes = evaluateFieldDirective(kind, value);
    if (!evalRes.completed) return;
    this.directiveCompleted = true;
    const label =
      kind === 'counter'
        ? this.isRu ? 'КОНТР-ПРОБОЙ' : 'COUNTER BREAKER'
        : kind === 'combo'
          ? this.isRu ? '6x КИНЕТИЧЕСКАЯ ЦЕПЬ' : '6x KINETIC CHAIN'
          : this.isRu ? 'ТОЧНЫЙ СБРОС КРАНА' : 'PRECISION RIG DROP';
    this.callbacks.onInteractBonusAK(evalRes.rewardAk);
    this.score += 500;
    this.subQuestHint = `${this.isRu ? 'ЗАДАЧА' : 'DIRECTIVE'}: ${label} · +${evalRes.rewardAk.toLocaleString()} AK`;
    this.subQuestHintTimer = 4.0;
    this.addFloatingText(this.playerPos, `${label} +${evalRes.rewardAk.toLocaleString()} AK`, '#38bdf8');
  }

  private triggerSubQuestBonus(label: string): void {
    const prevTotal = computeSubQuestBonus(this.subQuestTriggerCount);
    this.subQuestTriggerCount++;
    const nextTotal = computeSubQuestBonus(this.subQuestTriggerCount);
    const delta = Math.max(0, nextTotal - prevTotal);
    if (delta > 0) {
      this.callbacks.onInteractBonusAK(delta);
      this.score += 350;
      this.subQuestHint = `${label} · +${delta.toLocaleString()} AK`;
      this.subQuestHintTimer = 3.6;
      this.addFloatingText(this.playerPos, `${label} +${delta.toLocaleString()} AK`, '#f2cb77');
    }
  }

  private checkObjectiveCompletion(): void {
    if (this.chapterDoneEmitted) return;
    let alive = 0;
    for (const e of this.enemies) {
      if (!e.dead) alive++;
    }
    if (this.objectivesCleared >= this.objectivesTotal && alive === 0) {
      this.chapterDoneEmitted = true;
      soundEngine.playInteractChime();
      window.setTimeout(() => {
        if (!this.destroyed) {
          this.callbacks.onChapterObjectivesCleared();
        }
      }, 450);
    }
  }

  private addFloatingText(worldPos: THREE.Vector3, text: string, color: string): void {
    let nearbyRecent = 0;
    for (const existing of this.floatingTexts) {
      if (existing.life > 0.68 && Math.hypot(existing.worldPos.x - worldPos.x, existing.worldPos.z - worldPos.z) < 2.2) {
        nearbyRecent++;
      }
    }
    _ftOffset.set((Math.random() - 0.5) * 0.45, 2.0 + nearbyRecent * 0.72, 0);
    this.floatingTexts.push({
      id: this.nextTextId++,
      worldPos: worldPos.clone().add(_ftOffset),
      text,
      color,
      life: 0.95,
    });
    if (this.floatingTexts.length > 10) {
      this.floatingTexts.shift();
    }
  }

  private spawnSparks(x: number, y: number, z: number, count: number, hex: number): void {
    this.sparksActive = true;
    for (let i = 0; i < count; i++) {
      const p = this.sparks[this.sparkCursor % this.sparks.length];
      this.sparkCursor++;
      p.pos.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 6.5;
      p.vel.set(Math.cos(ang) * spd, 2.5 + Math.random() * 5.0, Math.sin(ang) * spd);
      p.life = 0.45 + Math.random() * 0.25;
      p.maxLife = p.life;
      p.scale = 0.8 + Math.random() * 0.7;
      p.color.setHex(hex);
    }
  }

  private spawnDebris(x: number, y: number, z: number, count: number): void {
    this.debrisActive = true;
    for (let i = 0; i < count; i++) {
      const d = this.debris[this.debrisCursor % this.debris.length];
      this.debrisCursor++;
      d.pos.set(x + (Math.random() - 0.5) * 1.1, y, z + (Math.random() - 0.5) * 1.1);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 4.8;
      d.vel.set(Math.cos(ang) * spd, 3.2 + Math.random() * 4.2, Math.sin(ang) * spd);
      d.rot.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      d.rotVel.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
      d.life = 0.95 + Math.random() * 0.45;
      d.maxLife = d.life;
      d.scale = 0.75 + Math.random() * 0.65;
    }
  }

  private attachEvents(): void {
    const dom = this.renderer.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      if (!this.isSceneReady || this.mode !== 'playing') return;
      if (e.code === this.keybindings.pause || e.code === 'KeyP') {
        e.preventDefault();
        this.callbacks.onPauseRequested();
        return;
      }
      if (!this.controlsActive) return;
      if (!this.keysDown.has(e.code)) {
        if (e.code === this.keybindings.jump) this.triggerJump();
        else if (e.code === this.keybindings.attack) this.triggerAttack();
        else if (e.code === this.keybindings.dash) this.triggerDash();
        else if (e.code === this.keybindings.skillCrane) this.triggerCraneMoment();
        else if (e.code === this.keybindings.skillGrapple) this.triggerGrapple();
        else if (e.code === this.keybindings.skillSlam) this.triggerSlam();
        else if (e.code === this.keybindings.interact) this.triggerInteract();
        else if (e.code === 'KeyR') this.cycleTarget();
      }
      this.keysDown.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keysDown.delete(e.code);
      if (e.code === this.keybindings.jump && this.playerVelY > 0) {
        this.playerVelY *= 0.48; // variable jump cut
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (!this.isSceneReady || !this.controlsActive || this.mode !== 'playing' || e.target !== dom) return;
      soundEngine.unlock();
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (e.button === 0) {
        this.lmbDown = true;
        this.lmbDownAt = performance.now();
        this.lmbDragDist = 0;
      } else if (e.button === 2) {
        this.rmbDown = true;
        this.rmbDownAt = performance.now();
        this.rmbDragDist = 0;
        dom.requestPointerLock?.();
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        const heldMs = performance.now() - this.lmbDownAt;
        if (this.isSceneReady && this.controlsActive && this.mode === 'playing' && this.lmbDragDist < 10) {
          const rect = dom.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            _pointerNdc.set(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              -((e.clientY - rect.top) / rect.height) * 2 + 1,
            );
            _raycaster.setFromCamera(_pointerNdc, this.camera);
            const liveEnemyGroups = this.enemies.filter((en) => !en.dead).map((en) => en.group);
            const hits = liveEnemyGroups.length > 0 ? _raycaster.intersectObjects(liveEnemyGroups, true) : [];
            if (hits.length > 0) {
              const clickedEnemy = this.findEnemyByObject(hits[0].object);
              if (clickedEnemy && !clickedEnemy.dead) {
                this.setTarget(clickedEnemy.group);
                this.pushHud(true);
              }
            }
          }
          if (heldMs < 210 && this.lmbDragDist < 7) {
            this.triggerAttack();
          }
        }
        this.lmbDown = false;
      } else if (e.button === 2) {
        const heldMs = performance.now() - this.rmbDownAt;
        if (
          this.isSceneReady &&
          this.controlsActive &&
          this.mode === 'playing' &&
          this.rmbJumpTap &&
          heldMs < 210 &&
          this.rmbDragDist < 10
        ) {
          this.triggerJump();
        }
        this.rmbDown = false;
      }
      if (!this.rmbDown && document.pointerLockElement === dom) {
        document.exitPointerLock?.();
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!this.isSceneReady || !this.controlsActive || this.mode !== 'playing') return;
      // WoW camera orbit: strictly while Right Mouse Button (button === 2) is held
      if (!this.rmbDown) return;
      const dx = document.pointerLockElement === dom ? e.movementX || 0 : e.movementX || e.clientX - this.lastMouseX;
      const dy = document.pointerLockElement === dom ? e.movementY || 0 : e.movementY || e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      const stepDist = Math.hypot(dx, dy);
      this.rmbDragDist += stepDist;
      this.cameraCtrl.orbitBy(dx * 0.0042, dy * 0.0036);
      this.playerYaw = this.cameraCtrl.yaw;
    };

    const onWheel = (e: WheelEvent) => {
      if (!this.isSceneReady || !this.controlsActive || this.mode !== 'playing') return;
      this.cameraCtrl.zoomBy(e.deltaY);
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onBlur = () => {
      this.keysDown.clear();
      this.reactInput = { forward: false, backward: false, left: false, right: false };
      this.lmbDown = false;
      this.rmbDown = false;
      if (document.pointerLockElement === dom) {
        document.exitPointerLock?.();
      }
    };

    const onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer?.setSize(w, h);
      this.bloomPass?.resolution.set(Math.floor(w / 2), Math.floor(h / 2));
      if (this.isSceneReady) {
        this.renderer.render(this.scene, this.camera);
        if (this.mode === 'playing') {
          this.pushHud(true);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    dom.addEventListener('mousedown', onMouseDown);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('contextmenu', onContextMenu);

    (this as unknown as { _cleanup: () => void })._cleanup = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('mousedown', onMouseDown);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
    };
  }

  private startLoop(): void {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.destroyed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.destroyed) return;
      const nowMs = performance.now();
      const rawDt = Math.max(0.001, (nowMs - this.lastTimeMs) / 1000);
      this.lastTimeMs = nowMs;
      const dt = Math.min(rawDt, 0.05);
      this.elapsedSec += dt;

      this.update(dt, this.elapsedSec);

      if (this.isSoftwareGl || !this.composer || (this.quality !== 'high' && this.quality !== 'cinematic')) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this.composer.render();
      }

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private update(dt: number, elapsed: number): void {
    this.waterUniforms.uTime.value = elapsed;

    // Animate harbor searchlight sweep & environment
    if (this.searchSpotLight.visible) {
      this.searchSpotLight.target.position.set(
        Math.sin(elapsed * 0.42) * 24,
        0,
        -10 + Math.cos(elapsed * 0.31) * 18,
      );
    }

    if (this.polinaShip.visible) {
      this.polinaShip.update(this.camera);
    }
    this.polinaShip.position.y = -1.0 + Math.sin(elapsed * 0.85) * 0.14;
    this.polinaShip.rotation.z = Math.sin(elapsed * 0.65) * 0.015;
    const radarMast = this.polinaShip.userData.radarMast as THREE.Object3D | undefined;
    if (radarMast && this.polinaShip.visible) {
      radarMast.rotation.y += dt * 1.45;
    }

    // Articulated Dockside Crew NPCs: gentle pier pacing patrol, LOD, gaze tracking, blinking, lip-sync & pier field buffs
    for (let i = 0; i < this.crewNpcs.length; i++) {
      const npc = this.crewNpcs[i];
      if (!npc.group.visible) continue;
      npc.lod.update(this.camera);
      if (npc.supportCooldown > 0) {
        npc.supportCooldown = Math.max(0, npc.supportCooldown - dt);
      }

      const preDx = this.playerPos.x - npc.group.position.x;
      const preDz = this.playerPos.z - npc.group.position.z;
      const preDistToHero = Math.hypot(preDx, preDz);

      if (this.mode === 'playing' && npc.supportCooldown <= 0 && preDistToHero <= 3.7) {
        const buff = computeCrewFieldBuff(npc.role);
        npc.supportCooldown = 22.0;
        this.hp = Math.min(this.maxHp, this.hp + buff.hpRestore);
        this.energy = Math.min(this.maxEnergy, this.energy + buff.energyRestore);
        this.callbacks.onInteractBonusAK(buff.akBonus);
        soundEngine.playInteractChime();
        const sparkHex = npc.role === 'yaga' ? 0x38bdf8 : npc.role === 'grandpa' ? 0xf59e0b : 0xa3e635;
        this.spawnSparks(npc.group.position.x, 1.3, npc.group.position.z, 14, sparkHex);
        this.addFloatingText(
          npc.group.position,
          this.isRu ? buff.labelRu : buff.labelEn,
          npc.role === 'yaga' ? '#38bdf8' : npc.role === 'grandpa' ? '#f59e0b' : '#a3e635',
        );
        this.pushHud(true);
      }

      const isSpeaking = Boolean(
        (this.activeRadioIntercept && this.activeRadioIntercept.speaker === npc.role) ||
          npc.supportCooldown > 16.5,
      );

      // Gentle pier-side patrol when Artem isn't standing right beside them
      const patrolBlend = this.mode === 'playing' && preDistToHero < 8.5 ? 0 : 1;
      const patrolRadius = npc.role === 'grandpa' ? 0.95 : 0.7;
      const patrolFreq = 0.42 + i * 0.07;
      const patrolTargetX = npc.homePos.x + Math.sin(elapsed * patrolFreq + npc.phase) * patrolRadius * patrolBlend;
      const patrolTargetZ = npc.homePos.z + Math.cos(elapsed * patrolFreq * 0.72 + npc.phase) * patrolRadius * 0.65 * patrolBlend;
      const stepVx = (patrolTargetX - npc.group.position.x) / Math.max(0.016, dt);
      const stepVz = (patrolTargetZ - npc.group.position.z) / Math.max(0.016, dt);
      npc.group.position.x = THREE.MathUtils.damp(npc.group.position.x, patrolTargetX, 3.2, dt);
      npc.group.position.z = THREE.MathUtils.damp(npc.group.position.z, patrolTargetZ, 3.2, dt);
      const stepSpeed = Math.hypot(stepVx, stepVz);
      const npcMoving = patrolBlend > 0.5 && stepSpeed > 0.14;

      const dx = this.playerPos.x - npc.group.position.x;
      const dz = this.playerPos.z - npc.group.position.z;
      const distToHero = Math.hypot(dx, dz);

      const npcGait = computeGaitKinematics(
        npcMoving ? Math.min(0.42, stepSpeed * 0.55) : 0,
        elapsed * 4.4 + npc.phase,
        0,
        0,
        true,
        elapsed + npc.phase,
      );

      npc.pelvisPivot.position.y = 0.84 + npcGait.pelvisBob;
      npc.pelvisPivot.position.x = THREE.MathUtils.damp(npc.pelvisPivot.position.x, npcGait.pelvisSwayX, 10, dt);
      npc.pelvisPivot.rotation.z = THREE.MathUtils.damp(npc.pelvisPivot.rotation.z, npcGait.pelvisRoll, 10, dt);
      npc.spinePivot.rotation.x = THREE.MathUtils.damp(
        npc.spinePivot.rotation.x,
        isSpeaking ? -0.05 + Math.sin(elapsed * 3.1) * 0.03 : npcGait.spinePitch,
        8,
        dt,
      );
      npc.chestPivot.rotation.y = THREE.MathUtils.damp(
        npc.chestPivot.rotation.y,
        npcMoving ? npcGait.chestCounterTwist : Math.sin(elapsed * 0.75 + npc.phase) * 0.06,
        8,
        dt,
      );
      const hemFlutter = (npcMoving ? 0.14 : 0.03) * Math.sin(elapsed * (npcMoving ? 6.2 : 2.1) + npc.phase);
      npc.coatHemFront.rotation.x = THREE.MathUtils.damp(npc.coatHemFront.rotation.x, -0.04 + hemFlutter, 10, dt);
      npc.coatHemBack.rotation.x = THREE.MathUtils.damp(npc.coatHemBack.rotation.x, 0.06 - hemFlutter, 10, dt);

      npc.leftLeg.rotation.x = THREE.MathUtils.damp(npc.leftLeg.rotation.x, npcGait.hipSwingL, 10, dt);
      npc.rightLeg.rotation.x = THREE.MathUtils.damp(npc.rightLeg.rotation.x, npcGait.hipSwingR, 10, dt);
      npc.leftLeg.rotation.y = npcGait.footToeYawL;
      npc.rightLeg.rotation.y = npcGait.footToeYawR;
      npc.leftShinPivot.rotation.x = THREE.MathUtils.damp(npc.leftShinPivot.rotation.x, npcGait.kneeFlexL, 10, dt);
      npc.rightShinPivot.rotation.x = THREE.MathUtils.damp(npc.rightShinPivot.rotation.x, npcGait.kneeFlexR, 10, dt);
      npc.leftFootPivot.rotation.x = THREE.MathUtils.damp(npc.leftFootPivot.rotation.x, npcGait.anklePitchL, 10, dt);
      npc.rightFootPivot.rotation.x = THREE.MathUtils.damp(npc.rightFootPivot.rotation.x, npcGait.anklePitchR, 10, dt);

      const patrolYaw = npcMoving ? Math.atan2(-stepVx, -stepVz) : npc.baseYaw;
      const targetBodyYaw =
        this.mode === 'playing' && distToHero < 8.5 ? Math.atan2(-dx, -dz) : patrolYaw;
      const yawDiff = Math.atan2(
        Math.sin(targetBodyYaw - npc.bodyPivot.rotation.y),
        Math.cos(targetBodyYaw - npc.bodyPivot.rotation.y),
      );
      npc.bodyPivot.rotation.y += yawDiff * Math.min(1, dt * 4.5);

      const relHeadYaw =
        this.mode === 'playing' && distToHero < 14
          ? THREE.MathUtils.clamp(
              Math.atan2(
                Math.sin(Math.atan2(-dx, -dz) - npc.bodyPivot.rotation.y),
                Math.cos(Math.atan2(-dx, -dz) - npc.bodyPivot.rotation.y),
              ),
              -0.48,
              0.48,
            )
          : Math.sin(elapsed * 0.85 + npc.phase) * 0.24;
      npc.headPivot.rotation.y = THREE.MathUtils.damp(npc.headPivot.rotation.y, relHeadYaw, 7, dt);
      npc.headPivot.rotation.x = THREE.MathUtils.damp(
        npc.headPivot.rotation.x,
        isSpeaking ? Math.sin(elapsed * 5.4 + i) * 0.06 : npcGait.headStabilizePitch,
        7,
        dt,
      );

      // Skip detailed Crew facial & multi-knuckle finger updates beyond 36m
      if (this.mode === 'title' || distToHero <= 36) {
        const npcFingers = computeFingerCurlTargets(
          isSpeaking ? 'talk' : npcMoving ? 'move' : 'idle',
          elapsed,
          npc.phase,
        );
        npc.leftArm.rotation.x = THREE.MathUtils.damp(
          npc.leftArm.rotation.x,
          isSpeaking ? -0.45 + Math.sin(elapsed * 4.2 + i) * 0.24 : npcGait.armSwingL,
          8,
          dt,
        );
        npc.leftArm.rotation.z = THREE.MathUtils.damp(npc.leftArm.rotation.z, isSpeaking ? -0.14 : npcGait.armAdductL, 8, dt);
        npc.leftForearmPivot.rotation.x = THREE.MathUtils.damp(
          npc.leftForearmPivot.rotation.x,
          isSpeaking ? -0.82 + Math.cos(elapsed * 4.8) * 0.18 : npcGait.elbowFlexL,
          8,
          dt,
        );
        npc.leftForearmPivot.rotation.y = THREE.MathUtils.damp(
          npc.leftForearmPivot.rotation.y,
          isSpeaking ? Math.sin(elapsed * 3.4 + i) * 0.25 : npcGait.forearmTwistL,
          8,
          dt,
        );
        npc.leftIndexPivot.rotation.x = THREE.MathUtils.damp(npc.leftIndexPivot.rotation.x, npcFingers.leftIndexCurl, 10, dt);
        npc.leftFingersPivot.rotation.x = THREE.MathUtils.damp(
          npc.leftFingersPivot.rotation.x,
          npcFingers.leftFingersCurl,
          10,
          dt,
        );
        npc.leftFingerTipPivot.rotation.x = THREE.MathUtils.damp(
          npc.leftFingerTipPivot.rotation.x,
          npcFingers.npcLeftTipCurl,
          10,
          dt,
        );
        npc.leftThumbPivot.rotation.z = THREE.MathUtils.damp(npc.leftThumbPivot.rotation.z, -npcFingers.leftThumbCurl, 10, dt);

        npc.armPivot.rotation.x = THREE.MathUtils.damp(
          npc.armPivot.rotation.x,
          isSpeaking ? -0.58 + Math.sin(elapsed * 3.8 + i) * 0.2 : npcGait.armSwingR - 0.18,
          8,
          dt,
        );
        npc.armPivot.rotation.z = THREE.MathUtils.damp(npc.armPivot.rotation.z, isSpeaking ? 0.15 : npcGait.armAdductR, 8, dt);
        npc.rightForearmPivot.rotation.x = THREE.MathUtils.damp(
          npc.rightForearmPivot.rotation.x,
          isSpeaking ? -0.78 + Math.sin(elapsed * 4.5 + i) * 0.16 : npcGait.elbowFlexR - 0.22,
          8,
          dt,
        );
        npc.rightForearmPivot.rotation.y = THREE.MathUtils.damp(
          npc.rightForearmPivot.rotation.y,
          isSpeaking ? -Math.sin(elapsed * 3.9 + i) * 0.22 : npcGait.forearmTwistR,
          8,
          dt,
        );
        npc.rightIndexPivot.rotation.x = THREE.MathUtils.damp(
          npc.rightIndexPivot.rotation.x,
          npc.role === 'yaga' ? 0.36 : npcFingers.rightIndexCurl,
          10,
          dt,
        );
        npc.rightFingersPivot.rotation.x = THREE.MathUtils.damp(
          npc.rightFingersPivot.rotation.x,
          npc.role === 'yaga' ? 0.55 : npcFingers.rightFingersCurl,
          10,
          dt,
        );
        npc.rightFingerTipPivot.rotation.x = THREE.MathUtils.damp(
          npc.rightFingerTipPivot.rotation.x,
          npc.role === 'yaga' ? 0.42 : npcFingers.npcRightTipCurl,
          10,
          dt,
        );
        npc.rightThumbPivot.rotation.z = THREE.MathUtils.damp(npc.rightThumbPivot.rotation.z, npcFingers.rightThumbCurl, 10, dt);

        const npcFace = computeFacialExpressionState({
          elapsedSec: elapsed,
          seedPhase: npc.phase + 1.1,
          hpPct: 100,
          inCombat: false,
          isTalking: isSpeaking,
          isAttacking: false,
          hitFlinch: 0,
          targetYawOffset: relHeadYaw * 0.4,
          targetPitchOffset: 0,
        });
        this.applyFaceRig(npc.faceRig, npcFace, dt);
      }
    }

    this.airships.forEach((ship, i) => {
      ship.update(this.camera);
      ship.position.x += dt * (i % 2 === 0 ? 1.4 : -1.1);
      if (ship.position.x > 95) ship.position.x = -95;
      if (ship.position.x < -95) ship.position.x = 95;
      ship.position.y += Math.sin(elapsed * 0.9 + i) * 0.008;
    });

    // Flickering harbor lights + breathing volumetric rays + drifting floor mist
    this.flickerLights.forEach((pt, idx) => {
      pt.intensity = 6.2 + Math.sin(elapsed * 7.5 + idx * 1.9) * 0.8 + Math.cos(elapsed * 13 + idx) * 0.4;
    });
    for (let i = 0; i < this.godRays.length; i++) {
      const ray = this.godRays[i];
      if (!ray.visible) continue;
      const baseOp = i % 2 === 0 ? 0.024 : 0.03;
      (ray.material as THREE.MeshBasicMaterial).opacity = baseOp + Math.sin(elapsed * 0.65 + i * 0.9) * 0.006;
    }
    for (let i = 0; i < this.mistPlanes.length; i++) {
      const m = this.mistPlanes[i];
      if (!m.mesh.visible) continue;
      m.mesh.position.x = m.baseX + Math.sin(elapsed * 0.18 + m.phase) * 2.4;
      m.mesh.position.z = m.baseZ + Math.cos(elapsed * 0.14 + m.phase) * 1.8;
      (m.mesh.material as THREE.MeshBasicMaterial).opacity = 0.16 + Math.sin(elapsed * 0.35 + m.phase) * 0.04;
    }

    // Update floating gold dust particles
    if (this.dustInstanced.visible) {
      const count = this.dustInstanced.count;
      for (let i = 0; i < count; i++) {
        const bx = this.dustOffsets[i * 3];
        const by = this.dustOffsets[i * 3 + 1];
        const bz = this.dustOffsets[i * 3 + 2];
        _v1.set(
          bx + Math.sin(elapsed * 0.4 + i) * 0.7,
          by + Math.sin(elapsed * 0.7 + i * 0.6) * 0.4,
          bz + Math.cos(elapsed * 0.35 + i) * 0.7,
        );
        _quat.identity();
        _scale.setScalar(0.85 + Math.sin(elapsed * 2 + i) * 0.25);
        _mat4.compose(_v1, _quat, _scale);
        this.dustInstanced.setMatrixAt(i, _mat4);
      }
      this.dustInstanced.instanceMatrix.needsUpdate = true;
    }

    // Update instanced wind-slanted harbor rain streaks across expanded dock
    if (this.rainInstanced.visible) {
      const rCount = this.rainInstanced.count;
      _quat.setFromEuler(new THREE.Euler(0.06, 0, -0.14));
      _scale.setScalar(1);
      for (let i = 0; i < rCount; i++) {
        const idx = i * 4;
        let rx = this.rainDrops[idx] + dt * 2.1;
        let ry = this.rainDrops[idx + 1] - this.rainDrops[idx + 3] * dt;
        const rz = this.rainDrops[idx + 2] + dt * 0.9;
        if (ry < 0) {
          ry = 17 + (i % 4) * 0.9;
          rx = this.playerPos.x + ((i * 73) % 72 - 36);
        }
        this.rainDrops[idx] = rx > 40 ? rx - 80 : rx;
        this.rainDrops[idx + 1] = ry;
        this.rainDrops[idx + 2] = rz > 40 ? rz - 80 : rz;
        _v1.set(this.rainDrops[idx], ry, this.rainDrops[idx + 2]);
        _mat4.compose(_v1, _quat, _scale);
        this.rainInstanced.setMatrixAt(i, _mat4);
      }
      this.rainInstanced.instanceMatrix.needsUpdate = true;
    }

    // Update pooled sparks only while active (zero GPU upload when idle)
    if (this.sparksActive || this.sparksNeedClear) {
      let anyActiveSpark = false;
      for (let i = 0; i < this.sparks.length; i++) {
        const p = this.sparks[i];
        if (p.life > 0) {
          anyActiveSpark = true;
          p.life -= dt;
          p.vel.y -= 14 * dt;
          p.pos.addScaledVector(p.vel, dt);
          const alpha = Math.max(0, p.life / p.maxLife);
          _quat.identity();
          _scale.setScalar(p.scale * alpha);
          _mat4.compose(p.pos, _quat, _scale);
          this.sparkInstanced.setMatrixAt(i, _mat4);
          this.sparkInstanced.setColorAt(i, p.color);
        } else {
          _v1.set(0, -100, 0);
          _quat.identity();
          _scale.setScalar(0);
          _mat4.compose(_v1, _quat, _scale);
          this.sparkInstanced.setMatrixAt(i, _mat4);
        }
      }
      this.sparkInstanced.instanceMatrix.needsUpdate = true;
      if (anyActiveSpark && this.sparkInstanced.instanceColor) {
        this.sparkInstanced.instanceColor.needsUpdate = true;
      }
      this.sparksNeedClear = anyActiveSpark;
      this.sparksActive = anyActiveSpark;
    }

    // Update pooled metal debris chunks only while active (zero GPU upload when idle)
    if (this.debrisActive || this.debrisNeedClear) {
      let anyActiveDebris = false;
      for (let i = 0; i < this.debris.length; i++) {
        const d = this.debris[i];
        if (d.life > 0) {
          anyActiveDebris = true;
          d.life -= dt;
          d.vel.y -= 18 * dt;
          d.pos.addScaledVector(d.vel, dt);
          if (d.pos.y <= 0.08 && d.vel.y < 0) {
            d.pos.y = 0.08;
            d.vel.y *= -0.42;
            d.vel.x *= 0.72;
            d.vel.z *= 0.72;
          }
          d.rot.x += d.rotVel.x * dt;
          d.rot.y += d.rotVel.y * dt;
          d.rot.z += d.rotVel.z * dt;
          const fade = Math.min(1, (d.life / d.maxLife) * 2.2);
          _quat.setFromEuler(d.rot);
          _scale.setScalar(d.scale * fade);
          _mat4.compose(d.pos, _quat, _scale);
          this.debrisInstanced.setMatrixAt(i, _mat4);
        } else {
          _v1.set(0, -100, 0);
          _quat.identity();
          _scale.setScalar(0);
          _mat4.compose(_v1, _quat, _scale);
          this.debrisInstanced.setMatrixAt(i, _mat4);
        }
      }
      this.debrisInstanced.instanceMatrix.needsUpdate = true;
      this.debrisNeedClear = anyActiveDebris;
      this.debrisActive = anyActiveDebris;
    }

    if (this.loreToastTimer > 0) {
      this.loreToastTimer -= dt;
      if (this.loreToastTimer <= 0) this.loreToast = null;
    }
    if (this.subQuestHintTimer > 0) {
      this.subQuestHintTimer -= dt;
      if (this.subQuestHintTimer <= 0) this.subQuestHint = null;
    }

    // Keep Hero's reactor rotor & idle breathing alive even on Title Screen
    this.hero.turbineRotor.rotation.z += dt * (this.energy >= 80 ? 11.5 : 5.2);
    if (this.combatLightIntensity > 0) {
      this.combatLightIntensity = Math.max(0, this.combatLightIntensity - dt * 28);
      this.combatLight.intensity = this.combatLightIntensity;
    }

    // Title portrait light active solely in Title Screen
    this.titlePortraitLight.visible = this.mode === 'title';

    // Title mode: showcase the hyper-detailed Hero facing 3/4 front cleanly below the centered serif title
    // with natural idle weight-shift, blinking, eye scanning, and multi-knuckle finger articulation
    if (this.mode === 'title') {
      this.cranePreviewRing.visible = false;
      this.titleOrbitAngle += dt * 0.32;
      this.hero.group.position.set(this.playerPos.x, 0, this.playerPos.z);

      const titleGait = computeGaitKinematics(0, 0, 0, 0, true, elapsed);
      this.hero.muzzleFlashMesh.visible = false;
      this.hero.bladePivot.scale.y = 0.06;
      this.hero.bodyPivot.position.y = 0;
      this.hero.bodyPivot.rotation.x = 0;
      this.hero.bodyPivot.rotation.y = Math.PI - 0.34 + Math.sin(elapsed * 0.45) * 0.06;
      this.hero.pelvisPivot.position.y = 0.86 + titleGait.pelvisBob;
      this.hero.pelvisPivot.position.x = titleGait.pelvisSwayX;
      this.hero.pelvisPivot.rotation.z = titleGait.pelvisRoll;
      this.hero.pelvisPivot.rotation.y = 0;
      this.hero.spinePivot.rotation.x = titleGait.spinePitch;
      this.hero.spinePivot.rotation.z = 0;
      this.hero.chestPivot.rotation.y = Math.sin(elapsed * 0.55) * 0.04;
      this.hero.leftLeg.rotation.x = titleGait.hipSwingL;
      this.hero.rightLeg.rotation.x = titleGait.hipSwingR;
      this.hero.leftLeg.rotation.y = titleGait.footToeYawL;
      this.hero.rightLeg.rotation.y = titleGait.footToeYawR;
      this.hero.leftShinPivot.rotation.x = titleGait.kneeFlexL;
      this.hero.rightShinPivot.rotation.x = titleGait.kneeFlexR;
      this.hero.leftFootPivot.rotation.x = titleGait.anklePitchL;
      this.hero.rightFootPivot.rotation.x = titleGait.anklePitchR;
      this.hero.headPivot.rotation.y = Math.sin(elapsed * 0.65) * 0.14;
      this.hero.headPivot.rotation.x = Math.cos(elapsed * 0.5) * 0.035;
      this.hero.leftArm.position.y = 0.34 + titleGait.shoulderShrugL;
      this.hero.rightArm.position.y = 0.34 + titleGait.shoulderShrugR;
      this.hero.leftArm.rotation.x = titleGait.armSwingL;
      this.hero.rightArm.rotation.x = titleGait.armSwingR;
      this.hero.leftArm.rotation.z = titleGait.armAdductL;
      this.hero.rightArm.rotation.z = titleGait.armAdductR;
      this.hero.leftForearmPivot.rotation.x = titleGait.elbowFlexL;
      this.hero.rightForearmPivot.rotation.x = titleGait.elbowFlexR;
      this.hero.leftForearmPivot.rotation.y = titleGait.forearmTwistL;
      this.hero.rightForearmPivot.rotation.y = titleGait.forearmTwistR;
      this.hero.leftNozzlePivot.rotation.x = 0.14 + Math.sin(elapsed * 0.9) * 0.03;
      this.hero.rightNozzlePivot.rotation.x = 0.14 + Math.sin(elapsed * 0.9 + 0.5) * 0.03;

      const titleFingers = computeFingerCurlTargets('idle', elapsed, 0.2);
      this.hero.leftFingersPivot.rotation.x = titleFingers.leftFingersCurl;
      this.hero.leftIndexPivot.rotation.x = titleFingers.leftIndexCurl;
      this.hero.leftFingerTipPivot.rotation.x = titleFingers.leftTipCurl;
      this.hero.leftThumbPivot.rotation.z = -titleFingers.leftThumbCurl;
      this.hero.rightFingersPivot.rotation.x = titleFingers.rightFingersCurl;
      this.hero.rightIndexPivot.rotation.x = titleFingers.rightIndexCurl;
      this.hero.rightFingerTipPivot.rotation.x = titleFingers.rightTipCurl;
      this.hero.rightThumbPivot.rotation.z = titleFingers.rightThumbCurl;

      const titleFace = computeFacialExpressionState({
        elapsedSec: elapsed,
        seedPhase: 0.4,
        hpPct: 100,
        inCombat: false,
        isTalking: false,
        isAttacking: false,
        hitFlinch: 0,
        targetYawOffset: Math.sin(elapsed * 0.55) * 0.14,
        targetPitchOffset: Math.cos(elapsed * 0.4) * 0.04,
      });
      this.applyFaceRig(this.hero.faceRig, titleFace, dt);

      const isPortrait = this.camera.aspect < 0.95;
      const sway = Math.sin(this.titleOrbitAngle) * (isPortrait ? 0.45 : 0.75);
      const camZ = isPortrait ? 21.4 : 18.9;
      const lookX = isPortrait ? -0.35 : -1.55;
      this.camera.position.set(-1.95 + sway, 2.82 + Math.sin(elapsed * 0.45) * 0.12, camZ);
      this.camera.lookAt(lookX, 2.95, 5.4);
      this.heroCape?.update({
        chestPivot: this.hero.chestPivot,
        bodyYaw: this.hero.bodyPivot.rotation.y,
        moveSpeedNorm: 0,
        velY: 0,
        turnDelta: 0,
        isFlying: false,
        isSwimming: false,
        elapsedSec: elapsed,
        dt,
        floorY: 0.06,
      });
      return;
    }

    if (this.mode !== 'playing') {
      this.cranePreviewRing.visible = false;
      return;
    }

    if (this.radioBannerTimer > 0) {
      this.radioBannerTimer -= dt;
      if (this.radioBannerTimer <= 0) {
        this.activeRadioIntercept = null;
      }
    }

    // Timed Emergency Side-Mission spawn & countdown during active combat shifts
    if (!this.emergencyQuest && this.emergencySpawnDelay > 0) {
      this.emergencySpawnDelay -= dt;
      if (this.emergencySpawnDelay <= 0) {
        this.emergencyQuest = createEmergencyQuest(this.currentChapterId, this.emergencyVariant++);
        const emPos =
          this.emergencyVariant % 2 === 1
            ? new THREE.Vector3(19.0, 0, -5.0)
            : new THREE.Vector3(-19.0, 0, -14.0);
        const emNode = createEmergencyNode(
          `emergency_${this.emergencyQuest.id}`,
          this.isRu ? this.emergencyQuest.titleRu : this.emergencyQuest.titleEn,
          emPos,
          this.isSoftwareGl,
        );
        this.scene.add(emNode.group);
        this.interactables.push(emNode);
        soundEngine.playEnemyTelegraph();
        this.addFloatingText(emPos, this.isRu ? 'АВАРИЙНЫЙ ВЕНТИЛЬ!' : 'EMERGENCY VALVE!', '#ff5a3c');
      }
    } else if (this.emergencyQuest && this.emergencyQuest.status === 'active') {
      const nextEq = advanceEmergencyQuest(this.emergencyQuest, dt, false);
      this.emergencyQuest = nextEq;
      if (nextEq.status === 'expired') {
        const emNode = this.interactables.find((n) => n.isEmergency && !n.completed);
        if (emNode) {
          emNode.completed = true;
          const orbMat = emNode.coreOrb.material as THREE.MeshPhysicalMaterial;
          orbMat.color.setHex(0x475569);
          orbMat.emissive.setHex(0x1e293b);
          (emNode.beaconSpire.material as THREE.MeshBasicMaterial).opacity = 0.03;
          (emNode.groundRing.material as THREE.MeshBasicMaterial).color.setHex(0x475569);
          this.addFloatingText(emNode.position, this.isRu ? 'СБРОС!' : 'VENTED!', '#94a3b8');
        }
      }
    }

    // Screen trauma decay, FOV kick decay & non-blocking HitStop time dilation (50-100ms tactical freeze)
    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    this.fovKick = THREE.MathUtils.damp(this.fovKick, 0, 10, dt);
    this.obstacleHitCooldown = Math.max(0, this.obstacleHitCooldown - dt);
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    }
    const simDt = dt * computeHitStopTimeScale(this.hitstopTimer);

    // Cooldowns, Combo decay & VFX (scaled by HitStop simDt while input/HUD stay real-time)
    this.craneCooldown = Math.max(0, this.craneCooldown - simDt);
    this.grappleCooldown = Math.max(0, this.grappleCooldown - simDt);
    this.slamCooldown = Math.max(0, this.slamCooldown - simDt);
    this.attackCooldown = Math.max(0, this.attackCooldown - simDt);
    this.dashCooldown = Math.max(0, this.dashCooldown - simDt);
    this.dashInvulnTimer = Math.max(0, this.dashInvulnTimer - simDt);
    if (this.comboTimer > 0) {
      this.comboTimer -= simDt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    this.energy = Math.min(this.maxEnergy, this.energy + simDt * 12);

    if (this.craneDropAnim > 0) {
      this.craneDropAnim = Math.max(0, this.craneDropAnim - simDt * 1.7);
      const dropY = this.craneDropAnim > 0.6 ? 1.5 : THREE.MathUtils.lerp(6.5, 1.5, this.craneDropAnim / 0.6);
      this.crane.beamGroup.position.y = dropY;
    } else {
      this.crane.beamGroup.position.y = THREE.MathUtils.damp(this.crane.beamGroup.position.y, 6.5, 6, simDt);
    }

    // Pulse Crane ground drop reticle & Player Crane target preview reticle
    const retMat = this.crane.dropReticle.material as THREE.MeshBasicMaterial;
    retMat.opacity = this.craneCooldown <= 0 ? 0.35 + Math.sin(elapsed * 5) * 0.14 : 0.12;
    this.crane.dropReticle.position.x = this.crane.trolley.position.x;

    this.cranePreviewRing.visible = this.craneCooldown <= 0;
    if (this.cranePreviewRing.visible) {
      const px = this.playerPos.x - Math.sin(this.playerYaw) * 5.2;
      const pz = this.playerPos.z - Math.cos(this.playerYaw) * 5.2;
      this.cranePreviewRing.position.set(px, 0.06, pz);
      const cpMat = this.cranePreviewRing.material as THREE.MeshBasicMaterial;
      cpMat.color.setHex(this.energy >= 80 ? 0x38bdf8 : 0xf2cb77);
      cpMat.opacity = 0.36 + Math.sin(elapsed * 5.5) * 0.14;
    }

    if (this.craneShockTimer > 0) {
      this.craneShockTimer -= simDt;
      const t = 1 - this.craneShockTimer / 0.42;
      this.craneShockDome.scale.setScalar(1 + t * 4.2);
      (this.craneShockDome.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.82;
    } else {
      (this.craneShockDome.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    if (this.shockwaveTimer > 0) {
      this.shockwaveTimer -= simDt;
      const t = 1 - this.shockwaveTimer / 0.45;
      this.shockwaveRing.scale.setScalar(1 + t * 5.2);
      (this.shockwaveRing.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
    } else {
      (this.shockwaveRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    if (this.strikeArcTimer > 0) {
      this.strikeArcTimer -= simDt;
      const t = Math.max(0, this.strikeArcTimer / 0.18);
      (this.strikeArcMesh.material as THREE.MeshBasicMaterial).opacity = t * 0.88;
      if (this.strikeArcTimer <= 0) this.strikeArcMesh.visible = false;
    }

    if (this.finisherWaveTimer > 0) {
      this.finisherWaveTimer -= simDt;
      const t = 1 - Math.max(0, this.finisherWaveTimer) / 0.34;
      this.finisherWaveMesh.position.x += this.finisherWaveDir.x * 13.5 * simDt;
      this.finisherWaveMesh.position.z += this.finisherWaveDir.y * 13.5 * simDt;
      this.finisherWaveMesh.scale.setScalar(1 + t * 2.1);
      (this.finisherWaveMesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.82;
      if (this.finisherWaveTimer <= 0) this.finisherWaveMesh.visible = false;
    }

    if (this.grappleTimer > 0) {
      this.grappleTimer -= simDt;
      if (this.grappleTimer <= 0) this.grappleLine.visible = false;
    }

    // Update Auto-Target ground reticle
    const lockedEnemy = this.getValidTargetEnemy();
    if (lockedEnemy) {
      this.targetLockRing.visible = true;
      this.targetLockRing.position.set(lockedEnemy.group.position.x, 0.08, lockedEnemy.group.position.z);
      this.targetLockRing.rotation.y = elapsed * 2.1;
      const pulse = 1 + Math.sin(elapsed * 6.5) * 0.08;
      this.targetLockRing.scale.setScalar(pulse);
    } else {
      this.targetLockRing.visible = false;
    }

    // Player Movement (Dash override OR camera-relative WASD + React input bridge + LMB&RMB + Touch)
    const { fwd, right } = this.controlsActive
      ? resolveMovementAxes({
          reactInput: this.reactInput,
          keyForward: this.keysDown.has(this.keybindings.moveForward) || this.keysDown.has('ArrowUp'),
          keyBackward: this.keysDown.has(this.keybindings.moveBackward) || this.keysDown.has('ArrowDown'),
          keyLeft: this.keysDown.has(this.keybindings.strafeLeft) || this.keysDown.has('ArrowLeft'),
          keyRight: this.keysDown.has(this.keybindings.strafeRight) || this.keysDown.has('ArrowRight'),
          mouseBothRun: this.lmbDown && this.rmbDown,
          virtualMoveX: this.virtualMoveX,
          virtualMoveZ: this.virtualMoveZ,
        })
      : { fwd: 0, right: 0 };

    // Animate bobbing harbor buoys gently on waves (zero GC allocations)
    if (this.buoyInstanced && this.buoyBasePos.length > 0) {
      for (let bi = 0; bi < this.buoyBasePos.length; bi++) {
        const bp = this.buoyBasePos[bi];
        const wave = Math.sin(elapsed * 1.9 + bp.phase);
        const tilt = Math.cos(elapsed * 1.4 + bp.phase) * 0.14;
        _v1.set(bp.x, -0.58 + wave * 0.12, bp.z);
        _quat.setFromEuler(this.hero.group.rotation.set(tilt, bp.phase, tilt * 0.7));
        _scale.setScalar(1);
        _mat4.compose(_v1, _quat, _scale);
        this.buoyInstanced.setMatrixAt(bi, _mat4);
      }
      this.hero.group.rotation.set(0, 0, 0);
      this.buoyInstanced.instanceMatrix.needsUpdate = true;
    }

    if (this.hitFlinchTimer > 0) this.hitFlinchTimer = Math.max(0, this.hitFlinchTimer - simDt);
    if (this.craneGestureTimer > 0) this.craneGestureTimer = Math.max(0, this.craneGestureTimer - simDt);
    if (this.interactGestureTimer > 0) this.interactGestureTimer = Math.max(0, this.interactGestureTimer - simDt);
    if (this.fencingStanceTimer > 0) this.fencingStanceTimer = Math.max(0, this.fencingStanceTimer - simDt);
    if (this.shootRecoilTimer > 0) this.shootRecoilTimer = Math.max(0, this.shootRecoilTimer - simDt);
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - simDt);
    if (this.swimSplashTimer > 0) this.swimSplashTimer = Math.max(0, this.swimSplashTimer - simDt);
    if (this.flightSparkTimer > 0) this.flightSparkTimer = Math.max(0, this.flightSparkTimer - simDt);

    // Derive XZ movement vector directly from CameraController forward & right projections (y = 0)
    this.cameraCtrl.getForwardDirectionXZ(_camFwdXZ);
    this.cameraCtrl.getRightDirectionXZ(_camRightXZ);
    const effectiveFwd = fwd < 0 ? fwd * 0.62 : fwd;
    _moveDirXZ
      .set(0, 0, 0)
      .addScaledVector(_camFwdXZ, effectiveFwd)
      .addScaledVector(_camRightXZ, right);
    const moveLen = _moveDirXZ.length();
    const isMoving = moveLen > 1e-4;
    if (isMoving) {
      _moveDirXZ.divideScalar(moveLen);
    }
    const moveSpeedScale = !isMoving ? 0 : fwd < 0 && Math.abs(right) < 0.05 ? 0.62 : 1.0;

    this.sprintRamp = isMoving
      ? Math.min(1, this.sprintRamp + simDt * 1.15)
      : Math.max(0, this.sprintRamp - simDt * 3.2);
    const sprintMult = 1 + this.sprintRamp * 0.18;
    const baseMoveSpeed = (this.isSwimming ? 5.8 : this.isFlying ? 11.0 : 8.4) * this.relicBonuses.moveSpeedMult * sprintMult;
    const targetSpeedNorm = this.dashTimer > 0 ? 1.3 : isMoving ? moveSpeedScale * (0.55 + this.sprintRamp * 0.65) : 0;
    this.moveSpeedNorm = THREE.MathUtils.damp(this.moveSpeedNorm, targetSpeedNorm, 12, simDt);

    if (this.dashTimer > 0) {
      this.dashTimer -= simDt;
      const dashSpeed = 24.5 * this.relicBonuses.moveSpeedMult;
      this.movePlayerWithCollisions(this.dashDir.x * dashSpeed * simDt, this.dashDir.y * dashSpeed * simDt);
    } else if (isMoving) {
      const stepX = _moveDirXZ.x * baseMoveSpeed * moveSpeedScale * simDt;
      const stepZ = _moveDirXZ.z * baseMoveSpeed * moveSpeedScale * simDt;
      this.movePlayerWithCollisions(stepX, stepZ);
      this.walkPhase += Math.hypot(stepX, stepZ) * 2.05;
    }

    // Quaternion.slerp body rotation: target-lock during combat swings overrides WASD turn; RMB locks strafe facing to camera
    const isCombatLocking = Boolean(lockedEnemy) && (this.attackCooldown > 0 || this.shootRecoilTimer > 0);
    if (isCombatLocking && lockedEnemy) {
      const targetYaw = computeFacingYawToTarget(
        this.playerPos.x,
        this.playerPos.z,
        lockedEnemy.group.position.x,
        lockedEnemy.group.position.z,
        this.playerYaw,
      );
      _slerpCurQuat.setFromAxisAngle(_upAxis, this.playerYaw);
      _slerpTargetQuat.setFromAxisAngle(_upAxis, targetYaw);
      _slerpCurQuat.slerp(_slerpTargetQuat, Math.min(1, dt * 22));
      this.playerYaw = Math.atan2(
        2 * _slerpCurQuat.y * _slerpCurQuat.w,
        1 - 2 * _slerpCurQuat.y * _slerpCurQuat.y,
      );
    } else if (this.dashTimer <= 0 && isMoving) {
      let desiredYaw: number | null = null;
      if (this.rmbDown) {
        desiredYaw = this.cameraCtrl.yaw;
      } else if (fwd >= 0 || Math.abs(right) > 0.1) {
        desiredYaw = Math.atan2(-_moveDirXZ.x, -_moveDirXZ.z);
      }
      if (desiredYaw !== null) {
        _slerpCurQuat.setFromAxisAngle(_upAxis, this.playerYaw);
        _slerpTargetQuat.setFromAxisAngle(_upAxis, desiredYaw);
        _slerpCurQuat.slerp(_slerpTargetQuat, Math.min(1, simDt * (this.rmbDown ? 18 : 11)));
        this.playerYaw = Math.atan2(
          2 * _slerpCurQuat.y * _slerpCurQuat.w,
          1 - 2 * _slerpCurQuat.y * _slerpCurQuat.y,
        );
      }
    }

    const rawYawDelta = Math.atan2(
      Math.sin(this.playerYaw - this.prevPlayerYaw),
      Math.cos(this.playerYaw - this.prevPlayerYaw),
    );
    this.prevPlayerYaw = this.playerYaw;
    this.smoothTurnDelta = THREE.MathUtils.damp(this.smoothTurnDelta, rawYawDelta / Math.max(0.01, simDt), 10, simDt);

    // Harbor Water Buoyancy & Swimming state transition across expanded 92x92 pier
    const inWaterPerimeter = Math.abs(this.playerPos.x) > 45.2 || Math.abs(this.playerPos.z) > 45.2;
    if (inWaterPerimeter && this.playerPos.y <= 0.2) {
      this.isSwimming = true;
      this.isFlying = false;
      this.onGround = false;
      this.playerVelY = 0;
      this.playerPos.y = -0.68;
      if (!this.wasSwimming) {
        soundEngine.playWaterSplash();
        this.spawnSparks(this.playerPos.x, -0.5, this.playerPos.z, 12, 0x7dd3fc);
      } else if (isMoving && this.swimSplashTimer <= 0) {
        this.swimSplashTimer = 0.28;
        this.spawnSparks(this.playerPos.x, -0.58, this.playerPos.z, 4, 0x7dd3fc);
      }
    } else if (!inWaterPerimeter && this.isSwimming) {
      this.isSwimming = false;
      this.playerPos.y = 0;
      this.playerVelY = 0;
      this.onGround = true;
      this.landingCompression = 0.38;
      soundEngine.playHeavyLand();
    }
    this.wasSwimming = this.isSwimming;

    // Jump with Coyote time & Input buffering
    if (this.onGround) {
      this.coyoteTimer = 0.1;
      this.isFlying = false;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - simDt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || this.isSwimming)) {
      this.isSwimming = false;
      this.playerVelY = 10.6;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.landingCompression = 0;
      this.squashX = 0.84;
      this.squashY = 1.2;
      this.trauma = Math.min(1, this.trauma + 0.12);
      this.spawnSparks(this.playerPos.x, Math.max(0.1, this.playerPos.y + 0.2), this.playerPos.z, 6, 0xd4a448);
      soundEngine.playJump();
    }

    // Hydrogen Backpack Thruster Flight (hold Jump while airborne with energy) + Gravity & Heavy Landing
    if (!this.onGround && !this.isSwimming) {
      const jumpHeld = this.keysDown.has(this.keybindings.jump);
      if (jumpHeld && this.energy > 4 && this.playerVelY < 3.6) {
        this.isFlying = true;
        this.energy = Math.max(0, this.energy - simDt * 22);
        this.playerVelY = Math.min(4.2, this.playerVelY + 34 * simDt);
        if (this.flightSparkTimer <= 0) {
          this.flightSparkTimer = 0.075;
          this.spawnSparks(this.playerPos.x, this.playerPos.y + 0.75, this.playerPos.z, 3, 0x38bdf8);
        }
      } else {
        this.isFlying = false;
      }

      this.playerVelY -= 26 * simDt;
      this.playerPos.y += this.playerVelY * simDt;
      if (this.playerPos.y > 7.5) {
        this.playerPos.y = 7.5;
        this.playerVelY = Math.min(this.playerVelY, 0);
      }
      if (!inWaterPerimeter && this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.playerVelY = 0;
        this.onGround = true;
        this.isFlying = false;
        this.landingCompression = 1.0;
        this.squashX = 1.24;
        this.squashY = 0.76;
        this.trauma = Math.min(1, this.trauma + 0.18);
        soundEngine.playHeavyLand();
        this.spawnSparks(this.playerPos.x, 0.1, this.playerPos.z, 9, 0x9aa4b2);
      }
    }

    // Full-Body Biomechanics, Landing Shock Absorption, Flight/Swim/Fence/Shoot Stances, FaceRig & Finger Articulation
    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 14, simDt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, simDt);
    this.landingCompression = THREE.MathUtils.damp(this.landingCompression, 0, 8.5, simDt);

    const isAttacking = this.attackCooldown > 0.14;
    const isDashing = this.dashTimer > 0;
    let stance: LocomotionStance = 'ground';
    let actionPhase = 0;
    if (this.isSwimming) {
      stance = 'swim';
    } else if (this.isFlying) {
      stance = 'flight';
    } else if (!this.onGround) {
      stance = 'air';
    } else if (this.shootRecoilTimer > 0.04) {
      stance = 'shoot';
      actionPhase = this.shootRecoilTimer / 0.24;
    } else if (isAttacking || this.fencingStanceTimer > 0) {
      stance = 'fence';
      actionPhase = isAttacking ? 1 - (this.attackCooldown - 0.14) / 0.2 : 0.15;
    }

    const gait = computeGaitKinematics(
      this.moveSpeedNorm,
      this.walkPhase,
      this.playerVelY,
      this.smoothTurnDelta * 0.08,
      this.onGround,
      elapsed,
      this.landingCompression,
      stance,
      actionPhase,
    );

    this.hero.group.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.hero.bodyPivot.position.y = this.playerPos.y;
    this.hero.bodyPivot.rotation.y = this.playerYaw;
    this.hero.bodyPivot.rotation.x = THREE.MathUtils.damp(this.hero.bodyPivot.rotation.x, gait.bodyPitch, 12, dt);
    this.hero.bodyPivot.scale.set(this.squashX, this.squashY, this.squashX);
    this.hero.shadowDisc.scale.setScalar(this.isSwimming ? 0.01 : Math.max(0.45, 1 - Math.max(0, this.playerPos.y) * 0.14));

    this.hero.pelvisPivot.position.y = 0.86 + gait.pelvisBob;
    this.hero.pelvisPivot.position.x = THREE.MathUtils.damp(this.hero.pelvisPivot.position.x, gait.pelvisSwayX, 14, dt);
    this.hero.pelvisPivot.rotation.z = THREE.MathUtils.damp(this.hero.pelvisPivot.rotation.z, gait.pelvisRoll, 14, dt);
    this.hero.pelvisPivot.rotation.y = THREE.MathUtils.damp(this.hero.pelvisPivot.rotation.y, gait.pelvisYaw, 14, dt);

    const targetSpinePitch = isDashing ? -0.32 : isAttacking ? -0.2 : gait.spinePitch;
    this.hero.spinePivot.rotation.x = THREE.MathUtils.damp(this.hero.spinePivot.rotation.x, targetSpinePitch, 14, dt);
    this.hero.spinePivot.rotation.y = THREE.MathUtils.damp(this.hero.spinePivot.rotation.y, gait.spineTwist, 14, dt);
    this.hero.spinePivot.rotation.z = THREE.MathUtils.damp(this.hero.spinePivot.rotation.z, gait.bankRoll, 12, dt);

    const targetChestTwist = isAttacking ? (this.comboStep === 2 ? 0.38 : -0.4) : gait.chestCounterTwist;
    this.hero.chestPivot.rotation.y = THREE.MathUtils.damp(this.hero.chestPivot.rotation.y, targetChestTwist, 14, dt);

    const thrustMat = this.hero.thrusterGlow.material as THREE.MeshBasicMaterial;
    this.hero.thrusterGlow.scale.setScalar(
      this.isFlying ? 1.85 : isDashing ? 1.55 : isMoving ? 1.0 + this.sprintRamp * 0.35 : 0.65,
    );
    thrustMat.opacity = this.isFlying ? 0.82 : isDashing ? 0.65 : isMoving ? 0.36 + this.sprintRamp * 0.18 : 0.18;
    thrustMat.color.setHex(this.isFlying ? 0x38bdf8 : this.energy >= 80 ? 0x65a30d : 0xd95d16);
    (this.hero.beaconLight.material as THREE.MeshStandardMaterial).emissiveIntensity =
      0.32 + Math.sin(elapsed * 5.2) * 0.22;

    // Gimballed Hydrogen Thruster Nozzle Vectoring
    const nozzlePitch = this.isFlying ? 0.18 : isDashing ? 1.05 : isMoving ? 0.42 + this.sprintRamp * 0.45 : 0.14;
    const nozzleTurn = THREE.MathUtils.clamp(this.smoothTurnDelta * 0.06, -0.28, 0.28);
    this.hero.leftNozzlePivot.rotation.x = THREE.MathUtils.damp(
      this.hero.leftNozzlePivot.rotation.x,
      nozzlePitch - nozzleTurn * 0.4,
      14,
      dt,
    );
    this.hero.rightNozzlePivot.rotation.x = THREE.MathUtils.damp(
      this.hero.rightNozzlePivot.rotation.x,
      nozzlePitch + nozzleTurn * 0.4,
      14,
      dt,
    );
    this.hero.leftNozzlePivot.rotation.z = THREE.MathUtils.damp(this.hero.leftNozzlePivot.rotation.z, -nozzleTurn * 0.5, 14, dt);
    this.hero.rightNozzlePivot.rotation.z = THREE.MathUtils.damp(this.hero.rightNozzlePivot.rotation.z, -nozzleTurn * 0.5, 14, dt);

    // Retractable Electro-Steel Cutlass Blade & Gauntlet Muzzle Flash
    this.hero.muzzleFlashMesh.visible = this.muzzleFlashTimer > 0;
    const showBlade = !this.isSwimming && !this.isFlying && (isAttacking || this.fencingStanceTimer > 0);
    const nextBladeScale = THREE.MathUtils.damp(this.hero.bladePivot.scale.y, showBlade ? 1.0 : 0.06, 18, dt);
    this.hero.bladePivot.scale.set(1, nextBladeScale, 1);
    this.hero.bladeEdgeMat.emissiveIntensity = isAttacking ? 1.65 : showBlade ? 0.85 : 0.18;

    // Live counterweight balance oscillator for engineering Crane & Hoist calibration
    this.rigOscPhase += dt * (this.currentChapterId === 'prolog' ? 2.1 : 2.6);
    this.rigStability = Math.round(50 + Math.sin(this.rigOscPhase) * 46);

    // Orbit Field Assist Drone (#5) on Artem's left flank + articulated optic eye, shutter & pincers
    const droneTargetX = this.playerPos.x - Math.cos(this.playerYaw) * 1.45 + Math.sin(elapsed * 1.4) * 0.24;
    const droneTargetY = Math.max(0.95, this.playerPos.y + 1.85) + Math.sin(elapsed * 2.8) * 0.14;
    const droneTargetZ = this.playerPos.z + Math.sin(this.playerYaw) * 1.45 + Math.cos(elapsed * 1.4) * 0.24;
    this.assistDrone.group.position.x = THREE.MathUtils.damp(this.assistDrone.group.position.x, droneTargetX, 6, dt);
    this.assistDrone.group.position.y = THREE.MathUtils.damp(this.assistDrone.group.position.y, droneTargetY, 6, dt);
    this.assistDrone.group.position.z = THREE.MathUtils.damp(this.assistDrone.group.position.z, droneTargetZ, 6, dt);
    this.assistDrone.rotorLeft.rotation.y += dt * 16;
    this.assistDrone.rotorRight.rotation.y -= dt * 16;
    this.assistDrone.body.rotation.y = this.playerYaw;
    const nearAnyRelay = this.interactables.some(
      (n) => !n.completed && n.position.distanceTo(this.playerPos) <= 12,
    );
    this.assistDrone.eyePivot.rotation.y = Math.sin(elapsed * 1.7) * 0.22;
    this.assistDrone.eyePivot.rotation.x = nearAnyRelay ? -0.16 : Math.cos(elapsed * 1.2) * 0.08;
    const droneBlink = (elapsed % 4.1) > 3.94 ? 0.55 : 0;
    this.assistDrone.eyelidPivot.rotation.x = THREE.MathUtils.damp(this.assistDrone.eyelidPivot.rotation.x, droneBlink, 18, dt);
    const pincerSpread = nearAnyRelay ? 0.26 + Math.sin(elapsed * 7) * 0.12 : 0.06;
    this.assistDrone.pincerLeftPivot.rotation.y = THREE.MathUtils.damp(this.assistDrone.pincerLeftPivot.rotation.y, pincerSpread, 12, dt);
    this.assistDrone.pincerRightPivot.rotation.y = THREE.MathUtils.damp(this.assistDrone.pincerRightPivot.rotation.y, -pincerSpread, 12, dt);
    const eyeMat = this.assistDrone.eyeMesh.material as THREE.MeshStandardMaterial;
    eyeMat.emissive.setHex(nearAnyRelay ? 0x65a30d : 0xd95d16);
    eyeMat.emissiveIntensity = nearAnyRelay ? 1.15 + Math.sin(elapsed * 7) * 0.3 : 0.68;
    if (nearAnyRelay) {
      this.energy = Math.min(this.maxEnergy, this.energy + dt * 2.5);
    }

    // Legs (Hip -> Knee -> Ankle Pitch & Toe-Out Yaw)
    this.hero.leftLeg.rotation.x = THREE.MathUtils.damp(this.hero.leftLeg.rotation.x, gait.hipSwingL, 16, dt);
    this.hero.rightLeg.rotation.x = THREE.MathUtils.damp(this.hero.rightLeg.rotation.x, gait.hipSwingR, 16, dt);
    this.hero.leftLeg.rotation.y = THREE.MathUtils.damp(this.hero.leftLeg.rotation.y, gait.footToeYawL, 14, dt);
    this.hero.rightLeg.rotation.y = THREE.MathUtils.damp(this.hero.rightLeg.rotation.y, gait.footToeYawR, 14, dt);
    this.hero.leftShinPivot.rotation.x = THREE.MathUtils.damp(this.hero.leftShinPivot.rotation.x, gait.kneeFlexL, 16, dt);
    this.hero.rightShinPivot.rotation.x = THREE.MathUtils.damp(this.hero.rightShinPivot.rotation.x, gait.kneeFlexR, 16, dt);
    this.hero.leftFootPivot.rotation.x = THREE.MathUtils.damp(this.hero.leftFootPivot.rotation.x, gait.anklePitchL, 16, dt);
    this.hero.rightFootPivot.rotation.x = THREE.MathUtils.damp(this.hero.rightFootPivot.rotation.x, gait.anklePitchR, 16, dt);

    // Track nearest enemy for subtle Hero gaze/head awareness
    let nearestEnemyYawOff = 0;
    let nearestEnemyDist = 99;
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const d = enemy.group.position.distanceTo(this.playerPos);
      if (d < nearestEnemyDist) {
        nearestEnemyDist = d;
        const targetYaw = Math.atan2(
          -(enemy.group.position.x - this.playerPos.x),
          -(enemy.group.position.z - this.playerPos.z),
        );
        nearestEnemyYawOff = THREE.MathUtils.clamp(
          Math.atan2(Math.sin(targetYaw - this.playerYaw), Math.cos(targetYaw - this.playerYaw)),
          -0.38,
          0.38,
        );
      }
    }

    const targetHeadYaw =
      nearestEnemyDist < 12 ? nearestEnemyYawOff * 0.45 : THREE.MathUtils.clamp(-right * 0.18, -0.24, 0.24);
    this.hero.headPivot.rotation.y = THREE.MathUtils.damp(this.hero.headPivot.rotation.y, targetHeadYaw, 10, dt);
    this.hero.headPivot.rotation.x = THREE.MathUtils.damp(this.hero.headPivot.rotation.x, gait.headStabilizePitch, 10, dt);
    this.hero.headPivot.rotation.z = THREE.MathUtils.damp(this.hero.headPivot.rotation.z, gait.headCounterRoll, 12, dt);

    // Pauldrons, Arms, Clavicle Shrug, Adduction, Forearm Pronation, Wrists & Staggered Fingers/Thumbs
    this.hero.leftPauldronPivot.rotation.x = THREE.MathUtils.damp(this.hero.leftPauldronPivot.rotation.x, gait.armSwingL * 0.28, 12, dt);
    this.hero.rightPauldronPivot.rotation.x = THREE.MathUtils.damp(
      this.hero.rightPauldronPivot.rotation.x,
      isAttacking ? -0.35 : gait.armSwingR * 0.28,
      14,
      dt,
    );
    this.hero.leftArm.position.y = THREE.MathUtils.damp(this.hero.leftArm.position.y, 0.34 + gait.shoulderShrugL, 14, dt);
    this.hero.rightArm.position.y = THREE.MathUtils.damp(this.hero.rightArm.position.y, 0.34 + gait.shoulderShrugR, 14, dt);
    this.hero.leftArm.rotation.z = THREE.MathUtils.damp(this.hero.leftArm.rotation.z, gait.armAdductL, 14, dt);
    this.hero.rightArm.rotation.z = THREE.MathUtils.damp(
      this.hero.rightArm.rotation.z,
      isAttacking ? (this.comboStep === 2 ? -0.28 : 0.24) : gait.armAdductR,
      14,
      dt,
    );
    if (!isAttacking) {
      const craneLift = this.craneGestureTimer > 0 ? -1.15 : 0;
      this.hero.leftArm.rotation.x = THREE.MathUtils.damp(this.hero.leftArm.rotation.x, gait.armSwingL, 14, dt);
      this.hero.rightArm.rotation.x = THREE.MathUtils.damp(
        this.hero.rightArm.rotation.x,
        craneLift !== 0 ? craneLift : gait.armSwingR,
        14,
        dt,
      );
      this.hero.leftForearmPivot.rotation.x = THREE.MathUtils.damp(this.hero.leftForearmPivot.rotation.x, gait.elbowFlexL, 14, dt);
      this.hero.rightForearmPivot.rotation.x = THREE.MathUtils.damp(
        this.hero.rightForearmPivot.rotation.x,
        craneLift !== 0 ? -0.35 : gait.elbowFlexR,
        14,
        dt,
      );
      this.hero.leftForearmPivot.rotation.y = THREE.MathUtils.damp(this.hero.leftForearmPivot.rotation.y, gait.forearmTwistL, 14, dt);
      this.hero.rightForearmPivot.rotation.y = THREE.MathUtils.damp(
        this.hero.rightForearmPivot.rotation.y,
        craneLift !== 0 ? -0.2 : gait.forearmTwistR,
        14,
        dt,
      );
    } else {
      const slashForeX = this.comboStep === 3 ? -0.25 : -0.58;
      const slashForeY = this.comboStep === 2 ? -0.62 : this.comboStep === 3 ? 0.12 : 0.48;
      this.hero.rightForearmPivot.rotation.x = THREE.MathUtils.damp(this.hero.rightForearmPivot.rotation.x, slashForeX, 18, dt);
      this.hero.rightForearmPivot.rotation.y = THREE.MathUtils.damp(this.hero.rightForearmPivot.rotation.y, slashForeY, 18, dt);
    }

    const heroAction = this.isSwimming
      ? 'swim'
      : this.isFlying
        ? 'flight'
        : this.shootRecoilTimer > 0.08
          ? 'shoot'
          : isAttacking || this.fencingStanceTimer > 0
            ? 'fence'
            : this.craneGestureTimer > 0
              ? 'crane'
              : this.interactGestureTimer > 0
                ? 'interact'
                : isMoving
                  ? 'move'
                  : 'idle';
    const fingerTargets = computeFingerCurlTargets(heroAction, elapsed, 0);
    this.hero.leftWristPivot.rotation.x = THREE.MathUtils.damp(this.hero.leftWristPivot.rotation.x, isMoving ? 0.08 : 0.02, 12, dt);
    this.hero.rightWristPivot.rotation.x = THREE.MathUtils.damp(this.hero.rightWristPivot.rotation.x, isAttacking ? -0.24 : 0.04, 14, dt);
    this.hero.leftFingersPivot.rotation.x = THREE.MathUtils.damp(this.hero.leftFingersPivot.rotation.x, fingerTargets.leftFingersCurl, 16, dt);
    this.hero.leftIndexPivot.rotation.x = THREE.MathUtils.damp(this.hero.leftIndexPivot.rotation.x, fingerTargets.leftIndexCurl, 16, dt);
    this.hero.leftFingerTipPivot.rotation.x = THREE.MathUtils.damp(this.hero.leftFingerTipPivot.rotation.x, fingerTargets.leftTipCurl, 16, dt);
    this.hero.leftThumbPivot.rotation.z = THREE.MathUtils.damp(this.hero.leftThumbPivot.rotation.z, -fingerTargets.leftThumbCurl, 16, dt);
    this.hero.rightFingersPivot.rotation.x = THREE.MathUtils.damp(this.hero.rightFingersPivot.rotation.x, fingerTargets.rightFingersCurl, 18, dt);
    this.hero.rightIndexPivot.rotation.x = THREE.MathUtils.damp(this.hero.rightIndexPivot.rotation.x, fingerTargets.rightIndexCurl, 18, dt);
    this.hero.rightFingerTipPivot.rotation.x = THREE.MathUtils.damp(this.hero.rightFingerTipPivot.rotation.x, fingerTargets.rightTipCurl, 18, dt);
    this.hero.rightThumbPivot.rotation.z = THREE.MathUtils.damp(this.hero.rightThumbPivot.rotation.z, fingerTargets.rightThumbCurl, 18, dt);

    // Hero Visible Facial Expression, Blinking, Eye Saccades & Jaw/Lip Motion
    const heroSpeaking =
      this.craneGestureTimer > 0 ||
      this.interactGestureTimer > 0 ||
      (this.radioBannerTimer > 12.2 && Boolean(this.activeRadioIntercept));
    const heroFaceState = computeFacialExpressionState({
      elapsedSec: elapsed,
      seedPhase: 0.4,
      hpPct: (this.hp / Math.max(1, this.maxHp)) * 100,
      inCombat: nearestEnemyDist < 13,
      isTalking: heroSpeaking,
      isAttacking,
      hitFlinch: Math.min(1, this.hitFlinchTimer * 3.5),
      targetYawOffset: nearestEnemyDist < 14 ? nearestEnemyYawOff : 0,
      targetPitchOffset: 0,
    });
    this.applyFaceRig(this.hero.faceRig, heroFaceState, dt);

    // Spin & pulse interactable cargo crates + lever snap animation
    for (const node of this.interactables) {
      node.coreOrb.rotation.y += dt * (node.completed ? 0.5 : 1.7);
      node.coreOrb.position.y = (node.completed ? 1.35 : 1.65) + Math.sin(elapsed * 2.8 + node.position.x) * 0.12;
      const targetLever = node.completed ? 0.58 : -0.52;
      node.leverPivot.rotation.x = THREE.MathUtils.damp(node.leverPivot.rotation.x, targetLever, 12, dt);
      if (!node.completed) {
        node.groundRing.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.08);
      } else {
        node.groundRing.scale.setScalar(0.8);
      }
    }

    this.heroCape?.update({
      chestPivot: this.hero.chestPivot,
      bodyYaw: this.playerYaw,
      moveSpeedNorm: this.moveSpeedNorm,
      velY: this.playerVelY,
      turnDelta: this.smoothTurnDelta,
      isFlying: this.isFlying,
      isSwimming: this.isSwimming,
      elapsedSec: elapsed,
      dt: simDt,
      floorY: this.isSwimming ? -0.58 : 0.06,
    });

    this.updatePickups(simDt, elapsed);
    this.updateArenaObstacles(simDt, elapsed);
    this.updateEnemies(simDt, elapsed);
    this.updateProjectiles(simDt);
    this.updateFloatingTexts(simDt);
    this.updateCamera(dt);
    this.pushHud(false);
  }

  private updatePickups(dt: number, elapsed: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      p.core.rotation.y += dt * 2.6;
      p.core.position.y = 0.65 + Math.sin(elapsed * 4 + p.id) * 0.14;
      p.ring.scale.setScalar(1 + Math.sin(elapsed * 5 + p.id) * 0.12);

      const dx = this.playerPos.x - p.pos.x;
      const dz = this.playerPos.z - p.pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 3.4 && dist > 0.01) {
        const pull = 9.5 * dt;
        p.pos.x += (dx / dist) * pull;
        p.pos.z += (dz / dist) * pull;
      }

      if (dist <= 1.35) {
        p.collected = true;
        if (p.kind === 'hp') {
          this.hp = Math.min(this.maxHp, this.hp + 20);
          this.addFloatingText(this.playerPos, '+20 HP', '#34d399');
        } else {
          this.energy = Math.min(this.maxEnergy, this.energy + 35);
          this.addFloatingText(this.playerPos, this.isRu ? '+35 ГИД · +2 500 AK' : '+35 HYD · +2,500 AK', '#38bdf8');
          this.callbacks.onInteractBonusAK(2500);
        }
        soundEngine.playPickup();
        this.spawnSparks(p.pos.x, 0.8, p.pos.z, 10, p.kind === 'hp' ? 0x34d399 : 0x38bdf8);
      }

      if (p.collected || p.life <= 0) {
        this.scene.remove(p.group);
        disposeObjectTree(p.group);
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateArenaObstacles(dt: number, elapsed: number): void {
    for (const ob of this.arenaObstacles) {
      const t = elapsed * ob.speed + ob.phase;
      const teleMat = ob.telegraphMesh.material as THREE.MeshBasicMaterial;
      let hazardX = ob.basePos.x;
      let hazardZ = ob.basePos.z;
      let hazardActive = true;

      if (ob.kind === 'steam_vent') {
        const cycle = (Math.sin(t * 1.4) + 1) * 0.5; // 0..1
        hazardActive = cycle > 0.62;
        ob.hazardMesh.visible = hazardActive;
        ob.hazardMesh.scale.y = 0.7 + cycle * 0.5;
        teleMat.color.setHex(hazardActive ? 0xef4444 : 0xf97316);
        teleMat.opacity = hazardActive ? 0.78 : 0.28 + cycle * 0.3;
      } else if (ob.kind === 'swinging_beam') {
        const ang = Math.sin(t * 1.25) * 0.95;
        if (ob.axis === 'x') {
          ob.hazardMesh.rotation.z = ang;
          hazardX = ob.basePos.x + Math.sin(ang) * 6.5;
        } else {
          ob.hazardMesh.rotation.x = ang;
          hazardZ = ob.basePos.z - Math.sin(ang) * 6.5;
        }
        hazardActive = Math.abs(Math.cos(t * 1.25)) > 0.35;
        teleMat.opacity = 0.45;
      } else if (ob.kind === 'moving_press') {
        const offset = Math.sin(t * 1.15) * 5.2;
        if (ob.axis === 'x') {
          ob.hazardMesh.position.x = offset;
          ob.telegraphMesh.position.x = offset;
          hazardX = ob.basePos.x + offset;
        } else {
          ob.hazardMesh.position.z = offset;
          ob.telegraphMesh.position.z = offset;
          hazardZ = ob.basePos.z + offset;
        }
        teleMat.opacity = 0.52;
      } else {
        // laser_cordon
        ob.hazardMesh.rotation.y = t * 0.95;
        const dx = this.playerPos.x - ob.basePos.x;
        const dz = this.playerPos.z - ob.basePos.z;
        const dist = Math.hypot(dx, dz);
        const beamAngle = ob.hazardMesh.rotation.y;
        const bx = Math.cos(beamAngle);
        const bz = -Math.sin(beamAngle);
        const perpDist = Math.abs(dx * -bz + dz * bx);
        const alongDist = Math.abs(dx * bx + dz * bz);
        hazardActive = dist < ob.hitRadius && alongDist <= 3.6 && perpDist <= 0.65 && this.playerPos.y < 1.25;
        teleMat.opacity = 0.4;
      }

      if (this.obstacleHitCooldown <= 0 && hazardActive) {
        const dist = Math.hypot(this.playerPos.x - hazardX, this.playerPos.z - hazardZ);
        const jumpSafe = (ob.kind === 'steam_vent' || ob.kind === 'laser_cordon') && this.playerPos.y > 1.35;
        if (!jumpSafe && (ob.kind === 'laser_cordon' || dist <= ob.hitRadius)) {
          this.obstacleHitCooldown = 0.9;
          this.damagePlayer(10);
          _v1.set(this.playerPos.x - hazardX, 0, this.playerPos.z - hazardZ);
          if (_v1.lengthSq() > 0.001) {
            _v1.normalize();
            this.movePlayerWithCollisions(_v1.x * 1.8, _v1.z * 1.8);
          }
        }
      }
      void dt;
    }
  }

  private movePlayerWithCollisions(dx: number, dz: number): void {
    const nextX = THREE.MathUtils.clamp(this.playerPos.x + dx, -62.0, 62.0);
    const nextZ = THREE.MathUtils.clamp(this.playerPos.z + dz, -62.0, 62.0);
    let blockedX = false;
    let blockedZ = false;
    const r = 0.65;

    for (const ob of this.obstacles) {
      if (Math.abs(nextX - ob.x) < ob.rx + r && Math.abs(this.playerPos.z - ob.z) < ob.rz + r) {
        blockedX = true;
      }
      if (Math.abs(this.playerPos.x - ob.x) < ob.rx + r && Math.abs(nextZ - ob.z) < ob.rz + r) {
        blockedZ = true;
      }
    }
    if (!blockedX) this.playerPos.x = nextX;
    if (!blockedZ) this.playerPos.z = nextZ;
  }

  private updateEnemies(dt: number, elapsed: number): void {
    let activeAttackers = 0;
    for (const e of this.enemies) {
      if (!e.dead && e.windupActive) activeAttackers++;
    }

    for (const enemy of this.enemies) {
      if (enemy.lod) {
        enemy.lod.update(this.camera);
      }
      if (enemy.dead) {
        if (enemy.koTimer > 0) {
          enemy.koTimer -= dt;
          const p = Math.max(0, enemy.koTimer / 0.42);
          enemy.bodyGroup.scale.setScalar(p);
          enemy.bodyGroup.rotation.x += dt * 4.5;
          if (enemy.koTimer <= 0) {
            enemy.group.visible = false;
          }
        }
        continue;
      }

      if (enemy.hitFlashTimer > 0) {
        enemy.hitFlashTimer -= dt;
        if (enemy.hitFlashTimer <= 0) {
          for (const m of enemy.baseMaterialList) {
            m.emissive.setHex(0x000000);
          }
        }
      }

      const toPlayer = _v1.subVectors(this.playerPos, enemy.group.position);
      toPlayer.y = 0;
      const dist = toPlayer.length();
      if (dist > 0.001) toPlayer.divideScalar(dist);

      // Face player
      enemy.bodyGroup.rotation.y = Math.atan2(-toPlayer.x, -toPlayer.z);

      // Move policies & walk stride speed calculation
      let isAdvancing = false;
      if (enemy.archetype === 'enforcer') {
        if (dist > 2.1 && !enemy.windupActive) {
          enemy.group.position.addScaledVector(toPlayer, enemy.speed * dt);
          isAdvancing = true;
        }
      } else if (enemy.archetype === 'skimmer') {
        enemy.orbitAngle += dt * 1.1;
        const desired = 9.5;
        if (dist > desired + 1.5) {
          enemy.group.position.addScaledVector(toPlayer, enemy.speed * dt);
          isAdvancing = true;
        } else if (dist < desired - 1.5) {
          enemy.group.position.addScaledVector(toPlayer, -enemy.speed * 0.85 * dt);
          isAdvancing = true;
        } else {
          _v2.set(-toPlayer.z, 0, toPlayer.x);
          enemy.group.position.addScaledVector(_v2, Math.sin(enemy.orbitAngle) * enemy.speed * 0.7 * dt);
          isAdvancing = true;
        }
      } else {
        if (dist > 4.2 && !enemy.windupActive) {
          enemy.group.position.addScaledVector(toPlayer, enemy.speed * dt);
          isAdvancing = true;
        }
      }

      if (isAdvancing) {
        enemy.walkPhase += dt * enemy.speed * 2.1;
      }

      // Skip detailed biomechanical/facial micro-animations on far LOD (> 45m) to preserve framerate
      if (dist <= 45) {
        if (enemy.archetype === 'skimmer') {
          enemy.bodyGroup.position.y = Math.sin(elapsed * 5 + enemy.id) * 0.08;
          const bank = Math.sin(enemy.orbitAngle) * 0.36;
          if (enemy.aileronLeft) {
            enemy.aileronLeft.rotation.z = THREE.MathUtils.damp(enemy.aileronLeft.rotation.z, bank, 10, dt);
          }
          if (enemy.aileronRight) {
            enemy.aileronRight.rotation.z = THREE.MathUtils.damp(enemy.aileronRight.rotation.z, -bank, 10, dt);
          }
        } else {
          const swing = isAdvancing ? Math.sin(enemy.walkPhase) * 0.44 : 0;
          enemy.bodyGroup.position.y = isAdvancing ? Math.abs(Math.sin(enemy.walkPhase)) * 0.045 : Math.sin(elapsed * 2.2 + enemy.id) * 0.02;
          if (enemy.leftLeg && enemy.rightLeg) {
            enemy.leftLeg.rotation.x = THREE.MathUtils.damp(enemy.leftLeg.rotation.x, swing, 12, dt);
            enemy.rightLeg.rotation.x = THREE.MathUtils.damp(enemy.rightLeg.rotation.x, -swing, 12, dt);
          }
          if (enemy.leftShinPivot && enemy.rightShinPivot) {
            const kL = isAdvancing ? Math.max(0, -Math.sin(enemy.walkPhase)) * 0.56 : 0.06;
            const kR = isAdvancing ? Math.max(0, Math.sin(enemy.walkPhase)) * 0.56 : 0.06;
            enemy.leftShinPivot.rotation.x = THREE.MathUtils.damp(enemy.leftShinPivot.rotation.x, kL, 12, dt);
            enemy.rightShinPivot.rotation.x = THREE.MathUtils.damp(enemy.rightShinPivot.rotation.x, kR, 12, dt);
          }
          if (enemy.spinePivot) {
            const leanX = enemy.windupActive ? 0.16 : isAdvancing ? -0.1 : 0;
            const twistY = enemy.windupActive ? -0.22 : isAdvancing ? -swing * 0.25 : 0;
            enemy.spinePivot.rotation.x = THREE.MathUtils.damp(enemy.spinePivot.rotation.x, leanX, 10, dt);
            enemy.spinePivot.rotation.y = THREE.MathUtils.damp(enemy.spinePivot.rotation.y, twistY, 10, dt);
          }
          if (enemy.leftArm) {
            enemy.leftArm.rotation.x = THREE.MathUtils.damp(
              enemy.leftArm.rotation.x,
              enemy.windupActive ? -0.85 : -swing * 0.65,
              12,
              dt,
            );
          }
        }

        // Articulated scanning optics, shutters, jaw mandibles & claw fingers
        if (enemy.eyePivot) {
          enemy.eyePivot.position.x = Math.sin(elapsed * 2.3 + enemy.id) * 0.032;
        }
        if (enemy.eyelidPivot) {
          const shutterSquint = enemy.windupActive ? 0.35 : (elapsed + enemy.id) % 3.8 > 3.65 ? 0.45 : 0;
          enemy.eyelidPivot.rotation.x = THREE.MathUtils.damp(enemy.eyelidPivot.rotation.x, shutterSquint, 16, dt);
        }
        if (enemy.jawPivot) {
          const jawDrop = enemy.windupActive ? 0.42 : 0.04 + Math.max(0, Math.sin(elapsed * 3.1 + enemy.id)) * 0.08;
          enemy.jawPivot.rotation.x = THREE.MathUtils.damp(enemy.jawPivot.rotation.x, jawDrop, 14, dt);
        }
        if (enemy.leftFingersPivot) {
          enemy.leftFingersPivot.rotation.x = THREE.MathUtils.damp(
            enemy.leftFingersPivot.rotation.x,
            enemy.windupActive ? 1.15 : 0.35 + Math.sin(elapsed * 2.6 + enemy.id) * 0.18,
            12,
            dt,
          );
        }
        if (enemy.rightFingersPivot) {
          enemy.rightFingersPivot.rotation.x = THREE.MathUtils.damp(
            enemy.rightFingersPivot.rotation.x,
            enemy.windupActive ? 1.25 : 0.72,
            12,
            dt,
          );
        }

        if (enemy.rotorGroup) {
          enemy.rotorGroup.rotation.y += dt * (enemy.archetype === 'skimmer' ? 22 : 2.2);
        }
        if (enemy.shieldBrokenTimer && enemy.shieldBrokenTimer > 0) {
          enemy.shieldBrokenTimer -= dt;
          if (enemy.shieldBrokenTimer <= 0) {
            enemy.shieldBroken = false;
          }
        }
        if (enemy.shieldMesh) {
          const targetX = enemy.shieldBroken ? 0.72 : 0;
          const targetZ = enemy.shieldBroken ? 0.44 : 0;
          enemy.shieldMesh.rotation.x = THREE.MathUtils.damp(enemy.shieldMesh.rotation.x, targetX, 12, dt);
          enemy.shieldMesh.rotation.z = THREE.MathUtils.damp(enemy.shieldMesh.rotation.z, targetZ, 12, dt);
        }
        if (enemy.weaponPivot) {
          const targetRot = enemy.windupActive
            ? -1.12
            : enemy.attackCooldown > 1.65
              ? 0.82
              : Math.sin(elapsed * 3.5 + enemy.id) * 0.08;
          enemy.weaponPivot.rotation.x = THREE.MathUtils.damp(enemy.weaponPivot.rotation.x, targetRot, 12, dt);
        }
        if (enemy.weaponForearmPivot) {
          const foreTarget = enemy.windupActive ? -0.45 : enemy.attackCooldown > 1.65 ? 0.52 : -0.1;
          enemy.weaponForearmPivot.rotation.x = THREE.MathUtils.damp(enemy.weaponForearmPivot.rotation.x, foreTarget, 14, dt);
        }
      }

      enemy.group.position.x = THREE.MathUtils.clamp(enemy.group.position.x, -43, 43);
      enemy.group.position.z = THREE.MathUtils.clamp(enemy.group.position.z, -43, 43);

      // Attack Telegraph & Crowd Token Pool (max 2 concurrent attackers)
      enemy.attackCooldown -= dt;
      const inRange = enemy.archetype === 'skimmer' ? dist <= 14 : enemy.archetype === 'warden' ? dist <= 5.0 : dist <= 2.7;

      if (!enemy.windupActive && enemy.attackCooldown <= 0 && inRange && activeAttackers < 2) {
        enemy.windupActive = true;
        enemy.windupTimer = enemy.archetype === 'enforcer' ? 0.45 : 0.62;
        activeAttackers++;
        soundEngine.playEnemyTelegraph();
      }

      if (enemy.windupActive) {
        enemy.windupTimer -= dt;
        const ringMat = enemy.telegraphRing.material as THREE.MeshBasicMaterial;
        ringMat.opacity = 0.78;
        enemy.telegraphRing.scale.setScalar(1 + (1 - Math.max(0, enemy.windupTimer) / 0.62) * 0.35);

        if (enemy.windupTimer <= 0) {
          enemy.windupActive = false;
          ringMat.opacity = 0;
          enemy.attackCooldown = enemy.archetype === 'skimmer' ? 2.4 : 2.0;

          if (enemy.archetype === 'skimmer') {
            this.spawnEnemyBolt(enemy.group.position, toPlayer);
          } else {
            if (enemy.archetype === 'warden') {
              enemy.group.position.addScaledVector(toPlayer, 2.2);
            }
            const strikeDist = enemy.group.position.distanceTo(this.playerPos);
            if (strikeDist <= 3.0) {
              this.damagePlayer(enemy.archetype === 'warden' ? 16 : 11);
            }
          }
        }
      }
    }
  }

  private spawnEnemyBolt(origin: THREE.Vector3, dir: THREE.Vector3): void {
    let slot = this.boltPool.find((b) => !b.active);
    if (!slot) slot = this.boltPool[0];
    slot.active = true;
    slot.fromPlayer = false;
    slot.mesh.visible = true;
    slot.mesh.scale.setScalar(1);
    (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(0xf59e0b);
    slot.pos.set(origin.x, 1.5, origin.z);
    slot.vel.copy(dir).multiplyScalar(11.5);
    slot.life = 2.2;
    slot.damage = 9;
  }

  private updateProjectiles(dt: number): void {
    for (let i = 0; i < this.boltPool.length; i++) {
      const p = this.boltPool[i];
      if (!p.active) continue;
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);

      if (p.fromPlayer) {
        let hitTarget = false;
        for (const enemy of this.enemies) {
          if (enemy.dead) continue;
          const dx = p.pos.x - enemy.group.position.x;
          const dz = p.pos.z - enemy.group.position.z;
          if (dx * dx + dz * dz < 1.65) {
            const boltHex = (p.mesh.material as THREE.MeshBasicMaterial).color.getHex();
            const dmgStr =
              this.activeAmmo === 'grape'
                ? '#ef4444'
                : this.activeAmmo === 'chain'
                  ? '#a3e635'
                  : this.activeAmmo === 'beacon'
                    ? '#38bdf8'
                    : '#ff8c38';
            this.comboCount++;
            this.comboTimer = 4.2;
            this.energy = Math.min(this.maxEnergy, this.energy + 4);
            this.damageEnemy(enemy, p.damage, dmgStr, false);
            this.spawnSparks(p.pos.x, p.pos.y, p.pos.z, 6, boltHex);
            p.life = 0;
            hitTarget = true;
            break;
          }
        }
        if (!hitTarget) {
          for (const ob of this.obstacles) {
            if (Math.abs(p.pos.x - ob.x) < ob.rx && Math.abs(p.pos.z - ob.z) < ob.rz) {
              this.spawnSparks(p.pos.x, p.pos.y, p.pos.z, 4, 0xf2cb77);
              p.life = 0;
              break;
            }
          }
        }
      } else if (p.pos.distanceTo(this.playerPos) < 1.1 && this.playerPos.y < 1.6) {
        this.damagePlayer(p.damage);
        p.life = 0;
      }

      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  private applyFaceRig(
    face: FaceRig,
    expr: ReturnType<typeof computeFacialExpressionState>,
    dt: number,
  ): void {
    const rate = 20;
    face.leftEyePivot.rotation.y = THREE.MathUtils.damp(face.leftEyePivot.rotation.y, expr.eyeYaw, rate, dt);
    face.rightEyePivot.rotation.y = THREE.MathUtils.damp(face.rightEyePivot.rotation.y, expr.eyeYaw, rate, dt);
    face.leftEyePivot.rotation.x = THREE.MathUtils.damp(face.leftEyePivot.rotation.x, expr.eyePitch, rate, dt);
    face.rightEyePivot.rotation.x = THREE.MathUtils.damp(face.rightEyePivot.rotation.x, expr.eyePitch, rate, dt);

    const upperRot = THREE.MathUtils.lerp(-0.35 + expr.squintAmount * 0.22, 0.34, expr.blinkAmount);
    const lowerRot = THREE.MathUtils.lerp(0.25 - expr.squintAmount * 0.14, -0.22, expr.blinkAmount);
    face.leftEyelidUpper.rotation.x = THREE.MathUtils.damp(face.leftEyelidUpper.rotation.x, upperRot, 26, dt);
    face.rightEyelidUpper.rotation.x = THREE.MathUtils.damp(face.rightEyelidUpper.rotation.x, upperRot, 26, dt);
    face.leftEyelidLower.rotation.x = THREE.MathUtils.damp(face.leftEyelidLower.rotation.x, lowerRot, 26, dt);
    face.rightEyelidLower.rotation.x = THREE.MathUtils.damp(face.rightEyelidLower.rotation.x, lowerRot, 26, dt);

    face.leftBrowPivot.rotation.z = THREE.MathUtils.damp(face.leftBrowPivot.rotation.z, -0.06 + expr.browTilt, 16, dt);
    face.rightBrowPivot.rotation.z = THREE.MathUtils.damp(face.rightBrowPivot.rotation.z, 0.06 - expr.browTilt, 16, dt);
    face.leftBrowPivot.position.y = THREE.MathUtils.damp(face.leftBrowPivot.position.y, 0.056 + expr.browLift, 16, dt);
    face.rightBrowPivot.position.y = THREE.MathUtils.damp(face.rightBrowPivot.position.y, 0.056 + expr.browLift, 16, dt);

    face.jawPivot.rotation.x = THREE.MathUtils.damp(face.jawPivot.rotation.x, expr.jawOpen * 0.48, 22, dt);
    face.upperLip.position.y = THREE.MathUtils.damp(face.upperLip.position.y, -0.048 + expr.lipPart * 0.009, 22, dt);
    face.lowerLip.position.y = THREE.MathUtils.damp(face.lowerLip.position.y, -0.028 - expr.lipPart * 0.008, 22, dt);
    const cornerY = -0.052 + expr.mouthSmile * 0.008;
    const cornerRot = expr.mouthSmile * 0.28;
    face.leftMouthCorner.position.y = THREE.MathUtils.damp(face.leftMouthCorner.position.y, cornerY, 20, dt);
    face.rightMouthCorner.position.y = THREE.MathUtils.damp(face.rightMouthCorner.position.y, cornerY, 20, dt);
    face.leftMouthCorner.rotation.z = THREE.MathUtils.damp(face.leftMouthCorner.rotation.z, -cornerRot, 20, dt);
    face.rightMouthCorner.rotation.z = THREE.MathUtils.damp(face.rightMouthCorner.rotation.z, cornerRot, 20, dt);
  }

  private damagePlayer(rawDmg: number): void {
    if (this.defeatEmitted || this.chapterDoneEmitted || this.dashInvulnTimer > 0) return;
    const dmg = computeCombatDamage(rawDmg, this.difficulty, false, false);
    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlinchTimer = 0.28;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.trauma = Math.min(1, this.trauma + 0.42);
    soundEngine.playHurt();
    this.addFloatingText(this.playerPos, `-${dmg}`, '#dc4c46');
    this.pushHud(true);

    if (this.hp <= 0) {
      this.defeatEmitted = true;
      window.setTimeout(() => {
        if (!this.destroyed) {
          this.callbacks.onPlayerDefeated();
        }
      }, 500);
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.worldPos.y += dt * 1.4;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number): void {
    const shake = computeCameraShakeOffsets(this.trauma, this.elapsedSec);
    this.cameraCtrl.updateOrbit(
      this.camera,
      this.playerPos.x,
      this.playerPos.y + 1.55,
      this.playerPos.z,
      shake,
      this.trauma,
      this.fovKick,
      dt,
    );
  }

  private pushHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 100) return;
    this.lastHudPush = now;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const range = 3.6 + this.relicBonuses.interactRangeBonus;
    let nearInteractable: string | null = null;
    let nearIsBypass = false;
    let nearIsLore = false;
    let nearIsEmergency = false;
    let worldPrompt: HudSnapshot['worldPrompt'] = null;
    for (const node of this.interactables) {
      if (!node.completed && node.position.distanceTo(this.playerPos) <= range) {
        nearInteractable = node.label;
        nearIsBypass = node.isBypass;
        nearIsLore = Boolean(node.isLore);
        nearIsEmergency = Boolean(node.isEmergency);
        _proj.set(node.position.x, node.position.y + 2.35, node.position.z).project(this.camera);
        if (_proj.z >= -1 && _proj.z <= 1) {
          const px = THREE.MathUtils.clamp((_proj.x * 0.5 + 0.5) * w, 88, Math.max(88, w - 88));
          const py = THREE.MathUtils.clamp((-_proj.y * 0.5 + 0.5) * h, 64, Math.max(64, h - 80));
          worldPrompt = {
            x: Math.round(px),
            y: Math.round(py),
            text: node.label,
            isBypass: node.isBypass,
            isLore: Boolean(node.isLore),
            isEmergency: Boolean(node.isEmergency),
          };
        }
        break;
      }
    }

    const projectedTexts: HudSnapshot['floatingTexts'] = [];
    for (const ft of this.floatingTexts) {
      _proj.copy(ft.worldPos).project(this.camera);
      if (_proj.z < -1 || _proj.z > 1) continue;
      projectedTexts.push({
        id: ft.id,
        text: ft.text,
        x: (_proj.x * 0.5 + 0.5) * w,
        y: (-_proj.y * 0.5 + 0.5) * h,
        color: ft.color,
        life: ft.life,
      });
    }

    const minimapDots: NonNullable<HudSnapshot['minimapDots']> = [];
    const radarRange = 42;
    const cosY = Math.cos(-this.cameraCtrl.yaw);
    const sinY = Math.sin(-this.cameraCtrl.yaw);
    const projectRadar = (wx: number, wz: number) => {
      const rx = wx - this.playerPos.x;
      const rz = wz - this.playerPos.z;
      const rotX = (rx * cosY - rz * sinY) / radarRange;
      const rotZ = (rx * sinY + rz * cosY) / radarRange;
      const mag = Math.hypot(rotX, rotZ);
      const clampMag = mag > 1 ? 1 / mag : 1;
      return {
        dx: Number((rotX * clampMag).toFixed(2)),
        dz: Number((rotZ * clampMag).toFixed(2)),
      };
    };

    let enemiesRemaining = 0;
    const enemyBars: HudSnapshot['enemyBars'] = [];
    for (const e of this.enemies) {
      if (e.dead) continue;
      enemiesRemaining++;
      const rp = projectRadar(e.group.position.x, e.group.position.z);
      minimapDots.push({ id: `e_${e.id}`, dx: rp.dx, dz: rp.dz, kind: 'enemy' });
      const isTargeted = this.currentTarget === e.group;
      if (isTargeted || e.hp < e.maxHp || e.windupActive || e.shieldBroken) {
        _proj.set(e.group.position.x, 2.35, e.group.position.z).project(this.camera);
        if (_proj.z >= -1 && _proj.z <= 1) {
          const sx = (_proj.x * 0.5 + 0.5) * w;
          const sy = (-_proj.y * 0.5 + 0.5) * h;
          if (sx >= 24 && sx <= w - 24 && sy >= 40 && sy <= h - 40) {
            enemyBars.push({
              id: e.id,
              x: sx,
              y: sy,
              hpPct: Math.max(0, Math.min(100, (e.hp / e.maxHp) * 100)),
              windup: e.windupActive,
              shieldBroken: Boolean(e.shieldBroken),
              isTargeted,
            });
          }
        }
      }
    }

    const objectiveMarkers: HudSnapshot['objectiveMarkers'] = [];
    for (const node of this.interactables) {
      if (node.completed) continue;
      const rp = projectRadar(node.position.x, node.position.z);
      minimapDots.push({
        id: `n_${node.id}`,
        dx: rp.dx,
        dz: rp.dz,
        kind: node.isEmergency ? 'emergency' : node.isLore ? 'lore' : node.isBypass ? 'bypass' : 'objective',
      });
      _proj.set(node.position.x, 2.15, node.position.z).project(this.camera);
      const behind = _proj.z > 1;
      const nx = behind ? -_proj.x : _proj.x;
      const ny = behind ? -_proj.y : _proj.y;
      const rawX = (nx * 0.5 + 0.5) * w;
      const rawY = (-ny * 0.5 + 0.5) * h;
      const padX = 44;
      const padTop = 76;
      const padBottom = 92;
      const offscreen = behind || rawX < padX || rawX > w - padX || rawY < padTop || rawY > h - padBottom;
      const sx = THREE.MathUtils.clamp(rawX, padX, w - padX);
      const sy = THREE.MathUtils.clamp(rawY, padTop, h - padBottom);
      const angleRad = Math.atan2(rawY - h * 0.5, rawX - w * 0.5);
      objectiveMarkers.push({
        id: node.id,
        x: sx,
        y: sy,
        isBypass: node.isBypass,
        markerKind: node.isEmergency ? 'emergency' : node.isLore ? 'lore' : node.isBypass ? 'bypass' : 'contract',
        offscreen,
        angleRad,
      });
    }

    const nextSnap: HudSnapshot = {
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      energy: Math.round(this.energy),
      maxEnergy: this.maxEnergy,
      objectivesDone: this.objectivesCleared,
      objectivesTotal: this.objectivesTotal,
      enemiesRemaining,
      score: this.score,
      comboCount: this.comboCount,
      overcharged: this.energy >= 80,
      craneCooldown: Number(this.craneCooldown.toFixed(1)),
      grappleCooldown: Number(this.grappleCooldown.toFixed(1)),
      slamCooldown: Number(this.slamCooldown.toFixed(1)),
      dashCooldown: Number(this.dashCooldown.toFixed(1)),
      nearInteractable,
      nearIsBypass,
      nearIsLore,
      nearIsEmergency,
      activeTip: null,
      loreToast: this.loreToast,
      subQuestHint: this.subQuestHint,
      emergencyQuest: this.emergencyQuest ? { ...this.emergencyQuest } : null,
      activeRadioIntercept: this.activeRadioIntercept,
      rigStability: this.rigStability,
      rigTargetActive: this.currentChapterId === 'prolog' || this.craneCooldown <= 0,
      worldPrompt,
      minimapDots,
      enemyBars,
      objectiveMarkers,
      floatingTexts: projectedTexts,
    };

    const sig = `${nextSnap.hp}|${nextSnap.energy}|${nextSnap.objectivesDone}|${enemiesRemaining}|${nextSnap.score}|${nextSnap.craneCooldown}|${nextSnap.grappleCooldown}|${nextSnap.slamCooldown}|${nextSnap.dashCooldown}|${nearInteractable ?? ''}|${worldPrompt ? `${worldPrompt.x},${worldPrompt.y}` : ''}|${this.rigStability}|${enemyBars.map((b) => `${b.id}:${b.shieldBroken ? 1 : 0}:${b.isTargeted ? 1 : 0}`).join('')}|${projectedTexts.length}|${this.emergencyQuest?.status ?? ''}:${Math.ceil(this.emergencyQuest?.timeLeftSec ?? 0)}|${this.activeRadioIntercept?.id ?? ''}|${objectiveMarkers.map((m) => `${Math.round(m.x)},${Math.round(m.y)}`).join(';')}|${minimapDots.map((d) => `${d.dx},${d.dz}`).join(';')}`;
    if (!force && sig === this.lastHudSignature) {
      return;
    }
    this.lastHudSignature = sig;
    this.callbacks.onHudUpdate(nextSnap);
  }

  public dispose(): void {
    this.destroyed = true;
    this.initCancelSignal.cancelled = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    (this as unknown as { _cleanup?: () => void })._cleanup?.();
    this.clearArenaGroup();
    this.enemies.forEach((e) => disposeObjectTree(e.group));
    this.crewNpcs.forEach((npc) => disposeObjectTree(npc.group));
    this.interactables.forEach((n) => disposeObjectTree(n.group));
    this.arenaObstacles.forEach((o) => disposeObjectTree(o.group));
    this.pickups.forEach((p) => disposeObjectTree(p.group));
    if (this.hero) disposeObjectTree(this.hero.group);
    if (this.heroCape) {
      this.scene.remove(this.heroCape.mesh);
      this.heroCape.dispose();
      this.heroCape = null;
    }
    if (this.assistDrone) disposeObjectTree(this.assistDrone.group);
    if (this.polinaShip) disposeObjectTree(this.polinaShip);
    if (this.crane) disposeObjectTree(this.crane.group);
    this.airships.forEach((a) => disposeObjectTree(a));
    disposeObjectTree(this.harborRing);
    disposeObjectTree(this.skyDome);
    this.godRays.forEach((r) => disposeObjectTree(r));
    this.mistPlanes.forEach((m) => disposeObjectTree(m.mesh));
    this.groundMistTex?.dispose();
    disposeObjectTree(this.dustInstanced);
    disposeObjectTree(this.rainInstanced);
    disposeObjectTree(this.sparkInstanced);
    disposeObjectTree(this.debrisInstanced);
    disposeObjectTree(this.strikeArcMesh);
    disposeObjectTree(this.finisherWaveMesh);
    disposeObjectTree(this.cranePreviewRing);
    disposeObjectTree(this.targetLockRing);
    disposeObjectTree(this.craneShockDome);
    disposeObjectTree(this.shockwaveRing);
    disposeObjectTree(this.grappleLine);
    for (const b of this.boltPool) {
      (b.mesh.material as THREE.Material).dispose();
    }
    this.boltGeo.dispose();
    this.boltMat.dispose();
    for (const mat of this.sharedArenaMats) {
      mat.dispose();
    }
    this.sharedArenaMats.clear();
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    this.textures?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
}
