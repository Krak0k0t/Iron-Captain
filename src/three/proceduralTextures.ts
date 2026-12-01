import * as THREE from 'three';

export interface ProceduralTexturePack {
  deckAlbedo: THREE.Texture;
  deckRoughness: THREE.Texture;
  deckBump: THREE.Texture;
  deckNormal: THREE.Texture;
  rustMetalAlbedo: THREE.Texture;
  rustMetalRoughness: THREE.Texture;
  rustNormal: THREE.Texture;
  armorNormal: THREE.Texture;
  armorRoughness: THREE.Texture;
  hazardAlbedo: THREE.Texture;
  containerBump: THREE.Texture;
  shadowDisc: THREE.Texture;
  // Dedicated Hero Mk-V Exosuit PBR Maps
  heroArmorAlbedo: THREE.Texture;
  heroHazardAlbedo: THREE.Texture;
  heroArmorMetalness: THREE.Texture;
  heroCarbonNormal: THREE.Texture;
  heroPdaScreen: THREE.Texture;
  // Realistic Character Face, Eye & Cloth PBR Maps
  eyeAlbedo: THREE.Texture;
  skinAlbedo: THREE.Texture;
  skinNormal: THREE.Texture;
  fabricNormal: THREE.Texture;
  dispose: () => void;
}

type CanvasSurface = OffscreenCanvas | HTMLCanvasElement;
type Surface2DContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

/**
 * Module-level CPU source & ImageBitmap caches so procedural textures
 * (skin, eye, fabric, armor, deck) are never baked twice across scene mounts or chapter reloads.
 */
