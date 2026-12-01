import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import type { ObstacleKind } from '../game/types';
import type { ProceduralTexturePack } from './proceduralTextures';

export interface FaceRig {
  leftEyePivot: THREE.Group;
  rightEyePivot: THREE.Group;
  leftEyelidUpper: THREE.Mesh;
  rightEyelidUpper: THREE.Mesh;
  leftEyelidLower: THREE.Mesh;
  rightEyelidLower: THREE.Mesh;
  leftBrowPivot: THREE.Group;
  rightBrowPivot: THREE.Group;
  jawPivot: THREE.Group;
  upperLip: THREE.Mesh;
  lowerLip: THREE.Mesh;
  leftMouthCorner: THREE.Mesh;
  rightMouthCorner: THREE.Mesh;
}

export interface HeroRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  pelvisPivot: THREE.Group;
  spinePivot: THREE.Group;
  chestPivot: THREE.Group;
  leftPauldronPivot: THREE.Object3D;
  rightPauldronPivot: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftShinPivot: THREE.Object3D;
  rightShinPivot: THREE.Object3D;
  leftFootPivot: THREE.Object3D;
  rightFootPivot: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftForearmPivot: THREE.Object3D;
  rightForearmPivot: THREE.Object3D;
  leftWristPivot: THREE.Object3D;
  rightWristPivot: THREE.Object3D;
  leftFingersPivot: THREE.Object3D;
  leftIndexPivot: THREE.Object3D;
  leftFingerTipPivot: THREE.Object3D;
  leftThumbPivot: THREE.Object3D;
  rightFingersPivot: THREE.Object3D;
  rightIndexPivot: THREE.Object3D;
  rightFingerTipPivot: THREE.Object3D;
  rightThumbPivot: THREE.Object3D;
  bladePivot: THREE.Group;
  bladeEdgeMat: THREE.MeshStandardMaterial;
  muzzleFlashMesh: THREE.Mesh;
  headPivot: THREE.Object3D;
  faceRig: FaceRig;
  turbineRotor: THREE.Object3D;
  coreMesh: THREE.Mesh;
  thrusterGlow: THREE.Mesh;
  leftNozzlePivot: THREE.Object3D;
  rightNozzlePivot: THREE.Object3D;
  helmetBeam: THREE.Mesh;
  beaconLight: THREE.Mesh;
  shadowDisc: THREE.Mesh;
  gauntletCoreMat: THREE.MeshStandardMaterial;
  helmetSpotLight: THREE.SpotLight;
}

export interface AssistDroneRig {
  group: THREE.Group;
  body: THREE.Group;
  rotorLeft: THREE.Object3D;
  rotorRight: THREE.Object3D;
  eyePivot: THREE.Group;
  eyelidPivot: THREE.Group;
  eyeMesh: THREE.Mesh;
  pincerLeftPivot: THREE.Group;
  pincerRightPivot: THREE.Group;
}

export interface ArenaPickup {
  id: number;
  kind: 'hp' | 'energy';
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  pos: THREE.Vector3;
  life: number;
  collected: boolean;
}

export interface GantryCraneRig {
  group: THREE.Group;
  trolley: THREE.Group;
  beamGroup: THREE.Group;
  hookGroup: THREE.Group;
  dropReticle: THREE.Mesh;
  cables: THREE.Mesh[];
  dropProgress: number; // 0 = hoisted, 1 = slammed
}

export interface EnemyRig {
  id: number;
  archetype: 'enforcer' | 'skimmer' | 'warden';
  group: THREE.Group;
  lod?: THREE.LOD;
  bodyGroup: THREE.Group;
  spinePivot?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  leftShinPivot?: THREE.Object3D;
  rightShinPivot?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  leftFingersPivot?: THREE.Object3D;
  rightFingersPivot?: THREE.Object3D;
  eyePivot?: THREE.Object3D;
  eyelidPivot?: THREE.Object3D;
  jawPivot?: THREE.Object3D;
  weaponPivot?: THREE.Object3D;
  weaponForearmPivot?: THREE.Object3D;
  aileronLeft?: THREE.Object3D;
  aileronRight?: THREE.Object3D;
  rotorGroup?: THREE.Object3D;
  shieldMesh?: THREE.Object3D;
  shieldBroken: boolean;
  shieldBrokenTimer: number;
  telegraphRing: THREE.Mesh;
  hitFlashTimer: number;
  hp: number;
  maxHp: number;
  speed: number;
  attackCooldown: number;
  windupTimer: number;
  windupActive: boolean;
  koTimer: number; // > 0 when playing KO dissolve/topple
  dead: boolean;
  homePos: THREE.Vector3;
  orbitAngle: number;
  walkPhase: number;
  baseMaterialList: THREE.MeshStandardMaterial[];
}

export interface CrewNpcRig {
  role: 'yaga' | 'grandpa' | 'nail';
  group: THREE.Group;
  lod: THREE.LOD;
  bodyPivot: THREE.Group;
  pelvisPivot: THREE.Group;
  coatHemFront: THREE.Object3D;
  coatHemBack: THREE.Object3D;
  spinePivot: THREE.Group;
  chestPivot: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftShinPivot: THREE.Object3D;
  rightShinPivot: THREE.Object3D;
  leftFootPivot: THREE.Object3D;
  rightFootPivot: THREE.Object3D;
  leftArm: THREE.Object3D;
  leftForearmPivot: THREE.Object3D;
  leftFingersPivot: THREE.Object3D;
  leftIndexPivot: THREE.Object3D;
  leftFingerTipPivot: THREE.Object3D;
  leftThumbPivot: THREE.Object3D;
  headPivot: THREE.Group;
  faceRig: FaceRig;
  armPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  rightFingersPivot: THREE.Object3D;
  rightIndexPivot: THREE.Object3D;
  rightFingerTipPivot: THREE.Object3D;
  rightThumbPivot: THREE.Object3D;
  homePos: THREE.Vector3;
  baseYaw: number;
  phase: number;
  supportCooldown: number;
}

export interface InteractableNode {
  id: string;
  label: string;
  isBypass: boolean;
  isLore?: boolean;
  isEmergency?: boolean;
  group: THREE.Group;
  coreOrb: THREE.Mesh;
  leverPivot: THREE.Group;
  beaconSpire: THREE.Mesh;
  groundRing: THREE.Mesh;
  completed: boolean;
  leverProgress: number;
  position: THREE.Vector3;
}

export interface ArenaObstacle {
  kind: ObstacleKind;
  group: THREE.Group;
  hazardMesh: THREE.Object3D;
  telegraphMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  axis: 'x' | 'z';
  phase: number;
  speed: number;
  activeHazard: boolean;
  hitRadius: number;
}

export function createContactShadow(shadowTex: THREE.Texture, radius = 0.85): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 20);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.02;
  return mesh;
}

/**
 * Adds a lightweight inverted-hull silhouette shell for crisp readability against dark fog.
 */
function addOutlineShell(parent: THREE.Object3D, mesh: THREE.Mesh, colorHex: number, scaleFactor = 1.07): void {
  const outlineMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0.72,
  });
  const shell = new THREE.Mesh(mesh.geometry, outlineMat);
  shell.position.copy(mesh.position);
  shell.rotation.copy(mesh.rotation);
  shell.scale.copy(mesh.scale).multiplyScalar(scaleFactor);
  shell.userData.noShadow = true;
  parent.add(shell);
}

function safeComputeTangents(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  if (geo.index && geo.attributes.position && geo.attributes.normal && geo.attributes.uv) {
    geo.computeTangents();
  }
  return geo;
}

interface GeoEntry {
  geo: THREE.BufferGeometry;
  matrix?: THREE.Matrix4;
}

const _batchVec = new THREE.Vector3();
const _batchQuat = new THREE.Quaternion();
const _batchEuler = new THREE.Euler();
const _batchScale = new THREE.Vector3(1, 1, 1);

function composeGeoMatrix(
  px = 0,
  py = 0,
  pz = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.Matrix4 {
  _batchVec.set(px, py, pz);
  _batchEuler.set(rx, ry, rz);
  _batchQuat.setFromEuler(_batchEuler);
  _batchScale.set(sx, sy, sz);
  return new THREE.Matrix4().compose(_batchVec, _batchQuat, _batchScale);
}

function mergeTransformedGeos(entries: GeoEntry[], computeTangents = false): THREE.BufferGeometry {
  const prepared: THREE.BufferGeometry[] = [];
  for (const entry of entries) {
    const g = entry.geo.index ? entry.geo.toNonIndexed() : entry.geo.clone();
    if (entry.matrix) {
      g.applyMatrix4(entry.matrix);
    }
    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const attr of Object.keys(g.attributes)) {
      if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
        g.deleteAttribute(attr);
      }
    }
    prepared.push(g);
    entry.geo.dispose();
  }

  let merged = BufferGeometryUtils.mergeGeometries(prepared, false) ?? new THREE.BufferGeometry();
  for (const pg of prepared) pg.dispose();

  if (computeTangents && merged.attributes.position) {
    try {
      merged = BufferGeometryUtils.mergeVertices(merged, 1e-4);
      safeComputeTangents(merged);
    } catch {
      // Fallback safely without tangents if degenerate UV occurs
    }
  }
  return merged;
}

class HeroGeoBatch {
  private buckets = new Map<THREE.Material, GeoEntry[]>();

  public add(
    mat: THREE.Material,
    geo: THREE.BufferGeometry,
    px = 0,
    py = 0,
    pz = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ): void {
    let list = this.buckets.get(mat);
    if (!list) {
      list = [];
      this.buckets.set(mat, list);
    }
    list.push({
      geo,
      matrix: composeGeoMatrix(px, py, pz, rx, ry, rz, sx, sy, sz),
    });
  }

  public flushInto(parent: THREE.Object3D, computeTangents = false): void {
    for (const [mat, entries] of this.buckets.entries()) {
      if (entries.length === 0) continue;
      const merged = mergeTransformedGeos(entries, computeTangents);
      const mesh = new THREE.Mesh(merged, mat);
      parent.add(mesh);
    }
    this.buckets.clear();
  }
}

/**
 * Builds an anatomical, sculpted 3D human head + articulated FaceRig:
 * - Sculpted skull cranium, cheek bones, nose bridge, brow bone & ear shells
 * - Textured eyeballs (eyeAlbedo) rotating freely for gaze tracking & micro-saccades
 * - Articulated upper & lower eyelids for natural blinking & squinting
 * - Articulated eyebrows for combat furrow, alert lift & expression
 * - Articulated jawPivot + upper/lower lips for realistic phonetic speech & exertion
 */
function buildHumanFaceRig(
  parent: THREE.Object3D,
  textures: ProceduralTexturePack,
  options: {
    skinTint?: number;
    hairColor?: number;
    lipColor?: number;
    scale?: number;
    centerY?: number;
    emissiveSkin?: number;
    withEars?: boolean;
  } = {},
): FaceRig {
  const s = options.scale ?? 1.0;
  const cy = options.centerY ?? 0.16;

  const skinMat = new THREE.MeshPhysicalMaterial({
    map: textures.skinAlbedo,
    normalMap: textures.skinNormal,
    normalScale: new THREE.Vector2(0.72, 0.72),
    color: options.skinTint ?? 0xe8c4ae,
    emissive: options.emissiveSkin ?? 0x180b07,
    emissiveIntensity: options.emissiveSkin ? 0.04 : 0.02,
    roughness: 0.76,
    metalness: 0.02,
    sheen: 0.18,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xc97b5e),
    envMapIntensity: 0.24,
  });

  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: textures.eyeAlbedo,
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.08,
    emissive: 0x1a2630,
    emissiveIntensity: 0.1,
    envMapIntensity: 0.34,
  });

  const browHairMat = new THREE.MeshStandardMaterial({
    color: options.hairColor ?? 0x1b1410,
    roughness: 0.9,
    metalness: 0.04,
  });

  const lipMat = new THREE.MeshStandardMaterial({
    color: options.lipColor ?? 0x82443e,
    roughness: 0.62,
    metalness: 0.03,
    emissive: options.emissiveSkin ?? 0x140806,
    emissiveIntensity: 0.02,
  });

  const mouthCavityMat = new THREE.MeshBasicMaterial({ color: 0x261012 });

  const headRoot = new THREE.Group();
  headRoot.position.set(0, cy, 0);
  headRoot.scale.setScalar(s);
  parent.add(headRoot);

  // Sculpted cranium, supraorbital brow ridge, cheekbones, nose bridge/nostrils & ears
  const faceBatch = new HeroGeoBatch();
  faceBatch.add(skinMat, new THREE.SphereGeometry(0.132, 16, 14), 0, 0.015, 0, 0, 0, 0, 0.9, 1.06, 0.98);
  faceBatch.add(skinMat, new THREE.BoxGeometry(0.115, 0.018, 0.032), 0, 0.048, -0.105);
  for (const side of [-1, 1] as const) {
    faceBatch.add(skinMat, new THREE.SphereGeometry(0.042, 10, 8), side * 0.056, -0.014, -0.092, 0, 0, 0, 1.0, 0.82, 0.72);
    faceBatch.add(skinMat, new THREE.SphereGeometry(0.011, 6, 6), side * 0.013, -0.025, -0.128, 0, 0, 0, 1.05, 0.78, 0.9);
    if (options.withEars !== false) {
      faceBatch.add(skinMat, new THREE.SphereGeometry(0.028, 8, 8), side * 0.118, 0.0, 0.01, 0, 0, 0, 0.45, 1.15, 0.8);
    }
  }
  // Sculpted nose bridge & tip
  faceBatch.add(skinMat, new THREE.BoxGeometry(0.024, 0.056, 0.036), 0, 0.004, -0.122, -0.22, 0, 0);
  faceBatch.add(skinMat, new THREE.SphereGeometry(0.016, 8, 8), 0, -0.022, -0.136, 0, 0, 0, 1.1, 0.85, 0.95);
  // Mouth dark interior + subtle upper teeth rim (visible only when jaw/lips part during dialogue)
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.45, metalness: 0.02 });
  faceBatch.add(mouthCavityMat, new THREE.BoxGeometry(0.052, 0.018, 0.022), 0, -0.058, -0.116);
  faceBatch.add(teethMat, new THREE.BoxGeometry(0.042, 0.006, 0.012), 0, -0.052, -0.119);
  faceBatch.flushInto(headRoot, false);

  // Left & Right Eyeballs (iris centered on +X -> rotation.y = +PI/2 points -Z forward)
  const makeEye = (side: -1 | 1): { eyePivot: THREE.Group; upperLid: THREE.Mesh; lowerLid: THREE.Mesh } => {
    const socket = new THREE.Group();
    socket.position.set(side * 0.046, 0.024, -0.102);
    headRoot.add(socket);

    const eyePivot = new THREE.Group();
    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), eyeMat);
    eyeball.rotation.y = Math.PI / 2;
    eyeball.userData.noShadow = true;
    eyePivot.add(eyeball);
    socket.add(eyePivot);

    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0282, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.46),
      skinMat,
    );
    upperLid.rotation.x = -0.35;
    upperLid.userData.noShadow = true;
    socket.add(upperLid);

    const lowerLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0278, 12, 8, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.36),
      skinMat,
    );
    lowerLid.rotation.x = 0.25;
    lowerLid.userData.noShadow = true;
    socket.add(lowerLid);

    return { eyePivot, upperLid, lowerLid };
  };

  const leftEye = makeEye(-1);
  const rightEye = makeEye(1);

  // Articulated Curved Two-Segment Eyebrows (inner bridge + outer tapered arch)
  const makeBrow = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.046, 0.058, -0.12);
    const innerArch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.013, 0.018), browHairMat);
    innerArch.position.set(-side * 0.011, 0.002, 0);
    innerArch.rotation.z = side * 0.06;
    const outerTail = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.01, 0.016), browHairMat);
    outerTail.position.set(side * 0.015, -0.002, 0.006);
    outerTail.rotation.z = side * -0.18;
    pivot.add(innerArch, outerTail);
    headRoot.add(pivot);
    return pivot;
  };
  const leftBrowPivot = makeBrow(-1);
  const rightBrowPivot = makeBrow(1);

  // Upper Lip + Articulated Mouth Corners (for subtle wry grins & combat grimaces)
  const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.011, 0.02), lipMat);
  upperLip.position.set(0, -0.048, -0.124);
  headRoot.add(upperLip);

  const leftMouthCorner = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.009, 0.016), lipMat);
  leftMouthCorner.position.set(-0.029, -0.052, -0.121);
  const rightMouthCorner = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.009, 0.016), lipMat);
  rightMouthCorner.position.set(0.029, -0.052, -0.121);
  headRoot.add(leftMouthCorner, rightMouthCorner);

  // Articulated Jaw Pivot + Chin + Lower Lip
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.032, -0.02);
  const chinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), skinMat);
  chinMesh.scale.set(1.06, 0.88, 1.02);
  chinMesh.position.set(0, -0.052, -0.044);
  const chinPoint = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.044, 0.058), skinMat);
  chinPoint.position.set(0, -0.056, -0.088);
  const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.011, 0.022), lipMat);
  lowerLip.position.set(0, -0.028, -0.103);
  jawPivot.add(chinMesh, chinPoint, lowerLip);
  headRoot.add(jawPivot);

  return {
    leftEyePivot: leftEye.eyePivot,
    rightEyePivot: rightEye.eyePivot,
    leftEyelidUpper: leftEye.upperLid,
    rightEyelidUpper: rightEye.upperLid,
    leftEyelidLower: leftEye.lowerLid,
    rightEyelidLower: rightEye.lowerLid,
    leftBrowPivot,
    rightBrowPivot,
    jawPivot,
    upperLip,
    lowerLip,
    leftMouthCorner,
    rightMouthCorner,
  };
}

