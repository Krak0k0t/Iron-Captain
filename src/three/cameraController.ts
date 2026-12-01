import * as THREE from 'three';
import type { CameraShakeOffsets } from '../game/rules';

export interface CameraControllerConfig {
  minPitch?: number;
  maxPitch?: number;
  minDistance?: number;
  maxDistance?: number;
  initialYaw?: number;
  initialPitch?: number;
  initialDistance?: number;
}

/**
 * WoW-style third-person orbit CameraController.
 * - Orbits only when Right Mouse Button (RMB) is held (or via touch orbit on mobile).
 * - Clamps polar pitch angle so the camera never flips or clips underground.
 * - Projects camera forward & right vectors onto the XZ plane (y = 0) for movement.
 */
export class CameraController {
  public yaw: number;
  public pitch: number;
  public distance: number;
  public targetDistance: number;
  public readonly lookPos: THREE.Vector3;

  private readonly minPitch: number;
  private readonly maxPitch: number;
  private readonly minDistance: number;
  private readonly maxDistance: number;

  constructor(config: CameraControllerConfig = {}) {
    this.minPitch = config.minPitch ?? 0.14;
    this.maxPitch = config.maxPitch ?? 1.24;
    this.minDistance = config.minDistance ?? 6.5;
    this.maxDistance = config.maxDistance ?? 22;
    this.yaw = config.initialYaw ?? 0;
    this.pitch = THREE.MathUtils.clamp(config.initialPitch ?? 0.42, this.minPitch, this.maxPitch);
    this.distance = THREE.MathUtils.clamp(config.initialDistance ?? 11.5, this.minDistance, this.maxDistance);
    this.targetDistance = this.distance;
    this.lookPos = new THREE.Vector3(0, 1.5, 12);
  }

  public orbitBy(deltaYaw: number, deltaPitch: number): void {
    this.yaw -= deltaYaw;
    this.pitch = THREE.MathUtils.clamp(this.pitch + deltaPitch, this.minPitch, this.maxPitch);
  }

  public zoomBy(deltaY: number): void {
    this.targetDistance = THREE.MathUtils.clamp(
      this.targetDistance + deltaY * 0.01,
      this.minDistance,
      this.maxDistance,
    );
  }

  public setTargetDistance(dist: number): void {
    this.targetDistance = THREE.MathUtils.clamp(dist, this.minDistance, this.maxDistance);
  }

  /**
   * Returns unit horizontal forward direction on XZ plane (y = 0) aligned with camera look direction.
   */
  public getForwardDirectionXZ(out: THREE.Vector3): THREE.Vector3 {
    out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    return out.lengthSq() > 1e-8 ? out.normalize() : out.set(0, 0, -1);
  }

  /**
   * Returns unit horizontal right strafe direction on XZ plane (y = 0).
   */
  public getRightDirectionXZ(out: THREE.Vector3): THREE.Vector3 {
    out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    return out.lengthSq() > 1e-8 ? out.normalize() : out.set(1, 0, 0);
  }

  public updateOrbit(
    camera: THREE.PerspectiveCamera,
    focusX: number,
    focusY: number,
    focusZ: number,
    shake: CameraShakeOffsets,
    trauma: number,
    fovKick: number,
    dt: number,
  ): void {
    this.distance = THREE.MathUtils.damp(this.distance, this.targetDistance, 10, dt);

    const targetFov = 54 + fovKick;
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    this.lookPos.x = THREE.MathUtils.damp(this.lookPos.x, focusX, 14, dt);
    this.lookPos.y = THREE.MathUtils.damp(this.lookPos.y, focusY, 14, dt);
    this.lookPos.z = THREE.MathUtils.damp(this.lookPos.z, focusZ, 14, dt);

    const horiz = Math.cos(this.pitch) * this.distance;
    const vert = Math.sin(this.pitch) * this.distance;

    camera.position.set(
      this.lookPos.x + Math.sin(this.yaw) * horiz + shake.posX,
      this.lookPos.y + vert + shake.posY,
      this.lookPos.z + Math.cos(this.yaw) * horiz + shake.posZ,
    );
    camera.lookAt(this.lookPos);
    if (trauma > 0.005) {
      camera.rotateX(shake.rotPitch);
      camera.rotateY(shake.rotYaw);
      camera.rotateZ(shake.rotRoll);
    }
    camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  }
}