const bakedCanvasCache = new Map<string, CanvasSurface>();
const bakedBitmapCache = new Map<string, ImageBitmap>();

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number): [CanvasSurface, Surface2DContext] {
  if (typeof OffscreenCanvas !== 'undefined') {
    const off = new OffscreenCanvas(size, size);
    const ctx = off.getContext('2d');
    if (ctx) {
      return [off, ctx];
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function getOrBakeSource(key: string, size: number, draw: (ctx: Surface2DContext, rand: () => number) => void, seed: number): CanvasSurface {
  const cached = bakedCanvasCache.get(key);
  if (cached) return cached;
  const [surface, ctx] = makeCanvas(size);
  draw(ctx, mulberry32(seed));
  bakedCanvasCache.set(key, surface);
  return surface;
}

function getOrBakeNormalSource(key: string, heightSurface: CanvasSurface, strength: number): CanvasSurface {
  const cached = bakedCanvasCache.get(key);
  if (cached) return cached;
  const normal = heightCanvasToNormalCanvas(heightSurface, strength);
  bakedCanvasCache.set(key, normal);
  return normal;
}

function buildThreeTextureFromSource(
  key: string,
  surface: CanvasSurface,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  clampEdge = false,
): THREE.Texture {
  const bitmap = bakedBitmapCache.get(key);
  const tex = bitmap ? new THREE.Texture(bitmap) : new THREE.Texture(surface as unknown as TexImageSource);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

async function warmBitmapCacheEntry(key: string, surface: CanvasSurface): Promise<void> {
  if (bakedBitmapCache.has(key) || typeof createImageBitmap !== 'function') return;
  try {
    const bmp = await createImageBitmap(surface as ImageBitmapSource, {
      imageOrientation: 'none',
      premultiplyAlpha: 'none',
    });
    bakedBitmapCache.set(key, bmp);
  } catch {
    // Software WebGL / older environments without OffscreenCanvas ImageBitmap support fall back cleanly to CanvasSurface
  }
}

/**
 * Fast zero-closure tangent-space Sobel normal map converter.
 * Uses power-of-two bitmask wrapping and direct typed-array indexing for near-instant startup.
 */
function heightCanvasToNormalCanvas(
  heightCanvas: CanvasSurface,
  strength: number,
): CanvasSurface {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d') as Surface2DContext | null;
  if (!srcCtx) {
    const [fallback] = makeCanvas(w);
    return fallback;
  }
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const maskX = (w & (w - 1)) === 0 ? w - 1 : -1;
  const maskY = (h & (h - 1)) === 0 ? h - 1 : -1;
  const inv255 = 1 / 255;

  for (let y = 0; y < h; y++) {
    const ym = maskY >= 0 ? (y - 1) & maskY : (y - 1 + h) % h;
    const yp = maskY >= 0 ? (y + 1) & maskY : (y + 1) % h;
    const rowM = ym * w;
    const row0 = y * w;
    const rowP = yp * w;

    for (let x = 0; x < w; x++) {
      const xm = maskX >= 0 ? (x - 1) & maskX : (x - 1 + w) % w;
      const xp = maskX >= 0 ? (x + 1) & maskX : (x + 1) % w;

      const tl = src[(rowM + xm) << 2] * inv255;
      const t = src[(rowM + x) << 2] * inv255;
      const tr = src[(rowM + xp) << 2] * inv255;
      const l = src[(row0 + xm) << 2] * inv255;
      const r = src[(row0 + xp) << 2] * inv255;
      const bl = src[(rowP + xm) << 2] * inv255;
      const b = src[(rowP + x) << 2] * inv255;
      const br = src[(rowP + xp) << 2] * inv255;

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

      const nx = -dX * strength;
      const ny = -dY * strength;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + 1);

      const idx = (row0 + x) << 2;
      dst[idx] = ((nx * invLen * 0.5 + 0.5) * 255) | 0;
      dst[idx + 1] = ((ny * invLen * 0.5 + 0.5) * 255) | 0;
      dst[idx + 2] = ((invLen * 0.5 + 0.5) * 255) | 0;
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

interface BakedSurfaceRegistry {
  deckAlbedo: CanvasSurface;
  deckRoughness: CanvasSurface;
  deckBump: CanvasSurface;
  deckNormal: CanvasSurface;
  rustMetalAlbedo: CanvasSurface;
  rustMetalRoughness: CanvasSurface;
  rustNormal: CanvasSurface;
  armorRoughness: CanvasSurface;
  armorNormal: CanvasSurface;
  heroArmorAlbedo: CanvasSurface;
  heroHazardAlbedo: CanvasSurface;
  heroArmorMetalness: CanvasSurface;
  heroCarbonNormal: CanvasSurface;
  heroPdaScreen: CanvasSurface;
  hazardAlbedo: CanvasSurface;
  containerBump: CanvasSurface;
  shadowDisc: CanvasSurface;
  eyeAlbedo: CanvasSurface;
  skinAlbedo: CanvasSurface;
  skinNormal: CanvasSurface;
  fabricNormal: CanvasSurface;
}

function bakeDeckSources(): Pick<BakedSurfaceRegistry, 'deckAlbedo' | 'deckRoughness' | 'deckBump' | 'deckNormal'> {
  const deckAlbedo = getOrBakeSource(
    'deckAlbedo',
    256,
    (deckCtx, rand) => {
      deckCtx.fillStyle = '#202630';
      deckCtx.fillRect(0, 0, 256, 256);

      deckCtx.strokeStyle = 'rgba(10, 13, 18, 0.78)';
      deckCtx.lineWidth = 2;
      for (let i = 0; i <= 256; i += 32) {
        deckCtx.beginPath();
        deckCtx.moveTo(i, 0);
        deckCtx.lineTo(i, 256);
        deckCtx.stroke();
        deckCtx.beginPath();
        deckCtx.moveTo(0, i);
        deckCtx.lineTo(256, i);
        deckCtx.stroke();
      }
      deckCtx.fillStyle = 'rgba(212, 164, 72, 0.14)';
      deckCtx.fillRect(0, 125, 256, 5);
      deckCtx.fillRect(125, 0, 5, 256);
      deckCtx.fillStyle = 'rgba(195, 210, 230, 0.14)';
      for (let x = 4; x < 256; x += 32) {
        for (let y = 4; y < 256; y += 32) {
          deckCtx.fillRect(x, y, 2, 2);
          deckCtx.fillRect(x + 24, y + 24, 2, 2);
        }
      }

      for (let i = 0; i < 220; i++) {
        const x = rand() * 256;
        const y = rand() * 256;
        const r = 2 + rand() * 12;
        const roll = rand();
        if (roll < 0.32) deckCtx.fillStyle = 'rgba(118, 62, 30, 0.14)';
        else if (roll < 0.54) deckCtx.fillStyle = 'rgba(32, 72, 58, 0.16)';
        else if (roll < 0.78) deckCtx.fillStyle = 'rgba(10, 14, 20, 0.22)';
        else deckCtx.fillStyle = 'rgba(130, 145, 165, 0.08)';
        deckCtx.beginPath();
        deckCtx.arc(x, y, r, 0, Math.PI * 2);
        deckCtx.fill();
      }

      deckCtx.strokeStyle = 'rgba(7, 9, 13, 0.65)';
      deckCtx.lineWidth = 1.0;
      for (let c = 0; c < 10; c++) {
        let cx = rand() * 256;
        let cy = rand() * 256;
        deckCtx.beginPath();
        deckCtx.moveTo(cx, cy);
        for (let s = 0; s < 4; s++) {
          cx += (rand() - 0.5) * 24;
          cy += (rand() - 0.5) * 24;
          deckCtx.lineTo(cx, cy);
        }
        deckCtx.stroke();
      }
    },
    101,
  );

  const deckRoughness = getOrBakeSource(
    'deckRoughness',
    256,
    (roughCtx, rand) => {
      roughCtx.fillStyle = '#bdbdbd';
      roughCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 60; i++) {
        const x = rand() * 256;
        const y = rand() * 256;
        const r = 8 + rand() * 22;
        const grad = roughCtx.createRadialGradient(x, y, 1, x, y, r);
        grad.addColorStop(0, 'rgba(35, 35, 35, 0.85)');
        grad.addColorStop(1, 'rgba(185, 185, 185, 0)');
        roughCtx.fillStyle = grad;
        roughCtx.beginPath();
        roughCtx.arc(x, y, r, 0, Math.PI * 2);
        roughCtx.fill();
      }
    },
    102,
  );

  const deckBump = getOrBakeSource(
    'deckBump',
    256,
    (bumpCtx) => {
      bumpCtx.fillStyle = '#808080';
      bumpCtx.fillRect(0, 0, 256, 256);
      bumpCtx.strokeStyle = '#303030';
      bumpCtx.lineWidth = 2;
      for (let i = 0; i <= 256; i += 32) {
        bumpCtx.strokeRect(i, 0, 32, 256);
        bumpCtx.strokeRect(0, i, 256, 32);
      }
      bumpCtx.fillStyle = '#d4d4d4';
      for (let x = 4; x < 256; x += 32) {
        for (let y = 4; y < 256; y += 32) {
          bumpCtx.fillRect(x, y, 2, 2);
          bumpCtx.fillRect(x + 24, y, 2, 2);
          bumpCtx.fillRect(x, y + 24, 2, 2);
          bumpCtx.fillRect(x + 24, y + 24, 2, 2);
        }
      }
    },
    103,
  );

  const deckNormal = getOrBakeNormalSource('deckNormal', deckBump, 1.45);
  return { deckAlbedo, deckRoughness, deckBump, deckNormal };
}

function bakeRustAndPropSources(): Pick<
  BakedSurfaceRegistry,
  'rustMetalAlbedo' | 'rustMetalRoughness' | 'rustNormal' | 'hazardAlbedo' | 'containerBump' | 'shadowDisc'
> {
  const rustMetalAlbedo = getOrBakeSource(
    'rustMetalAlbedo',
    256,
    (rustCtx, rand) => {
      rustCtx.fillStyle = '#4f5a66';
      rustCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 180; i++) {
        const x = rand() * 256;
        const y = rand() * 256;
        rustCtx.fillStyle = rand() < 0.65 ? 'rgba(128, 61, 28, 0.28)' : 'rgba(180, 96, 44, 0.16)';
        rustCtx.fillRect(x, y, 4 + rand() * 18, 8 + rand() * 28);
      }
      rustCtx.strokeStyle = 'rgba(20, 24, 30, 0.6)';
      rustCtx.lineWidth = 2;
      for (let y = 0; y < 256; y += 64) {
        rustCtx.beginPath();
        rustCtx.moveTo(0, y);
        rustCtx.lineTo(256, y);
        rustCtx.stroke();
      }
    },
    201,
  );

  const rustMetalRoughness = getOrBakeSource(
    'rustMetalRoughness',
    256,
    (rustRoughCtx, rand) => {
      rustRoughCtx.fillStyle = '#757575';
      rustRoughCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 120; i++) {
        rustRoughCtx.fillStyle = rand() < 0.5 ? '#d8d8d8' : '#4a4a4a';
        rustRoughCtx.fillRect(rand() * 256, rand() * 256, 6 + rand() * 20, 6 + rand() * 20);
      }
    },
    202,
  );

  const rustHeight = getOrBakeSource(
    'rustHeight',
    256,
    (rustHeightCtx, rand) => {
      rustHeightCtx.fillStyle = '#808080';
      rustHeightCtx.fillRect(0, 0, 256, 256);
      rustHeightCtx.strokeStyle = '#363636';
      rustHeightCtx.lineWidth = 3;
      for (let y = 0; y < 256; y += 64) {
        rustHeightCtx.beginPath();
        rustHeightCtx.moveTo(0, y);
        rustHeightCtx.lineTo(256, y);
        rustHeightCtx.stroke();
      }
      for (let x = 0; x < 256; x += 128) {
        rustHeightCtx.beginPath();
        rustHeightCtx.moveTo(x, 0);
        rustHeightCtx.lineTo(x, 256);
        rustHeightCtx.stroke();
      }
      for (let i = 0; i < 140; i++) {
        rustHeightCtx.fillStyle = rand() < 0.5 ? '#969696' : '#656565';
        rustHeightCtx.fillRect(rand() * 256, rand() * 256, 4 + rand() * 14, 3 + rand() * 10);
      }
    },
    203,
  );
  const rustNormal = getOrBakeNormalSource('rustNormal', rustHeight, 1.35);

  const hazardAlbedo = getOrBakeSource(
    'hazardAlbedo',
    256,
    (hazCtx, rand) => {
      hazCtx.fillStyle = '#d49a2a';
      hazCtx.fillRect(0, 0, 256, 256);
      hazCtx.fillStyle = '#181c22';
      for (let x = -256; x < 512; x += 48) {
        hazCtx.beginPath();
        hazCtx.moveTo(x, 0);
        hazCtx.lineTo(x + 24, 0);
        hazCtx.lineTo(x - 104, 256);
        hazCtx.lineTo(x - 128, 256);
        hazCtx.closePath();
        hazCtx.fill();
      }
      for (let i = 0; i < 80; i++) {
        hazCtx.fillStyle = 'rgba(95, 52, 24, 0.25)';
        hazCtx.fillRect(rand() * 256, rand() * 256, 6 + rand() * 14, 3 + rand() * 8);
      }
    },
    204,
  );

  const containerBump = getOrBakeSource(
    'containerBump',
    128,
    (contCtx) => {
      contCtx.fillStyle = '#808080';
      contCtx.fillRect(0, 0, 128, 128);
      for (let x = 0; x < 128; x += 16) {
        contCtx.fillStyle = '#cfcfcf';
        contCtx.fillRect(x, 0, 7, 128);
        contCtx.fillStyle = '#404040';
        contCtx.fillRect(x + 8, 0, 7, 128);
      }
    },
    205,
  );

  const shadowDisc = getOrBakeSource(
    'shadowDisc',
    128,
    (shCtx) => {
      const shGrad = shCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
      shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
      shGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.28)');
      shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      shCtx.fillStyle = shGrad;
      shCtx.fillRect(0, 0, 128, 128);
    },
    206,
  );

  return { rustMetalAlbedo, rustMetalRoughness, rustNormal, hazardAlbedo, containerBump, shadowDisc };
}

function bakeHeroArmorSources(): Pick<
  BakedSurfaceRegistry,
  | 'armorRoughness'
  | 'armorNormal'
  | 'heroArmorAlbedo'
  | 'heroHazardAlbedo'
  | 'heroArmorMetalness'
  | 'heroCarbonNormal'
  | 'heroPdaScreen'
> {
  const armorHeight = getOrBakeSource(
    'armorHeight',
    256,
    (armorHeightCtx, rand) => {
      armorHeightCtx.fillStyle = '#828282';
      armorHeightCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 420; i++) {
        const y = rand() * 256;
        const x = rand() * 256;
        const len = 10 + rand() * 40;
        const bright = rand() < 0.5;
        armorHeightCtx.fillStyle = bright ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
        armorHeightCtx.fillRect(x, y, len, 1);
      }
      for (let s = 0; s < 95; s++) {
        const sx = rand() * 256;
        const sy = rand() * 256;
        const ang = (rand() - 0.5) * 1.4 - 0.35;
        const len = 6 + rand() * 20;
        armorHeightCtx.strokeStyle = 'rgba(30, 30, 30, 0.58)';
        armorHeightCtx.lineWidth = 0.8 + rand() * 0.8;
        armorHeightCtx.beginPath();
        armorHeightCtx.moveTo(sx, sy);
        armorHeightCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
        armorHeightCtx.stroke();
      }
    },
    301,
  );
  const armorNormal = getOrBakeNormalSource('armorNormal', armorHeight, 1.35);

  const armorRoughness = getOrBakeSource(
    'armorRoughness',
    256,
    (armorRoughCtx, rand) => {
      armorRoughCtx.fillStyle = '#c4c4c4';
      armorRoughCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 420; i++) {
        const y = rand() * 256;
        const x = rand() * 256;
        const len = 10 + rand() * 40;
        const bright = rand() < 0.5;
        armorRoughCtx.fillStyle = bright ? 'rgba(135,135,135,0.22)' : 'rgba(218,218,218,0.2)';
        armorRoughCtx.fillRect(x, y, len, 1);
      }
      for (let g = 0; g < 28; g++) {
        const gx = rand() * 256;
        const gy = rand() * 256;
        const gr = 10 + rand() * 26;
        const grad = armorRoughCtx.createRadialGradient(gx, gy, 1, gx, gy, gr);
        grad.addColorStop(0, g % 2 === 0 ? 'rgba(230,230,230,0.34)' : 'rgba(110,110,110,0.28)');
        grad.addColorStop(1, 'rgba(196,196,196,0)');
        armorRoughCtx.fillStyle = grad;
        armorRoughCtx.beginPath();
        armorRoughCtx.arc(gx, gy, gr, 0, Math.PI * 2);
        armorRoughCtx.fill();
      }
      for (let s = 0; s < 95; s++) {
        const sx = rand() * 256;
        const sy = rand() * 256;
        const ang = (rand() - 0.5) * 1.4 - 0.35;
        const len = 6 + rand() * 20;
        armorRoughCtx.strokeStyle = 'rgba(132, 132, 132, 0.72)';
        armorRoughCtx.lineWidth = 0.9 + rand() * 0.8;
        armorRoughCtx.beginPath();
        armorRoughCtx.moveTo(sx, sy);
        armorRoughCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
        armorRoughCtx.stroke();
      }
    },
    302,
  );

  const heroArmorAlbedo = getOrBakeSource(
    'heroArmorAlbedo',
    256,
    (heroAlbCtx, rand) => {
      heroAlbCtx.fillStyle = '#252e3a';
      heroAlbCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 320; i++) {
        const x = rand() * 256;
        const y = rand() * 256;
        const w = 8 + rand() * 32;
        heroAlbCtx.fillStyle = rand() < 0.5 ? 'rgba(145, 165, 190, 0.04)' : 'rgba(10, 14, 20, 0.08)';
        heroAlbCtx.fillRect(x, y, w, 1.2);
      }
      for (let i = 0; i < 24; i++) {
        const gx = rand() * 256;
        const gy = rand() * 256;
        const gr = 10 + rand() * 26;
        const grad = heroAlbCtx.createRadialGradient(gx, gy, 1, gx, gy, gr);
        grad.addColorStop(0, i % 3 === 0 ? 'rgba(84, 46, 24, 0.14)' : 'rgba(12, 16, 24, 0.22)');
        grad.addColorStop(1, 'rgba(37, 46, 58, 0)');
        heroAlbCtx.fillStyle = grad;
        heroAlbCtx.beginPath();
        heroAlbCtx.arc(gx, gy, gr, 0, Math.PI * 2);
        heroAlbCtx.fill();
      }
      for (let s = 0; s < 85; s++) {
        const sx = rand() * 256;
        const sy = rand() * 256;
        const len = 5 + rand() * 16;
        const ang = (rand() - 0.5) * 1.2 - 0.3;
        heroAlbCtx.strokeStyle = rand() < 0.65 ? 'rgba(160, 176, 194, 0.18)' : 'rgba(12, 16, 22, 0.32)';
        heroAlbCtx.lineWidth = 1.0;
        heroAlbCtx.beginPath();
        heroAlbCtx.moveTo(sx, sy);
        heroAlbCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
        heroAlbCtx.stroke();
      }
    },
    303,
  );

  const heroHazardAlbedo = getOrBakeSource(
    'heroHazardAlbedo',
    256,
    (heroHazCtx, rand) => {
      heroHazCtx.fillStyle = '#bd4e14';
      heroHazCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 160; i++) {
        heroHazCtx.fillStyle = rand() < 0.5 ? 'rgba(72, 26, 6, 0.22)' : 'rgba(218, 114, 42, 0.12)';
        heroHazCtx.fillRect(rand() * 256, rand() * 256, 6 + rand() * 20, 4 + rand() * 14);
      }
      for (let s = 0; s < 65; s++) {
        const sx = rand() * 256;
        const sy = rand() * 256;
        heroHazCtx.strokeStyle = 'rgba(182, 196, 212, 0.34)';
        heroHazCtx.lineWidth = 1.1;
        heroHazCtx.beginPath();
        heroHazCtx.moveTo(sx, sy);
        heroHazCtx.lineTo(sx + 6 + rand() * 12, sy - 2 + rand() * 5);
        heroHazCtx.stroke();
      }
    },
    304,
  );

  const heroArmorMetalness = getOrBakeSource(
    'heroArmorMetalness',
    256,
    (heroMetCtx, rand) => {
      heroMetCtx.fillStyle = '#dcdcdc';
      heroMetCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 24; i++) {
        const gx = rand() * 256;
        const gy = rand() * 256;
        const gr = 8 + rand() * 20;
        const grad = heroMetCtx.createRadialGradient(gx, gy, 1, gx, gy, gr);
        grad.addColorStop(0, 'rgba(92, 92, 92, 0.48)');
        grad.addColorStop(1, 'rgba(220, 220, 220, 0)');
        heroMetCtx.fillStyle = grad;
        heroMetCtx.beginPath();
        heroMetCtx.arc(gx, gy, gr, 0, Math.PI * 2);
        heroMetCtx.fill();
      }
      for (let s = 0; s < 55; s++) {
        const sx = rand() * 256;
        const sy = rand() * 256;
        heroMetCtx.strokeStyle = '#fafafa';
        heroMetCtx.lineWidth = 1.0;
        heroMetCtx.beginPath();
        heroMetCtx.moveTo(sx, sy);
        heroMetCtx.lineTo(sx + 8 + rand() * 12, sy + (rand() - 0.5) * 6);
        heroMetCtx.stroke();
      }
    },
    305,
  );

  const carbonHeight = getOrBakeSource(
    'carbonHeight',
    128,
    (carbonHeightCtx) => {
      carbonHeightCtx.fillStyle = '#686868';
      carbonHeightCtx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 6) {
        for (let x = 0; x < 128; x += 6) {
          const shift = ((y / 6) % 2) * 3;
          carbonHeightCtx.fillStyle = '#a4a4a4';
          carbonHeightCtx.fillRect((x + shift) % 128, y, 3, 4);
          carbonHeightCtx.fillStyle = '#484848';
          carbonHeightCtx.fillRect((x + shift + 3) % 128, y + 1, 3, 3);
        }
      }
    },
    306,
  );
  const heroCarbonNormal = getOrBakeNormalSource('heroCarbonNormal', carbonHeight, 1.35);

  const heroPdaScreen = getOrBakeSource(
    'heroPdaScreen',
    128,
    (pdaCtx) => {
      pdaCtx.fillStyle = '#061822';
      pdaCtx.fillRect(0, 0, 128, 128);
      pdaCtx.strokeStyle = '#38bdf8';
      pdaCtx.lineWidth = 2;
      pdaCtx.strokeRect(5, 5, 118, 118);
      pdaCtx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      pdaCtx.lineWidth = 1;
      for (let g = 16; g < 120; g += 16) {
        pdaCtx.beginPath();
        pdaCtx.moveTo(g, 7);
        pdaCtx.lineTo(g, 121);
        pdaCtx.stroke();
        pdaCtx.beginPath();
        pdaCtx.moveTo(7, g);
        pdaCtx.lineTo(121, g);
        pdaCtx.stroke();
      }
      pdaCtx.strokeStyle = '#a3e635';
      pdaCtx.lineWidth = 2;
      pdaCtx.beginPath();
      pdaCtx.arc(46, 59, 23, 0, Math.PI * 2);
      pdaCtx.stroke();
      pdaCtx.fillStyle = '#a3e635';
      pdaCtx.fillRect(78, 28, 33, 8);
      pdaCtx.fillStyle = '#f2cb77';
      pdaCtx.fillRect(78, 44, 26, 7);
      pdaCtx.fillStyle = '#38bdf8';
      pdaCtx.fillRect(78, 59, 30, 7);
      pdaCtx.fillRect(14, 97, 100, 11);
    },
    307,
  );

  return {
    armorRoughness,
    armorNormal,
    heroArmorAlbedo,
    heroHazardAlbedo,
    heroArmorMetalness,
    heroCarbonNormal,
    heroPdaScreen,
  };
}