/**
 * 10-Pass Hyper-Detailed & Biomechanically Articulated Mk-V "Iron Captain" Exosuit (Artem Garin):
 * - Anatomical Spine Hierarchy: pelvisPivot -> spinePivot -> chestPivot -> headPivot + arms/hands,
 *   allowing natural hip/shoulder counter-rotation, sprint forward lean, and corner turn banking.
 * - Articulated 3-Joint Legs: hip -> knee -> ankle/magnetic boot (leftFootPivot / rightFootPivot) grounded at y = 0.
 * - Articulated Hands & Fingers: left/right wrist pivots, thumb pivots, and multi-knuckle finger curl pivots.
 * - Visible Expressive Face Behind Clear Armored Canopy Visor: eyes, blinking eyelids, eyebrows, nose, lips & jaw.
 * - Matte-satin industrial PBR (zero lightbulb glare!).
 */
export function createHeroModel(textures: ProceduralTexturePack): HeroRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const armorMat = new THREE.MeshPhysicalMaterial({
    map: textures.heroArmorAlbedo,
    metalnessMap: textures.heroArmorMetalness,
    normalMap: textures.armorNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: textures.armorRoughness,
    color: 0xffffff,
    metalness: 0.6,
    roughness: 0.72,
    clearcoat: 0.04,
    clearcoatRoughness: 0.76,
    anisotropy: 0.25,
    anisotropyRotation: Math.PI * 0.25,
    ior: 1.52,
    reflectivity: 0.4,
    envMapIntensity: 0.36,
  });

  const hazardPlateMat = new THREE.MeshPhysicalMaterial({
    map: textures.heroHazardAlbedo,
    normalMap: textures.armorNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.armorRoughness,
    color: 0xffffff,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
    metalness: 0.16,
    roughness: 0.78,
    clearcoat: 0.06,
    clearcoatRoughness: 0.66,
    ior: 1.48,
    envMapIntensity: 0.32,
  });

  const trimBrassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9c6e29,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
    metalness: 0.72,
    roughness: 0.56,
    normalMap: textures.armorNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.armorRoughness,
    clearcoat: 0.04,
    clearcoatRoughness: 0.68,
    anisotropy: 0.35,
    ior: 1.52,
    envMapIntensity: 0.38,
  });

  const copperCoilMat = new THREE.MeshPhysicalMaterial({
    color: 0xa8521e,
    metalness: 0.76,
    roughness: 0.48,
    clearcoat: 0.06,
    clearcoatRoughness: 0.55,
    anisotropy: 0.45,
    envMapIntensity: 0.4,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c8794,
    metalness: 0.74,
    roughness: 0.48,
    clearcoat: 0.06,
    clearcoatRoughness: 0.55,
    ior: 1.54,
    envMapIntensity: 0.4,
  });

  const suitMat = new THREE.MeshPhysicalMaterial({
    color: 0x151921,
    metalness: 0.05,
    roughness: 0.9,
    normalMap: textures.heroCarbonNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    sheen: 0.22,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0x3a4657),
    envMapIntensity: 0.28,
  });

  const pdaScreenMat = new THREE.MeshStandardMaterial({
    map: textures.heroPdaScreen,
    emissiveMap: textures.heroPdaScreen,
    emissive: 0xffffff,
    emissiveIntensity: 0.48,
    roughness: 0.34,
    metalness: 0.1,
    envMapIntensity: 0.28,
  });

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x65a30d,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.52,
    metalness: 0.15,
    roughness: 0.38,
    envMapIntensity: 0.24,
  });

  const gauntletCoreMat = new THREE.MeshStandardMaterial({
    color: 0xea7a28,
    emissive: 0xd95d16,
    emissiveIntensity: 0.52,
    metalness: 0.18,
    roughness: 0.36,
    envMapIntensity: 0.28,
  });

  // Crystal-clear ballistic armored canopy visor so Artem's face, eyes, blinking & speaking lips read clearly
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x8cc2dc,
    emissive: 0x183446,
    emissiveIntensity: 0.1,
    metalness: 0.08,
    roughness: 0.12,
    transparent: true,
    opacity: 0.24,
    clearcoat: 0.45,
    clearcoatRoughness: 0.12,
    ior: 1.48,
    envMapIntensity: 0.32,
    depthWrite: false,
  });

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xd97706,
    emissiveIntensity: 0.42,
    metalness: 0.2,
    roughness: 0.35,
    envMapIntensity: 0.28,
  });

  const innerOpticMat = new THREE.MeshStandardMaterial({
    color: 0x65a30d,
    emissive: 0x65a30d,
    emissiveIntensity: 0.35,
    roughness: 0.38,
    metalness: 0.15,
  });

  const reactorLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x8fa8b5,
    roughness: 0.16,
    metalness: 0.08,
    transparent: true,
    opacity: 0.26,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
    ior: 1.5,
    envMapIntensity: 0.32,
  });

  // ------------------------------------------------------------------
  // 0. Root Pelvis Anchor (y = 0.86) -> allows independent hip sway & twist
  // ------------------------------------------------------------------
  const pelvisPivot = new THREE.Group();
  pelvisPivot.position.set(0, 0.86, 0);
  bodyPivot.add(pelvisPivot);

  // ------------------------------------------------------------------
  // 1. Articulated 3-Joint Legs (Hip -> Knee -> Ankle Foot grounded at y = 0)
  // ------------------------------------------------------------------
  const buildLeg = (
    side: -1 | 1,
  ): { thighPivot: THREE.Group; shinPivot: THREE.Group; footPivot: THREE.Group } => {
    const thighPivot = new THREE.Group();
    thighPivot.position.set(side * 0.225, -0.02, 0);
    const thighBatch = new HeroGeoBatch();

    thighBatch.add(suitMat, new THREE.TorusGeometry(0.12, 0.025, 6, 14), 0, -0.02, 0, Math.PI / 2, 0, 0);
    thighBatch.add(suitMat, new THREE.CylinderGeometry(0.132, 0.112, 0.36, 12), 0, -0.18, 0);

    const thighShape = new THREE.Shape();
    thighShape.moveTo(-0.115, -0.145);
    thighShape.lineTo(0.115, -0.145);
    thighShape.lineTo(0.098, 0.145);
    thighShape.lineTo(-0.098, 0.145);
    thighShape.closePath();
    const thighPlateGeo = new THREE.ExtrudeGeometry(thighShape, {
      depth: 0.23,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    thighPlateGeo.center();
    thighBatch.add(armorMat, thighPlateGeo, side * 0.012, -0.18, -0.015);
    thighBatch.add(hazardPlateMat, new THREE.BoxGeometry(0.056, 0.24, 0.285), side * 0.125, -0.18, -0.015);
    thighBatch.add(armorMat, new THREE.BoxGeometry(0.06, 0.22, 0.2), -side * 0.11, -0.19, 0);
    thighBatch.add(chromeMat, new THREE.CylinderGeometry(0.028, 0.032, 0.3, 8), 0, -0.18, 0.125, 0.1, 0, 0);
    thighBatch.add(trimBrassMat, new THREE.BoxGeometry(0.09, 0.05, 0.06), 0, -0.1, -0.155);
    thighBatch.flushInto(thighPivot);

    // Knee / Lower Shin Pivot (relative y = -0.37, world y = 0.47)
    const shinPivot = new THREE.Group();
    shinPivot.position.set(0, -0.37, 0);
    thighPivot.add(shinPivot);
    const shinBatch = new HeroGeoBatch();

    shinBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.098, 0.098, 0.265, 12), 0, 0, -0.01, 0, 0, Math.PI / 2);
    shinBatch.add(chromeMat, new THREE.CylinderGeometry(0.045, 0.045, 0.295, 6), 0, 0, -0.01, 0, 0, Math.PI / 2);
    shinBatch.add(hazardPlateMat, new THREE.BoxGeometry(0.205, 0.15, 0.09), 0, 0.01, -0.155, -0.24, 0, 0);
    shinBatch.add(trimBrassMat, new THREE.BoxGeometry(0.14, 0.045, 0.04), 0, 0.075, -0.18, -0.24, 0, 0);

    shinBatch.add(suitMat, new THREE.CylinderGeometry(0.1, 0.092, 0.32, 10), 0, -0.18, 0);
    shinBatch.add(armorMat, new THREE.BoxGeometry(0.24, 0.3, 0.265), 0, -0.18, -0.01);
    shinBatch.add(trimBrassMat, new THREE.BoxGeometry(0.11, 0.22, 0.048), 0, -0.18, -0.152);
    shinBatch.add(chromeMat, new THREE.CylinderGeometry(0.032, 0.04, 0.3, 8), -side * 0.045, -0.16, 0.14, 0.1, 0, 0);
    shinBatch.add(chromeMat, new THREE.CylinderGeometry(0.024, 0.03, 0.26, 8), side * 0.055, -0.17, 0.14, 0.1, 0, 0);
    shinBatch.add(suitMat, new THREE.TorusGeometry(0.115, 0.024, 6, 14), 0, -0.33, -0.01, Math.PI / 2, 0, 0);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.06, 0.06, 0.11),
      new THREE.Vector3(side * 0.088, -0.14, 0.19),
      new THREE.Vector3(side * 0.04, -0.34, 0.135),
    ]);
    shinBatch.add(suitMat, new THREE.TubeGeometry(hoseCurve, 10, 0.022, 6, false));
    shinBatch.flushInto(shinPivot);

    // Articulated Ankle / Magnetic Boot Pivot (relative y = -0.35 -> boot sole bottom at -0.12 -> total 0.86 - 0.02 - 0.37 - 0.35 - 0.12 = 0.00!)
    const footPivot = new THREE.Group();
    footPivot.position.set(0, -0.35, 0);
    shinPivot.add(footPivot);
    const footBatch = new HeroGeoBatch();
    footBatch.add(chromeMat, new THREE.CylinderGeometry(0.072, 0.072, 0.23, 10), 0, 0, 0, 0, 0, Math.PI / 2);
    footBatch.add(trimBrassMat, new THREE.BoxGeometry(0.275, 0.1, 0.39), 0, -0.055, -0.05);
    for (const tz of [-0.21, -0.11, -0.01, 0.09]) {
      footBatch.add(suitMat, new THREE.BoxGeometry(0.282, 0.032, 0.068), 0, -0.104, tz);
    }
    footBatch.add(hazardPlateMat, new THREE.BoxGeometry(0.248, 0.11, 0.17), 0, -0.03, -0.2);
    footBatch.add(chromeMat, new THREE.BoxGeometry(0.2, 0.095, 0.115), 0, -0.055, 0.155);
    footBatch.add(trimBrassMat, new THREE.BoxGeometry(0.11, 0.045, 0.085), 0, -0.082, 0.21);
    footBatch.add(chromeMat, new THREE.BoxGeometry(0.06, 0.09, 0.11), side * 0.148, -0.01, -0.02);
    footBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.026, 0.026, 0.05, 6), side * 0.16, -0.01, -0.02, 0, 0, Math.PI / 2);
    footBatch.flushInto(footPivot);

    return { thighPivot, shinPivot, footPivot };
  };

  const leftLegRig = buildLeg(-1);
  const rightLegRig = buildLeg(1);
  const leftLeg = leftLegRig.thighPivot;
  const rightLeg = rightLegRig.thighPivot;
  const leftShinPivot = leftLegRig.shinPivot;
  const rightShinPivot = rightLegRig.shinPivot;
  const leftFootPivot = leftLegRig.footPivot;
  const rightFootPivot = rightLegRig.footPivot;
  pelvisPivot.add(leftLeg, rightLeg);

  // Pelvis armored belt, utility pouches, tassets & grapple spools (attached to pelvisPivot)
  const pelvisBatch = new HeroGeoBatch();
  pelvisBatch.add(suitMat, new THREE.BoxGeometry(0.64, 0.22, 0.38), 0, -0.01, 0);
  pelvisBatch.add(armorMat, new THREE.BoxGeometry(0.22, 0.22, 0.42), 0, -0.02, -0.03);
  pelvisBatch.add(armorMat, new THREE.BoxGeometry(0.76, 0.145, 0.465), 0, 0.08, 0);
  pelvisBatch.add(hazardPlateMat, new THREE.BoxGeometry(0.22, 0.12, 0.08), 0, 0.08, -0.25);
  pelvisBatch.add(trimBrassMat, new THREE.BoxGeometry(0.11, 0.06, 0.03), 0, 0.08, -0.29);
  for (const px of [-0.27, -0.15, 0.15, 0.27]) {
    pelvisBatch.add(suitMat, new THREE.BoxGeometry(0.092, 0.115, 0.085), px, 0.07, -0.245);
    pelvisBatch.add(chromeMat, new THREE.BoxGeometry(0.04, 0.025, 0.02), px, 0.1, -0.29);
  }
  for (const s of [-1, 1] as const) {
    pelvisBatch.add(armorMat, new THREE.BoxGeometry(0.145, 0.26, 0.33), s * 0.375, -0.08, -0.02, 0, 0, -s * 0.14);
    pelvisBatch.add(hazardPlateMat, new THREE.BoxGeometry(0.155, 0.052, 0.34), s * 0.385, -0.18, -0.02, 0, 0, -s * 0.14);
    pelvisBatch.add(chromeMat, new THREE.CylinderGeometry(0.085, 0.085, 0.16, 12), s * 0.425, 0.08, 0, Math.PI / 2, 0, 0);
    pelvisBatch.add(trimBrassMat, new THREE.TorusGeometry(0.065, 0.014, 6, 12), s * 0.425, 0.08, 0, 0, Math.PI / 2, 0);
  }
  pelvisBatch.flushInto(pelvisPivot);

  // ------------------------------------------------------------------
  // 2. Lumbar Spine Pivot (y = +0.12 above pelvis -> world y = 0.98) -> Chest Pivot
  // ------------------------------------------------------------------
  const spinePivot = new THREE.Group();
  spinePivot.position.set(0, 0.12, 0);
  pelvisPivot.add(spinePivot);

  const spineBatch = new HeroGeoBatch();
  for (let b = 0; b < 3; b++) {
    spineBatch.add(
      suitMat,
      new THREE.TorusGeometry(0.28 + b * 0.02, 0.032, 6, 16),
      0,
      0.05 + b * 0.065,
      0,
      Math.PI / 2,
      0,
      0,
      1.12,
      0.72,
      1.0,
    );
  }
  for (let v = 0; v < 3; v++) {
    const vMat = v === 1 || v === 2 ? hazardPlateMat : chromeMat;
    spineBatch.add(vMat, new THREE.BoxGeometry(0.165, 0.068, 0.145), 0, -0.02 + v * 0.1, 0.255);
  }
  for (const s of [-1, 1] as const) {
    spineBatch.add(chromeMat, new THREE.CylinderGeometry(0.026, 0.032, 0.22, 8), s * 0.255, 0.07, -0.03, 0, 0, s * 0.08);
    spineBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.036, 0.036, 0.08, 8), s * 0.255, 0.02, -0.03);
  }
  spineBatch.flushInto(spinePivot);

  // Upper Chest Pivot (y = +0.18 above spinePivot -> world y = 1.16)
  const chestPivot = new THREE.Group();
  chestPivot.position.set(0, 0.18, 0);
  spinePivot.add(chestPivot);

  const chestBatch = new HeroGeoBatch();
  // Relative offsets below subtract 1.16 from previous absolute coordinates
  chestBatch.add(armorMat, new THREE.CylinderGeometry(0.47, 0.36, 0.68, 14), 0, 0.16, 0, 0, 0, 0, 1.05, 1.0, 0.68);
  const chestShape = new THREE.Shape();
  chestShape.moveTo(-0.35, -0.175);
  chestShape.lineTo(0.35, -0.175);
  chestShape.lineTo(0.4, 0.055);
  chestShape.lineTo(0.28, 0.21);
  chestShape.lineTo(-0.28, 0.21);
  chestShape.lineTo(-0.4, 0.055);
  chestShape.closePath();
  const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.43,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  chestGeo.center();
  chestBatch.add(armorMat, chestGeo, 0, 0.27, -0.04);
  chestBatch.add(hazardPlateMat, new THREE.BoxGeometry(0.56, 0.115, 0.55), 0, 0.42, -0.05);
  chestBatch.add(trimBrassMat, new THREE.TorusGeometry(0.245, 0.052, 8, 20), 0, 0.51, -0.02, Math.PI / 2, 0, 0);
  for (let gr = -2; gr <= 2; gr++) {
    chestBatch.add(chromeMat, new THREE.CylinderGeometry(0.012, 0.012, 0.024, 6), gr * 0.072, 0.515, -0.255, Math.PI / 2, 0, 0);
  }

  for (const s of [-1, 1] as const) {
    chestBatch.add(chromeMat, new THREE.TorusGeometry(0.06, 0.017, 6, 14), s * 0.255, 0.54, -0.14, 0, Math.PI / 2, 0);
    chestBatch.add(trimBrassMat, new THREE.BoxGeometry(0.115, 0.048, 0.042), s * 0.235, 0.23, -0.305, 0, 0, s * 0.18);
    chestBatch.add(suitMat, new THREE.BoxGeometry(0.09, 0.022, 0.045), s * 0.235, 0.19, -0.308, 0, 0, s * 0.18);
    chestBatch.add(chromeMat, new THREE.BoxGeometry(0.15, 0.026, 0.042), s * 0.34, 0.44, -0.14, 0, 0, -s * 0.16);
  }

  // Chest reactor housing + protective crossbars + 8 bezel rivets & intake louvers
  chestBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.188, 0.208, 0.125, 20), 0, 0.2, -0.26, Math.PI / 2, 0, 0);
  chestBatch.add(chromeMat, new THREE.TorusGeometry(0.165, 0.018, 6, 20), 0, 0.2, -0.335);
  for (let r = 0; r < 8; r++) {
    const ra = (r / 8) * Math.PI * 2;
    chestBatch.add(
      chromeMat,
      new THREE.CylinderGeometry(0.014, 0.014, 0.028, 6),
      Math.cos(ra) * 0.185,
      0.2 + Math.sin(ra) * 0.185,
      -0.335,
      Math.PI / 2,
      0,
      0,
    );
  }
  for (const s of [-1, 1] as const) {
    chestBatch.add(trimBrassMat, new THREE.BoxGeometry(0.058, 0.082, 0.045), s * 0.175, 0.49, -0.185, 0.2, 0, -s * 0.2);
    for (let lv = 0; lv < 3; lv++) {
      chestBatch.add(suitMat, new THREE.BoxGeometry(0.08, 0.016, 0.032), s * 0.24, 0.3 + lv * 0.032, -0.275);
    }
  }
  for (const barAngle of [0, Math.PI / 2]) {
    chestBatch.add(chromeMat, new THREE.BoxGeometry(0.34, 0.026, 0.026), 0, 0.2, -0.365, 0, 0, barAngle + Math.PI / 4);
  }

  // Upper thoracic spinal vertebrae + twin brass dampers
  for (let v = 3; v < 7; v++) {
    chestBatch.add(chromeMat, new THREE.BoxGeometry(0.165, 0.068, 0.145), 0, -0.22 + v * 0.105, 0.255);
    if (v % 2 === 0) {
      chestBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.018, 0.018, 0.21, 6), 0, -0.22 + v * 0.105, 0.255, 0, 0, Math.PI / 2);
    }
  }
  for (const s of [-1, 1] as const) {
    chestBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.025, 0.03, 0.56, 8), s * 0.13, 0.12, 0.24);
    chestBatch.add(chromeMat, new THREE.CylinderGeometry(0.034, 0.034, 0.04, 8), s * 0.21, 0.45, 0.41, 0.22, 0, 0);
  }

  // Dual-pod Hydrogen Backpack + cooling fins + analog gauge + 4 braided conduits
  chestBatch.add(armorMat, new THREE.BoxGeometry(0.58, 0.56, 0.22), 0, 0.21, 0.325);
  chestBatch.add(hazardPlateMat, new THREE.BoxGeometry(0.61, 0.09, 0.245), 0, 0.3, 0.325);
  chestBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.068, 0.068, 0.055, 14), 0, 0.38, 0.455, Math.PI / 2, 0, 0);

  for (const s of [-1, 1] as const) {
    chestBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.108, 0.128, 0.42, 16), s * 0.21, 0.22, 0.435, 0.22, 0, 0);
    for (let f = 0; f < 3; f++) {
      chestBatch.add(
        armorMat,
        new THREE.TorusGeometry(0.122, 0.015, 6, 16),
        s * 0.21,
        0.11 + f * 0.105,
        0.46 - f * 0.023,
        Math.PI / 2 + 0.22,
        0,
        0,
      );
    }
    chestBatch.add(chromeMat, new THREE.CylinderGeometry(0.082, 0.12, 0.145, 14), s * 0.21, -0.005, 0.48, 0.22, 0, 0);

    const feedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.2, 0.41, 0.4),
      new THREE.Vector3(s * 0.35, 0.51, 0.28),
      new THREE.Vector3(s * 0.42, 0.4, 0.12),
    ]);
    chestBatch.add(chromeMat, new THREE.TubeGeometry(feedCurve, 10, 0.026, 6, false));

    const waistCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.19, 0.06, 0.38),
      new THREE.Vector3(s * 0.36, -0.06, 0.24),
      new THREE.Vector3(s * 0.35, -0.18, 0.08),
    ]);
    chestBatch.add(suitMat, new THREE.TubeGeometry(waistCurve, 10, 0.021, 6, false));
  }
  chestBatch.add(chromeMat, new THREE.CylinderGeometry(0.022, 0.028, 0.17, 8), 0.47, 0.61, 0.12);
  // Clavicle collar hydraulic struts linking gorget to shoulders
  for (const s of [-1, 1] as const) {
    chestBatch.add(chromeMat, new THREE.CylinderGeometry(0.018, 0.022, 0.24, 8), s * 0.34, 0.49, -0.09, 0.18, 0, s * 0.92);
    chestBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.028, 0.028, 0.07, 8), s * 0.25, 0.51, -0.1, 0.18, 0, s * 0.92);
  }
  chestBatch.flushInto(chestPivot);

  // Articulated Shoulder Pauldrons (lift dynamically during swim, flight, fencing & crane gestures)
  const makePauldron = (s: -1 | 1): THREE.Group => {
    const pPivot = new THREE.Group();
    pPivot.position.set(s * 0.48, 0.41, 0);
    const pBatch = new HeroGeoBatch();
    pBatch.add(armorMat, new THREE.BoxGeometry(0.34, 0.23, 0.46), s * 0.055, -0.01, 0, 0, 0, -s * 0.22);
    pBatch.add(hazardPlateMat, new THREE.BoxGeometry(0.38, 0.11, 0.43), s * 0.075, 0.095, 0, 0, 0, -s * 0.24);
    pBatch.add(trimBrassMat, new THREE.BoxGeometry(0.125, 0.155, 0.445), s * 0.165, -0.01, 0, 0, 0, -s * 0.24);
    pBatch.add(chromeMat, new THREE.CylinderGeometry(0.025, 0.025, 0.04, 6), s * 0.2, 0.04, -0.14, 0, 0, Math.PI / 2);
    pBatch.add(chromeMat, new THREE.CylinderGeometry(0.025, 0.025, 0.04, 6), s * 0.2, 0.04, 0.14, 0, 0, Math.PI / 2);
    pBatch.flushInto(pPivot);
    chestPivot.add(pPivot);
    return pPivot;
  };
  const leftPauldronPivot = makePauldron(-1);
  const rightPauldronPivot = makePauldron(1);

  const coreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.11, 18), coreMat);
  coreMesh.rotation.x = Math.PI / 2;
  coreMesh.position.set(0, 0.2, -0.265);
  chestPivot.add(coreMesh);

  const turbineRotor = new THREE.Group();
  turbineRotor.position.set(0, 0.2, -0.328);
  const rotorBatch = new HeroGeoBatch();
  rotorBatch.add(chromeMat, new THREE.CylinderGeometry(0.052, 0.058, 0.046, 12), 0, 0, 0.005, Math.PI / 2, 0, 0);
  rotorBatch.add(suitMat, new THREE.TorusGeometry(0.095, 0.012, 6, 18), 0, 0, 0.002);
  for (let v = 0; v < 12; v++) {
    const a = (v / 12) * Math.PI * 2;
    rotorBatch.add(armorMat, new THREE.BoxGeometry(0.022, 0.105, 0.024), Math.cos(a) * 0.086, Math.sin(a) * 0.086, 0, 0, 0, a + 0.22);
  }
  rotorBatch.flushInto(turbineRotor);
  chestPivot.add(turbineRotor);

  const reactorLens = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.018, 20), reactorLensMat);
  reactorLens.rotation.x = Math.PI / 2;
  reactorLens.position.set(0, 0.2, -0.348);
  reactorLens.userData.noShadow = true;
  chestPivot.add(reactorLens);

  const gaugeFace = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.052, 12), coreMat);
  gaugeFace.rotation.x = Math.PI / 2;
  gaugeFace.position.set(0, 0.38, 0.456);
  chestPivot.add(gaugeFace);

  const thrusterMat = new THREE.MeshBasicMaterial({
    color: 0x65a30d,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const thrusterGlow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.06), thrusterMat);
  thrusterGlow.position.set(0, -0.03, 0.475);
  thrusterGlow.userData.noShadow = true;
  chestPivot.add(thrusterGlow);

  // Articulated Gimballed Dual Hydrogen Backpack Thruster Nozzles (vector dynamically in flight & sprint)
  const makeNozzle = (s: -1 | 1): THREE.Group => {
    const nPivot = new THREE.Group();
    nPivot.position.set(s * 0.21, -0.03, 0.48);
    const nBell = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.115, 0.14, 14, 1, true), trimBrassMat);
    nBell.position.set(0, -0.05, 0);
    const nInner = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.082, 0.11, 10), suitMat);
    nInner.position.set(0, -0.04, 0);
    const nPlume = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.26, 12, 1, true), thrusterMat);
    nPlume.rotation.x = Math.PI;
    nPlume.position.set(0, -0.18, 0);
    nPlume.userData.noShadow = true;
    nPivot.add(nBell, nInner, nPlume);
    chestPivot.add(nPivot);
    return nPivot;
  };
  const leftNozzlePivot = makeNozzle(-1);
  const rightNozzlePivot = makeNozzle(1);

  const beaconLight = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), beaconMat);
  beaconLight.position.set(0.47, 0.71, 0.12);
  beaconLight.userData.noShadow = true;
  chestPivot.add(beaconLight);

  // ------------------------------------------------------------------
  // 3. Articulated Arms + Wrists + Multi-Knuckle Fingers & Thumbs
  // ------------------------------------------------------------------
  const buildArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.56, 0.34, 0);
    const upperBatch = new HeroGeoBatch();

    upperBatch.add(suitMat, new THREE.CylinderGeometry(0.112, 0.1, 0.28, 12), 0, -0.14, 0);
    upperBatch.add(armorMat, new THREE.BoxGeometry(0.225, 0.22, 0.245), side * 0.02, -0.14, 0);
    upperBatch.add(trimBrassMat, new THREE.BoxGeometry(0.08, 0.14, 0.255), side * 0.1, -0.14, 0);
    upperBatch.flushInto(shoulderPivot);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.29, 0);
    shoulderPivot.add(forearmPivot);
    const foreBatch = new HeroGeoBatch();

    foreBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.09, 0.09, 0.235, 12), 0, 0, 0, 0, 0, Math.PI / 2);
    foreBatch.add(chromeMat, new THREE.CylinderGeometry(0.042, 0.042, 0.26, 6), 0, 0, 0, 0, 0, Math.PI / 2);

    const wristPivot = new THREE.Group();
    wristPivot.position.set(side === 1 ? 0.02 : -0.01, -0.37, -0.04);
    forearmPivot.add(wristPivot);

    const fingersPivot = new THREE.Group();
    const indexPivot = new THREE.Group();
    const fingerTipPivot = new THREE.Group();
    const thumbPivot = new THREE.Group();

    if (side === 1) {
      // Right Arm: Heavy Pile-Driver Power Gauntlet + Ordnance Muzzle Barrel + Retractable Boarding Cutlass
      foreBatch.add(armorMat, new THREE.BoxGeometry(0.295, 0.35, 0.315), 0.02, -0.2, -0.04);
      foreBatch.add(hazardPlateMat, new THREE.BoxGeometry(0.325, 0.095, 0.305), 0.02, -0.33, -0.045);
      for (const cy of [-0.11, -0.2, -0.29]) {
        foreBatch.add(copperCoilMat, new THREE.TorusGeometry(0.165, 0.022, 6, 16), 0.02, cy, -0.04, Math.PI / 2, 0, 0);
      }
      foreBatch.add(chromeMat, new THREE.CylinderGeometry(0.032, 0.036, 0.34, 8), 0.135, -0.17, 0.09);
      foreBatch.add(chromeMat, new THREE.CylinderGeometry(0.024, 0.028, 0.3, 8), -0.11, -0.17, 0.09);
      // Twin-rail Ordnance Emitter Barrel mounted along outer gauntlet ridge
      foreBatch.add(chromeMat, new THREE.CylinderGeometry(0.032, 0.038, 0.32, 10), 0.145, -0.28, -0.11);
      foreBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.044, 0.044, 0.055, 10), 0.145, -0.43, -0.11);
      foreBatch.flushInto(forearmPivot);

      const coilStrip = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.255, 0.068), gauntletCoreMat);
      coilStrip.position.set(0.162, -0.2, -0.06);
      forearmPivot.add(coilStrip);

      // Palm chassis + twin shock prongs + sculpted knuckle guard & pressure pips on wristPivot
      const palmBatch = new HeroGeoBatch();
      palmBatch.add(suitMat, new THREE.BoxGeometry(0.22, 0.1, 0.18), 0, -0.03, 0);
      palmBatch.add(trimBrassMat, new THREE.BoxGeometry(0.225, 0.032, 0.054), 0, -0.072, -0.068);
      for (const kx of [-0.075, -0.025, 0.025, 0.075]) {
        palmBatch.add(chromeMat, new THREE.CylinderGeometry(0.016, 0.016, 0.032, 6), kx, -0.068, -0.095, Math.PI / 2, 0, 0);
      }
      for (const px of [-0.08, 0.09]) {
        palmBatch.add(chromeMat, new THREE.BoxGeometry(0.048, 0.12, 0.075), px, -0.05, -0.11);
      }
      palmBatch.flushInto(wristPivot);

      // Articulated Independent Right Index Finger (f = 0)
      indexPivot.position.set(-0.082, -0.075, -0.055);
      const idxProx = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.074, 0.054), armorMat);
      idxProx.position.set(0, -0.037, 0);
      const idxDist = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.064, 0.044), trimBrassMat);
      idxDist.position.set(0, -0.1, 0.006);
      indexPivot.add(idxProx, idxDist);
      wristPivot.add(indexPivot);

      // Articulated Middle, Ring & Pinky Proximal -> Distal Phalanges
      fingersPivot.position.set(0, -0.075, -0.055);
      const proxBatch = new HeroGeoBatch();
      for (let f = 1; f < 4; f++) {
        proxBatch.add(armorMat, new THREE.BoxGeometry(0.046, 0.072, 0.054), -0.082 + f * 0.055, -0.036, 0);
      }
      proxBatch.flushInto(fingersPivot);

      fingerTipPivot.position.set(0, -0.07, 0);
      const distBatch = new HeroGeoBatch();
      for (let f = 1; f < 4; f++) {
        distBatch.add(trimBrassMat, new THREE.BoxGeometry(0.04, 0.064, 0.044), -0.082 + f * 0.055, -0.032, 0.004);
      }
      distBatch.flushInto(fingerTipPivot);
      fingersPivot.add(fingerTipPivot);
      wristPivot.add(fingersPivot);

      // Articulated Opposable Thumb Pivot
      thumbPivot.position.set(-0.115, -0.03, -0.065);
      const thumbBatch = new HeroGeoBatch();
      thumbBatch.add(trimBrassMat, new THREE.BoxGeometry(0.052, 0.085, 0.055), 0, -0.042, -0.02);
      thumbBatch.flushInto(thumbPivot);
      wristPivot.add(thumbPivot);
    } else {
      // Left Arm: Cargo Sling Winch Drum + Wrist Holo-PDA + Articulated Multi-Knuckle Left Hand/Fingers
      foreBatch.add(armorMat, new THREE.BoxGeometry(0.23, 0.34, 0.25), -0.01, -0.2, -0.02);
      foreBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.094, 0.094, 0.165, 12), -0.13, -0.19, -0.06, 0, 0, Math.PI / 2);
      foreBatch.add(chromeMat, new THREE.TorusGeometry(0.092, 0.022, 6, 14), -0.13, -0.19, -0.06, 0, Math.PI / 2, 0);
      foreBatch.add(trimBrassMat, new THREE.BoxGeometry(0.062, 0.145, 0.165), 0.095, -0.21, -0.02);
      foreBatch.flushInto(forearmPivot);

      const wristScreen = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.115, 0.125), pdaScreenMat);
      wristScreen.position.set(0.125, -0.21, -0.02);
      forearmPivot.add(wristScreen);

      const palmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.16), suitMat);
      palmMesh.position.set(0, -0.025, 0.01);
      const lKnuckleBar = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.024, 0.045), trimBrassMat);
      lKnuckleBar.position.set(0, -0.064, -0.042);
      wristPivot.add(palmMesh, lKnuckleBar);

      indexPivot.position.set(0.064, -0.065, -0.045);
      const lIdxProx = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.052, 0.046), armorMat);
      lIdxProx.position.set(0, -0.026, 0);
      const lIdxDist = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.048, 0.038), trimBrassMat);
      lIdxDist.position.set(0, -0.068, 0.004);
      indexPivot.add(lIdxProx, lIdxDist);
      wristPivot.add(indexPivot);

      fingersPivot.position.set(0, -0.065, -0.045);
      const leftFingerBatch = new HeroGeoBatch();
      for (let f = 0; f < 3; f++) {
        leftFingerBatch.add(armorMat, new THREE.BoxGeometry(0.036, 0.052, 0.046), -0.062 + f * 0.042, -0.026, 0);
      }
      leftFingerBatch.flushInto(fingersPivot);

      fingerTipPivot.position.set(0, -0.052, 0);
      const leftTipBatch = new HeroGeoBatch();
      for (let f = 0; f < 3; f++) {
        leftTipBatch.add(trimBrassMat, new THREE.BoxGeometry(0.032, 0.046, 0.038), -0.062 + f * 0.042, -0.023, 0.004);
      }
      leftTipBatch.flushInto(fingerTipPivot);
      fingersPivot.add(fingerTipPivot);
      wristPivot.add(fingersPivot);

      thumbPivot.position.set(0.095, -0.025, -0.05);
      const lThumbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.075, 0.045), trimBrassMat);
      lThumbMesh.position.set(0, -0.038, -0.015);
      thumbPivot.add(lThumbMesh);
      wristPivot.add(thumbPivot);
    }

    return { shoulderPivot, forearmPivot, wristPivot, fingersPivot, indexPivot, fingerTipPivot, thumbPivot };
  };

  const leftArmRig = buildArm(-1);
  const rightArmRig = buildArm(1);
  const leftArm = leftArmRig.shoulderPivot;
  const rightArm = rightArmRig.shoulderPivot;
  const leftForearmPivot = leftArmRig.forearmPivot;
  const rightForearmPivot = rightArmRig.forearmPivot;
  const leftWristPivot = leftArmRig.wristPivot;
  const rightWristPivot = rightArmRig.wristPivot;
  const leftFingersPivot = leftArmRig.fingersPivot;
  const leftIndexPivot = leftArmRig.indexPivot;
  const leftFingerTipPivot = leftArmRig.fingerTipPivot;
  const leftThumbPivot = leftArmRig.thumbPivot;
  const rightFingersPivot = rightArmRig.fingersPivot;
  const rightIndexPivot = rightArmRig.indexPivot;
  const rightFingerTipPivot = rightArmRig.fingerTipPivot;
  const rightThumbPivot = rightArmRig.thumbPivot;
  chestPivot.add(leftArm, rightArm);

  // Retractable Electro-Steel Boarding Cutlass (extends for fencing combos & parry guard)
  const bladeEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: 0xea580c,
    emissiveIntensity: 0.78,
    metalness: 0.45,
    roughness: 0.25,
  });
  const bladePivot = new THREE.Group();
  bladePivot.position.set(0.11, -0.36, -0.14);
  bladePivot.rotation.x = -Math.PI * 0.45;
  bladePivot.scale.set(1, 0.08, 1);
  const bladeBatch = new HeroGeoBatch();
  bladeBatch.add(trimBrassMat, new THREE.BoxGeometry(0.095, 0.032, 0.22), 0, 0.02, 0); // brass D-guard hilt
  bladeBatch.add(chromeMat, new THREE.BoxGeometry(0.026, 0.92, 0.078), 0, 0.5, -0.01); // brushed steel fuller spine
  bladeBatch.flushInto(bladePivot, false);
  const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.2, 4), chromeMat);
  bladeTip.rotation.y = Math.PI / 4;
  bladeTip.position.set(0, 1.05, -0.01);
  const bladeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.96, 0.024), bladeEdgeMat);
  bladeEdge.position.set(0, 0.52, -0.052);
  bladePivot.add(bladeTip, bladeEdge);
  rightForearmPivot.add(bladePivot);

  // Ordnance Muzzle Flash star attached to right gauntlet emitter barrel
  const muzzleFlashMat = new THREE.MeshBasicMaterial({
    color: 0xffae42,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const muzzleFlashMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), muzzleFlashMat);
  muzzleFlashMesh.position.set(0.145, -0.49, -0.11);
  muzzleFlashMesh.scale.set(0.85, 1.65, 0.85);
  muzzleFlashMesh.visible = false;
  muzzleFlashMesh.userData.noShadow = true;
  rightForearmPivot.add(muzzleFlashMesh);

  // ------------------------------------------------------------------
  // 4. Articulated Head Pivot (Neck y = +0.56 on chestPivot -> world y = 1.72):
  //    Open-Front Armored Helmet + Visible Articulated FaceRig + Clear Ballistic Visor
  // ------------------------------------------------------------------
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.56, 0);
  chestPivot.add(headPivot);
  const headBatch = new HeroGeoBatch();

  headBatch.add(suitMat, new THREE.CylinderGeometry(0.135, 0.155, 0.12, 12), 0, 0.04, 0);

  // Open-front protective armor helmet shell (thetaStart leaves front face [-0.72..+0.72 rad] open!)
  const helmProfile = [
    new THREE.Vector2(0.215, -0.18),
    new THREE.Vector2(0.268, -0.11),
    new THREE.Vector2(0.26, 0.05),
    new THREE.Vector2(0.236, 0.17),
    new THREE.Vector2(0.14, 0.25),
    new THREE.Vector2(0.0, 0.27),
  ];
  const openShellGeo = new THREE.LatheGeometry(helmProfile, 22, -0.62 * Math.PI, 1.24 * Math.PI);
  headBatch.add(armorMat, openShellGeo, 0, 0.18, 0);

  // Crown dome plate + crest ridge + side cheek guards (framing visible face cleanly)
  headBatch.add(armorMat, new THREE.SphereGeometry(0.232, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), 0, 0.22, 0);
  headBatch.add(hazardPlateMat, new THREE.BoxGeometry(0.08, 0.138, 0.395), 0, 0.415, 0.02);

  const browShape = new THREE.Shape();
  browShape.moveTo(-0.195, -0.034);
  browShape.lineTo(0.195, -0.034);
  browShape.lineTo(0.16, 0.044);
  browShape.lineTo(-0.16, 0.044);
  browShape.closePath();
  const browGeo = new THREE.ExtrudeGeometry(browShape, {
    depth: 0.145,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  browGeo.center();
  headBatch.add(hazardPlateMat, browGeo, 0, 0.305, -0.18, 0.24, 0, 0);

  headBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.054, 0.062, 0.115, 10), 0, 0.355, -0.23, Math.PI / 2, 0, 0);
  // Lower chin collar & cheek respirators moved slightly wider/lower so lips & chin remain visible
  headBatch.add(trimBrassMat, new THREE.BoxGeometry(0.32, 0.075, 0.16), 0, 0.018, -0.16);
  for (const rx of [-0.14, -0.05, 0.05, 0.14]) {
    headBatch.add(chromeMat, new THREE.CylinderGeometry(0.013, 0.013, 0.025, 6), rx, 0.31, -0.265, 1.3, 0, 0);
  }
  for (const s of [-1, 1] as const) {
    headBatch.add(trimBrassMat, new THREE.CylinderGeometry(0.084, 0.084, 0.098, 12), s * 0.268, 0.16, 0, 0, 0, Math.PI / 2);
    headBatch.add(armorMat, new THREE.BoxGeometry(0.075, 0.16, 0.15), s * 0.195, 0.14, -0.13);
    headBatch.add(chromeMat, new THREE.CylinderGeometry(0.048, 0.054, 0.1, 10), s * 0.168, 0.045, -0.22, Math.PI / 2, 0, 0);
    headBatch.add(suitMat, new THREE.TorusGeometry(0.042, 0.01, 6, 12), s * 0.168, 0.045, -0.27);
  }
  headBatch.add(chromeMat, new THREE.CylinderGeometry(0.012, 0.018, 0.45, 6), -0.278, 0.39, 0.04);
  headBatch.flushInto(headPivot);

  // Sculpted Human Face + Windswept Forehead Hair Locks inside helmet opening
  const faceRig = buildHumanFaceRig(headPivot, textures, {
    skinTint: 0xecc4ad,
    hairColor: 0x1b1410,
    lipColor: 0x7d423c,
    scale: 1.05,
    centerY: 0.17,
    emissiveSkin: 0x1a0c08,
    withEars: false,
  });
  const artemHairMat = new THREE.MeshStandardMaterial({ color: 0x1b1410, roughness: 0.88, metalness: 0.04 });
  const artemHairBatch = new HeroGeoBatch();
  artemHairBatch.add(artemHairMat, new THREE.BoxGeometry(0.18, 0.034, 0.05), 0, 0.275, -0.105, 0.14, 0, -0.08);
  artemHairBatch.add(artemHairMat, new THREE.BoxGeometry(0.075, 0.028, 0.04), -0.06, 0.258, -0.125, 0.22, 0, 0.34);
  artemHairBatch.add(artemHairMat, new THREE.BoxGeometry(0.024, 0.08, 0.038), -0.118, 0.19, -0.065, 0.08, 0, 0.06);
  artemHairBatch.add(artemHairMat, new THREE.BoxGeometry(0.024, 0.08, 0.038), 0.118, 0.19, -0.065, 0.08, 0, -0.06);
  artemHairBatch.flushInto(headPivot, false);

  // Soft short inner-helmet HUD fill light with natural chiaroscuro facial depth
  const cheekHudLight = new THREE.PointLight(0xffdfb8, 0.26, 0.85, 1.6);
  cheekHudLight.position.set(0, 0.16, -0.26);
  cheekHudLight.castShadow = false;
  headPivot.add(cheekHudLight);

  const lampLens = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 10), innerOpticMat);
  lampLens.rotation.x = Math.PI / 2;
  lampLens.position.set(0, 0.355, -0.288);
  lampLens.userData.noShadow = true;
  headPivot.add(lampLens);

  const helmetSpotLight = new THREE.SpotLight(0xffe0b2, 1.85, 18, Math.PI * 0.2, 0.55, 1.6);
  helmetSpotLight.position.set(0, 0.355, -0.36);
  helmetSpotLight.castShadow = false;
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, -0.82, -9.5);
  headPivot.add(spotTarget);
  helmetSpotLight.target = spotTarget;
  headPivot.add(helmetSpotLight);

  const beamGeo = new THREE.ConeGeometry(1.05, 6.2, 18, 1, true);
  beamGeo.translate(0, -3.1, 0);
  beamGeo.rotateX(Math.PI / 2 + 0.12);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffdfaa,
    transparent: true,
    opacity: 0.026,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const helmetBeam = new THREE.Mesh(beamGeo, beamMat);
  helmetBeam.position.set(0, 0.355, -0.35);
  helmetBeam.userData.noShadow = true;
  headPivot.add(helmetBeam);

  // Clear ballistic outer canopy shield protecting face without hiding facial animation
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.244, 0.252, 0.165, 22, 1, true, Math.PI * 0.72, Math.PI * 0.56),
    visorMat,
  );
  visor.position.set(0, 0.175, -0.02);
  visor.userData.noShadow = true;
  headPivot.add(visor);

  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && !mesh.userData.noShadow) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });

  const shadowDisc = createContactShadow(textures.shadowDisc, 1.0);
  shadowDisc.userData.noShadow = true;
  group.add(shadowDisc);

  return {
    group,
    bodyPivot,
    pelvisPivot,
    spinePivot,
    chestPivot,
    leftPauldronPivot,
    rightPauldronPivot,
    leftLeg,
    rightLeg,
    leftShinPivot,
    rightShinPivot,
    leftFootPivot,
    rightFootPivot,
    leftArm,
    rightArm,
    leftForearmPivot,
    rightForearmPivot,
    leftWristPivot,
    rightWristPivot,
    leftFingersPivot,
    leftIndexPivot,
    leftFingerTipPivot,
    leftThumbPivot,
    rightFingersPivot,
    rightIndexPivot,
    rightFingerTipPivot,
    rightThumbPivot,
    bladePivot,
    bladeEdgeMat,
    muzzleFlashMesh,
    headPivot,
    faceRig,
    turbineRotor,
    coreMesh,
    thrusterGlow,
    leftNozzlePivot,
    rightNozzlePivot,
    helmetBeam,
    beaconLight,
    shadowDisc,
    gauntletCoreMat,
    helmetSpotLight,
  };
}

