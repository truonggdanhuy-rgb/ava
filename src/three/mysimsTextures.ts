import * as THREE from 'three';
import {
  getHogwartsMeta,
  HOGWARTS_HOUSE_COLORS,
  HogwartsHouse,
  MySimConfig,
  MySimHairStyle,
  MySimOutfit,
  MySimShoeStyle,
  MySimTop,
} from '../types/mysims';

function configureTex(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeat = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function scaleHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 0xff) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function drawMySimFaceCanvas(
  config: MySimConfig,
  isBlinking: boolean
): HTMLCanvasElement {
  const texSize = 512;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  // Clean warm MySims skin tone
  ctx.fillStyle = config.skinColor;
  ctx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.52;
  // Exact aspect compensation for tall rounded-cuboid head (width 0.96, height 1.02 -> 2.0 * 0.96 / 1.02)
  const vStretch = 1.88;

  // Very soft warm rosy cheek tint
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + side * 112, cy + 68);
    ctx.scale(1, vStretch * 0.78);
    const blush = ctx.createRadialGradient(0, 0, 6, 0, 0, 38);
    blush.addColorStop(0, 'rgba(232, 102, 118, 0.24)');
    blush.addColorStop(0.7, 'rgba(232, 102, 118, 0.06)');
    blush.addColorStop(1, 'rgba(232, 102, 118, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Iconic large bold MySims eyes (~21% face width each, spaced ~45% face width apart)
  const eyeX = 74;
  const eyeY = cy + 16;

  for (const side of [-1, 1]) {
    const isThisEyeWinking =
      isBlinking || (config.expression === 'wink' && side === 1);

    ctx.save();
    ctx.translate(cx + side * eyeX, eyeY);
    ctx.scale(1, vStretch);

    if (isThisEyeWinking) {
      ctx.strokeStyle = '#361E12';
      ctx.lineWidth = 8.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 6, 31, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    const eyeH = config.expression === 'surprised' ? 47 : 43;
    const eyeW = 33;

    // Pure white sclera
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(0, 0, eyeW, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Large colorful MySims iris
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, eyeW, eyeH, 0, 0, Math.PI * 2);
    ctx.clip();

    const irisX = -side * 2.5;
    const irisGrad = ctx.createLinearGradient(0, -30, 0, 34);
    irisGrad.addColorStop(0, scaleHex(config.eyeColor, 0.72));
    irisGrad.addColorStop(0.5, config.eyeColor);
    irisGrad.addColorStop(1, scaleHex(config.eyeColor, 1.24));
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(irisX, 2, 23.5, 33.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp black pupil
    ctx.fillStyle = '#181210';
    ctx.beginPath();
    ctx.ellipse(irisX, 2.5, 11.2, 17.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Classic bold MySims top-left catchlight dot
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(irisX - 8.0, -11.5, 7.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Clean full dark-brown eye outline + bold upper/outer lash line
    if (config.expression === 'cool') {
      // Crisp horizontal half-lid across upper 26% of eye (authentic image_c02c21a9.png cool look!)
      ctx.fillStyle = config.skinColor;
      ctx.beginPath();
      ctx.rect(-eyeW - 4, -eyeH - 4, (eyeW + 4) * 2, eyeH * 0.62);
      ctx.fill();

      ctx.strokeStyle = '#361E12';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, eyeW, eyeH, 0, Math.PI * 0.02, Math.PI * 0.98);
      ctx.stroke();

      ctx.lineWidth = 7.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-eyeW + 1, -eyeH * 0.38);
      ctx.lineTo(eyeW - 1, -eyeH * 0.38);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#361E12';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, eyeW, eyeH, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 8.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (side === -1) {
        ctx.ellipse(0, 0, eyeW, eyeH, 0, Math.PI * 0.90, Math.PI * 1.98);
      } else {
        ctx.ellipse(0, 0, eyeW, eyeH, 0, Math.PI * 1.02, Math.PI * 2.10);
      }
      ctx.stroke();

      if (config.bodyType === 'girl') {
        ctx.lineWidth = 5.8;
        ctx.beginPath();
        ctx.moveTo(side * (eyeW - 1), -14);
        ctx.lineTo(side * (eyeW + 8.5), -22);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

    // Crisp eyebrows sitting cleanly above the eyes
  ctx.strokeStyle = scaleHex(config.hairColor, 0.72);
  ctx.lineWidth = 8.4;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const bx = cx + side * eyeX;
    const by = eyeY - 104;
    ctx.beginPath();
    if (config.expression === 'cool') {
      ctx.moveTo(bx - side * 28, by + 6);
      ctx.quadraticCurveTo(bx, by - 16, bx + side * 30, by - 4);
    } else if (config.expression === 'surprised') {
      ctx.moveTo(bx - 26, by - 10);
      ctx.quadraticCurveTo(bx, by - 28, bx + 26, by - 10);
    } else if (config.expression === 'smirk') {
      ctx.moveTo(bx - 30, by + 10);
      ctx.quadraticCurveTo(bx, by - 10, bx + 28, by + 4);
    } else {
      ctx.moveTo(bx - 28, by + 6);
      ctx.quadraticCurveTo(bx, by - 14, bx + 28, by + 6);
    }
    ctx.stroke();
  }

  // Scattered MySims freckles across the nose bridge
  if (config.freckles) {
    ctx.fillStyle = scaleHex(config.skinColor, 0.64);
    const freckleSpots: Array<[number, number, number]> = [
      [-58, 56, 3.2],
      [-38, 66, 2.8],
      [-20, 54, 3.2],
      [-2, 64, 2.8],
      [16, 55, 3.2],
      [34, 66, 2.9],
      [52, 54, 3.2],
      [-28, 76, 2.6],
      [24, 76, 2.6],
    ];
    for (const [fx, fy, r] of freckleSpots) {
      ctx.beginPath();
      ctx.ellipse(cx + fx, cy + fy, r, r * vStretch * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Iconic MySims Cheek Decal
  if (config.cheekDecal !== 'none') {
    ctx.save();
    ctx.translate(cx - 114, cy + 72);
    ctx.scale(1, vStretch * 0.78);
    if (config.cheekDecal === 'lightning') {
      ctx.fillStyle = '#F7BC1E';
      ctx.strokeStyle = '#C97B12';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-8, -22);
      ctx.lineTo(10, -22);
      ctx.lineTo(1, -4);
      ctx.lineTo(14, -4);
      ctx.lineTo(-4, 24);
      ctx.lineTo(0, 4);
      ctx.lineTo(-12, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (config.cheekDecal === 'star') {
      ctx.fillStyle = '#F7C62E';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 19 : 8.5;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (config.cheekDecal === 'heart') {
      ctx.fillStyle = '#EA5B7B';
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.bezierCurveTo(-19, 3, -19, -14, -7, -14);
      ctx.bezierCurveTo(-1, -14, 0, -7, 0, -7);
      ctx.bezierCurveTo(0, -7, 1, -14, 7, -14);
      ctx.bezierCurveTo(19, -14, 19, 3, 0, 15);
      ctx.fill();
    }
    ctx.restore();
  }

  // Crisp classic bold MySims curved smile (matching image_c490569d, image_5e96d89e, image_0b0295ac)
  ctx.save();
  ctx.translate(cx, cy + 122);
  ctx.scale(1, vStretch);
  if (config.expression === 'surprised') {
    ctx.fillStyle = '#D96D7C';
    ctx.strokeStyle = '#361E12';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (config.expression === 'cool') {
    ctx.strokeStyle = '#361E12';
    ctx.lineWidth = 6.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(0, 16, 32, -4);
    ctx.stroke();
  } else if (config.expression === 'smirk') {
    // Classic confident MySims horizontal smirk curving up at the right corner with dimple crease
    ctx.strokeStyle = '#361E12';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, 3);
    ctx.quadraticCurveTo(6, 5, 31, -3);
    ctx.stroke();

    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(27, -7);
    ctx.quadraticCurveTo(35, -3, 33, 5);
    ctx.stroke();
  } else {
    if (config.bodyType === 'girl') {
      ctx.fillStyle = '#EF8398';
      ctx.beginPath();
      ctx.ellipse(0, 4, 24, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#361E12';
    ctx.lineWidth = 6.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.quadraticCurveTo(0, 15, 28, 0);
    ctx.stroke();
  }
  ctx.restore();

  return canvas;
}

export function createMySimHeadTextures(
  config: MySimConfig,
  maxAnisotropy: number
): { openTex: THREE.CanvasTexture; blinkTex: THREE.CanvasTexture } {
  return {
    openTex: configureTex(drawMySimFaceCanvas(config, false), maxAnisotropy),
    blinkTex: configureTex(drawMySimFaceCanvas(config, true), maxAnisotropy),
  };
}

function drawCleanChevronBand(
  ctx: CanvasRenderingContext2D,
  size: number,
  yCenter: number,
  height: number,
  toothAmp: number,
  teeth: number,
  phase: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  const step = size / (teeth * 2);
  for (let i = 0; i <= teeth * 2; i++) {
    const x = i * step;
    const isUp = i % 2 === 0;
    const y =
      yCenter -
      height * 0.5 +
      (isUp ? -toothAmp : toothAmp * 0.7) +
      Math.sin(i * 1.7 + phase) * toothAmp * 0.16;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = teeth * 2; i >= 0; i--) {
    const x = i * step;
    const isUp = i % 2 === 0;
    const y =
      yCenter +
      height * 0.5 +
      (isUp ? -toothAmp * 0.65 : toothAmp) +
      Math.cos(i * 1.5 + phase) * toothAmp * 0.16;
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createMySimHairTexture(
  hairColor: string,
  hairStyle: MySimHairStyle,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const texSize = 512;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  if (hairStyle === 'afro' || hairStyle === 'curly-wolf' || hairStyle === 'curly-afro') {
    ctx.fillStyle = hairColor;
    ctx.fillRect(0, 0, size, size);
    const isTight = hairStyle === 'curly-afro';
    const light = isTight ? shadeHex(scaleHex(hairColor, 1.24), 16) : scaleHex(hairColor, 1.2);
    const dark = scaleHex(hairColor, 0.84);
    const count = isTight ? 340 : hairStyle === 'afro' ? 240 : 180;
    for (let i = 0; i < count; i++) {
      const px = ((i * 173) % 1009) * (size / 1009);
      const py = ((i * 293) % 1013) * (size / 1013);
      const r = isTight
        ? 10 + (i % 4) * 5
        : (hairStyle === 'afro' ? 18 : 22) + (i % 5) * 8;
      ctx.fillStyle = i % 2 === 0 ? light : dark;
      ctx.globalAlpha = isTight ? 0.24 : hairStyle === 'afro' ? 0.22 : 0.18;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return configureTex(canvas, maxAnisotropy, true);
  }

  if (
    hairStyle === 'winter-reindeer-boy' ||
    hairStyle === 'winter-reindeer-girl' ||
    hairStyle === 'red-nose-reindeer'
  ) {
    // Soft plush anime/Heartopia velvet hair: subtle vertical strand shading + gentle silky halo (zero zigzag chevrons!)
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, shadeHex(scaleHex(hairColor, 1.09), 6));
    g.addColorStop(0.45, hairColor);
    g.addColorStop(1, scaleHex(hairColor, 0.86));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    for (let sx = 0; sx < size; sx += 10) {
      const wave = Math.sin(sx * 0.045) * 0.5 + 0.5;
      ctx.fillStyle = wave > 0.5 ? shadeHex(scaleHex(hairColor, 1.15), 8) : scaleHex(hairColor, 0.88);
      ctx.globalAlpha = 0.09;
      ctx.fillRect(sx, 0, 5, size);
    }
    // Ultra-soft diffused angel-ring crown gloss
    ctx.globalAlpha = 1;
    const halo = ctx.createLinearGradient(0, size * 0.20, 0, size * 0.44);
    halo.addColorStop(0, 'rgba(255, 250, 240, 0.0)');
    halo.addColorStop(0.5, 'rgba(255, 250, 240, 0.16)');
    halo.addColorStop(1, 'rgba(255, 250, 240, 0.0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, size * 0.20, size, size * 0.24);
    return configureTex(canvas, maxAnisotropy, true);
  }

  if (hairStyle === 'handsome-boy') {
    // Silky multi-strand anime/Heartopia layered hair (smooth seamless satin sheen — no harsh stripes!)
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0.0, scaleHex(hairColor, 0.84));
    g.addColorStop(0.24, shadeHex(scaleHex(hairColor, 1.05), 5));
    g.addColorStop(0.56, hairColor);
    g.addColorStop(0.86, scaleHex(hairColor, 0.82));
    g.addColorStop(1.0, scaleHex(hairColor, 0.70));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Subtle soft blended vertical hair sheen (no zebra stripes!)
    for (let sx = 0; sx < size; sx += 12) {
      const n1 = Math.sin(sx * 0.025) * 0.5 + 0.5;
      const n2 = Math.cos(sx * 0.068) * 0.5 + 0.5;
      const w = 8 + Math.round(n1 * 6);
      const grad = ctx.createLinearGradient(sx, 0, sx + w, 0);
      if (n2 > 0.48) {
        const hi = shadeHex(scaleHex(hairColor, 1.16), 10);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, hi);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 0.04 + n1 * 0.04;
      } else {
        const lo = scaleHex(hairColor, 0.74);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.5, lo);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.045 + (1 - n1) * 0.035;
      }
      ctx.fillStyle = grad;
      ctx.fillRect(sx, 0, w, size);
    }
    ctx.globalAlpha = 1;

    // Smooth horizontal anime angel-ring highlight ribbon across upper crown
    const halo = ctx.createLinearGradient(0, size * 0.16, 0, size * 0.44);
    halo.addColorStop(0.0, 'rgba(232, 240, 250, 0.0)');
    halo.addColorStop(0.36, 'rgba(232, 240, 250, 0.16)');
    halo.addColorStop(0.52, 'rgba(248, 252, 255, 0.24)');
    halo.addColorStop(0.70, 'rgba(220, 232, 245, 0.10)');
    halo.addColorStop(1.0, 'rgba(220, 232, 245, 0.0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, size * 0.16, size, size * 0.28);

    // Subtle soft cool root occlusion toward crown seam
    const rootAO = ctx.createLinearGradient(0, 0, 0, size * 0.14);
    rootAO.addColorStop(0, 'rgba(18, 22, 30, 0.24)');
    rootAO.addColorStop(1, 'rgba(18, 22, 30, 0.0)');
    ctx.fillStyle = rootAO;
    ctx.fillRect(0, 0, size, size * 0.14);

    return configureTex(canvas, maxAnisotropy, true);
  }

  if (hairStyle === 'union-spiky') {
    const tipBright = scaleHex(hairColor, 1.24);
    const midColor = hairColor;
    const shavedBrown = '#7A5433';
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, tipBright);
    grad.addColorStop(0.45, midColor);
    grad.addColorStop(0.66, shavedBrown);
    grad.addColorStop(1, '#684528');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    drawCleanChevronBand(
      ctx,
      size,
      size * 0.24,
      100,
      50,
      8,
      0.5,
      scaleHex(hairColor, 1.38),
      0.55
    );
    // Crisp spiky fade border between top hair and shaved nape/sideburns
    drawCleanChevronBand(
      ctx,
      size,
      size * 0.62,
      80,
      44,
      12,
      1.1,
      '#8D653F',
      0.72
    );
    return configureTex(canvas, maxAnisotropy, true);
  }

  // Note: flipY=true in Three.js -> canvas y=0 is uv.y=1 (crown/spike tips), canvas y=size is uv.y=0 (roots/hem)
  const isSpiky =
    hairStyle === 'spiky' ||
    hairStyle === 'spiky-star' ||
    hairStyle === 'emo-spiky' ||
    hairStyle === 'spiky-cool';

  const tipBright = isSpiky
    ? shadeHex(scaleHex(hairColor, 1.38), 18)
    : shadeHex(scaleHex(hairColor, 1.18), 10);
  const midColor = shadeHex(scaleHex(hairColor, 1.04), 4);
  const rootShade = scaleHex(hairColor, 0.82);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, tipBright);
  grad.addColorStop(0.55, midColor);
  grad.addColorStop(1, rootShade);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (isSpiky) {
    // Clean radial/crown zig-zag sheen band (lifted slightly so jet-black hair shows crisp spikes)
    drawCleanChevronBand(
      ctx,
      size,
      size * 0.24,
      110,
      58,
      7,
      0.4,
      shadeHex(scaleHex(hairColor, 1.48), 22),
      0.64
    );
    drawCleanChevronBand(
      ctx,
      size,
      size * 0.56,
      120,
      52,
      8,
      1.7,
      scaleHex(hairColor, 0.88),
      0.42
    );
    drawCleanChevronBand(
      ctx,
      size,
      size * 0.78,
      95,
      44,
      9,
      2.5,
      scaleHex(hairColor, 1.18),
      0.30
    );
  } else {
    // Silky fine hair strands + clean stylized crown sheen band
    for (let sx = 0; sx < size; sx += 18) {
      ctx.fillStyle = sx % 36 === 0 ? scaleHex(hairColor, 1.10) : scaleHex(hairColor, 0.92);
      ctx.globalAlpha = 0.14;
      ctx.fillRect(sx, 0, 8, size);
    }
    ctx.globalAlpha = 1;

    drawCleanChevronBand(
      ctx,
      size,
      size * 0.32,
      92,
      28,
      8,
      0.2,
      shadeHex(scaleHex(hairColor, 1.24), 16),
      0.36
    );
    drawCleanChevronBand(
      ctx,
      size,
      size * 0.62,
      88,
      30,
      9,
      2.1,
      scaleHex(hairColor, 1.12),
      0.22
    );
  }

  return configureTex(canvas, maxAnisotropy, true);
}

export function createHogwartsVestTexture(
  house: HogwartsHouse,
  withScarf: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const texSize = 512;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  const frontX = size * 0.5;
  const meta = HOGWARTS_HOUSE_COLORS[house];

  // Heather grey wool knit vest base
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#A5A9B1');
  grad.addColorStop(0.75, '#969AA3');
  grad.addColorStop(1, '#828791');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine cozy knit vertical ribbing across sweater vest
  for (let x = 0; x < size; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(40,44,52,0.05)';
    ctx.fillRect(x, 0, 2, size);
  }

  // Crisp double house-colored knit trim around ribbed bottom hem
  const hemY = size - 56;
  ctx.fillStyle = '#898E98';
  ctx.fillRect(0, hemY, size, 56);
  ctx.fillStyle = meta.primary;
  ctx.fillRect(0, hemY + 12, size, 12);
  ctx.fillStyle = meta.secondary;
  ctx.fillRect(0, hemY + 28, size, 10);
  // Subtle ribbed hem stitch marks
  ctx.strokeStyle = 'rgba(40,44,52,0.16)';
  ctx.lineWidth = 2;
  for (let x = 8; x < size; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, hemY + 2);
    ctx.lineTo(x, size - 2);
    ctx.stroke();
  }

  // Crisp white collared shirt V-neck insert (front center)
  ctx.fillStyle = '#F7F8FA';
  ctx.beginPath();
  ctx.moveTo(frontX - 72, 0);
  ctx.lineTo(frontX + 72, 0);
  ctx.lineTo(frontX, 178);
  ctx.closePath();
  ctx.fill();

  // Subtle folded white shirt collar crease shadow
  ctx.strokeStyle = '#D5D8DF';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(frontX - 42, 0);
  ctx.lineTo(frontX - 18, 48);
  ctx.lineTo(frontX, 34);
  ctx.lineTo(frontX + 18, 48);
  ctx.lineTo(frontX + 42, 0);
  ctx.stroke();

  // House striped tie inside V-neck
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(frontX - 16, 26);
  ctx.lineTo(frontX + 16, 26);
  ctx.lineTo(frontX + 20, 122);
  ctx.lineTo(frontX, 152);
  ctx.lineTo(frontX - 20, 122);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = meta.primary;
  ctx.fillRect(frontX - 30, 20, 60, 140);
  ctx.strokeStyle = meta.secondary;
  ctx.lineWidth = 9;
  for (let sy = 20; sy < 170; sy += 26) {
    ctx.beginPath();
    ctx.moveTo(frontX - 34, sy + 18);
    ctx.lineTo(frontX + 34, sy - 14);
    ctx.stroke();
  }
  ctx.restore();
  // Tie knot
  ctx.fillStyle = meta.tieDark;
  ctx.beginPath();
  ctx.moveTo(frontX - 14, 18);
  ctx.lineTo(frontX + 14, 18);
  ctx.lineTo(frontX + 9, 44);
  ctx.lineTo(frontX - 9, 44);
  ctx.closePath();
  ctx.fill();

  // Bold V-neck sweater vest knit border (outer dark grey -> primary -> secondary -> white edge)
  const drawVPath = () => {
    ctx.beginPath();
    ctx.moveTo(frontX - 74, -4);
    ctx.lineTo(frontX, 180);
    ctx.lineTo(frontX + 74, -4);
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#737882';
  ctx.lineWidth = 30;
  drawVPath();
  ctx.stroke();
  ctx.strokeStyle = meta.primary;
  ctx.lineWidth = 20;
  drawVPath();
  ctx.stroke();
  ctx.strokeStyle = meta.secondary;
  ctx.lineWidth = 8;
  drawVPath();
  ctx.stroke();

  // Subtle shoulder seam edge showing white short-sleeve shirt base at outer armholes
  ctx.fillStyle = '#F7F8FA';
  ctx.fillRect(0, 0, 24, 160);
  ctx.fillRect(size - 24, 0, 24, 160);

  // Crisp miniature House Crest Shield embroidered on left chest
  const bx = frontX + 66;
  const by = 228;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(bx - 24, by - 26);
  ctx.lineTo(bx + 24, by - 26);
  ctx.lineTo(bx + 24, by + 6);
  ctx.quadraticCurveTo(bx + 22, by + 28, bx, by + 36);
  ctx.quadraticCurveTo(bx - 22, by + 28, bx - 24, by + 6);
  ctx.closePath();
  ctx.fillStyle = meta.primary;
  ctx.fill();
  ctx.strokeStyle = meta.secondary;
  ctx.lineWidth = 5;
  ctx.stroke();
  // Inner stylized heraldic emblem diamond/stripe
  ctx.fillStyle = meta.secondary;
  ctx.beginPath();
  ctx.moveTo(bx, by - 14);
  ctx.lineTo(bx + 12, by + 2);
  ctx.lineTo(bx, by + 18);
  ctx.lineTo(bx - 12, by + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = meta.tieDark;
  ctx.beginPath();
  ctx.arc(bx, by + 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Soft drop shadow only under the single right-shoulder draped scarf (wearer's right = viewer's left!)
  if (withScarf) {
    const shGrad = ctx.createLinearGradient(frontX - 120, 0, frontX - 42, 0);
    shGrad.addColorStop(0, 'rgba(28, 32, 40, 0.0)');
    shGrad.addColorStop(0.25, 'rgba(28, 32, 40, 0.14)');
    shGrad.addColorStop(0.80, 'rgba(28, 32, 40, 0.14)');
    shGrad.addColorStop(1, 'rgba(28, 32, 40, 0.0)');
    ctx.fillStyle = shGrad;
    ctx.fillRect(frontX - 120, 0, 78, size);
  }

  return configureTex(canvas, maxAnisotropy);
}

/**
 * Cozy horizontal-striped wool knit texture for the seamless 3D Hogwarts scarf.
 * V runs along scarf length (0 = left collar end -> 1 = bottom front hem tip); U runs across width.
 */
export function createHogwartsScarfTexture(
  primaryHex: string,
  secondaryHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 128;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const stripeCount = 12;
  const bandH = h / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? primaryHex : secondaryHex;
    ctx.fillRect(0, Math.floor(i * bandH), w, Math.ceil(bandH) + 1);
  }

  // Subtle cozy wool knit vertical ribbing + soft rounded edge shading
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(20,24,30,0.08)';
    ctx.fillRect(x, 0, 2, h);
  }
  const edgeGrad = ctx.createLinearGradient(0, 0, w, 0);
  edgeGrad.addColorStop(0, 'rgba(18,22,28,0.22)');
  edgeGrad.addColorStop(0.14, 'rgba(255,255,255,0.06)');
  edgeGrad.addColorStop(0.5, 'rgba(255,255,255,0.10)');
  edgeGrad.addColorStop(0.86, 'rgba(255,255,255,0.04)');
  edgeGrad.addColorStop(1, 'rgba(18,22,28,0.22)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle yarn stitch ticks across stripe borders
  ctx.fillStyle = 'rgba(20,24,30,0.08)';
  for (let i = 1; i < stripeCount; i++) {
    const y = Math.floor(i * bandH);
    ctx.fillRect(0, y - 1, w, 2);
  }

  return configureTex(canvas, maxAnisotropy);
}

export function createHogwartsSkirtTexture(
  baseColor: string,
  trimColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(baseColor, 6));
  grad.addColorStop(0.85, baseColor);
  grad.addColorStop(1, shadeHex(baseColor, -14));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle dark tailored waistband seam at top
  ctx.fillStyle = shadeHex(baseColor, -26);
  ctx.fillRect(0, 0, size, 32);

  // Clean crisp vertical knife-pleat shadows matching 16 pleats around skirt!
  const pleatW = size / 16;
  for (let i = 0; i < 16; i++) {
    const px = i * pleatW;
    ctx.fillStyle = 'rgba(18, 20, 26, 0.34)';
    ctx.fillRect(px, 0, 5, size);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(px + 5, 0, 4, size);
  }

  // Signature subtle thin house-colored stripe near bottom hem (just like Heartopia ref!)
  ctx.fillStyle = trimColor;
  ctx.fillRect(0, size - 34, size, 12);

  return configureTex(canvas, maxAnisotropy);
}

export function createMySimSweaterTexture(
  outfit: MySimOutfit | MySimTop | 'fairy-dress' | 'maid-apron',
  topColor: string,
  maxAnisotropy: number,
  skinColor = '#F2C5A5'
): THREE.CanvasTexture {
  const hp = getHogwartsMeta(outfit as MySimTop);
  if (hp) {
    return createHogwartsVestTexture(hp.house, hp.withScarf, maxAnisotropy);
  }
  if (outfit === 'winter-argyle') {
    return createWinterArgyleSweaterTexture(maxAnisotropy);
  }
  if (outfit === 'winter-sweater-v1') {
    return createWinterSweaterV1Texture(maxAnisotropy);
  }
  if (outfit === 'winter-sweater-v2') {
    return createWinterSweaterV2Texture(maxAnisotropy);
  }
  if (outfit === 'handsome-sage-vest') {
    return createHandsomeSageVestTexture(topColor, maxAnisotropy);
  }
  if (outfit === 'sport-jersey-06') {
    return createSportJersey06Texture(topColor, maxAnisotropy);
  }
  if (outfit === 'frog-knit-sweater') {
    return createFrogKnitSweaterTexture(topColor, maxAnisotropy);
  }
  if (outfit === 'squid-jacket') {
    return createSquidJacketTexture(topColor, maxAnisotropy);
  }
  if (outfit === 'seal-tee') {
    return createSealTeeTexture(topColor, maxAnisotropy);
  }
  if (outfit === 'spider-hoodie') {
    return createSpiderHoodieTexture(topColor, maxAnisotropy);
  }
  if (outfit === 'luffy-vest') {
    return createLuffyVestTexture(skinColor, maxAnisotropy);
  }
  if (outfit === 'chopper-top') {
    return createChopperTopTexture(maxAnisotropy);
  }
  if (outfit === 'akatsuki-cloak') {
    return createAkatsukiCloakTexture(maxAnisotropy);
  }

  const normalized =
    outfit === 'hoodie'
      ? 'hoodie-jeans'
      : outfit === 'skater-tee'
      ? 'skater-shorts'
      : outfit;

  const texSize = 256;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(topColor, 12));
  grad.addColorStop(0.75, topColor);
  grad.addColorStop(1, shadeHex(topColor, -18));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  outfit = normalized as MySimOutfit;

  if (outfit === 'preppy-bow') {
    // Signature MySims ribbed knit waist hem band at bottom of sweater!
    const bandTop = size * 0.83;
    ctx.fillStyle = shadeHex(topColor, 8);
    ctx.fillRect(0, bandTop, size, size - bandTop);

    ctx.strokeStyle = shadeHex(topColor, -34);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, bandTop);
    ctx.lineTo(size, bandTop);
    ctx.stroke();

    for (let x = 16; x < size; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, bandTop + 4);
      ctx.lineTo(x, size - 4);
      ctx.stroke();
    }
  } else if (outfit === 'cafe-vest') {
    const frontX = size * 0.5;
    // Crisp white shirt V-neck insert at top center
    ctx.fillStyle = '#F5F2EA';
    ctx.beginPath();
    ctx.moveTo(frontX - 66, 0);
    ctx.lineTo(frontX + 66, 0);
    ctx.lineTo(frontX, 185);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = shadeHex(topColor, -36);
    ctx.lineWidth = 6;
    ctx.stroke();

    // Clean vest placket & wooden/ivory buttons
    ctx.beginPath();
    ctx.moveTo(frontX, 185);
    ctx.lineTo(frontX, size);
    ctx.stroke();
    ctx.fillStyle = '#F5EFE2';
    for (const by of [235, 315, 395]) {
      ctx.beginPath();
      ctx.arc(frontX, by, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pocket welts on lower front
    ctx.fillStyle = shadeHex(topColor, -24);
    ctx.fillRect(frontX - 115, 360, 62, 12);
    ctx.fillRect(frontX + 53, 360, 62, 12);
  } else if (outfit === 'sporty-tee') {
    // Boy sporty raglan/striped chest tee + athletic hem stripe
    ctx.fillStyle = '#F6F7FA';
    ctx.fillRect(0, 148, size, 48);
    ctx.fillStyle = shadeHex(topColor, -32);
    ctx.fillRect(0, 196, size, 16);
    ctx.fillRect(0, 132, size, 16);

    // Bold varsity star crest on front center-left
    const cx = size * 0.5 + 48;
    const cy = 266;
    ctx.fillStyle = '#F7C638';
    ctx.strokeStyle = '#36261E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 28 : 13;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Double hem athletic trim
    ctx.fillStyle = '#F6F7FA';
    ctx.fillRect(0, size - 44, size, 14);
  } else if (outfit === 'street-jacket') {
    const frontX = size * 0.5;
    // Varsity bomber jacket cream inner panel + center zip + striped rib hem
    ctx.fillStyle = '#EAE6DB';
    ctx.fillRect(frontX - 14, 0, 28, size - 68);

    ctx.strokeStyle = '#4A5162';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(frontX, 0);
    ctx.lineTo(frontX, size - 68);
    ctx.stroke();

    // Ribbed dark/cream striped bomber waistband
    const bandTop = size - 72;
    ctx.fillStyle = '#2F3644';
    ctx.fillRect(0, bandTop, size, 72);
    ctx.fillStyle = '#F4F1E8';
    ctx.fillRect(0, bandTop + 18, size, 12);
    ctx.fillRect(0, bandTop + 42, size, 12);

    // Angled side pockets + chest varsity patch
    ctx.fillStyle = '#F4F1E8';
    ctx.fillRect(frontX - 122, 310, 62, 14);
    ctx.fillRect(frontX + 60, 310, 62, 14);

    ctx.fillStyle = '#F4C63D';
    ctx.beginPath();
    ctx.arc(frontX + 64, 155, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2F3644';
    ctx.beginPath();
    ctx.arc(frontX + 64, 155, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit === 'hoodie-jeans') {
    const frontX = size * 0.5;
    // Kangaroo pocket & ribbed hem
    ctx.fillStyle = shadeHex(topColor, -14);
    ctx.fillRect(frontX - 115, 310, 230, 110);
    ctx.strokeStyle = shadeHex(topColor, -34);
    ctx.lineWidth = 4;
    ctx.strokeRect(frontX - 115, 310, 230, 110);
    // Drawstrings
    ctx.strokeStyle = '#F5F4EE';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(frontX - 24, 30);
    ctx.lineTo(frontX - 24, 155);
    ctx.moveTo(frontX + 24, 30);
    ctx.lineTo(frontX + 24, 155);
    ctx.stroke();
    // Hem
    ctx.fillStyle = shadeHex(topColor, -20);
    ctx.fillRect(0, size - 56, size, 56);
  } else if (outfit === 'union-jack') {
    const frontX = size * 0.5;
    // Deep navy shirt with crisp Union Jack across chest/front & cream shirt-tail peeks
    ctx.fillStyle = topColor;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    // Clip flag pattern around front/side area (y=115..size)
    ctx.beginPath();
    ctx.rect(frontX - 150, 96, 300, size - 96);
    ctx.clip();

    const fCx = frontX;
    const fCy = 292;
    // White diagonal cross
    ctx.strokeStyle = '#F2EFE6';
    ctx.lineWidth = 44;
    ctx.beginPath();
    ctx.moveTo(fCx - 170, fCy - 210);
    ctx.lineTo(fCx + 170, fCy + 210);
    ctx.moveTo(fCx + 170, fCy - 210);
    ctx.lineTo(fCx - 170, fCy + 210);
    ctx.stroke();

    // Red diagonal cross inside white
    ctx.strokeStyle = '#C42937';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(fCx - 170, fCy - 210);
    ctx.lineTo(fCx + 170, fCy + 210);
    ctx.moveTo(fCx + 170, fCy - 210);
    ctx.lineTo(fCx - 170, fCy + 210);
    ctx.stroke();

    // White upright + cross
    ctx.fillStyle = '#F2EFE6';
    ctx.fillRect(fCx - 30, 80, 60, size);
    ctx.fillRect(frontX - 160, fCy - 30, 320, 60);

    // Red upright + cross
    ctx.fillStyle = '#C42937';
    ctx.fillRect(fCx - 18, 80, 36, size);
    ctx.fillRect(frontX - 160, fCy - 18, 320, 36);
    ctx.restore();

    // Crisp cream-white open V-collar inset at top center
    ctx.fillStyle = '#EAE4D6';
    ctx.beginPath();
    ctx.moveTo(frontX - 58, 0);
    ctx.lineTo(frontX + 58, 0);
    ctx.lineTo(frontX + 4, 150);
    ctx.lineTo(frontX - 4, 150);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#D4CCB9';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Subtle cream undershirt hem peeks at bottom corners
    ctx.fillStyle = '#EDE8DC';
    ctx.fillRect(0, size - 16, size, 16);
    ctx.fillStyle = '#1E2D45';
    ctx.fillRect(frontX - 135, size - 16, 270, 8);
  } else if (outfit === 'striped-polo') {
    const frontX = size * 0.5;
    // Crisp white & olive-green thick horizontal rugby/polo stripes
    ctx.fillStyle = '#F3F2EC';
    ctx.fillRect(0, 0, size, size);
    const stripeColor = topColor;
    const bands: Array<[number, number]> = [
      [112, 86],
      [278, 86],
      [444, 68],
    ];
    ctx.fillStyle = stripeColor;
    for (const [y, h] of bands) {
      ctx.fillRect(0, y, size, h);
    }
    // Crisp white front polo placket & 3 tiny dark buttons
    ctx.fillStyle = '#F8F7F2';
    ctx.fillRect(frontX - 24, 0, 48, 212);
    ctx.strokeStyle = '#C9C6BA';
    ctx.lineWidth = 4;
    ctx.strokeRect(frontX - 24, 0, 48, 212);
    ctx.fillStyle = '#4B4438';
    for (const by of [62, 118, 174]) {
      ctx.beginPath();
      ctx.arc(frontX, by, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (outfit === 'fairy-dress') {
    const frontX = size * 0.5;
    // Pastel sage-green bodice with cream corset center panel & rose-pink X-lacing
    ctx.fillStyle = topColor;
    ctx.fillRect(0, 0, size, size);
    // Subtle darker sage scoop neckline rim
    ctx.strokeStyle = shadeHex(topColor, -42);
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(frontX - 110, 8);
    ctx.quadraticCurveTo(frontX, 58, frontX + 110, 8);
    ctx.stroke();

    // Cream corset center bodice panel (lower 65% of torso)
    ctx.fillStyle = '#F7F0CA';
    ctx.fillRect(frontX - 108, 195, 216, size - 195);
    ctx.strokeStyle = shadeHex(topColor, -38);
    ctx.lineWidth = 5;
    ctx.strokeRect(frontX - 108, 195, 216, size - 195);

    // Subtle pastel horizontal bodice seam
    ctx.strokeStyle = shadeHex(topColor, -28);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 195);
    ctx.lineTo(size, 195);
    ctx.stroke();

    // Cute rose-pink X-lacing down the center of the corset
    ctx.strokeStyle = '#E48EA6';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    for (const ly of [245, 318, 390]) {
      ctx.beginPath();
      ctx.moveTo(frontX - 42, ly - 26);
      ctx.lineTo(frontX + 42, ly + 26);
      ctx.moveTo(frontX + 42, ly - 26);
      ctx.lineTo(frontX - 42, ly + 26);
      ctx.stroke();
    }
    // Tiny pink eyelets
    ctx.fillStyle = '#D46E8C';
    for (const ly of [219, 271, 344, 416]) {
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(frontX + sx * 42, ly, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Cream waist belt band at very bottom of torso
    ctx.fillStyle = '#FAF6E6';
    ctx.fillRect(0, size - 54, size, 42);
    ctx.strokeStyle = '#C9BC96';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, size - 54, size, 42);
  } else if (outfit === 'star-tee') {
    const frontX = size * 0.5;
    // Bright lemon-lime tee with subtle warm hem shading
    const teeGrad = ctx.createLinearGradient(0, 0, 0, size);
    teeGrad.addColorStop(0, shadeHex(topColor, 10));
    teeGrad.addColorStop(1, shadeHex(topColor, -14));
    ctx.fillStyle = teeGrad;
    ctx.fillRect(0, 0, size, size);

    // Swooshing diagonal shooting-star comet tail (cream -> coral-orange/pink arc!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(frontX - 24, 308);
    ctx.quadraticCurveTo(frontX + 34, 198, frontX + 108, 178);
    ctx.quadraticCurveTo(frontX + 74, 244, frontX + 112, 294);
    ctx.quadraticCurveTo(frontX + 42, 290, frontX - 6, 338);
    ctx.closePath();
    const tailGrad = ctx.createLinearGradient(frontX - 20, 320, frontX + 110, 180);
    tailGrad.addColorStop(0, '#FFFDF2');
    tailGrad.addColorStop(0.45, '#FCE28B');
    tailGrad.addColorStop(0.8, '#F6A082');
    tailGrad.addColorStop(1, '#E87FA0');
    ctx.fillStyle = tailGrad;
    ctx.fill();
    ctx.strokeStyle = '#6B5836';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Inner bright swirl ribbon
    ctx.strokeStyle = '#F28E6B';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(frontX - 2, 316);
    ctx.quadraticCurveTo(frontX + 52, 250, frontX + 94, 244);
    ctx.stroke();

    // Golden-yellow 5-point shooting star on lower front-left
    const sx = frontX - 38;
    const sy = 326;
    ctx.fillStyle = '#F9DC4A';
    ctx.strokeStyle = '#5C4A28';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 44 : 20;
      const a = (i * Math.PI) / 5 - Math.PI / 2 - 0.18;
      const px = sx + Math.cos(a) * r;
      const py = sy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute tiny curl loop at lower right of comet
    ctx.strokeStyle = '#9B6B9E';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(frontX + 76, 356, 20, 0.2, Math.PI * 1.6);
    ctx.stroke();
    ctx.restore();

    // Crisp dark-charcoal backpack shoulder straps on upper front
    ctx.fillStyle = '#2B3026';
    ctx.fillRect(frontX - 118, 0, 30, 215);
    ctx.fillRect(frontX + 88, 0, 30, 215);
    ctx.fillStyle = '#525B4A';
    ctx.fillRect(frontX - 112, 0, 6, 215);
    ctx.fillRect(frontX + 94, 0, 6, 215);
  } else if (outfit === 'maid-apron') {
    const frontX = size * 0.5;
    // Soft pastel peach-pink dress bodice
    ctx.fillStyle = topColor;
    ctx.fillRect(0, 0, size, size);

    // Subtle darker rose side shading & waist sash
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, size - 48, size, 48);
    ctx.strokeStyle = '#D8CFC8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, size - 48);
    ctx.lineTo(size, size - 48);
    ctx.stroke();

    // White sweetheart-bib upper apron on front chest
    ctx.fillStyle = '#FCFAF7';
    ctx.strokeStyle = '#D2B4B2';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(frontX - 78, size - 48);
    ctx.lineTo(frontX - 88, 252);
    ctx.quadraticCurveTo(frontX - 94, 152, frontX - 40, 152);
    ctx.quadraticCurveTo(frontX, 152, frontX, 198);
    ctx.quadraticCurveTo(frontX, 152, frontX + 40, 152);
    ctx.quadraticCurveTo(frontX + 94, 152, frontX + 88, 252);
    ctx.lineTo(frontX + 78, size - 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Two tiny dark cute buttons on the white bib
    ctx.fillStyle = '#4A3A3A';
    for (const by of [282, 362]) {
      ctx.beginPath();
      ctx.arc(frontX, by, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return configureTex(canvas, maxAnisotropy);
}

export function createStripedSleeveTexture(
  stripeColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F3F2EC';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = stripeColor;
  ctx.fillRect(0, 48, size, 48);
  ctx.fillRect(0, 144, size, 48);
  return configureTex(canvas, maxAnisotropy, true);
}

/**
 * Shared pixel-knit Argyle diamond drawer faithfully matching the WINTER reference sweater!
 * Paints stepped pixel-knit diamond tiles in crimson, deep forest pine & cream with micro yarn stitches.
 */
function paintPixelArgyleGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  yTop: number,
  yBot: number,
  cols: number,
  cell: number
): void {
  const cream = '#E9DCBE';
  const creamShade = '#DFD0AE';
  const pine = '#0E4337';
  const pineHi = '#185A4B';
  const red = '#AC1D28';
  const redHi = '#C82B37';

  // Period of one repeating diamond motif (width 12 cells, height 16 cells)
  const pw = 12;
  const ph = 16;
  const rows = Math.ceil((yBot - yTop) / cell);

  for (let r = 0; r < rows; r++) {
    const py = yTop + r * cell;
    for (let c = 0; c < cols; c++) {
      const px = c * cell;
      // Offset into tile centered around (0..11, 0..15)
      const u = ((c % pw) + pw) % pw;
      const v = r;
      const vMod = v % ph;

      // Two interlocked staggered diamond layers matching the reference sweater!
      // Primary band A centered at (6, 8), secondary offset at (0, 0) & (0, 16)
      const dRedA = Math.abs(u - 6) * 1.15 + Math.abs(vMod - 8) * 0.9;
      const dPineA = Math.abs(((u + 6) % pw) - 6) * 1.15 + Math.abs(vMod - 8) * 0.9;
      const dTopPine = Math.abs(((u + 3) % pw) - 6) * 1.15 + Math.abs(vMod - 1.5) * 0.95;
      const dBotRed = Math.abs(((u + 3) % pw) - 6) * 1.15 + Math.abs(vMod - 14.5) * 0.95;

      let color = cream;
      if (dRedA < 4.5 && r >= 2) {
        color = (r + c) % 3 === 0 ? redHi : red;
      } else if (dPineA < 4.4 && r >= 2) {
        color = (r + c) % 3 === 0 ? pineHi : pine;
      } else if (dTopPine < 3.6 && r >= 1 && r <= 5) {
        // Upper neckline transition diamonds alternate green/red
        color = Math.floor(c / 6) % 2 === 0 ? pine : red;
      } else if (dBotRed < 3.9 && r >= rows - 6) {
        color = Math.floor(c / 6) % 2 === 0 ? red : pine;
      } else if (r < 2) {
        color = cream;
      } else {
        // Crisp tiny argyle cross-stitch flecks inside cream diamonds!
        const fleck = (u === 3 || u === 9) && (vMod === 3 || vMod === 13);
        const midFleck = (u === 6 && (vMod === 0 || vMod === 15)) || ((u === 0 || u === 6) && vMod === 7);
        if (fleck) color = pine;
        else if (midFleck && r >= 3) color = creamShade;
        else if ((r + c) % 2 === 0) color = '#EFE4CA';
      }

      ctx.fillStyle = color;
      ctx.fillRect(px, py, cell + 0.5, cell + 0.5);

      // Subtle knit-stitch vertical yarn groove
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(px, py, 1, cell);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(px + Math.floor(cell * 0.5), py, 1, cell);
    }
  }
}

export function createWinterArgyleSweaterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // 1. Cream-ivory knitted sweater base
  ctx.fillStyle = '#E9DCBE';
  ctx.fillRect(0, 0, w, h);

  // 2. Fine cozy yarn knit across cream upper yoke (y: 0..108)
  for (let x = 0; x < w; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(130, 108, 72, 0.08)' : 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x, 0, 2, 112);
  }
  // Tiny stepped forest-pine border dashes along upper yoke edge just like reference
  const yokeCell = 8;
  for (let c = 0; c < w / yokeCell; c++) {
    if (c % 6 === 2) {
      ctx.fillStyle = '#0F4338';
      ctx.fillRect(c * yokeCell, 88, yokeCell, yokeCell);
      ctx.fillRect((c - 1) * yokeCell, 96, yokeCell, yokeCell);
      ctx.fillRect((c + 1) * yokeCell, 96, yokeCell, yokeCell);
    } else if (c % 6 === 5) {
      ctx.fillStyle = '#AC1D28';
      ctx.fillRect(c * yokeCell, 92, yokeCell, yokeCell);
    }
  }

  // 3. Bold pixel-knit Argyle diamonds wrapping chest, sides & back (y: 100..448)
  paintPixelArgyleGrid(ctx, w, 100, 448, 64, 8);

  // 4. Deep forest-pine ribbed bottom hem band (y: 448..512)
  ctx.fillStyle = '#0E3C33';
  ctx.fillRect(0, 448, w, 64);
  for (let x = 0; x < w; x += 10) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(x, 452, 3, 60);
    ctx.fillStyle = 'rgba(120, 195, 170, 0.12)';
    ctx.fillRect(x + 4, 452, 2, 60);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(0, 446, w, 4);

  // 5. Subtle wrap-around ambient shoulder/side shading so knit feels plump & 3D
  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(0,0,0,0.08)');
  shade.addColorStop(0.18, 'rgba(255,255,255,0.05)');
  shade.addColorStop(0.84, 'rgba(0,0,0,0.0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  return configureTex(canvas, maxAnisotropy, true);
}

export function createWinterArgyleSleeveTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#E9DCBE';
  ctx.fillRect(0, 0, w, h);

  // Full wrapping pixel-knit diamond argyle down sleeve (y: 0..212)
  paintPixelArgyleGrid(ctx, w, 0, 214, 32, 8);

  // Thick forest-pine ribbed wrist cuff (y: 214..256)
  ctx.fillStyle = '#0E3C33';
  ctx.fillRect(0, 214, w, 42);
  for (let x = 0; x < w; x += 8) {
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(x, 218, 2, 38);
    ctx.fillStyle = 'rgba(120,195,170,0.14)';
    ctx.fillRect(x + 3, 218, 2, 38);
  }
  return configureTex(canvas, maxAnisotropy, true);
}

// Helper: paint subtle vertical cozy knitted-yarn stitch texture across canvas
function paintCozyKnitBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseHex: string,
  darkAlpha = 0.055,
  lightAlpha = 0.22
): void {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Fine vertical knitted yarn wales + tiny staggered V-stitch shimmer
  const step = 4;
  for (let x = 0; x < w; x += step) {
    ctx.fillStyle = x % 8 === 0 ? `rgba(110, 102, 118, ${darkAlpha})` : `rgba(255, 255, 255, ${lightAlpha})`;
    ctx.fillRect(x, 0, 1.5, h);
  }
  for (let y = 0; y < h; y += 6) {
    ctx.fillStyle = 'rgba(130, 120, 138, 0.028)';
    ctx.fillRect(0, y, w, 1.2);
  }
}

// Helper: paint plush vertical-ribbed turtleneck/hem/cuff band
function paintRibbedKnitBand(
  ctx: CanvasRenderingContext2D,
  w: number,
  yTop: number,
  bandH: number,
  baseHex: string,
  shadowRgba: string,
  highlightRgba: string,
  ribStep = 10
): void {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, yTop, w, bandH);
  for (let x = 0; x < w; x += ribStep) {
    ctx.fillStyle = shadowRgba;
    ctx.fillRect(x, yTop + 2, Math.max(2, Math.floor(ribStep * 0.28)), bandH - 2);
    ctx.fillStyle = highlightRgba;
    ctx.fillRect(x + Math.floor(ribStep * 0.35), yTop + 2, Math.max(2, Math.floor(ribStep * 0.25)), bandH - 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, yTop, w, 3);
}

// Helper: draw crisp pixel-knit sprite with subtle vertical stitch shading
function paintPixelSprite(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  palette: Record<string, string>,
  originX: number,
  originY: number,
  cellW: number,
  cellH: number
): void {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const color = palette[ch];
      if (!color) continue;
      const px = originX + c * cellW;
      const py = originY + r * cellH;
      ctx.fillStyle = color;
      ctx.fillRect(px, py, cellW + 0.35, cellH + 0.35);
      // Soft knitted yarn micro-highlight inside each stitch cell
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(px + cellW * 0.45, py, 1, cellH);
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(px, py + cellH - 1, cellW, 1);
    }
  }
}

export function createWinterSweaterRibTexture(
  baseHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const isLight = baseHex.toUpperCase() > '#C0C0C0';
  paintRibbedKnitBand(
    ctx,
    w,
    0,
    h,
    baseHex,
    isLight ? 'rgba(130,126,142,0.19)' : 'rgba(65,6,18,0.28)',
    isLight ? 'rgba(255,255,255,0.45)' : 'rgba(255,196,208,0.16)',
    10
  );
  return configureTex(canvas, maxAnisotropy, true);
}

// Exact UV aspect-ratio compensation so knitted pixels render as true 1:1 squares on 3D torso/sleeves:
// Torso front chest circumference ~0.804 vs height ~0.284 -> 2.83x horizontal UV stretch!
// Sleeve circumference ~0.302 vs height ~0.205 -> 1.47x horizontal UV stretch!
const TORSO_UV_ASPECT = 2.83;
const SLEEVE_UV_ASPECT = 1.47;

export function createWinterSweaterV1Texture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // 1. Snow-white cozy knitted sweater base
  paintCozyKnitBase(ctx, w, h, '#F7F7F9', 0.045, 0.28);

  const red = '#B9162B';
  const midRed = '#D4485A';
  const pink = '#E3949F';
  const paletteV1: Record<string, string> = {
    R: red,
    D: midRed,
    P: pink,
  };

  // True-square pixel dot on 3D chest
  const drawSqDot = (cx: number, cy: number, cw = 2.6, col = red) => {
    const ch = cw * TORSO_UV_ASPECT;
    ctx.fillStyle = col;
    ctx.fillRect(cx - cw * 0.5, cy - ch * 0.5, cw, ch);
  };
  // True-square '+' cross stitch on 3D chest
  const drawSqPlus = (cx: number, cy: number, cw = 2.2, col = red) => {
    const ch = cw * TORSO_UV_ASPECT;
    ctx.fillStyle = col;
    ctx.fillRect(cx - cw * 0.5, cy - ch * 1.5, cw, ch * 3);
    ctx.fillRect(cx - cw * 1.5, cy - ch * 0.5, cw * 3, ch);
  };

  // 2. Curved Fair Isle upper yoke: scattered top dots, '+' cross row, vertical dash row
  for (let i = 0; i < 24; i++) {
    const x = 11 + i * (w / 24);
    const curveY = Math.round(Math.cos(((x - 256) / 256) * Math.PI) * 18);
    if (i % 3 === 1) drawSqDot(x, 60 - curveY, 2.2, red);
    drawSqPlus(x, 96 - curveY, 2.0, red);
    // Vertical short stitch dashes directly underneath
    ctx.fillStyle = red;
    ctx.fillRect(x - 5, 128 - curveY, 2.0, 14);
    ctx.fillRect(x + 3, 128 - curveY, 2.0, 14);
  }

  // 3. Two symmetric forward-facing pixel-knit reindeer heads (1:1 true square stitches matching image_567bf40b.png)
  const reindeerRows = [
    '..R.......R..',
    '.R.R..R..R.R.',
    'R..R.RRR.R..R',
    '.RR.R.R.R.RR.',
    '..RRRR.RRRR..',
    '...RR...RR...',
    'P.R.RRRRR.R.P',
    '.PPRRRRRRRPP.',
    '.PRR.RRR.RRP.',
    '..PRRRRRRRP..',
    '...PDRRRDP...',
    '...PRRRRRP...',
    '...PRRRRRP...',
    '....RRRRR....',
    '....PRRRP....',
  ];
  const cellW = 3.1;
  const cellH = cellW * TORSO_UV_ASPECT;
  const spriteW = reindeerRows[0].length * cellW;
  // Front chest left & right symmetric pair (centered snugly around x = 256)
  paintPixelSprite(ctx, reindeerRows, paletteV1, 256 - 29 - spriteW * 0.5, 180, cellW, cellH);
  paintPixelSprite(ctx, reindeerRows, paletteV1, 256 + 29 - spriteW * 0.5, 180, cellW, cellH);

  // Subtle flanking tiny dashes between & outside the two reindeer
  for (const dy of [196, 250]) {
    drawSqDot(250, dy, 2.2, pink);
    drawSqDot(262, dy, 2.2, pink);
  }
  drawSqDot(198, 254, 2.4, red);
  drawSqDot(314, 254, 2.4, red);
  drawSqDot(202, 178, 2.0, pink);
  drawSqDot(310, 178, 2.0, pink);

  // Back side subtle mirrored reindeer pair so sweater looks rich 360°
  const bCellW = 2.8;
  const bCellH = bCellW * TORSO_UV_ASPECT;
  const bSpriteW = reindeerRows[0].length * bCellW;
  paintPixelSprite(ctx, reindeerRows, paletteV1, 30 - bSpriteW * 0.5, 186, bCellW, bCellH);
  paintPixelSprite(ctx, reindeerRows, paletteV1, 482 - bSpriteW * 0.5, 186, bCellW, bCellH);

  // 4. Two slightly larger crisp '+' crosses below inner chest edge
  drawSqPlus(241, 336, 2.5, red);
  drawSqPlus(271, 336, 2.5, red);
  drawSqPlus(15, 336, 2.3, red);
  drawSqPlus(497, 336, 2.3, red);

  // 5. Continuous full-wrap alternating pixel sawtooth / dotted border band
  for (let x = 0; x < w; x += 6) {
    const high = Math.floor(x / 6) % 2 === 0;
    drawSqDot(x + 2, high ? 366 : 374, 2.3, red);
    if (x % 36 === 18) drawSqDot(x + 2, 404, 2.4, red);
  }

  // 6. Plush snow-white vertical-ribbed bottom hem with sparse tiny crimson dots
  paintRibbedKnitBand(
    ctx,
    w,
    444,
    68,
    '#F2F2F5',
    'rgba(145,140,156,0.18)',
    'rgba(255,255,255,0.45)',
    10
  );
  for (let x = 22; x < w; x += 48) {
    drawSqDot(x, 464, 2.3, red);
    drawSqDot((x + 24) % w, 492, 2.3, red);
  }

  // Soft 3D wrap lighting
  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(0,0,0,0.04)');
  shade.addColorStop(0.22, 'rgba(255,255,255,0.04)');
  shade.addColorStop(0.84, 'rgba(0,0,0,0.0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.10)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  return configureTex(canvas, maxAnisotropy, true);
}

export function createWinterSweaterV1SleeveTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  paintCozyKnitBase(ctx, w, h, '#F7F7F9', 0.045, 0.28);

  const red = '#B9162B';
  const pink = '#E3949F';
  const midRed = '#D4485A';

  // Upper shoulder vertical knit stripes (red & rose alternating ribs)
  for (let x = 0; x < w; x += 8) {
    const mod = (x / 8) % 4;
    if (mod === 0 || mod === 2) {
      ctx.fillStyle = red;
      ctx.fillRect(x, 8, 4.0, 42);
    } else if (mod === 1) {
      ctx.fillStyle = pink;
      ctx.fillRect(x, 12, 4.0, 36);
    }
  }

  // Upper & lower diagonal pixel border framing mid-sleeve chevron motif (true 1:1 square ratio)
  const dotW = 4.2;
  const dotH = dotW * SLEEVE_UV_ASPECT;
  for (let x = 0; x < w; x += 12) {
    ctx.fillStyle = red;
    ctx.fillRect(x, 58, dotW, dotH);
    ctx.fillRect(x + 6, 65, dotW, dotH);
    ctx.fillRect(x, 134, dotW, dotH);
    ctx.fillRect(x + 6, 127, dotW, dotH);
  }

  // Bold mid-sleeve Fair Isle crimson winged snowflake/leaf motif wrapping arm
  const motif = [
    '....R....',
    '..R.RR.R.',
    '.RRDRRDRR',
    'PRRRRRRRP',
    '.PRRRRRP.',
    '..R.R.R..',
  ];
  const pal = { R: red, D: midRed, P: pink };
  const mcW = 5.2;
  const mcH = mcW * SLEEVE_UV_ASPECT;
  for (let i = 0; i < 4; i++) {
    paintPixelSprite(ctx, motif, pal, i * 64 + 9, 78, mcW, mcH);
  }

  // Sparse tiny red pixel dots on clean white forearm
  for (let x = 22; x < w; x += 58) {
    ctx.fillStyle = red;
    ctx.fillRect(x, 168, dotW, dotH);
    ctx.fillRect((x + 30) % w, 194, dotW * 0.85, dotH * 0.85);
  }

  // White ribbed cuff with sparse tiny red dots
  paintRibbedKnitBand(
    ctx,
    w,
    210,
    46,
    '#F2F2F5',
    'rgba(145,140,156,0.20)',
    'rgba(255,255,255,0.45)',
    8
  );
  for (let x = 28; x < w; x += 64) {
    ctx.fillStyle = red;
    ctx.fillRect(x, 228, dotW, dotH);
  }

  return configureTex(canvas, maxAnisotropy, true);
}

export function createWinterSweaterV2Texture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // 1. Pure crisp snow-white knitted base
  paintCozyKnitBase(ctx, w, h, '#FAF9FB', 0.04, 0.30);

  const palV2: Record<string, string> = {
    A: '#7A5445', // antler brown
    a: '#A07C6D', // antler soft highlight
    R: '#C0253B', // festive crimson red
    r: '#DC707E', // soft rose knit blend
    G: '#2C9154', // elf hat kelly green
    g: '#62B682', // soft mint knit blend
    W: '#FFFFFF', // snow white
    B: '#BE7F65', // warm caramel reindeer fur
    b: '#DDA48B', // light caramel cheek/muzzle
    d: '#593B31', // dark cocoa paw/outline
    P: '#E9B3B8', // pastel pink inner ear
    K: '#2B1B18', // happy squinting eyes
  };

  // True-square pixel snowflakes on 3D chest
  const snowStar = [
    '..r..',
    '.rRr.',
    'rRRRr',
    '.rRr.',
    '..r..',
  ];
  const snowCross = [
    '..R..',
    '..r..',
    'Rr.rR',
    '..r..',
    '..R..',
  ];
  const scW = 2.6;
  const scH = scW * TORSO_UV_ASPECT;

  // Upper chest snowflakes (left, center, right) matching image_c64580ea.png
  paintPixelSprite(ctx, snowCross, palV2, 206, 56, scW, scH);
  paintPixelSprite(ctx, snowStar, palV2, 256 - 2.5 * scW, 88, scW, scH);
  paintPixelSprite(ctx, snowCross, palV2, 294, 58, scW, scH);
  // Subtle flanking tiny square dot flecks
  ctx.fillStyle = '#DC707E';
  for (const [dx, dy] of [
    [224, 48],
    [232, 108],
    [276, 108],
    [290, 48],
    [194, 114],
    [318, 114],
    [52, 86],
    [456, 86],
  ]) {
    ctx.fillRect(dx, dy, 2.2, 2.2 * TORSO_UV_ASPECT);
  }
  // Upper back delicate snowflakes
  paintPixelSprite(ctx, snowStar, palV2, 26, 98, scW * 0.9, scH * 0.9);
  paintPixelSprite(ctx, snowStar, palV2, 474, 98, scW * 0.9, scH * 0.9);

  // Lower left/right peeking snowflake sprigs beside waist
  paintPixelSprite(ctx, snowCross, palV2, 188, 344, scW, scH);
  paintPixelSprite(ctx, snowCross, palV2, 312, 344, scW, scH);

  // 2. Hero front-center chibi reindeer wearing red/green checkerboard beanie! (25 cols × 26 rows)
  // Exact 1:1 true square pixel stitches matching image_c64580ea.png with ZERO horizontal stretching!
  const heroReindeerRows = [
    '..a..A.............A..a..',
    '..AA.A.............A.AA..',
    '..AAA.A....RRR....A.AAA..',
    '...AAA.A..RRRRR..A.AAA...',
    '..aAAAA....RRR....AAAAa..',
    '....AAAA..GWGWG..AAAA....',
    '...AAA.A.WGWGWGW.A.AAA...',
    '....AA...GWGWGWG...AA....',
    '....AA...WGWGWGW...AA....',
    '.....AA.RRRRRRRRR.AA.....',
    '.....AARRRRRRRRRRRAA.....',
    'AAA...ARRRRRRRRRRRA...AAA',
    'APPA..ARRRRRRRRRRRA..APPA',
    'APPPAAABBBBBBBBBBBAAAPPPA',
    '.APPABBBBBBWBBBBBBBAPPA..',
    '..AAABBBBBWWWBBBBBBAAA...',
    '...BBBBBBBW.WBBBBBBB.....',
    '...BBBBBBBBWBBBBBBBB.....',
    '...BKKBBBBBBBBBBBKKB.....',
    '...BbbBBKKBBBKKBBbbB.....',
    '..BBBBbBBbWWBbBBbBBBB....',
    '..dBBBbBBbRRRbbBBbBBd....',
    '..dBBBBBBbRRRbBBBBBBd....',
    '..ddBBBbbBRRRbbbBBBdd....',
    '..dddBBbbB.R.BbbBBddd....',
    '...dddBBb.....bBBddd.....',
  ];
  const hCellH = 11.2; // 26 * 11.2 = 291px tall (y: 148..439, nicely above hem!)
  const hCellW = hCellH / TORSO_UV_ASPECT; // ~3.96px wide -> TRUE 1:1 SQUARE pixels on 3D chest!
  const heroW = heroReindeerRows[0].length * hCellW;
  const heroX = 256 - heroW * 0.5;
  const heroY = 148;
  paintPixelSprite(ctx, heroReindeerRows, palV2, heroX, heroY, hCellW, hCellH);

  // 3. Plush snow-white vertical-ribbed bottom hem (y: 452..512)
  paintRibbedKnitBand(
    ctx,
    w,
    452,
    60,
    '#F5F4F8',
    'rgba(145,140,156,0.18)',
    'rgba(255,255,255,0.48)',
    10
  );

  // Soft 3D wrap shading
  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(0,0,0,0.03)');
  shade.addColorStop(0.24, 'rgba(255,255,255,0.05)');
  shade.addColorStop(0.84, 'rgba(0,0,0,0.0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.09)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  return configureTex(canvas, maxAnisotropy, true);
}

export function createWinterSweaterV2SleeveTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Pure snow-white plush knit sleeve
  paintCozyKnitBase(ctx, w, h, '#FAF9FB', 0.04, 0.30);

  // Bold crimson-red ribbed wrist cuff matching collar (y: 206..256)
  paintRibbedKnitBand(
    ctx,
    w,
    206,
    50,
    '#C0253B',
    'rgba(65,6,18,0.30)',
    'rgba(255,196,208,0.16)',
    8
  );

  return configureTex(canvas, maxAnisotropy, true);
}

export function createWinterCorduroyPantsTexture(
  baseHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Rich vertical velvety corduroy wale ribs
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = 'rgba(28, 16, 10, 0.28)';
    ctx.fillRect(x, 0, 2, h);
    ctx.fillStyle = 'rgba(255, 224, 198, 0.11)';
    ctx.fillRect(x + 2, 0, 2, h);
  }

  // Deep forest-pine waistband strip peeking along very top
  ctx.fillStyle = '#144238';
  ctx.fillRect(0, 0, w, 24);
  for (let x = 0; x < w; x += 8) {
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.fillRect(x, 0, 2, 24);
  }

  // Soft warm bottom hem seam shadow
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(0,0,0,0.12)');
  grad.addColorStop(0.25, 'rgba(0,0,0,0.0)');
  grad.addColorStop(0.88, 'rgba(0,0,0,0.06)');
  grad.addColorStop(1, 'rgba(22,12,8,0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  return configureTex(canvas, maxAnisotropy, true);
}

export function createWinterPleatSkirtTexture(
  baseHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Soft wool micro-weave
  for (let y = 0; y < size; y += 6) {
    ctx.fillStyle = 'rgba(255, 240, 222, 0.05)';
    ctx.fillRect(0, y, size, 2);
  }

  // Crisp 16 box pleats matching the cocoa-brown winter mini skirt
  const pleatW = size / 16;
  for (let i = 0; i < 16; i++) {
    const px = i * pleatW;
    ctx.fillStyle = 'rgba(42, 24, 14, 0.34)';
    ctx.fillRect(px, 0, 5, size);
    ctx.fillStyle = 'rgba(255, 232, 210, 0.09)';
    ctx.fillRect(px + 6, 0, 6, size);
  }

  // Subtle dark cocoa waistband & neat stitched bottom hem
  ctx.fillStyle = shadeHex(baseHex, -26);
  ctx.fillRect(0, 0, size, 28);
  ctx.fillStyle = 'rgba(244, 228, 206, 0.28)';
  ctx.fillRect(0, size - 18, size, 2);
  ctx.fillStyle = shadeHex(baseHex, -22);
  ctx.fillRect(0, size - 12, size, 12);

  return configureTex(canvas, maxAnisotropy);
}

export function createDeerEarPlaidTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Soft sage/olive-cream winter tartan matching the boy's deer ear lining
  ctx.fillStyle = '#B8BA9E';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = 'rgba(98, 108, 78, 0.42)';
    ctx.fillRect(x, 0, 12, size);
    ctx.fillStyle = 'rgba(242, 236, 214, 0.55)';
    ctx.fillRect(x + 20, 0, 4, size);
  }
  for (let y = 0; y < size; y += 32) {
    ctx.fillStyle = 'rgba(98, 108, 78, 0.38)';
    ctx.fillRect(0, y, size, 12);
    ctx.fillStyle = 'rgba(242, 236, 214, 0.50)';
    ctx.fillRect(0, y + 20, size, 4);
  }

  return configureTex(canvas, maxAnisotropy);
}

export function createSmoothDressSkirtTexture(
  kind: 'fairy-dress' | 'maid-apron',
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const frontX = size * 0.5;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(baseColor, 6));
  grad.addColorStop(0.85, baseColor);
  grad.addColorStop(1, shadeHex(baseColor, -18));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Very gentle soft A-line vertical fold shading
  for (let x = 0; x < size; x += 64) {
    ctx.fillStyle = 'rgba(0,0,0,0.045)';
    ctx.fillRect(x, 0, 10, size);
  }

  if (kind === 'fairy-dress') {
    // Crisp soft darker sage hem border & cream lace scallop trim
    ctx.fillStyle = shadeHex(baseColor, -34);
    ctx.fillRect(0, size - 34, size, 10);
    ctx.fillStyle = '#F7F3E6';
    ctx.fillRect(0, size - 24, size, 24);
    ctx.fillStyle = '#DDD2B6';
    for (let x = 0; x < size; x += 32) {
      ctx.beginPath();
      ctx.arc(x + 16, size - 24, 10, 0, Math.PI, true);
      ctx.fill();
    }
  } else {
    // Cleanly integrated white scalloped hem & sweetheart apron panel painted right onto skirt UV (zero clipping!)
    ctx.fillStyle = '#FCFAF7';
    ctx.fillRect(0, size - 48, size, 48);
    ctx.strokeStyle = '#DFC4C4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, size - 48);
    ctx.lineTo(size, size - 48);
    ctx.stroke();

    // Soft lace eyelet scallop dots along bottom hem
    ctx.fillStyle = '#ECD4D4';
    for (let x = 16; x < size; x += 32) {
      ctx.beginPath();
      ctx.arc(x, size - 24, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp white rounded front apron panel with subtle soft drop shadow
    ctx.fillStyle = 'rgba(130, 72, 78, 0.14)';
    ctx.beginPath();
    ctx.moveTo(frontX - 118, 0);
    ctx.lineTo(frontX + 118, 0);
    ctx.lineTo(frontX + 118, size - 130);
    ctx.quadraticCurveTo(frontX + 118, size - 70, frontX + 60, size - 70);
    ctx.lineTo(frontX - 60, size - 70);
    ctx.quadraticCurveTo(frontX - 118, size - 70, frontX - 118, size - 130);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FCFAF7';
    ctx.strokeStyle = '#DFC4C4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(frontX - 110, 0);
    ctx.lineTo(frontX + 110, 0);
    ctx.lineTo(frontX + 110, size - 136);
    ctx.quadraticCurveTo(frontX + 110, size - 80, frontX + 54, size - 80);
    ctx.lineTo(frontX - 54, size - 80);
    ctx.quadraticCurveTo(frontX - 110, size - 80, frontX - 110, size - 136);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small pleated lace trim edge along apron border
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.setLineDash([10, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small rounded pocket on the lower-right of the apron with a sweet rose heart!
    const px = frontX + 52;
    const py = 232;
    ctx.fillStyle = '#FFF9F4';
    ctx.strokeStyle = '#E5B2A8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(px - 38, py);
    ctx.lineTo(px + 38, py);
    ctx.lineTo(px + 38, py + 42);
    ctx.quadraticCurveTo(px + 38, py + 82, px, py + 82);
    ctx.quadraticCurveTo(px - 38, py + 82, px - 38, py + 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heart inside pocket
    const hx = px;
    const hy = py + 42;
    ctx.fillStyle = '#EB7C8D';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 18);
    ctx.bezierCurveTo(hx - 22, hy + 2, hx - 24, hy - 18, hx - 9, hy - 18);
    ctx.bezierCurveTo(hx - 2, hy - 18, hx, hy - 10, hx, hy - 10);
    ctx.bezierCurveTo(hx, hy - 10, hx + 2, hy - 18, hx + 9, hy - 18);
    ctx.bezierCurveTo(hx + 24, hy - 18, hx + 22, hy + 2, hx, hy + 18);
    ctx.fill();
  }

  return configureTex(canvas, maxAnisotropy);
}

/**
 * Unified watertight shoe UV texture (u = around foot: 0.5 front toe, 0/1 heel; v = height: 0 sole bottom -> 1 collar top).
 */
export function createUnifiedShoeTexture(
  style: MySimShoeStyle,
  primaryHex: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isMary = style.startsWith('mary-jane');
  const isCanvasSneaker =
    style === 'sneaker-bw' ||
    style === 'sneaker-pink' ||
    style === 'sneaker-yellow' ||
    style === 'sneaker-mint';
  const isWhiteSneaker = style === 'sneaker-white';
  const isStrapSneaker = style === 'sneaker-strap';
  const isPlaid = style === 'slipon-plaid';
  const isLoafer = style === 'loafer-brown';
  const isChelsea = style === 'chelsea-boot';
  const isWinterSneaker = style === 'winter-cream-sneaker';
  const isWinterSlipper = style === 'winter-ruffle-slide';
  const isBataSage = style === 'bata-sage';
  const isSport06 = style === 'sneaker-sport-06';

  // Canvas y=0 -> UV v=1 (top collar), canvas y=h -> UV v=0 (sole bottom)
  const soleTopY =
    isMary || isLoafer || isChelsea || isWinterSlipper
      ? Math.round(h * 0.72)
      : isSport06
      ? Math.round(h * 0.62)
      : Math.round(h * 0.68);

  // 1. Upper material base
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, w, soleTopY);

  if (isPlaid) {
    // Cozy beige Burberry-inspired gingham/plaid canvas slip-on!
    ctx.fillStyle = '#EFE7D9';
    ctx.fillRect(0, 0, w, soleTopY);
    for (let x = 0; x < w; x += 48) {
      ctx.fillStyle = 'rgba(176, 152, 126, 0.34)';
      ctx.fillRect(x, 0, 14, soleTopY);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(x + 24, 0, 5, soleTopY);
    }
    for (let y = 0; y < soleTopY; y += 36) {
      ctx.fillStyle = 'rgba(176, 152, 126, 0.34)';
      ctx.fillRect(0, y, w, 10);
      ctx.fillStyle = 'rgba(118, 92, 68, 0.16)';
      ctx.fillRect(0, y + 18, w, 3);
    }
  } else if (isCanvasSneaker || isWhiteSneaker) {
    // Subtle vertical canvas shading
    const uGrad = ctx.createLinearGradient(0, 0, 0, soleTopY);
    uGrad.addColorStop(0, shadeHex(primaryHex, 10));
    uGrad.addColorStop(1, shadeHex(primaryHex, -12));
    ctx.fillStyle = uGrad;
    ctx.fillRect(0, 0, w, soleTopY);

    if (isCanvasSneaker) {
      // Crisp curved white rubber toe cap centered at u=0.5 (front toe!)
      ctx.fillStyle = '#F7F8FA';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, soleTopY, w * 0.17, soleTopY * 0.62, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(60, 64, 72, 0.18)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Side contrast white stitching arcs
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      for (const sd of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + sd * 92, soleTopY - 8);
        ctx.quadraticCurveTo(w * 0.5 + sd * 124, soleTopY - 72, w * 0.5 + sd * 190, 22);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  } else if (isStrapSneaker) {
    // Sleek white platform sneaker with matte black rear heel patch
    ctx.fillStyle = '#F5F6F8';
    ctx.fillRect(0, 0, w, soleTopY);
    ctx.fillStyle = '#2B2E34';
    ctx.fillRect(0, 0, w * 0.13, soleTopY * 0.65);
    ctx.fillRect(w * 0.87, 0, w * 0.13, soleTopY * 0.65);
  } else if (isLoafer || isMary) {
    // Smooth glossy leather upper highlight band across toe box
    const lGrad = ctx.createLinearGradient(0, 0, 0, soleTopY);
    lGrad.addColorStop(0, shadeHex(primaryHex, 14));
    lGrad.addColorStop(0.55, primaryHex);
    lGrad.addColorStop(1, shadeHex(primaryHex, -12));
    ctx.fillStyle = lGrad;
    ctx.fillRect(0, 0, w, soleTopY);

    if (isLoafer) {
      // Crisp moc-toe apron stitching around front toe
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(w * 0.5, soleTopY * 0.52, w * 0.13, soleTopY * 0.32, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (isChelsea) {
    const bGrad = ctx.createLinearGradient(0, 0, 0, soleTopY);
    bGrad.addColorStop(0, shadeHex(primaryHex, 12));
    bGrad.addColorStop(1, shadeHex(primaryHex, -16));
    ctx.fillStyle = bGrad;
    ctx.fillRect(0, 0, w, soleTopY);
    // Neat dark elastic side gore patches on left & right sides (u=0.25 and u=0.75)
    ctx.fillStyle = '#2B2624';
    ctx.fillRect(w * 0.19, 8, w * 0.11, soleTopY * 0.56);
    ctx.fillRect(w * 0.70, 8, w * 0.11, soleTopY * 0.56);
  } else if (isWinterSneaker) {
    // Cozy cream-white winter sneaker with warm taupe suede mudguard & golden collar piping!
    ctx.fillStyle = '#F0ECE4';
    ctx.fillRect(0, 0, w, soleTopY);
    // Soft rounded suede toe panel
    ctx.fillStyle = '#DED6C8';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, soleTopY, w * 0.21, soleTopY * 0.58, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // Subtle golden-ochre padded collar trim line
    ctx.fillStyle = '#C9A252';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 14, w, 6);
  } else if (isWinterSlipper) {
    // Plush warm taupe-beige winter slipper with subtle suede shading
    const sGrad = ctx.createLinearGradient(0, 0, 0, soleTopY);
    sGrad.addColorStop(0, '#D4BDA6');
    sGrad.addColorStop(0.55, '#C4AA91');
    sGrad.addColorStop(1, '#AE9278');
    ctx.fillStyle = sGrad;
    ctx.fillRect(0, 0, w, soleTopY);
  } else if (isBataSage) {
    // Crisp low-top classic canvas Bata sneaker matching the sage-green knit vest!
    const uGrad = ctx.createLinearGradient(0, 0, 0, soleTopY);
    uGrad.addColorStop(0, shadeHex(primaryHex, 14));
    uGrad.addColorStop(0.65, primaryHex);
    uGrad.addColorStop(1, shadeHex(primaryHex, -16));
    ctx.fillStyle = uGrad;
    ctx.fillRect(0, 0, w, soleTopY);

    // Fine woven canvas crosshatch texture (eliminates plastic/clay look!)
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, soleTopY);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(35,48,32,0.06)';
    for (let y = 0; y < soleTopY; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Crisp cream-white padded collar rim & subtle heel counter stripe
    ctx.fillStyle = '#F7F8FA';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillStyle = shadeHex(primaryHex, -24);
    ctx.fillRect(0, 14, w, 4);
    ctx.fillStyle = '#F4F6F4';
    ctx.fillRect(0, 18, w * 0.05, soleTopY - 18);
    ctx.fillRect(w * 0.95, 18, w * 0.05, soleTopY - 18);

    // Iconic curved white rubber Bata shell toe cap at u=0.5 (front toe)
    ctx.fillStyle = '#F8F9FA';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, soleTopY + 2, w * 0.165, soleTopY * 0.56, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 86, 68, 0.24)';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Fine toe cap ribbed bump arc
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, soleTopY + 2, w * 0.145, soleTopY * 0.44, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Tailored double contrast white stitch seams along both sides
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + sd * 84, soleTopY - 6);
      ctx.quadraticCurveTo(w * 0.5 + sd * 114, soleTopY - 78, w * 0.5 + sd * 176, 18);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Crisp silver ventilation eyelets on inner/outer side panels
    for (const sd of [-1, 1]) {
      for (const exOff of [104, 128]) {
        ctx.fillStyle = '#DDE2DC';
        ctx.beginPath();
        ctx.arc(w * 0.5 + sd * exOff, soleTopY - 26, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4B5549';
        ctx.beginPath();
        ctx.arc(w * 0.5 + sd * exOff, soleTopY - 26, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (isSport06) {
    // Dynamic multi-panel chunky athletic running sneaker (Mono Mood Sport 06)
    ctx.fillStyle = '#1E2025';
    ctx.fillRect(0, 0, w, soleTopY);

    // Fine breathable athletic mesh diamond dots
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 14; y < soleTopY - 6; y += 8) {
      const off = (y / 8) % 2 === 0 ? 0 : 4;
      for (let x = off; x < w; x += 8) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Bright crisp white padded inner collar rim
    ctx.fillStyle = '#F5F7F9';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillStyle = '#3B3F48';
    ctx.fillRect(0, 16, w, 5);

    // Structured charcoal-slate synthetic mudguard wrapping toe & heel
    ctx.fillStyle = '#33363E';
    ctx.fillRect(0, soleTopY - 26, w, 26);
    ctx.beginPath();
    ctx.ellipse(w * 0.5, soleTopY, w * 0.16, soleTopY * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Sweeping sporty white & silver speed chevrons along left & right flanks
    for (const sd of [-1, 1]) {
      ctx.strokeStyle = '#ECEFF2';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + sd * 68, soleTopY - 28);
      ctx.quadraticCurveTo(w * 0.5 + sd * 126, soleTopY - 56, w * 0.5 + sd * 188, soleTopY - 12);
      ctx.stroke();

      ctx.strokeStyle = '#A8B0BC';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + sd * 82, soleTopY - 16);
      ctx.quadraticCurveTo(w * 0.5 + sd * 136, soleTopY - 36, w * 0.5 + sd * 194, 34);
      ctx.stroke();

      // Subtle lime-olive sport accent ticks (exact nod to the Heartopia sneaker!)
      ctx.strokeStyle = '#C9D66A';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + sd * 66, 26);
      ctx.lineTo(w * 0.5 + sd * 82, 42);
      ctx.stroke();
    }

    // White heel bumper & reflective rear stripe
    ctx.fillStyle = '#ECEFF2';
    ctx.fillRect(0, soleTopY - 50, w * 0.045, 30);
    ctx.fillRect(w * 0.955, soleTopY - 50, w * 0.045, 30);
  }

  // 2. Seamless Chunky Sole Wall (fused into the EXACT same mesh — ZERO gap ever!)
  if (isMary) {
    ctx.fillStyle = style === 'mary-jane-cream' ? '#B99878' : '#1E1D21';
    ctx.fillRect(0, soleTopY, w, h - soleTopY);
    // Crisp subtle top welt seam line
    ctx.fillStyle = style === 'mary-jane-cream' ? '#D6C2A8' : '#433F46';
    ctx.fillRect(0, soleTopY - 3, w, 5);
  } else if (isLoafer || isChelsea) {
    ctx.fillStyle = '#2B1F19';
    ctx.fillRect(0, soleTopY, w, h - soleTopY);
    ctx.fillStyle = '#A8825D';
    ctx.fillRect(0, soleTopY - 3, w, 5);
  } else if (isStrapSneaker) {
    ctx.fillStyle = '#2A2C32';
    ctx.fillRect(0, soleTopY, w, h - soleTopY);
    ctx.fillStyle = '#DFE2E6';
    ctx.fillRect(0, soleTopY - 3, w, 6);
  } else if (isWinterSneaker) {
    // Cream-taupe chunky rounded platform sole
    ctx.fillStyle = '#E6DFD3';
    ctx.fillRect(0, soleTopY, w, h - soleTopY);
    ctx.fillStyle = '#BFA992';
    ctx.fillRect(0, soleTopY + 12, w, 12);
    ctx.fillStyle = '#A48D76';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, soleTopY - 2, w, 4);
  } else if (isWinterSlipper) {
    // Soft plush caramel-taupe sole skirt under ruffled trim
    ctx.fillStyle = '#9D7F66';
    ctx.fillRect(0, soleTopY, w, h - soleTopY);
    ctx.fillStyle = '#7D624C';
    ctx.fillRect(0, h - 14, w, 14);
  } else if (isBataSage) {
    // Slim crisp vulcanized white rubber Bata sole + matching sage foxing stripe + warm gum bottom
    ctx.fillStyle = '#F7F8FA';
    ctx.fillRect(0, soleTopY, w, h - soleTopY);
    ctx.fillStyle = shadeHex(primaryHex, -22);
    ctx.fillRect(0, soleTopY + 8, w, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, soleTopY + 26, w, 3);
    ctx.fillStyle = '#B89A74';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = 'rgba(40,48,38,0.14)';
    ctx.fillRect(0, soleTopY - 2, w, 3);
  } else if (isSport06) {
    // Chunky sculpted white athletic midsole with bold charcoal-black contour pods & grippy black tread!
    ctx.fillStyle = '#F4F5F7';
    ctx.fillRect(0, soleTopY, w, h - soleTopY);
    // Athletic midsole sculpting grooves
    ctx.fillStyle = '#D5D9DF';
    ctx.fillRect(0, soleTopY + 12, w, 8);
    // Dark contoured stabilizer pods along heel & mid-foot sides
    ctx.fillStyle = '#25272C';
    ctx.fillRect(0, soleTopY + 28, w * 0.16, h - soleTopY - 28);
    ctx.fillRect(w * 0.84, soleTopY + 28, w * 0.16, h - soleTopY - 28);
    ctx.fillRect(w * 0.28, soleTopY + 38, w * 0.10, h - soleTopY - 38);
    ctx.fillRect(w * 0.62, soleTopY + 38, w * 0.10, h - soleTopY - 38);
    // Aggressive black rubber outsole tread bottom rim
    ctx.fillStyle = '#1B1D21';
    ctx.fillRect(0, h - 22, w, 22);
    for (let x = 0; x < w; x += 28) {
      ctx.fillStyle = '#363942';
      ctx.fillRect(x, h - 16, 12, 10);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, soleTopY - 2, w, 4);
  } else {
    // Clean white rubber platform sneaker sole with subtle classic foxing stripe + warm gum bottom rim
    ctx.fillStyle = '#F7F8FA';
    ctx.fillRect(0, soleTopY, w, h - soleTopY);
    ctx.fillStyle = isWhiteSneaker ? '#D8DCE2' : '#454850';
    ctx.fillRect(0, soleTopY + 5, w, 5);
    ctx.fillStyle = '#B89674';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, soleTopY - 2, w, 4);
  }

  return configureTex(canvas, maxAnisotropy);
}

export function createSlideStrapTexture(
  baseHex: string,
  stripeHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);
  // 3 bold sporty parallel white stripes running lengthwise across the strap!
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 22, w, 16);
  ctx.fillRect(0, 56, w, 16);
  ctx.fillRect(0, 90, w, 16);
  return configureTex(canvas, maxAnisotropy);
}

export function createMascotOnesieTorsoTexture(
  bodyColor: string,
  bellyColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(bodyColor, 8));
  grad.addColorStop(1, shadeHex(bodyColor, -10));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Big soft plush oval belly patch centered on front (+Z -> x = size * 0.5)
  ctx.fillStyle = bellyColor;
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.62, 52, 74, 0, 0, Math.PI * 2);
  ctx.fill();

  return configureTex(canvas, maxAnisotropy);
}

export function createMascotDenimBibTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const texSize = 256;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const frontX = size * 0.5;
  // Orange plush shirt base visible around upper chest & sides
  ctx.fillStyle = '#EA9A3E';
  ctx.fillRect(0, 0, size, size);

  // Subtle white crew undershirt rim at very top front
  ctx.fillStyle = '#F4F1EA';
  ctx.beginPath();
  ctx.ellipse(frontX, 16, 62, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#EA9A3E';
  ctx.beginPath();
  ctx.ellipse(frontX, 2, 54, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Blue denim overalls bib front + back wrap + lower waist
  ctx.fillStyle = '#3C6C99';
  ctx.fillRect(frontX - 96, 98, 192, size - 98);
  // Overalls back panel & waist wrap
  ctx.fillRect(0, size * 0.56, size, size * 0.44);

  // Two shoulder straps from top over to bib
  ctx.fillStyle = '#36638E';
  ctx.fillRect(frontX - 96, 0, 34, 118);
  ctx.fillRect(frontX + 62, 0, 34, 118);

  // Soft denim seam highlights & cross-stitch texture
  ctx.strokeStyle = '#6A94BD';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(frontX - 90, 104, 180, size - 110);
  ctx.setLineDash([]);

  // Chest bib pocket
  ctx.fillStyle = '#345F88';
  ctx.strokeStyle = '#739CC2';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(frontX - 44, 160);
  ctx.lineTo(frontX + 44, 160);
  ctx.lineTo(frontX + 44, 232);
  ctx.lineTo(frontX, 260);
  ctx.lineTo(frontX - 44, 232);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Waistband + center yellow button + hip pockets
  ctx.fillStyle = '#315A82';
  ctx.fillRect(0, 336, size, 38);
  ctx.strokeStyle = '#7AA2C7';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 336, size - 4, 38);

  // Two top yellow overall buttons
  ctx.fillStyle = '#ECC93A';
  ctx.strokeStyle = '#A6831B';
  ctx.lineWidth = 3;
  for (const bx of [frontX - 79, frontX + 79]) {
    ctx.beginPath();
    ctx.arc(bx, 118, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Center waist yellow button
  ctx.beginPath();
  ctx.arc(frontX, 355, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hip pocket outlines
  ctx.strokeStyle = '#7AA2C7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(frontX - 108, 376);
  ctx.lineTo(frontX - 66, 456);
  ctx.lineTo(frontX - 108, 464);
  ctx.moveTo(frontX + 108, 376);
  ctx.lineTo(frontX + 66, 456);
  ctx.lineTo(frontX + 108, 464);
  ctx.stroke();

  return configureTex(canvas, maxAnisotropy);
}

export function createMascotPuppyHoodTopTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const texSize = 512;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EEA147';
  ctx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  // White eye patches on front-top crown of the puppy hood
  for (const side of [-1, 1]) {
    const ex = cx + side * 98;
    const ey = size * 0.45;
    ctx.fillStyle = '#F7F1E5';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 58, 48, side * 0.16, 0, Math.PI * 2);
    ctx.fill();

    // Cute brown iris ring & white highlight dot
    ctx.fillStyle = '#7C4518';
    ctx.beginPath();
    ctx.arc(ex - side * 8, ey + 4, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2B1607';
    ctx.beginPath();
    ctx.arc(ex - side * 8, ey + 4, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - side * 14, ey - 3, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute embroidered brown puppy nose + `:3` / W mouth near front rim
  const ny = size * 0.62;
  ctx.fillStyle = '#4E290F';
  ctx.beginPath();
  ctx.ellipse(cx, ny, 24, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4E290F';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, ny + 12);
  ctx.lineTo(cx, ny + 30);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx - 22, ny + 26, 22, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 22, ny + 26, 22, 0.15, Math.PI - 0.15);
  ctx.stroke();

  return configureTex(canvas, maxAnisotropy);
}

export function createMySimPlaidSkirtTexture(
  bottomColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const texSize = 256;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  ctx.fillStyle = bottomColor;
  ctx.fillRect(0, 0, size, size);

  const lightStripe = shadeHex(bottomColor, 56);
  const darkStripe = shadeHex(bottomColor, -28);

  // Horizontal gingham stripes
  for (let y = 0; y < size; y += 64) {
    ctx.fillStyle = lightStripe;
    ctx.globalAlpha = 0.52;
    ctx.fillRect(0, y, size, 28);
    ctx.fillStyle = darkStripe;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, y + 32, size, 10);
  }

  // Vertical gingham stripes + pleat shadows
  for (let x = 0; x < size; x += 44) {
    ctx.fillStyle = lightStripe;
    ctx.globalAlpha = 0.48;
    ctx.fillRect(x, 0, 18, size);

    ctx.fillStyle = 'rgba(60, 20, 35, 0.22)';
    ctx.globalAlpha = 1;
    ctx.fillRect(x - 3, 0, 4, size);
  }

  return configureTex(canvas, maxAnisotropy);
}

export function createMySimShoeLaceTexture(
  shoeColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = shoeColor;
  ctx.fillRect(0, 0, size, size);

  // White tongue center + MySims criss-cross laces
  ctx.fillStyle = '#F2F4F7';
  ctx.fillRect(size * 0.22, size * 0.08, size * 0.56, size * 0.84);

  ctx.strokeStyle = shadeHex(shoeColor, -42);
  ctx.lineWidth = 6;
  ctx.strokeRect(size * 0.22, size * 0.08, size * 0.56, size * 0.84);

  ctx.strokeStyle = '#B8C4D0';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  for (const ly of [72, 128, 184]) {
    ctx.beginPath();
    ctx.moveTo(size * 0.26, ly - 18);
    ctx.lineTo(size * 0.74, ly + 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size * 0.74, ly - 18);
    ctx.lineTo(size * 0.26, ly + 18);
    ctx.stroke();
  }

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  for (const ly of [72, 128, 184]) {
    ctx.beginPath();
    ctx.moveTo(size * 0.26, ly - 18);
    ctx.lineTo(size * 0.74, ly + 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size * 0.74, ly - 18);
    ctx.lineTo(size * 0.26, ly + 18);
    ctx.stroke();
  }

  return configureTex(canvas, maxAnisotropy);
}

export function createMySimRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const texSize = 256;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const cx = size * 0.5;
  const cy = size * 0.5;

  // Exact concentric MySims Dressing Room rug rings (olive -> yellow -> coral-orange -> gold!)
  const rings: Array<[number, string]> = [
    [252, '#7D8B2E'],
    [214, '#E5BE35'],
    [154, '#DE6932'],
    [94, '#E7BF37'],
  ];

  for (const [r, color] of rings) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTex(canvas, maxAnisotropy);
}

export function createTerracottaFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const texSize = 256;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  ctx.fillStyle = '#5B3829';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const step = size / tiles;
  const tones = ['#774734', '#6E4130', '#7D4B37', '#693D2D'];

  for (let row = 0; row < tiles; row++) {
    for (let col = 0; col < tiles; col++) {
      ctx.fillStyle = tones[(row * 3 + col) % tones.length];
      ctx.fillRect(col * step + 5, row * step + 5, step - 10, step - 10);
      ctx.strokeStyle = 'rgba(255,215,180,0.08)';
      ctx.lineWidth = 3;
      ctx.strokeRect(col * step + 8, row * step + 8, step - 16, step - 16);
    }
  }

  const tex = configureTex(canvas, maxAnisotropy, true);
  tex.repeat.set(4, 4);
  return tex;
}

export function createMirrorGlassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const texSize = 256;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#7FB2CE');
  grad.addColorStop(0.5, '#6B9FB9');
  grad.addColorStop(1, '#5889A3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Soft diagonal studio window reflection across mirror glass
  ctx.fillStyle = 'rgba(235, 248, 255, 0.18)';
  ctx.beginPath();
  ctx.moveTo(size * 0.15, 0);
  ctx.lineTo(size * 0.42, 0);
  ctx.lineTo(size * 0.12, size);
  ctx.lineTo(0, size);
  ctx.closePath();
  ctx.fill();

  return configureTex(canvas, maxAnisotropy);
}

export function createNoelBeanieTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich festive crimson knit base with gentle crown-to-brim warmth
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#DF2E3B');
  grad.addColorStop(0.6, '#C81E2B');
  grad.addColorStop(1, '#A61521');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Vertical ribbed cable-knit stripes + subtle V-stitch marks
  const cols = 16;
  const colW = size / cols;
  for (let c = 0; c < cols; c++) {
    const x = c * colW;
    ctx.fillStyle = c % 2 === 0 ? 'rgba(255, 165, 170, 0.14)' : 'rgba(90, 8, 16, 0.22)';
    ctx.fillRect(x, 0, colW * 0.52, size);
    ctx.strokeStyle = 'rgba(255, 220, 220, 0.16)';
    ctx.lineWidth = 1.4;
    for (let y = 6; y < size; y += 12) {
      ctx.beginPath();
      ctx.moveTo(x + 2, y);
      ctx.lineTo(x + colW * 0.5, y + 6);
      ctx.lineTo(x + colW - 2, y);
      ctx.stroke();
    }
  }

  // Festive Nordic cream-white trim band near lower rim (above the fleece cuff)
  ctx.fillStyle = 'rgba(130, 12, 22, 0.45)';
  ctx.fillRect(0, 174, size, 48);

  // Top & bottom dotted stitch rows
  ctx.fillStyle = '#FFF7EE';
  for (let x = 8; x < size; x += 16) {
    ctx.fillRect(x - 2.5, 180, 5, 4);
    ctx.fillRect(x - 2.5, 212, 5, 4);
  }

  // Repeating stylized snowflakes & small diamonds along the band
  for (let i = 0; i < 4; i++) {
    const sx = i * 64 + 32;
    const sy = 198;
    ctx.strokeStyle = '#FFF9F2';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 9, sy);
    ctx.lineTo(sx + 9, sy);
    ctx.moveTo(sx, sy - 9);
    ctx.lineTo(sx, sy + 9);
    ctx.moveTo(sx - 6, sy - 6);
    ctx.lineTo(sx + 6, sy + 6);
    ctx.moveTo(sx - 6, sy + 6);
    ctx.lineTo(sx + 6, sy - 6);
    ctx.stroke();

    // Small golden diamond between snowflakes
    const dx = i * 64;
    ctx.fillStyle = '#F7DFAB';
    ctx.beginPath();
    ctx.moveTo(dx, sy - 6);
    ctx.lineTo(dx + 6, sy);
    ctx.lineTo(dx, sy + 6);
    ctx.lineTo(dx - 6, sy);
    ctx.closePath();
    ctx.fill();
  }

  const tex = configureTex(canvas, maxAnisotropy, true);
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

export function createFleeceCuffTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, size, size);

  // Soft chunky vertical knit ribs
  for (let x = 0; x < size; x += 12) {
    ctx.fillStyle = 'rgba(218, 206, 192, 0.36)';
    ctx.fillRect(x, 0, 4, size);
  }
  // Plush fuzzy stipple puffs
  for (let i = 0; i < 160; i++) {
    const px = (i * 73) % size;
    const py = (i * 139) % size;
    const r = 4 + (i % 5) * 2.2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(232,223,210,0.32)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = configureTex(canvas, maxAnisotropy, true);
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Tailored pastel sage-green knit vest over crisp white collared shirt, brown necktie,
 * delicate botanical diamond embroidery, olive jacquard V-neck trim & peeking shirt hem!
 * (Matches Bộ Boy điển trai reference artwork with high-craft yarn shading.)
 */
export function createHandsomeSageVestTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const frontX = size * 0.5;
  const vestHex = baseColor || '#A6BDA3';
  const trimDark = shadeHex(scaleHex(vestHex, 0.58), -6);
  const trimMid = shadeHex(scaleHex(vestHex, 0.78), 2);
  const vineCol = shadeHex(scaleHex(vestHex, 0.88), 10);
  const creamEmbro = '#F0EFE2';

  // 1. Soft ribbed knit vest base with subtle vertical lighting volume
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(vestHex, 10));
  grad.addColorStop(0.55, vestHex);
  grad.addColorStop(1, shadeHex(vestHex, -10));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine cozy vertical knit columns (subtle yarn texture — NOT flat clay!)
  for (let x = 0; x < size; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(42,58,40,0.06)';
    ctx.fillRect(x, 0, 2, size);
  }
  for (let y = 0; y < size; y += 10) {
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, y, size, 1);
  }

  // 2. Delicate pixel-jacquard floral & vine diamond embroidery across front & back
  const drawBotanicalTile = (cx: number, cy: number) => {
    // Soft olive-sage vertical vine stems
    ctx.fillStyle = vineCol;
    ctx.globalAlpha = 0.58;
    ctx.fillRect(cx - 2, cy - 28, 4, 56);
    ctx.fillRect(cx - 10, cy - 12, 8, 4);
    ctx.fillRect(cx + 2, cy + 4, 8, 4);
    // Tiny stepped cream blossom floret
    ctx.fillStyle = creamEmbro;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(cx - 3, cy - 10, 6, 6);
    ctx.fillRect(cx - 9, cy - 4, 6, 6);
    ctx.fillRect(cx + 3, cy - 4, 6, 6);
    ctx.fillRect(cx - 3, cy + 2, 6, 6);
    // Warm soft gold dot center
    ctx.fillStyle = '#E0CE78';
    ctx.fillRect(cx - 2, cy - 3, 4, 4);
    // Small diamond accent
    ctx.fillStyle = trimMid;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(cx - 26, cy + 16, 4, 4);
    ctx.fillRect(cx + 22, cy - 20, 4, 4);
    ctx.globalAlpha = 1;
  };
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      const cx = col * 64 + (row % 2 === 0 ? 32 : 0);
      const cy = 112 + row * 84;
      if (row <= 1 && Math.abs(cx - frontX) < 62) continue;
      drawBotanicalTile(cx, cy);
    }
  }

  // 3. Tailored ribbed bottom vest hem (y: 422..468) with alternating sage & olive stripes
  const hemY = 422;
  ctx.fillStyle = trimMid;
  ctx.fillRect(0, hemY, size, 46);
  for (let x = 0; x < size; x += 12) {
    ctx.fillStyle = x % 24 === 0 ? shadeHex(vestHex, 8) : trimDark;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(x, hemY + 4, 5, 38);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(35,46,32,0.20)';
  ctx.fillRect(0, hemY - 2, size, 4);

  // 4. Crisp peeking white dress-shirt bottom hem under the vest (y: 468..512)!
  ctx.fillStyle = '#F7F8FA';
  ctx.fillRect(0, 468, size, 44);
  const shirtShade = ctx.createLinearGradient(0, 468, 0, 512);
  shirtShade.addColorStop(0, 'rgba(70,80,75,0.18)');
  shirtShade.addColorStop(0.35, 'rgba(255,255,255,0.0)');
  shirtShade.addColorStop(1, 'rgba(130,136,142,0.16)');
  ctx.fillStyle = shirtShade;
  ctx.fillRect(0, 468, size, 44);

  // 5. Crisp white collared shirt V-neck insert (front center)
  ctx.fillStyle = '#F9FAFB';
  ctx.beginPath();
  ctx.moveTo(frontX - 66, 0);
  ctx.lineTo(frontX + 66, 0);
  ctx.lineTo(frontX, 204);
  ctx.closePath();
  ctx.fill();

  // Subtle folded shirt collar crease shading
  ctx.strokeStyle = 'rgba(120,128,136,0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(frontX - 38, 2);
  ctx.lineTo(frontX - 18, 48);
  ctx.lineTo(frontX, 32);
  ctx.lineTo(frontX + 18, 48);
  ctx.lineTo(frontX + 38, 2);
  ctx.stroke();

  // 6. Warm taupe-brown knotted necktie peeking cleanly down inside the V-neck
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(frontX - 13, 28);
  ctx.lineTo(frontX + 13, 28);
  ctx.lineTo(frontX + 18, 160);
  ctx.lineTo(frontX, 188);
  ctx.lineTo(frontX - 18, 160);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#735C50';
  ctx.fillRect(frontX - 24, 24, 48, 170);
  // Subtle diagonal silk twill sheen
  ctx.strokeStyle = 'rgba(255,244,230,0.14)';
  ctx.lineWidth = 4;
  for (let sy = 16; sy < 196; sy += 16) {
    ctx.beginPath();
    ctx.moveTo(frontX - 26, sy + 14);
    ctx.lineTo(frontX + 26, sy - 14);
    ctx.stroke();
  }
  ctx.restore();
  // Tie knot
  ctx.fillStyle = '#5C483E';
  ctx.beginPath();
  ctx.moveTo(frontX - 13, 18);
  ctx.lineTo(frontX + 13, 18);
  ctx.lineTo(frontX + 9, 44);
  ctx.lineTo(frontX - 9, 44);
  ctx.closePath();
  ctx.fill();

  // 7. Olive-moss jacquard knit trim bordering the V-neck (alternating dark-olive & cream check!)
  const drawVBorder = (lineW: number, color: string, dash: number[] = []) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(frontX - 68, -2);
    ctx.lineTo(frontX, 206);
    ctx.lineTo(frontX + 68, -2);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  drawVBorder(28, trimMid);
  drawVBorder(16, trimDark, [10, 10]);
  drawVBorder(6, creamEmbro, [5, 15]);

  // 8. Center front cardigan button placket down from bottom of V-neck to vest hem
  ctx.fillStyle = 'rgba(56, 72, 52, 0.14)';
  ctx.fillRect(frontX - 10, 210, 20, 212);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(frontX - 1, 210, 2, 212);

  // Subtle buttonhole shadows for the 3 3D gold square buttons!
  for (const by of [258, 318, 378]) {
    ctx.fillStyle = 'rgba(35,44,30,0.34)';
    ctx.fillRect(frontX - 9, by - 9, 18, 18);
  }

  // Crisp white shoulder armhole trim peeking neatly at left/right seams
  ctx.fillStyle = '#F7F8FA';
  ctx.fillRect(0, 0, 20, 130);
  ctx.fillRect(size - 20, 0, 20, 130);

  // Gentle side/shoulder ambient depth shading
  const sideGrad = ctx.createLinearGradient(0, 0, size, 0);
  sideGrad.addColorStop(0.0, 'rgba(36,48,34,0.14)');
  sideGrad.addColorStop(0.18, 'rgba(255,255,255,0.0)');
  sideGrad.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  sideGrad.addColorStop(0.82, 'rgba(255,255,255,0.0)');
  sideGrad.addColorStop(1.0, 'rgba(36,48,34,0.14)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, size, hemY);

  return configureTex(canvas, maxAnisotropy, true);
}

/**
 * Sporty Mono Mood basketball jersey "06" layered over crisp white inner tee!
 * Breathable athletic mesh texture, double white ribbed trims, tiny chest crest,
 * bold crisp "06" printed on BOTH front & back.
 */
export function createSportJersey06Texture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const frontX = size * 0.5;
  const jerseyHex = baseColor || '#26282C';

  // 1. Deep charcoal-black athletic jersey body
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(jerseyHex, 10));
  grad.addColorStop(0.65, jerseyHex);
  grad.addColorStop(1, shadeHex(jerseyHex, -10));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // 2. Micro-perforated breathable basketball mesh pattern (crisp sport fabric!)
  ctx.fillStyle = 'rgba(255,255,255,0.048)';
  for (let y = 0; y < size; y += 8) {
    const off = (y / 8) % 2 === 0 ? 0 : 4;
    for (let x = off; x < size; x += 8) {
      ctx.fillRect(x, y, 2.5, 3.5);
    }
  }

  // 3. Soft white inner t-shirt showing cleanly inside neckline & outer shoulder armholes
  ctx.fillStyle = '#F4F5F7';
  ctx.beginPath();
  ctx.moveTo(frontX - 64, 0);
  ctx.lineTo(frontX + 64, 0);
  ctx.lineTo(frontX, 114);
  ctx.closePath();
  ctx.fill();

  // Crisp double white/silver armhole & shoulder trim straps
  for (const ax of [0, size - 34]) {
    ctx.fillStyle = '#F4F5F7';
    ctx.fillRect(ax, 0, 34, 155);
  }
  ctx.fillStyle = '#D6DAE0';
  ctx.fillRect(34, 0, 10, 175);
  ctx.fillRect(size - 44, 0, 10, 175);

  // Crisp double V-neck rib trim
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const drawNeck = (lw: number, col: string) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(frontX - 66, -2);
    ctx.lineTo(frontX, 118);
    ctx.lineTo(frontX + 66, -2);
    ctx.stroke();
  };
  drawNeck(22, '#F2F3F5');
  drawNeck(10, '#363940');

  // Subtle upper arched back neckline stripe
  ctx.fillStyle = '#F0F1F4';
  ctx.fillRect(0, 0, size, 12);
  ctx.fillStyle = '#383B42';
  ctx.fillRect(0, 12, size, 5);

  // 4. Crisp sporty white side stripes running cleanly down both jersey flanks
  for (const sx of [104, size - 118]) {
    ctx.fillStyle = '#ECEEF2';
    ctx.fillRect(sx, 148, 5, size - 188);
    ctx.fillStyle = 'rgba(236,238,242,0.55)';
    ctx.fillRect(sx + 9, 148, 4, size - 188);
  }

  // 5. Crisp bottom jersey hem trim + subtle dark shadow fold
  ctx.fillStyle = '#ECEEF2';
  ctx.fillRect(0, size - 36, size, 7);
  ctx.fillStyle = '#181A1E';
  ctx.fillRect(0, size - 22, size, 22);

  // 6. Front Athletic Graphics: small crisp white star/heart crest + bold "MONO" micro stripe + "06"
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Micro arched athletic lettering
  ctx.fillStyle = '#E6E8ED';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('MONO MOOD', frontX, 166);

  // Tiny athletic crest emblem above 06
  ctx.fillStyle = '#F5F6F8';
  ctx.beginPath();
  ctx.arc(frontX, 206, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#26282C';
  ctx.beginPath();
  ctx.arc(frontX, 206, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F5F6F8';
  ctx.beginPath();
  ctx.arc(frontX, 206, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Bold iconic jersey number "06" on FRONT
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(18, 20, 24, 0.88)';
  ctx.font = '900 132px system-ui, -apple-system, sans-serif';
  ctx.strokeText('06', frontX, 304);
  ctx.fillStyle = '#F7F8FA';
  ctx.fillText('06', frontX, 304);

  // Subtle woven tag patch on lower front-left hem
  ctx.fillStyle = '#E4E7EC';
  ctx.fillRect(frontX - 76, size - 68, 24, 16);
  ctx.fillStyle = '#26282C';
  ctx.fillRect(frontX - 72, size - 64, 16, 8);

  // 7. Crisp "06" on BACK (wrapped across seam x=0 / x=size so it shows cleanly behind/below backpack!)
  ctx.font = '900 108px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ECEEF2';
  ctx.fillText('06', 0, 286);
  ctx.fillText('06', size, 286);

  // Subtle athletic drape crease shading
  const drape = ctx.createLinearGradient(0, 0, size, 0);
  drape.addColorStop(0.0, 'rgba(0,0,0,0.16)');
  drape.addColorStop(0.24, 'rgba(255,255,255,0.03)');
  drape.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  drape.addColorStop(0.76, 'rgba(255,255,255,0.03)');
  drape.addColorStop(1.0, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = drape;
  ctx.fillRect(0, 0, size, size);

  return configureTex(canvas, maxAnisotropy, true);
}

/**
 * Tailored cream-ivory pleated shorts texture for Bộ Boy điển trai.
 */
export function createPleatedCreamShortsTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const col = baseColor || '#EAE5DA';

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(col, 6));
  grad.addColorStop(0.6, col);
  grad.addColorStop(1, shadeHex(col, -12));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine woven cotton twill grain
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(130,118,98,0.06)';
    ctx.fillRect(x, 0, 2, size);
  }

  // Crisp tailored vertical pleat shadow creases
  for (const px of [52, 82, 174, 204]) {
    ctx.fillStyle = 'rgba(128,116,96,0.22)';
    ctx.fillRect(px, 0, 4, size);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(px + 4, 0, 3, size);
  }

  // Subtle folded hem double-stitch line
  ctx.strokeStyle = 'rgba(116,104,86,0.28)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(0, size - 22);
  ctx.lineTo(size, size - 22);
  ctx.stroke();
  ctx.setLineDash([]);

  // Soft cuff shadow near bottom opening
  const hemShade = ctx.createLinearGradient(0, size - 28, 0, size);
  hemShade.addColorStop(0, 'rgba(0,0,0,0.0)');
  hemShade.addColorStop(1, 'rgba(84,74,60,0.16)');
  ctx.fillStyle = hemShade;
  ctx.fillRect(0, size - 28, size, 28);

  return configureTex(canvas, maxAnisotropy, true);
}

/**
 * Cool slate-grey athletic basketball shorts texture with crisp white double hem trim for Bộ Thể thao 06.
 */
export function createSportShorts06Texture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const col = baseColor || '#7D828C';

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(col, -10));
  grad.addColorStop(0.28, shadeHex(col, 8));
  grad.addColorStop(0.75, col);
  grad.addColorStop(1, shadeHex(col, -12));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle athletic micro-mesh dots
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 24; y < size - 24; y += 8) {
    for (let x = 0; x < size; x += 8) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Elastic waistband subtle gathers at top
  for (let x = 0; x < size; x += 10) {
    ctx.fillStyle = 'rgba(30,34,42,0.16)';
    ctx.fillRect(x, 0, 3, 28);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 28, size, 2);

  // Crisp double white/silver-grey lower hem stripe
  ctx.fillStyle = '#ECEFF2';
  ctx.fillRect(0, size - 26, size, 6);
  ctx.fillStyle = shadeHex(col, -20);
  ctx.fillRect(0, size - 18, size, 4);
  ctx.fillStyle = '#F2F4F7';
  ctx.fillRect(0, size - 13, size, 5);

  return configureTex(canvas, maxAnisotropy, true);
}

