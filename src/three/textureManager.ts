import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import {
  bakeProceduralTexturesAsync,
  type ProceduralTexturePack,
} from './proceduralTextures';

export type TextureMapKey = Exclude<keyof ProceduralTexturePack, 'dispose'>;

export interface LoadGameTexturesOptions {
  /** Optional explicit `.ktx2` texture URLs keyed by ProceduralTexturePack slot. */
  ktx2Overrides?: Partial<Record<TextureMapKey, string>>;
  /** Path to Basis Universal transcoder JS/WASM directory when `.ktx2` files are configured. */
  transcoderPath?: string;
  onProgress?: (progress01: number, stage: 'textures') => void;
  signal?: { cancelled: boolean };
}

function parseEnvKtx2Manifest(): Partial<Record<TextureMapKey, string>> {
  const raw = import.meta.env.VITE_KTX2_MANIFEST as string | undefined;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Partial<Record<TextureMapKey, string>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Loads PBR textures asynchronously using KTX2Loader (Basis Universal compressed GPU textures)
 * when external `.ktx2` URLs are configured, and seamlessly falls back to cached
 * OffscreenCanvas / ImageBitmap procedural textures with zero 404 network errors.
 */
export async function loadGameTexturesAsync(
  renderer: THREE.WebGLRenderer,
  options: LoadGameTexturesOptions = {},
): Promise<ProceduralTexturePack> {
  const { ktx2Overrides, transcoderPath, onProgress, signal } = options;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  onProgress?.(0.06, 'textures');

  // 1. Initialize KTX2Loader & detect GPU compressed-texture support (BC7 / ASTC / ETC2)
  const ktx2Loader = new KTX2Loader();
  ktx2Loader.setTranscoderPath(transcoderPath || (import.meta.env.VITE_KTX2_TRANSCODER_PATH as string) || '/basis/');
  try {
    ktx2Loader.detectSupport(renderer);
  } catch {
    // Graceful fallback in restricted WebGL contexts
  }

  // 2. Bake & cache procedural OffscreenCanvas / ImageBitmap textures asynchronously
  const pack = await bakeProceduralTexturesAsync(
    maxAniso,
    (frac) => onProgress?.(0.08 + frac * 0.4, 'textures'),
    signal,
  );

  // 3. Load any configured compressed `.ktx2` PBR overrides asynchronously (never fires blind 404 requests)
  const mergedManifest: Partial<Record<TextureMapKey, string>> = {
    ...parseEnvKtx2Manifest(),
    ...(ktx2Overrides ?? {}),
  };
  const entries = (Object.entries(mergedManifest) as Array<[TextureMapKey, string | undefined]>).filter(
    (entry): entry is [TextureMapKey, string] => Boolean(entry[1]),
  );

  if (entries.length > 0 && !signal?.cancelled) {
    let completed = 0;
    await Promise.all(
      entries.map(async ([slot, url]) => {
        try {
          const compressed = await ktx2Loader.loadAsync(url);
          if (signal?.cancelled) {
            compressed.dispose();
            return;
          }
          const prevTex = pack[slot];
          compressed.wrapS = prevTex.wrapS;
          compressed.wrapT = prevTex.wrapT;
          compressed.repeat.copy(prevTex.repeat);
          compressed.colorSpace = prevTex.colorSpace;
          compressed.anisotropy = maxAniso;
          compressed.needsUpdate = true;
          prevTex.dispose();
          pack[slot] = compressed;
        } catch {
          // Retain cached ImageBitmap procedural texture if compressed asset fails
        } finally {
          completed++;
          onProgress?.(0.48 + (completed / entries.length) * 0.08, 'textures');
        }
      }),
    );
  }

  ktx2Loader.dispose();
  onProgress?.(0.56, 'textures');
  return pack;
}