/**
 * Field Companion Assist Drone ("Yaga-Welder Mk-II"):
 * 32-part industrial gimbal welder drone with articulated scanning optic eye,
 * armored shutter eyelid, twin rotating ducted fans, and articulated twin welding pincer fingers.
 */
export function createAssistDrone(textures: ProceduralTexturePack): AssistDroneRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const chassisMat = new THREE.MeshPhysicalMaterial({
    map: textures.heroArmorAlbedo,
    color: 0xffffff,
    metalness: 0.62,
    roughness: 0.68,
    normalMap: textures.armorNormal,
    roughnessMap: textures.armorRoughness,
    clearcoat: 0.05,
    envMapIntensity: 0.36,
  });
  const collarMat = new THREE.MeshPhysicalMaterial({
    map: textures.heroHazardAlbedo,
    color: 0xffffff,
    metalness: 0.18,
    roughness: 0.74,
    clearcoat: 0.06,
    envMapIntensity: 0.34,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9c6e29,
    metalness: 0.74,
    roughness: 0.54,
    envMapIntensity: 0.38,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x65a30d,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.62,
    roughness: 0.28,
    envMapIntensity: 0.25,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x7c8794,
    metalness: 0.72,
    roughness: 0.48,
    envMapIntensity: 0.4,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x161a22,
    metalness: 0.06,
    roughness: 0.88,
  });

  const bodyBatch = new HeroGeoBatch();
  bodyBatch.add(chassisMat, new THREE.CylinderGeometry(0.25, 0.19, 0.24, 14), 0, 0, 0);
  bodyBatch.add(chassisMat, new THREE.BoxGeometry(0.28, 0.14, 0.34), 0, -0.04, -0.04);
  bodyBatch.add(collarMat, new THREE.TorusGeometry(0.245, 0.036, 8, 18), 0, 0.055, 0, Math.PI / 2, 0, 0);
  bodyBatch.add(brassMat, new THREE.TorusGeometry(0.26, 0.018, 6, 16, Math.PI), 0, 0.12, 0, 0, Math.PI / 2, 0);
  bodyBatch.add(bladeMat, new THREE.CylinderGeometry(0.012, 0.016, 0.22, 6), 0.12, 0.21, 0.12);

  for (const s of [-1, 1] as const) {
    bodyBatch.add(brassMat, new THREE.CylinderGeometry(0.055, 0.058, 0.19, 10), s * 0.11, 0.02, 0.21, 0.2, 0, 0);
    bodyBatch.add(bladeMat, new THREE.CylinderGeometry(0.024, 0.024, 0.05, 8), s * 0.11, 0.12, 0.19, 0.2, 0, 0);
    bodyBatch.add(chassisMat, new THREE.BoxGeometry(0.24, 0.038, 0.055), s * 0.21, 0.1, 0);
    bodyBatch.add(collarMat, new THREE.TorusGeometry(0.185, 0.024, 6, 16), s * 0.36, 0.135, 0, Math.PI / 2, 0, 0);
    bodyBatch.add(bladeMat, new THREE.CylinderGeometry(0.038, 0.044, 0.08, 10), s * 0.36, 0.11, 0);
  }

  bodyBatch.add(brassMat, new THREE.TorusGeometry(0.095, 0.018, 6, 14), 0, -0.02, -0.21);
  bodyBatch.add(bladeMat, new THREE.CylinderGeometry(0.026, 0.018, 0.26, 8), 0, -0.18, -0.08, 0.42, 0, 0);
  bodyBatch.add(brassMat, new THREE.CylinderGeometry(0.018, 0.012, 0.08, 8), 0, -0.28, -0.14, 0.42, 0, 0);
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.1, -0.04, 0.19),
    new THREE.Vector3(0.14, -0.16, 0.06),
    new THREE.Vector3(0.02, -0.19, -0.06),
  ]);
  bodyBatch.add(rubberMat, new THREE.TubeGeometry(hoseCurve, 8, 0.014, 6, false));
  bodyBatch.flushInto(body);

  // Articulated scanning camera eyeball + shutter eyelid
  const eyePivot = new THREE.Group();
  eyePivot.position.set(0, -0.02, -0.205);
  const eyeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), eyeMat);
  const pupilRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 12), rubberMat);
  pupilRing.position.set(0, 0, -0.075);
  eyePivot.add(eyeMesh, pupilRing);
  body.add(eyePivot);

  const eyelidPivot = new THREE.Group();
  eyelidPivot.position.set(0, -0.02, -0.205);
  const lidMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
    chassisMat,
  );
  lidMesh.rotation.x = -0.35;
  eyelidPivot.add(lidMesh);
  body.add(eyelidPivot);

  // Articulated twin manipulator pincer fingers at welding arm tip
  const pincerLeftPivot = new THREE.Group();
  pincerLeftPivot.position.set(-0.045, -0.29, -0.15);
  pincerLeftPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.068, 0.028), brassMat));
  body.add(pincerLeftPivot);

  const pincerRightPivot = new THREE.Group();
  pincerRightPivot.position.set(0.045, -0.29, -0.15);
  pincerRightPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.068, 0.028), brassMat));
  body.add(pincerRightPivot);

  const makeRotor = (sx: number): THREE.Group => {
    const r = new THREE.Group();
    r.position.set(sx * 0.36, 0.14, 0);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.014, 0.042), bladeMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.3), bladeMat);
    r.add(blade1, blade2);
    body.add(r);
    return r;
  };

  const rotorLeft = makeRotor(-1);
  const rotorRight = makeRotor(1);

  group.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  return { group, body, rotorLeft, rotorRight, eyePivot, eyelidPivot, eyeMesh, pincerLeftPivot, pincerRightPivot };
}