// =============================================================================
// ÁO LEN ẾCH ỘP (Pixel-knit chartreuse frog + gingham apron + pink hearts + bow sleeves)
// =============================================================================

function drawPixelArt(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  palette: Record<string, string>,
  startX: number,
  startY: number,
  px: number
): void {
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(startX + c * px, startY + r * px, px, px);
    }
  }
}

export function createFrogKnitSweaterTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const lime = baseColor || '#B8D646';
  const limeLight = shadeHex(lime, 28);
  const limeDark = shadeHex(lime, -28);
  const white = '#F6F8F3';
  const outline = '#555A68';
  const pink = '#F4B0C2';

  // Upper crisp snow-white knit base
  ctx.fillStyle = white;
  ctx.fillRect(0, 0, size, size);

  // Lower chartreuse/lime body panel (curved cozy pinafore bib height around mid-chest)
  ctx.fillStyle = lime;
  ctx.fillRect(0, size * 0.56, size, size * 0.44);

  // Ribbed knitted waistband hem at bottom (y = 0.85 -> 1.0)
  const ribTop = Math.floor(size * 0.85);
  ctx.fillStyle = shadeHex(lime, -10);
  ctx.fillRect(0, ribTop, size, size - ribTop);
  for (let x = 0; x < size; x += 10) {
    ctx.fillStyle = limeDark;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(x, ribTop + 2, 4, size - ribTop);
    ctx.fillStyle = limeLight;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x + 4, ribTop + 2, 3, size - ribTop);
  }
  ctx.globalAlpha = 1;
  // Crisp waist seam line
  ctx.fillStyle = limeDark;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(0, ribTop - 2, size, 3);
  ctx.globalAlpha = 1;

  // Helper: draw lime-white gingham check block
  const drawGingham = (gx: number, gy: number, gw: number, gh: number, sq = 8) => {
    for (let y = gy; y < gy + gh; y += sq) {
      const rh = Math.min(sq, gy + gh - y);
      const ri = Math.floor((y - gy) / sq);
      for (let x = gx; x < gx + gw; x += sq) {
        const cw = Math.min(sq, gx + gw - x);
        const ci = Math.floor((x - gx) / sq);
        const evenR = ri % 2 === 0;
        const evenC = ci % 2 === 0;
        ctx.fillStyle = evenR && evenC ? lime : evenR || evenC ? limeLight : white;
        ctx.fillRect(x, y, cw, rh);
      }
    }
  };

  const frontX = size * 0.5;

  // Subtle shoulder gingham suspender straps extending onto upper back (left/right edges x=0 & x=size)
  // Front vertical straps framing the frog face cleanly
  const strapW = 24;
  const strapLeftX = Math.round(frontX - 66);
  const strapRightX = Math.round(frontX + 42);
  drawGingham(strapLeftX, 0, strapW, Math.round(size * 0.58), 8);
  drawGingham(strapRightX, 0, strapW, Math.round(size * 0.58), 8);

  // Dark slate pixel step outline bordering the outer side of the straps & curved shoulder yoke
  ctx.fillStyle = outline;
  ctx.fillRect(strapLeftX - 4, 0, 4, Math.round(size * 0.56));
  ctx.fillRect(strapRightX + strapW, 0, 4, Math.round(size * 0.56));

  // Diagonal yoke trim across upper shoulders toward armholes (matches reference!)
  for (let i = 0; i < 10; i++) {
    ctx.fillRect(strapLeftX - 8 - i * 6, 12 + i * 3, 6, 5);
    ctx.fillRect(strapRightX + strapW + 2 + i * 6, 12 + i * 3, 6, 5);
  }
  // Gingham shoulder continuity on upper back panel
  drawGingham(0, 0, 26, 48, 8);
  drawGingham(size - 26, 0, 26, 48, 8);
  drawGingham(52, 0, 22, Math.round(size * 0.56), 8);
  drawGingham(size - 74, 0, 22, Math.round(size * 0.56), 8);

  // Center front rounded gingham pocket/apron with crisp white scalloped pixel border
  const apW = 92;
  const apH = 104;
  const apX = Math.round(frontX - apW / 2);
  const apY = Math.round(size * 0.62);
  // White scalloped rounded backing
  ctx.fillStyle = white;
  ctx.fillRect(apX - 8, apY - 8, apW + 16, apH + 8);
  ctx.fillRect(apX - 16, apY + 2, apW + 32, apH - 12);
  ctx.fillRect(apX + 4, apY + apH - 4, apW - 8, 12);
  // Crisp inner gingham check pocket
  drawGingham(apX, apY, apW, apH - 8, 10);
  // White scalloped pixel trim arches at bottom edge of apron
  ctx.fillStyle = white;
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(apX + i * 20 - 2, apY + apH - 10, 14, 12);
  }

  // Adorable centered pixel-art Frog (ếch ộp) sitting right above the gingham apron!
  const frogPalette: Record<string, string> = {
    O: outline,
    W: white,
    G: lime,
    P: pink,
  };
  const frogGrid = [
    '......OO..OO......',
    '.....OWOOOOOWO....',
    '....OWWWWWWWWWO...',
    '...OWWWOOWWWWOOWO.',
    '..OWWWOOOWWWOOOWO.',
    '..OWWWOOOWWWOOOWO.',
    '..OWWWOOOWWWOOOWO.',
    '..OWWWOOOWWWOOOWO.',
    '..OWWWWWWWWWWWWWO.',
    '...OOGGGGGGGGOO...',
    '..OGGGGGGGGGGGGO..',
    '.OGGGGGGGGGGGGGGO.',
    '.OGPPGGGGGGGGPPGO.',
    '.OGPPGGOGGOGGPPGO.',
    '.OGGGGGGOGGGGGGO..',
    '..OOGGGGGGGGGGOO..',
    '...OOWOO..OOWOO...',
    '..OOOWOO..OOWOOO..',
  ];
  const fPx = 6;
  const fX = Math.round(frontX - (frogGrid[0].length * fPx) / 2);
  const fY = Math.round(size * 0.14);
  // White backing behind upper eyes so outline pops cleanly over straps
  ctx.fillStyle = white;
  ctx.fillRect(fX - 4, fY + 12, frogGrid[0].length * fPx + 8, frogGrid.length * fPx - 14);
  drawPixelArt(ctx, frogGrid, frogPalette, fX, fY, fPx);

  // Cute pixel-art pink hearts flanking the left and right lower belly panels
  const heartPalette: Record<string, string> = {
    O: outline,
    P: pink,
  };
  const heartGrid = [
    '.OO.OO.',
    'OPPOPPO',
    'OPPPPPO',
    '.OPPPO.',
    '..OPO..',
    '...O...',
  ];
  const hPx = 6;
  drawPixelArt(ctx, heartGrid, heartPalette, Math.round(frontX - 118), Math.round(size * 0.64), hPx);
  drawPixelArt(ctx, heartGrid, heartPalette, Math.round(frontX + 76), Math.round(size * 0.64), hPx);

  // Delicate overall knit yarn texture (gives genuine cozy wool sweater feel — zero clay!)
  ctx.globalAlpha = 0.045;
  for (let y = 0; y < size; y += 6) {
    for (let x = 0; x < size; x += 6) {
      ctx.fillStyle = (x + y) % 12 === 0 ? '#000000' : '#FFFFFF';
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.globalAlpha = 1;

  // Subtle top/side shading depth
  const depth = ctx.createLinearGradient(0, 0, size, 0);
  depth.addColorStop(0.0, 'rgba(30,36,20,0.06)');
  depth.addColorStop(0.25, 'rgba(255,255,255,0.04)');
  depth.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  depth.addColorStop(0.75, 'rgba(255,255,255,0.04)');
  depth.addColorStop(1.0, 'rgba(30,36,20,0.06)');
  ctx.fillStyle = depth;
  ctx.fillRect(0, 0, size, size);

  return configureTex(canvas, maxAnisotropy, true);
}

export function createFrogKnitSleeveTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const lime = baseColor || '#B8D646';
  const limeLight = shadeHex(lime, 28);
  const limeDark = shadeHex(lime, -24);
  const white = '#F6F8F3';
  const outline = '#555A68';

  // Crisp snow-white sleeve body
  ctx.fillStyle = white;
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical knit ridges
  ctx.fillStyle = 'rgba(120,130,115,0.04)';
  for (let x = 0; x < size; x += 6) {
    ctx.fillRect(x, 0, 2, size);
  }

  // Lime-green pixel-art bow wrapping gracefully around the mid-forearm!
  const bowPalette: Record<string, string> = {
    O: outline,
    G: lime,
    L: limeLight,
  };
  const bowGrid = [
    '..OOOO...OOOO..',
    '.OGGGGO.OGGGGO.',
    'OGGLLGGOOGGLLGO',
    'OGGGGGOGGGGGGO.',
    'OGGGGOGGGGGGO..',
    '.OGGGOOGGGGGO..',
    '..OOOGOGOGOO...',
    '..OGGO...OGGO..',
    '.OGGO.....OGGO.',
    'OGGO.......OGGO',
    '.OO.........OO.',
  ];
  const bPx = 6;
  // Center bow outward on sleeve + wrap softly around opposite seam
  drawPixelArt(ctx, bowGrid, bowPalette, Math.round(size * 0.5 - (bowGrid[0].length * bPx) / 2), Math.round(size * 0.44), bPx);
  drawPixelArt(ctx, bowGrid, bowPalette, -Math.round((bowGrid[0].length * bPx) / 2), Math.round(size * 0.44), bPx);
  drawPixelArt(ctx, bowGrid, bowPalette, size - Math.round((bowGrid[0].length * bPx) / 2), Math.round(size * 0.44), bPx);

  // Lime & white gingham checkered ribbed cuff at wrist (y = 0.78 -> 1.0)
  const cuffY = Math.floor(size * 0.78);
  const sq = 12;
  for (let y = cuffY; y < size; y += sq) {
    const rh = Math.min(sq, size - y);
    const ri = Math.floor((y - cuffY) / sq);
    for (let x = 0; x < size; x += sq) {
      const cw = Math.min(sq, size - x);
      const ci = Math.floor(x / sq);
      ctx.fillStyle = ri % 2 === 0 && ci % 2 === 0 ? lime : ri % 2 === 0 || ci % 2 === 0 ? limeLight : white;
      ctx.fillRect(x, y, cw, rh);
    }
  }
  // Subtle ribbed stitch lines over the gingham cuff
  ctx.fillStyle = limeDark;
  ctx.globalAlpha = 0.25;
  for (let x = 0; x < size; x += 6) {
    ctx.fillRect(x, cuffY, 1, size - cuffY);
  }
  ctx.globalAlpha = 1;

  return configureTex(canvas, maxAnisotropy, true);
}