function bakeCharacterAndFabricSources(): Pick<
  BakedSurfaceRegistry,
  'eyeAlbedo' | 'skinAlbedo' | 'skinNormal' | 'fabricNormal'
> {
  const eyeAlbedo = getOrBakeSource(
    'eyeAlbedo',
    256,
    (eyeCtx) => {
      eyeCtx.fillStyle = '#ece9e2';
      eyeCtx.fillRect(0, 0, 256, 256);
      const scleraGrad = eyeCtx.createRadialGradient(128, 128, 22, 128, 128, 118);
      scleraGrad.addColorStop(0, 'rgba(248, 245, 240, 1)');
      scleraGrad.addColorStop(0.55, 'rgba(232, 225, 218, 1)');
      scleraGrad.addColorStop(1, 'rgba(186, 152, 146, 1)');
      eyeCtx.fillStyle = scleraGrad;
      eyeCtx.fillRect(0, 0, 256, 256);
      eyeCtx.fillStyle = '#1c2c38';
      eyeCtx.beginPath();
      eyeCtx.arc(128, 128, 36, 0, Math.PI * 2);
      eyeCtx.fill();
      const irisGrad = eyeCtx.createRadialGradient(128, 128, 7, 128, 128, 33);
      irisGrad.addColorStop(0, '#6a7a42');
      irisGrad.addColorStop(0.45, '#3b6475');
      irisGrad.addColorStop(0.85, '#203c4d');
      irisGrad.addColorStop(1, '#12222d');
      eyeCtx.fillStyle = irisGrad;
      eyeCtx.beginPath();
      eyeCtx.arc(128, 128, 33, 0, Math.PI * 2);
      eyeCtx.fill();
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        eyeCtx.strokeStyle = i % 2 === 0 ? 'rgba(170, 205, 216, 0.28)' : 'rgba(22, 34, 46, 0.35)';
        eyeCtx.lineWidth = 1.1;
        eyeCtx.beginPath();
        eyeCtx.moveTo(128 + Math.cos(a) * 14, 128 + Math.sin(a) * 14);
        eyeCtx.lineTo(128 + Math.cos(a) * 31, 128 + Math.sin(a) * 31);
        eyeCtx.stroke();
      }
      eyeCtx.fillStyle = '#07090d';
      eyeCtx.beginPath();
      eyeCtx.arc(128, 128, 14, 0, Math.PI * 2);
      eyeCtx.fill();
      eyeCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      eyeCtx.beginPath();
      eyeCtx.arc(119, 118, 4.2, 0, Math.PI * 2);
      eyeCtx.fill();
    },
    401,
  );

  const skinAlbedo = getOrBakeSource(
    'skinAlbedo',
    128,
    (skinCtx, rand) => {
      skinCtx.fillStyle = '#c89578';
      skinCtx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 180; i++) {
        const x = rand() * 128;
        const y = rand() * 128;
        const r = 2 + rand() * 8;
        skinCtx.fillStyle =
          i % 4 === 0
            ? 'rgba(172, 108, 86, 0.11)'
            : i % 4 === 1
              ? 'rgba(224, 178, 152, 0.1)'
              : i % 4 === 2
                ? 'rgba(128, 82, 62, 0.08)'
                : 'rgba(146, 98, 78, 0.06)';
        skinCtx.beginPath();
        skinCtx.arc(x, y, r, 0, Math.PI * 2);
        skinCtx.fill();
      }
    },
    402,
  );

  const skinHeight = getOrBakeSource(
    'skinHeight',
    128,
    (skinHCtx, rand) => {
      skinHCtx.fillStyle = '#808080';
      skinHCtx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 550; i++) {
        skinHCtx.fillStyle = i % 2 === 0 ? 'rgba(65,65,65,0.22)' : 'rgba(195,195,195,0.16)';
        skinHCtx.fillRect(rand() * 128, rand() * 128, 1.5, 1.5);
      }
    },
    403,
  );
  const skinNormal = getOrBakeNormalSource('skinNormal', skinHeight, 0.78);

  const fabricHeight = getOrBakeSource(
    'fabricHeight',
    128,
    (fabHCtx) => {
      fabHCtx.fillStyle = '#787878';
      fabHCtx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 4) {
        for (let x = 0; x < 128; x += 4) {
          const odd = ((x + y) / 4) % 2 === 0;
          fabHCtx.fillStyle = odd ? '#9e9e9e' : '#585858';
          fabHCtx.fillRect(x, y, 3, 2);
        }
      }
    },
    404,
  );
  const fabricNormal = getOrBakeNormalSource('fabricNormal', fabricHeight, 0.9);

  return { eyeAlbedo, skinAlbedo, skinNormal, fabricNormal };
}

