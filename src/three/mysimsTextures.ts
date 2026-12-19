import * as THREE from 'three';
import { MySimConfig, MySimHairStyle, MySimOutfit } from '../types/mysims';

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

export function createMySimSweaterTexture(
  outfit: MySimOutfit,
  topColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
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
    // Crisp soft darker sage hem border
    ctx.fillStyle = shadeHex(baseColor, -42);
    ctx.fillRect(0, size - 26, size, 26);
  } else {
    // Crisp white scalloped/ruffled hem border around the entire maid dress
    ctx.fillStyle = '#FCFAF7';
    ctx.fillRect(0, size - 46, size, 46);
    ctx.strokeStyle = '#D9C2C0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, size - 46);
    ctx.lineTo(size, size - 46);
    ctx.stroke();

    // Cute white rounded front waist apron panel centered at frontX
    ctx.fillStyle = '#FCFAF7';
    ctx.strokeStyle = '#D9C2C0';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(frontX - 118, 0);
    ctx.lineTo(frontX + 118, 0);
    ctx.lineTo(frontX + 118, size - 135);
    ctx.quadraticCurveTo(frontX + 118, size - 78, frontX + 62, size - 78);
    ctx.lineTo(frontX - 62, size - 78);
    ctx.quadraticCurveTo(frontX - 118, size - 78, frontX - 118, size - 135);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small rounded pocket on the lower-right of the apron with a peach heart!
    const px = frontX + 54;
    const py = 238;
    ctx.fillStyle = '#FFF9F2';
    ctx.strokeStyle = '#E6B89C';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(px - 40, py);
    ctx.lineTo(px + 40, py);
    ctx.lineTo(px + 40, py + 44);
    ctx.quadraticCurveTo(px + 40, py + 84, px, py + 84);
    ctx.quadraticCurveTo(px - 40, py + 84, px - 40, py + 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny peach heart inside pocket
    const hx = px;
    const hy = py + 42;
    ctx.fillStyle = '#E89262';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 20);
    ctx.bezierCurveTo(hx - 24, hy + 4, hx - 26, hy - 18, hx - 10, hy - 18);
    ctx.bezierCurveTo(hx - 2, hy - 18, hx, hy - 10, hx, hy - 10);
    ctx.bezierCurveTo(hx, hy - 10, hx + 2, hy - 18, hx + 10, hy - 18);
    ctx.bezierCurveTo(hx + 26, hy - 18, hx + 24, hy + 4, hx, hy + 20);
    ctx.fill();
  }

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