export function createFrogMockNeckTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const lime = baseColor || '#B8D646';
  const white = '#F6F8F3';

  // Two-tone mock neck: crisp white back, bright lime-green front (matches reference!)
  ctx.fillStyle = white;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = lime;
  ctx.fillRect(size * 0.24, 0, size * 0.52, size);

  // Cozy vertical knit ribbing
  ctx.fillStyle = 'rgba(70,84,30,0.16)';
  for (let x = 0; x < size; x += 6) {
    ctx.fillRect(x, 0, 2, size);
  }

  return configureTex(canvas, maxAnisotropy, true);
}

// =============================================================================
// SQUID GAME TRACKSUIT (001 Jacket & Side-Stripe Track Pants)
// =============================================================================

function drawPixelDigits001(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  px: number,
  color: string
): void {
  const d0 = [
    '###',
    '#.#',
    '#.#',
    '#.#',
    '###',
  ];
  const d1 = [
    '.#.',
    '##.',
    '.#.',
    '.#.',
    '###',
  ];
  const glyphs = [d0, d0, d1];
  const totalW = (3 + 1 + 3 + 1 + 3) * px;
  let ox = Math.round(centerX - totalW / 2);
  const oy = Math.round(centerY - (5 * px) / 2);
  ctx.fillStyle = color;
  for (const g of glyphs) {
    for (let r = 0; r < g.length; r++) {
      for (let c = 0; c < g[r].length; c++) {
        if (g[r][c] === '#') {
          ctx.fillRect(ox + c * px, oy + r * px, px, px);
        }
      }
    }
    ox += 4 * px;
  }
}