function assembleTexturePack(reg: BakedSurfaceRegistry, maxAniso: number): ProceduralTexturePack {
  const deckAlbedo = buildThreeTextureFromSource('deckAlbedo', reg.deckAlbedo, true, 24, 24, maxAniso);
  const deckRoughness = buildThreeTextureFromSource('deckRoughness', reg.deckRoughness, false, 24, 24, maxAniso);
  const deckBump = buildThreeTextureFromSource('deckBump', reg.deckBump, false, 24, 24, maxAniso);
  const deckNormal = buildThreeTextureFromSource('deckNormal', reg.deckNormal, false, 24, 24, maxAniso);
  const rustMetalAlbedo = buildThreeTextureFromSource('rustMetalAlbedo', reg.rustMetalAlbedo, true, 4, 2, maxAniso);
  const rustMetalRoughness = buildThreeTextureFromSource('rustMetalRoughness', reg.rustMetalRoughness, false, 4, 2, maxAniso);
  const rustNormal = buildThreeTextureFromSource('rustNormal', reg.rustNormal, false, 4, 2, maxAniso);
  const armorNormal = buildThreeTextureFromSource('armorNormal', reg.armorNormal, false, 2, 2, maxAniso);
  const armorRoughness = buildThreeTextureFromSource('armorRoughness', reg.armorRoughness, false, 2, 2, maxAniso);
  const hazardAlbedo = buildThreeTextureFromSource('hazardAlbedo', reg.hazardAlbedo, true, 3, 1, maxAniso);
  const containerBump = buildThreeTextureFromSource('containerBump', reg.containerBump, false, 2, 1, maxAniso);
  const shadowDisc = buildThreeTextureFromSource('shadowDisc', reg.shadowDisc, true, 1, 1, 1, true);

  const heroArmorAlbedo = buildThreeTextureFromSource('heroArmorAlbedo', reg.heroArmorAlbedo, true, 1, 1, maxAniso);
  const heroHazardAlbedo = buildThreeTextureFromSource('heroHazardAlbedo', reg.heroHazardAlbedo, true, 1, 1, maxAniso);
  const heroArmorMetalness = buildThreeTextureFromSource('heroArmorMetalness', reg.heroArmorMetalness, false, 1, 1, maxAniso);
  const heroCarbonNormal = buildThreeTextureFromSource('heroCarbonNormal', reg.heroCarbonNormal, false, 4, 4, maxAniso);
  const heroPdaScreen = buildThreeTextureFromSource('heroPdaScreen', reg.heroPdaScreen, true, 1, 1, maxAniso);
  const eyeAlbedo = buildThreeTextureFromSource('eyeAlbedo', reg.eyeAlbedo, true, 1, 1, maxAniso);
  const skinAlbedo = buildThreeTextureFromSource('skinAlbedo', reg.skinAlbedo, true, 1, 1, maxAniso);
  const skinNormal = buildThreeTextureFromSource('skinNormal', reg.skinNormal, false, 2, 2, maxAniso);
  const fabricNormal = buildThreeTextureFromSource('fabricNormal', reg.fabricNormal, false, 4, 4, maxAniso);

  return {
    deckAlbedo,
    deckRoughness,
    deckBump,
    deckNormal,
    rustMetalAlbedo,
    rustMetalRoughness,
    rustNormal,
    armorNormal,
    armorRoughness,
    hazardAlbedo,
    containerBump,
    shadowDisc,
    heroArmorAlbedo,
    heroHazardAlbedo,
    heroArmorMetalness,
    heroCarbonNormal,
    heroPdaScreen,
    eyeAlbedo,
    skinAlbedo,
    skinNormal,
    fabricNormal,
    dispose: () => {
      deckAlbedo.dispose();
      deckRoughness.dispose();
      deckBump.dispose();
      deckNormal.dispose();
      rustMetalAlbedo.dispose();
      rustMetalRoughness.dispose();
      rustNormal.dispose();
      armorNormal.dispose();
      armorRoughness.dispose();
      hazardAlbedo.dispose();
      containerBump.dispose();
      shadowDisc.dispose();
      heroArmorAlbedo.dispose();
      heroHazardAlbedo.dispose();
      heroArmorMetalness.dispose();
      heroCarbonNormal.dispose();
      heroPdaScreen.dispose();
      eyeAlbedo.dispose();
      skinAlbedo.dispose();
      skinNormal.dispose();
      fabricNormal.dispose();
    },
  };
}