/**
 * Multi-part composite freighter "Polina L." — the crew's rusty floating fortress
 * with deck railings, twin lifeboats, rotating radar scanner mast, and matte weathered steel PBR.
 */
export function createPolinaShip(textures: ProceduralTexturePack): THREE.Group {
  const ship = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    map: textures.rustMetalAlbedo,
    roughnessMap: textures.rustMetalRoughness,
    normalMap: textures.rustNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.76,
    metalness: 0.58,
    color: 0xffffff,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    map: textures.deckAlbedo,
    roughnessMap: textures.deckRoughness,
    normalMap: textures.deckNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.68,
    metalness: 0.38,
    color: 0xffffff,
  });
  const rustTrimMat = new THREE.MeshStandardMaterial({
    color: 0x8d3d22,
    roughness: 0.85,
    metalness: 0.35,
  });
  const brassRailMat = new THREE.MeshStandardMaterial({
    color: 0x627080,
    roughness: 0.58,
    metalness: 0.72,
  });
  const cabinLightMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.82,
    roughness: 0.25,
  });

  const shipBatch = new HeroGeoBatch();

  // 1. Main steel hull (tapered ExtrudeGeometry)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-14, -4.2);
  hullShape.lineTo(10, -4.2);
  hullShape.lineTo(16, 0);
  hullShape.lineTo(10, 4.2);
  hullShape.lineTo(-14, 4.2);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 5.5,
    bevelEnabled: true,
    bevelThickness: 0.45,
    bevelSize: 0.35,
    bevelSegments: 2,
  });
  hullGeo.rotateX(-Math.PI / 2);
  shipBatch.add(hullMat, hullGeo, 0, 0, 0);

  // 2. Reddish anti-fouling lower belt & bow hawsepipes
  shipBatch.add(rustTrimMat, new THREE.BoxGeometry(26, 1.4, 8.8), -1.5, 0.9, 0);
  for (const s of [-1, 1] as const) {
    shipBatch.add(brassRailMat, new THREE.TorusGeometry(0.42, 0.1, 6, 12), 12.2, 4.4, s * 2.1, 0, Math.PI * 0.3, 0);
  }

  // 3. Main freight deck + hatch covers + perimeter deck railings
  shipBatch.add(deckMat, new THREE.BoxGeometry(24, 0.4, 8.1), -1.5, 5.7, 0);
  for (let i = 0; i < 2; i++) {
    shipBatch.add(rustTrimMat, new THREE.BoxGeometry(5.2, 1.1, 5.0), -1.5 + i * 6.5, 6.3, 0);
    shipBatch.add(brassRailMat, new THREE.BoxGeometry(4.8, 0.24, 4.6), -1.5 + i * 6.5, 6.95, 0);
  }
  for (const sz of [-3.95, 3.95]) {
    shipBatch.add(brassRailMat, new THREE.BoxGeometry(22.5, 0.08, 0.08), -1.2, 6.65, sz);
    for (let rx = -11.5; rx <= 9.5; rx += 3.5) {
      shipBatch.add(brassRailMat, new THREE.BoxGeometry(0.08, 0.85, 0.08), rx, 6.25, sz);
    }
  }

  // 4. Aft bridge superstructure + bridge wings + twin lifeboats on davits
  shipBatch.add(hullMat, new THREE.BoxGeometry(6.5, 4.8, 6.8), -9.5, 8.1, 0);
  shipBatch.add(hullMat, new THREE.BoxGeometry(4.6, 2.2, 7.6), -9.2, 11.4, 0);
  shipBatch.add(rustTrimMat, new THREE.CylinderGeometry(0.95, 1.25, 4.2, 14), -11.2, 12.2, 0);
  shipBatch.add(brassRailMat, new THREE.CylinderGeometry(1.02, 1.02, 0.38, 14), -11.2, 14.2, 0);
  for (const sz of [-4.1, 4.1]) {
    shipBatch.add(rustTrimMat, new THREE.CapsuleGeometry(0.48, 2.2, 4, 8), -9.5, 8.6, sz, 0, 0, Math.PI / 2);
  }

  // 5. Forward mast
  shipBatch.add(hullMat, new THREE.CylinderGeometry(0.22, 0.35, 9.5, 10), 8.5, 10.4, 0);
  shipBatch.add(brassRailMat, new THREE.BoxGeometry(0.18, 0.18, 3.2), 8.5, 13.6, 0);

  shipBatch.flushInto(ship, false);

  const windows = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.85, 6.2), cabinLightMat);
  windows.position.set(-6.8, 11.4, 0);
  ship.add(windows);

  // Rotating Radar Scanner Mast on bridge roof
  const radarMast = new THREE.Group();
  radarMast.position.set(-9.2, 12.9, 0);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 2.6), brassRailMat);
  const radarPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.7, 8), hullMat);
  radarPedestal.position.y = -0.25;
  radarMast.add(radarBar, radarPedestal);
  ship.add(radarMast);
  ship.userData.radarMast = radarMast;

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
    }),
  );
  beacon.position.set(8.5, 15.2, 0);
  ship.add(beacon);

  ship.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  return ship;
}