export function createSquidJacketTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const teal = baseColor || '#00A99D';
  const darkTeal = '#006B65';
  const frontX = size * 0.5;

  // Soft jersey tracksuit body gradient
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(teal, 14));
  grad.addColorStop(0.68, teal);
  grad.addColorStop(1, shadeHex(teal, -14));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle fabric weave grain
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < size; y += 6) {
    ctx.fillRect(0, y, size, 1);
  }
  ctx.fillStyle = 'rgba(0,48,46,0.045)';
  for (let x = 0; x < size; x += 6) {
    ctx.fillRect(x, 0, 1, size);
  }

  // Ribbed dark-teal bottom waistband hem (y = 438..512)
  const hemY = 438;
  ctx.fillStyle = shadeHex(teal, -18);
  ctx.fillRect(0, hemY, size, size - hemY);
  for (let x = 0; x < size; x += 12) {
    ctx.fillStyle = x % 24 === 0 ? 'rgba(0,55,52,0.34)' : 'rgba(180,255,248,0.12)';
    ctx.fillRect(x, hemY + 2, 4, size - hemY);
  }
  ctx.fillStyle = 'rgba(0,48,44,0.28)';
  ctx.fillRect(0, hemY - 3, size, 4);

  // Crisp front center white zipper seam + tiny dark track border
  ctx.fillStyle = '#0D5E59';
  ctx.fillRect(frontX - 7, 0, 14, hemY);
  ctx.fillStyle = '#E8F7F6';
  ctx.fillRect(frontX - 2.5, 0, 5, hemY);
  // Subtle zipper teeth dashes
  ctx.fillStyle = 'rgba(0,68,64,0.45)';
  for (let zy = 6; zy < hemY; zy += 10) {
    ctx.fillRect(frontX - 2, zy, 4, 2);
  }

  // Front small white "001" chest patch on wearer's left chest (viewer's right: frontX + 46)
  ctx.fillStyle = darkTeal;
  ctx.fillRect(frontX + 24, 148, 56, 36);
  ctx.fillStyle = teal;
  ctx.fillRect(frontX + 28, 152, 48, 28);
  drawPixelDigits001(ctx, frontX + 52, 166, 3, '#F4FFFE');

  // Front diagonal subtle welt pocket lines
  ctx.strokeStyle = 'rgba(0,72,68,0.36)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(frontX - 88, 304);
  ctx.lineTo(frontX - 46, 358);
  ctx.moveTo(frontX + 88, 304);
  ctx.lineTo(frontX + 46, 358);
  ctx.stroke();

  // White shoulder stripes dipping toward armholes (sides u=0.25 & u=0.75)
  ctx.fillStyle = '#F3FBFA';
  ctx.fillRect(size * 0.25 - 14, 0, 28, 130);
  ctx.fillRect(size * 0.75 - 14, 0, 28, 130);

  // Back center "001" patch wrapped seamlessly across seam x=0 / x=size!
  const drawBackPatch = (cx: number) => {
    // Subtle curved white back neckline arc matching reference image!
    ctx.strokeStyle = '#F4FFFE';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, -8, 62, 0.25, Math.PI - 0.25);
    ctx.stroke();

    // Dark-teal bordered rectangle + pixel-crisp white "001"
    const pw = 118;
    const ph = 72;
    const px = cx - pw / 2;
    const py = 166;
    ctx.fillStyle = darkTeal;
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = teal;
    ctx.fillRect(px + 8, py + 8, pw - 16, ph - 16);
    drawPixelDigits001(ctx, cx, py + ph / 2, 7, '#F5FFFE');
  };
  drawBackPatch(0);
  drawBackPatch(size);

  // Gentle depth drape shading
  const sideGrad = ctx.createLinearGradient(0, 0, size, 0);
  sideGrad.addColorStop(0.0, 'rgba(0,40,38,0.08)');
  sideGrad.addColorStop(0.25, 'rgba(0,0,0,0.04)');
  sideGrad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  sideGrad.addColorStop(0.75, 'rgba(0,0,0,0.04)');
  sideGrad.addColorStop(1.0, 'rgba(0,40,38,0.08)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, size, size);

  return configureTex(canvas, maxAnisotropy, true);
}