export function createProceduralTexturePack(maxAniso: number): ProceduralTexturePack {
  const reg: BakedSurfaceRegistry = {
    ...bakeDeckSources(),
    ...bakeRustAndPropSources(),
    ...bakeHeroArmorSources(),
    ...bakeCharacterAndFabricSources(),
  };
  return assembleTexturePack(reg, maxAniso);
}

const yieldToFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * Chunked asynchronous PBR texture baker with OffscreenCanvas + ImageBitmap caching
 * so UI loading progress bars stay responsive and subsequent boots are instantaneous.
 */
export async function bakeProceduralTexturesAsync(
  maxAniso: number,
  onProgress?: (fraction: number) => void,
  signal?: { cancelled: boolean },
): Promise<ProceduralTexturePack> {
  onProgress?.(0.05);
  const deck = bakeDeckSources();
  await Promise.all([
    warmBitmapCacheEntry('deckAlbedo', deck.deckAlbedo),
    warmBitmapCacheEntry('deckRoughness', deck.deckRoughness),
    warmBitmapCacheEntry('deckBump', deck.deckBump),
    warmBitmapCacheEntry('deckNormal', deck.deckNormal),
  ]);
  if (signal?.cancelled) return assembleTexturePack({ ...deck, ...bakeRustAndPropSources(), ...bakeHeroArmorSources(), ...bakeCharacterAndFabricSources() }, maxAniso);
  onProgress?.(0.3);
  await yieldToFrame();

  const rust = bakeRustAndPropSources();
  await Promise.all([
    warmBitmapCacheEntry('rustMetalAlbedo', rust.rustMetalAlbedo),
    warmBitmapCacheEntry('rustMetalRoughness', rust.rustMetalRoughness),
    warmBitmapCacheEntry('rustNormal', rust.rustNormal),
    warmBitmapCacheEntry('hazardAlbedo', rust.hazardAlbedo),
    warmBitmapCacheEntry('containerBump', rust.containerBump),
    warmBitmapCacheEntry('shadowDisc', rust.shadowDisc),
  ]);
  if (signal?.cancelled) return assembleTexturePack({ ...deck, ...rust, ...bakeHeroArmorSources(), ...bakeCharacterAndFabricSources() }, maxAniso);
  onProgress?.(0.55);
  await yieldToFrame();

  const hero = bakeHeroArmorSources();
  await Promise.all([
    warmBitmapCacheEntry('armorRoughness', hero.armorRoughness),
    warmBitmapCacheEntry('armorNormal', hero.armorNormal),
    warmBitmapCacheEntry('heroArmorAlbedo', hero.heroArmorAlbedo),
    warmBitmapCacheEntry('heroHazardAlbedo', hero.heroHazardAlbedo),
    warmBitmapCacheEntry('heroArmorMetalness', hero.heroArmorMetalness),
    warmBitmapCacheEntry('heroCarbonNormal', hero.heroCarbonNormal),
    warmBitmapCacheEntry('heroPdaScreen', hero.heroPdaScreen),
  ]);
  if (signal?.cancelled) return assembleTexturePack({ ...deck, ...rust, ...hero, ...bakeCharacterAndFabricSources() }, maxAniso);
  onProgress?.(0.8);
  await yieldToFrame();

  const char = bakeCharacterAndFabricSources();
  await Promise.all([
    warmBitmapCacheEntry('eyeAlbedo', char.eyeAlbedo),
    warmBitmapCacheEntry('skinAlbedo', char.skinAlbedo),
    warmBitmapCacheEntry('skinNormal', char.skinNormal),
    warmBitmapCacheEntry('fabricNormal', char.fabricNormal),
  ]);
  onProgress?.(1.0);

  return assembleTexturePack({ ...deck, ...rust, ...hero, ...char }, maxAniso);
}
