import * as THREE from 'three';
import { stepVerletClothPoints } from '../game/rules';

const CAPE_COLS = 7;
const CAPE_ROWS = 9;
const REST_H = 0.144;
const REST_V = 0.146;

// Scratch math objects (zero per-frame heap allocations inside update loop)
const _invChest = new THREE.Matrix4();
const _anchorLocal = new THREE.Vector3();
const _anchorWorld = new THREE.Vector3();
const _vertWorld = new THREE.Vector3();
const _vertLocal = new THREE.Vector3();

function createCapeAlbedoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Weathered tactical harbor navy-slate cloak with industrial amber hem & shoulder piping
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#1e2736');
  grad.addColorStop(0.7, '#18212f');
  grad.addColorStop(1, '#121924');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle woven ribs & weather wear
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  for (let y = 0; y < 128; y += 6) {
    ctx.fillRect(0, y, 128, 2);
  }

  // Painted industrial amber safety stripe near bottom hem (matched to Hero Mk-V accent)
  ctx.fillStyle = 'rgba(217, 119, 28, 0.72)';
  ctx.fillRect(0, 111, 128, 6);
  ctx.fillStyle = 'rgba(242, 203, 119, 0.45)';
  ctx.fillRect(0, 106, 128, 2);

  // Side seam piping
  ctx.fillStyle = 'rgba(56, 72, 92, 0.55)';
  ctx.fillRect(0, 0, 5, 128);
  ctx.fillRect(123, 0, 5, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export interface CapeUpdateParams {
  chestPivot: THREE.Object3D;
  bodyYaw: number;
  moveSpeedNorm: number;
  velY: number;
  turnDelta: number;
  isFlying: boolean;
  isSwimming: boolean;
  elapsedSec: number;
  dt: number;
  floorY: number;
}

/**
 * Real-time Verlet cloth simulation for Artem's armored harbor captain cape.
 * Pre-allocates geometry and Float32Arrays once; zero GC allocations per frame.
 */
export class VerletCapeSimulation {
  public readonly mesh: THREE.Mesh;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.MeshPhysicalMaterial;
  private readonly albedoTex: THREE.CanvasTexture;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly curr: Float32Array;
  private readonly prev: Float32Array;
  private readonly count = CAPE_COLS * CAPE_ROWS;

  constructor(fabricNormal: THREE.Texture) {
    this.curr = new Float32Array(this.count * 3);
    this.prev = new Float32Array(this.count * 3);

    const uvs = new Float32Array(this.count * 2);
    for (let r = 0; r < CAPE_ROWS; r++) {
      for (let c = 0; c < CAPE_COLS; c++) {
        const idx = r * CAPE_COLS + c;
        uvs[idx * 2] = c / (CAPE_COLS - 1);
        uvs[idx * 2 + 1] = 1 - r / (CAPE_ROWS - 1);
      }
    }

    const indices: number[] = [];
    for (let r = 0; r < CAPE_ROWS - 1; r++) {
      for (let c = 0; c < CAPE_COLS - 1; c++) {
        const a = r * CAPE_COLS + c;
        const b = a + 1;
        const d = (r + 1) * CAPE_COLS + c;
        const e = d + 1;
        indices.push(a, d, b, b, d, e);
      }
    }

    this.geometry = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(new Float32Array(this.count * 3), 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', this.posAttr);
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.geometry.setIndex(indices);

    this.albedoTex = createCapeAlbedoTexture();
    this.material = new THREE.MeshPhysicalMaterial({
      map: this.albedoTex,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.84,
      metalness: 0.08,
      sheen: 0.36,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0x475569),
      envMapIntensity: 0.28,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }

  private writeShoulderPins(chestPivot: THREE.Object3D): void {
    chestPivot.updateWorldMatrix(true, false);
    const mat = chestPivot.matrixWorld;
    for (let c = 0; c < CAPE_COLS; c++) {
      const u = c / (CAPE_COLS - 1) - 0.5; // -0.5 .. +0.5
      // Arch cleanly over & behind the dual hydrogen backpack cylinders onto the shoulder pauldrons
      const lx = u * 0.86;
      const ly = 0.49 - Math.abs(u) * 0.07;
      const lz = 0.61 - Math.pow(Math.abs(u) * 2, 4) * 0.36;
      _anchorLocal.set(lx, ly, lz);
      _anchorWorld.copy(_anchorLocal).applyMatrix4(mat);

      const i = c * 3;
      this.curr[i] = _anchorWorld.x;
      this.curr[i + 1] = _anchorWorld.y;
      this.curr[i + 2] = _anchorWorld.z;
      this.prev[i] = _anchorWorld.x;
      this.prev[i + 1] = _anchorWorld.y;
      this.prev[i + 2] = _anchorWorld.z;
    }
  }

  public resetToAnchor(chestPivot: THREE.Object3D): void {
    chestPivot.updateWorldMatrix(true, false);
    const mat = chestPivot.matrixWorld;
    for (let r = 0; r < CAPE_ROWS; r++) {
      const tRow = r / (CAPE_ROWS - 1);
      for (let c = 0; c < CAPE_COLS; c++) {
        const u = c / (CAPE_COLS - 1) - 0.5;
        const flare = 1 + tRow * 0.28;
        const lx = u * 0.86 * flare;
        const ly = 0.49 - Math.abs(u) * 0.07 - r * REST_V;
        const lz = 0.61 - Math.pow(Math.abs(u) * 2, 4) * 0.36 * (1 - tRow * 0.55) + tRow * 0.14;
        _anchorLocal.set(lx, ly, lz);
        _anchorWorld.copy(_anchorLocal).applyMatrix4(mat);

        const i = (r * CAPE_COLS + c) * 3;
        this.curr[i] = _anchorWorld.x;
        this.curr[i + 1] = _anchorWorld.y;
        this.curr[i + 2] = _anchorWorld.z;
        this.prev[i] = _anchorWorld.x;
        this.prev[i + 1] = _anchorWorld.y;
        this.prev[i + 2] = _anchorWorld.z;
      }
    }
    this.syncGeometryBuffer();
  }

  public update(params: CapeUpdateParams): void {
    const { chestPivot, bodyYaw, moveSpeedNorm, velY, turnDelta, isFlying, isSwimming, elapsedSec, dt, floorY } =
      params;

    // 1. Pin row 0 to Hero's moving chest/shoulder anchor in world space
    this.writeShoulderPins(chestPivot);

    // 2. Compute harbor breeze + velocity drag + turn centrifugal flare + thruster lift
    // Hero faces local -Z, so local +Z back direction in world space is (sin(bodyYaw), 0, cos(bodyYaw))
    const backX = Math.sin(bodyYaw);
    const backZ = Math.cos(bodyYaw);
    const rightX = Math.cos(bodyYaw);
    const rightZ = -Math.sin(bodyYaw);

    const breeze = 2.1 + Math.sin(elapsedSec * 1.45) * 0.9 + Math.cos(elapsedSec * 2.7) * 0.45;
    const speedDrag = moveSpeedNorm * 6.8 + (isFlying ? 7.4 : 0);
    const turnWhip = THREE.MathUtils.clamp(-turnDelta * 1.6, -5.5, 5.5);

    const windX = backX * (breeze + speedDrag) + rightX * (1.25 + turnWhip) + Math.sin(elapsedSec * 0.9) * 0.9;
    const windZ = backZ * (breeze + speedDrag) + rightZ * (1.25 + turnWhip) + Math.cos(elapsedSec * 1.1) * 0.7;
    const windY =
      (isSwimming ? 11.5 : isFlying ? 4.2 : 0.45) +
      Math.max(0, -velY * 0.65) +
      Math.sin(elapsedSec * 2.2) * 0.35;

    stepVerletClothPoints({
      cols: CAPE_COLS,
      rows: CAPE_ROWS,
      curr: this.curr,
      prev: this.prev,
      restHorizontal: REST_H,
      restVertical: REST_V,
      dt,
      windX,
      windY,
      windZ,
      gravity: isSwimming ? -5.0 : -14.8,
      damping: isSwimming ? 0.88 : 0.955,
      floorY,
      iterations: 3,
    });

    // 3. Smooth back-of-backpack clearance pushout so cape drapes cleanly behind dual hydrogen pods
    _invChest.copy(chestPivot.matrixWorld).invert();
    for (let r = 1; r < CAPE_ROWS; r++) {
      const rowHeightBlend = 1 - r / (CAPE_ROWS - 1);
      const minBackZ = 0.46 + rowHeightBlend * 0.16;
      for (let c = 0; c < CAPE_COLS; c++) {
        const i = (r * CAPE_COLS + c) * 3;
        _vertWorld.set(this.curr[i], this.curr[i + 1], this.curr[i + 2]);
        _vertLocal.copy(_vertWorld).applyMatrix4(_invChest);
        if (_vertLocal.y > -0.68 && _vertLocal.y < 0.52 && Math.abs(_vertLocal.x) < 0.46 && _vertLocal.z < minBackZ) {
          _vertLocal.z = minBackZ;
          _vertWorld.copy(_vertLocal).applyMatrix4(chestPivot.matrixWorld);
          this.curr[i] = _vertWorld.x;
          this.curr[i + 1] = _vertWorld.y;
          this.curr[i + 2] = _vertWorld.z;
        }
      }
    }

    this.syncGeometryBuffer();
  }

  private syncGeometryBuffer(): void {
    const arr = this.posAttr.array as Float32Array;
    arr.set(this.curr);
    this.posAttr.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    this.albedoTex.dispose();
  }
}