/**
 * Distance-scaled 3-tier THREE.LOD wrapper for drifting Hydrogen Airships.
 */
export function createAirshipLOD(textures: ProceduralTexturePack): THREE.LOD {
  const lod = new THREE.LOD();
  lod.addLevel(createHydrogenAirship(textures), 0);

  const mid = new THREE.Group();
  const midEnv = new THREE.Mesh(
    new THREE.BoxGeometry(16, 5.4, 5.4),
    new THREE.MeshStandardMaterial({ color: 0x454d59, roughness: 0.78 }),
  );
  const midGondola = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.2, 1.4),
    new THREE.MeshStandardMaterial({ color: 0xd4a448, metalness: 0.85 }),
  );
  midGondola.position.y = -3.1;
  mid.add(midEnv, midGondola);
  lod.addLevel(mid, 45);

  const far = new THREE.Mesh(
    new THREE.BoxGeometry(15, 5.2, 4.5),
    new THREE.MeshBasicMaterial({ color: 0x3b4450 }),
  );
  lod.addLevel(far, 88);
  return lod;
}

/**
 * Distance-scaled 3-tier THREE.LOD wrapper for Polina L.
 */
export function createPolinaShipLOD(textures: ProceduralTexturePack): THREE.LOD {
  const lod = new THREE.LOD();
  const hi = createPolinaShip(textures);
  lod.addLevel(hi, 0);

  const midGroup = new THREE.Group();
  const midHullMat = new THREE.MeshStandardMaterial({ color: 0x525c68, roughness: 0.78, metalness: 0.55 });
  const midTrimMat = new THREE.MeshStandardMaterial({ color: 0x8d3d22, roughness: 0.85, metalness: 0.35 });
  const midBody = new THREE.Mesh(new THREE.BoxGeometry(28, 5.5, 8.2), midHullMat);
  midBody.position.set(0, 2.75, 0);
  const midBridge = new THREE.Mesh(new THREE.BoxGeometry(6.5, 6.2, 7.0), midHullMat);
  midBridge.position.set(-9.5, 8.2, 0);
  const midFunnel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.0, 2.2), midTrimMat);
  midFunnel.position.set(-11.2, 12.0, 0);
  midGroup.add(midBody, midBridge, midFunnel);
  lod.addLevel(midGroup, 45);

  const farBody = new THREE.Mesh(
    new THREE.BoxGeometry(27, 6.5, 8.0),
    new THREE.MeshBasicMaterial({ color: 0x454f5b }),
  );
  farBody.position.set(-1, 3.25, 0);
  lod.addLevel(farBody, 88);
  lod.userData.radarMast = hi.userData.radarMast;

  return lod;
}

/**
 * Interactive Gantry Crane with batched lattice bracing, animated 40-ton steel girder,
 * matte-industrial hook, and ground impact reticle for "Crane Moment".
 */