export function createSquidJacketSleeveTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const teal = baseColor || '#00A99D';

  ctx.fillStyle = teal;
  ctx.fillRect(0, 0, size, size);

  // Crisp wide white shoulder/sleeve stripe running down outer sleeve edge (u = 0.25 / 0.75 aligned via rotation)
  ctx.fillStyle = '#F5FFFE';
  ctx.fillRect(size * 0.5 - 24, 0, 48, Math.round(size * 0.44));

  // Ribbed dark-teal cuff band at bottom
  const cuffY = Math.round(size * 0.80);
  ctx.fillStyle = shadeHex(teal, -18);
  ctx.fillRect(0, cuffY, size, size - cuffY);
  for (let x = 0; x < size; x += 10) {
    ctx.fillStyle = 'rgba(0,52,48,0.30)';
    ctx.fillRect(x, cuffY + 2, 3, size - cuffY);
  }

  return configureTex(canvas, maxAnisotropy, true);
}

export function createSquidPantsTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const teal = baseColor || '#00A99D';

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(teal, 8));
  grad.addColorStop(0.7, teal);
  grad.addColorStop(1, shadeHex(teal, -12));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle tracksuit waistband seam & sheen
  ctx.fillStyle = 'rgba(0,58,54,0.22)';
  ctx.fillRect(0, 26, size, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, 0, size, 12);

  // Wide white outer vertical track stripe (actual crisp outer 3D bar also added on legs)
  return configureTex(canvas, maxAnisotropy, true);
}

