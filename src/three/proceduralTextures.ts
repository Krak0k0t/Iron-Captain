import * as THREE from 'three';

export interface ProceduralTexturePack {
  deckAlbedo: THREE.CanvasTexture;
  deckRoughness: THREE.CanvasTexture;
  deckBump: THREE.CanvasTexture;
  deckNormal: THREE.CanvasTexture;
  rustMetalAlbedo: THREE.CanvasTexture;
  rustMetalRoughness: THREE.CanvasTexture;
  rustNormal: THREE.CanvasTexture;
  armorNormal: THREE.CanvasTexture;
  armorRoughness: THREE.CanvasTexture;
  hazardAlbedo: THREE.CanvasTexture;
  containerBump: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  // Dedicated Hero Mk-V Exosuit PBR Maps
  heroArmorAlbedo: THREE.CanvasTexture;
  heroHazardAlbedo: THREE.CanvasTexture;
  heroArmorMetalness: THREE.CanvasTexture;
  heroCarbonNormal: THREE.CanvasTexture;
  heroPdaScreen: THREE.CanvasTexture;
  // Realistic Character Face, Eye & Cloth PBR Maps
  eyeAlbedo: THREE.CanvasTexture;
  skinAlbedo: THREE.CanvasTexture;
  skinNormal: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a greyscale height-field canvas into a tangent-space RGB normal map canvas.
 * Ensures crisp specular bevels and micro-scratches on PBR & MeshPhysicalMaterial surfaces.
 */
function heightCanvasToNormalCanvas(
  heightCanvas: HTMLCanvasElement,
  strength: number,
): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sampleH = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // 3x3 Sobel filter for smooth continuous normals
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

export function createProceduralTexturePack(maxAniso: number): ProceduralTexturePack {
  // 1. Weathered steel / wet concrete dock floor (albedo + roughness + bump + normal)
  const [deckC, deckCtx] = makeCanvas(512);
  deckCtx.fillStyle = '#202630';
  deckCtx.fillRect(0, 0, 512, 512);

  deckCtx.strokeStyle = 'rgba(10, 13, 18, 0.78)';
  deckCtx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    deckCtx.beginPath();
    deckCtx.moveTo(i, 0);
    deckCtx.lineTo(i, 512);
    deckCtx.stroke();
    deckCtx.beginPath();
    deckCtx.moveTo(0, i);
    deckCtx.lineTo(512, i);
    deckCtx.stroke();
  }
  deckCtx.fillStyle = 'rgba(212, 164, 72, 0.14)';
  deckCtx.fillRect(0, 250, 512, 10);
  deckCtx.fillRect(250, 0, 10, 512);
  deckCtx.fillStyle = 'rgba(195, 210, 230, 0.14)';
  for (let x = 8; x < 512; x += 64) {
    for (let y = 8; y < 512; y += 64) {
      deckCtx.fillRect(x, y, 2, 2);
      deckCtx.fillRect(x + 48, y + 48, 2, 2);
    }
  }

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 4 + Math.random() * 22;
    const roll = Math.random();
    if (roll < 0.32) {
      deckCtx.fillStyle = 'rgba(118, 62, 30, 0.14)';
    } else if (roll < 0.54) {
      deckCtx.fillStyle = 'rgba(32, 72, 58, 0.16)';
    } else if (roll < 0.78) {
      deckCtx.fillStyle = 'rgba(10, 14, 20, 0.22)';
    } else {
      deckCtx.fillStyle = 'rgba(130, 145, 165, 0.08)';
    }
    deckCtx.beginPath();
    deckCtx.arc(x, y, r, 0, Math.PI * 2);
    deckCtx.fill();
  }

  deckCtx.strokeStyle = 'rgba(7, 9, 13, 0.65)';
  deckCtx.lineWidth = 1.4;
  for (let c = 0; c < 14; c++) {
    let cx = Math.random() * 512;
    let cy = Math.random() * 512;
    deckCtx.beginPath();
    deckCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 44;
      cy += (Math.random() - 0.5) * 44;
      deckCtx.lineTo(cx, cy);
    }
    deckCtx.stroke();
  }

  const [roughC, roughCtx] = makeCanvas(512);
  roughCtx.fillStyle = '#bdbdbd';
  roughCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 14 + Math.random() * 38;
    const grad = roughCtx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(35, 35, 35, 0.85)');
    grad.addColorStop(1, 'rgba(185, 185, 185, 0)');
    roughCtx.fillStyle = grad;
    roughCtx.beginPath();
    roughCtx.arc(x, y, r, 0, Math.PI * 2);
    roughCtx.fill();
  }

  const [bumpC, bumpCtx] = makeCanvas(512);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, 512, 512);
  bumpCtx.strokeStyle = '#303030';
  bumpCtx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 64) {
    bumpCtx.strokeRect(i, 0, 64, 512);
    bumpCtx.strokeRect(0, i, 512, 64);
  }
  bumpCtx.fillStyle = '#d4d4d4';
  for (let x = 8; x < 512; x += 64) {
    for (let y = 8; y < 512; y += 64) {
      bumpCtx.fillRect(x, y, 3, 3);
      bumpCtx.fillRect(x + 48, y, 3, 3);
      bumpCtx.fillRect(x, y + 48, 3, 3);
      bumpCtx.fillRect(x + 48, y + 48, 3, 3);
    }
  }
  const deckNormalC = heightCanvasToNormalCanvas(bumpC, 1.45);

  // 2. Rusted Ship Hull Metal (Polina L., containers & cranes)
  const [rustC, rustCtx] = makeCanvas(256);
  rustCtx.fillStyle = '#4f5a66';
  rustCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    rustCtx.fillStyle = Math.random() < 0.65 ? 'rgba(128, 61, 28, 0.28)' : 'rgba(180, 96, 44, 0.16)';
    rustCtx.fillRect(x, y, 4 + Math.random() * 18, 8 + Math.random() * 28);
  }
  rustCtx.strokeStyle = 'rgba(20, 24, 30, 0.6)';
  rustCtx.lineWidth = 2;
  for (let y = 0; y < 256; y += 64) {
    rustCtx.beginPath();
    rustCtx.moveTo(0, y);
    rustCtx.lineTo(256, y);
    rustCtx.stroke();
  }

  const [rustRoughC, rustRoughCtx] = makeCanvas(256);
  rustRoughCtx.fillStyle = '#757575';
  rustRoughCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    rustRoughCtx.fillStyle = Math.random() < 0.5 ? '#d8d8d8' : '#4a4a4a';
    rustRoughCtx.fillRect(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 20, 6 + Math.random() * 20);
  }

  const [rustHeightC, rustHeightCtx] = makeCanvas(256);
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
  for (let i = 0; i < 200; i++) {
    rustHeightCtx.fillStyle = Math.random() < 0.5 ? '#969696' : '#656565';
    rustHeightCtx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 14, 3 + Math.random() * 10);
  }
  const rustNormalC = heightCanvasToNormalCanvas(rustHeightC, 1.35);

  // 3. Exosuit Armor Normal + Micro-Scratch Roughness Maps (512x512, seamless brushed titanium)
  const [armorHeightC, armorHeightCtx] = makeCanvas(512);
  const [armorRoughC, armorRoughCtx] = makeCanvas(512);

  // Base brushed-titanium neutral height & matte-satin painted armor roughness (avoid mirror glare)
  armorHeightCtx.fillStyle = '#828282';
  armorHeightCtx.fillRect(0, 0, 512, 512);
  armorRoughCtx.fillStyle = '#c4c4c4';
  armorRoughCtx.fillRect(0, 0, 512, 512);

  // Fine directional brushed-metal streaks
  for (let i = 0; i < 900; i++) {
    const y = Math.random() * 512;
    const x = Math.random() * 512;
    const len = 18 + Math.random() * 72;
    const bright = Math.random() < 0.5;
    armorHeightCtx.fillStyle = bright ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    armorHeightCtx.fillRect(x, y, len, 1);
    armorRoughCtx.fillStyle = bright ? 'rgba(135,135,135,0.22)' : 'rgba(218,218,218,0.2)';
    armorRoughCtx.fillRect(x, y, len, 1);
  }

  // Subtle grime & oil-wear clouding for >0.25 roughness variation
  for (let g = 0; g < 48; g++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const gr = 16 + Math.random() * 44;
    const grad = armorRoughCtx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    grad.addColorStop(0, g % 2 === 0 ? 'rgba(230,230,230,0.34)' : 'rgba(110,110,110,0.28)');
    grad.addColorStop(1, 'rgba(196,196,196,0)');
    armorRoughCtx.fillStyle = grad;
    armorRoughCtx.beginPath();
    armorRoughCtx.arc(gx, gy, gr, 0, Math.PI * 2);
    armorRoughCtx.fill();
  }

  // Diagonal battle micro-scratches: incised height grooves + worn exposed brushed metal (#888888)
  for (let s = 0; s < 160; s++) {
    const sx = Math.random() * 512;
    const sy = Math.random() * 512;
    const ang = (Math.random() - 0.5) * 1.4 - 0.35;
    const len = 10 + Math.random() * 34;
    const ex = sx + Math.cos(ang) * len;
    const ey = sy + Math.sin(ang) * len;

    armorHeightCtx.strokeStyle = 'rgba(30, 30, 30, 0.58)';
    armorHeightCtx.lineWidth = 0.8 + Math.random() * 1.0;
    armorHeightCtx.beginPath();
    armorHeightCtx.moveTo(sx, sy);
    armorHeightCtx.lineTo(ex, ey);
    armorHeightCtx.stroke();

    armorRoughCtx.strokeStyle = 'rgba(132, 132, 132, 0.72)';
    armorRoughCtx.lineWidth = 1.0 + Math.random() * 1.1;
    armorRoughCtx.beginPath();
    armorRoughCtx.moveTo(sx, sy);
    armorRoughCtx.lineTo(ex, ey);
    armorRoughCtx.stroke();
  }
  const armorNormalC = heightCanvasToNormalCanvas(armorHeightC, 1.35);

  // 3b. Dedicated Hero Mk-V PBR Maps (Seamless Brushed Alloy Albedo, Hazard Coat, Metalness, Carbon Normal, Wrist PDA)
  const [heroAlbC, heroAlbCtx] = makeCanvas(512);
  heroAlbCtx.fillStyle = '#252e3a';
  heroAlbCtx.fillRect(0, 0, 512, 512);

  // Subtle brushed alloy streaks & salt-spray weathering without grid lines
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 14 + Math.random() * 58;
    heroAlbCtx.fillStyle = Math.random() < 0.5 ? 'rgba(145, 165, 190, 0.04)' : 'rgba(10, 14, 20, 0.08)';
    heroAlbCtx.fillRect(x, y, w, 1.5);
  }
  for (let i = 0; i < 45; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const gr = 18 + Math.random() * 48;
    const grad = heroAlbCtx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    grad.addColorStop(0, i % 3 === 0 ? 'rgba(84, 46, 24, 0.14)' : 'rgba(12, 16, 24, 0.22)');
    grad.addColorStop(1, 'rgba(37, 46, 58, 0)');
    heroAlbCtx.fillStyle = grad;
    heroAlbCtx.beginPath();
    heroAlbCtx.arc(gx, gy, gr, 0, Math.PI * 2);
    heroAlbCtx.fill();
  }
  // Micro scratches exposing worn steel edges
  for (let s = 0; s < 140; s++) {
    const sx = Math.random() * 512;
    const sy = Math.random() * 512;
    const len = 8 + Math.random() * 28;
    const ang = (Math.random() - 0.5) * 1.2 - 0.3;
    heroAlbCtx.strokeStyle = Math.random() < 0.65 ? 'rgba(160, 176, 194, 0.18)' : 'rgba(12, 16, 22, 0.32)';
    heroAlbCtx.lineWidth = 1.1;
    heroAlbCtx.beginPath();
    heroAlbCtx.moveTo(sx, sy);
    heroAlbCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    heroAlbCtx.stroke();
  }

  // Hero Hazard Orange Plating Albedo (industrial matte chipped paint, no grid borders)
  const [heroHazC, heroHazCtx] = makeCanvas(512);
  heroHazCtx.fillStyle = '#bd4e14';
  heroHazCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 280; i++) {
    heroHazCtx.fillStyle = Math.random() < 0.5 ? 'rgba(72, 26, 6, 0.22)' : 'rgba(218, 114, 42, 0.12)';
    heroHazCtx.fillRect(Math.random() * 512, Math.random() * 512, 10 + Math.random() * 34, 6 + Math.random() * 24);
  }
  // Edge wear exposing bare steel under orange paint
  for (let s = 0; s < 110; s++) {
    const sx = Math.random() * 512;
    const sy = Math.random() * 512;
    heroHazCtx.strokeStyle = 'rgba(182, 196, 212, 0.34)';
    heroHazCtx.lineWidth = 1.3;
    heroHazCtx.beginPath();
    heroHazCtx.moveTo(sx, sy);
    heroHazCtx.lineTo(sx + 10 + Math.random() * 18, sy - 4 + Math.random() * 8);
    heroHazCtx.stroke();
  }

  // Hero Metalness Map (grimy matte oil patches #5c5c5c, bare brushed plating #dcdcdc, shiny scratches #f8f8f8)
  const [heroMetC, heroMetCtx] = makeCanvas(512);
  heroMetCtx.fillStyle = '#dcdcdc';
  heroMetCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const gr = 14 + Math.random() * 36;
    const grad = heroMetCtx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    grad.addColorStop(0, 'rgba(92, 92, 92, 0.48)');
    grad.addColorStop(1, 'rgba(220, 220, 220, 0)');
    heroMetCtx.fillStyle = grad;
    heroMetCtx.beginPath();
    heroMetCtx.arc(gx, gy, gr, 0, Math.PI * 2);
    heroMetCtx.fill();
  }
  for (let s = 0; s < 90; s++) {
    const sx = Math.random() * 512;
    const sy = Math.random() * 512;
    heroMetCtx.strokeStyle = '#fafafa';
    heroMetCtx.lineWidth = 1.2;
    heroMetCtx.beginPath();
    heroMetCtx.moveTo(sx, sy);
    heroMetCtx.lineTo(sx + 12 + Math.random() * 20, sy + (Math.random() - 0.5) * 10);
    heroMetCtx.stroke();
  }

  // Hero Carbon-Weave Undersuit Normal Map (256x256)
  const [carbonHeightC, carbonHeightCtx] = makeCanvas(256);
  carbonHeightCtx.fillStyle = '#686868';
  carbonHeightCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const shift = ((y / 8) % 2) * 4;
      carbonHeightCtx.fillStyle = '#a4a4a4';
      carbonHeightCtx.fillRect((x + shift) % 256, y, 4, 6);
      carbonHeightCtx.fillStyle = '#484848';
      carbonHeightCtx.fillRect((x + shift + 4) % 256, y + 2, 4, 4);
    }
  }
  const heroCarbonNormalC = heightCanvasToNormalCanvas(carbonHeightC, 1.35);

  // Hero Wrist Holo-PDA Screen Texture (256x256)
  const [pdaC, pdaCtx] = makeCanvas(256);
  pdaCtx.fillStyle = '#061822';
  pdaCtx.fillRect(0, 0, 256, 256);
  pdaCtx.strokeStyle = '#38bdf8';
  pdaCtx.lineWidth = 3;
  pdaCtx.strokeRect(10, 10, 236, 236);
  pdaCtx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  pdaCtx.lineWidth = 1;
  for (let g = 32; g < 240; g += 32) {
    pdaCtx.beginPath();
    pdaCtx.moveTo(g, 14);
    pdaCtx.lineTo(g, 242);
    pdaCtx.stroke();
    pdaCtx.beginPath();
    pdaCtx.moveTo(14, g);
    pdaCtx.lineTo(242, g);
    pdaCtx.stroke();
  }
  pdaCtx.strokeStyle = '#a3e635';
  pdaCtx.lineWidth = 3;
  pdaCtx.beginPath();
  pdaCtx.arc(92, 118, 46, 0, Math.PI * 2);
  pdaCtx.stroke();
  pdaCtx.fillStyle = '#a3e635';
  pdaCtx.fillRect(156, 56, 66, 16);
  pdaCtx.fillStyle = '#f2cb77';
  pdaCtx.fillRect(156, 88, 52, 14);
  pdaCtx.fillStyle = '#38bdf8';
  pdaCtx.fillRect(156, 118, 60, 14);
  pdaCtx.fillRect(28, 194, 200, 22);

  // 4. Hazard-striped Crane Beam
  const [hazC, hazCtx] = makeCanvas(256);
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
  for (let i = 0; i < 120; i++) {
    hazCtx.fillStyle = 'rgba(95, 52, 24, 0.25)';
    hazCtx.fillRect(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 14, 3 + Math.random() * 8);
  }

  // 5. Corrugated Container Bump
  const [contC, contCtx] = makeCanvas(128);
  contCtx.fillStyle = '#808080';
  contCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) {
    contCtx.fillStyle = '#cfcfcf';
    contCtx.fillRect(x, 0, 7, 128);
    contCtx.fillStyle = '#404040';
    contCtx.fillRect(x + 8, 0, 7, 128);
  }

  // 6. Contact Shadow Radial Disc
  const [shC, shCtx] = makeCanvas(128);
  const shGrad = shCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  shGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.28)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const shadowDisc = new THREE.CanvasTexture(shC);
  shadowDisc.colorSpace = THREE.SRGBColorSpace;

  // 7. Anatomical Eye Sclera + Iris + Pupil Albedo (iris centered at UV (0.5, 0.5) -> rotate Y +PI/2 to face -Z)
  const [eyeC, eyeCtx] = makeCanvas(256);
  eyeCtx.fillStyle = '#ece9e2';
  eyeCtx.fillRect(0, 0, 256, 256);
  // Subtle scleral warmth & micro-capillary shading near corners
  const scleraGrad = eyeCtx.createRadialGradient(128, 128, 22, 128, 128, 118);
  scleraGrad.addColorStop(0, 'rgba(248, 245, 240, 1)');
  scleraGrad.addColorStop(0.55, 'rgba(232, 225, 218, 1)');
  scleraGrad.addColorStop(1, 'rgba(186, 152, 146, 1)');
  eyeCtx.fillStyle = scleraGrad;
  eyeCtx.fillRect(0, 0, 256, 256);
  // Outer limbal ring
  eyeCtx.fillStyle = '#1c2c38';
  eyeCtx.beginPath();
  eyeCtx.arc(128, 128, 36, 0, Math.PI * 2);
  eyeCtx.fill();
  // Rich steel-amber-hazel iris gradient + radial fibers
  const irisGrad = eyeCtx.createRadialGradient(128, 128, 7, 128, 128, 33);
  irisGrad.addColorStop(0, '#6a7a42');
  irisGrad.addColorStop(0.45, '#3b6475');
  irisGrad.addColorStop(0.85, '#203c4d');
  irisGrad.addColorStop(1, '#12222d');
  eyeCtx.fillStyle = irisGrad;
  eyeCtx.beginPath();
  eyeCtx.arc(128, 128, 33, 0, Math.PI * 2);
  eyeCtx.fill();
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2;
    eyeCtx.strokeStyle = i % 2 === 0 ? 'rgba(170, 205, 216, 0.28)' : 'rgba(22, 34, 46, 0.35)';
    eyeCtx.lineWidth = 1.1;
    eyeCtx.beginPath();
    eyeCtx.moveTo(128 + Math.cos(a) * 14, 128 + Math.sin(a) * 14);
    eyeCtx.lineTo(128 + Math.cos(a) * 31, 128 + Math.sin(a) * 31);
    eyeCtx.stroke();
  }
  // Crisp pupil & subtle corneal catchlight dot
  eyeCtx.fillStyle = '#07090d';
  eyeCtx.beginPath();
  eyeCtx.arc(128, 128, 14, 0, Math.PI * 2);
  eyeCtx.fill();
  eyeCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  eyeCtx.beginPath();
  eyeCtx.arc(119, 118, 4.2, 0, Math.PI * 2);
  eyeCtx.fill();

  // 8. Weathered Human Skin Albedo & Micro-Pore Normal Map (warm realistic tone, zero plastic sheen)
  const [skinC, skinCtx] = makeCanvas(256);
  skinCtx.fillStyle = '#c89578';
  skinCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 3 + Math.random() * 14;
    skinCtx.fillStyle =
      i % 3 === 0
        ? 'rgba(172, 108, 86, 0.11)'
        : i % 3 === 1
          ? 'rgba(224, 178, 152, 0.1)'
          : 'rgba(128, 82, 62, 0.08)';
    skinCtx.beginPath();
    skinCtx.arc(x, y, r, 0, Math.PI * 2);
    skinCtx.fill();
  }
  const [skinHC, skinHCtx] = makeCanvas(256);
  skinHCtx.fillStyle = '#808080';
  skinHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    skinHCtx.fillStyle = i % 2 === 0 ? 'rgba(65,65,65,0.22)' : 'rgba(195,195,195,0.16)';
    skinHCtx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  const skinNormalC = heightCanvasToNormalCanvas(skinHC, 0.72);

  // 9. Heavy Canvas / Dockyard Parka Woven Fabric Normal Map
  const [fabHC, fabHCtx] = makeCanvas(256);
  fabHCtx.fillStyle = '#787878';
  fabHCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const odd = ((x + y) / 4) % 2 === 0;
      fabHCtx.fillStyle = odd ? '#9e9e9e' : '#585858';
      fabHCtx.fillRect(x, y, 3, 2);
    }
  }
  const fabricNormalC = heightCanvasToNormalCanvas(fabHC, 0.9);

  const deckAlbedo = finalizeTexture(deckC, true, 12, 12, maxAniso);
  const deckRoughness = finalizeTexture(roughC, false, 12, 12, maxAniso);
  const deckBump = finalizeTexture(bumpC, false, 12, 12, maxAniso);
  const deckNormal = finalizeTexture(deckNormalC, false, 12, 12, maxAniso);
  const rustMetalAlbedo = finalizeTexture(rustC, true, 3, 2, maxAniso);
  const rustMetalRoughness = finalizeTexture(rustRoughC, false, 3, 2, maxAniso);
  const rustNormal = finalizeTexture(rustNormalC, false, 3, 2, maxAniso);
  const armorNormal = finalizeTexture(armorNormalC, false, 2, 2, maxAniso);
  const armorRoughness = finalizeTexture(armorRoughC, false, 2, 2, maxAniso);
  const hazardAlbedo = finalizeTexture(hazC, true, 3, 1, maxAniso);
  const containerBump = finalizeTexture(contC, false, 2, 1, maxAniso);

  const heroArmorAlbedo = finalizeTexture(heroAlbC, true, 1, 1, maxAniso);
  const heroHazardAlbedo = finalizeTexture(heroHazC, true, 1, 1, maxAniso);
  const heroArmorMetalness = finalizeTexture(heroMetC, false, 1, 1, maxAniso);
  const heroCarbonNormal = finalizeTexture(heroCarbonNormalC, false, 4, 4, maxAniso);
  const heroPdaScreen = finalizeTexture(pdaC, true, 1, 1, maxAniso);
  const eyeAlbedo = finalizeTexture(eyeC, true, 1, 1, maxAniso);
  const skinAlbedo = finalizeTexture(skinC, true, 1, 1, maxAniso);
  const skinNormal = finalizeTexture(skinNormalC, false, 2, 2, maxAniso);
  const fabricNormal = finalizeTexture(fabricNormalC, false, 4, 4, maxAniso);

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