export function createGantryCrane(textures: ProceduralTexturePack): GantryCraneRig {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshPhysicalMaterial({
    map: textures.hazardAlbedo,
    normalMap: textures.rustNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: textures.armorRoughness,
    roughness: 0.6,
    metalness: 0.68,
    clearcoat: 0.1,
    envMapIntensity: 0.4,
    color: 0xffffff,
  });
  const darkIronMat = new THREE.MeshPhysicalMaterial({
    color: 0x222832,
    normalMap: textures.armorNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughnessMap: textures.armorRoughness,
    roughness: 0.65,
    metalness: 0.78,
    clearcoat: 0.08,
    envMapIntensity: 0.38,
  });
  const hookBeaconMat = new THREE.MeshPhysicalMaterial({
    color: 0xd99b26,
    emissive: 0xb45309,
    emissiveIntensity: 0.75,
    roughness: 0.38,
    metalness: 0.72,
    clearcoat: 0.15,
    envMapIntensity: 0.4,
  });

  // Static frame merged into 2 batched meshes + matrixAutoUpdate = false
  const frameBatch = new HeroGeoBatch();
  const legOffsets = [
    [-6, -4],
    [6, -4],
    [-6, 4],
    [6, 4],
  ];
  for (const [lx, lz] of legOffsets) {
    frameBatch.add(darkIronMat, new THREE.BoxGeometry(0.75, 12, 0.75), lx, 6, lz);
    frameBatch.add(darkIronMat, new THREE.BoxGeometry(1.4, 0.45, 1.4), lx, 0.22, lz);
  }
  for (const sx of [-6, 6]) {
    frameBatch.add(darkIronMat, new THREE.BoxGeometry(0.32, 0.32, 8.2), sx, 9.6, 0);
    frameBatch.add(darkIronMat, new THREE.BoxGeometry(0.28, 3.6, 0.28), sx, 10.6, -2.1, 0.55, 0, 0);
    frameBatch.add(darkIronMat, new THREE.BoxGeometry(0.28, 3.6, 0.28), sx, 10.6, 2.1, -0.55, 0, 0);
  }
  frameBatch.add(steelMat, new THREE.BoxGeometry(14.5, 1.1, 9.2), 0, 12.2, 0);
  frameBatch.flushInto(group, false);
  for (const child of group.children) {
    child.castShadow = true;
    child.receiveShadow = true;
    child.updateMatrix();
    child.matrixAutoUpdate = false;
  }

  const trolley = new THREE.Group();
  trolley.position.set(0, 11.4, 0);
  group.add(trolley);

  const trolleyBox = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 2.2), darkIronMat);
  trolley.add(trolleyBox);
  for (const px of [-2.2, 2.2]) {
    const sheave = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.45, 10), hookBeaconMat);
    sheave.rotation.x = Math.PI / 2;
    sheave.position.set(px, -0.35, 0);
    trolley.add(sheave);
  }

  const beamGroup = new THREE.Group();
  beamGroup.position.set(0, 6.5, 0);
  group.add(beamGroup);

  const beam = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.15, 1.45), steelMat);
  beam.castShadow = true;
  beamGroup.add(beam);

  const hookGroup = new THREE.Group();
  hookGroup.position.set(0, -0.95, 0);
  beamGroup.add(hookGroup);

  const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.68, 0.78), hookBeaconMat);
  hookGroup.add(hookBlock);

  const hookJ = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.13, 8, 16, Math.PI * 1.35), hookBeaconMat);
  hookJ.position.y = -0.62;
  hookJ.rotation.z = Math.PI * 0.8;
  hookGroup.add(hookJ);

  const retGeo = new THREE.RingGeometry(2.3, 2.8, 28);
  retGeo.rotateX(-Math.PI / 2);
  const retMat = new THREE.MeshBasicMaterial({
    color: 0xf2cb77,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dropReticle = new THREE.Mesh(retGeo, retMat);
  dropReticle.position.set(0, 0.04, 0);
  group.add(dropReticle);

  const cableGeo = new THREE.CylinderGeometry(0.06, 0.06, 5.0, 6);
  const cables: THREE.Mesh[] = [];
  for (const cx of [-2.2, 2.2]) {
    const cable = new THREE.Mesh(cableGeo, darkIronMat);
    cable.position.set(cx, 9.0, 0);
    group.add(cable);
    cables.push(cable);
  }

  return {
    group,
    trolley,
    beamGroup,
    hookGroup,
    dropReticle,
    cables,
    dropProgress: 0,
  };
}

/**
 * 10-Pass Hyper-Detailed Composite Enemy NPCs (3 Distinct Articulated Archetypes + 2-Tier THREE.LOD):
 * - 'enforcer': Guild Heavy Maul Loader with pelvis/spine articulation, 2-bone legs, hunched cuirass,
 *   scanning optic eyePivot + eyelid shutter, articulated jaw mandible, clawed left fingers & Pile-Maul.
 * - 'skimmer': Atlas Interceptor Drone with swept armored cowling, canted ducted-fan pods,
 *   spinning coaxial rotors, gimbaled scanning eyePivot + shutter, and stabilizer fin wing.
 * - 'warden': Duty-Bot Riot Warden with articulated stabilizer legs, fluted spire torso, halo rotor,
 *   scanning visor eye + vox mandible jaw, Aegis Tower Shield & articulated arc-baton claw arm.
 * All surfaces calibrated to matte-weathered industrial PBR (zero lightbulb glare!).
 */
export function createEnemyModel(
  id: number,
  archetype: 'enforcer' | 'skimmer' | 'warden',
  textures: ProceduralTexturePack,
  maxHp: number,
): EnemyRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const lod = new THREE.LOD();
  lod.addLevel(bodyGroup, 0);
  group.add(lod);

  const mats: THREE.MeshStandardMaterial[] = [];
  let spinePivot: THREE.Object3D | undefined;
  let leftLeg: THREE.Object3D | undefined;
  let rightLeg: THREE.Object3D | undefined;
  let leftShinPivot: THREE.Object3D | undefined;
  let rightShinPivot: THREE.Object3D | undefined;
  let leftArm: THREE.Object3D | undefined;
  let leftFingersPivot: THREE.Object3D | undefined;
  let rightFingersPivot: THREE.Object3D | undefined;
  let eyePivot: THREE.Object3D | undefined;
  let eyelidPivot: THREE.Object3D | undefined;
  let jawPivot: THREE.Object3D | undefined;
  let weaponPivot: THREE.Object3D | undefined;
  let weaponForearmPivot: THREE.Object3D | undefined;
  let aileronLeft: THREE.Object3D | undefined;
  let aileronRight: THREE.Object3D | undefined;
  let rotorGroup: THREE.Object3D | undefined;
  let shieldMesh: THREE.Object3D | undefined;

  if (archetype === 'enforcer') {
    const armor = new THREE.MeshPhysicalMaterial({
      color: 0x9b312a,
      metalness: 0.56,
      roughness: 0.68,
      normalMap: textures.armorNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: textures.armorRoughness,
      clearcoat: 0.05,
      envMapIntensity: 0.36,
    });
    const dark = new THREE.MeshPhysicalMaterial({
      color: 0x1a1e26,
      metalness: 0.42,
      roughness: 0.8,
      normalMap: textures.heroCarbonNormal,
      envMapIntensity: 0.3,
    });
    const steel = new THREE.MeshPhysicalMaterial({
      color: 0x6e7886,
      metalness: 0.72,
      roughness: 0.54,
      envMapIntensity: 0.38,
    });
    const hazard = new THREE.MeshPhysicalMaterial({
      map: textures.hazardAlbedo,
      color: 0xffffff,
      metalness: 0.22,
      roughness: 0.74,
      envMapIntensity: 0.34,
    });
    const eye = new THREE.MeshStandardMaterial({
      color: 0xff5a3c,
      emissive: 0xe63b1e,
      emissiveIntensity: 0.74,
      roughness: 0.28,
    });
    mats.push(armor, dark, steel, hazard, eye);

    // 2-Bone Articulated Heavy Loader Legs (grounded at y = 0)
    const buildEnfLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.24, 0.84, 0);
      const tBatch = new HeroGeoBatch();
      tBatch.add(dark, new THREE.CylinderGeometry(0.12, 0.11, 0.34, 10), 0, -0.17, 0);
      tBatch.add(armor, new THREE.BoxGeometry(0.26, 0.26, 0.28), side * 0.01, -0.17, -0.02);
      tBatch.flushInto(hip);

      const shin = new THREE.Group();
      shin.position.set(0, -0.34, 0);
      hip.add(shin);
      const sBatch = new HeroGeoBatch();
      sBatch.add(steel, new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10), 0, 0, -0.02, 0, 0, Math.PI / 2);
      sBatch.add(armor, new THREE.BoxGeometry(0.24, 0.34, 0.26), 0, -0.2, 0);
      sBatch.add(steel, new THREE.CylinderGeometry(0.032, 0.038, 0.3, 8), 0, -0.22, 0.15, 0.1, 0, 0);
      sBatch.add(dark, new THREE.BoxGeometry(0.28, 0.11, 0.4), 0, -0.445, -0.04);
      sBatch.add(steel, new THREE.BoxGeometry(0.2, 0.085, 0.14), 0, -0.445, -0.2);
      sBatch.flushInto(shin);
      return { hip, shin };
    };
    const legL = buildEnfLeg(-1);
    const legR = buildEnfLeg(1);
    leftLeg = legL.hip;
    rightLeg = legR.hip;
    leftShinPivot = legL.shin;
    rightShinPivot = legR.shin;
    bodyGroup.add(leftLeg, rightLeg);

    // Pelvis plate
    const pelvBatch = new HeroGeoBatch();
    pelvBatch.add(dark, new THREE.BoxGeometry(0.74, 0.22, 0.44), 0, 0.88, 0);
    pelvBatch.add(hazard, new THREE.BoxGeometry(0.28, 0.14, 0.08), 0, 0.88, -0.24);
    pelvBatch.flushInto(bodyGroup);

    // Spine Pivot (upper torso lean & swing counter-rotation)
    const spPivot = new THREE.Group();
    spPivot.position.set(0, 0.96, 0);
    bodyGroup.add(spPivot);
    spinePivot = spPivot;

    const chestBatch = new HeroGeoBatch();
    const chestShape = new THREE.Shape();
    chestShape.moveTo(-0.44, -0.22);
    chestShape.lineTo(0.44, -0.22);
    chestShape.lineTo(0.52, 0.14);
    chestShape.lineTo(0.32, 0.34);
    chestShape.lineTo(-0.32, 0.34);
    chestShape.lineTo(-0.52, 0.14);
    chestShape.closePath();
    const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
      depth: 0.54,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 2,
    });
    chestGeo.center();
    chestBatch.add(armor, chestGeo, 0, 0.34, -0.04);
    chestBatch.add(hazard, new THREE.BoxGeometry(0.68, 0.16, 0.56), 0, 0.58, -0.06);
    for (const s of [-1, 1] as const) {
      chestBatch.add(armor, new THREE.BoxGeometry(0.34, 0.28, 0.44), s * 0.56, 0.52, 0, 0, 0, -s * 0.2);
      chestBatch.add(hazard, new THREE.BoxGeometry(0.36, 0.08, 0.42), s * 0.58, 0.64, 0, 0, 0, -s * 0.2);
      chestBatch.add(steel, new THREE.CylinderGeometry(0.055, 0.068, 0.46, 8), s * 0.22, 0.76, 0.26, -0.22, 0, 0);
      chestBatch.add(steel, new THREE.CylinderGeometry(0.055, 0.055, 0.1, 8), s * 0.14, 0.68, -0.22, Math.PI / 2, 0, 0);
    }
    chestBatch.add(hazard, new THREE.CylinderGeometry(0.16, 0.16, 0.44, 12), 0, 0.32, 0.35);
    const fuelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 0.2, 0.36),
      new THREE.Vector3(0.38, 0.16, 0.24),
      new THREE.Vector3(0.46, 0.36, 0.04),
    ]);
    chestBatch.add(dark, new THREE.TubeGeometry(fuelCurve, 8, 0.025, 6, false));
    chestBatch.add(armor, new THREE.CylinderGeometry(0.22, 0.26, 0.26, 12), 0, 0.77, -0.06);
    chestBatch.add(steel, new THREE.BoxGeometry(0.42, 0.08, 0.16), 0, 0.86, -0.18, 0.16, 0, 0);
    chestBatch.flushInto(spPivot);

    // Scanning Optic Eye & Mechanical Eyelid Shutter
    const ePivot = new THREE.Group();
    ePivot.position.set(0, 0.77, -0.24);
    const opticCore = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), eye);
    opticCore.scale.set(1.35, 0.68, 0.85);
    ePivot.add(opticCore);
    spPivot.add(ePivot);
    eyePivot = ePivot;

    const lidPiv = new THREE.Group();
    lidPiv.position.set(0, 0.815, -0.245);
    const shutterBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.1), dark);
    shutterBar.position.set(0, -0.015, -0.02);
    lidPiv.add(shutterBar);
    spPivot.add(lidPiv);
    eyelidPivot = lidPiv;

    // Articulated Jaw / Respirator Mandible
    const jPivot = new THREE.Group();
    jPivot.position.set(0, 0.67, -0.12);
    const mandible = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.085, 0.16), steel);
    mandible.position.set(0, -0.02, -0.12);
    jPivot.add(mandible);
    spPivot.add(jPivot);
    jawPivot = jPivot;

    // Left Heavy Brace Arm + Articulated 3-Prong Hydraulic Claw Fingers
    const lArm = new THREE.Group();
    lArm.position.set(-0.58, 0.46, 0);
    const lArmBatch = new HeroGeoBatch();
    lArmBatch.add(dark, new THREE.CylinderGeometry(0.1, 0.09, 0.36, 10), 0, -0.18, 0);
    lArmBatch.add(armor, new THREE.BoxGeometry(0.24, 0.3, 0.24), 0, -0.42, -0.06, 0.28, 0, 0);
    lArmBatch.flushInto(lArm);
    const lFing = new THREE.Group();
    lFing.position.set(0, -0.56, -0.12);
    for (let f = 0; f < 3; f++) {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.05), steel);
      prong.position.set(-0.06 + f * 0.06, -0.06, -0.02);
      lFing.add(prong);
    }
    lArm.add(lFing);
    spPivot.add(lArm);
    leftArm = lArm;
    leftFingersPivot = lFing;

    // Right Articulated Weapon Arm + Forearm Wrist Pivot + Grip Claw + Pile-Maul
    const wPivot = new THREE.Group();
    wPivot.position.set(0.62, 0.44, -0.04);
    const wUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.34, 10), dark);
    wUpper.position.set(0, -0.17, -0.02);
    wPivot.add(wUpper);

    const wForePivot = new THREE.Group();
    wForePivot.position.set(0, -0.32, -0.04);
    const maulBatch = new HeroGeoBatch();
    maulBatch.add(steel, new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), 0.04, -0.02, -0.3, 1.15, 0, 0);
    maulBatch.add(hazard, new THREE.BoxGeometry(0.32, 0.36, 0.44), 0.04, -0.18, -0.74, 0.15, 0, 0);
    maulBatch.add(steel, new THREE.CylinderGeometry(0.1, 0.12, 0.12, 8), 0.04, -0.2, -0.99, Math.PI / 2 + 0.15, 0, 0);
    maulBatch.add(eye, new THREE.BoxGeometry(0.34, 0.08, 0.16), 0.04, -0.18, -0.74, 0.15, 0, 0);
    maulBatch.flushInto(wForePivot);
    const rFing = new THREE.Group();
    rFing.position.set(0.04, -0.04, -0.14);
    for (let f = 0; f < 3; f++) {
      const rp = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.048), steel);
      rp.position.set(-0.05 + f * 0.05, -0.04, 0);
      rFing.add(rp);
    }
    wForePivot.add(rFing);
    wPivot.add(wForePivot);
    spPivot.add(wPivot);
    weaponPivot = wPivot;
    weaponForearmPivot = wForePivot;
    rightFingersPivot = rFing;

    // Far LOD Silhouette (distance >= 48)
    const farGroup = new THREE.Group();
    const farTorso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.65), armor);
    farTorso.position.set(0, 1.25, 0);
    const farLegs = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.45), dark);
    farLegs.position.set(0, 0.4, 0);
    farGroup.add(farTorso, farLegs);
    lod.addLevel(farGroup, 48);
  } else if (archetype === 'skimmer') {
    const shell = new THREE.MeshPhysicalMaterial({
      color: 0x333c4c,
      metalness: 0.66,
      roughness: 0.58,
      normalMap: textures.armorNormal,
      roughnessMap: textures.armorRoughness,
      clearcoat: 0.06,
      envMapIntensity: 0.36,
    });
    const hazard = new THREE.MeshPhysicalMaterial({
      map: textures.hazardAlbedo,
      color: 0xffffff,
      metalness: 0.22,
      roughness: 0.72,
      envMapIntensity: 0.34,
    });
    const steel = new THREE.MeshPhysicalMaterial({
      color: 0x768191,
      metalness: 0.74,
      roughness: 0.5,
      envMapIntensity: 0.38,
    });
    const lens = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.74,
      roughness: 0.28,
    });
    mats.push(shell, hazard, steel, lens);

    const batch = new HeroGeoBatch();
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(0, -0.62);
    bodyShape.lineTo(0.48, -0.15);
    bodyShape.lineTo(0.36, 0.58);
    bodyShape.lineTo(-0.36, 0.58);
    bodyShape.lineTo(-0.48, -0.15);
    bodyShape.closePath();
    const podGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    podGeo.rotateX(Math.PI / 2);
    podGeo.center();
    batch.add(shell, podGeo, 0, 1.68, 0);
    batch.add(hazard, new THREE.BoxGeometry(0.46, 0.14, 0.36), 0, 1.88, -0.1);
    batch.add(steel, new THREE.CylinderGeometry(0.14, 0.11, 0.28, 12), 0, 1.66, -0.44, Math.PI / 2, 0, 0);

    for (const s of [-1, 1] as const) {
      batch.add(shell, new THREE.BoxGeometry(0.54, 0.12, 0.26), s * 0.62, 1.72, 0.04, 0, 0, -s * 0.14);
      batch.add(hazard, new THREE.TorusGeometry(0.32, 0.048, 8, 18), s * 0.96, 1.74, 0.02, Math.PI / 2, 0, 0);
      batch.add(steel, new THREE.CylinderGeometry(0.07, 0.08, 0.14, 10), s * 0.96, 1.73, 0.02);
      batch.add(steel, new THREE.CylinderGeometry(0.08, 0.11, 0.22, 10), s * 0.22, 1.65, 0.62, Math.PI / 2, 0, 0);
      batch.add(shell, new THREE.BoxGeometry(0.06, 0.28, 0.24), s * 0.32, 1.9, 0.45, -0.25, 0, s * 0.22);
    }
    batch.add(steel, new THREE.CylinderGeometry(0.015, 0.02, 0.48, 6), -0.18, 2.12, 0.28);
    batch.add(steel, new THREE.CylinderGeometry(0.12, 0.14, 0.22, 10), 0, 1.38, -0.12);
    batch.add(steel, new THREE.CylinderGeometry(0.045, 0.052, 0.48, 8), 0, 1.34, -0.38, Math.PI / 2, 0, 0);
    batch.flushInto(bodyGroup);

    // Gimbaled Eye Pivot & Shutter Eyelid
    const ePivot = new THREE.Group();
    ePivot.position.set(0, 1.66, -0.56);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), lens);
    ePivot.add(eye);
    bodyGroup.add(ePivot);
    eyePivot = ePivot;

    const lidPiv = new THREE.Group();
    lidPiv.position.set(0, 1.74, -0.57);
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.12), shell);
    lidPiv.add(shutter);
    bodyGroup.add(lidPiv);
    eyelidPivot = lidPiv;

    const rGroup = new THREE.Group();
    rGroup.position.set(0, 1.76, 0.02);
    for (const s of [-1, 1] as const) {
      const subRotor = new THREE.Group();
      subRotor.position.set(s * 0.96, 0, 0);
      subRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.018, 0.07), steel));
      subRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.018, 0.54), steel));
      rGroup.add(subRotor);
    }
    bodyGroup.add(rGroup);
    rotorGroup = rGroup;

    // Articulated Tail Aileron Flaps (bank dynamically during interceptor strafe orbits)
    const aL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.22), hazard);
    aL.position.set(-0.46, 1.72, 0.44);
    const aR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.22), hazard);
    aR.position.set(0.46, 1.72, 0.44);
    bodyGroup.add(aL, aR);
    aileronLeft = aL;
    aileronRight = aR;

    // Far LOD Silhouette
    const farPod = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 1.15), shell);
    farPod.position.set(0, 1.7, 0);
    lod.addLevel(farPod, 48);
  } else {
    // Duty-Bot Riot Warden with Articulated Hydraulic Strider Legs, Fluted Spine, Claw Baton Arm,
    // Scanning Visor Eye + Shutter, Vox Mandible Jaw & Aegis Tower Shield
    const cobalt = new THREE.MeshPhysicalMaterial({
      color: 0x24467c,
      metalness: 0.62,
      roughness: 0.62,
      normalMap: textures.armorNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.armorRoughness,
      clearcoat: 0.06,
      envMapIntensity: 0.36,
    });
    const gold = new THREE.MeshPhysicalMaterial({
      color: 0xb68a38,
      metalness: 0.72,
      roughness: 0.52,
      normalMap: textures.armorNormal,
      clearcoat: 0.06,
      envMapIntensity: 0.38,
    });
    const steel = new THREE.MeshPhysicalMaterial({
      color: 0x232a36,
      metalness: 0.7,
      roughness: 0.66,
      envMapIntensity: 0.34,
    });
    const beam = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.72,
      roughness: 0.26,
    });
    mats.push(cobalt, gold, steel, beam);

    // 2-Bone Heavy Strider Legs (grounded at y = 0)
    const buildWardenLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.34, 0.78, 0);
      const tBatch = new HeroGeoBatch();
      tBatch.add(cobalt, new THREE.BoxGeometry(0.28, 0.34, 0.34), 0, -0.17, 0);
      tBatch.add(gold, new THREE.BoxGeometry(0.3, 0.1, 0.32), 0, -0.22, -0.02);
      tBatch.flushInto(hip);

      const shin = new THREE.Group();
      shin.position.set(0, -0.34, 0);
      hip.add(shin);
      const sBatch = new HeroGeoBatch();
      sBatch.add(steel, new THREE.CylinderGeometry(0.11, 0.11, 0.26, 10), 0, 0, 0, 0, 0, Math.PI / 2);
      sBatch.add(cobalt, new THREE.BoxGeometry(0.26, 0.32, 0.32), 0, -0.18, 0);
      sBatch.add(steel, new THREE.BoxGeometry(0.34, 0.12, 0.54), 0, -0.38, -0.04);
      sBatch.add(gold, new THREE.BoxGeometry(0.26, 0.1, 0.2), 0, -0.37, -0.22);
      sBatch.flushInto(shin);
      return { hip, shin };
    };
    const wLegL = buildWardenLeg(-1);
    const wLegR = buildWardenLeg(1);
    leftLeg = wLegL.hip;
    rightLeg = wLegR.hip;
    leftShinPivot = wLegL.shin;
    rightShinPivot = wLegR.shin;
    bodyGroup.add(leftLeg, rightLeg);

    // Spine Torso Column
    const spPivot = new THREE.Group();
    spPivot.position.set(0, 0.74, 0);
    bodyGroup.add(spPivot);
    spinePivot = spPivot;

    const batch = new HeroGeoBatch();
    const spireProfile = [
      new THREE.Vector2(0.5, 0.04),
      new THREE.Vector2(0.46, 0.35),
      new THREE.Vector2(0.38, 0.65),
      new THREE.Vector2(0.52, 0.96),
      new THREE.Vector2(0.42, 1.24),
      new THREE.Vector2(0.24, 1.38),
    ];
    batch.add(cobalt, new THREE.LatheGeometry(spireProfile, 16), 0, 0, 0);
    batch.add(gold, new THREE.TorusGeometry(0.47, 0.055, 8, 18), 0, 0.35, 0, Math.PI / 2, 0, 0);
    batch.add(gold, new THREE.TorusGeometry(0.52, 0.06, 8, 18), 0, 0.94, 0, Math.PI / 2, 0, 0);
    for (const s of [-1, 1] as const) {
      batch.add(cobalt, new THREE.BoxGeometry(0.26, 0.48, 0.34), s * 0.58, 1.04, 0);
      batch.add(gold, new THREE.CylinderGeometry(0.09, 0.1, 0.26, 10), s * 0.58, 1.36, 0);
      batch.add(steel, new THREE.BoxGeometry(0.18, 0.16, 0.14), s * 0.22, 0.76, 0.48);
    }
    batch.flushInto(spPivot);

    // Scanning Visor Eye + Mechanical Eyelid + Vox Jaw
    const ePivot = new THREE.Group();
    ePivot.position.set(0, 1.08, -0.45);
    const optic = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), beam);
    optic.scale.set(1.4, 0.72, 0.8);
    ePivot.add(optic);
    spPivot.add(ePivot);
    eyePivot = ePivot;

    const lidPiv = new THREE.Group();
    lidPiv.position.set(0, 1.15, -0.46);
    lidPiv.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.12), cobalt));
    spPivot.add(lidPiv);
    eyelidPivot = lidPiv;

    const jPivot = new THREE.Group();
    jPivot.position.set(0, 0.92, -0.34);
    const voxGrate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.095, 0.16), steel);
    voxGrate.position.set(0, -0.02, -0.1);
    jPivot.add(voxGrate);
    spPivot.add(jPivot);
    jawPivot = jPivot;

    // Rotating gyroscopic halo crown
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 1.44, 0);
    const haloBatch = new HeroGeoBatch();
    haloBatch.add(gold, new THREE.TorusGeometry(0.66, 0.055, 8, 22), 0, 0, 0, Math.PI / 2, 0, 0);
    for (let n = 0; n < 4; n++) {
      const na = (n / 4) * Math.PI * 2;
      haloBatch.add(cobalt, new THREE.BoxGeometry(0.16, 0.14, 0.16), Math.cos(na) * 0.66, 0, Math.sin(na) * 0.66);
    }
    haloBatch.flushInto(haloGroup, false);
    spPivot.add(haloGroup);
    rotorGroup = haloGroup;

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), beam);
    core.position.set(0, 1.44, 0);
    spPivot.add(core);

    // Right Articulated Shock-Baton Arm + Claw Fingers
    const rArm = new THREE.Group();
    rArm.position.set(0.62, 0.96, 0);
    const batonBatch = new HeroGeoBatch();
    batonBatch.add(cobalt, new THREE.CylinderGeometry(0.09, 0.085, 0.42, 10), 0, -0.22, -0.04, 0.25, 0, 0);
    batonBatch.add(steel, new THREE.CylinderGeometry(0.042, 0.042, 0.72, 8), 0, -0.44, -0.34, 1.25, 0, 0);
    batonBatch.add(beam, new THREE.CylinderGeometry(0.052, 0.052, 0.28, 8), 0, -0.52, -0.62, 1.25, 0, 0);
    batonBatch.flushInto(rArm);
    const rFing = new THREE.Group();
    rFing.position.set(0, -0.38, -0.14);
    for (let f = 0; f < 3; f++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.045), gold);
      p.position.set(-0.045 + f * 0.045, -0.04, 0);
      rFing.add(p);
    }
    rArm.add(rFing);
    spPivot.add(rArm);
    leftArm = rArm;
    rightFingersPivot = rFing;

    // Articulated Riot Aegis Tower Shield (weaponPivot + shieldMesh)
    const sPivot = new THREE.Group();
    sPivot.position.set(-0.18, 0.44, -0.56);
    const shieldBatch = new HeroGeoBatch();
    const shieldShape = new THREE.Shape();
    shieldShape.moveTo(-0.46, -0.62);
    shieldShape.lineTo(0.46, -0.62);
    shieldShape.lineTo(0.54, 0.15);
    shieldShape.lineTo(0.36, 0.64);
    shieldShape.lineTo(-0.36, 0.64);
    shieldShape.lineTo(-0.54, 0.15);
    shieldShape.closePath();
    const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    shieldGeo.center();
    shieldBatch.add(cobalt, shieldGeo, 0, 0, 0);
    shieldBatch.add(gold, new THREE.BoxGeometry(0.88, 0.12, 0.18), 0, 0.34, -0.02);
    shieldBatch.add(gold, new THREE.BoxGeometry(0.82, 0.12, 0.18), 0, -0.36, -0.02);
    shieldBatch.add(steel, new THREE.BoxGeometry(0.22, 1.02, 0.16), 0, 0, -0.02);
    shieldBatch.add(beam, new THREE.BoxGeometry(0.52, 0.08, 0.19), 0, 0.2, -0.03);
    shieldBatch.flushInto(sPivot);
    spPivot.add(sPivot);
    shieldMesh = sPivot;
    weaponPivot = sPivot;

    // Far LOD Silhouette
    const farWarden = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 2.1, 8), cobalt);
    farWarden.position.set(0, 1.05, 0);
    lod.addLevel(farWarden, 48);
  }

  bodyGroup.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && (mesh.material as THREE.Material).type !== 'MeshBasicMaterial') {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });

  // Ground telegraph ring (visible when winding up attack)
  const ringGeo = new THREE.RingGeometry(1.1, 1.48, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xff453a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(ringGeo, ringMat);
  telegraphRing.position.y = 0.05;
  group.add(telegraphRing);

  group.add(createContactShadow(textures.shadowDisc, archetype === 'warden' ? 1.18 : 0.88));

  return {
    id,
    archetype,
    group,
    lod,
    bodyGroup,
    spinePivot,
    leftLeg,
    rightLeg,
    leftShinPivot,
    rightShinPivot,
    leftArm,
    leftFingersPivot,
    rightFingersPivot,
    eyePivot,
    eyelidPivot,
    jawPivot,
    weaponPivot,
    weaponForearmPivot,
    aileronLeft,
    aileronRight,
    rotorGroup,
    shieldMesh,
    shieldBroken: false,
    shieldBrokenTimer: 0,
    telegraphRing,
    hitFlashTimer: 0,
    hp: maxHp,
    maxHp,
    speed: archetype === 'skimmer' ? 5.2 : archetype === 'enforcer' ? 4.1 : 3.3,
    attackCooldown: 1.2 + Math.random() * 1.2,
    windupTimer: 0,
    windupActive: false,
    koTimer: 0,
    dead: false,
    homePos: new THREE.Vector3(),
    orbitAngle: Math.random() * Math.PI * 2,
    walkPhase: Math.random() * Math.PI * 2,
    baseMaterialList: mats,
  };
}