// =============================================================================
// ÁO PHONG ẤN (Dark Charcoal Tee with Distressed Grey Spiral Seal)
// =============================================================================

export function createSealTeeTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const charcoal = baseColor || '#3A3D43';
  const sealGrey = '#B4B9C2';
  const frontX = size * 0.5;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(charcoal, 10));
  grad.addColorStop(0.6, charcoal);
  grad.addColorStop(1, shadeHex(charcoal, -12));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Soft jersey cotton sheen grain
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < size; y += 6) {
    ctx.fillRect(0, y, size, 2);
  }

  // Light-grey hem cuff trim at bottom matching reference image!
  ctx.fillStyle = '#A7ACB5';
  ctx.fillRect(0, size - 24, size, 14);
  ctx.fillStyle = '#2A2C32';
  ctx.fillRect(0, size - 10, size, 10);

  // Pixelated distressed spiral seal emblem across front chest
  const drawSealOn = (cx: number, cy: number, sc: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.fillStyle = sealGrey;

    const dot = (x: number, y: number, w = 8, h = 8) => {
      ctx.fillRect(Math.round(x / 6) * 6, Math.round(y / 6) * 6, w, h);
    };

    // Bold pixelated swirling spiral core (Archimedean spiral)
    for (let t = 0; t < Math.PI * 5.2; t += 0.08) {
      const r = 4 + t * 5.2;
      const sx = Math.cos(t + 0.5) * r;
      const sy = Math.sin(t + 0.5) * r - 12;
      const thick = t < 2.2 ? 9 : t < 8 ? 13 : 16;
      dot(sx - thick * 0.5, sy - thick * 0.5, thick, thick);
      // Distress speckle pixels along edges
      if (Math.sin(t * 7.3) > 0.72) {
        dot(sx + 10, sy - 8, 6, 6);
      }
      if (Math.cos(t * 5.1) > 0.80) {
        dot(sx - 12, sy + 10, 6, 6);
      }
    }

    // Iconic radiating jagged lightning spikes matching reference!
    const drawSpike = (ang: number, rStart: number, rEnd: number, baseW: number) => {
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const r = rStart + (rEnd - rStart) * f;
        const jitter = Math.sin(f * 13 + ang * 3) * (1 - f) * 7;
        const x = Math.cos(ang) * r - Math.sin(ang) * jitter;
        const y = Math.sin(ang) * r + Math.cos(ang) * jitter - 12;
        const w = Math.max(5, baseW * (1 - f * 0.72));
        dot(x - w * 0.5, y - w * 0.5, w, w);
        if (i % 4 === 0 && f < 0.75) {
          dot(x + Math.cos(ang + 1.2) * 14, y + Math.sin(ang + 1.2) * 14, 6, 6);
        }
      }
    };
    drawSpike(-Math.PI * 0.42, 60, 178, 18); // tall upper-right spike rising toward collar
    drawSpike(-Math.PI * 0.78, 56, 146, 16); // upper-left spike
    drawSpike(-Math.PI * 0.16, 56, 128, 14); // mid-right spike
    drawSpike(Math.PI * 0.77, 56, 148, 16); // lower-left spike
    drawSpike(Math.PI * 0.24, 56, 148, 16); // lower-right spike

    // Central downward seal shaft + horizontal crossbar reaching down toward hem!
    dot(-7, 26, 14, 162);
    dot(-42, 108, 84, 12);
    dot(-28, 122, 56, 7);
    // Scatter tiny pixel fragments
    for (const [fx, fy] of [
      [-92, -46],
      [-74, -84],
      [78, -54],
      [96, 18],
      [-86, 52],
      [68, 72],
      [42, -98],
      [-52, 118],
      [46, 124],
    ]) {
      dot(fx, fy, 7, 7);
    }
    ctx.restore();
  };

  drawSealOn(frontX, 240, 1.0);

  // Subtle depth shading around sides
  const sideGrad = ctx.createLinearGradient(0, 0, size, 0);
  sideGrad.addColorStop(0.0, 'rgba(0,0,0,0.12)');
  sideGrad.addColorStop(0.5, 'rgba(255,255,255,0.04)');
  sideGrad.addColorStop(1.0, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, size, size);

  return configureTex(canvas, maxAnisotropy, true);
}

// =============================================================================
// ÁO HOODIE NHỆN & MŨ NHỆN (Oversized Red/Blue Spidey Hoodie + Red Eye Cap)
// =============================================================================

export function createSpiderHoodieTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const red = baseColor || '#C9252B';
  const darkRed = '#8F161B';
  const blue = '#2455D6';
  const frontX = size * 0.5;

  // Base bold crimson-red hoodie fleece
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(red, 10));
  grad.addColorStop(0.68, red);
  grad.addColorStop(1, shadeHex(red, -14));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Royal-blue side torso panels curving smoothly down flanks (u=0.25 & u=0.75)
  const drawSidePanel = (centerX: number) => {
    ctx.fillStyle = blue;
    ctx.beginPath();
    ctx.moveTo(centerX - 42, 130);
    ctx.quadraticCurveTo(centerX - 58, 280, centerX - 66, 440);
    ctx.lineTo(centerX + 66, 440);
    ctx.quadraticCurveTo(centerX + 58, 280, centerX + 42, 130);
    ctx.closePath();
    ctx.fill();

    // Subtle dark-blue seam edge outline
    ctx.strokeStyle = '#183692';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX - 42, 130);
    ctx.quadraticCurveTo(centerX - 58, 280, centerX - 66, 440);
    ctx.moveTo(centerX + 42, 130);
    ctx.quadraticCurveTo(centerX + 58, 280, centerX + 66, 440);
    ctx.stroke();
  };
  drawSidePanel(size * 0.25);
  drawSidePanel(size * 0.75);

  // Dark crimson ribbed bottom hem band (y = 432..512)
  const hemY = 432;
  ctx.fillStyle = darkRed;
  ctx.fillRect(0, hemY, size, size - hemY);
  for (let x = 0; x < size; x += 12) {
    ctx.fillStyle = x % 24 === 0 ? 'rgba(60,6,8,0.34)' : 'rgba(255,140,140,0.10)';
    ctx.fillRect(x, hemY + 3, 4, size - hemY);
  }
  ctx.fillStyle = 'rgba(70,8,10,0.32)';
  ctx.fillRect(0, hemY - 2, size, 4);

  // Bold iconic black Spider emblem on front chest (matches reference!)
  ctx.save();
  ctx.translate(frontX, 248);
  ctx.fillStyle = '#241414';

  // Head + round body thorax/abdomen
  ctx.beginPath();
  ctx.ellipse(0, -18, 17, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 26, 26, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4 pairs of bold curved spider legs
  ctx.strokeStyle = '#241414';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 13;
  for (const s of [-1, 1]) {
    // Upper front leg
    ctx.beginPath();
    ctx.moveTo(s * 12, -16);
    ctx.quadraticCurveTo(s * 54, -46, s * 42, -92);
    ctx.stroke();

    // Upper-mid leg
    ctx.beginPath();
    ctx.moveTo(s * 16, -2);
    ctx.quadraticCurveTo(s * 76, -34, s * 66, -78);
    ctx.stroke();

    // Lower-mid leg
    ctx.beginPath();
    ctx.moveTo(s * 18, 14);
    ctx.quadraticCurveTo(s * 82, 6, s * 76, 68);
    ctx.stroke();

    // Bottom back leg
    ctx.beginPath();
    ctx.moveTo(s * 16, 32);
    ctx.quadraticCurveTo(s * 68, 56, s * 54, 114);
    ctx.stroke();
  }
  ctx.restore();

  // Cozy cotton fleece micro texture
  ctx.globalAlpha = 0.04;
  for (let y = 0; y < size; y += 6) {
    for (let x = 0; x < size; x += 6) {
      ctx.fillStyle = (x + y) % 12 === 0 ? '#000000' : '#FFFFFF';
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.globalAlpha = 1;

  return configureTex(canvas, maxAnisotropy, true);
}

export function createSpiderHoodieSleeveTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const red = baseColor || '#C9252B';
  const darkRed = '#8F161B';
  const blue = '#2455D6';

  ctx.fillStyle = red;
  ctx.fillRect(0, 0, size, size);

  // Royal-blue underarm/inner sleeve panel
  ctx.fillStyle = blue;
  ctx.fillRect(size * 0.5 - 48, 0, 96, Math.round(size * 0.80));

  // Dark crimson ribbed cuff at bottom
  const cuffY = Math.round(size * 0.80);
  ctx.fillStyle = darkRed;
  ctx.fillRect(0, cuffY, size, size - cuffY);
  for (let x = 0; x < size; x += 10) {
    ctx.fillStyle = 'rgba(55,6,8,0.32)';
    ctx.fillRect(x, cuffY + 2, 3, size - cuffY);
  }

  return configureTex(canvas, maxAnisotropy, true);
}

export function createSpiderCapTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Vibrant Spider-Man crimson red cap fabric
  ctx.fillStyle = '#E02026';
  ctx.fillRect(0, 0, w, h);

  // Subtle woven twill canvas grain
  ctx.fillStyle = 'rgba(0,0,0,0.04)';
  for (let x = 0; x < w; x += 4) {
    ctx.fillRect(x, 0, 1, h);
  }

  // Bold white Spider-Man eyes framed in thick charcoal-black (centered at u = 0.5 front!)
  const cx = w * 0.5;
  const ey = h * 0.62;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + s * 36, ey);
    ctx.scale(s, 1);

    // Outer thick black angled almond eye border
    ctx.fillStyle = '#222428';
    ctx.beginPath();
    ctx.moveTo(-24, 18);
    ctx.quadraticCurveTo(-18, -28, 30, -34);
    ctx.quadraticCurveTo(28, 22, -24, 18);
    ctx.closePath();
    ctx.fill();

    // Inner bright white glossy lens
    ctx.fillStyle = '#F7F8FA';
    ctx.beginPath();
    ctx.moveTo(-16, 12);
    ctx.quadraticCurveTo(-12, -18, 21, -24);
    ctx.quadraticCurveTo(19, 14, -16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return configureTex(canvas, maxAnisotropy, true);
}