/**
 * 10-Pass Biomechanical & Facial-Rigged Dockside Crew NPCs (Yaga, Grandpa, Nail):
 * - Anatomical pelvis -> spine -> chest -> head skeleton with articulated legs & dual arms/forearms/hands/fingers.
 * - Full human FaceRig (eyes, blinking lids, expressive brows, jaw & upper/lower lips).
 * - Role-accurate attire & gripped tools (Yaga med-PDA, Grandpa wrench & articulated jaw beard, Nail torch).
 */
export function createCrewNpcModel(
  role: 'yaga' | 'grandpa' | 'nail',
  textures: ProceduralTexturePack,
): CrewNpcRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const coatHex = role === 'yaga' ? 0x9c3a24 : role === 'grandpa' ? 0x2f435a : 0x3b424d;
  const trimHex = role === 'yaga' ? 0x38bdf8 : role === 'grandpa' ? 0xf59e0b : 0xa3e635;
  const hairHex = role === 'yaga' ? 0x241814 : role === 'grandpa' ? 0xb8bec6 : 0x332c28;

  const coatMat = new THREE.MeshPhysicalMaterial({
    color: coatHex,
    roughness: 0.84,
    metalness: 0.08,
    normalMap: textures.fabricNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    sheen: 0.3,
    sheenRoughness: 0.74,
    envMapIntensity: 0.28,
  });
  const gearMat = new THREE.MeshPhysicalMaterial({
    color: 0x262d38,
    roughness: 0.68,
    metalness: 0.58,
    normalMap: textures.armorNormal,
    envMapIntensity: 0.34,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    map: textures.skinAlbedo,
    normalMap: textures.skinNormal,
    color: 0xe8c4ad,
    roughness: 0.74,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairHex,
    roughness: 0.86,
    metalness: 0.04,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    emissive: trimHex,
    emissiveIntensity: 0.46,
    roughness: 0.34,
  });

  // Pelvis Pivot (y = 0.84) + Full 3-Joint Articulated Legs (Hip -> Knee Shin -> Ankle Boot grounded at y = 0)
  const pelvisPivot = new THREE.Group();
  pelvisPivot.position.set(0, 0.84, 0);
  bodyPivot.add(pelvisPivot);

  const makeNpcLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.145, 0, 0);
    const tBatch = new HeroGeoBatch();
    tBatch.add(coatMat, new THREE.CylinderGeometry(0.098, 0.086, 0.36, 10), 0, -0.18, 0);
    if (role === 'nail') {
      tBatch.add(gearMat, new THREE.BoxGeometry(0.14, 0.13, 0.07), 0, -0.22, -0.08);
    }
    tBatch.flushInto(leg);

    const shinPivot = new THREE.Group();
    shinPivot.position.set(0, -0.36, 0);
    const sBatch = new HeroGeoBatch();
    sBatch.add(gearMat, new THREE.CylinderGeometry(0.068, 0.068, 0.17, 8), 0, 0, 0, 0, 0, Math.PI / 2);
    sBatch.add(coatMat, new THREE.CylinderGeometry(0.084, 0.074, 0.34, 10), 0, -0.18, 0);
    sBatch.flushInto(shinPivot);
    leg.add(shinPivot);

    const footPivot = new THREE.Group();
    footPivot.position.set(0, -0.36, 0);
    const fBatch = new HeroGeoBatch();
    fBatch.add(gearMat, new THREE.BoxGeometry(0.19, 0.12, 0.3), 0, -0.06, -0.035);
    fBatch.add(accentMat, new THREE.BoxGeometry(0.16, 0.03, 0.06), 0, -0.02, -0.16);
    fBatch.flushInto(footPivot);
    shinPivot.add(footPivot);

    return { leg, shinPivot, footPivot };
  };
  const legRigL = makeNpcLeg(-1);
  const legRigR = makeNpcLeg(1);
  const leftLeg = legRigL.leg;
  const rightLeg = legRigR.leg;
  const leftShinPivot = legRigL.shinPivot;
  const rightShinPivot = legRigR.shinPivot;
  const leftFootPivot = legRigL.footPivot;
  const rightFootPivot = legRigR.footPivot;
  pelvisPivot.add(leftLeg, rightLeg);

  const pelvMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.34), gearMat);
  pelvMesh.position.set(0, 0.02, 0);
  pelvisPivot.add(pelvMesh);

  // Articulated swaying coat/apron hem flaps on pelvisPivot
  const coatHemFront = new THREE.Group();
  coatHemFront.position.set(0, -0.02, -0.15);
  const frontFlap = new THREE.Mesh(
    new THREE.BoxGeometry(role === 'grandpa' ? 0.36 : 0.42, 0.34, 0.045),
    role === 'grandpa' ? gearMat : coatMat,
  );
  frontFlap.position.set(0, -0.17, 0);
  coatHemFront.add(frontFlap);
  pelvisPivot.add(coatHemFront);

  const coatHemBack = new THREE.Group();
  coatHemBack.position.set(0, -0.02, 0.16);
  const backFlap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.05), coatMat);
  backFlap.position.set(0, -0.19, 0);
  coatHemBack.add(backFlap);
  pelvisPivot.add(coatHemBack);

  // Spine & Chest Pivots
  const spinePivot = new THREE.Group();
  spinePivot.position.set(0, 0.1, 0);
  pelvisPivot.add(spinePivot);

  const chestPivot = new THREE.Group();
  chestPivot.position.set(0, 0.18, 0);
  spinePivot.add(chestPivot);

  const chestBatch = new HeroGeoBatch();
  chestBatch.add(coatMat, new THREE.CylinderGeometry(0.26, 0.29, 0.62, 12), 0, 0.08, 0, 0, 0, 0, 1.06, 1, 0.76);
  chestBatch.add(gearMat, new THREE.BoxGeometry(0.36, 0.4, 0.18), 0, 0.12, 0.21);
  chestBatch.add(accentMat, new THREE.BoxGeometry(0.28, 0.055, 0.05), 0, 0.2, -0.195);
  if (role === 'yaga') {
    chestBatch.add(accentMat, new THREE.BoxGeometry(0.12, 0.035, 0.03), 0.12, 0.12, -0.2);
    chestBatch.add(accentMat, new THREE.BoxGeometry(0.035, 0.12, 0.03), 0.12, 0.12, -0.2);
    chestBatch.add(gearMat, new THREE.TorusGeometry(0.17, 0.018, 6, 14), 0, 0.34, -0.02, Math.PI / 2, 0, 0);
    // Stethoscope / med-scanner cable + hip med-satchel
    chestBatch.add(gearMat, new THREE.TorusGeometry(0.125, 0.012, 6, 14, Math.PI * 1.2), 0, 0.24, -0.15, 0.35, 0, -Math.PI * 0.1);
    chestBatch.add(gearMat, new THREE.BoxGeometry(0.12, 0.18, 0.16), -0.28, -0.14, -0.04);
  } else if (role === 'grandpa') {
    chestBatch.add(gearMat, new THREE.BoxGeometry(0.36, 0.38, 0.05), 0, 0.02, -0.18);
    // Leather apron shoulder harness straps & brass chest pocket
    for (const sx of [-0.14, 0.14]) {
      chestBatch.add(gearMat, new THREE.BoxGeometry(0.055, 0.28, 0.32), sx, 0.24, 0);
    }
    chestBatch.add(accentMat, new THREE.BoxGeometry(0.13, 0.11, 0.03), -0.09, 0.1, -0.21);
  } else {
    chestBatch.add(accentMat, new THREE.BoxGeometry(0.32, 0.075, 0.28), 0, 0.34, 0.01, 0.12, 0, -0.22);
    // Hydro-skiff cross-chest messenger strap & glowing telemetry gauge
    chestBatch.add(gearMat, new THREE.BoxGeometry(0.06, 0.44, 0.34), 0, 0.12, 0, 0, 0, 0.58);
    chestBatch.add(accentMat, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), 0.11, 0.14, -0.19, Math.PI / 2, 0, 0);
  }
  chestBatch.flushInto(chestPivot);

  // Articulated Left Arm + Forearm + Staggered Multi-Knuckle Index/Fingers + Left Thumb
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 0.3, 0);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.26, 8), coatMat);
  lUpper.position.set(0, -0.13, 0);
  leftArm.add(lUpper);

  const leftForearmPivot = new THREE.Group();
  leftForearmPivot.position.set(0, -0.26, 0);
  const lFore = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.056, 0.24, 8), coatMat);
  lFore.position.set(0, -0.12, 0);
  const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.095), skinMat);
  lHand.position.set(0, -0.25, 0);
  leftForearmPivot.add(lFore, lHand);

  const leftIndexPivot = new THREE.Group();
  leftIndexPivot.position.set(0.03, -0.285, -0.02);
  const lIdx = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.064, 0.022), skinMat);
  lIdx.position.set(0, -0.032, 0);
  leftIndexPivot.add(lIdx);
  leftForearmPivot.add(leftIndexPivot);

  const leftFingersPivot = new THREE.Group();
  leftFingersPivot.position.set(0, -0.285, -0.02);
  for (let f = 0; f < 3; f++) {
    const fg = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.034, 0.022), skinMat);
    fg.position.set(-0.028 + f * 0.019, -0.017, 0);
    leftFingersPivot.add(fg);
  }
  const leftFingerTipPivot = new THREE.Group();
  leftFingerTipPivot.position.set(0, -0.034, 0);
  for (let f = 0; f < 3; f++) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.03, 0.019), skinMat);
    tip.position.set(-0.028 + f * 0.019, -0.015, 0.002);
    leftFingerTipPivot.add(tip);
  }
  leftFingersPivot.add(leftFingerTipPivot);
  leftForearmPivot.add(leftFingersPivot);

  const leftThumbPivot = new THREE.Group();
  leftThumbPivot.position.set(0.044, -0.248, -0.026);
  const lThumb = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.052, 0.022), skinMat);
  lThumb.position.set(0, -0.024, -0.01);
  leftThumbPivot.add(lThumb);
  leftForearmPivot.add(leftThumbPivot);

  leftArm.add(leftForearmPivot);
  chestPivot.add(leftArm);

  // Articulated Right Arm (`armPivot`) + Forearm + Staggered Multi-Knuckle Index/Fingers + Thumb + Role Tool
  const armPivot = new THREE.Group();
  armPivot.position.set(0.34, 0.3, 0);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.26, 8), coatMat);
  rUpper.position.set(0, -0.13, 0);
  armPivot.add(rUpper);

  const rightForearmPivot = new THREE.Group();
  rightForearmPivot.position.set(0, -0.26, 0);
  const rFore = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.056, 0.24, 8), coatMat);
  rFore.position.set(0, -0.12, 0);
  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.075, 0.1), skinMat);
  rHand.position.set(0, -0.25, 0);
  rightForearmPivot.add(rFore, rHand);

  const rightIndexPivot = new THREE.Group();
  rightIndexPivot.position.set(-0.03, -0.285, -0.025);
  const rIdx = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.066, 0.024), skinMat);
  rIdx.position.set(0, -0.033, 0);
  rightIndexPivot.add(rIdx);
  rightForearmPivot.add(rightIndexPivot);

  const rightFingersPivot = new THREE.Group();
  rightFingersPivot.position.set(0, -0.285, -0.025);
  for (let f = 1; f < 4; f++) {
    const fg = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.035, 0.024), skinMat);
    fg.position.set(-0.03 + f * 0.02, -0.017, 0);
    rightFingersPivot.add(fg);
  }
  const rightFingerTipPivot = new THREE.Group();
  rightFingerTipPivot.position.set(0, -0.035, 0);
  for (let f = 1; f < 4; f++) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.031, 0.02), skinMat);
    tip.position.set(-0.03 + f * 0.02, -0.015, 0.002);
    rightFingerTipPivot.add(tip);
  }
  rightFingersPivot.add(rightFingerTipPivot);
  rightForearmPivot.add(rightFingersPivot);

  const rightThumbPivot = new THREE.Group();
  rightThumbPivot.position.set(-0.048, -0.25, -0.03);
  const rThumb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.024), skinMat);
  rThumb.position.set(0, -0.026, -0.01);
  rightThumbPivot.add(rThumb);
  rightForearmPivot.add(rightThumbPivot);

  const toolBatch = new HeroGeoBatch();
  if (role === 'grandpa') {
    toolBatch.add(gearMat, new THREE.CylinderGeometry(0.022, 0.022, 0.38, 8), 0, -0.29, -0.14, Math.PI / 2, 0, 0);
    toolBatch.add(accentMat, new THREE.BoxGeometry(0.11, 0.075, 0.12), 0, -0.29, -0.32);
    toolBatch.add(gearMat, new THREE.BoxGeometry(0.04, 0.06, 0.09), -0.04, -0.29, -0.38);
    toolBatch.add(gearMat, new THREE.BoxGeometry(0.04, 0.06, 0.09), 0.04, -0.29, -0.38);
  } else if (role === 'yaga') {
    toolBatch.add(gearMat, new THREE.BoxGeometry(0.16, 0.035, 0.21), 0, -0.28, -0.14, -0.32, 0, 0);
    toolBatch.add(accentMat, new THREE.BoxGeometry(0.12, 0.02, 0.16), 0, -0.26, -0.14, -0.32, 0, 0);
    toolBatch.add(gearMat, new THREE.CylinderGeometry(0.008, 0.01, 0.14, 6), 0.06, -0.22, -0.22);
    toolBatch.add(accentMat, new THREE.SphereGeometry(0.016, 6, 6), 0.06, -0.15, -0.22);
  } else {
    toolBatch.add(gearMat, new THREE.CylinderGeometry(0.026, 0.018, 0.32, 8), 0, -0.29, -0.14, Math.PI / 2, 0, 0);
    toolBatch.add(accentMat, new THREE.SphereGeometry(0.042, 8, 8), 0, -0.29, -0.31);
    toolBatch.add(gearMat, new THREE.TorusGeometry(0.038, 0.008, 6, 12), 0, -0.29, -0.26, Math.PI / 2, 0, 0);
  }
  toolBatch.flushInto(rightForearmPivot);

  armPivot.add(rightForearmPivot);
  chestPivot.add(armPivot);

  // Articulated Head Pivot + Sculpted Human FaceRig + Hair/Beard/Mustache/Cap/Goggles
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.44, 0);
  chestPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.1, 10), skinMat);
  neck.position.set(0, 0.04, 0);
  headPivot.add(neck);

  const faceRig = buildHumanFaceRig(headPivot, textures, {
    skinTint: role === 'yaga' ? 0xf2d1be : role === 'grandpa' ? 0xdec0ab : 0xdcb9a1,
    hairColor: hairHex,
    lipColor: role === 'yaga' ? 0xa35a58 : 0x8d524c,
    scale: 1.0,
    centerY: 0.16,
    emissiveSkin: 0x1a0c08,
    withEars: true,
  });

  const headDecorBatch = new HeroGeoBatch();
  if (role === 'yaga') {
    headDecorBatch.add(hairMat, new THREE.SphereGeometry(0.136, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), 0, 0.19, 0.01);
    headDecorBatch.add(hairMat, new THREE.SphereGeometry(0.062, 10, 8), 0, 0.21, 0.14);
    headDecorBatch.add(accentMat, new THREE.BoxGeometry(0.025, 0.04, 0.08), -0.135, 0.15, -0.04);
  } else if (role === 'grandpa') {
    headDecorBatch.add(gearMat, new THREE.CylinderGeometry(0.14, 0.145, 0.085, 12), 0, 0.27, 0);
    headDecorBatch.add(gearMat, new THREE.BoxGeometry(0.22, 0.025, 0.11), 0, 0.24, -0.15, 0.18, 0, 0);
    headDecorBatch.add(accentMat, new THREE.TorusGeometry(0.032, 0.008, 6, 12), 0.048, 0.185, -0.125);
    // Flip-up twin brass-rimmed welding goggles pushed onto cap front
    for (const gx of [-0.046, 0.046]) {
      headDecorBatch.add(accentMat, new THREE.TorusGeometry(0.034, 0.009, 6, 12), gx, 0.268, -0.14, -0.35, 0, 0);
    }
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.022), hairMat);
    mustache.position.set(0, 0.012, -0.006);
    faceRig.upperLip.add(mustache);
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.13, 10), hairMat);
    beard.rotation.x = Math.PI - 0.14;
    beard.position.set(0, -0.095, -0.072);
    faceRig.jawPivot.add(beard);
  } else {
    headDecorBatch.add(hairMat, new THREE.SphereGeometry(0.142, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), 0, 0.21, 0.005);
    headDecorBatch.add(gearMat, new THREE.TorusGeometry(0.135, 0.022, 6, 16), 0, 0.23, 0, Math.PI / 2, 0, 0);
    headDecorBatch.add(accentMat, new THREE.BoxGeometry(0.16, 0.036, 0.04), 0, 0.255, -0.13);
    // Hydro-skiff racing side ear guards
    for (const ex of [-0.14, 0.14]) {
      headDecorBatch.add(gearMat, new THREE.CylinderGeometry(0.042, 0.042, 0.025, 8), ex, 0.16, 0, 0, 0, Math.PI / 2);
    }
  }
  headDecorBatch.flushInto(headPivot, false);

  bodyPivot.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && !m.userData.noShadow) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  // Wrap detailed Crew NPC rig inside THREE.LOD (high detail < 42m, simplified silhouette >= 42m)
  group.remove(bodyPivot);
  const lod = new THREE.LOD();
  lod.addLevel(bodyPivot, 0);

  const farGroup = new THREE.Group();
  const farBatch = new HeroGeoBatch();
  farBatch.add(coatMat, new THREE.CylinderGeometry(0.24, 0.28, 1.32, 8), 0, 0.85, 0);
  farBatch.add(skinMat, new THREE.SphereGeometry(0.13, 8, 6), 0, 1.66, 0);
  farBatch.add(accentMat, new THREE.BoxGeometry(0.28, 0.07, 0.24), 0, 1.25, -0.04);
  farBatch.flushInto(farGroup, false);
  lod.addLevel(farGroup, 42);
  group.add(lod);

  group.add(createContactShadow(textures.shadowDisc, 0.65));

  return {
    role,
    group,
    lod,
    bodyPivot,
    pelvisPivot,
    coatHemFront,
    coatHemBack,
    spinePivot,
    chestPivot,
    leftLeg,
    rightLeg,
    leftShinPivot,
    rightShinPivot,
    leftFootPivot,
    rightFootPivot,
    leftArm,
    leftForearmPivot,
    leftFingersPivot,
    leftIndexPivot,
    leftFingerTipPivot,
    leftThumbPivot,
    headPivot,
    faceRig,
    armPivot,
    rightForearmPivot,
    rightFingersPivot,
    rightIndexPivot,
    rightFingerTipPivot,
    rightThumbPivot,
    homePos: new THREE.Vector3(),
    baseYaw: 0,
    phase: role === 'yaga' ? 0 : role === 'grandpa' ? 1.8 : 3.4,
    supportCooldown: 0,
  };
}