// =============================================================================
// SET LUFFY (Open Red Vest w/ X-Scar & Yellow Sash, Blue Denim Shorts, Straw Hat)
// =============================================================================

export function createLuffyVestTexture(
  skinColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const red = '#DE2B2B';
  const skin = skinColor || '#F2C5A5';
  const sashYellow = '#EAE42E';
  const frontX = size * 0.5;

  // Base bright red vest fabric
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(red, 12));
  grad.addColorStop(0.7, red);
  grad.addColorStop(1, shadeHex(red, -14));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle woven linen texture
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < size; y += 6) {
    ctx.fillRect(0, y, size, 1);
  }

  // Open bare chest skin panel down front center!
  const chestW = 104;
  ctx.fillStyle = skin;
  ctx.fillRect(frontX - chestW / 2, 0, chestW, 434);

  // Subtle soft chest shadow edge along vest opening
  const lShade = ctx.createLinearGradient(frontX - chestW / 2, 0, frontX - chestW / 2 + 16, 0);
  lShade.addColorStop(0, 'rgba(90,30,15,0.20)');
  lShade.addColorStop(1, 'rgba(90,30,15,0.0)');
  ctx.fillStyle = lShade;
  ctx.fillRect(frontX - chestW / 2, 0, 16, 434);
  const rShade = ctx.createLinearGradient(frontX + chestW / 2, 0, frontX + chestW / 2 - 16, 0);
  rShade.addColorStop(0, 'rgba(90,30,15,0.20)');
  rShade.addColorStop(1, 'rgba(90,30,15,0.0)');
  ctx.fillStyle = rShade;
  ctx.fillRect(frontX + chestW / 2 - 16, 0, 16, 434);

  // Iconic healed X-scar on Luffy's chest!
  ctx.save();
  ctx.translate(frontX, 166);
  ctx.strokeStyle = '#C97B56';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -34);
  ctx.lineTo(36, 34);
  ctx.moveTo(36, -34);
  ctx.lineTo(-36, 34);
  ctx.stroke();

  ctx.strokeStyle = '#DA9472';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-34, -32);
  ctx.lineTo(34, 32);
  ctx.moveTo(34, -32);
  ctx.lineTo(-34, 32);
  ctx.stroke();
  ctx.restore();

  // Soft vertical red vest front lapel edges framing the open chest
  ctx.fillStyle = shadeHex(red, -22);
  ctx.fillRect(frontX - chestW / 2 - 6, 0, 6, 434);
  ctx.fillRect(frontX + chestW / 2, 0, 6, 434);

  // 4 golden-yellow buttons along viewer's left lapel (Luffy's right side)
  for (const by of [92, 182, 272, 362]) {
    ctx.fillStyle = '#9C201B';
    ctx.beginPath();
    ctx.arc(frontX - chestW / 2 - 28, by + 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7DA36';
    ctx.beginPath();
    ctx.arc(frontX - chestW / 2 - 28, by, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iconic bright yellow waist sash band wrapping around the entire lower hem (y = 424..512)!
  ctx.fillStyle = sashYellow;
  ctx.fillRect(0, 424, size, 88);
  ctx.fillStyle = '#C9BF1E';
  ctx.fillRect(0, 424, size, 6);
  ctx.fillRect(0, 466, size, 4);
  ctx.fillRect(0, 502, size, 10);

  return configureTex(canvas, maxAnisotropy, true);
}

export function createLuffyShortsTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const denim = baseColor || '#2C5AA0';

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(denim, -10));
  grad.addColorStop(0.65, denim);
  grad.addColorStop(1, shadeHex(denim, -18));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine diagonal denim twill weave
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  // Fluffy crisp white rolled hem cuff at bottom of shorts!
  ctx.fillStyle = '#F5F6F8';
  ctx.fillRect(0, size - 48, size, 48);
  ctx.fillStyle = '#D8DCE2';
  ctx.fillRect(0, size - 50, size, 5);
  for (let x = 0; x < size; x += 20) {
    ctx.fillStyle = 'rgba(180,188,200,0.35)';
    ctx.beginPath();
    ctx.arc(x + 10, size - 46, 10, 0, Math.PI, false);
    ctx.fill();
  }

  return configureTex(canvas, maxAnisotropy, true);
}

export function createStrawHatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ECC534';
  ctx.fillRect(0, 0, size, size);

  // Warm golden woven straw horizontal & criss-cross fiber lines
  for (let y = 0; y < size; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(186,136,12,0.22)' : 'rgba(255,244,170,0.24)';
    ctx.fillRect(0, y, size, 3);
  }
  for (let x = 0; x < size; x += 12) {
    ctx.fillStyle = 'rgba(166,118,14,0.12)';
    ctx.fillRect(x, 0, 2, size);
  }

  return configureTex(canvas, maxAnisotropy, true);
}

// =============================================================================
// MŨ CHOPPER & TRANG PHỤC CHOPPER (Sky-Teal & Coral Cap w/ X + Antlers, Striped Outfit)
// =============================================================================

export function createChopperHatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Vibrant sky-turquoise plush cap crown
  ctx.fillStyle = '#29A8CB';
  ctx.fillRect(0, 0, w, h);

  // Soft plush fabric shading grain
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < w; x += 6) {
    ctx.fillRect(x, 0, 2, h);
  }

  // Front Chopper emblem centered at u = 0.5 (x = w * 0.5)
  const cx = w * 0.5;
  const cy = h * 0.66;

  // Semicircle arc of cute white dots outlined in slate-grey surrounding the X circle (matches reference!)
  const nDots = 7;
  for (let i = 0; i < nDots; i++) {
    const ang = Math.PI + 0.20 + (i / (nDots - 1)) * (Math.PI - 0.40);
    const dx = cx + Math.cos(ang) * 76;
    const dy = cy + Math.sin(ang) * 76;
    ctx.fillStyle = '#536270';
    ctx.fillRect(dx - 8, dy - 8, 16, 16);
    ctx.fillStyle = '#F7F8FA';
    ctx.fillRect(dx - 5, dy - 5, 10, 10);
  }

  // White outer ring + slate border around central coral-pink circle
  ctx.fillStyle = '#536270';
  ctx.beginPath();
  ctx.arc(cx, cy, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F7F8FA';
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E57C7E';
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();

  // Iconic bold white X mark in center!
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#536270';
  ctx.lineWidth = 22;
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(-21, -21);
  ctx.lineTo(21, 21);
  ctx.moveTo(21, -21);
  ctx.lineTo(-21, 21);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(-21, -21);
  ctx.lineTo(21, 21);
  ctx.moveTo(21, -21);
  ctx.lineTo(-21, 21);
  ctx.stroke();
  ctx.restore();

  return configureTex(canvas, maxAnisotropy, true);
}

export function createChopperTopTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Vertical crisp sunny-yellow and white stripes (faithfully inspired by the Chopper reference image!)
  const stripeW = 32;
  for (let x = 0; x < size; x += stripeW) {
    const idx = Math.floor(x / stripeW);
    ctx.fillStyle = idx % 2 === 0 ? '#F4DD52' : '#F8F8F4';
    ctx.fillRect(x, 0, stripeW, size);
    // Crisp dark subtle seam outline between stripes
    ctx.fillStyle = 'rgba(110,98,64,0.22)';
    ctx.fillRect(x, 0, 2, size);
  }

  // Sky-blue/teal shoulder strap accents matching Chopper's hat!
  const frontX = size * 0.5;
  ctx.fillStyle = '#29A8CB';
  ctx.fillRect(frontX - 78, 0, 22, 118);
  ctx.fillRect(frontX + 56, 0, 22, 118);
  ctx.fillRect(0, 0, 22, 110);
  ctx.fillRect(size - 22, 0, 22, 110);

  // Cute coral-pink lower waist trim & tiny white X badge on left chest
  ctx.fillStyle = '#E57C7E';
  ctx.fillRect(0, size - 32, size, 32);
  ctx.fillStyle = '#F8F8F4';
  ctx.fillRect(0, size - 36, size, 6);

  // Tiny Chopper X badge on left chest
  const bx = frontX + 52;
  const by = 188;
  ctx.fillStyle = '#F8F8F4';
  ctx.beginPath();
  ctx.arc(bx, by, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E57C7E';
  ctx.beginPath();
  ctx.arc(bx, by, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - 8, by - 8);
  ctx.lineTo(bx + 8, by + 8);
  ctx.moveTo(bx + 8, by - 8);
  ctx.lineTo(bx - 8, by + 8);
  ctx.stroke();

  return configureTex(canvas, maxAnisotropy, true);
}

export function createChopperShortsTexture(
  baseColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const pink = baseColor || '#EEB9C6';

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, shadeHex(pink, 6));
  grad.addColorStop(0.7, pink);
  grad.addColorStop(1, shadeHex(pink, -12));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Cute cuffed light-pink hem with soft dashed stitch line
  ctx.fillStyle = '#F7DCE3';
  ctx.fillRect(0, size - 34, size, 34);
  ctx.strokeStyle = 'rgba(180,108,128,0.40)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(0, size - 34);
  ctx.lineTo(size, size - 34);
  ctx.stroke();
  ctx.setLineDash([]);

  return configureTex(canvas, maxAnisotropy, true);
}

// =============================================================================
// ÁO CHOÀNG AKATSUKI (Black Knee-Length Cloak w/ Red Clouds & Red Trim)
// =============================================================================

function drawAkatsukiCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sc: number,
  flip = false
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flip ? -sc : sc, sc);

  const cloudPath = () => {
    ctx.beginPath();
    ctx.moveTo(-48, 8);
    ctx.bezierCurveTo(-56, -8, -40, -24, -22, -16);
    ctx.bezierCurveTo(-18, -36, 10, -40, 18, -18);
    ctx.bezierCurveTo(36, -24, 52, -8, 46, 10);
    ctx.bezierCurveTo(42, 24, 24, 26, 12, 18);
    ctx.bezierCurveTo(2, 32, -22, 30, -28, 16);
    ctx.bezierCurveTo(-38, 22, -46, 18, -48, 8);
    ctx.closePath();
  };

  // Crisp outer white outline halo
  cloudPath();
  ctx.fillStyle = '#F5F6F8';
  ctx.strokeStyle = '#F5F6F8';
  ctx.lineWidth = 14;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fill();

  // Bold crimson-red inner cloud body
  cloudPath();
  ctx.fillStyle = '#D42228';
  ctx.fill();

  // Iconic inner white swirl curls inside cloud!
  ctx.strokeStyle = '#F5F6F8';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-18, 2, 7, 0.2, Math.PI * 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(16, -2, 8, Math.PI * 0.9, Math.PI * 2.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.quadraticCurveTo(6, -2, -2, 6);
  ctx.stroke();

  ctx.restore();
}

export function createAkatsukiCloakTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const frontX = size * 0.5;

  // Deep jet-black cloak wool
  ctx.fillStyle = '#15161B';
  ctx.fillRect(0, 0, size, size);

  // Subtle soft cloth fold highlight
  const foldGrad = ctx.createLinearGradient(0, 0, size, 0);
  foldGrad.addColorStop(0.0, 'rgba(255,255,255,0.03)');
  foldGrad.addColorStop(0.25, 'rgba(0,0,0,0.06)');
  foldGrad.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  foldGrad.addColorStop(0.75, 'rgba(0,0,0,0.06)');
  foldGrad.addColorStop(1.0, 'rgba(255,255,255,0.03)');
  ctx.fillStyle = foldGrad;
  ctx.fillRect(0, 0, size, size);

  // Bold crimson-red front center vertical seam trim
  ctx.fillStyle = '#C91D28';
  ctx.fillRect(frontX - 7, 0, 14, size);

  // Iconic red clouds matching reference!
  drawAkatsukiCloud(ctx, frontX - 58, 226, 0.96, false);
  drawAkatsukiCloud(ctx, frontX + 74, 344, 0.72, true);
  // Back center cloud (wrapped cleanly across seam x=0 / x=size!)
  drawAkatsukiCloud(ctx, 0, 210, 0.92, false);
  drawAkatsukiCloud(ctx, size, 210, 0.92, false);

  return configureTex(canvas, maxAnisotropy, true);
}

export function createAkatsukiCloakSkirtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const frontX = size * 0.5;

  // Jet-black wide flared coat lower skirt
  ctx.fillStyle = '#15161B';
  ctx.fillRect(0, 0, size, size);

  // Crisp front red vertical center zipper seam running all the way down to knee hem!
  ctx.fillStyle = '#C91D28';
  ctx.fillRect(frontX - 7, 0, 14, size);

  // Scattered iconic Akatsuki clouds along the flared knee hem (front, sides & back)
  drawAkatsukiCloud(ctx, frontX - 88, 305, 0.92, true);
  drawAkatsukiCloud(ctx, frontX + 96, 175, 0.90, false);
  drawAkatsukiCloud(ctx, 0, 325, 0.88, false);
  drawAkatsukiCloud(ctx, size, 325, 0.88, false);
  drawAkatsukiCloud(ctx, size * 0.16, 165, 0.72, true);
  drawAkatsukiCloud(ctx, size * 0.84, 325, 0.76, false);

  // Crisp thin red/black hem border depth shading
  const hemShade = ctx.createLinearGradient(0, size - 44, 0, size);
  hemShade.addColorStop(0, 'rgba(0,0,0,0)');
  hemShade.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = hemShade;
  ctx.fillRect(0, size - 44, size, 44);

  return configureTex(canvas, maxAnisotropy, true);
}