/**
 * High-contrast Cargo Crate / Dispatch Lever Console / Bypass Terminal with hydraulic clamps,
 * pressure gauge dial, light spire, and ground halo.
 */
export function createInteractableNode(
  id: string,
  label: string,
  pos: THREE.Vector3,
  accentHex: number,
  isSoftwareGl: boolean,
  isBypass = false,
): InteractableNode {
  const group = new THREE.Group();
  group.position.copy(pos);

  const baseMat = new THREE.MeshStandardMaterial({
    color: isBypass ? 0x3b2f18 : 0x262e3a,
    metalness: 0.72,
    roughness: 0.52,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.72,
    metalness: 0.55,
    roughness: 0.34,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.45,
    transparent: true,
    opacity: isSoftwareGl ? 0.9 : 1,
    ior: 1.5,
    thickness: 0.5,
    clearcoat: 0.45,
  });

  const crateBatch = new HeroGeoBatch();
  crateBatch.add(baseMat, new THREE.BoxGeometry(1.32, 0.82, 1.32), 0, 0.41, 0);
  // Corner reinforcement brackets & top clamp rails
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.62, 0.62]) {
      crateBatch.add(baseMat, new THREE.BoxGeometry(0.18, 0.88, 0.18), sx, 0.44, sz);
    }
    crateBatch.add(baseMat, new THREE.BoxGeometry(0.12, 0.22, 1.04), sx, 0.92, 0);
  }
  crateBatch.add(trimMat, new THREE.BoxGeometry(1.38, 0.14, 1.38), 0, 0.44, 0);
  // Pressure dial bezel
  crateBatch.add(baseMat, new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), -0.34, 0.64, 0.67, Math.PI / 2, 0, 0);
  crateBatch.flushInto(group, false);
  for (const child of group.children) {
    child.castShadow = true;
    child.receiveShadow = true;
  }

  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 0.82, 0.32);
  leverPivot.rotation.x = -0.52;
  group.add(leverPivot);

  const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.72, 6), baseMat);
  leverArm.position.y = 0.34;
  leverPivot.add(leverArm);

  const leverHandle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.12), trimMat);
  leverHandle.position.y = 0.7;
  leverPivot.add(leverHandle);

  const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), glassMat);
  coreOrb.position.y = 1.65;
  group.add(coreOrb);

  const spireGeo = new THREE.CylinderGeometry(0.08, 0.4, 7.2, 10, 1, true);
  const spireMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: isBypass ? 0.2 : 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beaconSpire = new THREE.Mesh(spireGeo, spireMat);
  beaconSpire.position.y = 3.7;
  group.add(beaconSpire);

  const ringGeo = new THREE.RingGeometry(1.15, 1.45, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const groundRing = new THREE.Mesh(ringGeo, ringMat);
  groundRing.position.y = 0.04;
  group.add(groundRing);

  return {
    id,
    label,
    isBypass,
    isLore: false,
    isEmergency: false,
    group,
    coreOrb,
    leverPivot,
    beaconSpire,
    groundRing,
    completed: false,
    leverProgress: 0,
    position: pos.clone(),
  };
}

/**
 * Distinct violet-and-gold Black-Box Lore Beacon holo-terminal for optional in-arena story logs.
 */
export function createLoreBeaconNode(
  id: string,
  label: string,
  pos: THREE.Vector3,
  isSoftwareGl: boolean,
): InteractableNode {
  const node = createInteractableNode(id, label, pos, 0xa78bfa, isSoftwareGl, false);
  node.isLore = true;
  return node;
}

/**
 * Timed Emergency Side-Mission Valve / Relay Buoy in urgent amber-cyan contrast.
 */
export function createEmergencyNode(
  id: string,
  label: string,
  pos: THREE.Vector3,
  isSoftwareGl: boolean,
): InteractableNode {
  const node = createInteractableNode(id, label, pos, 0xff5a3c, isSoftwareGl, false);
  node.isEmergency = true;
  return node;
}

/**
 * Builds one of 4 physical/timing obstacles for unified Chapter Blueprints.
 */
export function createArenaObstacle(
  kind: ObstacleKind,
  pos: THREE.Vector3,
  axis: 'x' | 'z',
  phase: number,
  speed: number,
  textures: ProceduralTexturePack,
): ArenaObstacle {
  const group = new THREE.Group();
  group.position.copy(pos);

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262d38,
    metalness: 0.78,
    roughness: 0.4,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    map: textures.hazardAlbedo,
    roughness: 0.45,
    metalness: 0.65,
  });

  const ringGeo = new THREE.RingGeometry(1.6, 2.05, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const telegraphMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphMesh = new THREE.Mesh(ringGeo, telegraphMat);
  telegraphMesh.position.y = 0.04;
  group.add(telegraphMesh);

  let hazardMesh: THREE.Object3D;
  let hitRadius = 1.9;

  if (kind === 'steam_vent') {
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 0.32, 10), ironMat);
    valve.position.y = 0.16;
    group.add(valve);

    const jetGeo = new THREE.CylinderGeometry(0.45, 0.95, 4.2, 10, 1, true);
    const jetMat = new THREE.MeshBasicMaterial({
      color: 0xff9f43,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const jet = new THREE.Mesh(jetGeo, jetMat);
    jet.position.y = 2.1;
    group.add(jet);
    hazardMesh = jet;
    hitRadius = 1.85;
  } else if (kind === 'swinging_beam') {
    const pivot = new THREE.Group();
    pivot.position.y = 8.0;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.4, 8), ironMat);
    arm.position.y = -3.2;
    pivot.add(arm);
    const weight = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 1.3), hazardMat);
    weight.position.y = -6.5;
    weight.castShadow = true;
    pivot.add(weight);
    group.add(pivot);
    hazardMesh = pivot;
    hitRadius = 2.1;
  } else if (kind === 'moving_press') {
    const sled = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 2.2), hazardMat);
    sled.position.y = 0.85;
    sled.castShadow = true;
    addOutlineShell(sled, sled, 0xf59e0b, 1.04);
    group.add(sled);
    hazardMesh = sled;
    hitRadius = 1.95;
  } else {
    // laser_cordon
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.2, 8), ironMat);
    pylon.position.y = 1.1;
    group.add(pylon);

    const barGroup = new THREE.Group();
    barGroup.position.y = 1.15;
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.85,
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 0.18), beamMat);
    barGroup.add(bar);
    group.add(barGroup);
    hazardMesh = barGroup;
    hitRadius = 3.5;
  }

  return {
    kind,
    group,
    hazardMesh,
    telegraphMesh,
    basePos: pos.clone(),
    axis,
    phase,
    speed,
    activeHazard: false,
    hitRadius,
  };
}

/**
 * Multi-part Hydrogen Airship drifting across the misty archipelago horizon.
 */
export function createHydrogenAirship(textures: ProceduralTexturePack): THREE.Group {
  const ship = new THREE.Group();
  const envelopeMat = new THREE.MeshStandardMaterial({
    color: 0x454d59,
    roughness: 0.75,
    metalness: 0.25,
    bumpMap: textures.containerBump,
    bumpScale: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a448,
    metalness: 0.88,
    roughness: 0.28,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.9,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(3.2, 18, 12), envelopeMat);
  body.scale.set(2.8, 0.95, 1.0);
  ship.add(body);

  const finV = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 0.2), brassMat);
  finV.position.set(-7.5, 0, 0);
  ship.add(finV);

  const gondola = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.2, 1.4), brassMat);
  gondola.position.set(0, -3.2, 0);
  ship.add(gondola);

  const lamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 1.5), glowMat);
  lamp.position.set(0, -3.2, 0);
  ship.add(lamp);

  return ship;
}

/**
 * Collectible Hydrogen Battery or Hull Weld Cell dropped by defeated enemies.
 */
export function createArenaPickup(
  id: number,
  kind: 'hp' | 'energy',
  pos: THREE.Vector3,
): ArenaPickup {
  const accent = kind === 'hp' ? 0x34d399 : 0x38bdf8;
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34, 0),
    new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.3,
    }),
  );
  core.position.y = 0.65;
  group.add(core);
  addOutlineShell(group, core, 0xf2cb77, 1.14);

  const ringGeo = new THREE.RingGeometry(0.55, 0.72, 16);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.position.y = 0.04;
  group.add(ring);

  return {
    id,
    kind,
    group,
    core,
    ring,
    pos: group.position,
    life: 16,
    collected: false,
  };
}

/**
 * Distant Archipelago & Industrial Crane silhouettes framing the expanded harbor horizon (3 instanced draw calls).
 */
export function createDistantHarborRing(): THREE.Group {
  const ring = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x16202e,
    roughness: 0.92,
    metalness: 0.15,
  });
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.78,
  });

  const towerGeo = new THREE.BoxGeometry(9.5, 24, 9.5);
  const towerCount = 24;
  const towers = new THREE.InstancedMesh(towerGeo, rockMat, towerCount);
  const beaconGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
  const beacons = new THREE.InstancedMesh(beaconGeo, beaconMat, towerCount);
  const craneBoomGeo = new THREE.BoxGeometry(22, 1.8, 2.0);
  const cranes = new THREE.InstancedMesh(craneBoomGeo, rockMat, 8);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < towerCount; i++) {
    const ang = (i / towerCount) * Math.PI * 2 + 0.14;
    const dist = 132 + (i % 4) * 18;
    const hScale = 0.78 + (i % 5) * 0.36;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    p.set(x, 12 * hScale - 3.5, z);
    q.setFromAxisAngle(up, ang * 1.6);
    s.set(1.2 + (i % 3) * 0.55, hScale, 1.0 + (i % 2) * 0.75);
    m.compose(p, q, s);
    towers.setMatrixAt(i, m);

    p.set(x, 24 * hScale - 2.6, z);
    s.set(1, 1, 1);
    m.compose(p, q, s);
    beacons.setMatrixAt(i, m);

    if (i % 3 === 0) {
      const ci = Math.floor(i / 3);
      p.set(x, 22 * hScale - 2.2, z);
      q.setFromAxisAngle(up, ang + 0.6);
      s.set(1, 1, 1);
      m.compose(p, q, s);
      cranes.setMatrixAt(ci, m);
    }
  }
  towers.instanceMatrix.needsUpdate = true;
  beacons.instanceMatrix.needsUpdate = true;
  cranes.instanceMatrix.needsUpdate = true;
  towers.computeBoundingSphere();
  beacons.computeBoundingSphere();
  cranes.computeBoundingSphere();
  ring.add(towers, beacons, cranes);
  return ring;
}

/**
 * Safely disposes geometries and materials of a temporary 3D subtree without touching shared textures.
 */
export function disposeObjectTree(root: THREE.Object3D): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !geos.has(mesh.geometry)) {
      mesh.geometry.dispose();
      geos.add(mesh.geometry);
    }
    if (mesh.material) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        if (!mats.has(m)) {
          m.dispose();
          mats.add(m);
        }
      }
    }
  });
}

