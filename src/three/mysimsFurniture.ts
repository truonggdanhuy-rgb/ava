import * as THREE from 'three';
import {
  FurnitureKind,
  getCatalogItem,
  ROOM_HALF_SIZE,
  RoomFloor,
  RoomWallpaper,
} from '../types/mysimsHouse';
import { getVnDateSnapshot } from '../utils/vnLunarCalendar';
import { buildFurniturePack2Mesh } from './mysimsFurniturePack2';

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 0xff) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const sharedTexCache = new Map<string, THREE.CanvasTexture>();

function cachedTex(
  key: string,
  factory: () => THREE.CanvasTexture
): THREE.CanvasTexture {
  const existing = sharedTexCache.get(key);
  if (existing) return existing;
  const created = factory();
  sharedTexCache.set(key, created);
  return created;
}

function makeTex(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  rx = 1,
  ry = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.needsUpdate = true;
  return tex;
}

function createWoodGrainTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`wood:${baseHex}`, () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = shadeHex(baseHex, 0.76);
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.44;
    for (let y = 12; y < size; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.35, y - 8, size * 0.65, y + 8, size, y);
      ctx.stroke();
    }
    ctx.strokeStyle = shadeHex(baseHex, 1.2);
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.28;
    for (let y = 22; y < size; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.3, y + 6, size * 0.7, y - 6, size, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = shadeHex(baseHex, 0.65);
    ctx.fillRect(0, 126, size, 3);
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createFloralRoseTexture(
  bgHex: string,
  roseHex: string,
  maxAnisotropy: number,
  rx = 1,
  ry = 1
): THREE.CanvasTexture {
  return cachedTex(`floral:v2:${bgHex}:${roseHex}:${rx}:${ry}`, () => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    // Soft mint-sage linen base with subtle vertical woven stripes
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    for (let x = 0; x < size; x += 32) {
      ctx.fillRect(x, 0, 12, size);
    }
    ctx.fillStyle = 'rgba(92, 138, 110, 0.045)';
    for (let x = 0; x < size; x += 6) ctx.fillRect(x, 0, 1, size);
    for (let y = 0; y < size; y += 8) ctx.fillRect(0, y, size, 1);

    // Subtle vintage trellis diamond micro-dots for depth
    ctx.strokeStyle = 'rgba(130, 175, 148, 0.16)';
    ctx.lineWidth = 1.4;
    for (let i = -size; i < size * 2; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.moveTo(i, size);
      ctx.lineTo(i + size, 0);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    for (let y = 0; y < size; y += 64) {
      for (let x = 0; x < size; x += 64) {
        ctx.beginPath();
        ctx.arc(x + ((y / 64) % 2) * 32, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const drawLeaf = (x: number, y: number, len: number, wid: number, ang: number, col: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(wid, -len * 0.25, wid * 0.85, -len * 0.78, 0, -len);
      ctx.bezierCurveTo(-wid * 0.85, -len * 0.78, -wid, -len * 0.25, 0, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(0, -len * 0.86);
      ctx.stroke();
      ctx.restore();
    };

    const drawRose = (cx: number, cy: number, r: number, tilt: number, bud = false) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      if (bud) {
        drawLeaf(-2, r * 0.4, r * 1.15, r * 0.42, -0.75, '#76A972');
        drawLeaf(2, r * 0.4, r * 1.05, r * 0.38, 0.75, '#5E925B');
        ctx.fillStyle = shadeHex(roseHex, 0.92);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.62, r * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FCE1E6';
        ctx.beginPath();
        ctx.ellipse(-r * 0.14, -r * 0.15, r * 0.32, r * 0.48, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = shadeHex(roseHex, 0.76);
        ctx.beginPath();
        ctx.ellipse(r * 0.1, -r * 0.2, r * 0.22, r * 0.36, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      // Soft botanical rose petal shadow halo
      const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.25);
      halo.addColorStop(0, 'rgba(218, 118, 134, 0.26)');
      halo.addColorStop(1, 'rgba(218, 118, 134, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
      ctx.fill();

      // Outer lush scalloped watercolor petals
      const outerCols = ['#FAD8DE', '#F5BEC7', '#F8CDD5', '#F1B0BC', '#F7C8D1'];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = outerCols[i % outerCols.length];
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.56, r * 0.50, r * 0.44, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.52)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
      // Mid overlapping dusty-rose petals
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.45;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? roseHex : '#E88A9B';
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.34, r * 0.36, r * 0.30, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Inner swirl cup petals
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.25;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#CE566D' : '#BE465D';
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.16, r * 0.22, r * 0.18, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Warm cream-gold spiral center highlights
      ctx.strokeStyle = '#FCE6EA';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.12, 0.2, Math.PI * 1.45);
      ctx.stroke();
      ctx.fillStyle = '#F6CE72';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.065, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawBabysBreath = (cx: number, cy: number, spread: number) => {
      const pts = [
        [0, 0], [-spread, -spread * 0.5], [spread * 0.9, -spread * 0.6],
        [-spread * 0.45, spread * 0.8], [spread * 0.6, spread * 0.7],
      ];
      ctx.strokeStyle = 'rgba(116, 158, 114, 0.55)';
      ctx.lineWidth = 1.2;
      for (const [dx, dy] of pts) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + dx, cy + dy);
        ctx.stroke();
      }
      for (const [dx, dy] of pts) {
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F4D87F';
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawBouquet = (bx: number, by: number, scale: number, flip: number) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(scale * flip, scale);
      // Graceful arched sage botanical stems
      ctx.strokeStyle = '#6C9B68';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-42, 46);
      ctx.quadraticCurveTo(-8, 12, 34, -42);
      ctx.moveTo(-2, 16);
      ctx.quadraticCurveTo(22, 16, 48, 28);
      ctx.moveTo(-14, 24);
      ctx.quadraticCurveTo(-40, 2, -46, -24);
      ctx.stroke();

      // Layered sage & mint leaf sprigs
      drawLeaf(-16, 22, 36, 14, -1.15, '#649862');
      drawLeaf(-26, 8, 30, 12, -0.55, '#86B87E');
      drawLeaf(12, 18, 34, 13, 1.12, '#73A66F');
      drawLeaf(24, -12, 32, 12, 0.72, '#88BA81');
      drawLeaf(-12, -16, 28, 11, -0.25, '#6FA26B');
      drawLeaf(6, 30, 26, 11, 2.05, '#91C08A');

      // Baby's breath delicate white sprays
      drawBabysBreath(38, -22, 13);
      drawBabysBreath(-38, -14, 12);

      // Main vintage English rose + companion mini-rose + buds
      drawRose(-2, 2, 34, -0.18);
      drawRose(34, 24, 20, 0.45);
      drawRose(-30, -34, 14, -0.65, true);
      drawRose(26, -42, 12, 0.55, true);
      ctx.restore();
    };

    // Seamless offset English cottage bouquet repeat (with wrap-around edges)
    drawBouquet(128, 132, 1.05, 1);
    drawBouquet(384, 388, 1.05, -1);
    drawBouquet(384, 128, 0.78, -1);
    drawBouquet(128, 384, 0.78, 1);

    return makeTex(c, maxAnisotropy, rx, ry);
  });
}

function drawMiniBlossom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  petalHex: string,
  centerHex: string,
  rot = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = petalHex;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.44, r * 0.36, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centerHex;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function createWallpaperTexture(
  wallpaper: RoomWallpaper,
  maxAnisotropy: number
): THREE.CanvasTexture {
  if (wallpaper === 'floral-mint') {
    return createFloralRoseTexture('#E2F1E7', '#DE7686', maxAnisotropy, 2, 1);
  }
  return cachedTex(`wall:v2:${wallpaper}`, () => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    if (wallpaper === 'cozy-duo') {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#99B578');
      grad.addColorStop(0.62, '#829F63');
      grad.addColorStop(0.625, '#8B5C47');
      grad.addColorStop(1, '#714736');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#5B3E2B';
      ctx.fillRect(0, size * 0.61, size, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, size * 0.608, size, 4);
      // Subtle wainscoting grooves on lower panel
      ctx.strokeStyle = 'rgba(54,32,20,0.28)';
      ctx.lineWidth = 4;
      for (let x = 32; x < size; x += 128) {
        ctx.strokeRect(x, size * 0.67, 96, size * 0.26);
      }
      return makeTex(c, maxAnisotropy, 2, 1);
    }

    if (wallpaper === 'warm-wood') {
      ctx.fillStyle = '#A8794B';
      ctx.fillRect(0, 0, size, size);
      const tones = ['#B38456', '#A17144', '#AD7D4F', '#9A6B3F'];
      const plankW = 64;
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = tones[i % tones.length];
        ctx.fillRect(i * plankW, 0, plankW - 3, size);
        ctx.strokeStyle = 'rgba(72,42,20,0.18)';
        ctx.lineWidth = 2;
        for (let g = 0; g < 6; g++) {
          const gx = i * plankW + 8 + g * 9;
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.bezierCurveTo(gx + 5, 160, gx - 5, 340, gx + 2, size);
          ctx.stroke();
        }
        ctx.fillStyle = '#6E4725';
        ctx.fillRect(i * plankW + plankW - 3, 0, 3, size);
      }
      return makeTex(c, maxAnisotropy, 3, 1);
    }

    if (wallpaper === 'aqua-tile') {
      ctx.fillStyle = '#CBEAEB';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = '#ECF8F9';
      ctx.lineWidth = 5;
      for (let x = 0; x <= size; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }
      for (let y = 0; y <= size; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#92CFD4';
      ctx.fillRect(0, 244, size, 20);
      ctx.fillStyle = '#76B9BF';
      ctx.fillRect(0, 264, size, 4);
      return makeTex(c, maxAnisotropy, 3, 1);
    }

    if (wallpaper === 'snow-winter') {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#5E8EC2');
      grad.addColorStop(0.55, '#9BC8EC');
      grad.addColorStop(0.84, '#DCEEFB');
      grad.addColorStop(1, '#F2F8FE');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#B7D5EA';
      for (let px = -24; px < size + 48; px += 88) {
        const h = 84 + ((px * 13) % 36);
        ctx.beginPath();
        ctx.moveTo(px, size * 0.84);
        ctx.lineTo(px + 44, size * 0.84 - h);
        ctx.lineTo(px + 88, size * 0.84);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#F6FAFF';
      ctx.beginPath();
      ctx.moveTo(0, size);
      ctx.lineTo(0, size * 0.82);
      ctx.quadraticCurveTo(size * 0.25, size * 0.77, size * 0.5, size * 0.83);
      ctx.quadraticCurveTo(size * 0.75, size * 0.88, size, size * 0.80);
      ctx.lineTo(size, size);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      const flakes = [
        [64, 68, 8], [192, 120, 6], [328, 56, 10], [440, 148, 7],
        [124, 224, 6.4], [268, 204, 9], [404, 256, 6], [56, 304, 5.6],
        [364, 336, 7.2], [176, 324, 5.2], [472, 60, 5.6], [244, 296, 4.8],
      ];
      for (const [fx, fy, r] of flakes) {
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 3;
      for (const [sx, sy, arm] of [[136, 104, 20], [372, 172, 18], [232, 268, 16]]) {
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(sx - Math.cos(ang) * arm, sy - Math.sin(ang) * arm);
          ctx.lineTo(sx + Math.cos(ang) * arm, sy + Math.sin(ang) * arm);
          ctx.stroke();
        }
      }
      return makeTex(c, maxAnisotropy, 3, 1);
    }

    // --- NEW 1: TẾT ĐỎ SON HOA MAI VÀNG ---
    if (wallpaper === 'tet-red-gold') {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#8D1819');
      grad.addColorStop(0.68, '#A92421');
      grad.addColorStop(1, '#781415');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Subtle gilded silk brocade cloud arcs
      ctx.strokeStyle = 'rgba(244, 198, 92, 0.14)';
      ctx.lineWidth = 2.2;
      for (let y = 32; y < size * 0.72; y += 64) {
        for (let x = 0; x < size + 64; x += 96) {
          const ox = x + ((y / 64) % 2) * 48;
          ctx.beginPath();
          ctx.arc(ox, y, 22, Math.PI, 0);
          ctx.arc(ox + 22, y + 6, 14, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }
      }

      // Upper gilded key-fret frieze band
      ctx.fillStyle = '#C9963B';
      ctx.fillRect(0, 26, size, 4);
      ctx.fillRect(0, 52, size, 4);
      ctx.strokeStyle = '#E5BA5E';
      ctx.lineWidth = 2.2;
      for (let x = 0; x < size; x += 32) {
        ctx.strokeRect(x + 6, 33, 20, 12);
      }

      // Lower lacquered dark mahogany wainscoting dado with gold molding
      ctx.fillStyle = '#561111';
      ctx.fillRect(0, 364, size, size - 364);
      ctx.fillStyle = '#DEAF52';
      ctx.fillRect(0, 356, size, 10);
      ctx.fillStyle = '#7C1A19';
      ctx.fillRect(0, 366, size, 4);
      for (let x = 24; x < size; x += 128) {
        ctx.strokeStyle = 'rgba(226, 178, 82, 0.48)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, 388, 80, 96);
        ctx.strokeRect(x + 8, 396, 64, 80);
      }

      // Sweeping golden ink branch & clusters of 5-petal Hoa Mai Vàng
      ctx.strokeStyle = '#4A2516';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 240);
      ctx.bezierCurveTo(130, 165, 290, 220, 512, 132);
      ctx.moveTo(155, 195);
      ctx.quadraticCurveTo(220, 118, 295, 96);
      ctx.moveTo(355, 186);
      ctx.quadraticCurveTo(410, 250, 470, 276);
      ctx.stroke();

      const maiPts: Array<[number, number, number]> = [
        [62, 204, 22], [116, 172, 26], [176, 148, 20], [228, 122, 28],
        [278, 104, 19], [312, 192, 26], [372, 172, 24], [430, 144, 28],
        [462, 220, 20], [412, 246, 22], [148, 232, 18], [262, 222, 16],
      ];
      for (const [mx, my, mr] of maiPts) {
        drawMiniBlossom(ctx, mx, my, mr, '#FFD54F', '#C64A12', mx * 0.05);
        drawMiniBlossom(ctx, mx, my, mr * 0.55, '#FFE888', '#A8320D', my * 0.05);
      }
      // Subtle floating gold foil sparkles
      ctx.fillStyle = 'rgba(255, 228, 132, 0.58)';
      for (let i = 0; i < 24; i++) {
        ctx.beginPath();
        ctx.arc((i * 89 + 17) % size, 70 + ((i * 53) % 260), (i % 3) + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return makeTex(c, maxAnisotropy, 2, 1);
    }

    // --- NEW 2: TẾT KEM ĐÀO XUÂN ---
    if (wallpaper === 'tet-peach-cream') {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#FBF1EC');
      grad.addColorStop(0.68, '#F4E1D9');
      grad.addColorStop(1, '#E9CEC3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Soft rice-paper micro fibers
      ctx.fillStyle = 'rgba(215, 165, 152, 0.14)';
      for (let i = 0; i < 260; i++) {
        ctx.fillRect((i * 73) % size, (i * 41) % 360, 12 + (i % 10), 1.4);
      }

      // Soft celadon-cream lower wainscoting panel with warm ivory molding
      ctx.fillStyle = '#E5D3C8';
      ctx.fillRect(0, 360, size, size - 360);
      ctx.fillStyle = '#FFF9F5';
      ctx.fillRect(0, 352, size, 12);
      ctx.fillStyle = '#CEB2A4';
      ctx.fillRect(0, 364, size, 3);
      for (let x = 22; x < size; x += 128) {
        ctx.strokeStyle = 'rgba(255, 250, 246, 0.72)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, 386, 84, 98);
      }

      // Graceful plum-brown Hoa Đào branches sweeping across canvas
      ctx.strokeStyle = '#6B433B';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 178);
      ctx.bezierCurveTo(150, 248, 320, 120, 512, 206);
      ctx.moveTo(192, 198);
      ctx.quadraticCurveTo(255, 118, 330, 82);
      ctx.moveTo(76, 204);
      ctx.quadraticCurveTo(126, 276, 180, 294);
      ctx.stroke();

      const daoPts: Array<[number, number, number]> = [
        [52, 186, 22], [110, 212, 26], [176, 194, 24], [238, 148, 28],
        [292, 108, 22], [336, 86, 18], [358, 176, 26], [420, 166, 24],
        [468, 192, 20], [126, 260, 20], [174, 286, 16], [286, 226, 18],
      ];
      for (const [dx, dy, dr] of daoPts) {
        drawMiniBlossom(ctx, dx, dy, dr, '#F8B0C2', '#C94A6D', dx * 0.04);
        drawMiniBlossom(ctx, dx, dy, dr * 0.56, '#FCE0E7', '#B2335A', dy * 0.04);
      }
      // Subtle falling pink petals
      ctx.fillStyle = 'rgba(246, 168, 190, 0.72)';
      for (let i = 0; i < 14; i++) {
        ctx.save();
        ctx.translate((i * 97 + 30) % size, 70 + ((i * 59) % 270));
        ctx.rotate(i * 0.7);
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return makeTex(c, maxAnisotropy, 2, 1);
    }

    // --- NEW 3: GỐM MEN NGỌC HOA SEN (Bát Tràng Celadon Lotus) ---
    if (wallpaper === 'tet-celadon-lotus') {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#CFE2DB');
      grad.addColorStop(0.68, '#B8D1C7');
      grad.addColorStop(1, '#9EBAB0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Faint antique crackle-glaze ceramic lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 18; i++) {
        const y = 60 + i * 16;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(160, y + ((i % 3) - 1) * 14, 340, y - ((i % 2) * 12), size, y);
        ctx.stroke();
      }

      // Gold upper traditional Vietnamese frieze border
      ctx.fillStyle = 'rgba(204, 174, 108, 0.48)';
      ctx.fillRect(0, 26, size, 4);
      ctx.fillRect(0, 50, size, 4);
      for (let x = 0; x < size; x += 48) {
        ctx.strokeStyle = 'rgba(186, 152, 86, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 10, 32, 28, 12);
      }

      // Carved warm teakwood lower dado panel
      ctx.fillStyle = '#5D402C';
      ctx.fillRect(0, 368, size, size - 368);
      ctx.fillStyle = '#C9A86A';
      ctx.fillRect(0, 362, size, 7);
      for (let x = 20; x < size; x += 128) {
        ctx.strokeStyle = '#7C5A40';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, 388, 88, 96);
      }

      // Painted lotus blooms & soft jade pads
      const drawLotus = (lx: number, ly: number, sc: number) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.scale(sc, sc);
        ctx.strokeStyle = '#5F8474';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-12, 70, 6, 155);
        ctx.stroke();
        // Lotus pad
        ctx.fillStyle = '#7DA292';
        ctx.beginPath();
        ctx.ellipse(-48, 72, 42, 18, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#97B8A9';
        ctx.beginPath();
        ctx.ellipse(42, 92, 34, 14, 0.12, 0, Math.PI * 2);
        ctx.fill();
        // Layered cream-blush lotus petals
        for (const [ang, len, wid, col] of [
          [-0.95, 34, 14, '#EFDFDF'], [0.95, 34, 14, '#EFDFDF'],
          [-0.55, 42, 16, '#F7ECEC'], [0.55, 42, 16, '#F7ECEC'],
          [-0.25, 46, 15, '#FCF6F4'], [0.25, 46, 15, '#FCF6F4'],
          [0, 50, 17, '#FFFBF8'],
        ] as const) {
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(0, -len * 0.5, wid, len * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#E6C262';
        ctx.beginPath();
        ctx.ellipse(0, -8, 12, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawLotus(128, 224, 1.0);
      drawLotus(384, 240, 0.88);
      return makeTex(c, maxAnisotropy, 2, 1);
    }

    // --- NEW 4: ĐÔNG DƯƠNG LAM VÀNG (Indochine Colonial) ---
    if (wallpaper === 'heritage-indochine') {
      ctx.fillStyle = '#F0E0B2';
      ctx.fillRect(0, 0, size, 328);
      // Warm lime-plaster mottling
      for (let i = 0; i < 40; i++) {
        const rx = (i * 97) % size;
        const ry = (i * 53) % 320;
        const g = ctx.createRadialGradient(rx, ry, 8, rx, ry, 54);
        g.addColorStop(0, 'rgba(255, 248, 224, 0.25)');
        g.addColorStop(1, 'rgba(240, 224, 178, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(rx - 54, ry - 54, 108, 108);
      }
      // Subtle Indochine sage louvered trim frieze near top
      ctx.fillStyle = '#536D5C';
      ctx.fillRect(0, 22, size, 30);
      ctx.fillStyle = '#D9B664';
      ctx.fillRect(0, 52, size, 5);
      for (let x = 0; x < size; x += 24) {
        ctx.fillStyle = '#6A8674';
        ctx.fillRect(x + 4, 28, 14, 18);
      }
      // Rich dark walnut Indochine paneled wainscoting lower wall + brass bead
      ctx.fillStyle = '#3F2A1D';
      ctx.fillRect(0, 328, size, size - 328);
      ctx.fillStyle = '#C9A252';
      ctx.fillRect(0, 320, size, 9);
      ctx.fillStyle = '#563928';
      ctx.fillRect(0, 329, size, 6);
      for (let x = 18; x < size; x += 128) {
        ctx.fillStyle = '#4B3223';
        ctx.fillRect(x, 354, 92, 128);
        ctx.strokeStyle = '#6C4A34';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, 354, 92, 128);
        ctx.strokeStyle = 'rgba(201, 162, 82, 0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 10, 364, 72, 108);
      }
      return makeTex(c, maxAnisotropy, 2, 1);
    }

    // --- NEW 5: LAM GỖ SỒI HIỆN ĐẠI (Acoustic Fluted Oak Slats) ---
    if (wallpaper === 'modern-fluted-oak') {
      ctx.fillStyle = '#2A231E'; // crisp recessed acoustic felt shadow gap
      ctx.fillRect(0, 0, size, size);
      const slatPitch = 32;
      const tones = ['#D6B185', '#CCA578', '#DFBA8F', '#C59E70'];
      for (let x = 0; x < size; x += slatPitch) {
        const idx = x / slatPitch;
        const slatGrad = ctx.createLinearGradient(x, 0, x + slatPitch - 8, 0);
        slatGrad.addColorStop(0, shadeHex(tones[idx % tones.length], 0.86));
        slatGrad.addColorStop(0.28, tones[idx % tones.length]);
        slatGrad.addColorStop(0.75, shadeHex(tones[idx % tones.length], 1.04));
        slatGrad.addColorStop(1, shadeHex(tones[idx % tones.length], 0.78));
        ctx.fillStyle = slatGrad;
        ctx.fillRect(x + 1, 0, slatPitch - 9, size);
        // Subtle vertical oak grain fibers
        ctx.strokeStyle = 'rgba(110, 74, 42, 0.14)';
        ctx.lineWidth = 1.2;
        for (let g = 0; g < 3; g++) {
          const gx = x + 5 + g * 6;
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.bezierCurveTo(gx + 2, 180, gx - 2, 340, gx + 1, size);
          ctx.stroke();
        }
      }
      return makeTex(c, maxAnisotropy, 3, 1);
    }

    // --- NEW 6: ĐÁ CẨM THẠCH VÂN MÂY (Calacatta Marble) ---
    if (wallpaper === 'modern-marble-vein') {
      ctx.fillStyle = '#F2EFE9';
      ctx.fillRect(0, 0, size, size);
      // Soft cloud marble wash
      for (let i = 0; i < 16; i++) {
        const rx = (i * 113) % size;
        const ry = (i * 89) % size;
        const g = ctx.createRadialGradient(rx, ry, 10, rx, ry, 120);
        g.addColorStop(0, 'rgba(210, 206, 198, 0.28)');
        g.addColorStop(1, 'rgba(242, 239, 233, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(rx - 120, ry - 120, 240, 240);
      }
      // Flowing Calacatta grey veins
      const veins = [
        { y: 120, a: 1.0, col: 'rgba(142, 146, 150, 0.34)', w: 4.5 },
        { y: 260, a: -0.7, col: 'rgba(160, 156, 148, 0.26)', w: 6.5 },
        { y: 390, a: 0.9, col: 'rgba(196, 174, 132, 0.26)', w: 2.5 }, // subtle champagne gold vein!
        { y: 60, a: 0.5, col: 'rgba(166, 168, 170, 0.22)', w: 2.8 },
      ];
      for (const v of veins) {
        ctx.strokeStyle = v.col;
        ctx.lineWidth = v.w;
        ctx.beginPath();
        ctx.moveTo(0, v.y);
        ctx.bezierCurveTo(160, v.y + v.a * 48, 320, v.y - v.a * 36, size, v.y + v.a * 16);
        ctx.stroke();
      }
      // Crisp large-format architectural slab seams
      ctx.strokeStyle = 'rgba(182, 178, 170, 0.42)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 254, 510);
      ctx.strokeRect(257, 1, 254, 510);
      return makeTex(c, maxAnisotropy, 2, 1);
    }

    // --- NEW 7: TERRAZZO KEM TỐI GIẢN ---
    if (wallpaper === 'modern-terrazzo-cream') {
      ctx.fillStyle = '#F3EDE3';
      ctx.fillRect(0, 0, size, size);
      const chips = ['#D67A5B', '#8FA896', '#464C52', '#E2B66A', '#E4B9B4', '#C4B6A4'];
      for (let i = 0; i < 160; i++) {
        const cx = (i * 97 + (i % 7) * 31) % size;
        const cy = (i * 131 + (i % 5) * 29) % size;
        const r = 4 + (i % 6) * 2.1;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i * 1.1) % Math.PI);
        ctx.fillStyle = chips[i % chips.length];
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(-r, -r * 0.4);
        ctx.lineTo(r * 0.3, -r * 0.9);
        ctx.lineTo(r, r * 0.25);
        ctx.lineTo(-r * 0.2, r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      return makeTex(c, maxAnisotropy, 3, 2);
    }

    // --- NEW 8: PHÀO CHỈ XANH XÔ THƠM (Sage Boiserie Wainscoting) ---
    if (wallpaper === 'modern-sage-panel') {
      ctx.fillStyle = '#C4D4C5';
      ctx.fillRect(0, 0, size, size);
      // Soft matte plaster vertical shading
      const g = ctx.createLinearGradient(0, 0, 0, size);
      g.addColorStop(0, 'rgba(255,255,255,0.18)');
      g.addColorStop(0.7, 'rgba(130,152,132,0.06)');
      g.addColorStop(1, 'rgba(92,115,96,0.14)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      // Upper crown molding & mid chair rail
      ctx.fillStyle = '#DDE7DD';
      ctx.fillRect(0, 0, size, 16);
      ctx.fillStyle = '#97AC99';
      ctx.fillRect(0, 16, size, 4);
      ctx.fillStyle = '#DCE6DC';
      ctx.fillRect(0, 344, size, 12);
      ctx.fillStyle = '#8FA491';
      ctx.fillRect(0, 356, size, 5);
      // Crisp Parisian picture-frame moldings
      const drawFrame = (x: number, y: number, w: number, h: number) => {
        ctx.strokeStyle = '#99AD9B';
        ctx.lineWidth = 6;
        ctx.strokeRect(x + 2, y + 2, w, h);
        ctx.strokeStyle = '#E6EFE6';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, w, h);
      };
      drawFrame(28, 48, 200, 268);
      drawFrame(284, 48, 200, 268);
      drawFrame(28, 384, 200, 102);
      drawFrame(284, 384, 200, 102);
      return makeTex(c, maxAnisotropy, 2, 1);
    }

    // --- NEW 9: GIẤY DÓ TRÚC THANH (Washi / Dó Paper Bamboo) ---
    if (wallpaper === 'trad-washi-bamboo') {
      ctx.fillStyle = '#ECE4D3';
      ctx.fillRect(0, 0, size, size);
      // Handmade dó-paper natural warm flecks & subtle fibers
      ctx.fillStyle = 'rgba(182, 162, 130, 0.22)';
      for (let i = 0; i < 320; i++) {
        const fx = (i * 83) % size;
        const fy = (i * 119) % size;
        ctx.fillRect(fx, fy, 10 + (i % 14), 1.3);
      }
      // Subtle lower timber dado trim
      ctx.fillStyle = '#8A6746';
      ctx.fillRect(0, 496, size, 16);
      // Minimalist ink-wash bamboo stalks rising softly
      const drawStalk = (x: number, tilt: number, alpha: number, wid: number) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#4B6450';
        ctx.lineWidth = wid;
        let curY = size;
        let curX = x;
        for (let seg = 0; seg < 6; seg++) {
          const nextY = curY - 78;
          const nextX = curX + tilt;
          ctx.beginPath();
          ctx.moveTo(curX, curY);
          ctx.lineTo(nextX, nextY);
          ctx.stroke();
          // Bamboo node ring
          ctx.fillStyle = '#3B5240';
          ctx.fillRect(nextX - wid * 0.9, nextY - 2, wid * 1.8, 4);
          // Delicate bamboo leaves from upper nodes
          if (seg >= 1) {
            for (const ang of [-0.65, -0.2, 0.35, 0.72]) {
              ctx.save();
              ctx.translate(nextX, nextY);
              ctx.rotate(ang + (seg % 2) * 0.12);
              ctx.fillStyle = '#5C7B60';
              ctx.beginPath();
              ctx.ellipse(26, 0, 26, 4.5, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
          curX = nextX;
          curY = nextY;
        }
        ctx.restore();
      };
      drawStalk(110, 6, 0.34, 8);
      drawStalk(148, -4, 0.22, 6);
      drawStalk(395, -5, 0.26, 7);
      return makeTex(c, maxAnisotropy, 2, 1);
    }

    // Default: butter-check (warm cream plaid)
    ctx.fillStyle = '#F2E5C0';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(222, 185, 110, 0.26)';
    for (let x = 0; x < size; x += 128) ctx.fillRect(x, 0, 64, size);
    for (let y = 0; y < size; y += 128) ctx.fillRect(0, y, size, 64);
    ctx.strokeStyle = 'rgba(205, 165, 92, 0.18)';
    ctx.lineWidth = 2;
    for (let x = 0; x < size; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    return makeTex(c, maxAnisotropy, 3, 2);
  });
}

function drawEncausticTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  tileSize: number,
  bgHex: string,
  primaryHex: string,
  accentHex: string,
  goldHex: string
) {
  const half = tileSize * 0.5;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, tileSize, tileSize);

  // Subtle tile grout border
  ctx.strokeStyle = 'rgba(90, 82, 74, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, tileSize - 3, tileSize - 3);

  // Corner quarter lotus-petal arches (unite seamlessly into full medallions across adjacent tiles!)
  for (const [cx, cy, start] of [
    [0, 0, 0],
    [tileSize, 0, Math.PI * 0.5],
    [tileSize, tileSize, Math.PI],
    [0, tileSize, Math.PI * 1.5],
  ] as const) {
    ctx.fillStyle = primaryHex;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, half * 0.48, start, start + Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = bgHex;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, half * 0.30, start, start + Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = goldHex;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, half * 0.14, start, start + Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  // Center Indochine 8-petal floral rosette star
  ctx.save();
  ctx.translate(half, half);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, half * 0.58, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = primaryHex;
    ctx.beginPath();
    ctx.ellipse(0, -half * 0.34, half * 0.14, half * 0.30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.ellipse(0, -half * 0.28, half * 0.10, half * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.arc(0, 0, half * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = goldHex;
  ctx.beginPath();
  ctx.arc(0, 0, half * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawHerringboneParquet(
  ctx: CanvasRenderingContext2D,
  size: number,
  palette: string[],
  groutHex: string
) {
  ctx.fillStyle = groutHex;
  ctx.fillRect(0, 0, size, size);
  const unit = 32; // 2:1 seamless L-brick herringbone parquet!
  const drawPlank = (x: number, y: number, w: number, h: number, idx: number, horiz: boolean) => {
    const base = palette[idx % palette.length];
    ctx.fillStyle = base;
    ctx.fillRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4);
    ctx.strokeStyle = 'rgba(46, 26, 14, 0.15)';
    ctx.lineWidth = 1.2;
    if (horiz) {
      for (let gy = 7; gy < h - 4; gy += 7) {
        ctx.beginPath();
        ctx.moveTo(x + 2, y + gy);
        ctx.lineTo(x + w - 2, y + gy + ((idx % 2) * 2 - 1));
        ctx.stroke();
      }
    } else {
      for (let gx = 7; gx < w - 4; gx += 7) {
        ctx.beginPath();
        ctx.moveTo(x + gx, y + 2);
        ctx.lineTo(x + gx + ((idx % 2) * 2 - 1), y + h - 2);
        ctx.stroke();
      }
    }
    // Delicate bevel highlight edge
    ctx.strokeStyle = 'rgba(255, 240, 220, 0.14)';
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  };

  let pIdx = 0;
  for (let row = 0; row < size / unit; row++) {
    for (let col = 0; col < size / unit; col++) {
      const parity = (row + col) % 2 === 0;
      const x = col * unit;
      const y = row * unit;
      if (parity) {
        // Horizontal plank pair in a 64x32 module (tiled cleanly per 64x64 cell)
        if (col % 2 === 0) drawPlank(x, y, unit * 2, unit, pIdx++, true);
      } else {
        if (row % 2 === 0) drawPlank(x, y, unit, unit * 2, pIdx++, false);
      }
    }
  }
  // Fill seam wraps smoothly so edges repeat identically
  for (let row = 0; row < size / unit; row++) {
    const y = row * unit;
    if ((row + (size / unit - 1)) % 2 === 0 && (size / unit - 1) % 2 === 0) {
      drawPlank(size - unit, y, unit, unit, pIdx++, true);
    }
  }
  // Simpler guaranteed seamless alternating herringbone grid over 512x512 (8x8 cells of 64x64)
  ctx.fillStyle = groutHex;
  ctx.fillRect(0, 0, size, size);
  const cell = 64;
  pIdx = 0;
  for (let cy = 0; cy < size; cy += cell) {
    for (let cx = 0; cx < size; cx += cell) {
      const flip = ((cx / cell) + (cy / cell)) % 2 === 1;
      if (flip) {
        drawPlank(cx, cy, cell, cell * 0.5, pIdx++, true);
        drawPlank(cx, cy + cell * 0.5, cell, cell * 0.5, pIdx++, true);
      } else {
        drawPlank(cx, cy, cell * 0.5, cell, pIdx++, false);
        drawPlank(cx + cell * 0.5, cy, cell * 0.5, cell, pIdx++, false);
      }
    }
  }
}

function createFloorTexture(floor: RoomFloor, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`floor:v2:${floor}`, () => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    if (floor === 'dark-slate') {
      ctx.fillStyle = '#384349';
      ctx.fillRect(0, 0, size, size);
      const tones = ['#455359', '#3F4C52', '#4B5960', '#3C484E'];
      const step = 128;
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          ctx.fillStyle = tones[(r * 3 + col) % tones.length];
          ctx.fillRect(col * step + 4, r * step + 4, step - 8, step - 8);
        }
      }
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    if (floor === 'warm-terracotta') {
      ctx.fillStyle = '#5B3829';
      ctx.fillRect(0, 0, size, size);
      const tones = ['#794935', '#6E4130', '#814E39', '#673C2C'];
      const step = 128;
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          ctx.fillStyle = tones[(r * 3 + col) % tones.length];
          ctx.fillRect(col * step + 4, r * step + 4, step - 8, step - 8);
        }
      }
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    if (floor === 'aqua-mosaic') {
      ctx.fillStyle = '#97CED3';
      ctx.fillRect(0, 0, size, size);
      const tones = ['#BCE6EA', '#A7DCE2', '#7CBEC7', '#D8F1F4'];
      const step = 64;
      for (let r = 0; r < 8; r++) {
        for (let col = 0; col < 8; col++) {
          ctx.fillStyle = tones[(r * 5 + col * 3) % tones.length];
          ctx.fillRect(col * step + 3, r * step + 3, step - 6, step - 6);
        }
      }
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    if (floor === 'snow-floor') {
      ctx.fillStyle = '#ECF4FC';
      ctx.fillRect(0, 0, size, size);
      const drifts = [
        [96, 120, 112, 'rgba(196, 222, 245, 0.42)'],
        [364, 184, 136, 'rgba(202, 226, 248, 0.36)'],
        [196, 384, 124, 'rgba(196, 222, 245, 0.38)'],
        [444, 424, 96, 'rgba(206, 229, 248, 0.35)'],
        [272, 80, 88, 'rgba(255, 255, 255, 0.78)'],
        [88, 304, 92, 'rgba(255, 255, 255, 0.72)'],
      ] as const;
      for (const [dx, dy, dr, col] of drifts) {
        const g = ctx.createRadialGradient(dx, dy, 8, dx, dy, dr);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(236, 244, 252, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 42; i++) {
        ctx.beginPath();
        ctx.arc((i * 146 + 19) % size, (i * 214 + 11) % size, i % 3 === 0 ? 4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    // --- NEW 1: GẠCH BÔNG ĐÔNG DƯƠNG XANH ---
    if (floor === 'tet-encaustic-jade') {
      for (let y = 0; y < size; y += 256) {
        for (let x = 0; x < size; x += 256) {
          drawEncausticTile(ctx, x, y, 256, '#F4EEE1', '#487C70', '#B96F4B', '#C9A452');
        }
      }
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    // --- NEW 2: GẠCH BÔNG TẾT ĐỎ KEM ---
    if (floor === 'tet-encaustic-ruby') {
      for (let y = 0; y < size; y += 256) {
        for (let x = 0; x < size; x += 256) {
          drawEncausticTile(ctx, x, y, 256, '#F7EFE0', '#9E2D28', '#3F6E5D', '#D9A944');
        }
      }
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    // --- NEW 3: GỖ GỤ XƯƠNG CÁ TẾT (Rosewood Parquet) ---
    if (floor === 'tet-rosewood-parquet') {
      drawHerringboneParquet(
        ctx,
        size,
        ['#6F3A26', '#7C422B', '#64321F', '#864A30', '#5E2E1C'],
        '#3E1D11'
      );
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    // --- NEW 4: SÀN GỖ SỒI XƯƠNG CÁ (Nordic Oak Parquet) ---
    if (floor === 'modern-oak-herringbone') {
      drawHerringboneParquet(
        ctx,
        size,
        ['#D2AF85', '#C7A175', '#DAB991', '#BC966B', '#CFA97E'],
        '#9A7650'
      );
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    // --- NEW 5: ĐÁ CARO KEM XÁM (Parisian Honed Marble Checkerboard) ---
    if (floor === 'modern-check-marble') {
      const step = 128;
      ctx.fillStyle = '#C9C4BA';
      ctx.fillRect(0, 0, size, size);
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          const isDark = (r + col) % 2 === 1;
          ctx.fillStyle = isDark ? '#989690' : '#F1EDE5';
          ctx.fillRect(col * step + 2, r * step + 2, step - 4, step - 4);
          // Delicate diagonal marble vein inside each tile
          ctx.strokeStyle = isDark ? 'rgba(235, 232, 224, 0.22)' : 'rgba(138, 134, 126, 0.24)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(col * step + 10, r * step + 26 + ((r + col) % 3) * 16);
          ctx.bezierCurveTo(
            col * step + 50,
            r * step + 68,
            col * step + 92,
            r * step + 34,
            col * step + step - 10,
            r * step + step - 24
          );
          ctx.stroke();
        }
      }
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    // --- NEW 6: ĐÁ MÀI TERRAZZO SÁNG ---
    if (floor === 'modern-terrazzo-floor') {
      ctx.fillStyle = '#E6DDD0';
      ctx.fillRect(0, 0, size, size);
      const chips = ['#BE6F52', '#7C9482', '#4D5256', '#D9AE66', '#FAF7F0', '#A49B8F'];
      for (let i = 0; i < 200; i++) {
        const cx = (i * 101 + (i % 7) * 23) % size;
        const cy = (i * 139 + (i % 5) * 31) % size;
        const r = 4.5 + (i % 5) * 2.4;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i * 0.9) % Math.PI);
        ctx.fillStyle = chips[i % chips.length];
        ctx.beginPath();
        ctx.moveTo(-r, -r * 0.35);
        ctx.lineTo(r * 0.4, -r * 0.9);
        ctx.lineTo(r, r * 0.3);
        ctx.lineTo(-r * 0.25, r * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(130, 122, 110, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 254, 254);
      ctx.strokeRect(257, 1, 254, 254);
      ctx.strokeRect(1, 257, 254, 254);
      ctx.strokeRect(257, 257, 254, 254);
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    // --- NEW 7: XI MĂNG MÀI TỐI GIẢN (Microcement) ---
    if (floor === 'modern-microcement') {
      ctx.fillStyle = '#BDB8AF';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 36; i++) {
        const rx = (i * 97 + 14) % size;
        const ry = (i * 131 + 22) % size;
        const r = 48 + (i % 4) * 24;
        const g = ctx.createRadialGradient(rx, ry, 6, rx, ry, r);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(218, 214, 206, 0.36)' : 'rgba(148, 143, 134, 0.28)');
        g.addColorStop(1, 'rgba(189, 184, 175, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Ultra-subtle architectural expansion joints
      ctx.strokeStyle = 'rgba(116, 111, 102, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(256, 0);
      ctx.lineTo(256, size);
      ctx.moveTo(0, 256);
      ctx.lineTo(size, 256);
      ctx.stroke();
      return makeTex(c, maxAnisotropy, 2, 2);
    }

    // --- NEW 8: CHIẾU CÓI TATAMI ---
    if (floor === 'trad-tatami-mat') {
      const drawMat = (x: number, y: number, w: number, h: number, horizWeave: boolean, shade: string) => {
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, w, h);
        // Fine woven straw rush lines
        ctx.strokeStyle = 'rgba(128, 118, 66, 0.20)';
        ctx.lineWidth = 1.4;
        if (horizWeave) {
          for (let ly = y + 4; ly < y + h; ly += 5) {
            ctx.beginPath();
            ctx.moveTo(x, ly);
            ctx.lineTo(x + w, ly);
            ctx.stroke();
          }
        } else {
          for (let lx = x + 4; lx < x + w; lx += 5) {
            ctx.beginPath();
            ctx.moveTo(lx, y);
            ctx.lineTo(lx, y + h);
            ctx.stroke();
          }
        }
        // Crisp dark espresso woven fabric border (`heri`)
        ctx.strokeStyle = '#3B2F25';
        ctx.lineWidth = 12;
        ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
        ctx.strokeStyle = '#806A4E';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);
      };
      drawMat(0, 0, 256, 170, true, '#CEC58E');
      drawMat(256, 0, 256, 256, false, '#C4BA82');
      drawMat(0, 170, 256, 342, false, '#C7BD85');
      drawMat(256, 256, 256, 256, true, '#D2C992');
      return makeTex(c, maxAnisotropy, 2, 2);
    }

    // Default: honey-plank wood floor
    ctx.fillStyle = '#B8844F';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#976638';
    for (let y = 0; y < size; y += 64) ctx.fillRect(0, y, size, 5);
    for (let row = 0; row < 8; row++) {
      const offset = (row % 2) * 128;
      for (let x = offset; x < size; x += 256) ctx.fillRect(x, row * 64, 5, 64);
    }
    return makeTex(c, maxAnisotropy, 3, 3);
  });
}

function createWindowSkyTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('window-sky:v2', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#4F9EE8');
    grad.addColorStop(0.42, '#86C6F8');
    grad.addColorStop(0.72, '#CFEAFA');
    grad.addColorStop(1, '#EFF8FF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Warm sun bloom top-right
    const sun = ctx.createRadialGradient(204, 48, 4, 204, 48, 92);
    sun.addColorStop(0, 'rgba(255, 252, 224, 0.92)');
    sun.addColorStop(0.28, 'rgba(255, 240, 185, 0.42)');
    sun.addColorStop(1, 'rgba(255, 240, 185, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 256, 256);

    // Soft puffy layered clouds
    const drawCloud = (cx: number, cy: number, s: number, alpha: number) => {
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      for (const [ox, oy, r] of [
        [-24, 6, 18],
        [-8, -6, 22],
        [14, -2, 20],
        [28, 8, 15],
        [2, 10, 18],
      ]) {
        ctx.beginPath();
        ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawCloud(72, 82, 0.95, 0.88);
    drawCloud(182, 128, 0.72, 0.78);
    drawCloud(56, 154, 0.56, 0.65);

    // Subtle distant green rolling hills & garden treetops near bottom
    ctx.fillStyle = '#92C9AC';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(0, 208);
    ctx.quadraticCurveTo(64, 186, 132, 204);
    ctx.quadraticCurveTo(202, 222, 256, 198);
    ctx.lineTo(256, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#6FB08B';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(0, 226);
    ctx.quadraticCurveTo(78, 206, 162, 226);
    ctx.quadraticCurveTo(222, 240, 256, 218);
    ctx.lineTo(256, 256);
    ctx.closePath();
    ctx.fill();

    // Two tiny distant birds
    ctx.strokeStyle = 'rgba(72, 106, 146, 0.55)';
    ctx.lineWidth = 1.6;
    for (const [bx, by, bs] of [[116, 62, 6], [134, 72, 4.5]]) {
      ctx.beginPath();
      ctx.moveTo(bx - bs, by);
      ctx.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.7, bx, by);
      ctx.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.7, bx + bs, by);
      ctx.stroke();
    }

    // Crisp diagonal glass reflection sheen streaks
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(64, 0);
    ctx.lineTo(0, 118);
    ctx.lineTo(0, 74);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(148, 0);
    ctx.lineTo(174, 0);
    ctx.lineTo(36, 256);
    ctx.lineTo(12, 256);
    ctx.closePath();
    ctx.fill();
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createWinterWindowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('window-winter:v1', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#1B3459');
    grad.addColorStop(0.55, '#345E91');
    grad.addColorStop(1, '#7AAAD4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Moon halo & crisp glowing moon
    const halo = ctx.createRadialGradient(184, 58, 6, 184, 58, 68);
    halo.addColorStop(0, 'rgba(255, 246, 200, 0.96)');
    halo.addColorStop(0.32, 'rgba(255, 238, 178, 0.35)');
    halo.addColorStop(1, 'rgba(255, 238, 178, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#FFF5C8';
    ctx.beginPath();
    ctx.arc(184, 58, 21, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling stars
    ctx.fillStyle = '#FFFDF0';
    for (const [sx, sy, sr] of [[34, 34, 2.2], [72, 22, 1.5], [116, 46, 2], [224, 32, 1.6], [48, 86, 1.4], [142, 92, 1.8], [218, 108, 1.5]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Snowy hills & silhouetted evergreen pine trees
    ctx.fillStyle = '#DDEBF7';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(0, 204);
    ctx.quadraticCurveTo(88, 180, 172, 204);
    ctx.quadraticCurveTo(222, 218, 256, 198);
    ctx.lineTo(256, 256);
    ctx.closePath();
    ctx.fill();

    const drawPine = (px: number, py: number, s: number) => {
      ctx.fillStyle = '#1E4659';
      for (let t = 0; t < 3; t++) {
        ctx.beginPath();
        ctx.moveTo(px, py - (52 - t * 10) * s);
        ctx.lineTo(px - (16 + t * 4) * s, py - (18 - t * 10) * s);
        ctx.lineTo(px + (16 + t * 4) * s, py - (18 - t * 10) * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#EEF6FC';
        ctx.beginPath();
        ctx.moveTo(px, py - (52 - t * 10) * s);
        ctx.lineTo(px - (8 + t * 2) * s, py - (38 - t * 10) * s);
        ctx.lineTo(px + (8 + t * 2) * s, py - (38 - t * 10) * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1E4659';
      }
    };
    drawPine(38, 224, 0.92);
    drawPine(74, 218, 0.65);
    drawPine(208, 222, 0.85);

    // Gentle falling snow specks
    for (const [fx, fy, fr] of [[24, 126, 2.6], [88, 108, 3], [122, 148, 2.4], [164, 124, 3.2], [232, 148, 2.8], [62, 168, 2.2], [186, 174, 2.6]]) {
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Frost haze in corners + glass reflection sheen
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(68, 0);
    ctx.lineTo(0, 124);
    ctx.lineTo(0, 82);
    ctx.closePath();
    ctx.fill();
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createMirrorGlassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('mirror-glass', () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 128, 256);
    grad.addColorStop(0, '#9FB9C5');
    grad.addColorStop(0.5, '#C8DCE4');
    grad.addColorStop(1, '#8FA9B5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);

    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.moveTo(10, 60);
    ctx.lineTo(110, 10);
    ctx.lineTo(118, 34);
    ctx.lineTo(18, 84);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(14, 150);
    ctx.lineTo(112, 102);
    ctx.lineTo(118, 120);
    ctx.lineTo(20, 168);
    ctx.closePath();
    ctx.fill();
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createCabinetPanelTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`cab-panel:${baseHex}`, () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = shadeHex(baseHex, 0.72);
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 112, 112);
    ctx.fillStyle = shadeHex(baseHex, 1.07);
    ctx.fillRect(16, 16, 96, 96);
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createOctopusSpotTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, shadeHex(baseHex, 1.18));
  grad.addColorStop(0.5, baseHex);
  grad.addColorStop(1, shadeHex(baseHex, 0.92));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Soft pastel spots restricted to lower skirt & tentacle zones so face stays clean
  ctx.fillStyle = shadeHex(baseHex, 0.76);
  ctx.globalAlpha = 0.72;
  const spots: Array<[number, number, number]> = [
    [22, 82, 8],
    [66, 96, 10],
    [110, 84, 7],
    [152, 98, 9],
    [196, 86, 8],
    [236, 94, 9],
    [42, 114, 7],
    [132, 114, 7],
    [214, 114, 8],
  ];
  for (const [x, y, r] of spots) {
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.1, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return makeTex(c, maxAnisotropy, 1, 1);
}

function createSoftOctopusBodyGeometry(): THREE.LatheGeometry {
  // Smooth plush bell profile with gently flattened soft top at y = 0.34
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.145),
    new THREE.Vector2(0.155, 0.148),
    new THREE.Vector2(0.192, 0.175),
    new THREE.Vector2(0.200, 0.215),
    new THREE.Vector2(0.188, 0.262),
    new THREE.Vector2(0.160, 0.304),
    new THREE.Vector2(0.125, 0.332),
    new THREE.Vector2(0.082, 0.340),
    new THREE.Vector2(0.0, 0.340),
  ];
  const geo = new THREE.LatheGeometry(profile, 28);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedTentacleGeometry(): THREE.BufferGeometry {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.095, 0.215, 0),
    new THREE.Vector3(0.168, 0.142, 0),
    new THREE.Vector3(0.184, 0.028, 0)
  );
  const pathSteps = 10;
  const radialSegs = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const binormal = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= pathSteps; i++) {
    const t = i / pathSteps;
    const center = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    const normal = new THREE.Vector3().crossVectors(binormal, tangent).normalize();

    // Smooth plump taper ending in rounded cushion foot
    const r =
      t < 0.78
        ? THREE.MathUtils.lerp(0.056, 0.038, t / 0.78)
        : Math.cos(((t - 0.78) / 0.22) * Math.PI * 0.45) * 0.038;

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const px = center.x + (normal.x * ca + binormal.x * sa) * r;
      const py = center.y + (normal.y * ca + binormal.y * sa) * r;
      const pz = center.z + (normal.z * ca + binormal.z * sa) * r;
      positions.push(px, Math.max(0.002, py), pz);
      uvs.push(j / radialSegs, 0.55 + t * 0.45);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < pathSteps; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const tipIdx = positions.length / 3;
  const endPos = curve.getPoint(1);
  positions.push(endPos.x, 0.002, endPos.z);
  uvs.push(0.5, 1.0);
  const lastRingStart = pathSteps * stride;
  for (let j = 0; j < radialSegs; j++) {
    indices.push(lastRingStart + j, lastRingStart + j + 1, tipIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createRugTexture(accentHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`rug:${accentHex}`, () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const rings: Array<[number, string]> = [
      [126, '#7D8B2E'],
      [106, '#E5BE35'],
      [82, accentHex],
      [56, '#E7BF37'],
      [34, shadeHex(accentHex, 1.15)],
    ];
    for (const [r, col] of rings) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    for (const r of [116, 94, 68, 44]) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createBookCoverTexture(colorHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`book:${colorHex}`, () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#F7F0DE';
    ctx.fillRect(18, 16, 92, 18);
    ctx.fillStyle = '#E6C257';
    ctx.fillRect(14, 108, 100, 6);
    ctx.fillStyle = shadeHex(colorHex, 0.7);
    ctx.fillRect(0, 0, 14, 128);
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createWallArtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('wall-art:v2', () => {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 224;
    const ctx = c.getContext('2d')!;
    const sky = ctx.createLinearGradient(0, 0, 0, 165);
    sky.addColorStop(0, '#BCE2F7');
    sky.addColorStop(1, '#FAF1D6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 192, 224);

    // Sun & soft clouds
    ctx.fillStyle = '#F8CF58';
    ctx.beginPath();
    ctx.arc(146, 44, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.beginPath();
    ctx.arc(44, 48, 14, 0, Math.PI * 2);
    ctx.arc(60, 44, 18, 0, Math.PI * 2);
    ctx.arc(76, 49, 13, 0, Math.PI * 2);
    ctx.fill();

    // Rolling sage & meadow hills
    ctx.fillStyle = '#9AD296';
    ctx.beginPath();
    ctx.ellipse(54, 178, 86, 48, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7DC07E';
    ctx.beginPath();
    ctx.ellipse(145, 192, 92, 54, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(0, 174, 192, 50);

    // Stem & cozy blooming flower bouquet in foreground
    ctx.strokeStyle = '#4B8E4A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(82, 186);
    ctx.quadraticCurveTo(76, 138, 80, 108);
    ctx.moveTo(82, 172);
    ctx.quadraticCurveTo(106, 145, 114, 128);
    ctx.stroke();

    const drawFlower = (fx: number, fy: number, rad: number, petalCol: string) => {
      ctx.fillStyle = petalCol;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * rad, fy + Math.sin(a) * rad, rad * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#F7DC5B';
      ctx.beginPath();
      ctx.arc(fx, fy, rad * 0.65, 0, Math.PI * 2);
      ctx.fill();
    };
    drawFlower(80, 102, 14, '#E87395');
    drawFlower(116, 124, 11, '#F39C6B');
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createLatteFoamTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('latte-foam', () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#734525';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#F3E3CA';
    ctx.beginPath();
    ctx.arc(52, 54, 16, 0, Math.PI * 2);
    ctx.arc(76, 54, 16, 0, Math.PI * 2);
    ctx.moveTo(37, 60);
    ctx.lineTo(64, 92);
    ctx.lineTo(91, 60);
    ctx.fill();
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createPaintedPlateTexture(
  variant: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  return cachedTex(`ceramic-plate:v2:${variant}`, () => {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const cx = 64;
    const cy = 64;

    ctx.fillStyle = '#FAF5EA';
    ctx.fillRect(0, 0, size, size);

    const palettes = [
      { rim: '#3D6FA8', accent: '#79A8D8', center: '#2F5685', leaf: '#62986B' },
      { rim: '#D97B48', accent: '#F2BF5B', center: '#C45335', leaf: '#75A864' },
      { rim: '#619C79', accent: '#E8898C', center: '#4B7D60', leaf: '#82B98B' },
      { rim: '#926EB8', accent: '#EE95B2', center: '#744F99', leaf: '#75B084' },
    ];
    const pal = palettes[variant % palettes.length];

    // Outer decorative hand-painted rim bands
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.stroke();

    // Scalloped border dots around rim
    ctx.fillStyle = pal.rim;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 51, cy + Math.sin(a) * 51, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center botanical ceramic motif
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? pal.accent : pal.leaf;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = pal.center;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FCE68A';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
    ctx.fill();

    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createTvScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('tv-screen:cozy-show:v1', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const ctx = c.getContext('2d')!;

    const sky = ctx.createLinearGradient(0, 0, 0, 140);
    sky.addColorStop(0, '#6BC5F8');
    sky.addColorStop(1, '#DCF3FF');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 192);

    // Rainbow arc
    const rainbow = ['#FF7E8B', '#FFB85E', '#FFE26A', '#7BD98A', '#79B8FF'];
    rainbow.forEach((col, idx) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(178, 128, 72 - idx * 6, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    });

    // Sun & clouds
    ctx.fillStyle = '#FFD952';
    ctx.beginPath();
    ctx.arc(48, 42, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (const [cx, cy] of [
      [112, 44],
      [204, 52],
    ]) {
      ctx.beginPath();
      ctx.arc(cx - 12, cy + 3, 10, 0, Math.PI * 2);
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.arc(cx + 12, cy + 4, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Meadow hill
    ctx.fillStyle = '#73C776';
    ctx.beginPath();
    ctx.ellipse(128, 178, 165, 58, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(0, 148, 256, 44);

    // Cute cartoon cottage in the show
    ctx.fillStyle = '#FFF0CF';
    ctx.fillRect(86, 98, 56, 44);
    ctx.fillStyle = '#E56B6F';
    ctx.beginPath();
    ctx.moveTo(76, 100);
    ctx.lineTo(114, 70);
    ctx.lineTo(152, 100);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8B5A3C';
    ctx.fillRect(107, 118, 14, 24);
    ctx.fillStyle = '#97D7F6';
    ctx.fillRect(92, 108, 11, 11);
    ctx.fillRect(125, 108, 11, 11);

    // Little happy chick / character waving
    ctx.fillStyle = '#FFD24A';
    ctx.beginPath();
    ctx.arc(178, 134, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EE7633';
    ctx.beginPath();
    ctx.moveTo(190, 132);
    ctx.lineTo(200, 136);
    ctx.lineTo(190, 140);
    ctx.closePath();
    ctx.fill();

    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createDesktopScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('desktop-pc-screen:v1', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext('2d')!;

    // Soft pastel sky-mint desktop wallpaper
    const bg = ctx.createLinearGradient(0, 0, 256, 160);
    bg.addColorStop(0, '#85C8F2');
    bg.addColorStop(0.55, '#B6E6D8');
    bg.addColorStop(1, '#FBE2C4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 160);

    // Desktop shortcut icons on left
    const icons = ['#FF8FA8', '#FFD15C', '#71C48C', '#76A6E8'];
    icons.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(14, 14 + i * 28, 18, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(14, 34 + i * 28, 18, 3);
    });

    // Cozy floating app window
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(54, 18, 178, 110);
    ctx.fillStyle = '#F28AA8';
    ctx.fillRect(54, 18, 178, 18);
    // Window dots
    ctx.fillStyle = '#FFE084';
    ctx.fillRect(216, 23, 8, 8);
    ctx.fillStyle = '#A8E6B8';
    ctx.fillRect(204, 23, 8, 8);
    // Cute cozy content inside window (photo card + lines)
    ctx.fillStyle = '#BCE6F8';
    ctx.fillRect(64, 46, 72, 54);
    ctx.fillStyle = '#73C776';
    ctx.fillRect(64, 82, 72, 18);
    ctx.fillStyle = '#FFD35A';
    ctx.beginPath();
    ctx.arc(82, 60, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E6DCD2';
    for (let r = 0; r < 4; r++) {
      ctx.fillRect(146, 50 + r * 14, 72 - (r % 2) * 14, 8);
    }

    // Bottom taskbar
    ctx.fillStyle = 'rgba(42, 48, 62, 0.86)';
    ctx.fillRect(0, 140, 256, 20);
    ctx.fillStyle = '#76D68B';
    ctx.fillRect(8, 144, 12, 12);

    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createDualPcWallpaperTexture(maxAnisotropy: number, isVertical = false): THREE.CanvasTexture {
  return cachedTex(`desktop-pc-pro:${isVertical ? 'v' : 'w'}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = isVertical ? 128 : 320;
    c.height = isVertical ? 224 : 192;
    const ctx = c.getContext('2d')!;
    const W = c.width;
    const H = c.height;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    if (isVertical) {
      grad.addColorStop(0, '#182036');
      grad.addColorStop(0.55, '#253252');
      grad.addColorStop(1, '#1F253A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      // Chat / code window lines
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(8, 10, W - 16, H - 28);
      ctx.fillStyle = '#FF7EB3';
      ctx.fillRect(12, 14, 24, 6);
      const colors = ['#70E1F5', '#FFD194', '#A6F7B0', '#C3A6FF', '#FF9AB8'];
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.globalAlpha = 0.78;
        const indent = (i % 3) * 8;
        ctx.fillRect(14 + indent, 30 + i * 13, 34 + ((i * 23) % 52), 5);
      }
      ctx.globalAlpha = 1;
    } else {
      // Cozy sunset synth-sky mountain desktop wallpaper
      grad.addColorStop(0, '#2B2F6C');
      grad.addColorStop(0.38, '#7A4F9E');
      grad.addColorStop(0.72, '#EC83A2');
      grad.addColorStop(1, '#FFD29E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      // Glowing sun disc
      const sun = ctx.createRadialGradient(W * 0.68, H * 0.44, 6, W * 0.68, H * 0.44, 48);
      sun.addColorStop(0, '#FFF6CC');
      sun.addColorStop(0.45, '#FFB878');
      sun.addColorStop(1, 'rgba(255,140,120,0)');
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(W * 0.68, H * 0.44, 48, 0, Math.PI * 2);
      ctx.fill();
      // Layered mountain silhouettes
      ctx.fillStyle = '#4B3A75';
      ctx.beginPath();
      ctx.moveTo(0, H * 0.74);
      ctx.lineTo(W * 0.22, H * 0.48);
      ctx.lineTo(W * 0.46, H * 0.68);
      ctx.lineTo(W * 0.74, H * 0.50);
      ctx.lineTo(W, H * 0.70);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#252148';
      ctx.beginPath();
      ctx.moveTo(0, H * 0.80);
      ctx.lineTo(W * 0.30, H * 0.60);
      ctx.lineTo(W * 0.58, H * 0.76);
      ctx.lineTo(W * 0.86, H * 0.58);
      ctx.lineTo(W, H * 0.74);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();
      // Subtle translucent UI card + taskbar
      ctx.fillStyle = 'rgba(20, 26, 44, 0.58)';
      ctx.fillRect(16, 18, 128, 76);
      ctx.fillStyle = '#6DE4F6';
      ctx.fillRect(16, 18, 128, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let r = 0; r < 4; r++) {
        ctx.fillRect(26, 36 + r * 12, 82 - (r % 2) * 20, 5);
      }
      // Taskbar
      ctx.fillStyle = 'rgba(18, 22, 34, 0.88)';
      ctx.fillRect(0, H - 18, W, 18);
      const icons = ['#6DE4F6', '#FF86C8', '#FFD56B', '#7CE89F', '#FFFFFF'];
      icons.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(W * 0.5 - 46 + i * 20, H - 14, 11, 10);
      });
    }
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createWovenHamperTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`woven-hamper:${baseHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 128);
    const light = shadeHex(baseHex, 1.12);
    const dark = shadeHex(baseHex, 0.82);
    const step = 16;
    for (let y = 0; y < 128; y += step) {
      for (let x = 0; x < 128; x += step) {
        const even = ((x / step) + (y / step)) % 2 === 0;
        ctx.fillStyle = even ? light : dark;
        if (even) {
          ctx.fillRect(x + 1, y + 2, step - 2, step - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(x + 2, y + 3, step - 4, 3);
        } else {
          ctx.fillRect(x + 2, y + 1, step - 4, step - 2);
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.fillRect(x + 2, y + step - 4, step - 4, 2);
        }
      }
    }
    return makeTex(c, maxAnisotropy, 3, 2);
  });
}

function createAcDisplayTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`ac-front:${baseHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 96);
    g.addColorStop(0, shadeHex(baseHex, 1.04));
    g.addColorStop(0.75, baseHex);
    g.addColorStop(1, shadeHex(baseHex, 0.88));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 96);
    // Sleek recessed horizontal seam line
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(10, 62, 236, 2);
    // Subtle dark LED readout strip on right
    ctx.fillStyle = '#1E2733';
    ctx.fillRect(184, 32, 46, 22);
    ctx.fillStyle = '#6CE5FF';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('24°', 204, 43);
    ctx.fillStyle = '#68E39A';
    ctx.beginPath();
    ctx.arc(222, 43, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Minimal silver accent emblem left
    ctx.fillStyle = '#8FA0B2';
    ctx.fillRect(24, 38, 28, 4);
    ctx.fillStyle = '#5CB2E8';
    ctx.fillRect(24, 44, 14, 2);
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createLedClockTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const snap = getVnDateSnapshot();
  return cachedTex(`led-wall-clock:${snap.timeKey}`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 112;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#11161F';
    ctx.fillRect(0, 0, 256, 112);
    // Subtle LED dot matrix texture
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 4; y < 112; y += 6) {
      for (let x = 4; x < 256; x += 6) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
    const hh = String(snap.hour).padStart(2, '0');
    const mm = String(snap.minute).padStart(2, '0');
    const dd = String(snap.day).padStart(2, '0');
    const mo = String(snap.month).padStart(2, '0');
    // Glowing live time readout
    ctx.shadowColor = '#4FE8FF';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#8CF4FF';
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${hh}:${mm}`, 18, 48);
    // Live date, weekday & temperature bar
    ctx.shadowBlur = 5;
    ctx.fillStyle = '#FF9C66';
    ctx.shadowColor = '#FF7040';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`${dd}/${mo}`, 22, 88);
    ctx.fillStyle = '#88F2A2';
    ctx.shadowColor = '#4CD470';
    ctx.textAlign = 'right';
    ctx.fillText('26°C', 236, 88);
    ctx.fillStyle = '#FFE47A';
    ctx.shadowColor = '#FFD038';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(snap.weekdayShort, 236, 26);
    ctx.shadowBlur = 0;
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createVnCalendarBoardTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const snap = getVnDateSnapshot();
  return cachedTex(`vn-cal-board:${baseHex}:${snap.year}`, () => {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 288;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 0, 288);
    bg.addColorStop(0, shadeHex(baseHex, 1.12));
    bg.addColorStop(0.5, baseHex);
    bg.addColorStop(1, shadeHex(baseHex, 0.72));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 192, 288);
    // Double golden ornate border
    ctx.strokeStyle = '#F5CF64';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 176, 272);
    ctx.strokeStyle = '#FFE79A';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, 14, 164, 260);
    // Gold filigree corner medallions
    for (const [cx, cy] of [[24, 24], [168, 24], [24, 264], [168, 264]]) {
      ctx.fillStyle = '#F5CF64';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Golden header banner & Hoa Mai blossoms
    ctx.fillStyle = '#FFE17D';
    ctx.font = 'bold 15px serif';
    ctx.textAlign = 'center';
    ctx.fillText('PHÚC • LỘC • THỌ', 96, 40);
    ctx.font = 'bold 20px serif';
    ctx.fillStyle = '#FFD34D';
    ctx.fillText(`XUÂN ${snap.year}`, 96, 66);
    // Branch & stylized golden apricot blossoms (Hoa Mai)
    ctx.strokeStyle = '#6E3A18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, 98);
    ctx.quadraticCurveTo(56, 78, 84, 86);
    ctx.moveTo(176, 92);
    ctx.quadraticCurveTo(138, 76, 112, 86);
    ctx.stroke();
    for (const [mx, my, mr] of [[34, 84, 8], [58, 78, 6], [136, 80, 7], [160, 86, 8]]) {
      ctx.fillStyle = '#FFE055';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(mx + Math.cos(a) * mr * 0.6, my + Math.sin(a) * mr * 0.6, mr * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#E06824';
      ctx.beginPath();
      ctx.arc(mx, my, mr * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bottom gold auspicious line
    ctx.fillStyle = '#F5CF64';
    ctx.font = 'bold 12px serif';
    ctx.fillText('AN KHANG THỊNH VƯỢNG', 96, 266);
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createVnCalendarSheetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const snap = getVnDateSnapshot();
  return cachedTex(`vn-cal-sheet:${snap.dateKey}`, () => {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 230;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#FFFCF5';
    ctx.fillRect(0, 0, 192, 230);
    // Red/gold top bar (weekend accent)
    ctx.fillStyle = snap.isWeekend ? '#B81C22' : '#D12B2F';
    ctx.fillRect(0, 0, 192, 38);
    ctx.fillStyle = '#FFF5DC';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(snap.weekdayLabel, 96, 19);
    // Month & year
    ctx.fillStyle = '#3B6E4C';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`THÁNG ${snap.month} • ${snap.year}`, 96, 60);
    // Big iconic Vietnamese bloc date number
    ctx.fillStyle = snap.isWeekend ? '#B81C22' : '#D12B2F';
    ctx.font = 'bold 92px serif';
    ctx.fillText(String(snap.day), 96, 128);
    // Divider line
    ctx.strokeStyle = '#E4C28E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 174);
    ctx.lineTo(172, 174);
    ctx.stroke();
    // Live Vietnamese lunar calendar date (Âm lịch)
    const leapTxt = snap.isLeapMonth ? ' (nhuận)' : '';
    ctx.fillStyle = '#8A5B22';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`Âm lịch: ${snap.lunarDay} / ${snap.lunarMonth}${leapTxt}`, 96, 193);
    ctx.fillStyle = '#5B6270';
    ctx.font = '11px serif';
    ctx.fillText(`Ngày ${snap.dayCanChi} • Năm ${snap.yearCanChi}`, 96, 213);
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createGrandTetCalendarBoardTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const snap = getVnDateSnapshot();
  return cachedTex(`vn-cal-grand-board:${baseHex}:${snap.year}`, () => {
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 480;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 0, 480);
    bg.addColorStop(0, shadeHex(baseHex, 1.15));
    bg.addColorStop(0.5, baseHex);
    bg.addColorStop(1, shadeHex(baseHex, 0.65));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 320, 480);

    // Subtle auspicious diamond brocade sheen
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.14)';
    ctx.lineWidth = 1;
    for (let y = -480; y < 480; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(320, y + 320);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(320, y);
      ctx.lineTo(0, y + 320);
      ctx.stroke();
    }

    // Ornate double gold key-fret frame
    ctx.strokeStyle = '#F7D262';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 296, 456);
    ctx.strokeStyle = '#FFE99D';
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, 276, 436);

    // Golden corner lotus emblems
    for (const [cx, cy] of [[34, 34], [286, 34], [34, 446], [286, 446]]) {
      ctx.fillStyle = '#F7D262';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = baseHex;
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top golden sunburst medallion + Lunar year title
    const sun = ctx.createRadialGradient(160, 96, 12, 160, 96, 76);
    sun.addColorStop(0, 'rgba(255, 228, 120, 0.55)');
    sun.addColorStop(1, 'rgba(255, 228, 120, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(60, 20, 200, 150);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFE68F';
    ctx.font = 'bold 20px serif';
    ctx.fillText('• PHÚC • LỘC • THỌ •', 160, 56);
    ctx.fillStyle = '#FFD345';
    ctx.font = 'bold 34px serif';
    ctx.fillText(`XUÂN ${snap.year}`, 160, 96);
    ctx.fillStyle = '#FFF0B8';
    ctx.font = 'bold 16px serif';
    ctx.fillText(`NĂM ${snap.yearCanChi.toUpperCase()}`, 160, 122);

    // Left Hoa Mai (yellow) & right Hoa Đào (pink) curved branches
    ctx.strokeStyle = '#5E2E14';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(22, 156);
    ctx.quadraticCurveTo(78, 118, 118, 146);
    ctx.moveTo(298, 156);
    ctx.quadraticCurveTo(242, 118, 202, 146);
    ctx.stroke();

    const drawFlower = (fx: number, fy: number, r: number, petalCol: string, centerCol: string) => {
      ctx.fillStyle = petalCol;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * r * 0.62, fy + Math.sin(a) * r * 0.62, r * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = centerCol;
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    };
    drawFlower(46, 134, 12, '#FFE04A', '#D9641A');
    drawFlower(78, 122, 9, '#FFE670', '#D9641A');
    drawFlower(106, 140, 8, '#FFD838', '#D9641A');
    drawFlower(274, 134, 12, '#FFB5CF', '#D94270');
    drawFlower(242, 122, 9, '#FFC6DC', '#D94270');
    drawFlower(214, 140, 8, '#FFA3C4', '#D94270');

    // Bottom auspicious gold calligraphy ribbon
    ctx.fillStyle = '#FFE285';
    ctx.font = 'bold 17px serif';
    ctx.fillText('VẠN SỰ NHƯ Ý', 160, 428);
    ctx.font = 'bold 14px serif';
    ctx.fillStyle = '#F7C955';
    ctx.fillText('AN KHANG THỊNH VƯỢNG', 160, 450);
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createGrandTetCalendarSheetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const snap = getVnDateSnapshot();
  return cachedTex(`vn-cal-grand-sheet:${snap.dateKey}`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 300;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#FFFDF6';
    ctx.fillRect(0, 0, 256, 300);

    // Subtle double red/gold border inside tear-off sheet
    ctx.strokeStyle = '#DFC086';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, 240, 284);

    // Ornate red header banner
    const hdr = ctx.createLinearGradient(0, 0, 256, 0);
    hdr.addColorStop(0, '#A81820');
    hdr.addColorStop(0.5, '#D42B30');
    hdr.addColorStop(1, '#A81820');
    ctx.fillStyle = hdr;
    ctx.fillRect(8, 8, 240, 46);
    ctx.fillStyle = '#FFE8A0';
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(snap.weekdayLabel, 128, 32);

    // Month & year banner
    ctx.fillStyle = '#2F6842';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`THÁNG ${snap.month} NĂM ${snap.year}`, 128, 76);

    // Huge crisp traditional red bloc numeral
    ctx.fillStyle = snap.isWeekend ? '#B21820' : '#D1262B';
    ctx.font = 'bold 116px serif';
    ctx.fillText(String(snap.day), 128, 152);

    // Decorative divider with gold diamond
    ctx.strokeStyle = '#D9B160';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 212);
    ctx.lineTo(116, 212);
    ctx.moveTo(140, 212);
    ctx.lineTo(230, 212);
    ctx.stroke();
    ctx.fillStyle = '#D9B160';
    ctx.beginPath();
    ctx.moveTo(128, 206);
    ctx.lineTo(135, 212);
    ctx.lineTo(128, 218);
    ctx.lineTo(121, 212);
    ctx.closePath();
    ctx.fill();

    // Rich Lunar date info box
    const leapTxt = snap.isLeapMonth ? ' nhuận' : '';
    ctx.fillStyle = '#9E1F24';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`ÂM LỊCH: ${snap.lunarDay} THÁNG ${snap.lunarMonth}${leapTxt}`, 128, 236);
    ctx.fillStyle = '#6E4E1E';
    ctx.font = 'bold 13px serif';
    ctx.fillText(`Ngày ${snap.dayCanChi} • Năm ${snap.yearCanChi}`, 128, 258);
    ctx.fillStyle = '#55606E';
    ctx.font = 'italic 12px serif';
    ctx.fillText(snap.quote, 128, 279);
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createBaoLiXiTexture(glyph: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`tet-bao-li-xi:${glyph}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 288;
    const ctx = c.getContext('2d')!;
    const draw = () => {
      // Rich scarlet glossy Tết paper gradient
      const bg = ctx.createLinearGradient(0, 0, 192, 288);
      bg.addColorStop(0, '#E62228');
      bg.addColorStop(0.55, '#C8161E');
      bg.addColorStop(1, '#9E0F16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 192, 288);

      // Subtle diamond brocade watermark
      ctx.strokeStyle = 'rgba(255, 224, 128, 0.14)';
      ctx.lineWidth = 1.5;
      for (let y = -48; y < 340; y += 34) {
        for (let x = -48; x < 240; x += 34) {
          ctx.beginPath();
          ctx.moveTo(x + 17, y);
          ctx.lineTo(x + 34, y + 17);
          ctx.lineTo(x + 17, y + 34);
          ctx.lineTo(x, y + 17);
          ctx.closePath();
          ctx.stroke();
        }
      }

      // Double gold outer filigree frame
      ctx.strokeStyle = '#F7D05E';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 172, 268);
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, 152, 248);

      // Corner gold L accents
      ctx.fillStyle = '#F7D05E';
      const corners: Array<[number, number, number, number]> = [
        [20, 20, 1, 1],
        [172, 20, -1, 1],
        [20, 268, 1, -1],
        [172, 268, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.fillRect(cx, cy, dx * 22, dy * 6);
        ctx.fillRect(cx, cy, dx * 6, dy * 22);
      }

      // Curved gold-trimmed envelope flap at top
      ctx.fillStyle = '#DC1B22';
      ctx.beginPath();
      ctx.moveTo(10, 10);
      ctx.lineTo(182, 10);
      ctx.lineTo(182, 64);
      ctx.quadraticCurveTo(96, 106, 10, 64);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#F7D05E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(10, 64);
      ctx.quadraticCurveTo(96, 106, 182, 64);
      ctx.stroke();

      // Gold wax-seal coin clasp on flap tip
      ctx.fillStyle = '#F7D05E';
      ctx.beginPath();
      ctx.arc(96, 86, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#B8131A';
      ctx.fillRect(89, 79, 14, 14);

      // Ornate central diamond medallion backing the calligraphy
      ctx.save();
      ctx.translate(96, 178);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#A81118';
      ctx.fillRect(-46, -46, 92, 92);
      ctx.strokeStyle = '#F7D05E';
      ctx.lineWidth = 5;
      ctx.strokeRect(-46, -46, 92, 92);
      ctx.lineWidth = 2;
      ctx.strokeRect(-38, -38, 76, 76);
      ctx.restore();

      // Crisp Vietnamese brush calligraphy word
      ctx.font = '700 46px "Charm", "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(70, 8, 8, 0.55)';
      ctx.fillText(glyph, 98, 182);
      ctx.fillStyle = '#FFE37C';
      ctx.fillText(glyph, 96, 179);

      // Small decorative gold floral dots at bottom
      ctx.fillStyle = '#F7D05E';
      ctx.beginPath();
      ctx.arc(96, 250, 4.5, 0, Math.PI * 2);
      ctx.arc(76, 250, 2.8, 0, Math.PI * 2);
      ctx.arc(116, 250, 2.8, 0, Math.PI * 2);
      ctx.fill();
    };

    draw();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(maxAnisotropy, 4);
    tex.needsUpdate = true;
    if (typeof document !== 'undefined' && document.fonts?.load) {
      document.fonts.load('700 46px "Charm"').then(() => {
        draw();
        tex.needsUpdate = true;
      }).catch(() => {});
    }
    return tex;
  });
}

function createTaperedBranchGeo(
  points: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubularSegments = 12,
  radialSegments = 8
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1.0, radialSegments, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ringStride = radialSegments + 1;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    // Slight root flare near base + graceful smooth taper toward tip
    const flare = t < 0.16 ? (1 - t / 0.16) * 0.24 : 0;
    const radius = rStart * Math.pow(1 - t, 0.85) + rEnd * t + rStart * flare;
    curve.getPointAt(t, center);
    for (let j = 0; j < ringStride; j++) {
      const idx = i * ringStride + j;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(radius).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createBlossomPetalRosetteGeo(): THREE.BufferGeometry {
  // Smooth, gently cupped 5-petal apricot/peach blossom (matching town porcelain urn blooms, upgraded roundness!)
  const positions: number[] = [];
  const indices: number[] = [];
  const petals = 5;
  const rInner = 0.009;
  const rLower = 0.030;
  const rUpper = 0.052;
  const rTip = 0.062;
  const wLower = 0.022;
  const wUpper = 0.026;
  const cupLower = 0.008;
  const cupUpper = 0.017;
  const cupTip = 0.019;

  for (let p = 0; p < petals; p++) {
    const a = (p / petals) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pa = -sa;
    const pb = ca;
    const base = positions.length / 3;

    const pt = (r: number, w: number, y: number): [number, number, number] => [
      ca * r + pa * w,
      y,
      sa * r + pb * w,
    ];
    // 7 verts per rounded cupped petal
    const verts: Array<[number, number, number]> = [
      pt(rInner, 0, 0),
      pt(rLower, wLower, cupLower),
      pt(rUpper, wUpper, cupUpper),
      pt(rTip, wUpper * 0.42, cupTip),
      pt(rTip, -wUpper * 0.42, cupTip),
      pt(rUpper, -wUpper, cupUpper),
      pt(rLower, -wLower, cupLower),
    ];
    for (const [vx, vy, vz] of verts) positions.push(vx, vy, vz);
    indices.push(
      base, base + 1, base + 2,
      base, base + 2, base + 3,
      base, base + 3, base + 4,
      base, base + 4, base + 5,
      base, base + 5, base + 6
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedBlossomLeafGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.030, 0.036, 0, 0.095);
  shape.quadraticCurveTo(-0.030, 0.036, 0, 0);
  const g = new THREE.ShapeGeometry(shape, 6);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const t = ly / 0.095;
    // Gentle natural arch downward + slight central vein fold
    const droopZ = Math.abs(lx) * 0.30 - t * t * 0.028;
    pos.setZ(i, droopZ);
  }
  g.rotateX(-Math.PI * 0.42);
  g.computeVertexNormals();
  return g;
}

function createHoanhPhiTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  return cachedTex(`hoanh-phi:${title}:${subtitle}:${bgHex}:v2`, () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    const draw = () => {
      const bg = ctx.createLinearGradient(0, 0, 0, 192);
      bg.addColorStop(0, shadeHex(bgHex, 1.18));
      bg.addColorStop(0.5, bgHex);
      bg.addColorStop(1, shadeHex(bgHex, 0.72));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 192);
      // Subtle silk sheen diamond brocade
      ctx.strokeStyle = 'rgba(255, 224, 132, 0.10)';
      ctx.lineWidth = 1;
      for (let x = -192; x < 704; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 192, 192);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 192, 0);
        ctx.lineTo(x, 192);
        ctx.stroke();
      }
      // Double gilded key-fret frame
      ctx.strokeStyle = '#F5CF62';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 492, 172);
      ctx.strokeStyle = '#FFE799';
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 22, 468, 148);
      // Ornate corner medallions
      for (const [cx, cy] of [[34, 34], [478, 34], [34, 158], [478, 158]]) {
        ctx.fillStyle = '#F5CF62';
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bgHex;
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 5;
      ctx.fillStyle = '#FFE680';
      const titleFontSz = title.length > 16 ? 48 : 58;
      ctx.font = `700 ${titleFontSz}px "Charm", "Dancing Script", cursive, serif`;
      ctx.fillText(title, 256, subtitle ? 86 : 98);
      if (subtitle) {
        ctx.font = '700 24px "Charm", "Dancing Script", cursive, serif';
        ctx.fillStyle = '#F7CD62';
        ctx.fillText(subtitle, 256, 138);
      }
      ctx.shadowBlur = 0;
    };
    draw();
    const tex = makeTex(c, maxAnisotropy, 1, 1);
    if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
      document.fonts.load('700 54px "Charm"').then(() => {
        draw();
        tex.needsUpdate = true;
      }).catch(() => {});
    }
    return tex;
  });
}

function createCauDoiTexture(
  lines: string[],
  bgHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  return cachedTex(`cau-doi:${lines.join('|')}:${bgHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 144;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 144, 0);
    bg.addColorStop(0, shadeHex(bgHex, 0.85));
    bg.addColorStop(0.5, shadeHex(bgHex, 1.1));
    bg.addColorStop(1, shadeHex(bgHex, 0.85));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 144, 512);
    // Subtle diamond brocade
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.16)';
    ctx.lineWidth = 1;
    for (let y = -144; y < 512; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(144, y + 144);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(144, y);
      ctx.lineTo(0, y + 144);
      ctx.stroke();
    }
    // Gold border
    ctx.strokeStyle = '#F5CF62';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 128, 496);
    ctx.strokeStyle = '#FFE89D';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 16, 112, 480);

    // Top & bottom cloud medallions
    for (const cy of [42, 470]) {
      ctx.fillStyle = '#F5CF62';
      ctx.beginPath();
      ctx.arc(72, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bgHex;
      ctx.beginPath();
      ctx.arc(72, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE278';
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = 3;
    const step = 368 / Math.max(lines.length, 1);
    ctx.font = 'bold 28px serif';
    lines.forEach((word, i) => {
      ctx.fillText(word, 72, 76 + step * (i + 0.5));
    });
    ctx.shadowBlur = 0;
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createTetFanTexture(bgHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`tet-fan:${bgHex}:v2`, () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const draw = () => {
      const bg = ctx.createRadialGradient(256, 256, 20, 256, 256, 260);
      bg.addColorStop(0, shadeHex(bgHex, 0.72));
      bg.addColorStop(0.55, bgHex);
      bg.addColorStop(1, shadeHex(bgHex, 1.15));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      // Subtle silk diamond brocade sheen
      ctx.strokeStyle = 'rgba(255, 224, 132, 0.14)';
      ctx.lineWidth = 1;
      for (let i = -256; i < 768; i += 24) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 256, 256);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i + 256, 0);
        ctx.lineTo(i, 256);
        ctx.stroke();
      }

      // Alternating soft pleat shading radiating from bottom center (256, 256)
      for (let i = 0; i < 16; i++) {
        const a0 = Math.PI + (i / 16) * Math.PI;
        const a1 = Math.PI + ((i + 1) / 16) * Math.PI;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.moveTo(256, 256);
        ctx.arc(256, 256, 256, a0, a1);
        ctx.closePath();
        ctx.fill();
      }

      // Double gold curved rim border & inner ring
      ctx.strokeStyle = '#F7D262';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(256, 256, 246, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FFE899';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(256, 256, 228, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Painted golden apricot blossom sprigs framing left & right
      const drawFl = (fx: number, fy: number, r: number) => {
        ctx.fillStyle = '#FFE668';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * r * 0.6, fy + Math.sin(a) * r * 0.6, r * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#D96414';
        ctx.beginPath();
        ctx.arc(fx, fy, r * 0.25, 0, Math.PI * 2);
        ctx.fill();
      };
      ctx.strokeStyle = '#5B3418';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(70, 218);
      ctx.quadraticCurveTo(118, 175, 160, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(442, 218);
      ctx.quadraticCurveTo(394, 175, 352, 128);
      ctx.stroke();
      drawFl(116, 172, 14);
      drawFl(148, 140, 11);
      drawFl(94, 198, 10);
      drawFl(396, 172, 14);
      drawFl(364, 140, 11);
      drawFl(418, 198, 10);

      // Subtle inner gold halo medallion behind calligraphy
      ctx.strokeStyle = 'rgba(255, 226, 122, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(256, 134, 62, 0, Math.PI * 2);
      ctx.stroke();

      // Bold flowing brush-calligraphy "Phúc" centered well inside visible arc!
      ctx.fillStyle = '#FFE882';
      ctx.font = '700 88px "Charm", "Dancing Script", cursive, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 7;
      ctx.fillText('Phúc', 256, 134);
      ctx.shadowBlur = 0;
    };
    draw();
    const tex = makeTex(c, maxAnisotropy, 1, 1);
    if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
      document.fonts.load('700 88px "Charm"').then(() => {
        draw();
        tex.needsUpdate = true;
      }).catch(() => {});
    }
    return tex;
  });
}

function createWickerTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`wicker-weave:${baseHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = shadeHex(baseHex, 0.65);
    ctx.fillRect(0, 0, 256, 256);
    const cols = 8;
    const rows = 12;
    const cw = 256 / cols;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cw + (r % 2 === 0 ? 0 : cw * 0.5);
        const drawStrand = (sx: number) => {
          const g = ctx.createLinearGradient(sx, r * rh, sx, (r + 1) * rh);
          g.addColorStop(0, shadeHex(baseHex, 0.72));
          g.addColorStop(0.42, shadeHex(baseHex, 1.18));
          g.addColorStop(0.68, baseHex);
          g.addColorStop(1, shadeHex(baseHex, 0.62));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(sx + 1, r * rh + 1.5, cw - 2, rh - 3, 4);
          ctx.fill();
        };
        drawStrand(x);
        if (x + cw > 256) drawStrand(x - 256);
      }
    }
    return makeTex(c, maxAnisotropy, 2, 1);
  });
}

function createPorcelainVaseTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`porcelain-vase:${baseHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const lower = baseHex.toLowerCase();
    const isBronze =
      lower === '#b89042' ||
      lower === '#8b6830' ||
      lower === '#9e7434' ||
      lower === '#735428' ||
      lower === '#6e4c26' ||
      lower === '#593b1c';
    const isDark = lower.startsWith('#3') || lower.startsWith('#4') || lower.startsWith('#5') || lower.startsWith('#6') || lower === '#8b1e22';

    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    if (isBronze) {
      bg.addColorStop(0, shadeHex(baseHex, 1.18));
      bg.addColorStop(0.45, baseHex);
      bg.addColorStop(1, shadeHex(baseHex, 0.72));
    } else {
      bg.addColorStop(0, shadeHex(baseHex, 1.05));
      bg.addColorStop(0.5, baseHex);
      bg.addColorStop(1, shadeHex(baseHex, 0.88));
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    const motifCol = isBronze || isDark ? '#EBC258' : '#1E4C9A';
    const softCol = isBronze || isDark ? 'rgba(255, 224, 132, 0.35)' : 'rgba(42, 92, 168, 0.28)';
    const goldCol = '#E4B84A';

    // Top neck & shoulder ornamental bands
    ctx.fillStyle = goldCol;
    ctx.fillRect(0, 20, 512, 10);
    ctx.fillRect(0, 48, 512, 6);
    ctx.fillStyle = motifCol;
    for (let x = 0; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 62);
      ctx.lineTo(x + 16, 86);
      ctx.lineTo(x + 32, 62);
      ctx.closePath();
      ctx.fill();
    }

    // Center scrolling lotus & cloud garland (4 repeating panels around vessel)
    ctx.strokeStyle = motifCol;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 240);
    for (let x = 0; x <= 512; x += 16) {
      ctx.lineTo(x, 240 + Math.sin((x / 512) * Math.PI * 8) * 34);
    }
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const cx = i * 128 + 64;
      const cy = 246;
      // Soft halo
      ctx.fillStyle = softCol;
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.fill();
      // Stylized lotus bloom
      ctx.fillStyle = motifCol;
      for (let p = -2; p <= 2; p++) {
        ctx.save();
        ctx.translate(cx, cy + 16);
        ctx.rotate(p * 0.36);
        ctx.beginPath();
        ctx.ellipse(0, -24, 10, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = isBronze ? '#7A561E' : goldCol;
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 8, 0, Math.PI * 2);
      ctx.fill();
      // Side curved leaves
      ctx.fillStyle = motifCol;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + s * 42, cy + 28, 16, 7, s * -0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bottom scalloped lotus petal border around foot
    ctx.strokeStyle = motifCol;
    ctx.lineWidth = 4;
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = softCol;
      ctx.beginPath();
      ctx.moveTo(x + 2, 468);
      ctx.quadraticCurveTo(x + 16, 372, x + 30, 468);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = goldCol;
    ctx.fillRect(0, 470, 512, 12);
    ctx.fillStyle = motifCol;
    ctx.fillRect(0, 488, 512, 8);

    // Subtle porcelain/bronze specular vertical streak
    const sheen = ctx.createLinearGradient(0, 0, 512, 0);
    sheen.addColorStop(0.18, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.28, 'rgba(255,255,255,0.16)');
    sheen.addColorStop(0.38, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 512, 512);

    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createPorcelainPlateTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`porcelain-plate:${baseHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const lower = baseHex.toLowerCase();
    const isLight = lower.startsWith('#f') || lower.startsWith('#e') || lower.startsWith('#d');
    const bg = ctx.createRadialGradient(128, 128, 16, 128, 128, 128);
    bg.addColorStop(0, isLight ? '#FFFCF5' : shadeHex(baseHex, 1.15));
    bg.addColorStop(0.75, baseHex);
    bg.addColorStop(1, shadeHex(baseHex, 0.82));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    const accent = isLight ? '#1E4C9A' : '#F2C652';
    ctx.strokeStyle = '#E6B846';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 96, 0, Math.PI * 2);
    ctx.stroke();

    // Central lotus rosette
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? accent : 'rgba(230, 184, 70, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, -46, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#E6B846';
    ctx.beginPath();
    ctx.arc(128, 128, 16, 0, Math.PI * 2);
    ctx.fill();
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createBanhChungTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('banh-chung-leaf:v1', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 256, 256);
    bg.addColorStop(0, '#3C7A36');
    bg.addColorStop(0.5, '#2F662A');
    bg.addColorStop(1, '#44843E');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle parallel lá dong veins
    ctx.strokeStyle = 'rgba(130, 190, 96, 0.24)';
    ctx.lineWidth = 2;
    for (let i = -256; i < 512; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 256);
      ctx.stroke();
    }
    // Folded banana-leaf diagonal overlap seam
    ctx.strokeStyle = 'rgba(22, 48, 18, 0.52)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(154, 210, 114, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 132);
    ctx.lineTo(256, 132);
    ctx.stroke();
    // Slight glossy center highlight
    const hl = ctx.createRadialGradient(110, 100, 10, 128, 128, 140);
    hl.addColorStop(0, 'rgba(215, 245, 165, 0.14)');
    hl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hl;
    ctx.fillRect(0, 0, 256, 256);
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createBanhChungSliceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('banh-chung-slice:v1', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    // Green leaf rind border
    ctx.fillStyle = '#33682B';
    ctx.fillRect(0, 0, 256, 256);
    // Ivory-green tinged glutinous sticky rice outer layer
    ctx.fillStyle = '#DCE4C4';
    ctx.fillRect(14, 14, 228, 228);
    // Soft white inner rice texture speckles
    for (let i = 0; i < 420; i++) {
      const gx = 18 + Math.random() * 220;
      const gy = 18 + Math.random() * 220;
      ctx.fillStyle = i % 3 === 0 ? '#F4F7E8' : '#C8D6AC';
      ctx.beginPath();
      ctx.ellipse(gx, gy, 5, 3, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bright golden mung bean filling block
    ctx.fillStyle = '#E8BE3C';
    ctx.beginPath();
    ctx.roundRect(52, 52, 152, 152, 22);
    ctx.fill();
    ctx.fillStyle = '#F2CF54';
    for (let i = 0; i < 120; i++) {
      ctx.beginPath();
      ctx.arc(58 + Math.random() * 140, 58 + Math.random() * 140, 3 + Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rich caramelized braised pork belly center (thịt mỡ & thịt nạc)
    ctx.fillStyle = '#7A3E24';
    ctx.beginPath();
    ctx.ellipse(128, 128, 44, 34, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EED4BE';
    ctx.beginPath();
    ctx.ellipse(124, 118, 28, 11, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9C5230';
    ctx.beginPath();
    ctx.ellipse(134, 138, 26, 12, 0.15, 0, Math.PI * 2);
    ctx.fill();
    // Black pepper flecks
    ctx.fillStyle = '#2B1B12';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(98 + Math.random() * 60, 102 + Math.random() * 52, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createLotusLeafTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('lotus-leaf:v1', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    bg.addColorStop(0, '#A8C86A');
    bg.addColorStop(0.18, '#4E9448');
    bg.addColorStop(0.82, '#2E6F36');
    bg.addColorStop(1, '#1E5226');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(182, 218, 122, 0.55)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.quadraticCurveTo(
        128 + Math.cos(a + 0.08) * 68,
        128 + Math.sin(a + 0.08) * 68,
        128 + Math.cos(a) * 124,
        128 + Math.sin(a) * 124
      );
      ctx.stroke();
    }
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createPomeloSkinTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('pomelo-skin:v1', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, '#B9C83A');
    bg.addColorStop(0.45, '#E4D846');
    bg.addColorStop(1, '#D8BA2A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(155, 138, 22, 0.25)' : 'rgba(255, 250, 180, 0.25)';
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createDragonFruitSkinTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('dragon-fruit-skin:v1', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, '#B81C56');
    bg.addColorStop(0.5, '#D92E6E');
    bg.addColorStop(1, '#9E1448');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);
    // Subtle lighter magenta scales with green tips
    for (let row = 0; row < 5; row++) {
      const y = 30 + row * 48;
      for (let col = 0; col < 6; col++) {
        const x = ((col + (row % 2) * 0.5) / 6) * 256;
        ctx.fillStyle = '#F25A8A';
        ctx.beginPath();
        ctx.moveTo(x, y - 16);
        ctx.lineTo(x + 12, y + 8);
        ctx.lineTo(x - 12, y + 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#70A838';
        ctx.beginPath();
        ctx.moveTo(x, y - 18);
        ctx.lineTo(x + 5, y - 6);
        ctx.lineTo(x - 5, y - 6);
        ctx.closePath();
        ctx.fill();
      }
    }
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createMarbleTopTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`marble-top:${baseHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const lum =
      (parseInt(baseHex.slice(1, 3), 16) * 0.299 +
        parseInt(baseHex.slice(3, 5), 16) * 0.587 +
        parseInt(baseHex.slice(5, 7), 16) * 0.114) /
      255;
    const bg = ctx.createLinearGradient(0, 0, 512, 512);
    bg.addColorStop(0, shadeHex(baseHex, 1.04));
    bg.addColorStop(0.5, baseHex);
    bg.addColorStop(1, shadeHex(baseHex, 0.92));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);
    const veinCol = lum < 0.35 ? 'rgba(235, 224, 200, 0.34)' : 'rgba(130, 126, 118, 0.24)';
    const veinFine = lum < 0.35 ? 'rgba(205, 178, 124, 0.26)' : 'rgba(162, 152, 138, 0.18)';
    for (let v = 0; v < 9; v++) {
      ctx.strokeStyle = v % 3 === 0 ? veinFine : veinCol;
      ctx.lineWidth = v % 3 === 0 ? 1.4 : 2.6 - (v % 2) * 0.8;
      ctx.beginPath();
      let x = -20 + v * 58;
      let y = (v % 2 === 0 ? 0 : 40) + v * 12;
      ctx.moveTo(x, y);
      for (let s = 0; s < 14; s++) {
        x += 34 + Math.sin(s * 1.4 + v) * 14;
        y += 28 + Math.cos(s * 1.9 + v * 2.1) * 16;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createEarthGlobeTexture(oceanHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`earth-globe:${oceanHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const lum =
      (parseInt(oceanHex.slice(1, 3), 16) * 0.299 +
        parseInt(oceanHex.slice(3, 5), 16) * 0.587 +
        parseInt(oceanHex.slice(5, 7), 16) * 0.114) /
      255;
    const isVintage = oceanHex.toLowerCase() === '#d8c89e' || lum > 0.65;
    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, shadeHex(oceanHex, 1.12));
    bg.addColorStop(0.5, oceanHex);
    bg.addColorStop(1, shadeHex(oceanHex, 0.88));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);

    // Latitude / longitude graticule lines
    ctx.strokeStyle = isVintage ? 'rgba(98, 72, 42, 0.22)' : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 32; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    ctx.strokeStyle = isVintage ? 'rgba(130, 62, 34, 0.42)' : 'rgba(255, 224, 150, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(512, 128);
    ctx.stroke();

    // Continents silhouette stylized cleanly for globe readability
    const landFill = isVintage ? '#A89460' : '#6FA85E';
    const landEdge = isVintage ? '#6B4E2E' : '#416E3C';
    ctx.fillStyle = landFill;
    ctx.strokeStyle = landEdge;
    ctx.lineWidth = 1.8;
    const drawPoly = (pts: Array<[number, number]>) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    // North America
    drawPoly([[64, 42], [118, 36], [148, 56], [140, 88], [118, 108], [108, 128], [94, 120], [82, 92], [58, 72]]);
    // South America
    drawPoly([[122, 134], [156, 144], [168, 174], [150, 212], [134, 218], [126, 180], [116, 156]]);
    // Greenland
    drawPoly([[164, 20], [198, 22], [192, 44], [168, 42]]);
    // Europe
    drawPoly([[228, 44], [278, 38], [292, 62], [268, 86], [244, 88], [228, 72]]);
    // Africa
    drawPoly([[232, 96], [276, 94], [308, 120], [302, 156], [282, 198], [262, 194], [248, 154], [224, 126]]);
    // Asia
    drawPoly([[288, 38], [398, 34], [434, 58], [418, 96], [392, 122], [364, 132], [344, 118], [322, 132], [306, 102], [286, 80]]);
    // Australia
    drawPoly([[396, 162], [442, 158], [456, 186], [428, 204], [394, 190]]);
    // Polar ice caps
    ctx.fillStyle = isVintage ? 'rgba(244, 236, 216, 0.72)' : 'rgba(244, 250, 255, 0.85)';
    ctx.fillRect(0, 0, 512, 14);
    ctx.fillRect(0, 236, 512, 20);
    // Warm country accent dots (Vietnam star pin!)
    ctx.fillStyle = '#E84238';
    ctx.beginPath();
    ctx.arc(386, 112, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(386, 112, 2.0, 0, Math.PI * 2);
    ctx.fill();

    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createSunsetGlowTexture(tintHex: string): THREE.CanvasTexture {
  return cachedTex(`sunset-glow:${tintHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    grad.addColorStop(0, '#FFFBE0');
    grad.addColorStop(0.28, '#FFD86B');
    grad.addColorStop(0.58, tintHex);
    grad.addColorStop(0.84, 'rgba(218, 62, 128, 0.42)');
    grad.addColorStop(1, 'rgba(218, 62, 128, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  });
}

function createStudioPaintingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('studio-painting-easel:v1', () => {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 480;
    const ctx = c.getContext('2d')!;
    // Dreamy coastal sunset painting
    const sky = ctx.createLinearGradient(0, 0, 0, 310);
    sky.addColorStop(0, '#3D5E96');
    sky.addColorStop(0.42, '#A97CA8');
    sky.addColorStop(0.75, '#F29F7E');
    sky.addColorStop(1, '#FFD98E');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 384, 310);
    // Soft sun halo
    const sun = ctx.createRadialGradient(210, 232, 10, 210, 232, 95);
    sun.addColorStop(0, '#FFFBE4');
    sun.addColorStop(0.4, 'rgba(255, 224, 130, 0.85)');
    sun.addColorStop(1, 'rgba(255, 168, 120, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(100, 120, 220, 200);
    // Layered misty mountain ridges
    ctx.fillStyle = '#5F5B82';
    ctx.beginPath();
    ctx.moveTo(0, 280);
    ctx.quadraticCurveTo(95, 205, 185, 260);
    ctx.quadraticCurveTo(285, 195, 384, 245);
    ctx.lineTo(384, 320);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();
    // Reflecting ocean water
    const sea = ctx.createLinearGradient(0, 295, 0, 480);
    sea.addColorStop(0, '#E89B82');
    sea.addColorStop(0.35, '#726E96');
    sea.addColorStop(1, '#2D3E63');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 295, 384, 185);
    // Painterly golden shimmer strokes
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = `rgba(255, 232, 160, ${0.18 + (i % 4) * 0.14})`;
      const w = 18 + (i % 5) * 18;
      const y = 304 + i * 6.5;
      ctx.fillRect(210 - w * 0.5 + Math.sin(i * 1.7) * 26, y, w, 3.2);
    }
    // Delicate foreground sailboat silhouette
    ctx.fillStyle = '#252638';
    ctx.beginPath();
    ctx.moveTo(98, 355);
    ctx.lineTo(148, 355);
    ctx.lineTo(138, 366);
    ctx.lineTo(106, 366);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFF5E2';
    ctx.beginPath();
    ctx.moveTo(122, 352);
    ctx.lineTo(122, 296);
    ctx.lineTo(146, 350);
    ctx.closePath();
    ctx.fill();
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createAltarPanelTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`altar-panel:${baseHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 256, 256);
    bg.addColorStop(0, shadeHex(baseHex, 0.92));
    bg.addColorStop(0.5, shadeHex(baseHex, 0.72));
    bg.addColorStop(1, shadeHex(baseHex, 0.58));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle woodgrain lines
    ctx.strokeStyle = 'rgba(20, 8, 4, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 8; x < 256; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 6, 80, x - 6, 170, x, 256);
      ctx.stroke();
    }

    // Carved antique-gold frame & corner frets
    ctx.strokeStyle = '#D9AD46';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, 220, 220);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(28, 28, 200, 200);

    // Corner filigree squares
    ctx.fillStyle = '#D9AD46';
    for (const [cx, cy] of [[28, 28], [212, 28], [28, 212], [212, 212]]) {
      ctx.fillRect(cx, cy, 16, 16);
    }

    // Central carved golden medallion & stylized Thọ emblem
    ctx.strokeStyle = '#E8BE54';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(128, 128, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(138, 24, 24, 0.72)';
    ctx.beginPath();
    ctx.arc(128, 128, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2CE62';
    ctx.font = 'bold 58px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('壽', 128, 132);
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createCandyCaneTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`candy-cane:${baseHex}:v1`, () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(0, 0, 128, 128);
    ctx.save();
    for (let i = -128; i < 256; i += 32) {
      ctx.fillStyle = baseHex;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 15, 0);
      ctx.lineTo(i + 143, 128);
      ctx.lineTo(i + 128, 128);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#E8BE52';
      ctx.beginPath();
      ctx.moveTo(i + 16, 0);
      ctx.lineTo(i + 19, 0);
      ctx.lineTo(i + 147, 128);
      ctx.lineTo(i + 144, 128);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return makeTex(c, maxAnisotropy, 2, 1);
  });
}

function createKnitScarfTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('knit-scarf:v1', () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#C93038';
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#FFF7E8';
    ctx.fillRect(0, 10, 128, 7);
    ctx.fillRect(0, 47, 128, 7);
    ctx.fillStyle = '#2E7D4A';
    ctx.fillRect(0, 27, 128, 10);
    // Knit stitch chevron dots
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let x = 4; x < 128; x += 10) {
      ctx.fillRect(x, 30, 4, 4);
      ctx.fillRect(x, 20, 3, 2);
      ctx.fillRect(x, 42, 3, 2);
    }
    return makeTex(c, maxAnisotropy, 3, 1);
  });
}

function createStoveTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('stove-tile', () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#E8B8CB';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#F9E8F0';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 128; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 128);
      ctx.moveTo(0, i);
      ctx.lineTo(128, i);
      ctx.stroke();
    }
    return makeTex(c, maxAnisotropy, 1, 1);
  });
}

function createRoundedBoxGeo(
  w: number,
  h: number,
  d: number,
  radius = 0.02,
  bevel = 0.008
): THREE.ExtrudeGeometry {
  const b = Math.min(bevel, w * 0.25, h * 0.25, d * 0.25);
  const iw = Math.max(0.004, w - b * 2);
  const id = Math.max(0.004, d - b * 2);
  const ih = Math.max(0.004, h - b * 2);
  const hw = iw * 0.5;
  const hd = id * 0.5;
  const r = Math.min(radius, hw * 0.9, hd * 0.9);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: ih,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, ih * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedCupGeo(topR: number, botR: number, h: number): THREE.LatheGeometry {
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(botR * 0.88, 0),
    new THREE.Vector2(botR, h * 0.08),
    new THREE.Vector2(THREE.MathUtils.lerp(botR, topR, 0.35), h * 0.35),
    new THREE.Vector2(THREE.MathUtils.lerp(botR, topR, 0.72), h * 0.72),
    new THREE.Vector2(topR, h * 0.96),
    new THREE.Vector2(topR * 0.96, h),
    new THREE.Vector2(topR * 0.84, h),
    new THREE.Vector2(topR * 0.80, h * 0.75),
    new THREE.Vector2(0, h * 0.75),
  ];
  const geo = new THREE.LatheGeometry(profile, 16);
  geo.computeVertexNormals();
  return geo;
}

export interface HouseShellHandle {
  group: THREE.Group;
  floorMesh: THREE.Mesh;
  switchGroup: THREE.Group;
  updateStyle: (wallpaper: RoomWallpaper, floor: RoomFloor) => void;
  setSwitchState: (on: boolean, colorHex: string) => void;
  dispose: () => void;
}

export function buildMySimsHouseShell(
  wallpaper: RoomWallpaper,
  floorStyle: RoomFloor,
  maxAnisotropy: number,
  castShadows: boolean,
  halfSize = ROOM_HALF_SIZE
): HouseShellHandle {
  const disposables: Array<{ dispose: () => void }> = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const group = new THREE.Group();
  const S = halfSize;
  const innerW = S * 2;
  const wallH = 2.48;
  const wallThick = 0.14;

  let curFloorTex = createFloorTexture(floorStyle, maxAnisotropy);
  const floorMat = tMat(
    new THREE.MeshStandardMaterial({
      map: curFloorTex,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.22,
    })
  );

  // Inner floor slab strictly [-S, +S], y in [-0.136, 0.000]
  const floorMesh = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(innerW, 0.136, innerW)),
    floorMat
  );
  floorMesh.position.set(0, -0.068, 0);
  floorMesh.receiveShadow = castShadows;
  group.add(floorMesh);

  const woodTrimMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#6E4C31',
      roughness: 0.78,
      envMapIntensity: 0.22,
    })
  );
  const darkBaseMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#523723',
      roughness: 0.82,
      envMapIntensity: 0.2,
    })
  );

  // Under-floor plinth strictly below floorMesh (-0.144..-0.244) -> zero coplanar face!
  const underPlinth = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(innerW + wallThick * 2, 0.10, innerW + wallThick * 2)),
    darkBaseMat
  );
  underPlinth.position.set(-wallThick * 0.5, -0.194, -wallThick * 0.5);
  group.add(underPlinth);

  // Front & right outer floor border strips offset 4mm outside floorMesh & 2mm lower top
  const frontFloorTrim = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(innerW + wallThick, 0.136, 0.08)),
    woodTrimMat
  );
  frontFloorTrim.position.set(-wallThick * 0.5, -0.072, S + 0.044);
  group.add(frontFloorTrim);

  const rightFloorTrim = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(0.08, 0.136, innerW + 0.08)),
    woodTrimMat
  );
  rightFloorTrim.position.set(S + 0.044, -0.072, 0.04);
  group.add(rightFloorTrim);

  let curWallTex = createWallpaperTexture(wallpaper, maxAnisotropy);
  const wallMat = tMat(
    new THREE.MeshStandardMaterial({
      map: curWallTex,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.2,
    })
  );

  // Back wall: z in [-S - wallThick, -S], x in [-S - wallThick, +S], y in [-0.136, wallH]
  const backWall = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(innerW + wallThick, wallH + 0.136, wallThick)),
    wallMat
  );
  backWall.position.set(-wallThick * 0.5, (wallH - 0.136) * 0.5, -S - wallThick * 0.5);
  backWall.receiveShadow = castShadows;
  group.add(backWall);

  // Left wall: starts 4mm in front of backWall inner face (z = -S + 0.004) so ZERO corner Z-fighting!
  const leftWall = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(wallThick, wallH + 0.136, innerW - 0.004)),
    wallMat
  );
  leftWall.position.set(-S - wallThick * 0.5, (wallH - 0.136) * 0.5, 0.002);
  leftWall.receiveShadow = castShadows;
  group.add(leftWall);

  // Non-overlapping baseboards (clear 3mm from walls & floor)
  const baseLeft = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(0.032, 0.096, innerW - 0.01)),
    woodTrimMat
  );
  baseLeft.position.set(-S + 0.019, 0.052, 0.004);
  group.add(baseLeft);

  const baseBack = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(innerW - 0.044, 0.096, 0.032)),
    woodTrimMat
  );
  baseBack.position.set(0.020, 0.052, -S + 0.019);
  group.add(baseBack);

  // Non-overlapping wall cap moldings (sit 3mm strictly above wallH)
  const capBack = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(innerW + wallThick + 0.04, 0.08, wallThick + 0.036)),
    woodTrimMat
  );
  capBack.position.set(-wallThick * 0.5, wallH + 0.043, -S - wallThick * 0.5);
  group.add(capBack);

  const capLeft = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(wallThick + 0.036, 0.08, innerW - 0.022)),
    woodTrimMat
  );
  capLeft.position.set(-S - wallThick * 0.5, wallH + 0.043, 0.011);
  group.add(capLeft);

  // Cute small physical wall light switch near front-outer edge of the left wall
  const switchGroup = new THREE.Group();
  switchGroup.position.set(-S + 0.012, 1.08, S - 0.16);
  const switchPlateMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#FAF3E3',
      roughness: 0.55,
      metalness: 0.04,
    })
  );
  const switchRockerMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFDF8',
      roughness: 0.42,
      metalness: 0.05,
    })
  );
  const switchLedMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#FFE08A',
      emissive: '#FFE08A',
      emissiveIntensity: 0.85,
      roughness: 0.28,
    })
  );
  const switchPlate = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(0.018, 0.128, 0.088)),
    switchPlateMat
  );
  const switchRocker = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(0.016, 0.046, 0.042)),
    switchRockerMat
  );
  switchRocker.position.set(0.011, -0.004, 0);
  switchRocker.rotation.z = -0.18;
  const switchLed = new THREE.Mesh(
    tGeo(new THREE.SphereGeometry(0.009, 10, 8)),
    switchLedMat
  );
  switchLed.position.set(0.011, 0.036, 0);
  switchGroup.add(switchPlate, switchRocker, switchLed);
  switchGroup.traverse((obj) => {
    obj.userData.isRoomLightSwitch = true;
  });
  group.add(switchGroup);

  let activeWallpaper = wallpaper;
  let activeFloor = floorStyle;

  const updateStyle = (nextWall: RoomWallpaper, nextFloor: RoomFloor) => {
    if (nextWall !== activeWallpaper) {
      activeWallpaper = nextWall;
      curWallTex = createWallpaperTexture(nextWall, maxAnisotropy);
      wallMat.map = curWallTex;
      wallMat.needsUpdate = true;
    }
    if (nextFloor !== activeFloor) {
      activeFloor = nextFloor;
      curFloorTex = createFloorTexture(nextFloor, maxAnisotropy);
      floorMat.map = curFloorTex;
      floorMat.needsUpdate = true;
    }
  };

  const setSwitchState = (on: boolean, colorHex: string) => {
    switchRocker.rotation.z = on ? -0.18 : 0.18;
    if (on) {
      switchLedMat.color.set(colorHex);
      switchLedMat.emissive.set(colorHex);
      switchLedMat.emissiveIntensity = 0.95;
    } else {
      switchLedMat.color.set('#4D5566');
      switchLedMat.emissive.set('#1F2430');
      switchLedMat.emissiveIntensity = 0.2;
    }
  };

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return { group, floorMesh, switchGroup, updateStyle, setSwitchState, dispose };
}

export interface FurnitureMeshHandle {
  group: THREE.Group;
  setLampLit?: (lit: boolean) => void;
  setSelected?: (selected: boolean) => void;
  setPaintHighlightPulse?: (pulse: number) => void;
  setTvOn?: (on: boolean) => void;
  setWashingOn?: (on: boolean) => void;
  setBathtubActive?: (active: boolean) => void;
  setShowerActive?: (active: boolean) => void;
  setBedOccupied?: (occupied: boolean) => void;
  tickInteractive?: (elapsed: number) => void;
  dispose: () => void;
}

export function buildFurnitureMesh(
  kind: FurnitureKind,
  color: string,
  maxAnisotropy: number,
  castShadows: boolean
): FurnitureMeshHandle {
  const disposables: Array<{ dispose: () => void }> = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  // Cached textures are shared across instances; only dispose per-mesh materials/geometries
  const tTex = <T extends THREE.Texture>(t: T): T => t;

  const group = new THREE.Group();
  const mainMat = tMat(
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.74,
      metalness: 0.02,
      envMapIntensity: 0.24,
    })
  );
  const darkTrimMat = tMat(
    new THREE.MeshStandardMaterial({
      color: shadeHex(color, 0.7),
      roughness: 0.78,
      envMapIntensity: 0.22,
    })
  );
  const lightTrimMat = tMat(
    new THREE.MeshStandardMaterial({
      color: shadeHex(color, 1.15),
      roughness: 0.74,
      envMapIntensity: 0.24,
    })
  );
  const lightCreamMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#F3ECD8',
      roughness: 0.75,
      envMapIntensity: 0.24,
    })
  );
  const whiteMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#F5F7FA',
      roughness: 0.52,
      envMapIntensity: 0.28,
    })
  );
  const metalMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#BFC9D4',
      roughness: 0.34,
      metalness: 0.48,
    })
  );
  const darkMetalMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#343B44',
      roughness: 0.48,
      metalness: 0.35,
    })
  );
  const woodMat = tMat(
    new THREE.MeshStandardMaterial({
      map: tTex(createWoodGrainTexture('#A87642', maxAnisotropy)),
      roughness: 0.78,
      envMapIntensity: 0.24,
    })
  );
  const brassMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#DEB454',
      roughness: 0.34,
      metalness: 0.55,
    })
  );

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    parent: THREE.Object3D = group
  ) => {
    const m = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadows;
    m.receiveShadow = castShadows;
    parent.add(m);
    return m;
  };

  const addRoundedBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    radius = 0.022,
    bevel = 0.008,
    parent: THREE.Object3D = group
  ) => {
    const m = new THREE.Mesh(
      tGeo(createRoundedBoxGeo(w, h, d, radius, bevel)),
      mat
    );
    m.position.set(x, y, z);
    m.castShadow = castShadows;
    m.receiveShadow = castShadows;
    parent.add(m);
    return m;
  };

  let setLampLit: ((lit: boolean) => void) | undefined;
  let setPaintHighlightPulse: ((pulse: number) => void) | undefined;
  let setTvOn: ((on: boolean) => void) | undefined;
  let setWashingOn: ((on: boolean) => void) | undefined;
  let setBathtubActive: ((active: boolean) => void) | undefined;
  let setShowerActive: ((active: boolean) => void) | undefined;
  let setBedOccupied: ((occupied: boolean) => void) | undefined;
  let tickInteractive: ((elapsed: number) => void) | undefined;

  const createPlateGeo = (radius: number) => {
    const profile = [
      new THREE.Vector2(0, 0.002),
      new THREE.Vector2(radius * 0.56, 0.002),
      new THREE.Vector2(radius * 0.72, 0.008),
      new THREE.Vector2(radius * 0.96, 0.017),
      new THREE.Vector2(radius, 0.016),
      new THREE.Vector2(radius * 0.72, 0.004),
      new THREE.Vector2(radius * 0.56, 0.0),
      new THREE.Vector2(0, 0.0),
    ];
    const g = new THREE.LatheGeometry(profile, 22);
    g.computeVertexNormals();
    return g;
  };

  if (kind === 'wood-table') {
    const topMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.76,
        envMapIntensity: 0.24,
      })
    );
    // Cleanly stepped Y layers with 2mm gaps (topY = 0.48)
    addBox(0.96, 0.048, 0.68, 0, 0.456, 0, topMat);
    addBox(0.92, 0.024, 0.64, 0, 0.418, 0, darkTrimMat);
    addBox(0.82, 0.052, 0.54, 0, 0.376, 0, darkTrimMat);
    for (const sx of [-0.37, 0.37]) {
      for (const sz of [-0.23, 0.23]) {
        const leg = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.044, 0.032, 0.314, 10)),
          topMat
        );
        leg.position.set(sx, 0.191, sz);
        leg.castShadow = castShadows;
        leg.receiveShadow = castShadows;
        group.add(leg);
        const foot = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.030, 10)),
          darkTrimMat
        );
        foot.position.set(sx, 0.015, sz);
        group.add(foot);
      }
    }
  } else if (kind === 'kitchen-counter') {
    const panelMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCabinetPanelTexture(color, maxAnisotropy)),
        roughness: 0.72,
      })
    );
    // Strict non-overlapping Y stack (topY = 0.54)
    addBox(1.10, 0.058, 0.46, 0, 0.029, -0.02, darkTrimMat);
    addBox(1.16, 0.396, 0.50, 0, 0.260, 0, mainMat);
    addBox(1.20, 0.078, 0.56, 0, 0.501, 0.01, woodMat);
    addBox(1.18, 0.060, 0.045, 0, 0.573, -0.246, woodMat);

    for (const dx of [-0.37, 0.0, 0.37]) {
      addBox(0.32, 0.24, 0.026, dx, 0.19, 0.266, panelMat);
      addBox(0.32, 0.09, 0.026, dx, 0.38, 0.266, panelMat);
      addBox(0.035, 0.08, 0.026, dx + 0.09, 0.21, 0.295, woodMat);
      addBox(0.09, 0.025, 0.026, dx, 0.38, 0.295, woodMat);
    }

    // Thick non-overlapping sink resting cleanly above countertop (0.540)
    const sx = -0.22;
    const sz = 0.03;
    const basinBottom = addBox(0.34, 0.020, 0.26, sx, 0.552, sz, lightCreamMat);
    basinBottom.receiveShadow = castShadows;
    const drain = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 12)),
      metalMat
    );
    drain.position.set(sx, 0.569, sz);
    group.add(drain);
    // 4 raised porcelain rim edges (trimmed corners so zero intersection!)
    addBox(0.44, 0.036, 0.044, sx, 0.560, sz - 0.156, whiteMat);
    addBox(0.44, 0.036, 0.044, sx, 0.560, sz + 0.156, whiteMat);
    addBox(0.044, 0.036, 0.262, sx - 0.198, 0.560, sz, whiteMat);
    addBox(0.044, 0.036, 0.262, sx + 0.198, 0.560, sz, whiteMat);
    // Faucet + hot/cold knobs + sponge cleanly seated atop rear rim (y >= 0.580)
    addBox(0.036, 0.086, 0.036, sx, 0.623, sz - 0.156, metalMat);
    addBox(0.032, 0.028, 0.105, sx, 0.682, sz - 0.11, metalMat);
    addBox(0.036, 0.028, 0.036, sx - 0.09, 0.594, sz - 0.156, metalMat);
    addBox(0.036, 0.028, 0.036, sx + 0.09, 0.594, sz - 0.156, metalMat);
    addBox(
      0.065,
      0.026,
      0.042,
      sx + 0.145,
      0.593,
      sz - 0.156,
      tMat(new THREE.MeshStandardMaterial({ color: '#F2CA4C', roughness: 0.9 }))
    );
  } else if (kind === 'vanity-mirror') {
    const marbleMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#F5F2EC',
        roughness: 0.28,
        metalness: 0.04,
      })
    );
    const panelMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCabinetPanelTexture('#F6F0E4', maxAnisotropy)),
        roughness: 0.56,
      })
    );
    const goldMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#D8B36A', roughness: 0.26, metalness: 0.78 })
    );
    // Tapered brass-capped legs lifting cabinet gracefully off floor (y = 0..0.068)
    for (const lx of [-0.49, 0.49]) {
      for (const lz of [-0.20, 0.20]) {
        const leg = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.022, 0.015, 0.068, 10)),
          darkTrimMat
        );
        leg.position.set(lx, 0.034, lz);
        leg.castShadow = castShadows;
        const ferrule = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.0165, 0.0155, 0.022, 10)),
          goldMat
        );
        ferrule.position.set(lx, 0.011, lz);
        group.add(leg, ferrule);
      }
    }
    // Refined rounded base cabinet (y = 0.068..0.460) + chamfered marble top (y = 0.460..0.500 -> topY = 0.50)
    addRoundedBox(1.10, 0.392, 0.49, 0, 0.264, 0, mainMat, 0.020, 0.006);
    addRoundedBox(1.15, 0.040, 0.54, 0, 0.480, 0.004, marbleMat, 0.016, 0.006);

    // Fluted/framed cream shaker drawer fronts + vertical gold bar pulls
    for (const dx of [-0.265, 0.265]) {
      for (const dy of [0.165, 0.345]) {
        addRoundedBox(0.45, 0.145, 0.024, dx, dy, 0.256, panelMat, 0.012, 0.004);
        // Inner trim slat detail
        addBox(0.39, 0.008, 0.008, dx, dy + 0.052, 0.270, darkTrimMat);
        addBox(0.39, 0.008, 0.008, dx, dy - 0.052, 0.270, darkTrimMat);
        const pull = addRoundedBox(0.11, 0.014, 0.016, dx, dy, 0.284, goldMat, 0.006, 0.002);
        pull.castShadow = false;
      }
    }
    // Subtle vertical divider beading down center front
    addBox(0.018, 0.37, 0.012, 0, 0.264, 0.252, goldMat);

    // Side slim open towel caddy with slatted rail (x = -0.635, clear of slab)
    addRoundedBox(0.11, 0.39, 0.36, -0.635, 0.24, 0.02, lightCreamMat, 0.014, 0.004);
    addRoundedBox(0.125, 0.032, 0.38, -0.635, 0.445, 0.02, marbleMat, 0.010, 0.004);
    for (const tz of [-0.07, 0.07]) {
      const rolled = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.28, 12)),
        tMat(new THREE.MeshStandardMaterial({ color: tz < 0 ? '#9CD0DB' : '#F4EAE0', roughness: 0.85 }))
      );
      rolled.rotation.x = Math.PI / 2;
      rolled.position.set(-0.635, 0.295, tz);
      group.add(rolled);
    }

    // Sculpted oval ceramic vessel basin + tall curved brass gooseneck faucet (left side)
    const sx = -0.26;
    const sz = 0.04;
    const basinOuter = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.20, 0.145, 0.095, 22)),
      whiteMat
    );
    basinOuter.scale.set(1.16, 1, 0.82);
    basinOuter.position.set(sx, 0.545, sz);
    basinOuter.castShadow = castShadows;
    const basinRim = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.195, 0.014, 8, 26)),
      whiteMat
    );
    basinRim.rotation.x = Math.PI / 2;
    basinRim.scale.set(1.16, 0.82, 1);
    basinRim.position.set(sx, 0.592, sz);
    const basinWater = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.165, 20)),
      tMat(new THREE.MeshStandardMaterial({ color: '#A9DFF0', roughness: 0.12, metalness: 0.1 }))
    );
    basinWater.rotation.x = -Math.PI / 2;
    basinWater.scale.set(1.14, 0.78, 1);
    basinWater.position.set(sx, 0.556, sz);
    const drain = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.020, 0.020, 0.008, 12)),
      goldMat
    );
    drain.position.set(sx, 0.559, sz - 0.01);
    group.add(basinOuter, basinRim, basinWater, drain);

    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.502, sz - 0.185),
      new THREE.Vector3(sx, 0.655, sz - 0.185),
      new THREE.Vector3(sx, 0.708, sz - 0.115),
      new THREE.Vector3(sx, 0.670, sz - 0.045),
      new THREE.Vector3(sx, 0.638, sz - 0.040),
    ]);
    const faucet = new THREE.Mesh(tGeo(new THREE.TubeGeometry(fCurve, 14, 0.013, 10, false)), goldMat);
    faucet.castShadow = castShadows;
    group.add(faucet);
    for (const hx of [-0.072, 0.072]) {
      const hBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.018, 0.042, 10)), goldMat);
      hBase.position.set(sx + hx, 0.522, sz - 0.185);
      const lever = addBox(hx < 0 ? -0.04 : 0.04, 0.010, 0.012, sx + hx * 1.25, 0.548, sz - 0.185, goldMat);
      lever.castShadow = false;
      group.add(hBase);
    }

    // Left arched gold-framed mirror (single unified Shape arch to eliminate z-fighting flicker!) with glowing warm wall sconce bulbs
    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(-0.275, 0.96, -0.228);
    const vFrameShape = new THREE.Shape();
    vFrameShape.moveTo(-0.23, -0.31);
    vFrameShape.lineTo(0.23, -0.31);
    vFrameShape.lineTo(0.23, 0.21);
    vFrameShape.absarc(0, 0.21, 0.23, 0, Math.PI, false);
    vFrameShape.lineTo(-0.23, -0.31);
    const vFrameGeo = new THREE.ExtrudeGeometry(vFrameShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    vFrameGeo.translate(0, 0, -0.016);
    vFrameGeo.computeVertexNormals();
    const frameArchMesh = new THREE.Mesh(tGeo(vFrameGeo), goldMat);
    const glassMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createMirrorGlassTexture(maxAnisotropy)),
        roughness: 0.14,
        metalness: 0.28,
      })
    );
    const vGlassShape = new THREE.Shape();
    vGlassShape.moveTo(-0.202, -0.284);
    vGlassShape.lineTo(0.202, -0.284);
    vGlassShape.lineTo(0.202, 0.205);
    vGlassShape.absarc(0, 0.205, 0.202, 0, Math.PI, false);
    vGlassShape.lineTo(-0.202, -0.284);
    const glassArchMesh = new THREE.Mesh(tGeo(new THREE.ShapeGeometry(vGlassShape, 32)), glassMat);
    glassArchMesh.position.z = 0.023;
    mirrorGroup.add(frameArchMesh, glassArchMesh);
    const sconceGlowMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFF4D8',
        emissive: '#FFD88A',
        emissiveIntensity: 0.85,
        roughness: 0.22,
      })
    );
    for (const side of [-0.265, 0.265]) {
      const mount = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 10)), goldMat);
      mount.rotation.x = Math.PI / 2;
      mount.position.set(side, 0.08, 0.02);
      const bulb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.032, 10, 8)), sconceGlowMat);
      bulb.position.set(side, 0.11, 0.045);
      mirrorGroup.add(mount, bulb);
    }
    group.add(mirrorGroup);

    // Right marble backsplash, open shelf, refined upper cabinet with brass pulls (topY = 1.36)
    addRoundedBox(0.52, 0.822, 0.044, 0.275, 0.915, -0.226, panelMat, 0.012, 0.004);
    addRoundedBox(0.50, 0.038, 0.214, 0.275, 0.840, -0.092, marbleMat, 0.010, 0.004);
    addRoundedBox(0.50, 0.312, 0.256, 0.275, 1.169, -0.070, mainMat, 0.014, 0.005);
    addRoundedBox(0.54, 0.032, 0.292, 0.275, 1.344, -0.070, marbleMat, 0.012, 0.004);
    for (const dx of [0.155, 0.395]) {
      addRoundedBox(0.21, 0.258, 0.016, dx, 1.169, 0.064, panelMat, 0.010, 0.003);
      const knob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 10, 8)), goldMat);
      knob.position.set(dx === 0.155 ? 0.235 : 0.315, 1.155, 0.084);
      group.add(knob);
    }
    // Rich bathroom vanity countertop accessories: marble tray, soap pump, toothbrush cup, perfume, serum & scented candle!
    addRoundedBox(0.32, 0.014, 0.16, 0.27, 0.507, -0.02, marbleMat, 0.006, 0.002);
    const soapBot = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.026, 0.030, 0.095, 14)),
      tMat(new THREE.MeshStandardMaterial({ color: '#79C4D4', roughness: 0.24 }))
    );
    soapBot.position.set(0.16, 0.562, -0.04);
    const soapCollar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.014, 0.016, 10)), goldMat);
    soapCollar.position.set(0.16, 0.616, -0.04);
    const soapPump = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.022, 8)), goldMat);
    soapPump.position.set(0.16, 0.632, -0.04);
    const soapSpout = addBox(0.032, 0.007, 0.009, 0.175, 0.640, -0.04, goldMat);
    soapSpout.castShadow = false;
    // Ceramic toothbrush holder + 2 pastel toothbrushes
    const cup = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.023, 0.072, 14)), whiteMat);
    cup.position.set(0.245, 0.550, -0.055);
    const tb1 = addBox(0.007, 0.105, 0.007, 0.238, 0.585, -0.055, tMat(new THREE.MeshStandardMaterial({ color: '#6CC4E0', roughness: 0.45 })));
    tb1.rotation.z = 0.16;
    const tb2 = addBox(0.007, 0.100, 0.007, 0.254, 0.582, -0.050, tMat(new THREE.MeshStandardMaterial({ color: '#F29AB2', roughness: 0.45 })));
    tb2.rotation.z = -0.18;
    // Amber glass skincare serum dropper + blush perfume bottle
    const serum = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.017, 0.068, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#C67B3A', roughness: 0.20, metalness: 0.08 })));
    serum.position.set(0.325, 0.548, -0.045);
    const serumCap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.011, 0.026, 10)), goldMat);
    serumCap.position.set(0.325, 0.594, -0.045);
    const perf = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.038, 0.056, 0.028)), tMat(new THREE.MeshStandardMaterial({ color: '#F6BACB', roughness: 0.18, metalness: 0.06 })));
    perf.position.set(0.382, 0.542, -0.025);
    const perfCap = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 10, 8)), goldMat);
    perfCap.position.set(0.382, 0.582, -0.025);
    // Scented candle on right front edge + tiny folded spa towels
    const candle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.024, 0.042, 14)), tMat(new THREE.MeshStandardMaterial({ color: '#EFE5D5', roughness: 0.42 })));
    candle.position.set(0.22, 0.535, 0.025);
    const wick = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.006, 6, 6)), tMat(new THREE.MeshStandardMaterial({ color: '#FFD878', emissive: '#FF9E2C', emissiveIntensity: 0.9 })));
    wick.position.set(0.22, 0.562, 0.025);
    addRoundedBox(0.14, 0.030, 0.10, 0.37, 0.515, 0.13, whiteMat, 0.010, 0.004);
    addRoundedBox(0.125, 0.024, 0.088, 0.37, 0.542, 0.13, tMat(new THREE.MeshStandardMaterial({ color: '#E8B8A2', roughness: 0.85 })), 0.008, 0.003);
    // Upper open shelf decor bottles
    for (const [bx, bh, bcol] of [[0.14, 0.092, '#8CC8DC'], [0.21, 0.072, '#F4C2D2'], [0.36, 0.080, '#A5D4B2']] as const) {
      const sb = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.024, bh, 10)), tMat(new THREE.MeshStandardMaterial({ color: bcol, roughness: 0.25 })));
      sb.position.set(bx, 0.860 + bh * 0.5, -0.075);
      const sc = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.018, 8)), goldMat);
      sc.position.set(bx, 0.860 + bh + 0.009, -0.075);
      group.add(sb, sc);
    }
    group.add(soapBot, soapCollar, soapPump, cup, serum, serumCap, perf, perfCap, candle, wick);
  } else if (kind === 'fridge-floral') {
    const fc = new THREE.Color(color);
    const lum = 0.2126 * fc.r + 0.7152 * fc.g + 0.0722 * fc.b;
    const isModernDark = lum < 0.22;
    const steelMat = tMat(new THREE.MeshStandardMaterial({ color: '#CFD6DF', roughness: 0.24, metalness: 0.82 }));
    const bodyMatModern = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.30, metalness: 0.32 }));
    const doorMatModern = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.12), roughness: 0.22, metalness: 0.42 }));

    if (isModernDark) {
      // Sleek modern obsidian-black French-door fridge with brushed steel handles & LED water/ice dispenser!
      addBox(0.55, 0.046, 0.49, 0, 0.023, 0, darkMetalMat);
      addRoundedBox(0.58, 1.19, 0.52, 0, 0.645, 0, bodyMatModern, 0.016, 0.006);
      // Side-by-side / French upper doors + deep bottom freezer drawer
      addRoundedBox(0.268, 0.72, 0.042, -0.140, 0.855, 0.280, doorMatModern, 0.012, 0.004);
      addRoundedBox(0.268, 0.72, 0.042, 0.140, 0.855, 0.280, doorMatModern, 0.012, 0.004);
      addRoundedBox(0.554, 0.39, 0.044, 0, 0.268, 0.280, doorMatModern, 0.012, 0.004);
      // Brushed stainless steel accent seam trim
      addBox(0.556, 0.010, 0.026, 0, 0.480, 0.292, steelMat);
      addBox(0.010, 0.71, 0.026, 0, 0.855, 0.292, darkMetalMat);
      // Long sleek vertical stainless handles + horizontal freezer pull bar
      for (const hx of [-0.036, 0.036]) {
        const h = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.36, 10)), steelMat);
        h.position.set(hx, 0.84, 0.326);
        group.add(h);
        for (const hy of [0.68, 1.00]) {
          addBox(0.014, 0.014, 0.032, hx, hy, 0.312, steelMat);
        }
      }
      const fPull = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.36, 10)), steelMat);
      fPull.rotation.z = Math.PI / 2;
      fPull.position.set(0, 0.41, 0.326);
      group.add(fPull);
      for (const fx of [-0.15, 0.15]) {
        addBox(0.014, 0.014, 0.032, fx, 0.41, 0.312, steelMat);
      }
      // Recessed ice/water dispenser + crisp glowing cyan digital temperature panel on left door
      addRoundedBox(0.135, 0.22, 0.018, -0.15, 0.82, 0.302, darkMetalMat, 0.008, 0.003);
      addBox(0.11, 0.044, 0.010, -0.15, 0.90, 0.312, tMat(new THREE.MeshStandardMaterial({ color: '#101622', emissive: '#38BDF8', emissiveIntensity: 0.45, roughness: 0.2 })));
      addBox(0.044, 0.016, 0.012, -0.15, 0.84, 0.313, steelMat);
      addBox(0.11, 0.010, 0.022, -0.15, 0.725, 0.312, steelMat);
    } else {
      // Preserved floral pastel fridge design (e.g. pink #DF77B8 and all pastel swatches!)
      const floralTex = tTex(
        createFloralRoseTexture('#C68ED6', shadeHex(color, 0.88), maxAnisotropy, 1, 2)
      );
      const doorMat = tMat(
        new THREE.MeshStandardMaterial({ map: floralTex, roughness: 0.65, envMapIntensity: 0.25 })
      );
      addBox(0.54, 0.048, 0.48, 0, 0.024, 0, darkTrimMat);
      addBox(0.58, 1.186, 0.52, 0, 0.647, 0, mainMat);
      addBox(0.50, 0.30, 0.044, 0, 1.04, 0.286, doorMat);
      addBox(0.50, 0.72, 0.044, 0, 0.49, 0.286, doorMat);
      addBox(0.036, 0.18, 0.038, -0.18, 1.04, 0.330, metalMat);
      addBox(0.036, 0.32, 0.038, -0.18, 0.62, 0.330, metalMat);
      // Solid memo note & magnet cleanly offset in front of door
      addBox(0.11, 0.13, 0.020, 0.10, 0.68, 0.320, lightCreamMat);
      addBox(
        0.036,
        0.036,
        0.018,
        0.10,
        0.72,
        0.341,
        tMat(new THREE.MeshStandardMaterial({ color: '#F2C13A' }))
      );
    }
  } else if (kind === 'stove-retro') {
    const tileMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createStoveTileTexture(maxAnisotropy)),
        roughness: 0.68,
      })
    );
    addBox(0.56, 0.048, 0.50, 0, 0.024, 0, darkMetalMat);
    addBox(0.60, 0.466, 0.52, 0, 0.285, 0, mainMat);
    // Cream cooktop plate (topY = 0.56)
    addBox(0.58, 0.038, 0.50, 0, 0.541, 0.01, lightCreamMat);
    addBox(0.58, 0.236, 0.054, 0, 0.682, -0.228, mainMat);
    addBox(0.50, 0.18, 0.024, 0, 0.682, -0.186, tileMat);
    // Non-overlapping 2-tier burners
    const burnerOuterGeo = tGeo(new THREE.CylinderGeometry(0.092, 0.096, 0.018, 16));
    const burnerInnerGeo = tGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 14));
    for (const bx of [-0.145, 0.145]) {
      for (const bz of [-0.09, 0.12]) {
        const bOut = new THREE.Mesh(burnerOuterGeo, darkMetalMat);
        bOut.position.set(bx, 0.571, bz);
        const bIn = new THREE.Mesh(burnerInnerGeo, metalMat);
        bIn.position.set(bx, 0.591, bz);
        group.add(bOut, bIn);
      }
    }
    for (let i = 0; i < 4; i++) {
      const knob = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.028, 10)),
        darkMetalMat
      );
      knob.rotation.x = Math.PI / 2;
      knob.position.set(-0.18 + i * 0.12, 0.46, 0.278);
      group.add(knob);
    }
    addBox(0.48, 0.28, 0.032, 0, 0.23, 0.279, darkTrimMat);
    addBox(
      0.34,
      0.15,
      0.020,
      0,
      0.22,
      0.308,
      tMat(
        new THREE.MeshStandardMaterial({
          color: '#3B4254',
          emissive: '#A55B24',
          emissiveIntensity: 0.22,
          roughness: 0.25,
        })
      )
    );
    addBox(0.36, 0.024, 0.028, 0, 0.34, 0.334, metalMat);
  } else if (kind === 'wood-shelf') {
    const shelfMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.76,
      })
    );
    for (const sx of [-0.40, 0.40]) {
      addBox(0.05, 0.870, 0.36, sx, 0.435, 0, darkTrimMat);
    }
    addBox(0.742, 0.862, 0.034, 0, 0.431, -0.175, darkTrimMat);
    addBox(0.742, 0.048, 0.332, 0, 0.07, 0.014, shelfMat);
    addBox(0.742, 0.048, 0.332, 0, 0.476, 0.014, shelfMat);
    addBox(0.86, 0.046, 0.40, 0, 0.897, 0, shelfMat);
    // Clean slim wood fascia trim rail (replaces the old 3 floating round discs)
    addBox(0.75, 0.030, 0.022, 0, 0.858, 0.172, darkTrimMat);
  } else if (kind === 'cup-collection-cabinet') {
    const shelfMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.76,
      })
    );
    for (const sx of [-0.40, 0.40]) {
      addBox(0.05, 0.870, 0.36, sx, 0.435, 0, darkTrimMat);
    }
    addBox(0.742, 0.862, 0.034, 0, 0.431, -0.175, darkTrimMat);
    addBox(0.742, 0.048, 0.332, 0, 0.070, 0.014, shelfMat); // top at 0.094
    addBox(0.742, 0.048, 0.332, 0, 0.476, 0.014, shelfMat); // top at 0.500
    addBox(0.86, 0.046, 0.40, 0, 0.897, 0, shelfMat); // top at 0.920
    addBox(0.75, 0.030, 0.022, 0, 0.858, 0.172, darkTrimMat);

    // Curated colorful sculpted cup & mug collection on middle shelf (base y = 0.502)
    const mugColors = ['#E97C8F', '#F3C95B', '#6CB5D8', '#86C296'];
    const mugXs = [-0.26, -0.09, 0.09, 0.26];
    const coffeeMat = tMat(new THREE.MeshStandardMaterial({ color: '#8A5A36', roughness: 0.45 }));
    mugColors.forEach((hex, idx) => {
      const cMat = tMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.40 }));
      const mx = mugXs[idx];
      const mz = idx % 2 === 0 ? 0.04 : -0.02;
      let cupBaseY = 0.502;
      if (idx % 2 === 0) {
        const saucer = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.064, 0.044, 0.012, 16)),
          lightCreamMat
        );
        saucer.position.set(mx, 0.508, mz);
        group.add(saucer);
        cupBaseY = 0.515;
      }
      const cup = new THREE.Mesh(tGeo(createSculptedCupGeo(0.045, 0.032, 0.088)), cMat);
      cup.position.set(mx, cupBaseY, mz);
      cup.castShadow = castShadows;
      const glazeBand = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(0.043, 0.005, 6, 16)),
        lightCreamMat
      );
      glazeBand.rotation.x = Math.PI / 2;
      glazeBand.position.set(mx, cupBaseY + 0.084, mz);
      const handle = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(0.021, 0.006, 6, 12)),
        cMat
      );
      handle.position.set(mx + 0.044, cupBaseY + 0.046, mz);
      const interior = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 12)),
        idx % 2 === 0 ? lightCreamMat : coffeeMat
      );
      interior.position.set(mx, cupBaseY + 0.072, mz);
      group.add(cup, glazeBand, handle, interior);
    });

    // Lower shelf (base y = 0.096): pastel teacups + espresso stack + glazed teapot
    const lowColors = ['#B68CE0', '#F19B58', '#6EB5CE'];
    lowColors.forEach((hex, idx) => {
      const cMat = tMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.40 }));
      const mx = -0.24 + idx * 0.165;
      const saucer = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.062, 0.044, 0.012, 16)),
        whiteMat
      );
      saucer.position.set(mx, 0.102, 0.02);
      const cup = new THREE.Mesh(tGeo(createSculptedCupGeo(0.042, 0.028, 0.072)), cMat);
      cup.position.set(mx, 0.109, 0.02);
      cup.castShadow = castShadows;
      const rim = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(0.040, 0.0045, 6, 14)),
        whiteMat
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(mx, 0.178, 0.02);
      const handle = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(0.019, 0.0055, 6, 12)),
        cMat
      );
      handle.position.set(mx + 0.041, 0.146, 0.02);
      group.add(saucer, cup, rim, handle);
    });
    // Ceramic teapot on right side of lower shelf
    const potMat = tMat(new THREE.MeshStandardMaterial({ color: '#F2C652', roughness: 0.42 }));
    const potBody = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.066, 16, 12)), potMat);
    potBody.scale.set(1.0, 0.86, 1.0);
    potBody.position.set(0.245, 0.154, 0.02);
    potBody.castShadow = castShadows;
    const potLid = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.036, 0.044, 0.018, 14)),
      lightCreamMat
    );
    potLid.position.set(0.245, 0.218, 0.02);
    const potKnob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 10, 8)), potMat);
    potKnob.position.set(0.245, 0.236, 0.02);
    const potSpout = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.011, 0.020, 0.056, 10)),
      potMat
    );
    potSpout.position.set(0.174, 0.172, 0.02);
    potSpout.rotation.z = 0.68;
    const potHandle = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.030, 0.008, 6, 12)),
      potMat
    );
    potHandle.position.set(0.312, 0.160, 0.02);
    group.add(potBody, potLid, potKnob, potSpout, potHandle);
  } else if (kind === 'plate-collection-cabinet') {
    const shelfMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.74,
      })
    );
    for (const sx of [-0.40, 0.40]) {
      addBox(0.05, 0.870, 0.36, sx, 0.435, 0, darkTrimMat);
    }
    addBox(0.742, 0.862, 0.034, 0, 0.431, -0.175, darkTrimMat);
    addBox(0.742, 0.048, 0.332, 0, 0.070, 0.014, shelfMat); // top = 0.094
    addBox(0.742, 0.048, 0.332, 0, 0.476, 0.014, shelfMat); // top = 0.500
    addBox(0.86, 0.046, 0.40, 0, 0.897, 0, shelfMat); // top = 0.920
    addBox(0.75, 0.030, 0.022, 0, 0.858, 0.172, darkTrimMat);

    const plateMats = [0, 1, 2, 3].map((v) =>
      tMat(
        new THREE.MeshStandardMaterial({
          map: tTex(createPaintedPlateTexture(v, maxAnisotropy)),
          roughness: 0.26,
          metalness: 0.04,
        })
      )
    );
    const glazedRimColors = ['#3D6FA8', '#D97B48', '#619C79', '#926EB8'];

    // Middle shelf (base y = 0.502): 4 upright painted collector ceramic plates on mini easels
    const midXs = [-0.265, -0.088, 0.088, 0.265];
    midXs.forEach((px, idx) => {
      // Tiny wooden plate easel
      addBox(0.044, 0.012, 0.056, px, 0.508, -0.038, darkTrimMat);
      const backProp = addBox(0.018, 0.105, 0.014, px, 0.562, -0.058, darkTrimMat);
      backProp.rotation.x = -0.32;

      const plateDisc = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.072, 0.058, 0.012, 20)),
        plateMats[idx % plateMats.length]
      );
      plateDisc.position.set(px, 0.586, -0.028);
      plateDisc.rotation.x = Math.PI * 0.42;
      plateDisc.castShadow = castShadows;
      const plateRing = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(0.070, 0.006, 6, 20)),
        tMat(new THREE.MeshStandardMaterial({ color: glazedRimColors[idx % 4], roughness: 0.28 }))
      );
      plateRing.position.set(px, 0.588, -0.020);
      plateRing.rotation.x = -0.25;
      group.add(plateDisc, plateRing);
    });

    // Middle shelf front: 2 neat stacks of ceramic dinner plates + painted dipping bowl
    for (const [sx, count, accent] of [
      [-0.22, 3, '#3D6FA8'],
      [0.19, 4, '#619C79'],
    ] as const) {
      const accentMat = tMat(new THREE.MeshStandardMaterial({ color: accent, roughness: 0.28 }));
      for (let k = 0; k < count; k++) {
        const py = 0.502 + k * 0.018;
        const pMesh = new THREE.Mesh(tGeo(createPlateGeo(0.068 - k * 0.002)), whiteMat);
        pMesh.position.set(sx, py, 0.088);
        pMesh.castShadow = castShadows;
        const rim = new THREE.Mesh(
          tGeo(new THREE.TorusGeometry(0.064 - k * 0.002, 0.0038, 6, 18)),
          accentMat
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.set(sx, py + 0.016, 0.088);
        group.add(pMesh, rim);
      }
    }
    const bowl = new THREE.Mesh(
      tGeo(createSculptedCupGeo(0.056, 0.032, 0.048)),
      tMat(new THREE.MeshStandardMaterial({ color: '#E88B5A', roughness: 0.30 }))
    );
    bowl.position.set(-0.015, 0.502, 0.095);
    bowl.castShadow = castShadows;
    group.add(bowl);

    // Lower shelf (base y = 0.096): 3 large upright painted ceramic platters + stacks + glazed pitcher
    [-0.23, 0.0, 0.23].forEach((px, idx) => {
      addBox(0.056, 0.014, 0.068, px, 0.103, -0.045, darkTrimMat);
      const prop = addBox(0.022, 0.135, 0.016, px, 0.172, -0.068, darkTrimMat);
      prop.rotation.x = -0.32;

      const platter = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.094, 0.076, 0.014, 22)),
        plateMats[(idx + 1) % plateMats.length]
      );
      platter.position.set(px, 0.200, -0.032);
      platter.rotation.x = Math.PI * 0.42;
      platter.castShadow = castShadows;
      const rim = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(0.092, 0.007, 6, 22)),
        tMat(new THREE.MeshStandardMaterial({ color: glazedRimColors[(idx + 1) % 4], roughness: 0.26 }))
      );
      rim.position.set(px, 0.202, -0.023);
      rim.rotation.x = -0.25;
      group.add(platter, rim);
    });
    // Lower front ceramic stacks + small glazed carafe
    for (let k = 0; k < 4; k++) {
      const py = 0.096 + k * 0.018;
      const pMesh = new THREE.Mesh(tGeo(createPlateGeo(0.070)), lightCreamMat);
      pMesh.position.set(-0.14, py, 0.088);
      group.add(pMesh);
    }
    const vase = new THREE.Mesh(
      tGeo(createSculptedCupGeo(0.042, 0.054, 0.125)),
      tMat(new THREE.MeshStandardMaterial({ color: '#5389B8', roughness: 0.30 }))
    );
    vase.position.set(0.14, 0.096, 0.092);
    vase.castShadow = castShadows;
    const vaseRim = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.041, 0.005, 6, 16)),
      whiteMat
    );
    vaseRim.rotation.x = Math.PI / 2;
    vaseRim.position.set(0.14, 0.220, 0.092);
    group.add(vase, vaseRim);
  } else if (kind === 'cozy-tv') {
    // Sleek modern flat-screen Smart TV resting on a refined mid-century wooden media console with soundbar!
    const tvBodyMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.62,
      })
    );
    const frameMat = tMat(new THREE.MeshStandardMaterial({ color: '#181C24', roughness: 0.28, metalness: 0.55 }));
    const grilleMat = tMat(new THREE.MeshStandardMaterial({ color: '#272C36', roughness: 0.72, metalness: 0.25 }));

    // 4 tapered brass-ferrule legs lifting sideboard cleanly off floor (y = 0..0.115)
    for (const [lx, lz] of [
      [-0.30, -0.10],
      [0.30, -0.10],
      [-0.30, 0.10],
      [0.30, 0.10],
    ]) {
      const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.012, 0.118, 10)), darkTrimMat);
      leg.position.set(lx, 0.059, lz);
      leg.rotation.z = lx > 0 ? -0.12 : 0.12;
      leg.castShadow = castShadows;
      const cap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.013, 0.012, 0.022, 10)), brassMat);
      cap.position.set(lx * 1.02, 0.011, lz);
      group.add(leg, cap);
    }
    // Modern low media console (y = 0.115..0.335) with slatted doors + open center receiver shelf
    addRoundedBox(0.74, 0.220, 0.28, 0, 0.225, 0, tvBodyMat, 0.016, 0.005);
    addRoundedBox(0.76, 0.024, 0.30, 0, 0.342, 0, tvBodyMat, 0.010, 0.003);
    for (const dx of [-0.23, 0.23]) {
      addRoundedBox(0.24, 0.165, 0.016, dx, 0.225, 0.144, darkTrimMat, 0.008, 0.002);
      for (let s = -2; s <= 2; s++) {
        addBox(0.012, 0.145, 0.010, dx + s * 0.042, 0.225, 0.155, tvBodyMat);
      }
      const pull = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.042, 8)), brassMat);
      pull.position.set(dx === -0.23 ? -0.135 : 0.135, 0.225, 0.164);
      group.add(pull);
    }
    // Center media bay & sleek mini soundbar sitting flush on console top
    addBox(0.18, 0.145, 0.022, 0, 0.225, 0.140, frameMat);
    addBox(0.16, 0.012, 0.024, 0, 0.225, 0.144, tvBodyMat);
    addRoundedBox(0.46, 0.040, 0.056, 0, 0.376, 0.092, grilleMat, 0.012, 0.004);
    for (let i = -3; i <= 3; i++) {
      addBox(0.006, 0.022, 0.006, i * 0.056, 0.376, 0.122, metalMat);
    }

    // Ultra-slim flat-panel Smart TV + dual chamfered feet
    for (const sx of [-0.21, 0.21]) {
      const foot = addBox(0.020, 0.048, 0.11, sx, 0.376, -0.02, frameMat);
      foot.rotation.x = 0.08;
    }
    addRoundedBox(0.72, 0.425, 0.028, 0, 0.606, -0.032, frameMat, 0.010, 0.004);
    const tvTex = tTex(createTvScreenTexture(maxAnisotropy));
    const screenOffMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#10151E',
        roughness: 0.12,
        metalness: 0.38,
      })
    );
    const screenOnMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tvTex,
        emissive: '#FFFFFF',
        emissiveMap: tvTex,
        emissiveIntensity: 0.72,
        roughness: 0.14,
      })
    );
    const screenMesh = addBox(0.684, 0.388, 0.008, 0, 0.608, -0.014, screenOffMat);
    screenMesh.castShadow = false;
    // Tiny subtle power status LED along lower bezel
    const ledMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#48505E',
        emissive: '#58E874',
        emissiveIntensity: 0,
        roughness: 0.25,
      })
    );
    const led = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.006, 8, 8)), ledMat);
    led.position.set(0.28, 0.404, -0.012);
    group.add(led);

    let isTvOn = false;
    setTvOn = (on: boolean) => {
      isTvOn = on;
      screenMesh.material = on ? screenOnMat : screenOffMat;
      ledMat.color.set(on ? '#64F580' : '#48505E');
      ledMat.emissiveIntensity = on ? 1.15 : 0;
    };
    tickInteractive = (elapsed: number) => {
      if (isTvOn) {
        screenOnMat.emissiveIntensity = 0.66 + 0.10 * Math.sin(elapsed * 4.5);
      }
    };
  } else if (kind === 'washing-machine') {
    // 4 rubber feet (y = 0..0.024)
    for (const fx of [-0.21, 0.21]) {
      for (const fz of [-0.19, 0.19]) {
        const foot = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.024, 10)),
          darkMetalMat
        );
        foot.position.set(fx, 0.012, fz);
        group.add(foot);
      }
    }
    // Main beveled washer cabinet (y = 0.026..0.626, front z = +0.250)
    addRoundedBox(0.54, 0.60, 0.50, 0, 0.326, 0, mainMat, 0.028, 0.010);
    // Smooth top counter cap (y = 0.628..0.660 -> 2mm strictly clear above cabinet top)
    addRoundedBox(0.545, 0.032, 0.505, 0, 0.644, 0, whiteMat, 0.024, 0.006);

    // Control fascia panel strictly in front of cabinet z=0.250 (z = 0.253..0.267)
    addBox(0.49, 0.115, 0.014, 0, 0.548, 0.260, lightCreamMat);
    // Left pull-out detergent dispenser drawer (z = 0.270..0.284)
    addBox(0.145, 0.072, 0.014, -0.155, 0.548, 0.277, whiteMat);
    addBox(0.075, 0.014, 0.010, -0.155, 0.562, 0.291, metalMat);
    // Center rotary program dial
    const dial = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.032, 0.034, 0.020, 16)),
      metalMat
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.0, 0.548, 0.279);
    group.add(dial);
    // Status LED + 2 pastel cycle buttons on right
    const ledWashMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#638088',
        emissive: '#38DF6C',
        emissiveIntensity: 0,
        roughness: 0.3,
      })
    );
    const washLed = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 8)), ledWashMat);
    washLed.position.set(0.115, 0.566, 0.274);
    group.add(washLed);
    addBox(0.044, 0.022, 0.012, 0.172, 0.548, 0.276, tMat(new THREE.MeshStandardMaterial({ color: '#63BBE0', roughness: 0.45 })));
    addBox(0.032, 0.022, 0.012, 0.118, 0.532, 0.276, tMat(new THREE.MeshStandardMaterial({ color: '#F29A86', roughness: 0.45 })));

    // Dark drum background cavity strictly in front of cabinet front z=0.250
    const drumBack = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.150, 24)),
      tMat(new THREE.MeshStandardMaterial({ color: '#2E3B46', roughness: 0.72 }))
    );
    drumBack.position.set(0, 0.285, 0.253);
    group.add(drumBack);

    // Spinning clothes + foam suds strictly clear in front of drumBack (z=0.253)
    const drumSpinGroup = new THREE.Group();
    drumSpinGroup.position.set(0, 0.285, 0.272);
    const clothSpecs: Array<[number, number, number, string]> = [
      [-0.048, -0.035, 0.044, '#EE7E8F'],
      [0.046, -0.025, 0.042, '#6ABDE0'],
      [0.005, 0.045, 0.040, '#F4C95B'],
      [-0.035, 0.042, 0.034, '#84CBA1'],
    ];
    for (const [cx, cy, cr, hex] of clothSpecs) {
      const garment = new THREE.Mesh(
        tGeo(new THREE.SphereGeometry(cr, 10, 8)),
        tMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.75 }))
      );
      garment.scale.set(1.2, 0.85, 0.35);
      garment.position.set(cx, cy, 0);
      drumSpinGroup.add(garment);
    }
    for (const [bx, by, br] of [
      [-0.065, 0.012, 0.018],
      [0.062, 0.028, 0.016],
      [0.015, -0.062, 0.020],
    ]) {
      const foam = new THREE.Mesh(tGeo(new THREE.SphereGeometry(br, 8, 6)), whiteMat);
      foam.scale.set(1, 1, 0.45);
      foam.position.set(bx, by, 0.008);
      drumSpinGroup.add(foam);
    }
    group.add(drumSpinGroup);

    // Front porthole door rim & latch cleanly seated in front of cabinet z=0.250
    const doorRim = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.165, 0.020, 10, 26)),
      metalMat
    );
    doorRim.position.set(0, 0.285, 0.273);
    group.add(doorRim);
    addBox(0.026, 0.068, 0.020, 0.175, 0.285, 0.278, darkMetalMat);

    // Translucent water semicircle + curved glass porthole dome
    const waterArc = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.146, 20, Math.PI, Math.PI)),
      tMat(
        new THREE.MeshStandardMaterial({
          color: '#7DD6EE',
          transparent: true,
          opacity: 0.56,
          roughness: 0.15,
          depthWrite: false,
        })
      )
    );
    waterArc.position.set(0, 0.285, 0.290);
    const glassDome = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.148, 22)),
      tMat(
        new THREE.MeshStandardMaterial({
          color: '#D5F2FB',
          transparent: true,
          opacity: 0.24,
          roughness: 0.10,
          metalness: 0.12,
          depthWrite: false,
        })
      )
    );
    glassDome.position.set(0, 0.285, 0.295);
    group.add(waterArc, glassDome);

    let washingOn = false;
    setWashingOn = (on: boolean) => {
      washingOn = on;
      ledWashMat.color.set(on ? '#49EE76' : '#638088');
      ledWashMat.emissiveIntensity = on ? 1.15 : 0;
    };
    tickInteractive = (elapsed: number) => {
      if (washingOn) {
        drumSpinGroup.rotation.z = elapsed * 4.2;
        waterArc.position.y = 0.285 + Math.sin(elapsed * 7.5) * 0.006;
      }
    };
  } else if (kind === 'octopus-stool') {
    const spotMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createOctopusSpotTexture(color, maxAnisotropy)),
        roughness: 0.72,
        envMapIntensity: 0.24,
      })
    );
    const body = new THREE.Mesh(tGeo(createSoftOctopusBodyGeometry()), spotMat);
    body.castShadow = castShadows;
    body.receiveShadow = castShadows;
    group.add(body);

    const tentacleGeo = tGeo(createCurvedTentacleGeometry());
    for (let i = 0; i < 6; i++) {
      const leg = new THREE.Mesh(tentacleGeo, spotMat);
      leg.rotation.y = (i / 6) * Math.PI * 2 + Math.PI / 6;
      leg.castShadow = castShadows;
      leg.receiveShadow = castShadows;
      group.add(leg);
    }

    const blackMat = tMat(new THREE.MeshStandardMaterial({ color: '#211928', roughness: 0.35 }));
    for (const side of [-1, 1]) {
      const ew = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.036, 12, 10)), whiteMat);
      ew.scale.set(1.08, 0.9, 0.44);
      ew.position.set(side * 0.05, 0.242, 0.188);
      ew.rotation.y = side * 0.22;
      ew.rotation.x = -0.18;
      group.add(ew);

      const ep = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.02, 10, 8)), blackMat);
      ep.scale.set(1.0, 1.0, 0.54);
      ep.position.set(side * 0.052, 0.242, 0.201);
      ep.rotation.y = side * 0.22;
      group.add(ep);

      const sparkle = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.007, 6, 6)), whiteMat);
      sparkle.position.set(side * 0.047, 0.25, 0.211);
      group.add(sparkle);
    }
  } else if (kind === 'wood-stool') {
    const seatMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.72,
      })
    );
    const seat = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.185, 0.172, 0.052, 22)),
      seatMat
    );
    seat.position.y = 0.294;
    seat.castShadow = castShadows;
    seat.receiveShadow = castShadows;
    group.add(seat);
    const ring = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.138, 0.132, 0.024, 18)),
      darkTrimMat
    );
    ring.position.y = 0.256;
    group.add(ring);

    const legGeo = tGeo(new THREE.CylinderGeometry(0.024, 0.018, 0.268, 10));
    const capGeo = tGeo(new THREE.CylinderGeometry(0.019, 0.017, 0.022, 10));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(legGeo, darkTrimMat);
      // Center outward along radial vector so legs flare cleanly OUTWARD from top to floor!
      leg.position.set(Math.sin(a) * 0.128, 0.130, Math.cos(a) * 0.128);
      leg.rotation.z = Math.sin(a) * 0.14;
      leg.rotation.x = -Math.cos(a) * 0.14;
      leg.castShadow = castShadows;
      group.add(leg);

      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.set(Math.sin(a) * 0.146, 0.011, Math.cos(a) * 0.146);
      group.add(cap);
    }
    // Sturdy circular footrest ring connecting the flared legs
    const footRing = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.128, 0.011, 8, 24)),
      darkTrimMat
    );
    footRing.rotation.x = Math.PI / 2;
    footRing.position.y = 0.108;
    group.add(footRing);
  } else if (kind === 'cozy-sofa') {
    // Upgraded plush sculpted sofa with piped cushion seams, tufted diamond backrest, brass-capped oak legs & layered throw!
    const trimPiping = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.78), roughness: 0.78 }));
    const creamSoft = tMat(new THREE.MeshStandardMaterial({ color: '#FAF3E7', roughness: 0.86 }));
    for (const sx of [-0.456, 0.456]) {
      addRoundedBox(0.132, 0.228, 0.492, sx, 0.185, 0, mainMat, 0.030, 0.012);
      // Decorative side wood accent panel
      addRoundedBox(0.018, 0.125, 0.34, sx + (sx > 0 ? 0.064 : -0.064), 0.165, 0, woodMat, 0.006, 0.002);
      const roll = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.476, 18)),
        mainMat
      );
      roll.rotation.x = Math.PI / 2;
      roll.position.set(sx, 0.372, 0);
      roll.castShadow = castShadows;
      roll.receiveShadow = castShadows;
      group.add(roll);
      for (const ez of [-0.238, 0.238]) {
        const cap = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.072, 12, 8)), mainMat);
        cap.scale.set(1, 1, 0.46);
        cap.position.set(sx, 0.372, ez);
        group.add(cap);
        const rimPiping = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.068, 0.006, 6, 18)), trimPiping);
        rimPiping.position.set(sx, 0.372, ez + (ez > 0 ? 0.004 : -0.004));
        group.add(rimPiping);
      }
    }
    // Lower upholstered frame + slim solid oak plinth rail
    addRoundedBox(0.76, 0.124, 0.494, 0, 0.152, 0.014, mainMat, 0.024, 0.010);
    addRoundedBox(0.92, 0.026, 0.44, 0, 0.078, 0.0, woodMat, 0.008, 0.003);
    // Twin deep rounded seat cushions with front piping (topY = 0.300 exact match for computeSeatPose)
    for (const cx of [-0.184, 0.184]) {
      addRoundedBox(0.354, 0.084, 0.374, cx, 0.258, 0.075, creamSoft, 0.036, 0.016);
      addRoundedBox(0.340, 0.010, 0.012, cx, 0.294, 0.252, trimPiping, 0.004, 0.002);
      addRoundedBox(0.340, 0.010, 0.012, cx, 0.224, 0.252, trimPiping, 0.004, 0.002);
    }
    // Rounded tufted backrest frame + twin plump back cushions with dual stitched tuft buttons
    addRoundedBox(0.76, 0.372, 0.126, 0, 0.405, -0.188, mainMat, 0.034, 0.014);
    for (const bx of [-0.184, 0.184]) {
      addRoundedBox(0.352, 0.244, 0.072, bx, 0.422, -0.088, lightTrimMat, 0.034, 0.015);
      for (const tx of [-0.078, 0.078]) {
        const tuft = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), trimPiping);
        tuft.scale.set(1, 1, 0.48);
        tuft.position.set(bx + tx, 0.428, -0.048);
        group.add(tuft);
      }
    }
    // Cozy knitted throw blanket draped smoothly across right seat edge with fringe tassels
    const blanketMat = tMat(new THREE.MeshStandardMaterial({ color: '#E88B68', roughness: 0.88 }));
    const fringeMat = tMat(new THREE.MeshStandardMaterial({ color: '#F5DFCB', roughness: 0.90 }));
    addRoundedBox(0.156, 0.018, 0.270, 0.285, 0.310, 0.106, blanketMat, 0.016, 0.006);
    addRoundedBox(0.018, 0.124, 0.248, 0.370, 0.242, 0.106, blanketMat, 0.008, 0.004);
    for (let f = -3; f <= 3; f++) {
      const tassel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.026, 6)), fringeMat);
      tassel.position.set(0.370, 0.172, 0.106 + f * 0.032);
      group.add(tassel);
    }
    // 3 plump layered accent pillows
    const pil1 = addRoundedBox(0.168, 0.168, 0.060, -0.246, 0.396, 0.008, tMat(new THREE.MeshStandardMaterial({ color: '#F3CB66', roughness: 0.82 })), 0.032, 0.014);
    pil1.rotation.set(-0.15, 0.22, 0.12);
    const pil2 = addRoundedBox(0.168, 0.168, 0.060, 0.236, 0.396, 0.008, tMat(new THREE.MeshStandardMaterial({ color: '#78B99B', roughness: 0.82 })), 0.032, 0.014);
    pil2.rotation.set(-0.15, -0.22, -0.10);
    const pil3 = addRoundedBox(0.130, 0.116, 0.052, -0.02, 0.368, -0.002, tMat(new THREE.MeshStandardMaterial({ color: '#F29EB0', roughness: 0.82 })), 0.026, 0.012);
    pil3.rotation.set(-0.18, 0.04, -0.04);
    // Tapered turned oak feet with brass ferrule tips (0..0.068)
    for (const sx of [-0.456, 0.456]) {
      for (const sz of [-0.18, 0.18]) {
        const foot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.030, 0.020, 0.068, 12)), woodMat);
        foot.position.set(sx, 0.034, sz);
        const cap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.020, 0.020, 12)), brassMat);
        cap.position.set(sx, 0.010, sz);
        group.add(foot, cap);
      }
    }
  } else if (kind === 'cozy-rug') {
    const rugMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createRugTexture(color, maxAnisotropy)),
        roughness: 0.92,
      })
    );
    const rug = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.72, 0.74, 0.020, 36)),
      rugMat
    );
    rug.position.y = 0.010;
    rug.receiveShadow = castShadows;
    group.add(rug);
  } else if (kind === 'flower-pot') {
    const potMat = tMat(new THREE.MeshStandardMaterial({ color: '#C96D3B', roughness: 0.78 }));
    const rimMat = tMat(new THREE.MeshStandardMaterial({ color: '#DF8B58', roughness: 0.72 }));
    const soilMat = tMat(new THREE.MeshStandardMaterial({ color: '#4B3222', roughness: 0.95 }));
    const stemMat = tMat(new THREE.MeshStandardMaterial({ color: '#47A94C', roughness: 0.72 }));
    const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#58BC5A', roughness: 0.70 }));
    const pot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.092, 0.068, 0.118, 14)), potMat);
    pot.position.y = 0.059;
    pot.castShadow = castShadows;
    const potRim = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.106, 0.098, 0.032, 14)), rimMat);
    potRim.position.y = 0.136;
    potRim.castShadow = castShadows;
    const soil = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.016, 12)), soilMat);
    soil.position.y = 0.146;
    group.add(pot, potRim, soil);

    const stem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.020, 0.120, 10)), stemMat);
    stem.position.y = 0.214;
    stem.castShadow = castShadows;
    group.add(stem);

    const leafGeo = tGeo(new THREE.SphereGeometry(0.038, 10, 8));
    for (const s of [-1, 1]) {
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.scale.set(1.25, 0.34, 0.65);
      leaf.position.set(s * 0.050, 0.195, 0.008);
      leaf.rotation.z = s * 0.45;
      leaf.castShadow = castShadows;
      group.add(leaf);
    }

    const flowerHead = new THREE.Group();
    flowerHead.position.set(0, 0.300, 0);
    const petalGeo = tGeo(new THREE.SphereGeometry(0.044, 12, 10));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, mainMat);
      p.scale.set(1.0, 1.0, 0.56);
      p.position.set(Math.sin(a) * 0.058, Math.cos(a) * 0.058, 0);
      p.castShadow = castShadows;
      flowerHead.add(p);
    }
    const centerRing = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(0.044, 12, 10)),
      whiteMat
    );
    centerRing.scale.set(1.0, 1.0, 0.62);
    centerRing.position.z = 0.004;
    const centerDisc = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(0.032, 12, 10)),
      tMat(new THREE.MeshStandardMaterial({ color: '#F6DE6B', roughness: 0.55 }))
    );
    centerDisc.scale.set(1.0, 1.0, 0.68);
    centerDisc.position.z = 0.012;
    flowerHead.add(centerRing, centerDisc);
    group.add(flowerHead);
  } else if (kind === 'vase-tulip') {
    // Lush ceramic bouquet vase with stems, curved leaves & 3 layered colorful tulip blooms
    const foot = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.056, 0.068, 0.020, 16)),
      darkTrimMat
    );
    foot.position.y = 0.010;
    const belly = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.092, 16, 14)), mainMat);
    belly.scale.set(1.0, 0.94, 1.0);
    belly.position.y = 0.102;
    belly.castShadow = castShadows;
    const stripe = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.094, 0.094, 0.022, 16)),
      lightCreamMat
    );
    stripe.position.y = 0.102;
    const collar = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.056, 0.072, 0.046, 16)),
      lightCreamMat
    );
    collar.position.y = 0.184;
    const lip = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.058, 0.012, 8, 18)),
      darkTrimMat
    );
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.210;
    const moss = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.050, 0.050, 0.014, 12)),
      tMat(new THREE.MeshStandardMaterial({ color: '#4B7E43', roughness: 0.9 }))
    );
    moss.position.y = 0.204;
    group.add(foot, belly, stripe, collar, lip, moss);

    const stemMat = tMat(new THREE.MeshStandardMaterial({ color: '#4AA84F', roughness: 0.72 }));
    const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#5DC260', roughness: 0.68 }));

    // 4 arching tulip leaves fanning out from the vase neck
    const leafGeo = tGeo(new THREE.SphereGeometry(0.048, 10, 8));
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.4;
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.scale.set(0.55, 1.55, 0.22);
      leaf.position.set(Math.cos(ang) * 0.058, 0.246, Math.sin(ang) * 0.058);
      leaf.rotation.y = -ang;
      leaf.rotation.z = -0.42;
      leaf.castShadow = castShadows;
      group.add(leaf);
    }

    // 3 plump tulip flowers at varied cozy heights
    const blooms: Array<{ x: number; z: number; h: number; tiltX: number; tiltZ: number; hex: string }> = [
      { x: 0.0, z: 0.0, h: 0.328, tiltX: 0.04, tiltZ: 0.0, hex: '#E35B7B' },
      { x: -0.046, z: 0.024, h: 0.295, tiltX: 0.14, tiltZ: 0.24, hex: '#F3C954' },
      { x: 0.048, z: -0.018, h: 0.304, tiltX: -0.10, tiltZ: -0.24, hex: '#F293A8' },
    ];
    for (const bl of blooms) {
      const stem = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.009, 0.011, bl.h - 0.195, 8)),
        stemMat
      );
      stem.position.set(bl.x * 0.5, (bl.h + 0.195) * 0.5, bl.z * 0.5);
      stem.rotation.set(bl.tiltX, 0, bl.tiltZ);
      group.add(stem);

      const budGroup = new THREE.Group();
      budGroup.position.set(bl.x, bl.h, bl.z);
      budGroup.rotation.set(bl.tiltX, 0, bl.tiltZ);

      const bloomMat = tMat(new THREE.MeshStandardMaterial({ color: bl.hex, roughness: 0.56 }));
      const core = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.028, 12, 10)), bloomMat);
      core.scale.set(0.95, 1.25, 0.95);
      core.castShadow = castShadows;
      budGroup.add(core);

      for (let p = 0; p < 3; p++) {
        const pa = (p / 3) * Math.PI * 2;
        const petal = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.024, 10, 8)), bloomMat);
        petal.scale.set(0.85, 1.32, 0.55);
        petal.position.set(Math.sin(pa) * 0.015, 0.004, Math.cos(pa) * 0.015);
        petal.rotation.y = pa;
        petal.rotation.x = 0.18;
        budGroup.add(petal);
      }
      group.add(budGroup);
    }
  } else if (kind === 'teardrop-figurine') {
    // Two-tier display base + smooth sculpted glossy water-drop figurine with expressive kawaii face
    const baseWood = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.084, 0.092, 0.018, 18)),
      woodMat
    );
    baseWood.position.y = 0.009;
    const pedestal = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.068, 0.076, 0.014, 18)),
      lightCreamMat
    );
    pedestal.position.y = 0.026;
    const dropMat = tMat(
      new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.05 })
    );
    const dropProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.058, 0.008),
      new THREE.Vector2(0.082, 0.044),
      new THREE.Vector2(0.080, 0.092),
      new THREE.Vector2(0.060, 0.148),
      new THREE.Vector2(0.032, 0.200),
      new THREE.Vector2(0.008, 0.238),
      new THREE.Vector2(0, 0.246),
    ];
    const dropGeo = tGeo(new THREE.LatheGeometry(dropProfile, 20));
    dropGeo.computeVertexNormals();
    const dropMesh = new THREE.Mesh(dropGeo, dropMat);
    dropMesh.scale.set(1.0, 1.0, 0.88);
    dropMesh.position.y = 0.034;
    dropMesh.castShadow = castShadows;
    const halo = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.028, 0.0055, 6, 16)),
      brassMat
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.295, 0);
    group.add(baseWood, pedestal, dropMesh, halo);

    const blackMat = tMat(new THREE.MeshStandardMaterial({ color: '#1B2030', roughness: 0.35 }));
    const blushMat = tMat(new THREE.MeshStandardMaterial({ color: '#F69EB2', roughness: 0.65 }));
    for (const s of [-1, 1]) {
      const ew = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.024, 10, 8)), whiteMat);
      ew.scale.set(0.85, 1.24, 0.48);
      ew.position.set(s * 0.030, 0.122, 0.068);
      const ep = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.013, 8, 8)), blackMat);
      ep.scale.set(0.95, 1.05, 0.6);
      ep.position.set(s * 0.028, 0.119, 0.077);
      const sparkle = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.005, 6, 6)), whiteMat);
      sparkle.position.set(s * 0.024, 0.127, 0.083);
      const cheek = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), blushMat);
      cheek.scale.set(1.2, 0.65, 0.4);
      cheek.position.set(s * 0.046, 0.095, 0.066);
      group.add(ew, ep, sparkle, cheek);
    }
  } else if (kind === 'fish-figurine') {
    // Detailed koi/goldfish figurine on beveled pedestal + brass stand
    const baseWood = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.084, 0.092, 0.018, 18)),
      woodMat
    );
    baseWood.position.y = 0.009;
    const pedestal = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.064, 0.074, 0.014, 18)),
      lightCreamMat
    );
    pedestal.position.y = 0.026;
    const stem = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.009, 0.011, 0.034, 10)),
      brassMat
    );
    stem.position.y = 0.048;
    const fishMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.30, metalness: 0.04 }));
    const bellyMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFF2DC', roughness: 0.45 }));
    const body = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.082, 16, 12)), fishMat);
    body.scale.set(1.22, 0.92, 0.56);
    body.position.set(-0.018, 0.126, 0);
    body.castShadow = castShadows;
    const belly = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.068, 14, 10)), bellyMat);
    belly.scale.set(1.10, 0.72, 0.52);
    belly.position.set(-0.022, 0.104, 0);
    // Curved crest dorsal + twin flared tail lobes + pectoral fins
    const dorsal = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.036, 0.064, 8)), lightTrimMat);
    dorsal.scale.set(1.25, 1.0, 0.28);
    dorsal.rotation.z = -0.32;
    dorsal.position.set(-0.002, 0.214, 0);
    for (const ty of [0.156, 0.098]) {
      const lobe = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.040, 0.094, 8)), lightTrimMat);
      lobe.scale.set(0.85, 1.0, 0.30);
      lobe.position.set(0.102, ty, 0);
      lobe.rotation.z = ty > 0.12 ? -1.15 : -1.95;
      group.add(lobe);
    }
    for (const s of [-1, 1]) {
      const pec = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.022, 0.048, 6)), lightTrimMat);
      pec.scale.set(0.8, 1.0, 0.28);
      pec.position.set(-0.015, 0.102, s * 0.048);
      pec.rotation.set(s * 0.55, 0, -0.8);
      const eye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.024, 10, 8)), whiteMat);
      eye.scale.set(1.0, 1.0, 0.65);
      eye.position.set(-0.064, 0.140, s * 0.038);
      const pupil = new THREE.Mesh(
        tGeo(new THREE.SphereGeometry(0.013, 8, 8)),
        tMat(new THREE.MeshStandardMaterial({ color: '#181D2B', roughness: 0.3 }))
      );
      pupil.position.set(-0.068, 0.140, s * 0.049);
      const sparkle = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0045, 6, 6)), whiteMat);
      sparkle.position.set(-0.064, 0.145, s * 0.056);
      group.add(pec, eye, pupil, sparkle);
    }
    const lips = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.014, 0.005, 6, 12)),
      tMat(new THREE.MeshStandardMaterial({ color: '#F18E7C', roughness: 0.45 }))
    );
    lips.rotation.y = Math.PI / 2;
    lips.position.set(-0.118, 0.120, 0);
    group.add(baseWood, pedestal, stem, body, belly, dorsal, lips);
  } else if (kind === 'cutting-board') {
    // Rounded hardwood cutting board (topY = 0.042) with detailed veggies, sliced coins & chef's knife
    const boardMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.78,
      })
    );
    addRoundedBox(0.28, 0.042, 0.20, 0, 0.021, 0, boardMat, 0.026, 0.006);
    addRoundedBox(0.072, 0.028, 0.046, 0.174, 0.021, 0, boardMat, 0.018, 0.005);
    const hangRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.011, 0.003, 6, 12)), brassMat);
    hangRing.rotation.x = Math.PI / 2;
    hangRing.position.set(0.194, 0.036, 0);
    group.add(hangRing);

    const carrotMat = tMat(new THREE.MeshStandardMaterial({ color: '#F07C28', roughness: 0.56 }));
    const tomatoMat = tMat(new THREE.MeshStandardMaterial({ color: '#E2444B', roughness: 0.34 }));
    const greenMat = tMat(new THREE.MeshStandardMaterial({ color: '#58B452', roughness: 0.56 }));
    const paleGreenMat = tMat(new THREE.MeshStandardMaterial({ color: '#B4DF8E', roughness: 0.52 }));
    const lemonMat = tMat(new THREE.MeshStandardMaterial({ color: '#F7D648', roughness: 0.45 }));

    // Whole carrot + leafy top + 3 carrot coin slices
    const carrot = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.018, 0.092, 10)), carrotMat);
    carrot.rotation.z = -Math.PI / 2;
    carrot.rotation.y = 0.25;
    carrot.position.set(-0.075, 0.056, -0.048);
    carrot.castShadow = castShadows;
    group.add(carrot);
    for (const [lx, lz, rz] of [[-0.125, -0.052, 0.25], [-0.126, -0.062, -0.25]]) {
      const frond = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 6, 6)), greenMat);
      frond.scale.set(1.5, 0.5, 0.7);
      frond.position.set(lx, 0.060, lz);
      frond.rotation.z = rz;
      group.add(frond);
    }
    for (let i = 0; i < 3; i++) {
      const slice = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.007, 10)), carrotMat);
      slice.position.set(-0.015 + i * 0.026, 0.046, -0.044 + (i % 2) * 0.012);
      group.add(slice);
    }

    // Glossy tomato + calyx + 2 tomato slices
    const tomato = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.024, 12, 10)), tomatoMat);
    tomato.scale.set(1.05, 0.84, 1.05);
    tomato.position.set(-0.088, 0.061, 0.032);
    tomato.castShadow = castShadows;
    const calyx = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.004, 0.008, 6)), greenMat);
    calyx.position.set(-0.088, 0.082, 0.032);
    group.add(tomato, calyx);
    for (const [tx, tz] of [[-0.040, 0.022], [-0.012, 0.036]]) {
      const tSlice = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.007, 12)), tomatoMat);
      tSlice.position.set(tx, 0.046, tz);
      group.add(tSlice);
    }

    // Cucumber + slices + lemon wedge
    const cucumber = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.015, 0.056, 4, 10)), greenMat);
    cucumber.rotation.z = Math.PI / 2;
    cucumber.rotation.y = -0.3;
    cucumber.position.set(0.068, 0.056, -0.046);
    group.add(cucumber);
    const cSlice = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.007, 10)), paleGreenMat);
    cSlice.position.set(0.062, 0.046, -0.008);
    const lemon = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10, 1, false, 0, Math.PI)), lemonMat);
    lemon.rotation.x = Math.PI / 2;
    lemon.position.set(-0.092, 0.048, -0.006);
    group.add(cSlice, lemon);

    // Chef's knife cleanly seated on right-front board (steel blade + brass bolster + riveted dark handle)
    const blade = addBox(0.096, 0.006, 0.026, -0.005, 0.046, 0.064, metalMat);
    blade.rotation.y = 0.08;
    const bolster = addBox(0.012, 0.012, 0.018, 0.050, 0.049, 0.060, brassMat);
    bolster.rotation.y = 0.08;
    const kHandle = addRoundedBox(0.058, 0.016, 0.020, 0.087, 0.051, 0.057, darkTrimMat, 0.006, 0.003);
    kHandle.rotation.y = 0.08;
  } else if (kind === 'banana-cake') {
    // Footed porcelain cake pedestal + frosted 2-tier sponge + drip glaze + rosettes, banana slices & berries
    const foot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.060, 0.026, 16)), whiteMat);
    foot.position.y = 0.013;
    const dish = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.122, 0.104, 0.018, 20)), whiteMat);
    dish.position.y = 0.035;
    dish.castShadow = castShadows;
    const sponge = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.092, 0.094, 0.056, 20)),
      tMat(new THREE.MeshStandardMaterial({ color: '#E8B872', roughness: 0.78 }))
    );
    sponge.position.y = 0.073;
    sponge.castShadow = castShadows;
    const frosting = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.022, 20)),
      lightCreamMat
    );
    frosting.position.y = 0.112;
    const dripMat = tMat(new THREE.MeshStandardMaterial({ color: '#C67B39', roughness: 0.36 }));
    const berryMat = tMat(new THREE.MeshStandardMaterial({ color: '#D84E68', roughness: 0.38 }));
    const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#53AA50', roughness: 0.65 }));
    group.add(foot, dish, sponge, frosting);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const drip = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.007, 0.018, 4, 6)), dripMat);
      drip.position.set(Math.sin(a) * 0.092, 0.094 - (i % 2) * 0.008, Math.cos(a) * 0.092);
      group.add(drip);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rosette = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 6)), whiteMat);
      rosette.scale.set(1, 0.85, 1);
      rosette.position.set(Math.sin(a) * 0.068, 0.128, Math.cos(a) * 0.068);
      group.add(rosette);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.25;
      const b = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 12)),
        mainMat
      );
      b.position.set(Math.sin(a) * 0.040, 0.132, Math.cos(a) * 0.040);
      b.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35);
      b.castShadow = castShadows;
      group.add(b);
    }
    const berry = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 10, 8)), berryMat);
    berry.scale.set(0.95, 1.15, 0.95);
    berry.position.y = 0.145;
    const mintLeaf = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 6)), leafMat);
    mintLeaf.scale.set(1.4, 0.3, 0.7);
    mintLeaf.position.set(0.015, 0.165, 0);
    mintLeaf.rotation.z = 0.4;
    group.add(berry, mintLeaf);
  } else if (kind === 'spice-bottles') {
    // Sleek 2-tier countertop bamboo spice rack with brass guard rails & 6 labeled glass spice jars!
    const bambooMat = tMat(new THREE.MeshStandardMaterial({ color: '#C69763', roughness: 0.62 }));
    const glassMat = tMat(new THREE.MeshStandardMaterial({ color: '#F0F6FA', transparent: true, opacity: 0.42, roughness: 0.12, metalness: 0.08 }));
    const corkMat = tMat(new THREE.MeshStandardMaterial({ color: '#B88450', roughness: 0.88 }));
    for (const sx of [-0.128, 0.128]) {
      addRoundedBox(0.016, 0.215, 0.118, sx, 0.108, 0, bambooMat, 0.005, 0.002);
    }
    for (const sy of [0.014, 0.116]) {
      addRoundedBox(0.248, 0.014, 0.108, 0, sy, 0, bambooMat, 0.004, 0.001);
      // Slim front brass guard bar
      const bar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.003, 0.003, 0.252, 6)), brassMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, sy + 0.026, 0.052);
      group.add(bar);
    }
    const spicePalette = ['#D14A32', '#E8AE2A', '#568B46', '#4A433E', '#EDE4D8', '#A55A32'];
    spicePalette.forEach((sc, idx) => {
      const row = idx < 3 ? 0 : 1;
      const col = idx % 3;
      const jx = -0.074 + col * 0.074;
      const jy = row === 0 ? 0.022 : 0.124;
      const fill = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.021, 0.022, 0.052, 12)),
        tMat(new THREE.MeshStandardMaterial({ color: sc, roughness: 0.82 }))
      );
      fill.position.set(jx, jy + 0.026, 0);
      const jar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.025, 0.068, 12)), glassMat);
      jar.position.set(jx, jy + 0.034, 0);
      const lid = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.020, 0.019, 0.018, 12)), corkMat);
      lid.position.set(jx, jy + 0.074, 0);
      const lbl = addBox(0.030, 0.022, 0.004, jx, jy + 0.030, 0.024, lightCreamMat);
      lbl.castShadow = false;
      group.add(fill, jar, lid);
    });
  } else if (kind === 'table-lamp') {
    const baseFoot = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.06, 0.074, 0.028, 14)),
      woodMat
    );
    baseFoot.position.y = 0.014;
    const stem = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.028, 0.042, 0.108, 12)),
      woodMat
    );
    stem.position.y = 0.084;
    const brassRing = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.020, 12)),
      metalMat
    );
    brassRing.position.y = 0.150;
    const shadeMat = tMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.52,
        roughness: 0.62,
      })
    );
    const shade = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.075, 0.125, 0.162, 14)),
      shadeMat
    );
    shade.position.y = 0.243;
    shade.castShadow = castShadows;
    const topTrim = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.078, 0.078, 0.018, 14)),
      darkTrimMat
    );
    topTrim.position.y = 0.335;
    const finial = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 8, 8)), metalMat);
    finial.position.y = 0.356;
    group.add(baseFoot, stem, brassRing, shade, topTrim, finial);
    setLampLit = (lit: boolean) => {
      shadeMat.emissiveIntensity = lit ? 0.55 : 0.04;
    };
  } else if (kind === 'stack-books') {
    const b1Mat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createBookCoverTexture(color, maxAnisotropy)),
        roughness: 0.76,
      })
    );
    const b2Mat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createBookCoverTexture('#E59E49', maxAnisotropy)),
        roughness: 0.76,
      })
    );
    const b3Mat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createBookCoverTexture('#73B586', maxAnisotropy)),
        roughness: 0.76,
      })
    );
    // Cleanly stacked books with 2mm gaps (topY = 0.13)
    addBox(0.24, 0.042, 0.19, 0, 0.021, 0, b1Mat);
    addBox(0.024, 0.030, 0.172, 0.132, 0.021, 0, lightCreamMat);

    const b2 = new THREE.Group();
    b2.position.set(0.004, 0.066, 0);
    b2.rotation.y = 0.08;
    addBox(0.23, 0.042, 0.18, 0, 0, 0, b2Mat, b2);
    addBox(0.024, 0.030, 0.162, 0.127, 0, 0, lightCreamMat, b2);
    group.add(b2);

    const b3 = new THREE.Group();
    b3.position.set(-0.004, 0.110, 0);
    b3.rotation.y = -0.07;
    addBox(0.22, 0.040, 0.175, 0, 0, 0, b3Mat, b3);
    addBox(0.024, 0.028, 0.158, 0.122, 0, 0, lightCreamMat, b3);
    group.add(b3);
  } else if (kind === 'tea-mug') {
    const coaster = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.076, 0.072, 0.016, 18)),
      woodMat
    );
    coaster.position.y = 0.008;
    const cup = new THREE.Mesh(
      tGeo(createSculptedCupGeo(0.056, 0.042, 0.106)),
      mainMat
    );
    cup.position.y = 0.017;
    cup.castShadow = castShadows;
    const rim = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.053, 0.0055, 8, 18)),
      lightCreamMat
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.120;
    const tea = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.010, 16)),
      tMat(
        new THREE.MeshStandardMaterial({
          map: tTex(createLatteFoamTexture(maxAnisotropy)),
          roughness: 0.35,
        })
      )
    );
    tea.position.y = 0.110;
    const handle = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.027, 0.008, 6, 14)),
      mainMat
    );
    handle.position.set(0.055, 0.072, 0);
    // Miniature teaspoon resting cleanly along coaster rim
    const spoonStem = addBox(0.007, 0.004, 0.075, -0.056, 0.020, 0.008, metalMat);
    spoonStem.rotation.y = 0.35;
    const spoonTip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009, 8, 6)), metalMat);
    spoonTip.scale.set(0.9, 0.35, 1.3);
    spoonTip.position.set(-0.043, 0.021, 0.042);
    spoonTip.rotation.y = 0.35;
    group.add(coaster, cup, rim, tea, handle, spoonTip);
  } else if (kind === 'cozy-bed') {
    // 4 short tapered solid wooden legs
    for (const px of [-0.47, 0.47]) {
      for (const pz of [-0.66, 0.65]) {
        const leg = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.036, 0.024, 0.11, 12)),
          woodMat
        );
        leg.position.set(px, 0.055, pz);
        leg.castShadow = castShadows;
        leg.receiveShadow = castShadows;
        group.add(leg);
      }
    }

    // Rounded beveled wooden platform frame (y = 0.095 .. 0.189, z = -0.71 .. +0.69) — strictly clear of footboard & mattress!
    addRoundedBox(1.10, 0.094, 1.40, 0, 0.142, -0.01, woodMat, 0.055, 0.014);

    // Sculpted arched wooden headboard (front face ends at z = -0.666)
    const headShape = new THREE.Shape();
    headShape.moveTo(-0.55, 0.16);
    headShape.lineTo(0.55, 0.16);
    headShape.lineTo(0.55, 0.56);
    headShape.quadraticCurveTo(0.55, 0.72, 0.36, 0.72);
    headShape.quadraticCurveTo(0, 0.77, -0.36, 0.72);
    headShape.quadraticCurveTo(-0.55, 0.72, -0.55, 0.56);
    headShape.closePath();
    const headboardGeo = tGeo(
      new THREE.ExtrudeGeometry(headShape, {
        depth: 0.038,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      })
    );
    headboardGeo.computeVertexNormals();
    const headboard = new THREE.Mesh(headboardGeo, woodMat);
    headboard.position.set(0, 0, -0.722);
    headboard.castShadow = castShadows;
    headboard.receiveShadow = castShadows;
    group.add(headboard);

    // Soft padded upholstered inset cushion cleanly in front of headboard (back at z = -0.672, front at z = -0.638)
    addRoundedBox(0.88, 0.30, 0.034, 0, 0.48, -0.655, lightTrimMat, 0.052, 0.009);

    // Low rounded footboard cleanly separated in Z from platform (+0.69) and mattress (+0.65) -> z in [0.701, 0.747]
    addRoundedBox(1.08, 0.17, 0.046, 0, 0.225, 0.724, woodMat, 0.036, 0.010);

    // Plush rounded-edge mattress with fitted cream sheet (y = 0.195 .. 0.355, x = -0.50 .. +0.50, z = -0.63 .. +0.65)
    addRoundedBox(1.00, 0.16, 1.28, 0, 0.275, 0.01, whiteMat, 0.068, 0.018);

    // Two sculpted plump pillows resting lower down cleanly above mattress (z = -0.44, well clear of headboard)
    const pillowGeo = tGeo(new THREE.SphereGeometry(1, 22, 14));
    const pPos = pillowGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const ox = pPos.getX(i);
      const oy = pPos.getY(i);
      const oz = pPos.getZ(i);
      const r2 = Math.min(1, ox * ox + oz * oz);
      const dimple = oy > 0 ? 1 - 0.14 * Math.exp(-r2 * 4.5) : 1;
      const puffEdge = 1 + 0.12 * r2;
      pPos.setXYZ(i, ox * 0.20 * puffEdge, oy * 0.052 * dimple, oz * 0.130 * puffEdge);
    }
    pillowGeo.computeVertexNormals();
    for (const px of [-0.23, 0.23]) {
      const pil = new THREE.Mesh(pillowGeo, whiteMat);
      pil.position.set(px, 0.402, -0.44);
      pil.rotation.x = 0.10;
      pil.castShadow = castShadows;
      pil.receiveShadow = castShadows;
      group.add(pil);
    }

    // Single seamless sculpted duvet strictly wider & longer in X/Z drape zone than mattress (x = +-0.545, z = -0.05 .. +0.684) -> ZERO Z-fighting!
    // Center at (0, 0.402, 0.317), size 1.090 x 0.056 x 0.734 -> bottom at y = 0.374 (19mm above mattress top 0.355), front foot edge at z = +0.684 (34mm outside mattress +0.650, 17mm before footboard +0.701)
    const duvetGeo = tGeo(new THREE.BoxGeometry(1.09, 0.056, 0.734, 24, 2, 22));
    const dPos = duvetGeo.attributes.position;
    const baseDuvetY = new Float32Array(dPos.count);
    const puffWeight = new Float32Array(dPos.count);

    for (let i = 0; i < dPos.count; i++) {
      let vx = dPos.getX(i);
      let vy = dPos.getY(i);
      let vz = dPos.getZ(i);
      const nx = Math.abs(vx) / 0.545;
      const nz = vz / 0.367;

      // Drape strictly OUTSIDE mattress bounds (|vx| > 0.507, vz_world > 0.658)
      const sideT = Math.max(0, (nx - 0.93) / 0.07);
      const footT = Math.max(0, (nz - 0.92) / 0.08);
      const sideDrape = sideT > 0 ? Math.pow(sideT, 1.35) * 0.072 : 0;
      const footDrape = footT > 0 ? Math.pow(footT, 1.35) * 0.056 : 0;
      const baseCrown = vy > 0 ? (1 - nx * nx * 0.18) * 0.016 : 0;
      vy = vy - sideDrape - footDrape + baseCrown;
      if (nx > 0.94) vx *= 0.992;
      if (nz > 0.94) vz *= 0.994;

      dPos.setXYZ(i, vx, vy, vz);
      baseDuvetY[i] = vy;

      // Gentle chest-to-feet swell underneath blanket when Sim sleeps (covers chest & legs snugly!)
      if (nx < 0.76 && nz > -0.96 && nz < 0.84) {
        const xBell = Math.cos((nx / 0.76) * Math.PI * 0.5);
        // Stronger puff near chest & torso (-0.75 .. +0.30), gentle taper toward feet
        const zNorm = (nz + 0.06) / 0.90;
        const zBell = Math.max(0, Math.cos(Math.min(1, Math.abs(zNorm)) * Math.PI * 0.5));
        const legContour = 1 + 0.08 * Math.cos(vx * Math.PI * 3.6);
        const undersideLift = vy < 0 ? 0.35 : 1.0;
        puffWeight[i] = Math.max(0, xBell * (0.28 + 0.72 * zBell)) * legContour * undersideLift;
      } else {
        puffWeight[i] = 0;
      }
    }

    const applyDuvetPuff = (puffLift: number) => {
      for (let i = 0; i < dPos.count; i++) {
        const w = puffWeight[i];
        if (w > 0) {
          dPos.setY(i, baseDuvetY[i] + w * puffLift);
        }
      }
      dPos.needsUpdate = true;
      duvetGeo.computeVertexNormals();
    };

    const IDLE_PUFF_LIFT = 0.012;
    applyDuvetPuff(IDLE_PUFF_LIFT);

    const duvetMesh = new THREE.Mesh(duvetGeo, mainMat);
    duvetMesh.position.set(0, 0.402, 0.317);
    duvetMesh.castShadow = castShadows;
    duvetMesh.receiveShadow = castShadows;
    group.add(duvetMesh);

    // Rolled plush top cuff tucked up to the Sim's chest (z = -0.05)
    const cuffGeo = tGeo(new THREE.CapsuleGeometry(0.048, 0.98, 8, 16));
    cuffGeo.rotateZ(Math.PI / 2);
    const cuffMesh = new THREE.Mesh(cuffGeo, lightTrimMat);
    cuffMesh.position.set(0, 0.432, -0.05);
    cuffMesh.scale.set(1, 0.84, 1.15);
    cuffMesh.castShadow = castShadows;
    cuffMesh.receiveShadow = castShadows;
    group.add(cuffMesh);

    let bedOccupied = false;
    let currentPuffLift = IDLE_PUFF_LIFT;
    setBedOccupied = (occupied: boolean) => {
      bedOccupied = occupied;
    };
    tickInteractive = (elapsed: number) => {
      const targetLift = bedOccupied
        ? 0.148 + Math.sin(elapsed * 1.65) * 0.010
        : IDLE_PUFF_LIFT;
      const diff = targetLift - currentPuffLift;
      if (Math.abs(diff) > 0.0003) {
        currentPuffLift += diff * 0.16;
        applyDuvetPuff(currentPuffLift);
      }
      const targetCuffY = bedOccupied ? 0.478 + Math.sin(elapsed * 1.65) * 0.006 : 0.422;
      cuffMesh.position.y += (targetCuffY - cuffMesh.position.y) * 0.16;
    };
  } else if (kind === 'nightstand') {
    const panelMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCabinetPanelTexture(color, maxAnisotropy)),
        roughness: 0.74,
      })
    );
    addBox(0.42, 0.372, 0.38, 0, 0.226, 0, mainMat);
    addBox(0.45, 0.044, 0.41, 0, 0.438, 0, darkTrimMat);
    for (const dy of [0.14, 0.31]) {
      addBox(0.34, 0.13, 0.026, 0, dy, 0.205, panelMat);
      addBox(0.08, 0.024, 0.024, 0, dy, 0.232, lightCreamMat);
    }
    for (const lx of [-0.17, 0.17]) {
      for (const lz of [-0.15, 0.15]) {
        addBox(0.045, 0.038, 0.045, lx, 0.019, lz, darkTrimMat);
      }
    }
  } else if (kind === 'wardrobe-closet') {
    const panelMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCabinetPanelTexture(color, maxAnisotropy)),
        roughness: 0.74,
      })
    );
    addBox(0.86, 0.058, 0.46, 0, 0.029, 0, darkTrimMat);
    addBox(0.88, 1.236, 0.48, 0, 0.680, 0, mainMat);
    addBox(0.92, 0.060, 0.52, 0, 1.330, 0, darkTrimMat);
    for (const dx of [-0.21, 0.21]) {
      addBox(0.38, 0.88, 0.028, dx, 0.82, 0.256, panelMat);
      addBox(0.03, 0.12, 0.026, dx > 0 ? dx - 0.12 : dx + 0.12, 0.80, 0.285, lightCreamMat);
    }
    addBox(0.78, 0.22, 0.028, 0, 0.22, 0.256, panelMat);
    addBox(0.14, 0.03, 0.026, 0, 0.22, 0.285, lightCreamMat);
  } else if (kind === 'dining-chair') {
    const seatMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.76,
      })
    );
    for (const lx of [-0.16, 0.16]) {
      for (const lz of [-0.16, 0.16]) {
        addBox(0.044, 0.268, 0.044, lx, 0.134, lz, darkTrimMat);
      }
      // Upper backrest uprights start strictly ABOVE seat (y=0.316..0.720)
      addBox(0.044, 0.404, 0.044, lx, 0.518, -0.178, darkTrimMat);
    }
    addBox(0.40, 0.044, 0.40, 0, 0.292, 0, seatMat);
    addBox(0.34, 0.024, 0.34, 0, 0.328, 0.02, lightCreamMat);
    // Top rail strictly BETWEEN uprights (w=0.272)
    addBox(0.272, 0.08, 0.040, 0, 0.678, -0.178, seatMat);
    // Slats strictly BETWEEN seat (0.314) & top rail (0.638)
    for (const sx of [-0.08, 0, 0.08]) {
      addBox(0.032, 0.320, 0.026, sx, 0.476, -0.178, seatMat);
    }
  } else if (kind === 'cozy-bathtub') {
    const createStadiumShape = (w: number, d: number, r: number) => {
      const hw = w * 0.5;
      const hd = d * 0.5;
      const cr = Math.min(r, hw, hd);
      const s = new THREE.Shape();
      s.moveTo(-hw + cr, -hd);
      s.lineTo(hw - cr, -hd);
      s.quadraticCurveTo(hw, -hd, hw, -hd + cr);
      s.lineTo(hw, hd - cr);
      s.quadraticCurveTo(hw, hd, hw - cr, hd);
      s.lineTo(-hw + cr, hd);
      s.quadraticCurveTo(-hw, hd, -hw, hd - cr);
      s.lineTo(-hw, -hd + cr);
      s.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
      return s;
    };
    const createHollowStadiumGeo = (
      outerW: number,
      outerD: number,
      outerR: number,
      wallT: number,
      height: number
    ) => {
      const outer = createStadiumShape(outerW, outerD, outerR);
      const iw = outerW - wallT * 2;
      const id = outerD - wallT * 2;
      const ir = Math.max(0.05, outerR - wallT);
      const ihw = iw * 0.5;
      const ihd = id * 0.5;
      const hole = new THREE.Path();
      hole.moveTo(-ihw + ir, -ihd);
      hole.lineTo(ihw - ir, -ihd);
      hole.quadraticCurveTo(ihw, -ihd, ihw, -ihd + ir);
      hole.lineTo(ihw, ihd - ir);
      hole.quadraticCurveTo(ihw, ihd, ihw - ir, ihd);
      hole.lineTo(-ihw + ir, ihd);
      hole.quadraticCurveTo(-ihw, ihd, -ihw, ihd - ir);
      hole.lineTo(-ihw, -ihd + ir);
      hole.quadraticCurveTo(-ihw, -ihd, -ihw + ir, -ihd);
      outer.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(outer, {
        depth: height,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      g.rotateX(Math.PI / 2);
      g.translate(0, height, 0);
      g.computeVertexNormals();
      return g;
    };

    // 4 curved wooden/brass claw feet (y = 0..0.064)
    for (const fx of [-0.58, 0.58]) {
      for (const fz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.036, 0.024, 0.064, 12)),
          woodMat
        );
        leg.position.set(fx, 0.032, fz);
        leg.castShadow = castShadows;
        group.add(leg);
      }
    }

    // Enlarged lower solid oval porcelain tub belly (1.58 x 0.80, y = 0.064..0.304)
    const lowerShape = createStadiumShape(1.58, 0.80, 0.36);
    const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    lowerGeo.rotateX(Math.PI / 2);
    lowerGeo.translate(0, 0.294, 0);
    lowerGeo.computeVertexNormals();
    const lowerTub = new THREE.Mesh(tGeo(lowerGeo), mainMat);
    lowerTub.castShadow = castShadows;
    lowerTub.receiveShadow = castShadows;
    group.add(lowerTub);

    // Deeper hollow soaking tub rim walls (1.60 x 0.82, y = 0.304..0.484 -> plenty of room inside!)
    const hollowWall = new THREE.Mesh(
      tGeo(createHollowStadiumGeo(1.60, 0.82, 0.37, 0.072, 0.168)),
      mainMat
    );
    hollowWall.position.y = 0.312;
    hollowWall.castShadow = castShadows;
    hollowWall.receiveShadow = castShadows;
    group.add(hollowWall);

    // Smooth rolled cream porcelain lip (1.64 x 0.86, y = 0.488..0.522)
    const rolledRim = new THREE.Mesh(
      tGeo(createHollowStadiumGeo(1.64, 0.86, 0.38, 0.086, 0.024)),
      lightCreamMat
    );
    rolledRim.position.y = 0.494;
    rolledRim.castShadow = castShadows;
    group.add(rolledRim);

    // Shimmering translucent turquoise bathwater surface at y = 0.422
    const waterShape = createStadiumShape(1.44, 0.66, 0.29);
    const waterGeo = new THREE.ShapeGeometry(waterShape, 18);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#73D1EC',
        transparent: true,
        opacity: 0.80,
        roughness: 0.14,
        metalness: 0.08,
      })
    );
    const waterMesh = new THREE.Mesh(tGeo(waterGeo), waterMat);
    waterMesh.position.y = 0.422;
    group.add(waterMesh);

    // Fluffy soap bubbles floating on water
    const bubbleGeo = tGeo(new THREE.SphereGeometry(0.062, 10, 8));
    const bubbles: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
    for (const [bx, by, bz, s, ph] of [
      [-0.24, 0.432, -0.14, 1.05, 0.0],
      [-0.08, 0.436, 0.15, 1.22, 1.1],
      [0.14, 0.433, -0.12, 0.98, 2.2],
      [0.32, 0.435, 0.11, 1.10, 3.1],
      [-0.36, 0.433, 0.13, 0.95, 4.0],
      [0.06, 0.438, -0.01, 0.92, 5.2],
      [0.42, 0.432, -0.14, 0.88, 1.8],
    ]) {
      const b = new THREE.Mesh(bubbleGeo, whiteMat);
      b.scale.set(s, s * 0.68, s);
      b.position.set(bx, by, bz);
      group.add(b);
      bubbles.push({ mesh: b, baseY: by, phase: ph });
    }

    // Yellow rubber ducky floating gently inside the spacious tub
    const duckGroup = new THREE.Group();
    duckGroup.position.set(0.28, 0.424, 0.16);
    duckGroup.rotation.y = -0.85;
    const duckYellowMat = tMat(new THREE.MeshStandardMaterial({ color: '#F6CF45', roughness: 0.36 }));
    const duckOrangeMat = tMat(new THREE.MeshStandardMaterial({ color: '#EE7B30', roughness: 0.42 }));
    const duckEyeMat = tMat(new THREE.MeshStandardMaterial({ color: '#1B1520', roughness: 0.3 }));
    const dBody = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.052, 12, 10)), duckYellowMat);
    dBody.scale.set(1.0, 0.78, 1.24);
    dBody.position.set(0, 0.026, 0);
    const dTail = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.022, 0.036, 8)), duckYellowMat);
    dTail.position.set(0, 0.044, -0.060);
    dTail.rotation.x = -0.85;
    const dHead = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.036, 12, 10)), duckYellowMat);
    dHead.position.set(0, 0.078, 0.030);
    const dBill = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.016, 0.030, 8)), duckOrangeMat);
    dBill.rotation.x = Math.PI / 2;
    dBill.position.set(0, 0.073, 0.072);
    duckGroup.add(dBody, dTail, dHead, dBill);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0075, 6, 6)), duckEyeMat);
      eye.position.set(s * 0.022, 0.087, 0.058);
      const wing = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.024, 8, 6)), duckYellowMat);
      wing.scale.set(0.42, 0.65, 1.1);
      wing.position.set(s * 0.048, 0.032, -0.004);
      duckGroup.add(eye, wing);
    }
    group.add(duckGroup);

    // Chrome faucet & hot/cold handles at right end (x = +0.74)
    addRoundedBox(0.085, 0.016, 0.24, 0.74, 0.520, 0, metalMat, 0.012, 0.003);
    for (const hz of [-0.078, 0.078]) {
      const stem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.018, 0.042, 10)), metalMat);
      stem.position.set(0.74, 0.548, hz);
      const cross = addBox(0.042, 0.012, 0.012, 0.74, 0.572, hz, metalMat);
      const cross2 = addBox(0.012, 0.012, 0.042, 0.74, 0.572, hz, metalMat);
      cross.castShadow = false;
      cross2.castShadow = false;
      group.add(stem);
    }
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.74, 0.528, 0),
      new THREE.Vector3(0.74, 0.678, 0),
      new THREE.Vector3(0.65, 0.735, 0),
      new THREE.Vector3(0.57, 0.690, 0),
      new THREE.Vector3(0.56, 0.630, 0),
    ]);
    const spoutMesh = new THREE.Mesh(
      tGeo(new THREE.TubeGeometry(spoutCurve, 16, 0.018, 10, false)),
      metalMat
    );
    spoutMesh.castShadow = castShadows;
    const aerator = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.024, 0.020, 0.018, 12)),
      metalMat
    );
    aerator.position.set(0.56, 0.624, 0);
    group.add(spoutMesh, aerator);

    // Animated flowing water stream pouring from faucet nozzle into tub water!
    const streamMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#BCEEFF',
        transparent: true,
        opacity: 0.72,
        roughness: 0.12,
        depthWrite: false,
      })
    );
    const streamOuter = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.012, 0.018, 0.200, 10)),
      streamMat
    );
    streamOuter.position.set(0.56, 0.522, 0);
    const streamCore = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.006, 0.008, 0.192, 8)),
      tMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.65, depthWrite: false }))
    );
    streamCore.position.set(0.56, 0.522, 0);
    const rippleMat = tMat(
      new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const rippleRing1 = new THREE.Mesh(tGeo(new THREE.RingGeometry(0.026, 0.046, 18)), rippleMat);
    rippleRing1.rotation.x = -Math.PI / 2;
    rippleRing1.position.set(0.56, 0.426, 0);
    const rippleRing2 = new THREE.Mesh(tGeo(new THREE.RingGeometry(0.056, 0.074, 18)), rippleMat);
    rippleRing2.rotation.x = -Math.PI / 2;
    rippleRing2.position.set(0.56, 0.429, 0);
    group.add(streamOuter, streamCore, rippleRing1, rippleRing2);

    let bathtubActive = false;
    setBathtubActive = (active: boolean) => {
      bathtubActive = active;
    };
    tickInteractive = (elapsed: number) => {
      const boost = bathtubActive ? 1.35 : 1.0;
      // Gentle bobbing rubber duck on surface
      duckGroup.position.y = 0.384 + Math.sin(elapsed * 2.8 * boost) * 0.009;
      duckGroup.rotation.z = Math.sin(elapsed * 2.1) * 0.08;
      duckGroup.rotation.x = Math.cos(elapsed * 1.9) * 0.06;
      // Bubbles float softly
      for (const b of bubbles) {
        b.mesh.position.y = b.baseY + Math.sin(elapsed * 2.4 + b.phase) * 0.004;
      }
      // Flowing faucet stream & splash rings
      const flowPulse = 0.88 + 0.18 * Math.sin(elapsed * 11.0 * boost);
      streamOuter.scale.set(flowPulse, 1, flowPulse);
      streamMat.opacity = bathtubActive ? 0.84 : 0.64 + 0.10 * Math.sin(elapsed * 9.0);
      const rPhase1 = (elapsed * 1.45 * boost) % 1;
      const rPhase2 = ((elapsed * 1.45 * boost) + 0.5) % 1;
      rippleRing1.scale.setScalar(0.55 + rPhase1 * 1.65);
      rippleRing2.scale.setScalar(0.55 + rPhase2 * 1.65);
      rippleMat.opacity = (1 - rPhase1) * 0.55;
    };
  } else if (kind === 'glass-shower') {
    // Non-slip rounded stone tray (0.96 x 0.056 x 0.96 -> top = 0.056)
    addRoundedBox(0.96, 0.056, 0.96, 0, 0.028, 0, lightCreamMat, 0.045, 0.008);
    // Recessed stone floor pad strictly above tray top (y = 0.059..0.067)
    addRoundedBox(0.84, 0.008, 0.84, 0, 0.063, 0, tMat(new THREE.MeshStandardMaterial({ color: '#DDE4EA', roughness: 0.72 })), 0.032, 0.002);
    const drain = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.006, 16)),
      metalMat
    );
    drain.position.set(0, 0.072, 0);
    group.add(drain);

    // Chrome corner frame posts strictly above tray (y = 0.060..1.662)
    for (const [px, pz] of [
      [-0.44, -0.44],
      [0.44, -0.44],
      [-0.44, 0.44],
      [0.02, 0.44],
      [0.44, 0.44],
    ]) {
      const post = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.016, 0.016, 1.602, 10)),
        metalMat
      );
      post.position.set(px, 0.861, pz);
      post.castShadow = castShadows;
      group.add(post);
    }
    // Top chrome perimeter frame rails (side rails trimmed strictly between front/back rails!)
    addBox(0.90, 0.028, 0.028, 0, 1.676, -0.44, metalMat);
    addBox(0.028, 0.028, 0.848, -0.44, 1.676, 0, metalMat);
    addBox(0.028, 0.028, 0.848, 0.44, 1.676, 0, metalMat);
    addBox(0.90, 0.028, 0.028, 0, 1.676, 0.44, metalMat);

    // Zero-Z-fighting split tempered glass panels (clear lower, frosted middle, clear upper)
    const clearGlassMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#BCEAF6',
        transparent: true,
        opacity: 0.28,
        roughness: 0.10,
        metalness: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const frostedGlassMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#E5F5FA',
        transparent: true,
        opacity: 0.56,
        roughness: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const addSplitGlassWall = (w: number, d: number, x: number, z: number) => {
      // Lower clear: 0.068..0.580
      addBox(w, 0.512, d, x, 0.324, z, clearGlassMat).castShadow = false;
      // Middle frosted privacy band: 0.584..1.024
      addBox(w, 0.440, d, x, 0.804, z, frostedGlassMat).castShadow = false;
      // Upper clear: 1.028..1.656
      addBox(w, 0.628, d, x, 1.342, z, clearGlassMat).castShadow = false;
    };
    addSplitGlassWall(0.844, 0.012, 0, -0.44); // Back glass
    addSplitGlassWall(0.012, 0.844, -0.44, 0); // Left glass
    addSplitGlassWall(0.012, 0.844, 0.44, 0); // Right glass
    addSplitGlassWall(0.424, 0.012, -0.21, 0.44); // Front-left fixed door panel
    // Sleek chrome door pull handle on front panel
    addBox(0.016, 0.22, 0.020, -0.045, 0.92, 0.472, metalMat);

    // Back-wall shower mixer, chrome riser pipe & overhead rainfall showerhead
    addRoundedBox(0.14, 0.075, 0.024, 0, 0.84, -0.416, metalMat, 0.014, 0.004);
    const mixerKnob = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.020, 0.022, 0.028, 12)),
      metalMat
    );
    mixerKnob.rotation.x = Math.PI / 2;
    mixerKnob.position.set(0, 0.84, -0.392);
    const riserPipe = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 10)),
      metalMat
    );
    riserPipe.position.set(0, 1.23, -0.408);
    const arm = addBox(0.024, 0.024, 0.34, 0, 1.578, -0.24, metalMat);
    arm.castShadow = false;
    const rainHead = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.105, 0.115, 0.020, 18)),
      metalMat
    );
    rainHead.position.set(0, 1.548, -0.075);
    group.add(mixerKnob, riserPipe, rainHead);

    // Corner bottle caddy with shampoo & conditioner bottles
    addBox(0.18, 0.016, 0.14, -0.32, 0.78, -0.33, metalMat);
    const sham = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.095, 10)),
      tMat(new THREE.MeshStandardMaterial({ color: '#84CFE0', roughness: 0.35 }))
    );
    sham.position.set(-0.35, 0.836, -0.34);
    const cond = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.082, 10)),
      tMat(new THREE.MeshStandardMaterial({ color: '#F29BB2', roughness: 0.35 }))
    );
    cond.position.set(-0.29, 0.830, -0.32);
    group.add(sham, cond);

    // Animated falling shower water spray streaks (visible when showering!)
    const showerSprayGroup = new THREE.Group();
    const sprayMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#C7F0FF',
        transparent: true,
        opacity: 0.72,
        roughness: 0.1,
        depthWrite: false,
      })
    );
    const drops: Array<{ mesh: THREE.Mesh; offset: number }> = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rad = i % 2 === 0 ? 0.078 : 0.042;
      const drop = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 6)),
        sprayMat
      );
      drop.position.set(Math.cos(a) * rad, 1.2, -0.075 + Math.sin(a) * rad);
      showerSprayGroup.add(drop);
      drops.push({ mesh: drop, offset: (i * 0.17) % 1 });
    }
    const floorSplashMat = tMat(
      new THREE.MeshBasicMaterial({
        color: '#BCEEFF',
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const floorSplash = new THREE.Mesh(
      tGeo(new THREE.RingGeometry(0.08, 0.14, 18)),
      floorSplashMat
    );
    floorSplash.rotation.x = -Math.PI / 2;
    floorSplash.position.set(0, 0.078, -0.075);
    showerSprayGroup.add(floorSplash);
    showerSprayGroup.visible = false;
    group.add(showerSprayGroup);

    let showerActive = false;
    setShowerActive = (active: boolean) => {
      showerActive = active;
      showerSprayGroup.visible = active;
    };
    tickInteractive = (elapsed: number) => {
      if (!showerActive) return;
      for (const d of drops) {
        const phase = (elapsed * 2.1 + d.offset) % 1;
        d.mesh.position.y = 1.46 - phase * 1.28;
      }
      const sp = (elapsed * 2.2) % 1;
      floorSplash.scale.setScalar(0.8 + sp * 1.2);
      floorSplashMat.opacity = (1 - sp) * 0.55;
    };
  } else if (kind === 'toilet-cute') {
    // Contoured oval S-trap porcelain pedestal (LatheGeometry scaled into clean oval)
    const trapProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.118, 0),
      new THREE.Vector2(0.122, 0.032),
      new THREE.Vector2(0.095, 0.120),
      new THREE.Vector2(0.105, 0.205),
      new THREE.Vector2(0.158, 0.295),
      new THREE.Vector2(0.176, 0.342),
      new THREE.Vector2(0.155, 0.342),
      new THREE.Vector2(0.132, 0.260),
      new THREE.Vector2(0, 0.252),
    ];
    const trapGeo = new THREE.LatheGeometry(trapProfile, 22);
    trapGeo.computeVertexNormals();
    const bowlMesh = new THREE.Mesh(tGeo(trapGeo), whiteMat);
    bowlMesh.scale.set(0.88, 1.0, 1.12);
    bowlMesh.position.set(0, 0, 0.085);
    bowlMesh.castShadow = castShadows;
    bowlMesh.receiveShadow = castShadows;
    group.add(bowlMesh);

    // Visible aqua water basin inside open toilet bowl
    const bowlWater = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.115, 18)),
      tMat(new THREE.MeshStandardMaterial({ color: '#7ED2EB', roughness: 0.14 }))
    );
    bowlWater.rotation.x = -Math.PI / 2;
    bowlWater.scale.set(0.84, 1.08, 1);
    bowlWater.position.set(0, 0.268, 0.090);
    group.add(bowlWater);

    // Sculpted oval toilet seat ring (y = 0.355)
    const seatRing = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.140, 0.022, 10, 22)),
      lightCreamMat
    );
    seatRing.rotation.x = Math.PI / 2;
    seatRing.scale.set(0.88, 1.12, 0.72);
    seatRing.position.set(0, 0.354, 0.088);
    group.add(seatRing);

    // Raised hinged toilet lid with chrome hinges (clearly reads as a real toilet!)
    for (const hx of [-0.075, 0.075]) {
      const hinge = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.028, 8)),
        metalMat
      );
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(hx, 0.366, -0.068);
      group.add(hinge);
    }
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.370, -0.068);
    lidPivot.rotation.x = -1.26; // tilted neatly open against tank
    const raisedLid = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.148, 0.148, 0.024, 20)),
      mainMat
    );
    raisedLid.scale.set(0.88, 1.0, 1.12);
    raisedLid.position.set(0, 0.012, 0.155);
    lidPivot.add(raisedLid);
    group.add(lidPivot);

    // Rounded porcelain cistern tank behind bowl (z in [-0.26, -0.10])
    addRoundedBox(0.36, 0.30, 0.155, 0, 0.495, -0.175, whiteMat, 0.030, 0.010);
    addRoundedBox(0.39, 0.038, 0.180, 0, 0.662, -0.175, whiteMat, 0.028, 0.008);
    // Dual-flush chrome top button
    const flushBtn = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.014, 14)),
      metalMat
    );
    flushBtn.position.set(0, 0.686, -0.175);
    group.add(flushBtn);
    // Chrome side flush lever + side toilet paper roll
    addBox(0.036, 0.016, 0.022, -0.198, 0.595, -0.155, metalMat);
    addBox(0.018, 0.018, 0.042, -0.212, 0.585, -0.120, metalMat);
    addBox(0.045, 0.020, 0.020, 0.205, 0.41, -0.08, metalMat);
    const tpRoll = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.082, 14)),
      lightCreamMat
    );
    tpRoll.rotation.z = Math.PI / 2;
    tpRoll.position.set(0.245, 0.41, -0.08);
    group.add(tpRoll);
  } else if (kind === 'laundry-basket') {
    // Clean, seamless woven fabric/rattan hamper without thick chunky rings
    const wovenMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWovenHamperTexture(color, maxAnisotropy)),
        roughness: 0.88,
      })
    );
    const insideDarkMat = tMat(
      new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.55), roughness: 0.94 })
    );
    const leatherMat = tMat(new THREE.MeshStandardMaterial({ color: '#8A5638', roughness: 0.65 }));
    const basket = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.188, 0.146, 0.355, 28)),
      wovenMat
    );
    basket.position.y = 0.178;
    basket.castShadow = castShadows;
    basket.receiveShadow = castShadows;
    group.add(basket);
    // Smooth dark recessed top opening
    const opening = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.172, 24)),
      insideDarkMat
    );
    opening.rotation.x = -Math.PI / 2;
    opening.position.y = 0.356;
    group.add(opening);
    // Subtle flush stitched side leather grip tabs (no protruding ring)
    for (const sx of [-1, 1]) {
      const tab = addRoundedBox(0.016, 0.048, 0.095, sx * 0.180, 0.295, 0, leatherMat, 0.006, 0.002);
      tab.rotation.z = sx * 0.12;
      for (const rz of [-0.032, 0.032]) {
        const rivet = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.006, 6, 6)), brassMat);
        rivet.position.set(sx * 0.188, 0.295, rz);
        group.add(rivet);
      }
    }
    // Soft naturally piled pastel laundry peeking from inside the hamper
    const blueFold = addRoundedBox(0.21, 0.068, 0.18, -0.025, 0.365, -0.015, tMat(new THREE.MeshStandardMaterial({ color: '#86C4D8', roughness: 0.90 })), 0.024, 0.008);
    blueFold.rotation.set(0.06, 0.25, -0.10);
    const pinkFold = addRoundedBox(0.185, 0.060, 0.165, 0.032, 0.402, 0.020, tMat(new THREE.MeshStandardMaterial({ color: '#F0A8BC', roughness: 0.90 })), 0.022, 0.008);
    pinkFold.rotation.set(0.10, -0.32, 0.08);
    const towelRoll = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.175, 14)),
      tMat(new THREE.MeshStandardMaterial({ color: '#FAF6EE', roughness: 0.88 }))
    );
    towelRoll.rotation.set(0.18, 0.32, Math.PI / 2 - 0.14);
    towelRoll.position.set(-0.035, 0.395, 0.072);
    group.add(towelRoll);
  } else if (kind === 'sunny-window') {
    // Refined double-hung cottage window with crown molding, profiled sill, inner casing & latch hardware
    const trimMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.06), roughness: 0.44 }));
    const innerMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.88), roughness: 0.56 }));
    const winGlassMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWindowSkyTexture(maxAnisotropy)),
        emissive: '#64AEE8',
        emissiveIntensity: 0.24,
        roughness: 0.14,
        metalness: 0.08,
      })
    );
    // Deep profiled sill + decorative under-apron molding
    addRoundedBox(0.98, 0.050, 0.145, 0, 0.052, 0.072, mainMat, 0.012, 0.004);
    addRoundedBox(0.88, 0.036, 0.068, 0, 0.018, 0.038, innerMat, 0.008, 0.003);
    // Stepped crown header lintel
    addRoundedBox(0.92, 0.054, 0.082, 0, 0.996, 0.044, mainMat, 0.010, 0.004);
    addRoundedBox(1.00, 0.038, 0.118, 0, 1.036, 0.060, trimMat, 0.010, 0.003);
    // Outer side casings + recessed inner sash frame
    for (const sx of [-0.40, 0.40]) {
      addRoundedBox(0.082, 0.896, 0.068, sx, 0.522, 0.036, mainMat, 0.008, 0.003);
      addBox(0.022, 0.858, 0.034, sx - Math.sign(sx) * 0.048, 0.522, 0.032, innerMat);
    }
    // Recessed sky glass pane
    const glass = addBox(0.692, 0.852, 0.014, 0, 0.522, 0.016, winGlassMat);
    glass.castShadow = false;
    // Double-hung meeting rail + fine muntin bars
    addRoundedBox(0.696, 0.034, 0.034, 0, 0.525, 0.044, trimMat, 0.006, 0.002);
    addBox(0.020, 0.850, 0.020, 0, 0.522, 0.034, trimMat);
    addBox(0.690, 0.018, 0.018, 0, 0.745, 0.032, trimMat);
    addBox(0.690, 0.018, 0.018, 0, 0.305, 0.032, trimMat);
    // Tiny brass sash lock & finger lifts
    addBox(0.040, 0.016, 0.018, 0, 0.546, 0.062, brassMat);
    for (const lx of [-0.19, 0.19]) {
      addBox(0.034, 0.012, 0.016, lx, 0.094, 0.062, brassMat);
    }
    // Cute tiny sill herb pot on right corner for cozy architectural charm
    const sPot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.038, 0.030, 0.056, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#CC7852', roughness: 0.72 })));
    sPot.position.set(0.28, 0.105, 0.102);
    const sSoil = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#4A3122', roughness: 0.95 })));
    sSoil.position.set(0.28, 0.132, 0.102);
    group.add(sPot, sSoil);
    for (let l = 0; l < 5; l++) {
      const a = (l / 5) * Math.PI * 2;
      const lf = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 8, 6)), tMat(new THREE.MeshStandardMaterial({ color: l % 2 === 0 ? '#5FA052' : '#7BC066', roughness: 0.65 })));
      lf.scale.set(1.2, 0.65, 0.9);
      lf.position.set(0.28 + Math.cos(a) * 0.020, 0.150 + (l % 2) * 0.012, 0.102 + Math.sin(a) * 0.020);
      group.add(lf);
    }
  } else if (kind === 'arch-window') {
    // Graceful Palladian arched window with fluted side pilasters, keystone & radial sunburst mullions
    const trimMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.06), roughness: 0.44 }));
    const innerMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.86), roughness: 0.54 }));
    const skyMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWindowSkyTexture(maxAnisotropy)),
        emissive: '#64B2F0',
        emissiveIntensity: 0.25,
        roughness: 0.14,
        metalness: 0.08,
      })
    );
    // Profiled sill + apron
    addRoundedBox(0.98, 0.052, 0.142, 0, 0.052, 0.072, mainMat, 0.012, 0.004);
    addRoundedBox(0.88, 0.036, 0.068, 0, 0.018, 0.038, innerMat, 0.008, 0.003);
    // Side casings + decorative impost capitals at springline
    for (const sx of [-0.39, 0.39]) {
      addRoundedBox(0.078, 0.612, 0.068, sx, 0.382, 0.036, mainMat, 0.008, 0.003);
      addRoundedBox(0.110, 0.034, 0.092, sx, 0.692, 0.048, trimMat, 0.008, 0.003);
    }
    // Layered outer + inner arch rim + top keystone block
    const archOuter = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.395, 0.042, 12, 32, Math.PI)), mainMat);
    archOuter.position.set(0, 0.695, 0.040);
    const archInner = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.352, 0.016, 10, 32, Math.PI)), innerMat);
    archInner.position.set(0, 0.695, 0.032);
    const archFanRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.14, 0.012, 8, 22, Math.PI)), trimMat);
    archFanRing.position.set(0, 0.695, 0.036);
    addRoundedBox(0.076, 0.092, 0.088, 0, 1.095, 0.048, trimMat, 0.008, 0.003);
    // Sky glass
    const archGlass = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.36, 28, 0, Math.PI)), skyMat);
    archGlass.position.set(0, 0.695, 0.016);
    const rectGlass = addBox(0.70, 0.618, 0.014, 0, 0.384, 0.016, skyMat);
    rectGlass.castShadow = false;
    // Transom bar, center vertical & delicate sunburst spokes
    addRoundedBox(0.72, 0.034, 0.034, 0, 0.695, 0.042, trimMat, 0.006, 0.002);
    addBox(0.022, 0.62, 0.024, 0, 0.384, 0.036, trimMat);
    addBox(0.70, 0.020, 0.020, 0, 0.395, 0.034, trimMat);
    for (const ang of [-1.05, -0.52, 0, 0.52, 1.05]) {
      const spoke = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, 0.22, 0.018)), trimMat);
      spoke.position.set(Math.sin(ang) * 0.25, 0.695 + Math.cos(ang) * 0.25, 0.036);
      spoke.rotation.z = -ang;
      group.add(spoke);
    }
    // Small brass center lock
    addBox(0.034, 0.016, 0.018, 0, 0.415, 0.052, brassMat);
    group.add(archOuter, archInner, archFanRing, archGlass);
  } else if (kind === 'bay-window') {
    // Classic 3-bay projecting bow window with deep cushioned sill ledge, stepped cornice & fine mullions
    const trimMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.06), roughness: 0.44 }));
    const innerMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.86), roughness: 0.54 }));
    const skyMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWindowSkyTexture(maxAnisotropy)),
        emissive: '#5EA8EC',
        emissiveIntensity: 0.24,
        roughness: 0.14,
        metalness: 0.08,
      })
    );
    // Deep projecting sill + apron + crown cornice
    addRoundedBox(1.30, 0.054, 0.180, 0, 0.054, 0.088, mainMat, 0.012, 0.004);
    addRoundedBox(1.18, 0.038, 0.095, 0, 0.018, 0.048, innerMat, 0.008, 0.003);
    addRoundedBox(1.26, 0.054, 0.115, 0, 0.996, 0.058, mainMat, 0.010, 0.004);
    addRoundedBox(1.34, 0.040, 0.148, 0, 1.038, 0.072, trimMat, 0.010, 0.003);
    // 4 sculpted vertical mullions dividing 3 balanced bays
    for (const [sx, w] of [[-0.585, 0.074], [-0.205, 0.046], [0.205, 0.046], [0.585, 0.074]] as const) {
      addRoundedBox(w, 0.896, 0.078, sx, 0.525, 0.042, mainMat, 0.008, 0.003);
    }
    const glass = addBox(1.10, 0.888, 0.014, 0, 0.525, 0.016, skyMat);
    glass.castShadow = false;
    // Fine horizontal transom & delicate grid bars inside all 3 bays
    addRoundedBox(1.11, 0.028, 0.032, 0, 0.72, 0.048, trimMat, 0.006, 0.002);
    addBox(1.10, 0.016, 0.018, 0, 0.42, 0.038, trimMat);
    for (const gx of [-0.395, 0, 0.395]) {
      addBox(0.016, 0.886, 0.018, gx, 0.525, 0.036, trimMat);
    }
    // Small brass handles on outer bays
    for (const bx of [-0.245, 0.245]) {
      addBox(0.012, 0.042, 0.018, bx, 0.46, 0.068, brassMat);
    }
  } else if (kind === 'round-window') {
    // Elegant nautical/cottage porthole window with layered beveled ring, brass rivets & thin spokes
    const trimMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.06), roughness: 0.40 }));
    const innerMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.84), roughness: 0.50 }));
    const skyMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWindowSkyTexture(maxAnisotropy)),
        emissive: '#6AB4F2',
        emissiveIntensity: 0.25,
        roughness: 0.14,
        metalness: 0.08,
      })
    );
    const outerFrame = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.325, 0.040, 14, 34)), mainMat);
    outerFrame.position.set(0, 0.36, 0.044);
    outerFrame.castShadow = castShadows;
    const innerRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.285, 0.015, 10, 32)), innerMat);
    innerRim.position.set(0, 0.36, 0.032);
    const brassRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.308, 0.006, 8, 32)), brassMat);
    brassRing.position.set(0, 0.36, 0.066);
    const glass = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.292, 30)), skyMat);
    glass.position.set(0, 0.36, 0.016);
    addBox(0.57, 0.018, 0.020, 0, 0.36, 0.036, trimMat);
    addBox(0.018, 0.57, 0.020, 0, 0.36, 0.036, trimMat);
    // 8 decorative brass rivets evenly around casing
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rv = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009, 8, 6)), brassMat);
      rv.position.set(Math.cos(a) * 0.328, 0.36 + Math.sin(a) * 0.328, 0.076);
      group.add(rv);
    }
    group.add(outerFrame, innerRim, brassRing, glass);
  } else if (kind === 'xmas-window') {
    // Cozy winter twilight window with scenic snowy pine glass, sculpted snowdrifts, cedar swag & velvet bow
    const trimMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.06), roughness: 0.44 }));
    const snowMat = tMat(new THREE.MeshStandardMaterial({ color: '#F5FAFF', roughness: 0.85 }));
    const pineDark = tMat(new THREE.MeshStandardMaterial({ color: '#1F5C38', roughness: 0.80 }));
    const pineLight = tMat(new THREE.MeshStandardMaterial({ color: '#317D4D', roughness: 0.78 }));
    const bowMat = tMat(new THREE.MeshStandardMaterial({ color: '#D42630', roughness: 0.50 }));
    const winterGlassMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWinterWindowTexture(maxAnisotropy)),
        emissive: '#3D6FA8',
        emissiveIntensity: 0.36,
        roughness: 0.16,
        metalness: 0.06,
      })
    );
    // Profiled sill & stepped crown header
    addRoundedBox(0.98, 0.052, 0.145, 0, 0.052, 0.072, mainMat, 0.012, 0.004);
    addRoundedBox(0.94, 0.052, 0.082, 0, 0.996, 0.044, mainMat, 0.010, 0.004);
    addRoundedBox(1.02, 0.036, 0.118, 0, 1.036, 0.060, trimMat, 0.010, 0.003);
    for (const sx of [-0.41, 0.41]) {
      addRoundedBox(0.080, 0.896, 0.068, sx, 0.522, 0.036, mainMat, 0.008, 0.003);
    }
    const glass = addBox(0.74, 0.892, 0.014, 0, 0.522, 0.016, winterGlassMat);
    glass.castShadow = false;
    // Fine crisp cross mullions
    addBox(0.022, 0.892, 0.024, 0, 0.522, 0.038, trimMat);
    addBox(0.74, 0.024, 0.024, 0, 0.535, 0.038, trimMat);
    // Sculpted soft snowdrifts nestled on mullions & sill corners
    for (const [sx, sy, sw, sh] of [[-0.22, 0.090, 0.25, 0.028], [0.22, 0.090, 0.24, 0.026], [-0.20, 0.556, 0.24, 0.022], [0.20, 0.556, 0.24, 0.022]]) {
      addRoundedBox(sw, sh, 0.048, sx, sy, 0.050, snowMat, 0.012, 0.004);
    }
    // Layered evergreen needle garland draped softly along crown lintel
    for (let i = -4; i <= 4; i++) {
      const px = i * 0.105;
      const py = 1.045 - Math.abs(i) * 0.014;
      const sprig = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.044, 0.12, 7)), i % 2 === 0 ? pineDark : pineLight);
      sprig.rotation.set(0.35, 0, (i < 0 ? 1 : -1) * 0.95);
      sprig.position.set(px, py, 0.088);
      group.add(sprig);
      if (i % 2 === 0 && i !== 0) {
        const berry = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 7, 6)), bowMat);
        berry.position.set(px, py - 0.012, 0.118);
        group.add(berry);
      }
    }
    // Tailored velvet bow at top center
    for (const sx of [-1, 1]) {
      const loop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.036, 0.012, 8, 14)), bowMat);
      loop.scale.set(1.2, 0.72, 0.55);
      loop.position.set(sx * 0.044, 1.042, 0.120);
      loop.rotation.z = sx * 0.25;
      const tail = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.024, 0.082, 0.008)), bowMat);
      tail.position.set(sx * 0.024, 0.985, 0.118);
      tail.rotation.z = -sx * 0.22;
      group.add(loop, tail);
    }
    const knot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 8, 6)), bowMat);
    knot.position.set(0, 1.042, 0.124);
    group.add(knot);
  } else if (kind === 'upper-cabinet') {
    // Sleek modern minimalist flat-panel floating kitchen cabinet (no scalloped valance / chunky shaker panels)
    const carcassMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.96), roughness: 0.36, metalness: 0.04 }));
    const doorMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.05 }));
    const grooveMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.58), roughness: 0.65 }));
    const aluTrimMat = tMat(new THREE.MeshStandardMaterial({ color: '#C8CED6', roughness: 0.24, metalness: 0.80 }));
    const woodAccentMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture('#C49A6C', maxAnisotropy)), roughness: 0.52 }));

    // Clean crisp frameless box carcass
    addRoundedBox(1.16, 0.36, 0.29, 0, 0.24, 0.145, carcassMat, 0.004, 0.002);
    // Thin brushed aluminum shadow-gap top trim
    addBox(1.164, 0.008, 0.294, 0, 0.422, 0.147, aluTrimMat);
    // Recessed open walnut display shelf groove strip underneath + crisp LED light bar
    addBox(1.14, 0.012, 0.26, 0, 0.054, 0.132, woodAccentMat);
    const ledHousing = addBox(0.96, 0.005, 0.018, 0, 0.046, 0.11, aluTrimMat);
    ledHousing.castShadow = false;
    const taskLight = addBox(
      0.92,
      0.004,
      0.012,
      0,
      0.044,
      0.11,
      tMat(new THREE.MeshStandardMaterial({ color: '#FFF8E2', emissive: '#FFE8A3', emissiveIntensity: 0.9 }))
    );
    taskLight.castShadow = false;

    // 3 flush handleless flat-panel doors with crisp vertical shadow reveals & recessed J-pull lip
    for (let i = 0; i < 3; i++) {
      const dx = (i - 1) * 0.386;
      addRoundedBox(0.378, 0.350, 0.018, dx, 0.242, 0.298, doorMat, 0.003, 0.002);
      // Slim recessed anodized grip channel at bottom edge of each door
      addBox(0.372, 0.010, 0.006, dx, 0.078, 0.305, grooveMat);
      // Vertical hairline edge pull
      const bar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.068, 0.004, 0.008)), aluTrimMat);
      bar.position.set(dx + (i === 2 ? -0.11 : 0.11), 0.078, 0.310);
      group.add(bar);
      // Tiny soft-close reveal gap divider
      if (i < 2) {
        addBox(0.005, 0.348, 0.008, dx + 0.193, 0.242, 0.295, grooveMat);
      }
    }
    // Minimal glass-door display accent on far right interior hint (slim metallic top/bottom pins)
    for (const sx of [-0.54, 0.54]) {
      addBox(0.012, 0.012, 0.014, sx, 0.066, 0.018, aluTrimMat);
      addBox(0.012, 0.012, 0.014, sx, 0.414, 0.018, aluTrimMat);
    }
  } else if (kind === 'wall-shelf') {
    const shelfMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.76,
      })
    );
    addBox(0.82, 0.045, 0.23, 0, 0.1575, 0.120, shelfMat);
    for (const bx of [-0.28, 0.28]) {
      addBox(0.05, 0.132, 0.18, bx, 0.066, 0.095, darkTrimMat);
    }
  } else if (kind === 'bath-mirror-wall') {
    const goldMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#D8B36A', roughness: 0.26, metalness: 0.76 })
    );
    const glassMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createMirrorGlassTexture(maxAnisotropy)),
        roughness: 0.14,
        metalness: 0.28,
      })
    );
    // Rounded shelf below mirror
    addRoundedBox(0.62, 0.042, 0.15, 0, 0.032, 0.082, mainMat, 0.012, 0.004);
    addBox(0.62, 0.010, 0.010, 0, 0.060, 0.150, goldMat);
    // Cute soap & perfume bottles resting on shelf
    const bot1 = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.088, 10)),
      tMat(new THREE.MeshStandardMaterial({ color: '#86CAD8', roughness: 0.25 }))
    );
    bot1.position.set(-0.18, 0.097, 0.09);
    const bot2 = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.020, 0.024, 0.068, 10)),
      tMat(new THREE.MeshStandardMaterial({ color: '#F2B4C6', roughness: 0.25 }))
    );
    bot2.position.set(0.18, 0.087, 0.09);
    group.add(bot1, bot2);
    // Arched brass mirror frame + recessed glass (single unified Shape arch to eliminate z-fighting flicker!)
    const bmFrameShape = new THREE.Shape();
    bmFrameShape.moveTo(-0.23, 0.10);
    bmFrameShape.lineTo(0.23, 0.10);
    bmFrameShape.lineTo(0.23, 0.50);
    bmFrameShape.absarc(0, 0.50, 0.23, 0, Math.PI, false);
    bmFrameShape.lineTo(-0.23, 0.10);
    const bmFrameGeo = new THREE.ExtrudeGeometry(bmFrameShape, {
      depth: 0.030,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    bmFrameGeo.translate(0, 0, 0.008);
    bmFrameGeo.computeVertexNormals();
    const bmFrame = new THREE.Mesh(tGeo(bmFrameGeo), goldMat);
    const bmGlassShape = new THREE.Shape();
    bmGlassShape.moveTo(-0.202, 0.126);
    bmGlassShape.lineTo(0.202, 0.126);
    bmGlassShape.lineTo(0.202, 0.495);
    bmGlassShape.absarc(0, 0.495, 0.202, 0, Math.PI, false);
    bmGlassShape.lineTo(-0.202, 0.126);
    const bmGlass = new THREE.Mesh(tGeo(new THREE.ShapeGeometry(bmGlassShape, 32)), glassMat);
    bmGlass.position.z = 0.045;
    group.add(bmFrame, bmGlass);
    // Dual warm glowing wall sconces flanking the mirror
    const bulbMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFF4D8',
        emissive: '#FFD88A',
        emissiveIntensity: 0.85,
        roughness: 0.22,
      })
    );
    for (const sx of [-0.27, 0.27]) {
      const base = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.026, 10)), goldMat);
      base.rotation.x = Math.PI / 2;
      base.position.set(sx, 0.42, 0.020);
      const globe = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.032, 10, 8)), bulbMat);
      globe.position.set(sx, 0.45, 0.056);
      group.add(base, globe);
    }
  } else if (kind === 'towel-rack') {
    const goldMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#D8B36A', roughness: 0.26, metalness: 0.76 })
    );
    addRoundedBox(0.58, 0.052, 0.026, 0, 0.34, 0.018, woodMat, 0.010, 0.004);
    for (const bx of [-0.22, 0.22]) {
      const wallDisc = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 12)), goldMat);
      wallDisc.rotation.x = Math.PI / 2;
      wallDisc.position.set(bx, 0.34, 0.036);
      const arm = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.070, 8)), goldMat);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(bx, 0.34, 0.072);
      const finial = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.020, 10, 8)), goldMat);
      finial.position.set(bx + (bx > 0 ? 0.05 : -0.05), 0.34, 0.106);
      group.add(wallDisc, arm, finial);
    }
    const bar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.52, 12)), goldMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.34, 0.106);
    group.add(bar);
    // Softly draped rounded bath towels with subtle woven hem stripes
    const stripeMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.88 }));
    for (const [tx, th, tMatUse] of [[-0.11, 0.28, mainMat], [0.11, 0.24, lightCreamMat]] as const) {
      const topWrap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.17, 12)), tMatUse);
      topWrap.rotation.z = Math.PI / 2;
      topWrap.position.set(tx, 0.342, 0.108);
      const frontDrape = addRoundedBox(0.17, th, 0.024, tx, 0.34 - th * 0.5, 0.128, tMatUse, 0.010, 0.004);
      frontDrape.castShadow = castShadows;
      addRoundedBox(0.16, th * 0.82, 0.020, tx, 0.34 - th * 0.42, 0.088, tMatUse, 0.008, 0.003);
      addBox(0.166, 0.014, 0.026, tx, 0.34 - th + 0.042, 0.130, stripeMat);
      addBox(0.166, 0.008, 0.026, tx, 0.34 - th + 0.024, 0.130, goldMat);
      group.add(topWrap);
    }
    // Side brass hand towel ring
    const hookRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.036, 0.006, 8, 16)), goldMat);
    hookRing.position.set(0.28, 0.24, 0.068);
    group.add(hookRing);
  } else if (kind === 'wall-painting') {
    // 4-piece recessed mitered frame + cream mat board + detailed canvas artwork + brass hanging pin
    addBox(0.42, 0.042, 0.036, 0, 0.434, 0.024, mainMat);
    addBox(0.42, 0.042, 0.036, 0, 0.026, 0.024, mainMat);
    addBox(0.042, 0.362, 0.036, -0.189, 0.230, 0.024, mainMat);
    addBox(0.042, 0.362, 0.036, 0.189, 0.230, 0.024, mainMat);
    addBox(0.332, 0.358, 0.016, 0, 0.230, 0.016, lightCreamMat);
    addBox(
      0.276,
      0.304,
      0.012,
      0,
      0.230,
      0.032,
      tMat(
        new THREE.MeshStandardMaterial({
          map: tTex(createWallArtTexture(maxAnisotropy)),
          roughness: 0.68,
        })
      )
    );
    const nail = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.016, 10)), brassMat);
    nail.rotation.x = Math.PI / 2;
    nail.position.set(0, 0.472, 0.016);
    group.add(nail);
  } else if (kind === 'wall-clock') {
    // Layered wall clock with brass bezel, 12 radial hour markers, distinct-Z hands & hanging pendulum
    const rim = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.148, 0.148, 0.038, 22)),
      mainMat
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.18, 0.024);
    const bezel = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.122, 0.010, 8, 24)),
      brassMat
    );
    bezel.position.set(0, 0.18, 0.045);
    const face = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.118, 0.118, 0.014, 22)),
      lightCreamMat
    );
    face.rotation.x = Math.PI / 2;
    face.position.set(0, 0.18, 0.042);
    group.add(rim, bezel, face);

    const tickMat = tMat(new THREE.MeshStandardMaterial({ color: '#4A3424', roughness: 0.5 }));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const isMajor = i % 3 === 0;
      const tick = addBox(
        isMajor ? 0.010 : 0.006,
        isMajor ? 0.022 : 0.014,
        0.006,
        Math.sin(a) * 0.096,
        0.18 + Math.cos(a) * 0.096,
        0.053,
        isMajor ? brassMat : tickMat
      );
      tick.rotation.z = -a;
    }
    const handMat = tMat(new THREE.MeshStandardMaterial({ color: '#2F2118', roughness: 0.4 }));
    const secMat = tMat(new THREE.MeshStandardMaterial({ color: '#DC4C4C', roughness: 0.4 }));
    // Distinct Z planes for minute, hour, second hands + brass cap
    const hMin = addBox(0.010, 0.076, 0.006, 0, 0.214, 0.060, handMat);
    const hHr = addBox(0.056, 0.012, 0.006, 0.022, 0.18, 0.069, handMat);
    const hSec = addBox(0.005, 0.082, 0.004, -0.014, 0.18 + 0.020, 0.077, secMat);
    hSec.rotation.z = 0.6;
    const pin = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 8)), brassMat);
    pin.position.set(0, 0.18, 0.082);
    // Decorative lower pendulum
    addBox(0.010, 0.070, 0.008, 0, 0.015, 0.024, brassMat);
    const bob = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 14)), brassMat);
    bob.rotation.x = Math.PI / 2;
    bob.position.set(0, -0.025, 0.024);
    group.add(hMin, hHr, hSec, pin, bob);
  } else if (kind === 'dinner-plates') {
    // Detailed place setting: rounded woven mat, stepped dinner plate + accent ring, folded napkin + fork, knife & teacup
    addRoundedBox(0.28, 0.012, 0.20, 0, 0.006, 0, mainMat, 0.020, 0.004);
    const plateBase = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.082, 0.064, 0.016, 20)),
      whiteMat
    );
    plateBase.position.set(-0.014, 0.021, 0.008);
    plateBase.castShadow = castShadows;
    const innerRing = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.054, 0.004, 6, 20)),
      lightTrimMat
    );
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.set(-0.014, 0.030, 0.008);
    // Folded napkin & metallic fork on left
    addRoundedBox(0.036, 0.010, 0.116, -0.112, 0.018, 0.008, lightCreamMat, 0.008, 0.003);
    addBox(0.008, 0.006, 0.072, -0.112, 0.027, 0.020, metalMat);
    addBox(0.022, 0.006, 0.024, -0.112, 0.027, -0.028, metalMat);
    // Dinner knife on right
    addBox(0.008, 0.006, 0.050, 0.086, 0.016, 0.044, woodMat);
    addBox(0.011, 0.005, 0.056, 0.086, 0.016, -0.008, metalMat);
    // Sculpted saucer + teacup on upper right
    const saucer = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.038, 0.028, 0.008, 16)),
      whiteMat
    );
    saucer.position.set(0.088, 0.017, -0.056);
    const cup = new THREE.Mesh(
      tGeo(createSculptedCupGeo(0.028, 0.020, 0.054)),
      lightTrimMat
    );
    cup.position.set(0.088, 0.022, -0.056);
    const cupHandle = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.012, 0.004, 6, 10)),
      lightTrimMat
    );
    cupHandle.position.set(0.116, 0.049, -0.056);
    group.add(plateBase, innerRing, saucer, cup, cupHandle);
  } else if (kind === 'soup-pot') {
    const pot = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.095, 0.088, 0.102, 14)),
      mainMat
    );
    pot.position.y = 0.051;
    pot.castShadow = castShadows;
    const lid = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.088, 0.098, 0.030, 14)),
      lightCreamMat
    );
    lid.position.y = 0.119;
    const knob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.02, 8, 8)), metalMat);
    knob.position.y = 0.148;
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.02, 0.007, 6, 10)), metalMat);
      ear.rotation.x = Math.PI / 2;
      ear.position.set(s * 0.104, 0.078, 0);
      group.add(ear);
    }
    group.add(pot, lid, knob);
  } else if (kind === 'rubber-duck') {
    const body = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.06, 12, 10)), mainMat);
    body.scale.set(1.0, 0.8, 1.2);
    body.position.set(0, 0.048, 0);
    body.castShadow = castShadows;
    const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.044, 12, 10)), mainMat);
    head.position.set(0, 0.112, 0.035);
    const bill = new THREE.Mesh(
      tGeo(new THREE.ConeGeometry(0.02, 0.036, 8)),
      tMat(new THREE.MeshStandardMaterial({ color: '#EE7B30' }))
    );
    bill.rotation.x = Math.PI / 2;
    bill.position.set(0, 0.106, 0.084);
    const eyeMat = tMat(new THREE.MeshStandardMaterial({ color: '#1B1520' }));
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009, 6, 6)), eyeMat);
      eye.position.set(s * 0.026, 0.122, 0.070);
      group.add(eye);
    }
    group.add(body, head, bill);
  } else if (kind === 'bath-caddy') {
    addBox(0.25, 0.022, 0.17, 0, 0.011, 0, woodMat);
    const pump = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.03, 0.034, 0.094, 10)), mainMat);
    pump.position.set(-0.065, 0.071, -0.02);
    const spout = addBox(0.016, 0.026, 0.03, -0.065, 0.132, -0.01, whiteMat);
    spout.castShadow = castShadows;
    for (const rz of [-0.025, 0.03]) {
      const roll = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.10, 10)),
        lightCreamMat
      );
      roll.rotation.z = Math.PI / 2;
      roll.position.set(0.05, 0.050, rz);
      group.add(roll);
    }
    group.add(pump);
  } else if (kind === 'kitchen-utensil-rack') {
    // Refined oak wall rail with brushed brass mounting rosettes, S-hooks & sculpted chef utensils!
    const steelMat = tMat(new THREE.MeshStandardMaterial({ color: '#D2DAE4', roughness: 0.24, metalness: 0.80 }));
    addRoundedBox(0.76, 0.068, 0.022, 0, 0.300, 0.015, woodMat, 0.008, 0.003);
    for (const bx of [-0.32, 0.32]) {
      const rose = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.020, 0.022, 0.014, 12)), brassMat);
      rose.rotation.x = Math.PI / 2;
      rose.position.set(bx, 0.300, 0.030);
      const arm = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.044, 8)), brassMat);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(bx, 0.300, 0.056);
      group.add(rose, arm);
    }
    const rail = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.70, 12)), brassMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0.300, 0.076);
    group.add(rail);

    const hookXs = [-0.24, -0.12, 0.0, 0.12, 0.24];
    for (const hx of hookXs) {
      const ring = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.012, 0.0032, 6, 12)), brassMat);
      ring.position.set(hx, 0.286, 0.076);
      group.add(ring);
    }
    // 1. Olive-wood mixing spoon
    const s1 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.006, 0.005, 0.16, 8)), woodMat);
    s1.position.set(-0.24, 0.195, 0.076);
    const s1Bowl = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.024, 12, 10)), woodMat);
    s1Bowl.scale.set(0.85, 1.35, 0.36);
    s1Bowl.position.set(-0.24, 0.105, 0.076);
    // 2. Sage-green silicone slotted spatula
    const s2 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 8)), woodMat);
    s2.position.set(-0.12, 0.205, 0.076);
    addRoundedBox(0.046, 0.068, 0.008, -0.12, 0.105, 0.076, tMat(new THREE.MeshStandardMaterial({ color: '#6DA88E', roughness: 0.56 })), 0.006, 0.002);
    // 3. Stainless wire balloon whisk
    const s3 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.006, 0.10, 8)), steelMat);
    s3.position.set(0.0, 0.222, 0.076);
    for (let w = 0; w < 3; w++) {
      const loop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.020, 0.0022, 6, 14)), steelMat);
      loop.scale.set(0.75, 1.65, 1);
      loop.rotation.y = (w / 3) * Math.PI;
      loop.position.set(0.0, 0.140, 0.076);
      group.add(loop);
    }
    // 4. Deep steel soup ladle
    const s4 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.165, 8)), steelMat);
    s4.position.set(0.12, 0.192, 0.076);
    const ladleCup = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.028, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)), steelMat);
    ladleCup.rotation.x = Math.PI * 0.62;
    ladleCup.position.set(0.12, 0.105, 0.088);
    // 5. Mini cast-iron skillet with copper/wood handle
    const panHandle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.006, 0.10, 8)), woodMat);
    panHandle.position.set(0.24, 0.222, 0.076);
    const panOuter = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.056, 0.050, 0.022, 18)), darkMetalMat);
    panOuter.rotation.x = Math.PI / 2;
    panOuter.position.set(0.24, 0.120, 0.076);
    const panRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.055, 0.004, 8, 18)), darkMetalMat);
    panRim.position.set(0.24, 0.120, 0.087);
    group.add(s1, s1Bowl, s2, s3, s4, ladleCup, panHandle, panOuter, panRim);
  } else if (kind === 'wall-spice-rack') {
    // Refined 2-tier wall spice shelf with brass gallery guard rods & 8 glass spice jars with cork lids!
    const glassMat = tMat(new THREE.MeshStandardMaterial({ color: '#F0F6FA', transparent: true, opacity: 0.42, roughness: 0.12, metalness: 0.08 }));
    const corkMat = tMat(new THREE.MeshStandardMaterial({ color: '#BA8550', roughness: 0.88 }));
    const backMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture(color, maxAnisotropy)), roughness: 0.68 }));
    addRoundedBox(0.75, 0.34, 0.018, 0, 0.172, 0.014, backMat, 0.006, 0.002);
    for (const sx of [-0.36, 0.36]) {
      addRoundedBox(0.026, 0.34, 0.146, sx, 0.172, 0.092, darkTrimMat, 0.006, 0.002);
    }
    for (const sy of [0.018, 0.184]) {
      addRoundedBox(0.70, 0.020, 0.132, 0, sy, 0.088, backMat, 0.005, 0.002);
      const rail = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.70, 8)), brassMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, sy + 0.036, 0.148);
      group.add(rail);
    }
    addRoundedBox(0.77, 0.026, 0.168, 0, 0.350, 0.092, darkTrimMat, 0.008, 0.003);

    const spices = ['#C94730', '#E8AE2A', '#568B46', '#7F4D32', '#EDE4D8', '#D97538', '#4A433E', '#85B64C'];
    spices.forEach((hex, idx) => {
      const row = idx < 4 ? 0 : 1;
      const col = idx % 4;
      const jx = -0.24 + col * 0.16;
      const baseJ = row === 0 ? 0.030 : 0.196;
      const fill = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.025, 0.062, 12)), tMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.80 })));
      fill.position.set(jx, baseJ + 0.031, 0.094);
      const jar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.029, 0.086, 12)), glassMat);
      jar.position.set(jx, baseJ + 0.043, 0.094);
      const cork = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.021, 0.020, 10)), corkMat);
      cork.position.set(jx, baseJ + 0.094, 0.094);
      const lbl = addBox(0.036, 0.026, 0.005, jx, baseJ + 0.042, 0.123, lightCreamMat);
      lbl.castShadow = false;
      group.add(fill, jar, cork);
    });
  } else if (kind === 'frying-pan') {
    // Non-stick cast-iron skillet with wooden handle + sunny-side-up egg
    const panBottom = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.098, 0.088, 0.020, 18)), mainMat);
    panBottom.position.y = 0.010;
    panBottom.castShadow = castShadows;
    const panRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.095, 0.014, 10, 22)), mainMat);
    panRim.rotation.x = Math.PI / 2;
    panRim.position.y = 0.024;
    const collar = addBox(0.028, 0.020, 0.024, 0.112, 0.028, 0, metalMat);
    collar.rotation.z = 0.18;
    const handle = addBox(0.115, 0.020, 0.024, 0.182, 0.042, 0, woodMat);
    handle.rotation.z = 0.18;
    handle.castShadow = castShadows;
    // Sunny-side-up egg inside pan (strictly above panBottom y=0.020)
    const eggWhite = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.056, 0.060, 0.012, 14)), whiteMat);
    eggWhite.scale.set(1.12, 1.0, 0.92);
    eggWhite.position.set(-0.01, 0.028, 0);
    const yolk = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(0.024, 12, 10)),
      tMat(new THREE.MeshStandardMaterial({ color: '#F6BE2D', roughness: 0.35 }))
    );
    yolk.scale.set(1.0, 0.65, 1.0);
    yolk.position.set(-0.012, 0.038, 0.004);
    group.add(panBottom, panRim, collar, handle, eggWhite, yolk);
  } else if (kind === 'kettle-pot') {
    const foot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.072, 0.078, 0.016, 16)), darkMetalMat);
    foot.position.y = 0.008;
    const belly = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.066, 0.084, 0.098, 16)), mainMat);
    belly.position.y = 0.067;
    belly.castShadow = castShadows;
    const lid = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.058, 0.020, 14)), lightCreamMat);
    lid.position.y = 0.128;
    const knob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 10, 8)), darkMetalMat);
    knob.position.y = 0.146;
    const spout = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.024, 0.076, 10)), metalMat);
    spout.position.set(-0.076, 0.088, 0);
    spout.rotation.z = 0.72;
    const arch = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.068, 0.011, 8, 18, Math.PI)), darkMetalMat);
    arch.position.set(0, 0.122, 0);
    group.add(foot, belly, lid, knob, spout, arch);
  } else if (kind === 'dutch-oven') {
    const pot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.104, 0.094, 0.092, 16)), mainMat);
    pot.position.y = 0.046;
    pot.castShadow = castShadows;
    const rimBand = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.107, 0.107, 0.014, 16)), lightCreamMat);
    rimBand.position.y = 0.090;
    const lid = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.100, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)), mainMat);
    lid.scale.set(1.0, 0.45, 1.0);
    lid.position.y = 0.098;
    const knob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 10, 8)), metalMat);
    knob.position.y = 0.148;
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.022, 0.008, 6, 10)), mainMat);
      ear.rotation.x = Math.PI / 2;
      ear.position.set(s * 0.112, 0.072, 0);
      group.add(ear);
    }
    group.add(pot, rimBand, lid, knob);
  } else if (kind === 'utensil-crock') {
    // Sculpted ribbed glazed ceramic utensil crock with cork band + well-aligned wooden spoon, spatula, ladle & whisk!
    const steelMat = tMat(new THREE.MeshStandardMaterial({ color: '#D2DAE4', roughness: 0.24, metalness: 0.80 }));
    const crockProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.064, 0.036),
      new THREE.Vector2(0.062, 0.118),
      new THREE.Vector2(0.066, 0.134),
      new THREE.Vector2(0.052, 0.134),
      new THREE.Vector2(0.049, 0.020),
    ];
    const jar = new THREE.Mesh(tGeo(new THREE.LatheGeometry(crockProfile, 22)), mainMat);
    jar.castShadow = castShadows;
    const baseBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.059, 0.008, 6, 20)), woodMat);
    baseBand.rotation.x = Math.PI / 2;
    baseBand.position.y = 0.022;
    const topLip = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.060, 0.007, 8, 22)), lightCreamMat);
    topLip.rotation.x = Math.PI / 2;
    topLip.position.y = 0.134;
    const innerDark = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.051, 18)), darkTrimMat);
    innerDark.rotation.x = -Math.PI / 2;
    innerDark.position.y = 0.105;
    group.add(jar, baseBand, topLip, innerDark);

    // 1. Wooden mixing spoon leaning gently left
    const u1 = new THREE.Group();
    u1.position.set(-0.014, 0.090, 0.012);
    u1.rotation.set(0.06, 0.2, 0.24);
    const u1Shaft = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0055, 0.005, 0.15, 8)), woodMat);
    u1Shaft.position.y = 0.075;
    const u1Head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 10, 8)), woodMat);
    u1Head.scale.set(0.88, 1.35, 0.36);
    u1Head.position.y = 0.155;
    u1.add(u1Shaft, u1Head);
    // 2. Blush silicone spatula leaning right
    const u2 = new THREE.Group();
    u2.position.set(0.018, 0.090, -0.006);
    u2.rotation.set(-0.08, -0.2, -0.22);
    const u2Shaft = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.13, 8)), woodMat);
    u2Shaft.position.y = 0.065;
    const u2Head = addRoundedBox(0.040, 0.056, 0.008, 0, 0.140, 0, tMat(new THREE.MeshStandardMaterial({ color: '#E8849A', roughness: 0.52 })), 0.005, 0.002);
    u2.add(u2Shaft, u2Head);
    // 3. Steel soup ladle leaning back
    const u3 = new THREE.Group();
    u3.position.set(0.0, 0.090, -0.016);
    u3.rotation.set(-0.24, 0, 0.06);
    const u3Shaft = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0048, 0.0048, 0.155, 8)), steelMat);
    u3Shaft.position.y = 0.078;
    const u3Cup = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)), steelMat);
    u3Cup.rotation.x = Math.PI * 0.65;
    u3Cup.position.set(0, 0.160, 0.010);
    u3.add(u3Shaft, u3Cup);
    // 4. Mini balloon whisk leaning front-right
    const u4 = new THREE.Group();
    u4.position.set(0.018, 0.090, 0.018);
    u4.rotation.set(0.22, 0.3, -0.14);
    const u4Shaft = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.006, 0.0055, 0.10, 8)), steelMat);
    u4Shaft.position.y = 0.050;
    u4.add(u4Shaft);
    for (let w = 0; w < 2; w++) {
      const lp = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.016, 0.002, 6, 12)), steelMat);
      lp.scale.set(0.72, 1.55, 1);
      lp.rotation.y = (w * Math.PI) / 2;
      lp.position.y = 0.118;
      u4.add(lp);
    }
    group.add(u1, u2, u3, u4);
  } else if (kind === 'cup-collection') {
    // Rounded wood serving tray with side handles holding 4 sculpted glazed collector mugs & saucers
    addRoundedBox(0.27, 0.016, 0.18, 0, 0.008, 0, woodMat, 0.018, 0.004);
    for (const hx of [-0.144, 0.144]) {
      addBox(0.014, 0.014, 0.082, hx, 0.018, 0, brassMat);
    }
    const cupColors = [color, '#6DB5D4', '#F2C652', '#82C292'];
    const coords: Array<[number, number]> = [
      [-0.068, -0.040],
      [0.054, -0.040],
      [-0.068, 0.042],
      [0.054, 0.042],
    ];
    cupColors.forEach((hex, idx) => {
      const [cx, cz] = coords[idx];
      const cMat = tMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.40 }));
      const saucer = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.036, 0.026, 0.006, 14)),
        whiteMat
      );
      saucer.position.set(cx, 0.020, cz);
      const cup = new THREE.Mesh(tGeo(createSculptedCupGeo(0.030, 0.021, 0.066)), cMat);
      cup.position.set(cx, 0.024, cz);
      cup.castShadow = castShadows;
      const rim = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(0.029, 0.0038, 6, 14)),
        lightCreamMat
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(cx, 0.088, cz);
      const h = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.015, 0.0048, 6, 10)), cMat);
      h.position.set(cx + 0.030, 0.056, cz);
      const topFill = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.023, 0.023, 0.006, 12)),
        lightCreamMat
      );
      topFill.position.set(cx, 0.080, cz);
      group.add(saucer, cup, rim, h, topFill);
    });
  } else if (kind === 'cozy-armchair') {
    const trimPiping = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.78), roughness: 0.78 }));
    const creamSoft = tMat(new THREE.MeshStandardMaterial({ color: '#FAF3E7', roughness: 0.86 }));
    // 4 tapered oak legs with brass ferrules (y = 0..0.098)
    for (const [lx, lz] of [
      [-0.26, -0.20],
      [0.26, -0.20],
      [-0.26, 0.20],
      [0.26, 0.20],
    ]) {
      const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.018, 0.098, 12)), woodMat);
      leg.position.set(lx, 0.049, lz);
      leg.castShadow = castShadows;
      const cap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.020, 0.018, 0.022, 12)), brassMat);
      cap.position.set(lx, 0.011, lz);
      group.add(leg, cap);
    }
    const baseMat = mainMat.clone();
    disposables.push(baseMat);
    baseMat.color.multiplyScalar(0.88);
    // Side armrests with piped roll ends + wood accent plates
    for (const sx of [-1, 1]) {
      addRoundedBox(0.11, 0.24, 0.52, sx * 0.265, 0.222, 0, baseMat, 0.024, 0.008);
      addRoundedBox(0.016, 0.14, 0.34, sx * 0.322, 0.21, 0, woodMat, 0.006, 0.002);
      const bolster = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.50, 16)), mainMat);
      bolster.rotation.x = Math.PI / 2;
      bolster.position.set(sx * 0.265, 0.372, 0);
      bolster.castShadow = castShadows;
      group.add(bolster);
      for (const ez of [-0.248, 0.248]) {
        const ring = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.052, 0.005, 6, 16)), trimPiping);
        ring.position.set(sx * 0.265, 0.372, ez);
        group.add(ring);
      }
    }
    addRoundedBox(0.40, 0.116, 0.48, 0, 0.160, 0.01, baseMat, 0.024, 0.008);
    // Thick plush seat cushion with front seam piping (seat topY = 0.30 exact match!)
    addRoundedBox(0.39, 0.080, 0.38, 0, 0.260, 0.055, creamSoft, 0.028, 0.012);
    addRoundedBox(0.36, 0.010, 0.012, 0, 0.294, 0.240, trimPiping, 0.004, 0.002);
    // Tufted backrest cushion
    addRoundedBox(0.40, 0.38, 0.10, 0, 0.412, -0.195, mainMat, 0.028, 0.010);
    addRoundedBox(0.36, 0.24, 0.058, 0, 0.425, -0.112, lightTrimMat, 0.026, 0.010);
    for (const tx of [-0.075, 0.075]) {
      const tuft = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 6)), trimPiping);
      tuft.scale.set(1, 1, 0.5);
      tuft.position.set(tx, 0.432, -0.078);
      group.add(tuft);
    }
    const pillow = addRoundedBox(0.22, 0.17, 0.058, -0.04, 0.395, -0.088, tMat(new THREE.MeshStandardMaterial({ color: '#F5CE6B', roughness: 0.80 })), 0.024, 0.010);
    pillow.rotation.set(-0.20, 0.16, -0.12);
  } else if (kind === 'tall-bookshelf') {
    const shelfMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.76,
      })
    );
    // Side walls + inset back board + 4 stepped shelves + crown cornice (topY = 1.38)
    for (const sx of [-0.40, 0.40]) {
      addBox(0.048, 1.330, 0.34, sx, 0.665, 0, darkTrimMat);
    }
    addBox(0.744, 1.326, 0.024, 0, 0.663, -0.156, darkTrimMat); // z = -0.168..-0.144, x = +-0.372
    const shelfYs = [0.045, 0.38, 0.71, 1.03];
    for (const sy of shelfYs) {
      addBox(0.744, 0.040, 0.302, 0, sy, 0.013, shelfMat); // z = -0.138..+0.164
    }
    addBox(0.86, 0.046, 0.36, 0, 1.357, 0, shelfMat); // top = 1.380

    // Richly populated colorful vertical & leaning books on shelves
    const bookColors = ['#E26F7C', '#5CA5D6', '#72B98B', '#EBB94E', '#A882CF', '#E88A56', '#56B8B8'];
    const populateRow = (baseY: number, startIdx: number) => {
      let cx = -0.32;
      for (let i = 0; i < 8; i++) {
        const bw = 0.036 + ((i + startIdx) % 3) * 0.010;
        const bh = 0.18 + ((i * 3 + startIdx) % 4) * 0.024;
        const mat = tMat(new THREE.MeshStandardMaterial({ color: bookColors[(i + startIdx) % bookColors.length], roughness: 0.68 }));
        addRoundedBox(bw, bh, 0.21, cx + bw * 0.5, baseY + bh * 0.5 + 0.004, 0.025, mat, 0.004, 0.002);
        cx += bw + 0.008;
      }
      // Small leaning book cleanly separated from upright books
      const lean = addRoundedBox(0.038, 0.19, 0.20, 0.20, baseY + 0.100, 0.025, lightCreamMat, 0.004, 0.002);
      lean.rotation.z = -0.24;
    };
    populateRow(0.400, 0);
    populateRow(0.730, 3);
    // Lower shelf: woven storage bin + horizontal book stack
    addRoundedBox(0.28, 0.20, 0.24, -0.18, 0.168, 0.02, tMat(new THREE.MeshStandardMaterial({ color: '#D8B37B', roughness: 0.85 })), 0.014, 0.004);
    addBox(0.22, 0.045, 0.18, 0.18, 0.090, 0.02, tMat(new THREE.MeshStandardMaterial({ color: '#5CA5D6', roughness: 0.68 })));
    addBox(0.20, 0.042, 0.16, 0.18, 0.136, 0.02, tMat(new THREE.MeshStandardMaterial({ color: '#E26F7C', roughness: 0.68 })));
    // Top open shelf (base y = 1.050): mini decorative globe + small book row
    for (let i = 0; i < 4; i++) {
      const mat = tMat(new THREE.MeshStandardMaterial({ color: bookColors[(i + 2) % bookColors.length], roughness: 0.68 }));
      addRoundedBox(0.040, 0.18 + (i % 2) * 0.03, 0.20, -0.29 + i * 0.048, 1.154, 0.02, mat, 0.004, 0.002);
    }
    const gBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.046, 0.022, 12)), brassMat);
    gBase.position.set(0.20, 1.064, 0.02);
    const globe = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.068, 14, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#6EB8DC', roughness: 0.4 })));
    globe.position.set(0.20, 1.158, 0.02);
    const gRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.078, 0.006, 6, 18, Math.PI)), brassMat);
    gRing.position.set(0.20, 1.158, 0.02);
    gRing.rotation.z = -0.35;
    group.add(gBase, globe, gRing);
  } else if (kind === 'computer-desk') {
    const topMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.66,
      })
    );
    const deskMatPad = tMat(new THREE.MeshStandardMaterial({ color: '#3B4250', roughness: 0.90 }));
    const ledStripMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#80DCFF',
        emissive: '#6ED4FF',
        emissiveIntensity: 0.65,
        roughness: 0.25,
      })
    );
    // Chamfered desktop surface (y = 0.474..0.520 -> topY = 0.52)
    addRoundedBox(1.02, 0.046, 0.54, 0, 0.497, 0, topMat, 0.020, 0.006);
    // Soft stitched desk mat resting slightly above desktop
    const pad = addRoundedBox(0.60, 0.004, 0.30, -0.12, 0.522, 0.05, deskMatPad, 0.012, 0.001);
    pad.castShadow = false;
    // Warm subtle RGB ambient LED strip along rear overhang
    const rgbEdge = addBox(0.92, 0.010, 0.010, 0, 0.492, -0.273, ledStripMat);
    rgbEdge.castShadow = false;
    // Apron strictly below tabletop (y = 0.440..0.470)
    addBox(0.94, 0.030, 0.46, 0, 0.455, 0, darkTrimMat);
    // Modesty panel + cable tray
    addBox(0.52, 0.28, 0.022, -0.15, 0.29, -0.21, topMat);
    addBox(0.32, 0.045, 0.065, -0.12, 0.39, -0.17, darkMetalMat);
    // Left A-frame angled tapered legs with brass tips
    for (const lz of [-0.20, 0.20]) {
      const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.017, 0.442, 12)), darkTrimMat);
      leg.position.set(-0.43, 0.221, lz);
      leg.castShadow = castShadows;
      const cap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0185, 0.017, 0.028, 12)), brassMat);
      cap.position.set(-0.43, 0.014, lz);
      group.add(leg, cap);
    }
    // Cross brace connecting left legs for realism
    addBox(0.022, 0.022, 0.40, -0.43, 0.14, 0, darkTrimMat);
    // Right 3-drawer storage pedestal (x = +0.29) with shaker drawer fronts & brass bars
    addRoundedBox(0.34, 0.39, 0.44, 0.29, 0.239, 0, topMat, 0.016, 0.005);
    for (const dy of [0.118, 0.239, 0.360]) {
      addRoundedBox(0.28, 0.096, 0.016, 0.29, dy, 0.228, lightCreamMat, 0.008, 0.003);
      addRoundedBox(0.078, 0.014, 0.014, 0.29, dy, 0.244, brassMat, 0.006, 0.002);
    }
    for (const fx of [0.16, 0.42]) {
      for (const fz of [-0.18, 0.18]) {
        const foot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.018, 0.042, 10)), brassMat);
        foot.position.set(fx, 0.021, fz);
        group.add(foot);
      }
    }
  } else if (kind === 'fireplace-cozy') {
    // Architectural carved stone & fluted oak fireplace with brass grate, tool set, glowing embers & mantel candles!
    const marbleMat = tMat(new THREE.MeshStandardMaterial({ color: '#EAE3D6', roughness: 0.34, metalness: 0.04 }));
    const brickMat = tMat(new THREE.MeshStandardMaterial({ color: '#A96752', roughness: 0.88 }));
    const hearthMat = tMat(new THREE.MeshStandardMaterial({ color: '#3E424A', roughness: 0.56 }));
    // Stepped charcoal slate hearth slab (y = 0..0.078)
    addRoundedBox(1.10, 0.054, 0.48, 0, 0.027, 0.02, hearthMat, 0.012, 0.004);
    addRoundedBox(1.04, 0.026, 0.44, 0, 0.067, 0.01, marbleMat, 0.008, 0.003);
    // Cream stone surround + carved side pilasters + fluted oak trim
    addBox(0.94, 0.816, 0.056, 0, 0.488, -0.172, brickMat);
    for (const sx of [-0.36, 0.36]) {
      addRoundedBox(0.23, 0.816, 0.296, sx, 0.488, 0.004, marbleMat, 0.010, 0.004);
      // Recessed front fluting groove bars
      for (const fx of [-0.055, 0, 0.055]) {
        addBox(0.018, 0.64, 0.014, sx + fx, 0.48, 0.156, darkTrimMat);
      }
      // Carved plinth base & corbel capital
      addRoundedBox(0.26, 0.088, 0.32, sx, 0.124, 0.01, marbleMat, 0.008, 0.003);
      addRoundedBox(0.11, 0.15, 0.065, sx, 0.80, 0.176, mainMat, 0.012, 0.004);
    }
    // Arch/lintel header with decorative gold center medallion
    addRoundedBox(0.51, 0.242, 0.290, 0, 0.775, 0.004, marbleMat, 0.010, 0.004);
    addRoundedBox(0.46, 0.145, 0.022, 0, 0.790, 0.156, mainMat, 0.008, 0.003);
    const medal = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.036, 0.008, 8, 18)), brassMat);
    medal.position.set(0, 0.790, 0.172);
    group.add(medal);
    // Deep charcoal firebox cavity + brass trim surround
    addBox(0.488, 0.568, 0.022, 0, 0.368, -0.130, darkMetalMat);
    for (const cx of [-0.236, 0.236]) {
      addBox(0.018, 0.568, 0.240, cx, 0.368, 0.002, darkMetalMat);
    }
    addBox(0.452, 0.014, 0.240, 0, 0.090, 0.002, darkMetalMat);
    // Brass fireplace screen frame + subtle vertical iron grate bars
    addBox(0.50, 0.016, 0.016, 0, 0.094, 0.138, brassMat);
    addBox(0.50, 0.016, 0.016, 0, 0.648, 0.138, brassMat);
    for (let i = -3; i <= 3; i++) {
      addBox(0.006, 0.16, 0.006, i * 0.062, 0.174, 0.136, brassMat);
    }

    // Stepped oak mantel frieze & generous top shelf (topY = 1.02)
    addBox(0.98, 0.062, 0.39, 0, 0.928, -0.005, darkTrimMat);
    addRoundedBox(1.10, 0.058, 0.44, 0, 0.991, 0, mainMat, 0.016, 0.006);
    // Mantel brass candlesticks & tiny ivy accent on shelf
    for (const cx of [-0.42, 0.42]) {
      const cBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.032, 0.026, 12)), brassMat);
      cBase.position.set(cx, 1.033, 0.06);
      const cStem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.075, 8)), brassMat);
      cStem.position.set(cx, 1.080, 0.06);
      const wax = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.065, 10)), whiteMat);
      wax.position.set(cx, 1.148, 0.06);
      const fl = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.008, 8, 6)), tMat(new THREE.MeshBasicMaterial({ color: '#FFE066' })));
      fl.scale.set(0.8, 1.5, 0.8);
      fl.position.set(cx, 1.190, 0.06);
      group.add(cBase, cStem, wax, fl);
    }

    // Stacked birch/oak firewood logs & glowing ember bed
    const emberMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FF5D26',
        emissive: '#FF5D26',
        emissiveIntensity: 0.95,
        roughness: 0.6,
      })
    );
    const emberBed = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.165, 0.185, 0.022, 14)), emberMat);
    emberBed.position.set(0, 0.108, 0.00);
    const log1 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.038, 0.042, 0.34, 10)), woodMat);
    log1.rotation.z = Math.PI / 2;
    log1.rotation.y = 0.22;
    log1.position.set(0, 0.142, 0.00);
    const log2 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.034, 0.036, 0.30, 10)), darkTrimMat);
    log2.rotation.z = Math.PI / 2;
    log2.rotation.y = -0.34;
    log2.position.set(0, 0.182, 0.008);
    const log3 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.030, 0.24, 10)), woodMat);
    log3.rotation.z = Math.PI / 2;
    log3.rotation.y = 0.08;
    log3.position.set(0, 0.214, -0.020);
    group.add(emberBed, log1, log2, log3);

    // Mini brass fireplace tool stand on right front hearth
    const standBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.042, 0.046, 0.016, 12)), brassMat);
    standBase.position.set(0.47, 0.062, 0.16);
    const standRod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.28, 8)), brassMat);
    standRod.position.set(0.47, 0.20, 0.16);
    const standTop = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 8)), brassMat);
    standTop.position.set(0.47, 0.345, 0.16);
    group.add(standBase, standRod, standTop);

    // Animated multi-tongue flame group toggled by setTvOn
    const flameGroup = new THREE.Group();
    flameGroup.position.set(0, 0.194, 0.005);
    const flameOuterMat = tMat(new THREE.MeshBasicMaterial({ color: '#FF6B22', transparent: true, opacity: 0.88 }));
    const flameInnerMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFD84A', transparent: true, opacity: 0.94 }));
    const tongues: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
    for (const [fx, fh, fr, ph, mat] of [
      [-0.08, 0.19, 0.048, 0.0, flameOuterMat],
      [0.08, 0.18, 0.046, 1.9, flameOuterMat],
      [0.0, 0.26, 0.062, 0.8, flameOuterMat],
      [0.0, 0.17, 0.038, 2.7, flameInnerMat],
    ] as const) {
      const f = new THREE.Mesh(tGeo(new THREE.ConeGeometry(fr, fh, 8)), mat);
      f.position.set(fx, fh * 0.45, 0.01);
      flameGroup.add(f);
      tongues.push({ mesh: f, baseY: fh * 0.45, phase: ph });
    }
    group.add(flameGroup);

    let fireLit = true;
    setTvOn = (on: boolean) => {
      fireLit = on;
      flameGroup.visible = on;
      emberMat.emissiveIntensity = on ? 0.95 : 0.08;
    };
    tickInteractive = (elapsed: number) => {
      if (!fireLit) return;
      for (const t of tongues) {
        const sy = 0.86 + Math.sin(elapsed * 9.5 + t.phase) * 0.22;
        const sx = 0.92 + Math.cos(elapsed * 7.5 + t.phase) * 0.10;
        t.mesh.scale.set(sx, sy, sx);
        t.mesh.position.y = t.baseY * sy;
      }
      emberMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 6.0) * 0.22;
    };
  } else if (kind === 'upright-piano') {
    // Classic glossy upright piano with strict non-overlapping parts (topY = 0.94)
    addBox(0.98, 0.048, 0.42, 0, 0.024, 0, darkTrimMat); // plinth (0..0.048)
    addBox(0.96, 0.840, 0.276, 0, 0.470, -0.070, mainMat); // upright body (y=0.050..0.890, z=-0.208..+0.068)
    addRoundedBox(1.02, 0.046, 0.34, 0, 0.917, -0.05, mainMat, 0.014, 0.005); // top lid (0.894..0.940)
    // Decorative recessed front panel + sheet music desk strictly in front of z=+0.068
    addBox(0.84, 0.24, 0.014, 0, 0.72, 0.078, darkTrimMat);
    addBox(0.34, 0.15, 0.012, 0, 0.71, 0.094, whiteMat);
    for (let i = 0; i < 4; i++) {
      addBox(0.12, 0.006, 0.006, -0.08, 0.75 - i * 0.022, 0.106, darkMetalMat);
      addBox(0.12, 0.006, 0.006, 0.08, 0.75 - i * 0.022, 0.106, darkMetalMat);
    }
    // Keybed strictly IN FRONT of body (z = 0.072..0.224) & front console legs (y = 0.050..0.462)
    addBox(0.96, 0.056, 0.152, 0, 0.492, 0.148, mainMat);
    for (const lx of [-0.43, 0.43]) {
      const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.020, 0.412, 10)), mainMat);
      leg.position.set(lx, 0.256, 0.17);
      leg.castShadow = castShadows;
      group.add(leg);
    }
    // 14 crisp white keys strictly above keybed (y = 0.520) + 10 ebony black keys
    const keyW = 0.056;
    const blackPattern = [1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1];
    for (let i = 0; i < 14; i++) {
      const kx = -0.39 + i * 0.060;
      addBox(keyW, 0.020, 0.140, kx, 0.532, 0.152, whiteMat);
      if (i < 13 && blackPattern[i]) {
        addBox(0.030, 0.020, 0.084, kx + 0.030, 0.553, 0.124, darkMetalMat);
      }
    }
    // 2 brass foot pedals cleanly seated on plinth top (y = 0.048)
    for (const px of [-0.055, 0.055]) {
      addBox(0.032, 0.014, 0.072, px, 0.057, 0.14, brassMat);
    }
  } else if (kind === 'dresser-mirror') {
    const bodyMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCabinetPanelTexture(color, maxAnisotropy)),
        roughness: 0.68,
      })
    );
    // 4 turned feet (y = 0..0.058)
    for (const fx of [-0.39, 0.39]) {
      for (const fz of [-0.16, 0.16]) {
        const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.018, 0.058, 10)), woodMat);
        leg.position.set(fx, 0.029, fz);
        group.add(leg);
      }
    }
    // Main chest (y = 0.060..0.456, z = -0.200..+0.200) + tabletop (y = 0.460..0.500 -> topY = 0.50)
    addRoundedBox(0.88, 0.396, 0.40, 0, 0.258, 0, bodyMat, 0.020, 0.006);
    addRoundedBox(0.92, 0.040, 0.44, 0, 0.480, 0, woodMat, 0.016, 0.005);
    // 4 drawer fronts strictly in front of chest z=+0.200 (z = 0.203..0.217)
    for (const dx of [-0.21, 0.21]) {
      for (const dy of [0.165, 0.345]) {
        addBox(0.36, 0.14, 0.014, dx, dy, 0.210, lightCreamMat);
        const knob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 8)), brassMat);
        knob.position.set(dx, dy, 0.226);
        group.add(knob);
      }
    }
    // Arched vanity mirror frame + glass strictly clear in front (z = -0.158..-0.122 vs -0.119..-0.103)
    const mirrorGlassMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createMirrorGlassTexture(maxAnisotropy)),
        roughness: 0.18,
        metalness: 0.24,
      })
    );
    for (const px of [-0.30, 0.30]) {
      addBox(0.044, 0.56, 0.044, px, 0.782, -0.14, woodMat);
    }
    const mirrorBack = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.034, 22)), mainMat);
    mirrorBack.rotation.x = Math.PI / 2;
    mirrorBack.scale.set(1.0, 1.38, 1.0);
    mirrorBack.position.set(0, 0.90, -0.14);
    const mirrorGlass = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.20, 0.20, 0.016, 22)), mirrorGlassMat);
    mirrorGlass.rotation.x = Math.PI / 2;
    mirrorGlass.scale.set(1.0, 1.38, 1.0);
    mirrorGlass.position.set(0, 0.90, -0.112);
    // Rich vanity skincare & makeup tabletop: marble tray, perfume bottle, serum dropper, compact, lipstick & brush cup!
    addRoundedBox(0.32, 0.012, 0.16, 0.26, 0.506, -0.02, whiteMat, 0.006, 0.002);
    // Pink crystal perfume bottle + gold atomizer cap
    const perf = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.044, 0.064, 0.030)), tMat(new THREE.MeshStandardMaterial({ color: '#F69EB8', roughness: 0.16, metalness: 0.10 })));
    perf.position.set(0.35, 0.544, -0.045);
    const perfNeck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.012, 0.014, 10)), brassMat);
    perfNeck.position.set(0.35, 0.583, -0.045);
    const cap = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 10, 8)), brassMat);
    cap.position.set(0.35, 0.600, -0.045);
    // Amber glass skincare serum dropper bottle
    const serum = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.019, 0.072, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#C67B3A', roughness: 0.18, metalness: 0.08 })));
    serum.position.set(0.28, 0.548, -0.048);
    const serumDrop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.026, 10)), brassMat);
    serumDrop.position.set(0.28, 0.596, -0.048);
    // Rose toner bottle + open blush powder compact + lipstick tube
    const toner = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.020, 0.020, 0.088, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#DCEEF6', roughness: 0.22 })));
    toner.position.set(0.19, 0.556, -0.042);
    const tonerCap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12)), brassMat);
    tonerCap.position.set(0.19, 0.610, -0.042);
    const compact = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 14)), tMat(new THREE.MeshStandardMaterial({ color: '#F0D0A8', roughness: 0.30, metalness: 0.45 })));
    compact.position.set(0.19, 0.519, 0.032);
    const lipstickBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.032, 10)), darkMetalMat);
    lipstickBase.position.set(0.27, 0.528, 0.032);
    const lipstickTip = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.008, 0.018, 10)), tMat(new THREE.MeshStandardMaterial({ color: '#DC3B5E', roughness: 0.32 })));
    lipstickTip.position.set(0.27, 0.552, 0.032);
    // Ceramic makeup brush cup on left side with 3 angled soft brushes
    const bCup = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.024, 0.068, 14)), tMat(new THREE.MeshStandardMaterial({ color: '#F5E8DC', roughness: 0.42 })));
    bCup.position.set(-0.32, 0.534, -0.03);
    for (const [ox, rz, col] of [[-0.01, 0.18, '#F2B8C8'], [0, 0.0, '#E89EB4'], [0.01, -0.18, '#D689A0']] as const) {
      const br = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.003, 0.004, 0.095, 6)), woodMat);
      br.position.set(-0.32 + ox, 0.568, -0.03);
      br.rotation.z = rz;
      const tip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.010, 8, 6)), tMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.90 })));
      tip.scale.set(0.85, 1.35, 0.85);
      tip.position.set(-0.32 + ox * 2.2, 0.618, -0.03);
      group.add(br, tip);
    }
    group.add(mirrorBack, mirrorGlass, perf, perfNeck, cap, serum, serumDrop, toner, tonerCap, compact, lipstickBase, lipstickTip, bCup);
  } else if (kind === 'coffee-bar') {
    // Cozy boutique home café bar with fluted cabinet, espresso machine, portafilter, syrup bottles, mugs & bean canister!
    const panelMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCabinetPanelTexture(color, maxAnisotropy)),
        roughness: 0.58,
      })
    );
    const steelMat = tMat(new THREE.MeshStandardMaterial({ color: '#D4DCE6', roughness: 0.22, metalness: 0.82 }));
    const marbleMat = tMat(new THREE.MeshStandardMaterial({ color: '#F4F0E8', roughness: 0.28, metalness: 0.04 }));
    addBox(0.80, 0.046, 0.42, 0, 0.023, 0, darkTrimMat);
    addRoundedBox(0.82, 0.486, 0.44, 0, 0.291, 0, panelMat, 0.012, 0.004);
    // Fluted wood vertical slats accenting right cabinet door
    addRoundedBox(0.35, 0.40, 0.016, 0.195, 0.30, 0.224, panelMat, 0.008, 0.002);
    for (let s = -3; s <= 3; s++) {
      addBox(0.018, 0.36, 0.012, 0.195 + s * 0.044, 0.30, 0.236, woodMat);
    }
    const doorPull = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.095, 8)), brassMat);
    doorPull.position.set(0.06, 0.32, 0.246);
    group.add(doorPull);
    // Left open cubby with bean jar & stacked ceramic mugs
    addBox(0.34, 0.22, 0.012, -0.195, 0.40, 0.222, darkTrimMat);
    addBox(0.34, 0.020, 0.064, -0.195, 0.288, 0.254, woodMat);
    const beanJar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.096, 14)), tMat(new THREE.MeshStandardMaterial({ color: '#6F4226', roughness: 0.44 })));
    beanJar.position.set(-0.27, 0.348, 0.254);
    const beanLid = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.016, 14)), woodMat);
    beanLid.position.set(-0.27, 0.402, 0.254);
    const mug1 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.024, 0.056, 12)), lightCreamMat);
    mug1.position.set(-0.14, 0.328, 0.254);
    const mug2 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.025, 0.023, 0.052, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#86BFA0', roughness: 0.38 })));
    mug2.position.set(-0.14, 0.380, 0.254);
    group.add(beanJar, beanLid, mug1, mug2);

    // Marble/wood butcher counter top (topY = 0.58)
    addRoundedBox(0.86, 0.044, 0.48, 0, 0.558, 0, marbleMat, 0.014, 0.004);

    // Built-in boutique espresso machine on left side of counter
    addRoundedBox(0.22, 0.21, 0.19, -0.22, 0.686, -0.06, darkMetalMat, 0.016, 0.005);
    addRoundedBox(0.20, 0.038, 0.17, -0.22, 0.808, -0.06, steelMat, 0.008, 0.002);
    addBox(0.22, 0.018, 0.09, -0.22, 0.590, 0.06, steelMat);
    const gauge = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.020, 0.020, 0.012, 14)), whiteMat);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(-0.22, 0.745, 0.040);
    const grpHead = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.022, 0.026, 12)), steelMat);
    grpHead.position.set(-0.22, 0.685, 0.046);
    const portaHandle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.095, 8)), woodMat);
    portaHandle.rotation.x = Math.PI / 2;
    portaHandle.position.set(-0.22, 0.678, 0.098);
    // Cute latte cup waiting on drip tray
    const cup = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.019, 0.046, 12)), whiteMat);
    cup.position.set(-0.22, 0.622, 0.062);
    group.add(gauge, grpHead, portaHandle, cup);

    // Glass syrup pump bottles & wooden mug stand on right side of counter
    for (const [bx, col] of [[0.06, '#C98A42'], [0.13, '#A65B38']] as const) {
      const syr = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.020, 0.022, 0.115, 12)), tMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.20, metalness: 0.06 })));
      syr.position.set(bx, 0.638, -0.10);
      const pm = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.032, 8)), brassMat);
      pm.position.set(bx, 0.710, -0.10);
      group.add(syr, pm);
    }
    // Coffee canister + mini potted green herb + brass towel rail on left flank
    const canister = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.11, 14)), tMat(new THREE.MeshStandardMaterial({ color: '#FAF2E4', roughness: 0.36 })));
    canister.position.set(0.27, 0.636, -0.06);
    const cLid = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 14)), woodMat);
    cLid.position.set(0.27, 0.698, -0.06);
    group.add(canister, cLid);

    // Side brass towel bar & hanging linen cloth
    addBox(0.036, 0.018, 0.26, -0.442, 0.44, 0, brassMat);
    addBox(0.016, 0.19, 0.18, -0.456, 0.332, 0, lightCreamMat);
  } else if (kind === 'bathroom-shelf-tower') {
    const frameMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.68,
      })
    );
    const goldMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#D8B36A', roughness: 0.28, metalness: 0.72 })
    );
    // 4 tapered corner posts with brass foot caps
    for (const px of [-0.21, 0.21]) {
      for (const pz of [-0.15, 0.15]) {
        const post = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.019, 0.017, 1.186, 10)), frameMat);
        post.position.set(px, 0.593, pz);
        post.castShadow = castShadows;
        const cap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.017, 0.032, 10)), goldMat);
        cap.position.set(px, 0.016, pz);
        group.add(post, cap);
      }
    }
    // Decorative side X-braces
    for (const sx of [-0.21, 0.21]) {
      addBox(0.014, 0.016, 0.28, sx, 0.49, 0, frameMat);
      addBox(0.014, 0.016, 0.28, sx, 0.85, 0, frameMat);
    }
    // 3 slatted spa shelves
    for (const sy of [0.12, 0.49, 0.85]) {
      for (const sz of [-0.09, -0.03, 0.03, 0.09]) {
        addRoundedBox(0.39, 0.022, 0.048, 0, sy, sz, frameMat, 0.006, 0.002);
      }
    }
    // Chamfered top cap (topY = 1.22) + subtle rail trim
    addRoundedBox(0.49, 0.032, 0.37, 0, 1.204, 0, frameMat, 0.014, 0.005);
    addBox(0.42, 0.012, 0.012, 0, 1.224, -0.15, goldMat);
    // Bottom woven wicker basket drawer with brass label pull
    const wickerMat = tMat(new THREE.MeshStandardMaterial({ color: '#C9965B', roughness: 0.88 }));
    addRoundedBox(0.35, 0.22, 0.23, 0, 0.242, 0, wickerMat, 0.020, 0.006);
    for (const wy of [0.19, 0.24, 0.29]) {
      addBox(0.356, 0.008, 0.012, 0, wy, 0.118, tMat(new THREE.MeshStandardMaterial({ color: '#A57642', roughness: 0.9 })));
    }
    addRoundedBox(0.088, 0.022, 0.014, 0, 0.25, 0.126, goldMat, 0.006, 0.002);
    // Middle shelf: folded spa towels with ribbon bands
    addRoundedBox(0.28, 0.056, 0.20, -0.02, 0.530, 0, tMat(new THREE.MeshStandardMaterial({ color: '#86C2D4', roughness: 0.86 })), 0.014, 0.005);
    addRoundedBox(0.25, 0.048, 0.18, -0.02, 0.584, 0, whiteMat, 0.014, 0.005);
    addBox(0.254, 0.012, 0.022, -0.02, 0.584, 0.086, goldMat);
    // Mini potted trailing plant on middle shelf right corner
    const mp = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.028, 0.068, 10)), whiteMat);
    mp.position.set(0.145, 0.536, 0.04);
    const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#5DA66D', roughness: 0.78 }));
    for (const [lx, ly, lz] of [[0.145, 0.59, 0.04], [0.165, 0.575, 0.075], [0.125, 0.58, 0.065]]) {
      const lf = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.026, 8, 6)), leafMat);
      lf.position.set(lx, ly, lz);
      group.add(lf);
    }
    group.add(mp);
    // Upper shelf: rolled pink/cream towels + frosted amber & mint pump bottles
    for (const [rx, col] of [[-0.125, '#EFA1B6'], [-0.045, '#F5EFE4']] as const) {
      const roll = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.21, 12)),
        tMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }))
      );
      roll.rotation.x = Math.PI / 2;
      roll.position.set(rx, 0.896, 0.01);
      group.add(roll);
    }
    for (const [bx, bh, bcol] of [[0.055, 0.13, '#C78A52'], [0.13, 0.10, '#88C89E']] as const) {
      const bot = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.025, 0.028, bh, 10)),
        tMat(new THREE.MeshStandardMaterial({ color: bcol, roughness: 0.28 }))
      );
      bot.position.set(bx, 0.862 + bh * 0.5, 0.02);
      const pump = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.026, 8)), goldMat);
      pump.position.set(bx, 0.862 + bh + 0.013, 0.02);
      group.add(bot, pump);
    }
  } else if (
    kind === 'wall-curtain' ||
    kind === 'wall-curtain-blue' ||
    kind === 'wall-curtain-sheer' ||
    kind === 'wall-curtain-valance'
  ) {
    // CRITICAL Z-CLEARANCE: all curtain parts sit at z >= 0.128 so they NEVER sink into window sills (z=0.115)!
    const rodZ = 0.146;
    const isSheer = kind === 'wall-curtain-sheer';
    const isValance = kind === 'wall-curtain-valance';
    const rodMat = kind === 'wall-curtain-blue' ? brassMat : kind === 'wall-curtain-sheer' ? metalMat : brassMat;
    for (const bx of [-0.48, 0.48]) {
      const wallPlate = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.020, 0.020, 0.018, 10)), rodMat);
      wallPlate.rotation.x = Math.PI / 2;
      wallPlate.position.set(bx, 1.04, 0.018);
      // Long bracket arm clearing the window sill cleanly
      const arm = addBox(0.022, 0.022, 0.135, bx, 1.04, 0.080, rodMat);
      arm.castShadow = false;
      const finial = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.028, 10, 8)), rodMat);
      finial.position.set(bx + (bx > 0 ? 0.075 : -0.075), 1.04, rodZ);
      group.add(wallPlate, finial);
    }
    const rod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.014, 1.12, 14)), rodMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 1.04, rodZ);
    group.add(rod);

    const curtainMat = tMat(
      new THREE.MeshStandardMaterial({
        color,
        roughness: isSheer ? 0.65 : 0.84,
        transparent: isSheer,
        opacity: isSheer ? 0.78 : 1.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const panelH = isSheer ? 1.14 : 1.02;
    const panelY = isSheer ? 0.47 : 0.53;
    for (const side of [-1, 1]) {
      const cx = side * 0.40;
      for (const f of [-0.072, -0.024, 0.024, 0.072]) {
        const pleat = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.032, 0.038, panelH, 10)),
          curtainMat
        );
        pleat.position.set(cx + f, panelY, rodZ - 0.004 + (Math.abs(f) < 0.04 ? 0.012 : 0));
        pleat.castShadow = !isSheer && castShadows;
        group.add(pleat);
      }
      // Subtle tie-back ribbon wrapping cleanly around pleats
      addRoundedBox(
        0.24,
        0.044,
        0.105,
        cx,
        isSheer ? 0.36 : 0.42,
        rodZ + 0.004,
        kind === 'wall-curtain-blue' ? brassMat : lightCreamMat,
        0.012,
        0.004
      );
    }
    if (isValance) {
      // Charming scalloped valance across the top rod
      for (let i = -3; i <= 3; i++) {
        const scallop = new THREE.Mesh(
          tGeo(new THREE.SphereGeometry(0.095, 10, 8)),
          curtainMat
        );
        scallop.scale.set(1.0, 1.15, 0.42);
        scallop.position.set(i * 0.135, 0.94, rodZ + 0.012);
        group.add(scallop);
      }
      addBox(0.96, 0.11, 0.045, 0, 1.00, rodZ + 0.012, curtainMat);
    }
  } else if (kind === 'wall-plant-hanging') {
    // Handcrafted wall hanging planter: chamfered oak plaque + wrought-iron scroll hook +
    // 3 macrame cords + sculpted glazed pot + airy botanical crown + organic arching vine stems
    const zCtr = 0.178;
    addRoundedBox(0.118, 0.214, 0.022, 0, 0.30, 0.017, woodMat, 0.018, 0.005);
    for (const ry of [0.382, 0.218]) {
      const rivet = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.006, 8)), brassMat);
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(0, ry, 0.030);
      group.add(rivet);
    }

    // Iron mounting collar + curved swan-neck bracket + S-scroll underside brace + brass hook ring
    addRoundedBox(0.044, 0.070, 0.012, 0, 0.326, 0.036, darkMetalMat, 0.008, 0.003);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.340, 0.040),
      new THREE.Vector3(0, 0.398, 0.076),
      new THREE.Vector3(0, 0.422, 0.132),
      new THREE.Vector3(0, 0.412, 0.172),
      new THREE.Vector3(0, 0.392, zCtr),
    ]);
    const armMesh = new THREE.Mesh(tGeo(new THREE.TubeGeometry(armCurve, 18, 0.0085, 8, false)), darkMetalMat);
    armMesh.castShadow = castShadows;
    const braceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.296, 0.040),
      new THREE.Vector3(0, 0.324, 0.072),
      new THREE.Vector3(0, 0.372, 0.104),
      new THREE.Vector3(0, 0.410, 0.128),
    ]);
    const braceMesh = new THREE.Mesh(tGeo(new THREE.TubeGeometry(braceCurve, 14, 0.006, 6, false)), darkMetalMat);
    const hookRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.012, 0.0035, 6, 12)), brassMat);
    hookRing.rotation.y = Math.PI / 2;
    hookRing.position.set(0, 0.388, zCtr);
    group.add(armMesh, braceMesh, hookRing);

    // 3 Macrame hanging cords converging cleanly to top knot under hook ring
    const ropeMat = tMat(new THREE.MeshStandardMaterial({ color: '#E9DEC8', roughness: 0.88 }));
    const topKnot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 6)), ropeMat);
    topKnot.position.set(0, 0.374, zCtr);
    group.add(topKnot);

    const hookPos = new THREE.Vector3(0, 0.372, zCtr);
    const upAxis = new THREE.Vector3(0, 1, 0);
    for (const ang of [Math.PI / 2, Math.PI / 2 + (Math.PI * 2) / 3, Math.PI / 2 - (Math.PI * 2) / 3]) {
      const rx = Math.cos(ang) * 0.086;
      const rz = zCtr + Math.sin(ang) * 0.086;
      const rimPos = new THREE.Vector3(rx, 0.266, rz);
      const delta = rimPos.clone().sub(hookPos);
      const cordMesh = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.0032, 0.0032, delta.length(), 6)),
        ropeMat
      );
      cordMesh.position.copy(hookPos).addScaledVector(delta, 0.5);
      cordMesh.quaternion.setFromUnitVectors(upAxis, delta.clone().normalize());
      const eyelet = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.007, 6, 6)), brassMat);
      eyelet.position.copy(rimPos);
      group.add(cordMesh, eyelet);
    }

    // Sculpted ceramic pot (LatheGeometry) + glazed cream band + recessed dark soil
    const potProfile: THREE.Vector2[] = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.050, 0),
      new THREE.Vector2(0.058, 0.014),
      new THREE.Vector2(0.076, 0.056),
      new THREE.Vector2(0.084, 0.098),
      new THREE.Vector2(0.091, 0.105),
      new THREE.Vector2(0.091, 0.118),
      new THREE.Vector2(0.077, 0.118),
      new THREE.Vector2(0.073, 0.096),
      new THREE.Vector2(0, 0.096),
    ];
    const potMesh = new THREE.Mesh(tGeo(new THREE.LatheGeometry(potProfile, 18)), mainMat);
    potMesh.position.set(0, 0.150, zCtr);
    potMesh.castShadow = castShadows;
    potMesh.receiveShadow = castShadows;
    const potGlazeBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.081, 0.0052, 6, 18)), lightCreamMat);
    potGlazeBand.rotation.x = Math.PI / 2;
    potGlazeBand.position.set(0, 0.228, zCtr);
    const soilMat = tMat(new THREE.MeshStandardMaterial({ color: '#5A3E2C', roughness: 0.94 }));
    const soil = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.070, 0.070, 0.010, 14)), soilMat);
    soil.position.set(0, 0.249, zCtr);
    group.add(potMesh, potGlazeBand, soil);

    // Reusable sculpted botanical heart/leaf geometry (1 shared geo for low poly footprint)
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(0.016, 0.006, 0.018, 0.024, 0, 0.038);
    leafShape.bezierCurveTo(-0.018, 0.024, -0.016, 0.006, 0, 0);
    const leafGeo = tGeo(
      new THREE.ExtrudeGeometry(leafShape, {
        depth: 0.003,
        bevelEnabled: false,
        curveSegments: 4,
      })
    );
    const leafDeepMat = tMat(new THREE.MeshStandardMaterial({ color: '#45964A', roughness: 0.65 }));
    const leafMidMat = tMat(new THREE.MeshStandardMaterial({ color: '#61B85C', roughness: 0.62 }));
    const leafBrightMat = tMat(new THREE.MeshStandardMaterial({ color: '#8BD472', roughness: 0.58 }));
    const leafMats = [leafDeepMat, leafMidMat, leafBrightMat];

    // Lush airy 2-tier leafy crown + 2 tiny pastel blossoms
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.22;
      const leaf = new THREE.Mesh(leafGeo, leafMats[i % 3]);
      leaf.position.set(Math.cos(a) * 0.044, 0.256, zCtr + Math.sin(a) * 0.044);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
      leaf.rotation.x = 0.85 + (i % 2) * 0.25;
      leaf.scale.setScalar(1.02 + (i % 3) * 0.1);
      group.add(leaf);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      const leaf = new THREE.Mesh(leafGeo, leafMats[(i + 1) % 3]);
      leaf.position.set(Math.cos(a) * 0.020, 0.260, zCtr + Math.sin(a) * 0.020);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
      leaf.rotation.x = 0.34 + (i % 2) * 0.16;
      leaf.scale.setScalar(0.92);
      group.add(leaf);
    }

    const blossomMat = tMat(new THREE.MeshStandardMaterial({ color: '#FADAE4', roughness: 0.55 }));
    const pollenMat = tMat(new THREE.MeshStandardMaterial({ color: '#F6CB52', roughness: 0.50 }));
    for (const [bx, by, bz] of [[-0.034, 0.278, zCtr + 0.046], [0.036, 0.285, zCtr + 0.032]]) {
      const fl = new THREE.Group();
      fl.position.set(bx, by, bz);
      fl.rotation.x = 0.45;
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.007, 6, 5)), blossomMat);
        pet.scale.set(1, 0.45, 1);
        pet.position.set(Math.cos(pa) * 0.007, 0, Math.sin(pa) * 0.007);
        fl.add(pet);
      }
      const center = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0055, 6, 5)), pollenMat);
      fl.add(center);
      group.add(fl);
    }

    // 9 delicate thin cascading TubeGeometry vine stems loaded with lush heart-shaped leaves
    const stemMat = tMat(new THREE.MeshStandardMaterial({ color: '#4E8F46', roughness: 0.68 }));
    const vineDefs: Array<{ ang: number; drop: number; sway: number; spread: number; leaves: number }> = [
      { ang: Math.PI * 0.50, drop: -0.045, sway: 0.022, spread: 0.104, leaves: 10 },
      { ang: Math.PI * 0.34, drop: 0.008, sway: -0.026, spread: 0.108, leaves: 9 },
      { ang: Math.PI * 0.66, drop: -0.004, sway: 0.025, spread: 0.108, leaves: 9 },
      { ang: Math.PI * 0.18, drop: 0.036, sway: -0.018, spread: 0.112, leaves: 8 },
      { ang: Math.PI * 0.82, drop: 0.028, sway: 0.018, spread: 0.112, leaves: 8 },
      { ang: Math.PI * 0.02, drop: 0.072, sway: -0.014, spread: 0.106, leaves: 6 },
      { ang: Math.PI * 0.98, drop: 0.068, sway: 0.014, spread: 0.106, leaves: 6 },
      { ang: Math.PI * 0.42, drop: 0.095, sway: 0.016, spread: 0.094, leaves: 6 },
      { ang: Math.PI * 0.58, drop: 0.082, sway: -0.018, spread: 0.096, leaves: 6 },
    ];
    vineDefs.forEach((v, vIdx) => {
      const dx = Math.cos(v.ang);
      const dz = Math.sin(v.ang);
      const tx = -dz;
      const tz = dx;
      const midY1 = 0.256 + (v.drop - 0.256) * 0.35;
      const midY2 = 0.256 + (v.drop - 0.256) * 0.70;
      const vineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx * 0.042, 0.254, zCtr + dz * 0.042),
        new THREE.Vector3(dx * (v.spread - 0.010), 0.268, zCtr + dz * (v.spread - 0.010)),
        new THREE.Vector3(dx * v.spread + tx * v.sway, midY1, zCtr + dz * v.spread + tz * v.sway),
        new THREE.Vector3(dx * (v.spread - 0.008) - tx * v.sway * 0.78, midY2, zCtr + dz * (v.spread - 0.008) - tz * v.sway * 0.78),
        new THREE.Vector3(dx * (v.spread - 0.004) + tx * v.sway * 0.45, v.drop, zCtr + dz * (v.spread - 0.004) + tz * v.sway * 0.45),
      ]);
      const stemRad = 0.0014 + (vIdx % 2) * 0.0003;
      const vineStem = new THREE.Mesh(
        tGeo(new THREE.TubeGeometry(vineCurve, 18, stemRad, 5, false)),
        stemMat
      );
      group.add(vineStem);

      for (let li = 0; li < v.leaves; li++) {
        const t = 0.16 + (li / Math.max(1, v.leaves - 1)) * 0.82;
        const pt = vineCurve.getPointAt(t);
        const side = (li + vIdx) % 2 === 0 ? 1 : -1;
        const leaf = new THREE.Mesh(leafGeo, leafMats[(vIdx + li) % 3]);
        leaf.position.set(
          pt.x + tx * side * 0.006,
          pt.y,
          pt.z + tz * side * 0.006
        );
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = Math.atan2(dx, dz) + side * (0.58 + (li % 3) * 0.12);
        leaf.rotation.x = 1.72 + (li % 2) * 0.28 + t * 0.22;
        leaf.rotation.z = side * 0.18;
        leaf.scale.setScalar(0.66 - t * 0.22 + (li % 3) * 0.06);
        group.add(leaf);
      }
    });
  } else if (kind === 'wall-neon-heart') {
    // Dark rounded backing + glowing pastel neon heart tube (gentle warm pulse)
    addRoundedBox(0.36, 0.34, 0.022, 0, 0.18, 0.018, darkMetalMat, 0.040, 0.006);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 32; i++) {
      const t = (i / 32) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push(new THREE.Vector3(hx * 0.0082, 0.192 + hy * 0.0082, 0.046));
    }
    const heartCurve = new THREE.CatmullRomCurve3(pts, true);
    const neonMat = tMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.05,
        roughness: 0.2,
      })
    );
    const neonTube = new THREE.Mesh(tGeo(new THREE.TubeGeometry(heartCurve, 44, 0.013, 8, true)), neonMat);
    group.add(neonTube);
    let neonLit = true;
    setLampLit = (lit: boolean) => {
      neonLit = lit;
      neonMat.emissiveIntensity = lit ? 0.95 : 0.02;
    };
    tickInteractive = (elapsed: number) => {
      if (neonLit) {
        neonMat.emissiveIntensity = 0.92 + Math.sin(elapsed * 2.8) * 0.22;
      }
    };
  } else if (kind === 'neon-rope-sag') {
    // Thin white draped wire with larger glowing round globe bulbs (dây đèn bi tròn võng nhẹ!)
    const whiteWireMat = tMat(new THREE.MeshStandardMaterial({ color: '#F4F6FA', roughness: 0.45 }));
    const socketMat = tMat(new THREE.MeshStandardMaterial({ color: '#ECEFF5', roughness: 0.36 }));
    const bulbMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFDF6',
        emissive: color,
        emissiveIntensity: 1.45,
        roughness: 0.12,
        metalness: 0.04,
      })
    );
    const haloMat = tMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      })
    );
    const endX = 0.70;
    const mountY = 0.275;
    for (const sx of [-endX, endX]) {
      const clipPlate = addRoundedBox(0.026, 0.026, 0.014, sx, mountY, 0.010, whiteWireMat, 0.008, 0.002);
      clipPlate.castShadow = false;
      const hook = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.036, 10)), socketMat);
      hook.rotation.x = Math.PI / 2;
      hook.position.set(sx, mountY, 0.026);
      group.add(hook);
    }
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const u = (i / 28) * 2 - 1;
      const sag = 0.125 * (1 - u * u);
      pts.push(new THREE.Vector3(u * endX, mountY - sag, 0.042));
    }
    const wireCurve = new THREE.CatmullRomCurve3(pts);
    const wireTube = new THREE.Mesh(tGeo(new THREE.TubeGeometry(wireCurve, 40, 0.0038, 8, false)), whiteWireMat);
    group.add(wireTube);

    const bulbGeo = tGeo(new THREE.SphereGeometry(0.0245, 14, 12));
    const haloGeo = tGeo(new THREE.SphereGeometry(0.044, 12, 10));
    const socketGeo = tGeo(new THREE.CylinderGeometry(0.0095, 0.0082, 0.020, 10));
    const haloMeshes: THREE.Mesh[] = [];
    const bulbMats: THREE.MeshStandardMaterial[] = [];
    const bulbCount = 11;
    for (let i = 0; i < bulbCount; i++) {
      const t = (i + 0.5) / bulbCount;
      const p = wireCurve.getPoint(t);
      const sock = new THREE.Mesh(socketGeo, socketMat);
      sock.position.set(p.x, p.y - 0.010, p.z);
      const bMat = bulbMat.clone();
      tMat(bMat);
      bulbMats.push(bMat);
      const bulb = new THREE.Mesh(bulbGeo, bMat);
      bulb.position.set(p.x, p.y - 0.036, p.z);
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.copy(bulb.position);
      haloMeshes.push(halo);
      group.add(sock, bulb, halo);
    }
    let neonLit = true;
    setLampLit = (lit: boolean) => {
      neonLit = lit;
      bulbMats.forEach((m) => {
        m.emissiveIntensity = lit ? 1.45 : 0.02;
        m.color.set(lit ? '#FFFDF6' : '#DCE0E8');
      });
      haloMeshes.forEach((h) => {
        h.visible = lit;
      });
    };
    tickInteractive = (elapsed: number) => {
      if (!neonLit) return;
      for (let i = 0; i < bulbMats.length; i++) {
        bulbMats[i].emissiveIntensity = 1.28 + Math.sin(elapsed * 2.2 + i * 0.55) * 0.24;
      }
      haloMat.opacity = 0.22 + Math.sin(elapsed * 2.2) * 0.04;
    };
  } else if (kind === 'neon-rope-straight') {
    // Thin white straight wire with larger glowing round globe bulbs (dây đèn bi tròn thẳng!)
    const whiteWireMat = tMat(new THREE.MeshStandardMaterial({ color: '#F4F6FA', roughness: 0.45 }));
    const socketMat = tMat(new THREE.MeshStandardMaterial({ color: '#ECEFF5', roughness: 0.36 }));
    const bulbBaseMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFDF6',
        emissive: color,
        emissiveIntensity: 1.45,
        roughness: 0.12,
        metalness: 0.04,
      })
    );
    const haloMat = tMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      })
    );
    const barY = 0.115;
    const endX = 0.69;
    for (const sx of [-endX, endX]) {
      const clipPlate = addRoundedBox(0.026, 0.026, 0.014, sx, barY, 0.010, whiteWireMat, 0.008, 0.002);
      clipPlate.castShadow = false;
      const hook = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.036, 10)), socketMat);
      hook.rotation.x = Math.PI / 2;
      hook.position.set(sx, barY, 0.026);
      group.add(hook);
    }
    const wire = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0038, 0.0038, endX * 2, 8)), whiteWireMat);
    wire.rotation.z = Math.PI / 2;
    wire.position.set(0, barY, 0.042);
    group.add(wire);

    const bulbGeo = tGeo(new THREE.SphereGeometry(0.0245, 14, 12));
    const haloGeo = tGeo(new THREE.SphereGeometry(0.044, 12, 10));
    const socketGeo = tGeo(new THREE.CylinderGeometry(0.0095, 0.0082, 0.020, 10));
    const haloMeshes: THREE.Mesh[] = [];
    const bulbMats: THREE.MeshStandardMaterial[] = [];
    const bulbCount = 11;
    for (let i = 0; i < bulbCount; i++) {
      const x = -endX + ((i + 0.5) / bulbCount) * (endX * 2);
      const sock = new THREE.Mesh(socketGeo, socketMat);
      sock.position.set(x, barY - 0.010, 0.042);
      const bMat = bulbBaseMat.clone();
      tMat(bMat);
      bulbMats.push(bMat);
      const bulb = new THREE.Mesh(bulbGeo, bMat);
      bulb.position.set(x, barY - 0.036, 0.042);
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.copy(bulb.position);
      haloMeshes.push(halo);
      group.add(sock, bulb, halo);
    }
    let neonLit = true;
    setLampLit = (lit: boolean) => {
      neonLit = lit;
      bulbMats.forEach((m) => {
        m.emissiveIntensity = lit ? 1.45 : 0.02;
        m.color.set(lit ? '#FFFDF6' : '#DCE0E8');
      });
      haloMeshes.forEach((h) => {
        h.visible = lit;
      });
    };
    tickInteractive = (elapsed: number) => {
      if (!neonLit) return;
      for (let i = 0; i < bulbMats.length; i++) {
        bulbMats[i].emissiveIntensity = 1.28 + Math.sin(elapsed * 2.0 + i * 0.6) * 0.24;
      }
      haloMat.opacity = 0.22 + Math.sin(elapsed * 2.0) * 0.04;
    };
  } else if (kind === 'xmas-snowflake-lights') {
    // Curtain Fairy String Lights with sculpted 3D glowing snowflake pendants (dây đèn treo hoa tuyết!)
    const whiteWireMat = tMat(new THREE.MeshStandardMaterial({ color: '#F6F8FC', roughness: 0.45 }));
    const flakeBaseMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        emissive: color,
        emissiveIntensity: 1.50,
        roughness: 0.14,
        metalness: 0.06,
      })
    );
    const haloMat = tMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    const beadMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        emissive: color,
        emissiveIntensity: 1.25,
        roughness: 0.16,
      })
    );
    const endX = 0.71;
    const mountY = 0.480;
    for (const sx of [-endX, endX]) {
      const clip = addRoundedBox(0.026, 0.026, 0.014, sx, mountY, 0.010, whiteWireMat, 0.008, 0.002);
      clip.castShadow = false;
      const hook = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.036, 8)), whiteWireMat);
      hook.rotation.x = Math.PI / 2;
      hook.position.set(sx, mountY, 0.025);
      group.add(hook);
    }
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = (i / 24) * 2 - 1;
      pts.push(new THREE.Vector3(u * endX, mountY - 0.042 * (1 - u * u), 0.042));
    }
    const topCurve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(topCurve, 36, 0.0036, 8, false)), whiteWireMat));

    const armGeo = tGeo(new THREE.BoxGeometry(0.007, 0.118, 0.006));
    const branchGeo = tGeo(new THREE.BoxGeometry(0.0055, 0.032, 0.0055));
    const coreGeo = tGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.008, 6));
    const beadGeo = tGeo(new THREE.SphereGeometry(0.009, 8, 8));
    const haloGeo = tGeo(new THREE.CircleGeometry(0.072, 20));

    const drops = [0.14, 0.24, 0.11, 0.28, 0.12, 0.23, 0.15];
    const flakeMats: THREE.MeshStandardMaterial[] = [];
    const flakeGroups: THREE.Group[] = [];
    const halos: THREE.Mesh[] = [];
    const beads: THREE.Mesh[] = [];

    drops.forEach((len, idx) => {
      const t = (idx + 0.5) / drops.length;
      const topPt = topCurve.getPoint(t);
      const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0024, 0.0024, len, 6)), whiteWireMat);
      cord.position.set(topPt.x, topPt.y - len * 0.5, topPt.z);
      group.add(cord);

      // Small glowing fairy beads along longer cords
      const beadCount = len > 0.24 ? 2 : 1;
      for (let b = 0; b < beadCount; b++) {
        const by = topPt.y - (len * (b + 1)) / (beadCount + 1);
        const bead = new THREE.Mesh(beadGeo, beadMat);
        bead.position.set(topPt.x, by, topPt.z);
        beads.push(bead);
        group.add(bead);
      }

      // Sculpted 6-pointed 3D snowflake pendant
      const fMat = flakeBaseMat.clone();
      tMat(fMat);
      flakeMats.push(fMat);
      const fg = new THREE.Group();
      const scale = idx % 2 === 1 ? 1.12 : 0.94;
      fg.position.set(topPt.x, topPt.y - len - 0.056 * scale, topPt.z);
      fg.scale.setScalar(scale);

      const core = new THREE.Mesh(coreGeo, fMat);
      core.rotation.x = Math.PI / 2;
      fg.add(core);

      for (let k = 0; k < 3; k++) {
        const arm = new THREE.Mesh(armGeo, fMat);
        arm.rotation.z = (k * Math.PI) / 3;
        fg.add(arm);
      }
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const tipR = 0.038;
        const bx = Math.sin(a) * tipR;
        const by = Math.cos(a) * tipR;
        for (const side of [-1, 1]) {
          const tick = new THREE.Mesh(branchGeo, fMat);
          tick.position.set(bx - Math.sin(a + side * 0.85) * 0.004, by - Math.cos(a + side * 0.85) * 0.004, 0);
          tick.rotation.z = -(a + side * 0.85);
          fg.add(tick);
        }
      }
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.z = -0.008;
      halos.push(halo);
      fg.add(halo);
      flakeGroups.push(fg);
      group.add(fg);
    });

    let lightsOn = true;
    setLampLit = (lit: boolean) => {
      lightsOn = lit;
      flakeMats.forEach((m) => {
        m.emissiveIntensity = lit ? 1.50 : 0.03;
        m.color.set(lit ? '#FFFFFF' : '#CFD8E3');
      });
      beadMat.emissiveIntensity = lit ? 1.25 : 0.02;
      halos.forEach((h) => {
        h.visible = lit;
      });
    };
    tickInteractive = (elapsed: number) => {
      if (!lightsOn) return;
      for (let i = 0; i < flakeMats.length; i++) {
        flakeMats[i].emissiveIntensity = 1.28 + Math.sin(elapsed * 2.1 + i * 0.85) * 0.28;
        flakeGroups[i].rotation.z = Math.sin(elapsed * 1.15 + i * 0.9) * 0.06;
      }
      haloMat.opacity = 0.19 + Math.sin(elapsed * 2.1) * 0.04;
    };
  } else if (kind === 'wall-kitchen-hood') {
    // Wall range hood: upper vertical chimney flue + canopy + non-overlapping bottom baffle & light
    addBox(0.22, 0.244, 0.20, 0, 0.398, 0.106, mainMat); // y = 0.276..0.520
    addRoundedBox(0.68, 0.15, 0.38, 0, 0.198, 0.196, mainMat, 0.022, 0.008); // y = 0.123..0.273
    addBox(0.58, 0.014, 0.25, 0, 0.114, 0.225, darkMetalMat); // y = 0.107..0.121, z = 0.100..0.350
    const underLight = addBox(
      0.46,
      0.012,
      0.042,
      0,
      0.114,
      0.048,
      tMat(new THREE.MeshStandardMaterial({ color: '#FFF6D8', emissive: '#FFE8A0', emissiveIntensity: 0.85 }))
    );
    underLight.castShadow = false;
    for (let i = -1; i <= 1; i++) {
      addBox(0.028, 0.018, 0.014, i * 0.055, 0.165, 0.394, brassMat);
    }
  } else if (kind === 'potted-monstera') {
    // Sculpted ceramic pot grounded cleanly (no wooden stand!) + realistic fenestrated monstera leaves
    const potProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.095, 0.0),
      new THREE.Vector2(0.102, 0.014),
      new THREE.Vector2(0.132, 0.115),
      new THREE.Vector2(0.138, 0.195),
      new THREE.Vector2(0.128, 0.258),
      new THREE.Vector2(0.134, 0.268),
      new THREE.Vector2(0.116, 0.268),
      new THREE.Vector2(0.110, 0.242),
    ];
    const pot = new THREE.Mesh(
      tGeo(new THREE.LatheGeometry(potProfile, 26)),
      tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.30, metalness: 0.04 }))
    );
    pot.castShadow = castShadows;
    pot.receiveShadow = castShadows;
    const potRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.126, 0.011, 10, 26)), lightCreamMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.266;
    const baseRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.098, 0.008, 8, 24)), lightCreamMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.010;
    const soil = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.112, 0.110, 0.014, 18)), darkTrimMat);
    soil.position.y = 0.246;
    group.add(pot, potRim, baseRing, soil);

    // Subtle river pebbles on soil surface
    const pebbleMat = tMat(new THREE.MeshStandardMaterial({ color: '#9D978C', roughness: 0.85 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const peb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 7, 6)), pebbleMat);
      peb.scale.set(1.2, 0.45, 0.9);
      peb.position.set(Math.cos(a) * 0.068, 0.254, Math.sin(a) * 0.068);
      group.add(peb);
    }

    // Build real fenestrated heart-shaped monstera leaf geometry (curved DoubleSide blade with notches!)
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0.01);
    leafShape.bezierCurveTo(0.036, -0.025, 0.095, 0.005, 0.105, 0.055);
    leafShape.lineTo(0.062, 0.062);
    leafShape.lineTo(0.106, 0.078);
    leafShape.bezierCurveTo(0.106, 0.110, 0.096, 0.130, 0.088, 0.142);
    leafShape.lineTo(0.048, 0.136);
    leafShape.lineTo(0.080, 0.158);
    leafShape.bezierCurveTo(0.056, 0.194, 0.020, 0.222, 0, 0.242);
    leafShape.bezierCurveTo(-0.020, 0.222, -0.056, 0.194, -0.080, 0.158);
    leafShape.lineTo(-0.048, 0.136);
    leafShape.lineTo(-0.088, 0.142);
    leafShape.bezierCurveTo(-0.096, 0.130, -0.106, 0.110, -0.106, 0.078);
    leafShape.lineTo(-0.062, 0.062);
    leafShape.lineTo(-0.105, 0.055);
    leafShape.bezierCurveTo(-0.095, 0.005, -0.036, -0.025, 0, 0.01);
    const bladeGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.005,
      bevelEnabled: false,
      curveSegments: 8,
    });
    // Gently arch the leaf downward along its length and cup slightly across width
    const bPos = bladeGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const lx = bPos.getX(i);
      const ly = bPos.getY(i);
      const lz = bPos.getZ(i);
      const droop = -ly * ly * 0.85;
      const cup = Math.abs(lx) * 0.16;
      bPos.setZ(i, lz + droop + cup);
    }
    bladeGeo.computeVertexNormals();
    tGeo(bladeGeo);

    const stemMat = tMat(new THREE.MeshStandardMaterial({ color: '#2F6E38', roughness: 0.62 }));
    const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#398A46', roughness: 0.44, side: THREE.DoubleSide }));
    const leafMat2 = tMat(new THREE.MeshStandardMaterial({ color: '#4EA556', roughness: 0.42, side: THREE.DoubleSide }));
    const leavesCfg: Array<[number, number, number, number, number]> = [
      [0.15, 0.56, 0.08, 0.52, 1.12],
      [1.12, 0.48, 0.11, 0.72, 0.96],
      [2.05, 0.59, 0.09, 0.58, 1.15],
      [3.02, 0.46, 0.13, 0.78, 0.94],
      [3.92, 0.53, 0.11, 0.64, 1.04],
      [4.88, 0.43, 0.14, 0.86, 0.88],
      [5.65, 0.50, 0.10, 0.68, 0.98],
    ];
    for (let i = 0; i < leavesCfg.length; i++) {
      const [ang, topH, rad, tiltX, sc] = leavesCfg[i];
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.02, 0.242, Math.sin(ang) * 0.02),
        new THREE.Vector3(Math.cos(ang) * (rad * 0.55), topH * 0.76, Math.sin(ang) * (rad * 0.55)),
        new THREE.Vector3(Math.cos(ang) * rad, topH, Math.sin(ang) * rad),
      ]);
      const stem = new THREE.Mesh(tGeo(new THREE.TubeGeometry(stemCurve, 10, 0.0068, 7, false)), stemMat);
      stem.castShadow = castShadows;
      const bladeWrap = new THREE.Group();
      bladeWrap.position.set(Math.cos(ang) * rad, topH, Math.sin(ang) * rad);
      bladeWrap.rotation.y = -ang + Math.PI / 2;
      const blade = new THREE.Mesh(bladeGeo, i % 2 === 0 ? leafMat : leafMat2);
      blade.rotation.x = Math.PI / 2 - (1.0 - tiltX) * 0.55;
      blade.scale.setScalar(sc);
      blade.castShadow = castShadows;
      bladeWrap.add(blade);
      group.add(stem, bladeWrap);
    }
  } else if (kind === 'plushie-bear') {
    const furMat = mainMat;
    const tummy = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.070, 14, 12)), furMat);
    tummy.scale.set(1.0, 1.1, 0.92);
    tummy.position.set(0, 0.078, 0);
    tummy.castShadow = castShadows;
    const patch = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.048, 12, 10)), lightCreamMat);
    patch.scale.set(0.95, 1.08, 0.45);
    patch.position.set(0, 0.076, 0.052);
    const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.068, 14, 12)), furMat);
    head.position.set(0, 0.185, 0.006);
    head.castShadow = castShadows;
    const muzzle = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.030, 10, 8)), lightCreamMat);
    muzzle.scale.set(1.15, 0.88, 0.85);
    muzzle.position.set(0, 0.172, 0.064);
    const nose = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 8)), darkTrimMat);
    nose.position.set(0, 0.184, 0.090);
    group.add(tummy, patch, head, muzzle, nose);

    const bowMat = tMat(new THREE.MeshStandardMaterial({ color: '#EE7B98', roughness: 0.6 }));
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.025, 10, 8)), furMat);
      ear.position.set(s * 0.052, 0.242, 0.002);
      const innerEar = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 6)), lightCreamMat);
      innerEar.position.set(s * 0.052, 0.242, 0.018);
      const eye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0085, 8, 6)), darkMetalMat);
      eye.position.set(s * 0.024, 0.198, 0.068);
      const arm = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.021, 0.045, 4, 8)), furMat);
      arm.position.set(s * 0.072, 0.105, 0.024);
      arm.rotation.z = s * 0.55;
      arm.rotation.x = -0.35;
      const leg = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.026, 0.048, 4, 8)), furMat);
      leg.rotation.x = Math.PI / 2 - 0.18;
      leg.rotation.z = -s * 0.24;
      leg.position.set(s * 0.044, 0.026, 0.064);
      const bowWing = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.018, 0.028, 6)), bowMat);
      bowWing.rotation.z = s * (Math.PI / 2);
      bowWing.position.set(s * 0.018, 0.132, 0.058);
      group.add(ear, innerEar, eye, arm, leg, bowWing);
    }
  } else if (kind === 'fruit-bowl') {
    // Authentic Woven Wicker Fruit Basket with high arched handle, cloth liner & overflowing fresh fruit!
    const wickerMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWickerTexture('#B8844C', maxAnisotropy)),
        roughness: 0.82,
      })
    );
    const rimWickerMat = tMat(new THREE.MeshStandardMaterial({ color: '#9E6E3A', roughness: 0.78 }));
    const clothMat = tMat(new THREE.MeshStandardMaterial({ color: '#FCF5E8', roughness: 0.88, side: THREE.DoubleSide }));
    const clothTrimMat = tMat(new THREE.MeshStandardMaterial({ color: '#E0626A', roughness: 0.76 }));

    // Taller rounded woven basket body (looks unmistakably like a basket, not a flat plate!)
    const basketProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.078, 0),
      new THREE.Vector2(0.104, 0.036),
      new THREE.Vector2(0.122, 0.088),
      new THREE.Vector2(0.126, 0.118),
      new THREE.Vector2(0.112, 0.118),
      new THREE.Vector2(0.108, 0.084),
      new THREE.Vector2(0.072, 0.018),
      new THREE.Vector2(0, 0.018),
    ];
    const basket = new THREE.Mesh(tGeo(new THREE.LatheGeometry(basketProfile, 26)), wickerMat);
    basket.castShadow = castShadows;
    const rimBraid = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.122, 0.011, 8, 26)), rimWickerMat);
    rimBraid.rotation.x = Math.PI / 2;
    rimBraid.position.y = 0.118;
    // Soft folded linen cloth liner peeking over the rim
    const linerSkirt = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.130, 0.120, 0.030, 24, 1, true)), clothMat);
    linerSkirt.position.y = 0.112;
    const linerTrim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.130, 0.004, 6, 24)), clothTrimMat);
    linerTrim.rotation.x = Math.PI / 2;
    linerTrim.position.y = 0.100;
    group.add(basket, rimBraid, linerSkirt, linerTrim);

    // High arched braided wicker carrying handle spanning across the fruits
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.118, 0.114, 0),
      new THREE.Vector3(-0.108, 0.236, 0),
      new THREE.Vector3(0, 0.278, 0),
      new THREE.Vector3(0.108, 0.236, 0),
      new THREE.Vector3(0.118, 0.114, 0),
    ]);
    const handle = new THREE.Mesh(tGeo(new THREE.TubeGeometry(handleCurve, 22, 0.010, 8, false)), rimWickerMat);
    handle.castShadow = castShadows;
    group.add(handle);

    const appleRedMat = tMat(new THREE.MeshStandardMaterial({ color: '#DC343C', roughness: 0.28 }));
    const appleGreenMat = tMat(new THREE.MeshStandardMaterial({ color: '#78C242', roughness: 0.30 }));
    const orangeMat = tMat(new THREE.MeshStandardMaterial({ color: '#F28624', roughness: 0.44 }));
    const pearMat = tMat(new THREE.MeshStandardMaterial({ color: '#D4DC52', roughness: 0.40 }));
    const bananaMat = tMat(new THREE.MeshStandardMaterial({ color: '#F6CF3E', roughness: 0.42 }));
    const grapeMat = tMat(new THREE.MeshStandardMaterial({ color: '#7B42B0', roughness: 0.28 }));
    const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#38863E', roughness: 0.56 }));
    const berryMat = tMat(new THREE.MeshStandardMaterial({ color: '#DF2636', roughness: 0.32 }));

    // Red & green apples with stems and tiny leaves
    for (const [ax, ay, az, mat] of [
      [-0.048, 0.132, 0.036, appleRedMat],
      [0.046, 0.128, 0.042, appleGreenMat],
    ] as const) {
      const a = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.030, 14, 12)), mat);
      a.scale.set(1.04, 0.94, 1.04);
      a.position.set(ax, ay, az);
      const stem = addBox(0.004, 0.018, 0.004, ax, ay + 0.032, az, woodMat);
      stem.castShadow = false;
      const lf = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 6, 5)), leafMat);
      lf.scale.set(1.4, 0.22, 0.65);
      lf.position.set(ax + 0.010, ay + 0.034, az);
      lf.rotation.z = 0.45;
      group.add(a, lf);
    }
    // Two plump oranges + golden pear
    for (const [ox, oy, oz] of [[0.002, 0.128, -0.044], [0.058, 0.126, -0.022]]) {
      const o = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.029, 12, 10)), orangeMat);
      o.position.set(ox, oy, oz);
      group.add(o);
    }
    const pearProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.026, 0.016),
      new THREE.Vector2(0.024, 0.036),
      new THREE.Vector2(0.014, 0.056),
      new THREE.Vector2(0, 0.068),
    ];
    const pear = new THREE.Mesh(tGeo(new THREE.LatheGeometry(pearProfile, 14)), pearMat);
    pear.position.set(0.004, 0.126, 0.008);
    pear.rotation.z = -0.18;
    group.add(pear);

    // Curved bunch of 3 ripe yellow bananas arcing near the back
    for (let b = 0; b < 3; b++) {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.072 + b * 0.016, 0.126, -0.042),
        new THREE.Vector3(-0.060 + b * 0.018, 0.182, -0.048),
        new THREE.Vector3(-0.024 + b * 0.018, 0.205, -0.026),
      ]);
      group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(bCurve, 10, 0.011, 7, false)), bananaMat));
    }

    // Lush purple grape cluster spilling over the left rim
    for (let i = 0; i < 10; i++) {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const g = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 6)), grapeMat);
      g.position.set(-0.074 + col * 0.015 - row * 0.005, 0.146 - row * 0.016, 0.018 + (col % 2) * 0.014 + row * 0.018);
      group.add(g);
    }

    // Bright red strawberries tucked near front center
    for (const [sx, sz, rz] of [[-0.010, 0.064, 0.3], [0.022, 0.068, -0.25]]) {
      const sb = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.013, 0.026, 10)), berryMat);
      sb.rotation.set(Math.PI * 0.85, 0, rz);
      sb.position.set(sx, 0.132, sz);
      const cap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.002, 0.005, 6)), leafMat);
      cap.position.set(sx, 0.144, sz);
      group.add(sb, cap);
    }
  } else if (kind === 'espresso-maker') {
    // Drip tray (y=0..0.028) + slotted grate (0.029..0.035)
    addRoundedBox(0.22, 0.028, 0.20, 0, 0.014, 0.01, darkMetalMat, 0.012, 0.004);
    addBox(0.18, 0.006, 0.11, 0, 0.032, 0.052, metalMat);
    // Retro rounded chassis strictly above drip tray & behind grouphead (y=0.030..0.228, z=-0.100..+0.020)
    addRoundedBox(0.22, 0.198, 0.12, 0, 0.129, -0.040, mainMat, 0.024, 0.008);
    // Top tray strictly above chassis (y=0.232..0.256)
    addRoundedBox(0.23, 0.024, 0.15, 0, 0.244, -0.025, metalMat, 0.014, 0.004);
    // Grouphead strictly in front of chassis z=+0.020 (z = 0.023..0.115, y = 0.171..0.225)
    addRoundedBox(0.19, 0.054, 0.092, 0, 0.198, 0.069, mainMat, 0.016, 0.005);
    const dial = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 14)), whiteMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0, 0.198, 0.123);
    // Portafilter basket + angled handle
    const pf = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.022, 0.024, 12)), metalMat);
    pf.position.set(-0.02, 0.156, 0.066);
    const pfHandle = addBox(0.016, 0.016, 0.076, -0.02, 0.156, 0.120, darkTrimMat);
    pfHandle.rotation.x = 0.16;
    // Steam wand on right
    const wand = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.076, 8)), metalMat);
    wand.position.set(0.068, 0.132, 0.068);
    wand.rotation.z = -0.22;
    // Tiny ceramic espresso cup sitting cleanly on grate
    const cup = new THREE.Mesh(tGeo(createSculptedCupGeo(0.025, 0.018, 0.044)), lightCreamMat);
    cup.position.set(-0.02, 0.036, 0.056);
    group.add(dial, pf, wand, cup);
  } else if (kind === 'toaster-retro') {
    // 4 chrome feet (y=0..0.014)
    for (const fx of [-0.075, 0.075]) {
      for (const fz of [-0.045, 0.045]) {
        const foot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 8)), metalMat);
        foot.position.set(fx, 0.007, fz);
        group.add(foot);
      }
    }
    // Glossy pastel toaster body (y = 0.015..0.131) + chrome top plate (y = 0.133..0.139)
    addRoundedBox(0.20, 0.116, 0.13, 0, 0.073, 0, mainMat, 0.024, 0.008);
    addBox(0.175, 0.006, 0.105, 0, 0.136, 0, metalMat);
    // Lever & knob strictly outside body
    addBox(0.020, 0.012, 0.030, 0.112, 0.088, 0, darkTrimMat);
    const dial = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.012, 12)), metalMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.06, 0.055, 0.072);
    group.add(dial);
    // 2 golden-brown toasted bread slices strictly above chrome plate (y = 0.141..0.179)
    const breadMat = tMat(new THREE.MeshStandardMaterial({ color: '#D89E54', roughness: 0.78 }));
    const crustMat = tMat(new THREE.MeshStandardMaterial({ color: '#9D622A', roughness: 0.82 }));
    for (const tz of [-0.026, 0.026]) {
      addRoundedBox(0.088, 0.030, 0.016, 0, 0.156, tz, breadMat, 0.008, 0.003);
      addBox(0.092, 0.008, 0.018, 0, 0.176, tz, crustMat);
    }
  } else if (kind === 'desktop-pc') {
    // Large, impressive Dual-Monitor Gaming & Workstation PC Setup (clearly separated monitors!)
    // Extended stitched desk mat covering keyboard + mouse area
    addRoundedBox(0.62, 0.005, 0.26, -0.02, 0.0025, 0.052, tMat(new THREE.MeshStandardMaterial({ color: '#242A36', roughness: 0.90 })), 0.012, 0.002);
    const matTrim = tMat(new THREE.MeshStandardMaterial({ color: '#6DE4F6', emissive: '#6DE4F6', emissiveIntensity: 0.52 }));
    addBox(0.60, 0.003, 0.005, -0.02, 0.006, 0.180, matTrim);

    // Main Monitor articulated V-stand + wide 27" frameless display (shifted cleanly right of side screen)
    const monX = -0.010;
    addRoundedBox(0.16, 0.012, 0.022, monX - 0.04, 0.008, -0.068, darkMetalMat, 0.006, 0.002).rotation.y = 0.42;
    addRoundedBox(0.16, 0.012, 0.022, monX + 0.04, 0.008, -0.068, darkMetalMat, 0.006, 0.002).rotation.y = -0.42;
    addBox(0.032, 0.135, 0.024, monX, 0.075, -0.095, darkMetalMat);
    addRoundedBox(0.365, 0.236, 0.022, monX, 0.252, -0.068, mainMat, 0.012, 0.004);
    // Monitor top light bar & webcam
    addBox(0.18, 0.010, 0.018, monX, 0.376, -0.056, darkMetalMat);
    addBox(0.16, 0.004, 0.008, monX, 0.369, -0.054, tMat(new THREE.MeshStandardMaterial({ color: '#FFF5D6', emissive: '#FFE4A0', emissiveIntensity: 0.72 })));
    const camDot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.006, 8, 6)), matTrim);
    camDot.position.set(monX, 0.384, -0.055);
    group.add(camDot);

    const pcMainTex = tTex(createDualPcWallpaperTexture(maxAnisotropy, false));
    const pcSideTex = tTex(createDualPcWallpaperTexture(maxAnisotropy, true));
    const pcOffMat = tMat(new THREE.MeshStandardMaterial({ color: '#181E28', roughness: 0.18, metalness: 0.3 }));
    const pcOnMat = tMat(
      new THREE.MeshStandardMaterial({
        map: pcMainTex,
        emissive: '#FFFFFF',
        emissiveMap: pcMainTex,
        emissiveIntensity: 0.78,
        roughness: 0.16,
      })
    );
    const sideOnMat = tMat(
      new THREE.MeshStandardMaterial({
        map: pcSideTex,
        emissive: '#FFFFFF',
        emissiveMap: pcSideTex,
        emissiveIntensity: 0.72,
        roughness: 0.18,
      })
    );
    const monScreen = addBox(0.342, 0.208, 0.008, monX, 0.254, -0.052, pcOnMat);
    monScreen.castShadow = false;

    // Angled Secondary Vertical Side Monitor on the left (clear ~3.5cm gap from main monitor!)
    const sideGrp = new THREE.Group();
    sideGrp.position.set(-0.300, 0.228, -0.036);
    sideGrp.rotation.y = 0.34;
    addBox(0.022, 0.115, 0.020, 0, -0.145, -0.022, darkMetalMat, sideGrp);
    addRoundedBox(0.09, 0.012, 0.08, 0, -0.222, -0.012, darkMetalMat, 0.006, 0.002, sideGrp);
    addRoundedBox(0.142, 0.252, 0.020, 0, 0, 0, mainMat, 0.010, 0.004, sideGrp);
    const sideScreen = addBox(0.124, 0.230, 0.008, 0, 0, 0.012, sideOnMat, sideGrp);
    sideScreen.castShadow = false;
    group.add(sideGrp);

    // Full-Size Tempered-Glass Mid-Tower Gaming PC Case on the right!
    const pcX = 0.285;
    addRoundedBox(0.142, 0.305, 0.238, pcX, 0.156, -0.038, mainMat, 0.012, 0.005);
    // Top mesh vent & power LED button
    addBox(0.105, 0.006, 0.165, pcX, 0.310, -0.042, darkMetalMat);
    const pwrDot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.007, 6, 6)), matTrim);
    pwrDot.position.set(pcX + 0.038, 0.312, 0.058);
    group.add(pwrDot);
    // Rubber case feet
    for (const fx of [-0.048, 0.048]) {
      for (const fz of [-0.11, 0.04]) {
        addBox(0.026, 0.012, 0.028, pcX + fx, 0.006, fz, darkMetalMat);
      }
    }
    // Front smoked glass + 3 glowing stacked RGB intake fans!
    const rgbCyan = tMat(new THREE.MeshStandardMaterial({ color: '#6DE4F6', emissive: '#6DE4F6', emissiveIntensity: 0.96 }));
    const rgbPink = tMat(new THREE.MeshStandardMaterial({ color: '#FF7EC8', emissive: '#FF7EC8', emissiveIntensity: 0.92 }));
    const rgbMint = tMat(new THREE.MeshStandardMaterial({ color: '#7CFFAE', emissive: '#7CFFAE', emissiveIntensity: 0.90 }));
    const fanMats = [rgbCyan, rgbPink, rgbMint];
    const frontGlass = addBox(0.118, 0.268, 0.006, pcX, 0.158, 0.082, tMat(new THREE.MeshStandardMaterial({ color: '#1A2230', roughness: 0.12, metalness: 0.45, transparent: true, opacity: 0.56 })));
    frontGlass.castShadow = false;
    [0.072, 0.156, 0.240].forEach((fy, idx) => {
      const fr = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.034, 0.005, 8, 18)), fanMats[idx]);
      fr.position.set(pcX, fy, 0.072);
      group.add(fr);
    });
    // Side tempered-glass window showing internal GPU bar, RAM sticks & CPU cooler!
    const sideGlass = addBox(0.006, 0.252, 0.188, pcX - 0.072, 0.158, -0.036, tMat(new THREE.MeshStandardMaterial({ color: '#1B2230', roughness: 0.12, metalness: 0.4, transparent: true, opacity: 0.50 })));
    sideGlass.castShadow = false;
    const gpuBar = addBox(0.048, 0.022, 0.145, pcX - 0.040, 0.118, -0.038, darkMetalMat);
    gpuBar.castShadow = false;
    addBox(0.008, 0.007, 0.125, pcX - 0.062, 0.126, -0.038, rgbPink);
    const cpuRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.024, 0.005, 8, 16)), rgbCyan);
    cpuRing.rotation.y = Math.PI / 2;
    cpuRing.position.set(pcX - 0.048, 0.205, -0.045);
    group.add(cpuRing);
    for (const rz of [-0.015, -0.002]) {
      addBox(0.012, 0.056, 0.006, pcX - 0.045, 0.208, rz, rgbMint);
    }

    // Studio monitor speaker beside main screen
    addRoundedBox(0.056, 0.105, 0.064, 0.158, 0.054, -0.055, darkMetalMat, 0.010, 0.003);
    const woofer = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.018, 0.004, 8, 16)), brassMat);
    woofer.position.set(0.158, 0.045, -0.021);
    const tweeter = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.008, 8, 6)), matTrim);
    tweeter.position.set(0.158, 0.082, -0.022);
    group.add(woofer, tweeter);

    // Mechanical keyboard with pastel/accent keycaps & ergonomic wireless mouse
    addRoundedBox(0.285, 0.015, 0.098, -0.06, 0.012, 0.088, lightCreamMat, 0.006, 0.003);
    const kbGlow = addBox(0.278, 0.004, 0.092, -0.06, 0.007, 0.088, rgbPink);
    kbGlow.castShadow = false;
    for (const [kz, kc] of [[0.062, '#6E85B7'], [0.080, '#F3ECD8'], [0.098, '#F29EB4'], [0.116, '#82C8E6']] as const) {
      addBox(0.252, 0.008, 0.013, -0.06, 0.022, kz, tMat(new THREE.MeshStandardMaterial({ color: kc, roughness: 0.48 })));
    }
    const mouse = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.028, 12, 10)), whiteMat);
    mouse.scale.set(0.84, 0.56, 1.38);
    mouse.position.set(0.145, 0.021, 0.092);
    const wheel = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.006, 0.006, 0.014)), rgbCyan);
    wheel.position.set(0.145, 0.035, 0.076);
    group.add(mouse, wheel);

    // Headphone stand & cute over-ear headset on left edge
    addRoundedBox(0.068, 0.008, 0.068, -0.258, 0.009, 0.088, darkMetalMat, 0.006, 0.002);
    addBox(0.012, 0.145, 0.012, -0.258, 0.085, 0.088, darkMetalMat);
    const hb = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.038, 0.009, 8, 18, Math.PI)), tMat(new THREE.MeshStandardMaterial({ color: '#F2A2BA', roughness: 0.55 })));
    hb.position.set(-0.258, 0.145, 0.088);
    group.add(hb);
    for (const sx of [-1, 1]) {
      const cup = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#F2A2BA', roughness: 0.45 })));
      cup.rotation.z = Math.PI / 2;
      cup.position.set(-0.258 + sx * 0.038, 0.125, 0.088);
      group.add(cup);
    }

    let isPcOn = true;
    setTvOn = (on: boolean) => {
      isPcOn = on;
      monScreen.material = on ? pcOnMat : pcOffMat;
      sideScreen.material = on ? sideOnMat : pcOffMat;
      matTrim.emissiveIntensity = on ? 0.52 : 0;
      rgbCyan.emissiveIntensity = on ? 0.96 : 0;
      rgbPink.emissiveIntensity = on ? 0.92 : 0;
      rgbMint.emissiveIntensity = on ? 0.90 : 0;
    };
    tickInteractive = (elapsed: number) => {
      if (isPcOn) {
        pcOnMat.emissiveIntensity = 0.72 + 0.08 * Math.sin(elapsed * 3.2);
        rgbCyan.emissiveIntensity = 0.78 + 0.25 * Math.sin(elapsed * 2.6);
        rgbPink.emissiveIntensity = 0.78 + 0.25 * Math.sin(elapsed * 2.6 + 2.1);
        rgbMint.emissiveIntensity = 0.78 + 0.25 * Math.sin(elapsed * 2.6 + 4.2);
      }
    };
  } else if (kind === 'console-gamepad') {
    // Sleek modern next-gen console with curved white wings, cyan LED strip, 2 ergonomic gamepads & game cases!
    const glossyBlack = tMat(new THREE.MeshStandardMaterial({ color: '#1A1E26', roughness: 0.18, metalness: 0.35 }));
    const ledBlue = tMat(new THREE.MeshStandardMaterial({ color: '#5CCEFF', emissive: '#40B8FF', emissiveIntensity: 1.15 }));
    const wingMat = tMat(new THREE.MeshStandardMaterial({ color: '#F5F7FA', roughness: 0.32, metalness: 0.04 }));
    // Base stand + contoured curved console chassis
    const cStand = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.068, 0.072, 0.008, 20)), glossyBlack);
    cStand.position.set(-0.078, 0.004, -0.025);
    group.add(cStand);
    const core = addRoundedBox(0.044, 0.195, 0.125, -0.078, 0.106, -0.025, glossyBlack, 0.012, 0.004);
    core.castShadow = castShadows;
    for (const side of [-1, 1]) {
      const wing = addRoundedBox(0.012, 0.212, 0.140, -0.078 + side * 0.028, 0.112, -0.025, wingMat, 0.010, 0.003);
      wing.rotation.z = -side * 0.05;
      wing.castShadow = castShadows;
      const ledStrip = addBox(0.004, 0.155, 0.005, -0.078 + side * 0.020, 0.120, 0.040, ledBlue);
      ledStrip.castShadow = false;
    }
    // Subtle disc slot & power buttons on dark core
    addBox(0.004, 0.062, 0.004, -0.060, 0.065, 0.039, darkMetalMat).castShadow = false;
    // Two ergonomic sculpted controllers with angled grips, dual sticks, D-pad & ABXY buttons!
    const buildGamepad = (gx: number, gz: number, rotY: number, shellColor: string, accentHex: string) => {
      const gp = new THREE.Group();
      gp.position.set(gx, 0.014, gz);
      gp.rotation.y = rotY;
      const shell = tMat(new THREE.MeshStandardMaterial({ color: shellColor, roughness: 0.34 }));
      const gripMat = tMat(new THREE.MeshStandardMaterial({ color: '#22262E', roughness: 0.62 }));
      const touchMat = tMat(new THREE.MeshStandardMaterial({ color: '#1F242C', roughness: 0.24 }));
      const ledMat = tMat(new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.95 }));
      // Central bridge
      addRoundedBox(0.068, 0.018, 0.038, 0, 0.002, -0.006, shell, 0.009, 0.003, gp);
      // Touchpad & lightbar
      addBox(0.032, 0.005, 0.018, 0, 0.011, -0.010, touchMat, gp).castShadow = false;
      addBox(0.030, 0.003, 0.004, 0, 0.011, -0.021, ledMat, gp).castShadow = false;
      // Two sculpted curved ergonomic grips
      for (const s of [-1, 1]) {
        const grip = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.0115, 0.032, 6, 10)), gripMat);
        grip.rotation.x = Math.PI / 2 - 0.14;
        grip.rotation.z = s * 0.30;
        grip.position.set(s * 0.032, -0.002, 0.016);
        grip.castShadow = castShadows;
        gp.add(grip);
        // Thumbstick
        const stickBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0075, 0.0085, 0.006, 10)), darkMetalMat);
        stickBase.position.set(s * 0.014, 0.012, 0.006);
        const stickTop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0062, 0.0058, 0.004, 10)), gripMat);
        stickTop.position.set(s * 0.014, 0.017, 0.006);
        gp.add(stickBase, stickTop);
      }
      // D-pad on left
      addBox(0.015, 0.004, 0.005, -0.024, 0.012, -0.008, darkMetalMat, gp).castShadow = false;
      addBox(0.005, 0.004, 0.015, -0.024, 0.012, -0.008, darkMetalMat, gp).castShadow = false;
      // 4 colored face buttons (ABXY) on right
      const btnCfg: Array<[number, number, string]> = [
        [0.024, -0.013, '#4BD48B'],
        [0.029, -0.008, '#F26675'],
        [0.024, -0.003, '#5EB8FF'],
        [0.019, -0.008, '#F2C14E'],
      ];
      for (const [bx, bz, bc] of btnCfg) {
        const btn = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.0026, 0.0026, 0.004, 8)),
          tMat(new THREE.MeshStandardMaterial({ color: bc, roughness: 0.35 }))
        );
        btn.position.set(bx, 0.012, bz);
        gp.add(btn);
      }
      group.add(gp);
    };
    buildGamepad(0.015, 0.056, -0.22, '#F4F6FA', '#48B8FF');
    buildGamepad(0.095, 0.028, 0.32, color, '#FF8AA8');

    // Neatly stacked game cases on right-rear
    const caseCols = ['#2C6CB0', '#B83248', '#2F855A'];
    for (let i = 0; i < 3; i++) {
      const cy = 0.006 + i * 0.013;
      addRoundedBox(0.072, 0.011, 0.098, 0.048, cy, -0.048, tMat(new THREE.MeshStandardMaterial({ color: caseCols[i], roughness: 0.44 })), 0.003, 0.002);
      addBox(0.074, 0.004, 0.092, 0.048, cy, -0.048, whiteMat).castShadow = false;
    }
  } else if (kind === 'guitar-stand') {
    // Sturdy rubber-padded A-frame guitar stand + rear neck rest
    for (const sx of [-0.115, 0.115]) {
      const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.010, 0.36, 10)), darkMetalMat);
      leg.position.set(sx, 0.155, -0.025);
      leg.rotation.z = sx > 0 ? 0.24 : -0.24;
      leg.rotation.x = 0.20;
      leg.castShadow = castShadows;
      group.add(leg);
      const footBar = addRoundedBox(0.022, 0.020, 0.165, sx * 0.88, 0.018, 0.042, darkMetalMat, 0.008, 0.003);
      footBar.castShadow = castShadows;
      const cradleTip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 6)), tMat(new THREE.MeshStandardMaterial({ color: '#2F3338', roughness: 0.9 })));
      cradleTip.position.set(sx * 0.88, 0.088, 0.115);
      group.add(cradleTip);
    }
    // Tall rear spine + cushioned U-neck cradle lock
    addBox(0.018, 0.44, 0.018, 0, 0.24, -0.075, darkMetalMat);
    addRoundedBox(0.075, 0.018, 0.055, 0, 0.46, -0.042, darkMetalMat, 0.006, 0.002);

    // Sculpted acoustic guitar body with cream binding, tortoiseshell pickguard, frets & 6 strings!
    const gGroup = new THREE.Group();
    gGroup.position.set(0, 0.255, 0.014);
    gGroup.rotation.x = -0.17;

    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(0, -0.172);
    bodyShape.bezierCurveTo(0.120, -0.172, 0.138, -0.048, 0.070, 0.006);
    bodyShape.bezierCurveTo(0.048, 0.024, 0.098, 0.062, 0.095, 0.116);
    bodyShape.bezierCurveTo(0.092, 0.162, 0.042, 0.172, 0, 0.172);
    bodyShape.bezierCurveTo(-0.042, 0.172, -0.092, 0.162, -0.095, 0.116);
    bodyShape.bezierCurveTo(-0.098, 0.062, -0.048, 0.024, -0.070, 0.006);
    bodyShape.bezierCurveTo(-0.138, -0.048, -0.120, -0.172, 0, -0.172);
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.054,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    bodyGeo.translate(0, 0, -0.027);
    bodyGeo.computeVertexNormals();
    const guitarBody = new THREE.Mesh(tGeo(bodyGeo), mainMat);
    guitarBody.castShadow = castShadows;
    guitarBody.receiveShadow = castShadows;

    // Rosette, soundhole, teardrop pickguard, saddle bridge
    const rosette = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.040, 0.005, 8, 22)), lightCreamMat);
    rosette.position.set(0, 0.058, 0.033);
    const soundhole = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 18)), darkTrimMat);
    soundhole.rotation.x = Math.PI / 2;
    soundhole.position.set(0, 0.058, 0.033);
    const pickguard = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.042, 16, -Math.PI * 0.65, Math.PI * 1.15)),
      tMat(new THREE.MeshStandardMaterial({ color: '#4A2418', roughness: 0.32 }))
    );
    pickguard.position.set(0.038, 0.022, 0.034);
    const bridge = addBox(0.068, 0.018, 0.010, 0, -0.072, 0.036, darkTrimMat, gGroup);
    bridge.castShadow = false;
    const saddle = addBox(0.044, 0.005, 0.012, 0, -0.070, 0.040, lightCreamMat, gGroup);
    saddle.castShadow = false;
    // Neck + headstock + brass fret bars
    addBox(0.038, 0.245, 0.016, 0, 0.292, 0.010, darkTrimMat, gGroup);
    addRoundedBox(0.054, 0.084, 0.015, 0, 0.452, 0.010, mainMat, 0.008, 0.003, gGroup);
    for (let f = 0; f < 6; f++) {
      const fret = addBox(0.036, 0.003, 0.004, 0, 0.19 + f * 0.036, 0.020, brassMat, gGroup);
      fret.castShadow = false;
    }
    // 6 taut shimmering guitar strings from bridge to nut
    const stringMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8E4DA', roughness: 0.22, metalness: 0.85 }));
    for (let s = 0; s < 6; s++) {
      const sx = -0.014 + s * 0.0056;
      const st = addBox(0.0014, 0.485, 0.0016, sx, 0.172, 0.038, stringMat, gGroup);
      st.castShadow = false;
    }
    for (const px of [-0.033, 0.033]) {
      for (const py of [0.428, 0.452, 0.476]) {
        const peg = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0065, 8, 6)), brassMat);
        peg.position.set(px, py, 0.010);
        gGroup.add(peg);
      }
    }
    gGroup.add(guitarBody, rosette, soundhole, pickguard);
    group.add(gGroup);
  } else if (kind === 'xmas-tree') {
    const pineDark = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.78), roughness: 0.84 }));
    const pineMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.78 }));
    const pineLight = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.18), roughness: 0.76 }));
    const snowMat = tMat(new THREE.MeshStandardMaterial({ color: '#F5FAFF', roughness: 0.82 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#F4C64E', emissive: '#D89E22', emissiveIntensity: 0.34, roughness: 0.22, metalness: 0.78 }));
    const redVelvet = tMat(new THREE.MeshStandardMaterial({ color: '#C22C36', roughness: 0.82 }));

    // Pleated velvet tree skirt with fluffy white fur trim ring + sturdy wooden trunk
    const skirt = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.32, 0.39, 0.028, 24)), redVelvet);
    skirt.position.y = 0.014;
    skirt.receiveShadow = castShadows;
    const furTrim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.388, 0.022, 8, 28)), snowMat);
    furTrim.rotation.x = Math.PI / 2;
    furTrim.position.y = 0.020;
    const trunk = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.068, 0.095, 0.26, 14)), woodMat);
    trunk.position.y = 0.14;
    trunk.castShadow = castShadows;
    group.add(skirt, furTrim, trunk);

    // 5 lush multi-angle scalloped pine bough tiers tipped with snowdrifts
    const tiers = [
      { y: 0.38, r: 0.46, count: 11, bLen: 0.26, bRad: 0.115 },
      { y: 0.66, r: 0.39, count: 10, bLen: 0.23, bRad: 0.105 },
      { y: 0.94, r: 0.31, count: 9, bLen: 0.20, bRad: 0.095 },
      { y: 1.20, r: 0.22, count: 7, bLen: 0.16, bRad: 0.082 },
      { y: 1.42, r: 0.12, count: 6, bLen: 0.12, bRad: 0.064 },
    ];
    for (let ti = 0; ti < tiers.length; ti++) {
      const t = tiers[ti];
      const core = new THREE.Mesh(tGeo(new THREE.ConeGeometry(t.r * 0.72, 0.34, 14)), pineDark);
      core.position.y = t.y + 0.08;
      core.castShadow = castShadows;
      group.add(core);
      for (let i = 0; i < t.count; i++) {
        const a = (i / t.count) * Math.PI * 2 + ti * 0.45;
        const bough = new THREE.Mesh(
          tGeo(new THREE.ConeGeometry(t.bRad, t.bLen, 8)),
          i % 2 === 0 ? pineMat : pineLight
        );
        bough.position.set(Math.cos(a) * t.r * 0.68, t.y - 0.02, Math.sin(a) * t.r * 0.68);
        bough.rotation.order = 'YXZ';
        bough.rotation.y = -a + Math.PI / 2;
        bough.rotation.x = 1.05;
        bough.castShadow = castShadows;
        bough.receiveShadow = castShadows;
        group.add(bough);
        // Soft snow puff resting along upper pine bough tip
        const sPuff = new THREE.Mesh(tGeo(new THREE.SphereGeometry(t.bRad * 0.42, 7, 6)), snowMat);
        sPuff.scale.set(1.15, 0.48, 0.95);
        sPuff.position.set(Math.cos(a) * t.r * 0.88, t.y - 0.022, Math.sin(a) * t.r * 0.88);
        group.add(sPuff);
      }
    }
    // Crown tip cone
    const crownTip = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.11, 0.24, 10)), pineLight);
    crownTip.position.y = 1.56;
    group.add(crownTip);

    // Spiral gold-beaded tinsel garland wrapping smoothly up the tree
    const garPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const f = i / 48;
      const a = f * Math.PI * 2 * 3.4;
      const r = 0.43 * (1 - f * 0.78);
      garPts.push(new THREE.Vector3(Math.cos(a) * r, 0.34 + f * 1.12 + Math.sin(a * 3) * 0.02, Math.sin(a) * r));
    }
    const garlandTube = new THREE.Mesh(
      tGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garPts), 64, 0.011, 6, false)),
      goldMat
    );
    group.add(garlandTube);

    // Glossy metallic baubles with tiny gold hanger caps + twinkling warm fairy bulbs
    const ornColors = ['#E03542', '#F5C445', '#50ACE8', '#FF8EBC', '#FFF6EE'];
    const bulbMats = ornColors.map((hex) =>
      tMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.16, metalness: 0.65, emissive: hex, emissiveIntensity: 0.18 }))
    );
    const fairyMats = ['#FFE688', '#FF9AB8', '#80E4FF'].map((hex) =>
      tMat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.95, roughness: 0.15 }))
    );
    for (let i = 0; i < 24; i++) {
      const f = i / 23;
      const y = 0.32 + f * 1.10;
      const r = 0.45 * (1 - f * 0.74);
      const a = i * 2.38;
      const orn = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.036, 10, 8)), bulbMats[i % bulbMats.length]);
      orn.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const cap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.012, 0.012, 8)), goldMat);
      cap.position.set(Math.cos(a) * r, y + 0.034, Math.sin(a) * r);
      group.add(orn, cap);
    }
    for (let i = 0; i < 18; i++) {
      const f = i / 17;
      const y = 0.38 + f * 1.04;
      const r = 0.46 * (1 - f * 0.75);
      const a = i * 1.72 + 0.6;
      const fBulb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.017, 6, 6)), fairyMats[i % fairyMats.length]);
      fBulb.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      group.add(fBulb);
    }

    // Intricate 5-point bevelled glowing Bethlehem star topper
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.135 : 0.056;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 2 });
    starGeo.center();
    const star = new THREE.Mesh(tGeo(starGeo), goldMat);
    star.position.y = 1.74;
    group.add(star);

    // 4 detailed ribbon-wrapped gifts with bows tucked on the velvet tree skirt
    const gifts = [
      { x: -0.22, z: 0.18, w: 0.15, h: 0.13, c: '#3C7EC7', r: '#F7D25C', ry: 0.25 },
      { x: 0.20, z: 0.20, w: 0.17, h: 0.10, c: '#D8414C', r: '#FFF4DC', ry: -0.32 },
      { x: -0.02, z: 0.27, w: 0.12, h: 0.10, c: '#F0B642', r: '#C9363F', ry: 0.12 },
      { x: 0.26, z: -0.08, w: 0.14, h: 0.12, c: '#2E8052', r: '#F5C445', ry: 0.55 },
    ];
    for (const g of gifts) {
      const gg = new THREE.Group();
      gg.position.set(g.x, g.h * 0.5 + 0.024, g.z);
      gg.rotation.y = g.ry;
      const bm = tMat(new THREE.MeshStandardMaterial({ color: g.c, roughness: 0.45 }));
      const rm = tMat(new THREE.MeshStandardMaterial({ color: g.r, roughness: 0.30, metalness: 0.35 }));
      addRoundedBox(g.w, g.h, g.w, 0, 0, 0, bm, 0.008, 0.003, gg);
      addBox(g.w + 0.012, g.h + 0.006, 0.018, 0, 0, 0, rm, gg);
      addBox(0.018, g.h + 0.006, g.w + 0.012, 0, 0, 0, rm, gg);
      for (const s of [-1, 1]) {
        const bow = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.018, 0.006, 6, 10)), rm);
        bow.position.set(s * 0.016, g.h * 0.5 + 0.014, 0);
        gg.add(bow);
      }
      group.add(gg);
    }

    tickInteractive = (elapsed: number) => {
      for (let i = 0; i < fairyMats.length; i++) {
        fairyMats[i].emissiveIntensity = 0.55 + 0.48 * (0.5 + 0.5 * Math.sin(elapsed * 3.4 + i * 2.0));
      }
      star.rotation.y = Math.sin(elapsed * 0.9) * 0.35;
    };
  } else if (kind === 'xmas-snowman') {
    const snowMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.80 }));
    const knitMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createKnitScarfTexture(maxAnisotropy)), roughness: 0.88 }));
    const redMat = tMat(new THREE.MeshStandardMaterial({ color: '#C93038', roughness: 0.78 }));
    const hollyMat = tMat(new THREE.MeshStandardMaterial({ color: '#2B7D44', roughness: 0.65 }));
    const hatMat = tMat(new THREE.MeshStandardMaterial({ color: '#22262E', roughness: 0.68 }));
    const carrotMat = tMat(new THREE.MeshStandardMaterial({ color: '#F07824', roughness: 0.62 }));
    const coalMat = tMat(new THREE.MeshStandardMaterial({ color: '#1A1E24', roughness: 0.45 }));

    // Soft snow base mound
    const mound = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.04, 20)), snowMat);
    mound.position.y = 0.02;
    group.add(mound);
    // 3 plump snowballs
    const s1 = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.245, 20, 16)), snowMat);
    s1.scale.set(1.06, 0.88, 1.06);
    s1.position.y = 0.22;
    s1.castShadow = castShadows;
    const s2 = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.185, 20, 16)), snowMat);
    s2.scale.set(1.02, 0.92, 1.02);
    s2.position.y = 0.51;
    s2.castShadow = castShadows;
    const s3 = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.138, 20, 16)), snowMat);
    s3.position.y = 0.77;
    s3.castShadow = castShadows;
    group.add(s1, s2, s3);

    // Cozy knitted striped scarf + fringed dangling tails
    const scarf = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.128, 0.036, 10, 22)), knitMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.65;
    const scarfTailA = addRoundedBox(0.068, 0.22, 0.026, 0.088, 0.54, 0.132, knitMat, 0.012, 0.004);
    scarfTailA.rotation.set(-0.18, 0.15, -0.22);
    const scarfTailB = addRoundedBox(0.058, 0.16, 0.022, 0.052, 0.56, 0.145, knitMat, 0.010, 0.004);
    scarfTailB.rotation.set(-0.22, -0.10, -0.05);
    for (let f = -2; f <= 2; f++) {
      const fr = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.004, 0.032, 6)), whiteMat);
      fr.position.set(0.112 + f * 0.012, 0.425, 0.152);
      group.add(fr);
    }

    // Coal belly buttons
    for (const by of [0.38, 0.46, 0.54]) {
      const btn = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.019, 10, 8)), coalMat);
      btn.position.set(0, by, 0.178);
      group.add(btn);
    }
    // Glossy eyes with white catchlights, rosy blush, curved coal smile, ribbed carrot nose
    for (const ex of [-0.048, 0.048]) {
      const eye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.017, 10, 8)), coalMat);
      eye.position.set(ex, 0.80, 0.122);
      const glint = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.005, 6, 6)), whiteMat);
      glint.position.set(ex + 0.006, 0.807, 0.136);
      const cheek = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 8, 6)), tMat(new THREE.MeshStandardMaterial({ color: '#F69EAD', roughness: 0.82 })));
      cheek.scale.set(1.1, 0.72, 0.55);
      cheek.position.set(ex * 1.48, 0.745, 0.114);
      group.add(eye, glint, cheek);
    }
    for (let s = -2; s <= 2; s++) {
      const dot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0085, 6, 6)), coalMat);
      dot.position.set(s * 0.022, 0.708 + Math.abs(s) * Math.abs(s) * 0.004, 0.124 - Math.abs(s) * 0.008);
      group.add(dot);
    }
    const nose = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.022, 0.115, 10)), carrotMat);
    nose.rotation.x = Math.PI / 2 + 0.06;
    nose.position.set(0, 0.762, 0.172);
    group.add(nose);

    // Classic black top hat with velvet ribbon, holly leaf & twin red berries
    const hatGrp = new THREE.Group();
    hatGrp.position.set(0.01, 0.885, -0.005);
    hatGrp.rotation.z = -0.10;
    const brim = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.168, 0.168, 0.024, 22)), hatMat);
    const crown = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.115, 0.105, 0.18, 20)), hatMat);
    crown.position.y = 0.095;
    const hBand = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.110, 0.108, 0.036, 20)), redMat);
    hBand.position.y = 0.032;
    const buckle = addBox(0.030, 0.028, 0.012, 0, 0.032, 0.108, brassMat, hatGrp);
    buckle.castShadow = false;
    for (const hl of [-1, 1]) {
      const leaf = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.026, 8, 6)), hollyMat);
      leaf.scale.set(1.3, 0.55, 0.35);
      leaf.rotation.z = hl * 0.48;
      leaf.position.set(0.068 + hl * 0.024, 0.045, 0.096);
      hatGrp.add(leaf);
    }
    for (const bx of [0.062, 0.078]) {
      const berry = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 6, 6)), redMat);
      berry.position.set(bx, 0.042, 0.108);
      hatGrp.add(berry);
    }
    hatGrp.add(brim, crown, hBand);
    group.add(hatGrp);

    // Forked twig arms wearing red knitted mittens + mini candy cane in right hand!
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.018, 0.25, 8)), woodMat);
      arm.position.set(side * 0.225, 0.565, 0.015);
      arm.rotation.z = side * -1.02;
      const mitten = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.036, 10, 8)), redMat);
      mitten.scale.set(0.92, 1.15, 0.78);
      mitten.position.set(side * 0.325, 0.628, 0.025);
      const cuff = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.026, 0.010, 6, 12)), whiteMat);
      cuff.position.set(side * 0.305, 0.614, 0.022);
      cuff.rotation.y = Math.PI / 2;
      group.add(arm, mitten, cuff);
    }
    const ccMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createCandyCaneTexture('#D42C36', maxAnisotropy)), roughness: 0.28 }));
    const ccCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.325, 0.52, 0.055),
      new THREE.Vector3(0.325, 0.72, 0.055),
      new THREE.Vector3(0.345, 0.755, 0.055),
      new THREE.Vector3(0.375, 0.74, 0.055),
    ]);
    group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(ccCurve, 18, 0.011, 8, false)), ccMat));
  } else if (kind === 'xmas-gift-pile') {
    const snowBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.42, 0.46, 0.018, 22)), tMat(new THREE.MeshStandardMaterial({ color: '#F5FAFF', roughness: 0.85 })));
    snowBase.position.y = 0.009;
    group.add(snowBase);
    const boxes = [
      { x: -0.18, z: -0.06, w: 0.26, h: 0.24, d: 0.26, col: color, rib: '#F6D258', ry: 0.18 },
      { x: 0.17, z: -0.08, w: 0.28, h: 0.20, d: 0.22, col: '#2E8052', rib: '#EE4E56', ry: -0.22 },
      { x: -0.04, z: 0.19, w: 0.22, h: 0.18, d: 0.20, col: '#4A89D1', rib: '#FFFFFF', ry: 0.08 },
      { x: 0.23, z: 0.16, w: 0.16, h: 0.14, d: 0.16, col: '#F0B642', rib: '#C93038', ry: 0.42 },
      { x: -0.17, z: -0.06, y: 0.24, w: 0.18, h: 0.14, d: 0.18, col: '#F7F1E5', rib: '#D63D44', ry: -0.35 },
      { x: 0.16, z: -0.07, y: 0.20, w: 0.15, h: 0.12, d: 0.15, col: '#9B6CC4', rib: '#F7D25C', ry: 0.30 },
    ];
    for (const b of boxes) {
      const g = new THREE.Group();
      g.position.set(b.x, 0.016 + (b.y ?? 0) + b.h * 0.5, b.z);
      g.rotation.y = b.ry;
      const bMat = tMat(new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.44 }));
      const rMat = tMat(new THREE.MeshStandardMaterial({ color: b.rib, roughness: 0.28, metalness: 0.35 }));
      addRoundedBox(b.w, b.h, b.d, 0, 0, 0, bMat, 0.008, 0.003, g);
      addRoundedBox(b.w + 0.020, 0.036, b.d + 0.020, 0, b.h * 0.5 - 0.012, 0, bMat, 0.008, 0.002, g);
      addBox(b.w + 0.026, b.h + 0.010, 0.028, 0, 0, 0, rMat, g);
      addBox(0.028, b.h + 0.010, b.d + 0.026, 0, 0, 0, rMat, g);
      // Fluffy 4-loop satin bow + tiny gift tag card
      for (let l = 0; l < 4; l++) {
        const la = (l / 4) * Math.PI * 2 + 0.35;
        const loop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.028, 0.009, 8, 14)), rMat);
        loop.position.set(Math.cos(la) * 0.024, b.h * 0.5 + 0.022, Math.sin(la) * 0.024);
        loop.rotation.set(0.45, la, 0.2);
        g.add(loop);
      }
      const knot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.016, 8, 6)), rMat);
      knot.position.y = b.h * 0.5 + 0.022;
      const tag = addBox(0.044, 0.024, 0.004, b.w * 0.28, b.h * 0.5 + 0.010, b.d * 0.32, whiteMat, g);
      tag.rotation.set(-Math.PI / 2, 0, 0.4);
      g.add(knot);
      group.add(g);
    }
  } else if (kind === 'xmas-candy-lamp') {
    // Ornate North-Pole Candy-Cane Street Lantern (high craft!)
    const ironMat = tMat(new THREE.MeshStandardMaterial({ color: '#222832', roughness: 0.38, metalness: 0.65 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8B84E', roughness: 0.24, metalness: 0.78 }));
    const snowMat = tMat(new THREE.MeshStandardMaterial({ color: '#F5FAFF', roughness: 0.84 }));
    const redBowMat = tMat(new THREE.MeshStandardMaterial({ color: '#D42834', roughness: 0.58 }));
    const pineMat = tMat(new THREE.MeshStandardMaterial({ color: '#287244', roughness: 0.80 }));
    const candyMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCandyCaneTexture(color, maxAnisotropy)),
        roughness: 0.24,
        metalness: 0.08,
      })
    );
    // Stepped octagonal cast-iron plinth + brass collar + snowdrift at base
    const base1 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.145, 0.175, 0.055, 8)), ironMat);
    base1.position.y = 0.028;
    const base2 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.095, 0.135, 0.068, 8)), ironMat);
    base2.position.y = 0.088;
    const collar = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.052, 0.015, 8, 18)), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.125;
    const baseSnow = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.115, 10, 8)), snowMat);
    baseSnow.scale.set(1.2, 0.32, 0.9);
    baseSnow.position.set(0.05, 0.052, 0.04);
    group.add(base1, base2, collar, baseSnow);
    // Continuous smooth spiral-striped candy-cane pole (NO blocky cylinders!)
    const poleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.11, 0),
      new THREE.Vector3(0, 0.92, 0),
      new THREE.Vector3(0.025, 1.09, 0),
      new THREE.Vector3(0.105, 1.16, 0),
      new THREE.Vector3(0.195, 1.13, 0),
      new THREE.Vector3(0.245, 1.02, 0),
    ]);
    const poleMesh = new THREE.Mesh(tGeo(new THREE.TubeGeometry(poleCurve, 44, 0.032, 16, false)), candyMat);
    poleMesh.castShadow = castShadows;
    group.add(poleMesh);
    // Decorative brass scroll brace beneath the curve
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.028, 0.78, 0),
      new THREE.Vector3(0.115, 0.89, 0),
      new THREE.Vector3(0.105, 1.03, 0),
      new THREE.Vector3(0.185, 1.09, 0),
    ]);
    group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(scrollCurve, 22, 0.008, 8, false)), goldMat));
    // Lush velvet bow + pine sprigs + tiny brass jingle bell at the bend
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.042, 0.015, 8, 14)), redBowMat);
      loop.position.set(side * 0.044, 0.86, 0.048);
      loop.rotation.set(0.2, 0, side * 0.35);
      const tail = addRoundedBox(0.028, 0.11, 0.008, side * 0.028, 0.78, 0.052, redBowMat, 0.006, 0.002);
      tail.rotation.z = side * 0.25;
      const sprig = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.032, 0.09, 7)), pineMat);
      sprig.position.set(side * 0.052, 0.84, 0.032);
      sprig.rotation.z = side * 1.15;
      group.add(loop, sprig);
    }
    const bowKnot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.024, 10, 8)), redBowMat);
    bowKnot.position.set(0, 0.86, 0.056);
    const bell = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.016, 8, 8)), goldMat);
    bell.position.set(0, 0.822, 0.058);
    group.add(bowKnot, bell);
    // Scalloped Victorian brass bell shade & glowing warm frosted milk-glass globe
    const hanger = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.012, 0.075, 10)), goldMat);
    hanger.position.set(0.245, 0.99, 0);
    const shadeTop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.095, 0.068, 12)), ironMat);
    shadeTop.position.set(0.245, 0.94, 0);
    const shadeRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.095, 0.009, 8, 16)), goldMat);
    shadeRim.rotation.x = Math.PI / 2;
    shadeRim.position.set(0.245, 0.908, 0);
    const glowMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFF5CC', emissive: '#FFCC54', emissiveIntensity: 1.15, roughness: 0.16 }));
    const bulb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.072, 16, 14)), glowMat);
    bulb.position.set(0.245, 0.848, 0);
    const bottomCap = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.028, 0.044, 10)), goldMat);
    bottomCap.rotation.x = Math.PI;
    bottomCap.position.set(0.245, 0.768, 0);
    const shadeSnow = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.068, 10, 8)), snowMat);
    shadeSnow.scale.set(1.15, 0.35, 1.15);
    shadeSnow.position.set(0.245, 0.968, 0);
    group.add(hanger, shadeTop, shadeRim, bulb, bottomCap, shadeSnow);
    setLampLit = (lit: boolean) => {
      glowMat.emissiveIntensity = lit ? 1.15 : 0.06;
      glowMat.color.set(lit ? '#FFF5CC' : '#C8C2B6');
    };
  } else if (kind === 'xmas-sleigh-deco') {
    // Ornate miniature Santa sleigh with scrolled brass runners, curved extruded side panels, mini wreath & 2 gifts!
    const sleighMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.30, metalness: 0.10 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8B84E', roughness: 0.22, metalness: 0.84 }));
    const velvetMat = tMat(new THREE.MeshStandardMaterial({ color: '#FAF2E4', roughness: 0.86 }));
    const redBlanket = tMat(new THREE.MeshStandardMaterial({ color: '#B42632', roughness: 0.82 }));
    const pineMat = tMat(new THREE.MeshStandardMaterial({ color: '#246B3E', roughness: 0.82 }));

    // Fine double-scrolled brass runners & cross-stays
    for (const rz of [-0.185, 0.185]) {
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.39, 0.095, rz),
        new THREE.Vector3(-0.34, 0.022, rz),
        new THREE.Vector3(0.24, 0.018, rz),
        new THREE.Vector3(0.41, 0.085, rz),
        new THREE.Vector3(0.43, 0.205, rz),
        new THREE.Vector3(0.35, 0.248, rz),
        new THREE.Vector3(0.31, 0.215, rz),
      ]);
      const runner = new THREE.Mesh(tGeo(new THREE.TubeGeometry(rCurve, 34, 0.0115, 10, false)), goldMat);
      runner.castShadow = castShadows;
      group.add(runner);
      for (const lx of [-0.24, -0.02, 0.18]) {
        const strut = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.009, 0.145, 8)), goldMat);
        strut.position.set(lx, 0.092, rz);
        group.add(strut);
      }
    }
    for (const cx of [-0.22, 0.16]) {
      const stay = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.37, 8)), goldMat);
      stay.rotation.x = Math.PI / 2;
      stay.position.set(cx, 0.085, 0);
      group.add(stay);
    }

    // Sweeping curved sleigh carriage side panels (ExtrudeGeometry silhouette!)
    const sideShape = new THREE.Shape();
    sideShape.moveTo(-0.31, 0.155);
    sideShape.lineTo(0.24, 0.155);
    sideShape.quadraticCurveTo(0.34, 0.175, 0.31, 0.315);
    sideShape.quadraticCurveTo(0.26, 0.340, 0.22, 0.295);
    sideShape.quadraticCurveTo(0.04, 0.265, -0.14, 0.345);
    sideShape.quadraticCurveTo(-0.26, 0.455, -0.35, 0.435);
    sideShape.quadraticCurveTo(-0.37, 0.340, -0.31, 0.155);
    const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    sideGeo.translate(0, 0, -0.012);
    sideGeo.computeVertexNormals();
    tGeo(sideGeo);
    for (const rz of [-0.185, 0.185]) {
      const panel = new THREE.Mesh(sideGeo, sleighMat);
      panel.position.z = rz;
      panel.castShadow = castShadows;
      panel.receiveShadow = castShadows;
      group.add(panel);
      // Graceful brass upper trim molding following the top scroll
      const trimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.35, 0.436, rz),
        new THREE.Vector3(-0.24, 0.432, rz),
        new THREE.Vector3(-0.12, 0.335, rz),
        new THREE.Vector3(0.05, 0.285, rz),
        new THREE.Vector3(0.22, 0.298, rz),
        new THREE.Vector3(0.305, 0.318, rz),
      ]);
      group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(trimCurve, 26, 0.009, 8, false)), goldMat));
      // Small brass jingle bell on front scroll
      const bell = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.016, 10, 8)), goldMat);
      bell.position.set(0.31, 0.282, rz + Math.sign(rz) * 0.018);
      group.add(bell);
    }

    // Solid bottom floor, angled backrest & curved front dashboard
    addRoundedBox(0.56, 0.044, 0.37, -0.03, 0.175, 0, sleighMat, 0.012, 0.004);
    const backBoard = addRoundedBox(0.042, 0.29, 0.37, -0.31, 0.305, 0, sleighMat, 0.012, 0.004);
    backBoard.rotation.z = 0.24;
    const frontBoard = addRoundedBox(0.036, 0.175, 0.37, 0.275, 0.245, 0, sleighMat, 0.010, 0.003);
    frontBoard.rotation.z = -0.22;

    // Mini evergreen wreath medallion with tiny red bow on front dash
    const miniW = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.046, 0.013, 8, 16)), pineMat);
    miniW.rotation.y = Math.PI / 2;
    miniW.position.set(0.302, 0.252, 0);
    const miniBow = addRoundedBox(0.016, 0.022, 0.032, 0.314, 0.292, 0, redBlanket, 0.006, 0.002);
    miniBow.castShadow = false;
    group.add(miniW);

    // Tufted cream velvet cushion & folded red throw blanket
    addRoundedBox(0.46, 0.048, 0.32, -0.02, 0.218, 0, velvetMat, 0.016, 0.005);
    const blanket = addRoundedBox(0.24, 0.046, 0.31, -0.11, 0.260, 0, redBlanket, 0.018, 0.005);
    blanket.rotation.z = 0.26;
    // Two crisp ribbon-wrapped gift boxes inside
    const g1 = addRoundedBox(0.135, 0.125, 0.135, -0.10, 0.315, 0.062, tMat(new THREE.MeshStandardMaterial({ color: '#247A4B', roughness: 0.42 })), 0.006, 0.002);
    g1.rotation.y = 0.26;
    const g1RibA = addBox(0.140, 0.130, 0.018, -0.10, 0.315, 0.062, goldMat);
    g1RibA.rotation.y = 0.26;
    const g1RibB = addBox(0.018, 0.130, 0.140, -0.10, 0.315, 0.062, goldMat);
    g1RibB.rotation.y = 0.26;
    const g2 = addRoundedBox(0.108, 0.095, 0.108, 0.055, 0.285, -0.055, tMat(new THREE.MeshStandardMaterial({ color: '#F3E5C8', roughness: 0.44 })), 0.006, 0.002);
    g2.rotation.y = -0.35;
    const g2RibA = addBox(0.114, 0.100, 0.015, 0.055, 0.285, -0.055, redBlanket);
    g2RibA.rotation.y = -0.35;
    const g2RibB = addBox(0.015, 0.100, 0.114, 0.055, 0.285, -0.055, redBlanket);
    g2RibB.rotation.y = -0.35;
  } else if (kind === 'xmas-lamp-post') {
    // True Victorian Snowy Christmas Street Lantern!
    const postMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.36, metalness: 0.68 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8B84E', roughness: 0.24, metalness: 0.80 }));
    const snowMat = tMat(new THREE.MeshStandardMaterial({ color: '#F5FAFF', roughness: 0.84 }));
    const pineMat = tMat(new THREE.MeshStandardMaterial({ color: '#267242', roughness: 0.82 }));
    const redMat = tMat(new THREE.MeshStandardMaterial({ color: '#D42A36', roughness: 0.56 }));
    const paneMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFF2C0',
        emissive: '#FFC84E',
        emissiveIntensity: 1.05,
        roughness: 0.18,
        transparent: true,
        opacity: 0.90,
      })
    );
    const filMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFE894', emissiveIntensity: 1.6 }));

    // Stepped octagonal wrought-iron base + snow drift + tiny red gift & pine bed
    const b1 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.145, 0.195, 0.068, 8)), postMat);
    b1.position.y = 0.034;
    const b2 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.095, 0.140, 0.125, 8)), postMat);
    b2.position.y = 0.13;
    const b3 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.058, 0.095, 0.088, 12)), postMat);
    b3.position.y = 0.236;
    const bSnow = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.165, 0.215, 0.022, 18)), snowMat);
    bSnow.position.y = 0.011;
    // Small gift box beside base
    addRoundedBox(0.11, 0.09, 0.11, 0.125, 0.055, 0.095, redMat, 0.008, 0.002).rotation.y = 0.35;
    addBox(0.118, 0.096, 0.018, 0.125, 0.055, 0.095, goldMat).rotation.y = 0.35;
    group.add(b1, b2, b3, bSnow);

    // Fluted column with decorative brass collar rings
    const pole = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.030, 0.048, 0.96, 12)), postMat);
    pole.position.y = 0.72;
    pole.castShadow = castShadows;
    group.add(pole);
    for (const [ry, rr] of [[0.28, 0.060], [0.76, 0.046], [1.14, 0.048]] as const) {
      const ring = new THREE.Mesh(tGeo(new THREE.TorusGeometry(rr, 0.011, 8, 16)), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      group.add(ring);
    }

    // Dual S-scroll wrought-iron crossbar arms with hanging red balls & snow cap
    addBox(0.38, 0.024, 0.024, 0, 1.12, 0, postMat);
    addRoundedBox(0.36, 0.018, 0.028, 0, 1.138, 0, snowMat, 0.008, 0.002);
    for (const sx of [-1, 1]) {
      const finial = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.020, 8, 8)), goldMat);
      finial.position.set(sx * 0.20, 1.12, 0);
      const scroll = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.04, 0.98, 0),
        new THREE.Vector3(sx * 0.12, 1.02, 0),
        new THREE.Vector3(sx * 0.15, 1.11, 0),
      ]);
      group.add(finial, new THREE.Mesh(tGeo(new THREE.TubeGeometry(scroll, 14, 0.008, 6, false)), postMat));
    }

    // Lush wrapped pine wreath collar + red velvet bow + dual golden jingle bells
    const wRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.088, 0.032, 8, 18)), pineMat);
    wRing.rotation.x = Math.PI / 2;
    wRing.position.y = 0.96;
    group.add(wRing);
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.036, 0.013, 8, 12)), redMat);
      loop.position.set(side * 0.038, 0.97, 0.085);
      const bell = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 8, 8)), goldMat);
      bell.position.set(side * 0.024, 0.90, 0.088);
      group.add(loop, bell);
    }
    const knot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 8, 6)), redMat);
    knot.position.set(0, 0.97, 0.095);
    group.add(knot);

    // Detailed hexagonal Victorian lantern cage with 6 corner bars, glowing glass & filament bulb!
    const lBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.105, 0.058, 0.062, 6)), postMat);
    lBase.position.y = 1.225;
    const glassBox = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.132, 0.096, 0.25, 6)), paneMat);
    glassBox.position.y = 1.38;
    const filament = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.038, 10, 8)), filMat);
    filament.position.y = 1.385;
    group.add(lBase, glassBox, filament);
    // 6 dark wrought-iron corner struts framing the glass panes
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const barCurve = new THREE.LineCurve3(
        new THREE.Vector3(Math.cos(a) * 0.100, 1.255, Math.sin(a) * 0.100),
        new THREE.Vector3(Math.cos(a) * 0.136, 1.505, Math.sin(a) * 0.136)
      );
      group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(barCurve, 2, 0.008, 6, false)), postMat));
    }
    // Tiered pagoda roof cap, snow blanket & brass spire finial
    const roof = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.175, 0.135, 6)), postMat);
    roof.position.y = 1.568;
    const roofRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.162, 0.010, 6, 12)), goldMat);
    roofRim.rotation.x = Math.PI / 2;
    roofRim.position.y = 1.505;
    const roofSnow = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.155, 0.088, 6)), snowMat);
    roofSnow.position.y = 1.60;
    const spire = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.024, 0.095, 8)), goldMat);
    spire.position.y = 1.68;
    group.add(roof, roofRim, roofSnow, spire);
    setLampLit = (lit: boolean) => {
      paneMat.emissiveIntensity = lit ? 1.05 : 0.05;
      filMat.emissiveIntensity = lit ? 1.6 : 0;
      paneMat.color.set(lit ? '#FFF2C0' : '#9AA4B0');
    };
  } else if (kind === 'xmas-wreath') {
    // Refined natural evergreen wreath built from 72 feathery pine sprigs, tiered pinecones, delicate berries & flat satin bow!
    const pineDeep = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.62), roughness: 0.86 }));
    const pineMid = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.80 }));
    const pineLight = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.24), roughness: 0.74 }));
    const snowMat = tMat(new THREE.MeshStandardMaterial({ color: '#F6FAFF', roughness: 0.86 }));
    const ribbonMat = tMat(new THREE.MeshStandardMaterial({ color: '#C21E2A', roughness: 0.34 }));
    const berryMat = tMat(new THREE.MeshStandardMaterial({ color: '#D61E2C', roughness: 0.22 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#ECC258', roughness: 0.24, metalness: 0.80 }));
    const coneMat = tMat(new THREE.MeshStandardMaterial({ color: '#784D2C', roughness: 0.88 }));
    const bulbMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFF4BE', emissive: '#FFC24A', emissiveIntensity: 1.12, roughness: 0.14 }));

    const cy = 0.258;
    const wR = 0.176;
    const core = new THREE.Mesh(tGeo(new THREE.TorusGeometry(wR, 0.028, 10, 32)), pineDeep);
    core.position.set(0, cy, 0.036);
    core.castShadow = castShadows;
    group.add(core);

    // 72 slender tapered evergreen pine needle sprigs fanning organically outward & inward
    const sprigGeo = tGeo(new THREE.ConeGeometry(0.013, 0.072, 5));
    sprigGeo.scale(1.0, 1.0, 0.36);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const tier = i % 3;
      const radialOff = tier === 0 ? -0.018 : tier === 1 ? 0.0 : 0.018;
      const splay = tier === 0 ? -0.45 : tier === 1 ? 0.08 : 0.48;
      const sp = new THREE.Mesh(sprigGeo, tier === 0 ? pineDeep : tier === 1 ? pineMid : pineLight);
      sp.position.set(
        Math.cos(a) * (wR + radialOff),
        cy + Math.sin(a) * (wR + radialOff),
        0.048 + (tier === 2 ? 0.010 : tier === 1 ? 0.016 : 0.004)
      );
      sp.rotation.set(0.18 + (tier - 1) * 0.10, 0, a - 0.18 + splay);
      group.add(sp);
    }

    // Layered miniature pinecones, delicate holly berry triads, champagne baubles & micro lights
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.22;
      // Leave clean breathing space around the bottom ribbon bow
      if (Math.sin(a) < -0.88) continue;
      const px = Math.cos(a) * wR;
      const py = cy + Math.sin(a) * wR;
      if (i % 3 === 0) {
        const pcGrp = new THREE.Group();
        pcGrp.position.set(px, py, 0.076);
        pcGrp.rotation.set(Math.PI * 0.44, 0, a - Math.PI * 0.5);
        for (let t = 0; t < 3; t++) {
          const ring = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.016 - t * 0.003, 0.018, 7)), coneMat);
          ring.position.y = t * 0.010 - 0.008;
          pcGrp.add(ring);
        }
        group.add(pcGrp);
      } else if (i % 3 === 1) {
        for (const [ox, oy] of [[0, 0], [0.010, 0.008], [-0.009, 0.008]]) {
          const b = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0072, 8, 6)), berryMat);
          b.position.set(px + ox, py + oy, 0.080);
          group.add(b);
        }
      } else {
        const ball = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0135, 10, 8)), goldMat);
        ball.position.set(px, py, 0.078);
        group.add(ball);
      }
      if (i % 2 === 0) {
        const bulb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0068, 8, 6)), bulbMat);
        bulb.position.set(Math.cos(a + 0.24) * (wR + 0.008), cy + Math.sin(a + 0.24) * (wR + 0.008), 0.082);
        group.add(bulb);
      }
      if (i % 4 === 0) {
        const snow = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 6, 5)), snowMat);
        snow.scale.set(1.3, 0.42, 0.42);
        snow.position.set(Math.cos(a - 0.14) * (wR + 0.014), cy + Math.sin(a - 0.14) * (wR + 0.014), 0.072);
        snow.rotation.z = a;
        group.add(snow);
      }
    }

    // Crisp flat sculpted satin ribbon bow with swallowtail ends at bottom center
    const bowY = 0.088;
    const knot = addRoundedBox(0.032, 0.026, 0.020, 0, bowY, 0.086, ribbonMat, 0.008, 0.002);
    knot.castShadow = false;
    const loopShape = new THREE.Shape();
    loopShape.moveTo(0, -0.006);
    loopShape.bezierCurveTo(0.042, -0.032, 0.072, -0.016, 0.072, 0.010);
    loopShape.bezierCurveTo(0.072, 0.034, 0.036, 0.032, 0, 0.008);
    const loopGeo = new THREE.ExtrudeGeometry(loopShape, { depth: 0.007, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 });
    tGeo(loopGeo);
    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.011, 0);
    tailShape.lineTo(0.011, 0);
    tailShape.lineTo(0.018, -0.095);
    tailShape.lineTo(0, -0.076);
    tailShape.lineTo(-0.018, -0.095);
    tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.004, bevelEnabled: false });
    tGeo(tailGeo);
    for (const s of [-1, 1]) {
      const lp = new THREE.Mesh(loopGeo, ribbonMat);
      lp.position.set(s * 0.006, bowY, 0.080);
      lp.scale.x = s;
      lp.rotation.z = s * 0.14;
      group.add(lp);
      const tl = new THREE.Mesh(tailGeo, ribbonMat);
      tl.position.set(s * 0.014, bowY - 0.006, 0.076);
      tl.rotation.z = s * 0.24;
      group.add(tl);
    }
    tickInteractive = (elapsed: number) => {
      bulbMat.emissiveIntensity = 0.96 + 0.26 * Math.sin(elapsed * 2.9);
    };
  } else if (kind === 'xmas-stockings') {
    const pineMat = tMat(new THREE.MeshStandardMaterial({ color: '#2A7A46', roughness: 0.80 }));
    const cuffMat = tMat(new THREE.MeshStandardMaterial({ color: '#FAF6EE', roughness: 0.90 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8B84E', roughness: 0.26, metalness: 0.75 }));
    addRoundedBox(0.82, 0.052, 0.058, 0, 0.39, 0.032, woodMat, 0.012, 0.004);
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.028, 6, 6)), pineMat);
      sp.position.set(-0.32 + i * 0.092, 0.422, 0.045);
      group.add(sp);
    }
    const socks = [
      { col: color, heel: '#FFF4E0', extra: 'candy' },
      { col: '#2E8052', heel: '#D42E3A', extra: 'bell' },
      { col: '#4A82C8', heel: '#F5C445', extra: 'candy' },
    ];
    for (let i = 0; i < 3; i++) {
      const sx = (i - 1) * 0.24;
      const sm = tMat(new THREE.MeshStandardMaterial({ color: socks[i].col, roughness: 0.84 }));
      const hm = tMat(new THREE.MeshStandardMaterial({ color: socks[i].heel, roughness: 0.84 }));
      // Brass hook
      const hook = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.05, 8)), goldMat);
      hook.position.set(sx, 0.37, 0.056);
      group.add(hook);
      addRoundedBox(0.122, 0.064, 0.052, sx, 0.31, 0.052, cuffMat, 0.016, 0.004).castShadow = castShadows;
      addRoundedBox(0.104, 0.205, 0.044, sx, 0.19, 0.050, sm, 0.014, 0.004);
      addRoundedBox(0.152, 0.074, 0.044, sx + 0.032, 0.092, 0.050, sm, 0.018, 0.004);
      // Contrasting heel & toe patches
      addRoundedBox(0.048, 0.052, 0.048, sx - 0.026, 0.096, 0.050, hm, 0.014, 0.003);
      addRoundedBox(0.050, 0.064, 0.048, sx + 0.088, 0.092, 0.050, hm, 0.016, 0.003);
      if (socks[i].extra === 'candy') {
        const ccMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createCandyCaneTexture('#D42C36', maxAnisotropy)), roughness: 0.3 }));
        const cc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx - 0.018, 0.32, 0.054),
          new THREE.Vector3(sx - 0.022, 0.39, 0.058),
          new THREE.Vector3(sx - 0.004, 0.415, 0.058),
        ]);
        group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(cc, 12, 0.011, 8, false)), ccMat));
      } else {
        const bell = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 8, 8)), goldMat);
        bell.position.set(sx, 0.278, 0.078);
        group.add(bell);
      }
    }
  } else if (kind === 'xmas-garland') {
    // Lush continuous double-swag evergreen pine garland (zero spiky cones, real flowing pine rope + satin bows!)
    const pineDeep = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.66), roughness: 0.84 }));
    const pineMid = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.78 }));
    const pineLight = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.24), roughness: 0.72 }));
    const ribbonMat = tMat(new THREE.MeshStandardMaterial({ color: '#C81E2A', roughness: 0.36 }));
    const berryMat = tMat(new THREE.MeshStandardMaterial({ color: '#DC202E', roughness: 0.22 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#F0C44B', roughness: 0.22, metalness: 0.82 }));
    const bulbMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFF0A8', emissive: '#FFBE42', emissiveIntensity: 1.15, roughness: 0.14 }));

    const gCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, 0.28, 0.048),
      new THREE.Vector3(-0.31, 0.135, 0.068),
      new THREE.Vector3(0, 0.265, 0.056),
      new THREE.Vector3(0.31, 0.135, 0.068),
      new THREE.Vector3(0.62, 0.28, 0.048),
    ]);
    // Smooth thick evergreen rope core connecting both swags cleanly
    const ropeCore = new THREE.Mesh(tGeo(new THREE.TubeGeometry(gCurve, 40, 0.032, 10, false)), pineDeep);
    group.add(ropeCore);

    // 46 dense soft flattened pine sprays hugging the rope along its natural tangent
    const sprigGeo = tGeo(new THREE.SphereGeometry(0.022, 6, 5));
    for (let i = 0; i <= 46; i++) {
      const t = i / 46;
      const p = gCurve.getPoint(t);
      const tan = gCurve.getTangent(t);
      const ang = Math.atan2(tan.y, tan.x);
      for (const side of [-1, 1]) {
        const sp = new THREE.Mesh(sprigGeo, (i + (side > 0 ? 1 : 0)) % 3 === 0 ? pineLight : pineMid);
        sp.scale.set(1.9, 0.52, 0.42);
        sp.position.set(p.x, p.y + side * 0.020, p.z + 0.018);
        sp.rotation.z = ang + side * 0.58;
        group.add(sp);
      }
      if (i % 4 === 2) {
        const bulb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.010, 8, 6)), bulbMat);
        bulb.position.set(p.x, p.y - 0.022, p.z + 0.044);
        group.add(bulb);
      }
      if (i % 6 === 3) {
        const gBall = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.015, 8, 6)), goldMat);
        gBall.position.set(p.x, p.y - 0.014, p.z + 0.040);
        group.add(gBall);
      }
      if (i % 5 === 1) {
        for (const [ox, oy] of [[0, 0], [0.011, 0.008]]) {
          const berry = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0085, 6, 5)), berryMat);
          berry.position.set(p.x + ox, p.y + 0.014 + oy, p.z + 0.040);
          group.add(berry);
        }
      }
    }

    // 3 sculpted satin velvet ribbon bows with flowing curved tails at mounting peaks
    for (const [bx, by] of [[-0.58, 0.28], [0, 0.268], [0.58, 0.28]]) {
      const knot = addRoundedBox(0.036, 0.030, 0.024, bx, by, 0.092, ribbonMat, 0.012, 0.003);
      knot.castShadow = false;
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.034, 10, 8)), ribbonMat);
        wing.scale.set(1.25, 0.66, 0.42);
        wing.position.set(bx + s * 0.040, by + 0.004, 0.088);
        wing.rotation.z = s * 0.22;
        group.add(wing);
        const tCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx + s * 0.010, by - 0.008, 0.086),
          new THREE.Vector3(bx + s * 0.024, by - 0.042, 0.088),
          new THREE.Vector3(bx + s * 0.034, by - 0.074, 0.084),
        ]);
        const tail = new THREE.Mesh(tGeo(new THREE.TubeGeometry(tCurve, 8, 0.0085, 6, false)), ribbonMat);
        tail.scale.set(1.2, 1.0, 0.42);
        group.add(tail);
      }
    }
    tickInteractive = (elapsed: number) => {
      bulbMat.emissiveIntensity = 0.90 + 0.35 * Math.sin(elapsed * 3.4);
    };
  } else if (kind === 'xmas-star-top') {
    const goldFrame = tMat(new THREE.MeshStandardMaterial({ color: '#E8B84E', roughness: 0.22, metalness: 0.82 }));
    const starMat = tMat(new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.05, roughness: 0.18 }));
    // Double-layered 8-point Moravian/Bethlehem star with gold frame & glowing core
    const makeStarGeo = (outerR: number, innerR: number, pts: number, depth: number) => {
      const sh = new THREE.Shape();
      for (let i = 0; i < pts * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / pts + Math.PI / 2;
        if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.007, bevelSegments: 2 });
      geo.center();
      return geo;
    };
    const outerStar = new THREE.Mesh(tGeo(makeStarGeo(0.20, 0.068, 8, 0.024)), goldFrame);
    outerStar.position.set(0, 0.22, 0.032);
    const innerStar = new THREE.Mesh(tGeo(makeStarGeo(0.155, 0.056, 8, 0.032)), starMat);
    innerStar.rotation.z = Math.PI / 8;
    innerStar.position.set(0, 0.22, 0.038);
    group.add(outerStar, innerStar);
    setLampLit = (lit: boolean) => {
      starMat.emissiveIntensity = lit ? 1.1 : 0.08;
    };
  } else if (kind === 'xmas-fairy-lights') {
    const copperMat = tMat(new THREE.MeshStandardMaterial({ color: '#B87A4B', roughness: 0.36, metalness: 0.65 }));
    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.64, 0.24, 0.028),
      new THREE.Vector3(-0.32, 0.08, 0.038),
      new THREE.Vector3(0, 0.22, 0.032),
      new THREE.Vector3(0.32, 0.08, 0.038),
      new THREE.Vector3(0.64, 0.24, 0.028),
    ]);
    group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(fCurve, 28, 0.0045, 6, false)), copperMat));
    const bulbCols = [color, '#80D8FF', '#FF9AB8', '#FFE488', '#A5F0B0'];
    const mats = bulbCols.map((hex) => tMat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 1.0, roughness: 0.16 })));
    for (let i = 0; i < 11; i++) {
      const p = fCurve.getPoint(i / 10);
      const sock = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.018, 8)), brassMat);
      sock.position.set(p.x, p.y - 0.014, p.z + 0.012);
      const bulb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.024, 10, 8)), mats[i % mats.length]);
      bulb.scale.set(0.82, 1.28, 0.82);
      bulb.position.set(p.x, p.y - 0.044, p.z + 0.012);
      group.add(sock, bulb);
    }
    let lightsOn = true;
    setLampLit = (lit: boolean) => {
      lightsOn = lit;
      for (const m of mats) m.emissiveIntensity = lit ? 1.0 : 0.05;
    };
    tickInteractive = (elapsed: number) => {
      if (!lightsOn) return;
      for (let i = 0; i < mats.length; i++) {
        mats[i].emissiveIntensity = 0.50 + 0.52 * (0.5 + 0.5 * Math.sin(elapsed * 3.8 + i * 1.1));
      }
    };
  } else if (kind === 'xmas-reindeer-fig') {
    const figMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.78 }));
    const redMat = tMat(new THREE.MeshStandardMaterial({ color: '#D42A36', roughness: 0.52 }));
    const plinth = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.102, 0.118, 0.032, 18)), darkTrimMat);
    plinth.position.y = 0.016;
    const pRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.102, 0.006, 6, 18)), brassMat);
    pRim.rotation.x = Math.PI / 2;
    pRim.position.y = 0.032;
    const body = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.038, 0.105, 8, 12)), figMat);
    body.rotation.z = Math.PI / 2 - 0.08;
    body.position.set(0, 0.155, 0);
    const neck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.028, 0.098, 10)), figMat);
    neck.position.set(0.058, 0.215, 0);
    neck.rotation.z = -0.34;
    const collar = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.024, 0.006, 6, 12)), redMat);
    collar.position.set(0.052, 0.195, 0);
    collar.rotation.set(Math.PI / 2, 0, -0.34);
    const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.029, 12, 10)), figMat);
    head.scale.set(1.38, 0.90, 0.85);
    head.position.set(0.088, 0.262, 0);
    const tail = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.016, 8, 6)), figMat);
    tail.position.set(-0.082, 0.168, 0);
    for (const [lx, lz, rz] of [[-0.054, -0.020, 0.12], [-0.054, 0.020, -0.06], [0.052, -0.020, -0.18], [0.052, 0.020, 0.05]]) {
      const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.006, 0.125, 8)), figMat);
      leg.position.set(lx, 0.088, lz);
      leg.rotation.z = rz;
      group.add(leg);
    }
    // Branching multi-tine golden antlers
    for (const az of [-0.020, 0.020]) {
      const ant = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.004, 0.006, 0.088, 6)), figMat);
      ant.position.set(0.072, 0.312, az);
      ant.rotation.x = az > 0 ? 0.38 : -0.38;
      const tine = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.003, 0.004, 0.042, 6)), figMat);
      tine.position.set(0.084, 0.318, az * 1.45);
      tine.rotation.set(az > 0 ? 0.65 : -0.65, 0, -0.42);
      group.add(ant, tine);
    }
    group.add(plinth, pRim, body, neck, collar, head, tail);
  } else if (kind === 'xmas-snow-globe') {
    const walnutMat = tMat(new THREE.MeshStandardMaterial({ color: '#4B2F22', roughness: 0.42, metalness: 0.08 }));
    const winGlowMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFEBA8', emissive: '#FFBB44', emissiveIntensity: 1.45 }));
    const snowMat = tMat(new THREE.MeshStandardMaterial({ color: '#F9FBFF', roughness: 0.68 }));
    const roofRedMat = tMat(new THREE.MeshStandardMaterial({ color: '#BE343E', roughness: 0.56 }));

    // Stepped turned wooden heirloom base + double brass collar + nameplate
    const foot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.114, 0.124, 0.018, 28)), walnutMat);
    foot.position.y = 0.009;
    const base = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.094, 0.112, 0.056, 28)), walnutMat);
    base.position.y = 0.046;
    const neck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.096, 0.092, 0.014, 28)), walnutMat);
    neck.position.y = 0.080;
    const brassBot = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.111, 0.0045, 8, 28)), brassMat);
    brassBot.rotation.x = Math.PI / 2;
    brassBot.position.y = 0.019;
    const goldBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.095, 0.006, 8, 28)), brassMat);
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = 0.084;
    const plaque = addRoundedBox(0.064, 0.022, 0.006, 0, 0.046, 0.104, brassMat, 0.003, 0.001);
    plaque.castShadow = false;

    // Fluffy mounded snow landscape inside dome
    const snowFloor = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.089, 0.087, 0.016, 24)), snowMat);
    snowFloor.position.y = 0.091;
    const snowDrift = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.052, 16, 10)), snowMat);
    snowDrift.scale.set(1.2, 0.24, 0.9);
    snowDrift.position.set(-0.024, 0.098, -0.012);

    // Cozy miniature snowy cottage with pitched roof, snow cap, chimney, door & warm lit windows
    const cottage = new THREE.Group();
    cottage.position.set(-0.028, 0.099, -0.014);
    const walls = addRoundedBox(0.048, 0.036, 0.042, 0, 0.018, 0, tMat(new THREE.MeshStandardMaterial({ color: '#F0E5D2', roughness: 0.72 })), 0.003, 0.001, cottage);
    walls.castShadow = false;
    const roof = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.040, 0.030, 4)), roofRedMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.050;
    const roofSnow = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.042, 0.014, 4)), snowMat);
    roofSnow.rotation.y = Math.PI / 4;
    roofSnow.position.y = 0.059;
    const chimney = addBox(0.010, 0.022, 0.010, 0.014, 0.052, -0.006, tMat(new THREE.MeshStandardMaterial({ color: '#9C5A48', roughness: 0.85 })), cottage);
    chimney.castShadow = false;
    const door = addBox(0.012, 0.020, 0.004, -0.008, 0.010, 0.021, tMat(new THREE.MeshStandardMaterial({ color: '#6E3B28', roughness: 0.7 })), cottage);
    door.castShadow = false;
    const winF = addBox(0.013, 0.013, 0.004, 0.010, 0.020, 0.021, winGlowMat, cottage);
    winF.castShadow = false;
    const winS = addBox(0.004, 0.013, 0.013, -0.024, 0.020, 0.002, winGlowMat, cottage);
    winS.castShadow = false;
    cottage.add(roof, roofSnow);

    // 3-tier frosted pine tree + tiny gold star
    const pine = new THREE.Group();
    pine.position.set(0.038, 0.098, -0.018);
    const trunk = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.006, 0.018, 8)), walnutMat);
    trunk.position.y = 0.009;
    const pineMat = tMat(new THREE.MeshStandardMaterial({ color: '#246B3E', roughness: 0.78 }));
    for (let ti = 0; ti < 3; ti++) {
      const cone = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.026 - ti * 0.006, 0.032 - ti * 0.004, 10)), pineMat);
      cone.position.y = 0.026 + ti * 0.019;
      const cap = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.024 - ti * 0.006, 0.008, 10)), snowMat);
      cap.position.y = 0.036 + ti * 0.019;
      pine.add(cone, cap);
    }
    const treeStar = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.006, 0)), brassMat);
    treeStar.position.y = 0.080;
    pine.add(trunk, treeStar);

    // Adorable miniature snowman with red scarf, carrot nose & top hat
    const snowman = new THREE.Group();
    snowman.position.set(0.016, 0.099, 0.030);
    const sBot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.015, 10, 8)), snowMat);
    sBot.position.y = 0.012;
    const sTop = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.010, 10, 8)), snowMat);
    sTop.position.y = 0.031;
    const scarf = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.0095, 0.0026, 6, 12)), roofRedMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.023;
    const hatBrim = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.0025, 10)), darkTrimMat);
    hatBrim.position.y = 0.040;
    const hatTop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0065, 0.007, 0.010, 10)), darkTrimMat);
    hatTop.position.y = 0.046;
    const nose = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.0022, 0.008, 6)), tMat(new THREE.MeshStandardMaterial({ color: '#F07C28', roughness: 0.6 })));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.031, 0.012);
    snowman.add(sBot, sTop, scarf, hatBrim, hatTop, nose);

    // Multi-depth drifting snowflakes animated smoothly
    const flakeGrp = new THREE.Group();
    flakeGrp.position.y = 0.165;
    const flakes: Array<{ mesh: THREE.Mesh; speed: number; baseY: number; phase: number }> = [];
    for (let i = 0; i < 34; i++) {
      const a = i * 2.39996;
      const r = 0.016 + ((i * 19) % 100) / 100 * 0.068;
      const baseY = -0.056 + ((i * 31) % 100) / 100 * 0.125;
      const f = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0022 + (i % 3) * 0.0009, 4, 4)), snowMat);
      f.position.set(Math.cos(a) * r, baseY, Math.sin(a) * r);
      flakeGrp.add(f);
      flakes.push({ mesh: f, speed: 0.018 + (i % 4) * 0.007, baseY, phase: i * 0.7 });
    }

    // Ultra-clear glossy crystal glass dome
    const domeMat = tMat(new THREE.MeshPhysicalMaterial({
      color: '#F4FAFF',
      transparent: true,
      opacity: 0.20,
      roughness: 0.04,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false,
    }));
    const dome = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.106, 28, 22)), domeMat);
    dome.position.y = 0.168;
    dome.renderOrder = 3;

    // Subtle crisp glass rim specular reflection ring
    const glint = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.072, 0.0022, 6, 24, Math.PI * 0.55)),
      tMat(new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.55, depthWrite: false }))
    );
    glint.position.set(-0.022, 0.212, 0.072);
    glint.rotation.set(0.32, -0.45, 0.9);
    glint.renderOrder = 4;

    group.add(foot, base, neck, brassBot, goldBand, snowFloor, snowDrift, cottage, pine, snowman, flakeGrp, dome, glint);
    tickInteractive = (elapsed: number) => {
      flakeGrp.rotation.y = elapsed * 0.28;
      for (const fl of flakes) {
        const y = 0.068 - (((0.068 - fl.baseY) + elapsed * fl.speed) % 0.128);
        fl.mesh.position.y = y;
      }
    };
  } else if (kind === 'xmas-santa-plush') {
    // Detailed Chibi Santa Claus Plush with arms, mittens, fur coat placket, mustache, rosy cheeks & separate gift sack!
    const coatMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.78 }));
    const furMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.90 }));
    const skinMat = tMat(new THREE.MeshStandardMaterial({ color: '#F6C6AA', roughness: 0.74 }));
    const blushMat = tMat(new THREE.MeshStandardMaterial({ color: '#F0908E', roughness: 0.80 }));
    const bootMat = tMat(new THREE.MeshStandardMaterial({ color: '#262020', roughness: 0.52 }));
    const sackMat = tMat(new THREE.MeshStandardMaterial({ color: '#A87644', roughness: 0.86 }));
    const giftGreen = tMat(new THREE.MeshStandardMaterial({ color: '#2F884A', roughness: 0.38 }));
    const giftGold = tMat(new THREE.MeshStandardMaterial({ color: '#F2C448', roughness: 0.25, metalness: 0.78 }));

    // Cozy slightly shifted left so Santa & gift sack balance cleanly together
    const santaGrp = new THREE.Group();
    santaGrp.position.x = -0.048;

    // Cuffed black boots resting firmly on floor
    for (const bx of [-0.048, 0.048]) {
      const boot = addRoundedBox(0.052, 0.038, 0.072, bx, 0.019, 0.024, bootMat, 0.016, 0.004, santaGrp);
      boot.castShadow = castShadows;
      const bCuff = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.016, 12)), furMat);
      bCuff.position.set(bx, 0.042, 0.010);
      santaGrp.add(bCuff);
    }

    // Plump velvet coat body + fur hem + center fur placket + leather belt & gold buckle
    const body = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.104, 18, 14)), coatMat);
    body.scale.set(1.04, 0.96, 0.96);
    body.position.y = 0.118;
    const furHem = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.094, 0.020, 10, 22)), furMat);
    furHem.rotation.x = Math.PI / 2;
    furHem.position.y = 0.058;
    const placket = addRoundedBox(0.026, 0.132, 0.022, 0, 0.120, 0.094, furMat, 0.008, 0.003, santaGrp);
    placket.castShadow = false;
    const belt = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.098, 0.014, 8, 22)), bootMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.106;
    const buckle = addRoundedBox(0.040, 0.032, 0.018, 0, 0.106, 0.106, giftGold, 0.004, 0.002, santaGrp);
    buckle.castShadow = false;
    const innerBuckle = addBox(0.022, 0.016, 0.020, 0, 0.106, 0.107, bootMat, santaGrp);
    innerBuckle.castShadow = false;

    // Plump arms with fluffy cuffs & cheerful mittens
    for (const s of [-1, 1]) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.090, 0.156, 0.008),
        new THREE.Vector3(s * 0.126, 0.122, 0.028),
        new THREE.Vector3(s * 0.118, 0.092, 0.046),
      ]);
      santaGrp.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(armCurve, 10, 0.026, 10, false)), coatMat));
      const cuff = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.025, 0.009, 8, 12)), furMat);
      cuff.position.set(s * 0.120, 0.096, 0.044);
      cuff.rotation.x = Math.PI * 0.4;
      const mitten = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 10, 8)), bootMat);
      mitten.position.set(s * 0.118, 0.082, 0.052);
      santaGrp.add(cuff, mitten);
    }

    // Sweet head + rosy cheeks + glossy eyes with catchlights + layered beard & handlebar mustache!
    const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.072, 18, 16)), skinMat);
    head.position.y = 0.236;
    for (const [bx, by, bz, br] of [
      [0, 0.188, 0.048, 0.054],
      [-0.038, 0.198, 0.038, 0.034],
      [0.038, 0.198, 0.038, 0.034],
      [-0.024, 0.172, 0.056, 0.026],
      [0.024, 0.172, 0.056, 0.026],
    ]) {
      const bf = new THREE.Mesh(tGeo(new THREE.SphereGeometry(br, 10, 8)), furMat);
      bf.position.set(bx, by, bz);
      santaGrp.add(bf);
    }
    for (const s of [-1, 1]) {
      const stache = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 8, 6)), furMat);
      stache.scale.set(1.45, 0.56, 0.65);
      stache.position.set(s * 0.022, 0.214, 0.068);
      stache.rotation.z = s * -0.25;
      const cheek = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.015, 8, 6)), blushMat);
      cheek.scale.set(1.0, 0.72, 0.45);
      cheek.position.set(s * 0.042, 0.228, 0.060);
      const eye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0085, 8, 6)), bootMat);
      eye.position.set(s * 0.024, 0.248, 0.066);
      const shine = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0032, 6, 5)), furMat);
      shine.position.set(s * 0.024 + 0.003, 0.251, 0.073);
      santaGrp.add(stache, cheek, eye, shine);
    }
    const sNose = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 10, 8)), tMat(new THREE.MeshStandardMaterial({ color: '#E86E6A', roughness: 0.48 })));
    sNose.position.set(0, 0.228, 0.074);

    // Floppy velvet Santa hat with fluffy fur cuff & round pom-pom
    const hatBrim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.070, 0.021, 10, 22)), furMat);
    hatBrim.rotation.x = Math.PI / 2;
    hatBrim.position.y = 0.278;
    const hatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.285, 0),
      new THREE.Vector3(0.012, 0.342, -0.010),
      new THREE.Vector3(0.056, 0.368, -0.018),
      new THREE.Vector3(0.088, 0.326, -0.014),
    ]);
    const hatSegs = 14;
    const hatRadial = 10;
    const hatCone = new THREE.Mesh(tGeo(new THREE.TubeGeometry(hatCurve, hatSegs, 0.056, hatRadial, false)), coatMat);
    // Smooth exact ring-by-ring taper from brim (1.0) down to tip (0.20)
    const hp = hatCone.geometry.attributes.position as THREE.BufferAttribute;
    const ringStride = hatRadial + 1;
    for (let r = 0; r <= hatSegs; r++) {
      const u = r / hatSegs;
      const centerPt = hatCurve.getPointAt(u);
      const sc = 1.0 - u * 0.78;
      for (let j = 0; j < ringStride; j++) {
        const idx = r * ringStride + j;
        if (idx >= hp.count) break;
        hp.setXYZ(
          idx,
          centerPt.x + (hp.getX(idx) - centerPt.x) * sc,
          centerPt.y + (hp.getY(idx) - centerPt.y) * sc,
          centerPt.z + (hp.getZ(idx) - centerPt.z) * sc
        );
      }
    }
    hatCone.geometry.computeVertexNormals();
    const pom = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.023, 10, 8)), furMat);
    pom.position.set(0.090, 0.318, -0.014);
    santaGrp.add(body, furHem, belt, head, sNose, hatBrim, hatCone, pom);
    group.add(santaGrp);

    // Tied Gift Sack standing CLEANLY BESIDE Santa (zero clipping into his coat!)
    const sackGrp = new THREE.Group();
    sackGrp.position.set(0.168, 0, 0.012);
    const sackBase = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.068, 14, 12)), sackMat);
    sackBase.scale.set(1.0, 1.08, 0.94);
    sackBase.position.y = 0.068;
    const sackTie = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.032, 0.007, 8, 16)), giftGold);
    sackTie.rotation.x = Math.PI / 2;
    sackTie.position.y = 0.128;
    const sackRuffle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.046, 0.026, 0.032, 12)), sackMat);
    sackRuffle.position.y = 0.144;
    // Cute green wrapped mini gift box peeking out from the open sack neck!
    const peekGift = addRoundedBox(0.040, 0.042, 0.040, 0.008, 0.164, 0, giftGreen, 0.005, 0.002, sackGrp);
    peekGift.rotation.set(0.16, 0.42, -0.22);
    const peekRibbon = addBox(0.042, 0.044, 0.009, 0.008, 0.164, 0, giftGold, sackGrp);
    peekRibbon.rotation.set(0.16, 0.42, -0.22);
    sackGrp.add(sackBase, sackTie, sackRuffle);
    group.add(sackGrp);
  } else if (kind === 'xmas-candle-set') {
    const trayMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createPorcelainPlateTexture('#F6F1E6', maxAnisotropy)),
        roughness: 0.24,
        metalness: 0.08,
      })
    );
    const goldRimMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8BE52', roughness: 0.24, metalness: 0.80 }));
    const trayProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.118, 0.0),
      new THREE.Vector2(0.148, 0.018),
      new THREE.Vector2(0.152, 0.028),
      new THREE.Vector2(0.138, 0.028),
      new THREE.Vector2(0.114, 0.014),
    ];
    group.add(new THREE.Mesh(tGeo(new THREE.LatheGeometry(trayProfile, 28)), trayMat));
    const plateDisc = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.136, 26)), trayMat);
    plateDisc.rotation.x = -Math.PI / 2;
    plateDisc.position.y = 0.018;
    const trayRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.145, 0.006, 8, 28)), goldRimMat);
    trayRim.rotation.x = Math.PI / 2;
    trayRim.position.y = 0.028;
    group.add(plateDisc, trayRim);

    const flameOuterMat = tMat(new THREE.MeshBasicMaterial({ color: '#FF9B24', transparent: true, opacity: 0.88 }));
    const flameCoreMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFF6C8' }));
    const glowHaloMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFBE42', transparent: true, opacity: 0.22, depthWrite: false }));
    const wickMat = tMat(new THREE.MeshStandardMaterial({ color: '#2B221E', roughness: 0.9 }));
    const pineMat = tMat(new THREE.MeshStandardMaterial({ color: '#22663B', roughness: 0.78 }));
    const pineLightMat = tMat(new THREE.MeshStandardMaterial({ color: '#38864E', roughness: 0.72 }));
    const berryMat = tMat(new THREE.MeshStandardMaterial({ color: '#D41E2C', roughness: 0.22 }));
    const pineconeMat = tMat(new THREE.MeshStandardMaterial({ color: '#6E4528', roughness: 0.88 }));

    const flameGroups: THREE.Group[] = [];
    for (const [cx, cz, ch, cCol] of [[-0.044, -0.024, 0.162, color], [0.046, -0.028, 0.120, '#F7EFE0'], [0.004, 0.052, 0.088, '#266E3E']] as const) {
      const dish = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.030, 0.010, 18)), goldRimMat);
      dish.position.set(cx, 0.023, cz);
      const waxMat = tMat(new THREE.MeshStandardMaterial({ color: cCol, roughness: 0.44 }));
      const waxCol = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.027, 0.029, ch, 18)), waxMat);
      waxCol.position.set(cx, 0.028 + ch * 0.5, cz);
      // Melted glossy rim collar + drips
      const waxPool = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.023, 0.005, 8, 18)), waxMat);
      waxPool.rotation.x = Math.PI / 2;
      waxPool.position.set(cx, 0.028 + ch, cz);
      for (const [ang, len] of [[0.4, 0.038], [2.4, 0.024]]) {
        const drip = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.004, len, 4, 6)), waxMat);
        drip.position.set(cx + Math.cos(ang) * 0.027, 0.028 + ch - len * 0.52, cz + Math.sin(ang) * 0.027);
        group.add(drip);
      }
      const wick = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0018, 0.0018, 0.014, 6)), wickMat);
      wick.position.set(cx, 0.028 + ch + 0.006, cz);

      const fGrp = new THREE.Group();
      fGrp.position.set(cx, 0.028 + ch + 0.011, cz);
      const outer = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.010, 0.034, 10)), flameOuterMat);
      outer.position.y = 0.016;
      const bulb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.010, 10, 8)), flameOuterMat);
      bulb.scale.set(1, 0.9, 1);
      bulb.position.y = 0.006;
      const core = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.006, 8, 6)), flameCoreMat);
      core.scale.set(0.85, 1.55, 0.85);
      core.position.y = 0.009;
      const halo = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.034, 10, 8)), glowHaloMat);
      halo.position.y = 0.014;
      fGrp.add(outer, bulb, core, halo);
      group.add(dish, waxCol, waxPool, wick, fGrp);
      flameGroups.push(fGrp);
    }
    // Layered radiating pine needle sprigs + holly berry clusters + tiny pinecones
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 0.098 + (i % 2) * 0.012;
      const sprig = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 6, 5)), i % 2 === 0 ? pineMat : pineLightMat);
      sprig.scale.set(2.1, 0.36, 0.68);
      sprig.position.set(Math.cos(a) * r, 0.028, Math.sin(a) * r);
      sprig.rotation.set(0, -a + 0.25, 0.22);
      group.add(sprig);
      if (i % 3 === 0) {
        for (const [dr, da] of [[0, 0], [0.010, 0.14], [-0.008, 0.16]]) {
          const b = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0085, 8, 6)), berryMat);
          b.position.set(Math.cos(a + da) * (0.102 + dr), 0.038 + (dr === 0 ? 0.005 : 0), Math.sin(a + da) * (0.102 + dr));
          group.add(b);
        }
      }
      if (i === 4 || i === 11) {
        const cone = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.016, 0.030, 8)), pineconeMat);
        cone.position.set(Math.cos(a) * 0.106, 0.038, Math.sin(a) * 0.106);
        cone.rotation.set(0.55, -a, 0.65);
        group.add(cone);
      }
    }
    tickInteractive = (elapsed: number) => {
      flameGroups.forEach((fg, idx) => {
        const s = 0.94 + 0.10 * Math.sin(elapsed * 9.0 + idx * 1.9);
        fg.scale.set(1.0 - (s - 1) * 0.4, s, 1.0 - (s - 1) * 0.4);
        fg.rotation.z = Math.sin(elapsed * 6.5 + idx * 2.3) * 0.08;
      });
    };
  } else if (kind === 'xmas-mini-tree') {
    // Charming upright multi-tier miniature tabletop spruce (fixed upright cones, zero inverted umbrella!)
    const potMat = tMat(new THREE.MeshStandardMaterial({ color: '#B82834', roughness: 0.32, metalness: 0.06 }));
    const soilMat = tMat(new THREE.MeshStandardMaterial({ color: '#4A3122', roughness: 0.92 }));
    const trunkMat = tMat(new THREE.MeshStandardMaterial({ color: '#684428', roughness: 0.88 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#F2C64C', roughness: 0.22, metalness: 0.84 }));
    const redMat = tMat(new THREE.MeshStandardMaterial({ color: '#E02A36', roughness: 0.24 }));
    const bulbMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFF0A8', emissive: '#FFBE42', emissiveIntensity: 1.15 }));
    const snowMat = tMat(new THREE.MeshStandardMaterial({ color: '#F7FBFF', roughness: 0.86 }));
    const pineDark = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.78), roughness: 0.80 }));
    const pineMid = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.74 }));

    // Glazed ceramic pot with gold rim, waist band & soil bed
    const pot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.076, 0.056, 0.098, 22)), potMat);
    pot.position.y = 0.049;
    const potRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.076, 0.006, 8, 22)), goldMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.098;
    const potBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.066, 0.006, 8, 22)), goldMat);
    potBand.rotation.x = Math.PI / 2;
    potBand.position.y = 0.058;
    const soil = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.072, 18)), soilMat);
    soil.rotation.x = -Math.PI / 2;
    soil.position.y = 0.096;
    const trunk = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.015, 0.018, 0.068, 10)), trunkMat);
    trunk.position.y = 0.118;
    group.add(pot, potRim, potBand, soil, trunk);

    // Full upright layered scalloped spruce bough tiers (tips pointing UP & skirts flaring gently OUTWARD!)
    const tiers: Array<[number, number, number, number]> = [
      [0.172, 0.128, 0.120, 10],
      [0.242, 0.104, 0.112, 9],
      [0.308, 0.078, 0.100, 8],
      [0.362, 0.052, 0.086, 6],
    ];
    tiers.forEach(([ty, tr, th, cnt], ti) => {
      const cone = new THREE.Mesh(tGeo(new THREE.ConeGeometry(tr, th, 16)), ti % 2 === 0 ? pineDark : pineMid);
      cone.position.y = ty;
      cone.castShadow = castShadows;
      group.add(cone);
      // Soft drooping snow-dusted bough tips flaring outward around bottom skirt
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2 + ti * 0.4;
        const skirtY = ty - th * 0.44;
        const tuft = new THREE.Mesh(tGeo(new THREE.SphereGeometry(tr * 0.24, 6, 5)), ti % 2 === 0 ? pineMid : pineDark);
        tuft.scale.set(1.2, 0.72, 1.2);
        tuft.position.set(Math.cos(a) * tr * 0.88, skirtY, Math.sin(a) * tr * 0.88);
        group.add(tuft);
        if (i % 3 === 0) {
          const snow = new THREE.Mesh(tGeo(new THREE.SphereGeometry(tr * 0.16, 6, 5)), snowMat);
          snow.scale.set(1.2, 0.45, 1.0);
          snow.position.set(Math.cos(a) * tr * 0.82, skirtY + 0.012, Math.sin(a) * tr * 0.82);
          group.add(snow);
        }
        if (i % 2 === 1 && ti < 3) {
          const orn = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 6)), (i + ti) % 4 === 1 ? redMat : bulbMat);
          orn.position.set(Math.cos(a + 0.25) * tr * 0.94, skirtY + 0.008, Math.sin(a + 0.25) * tr * 0.94);
          group.add(orn);
        }
      }
    });

    // Delicate spiral gold beaded garland wrapping up the tree
    const garPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 26; i++) {
      const u = i / 26;
      const a = u * Math.PI * 4.5;
      const rr = (1 - u * 0.78) * 0.126;
      garPts.push(new THREE.Vector3(Math.cos(a) * rr, 0.132 + u * 0.238, Math.sin(a) * rr));
    }
    group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garPts), 36, 0.0042, 6, false)), goldMat));

    // Real extruded 5-point gleaming gold star topper!
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.036 : 0.015;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.012, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 });
    starGeo.center();
    const star = new THREE.Mesh(tGeo(starGeo), goldMat);
    star.position.y = 0.422;
    group.add(star);
    tickInteractive = (elapsed: number) => {
      bulbMat.emissiveIntensity = 0.95 + 0.30 * Math.sin(elapsed * 3.8);
    };
  } else if (kind === 'xmas-gingerbread') {
    // Adorable symmetrical fairy-tale Gingerbread Cottage with TRUE gable roof, icing trim, arched door & glowing paned windows!
    const doughMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.80 }));
    const roofDoughMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.82), roughness: 0.78 }));
    const icingMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.62 }));
    const redCandy = tMat(new THREE.MeshStandardMaterial({ color: '#DC2430', roughness: 0.28 }));
    const mintCandy = tMat(new THREE.MeshStandardMaterial({ color: '#38A866', roughness: 0.30 }));
    const ccStripeMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createCandyCaneTexture('#DC2430', maxAnisotropy)), roughness: 0.24 }));
    const winGlow = tMat(new THREE.MeshStandardMaterial({ color: '#FFE8A2', emissive: '#FFBC44', emissiveIntensity: 1.05, roughness: 0.16 }));

    // Thick frosted sugar-cookie yard plinth
    addRoundedBox(0.38, 0.020, 0.32, 0, 0.010, 0, icingMat, 0.018, 0.004);
    // Crisp rectangular cottage walls (x: -0.11..0.11, y: 0.02..0.155, z: -0.08..0.08)
    addRoundedBox(0.22, 0.135, 0.16, 0, 0.088, -0.012, doughMat, 0.008, 0.003);
    // Triangular front & back gable walls matching the roof pitch perfectly!
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-0.11, 0);
    gableShape.lineTo(0.11, 0);
    gableShape.lineTo(0, 0.105);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.16, bevelEnabled: false });
    gableGeo.translate(0, 0.154, -0.092);
    group.add(new THREE.Mesh(tGeo(gableGeo), doughMat));

    // White piped-icing corner columns
    for (const cx of [-0.108, 0.108]) {
      for (const cz of [-0.090, 0.066]) {
        const trim = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.136, 10)), icingMat);
        trim.position.set(cx, 0.088, cz);
        group.add(trim);
      }
    }

    // Symmetrical pitched overhanging gable roof slabs (Left & Right slopes!)
    const slopeLen = 0.168;
    const slopeAngle = Math.atan2(0.105, 0.11); // exact match to gable pitch!
    for (const s of [-1, 1]) {
      const slab = new THREE.Mesh(tGeo(new THREE.BoxGeometry(slopeLen, 0.016, 0.204)), roofDoughMat);
      slab.position.set(s * 0.068, 0.198, -0.012);
      slab.rotation.z = s * -slopeAngle;
      slab.castShadow = castShadows;
      const snow = new THREE.Mesh(tGeo(new THREE.BoxGeometry(slopeLen + 0.006, 0.014, 0.210)), icingMat);
      snow.position.set(s * 0.068, 0.210, -0.012);
      snow.rotation.z = s * -slopeAngle;
      group.add(slab, snow);
      // Scalloped icing icicle dots along overhanging front eaves
      for (let i = 0; i < 4; i++) {
        const eave = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 6)), icingMat);
        const f = i / 3;
        eave.position.set(s * (0.016 + f * 0.112), 0.258 - f * 0.106, 0.092);
        group.add(eave);
      }
    }
    // Piped white icing ridge beam crowning the roof peak
    const ridge = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.212, 10)), icingMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.set(0, 0.264, -0.012);
    group.add(ridge);

    // Brick-iced chimney seated cleanly on the right roof slope + cotton smoke puff
    const chimney = addRoundedBox(0.042, 0.072, 0.042, 0.056, 0.244, -0.036, redCandy, 0.006, 0.002);
    chimney.castShadow = castShadows;
    const chRim = addRoundedBox(0.052, 0.014, 0.052, 0.056, 0.280, -0.036, icingMat, 0.006, 0.002);
    chRim.castShadow = false;
    const smoke1 = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.016, 8, 6)), icingMat);
    smoke1.position.set(0.056, 0.304, -0.036);
    const smoke2 = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), icingMat);
    smoke2.position.set(0.068, 0.326, -0.030);
    group.add(smoke1, smoke2);

    // Centered arched red gingerbread door flanked by candy-cane pillars!
    const door = addRoundedBox(0.052, 0.072, 0.010, 0, 0.056, 0.072, redCandy, 0.016, 0.003);
    door.castShadow = false;
    const doorArch = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.028, 0.006, 8, 16, Math.PI)), icingMat);
    doorArch.position.set(0, 0.070, 0.078);
    const knob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.006, 6, 6)), brassMat);
    knob.position.set(0.014, 0.052, 0.080);
    for (const px of [-0.038, 0.038]) {
      const pillar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.080, 10)), ccStripeMat);
      pillar.position.set(px, 0.060, 0.078);
      group.add(pillar);
    }
    group.add(doorArch, knob);

    // Warm glowing circular attic window in the front gable + 2 paned side windows
    const attFrame = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.022, 0.005, 8, 16)), icingMat);
    attFrame.position.set(0, 0.186, 0.072);
    const attGlass = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.020, 16)), winGlow);
    attGlass.position.set(0, 0.186, 0.070);
    group.add(attFrame, attGlass);
    for (const wx of [-0.068, 0.068]) {
      const wf = addBox(0.044, 0.044, 0.010, wx, 0.098, 0.070, icingMat);
      wf.castShadow = false;
      const win = addBox(0.034, 0.034, 0.012, wx, 0.098, 0.072, winGlow);
      win.castShadow = false;
      const crossH = addBox(0.036, 0.004, 0.014, wx, 0.098, 0.074, icingMat);
      const crossV = addBox(0.004, 0.036, 0.014, wx, 0.098, 0.074, icingMat);
      crossH.castShadow = false;
      crossV.castShadow = false;
    }

    // Gumdrop stepping-stone path + tiny frosted pine tree in front yard
    for (const [gx, gz, mat] of [[-0.012, 0.104, redCandy], [0.014, 0.128, mintCandy], [-0.008, 0.146, redCandy]] as const) {
      const gd = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 6)), mat);
      gd.scale.set(1.0, 0.65, 1.0);
      gd.position.set(gx, 0.024, gz);
      group.add(gd);
    }
    const fTree1 = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.030, 0.056, 8)), mintCandy);
    fTree1.position.set(-0.142, 0.048, 0.092);
    const fTree2 = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.022, 0.044, 8)), mintCandy);
    fTree2.position.set(-0.142, 0.078, 0.092);
    const fSnow = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.014, 0.024, 8)), icingMat);
    fSnow.position.set(-0.142, 0.096, 0.092);
    group.add(fTree1, fTree2, fSnow);
  } else if (kind === 'air-conditioner') {
    // Sleek Split Inverter Wall Air Conditioner with LED temperature display & swinging louver!
    const bodyMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.06 }));
    const frontMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createAcDisplayTexture(color, maxAnisotropy)),
        roughness: 0.24,
        emissive: '#38B8E8',
        emissiveIntensity: 0.14,
      })
    );
    const ventDark = tMat(new THREE.MeshStandardMaterial({ color: '#1F2732', roughness: 0.85 }));
    addRoundedBox(0.96, 0.28, 0.21, 0, 0.15, 0.115, bodyMat, 0.026, 0.008);
    // Slight curved front fascia displaying crisp 24°C readout
    const fascia = addBox(0.92, 0.22, 0.016, 0, 0.172, 0.222, frontMat);
    fascia.castShadow = false;
    // Recessed dark air outlet slot + animated swinging vane flap
    addBox(0.84, 0.048, 0.042, 0, 0.038, 0.195, ventDark);
    const vanePivot = new THREE.Group();
    vanePivot.position.set(0, 0.038, 0.212);
    addRoundedBox(0.84, 0.008, 0.042, 0, -0.002, 0.016, bodyMat, 0.004, 0.002, vanePivot);
    group.add(vanePivot);
    // Subtle top intake slats
    for (let i = -2; i <= 2; i++) {
      addBox(0.84, 0.006, 0.012, 0, 0.292, 0.06 + i * 0.024, ventDark);
    }
    tickInteractive = (elapsed: number) => {
      vanePivot.rotation.x = 0.28 + Math.sin(elapsed * 0.9) * 0.24;
    };
  } else if (kind === 'fan-medium' || kind === 'fan-tall') {
    const isTall = kind === 'fan-tall';
    const bodyMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.36 }));
    const accentMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.82), roughness: 0.38 }));
    const bladeMat = tMat(new THREE.MeshStandardMaterial({ color: '#A6DDF0', transparent: true, opacity: 0.86, roughness: 0.22 }));
    const wireMat = tMat(new THREE.MeshStandardMaterial({ color: '#D8DEE6', roughness: 0.32, metalness: 0.55 }));

    const headY = isTall ? 0.96 : 0.44;
    const cageR = isTall ? 0.215 : 0.165;

    // Weighted round base with speed control buttons
    const baseR = isTall ? 0.205 : 0.155;
    const base = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(baseR * 0.82, baseR, 0.046, 24)), bodyMat);
    base.position.y = 0.023;
    base.castShadow = castShadows;
    base.receiveShadow = castShadows;
    group.add(base);
    // Control button strip on front of base
    const btnCols = ['#E85862', '#64D48C', '#5EAEE8', '#FFFFFF'];
    btnCols.forEach((bc, i) => {
      const btn = addBox(0.020, 0.014, 0.024, -0.042 + i * 0.028, 0.050, baseR * 0.56, tMat(new THREE.MeshStandardMaterial({ color: bc, roughness: 0.4 })));
      btn.castShadow = false;
    });

    // Neck / telescoping chrome pedestal stand
    if (isTall) {
      const lowerPole = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.032, 0.50, 14)), bodyMat);
      lowerPole.position.y = 0.28;
      const upperPole = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.018, 0.42, 14)), metalMat);
      upperPole.position.y = 0.72;
      const collar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.036, 14)), accentMat);
      collar.position.y = 0.54;
      group.add(lowerPole, upperPole, collar);
    } else {
      const neck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.032, 0.34, 14)), bodyMat);
      neck.position.set(0, 0.20, -0.032);
      neck.rotation.x = 0.14;
      group.add(neck);
    }

    // Oscillating Fan Head Group
    const headGrp = new THREE.Group();
    headGrp.position.set(0, headY, 0);
    // Rear motor housing + oscillation knob
    const motor = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.058, 0.052, 0.14, 16)), bodyMat);
    motor.rotation.x = Math.PI / 2;
    motor.position.z = -0.082;
    const knob = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.030, 8)), accentMat);
    knob.position.set(0, 0.068, -0.10);
    headGrp.add(motor, knob);

    // Spinning 5-blade rotor!
    const bladeGrp = new THREE.Group();
    bladeGrp.position.z = 0.015;
    const hub = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.036, 14)), bodyMat);
    hub.rotation.x = Math.PI / 2;
    bladeGrp.add(hub);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const bWrap = new THREE.Group();
      bWrap.rotation.z = a;
      const blade = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(cageR * 0.28, cageR * 0.16, cageR * 0.72, 8)), bladeMat);
      blade.scale.set(1.0, 1.0, 0.14);
      blade.position.y = cageR * 0.45;
      blade.rotation.y = 0.36;
      bWrap.add(blade);
      bladeGrp.add(bWrap);
    }
    headGrp.add(bladeGrp);

    // Multi-ring concentric safety wire cage grill + outer rim + center badge
    const outerRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(cageR, 0.008, 8, 28)), accentMat);
    outerRim.position.z = 0.018;
    const frontRingA = new THREE.Mesh(tGeo(new THREE.TorusGeometry(cageR * 0.70, 0.004, 6, 24)), wireMat);
    frontRingA.position.z = 0.056;
    const frontRingB = new THREE.Mesh(tGeo(new THREE.TorusGeometry(cageR * 0.40, 0.004, 6, 18)), wireMat);
    frontRingB.position.z = 0.068;
    const backRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(cageR * 0.65, 0.004, 6, 22)), wireMat);
    backRing.position.z = -0.022;
    const badge = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(cageR * 0.18, cageR * 0.18, 0.012, 16)), bodyMat);
    badge.rotation.x = Math.PI / 2;
    badge.position.z = 0.072;
    headGrp.add(outerRim, frontRingA, frontRingB, backRing, badge);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0025, 0.0025, cageR, 4)), wireMat);
      spoke.position.set(Math.cos(a) * cageR * 0.5, Math.sin(a) * cageR * 0.5, 0.052);
      spoke.rotation.z = a - Math.PI / 2;
      headGrp.add(spoke);
    }
    group.add(headGrp);

    const fanLedMat = tMat(new THREE.MeshStandardMaterial({ color: '#42E288', emissive: '#2CD472', emissiveIntensity: 0.9 }));
    const fanLed = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0065, 6, 6)), fanLedMat);
    fanLed.position.set(0, 0.050, baseR * 0.78);
    group.add(fanLed);

    let fanOn = true;
    const maxSpeed = isTall ? 9.5 : 8.2;
    let curSpeed = maxSpeed;
    let spinAngle = 0;
    let oscPhase = 0;
    let prevElapsed = 0;
    setLampLit = (on: boolean) => {
      fanOn = on;
      fanLedMat.emissiveIntensity = on ? 0.95 : 0.02;
      fanLedMat.color.set(on ? '#42E288' : '#7C8594');
    };
    tickInteractive = (elapsed: number) => {
      const dt = Math.min(0.05, Math.max(0, elapsed - prevElapsed));
      prevElapsed = elapsed;
      const targetSpeed = fanOn ? maxSpeed : 0;
      curSpeed += (targetSpeed - curSpeed) * Math.min(1, dt * 4.5);
      if (Math.abs(curSpeed) > 0.01) {
        spinAngle += curSpeed * dt;
        bladeGrp.rotation.z = spinAngle;
      }
      if (fanOn) {
        oscPhase += dt * 0.85;
        headGrp.rotation.y = Math.sin(oscPhase) * 0.42;
      }
    };
  } else if (kind === 'water-dispenser') {
    // Sleek Upright Hot & Cold Water Dispenser with Translucent Ribbed 19L Water Bottle!
    const bodyMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.30, metalness: 0.08 }));
    const steelMat = tMat(new THREE.MeshStandardMaterial({ color: '#C8D0D8', roughness: 0.25, metalness: 0.68 }));
    const jugMat = tMat(new THREE.MeshStandardMaterial({ color: '#82D2F5', transparent: true, opacity: 0.48, roughness: 0.12, metalness: 0.10 }));
    const waterMat = tMat(new THREE.MeshStandardMaterial({ color: '#47B2EA', transparent: true, opacity: 0.72, roughness: 0.08 }));

    // Cabinet tower body
    addRoundedBox(0.32, 0.82, 0.32, 0, 0.41, 0, bodyMat, 0.022, 0.006);
    // Lower storage cabinet door with recessed handle
    addRoundedBox(0.28, 0.34, 0.016, 0, 0.20, 0.162, tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.94), roughness: 0.32 })), 0.012, 0.003);
    addBox(0.06, 0.012, 0.018, 0, 0.33, 0.172, steelMat);

    // Recessed dispensing alcove + brushed steel backplate + drip tray
    addBox(0.24, 0.22, 0.048, 0, 0.56, 0.145, darkMetalMat);
    addBox(0.22, 0.20, 0.008, 0, 0.56, 0.124, steelMat);
    addRoundedBox(0.26, 0.032, 0.095, 0, 0.435, 0.162, darkMetalMat, 0.008, 0.002);
    // Dual Hot (Red) / Cold (Blue) push taps
    for (const [tx, tc] of [[-0.055, '#E0424A'], [0.055, '#3E9BE6']] as const) {
      const sp = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.008, 0.036, 10)), whiteMat);
      sp.position.set(tx, 0.62, 0.162);
      const lever = addBox(0.028, 0.036, 0.016, tx, 0.648, 0.168, tMat(new THREE.MeshStandardMaterial({ color: tc, roughness: 0.32 })));
      lever.castShadow = false;
      group.add(sp);
    }
    // Status LED indicators on header panel
    for (const [lx, lc] of [[-0.045, '#FF5C5C'], [0, '#58E08A'], [0.045, '#5AC8FA']] as const) {
      const led = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.008, 6, 6)), tMat(new THREE.MeshStandardMaterial({ color: lc, emissive: lc, emissiveIntensity: 0.9 })));
      led.position.set(lx, 0.75, 0.162);
      group.add(led);
    }
    // Top smart-collar ring + ribbed translucent 19L inverted water bottle
    const collar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.115, 0.122, 0.048, 22)), steelMat);
    collar.position.y = 0.84;
    const jugBody = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.128, 0.124, 0.30, 22)), jugMat);
    jugBody.position.y = 1.03;
    const jugDome = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.128, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), jugMat);
    jugDome.position.y = 1.18;
    const waterCore = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.118, 0.116, 0.24, 18)), waterMat);
    waterCore.position.y = 1.00;
    for (const ry of [0.94, 1.02, 1.10]) {
      const rib = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.129, 0.006, 6, 22)), jugMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = ry;
      group.add(rib);
    }
    group.add(collar, waterCore, jugBody, jugDome);
  } else if (kind === 'plant-shelf-2tier') {
    // Slender airy 2-tier minimalist shelf filled with DETAILED succulents (sen đá) & cacti (xương rồng)!
    const frameMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.72 }));
    const shelfWood = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture('#D4AA78', maxAnisotropy)), roughness: 0.65 }));
    const pebbleMat = tMat(new THREE.MeshStandardMaterial({ color: '#EAE5DA', roughness: 0.88 }));

    // Slender tubular metal frame (4 slim upright rods + side bars + back X-brace)
    const fw = 0.37;
    const fd = 0.12;
    for (const px of [-fw, fw]) {
      for (const pz of [-fd, fd]) {
        const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.80, 10)), frameMat);
        leg.position.set(px, 0.40, pz);
        leg.castShadow = castShadows;
        group.add(leg);
        const cap = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), frameMat);
        cap.position.set(px, 0.805, pz);
        group.add(cap);
      }
    }
    // 2 slim wood shelves at y = 0.24 and y = 0.60 + side rail bars
    for (const sy of [0.24, 0.60]) {
      addRoundedBox(0.76, 0.022, 0.26, 0, sy, 0, shelfWood, 0.006, 0.002);
      for (const px of [-fw, fw]) {
        addBox(0.012, 0.012, fd * 2, px, sy + 0.055, 0, frameMat);
      }
    }
    // Delicate back cross brace
    for (const s of [-1, 1]) {
      const brace = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.84, 6)), frameMat);
      brace.position.set(0, 0.42, -fd);
      brace.rotation.z = s * 1.12;
      group.add(brace);
    }

    // Helper: Build lush layered Echeveria succulent rosette (sen đá) in ceramic pot!
    const addSucculent = (x: number, baseY: number, z: number, potCol: string, leafCol: string, tipCol: string, scale = 1) => {
      const sg = new THREE.Group();
      sg.position.set(x, baseY, z);
      sg.scale.setScalar(scale);
      const pot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.058, 0.044, 0.068, 14)), tMat(new THREE.MeshStandardMaterial({ color: potCol, roughness: 0.42 })));
      pot.position.y = 0.034;
      const soil = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.054, 0.054, 0.008, 12)), pebbleMat);
      soil.position.y = 0.068;
      sg.add(pot, soil);
      const lMat = tMat(new THREE.MeshStandardMaterial({ color: leafCol, roughness: 0.62 }));
      const tMatLeaf = tMat(new THREE.MeshStandardMaterial({ color: tipCol, roughness: 0.58 }));
      const rings = [
        { cnt: 9, r: 0.036, tilt: 1.15, y: 0.082, s: [0.022, 0.042, 0.010] },
        { cnt: 7, r: 0.024, tilt: 0.82, y: 0.095, s: [0.018, 0.036, 0.009] },
        { cnt: 5, r: 0.011, tilt: 0.42, y: 0.106, s: [0.014, 0.026, 0.008] },
      ];
      rings.forEach((rg, ri) => {
        for (let i = 0; i < rg.cnt; i++) {
          const a = (i / rg.cnt) * Math.PI * 2 + ri * 0.45;
          const petal = new THREE.Mesh(tGeo(new THREE.SphereGeometry(1, 7, 6)), ri === 0 ? lMat : tMatLeaf);
          petal.scale.set(rg.s[0], rg.s[1], rg.s[2]);
          petal.position.set(Math.cos(a) * rg.r, rg.y, Math.sin(a) * rg.r);
          petal.rotation.order = 'YXZ';
          petal.rotation.y = -a + Math.PI / 2;
          petal.rotation.x = rg.tilt;
          sg.add(petal);
        }
      });
      group.add(sg);
    };

    // Helper: Build detailed ribbed Saguaro or Barrel Cactus (xương rồng) with bloom flower!
    const addCactus = (x: number, baseY: number, z: number, potCol: string, style: 'saguaro' | 'barrel' | 'bunny') => {
      const cg = new THREE.Group();
      cg.position.set(x, baseY, z);
      const pot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.056, 0.042, 0.072, 14)), tMat(new THREE.MeshStandardMaterial({ color: potCol, roughness: 0.52 })));
      pot.position.y = 0.036;
      const soil = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.008, 12)), pebbleMat);
      soil.position.y = 0.072;
      cg.add(pot, soil);
      const cacMat = tMat(new THREE.MeshStandardMaterial({ color: '#4E8C54', roughness: 0.72 }));
      const ribMat = tMat(new THREE.MeshStandardMaterial({ color: '#3F7645', roughness: 0.76 }));
      if (style === 'saguaro') {
        const stem = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.026, 0.115, 6, 10)), cacMat);
        stem.position.y = 0.145;
        const armL = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.015, 0.045, 5, 8)), cacMat);
        armL.position.set(-0.042, 0.155, 0);
        armL.rotation.z = 0.45;
        const armR = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.014, 0.038, 5, 8)), cacMat);
        armR.position.set(0.038, 0.178, 0);
        armR.rotation.z = -0.45;
        const flower = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 6)), tMat(new THREE.MeshStandardMaterial({ color: '#FF7FA8', roughness: 0.4 })));
        flower.position.set(0, 0.232, 0);
        cg.add(stem, armL, armR, flower);
      } else if (style === 'barrel') {
        const ball = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.044, 14, 12)), cacMat);
        ball.scale.set(1.0, 0.88, 1.0);
        ball.position.y = 0.105;
        cg.add(ball);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const rib = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.036, 0.006, 5, 12, Math.PI)), ribMat);
          rib.rotation.y = a;
          rib.position.y = 0.105;
          cg.add(rib);
        }
        const flw = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 6)), tMat(new THREE.MeshStandardMaterial({ color: '#FFD84A', roughness: 0.4 })));
        flw.position.y = 0.148;
        cg.add(flw);
      } else {
        const pad1 = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.034, 10, 8)), cacMat);
        pad1.scale.set(1.05, 1.35, 0.36);
        pad1.position.y = 0.112;
        const pad2 = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 8, 6)), cacMat);
        pad2.scale.set(0.95, 1.25, 0.36);
        pad2.position.set(-0.028, 0.165, 0.004);
        pad2.rotation.z = 0.35;
        const pad3 = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.020, 8, 6)), cacMat);
        pad3.scale.set(0.95, 1.20, 0.36);
        pad3.position.set(0.026, 0.160, -0.004);
        pad3.rotation.z = -0.32;
        const bud = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.010, 6, 6)), tMat(new THREE.MeshStandardMaterial({ color: '#FF9BB8', roughness: 0.4 })));
        bud.position.set(-0.034, 0.194, 0.004);
        cg.add(pad1, pad2, pad3, bud);
      }
      group.add(cg);
    };

    // Top shelf (y=0.611): 2 detailed succulents + 1 blooming Saguaro cactus
    addSucculent(-0.24, 0.611, 0.01, '#D8825E', '#6EA88A', '#9ED1B2', 1.05);
    addCactus(0.0, 0.611, -0.01, '#F2ECE0', 'saguaro');
    addSucculent(0.24, 0.611, 0.02, '#E8C4CC', '#7BA4B8', '#B89AB2', 0.96);

    // Bottom shelf (y=0.251): Barrel cactus + Dual-tone succulent + Bunny-ear cactus
    addCactus(-0.24, 0.251, 0.01, '#C47556', 'barrel');
    addSucculent(0.0, 0.251, 0.02, '#F4EFE6', '#82BA86', '#D498AE', 1.12);
    addCactus(0.24, 0.251, 0.0, '#7AA2A8', 'bunny');
  } else if (kind === 'led-wall-clock') {
    // Ultra-slim Modern LED Digital Wall Clock (glowing 17:14 | 23/12 | 24°C!)
    const frameMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.26, metalness: 0.45 }));
    const ledTex = tTex(createLedClockTexture(maxAnisotropy));
    const ledOnMat = tMat(
      new THREE.MeshStandardMaterial({
        map: ledTex,
        emissive: '#FFFFFF',
        emissiveMap: ledTex,
        emissiveIntensity: 0.95,
        roughness: 0.18,
      })
    );
    const ledOffMat = tMat(new THREE.MeshStandardMaterial({ color: '#141922', roughness: 0.22 }));
    addRoundedBox(0.50, 0.22, 0.044, 0, 0.11, 0.024, frameMat, 0.016, 0.004);
    const screen = addBox(0.455, 0.182, 0.008, 0, 0.11, 0.048, ledOnMat);
    screen.castShadow = false;
    setLampLit = (lit: boolean) => {
      screen.material = lit ? ledOnMat : ledOffMat;
    };
  } else if (kind === 'vn-wall-calendar') {
    // Iconic Vietnamese Red & Gold Lacquered Lịch Bloc (live date + real lunar calendar!)
    const boardMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createVnCalendarBoardTexture(color, maxAnisotropy)),
        roughness: 0.28,
        metalness: 0.12,
      })
    );
    const sheetMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createVnCalendarSheetTexture(maxAnisotropy)),
        roughness: 0.78,
      })
    );
    const paperEdgeMat = tMat(new THREE.MeshStandardMaterial({ color: '#F2ECE0', roughness: 0.88 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8BC4A', roughness: 0.25, metalness: 0.78 }));

    // Hanging golden cord triangle at top
    const cordL = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.08, 0.48, 0.020), new THREE.Vector3(0, 0.545, 0.020)]);
    const cordR = new THREE.CatmullRomCurve3([new THREE.Vector3(0.08, 0.48, 0.020), new THREE.Vector3(0, 0.545, 0.020)]);
    group.add(
      new THREE.Mesh(tGeo(new THREE.TubeGeometry(cordL, 4, 0.004, 6, false)), goldMat),
      new THREE.Mesh(tGeo(new THREE.TubeGeometry(cordR, 4, 0.004, 6, false)), goldMat)
    );
    // Lacquered backing board
    addRoundedBox(0.32, 0.48, 0.018, 0, 0.25, 0.018, boardMat, 0.012, 0.003);
    // Gold binder clip bar at top of tear-off block
    addBox(0.24, 0.024, 0.036, 0, 0.312, 0.042, goldMat);
    // Thick 3D tear-off paper stack
    addBox(0.23, 0.255, 0.026, 0, 0.180, 0.038, paperEdgeMat);
    const frontPage = addBox(0.228, 0.252, 0.005, 0, 0.180, 0.053, sheetMat);
    frontPage.castShadow = false;
  } else if (kind === 'vn-wall-calendar-grand') {
    // Grand Deluxe Vietnamese Tết Lịch Đại Dát Vàng (live date + real lunar date + tassel + sculpted gold trim!)
    const boardMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createGrandTetCalendarBoardTexture(color, maxAnisotropy)),
        roughness: 0.22,
        metalness: 0.16,
      })
    );
    const sheetMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createGrandTetCalendarSheetTexture(maxAnisotropy)),
        roughness: 0.78,
      })
    );
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#F0C24A', roughness: 0.24, metalness: 0.82 }));
    const crimsonMat = tMat(new THREE.MeshStandardMaterial({ color: '#B81C24', roughness: 0.62 }));
    const paperEdgeMat = tMat(new THREE.MeshStandardMaterial({ color: '#F4EFE2', roughness: 0.88 }));

    // Ornate golden hanging ring & crimson silk cord
    const cordL = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.14, 0.74, 0.024), new THREE.Vector3(0, 0.83, 0.024)]);
    const cordR = new THREE.CatmullRomCurve3([new THREE.Vector3(0.14, 0.74, 0.024), new THREE.Vector3(0, 0.83, 0.024)]);
    group.add(
      new THREE.Mesh(tGeo(new THREE.TubeGeometry(cordL, 4, 0.006, 6, false)), goldMat),
      new THREE.Mesh(tGeo(new THREE.TubeGeometry(cordR, 4, 0.006, 6, false)), goldMat)
    );
    const hangRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.018, 0.004, 8, 16)), goldMat);
    hangRing.position.set(0, 0.835, 0.024);
    group.add(hangRing);

    // Outer stepped gilded frame around main board
    addRoundedBox(0.50, 0.74, 0.022, 0, 0.38, 0.020, goldMat, 0.014, 0.004);
    addRoundedBox(0.468, 0.708, 0.018, 0, 0.38, 0.028, boardMat, 0.010, 0.003);
    // Embossed gold corner rosettes
    for (const [cx, cy] of [[-0.22, 0.71], [0.22, 0.71], [-0.22, 0.05], [0.22, 0.05]]) {
      const ros = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.014, 8)), goldMat);
      ros.rotation.x = Math.PI / 2;
      ros.position.set(cx, cy, 0.036);
      group.add(ros);
    }
    // Ornate golden binder bar with two screw caps
    addRoundedBox(0.36, 0.034, 0.044, 0, 0.495, 0.052, goldMat, 0.008, 0.003);
    for (const bx of [-0.14, 0.14]) {
      const cap = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 6)), crimsonMat);
      cap.position.set(bx, 0.495, 0.075);
      group.add(cap);
    }
    // Thick grand tear-off bloc stack
    addBox(0.34, 0.39, 0.034, 0, 0.285, 0.046, paperEdgeMat);
    const frontPage = addBox(0.336, 0.386, 0.006, 0, 0.285, 0.065, sheetMat);
    frontPage.castShadow = false;
    // Lucky crimson silk tassel dangling below bottom center
    const tasselRope = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.055, 6)), goldMat);
    tasselRope.position.set(0, -0.015, 0.028);
    const tasselKnot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.016, 8, 6)), goldMat);
    tasselKnot.position.set(0, -0.042, 0.028);
    const tasselSkirt = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.024, 0.088, 12)), crimsonMat);
    tasselSkirt.position.set(0, -0.090, 0.028);
    group.add(tasselRope, tasselKnot, tasselSkirt);
  } else if (kind === 'viet-altar-cabinet') {
    // Dignified Traditional Vietnamese Carved Rosewood Altar Cabinet (Tủ thờ gỗ Việt)
    const richWood = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.36,
        metalness: 0.04,
      })
    );
    const darkTrim = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(shadeHex(color, 0.68), maxAnisotropy)),
        roughness: 0.38,
      })
    );
    const panelFace = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createAltarPanelTexture(color, maxAnisotropy)),
        roughness: 0.32,
        metalness: 0.12,
      })
    );
    const inlayGold = tMat(new THREE.MeshStandardMaterial({ color: '#DFB44E', roughness: 0.24, metalness: 0.80 }));
    const redLacquer = tMat(new THREE.MeshStandardMaterial({ color: '#8C1A20', roughness: 0.30 }));

    // 4 sturdy stepped corner legs with flared lion-paw feet & antique bronze collars
    for (const lx of [-0.62, 0.62]) {
      for (const lz of [-0.23, 0.23]) {
        addRoundedBox(0.084, 0.96, 0.084, lx, 0.50, lz, richWood, 0.014, 0.004);
        addRoundedBox(0.112, 0.050, 0.112, lx, 0.025, lz, darkTrim, 0.016, 0.004);
        addBox(0.098, 0.016, 0.098, lx, 0.058, lz, inlayGold);
        addBox(0.096, 0.018, 0.096, lx, 0.20, lz, inlayGold);
        addBox(0.096, 0.016, 0.096, lx, 0.85, lz, inlayGold);
      }
    }
    // Lower storage shelf + scalloped stretcher rail
    addRoundedBox(1.22, 0.036, 0.46, 0, 0.21, 0, richWood, 0.008, 0.003);
    addRoundedBox(1.24, 0.030, 0.040, 0, 0.135, 0.23, darkTrim, 0.008, 0.003);
    addBox(0.32, 0.014, 0.016, 0, 0.135, 0.254, inlayGold);

    // Main cabinet body with ornate carved gilded Chữ Thọ doors
    addRoundedBox(1.24, 0.68, 0.48, 0, 0.62, -0.02, richWood, 0.012, 0.004);
    for (const dx of [-0.30, 0.30]) {
      addRoundedBox(0.54, 0.52, 0.024, dx, 0.60, 0.232, darkTrim, 0.012, 0.003);
      addBox(0.47, 0.45, 0.012, dx, 0.60, 0.246, panelFace);
      // Butterfly brass pull plate & hanging ring
      const backPlate = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 12)), inlayGold);
      backPlate.rotation.x = Math.PI / 2;
      backPlate.position.set(dx - Math.sign(dx) * 0.18, 0.60, 0.256);
      const ring = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.018, 0.004, 8, 16)), inlayGold);
      ring.position.set(dx - Math.sign(dx) * 0.18, 0.588, 0.264);
      group.add(backPlate, ring);
    }

    // Ornate carved apron skirt (Yếm tủ thờ chạm chữ Thọ & sen vàng)
    addRoundedBox(1.16, 0.106, 0.038, 0, 0.915, 0.238, darkTrim, 0.010, 0.003);
    addBox(1.08, 0.070, 0.014, 0, 0.915, 0.258, redLacquer);
    const thoMed = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.016, 20)), inlayGold);
    thoMed.rotation.x = Math.PI / 2;
    thoMed.position.set(0, 0.915, 0.264);
    const thoRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.042, 0.005, 8, 22)), inlayGold);
    thoRim.position.set(0, 0.915, 0.270);
    group.add(thoMed, thoRim);
    for (const sx of [-0.34, -0.20, 0.20, 0.34]) {
      addBox(0.085, 0.012, 0.012, sx, 0.915, 0.264, inlayGold);
      addBox(0.016, 0.038, 0.012, sx, 0.915, 0.264, inlayGold);
    }

    // Stepped stately tabletop slab (flush topY = 1.06 so offerings rest cleanly!)
    addRoundedBox(1.36, 0.048, 0.56, 0, 1.036, 0, richWood, 0.012, 0.004);
    addRoundedBox(1.38, 0.022, 0.58, 0, 0.996, 0, darkTrim, 0.008, 0.003);
    addBox(1.32, 0.008, 0.012, 0, 1.012, 0.288, inlayGold);
    // Subtle raised traditional altar scroll wings on far left & right edges
    for (const wx of [-0.665, 0.665]) {
      addRoundedBox(0.044, 0.044, 0.52, wx, 1.074, 0, darkTrim, 0.014, 0.004);
      addBox(0.048, 0.010, 0.50, wx, 1.092, 0, inlayGold);
    }
  } else if (kind === 'tet-mai-tree' || kind === 'tet-dao-tree') {
    // Festive Potted Tết Hoa Mai / Hoa Đào — true sculpted 3D bonsai + 3D 5-petal rosettes + visible dây đỏ & bao lì xì!
    const isMai = kind === 'tet-mai-tree';
    const potColor = isMai ? '#B41F26' : '#C77A62';
    const potMat = tMat(new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.24, metalness: 0.10 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#F0C24A', roughness: 0.22, metalness: 0.84 }));
    const soilMat = tMat(new THREE.MeshStandardMaterial({ color: '#452D1E', roughness: 0.94 }));
    const mossMat = tMat(new THREE.MeshStandardMaterial({ color: '#5A8C3C', roughness: 0.88 }));
    const barkMat = tMat(new THREE.MeshStandardMaterial({ color: isMai ? '#583A26' : '#4E3126', roughness: 0.90 }));
    const redSilkMat = tMat(new THREE.MeshStandardMaterial({ color: '#DA1920', roughness: 0.36, metalness: 0.08 }));
    const redCordMat = tMat(new THREE.MeshStandardMaterial({ color: '#E01E24', roughness: 0.44 }));
    const goldTasselMat = tMat(new THREE.MeshStandardMaterial({ color: '#F5C94B', roughness: 0.32, metalness: 0.55 }));

    // Ornate flared ceramic Tết planter pot + sculpted gold rims + coin medallions + crimson silk ribbon sash
    const potProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.142, 0.0),
      new THREE.Vector2(0.158, 0.032),
      new THREE.Vector2(0.146, 0.056),
      new THREE.Vector2(0.205, 0.155),
      new THREE.Vector2(0.228, 0.245),
      new THREE.Vector2(0.248, 0.295),
      new THREE.Vector2(0.240, 0.312),
      new THREE.Vector2(0.206, 0.304),
      new THREE.Vector2(0.194, 0.258),
      new THREE.Vector2(0.0, 0.258),
    ];
    group.add(new THREE.Mesh(tGeo(new THREE.LatheGeometry(potProfile, 26)), potMat));
    const potRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.236, 0.012, 10, 28)), goldMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.302;
    const potFoot = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.154, 0.010, 8, 24)), goldMat);
    potFoot.rotation.x = Math.PI / 2;
    potFoot.position.y = 0.034;
    const potBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.214, 0.008, 8, 28)), goldMat);
    potBand.rotation.x = Math.PI / 2;
    potBand.position.y = 0.175;
    group.add(potRim, potFoot, potBand);

    // 4 embossed gold medallion rings around pot belly
    for (let m = 0; m < 4; m++) {
      const ma = (m / 4) * Math.PI * 2 + Math.PI * 0.25;
      const med = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.026, 0.005, 6, 14)), goldMat);
      med.position.set(Math.sin(ma) * 0.218, 0.175, Math.cos(ma) * 0.218);
      med.rotation.y = ma;
      group.add(med);
    }

    // Festive red silk sash & front bow tied neatly around upper pot neck
    const sash = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.230, 0.011, 8, 28)), redSilkMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.252;
    const bowGrp = new THREE.Group();
    bowGrp.position.set(0, 0.252, 0.236);
    const knot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.019, 8, 7)), goldTasselMat);
    bowGrp.add(knot);
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.028, 0.010, 7, 14)), redSilkMat);
      loop.position.set(side * 0.034, 0.004, 0.006);
      loop.rotation.set(0.2, side * -0.35, side * -0.18);
      loop.scale.set(1.2, 0.85, 0.72);
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.008, -0.008, 0.008),
        new THREE.Vector3(side * 0.028, -0.058, 0.012),
        new THREE.Vector3(side * 0.042, -0.115, 0.002),
      ]);
      const tail = new THREE.Mesh(tGeo(new THREE.TubeGeometry(tailCurve, 8, 0.009, 6, false)), redSilkMat);
      bowGrp.add(loop, tail);
    }
    group.add(sash, bowGrp);

    // Rich soil mound + small decorative moss cushions
    const soil = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.198, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), soilMat);
    soil.scale.set(1, 0.16, 1);
    soil.position.y = 0.258;
    group.add(soil);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const moss = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.038 + (i % 2) * 0.012, 8, 6)), mossMat);
      moss.scale.set(1.25, 0.34, 1.0);
      moss.position.set(Math.cos(a) * 0.125, 0.278, Math.sin(a) * 0.125);
      group.add(moss);
    }

    // Tapered gnarled bonsai trunk + 3 gripping exposed roots
    const trunkPts = [
      new THREE.Vector3(0.0, 0.24, 0.0),
      new THREE.Vector3(-0.042, 0.44, 0.024),
      new THREE.Vector3(0.048, 0.68, -0.022),
      new THREE.Vector3(-0.016, 0.90, 0.018),
      new THREE.Vector3(0.012, 1.08, -0.010),
    ];
    group.add(new THREE.Mesh(tGeo(createTaperedBranchGeo(trunkPts, 0.056, 0.016, 18, 9)), barkMat));
    for (const rPts of [
      [new THREE.Vector3(-0.01, 0.30, 0.02), new THREE.Vector3(-0.072, 0.282, 0.068), new THREE.Vector3(-0.128, 0.268, 0.106)],
      [new THREE.Vector3(0.02, 0.295, 0.0), new THREE.Vector3(0.088, 0.282, 0.042), new THREE.Vector3(0.145, 0.268, 0.062)],
      [new THREE.Vector3(0.0, 0.30, -0.02), new THREE.Vector3(0.015, 0.280, -0.095), new THREE.Vector3(-0.018, 0.266, -0.148)],
    ]) {
      group.add(new THREE.Mesh(tGeo(createTaperedBranchGeo(rPts, 0.026, 0.008, 6, 6)), barkMat));
    }

    // Graceful spreading primary bonsai limbs + fine secondary twigs
    const limbSpecs: Array<{ pts: THREE.Vector3[]; r0: number; r1: number }> = [
      // Primary 1 — sweeping front-left lower
      { pts: [new THREE.Vector3(-0.022, 0.50, 0.016), new THREE.Vector3(-0.19, 0.61, 0.10), new THREE.Vector3(-0.34, 0.72, 0.14), new THREE.Vector3(-0.42, 0.79, 0.10)], r0: 0.026, r1: 0.007 },
      // Primary 2 — sweeping right lower
      { pts: [new THREE.Vector3(0.028, 0.56, -0.012), new THREE.Vector3(0.20, 0.66, -0.04), new THREE.Vector3(0.36, 0.76, -0.01), new THREE.Vector3(0.44, 0.84, 0.04)], r0: 0.025, r1: 0.007 },
      // Primary 3 — back-left mid
      { pts: [new THREE.Vector3(0.018, 0.68, -0.015), new THREE.Vector3(-0.15, 0.83, -0.14), new THREE.Vector3(-0.29, 0.96, -0.18)], r0: 0.022, r1: 0.007 },
      // Primary 4 — front-right mid
      { pts: [new THREE.Vector3(0.016, 0.74, 0.008), new THREE.Vector3(0.18, 0.88, 0.14), new THREE.Vector3(0.31, 0.99, 0.19)], r0: 0.021, r1: 0.006 },
      // Primary 5 — front-left upper
      { pts: [new THREE.Vector3(-0.008, 0.84, 0.014), new THREE.Vector3(-0.16, 0.98, 0.14), new THREE.Vector3(-0.26, 1.10, 0.17)], r0: 0.018, r1: 0.006 },
      // Primary 6 — back-right upper
      { pts: [new THREE.Vector3(0.004, 0.89, -0.004), new THREE.Vector3(0.14, 1.04, -0.14), new THREE.Vector3(0.24, 1.16, -0.16)], r0: 0.017, r1: 0.005 },
      // Primary 7 — crown apex
      { pts: [new THREE.Vector3(0.008, 1.00, -0.006), new THREE.Vector3(-0.02, 1.14, 0.02), new THREE.Vector3(0.04, 1.26, -0.02)], r0: 0.016, r1: 0.005 },
      // Secondary twigs adding crisp airy silhouette
      { pts: [new THREE.Vector3(-0.19, 0.61, 0.10), new THREE.Vector3(-0.28, 0.74, 0.22)], r0: 0.012, r1: 0.004 },
      { pts: [new THREE.Vector3(-0.19, 0.61, 0.10), new THREE.Vector3(-0.24, 0.70, -0.08)], r0: 0.011, r1: 0.004 },
      { pts: [new THREE.Vector3(0.20, 0.66, -0.04), new THREE.Vector3(0.28, 0.79, 0.16)], r0: 0.012, r1: 0.004 },
      { pts: [new THREE.Vector3(0.20, 0.66, -0.04), new THREE.Vector3(0.26, 0.78, -0.22)], r0: 0.011, r1: 0.004 },
      { pts: [new THREE.Vector3(-0.15, 0.83, -0.14), new THREE.Vector3(-0.10, 0.99, -0.26)], r0: 0.010, r1: 0.004 },
      { pts: [new THREE.Vector3(0.18, 0.88, 0.14), new THREE.Vector3(0.14, 1.05, 0.24)], r0: 0.010, r1: 0.004 },
      { pts: [new THREE.Vector3(-0.16, 0.98, 0.14), new THREE.Vector3(-0.08, 1.15, 0.08)], r0: 0.010, r1: 0.004 },
      { pts: [new THREE.Vector3(0.14, 1.04, -0.14), new THREE.Vector3(0.08, 1.20, -0.08)], r0: 0.010, r1: 0.004 },
      { pts: [new THREE.Vector3(-0.02, 1.14, 0.02), new THREE.Vector3(-0.14, 1.24, -0.02)], r0: 0.009, r1: 0.004 },
      { pts: [new THREE.Vector3(-0.02, 1.14, 0.02), new THREE.Vector3(0.12, 1.25, 0.08)], r0: 0.009, r1: 0.004 },
    ];

    const twigCurves: THREE.CatmullRomCurve3[] = [];
    for (const spec of limbSpecs) {
      group.add(new THREE.Mesh(tGeo(createTaperedBranchGeo(spec.pts, spec.r0, spec.r1, 10, 7)), barkMat));
      twigCurves.push(new THREE.CatmullRomCurve3(spec.pts));
    }

    // Seeded PRNG for natural, balanced 3D blossom placement
    let seed = isMai ? 8241 : 3517;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const rosetteGeo = tGeo(createBlossomPetalRosetteGeo());
    const stamenGeo = tGeo(new THREE.SphereGeometry(0.013, 6, 5));
    const budGeo = tGeo(new THREE.SphereGeometry(0.019, 6, 5));
    budGeo.scale(0.85, 1.22, 0.85);
    const leafGeo = tGeo(createCurvedBlossomLeafGeo());

    const bloomMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.52, side: THREE.DoubleSide }));
    const stamenMat = tMat(new THREE.MeshStandardMaterial({ color: isMai ? '#D96012' : '#E24578', roughness: 0.48 }));
    const budMat = tMat(new THREE.MeshStandardMaterial({ color: isMai ? '#E4B81E' : '#C93262', roughness: 0.44 }));
    const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.46, side: THREE.DoubleSide }));

    // Build bloom, bud, and leaf transforms hugging actual 3D branches & twigs!
    const bloomMatrices: THREE.Matrix4[] = [];
    const bloomColors: THREE.Color[] = [];
    const budMatrices: THREE.Matrix4[] = [];
    const leafMatrices: THREE.Matrix4[] = [];
    const leafColors: THREE.Color[] = [];
    const dummy = new THREE.Object3D();
    const tmpP = new THREE.Vector3();

    const baseSw = new THREE.Color(color);
    const paletteMai = [
      baseSw.clone(),
      new THREE.Color('#FFE559'),
      new THREE.Color('#FFD026'),
      new THREE.Color('#FFF194'),
    ];
    const paletteDao = [
      baseSw.clone(),
      new THREE.Color('#FBCFE8'),
      new THREE.Color('#F472B6'),
      new THREE.Color('#FFE4F0'),
    ];
    const bPal = isMai ? paletteMai : paletteDao;
    const lPal = [
      new THREE.Color(isMai ? '#3E8E36' : '#4C8E3E'),
      new THREE.Color(isMai ? '#5CA93B' : '#65A84A'),
      new THREE.Color(isMai ? '#79C046' : '#7EBA5B'),
    ];

    twigCurves.forEach((curve, ci) => {
      const isPrimary = ci < 7;
      const numBlooms = isPrimary ? 8 : 5;
      for (let i = 0; i < numBlooms; i++) {
        const t = isPrimary ? 0.34 + (i / numBlooms) * 0.66 : 0.25 + (i / numBlooms) * 0.75;
        curve.getPointAt(Math.min(1, t), tmpP);
        const ox = (rand() - 0.5) * 0.13;
        const oy = (rand() - 0.3) * 0.11;
        const oz = (rand() - 0.5) * 0.13;
        dummy.position.set(tmpP.x + ox, tmpP.y + oy, tmpP.z + oz);
        dummy.rotation.set(
          (rand() - 0.5) * 1.45,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 1.45
        );
        dummy.scale.setScalar(0.84 + rand() * 0.48);
        dummy.updateMatrix();
        bloomMatrices.push(dummy.matrix.clone());
        bloomColors.push(bPal[Math.floor(rand() * bPal.length)]);
      }

      const numBuds = isPrimary ? 2 : 1;
      for (let i = 0; i < numBuds; i++) {
        curve.getPointAt(0.45 + rand() * 0.55, tmpP);
        dummy.position.set(
          tmpP.x + (rand() - 0.5) * 0.11,
          tmpP.y + 0.02 + rand() * 0.06,
          tmpP.z + (rand() - 0.5) * 0.11
        );
        dummy.rotation.set((rand() - 0.5) * 0.8, rand() * Math.PI * 2, (rand() - 0.5) * 0.8);
        dummy.scale.setScalar(0.85 + rand() * 0.35);
        dummy.updateMatrix();
        budMatrices.push(dummy.matrix.clone());
      }

      const numLeaves = isPrimary ? 3 : 2;
      for (let i = 0; i < numLeaves; i++) {
        curve.getPointAt(0.28 + rand() * 0.72, tmpP);
        dummy.position.set(
          tmpP.x + (rand() - 0.5) * 0.09,
          tmpP.y - 0.02 + (rand() - 0.5) * 0.07,
          tmpP.z + (rand() - 0.5) * 0.09
        );
        dummy.rotation.set(0.18 + (rand() - 0.5) * 0.55, rand() * Math.PI * 2, (rand() - 0.5) * 0.5);
        dummy.scale.setScalar(0.88 + rand() * 0.42);
        dummy.updateMatrix();
        leafMatrices.push(dummy.matrix.clone());
        leafColors.push(lPal[Math.floor(rand() * lPal.length)]);
      }
    });

    // Scatter 8 fallen petals gently onto potting soil
    for (let i = 0; i < 8; i++) {
      const pa = (i / 8) * Math.PI * 2 + rand() * 0.4;
      const pr = 0.07 + rand() * 0.10;
      dummy.position.set(Math.cos(pa) * pr, 0.289, Math.sin(pa) * pr);
      dummy.rotation.set(0.08 * (rand() - 0.5), rand() * Math.PI * 2, 0.08 * (rand() - 0.5));
      dummy.scale.setScalar(0.56);
      dummy.updateMatrix();
      bloomMatrices.push(dummy.matrix.clone());
      bloomColors.push(bPal[i % bPal.length]);
    }

    const bloomInst = new THREE.InstancedMesh(rosetteGeo, bloomMat, bloomMatrices.length);
    const stamenInst = new THREE.InstancedMesh(stamenGeo, stamenMat, bloomMatrices.length);
    bloomMatrices.forEach((m, i) => {
      bloomInst.setMatrixAt(i, m);
      bloomInst.setColorAt(i, bloomColors[i]);
      // Offset stamen slightly along local +Y inside each cupped rosette
      const sm = m.clone();
      const upOffset = new THREE.Vector3(0, 0.011, 0).applyMatrix4(m);
      sm.setPosition(upOffset);
      stamenInst.setMatrixAt(i, sm);
    });
    bloomInst.instanceMatrix.needsUpdate = true;
    if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
    stamenInst.instanceMatrix.needsUpdate = true;
    bloomInst.computeBoundingSphere();
    stamenInst.computeBoundingSphere();
    group.add(bloomInst, stamenInst);

    const budInst = new THREE.InstancedMesh(budGeo, budMat, budMatrices.length);
    budMatrices.forEach((m, i) => budInst.setMatrixAt(i, m));
    budInst.instanceMatrix.needsUpdate = true;
    budInst.computeBoundingSphere();
    group.add(budInst);

    const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafMatrices.length);
    leafMatrices.forEach((m, i) => {
      leafInst.setMatrixAt(i, m);
      leafInst.setColorAt(i, leafColors[i]);
    });
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    leafInst.computeBoundingSphere();
    group.add(leafInst);

    // Clearly visible swaying red silk cords (dây đỏ) + calligraphic Bao lì xì đỏ + gold coin tassels!
    const charms: THREE.Object3D[] = [];
    const envSpecs: Array<{ pos: [number, number, number]; glyph: string; ry: number; cordLen: number }> = [
      { pos: [-0.34, 0.72, 0.14], glyph: 'Lộc', ry: 0.35, cordLen: 0.11 },
      { pos: [0.36, 0.76, 0.02], glyph: 'Phúc', ry: -0.45, cordLen: 0.12 },
      { pos: [-0.26, 0.94, 0.16], glyph: 'Tài', ry: 0.25, cordLen: 0.10 },
      { pos: [0.28, 0.98, 0.18], glyph: 'An', ry: -0.25, cordLen: 0.11 },
      { pos: [-0.24, 0.95, -0.17], glyph: 'Thọ', ry: 2.75, cordLen: 0.12 },
    ];
    envSpecs.forEach(({ pos, glyph, ry, cordLen }) => {
      const envGrp = new THREE.Group();
      envGrp.position.set(pos[0], pos[1], pos[2]);
      envGrp.rotation.y = ry;

      // Thick visible crimson silk hanging cord (dây đỏ) + tie ring around branch
      const tieRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.015, 0.004, 6, 12)), redCordMat);
      tieRing.rotation.x = Math.PI / 2;
      const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0042, 0.0042, cordLen, 6)), redCordMat);
      cord.position.y = -cordLen * 0.5;
      // Decorative gold knot bead right above envelope
      const topKnot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.010, 7, 6)), goldTasselMat);
      topKnot.position.y = -cordLen + 0.002;

      // Crisp double-sided red & gold calligraphic Bao lì xì envelope
      const envTex = createBaoLiXiTexture(glyph, maxAnisotropy);
      const faceMat = tMat(new THREE.MeshStandardMaterial({ map: envTex, roughness: 0.34, metalness: 0.08 }));
      const edgeMat = redSilkMat;
      const envMesh = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(0.062, 0.094, 0.009)),
        [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]
      );
      const envCenterY = -cordLen - 0.048;
      envMesh.position.y = envCenterY;

      // Flowing bottom red & gold silk tassel
      const botKnot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009, 6, 6)), goldTasselMat);
      botKnot.position.y = envCenterY - 0.052;
      const tasselCollar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.009, 0.012, 8)), goldMat);
      tasselCollar.position.y = envCenterY - 0.064;
      const tasselSkirt = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.015, 0.056, 10)), redSilkMat);
      tasselSkirt.position.y = envCenterY - 0.096;
      const tasselGold = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.016, 8)), goldTasselMat);
      tasselGold.position.y = envCenterY - 0.072;

      envGrp.add(tieRing, cord, topKnot, envMesh, botKnot, tasselCollar, tasselSkirt, tasselGold);
      group.add(envGrp);
      charms.push(envGrp);
    });

    // 3 Dây đỏ treo khánh / đồng tiền vàng (hanging red silk tassel cords with gold lucky coin!)
    const cordCharms: Array<{ pos: [number, number, number]; cordLen: number }> = [
      { pos: [-0.41, 0.78, 0.08], cordLen: 0.13 },
      { pos: [0.42, 0.82, 0.04], cordLen: 0.12 },
      { pos: [0.22, 1.13, -0.15], cordLen: 0.13 },
    ];
    cordCharms.forEach(({ pos, cordLen }) => {
      const cGrp = new THREE.Group();
      cGrp.position.set(pos[0], pos[1], pos[2]);

      const tie = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.014, 0.004, 6, 12)), redCordMat);
      tie.rotation.x = Math.PI / 2;
      const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0044, 0.0044, cordLen, 6)), redCordMat);
      cord.position.y = -cordLen * 0.5;

      // Sculpted red Chinese diamond knot (nút thắt đồng tâm)
      const knotDiamond = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.036, 0.036, 0.012)), redSilkMat);
      knotDiamond.rotation.z = Math.PI / 4;
      knotDiamond.position.y = -cordLen - 0.022;
      const knotBorder = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.024, 0.024, 0.014)), goldMat);
      knotBorder.rotation.z = Math.PI / 4;
      knotBorder.position.y = -cordLen - 0.022;

      // Hanging gold lucky coin ring below knot
      const link = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.026, 6)), redCordMat);
      link.position.y = -cordLen - 0.056;
      const coin = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.022, 0.007, 8, 18)), goldMat);
      coin.position.y = -cordLen - 0.088;

      // Long lush crimson silk tassel
      const tCollar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.009, 0.014, 8)), goldMat);
      tCollar.position.y = -cordLen - 0.118;
      const tSkirt = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.016, 0.072, 10)), redSilkMat);
      tSkirt.position.y = -cordLen - 0.160;

      cGrp.add(tie, cord, knotDiamond, knotBorder, link, coin, tCollar, tSkirt);
      group.add(cGrp);
      charms.push(cGrp);
    });

    tickInteractive = (elapsed: number) => {
      charms.forEach((ch, idx) => {
        ch.rotation.z = Math.sin(elapsed * 2.0 + idx * 1.25) * 0.085;
        ch.rotation.x = Math.cos(elapsed * 1.6 + idx * 0.95) * 0.04;
      });
    };
  } else if (kind === 'tet-kumquat-tree') {
    // Festive Potted Tết Cây Quất — built with the EXACT beloved bonsai architecture as Cây Mai / Cây Đào!
    const potColor = color || '#C7402D';
    const potMat = tMat(new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.24, metalness: 0.10 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#F0C24A', roughness: 0.22, metalness: 0.84 }));
    const soilMat = tMat(new THREE.MeshStandardMaterial({ color: '#452D1E', roughness: 0.94 }));
    const mossMat = tMat(new THREE.MeshStandardMaterial({ color: '#5A8C3C', roughness: 0.88 }));
    const barkMat = tMat(new THREE.MeshStandardMaterial({ color: '#563924', roughness: 0.90 }));
    const redSilkMat = tMat(new THREE.MeshStandardMaterial({ color: '#DA1920', roughness: 0.36, metalness: 0.08 }));
    const redCordMat = tMat(new THREE.MeshStandardMaterial({ color: '#E01E24', roughness: 0.44 }));
    const goldTasselMat = tMat(new THREE.MeshStandardMaterial({ color: '#F5C94B', roughness: 0.32, metalness: 0.55 }));

    // Ornate flared ceramic Tết planter pot matching Cây Mai & Cây Đào
    const potProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.138, 0.0),
      new THREE.Vector2(0.154, 0.032),
      new THREE.Vector2(0.142, 0.056),
      new THREE.Vector2(0.200, 0.152),
      new THREE.Vector2(0.222, 0.242),
      new THREE.Vector2(0.242, 0.292),
      new THREE.Vector2(0.234, 0.308),
      new THREE.Vector2(0.202, 0.300),
      new THREE.Vector2(0.190, 0.256),
      new THREE.Vector2(0.0, 0.256),
    ];
    group.add(new THREE.Mesh(tGeo(new THREE.LatheGeometry(potProfile, 28)), potMat));
    const potRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.230, 0.011, 10, 28)), goldMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.298;
    const potFoot = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.150, 0.010, 8, 24)), goldMat);
    potFoot.rotation.x = Math.PI / 2;
    potFoot.position.y = 0.034;
    const potBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.209, 0.008, 8, 28)), goldMat);
    potBand.rotation.x = Math.PI / 2;
    potBand.position.y = 0.172;
    group.add(potRim, potFoot, potBand);

    for (let m = 0; m < 4; m++) {
      const ma = (m / 4) * Math.PI * 2 + Math.PI * 0.25;
      const med = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.025, 0.005, 6, 14)), goldMat);
      med.position.set(Math.sin(ma) * 0.213, 0.172, Math.cos(ma) * 0.213);
      med.rotation.y = ma;
      group.add(med);
    }

    // Festive red silk sash & sculpted front bow
    const sash = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.224, 0.011, 8, 28)), redSilkMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.250;
    const bowGrp = new THREE.Group();
    bowGrp.position.set(0, 0.250, 0.230);
    bowGrp.add(new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 8, 7)), goldTasselMat));
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.027, 0.010, 7, 14)), redSilkMat);
      loop.position.set(side * 0.033, 0.004, 0.006);
      loop.rotation.set(0.2, side * -0.35, side * -0.18);
      loop.scale.set(1.2, 0.85, 0.72);
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.008, -0.008, 0.008),
        new THREE.Vector3(side * 0.026, -0.056, 0.012),
        new THREE.Vector3(side * 0.040, -0.110, 0.002),
      ]);
      const tail = new THREE.Mesh(tGeo(new THREE.TubeGeometry(tailCurve, 8, 0.0085, 6, false)), redSilkMat);
      bowGrp.add(loop, tail);
    }
    group.add(sash, bowGrp);

    // Rich dark soil mound + soft moss cushions
    const soil = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.194, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), soilMat);
    soil.scale.set(1, 0.16, 1);
    soil.position.y = 0.256;
    group.add(soil);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const moss = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.036 + (i % 2) * 0.011, 8, 6)), mossMat);
      moss.scale.set(1.25, 0.34, 1.0);
      moss.position.set(Math.cos(a) * 0.120, 0.276, Math.sin(a) * 0.120);
      group.add(moss);
    }

    // Graceful gnarled tapered bonsai trunk + 3 gripping exposed roots
    const trunkPts = [
      new THREE.Vector3(0.0, 0.24, 0.0),
      new THREE.Vector3(-0.032, 0.44, 0.020),
      new THREE.Vector3(0.036, 0.66, -0.018),
      new THREE.Vector3(-0.012, 0.87, 0.014),
      new THREE.Vector3(0.008, 1.06, -0.008),
    ];
    group.add(new THREE.Mesh(tGeo(createTaperedBranchGeo(trunkPts, 0.052, 0.015, 18, 9)), barkMat));
    for (const rPts of [
      [new THREE.Vector3(-0.01, 0.30, 0.02), new THREE.Vector3(-0.070, 0.280, 0.066), new THREE.Vector3(-0.122, 0.266, 0.102)],
      [new THREE.Vector3(0.02, 0.295, 0.0), new THREE.Vector3(0.084, 0.280, 0.040), new THREE.Vector3(0.138, 0.266, 0.060)],
      [new THREE.Vector3(0.0, 0.30, -0.02), new THREE.Vector3(0.014, 0.278, -0.092), new THREE.Vector3(-0.016, 0.264, -0.142)],
    ]) {
      group.add(new THREE.Mesh(tGeo(createTaperedBranchGeo(rPts, 0.024, 0.008, 6, 6)), barkMat));
    }

    // Sculptural airy bonsai limbs + twigs framing golden kumquat clusters!
    const limbSpecs: Array<{ pts: THREE.Vector3[]; r0: number; r1: number }> = [
      // Lower sweeping skirt (full classic Tết shape)
      { pts: [new THREE.Vector3(-0.018, 0.48, 0.014), new THREE.Vector3(-0.18, 0.56, 0.09), new THREE.Vector3(-0.33, 0.65, 0.13), new THREE.Vector3(-0.40, 0.71, 0.09)], r0: 0.024, r1: 0.007 },
      { pts: [new THREE.Vector3(0.024, 0.52, -0.010), new THREE.Vector3(0.19, 0.60, -0.04), new THREE.Vector3(0.34, 0.68, -0.01), new THREE.Vector3(0.41, 0.74, 0.04)], r0: 0.023, r1: 0.007 },
      { pts: [new THREE.Vector3(0.016, 0.54, 0.012), new THREE.Vector3(-0.06, 0.63, 0.22), new THREE.Vector3(-0.09, 0.69, 0.33)], r0: 0.019, r1: 0.006 },
      { pts: [new THREE.Vector3(-0.012, 0.56, -0.016), new THREE.Vector3(0.08, 0.66, -0.22), new THREE.Vector3(0.12, 0.73, -0.32)], r0: 0.019, r1: 0.006 },
      // Mid balanced limbs
      { pts: [new THREE.Vector3(0.016, 0.68, -0.014), new THREE.Vector3(-0.15, 0.80, -0.14), new THREE.Vector3(-0.28, 0.90, -0.18)], r0: 0.020, r1: 0.006 },
      { pts: [new THREE.Vector3(0.014, 0.72, 0.008), new THREE.Vector3(0.17, 0.84, 0.13), new THREE.Vector3(0.30, 0.93, 0.17)], r0: 0.020, r1: 0.006 },
      // Upper crown limbs + apex
      { pts: [new THREE.Vector3(-0.008, 0.84, 0.012), new THREE.Vector3(-0.14, 0.95, 0.12), new THREE.Vector3(-0.23, 1.04, 0.14)], r0: 0.016, r1: 0.005 },
      { pts: [new THREE.Vector3(0.004, 0.88, -0.004), new THREE.Vector3(0.13, 0.99, -0.12), new THREE.Vector3(0.21, 1.09, -0.14)], r0: 0.016, r1: 0.005 },
      { pts: [new THREE.Vector3(0.006, 0.98, -0.006), new THREE.Vector3(-0.02, 1.10, 0.02), new THREE.Vector3(0.03, 1.21, -0.02)], r0: 0.014, r1: 0.005 },
      // Fine secondary twigs for natural layered fullness
      { pts: [new THREE.Vector3(-0.18, 0.56, 0.09), new THREE.Vector3(-0.26, 0.68, 0.21)], r0: 0.011, r1: 0.004 },
      { pts: [new THREE.Vector3(-0.18, 0.56, 0.09), new THREE.Vector3(-0.24, 0.66, -0.10)], r0: 0.011, r1: 0.004 },
      { pts: [new THREE.Vector3(0.19, 0.60, -0.04), new THREE.Vector3(0.26, 0.72, 0.15)], r0: 0.011, r1: 0.004 },
      { pts: [new THREE.Vector3(0.19, 0.60, -0.04), new THREE.Vector3(0.25, 0.71, -0.20)], r0: 0.011, r1: 0.004 },
      { pts: [new THREE.Vector3(-0.15, 0.80, -0.14), new THREE.Vector3(-0.10, 0.94, -0.24)], r0: 0.010, r1: 0.004 },
      { pts: [new THREE.Vector3(0.17, 0.84, 0.13), new THREE.Vector3(0.13, 0.98, 0.23)], r0: 0.010, r1: 0.004 },
      { pts: [new THREE.Vector3(-0.14, 0.95, 0.12), new THREE.Vector3(-0.07, 1.09, 0.07)], r0: 0.009, r1: 0.004 },
      { pts: [new THREE.Vector3(0.13, 0.99, -0.12), new THREE.Vector3(0.07, 1.14, -0.07)], r0: 0.009, r1: 0.004 },
      { pts: [new THREE.Vector3(-0.02, 1.10, 0.02), new THREE.Vector3(-0.13, 1.19, -0.02)], r0: 0.008, r1: 0.004 },
      { pts: [new THREE.Vector3(-0.02, 1.10, 0.02), new THREE.Vector3(0.11, 1.20, 0.07)], r0: 0.008, r1: 0.004 },
    ];

    const twigCurves: THREE.CatmullRomCurve3[] = [];
    for (const spec of limbSpecs) {
      group.add(new THREE.Mesh(tGeo(createTaperedBranchGeo(spec.pts, spec.r0, spec.r1, 10, 7)), barkMat));
      twigCurves.push(new THREE.CatmullRomCurve3(spec.pts));
    }

    let seed = 6427;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Exact same clean untextured curved leaf & 5-petal blossom geometries as Cây Mai / Cây Đào!
    const leafGeo = tGeo(createCurvedBlossomLeafGeo());
    const rosetteGeo = tGeo(createBlossomPetalRosetteGeo());
    const stamenGeo = tGeo(new THREE.SphereGeometry(0.011, 6, 5));
    const fruitGeo = tGeo(new THREE.SphereGeometry(0.026, 12, 9));
    fruitGeo.scale(0.90, 1.12, 0.90);
    const calyxGeo = tGeo(new THREE.CylinderGeometry(0.006, 0.003, 0.008, 6));

    const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.48, side: THREE.DoubleSide }));
    const fruitMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.34, metalness: 0.04 }));
    const calyxMat = tMat(new THREE.MeshStandardMaterial({ color: '#2E6A2A', roughness: 0.62 }));
    const bloomMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFDF7', roughness: 0.52, side: THREE.DoubleSide }));
    const stamenMat = tMat(new THREE.MeshStandardMaterial({ color: '#F5B822', roughness: 0.44 }));

    const leafMatrices: THREE.Matrix4[] = [];
    const leafColors: THREE.Color[] = [];
    const fruitMatrices: THREE.Matrix4[] = [];
    const fruitColors: THREE.Color[] = [];
    const bloomMatrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    const tmpP = new THREE.Vector3();

    const lPal = [
      new THREE.Color('#2E7E32'),
      new THREE.Color('#3F963B'),
      new THREE.Color('#56AD42'),
      new THREE.Color('#6EC04C'),
    ];
    const fPal = [
      new THREE.Color('#FF7A12'),
      new THREE.Color('#FF9E18'),
      new THREE.Color('#FFB81C'),
      new THREE.Color('#FFD22C'),
      new THREE.Color('#78BE36'), // rare fresh lime-green unripe kumquat!
    ];

    twigCurves.forEach((curve, ci) => {
      const isPrimary = ci < 9;
      // Rich crisp dainty citrus foliage fanning naturally along EVERY twig
      const numLeaves = isPrimary ? 9 : 6;
      for (let i = 0; i < numLeaves; i++) {
        const t = isPrimary ? 0.24 + (i / numLeaves) * 0.76 : 0.20 + (i / numLeaves) * 0.80;
        curve.getPointAt(Math.min(1, t), tmpP);
        dummy.position.set(
          tmpP.x + (rand() - 0.5) * 0.11,
          tmpP.y + (rand() - 0.4) * 0.08,
          tmpP.z + (rand() - 0.5) * 0.11
        );
        dummy.rotation.set(
          0.16 + (rand() - 0.5) * 0.65,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 0.55
        );
        dummy.scale.setScalar(0.95 + rand() * 0.45);
        dummy.updateMatrix();
        leafMatrices.push(dummy.matrix.clone());
        leafColors.push(lPal[Math.floor(rand() * lPal.length)]);
      }

      // Abundant plump golden-orange kumquats hanging gently underneath the twigs!
      const numFruits = isPrimary ? 4 : 2;
      for (let i = 0; i < numFruits; i++) {
        const t = 0.36 + (i / numFruits) * 0.62 + (rand() - 0.5) * 0.08;
        curve.getPointAt(Math.min(1, Math.max(0.2, t)), tmpP);
        dummy.position.set(
          tmpP.x + (rand() - 0.5) * 0.095,
          tmpP.y - 0.022 - rand() * 0.032,
          tmpP.z + (rand() - 0.5) * 0.095
        );
        dummy.rotation.set((rand() - 0.5) * 0.28, rand() * Math.PI * 2, (rand() - 0.5) * 0.28);
        dummy.scale.setScalar(0.84 + rand() * 0.32);
        dummy.updateMatrix();
        fruitMatrices.push(dummy.matrix.clone());
        // Mostly vibrant orange & gold, ~12% fresh green baby kumquats
        const fi = rand() < 0.12 ? 4 : Math.floor(rand() * 4);
        fruitColors.push(fPal[fi]);
      }

      // Delicate white 5-petal citrus blossoms dotting branch tips
      const numBlooms = isPrimary ? 2 : 1;
      for (let i = 0; i < numBlooms; i++) {
        curve.getPointAt(0.45 + rand() * 0.52, tmpP);
        dummy.position.set(
          tmpP.x + (rand() - 0.5) * 0.11,
          tmpP.y + 0.025 + rand() * 0.055,
          tmpP.z + (rand() - 0.5) * 0.11
        );
        dummy.rotation.set((rand() - 0.5) * 1.1, rand() * Math.PI * 2, (rand() - 0.5) * 1.1);
        dummy.scale.setScalar(0.68 + rand() * 0.24);
        dummy.updateMatrix();
        bloomMatrices.push(dummy.matrix.clone());
      }
    });

    const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafMatrices.length);
    leafMatrices.forEach((m, i) => {
      leafInst.setMatrixAt(i, m);
      leafInst.setColorAt(i, leafColors[i]);
    });
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    leafInst.computeBoundingSphere();
    group.add(leafInst);

    const fruitInst = new THREE.InstancedMesh(fruitGeo, fruitMat, fruitMatrices.length);
    const calyxInst = new THREE.InstancedMesh(calyxGeo, calyxMat, fruitMatrices.length);
    fruitMatrices.forEach((m, i) => {
      fruitInst.setMatrixAt(i, m);
      fruitInst.setColorAt(i, fruitColors[i]);
      const cm = m.clone();
      const capOff = new THREE.Vector3(0, 0.027, 0).applyMatrix4(m);
      cm.setPosition(capOff);
      calyxInst.setMatrixAt(i, cm);
    });
    fruitInst.instanceMatrix.needsUpdate = true;
    if (fruitInst.instanceColor) fruitInst.instanceColor.needsUpdate = true;
    calyxInst.instanceMatrix.needsUpdate = true;
    fruitInst.computeBoundingSphere();
    calyxInst.computeBoundingSphere();
    group.add(fruitInst, calyxInst);

    const bloomInst = new THREE.InstancedMesh(rosetteGeo, bloomMat, bloomMatrices.length);
    const stamenInst = new THREE.InstancedMesh(stamenGeo, stamenMat, bloomMatrices.length);
    bloomMatrices.forEach((m, i) => {
      bloomInst.setMatrixAt(i, m);
      const sm = m.clone();
      const upOff = new THREE.Vector3(0, 0.010, 0).applyMatrix4(m);
      sm.setPosition(upOff);
      stamenInst.setMatrixAt(i, sm);
    });
    bloomInst.instanceMatrix.needsUpdate = true;
    stamenInst.instanceMatrix.needsUpdate = true;
    bloomInst.computeBoundingSphere();
    stamenInst.computeBoundingSphere();
    group.add(bloomInst, stamenInst);

    // Scatter 6 fallen citrus blossom petals gently on dark soil
    const fallInst = new THREE.InstancedMesh(rosetteGeo, bloomMat, 6);
    for (let i = 0; i < 6; i++) {
      const pa = (i / 6) * Math.PI * 2 + 0.4;
      const pr = 0.08 + rand() * 0.085;
      dummy.position.set(Math.cos(pa) * pr, 0.285, Math.sin(pa) * pr);
      dummy.rotation.set(0.06, rand() * Math.PI * 2, 0.06);
      dummy.scale.setScalar(0.46);
      dummy.updateMatrix();
      fallInst.setMatrixAt(i, dummy.matrix);
    }
    fallInst.instanceMatrix.needsUpdate = true;
    group.add(fallInst);

    // Exact matching calligraphic Bao lì xì đỏ + Dây đỏ đồng xu vàng charms!
    const charms: THREE.Object3D[] = [];
    const envSpecs: Array<{ pos: [number, number, number]; glyph: string; ry: number; cordLen: number }> = [
      { pos: [-0.33, 0.65, 0.13], glyph: 'Lộc', ry: 0.35, cordLen: 0.10 },
      { pos: [0.34, 0.68, -0.01], glyph: 'Phúc', ry: -0.45, cordLen: 0.11 },
      { pos: [-0.24, 0.88, 0.14], glyph: 'Tài', ry: 0.25, cordLen: 0.09 },
      { pos: [0.28, 0.92, 0.16], glyph: 'An', ry: -0.25, cordLen: 0.10 },
      { pos: [-0.22, 0.90, -0.17], glyph: 'Thọ', ry: 2.75, cordLen: 0.11 },
    ];
    envSpecs.forEach(({ pos, glyph, ry, cordLen }) => {
      const envGrp = new THREE.Group();
      envGrp.position.set(pos[0], pos[1], pos[2]);
      envGrp.rotation.y = ry;
      const tieRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.014, 0.004, 6, 12)), redCordMat);
      tieRing.rotation.x = Math.PI / 2;
      const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.004, 0.004, cordLen, 6)), redCordMat);
      cord.position.y = -cordLen * 0.5;
      const topKnot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009, 7, 6)), goldTasselMat);
      topKnot.position.y = -cordLen + 0.002;
      const envTex = createBaoLiXiTexture(glyph, maxAnisotropy);
      const faceMat = tMat(new THREE.MeshStandardMaterial({ map: envTex, roughness: 0.34, metalness: 0.08 }));
      const envMesh = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(0.056, 0.086, 0.0085)),
        [redSilkMat, redSilkMat, redSilkMat, redSilkMat, faceMat, faceMat]
      );
      const envCenterY = -cordLen - 0.044;
      envMesh.position.y = envCenterY;
      const botKnot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0085, 6, 6)), goldTasselMat);
      botKnot.position.y = envCenterY - 0.048;
      const tasselCollar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0065, 0.0085, 0.011, 8)), goldMat);
      tasselCollar.position.y = envCenterY - 0.060;
      const tasselSkirt = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.014, 0.052, 10)), redSilkMat);
      tasselSkirt.position.y = envCenterY - 0.090;
      const tasselGold = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0075, 0.011, 0.015, 8)), goldTasselMat);
      tasselGold.position.y = envCenterY - 0.067;
      envGrp.add(tieRing, cord, topKnot, envMesh, botKnot, tasselCollar, tasselSkirt, tasselGold);
      group.add(envGrp);
      charms.push(envGrp);
    });

    const cordCharms: Array<{ pos: [number, number, number]; cordLen: number }> = [
      { pos: [-0.39, 0.70, 0.08], cordLen: 0.11 },
      { pos: [0.40, 0.73, 0.04], cordLen: 0.11 },
      { pos: [0.20, 1.07, -0.14], cordLen: 0.12 },
    ];
    cordCharms.forEach(({ pos, cordLen }) => {
      const cGrp = new THREE.Group();
      cGrp.position.set(pos[0], pos[1], pos[2]);
      const tie = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.013, 0.004, 6, 12)), redCordMat);
      tie.rotation.x = Math.PI / 2;
      const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0042, 0.0042, cordLen, 6)), redCordMat);
      cord.position.y = -cordLen * 0.5;
      const knotDiamond = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.032, 0.032, 0.011)), redSilkMat);
      knotDiamond.rotation.z = Math.PI / 4;
      knotDiamond.position.y = -cordLen - 0.020;
      const knotBorder = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.021, 0.021, 0.013)), goldMat);
      knotBorder.rotation.z = Math.PI / 4;
      knotBorder.position.y = -cordLen - 0.020;
      const link = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0036, 0.0036, 0.024, 6)), redCordMat);
      link.position.y = -cordLen - 0.052;
      const coin = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.020, 0.0065, 8, 18)), goldMat);
      coin.position.y = -cordLen - 0.082;
      const tCollar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0065, 0.0085, 0.013, 8)), goldMat);
      tCollar.position.y = -cordLen - 0.110;
      const tSkirt = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.015, 0.066, 10)), redSilkMat);
      tSkirt.position.y = -cordLen - 0.148;
      cGrp.add(tie, cord, knotDiamond, knotBorder, link, coin, tCollar, tSkirt);
      group.add(cGrp);
      charms.push(cGrp);
    });

    tickInteractive = (elapsed: number) => {
      charms.forEach((ch, idx) => {
        ch.rotation.z = Math.sin(elapsed * 2.0 + idx * 1.25) * 0.085;
        ch.rotation.x = Math.cos(elapsed * 1.6 + idx * 0.95) * 0.04;
      });
    };
  } else if (kind === 'tet-hoanh-phi-phuc') {
    // Traditional Carved Vietnamese Hoành Phi Horizontal Plaque — Vietnamese brush calligraphy!
    const backWood = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture('#3A1912', maxAnisotropy)), roughness: 0.42 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#EBC04D', roughness: 0.25, metalness: 0.80 }));
    const faceMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createHoanhPhiTexture('An Khang Thịnh Vượng', 'Phúc Lộc Đầy Nhà', color, maxAnisotropy)),
        roughness: 0.28,
        metalness: 0.18,
      })
    );
    // Stepped rosewood backing + carved gold border frame
    addRoundedBox(1.30, 0.50, 0.030, 0, 0.23, 0.014, backWood, 0.014, 0.004);
    addRoundedBox(1.24, 0.44, 0.036, 0, 0.23, 0.028, goldMat, 0.012, 0.004);
    const panel = addBox(1.16, 0.36, 0.020, 0, 0.23, 0.048, faceMat);
    panel.castShadow = false;
    // Carved top hanging brackets
    for (const bx of [-0.46, 0.46]) {
      const cap = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.020, 0.006, 8, 14)), goldMat);
      cap.position.set(bx, 0.485, 0.024);
      group.add(cap);
    }
  } else if (kind === 'tet-cuon-thu') {
    // Traditional Vietnamese Carved Scroll Plaque — Cuốn Thư ("Vạn Sự Như Ý" brush calligraphy!)
    const backWood = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture('#3A1912', maxAnisotropy)), roughness: 0.42 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#EBC04D', roughness: 0.24, metalness: 0.82 }));
    const faceMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createHoanhPhiTexture('Vạn Sự Như Ý', 'Xuân Mới Bình An', color, maxAnisotropy)),
        roughness: 0.28,
        metalness: 0.18,
      })
    );
    // Stepped rosewood backing + arched gold scroll center body
    addRoundedBox(1.22, 0.49, 0.026, 0, 0.27, 0.014, backWood, 0.016, 0.004);
    addRoundedBox(1.16, 0.44, 0.036, 0, 0.27, 0.030, goldMat, 0.018, 0.005);
    const panel = addBox(1.06, 0.35, 0.018, 0, 0.27, 0.052, faceMat);
    panel.castShadow = false;
    // Sculpted rolled wooden scroll cylinders on left & right wings
    for (const sx of [-0.61, 0.61]) {
      const roll = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.040, 0.040, 0.48, 16)), backWood);
      roll.position.set(sx, 0.27, 0.042);
      const capTop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.030, 16)), goldMat);
      capTop.position.set(sx, 0.505, 0.042);
      const capBot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.030, 16)), goldMat);
      capBot.position.set(sx, 0.035, 0.042);
      group.add(roll, capTop, capBot);
    }
    // Ornate carved lotus crest on top center
    const crest = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.048, 12, 10)), goldMat);
    crest.scale.set(1.8, 0.72, 0.45);
    crest.position.set(0, 0.525, 0.042);
    group.add(crest);
  } else if (kind === 'tet-cau-doi-red' || kind === 'tet-cau-doi-wood') {
    // Traditional Pair of Hanging Vietnamese Couplets (Đôi câu đối đỏ / Đôi câu đối gỗ khảm vàng!)
    const isWood = kind === 'tet-cau-doi-wood';
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#F0C24A', roughness: 0.25, metalness: 0.80 }));
    const leftTex = tTex(
      createCauDoiTexture(
        isWood ? ['TỔ', 'TÔNG', 'CÔNG', 'ĐỨC', 'THIÊN', 'NIÊN', 'THỊNH'] : ['TÂN', 'NIÊN', 'HẠNH', 'PHÚC', 'BÌNH', 'AN', 'TIẾN'],
        color,
        maxAnisotropy
      )
    );
    const rightTex = tTex(
      createCauDoiTexture(
        isWood ? ['TỬ', 'HIẾU', 'TÔN', 'HIỀN', 'VẠN', 'ĐẠI', 'VINH'] : ['XUÂN', 'NHẬT', 'VINH', 'HOA', 'PHÚ', 'QUÝ', 'LAI'],
        color,
        maxAnisotropy
      )
    );
    const scrollW = isWood ? 0.24 : 0.22;
    const scrollH = isWood ? 1.02 : 0.94;
    for (const [sx, tex] of [[-0.58, leftTex], [0.58, rightTex]] as const) {
      const fMat = tMat(new THREE.MeshStandardMaterial({ map: tex, roughness: isWood ? 0.30 : 0.56 }));
      if (isWood) {
        addRoundedBox(scrollW + 0.032, scrollH + 0.036, 0.038, sx, 0.56, 0.022, goldMat, 0.014, 0.004);
      } else {
        // Rolled wooden dowels top & bottom + silk cords & crimson tassels
        for (const ry of [0.54 + scrollH * 0.5, 0.54 - scrollH * 0.5]) {
          const rod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.016, scrollW + 0.06, 12)), goldMat);
          rod.rotation.z = Math.PI / 2;
          rod.position.set(sx, ry, 0.028);
          group.add(rod);
        }
        const tassel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.020, 0.095, 10)), mainMat);
        tassel.position.set(sx, 0.54 - scrollH * 0.5 - 0.065, 0.028);
        group.add(tassel);
      }
      const scrollFace = addBox(scrollW, scrollH, 0.014, sx, 0.55, isWood ? 0.044 : 0.026, fMat);
      scrollFace.castShadow = false;
    }
  } else if (kind === 'tet-fan-decor') {
    // Custom 3D pleated Vietnamese silk wall fan with EXACT UV mapping (0..1 across semicircle — zero text clipping!)
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#F0C24A', roughness: 0.24, metalness: 0.82 }));
    const bambooMat = tMat(new THREE.MeshStandardMaterial({ color: '#5A3116', roughness: 0.46 }));
    const fanMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createTetFanTexture(color, maxAnisotropy)),
        roughness: 0.42,
        side: THREE.DoubleSide,
      })
    );

    const segs = 16;
    const fanR = 0.35;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    // Center pivot vertex 0
    positions.push(0, 0, 0);
    uvs.push(0.5, 0.0);
    for (let i = 0; i <= segs; i++) {
      const a = Math.PI - (i / segs) * Math.PI; // left (PI) -> right (0)
      const x = Math.cos(a) * fanR;
      const y = Math.sin(a) * fanR;
      const z = i % 2 === 0 ? 0.012 : -0.008; // authentic 3D pleated fan folds!
      positions.push(x, y, z);
      // Direct Cartesian UV matching the 512x256 texture (bottom center = 0.5, 0; top arc = y/R -> 1)!
      uvs.push(0.5 + x / (fanR * 2), y / fanR);
    }
    for (let i = 1; i <= segs; i++) {
      indices.push(0, i + 1, i);
    }
    const fanGeo = new THREE.BufferGeometry();
    fanGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    fanGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    fanGeo.setIndex(indices);
    fanGeo.computeVertexNormals();

    const fan = new THREE.Mesh(tGeo(fanGeo), fanMat);
    fan.position.set(0, 0.085, 0.036);
    const outerArc = new THREE.Mesh(tGeo(new THREE.TorusGeometry(fanR, 0.012, 10, 32, Math.PI)), goldMat);
    outerArc.position.set(0, 0.085, 0.038);
    // Slender dark bamboo guard ribs along the flat left & right bottom edges
    for (const s of [-1, 1]) {
      const rib = new THREE.Mesh(tGeo(new THREE.BoxGeometry(fanR + 0.012, 0.020, 0.014)), bambooMat);
      rib.position.set(s * (fanR * 0.5), 0.085, 0.042);
      group.add(rib);
    }
    // Raised golden pivot boss & hanging red silk tassel cord
    const pivot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.024, 16)), goldMat);
    pivot.rotation.x = Math.PI / 2;
    pivot.position.set(0, 0.085, 0.044);
    const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.003, 0.003, 0.048, 6)), goldMat);
    cord.position.set(0, 0.048, 0.040);
    const knot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), goldMat);
    knot.position.set(0, 0.022, 0.040);
    const tassel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.022, 0.088, 12)), mainMat);
    tassel.position.set(0, -0.024, 0.040);
    group.add(fan, outerArc, pivot, cord, knot, tassel);
  } else if (kind === 'tet-five-fruit-tray') {
    // Authentic Northern Vietnamese Mâm Ngũ Quả Tết:
    // Upturned cradling green banana hand (nải chuối xanh ngửa) + golden pomelo centered inside
    // + dragon fruit with green scales + curved ripe mango + leafed tangerines + red chili accents!
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8BC4A', roughness: 0.24, metalness: 0.80 }));
    const plateMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createPorcelainPlateTexture(color, maxAnisotropy)),
        roughness: 0.22,
        metalness: 0.06,
      })
    );
    const stemBrownMat = tMat(new THREE.MeshStandardMaterial({ color: '#4B321C', roughness: 0.88 }));
    const leafGreenMat = tMat(new THREE.MeshStandardMaterial({ color: '#2F7B36', roughness: 0.46, side: THREE.DoubleSide }));

    // Graceful pedestal Bát Tràng / lacquer fruit dish
    const footProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.092, 0.0),
      new THREE.Vector2(0.062, 0.022),
      new THREE.Vector2(0.052, 0.056),
      new THREE.Vector2(0.072, 0.078),
      new THREE.Vector2(0.184, 0.104),
      new THREE.Vector2(0.192, 0.118),
      new THREE.Vector2(0.174, 0.118),
      new THREE.Vector2(0.066, 0.090),
    ];
    group.add(new THREE.Mesh(tGeo(new THREE.LatheGeometry(footProfile, 28)), plateMat));
    const innerDish = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.172, 26)), plateMat);
    innerDish.rotation.x = -Math.PI / 2;
    innerDish.position.y = 0.099;
    const rim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.184, 0.007, 8, 28)), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.118;
    group.add(innerDish, rim);

    // 1. Nải chuối xanh ĐẶT NGỬA (upturned cradling hand forming a shallow bowl on the tray!)
    const bananaMat = tMat(new THREE.MeshStandardMaterial({ color: '#64A238', roughness: 0.46 }));
    const bananaDarkMat = tMat(new THREE.MeshStandardMaterial({ color: '#4E862B', roughness: 0.50 }));
    // Shared curved crown stem (cuống nải chuối) tucked low at the back
    const crownCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.088, 0.112, -0.078),
      new THREE.Vector3(-0.032, 0.118, -0.106),
      new THREE.Vector3(0.032, 0.118, -0.106),
      new THREE.Vector3(0.088, 0.112, -0.078),
    ]);
    group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(crownCurve, 12, 0.014, 8, false)), stemBrownMat));

    // Upper & lower tight rows of plump cradling green bananas curving upward at tips
    const addBananaRow = (count: number, rowY: number, zBack: number, radius: number, spread: number, mat: THREE.Material) => {
      for (let i = 0; i < count; i++) {
        const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1; // -1..1
        const angle = u * spread;
        const startX = Math.sin(angle) * 0.072;
        const startZ = zBack + (1 - Math.cos(angle)) * 0.055;
        const midX = Math.sin(angle) * 0.125;
        const midZ = startZ + Math.cos(angle) * 0.105;
        const tipX = Math.sin(angle) * 0.148;
        const tipZ = startZ + Math.cos(angle) * 0.188;
        const bCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(startX, rowY + 0.014, startZ),
          new THREE.Vector3(midX, rowY - 0.002, midZ),
          new THREE.Vector3(tipX, rowY + 0.044, tipZ),
        ]);
        const bMesh = new THREE.Mesh(tGeo(new THREE.TubeGeometry(bCurve, 10, radius, 8, false)), mat);
        group.add(bMesh);
        // Tiny dark brown flower tip (núm chuối)
        const tip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(radius * 0.34, 6, 5)), stemBrownMat);
        tip.position.set(tipX, rowY + 0.048, tipZ);
        group.add(tip);
      }
    };
    addBananaRow(6, 0.114, -0.098, 0.019, 1.02, bananaDarkMat);
    addBananaRow(5, 0.132, -0.088, 0.017, 0.88, bananaMat);

    // 2. Quả bưởi vàng (Bưởi Diễn) nestled RIGHT INSIDE the center cradle of the banana hand
    const pomeloMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createPomeloSkinTexture(maxAnisotropy)),
        roughness: 0.56,
      })
    );
    const pomeloProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.036, 0.004),
      new THREE.Vector2(0.062, 0.030),
      new THREE.Vector2(0.066, 0.062),
      new THREE.Vector2(0.048, 0.098),
      new THREE.Vector2(0.022, 0.116),
      new THREE.Vector2(0.0, 0.120),
    ];
    const pomelo = new THREE.Mesh(tGeo(new THREE.LatheGeometry(pomeloProfile, 22)), pomeloMat);
    pomelo.position.set(0, 0.136, -0.016);
    // Tiny woody stem + 2 glossy green citrus leaves crowning the pomelo
    const pStem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.003, 0.004, 0.026, 6)), stemBrownMat);
    pStem.position.set(0, 0.264, -0.016);
    for (const [ang, tilt] of [[0.6, 0.45], [-1.9, 0.52]]) {
      const lf = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 8, 6)), leafGreenMat);
      lf.scale.set(1.45, 0.18, 0.62);
      lf.position.set(Math.cos(ang) * 0.024, 0.266, -0.016 + Math.sin(ang) * 0.024);
      lf.rotation.set(0, -ang, tilt);
      group.add(lf);
    }
    group.add(pomelo, pStem);

    // 3. Quả thanh long đỏ (Dragon fruit with real green-tipped flaring scales!)
    const dragonMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createDragonFruitSkinTexture(maxAnisotropy)),
        roughness: 0.42,
      })
    );
    const scaleTipMat = tMat(new THREE.MeshStandardMaterial({ color: '#78AD38', roughness: 0.52 }));
    const dragonGrp = new THREE.Group();
    dragonGrp.position.set(-0.088, 0.162, 0.018);
    dragonGrp.rotation.set(0.28, 0.4, 0.42);
    const dBody = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.042, 16, 14)), dragonMat);
    dBody.scale.set(0.92, 1.28, 0.92);
    dragonGrp.add(dBody);
    for (let s = 0; s < 7; s++) {
      const a = (s / 7) * Math.PI * 2;
      const bract = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.009, 0.032, 6)), scaleTipMat);
      const sy = s % 2 === 0 ? 0.024 : -0.008;
      bract.position.set(Math.cos(a) * 0.036, sy, Math.sin(a) * 0.036);
      bract.rotation.set(Math.sin(a) * 0.72, -a, -Math.cos(a) * 0.72);
      dragonGrp.add(bract);
    }
    group.add(dragonGrp);

    // 4. Quả xoài vàng chín (curved teardrop mango with warm cheek)
    const mangoProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.022, 0.010),
      new THREE.Vector2(0.034, 0.036),
      new THREE.Vector2(0.032, 0.068),
      new THREE.Vector2(0.016, 0.094),
      new THREE.Vector2(0.0, 0.104),
    ];
    const mango = new THREE.Mesh(
      tGeo(new THREE.LatheGeometry(mangoProfile, 18)),
      tMat(new THREE.MeshStandardMaterial({ color: '#F6B828', roughness: 0.34 }))
    );
    mango.scale.set(1.05, 1.0, 0.84);
    mango.position.set(0.098, 0.132, 0.002);
    mango.rotation.set(0.32, -0.35, 0.58);
    group.add(mango);

    // 5. Three ripe tangerines / oranges (quýt/cam) nestled in the front gaps with leaf sprigs
    const orangeMat = tMat(new THREE.MeshStandardMaterial({ color: '#F27418', roughness: 0.38 }));
    for (const [ox, oy, oz, r] of [[-0.052, 0.148, 0.068, 0.027], [0.006, 0.150, 0.078, 0.028], [0.064, 0.146, 0.064, 0.026]]) {
      const org = new THREE.Mesh(tGeo(new THREE.SphereGeometry(r, 14, 12)), orangeMat);
      org.scale.set(1.06, 0.90, 1.06);
      org.position.set(ox, oy, oz);
      group.add(org);
      const tinyLf = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 6, 5)), leafGreenMat);
      tinyLf.scale.set(1.4, 0.2, 0.65);
      tinyLf.position.set(ox + 0.010, oy + r * 0.92, oz);
      tinyLf.rotation.z = 0.4;
      group.add(tinyLf);
    }

    // 6. Bright crimson chili peppers (quả ớt đỏ) tucked cleanly for Ngũ hành color harmony
    const chiliMat = tMat(new THREE.MeshStandardMaterial({ color: '#D81E24', roughness: 0.26 }));
    for (const [cx, cz, ry] of [[-0.026, 0.098, 0.4], [0.040, 0.096, -0.55]]) {
      const chCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.018, 0.006, 0.006),
        new THREE.Vector3(0.036, 0.002, -0.004),
      ]);
      const chili = new THREE.Mesh(tGeo(new THREE.TubeGeometry(chCurve, 6, 0.0065, 6, false)), chiliMat);
      chili.position.set(cx, 0.154, cz);
      chili.rotation.y = ry;
      group.add(chili);
    }
  } else if (kind === 'tet-banh-chung-tray') {
    // Festive Round Lacquered Tray of Bánh Chưng (whole wrapped + unmistakable cut slices!), Bánh Dày & Dưa Hành
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8BC4A', roughness: 0.24, metalness: 0.78 }));
    const leafTexMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createBanhChungTexture(maxAnisotropy)), roughness: 0.42 }));
    const leafDiscMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createLotusLeafTexture(maxAnisotropy)), roughness: 0.50 }));
    const sliceFaceMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createBanhChungSliceTexture(maxAnisotropy)), roughness: 0.62 }));
    const latMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8D8A8', roughness: 0.72 }));
    const riceCakeMat = tMat(new THREE.MeshStandardMaterial({ color: '#FAF7F0', roughness: 0.54 }));
    const dishMat = tMat(new THREE.MeshStandardMaterial({ color: '#FCF9F2', roughness: 0.20 }));

    // Round lacquer serving tray + raised gold rim + veined banana leaf liner
    const tray = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.194, 0.180, 0.022, 28)), mainMat);
    tray.position.y = 0.011;
    const trayRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.188, 0.009, 8, 28)), goldMat);
    trayRim.rotation.x = Math.PI / 2;
    trayRim.position.y = 0.024;
    const liner = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.168, 0.168, 0.004, 24)), leafDiscMat);
    liner.position.y = 0.024;
    group.add(tray, trayRim, liner);

    // Whole wrapped square Bánh Chưng with crisp bamboo lạt ties + top twist knot
    const cakeGrp = new THREE.Group();
    cakeGrp.position.set(-0.068, 0.056, -0.040);
    cakeGrp.rotation.y = 0.22;
    addRoundedBox(0.146, 0.056, 0.146, 0, 0, 0, leafTexMat, 0.012, 0.004, cakeGrp);
    for (const off of [-0.032, 0.032]) {
      addBox(0.150, 0.058, 0.007, 0, 0, off, latMat, cakeGrp);
      addBox(0.007, 0.058, 0.150, off, 0, 0, latMat, cakeGrp);
    }
    const knot = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.010, 0.003, 6, 12)), latMat);
    knot.rotation.x = Math.PI / 2;
    knot.position.y = 0.030;
    cakeGrp.add(knot);
    group.add(cakeGrp);

    // Small porcelain saucer displaying 2 unmistakable cut slices of Bánh Chưng (showing rice, mung bean & pork!)
    const saucer = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.072, 0.056, 0.012, 20)), dishMat);
    saucer.position.set(-0.050, 0.032, 0.088);
    const sRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.070, 0.003, 6, 20)), goldMat);
    sRim.rotation.x = Math.PI / 2;
    sRim.position.set(-0.050, 0.038, 0.088);
    group.add(saucer, sRim);
    const sliceSideMats = [leafTexMat, leafTexMat, leafTexMat, leafTexMat, sliceFaceMat, sliceFaceMat];
    for (const [sx, sy, sz, rx, ry] of [
      [-0.064, 0.052, 0.086, -0.34, 0.16],
      [-0.030, 0.054, 0.098, -0.22, -0.28],
    ]) {
      const slice = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.068, 0.048, 0.018)), sliceSideMats);
      slice.position.set(sx, sy, sz);
      slice.rotation.set(rx, ry, 0);
      group.add(slice);
    }

    // Neat stacked pair of snowy white round Bánh Dày cakes on veined leaf mat
    const bLeaf = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.004, 18)), leafDiscMat);
    bLeaf.position.set(0.084, 0.028, -0.028);
    group.add(bLeaf);
    for (const [dy, dr] of [[0.045, 0.050], [0.072, 0.046]]) {
      const bDay = new THREE.Mesh(tGeo(new THREE.SphereGeometry(dr, 18, 12)), riceCakeMat);
      bDay.scale.set(1.0, 0.44, 1.0);
      bDay.position.set(0.084, dy, -0.028);
      group.add(bDay);
    }

    // Clear glass jar of pickled shallots (Dưa hành) with pearl-white shallots visible inside!
    const jarBody = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.035, 0.037, 0.064, 16)),
      tMat(new THREE.MeshStandardMaterial({ color: '#F0F6F2', roughness: 0.18, transparent: true, opacity: 0.46 }))
    );
    jarBody.position.set(0.076, 0.058, 0.082);
    const shallotMat = tMat(new THREE.MeshStandardMaterial({ color: '#FAF4E8', roughness: 0.42 }));
    for (const [ox, oy, oz] of [[-0.012, 0.042, 0.008], [0.012, 0.044, -0.006], [0, 0.058, 0.010], [-0.010, 0.062, -0.010], [0.010, 0.066, 0.004]]) {
      const sh = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 6)), shallotMat);
      sh.scale.set(1.0, 1.25, 0.9);
      sh.position.set(0.076 + ox, oy, 0.082 + oz);
      group.add(sh);
    }
    const jarLid = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 16)), tMat(new THREE.MeshStandardMaterial({ color: '#C81E26', roughness: 0.38 })));
    jarLid.position.set(0.076, 0.094, 0.082);
    group.add(jarBody, jarLid);
  } else if (kind === 'altar-incense-burner') {
    // Solemn Vietnamese Bát Hương / Lư Hương with sculpted cloud handles, ash mound, glowing incense & curling smoke!
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#DFB248', roughness: 0.24, metalness: 0.80 }));
    const standMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture('#3C1D12', maxAnisotropy)), roughness: 0.38 }));
    const isBronze = color.toLowerCase() === '#b89042' || color.toLowerCase() === '#8b6830';
    const burnerMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createPorcelainVaseTexture(color, maxAnisotropy)),
        roughness: isBronze ? 0.26 : 0.18,
        metalness: isBronze ? 0.72 : 0.06,
      })
    );
    const ashMat = tMat(new THREE.MeshStandardMaterial({ color: '#C4BCAE', roughness: 0.98 }));
    const stickMat = tMat(new THREE.MeshStandardMaterial({ color: '#A82624', roughness: 0.72 }));
    const emberMat = tMat(new THREE.MeshStandardMaterial({ color: '#FF7024', emissive: '#FF4A14', emissiveIntensity: 1.3 }));

    // Stepped carved dark rosewood pedestal stand with 4 tiny scrolled feet
    addRoundedBox(0.188, 0.022, 0.188, 0, 0.024, 0, standMat, 0.014, 0.004);
    for (const fx of [-0.076, 0.076]) {
      for (const fz of [-0.076, 0.076]) {
        addRoundedBox(0.032, 0.016, 0.032, fx, 0.008, fz, standMat, 0.006, 0.002);
      }
    }
    const bowlProfile = [
      new THREE.Vector2(0.0, 0.035),
      new THREE.Vector2(0.064, 0.035),
      new THREE.Vector2(0.056, 0.050),
      new THREE.Vector2(0.092, 0.088),
      new THREE.Vector2(0.096, 0.128),
      new THREE.Vector2(0.080, 0.156),
      new THREE.Vector2(0.098, 0.172),
      new THREE.Vector2(0.080, 0.172),
      new THREE.Vector2(0.072, 0.144),
    ];
    group.add(new THREE.Mesh(tGeo(new THREE.LatheGeometry(bowlProfile, 28)), burnerMat));
    const lipBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.094, 0.005, 8, 28)), goldMat);
    lipBand.rotation.x = Math.PI / 2;
    lipBand.position.y = 0.170;
    const midBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.096, 0.004, 8, 28)), goldMat);
    midBand.rotation.x = Math.PI / 2;
    midBand.position.y = 0.118;
    group.add(lipBand, midBand);

    // Twin sculpted cloud/dragon side ear handles (tai mây)
    for (const side of [-1, 1]) {
      const earCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.088, 0.142, 0),
        new THREE.Vector3(side * 0.128, 0.156, 0),
        new THREE.Vector3(side * 0.132, 0.112, 0),
        new THREE.Vector3(side * 0.090, 0.094, 0),
      ]);
      const ear = new THREE.Mesh(tGeo(new THREE.TubeGeometry(earCurve, 12, 0.011, 8, false)), goldMat);
      group.add(ear);
    }

    // Incense ash bed mound
    const ash = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.078, 16, 12)), ashMat);
    ash.scale.set(1.0, 0.30, 1.0);
    ash.position.y = 0.148;
    group.add(ash);

    // 3 dignified incense sticks with glowing ember tips & soft curling translucent smoke wisps
    const smokes: THREE.Mesh[] = [];
    const smokeMat = tMat(new THREE.MeshBasicMaterial({ color: '#F4F7FC', transparent: true, opacity: 0.24, depthWrite: false }));
    for (const [ox, rz] of [[-0.024, 0.08], [0, 0], [0.024, -0.08]]) {
      const sGrp = new THREE.Group();
      sGrp.position.set(ox, 0.156, 0);
      sGrp.rotation.z = rz;
      const stick = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.003, 0.003, 0.175, 6)), stickMat);
      stick.position.y = 0.088;
      const ember = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.005, 6, 6)), emberMat);
      ember.position.y = 0.176;
      sGrp.add(stick, ember);
      group.add(sGrp);
      const wisp = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), smokeMat);
      wisp.position.set(ox, 0.35, 0);
      group.add(wisp);
      smokes.push(wisp);
    }
    tickInteractive = (elapsed: number) => {
      smokes.forEach((w, idx) => {
        const t = (elapsed * 0.40 + idx * 0.33) % 1;
        w.position.y = 0.34 + t * 0.19;
        w.position.x = (idx - 1) * 0.024 + Math.sin(elapsed * 1.9 + idx * 2.1) * 0.020 * t;
        w.scale.setScalar(0.60 + t * 1.25);
      });
    };
  } else if (kind === 'altar-candy-plate') {
    // Traditional Vietnamese Altar Sweets Plate — ZERO mystery blue/green boxes!
    // Recognizable crimson-gold cookie tin, pair of red/gold conical bánh oản, golden bánh đậu xanh stack & gold foil coins!
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8BC4A', roughness: 0.24, metalness: 0.80 }));
    const plateMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createPorcelainPlateTexture(color, maxAnisotropy)),
        roughness: 0.20,
        metalness: 0.06,
      })
    );
    const profile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.048, 0.036),
      new THREE.Vector2(0.142, 0.060),
      new THREE.Vector2(0.148, 0.074),
      new THREE.Vector2(0.132, 0.074),
      new THREE.Vector2(0.048, 0.050),
    ];
    group.add(new THREE.Mesh(tGeo(new THREE.LatheGeometry(profile, 28)), plateMat));
    const plateInner = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.130, 24)), plateMat);
    plateInner.rotation.x = -Math.PI / 2;
    plateInner.position.y = 0.062;
    const rim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.142, 0.006, 8, 28)), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.074;
    group.add(plateInner, rim);

    // 1. Round Festive Red & Gold Butter Cookie Tin (Hộp bánh quy Tết) at back-left
    const tinMat = tMat(new THREE.MeshStandardMaterial({ color: '#B81C24', roughness: 0.28, metalness: 0.42 }));
    const tin = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.038, 22)), tinMat);
    tin.position.set(-0.038, 0.082, -0.028);
    const tinLidRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.048, 0.004, 8, 22)), goldMat);
    tinLidRim.rotation.x = Math.PI / 2;
    tinLidRim.position.set(-0.038, 0.100, -0.028);
    const tinSeal = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 18)), goldMat);
    tinSeal.position.set(-0.038, 0.102, -0.028);
    group.add(tin, tinLidRim, tinSeal);

    // 2. Pair of traditional Crimson & Gold paper-wrapped conical Bánh Oản at right
    const oanMat = tMat(new THREE.MeshStandardMaterial({ color: '#D42228', roughness: 0.34, metalness: 0.22 }));
    for (const [ox, oz] of [[0.048, -0.018], [0.064, 0.036]]) {
      const oan = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.028, 0.056, 16)), oanMat);
      oan.position.set(ox, 0.092, oz);
      const band = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.010, 16)), goldMat);
      band.position.set(ox, 0.092, oz);
      const topBow = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009, 8, 6)), goldMat);
      topBow.position.set(ox, 0.123, oz);
      group.add(oan, band, topBow);
    }

    // 3. Neat pyramid of golden square Bánh Đậu Xanh / cream-gold tea cakes at front-left
    const cakeGold = tMat(new THREE.MeshStandardMaterial({ color: '#F0C44C', roughness: 0.38 }));
    const cakePaper = tMat(new THREE.MeshStandardMaterial({ color: '#E29828', roughness: 0.42 }));
    for (const [bx, by, bz, ry] of [[-0.042, 0.075, 0.046, 0.18], [-0.002, 0.075, 0.056, -0.14], [-0.020, 0.096, 0.050, 0.08]]) {
      const cube = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.034, 0.022, 0.034)), cakeGold);
      cube.position.set(bx, by, bz);
      cube.rotation.y = ry;
      const strip = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.036, 0.024, 0.010)), cakePaper);
      strip.position.set(bx, by, bz);
      strip.rotation.y = ry;
      group.add(cube, strip);
    }

    // 4. Shiny stack of golden chocolate lucky coins (Đồng tiền vàng) at front center
    for (let c = 0; c < 3; c++) {
      const coin = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 16)), goldMat);
      coin.position.set(0.024 + (c % 2) * 0.003, 0.068 + c * 0.007, 0.074);
      group.add(coin);
    }
  } else if (kind === 'altar-candle-pair') {
    // Majestic Pair of Antique Brass Lotus-Base Altar Candlesticks (Đôi đèn cầy đế sen đồng trang nghiêm!)
    const baseMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.84 }));
    const darkBrass = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.72), roughness: 0.28, metalness: 0.80 }));
    const waxMat = tMat(new THREE.MeshStandardMaterial({ color: '#B41A24', roughness: 0.36 }));
    const dripMat = tMat(new THREE.MeshStandardMaterial({ color: '#D82A32', roughness: 0.32 }));
    const wickMat = tMat(new THREE.MeshStandardMaterial({ color: '#241B16', roughness: 0.9 }));
    const flameOuterMat = tMat(new THREE.MeshBasicMaterial({ color: '#FF9A22', transparent: true, opacity: 0.90 }));
    const flameCoreMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFF7CE' }));
    const glowHaloMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFC24A', transparent: true, opacity: 0.24, depthWrite: false }));
    const flameGroups: THREE.Group[] = [];

    for (const cx of [-0.145, 0.145]) {
      // Wide stepped dignified plinth + turned baluster shaft with central knop
      const standProfile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.072, 0.0),
        new THREE.Vector2(0.070, 0.016),
        new THREE.Vector2(0.056, 0.026),
        new THREE.Vector2(0.048, 0.042),
        new THREE.Vector2(0.022, 0.056),
        new THREE.Vector2(0.018, 0.088),
        new THREE.Vector2(0.032, 0.106), // central knop
        new THREE.Vector2(0.017, 0.124),
        new THREE.Vector2(0.018, 0.156),
        new THREE.Vector2(0.048, 0.172), // drip saucer bowl
        new THREE.Vector2(0.052, 0.180),
        new THREE.Vector2(0.044, 0.180),
        new THREE.Vector2(0.024, 0.168),
      ];
      const stand = new THREE.Mesh(tGeo(new THREE.LatheGeometry(standProfile, 26)), baseMat);
      stand.position.x = cx;
      const baseRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.064, 0.004, 8, 24)), darkBrass);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.set(cx, 0.022, 0);
      group.add(stand, baseRing);

      // Sculpted open brass lotus-blossom drip petals (đài sen đồng 10 cánh!)
      for (let p = 0; p < 10; p++) {
        const a = (p / 10) * Math.PI * 2;
        const pet = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.016, 8, 6)), p % 2 === 0 ? baseMat : darkBrass);
        pet.scale.set(0.72, 1.48, 0.30);
        pet.position.set(cx + Math.cos(a) * 0.042, 0.178, Math.sin(a) * 0.042);
        pet.rotation.set(Math.sin(a) * 0.92, -a, -Math.cos(a) * 0.92);
        group.add(pet);
      }

      // Tapered deep ruby-crimson altar candle + wax pool collar + side drip tears
      const candle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.132, 18)), waxMat);
      candle.position.set(cx, 0.236, 0);
      const collar = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.016, 0.004, 8, 16)), dripMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(cx, 0.300, 0);
      for (const [ang, len] of [[0.5, 0.032], [2.9, 0.022]]) {
        const drip = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.0032, len, 4, 6)), dripMat);
        drip.position.set(cx + Math.cos(ang) * 0.018, 0.298 - len * 0.5, Math.sin(ang) * 0.018);
        group.add(drip);
      }
      const wick = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0018, 0.0018, 0.015, 6)), wickMat);
      wick.position.set(cx, 0.308, 0);

      // 3-layer glowing teardrop flame + warm soft radial halo
      const fGrp = new THREE.Group();
      fGrp.position.set(cx, 0.312, 0);
      const outer = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.011, 0.042, 12)), flameOuterMat);
      outer.position.y = 0.020;
      const bulb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 10, 8)), flameOuterMat);
      bulb.scale.set(1.0, 0.92, 1.0);
      bulb.position.y = 0.007;
      const core = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0065, 8, 6)), flameCoreMat);
      core.scale.set(0.85, 1.65, 0.85);
      core.position.y = 0.011;
      const halo = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.042, 12, 10)), glowHaloMat);
      halo.position.y = 0.018;
      fGrp.add(outer, bulb, core, halo);

      group.add(candle, collar, wick, fGrp);
      flameGroups.push(fGrp);
    }
    let lit = true;
    setLampLit = (on: boolean) => {
      lit = on;
      flameGroups.forEach((fg) => { fg.visible = on; });
    };
    tickInteractive = (elapsed: number) => {
      if (!lit) return;
      flameGroups.forEach((fg, idx) => {
        const s = 0.94 + Math.sin(elapsed * 9.5 + idx * 1.9) * 0.11;
        fg.scale.set(1.0 - (s - 1) * 0.35, s, 1.0 - (s - 1) * 0.35);
        fg.rotation.z = Math.sin(elapsed * 6.8 + idx * 2.1) * 0.07;
      });
    };
  } else if (kind === 'altar-incense-holder') {
    // Traditional Bát Tràng Porcelain / Rosewood Cylindrical Incense Tube (Ống đựng nhang)
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#DFB248', roughness: 0.24, metalness: 0.80 }));
    const stickRed = tMat(new THREE.MeshStandardMaterial({ color: '#C81E26', roughness: 0.68 }));
    const stickTip = tMat(new THREE.MeshStandardMaterial({ color: '#C9A066', roughness: 0.84 }));
    const tubeMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createPorcelainVaseTexture(color, maxAnisotropy)),
        roughness: 0.20,
        metalness: 0.08,
      })
    );
    const tubeProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.050, 0.018),
      new THREE.Vector2(0.044, 0.028),
      new THREE.Vector2(0.046, 0.178),
      new THREE.Vector2(0.050, 0.186),
      new THREE.Vector2(0.040, 0.186),
      new THREE.Vector2(0.038, 0.145),
    ];
    group.add(new THREE.Mesh(tGeo(new THREE.LatheGeometry(tubeProfile, 24)), tubeMat));
    const rim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.047, 0.005, 8, 22)), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.184;
    const footBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.052, 0.004, 8, 22)), goldMat);
    footBand.rotation.x = Math.PI / 2;
    footBand.position.y = 0.014;
    group.add(rim, footBand);

    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.017;
      const tilt = i === 0 ? 0 : 0.06;
      const sGrp = new THREE.Group();
      sGrp.position.set(Math.cos(a) * r, 0.165, Math.sin(a) * r);
      sGrp.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
      const s = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.003, 0.003, 0.125, 6)), stickRed);
      s.position.y = 0.062;
      const t = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0035, 0.0035, 0.058, 6)), stickTip);
      t.position.y = 0.148;
      sGrp.add(s, t);
      group.add(sGrp);
    }
  } else if (kind === 'altar-vase-lotus' || kind === 'altar-vase-chrysanthemum' || kind === 'altar-vase-marigold') {
    // Elegant Bát Tràng Porcelain Lục Bình Vase with sculpted 3D Lotus, Chrysanthemum or Marigold bouquets!
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#DFB248', roughness: 0.24, metalness: 0.78 }));
    const vaseMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createPorcelainVaseTexture(color, maxAnisotropy)),
        roughness: 0.16,
        metalness: 0.06,
      })
    );
    const stemMat = tMat(new THREE.MeshStandardMaterial({ color: '#2B6E36', roughness: 0.62 }));
    const vaseProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.054, 0.0),
      new THREE.Vector2(0.050, 0.018),
      new THREE.Vector2(0.080, 0.092),
      new THREE.Vector2(0.075, 0.152),
      new THREE.Vector2(0.036, 0.208),
      new THREE.Vector2(0.052, 0.252),
      new THREE.Vector2(0.042, 0.252),
      new THREE.Vector2(0.030, 0.214),
    ];
    group.add(new THREE.Mesh(tGeo(new THREE.LatheGeometry(vaseProfile, 28)), vaseMat));
    const neckBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.048, 0.004, 8, 24)), goldMat);
    neckBand.rotation.x = Math.PI / 2;
    neckBand.position.y = 0.248;
    const footRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.052, 0.004, 8, 24)), goldMat);
    footRing.rotation.x = Math.PI / 2;
    footRing.position.y = 0.008;
    group.add(neckBand, footRing);

    if (kind === 'altar-vase-lotus') {
      const petalOuter = tMat(new THREE.MeshStandardMaterial({ color: '#EA7CA5', roughness: 0.36, side: THREE.DoubleSide }));
      const petalMid = tMat(new THREE.MeshStandardMaterial({ color: '#F6ACC7', roughness: 0.34, side: THREE.DoubleSide }));
      const petalInner = tMat(new THREE.MeshStandardMaterial({ color: '#FFE8F1', roughness: 0.32, side: THREE.DoubleSide }));
      const podMat = tMat(new THREE.MeshStandardMaterial({ color: '#DFB63A', roughness: 0.48 }));
      const seedDotMat = tMat(new THREE.MeshStandardMaterial({ color: '#7D5C18', roughness: 0.65 }));
      const leafMat = tMat(
        new THREE.MeshStandardMaterial({
          map: tTex(createLotusLeafTexture(maxAnisotropy)),
          roughness: 0.56,
          side: THREE.DoubleSide,
        })
      );

      // Sculpted cupped obovate 3D lotus petal (broad rounded base -> gentle cupped belly -> soft point)
      const lotusPetalShape = new THREE.Shape();
      lotusPetalShape.moveTo(0, 0);
      lotusPetalShape.bezierCurveTo(0.020, 0.008, 0.024, 0.036, 0.016, 0.056);
      lotusPetalShape.quadraticCurveTo(0.006, 0.070, 0, 0.074);
      lotusPetalShape.quadraticCurveTo(-0.006, 0.070, -0.016, 0.056);
      lotusPetalShape.bezierCurveTo(-0.024, 0.036, -0.020, 0.008, 0, 0);
      const lotusPetalGeo = new THREE.ShapeGeometry(lotusPetalShape, 12);
      const lpPos = lotusPetalGeo.attributes.position;
      for (let i = 0; i < lpPos.count; i++) {
        const px = lpPos.getX(i);
        const py = lpPos.getY(i);
        const t = py / 0.074;
        // Graceful concave spoon curve lengthwise & crosswise
        const zCup = Math.sin(t * Math.PI) * 0.010 - (px * px) * 14.0;
        lpPos.setZ(i, zCup);
      }
      lotusPetalGeo.computeVertexNormals();
      tGeo(lotusPetalGeo);

      // Smaller gracefully cupped green lotus leaves nestled LOW around the rim (never giant vertical discs!)
      const leafCupProfile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.020, 0.003),
        new THREE.Vector2(0.038, 0.009),
        new THREE.Vector2(0.048, 0.015),
      ];
      const leafCupGeo = tGeo(new THREE.LatheGeometry(leafCupProfile, 22));
      const leavesCfg: Array<[number, number, number, number, number, number]> = [
        [-0.068, 0.285, -0.028, 0.22, 0.28, 0.92],
        [0.070, 0.278, -0.022, 0.20, -0.32, 0.88],
        [0.008, 0.268, 0.058, 0.36, -0.05, 0.78],
      ];
      for (const [lx, ly, lz, rx, rz, sc] of leavesCfg) {
        const sCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.225, 0),
          new THREE.Vector3(lx * 0.65, 0.258, lz * 0.65),
          new THREE.Vector3(lx, ly - 0.004, lz),
        ]);
        group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(sCurve, 8, 0.0042, 6, false)), stemMat));
        const pad = new THREE.Mesh(leafCupGeo, leafMat);
        pad.position.set(lx, ly, lz);
        pad.rotation.set(rx, 0, rz);
        pad.scale.setScalar(sc);
        group.add(pad);
      }

      // Three lush multi-layered blooming 3D lotus flowers!
      const lotusBlooms: Array<[number, number, number, number, number, number]> = [
        [0.004, 0.408, 0.006, 1.02, 0.08, 0.0],
        [-0.056, 0.352, 0.032, 0.88, 0.26, 0.30],
        [0.054, 0.368, -0.024, 0.84, -0.14, -0.26],
      ];
      for (const [fx, fy, fz, sc, rx, rz] of lotusBlooms) {
        const sCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.222, 0),
          new THREE.Vector3(fx * 0.55, (fy + 0.22) * 0.5, fz * 0.55),
          new THREE.Vector3(fx, fy - 0.006, fz),
        ]);
        group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(sCurve, 10, 0.0048, 6, false)), stemMat));
        const fGrp = new THREE.Group();
        fGrp.position.set(fx, fy, fz);
        fGrp.rotation.set(rx, 0, rz);
        fGrp.scale.setScalar(sc);
        // 3 natural concentric petal rings
        const ringDefs: Array<[number, number, number, number, THREE.Material, number]> = [
          [8, 1.12, 0.94, 0.0, petalOuter, 0.004],
          [7, 0.72, 0.86, 0.28, petalMid, 0.006],
          [6, 0.36, 0.72, 0.56, petalInner, 0.008],
        ];
        for (const [count, openTilt, pScale, phase, mat, yOff] of ringDefs) {
          for (let p = 0; p < count; p++) {
            const a = (p / count) * Math.PI * 2 + phase;
            const holder = new THREE.Group();
            holder.rotation.y = a;
            holder.position.y = yOff;
            const pet = new THREE.Mesh(lotusPetalGeo, mat);
            pet.rotation.x = openTilt;
            pet.scale.setScalar(pScale);
            holder.add(pet);
            fGrp.add(holder);
          }
        }
        // Sculpted golden lotus seed pod (gương sen) with tiny seed dots
        const pod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.009, 0.019, 14)), podMat);
        pod.position.y = 0.015;
        fGrp.add(pod);
        for (let s = 0; s < 5; s++) {
          const sa = (s / 5) * Math.PI * 2;
          const dot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0026, 6, 5)), seedDotMat);
          dot.position.set(Math.cos(sa) * 0.009, 0.025, Math.sin(sa) * 0.009);
          fGrp.add(dot);
        }
        group.add(fGrp);
      }

      // Two plump rounded teardrop lotus buds (LatheGeometry — zero ice-cream cone!)
      const budProfile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.012, 0.006),
        new THREE.Vector2(0.021, 0.020),
        new THREE.Vector2(0.019, 0.036),
        new THREE.Vector2(0.011, 0.050),
        new THREE.Vector2(0.0, 0.058),
      ];
      const budGeo = tGeo(new THREE.LatheGeometry(budProfile, 16));
      for (const [bx, by, bz, rz, rx] of [[0.062, 0.340, 0.038, -0.26, 0.16], [-0.032, 0.382, -0.044, 0.20, -0.22]]) {
        const bCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.222, 0),
          new THREE.Vector3(bx * 0.6, (by + 0.22) * 0.5, bz * 0.6),
          new THREE.Vector3(bx, by, bz),
        ]);
        group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(bCurve, 8, 0.0040, 6, false)), stemMat));
        const bud = new THREE.Mesh(budGeo, petalOuter);
        bud.position.set(bx, by - 0.004, bz);
        bud.rotation.set(rx, 0, rz);
        group.add(bud);
      }
    } else {
      // Lush balanced 7-bloom Chrysanthemum (Hoa cúc vàng) or Marigold (Hoa vạn thọ) bouquet dome!
      const isMarigold = kind === 'altar-vase-marigold';
      const pMatA = tMat(new THREE.MeshStandardMaterial({ color: isMarigold ? '#EE7210' : '#FFD228', roughness: 0.44, side: THREE.DoubleSide }));
      const pMatB = tMat(new THREE.MeshStandardMaterial({ color: isMarigold ? '#FF9C22' : '#FFE45E', roughness: 0.42, side: THREE.DoubleSide }));
      const pMatC = tMat(new THREE.MeshStandardMaterial({ color: isMarigold ? '#FFB83A' : '#FFF194', roughness: 0.40, side: THREE.DoubleSide }));
      const centerMat = tMat(new THREE.MeshStandardMaterial({ color: isMarigold ? '#B04608' : '#C98A12', roughness: 0.58 }));
      const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#2F7536', roughness: 0.58, side: THREE.DoubleSide }));

      // Rounded cupped petal geometry for crisp chrysanthemum / ruffled marigold blooms
      const pShape = new THREE.Shape();
      pShape.moveTo(0, 0);
      pShape.bezierCurveTo(0.011, 0.006, 0.012, 0.026, 0.007, 0.038);
      pShape.quadraticCurveTo(0, 0.044, -0.007, 0.038);
      pShape.bezierCurveTo(-0.012, 0.026, -0.011, 0.006, 0, 0);
      const pGeo = new THREE.ShapeGeometry(pShape, 8);
      const gp = pGeo.attributes.position;
      for (let i = 0; i < gp.count; i++) {
        const py = gp.getY(i) / 0.044;
        gp.setZ(i, Math.sin(py * Math.PI) * 0.006);
      }
      pGeo.computeVertexNormals();
      tGeo(pGeo);

      // 7 evenly balanced blooms arranged in an airy spherical dome
      const blooms: Array<[number, number, number, number, number, number]> = [
        [0, 0.406, 0.004, 1.08, 0.10, 0],
        [-0.068, 0.352, 0.042, 0.96, 0.36, 0.42],
        [0.068, 0.350, 0.040, 0.96, 0.36, -0.42],
        [0.002, 0.340, 0.072, 0.92, 0.52, 0.0],
        [-0.064, 0.358, -0.042, 0.94, -0.32, 0.40],
        [0.064, 0.360, -0.040, 0.94, -0.32, -0.40],
        [0.002, 0.348, -0.068, 0.90, -0.48, 0.0],
      ];
      for (const [fx, fy, fz, sc, rx, rz] of blooms) {
        const sCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.222, 0),
          new THREE.Vector3(fx * 0.52, (fy + 0.22) * 0.5, fz * 0.52),
          new THREE.Vector3(fx, fy - 0.006, fz),
        ]);
        group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(sCurve, 8, 0.0042, 6, false)), stemMat));

        const fGrp = new THREE.Group();
        fGrp.position.set(fx, fy, fz);
        fGrp.rotation.set(rx, 0, rz);
        fGrp.scale.setScalar(sc);

        const rings: Array<[number, number, number, number, THREE.Material, number]> = isMarigold
          ? [
              [14, 1.38, 0.96, 0.0, pMatA, 0.0],
              [12, 0.96, 0.88, 0.26, pMatB, 0.006],
              [10, 0.58, 0.72, 0.52, pMatB, 0.011],
              [7, 0.24, 0.56, 0.75, pMatC, 0.015],
            ]
          : [
              [14, 1.32, 1.04, 0.0, pMatA, 0.0],
              [11, 0.88, 0.86, 0.28, pMatB, 0.005],
              [8, 0.44, 0.66, 0.56, pMatC, 0.009],
            ];
        for (const [cnt, tilt, ps, phase, mat, yOff] of rings) {
          for (let r = 0; r < cnt; r++) {
            const a = (r / cnt) * Math.PI * 2 + phase;
            const holder = new THREE.Group();
            holder.rotation.y = a;
            holder.position.y = yOff;
            const pet = new THREE.Mesh(pGeo, mat);
            pet.rotation.x = tilt;
            pet.scale.setScalar(ps);
            holder.add(pet);
            fGrp.add(holder);
          }
        }
        const button = new THREE.Mesh(tGeo(new THREE.SphereGeometry(isMarigold ? 0.012 : 0.014, 10, 8)), centerMat);
        button.scale.set(1.0, 0.65, 1.0);
        button.position.y = isMarigold ? 0.016 : 0.010;
        fGrp.add(button);
        group.add(fGrp);
      }

      // Sculpted pointed green foliage collar framing the vase neck
      const leafShape = new THREE.Shape();
      leafShape.moveTo(0, 0);
      leafShape.bezierCurveTo(0.022, 0.014, 0.020, 0.044, 0, 0.068);
      leafShape.bezierCurveTo(-0.020, 0.044, -0.022, 0.014, 0, 0);
      const leafGeo = tGeo(new THREE.ShapeGeometry(leafShape, 8));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        const holder = new THREE.Group();
        holder.position.set(Math.cos(a) * 0.036, 0.258, Math.sin(a) * 0.036);
        holder.rotation.y = -a + Math.PI / 2;
        const lf = new THREE.Mesh(leafGeo, leafMat);
        lf.rotation.x = 1.15;
        holder.add(lf);
        group.add(holder);
      }
    }
  } else if (kind === 'nested-marble-table') {
    // Nested dual round marble coffee tables with brushed gold geometric wire frames!
    const marbleMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createMarbleTopTexture(color, maxAnisotropy)),
        roughness: 0.16,
        metalness: 0.05,
      })
    );
    const smallMarbleMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createMarbleTopTexture(shadeHex(color, 0.90), maxAnisotropy)),
        roughness: 0.18,
        metalness: 0.05,
      })
    );
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#DFB654', roughness: 0.22, metalness: 0.85 }));

    const buildRoundTable = (tx: number, tz: number, radius: number, topY: number, topMat: THREE.Material) => {
      const top = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(radius, radius, 0.026, 36)), topMat);
      top.position.set(tx, topY - 0.013, tz);
      top.castShadow = castShadows;
      top.receiveShadow = castShadows;
      const rim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(radius, 0.008, 10, 36)), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(tx, topY - 0.013, tz);
      const botRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(radius * 0.78, 0.0085, 8, 32)), goldMat);
      botRing.rotation.x = Math.PI / 2;
      botRing.position.set(tx, 0.010, tz);
      group.add(top, rim, botRing);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const pTop = new THREE.Vector3(tx + Math.cos(a) * radius * 0.88, topY - 0.024, tz + Math.sin(a) * radius * 0.88);
        const pBot = new THREE.Vector3(tx + Math.cos(a) * radius * 0.78, 0.010, tz + Math.sin(a) * radius * 0.78);
        const leg = new THREE.Mesh(tGeo(new THREE.TubeGeometry(new THREE.LineCurve3(pBot, pTop), 2, 0.0085, 8, false)), goldMat);
        leg.castShadow = castShadows;
        group.add(leg);
      }
      // Cross stretcher near base for authentic designer structure
      for (let i = 0; i < 2; i++) {
        const bar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.006, 0.006, radius * 1.54, 8)), goldMat);
        bar.rotation.z = Math.PI / 2;
        bar.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
        bar.position.set(tx, 0.010, tz);
        group.add(bar);
      }
    };
    buildRoundTable(-0.10, -0.02, 0.30, 0.42, marbleMat);
    buildRoundTable(0.27, 0.08, 0.21, 0.32, smallMarbleMat);
  } else if (kind === 'tree-bookshelf') {
    // Architectural angled tree-branch wooden bookshelf stocked with leaning detailed books, brass pins, cat bookend, photo frame & trailing plant!
    const wMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture(color, maxAnisotropy)), roughness: 0.52 }));
    const darkBaseMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.68), roughness: 0.58 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#DFB552', roughness: 0.24, metalness: 0.84 }));
    // Brass leveling feet + stepped chamfered base plinth
    for (const fx of [-0.24, 0.24]) {
      for (const fz of [-0.11, 0.11]) {
        const foot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.012, 0.018, 10)), goldMat);
        foot.position.set(fx, 0.009, fz);
        group.add(foot);
      }
    }
    addRoundedBox(0.58, 0.044, 0.30, 0, 0.036, 0, darkBaseMat, 0.010, 0.003);
    addRoundedBox(0.48, 0.022, 0.26, 0, 0.068, 0, wMat, 0.006, 0.002);
    // Decorative horizontal stacked coffee-table books on plinth left
    const stackCols = ['#3E607E', '#E8D8BE', '#B85458'];
    stackCols.forEach((sc, si) => {
      const sb = addRoundedBox(0.16 - si * 0.012, 0.020, 0.12 - si * 0.008, -0.17, 0.088 + si * 0.020, 0.04, tMat(new THREE.MeshStandardMaterial({ color: sc, roughness: 0.58 })), 0.002, 0.001);
      sb.rotation.y = (si - 1) * 0.14;
    });
    // Tiny brass decorative sphere on right plinth corner
    const orb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.026, 12, 10)), goldMat);
    orb.position.set(0.19, 0.104, 0.04);
    group.add(orb);

    // Central trunk spine with bevel edge + angled rear X-brace struts
    addRoundedBox(0.040, 1.44, 0.24, 0, 0.79, -0.01, wMat, 0.006, 0.002);
    addBox(0.44, 0.026, 0.016, 0, 0.24, -0.124, darkBaseMat);
    addBox(0.38, 0.022, 0.014, 0, 0.88, -0.124, darkBaseMat);
    // Brass vertical edge pin accent along front spine
    addBox(0.008, 1.38, 0.006, 0, 0.79, 0.112, goldMat);

    const bookPalette = ['#D8CFC0', '#96B29C', '#89A4B8', '#C98A74', '#E5D3B3', '#7E8696', '#C8A2A8', '#8EB4AF', '#ECE7DD', '#B5A188'];
    let bIdx = 0;
    // 4 alternating left/right V-branch shelves holding clean editorial leaning books
    for (let tier = 0; tier < 4; tier++) {
      const yBase = 0.23 + tier * 0.30;
      for (const side of [-1, 1]) {
        const branch = new THREE.Group();
        branch.position.set(side * 0.016, yBase, 0.0);
        branch.rotation.z = side * -0.58;
        const plank = addRoundedBox(0.33, 0.026, 0.235, side * 0.150, 0, 0, wMat, 0.005, 0.002, branch);
        plank.castShadow = castShadows;
        // Thin brass edge trim & dowel pin near trunk joint
        const pin = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.245, 8)), goldMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(side * 0.026, 0, 0);
        branch.add(pin);
        // Sculpted beveled side bookend lip with brass cap
        addRoundedBox(0.022, 0.088, 0.225, side * 0.305, 0.048, 0, wMat, 0.004, 0.002, branch);
        addBox(0.024, 0.008, 0.228, side * 0.305, 0.094, 0, goldMat, branch);

        // Clean soft-toned books without protruding gold spine bands
        const isPropSlot = (tier === 2 && side === -1) || (tier === 3 && side === 1);
        const count = isPropSlot ? 2 : 4;
        for (let k = 0; k < count; k++) {
          const bw = 0.028 + ((bIdx * 7) % 3) * 0.008;
          const bh = 0.172 + ((bIdx * 5) % 4) * 0.015;
          const bCol = bookPalette[bIdx % bookPalette.length];
          const bMat = tMat(new THREE.MeshStandardMaterial({ color: bCol, roughness: 0.72 }));
          const bx = side * (0.048 + k * 0.048);
          const book = addRoundedBox(bw, bh, 0.168, bx, 0.013 + bh * 0.5, 0.010, bMat, 0.003, 0.001, branch);
          book.castShadow = castShadows;
          // Recessed cream page block on back/top edge
          addBox(bw * 0.78, bh * 0.90, 0.006, bx, 0.013 + bh * 0.5, -0.073, whiteMat, branch);
          bIdx++;
        }
        // Cute mini ceramic cat bookend or tiny framed polaroid on open branch slots
        if (tier === 2 && side === -1) {
          const catMat = tMat(new THREE.MeshStandardMaterial({ color: '#FAF6F0', roughness: 0.34 }));
          const cBody = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.030, 10, 8)), catMat);
          cBody.scale.set(0.95, 1.25, 0.85);
          cBody.position.set(side * 0.195, 0.050, 0.016);
          const cHead = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 10, 8)), catMat);
          cHead.position.set(side * 0.195, 0.094, 0.018);
          for (const es of [-1, 1]) {
            const ear = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.007, 0.016, 4)), catMat);
            ear.position.set(side * 0.195 + es * 0.012, 0.114, 0.018);
            branch.add(ear);
          }
          branch.add(cBody, cHead);
        } else if (tier === 3 && side === 1) {
          const frameGrp = new THREE.Group();
          frameGrp.position.set(side * 0.195, 0.068, 0.012);
          frameGrp.rotation.x = -0.14;
          addRoundedBox(0.088, 0.106, 0.012, 0, 0, 0, goldMat, 0.002, 0.001, frameGrp);
          addBox(0.072, 0.086, 0.006, 0, 0, 0.005, tMat(new THREE.MeshStandardMaterial({ color: '#CFE2EE', roughness: 0.6 })), frameGrp);
          addBox(0.072, 0.032, 0.007, 0, -0.025, 0.0055, tMat(new THREE.MeshStandardMaterial({ color: '#8FB47E', roughness: 0.7 })), frameGrp);
          branch.add(frameGrp);
        }
        group.add(branch);
      }
    }
    // Crown flat gallery shelf holding a lush trailing pothos plant & mini brass clock/candle
    addRoundedBox(0.34, 0.024, 0.24, 0, 1.515, 0, wMat, 0.005, 0.002);
    const pot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.052, 0.038, 0.078, 16)), tMat(new THREE.MeshStandardMaterial({ color: '#F6F2EA', roughness: 0.36 })));
    pot.position.set(-0.07, 1.566, 0);
    const potRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.052, 0.005, 6, 18)), goldMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.set(-0.07, 1.604, 0);
    const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#4B9A58', roughness: 0.56 }));
    const leafLite = tMat(new THREE.MeshStandardMaterial({ color: '#6FB86D', roughness: 0.56 }));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lf = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.028, 7, 6)), i % 2 === 0 ? leafMat : leafLite);
      lf.scale.set(1.25, 0.44, 0.72);
      lf.position.set(-0.07 + Math.cos(a) * 0.042, 1.612 + (i % 3) * 0.008, Math.sin(a) * 0.042);
      lf.rotation.set(0.3, -a, -0.4);
      group.add(lf);
    }
    // Delicate trailing pothos vines cascading gently over the front edge
    for (const [vx, vLen] of [[-0.095, 0.14], [-0.045, 0.10]] as const) {
      const vinePts = [
        new THREE.Vector3(vx, 1.605, 0.036),
        new THREE.Vector3(vx - 0.012, 1.535, 0.125),
        new THREE.Vector3(vx + 0.010, 1.535 - vLen, 0.132),
      ];
      group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vinePts), 10, 0.003, 5, false)), leafMat));
      for (let li = 1; li <= 3; li++) {
        const pt = vinePts[0].clone().lerp(vinePts[2], li / 3.2);
        const tl = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 6, 5)), li % 2 === 0 ? leafLite : leafMat);
        tl.scale.set(1.2, 0.35, 0.85);
        tl.position.set(pt.x + (li % 2 === 0 ? 0.012 : -0.012), pt.y, pt.z + 0.012);
        group.add(tl);
      }
    }
    // Companion scented candle jar on right side of crown shelf
    const jar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.030, 0.028, 0.056, 14)), tMat(new THREE.MeshStandardMaterial({ color: '#D8967A', roughness: 0.28 })));
    jar.position.set(0.095, 1.555, 0.01);
    const wick = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.006, 12)), whiteMat);
    wick.position.set(0.095, 1.584, 0.01);
    group.add(pot, potRim, jar, wick);
  } else if (kind === 'led-wine-cabinet') {
    // Luxury tall smoked-glass LED wine & spirits showcase cabinet!
    const bodyMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.14 }));
    const innerBackMat = tMat(new THREE.MeshStandardMaterial({ color: '#261D18', roughness: 0.58 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E2B854', roughness: 0.22, metalness: 0.84 }));
    const glassMat = tMat(new THREE.MeshPhysicalMaterial({ color: '#DCE8F0', transparent: true, opacity: 0.22, roughness: 0.08, depthWrite: false }));
    const ledMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFF5DA', emissive: '#FFCF76', emissiveIntensity: 1.55, roughness: 0.2 }));

    // Base cabinet drawer section (0..0.46)
    addRoundedBox(0.90, 0.44, 0.40, 0, 0.23, 0, bodyMat, 0.012, 0.004);
    for (const sx of [-0.215, 0.215]) {
      addRoundedBox(0.40, 0.34, 0.020, sx, 0.24, 0.202, tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.15), roughness: 0.32 })), 0.008, 0.003);
      addBox(0.11, 0.012, 0.022, sx, 0.36, 0.220, goldMat);
    }
    // Outer showcase walls & stepped crown molding (0.45..1.78)
    addBox(0.044, 1.30, 0.38, -0.428, 1.10, -0.01, bodyMat);
    addBox(0.044, 1.30, 0.38, 0.428, 1.10, -0.01, bodyMat);
    addBox(0.82, 1.30, 0.026, 0, 1.10, -0.186, innerBackMat);
    addRoundedBox(0.94, 0.055, 0.44, 0, 1.76, 0, bodyMat, 0.010, 0.003);
    addBox(0.86, 0.016, 0.018, 0, 1.73, 0.198, goldMat);

    // Warm recessed vertical & shelf LED light strips
    const ledMeshes: THREE.Mesh[] = [];
    for (const sx of [-0.398, 0.398]) {
      const strip = addBox(0.010, 1.24, 0.012, sx, 1.10, 0.135, ledMat);
      strip.castShadow = false;
      ledMeshes.push(strip);
    }
    // Upper stemware hanger rack with 5 upside-down crystal wine glasses
    const glassStemMat = tMat(new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.50, roughness: 0.06, metalness: 0.1 }));
    addBox(0.76, 0.012, 0.18, 0, 1.70, 0.0, goldMat);
    for (let i = 0; i < 5; i++) {
      const gx = -0.28 + i * 0.14;
      const gFoot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 12)), glassStemMat);
      gFoot.position.set(gx, 1.688, 0.02);
      const gStem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0035, 0.0035, 0.082, 8)), glassStemMat);
      gStem.position.set(gx, 1.645, 0.02);
      const gBowl = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.032, 0.072, 12)), glassStemMat);
      gBowl.position.set(gx, 1.572, 0.02);
      group.add(gFoot, gStem, gBowl);
    }

    // 2 illuminated glass shelves + lower diamond wine bottle rack
    const shelfYs = [1.34, 0.96];
    const bottleCols = ['#1F4E34', '#2A361E', '#581E24', '#3A281A', '#1E3C32', '#6C2824', '#B8943A'];
    shelfYs.forEach((sy, sIdx) => {
      const sh = addBox(0.80, 0.012, 0.33, 0, sy, -0.01, glassMat);
      sh.castShadow = false;
      const strip = addBox(0.78, 0.008, 0.010, 0, sy - 0.010, -0.16, ledMat);
      strip.castShadow = false;
      ledMeshes.push(strip);
      // 6 sculpted wine bottles with foil necks & paper labels
      for (let b = 0; b < 6; b++) {
        const bx = -0.30 + b * 0.12 + (sIdx === 1 && b % 2 === 1 ? 0.008 : 0);
        const bz = -0.04 + (b % 2) * 0.07;
        const bCol = bottleCols[(b + sIdx * 3) % bottleCols.length];
        const bMat = tMat(new THREE.MeshStandardMaterial({ color: bCol, roughness: 0.16, metalness: 0.08 }));
        const bh = 0.19 + (b % 3) * 0.022;
        const body = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, bh, 12)), bMat);
        body.position.set(bx, sy + 0.006 + bh * 0.5, bz);
        const neck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.022, 0.072, 10)), bMat);
        neck.position.set(bx, sy + 0.006 + bh + 0.032, bz);
        const foil = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.030, 10)), goldMat);
        foil.position.set(bx, sy + 0.006 + bh + 0.056, bz);
        const label = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.029, 0.029, 0.068, 12, 1, true, -0.9, 1.8)), whiteMat);
        label.position.set(bx, sy + 0.006 + bh * 0.48, bz);
        group.add(body, neck, foil, label);
      }
    });
    // Horizontal diamond-style wine bottle display at bottom chamber (y=0.45..0.95)
    addBox(0.80, 0.018, 0.34, 0, 0.68, -0.01, bodyMat);
    for (let i = 0; i < 6; i++) {
      const bx = -0.28 + i * 0.112;
      const bMat = tMat(new THREE.MeshStandardMaterial({ color: bottleCols[i % bottleCols.length], roughness: 0.18 }));
      const bottle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 10)), bMat);
      bottle.rotation.x = Math.PI / 2;
      bottle.position.set(bx, 0.54, -0.01);
      const foil = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.028, 10)), goldMat);
      foil.rotation.x = Math.PI / 2;
      foil.position.set(bx, 0.54, 0.115);
      group.add(bottle, foil);
    }
    // Framed twin glass doors + brushed brass bar handles
    for (const sx of [-0.205, 0.205]) {
      const pane = addBox(0.38, 1.24, 0.010, sx, 1.10, 0.185, glassMat);
      pane.castShadow = false;
      pane.renderOrder = 3;
      addBox(0.020, 1.26, 0.018, sx - 0.19, 1.10, 0.185, goldMat);
      addBox(0.020, 1.26, 0.018, sx + 0.19, 1.10, 0.185, goldMat);
      addBox(0.012, 0.26, 0.022, sx > 0 ? 0.045 : -0.045, 1.06, 0.206, goldMat);
    }
    setLampLit = (lit: boolean) => {
      ledMat.emissiveIntensity = lit ? 1.55 : 0.02;
      ledMat.color.set(lit ? '#FFF5DA' : '#8A867C');
    };
  } else if (kind === 'smart-shoe-cabinet') {
    // Slim ultra-modern 3-tier flip-drawer shoe cabinet with marble top, slatted vent fronts & brass pulls!
    const bodyMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.34 }));
    const drawerMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.94), roughness: 0.38 }));
    const marbleMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createMarbleTopTexture('#F4F1EC', maxAnisotropy)), roughness: 0.16 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#DCAF50', roughness: 0.24, metalness: 0.82 }));
    // Tapered legs keeping cabinet airy above floor
    for (const lx of [-0.36, 0.36]) {
      for (const lz of [-0.10, 0.10]) {
        const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.010, 0.14, 10)), goldMat);
        leg.position.set(lx, 0.07, lz);
        group.add(leg);
      }
    }
    // Main slim chassis
    addRoundedBox(0.86, 0.86, 0.28, 0, 0.57, 0, bodyMat, 0.010, 0.003);
    // Marble countertop slab
    addRoundedBox(0.88, 0.028, 0.30, 0, 1.016, 0, marbleMat, 0.006, 0.002);
    // 3 tilted-look slatted flip-drawers with brass edge pulls
    for (let i = 0; i < 3; i++) {
      const dy = 0.29 + i * 0.28;
      const dGrp = new THREE.Group();
      dGrp.position.set(0, dy, 0.142);
      if (i === 1) dGrp.rotation.x = 0.06; // subtle open preview angle
      addRoundedBox(0.80, 0.24, 0.018, 0, 0, 0, drawerMat, 0.006, 0.002, dGrp);
      // Decorative louver ventilation slats
      for (let s = -2; s <= 2; s++) {
        addBox(0.72, 0.014, 0.008, 0, s * 0.036, 0.012, tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.82), roughness: 0.48 })), dGrp);
      }
      addBox(0.14, 0.012, 0.020, 0, 0.095, 0.018, goldMat, dGrp);
      group.add(dGrp);
    }
  } else if (kind === 'coat-rack-stand') {
    // Sculpted walnut entryway coat rack tree where EVERY hanging prop physically attaches to its exact peg tip/mid!
    const wMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture(color, maxAnisotropy)), roughness: 0.48 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E0B552', roughness: 0.22, metalness: 0.85 }));
    const baseStone = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.158, 0.170, 0.036, 28)),
      tMat(new THREE.MeshStandardMaterial({ map: tTex(createMarbleTopTexture('#EAE6DF', maxAnisotropy)), roughness: 0.18 }))
    );
    baseStone.position.y = 0.018;
    const baseRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.160, 0.0042, 8, 28)), goldMat);
    baseRim.rotation.x = Math.PI / 2;
    baseRim.position.y = 0.034;
    const collar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.060, 0.072, 18)), goldMat);
    collar.position.y = 0.068;
    const pole = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.020, 0.032, 1.58, 18)), wMat);
    pole.position.y = 0.85;
    pole.castShadow = castShadows;
    for (const ry of [0.98, 1.32, 1.56]) {
      const r = new THREE.Mesh(tGeo(new THREE.TorusGeometry(ry > 1.4 ? 0.022 : 0.025, 0.004, 6, 16)), goldMat);
      r.rotation.x = Math.PI / 2;
      r.position.y = ry;
      group.add(r);
    }
    const finial = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.032, 14, 12)), goldMat);
    finial.position.y = 1.66;
    group.add(baseStone, baseRim, collar, pole, finial);

    // Sleek ceramic & brass umbrella stand placed cleanly BESIDE the marble base (zero overlap!)
    const cupX = 0.232;
    const cupZ = -0.02;
    const cupMat = tMat(new THREE.MeshStandardMaterial({ color: '#394654', roughness: 0.36, metalness: 0.25 }));
    const umbCup = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.050, 0.044, 0.34, 16)), cupMat);
    umbCup.position.set(cupX, 0.17, cupZ);
    const umbCupBase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.016, 16)), goldMat);
    umbCupBase.position.set(cupX, 0.008, cupZ);
    const umbRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.050, 0.0048, 6, 18)), goldMat);
    umbRim.rotation.x = Math.PI / 2;
    umbRim.position.set(cupX, 0.34, cupZ);
    const umbGrp = new THREE.Group();
    umbGrp.position.set(cupX + 0.004, 0.35, cupZ);
    umbGrp.rotation.z = -0.11;
    const umbCloth = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.025, 0.40, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#2F4D6B', roughness: 0.68 })));
    umbCloth.rotation.x = Math.PI;
    umbCloth.position.y = -0.08;
    const umbShaft = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.20, 8)), wMat);
    umbShaft.position.y = 0.17;
    const umbHook = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.022, 0.0065, 8, 14, Math.PI)), wMat);
    umbHook.position.set(0.022, 0.27, 0);
    umbGrp.add(umbCloth, umbShaft, umbHook);
    group.add(umbCup, umbCupBase, umbRim, umbGrp);

    // Exact peg definitions connecting pole surface -> brass tip knob via LineCurve3!
    const pegSpecs: Array<{ angle: number; hy: number; reach: number; rise: number }> = [
      { angle: 0.22, hy: 1.44, reach: 0.135, rise: 0.075 },  // 0: upper front-right -> straw sunhat
      { angle: 2.38, hy: 1.44, reach: 0.135, rise: 0.075 },  // 1: upper back-left -> draped coat
      { angle: 4.38, hy: 1.44, reach: 0.135, rise: 0.075 },  // 2: upper back-right -> clean empty peg
      { angle: 1.25, hy: 1.15, reach: 0.145, rise: 0.068 },  // 3: lower front-right -> structured tote bag
      { angle: 3.32, hy: 1.15, reach: 0.142, rise: 0.068 },  // 4: lower left -> folded knit scarf
      { angle: 5.42, hy: 1.15, reach: 0.135, rise: 0.068 },  // 5: lower right-back -> clean empty peg
    ];
    const pegData = pegSpecs.map(({ angle, hy, reach, rise }) => {
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      const start = new THREE.Vector3(dx * 0.016, hy, dz * 0.016);
      const tip = new THREE.Vector3(dx * reach, hy + rise, dz * reach);
      const mid = start.clone().lerp(tip, 0.68);
      const pegMesh = new THREE.Mesh(tGeo(new THREE.TubeGeometry(new THREE.LineCurve3(start, tip), 2, 0.0095, 8, false)), wMat);
      pegMesh.castShadow = castShadows;
      const knob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0135, 10, 8)), goldMat);
      knob.position.copy(tip);
      group.add(pegMesh, knob);
      return { angle, dx, dz, start, mid, tip };
    });

    // 1) Woven straw sunhat hanging right ON peg[0] tip (user loved this hat!)
    const pHat = pegData[0];
    const hatMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8CC92', roughness: 0.84 }));
    const ribbonMat = tMat(new THREE.MeshStandardMaterial({ color: '#355370', roughness: 0.62 }));
    const hatGrp = new THREE.Group();
    hatGrp.position.set(pHat.tip.x - 0.008, pHat.tip.y + 0.004, pHat.tip.z + 0.01);
    hatGrp.rotation.set(0.32, -0.35, -1.08);
    const brim = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.155, 0.160, 0.010, 24)), hatMat);
    const crown = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.072, 0.090, 0.076, 20)), hatMat);
    crown.position.y = 0.042;
    const crownTop = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.072, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)), hatMat);
    crownTop.scale.set(1, 0.35, 1);
    crownTop.position.y = 0.076;
    const ribbon = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.089, 0.091, 0.018, 20)), ribbonMat);
    ribbon.position.y = 0.016;
    for (const bs of [-1, 1]) {
      const tail = addBox(0.018, 0.004, 0.092, bs * 0.024, 0.008, 0.115, ribbonMat, hatGrp);
      tail.rotation.y = bs * 0.32;
    }
    hatGrp.add(brim, crown, crownTop, ribbon);
    group.add(hatGrp);

    // 2) Draped knit trench/coat hung strictly vertically FROM peg[1].mid by its collar loop!
    const pCoat = pegData[1];
    const coatMat = tMat(new THREE.MeshStandardMaterial({ color: '#648096', roughness: 0.80 }));
    const coatDark = tMat(new THREE.MeshStandardMaterial({ color: '#4B6376', roughness: 0.84 }));
    const coatGrp = new THREE.Group();
    coatGrp.position.copy(pCoat.mid);
    // Orient coat outward perpendicular to the peg
    coatGrp.rotation.y = -pCoat.angle + Math.PI * 0.5;
    // Collar loop wrapping directly around the peg
    const coatLoop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.016, 0.0055, 6, 14)), coatDark);
    coatLoop.position.set(0, 0.0, 0);
    coatGrp.add(coatLoop);
    // Soft draped shoulders dropping straight vertically under gravity
    const coatShoulder = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.068, 14, 10)), coatMat);
    coatShoulder.scale.set(1.15, 0.72, 0.58);
    coatShoulder.position.set(0, -0.048, 0.012);
    const coatTorso = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.056, 0.092, 0.52, 16)), coatMat);
    coatTorso.scale.set(1.02, 1.0, 0.52);
    coatTorso.position.set(0, -0.31, 0.016);
    coatTorso.castShadow = castShadows;
    for (const ss of [-1, 1]) {
      const slv = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.022, 0.34, 6, 8)), coatDark);
      slv.position.set(ss * 0.064, -0.24, 0.014);
      slv.rotation.z = ss * 0.06;
      coatGrp.add(slv);
    }
    for (let bi = 0; bi < 3; bi++) {
      const btn = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0055, 6, 6)), goldMat);
      btn.position.set(0.0, -0.18 - bi * 0.10, 0.052);
      coatGrp.add(btn);
    }
    coatGrp.add(coatShoulder, coatTorso);
    group.add(coatGrp);

    // 3) Structured leather-trimmed canvas tote bag hung strictly ON peg[3].tip (zero floating!)
    const pTote = pegData[3];
    const toteMat = tMat(new THREE.MeshStandardMaterial({ color: '#F0E4CF', roughness: 0.84 }));
    const leatherMat = tMat(new THREE.MeshStandardMaterial({ color: '#8A5630', roughness: 0.42 }));
    const toteGrp = new THREE.Group();
    toteGrp.position.copy(pTote.tip);
    toteGrp.rotation.y = -pTote.angle + Math.PI * 0.5;
    // Strap arch apex sits RIGHT at local (0, 0, 0) = EXACT peg tip!
    const strapDrop = 0.095;
    for (const sz of [-0.022, 0.022]) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.046, -strapDrop, sz),
        new THREE.Vector3(-0.024, -0.018, sz * 0.4),
        new THREE.Vector3(0, 0.008, sz * 0.25),
        new THREE.Vector3(0.024, -0.018, sz * 0.4),
        new THREE.Vector3(0.046, -strapDrop, sz),
      ]);
      toteGrp.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(strapCurve, 14, 0.006, 6, false)), leatherMat));
    }
    // Structured tote hanging vertically directly beneath its straps
    const bagTopY = -strapDrop;
    const bagBody = addRoundedBox(0.18, 0.20, 0.068, 0, bagTopY - 0.10, 0.010, toteMat, 0.014, 0.004, toteGrp);
    bagBody.castShadow = castShadows;
    addRoundedBox(0.184, 0.038, 0.072, 0, bagTopY - 0.184, 0.010, leatherMat, 0.008, 0.002, toteGrp);
    addRoundedBox(0.182, 0.020, 0.070, 0, bagTopY - 0.008, 0.010, leatherMat, 0.004, 0.002, toteGrp);
    addRoundedBox(0.112, 0.082, 0.012, 0, bagTopY - 0.108, 0.045, leatherMat, 0.006, 0.002, toteGrp);
    const clasp = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.010, 10)), goldMat);
    clasp.rotation.x = Math.PI / 2;
    clasp.position.set(0, bagTopY - 0.086, 0.052);
    toteGrp.add(clasp);
    group.add(toteGrp);

    // 4) Soft folded ribbed knit scarf draped DIRECTLY over peg[4].mid (tight wrap, zero floating!)
    const pScarf = pegData[4];
    const scarfMat = tMat(new THREE.MeshStandardMaterial({ color: '#CE625E', roughness: 0.90 }));
    const scarfEdge = tMat(new THREE.MeshStandardMaterial({ color: '#F2E4D4', roughness: 0.90 }));
    const scarfGrp = new THREE.Group();
    scarfGrp.position.copy(pScarf.mid);
    scarfGrp.rotation.y = -pScarf.angle + Math.PI * 0.5;
    // Soft knit loop resting snugly OVER the wooden peg at local (0, 0, 0)
    const loopTop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.020, 0.013, 8, 16, Math.PI)), scarfMat);
    loopTop.position.set(0, 0.004, 0);
    scarfGrp.add(loopTop);
    // Two parallel draped flat knit tails hanging cleanly straight down by gravity
    for (const [fx, flen, rz] of [[-0.020, 0.30, 0.03], [0.020, 0.38, -0.02]] as const) {
      const end = addRoundedBox(0.044, flen, 0.015, fx, -flen * 0.5 + 0.004, fx > 0 ? 0.010 : -0.004, scarfMat, 0.006, 0.002, scarfGrp);
      end.rotation.z = rz;
      addBox(0.045, 0.014, 0.017, fx + Math.sin(rz) * flen * 0.32, -flen + 0.038, fx > 0 ? 0.010 : -0.004, scarfEdge, scarfGrp);
      for (let ti = -2; ti <= 2; ti++) {
        const tassel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0025, 0.0025, 0.032, 5)), scarfEdge);
        tassel.position.set(fx + ti * 0.0085 + Math.sin(rz) * flen * 0.45, -flen - 0.006, fx > 0 ? 0.010 : -0.004);
        scarfGrp.add(tassel);
      }
    }
    group.add(scarfGrp);
  } else if (kind === 'wood-room-divider') {
    // Architectural 3-panel hinged arched wood-slat folding privacy screen!
    const wMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture(color, maxAnisotropy)), roughness: 0.50 }));
    const slatMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.12), roughness: 0.46 }));
    const backingMat = tMat(new THREE.MeshStandardMaterial({ color: '#F4EFE4', roughness: 0.82 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#D4A848', roughness: 0.28, metalness: 0.78 }));

    const buildPanel = (px: number, pz: number, rotY: number) => {
      const pGrp = new THREE.Group();
      pGrp.position.set(px, 0, pz);
      pGrp.rotation.y = rotY;
      // Outer stiles & arched top cap
      addRoundedBox(0.036, 1.54, 0.032, -0.185, 0.79, 0, wMat, 0.006, 0.002, pGrp);
      addRoundedBox(0.036, 1.54, 0.032, 0.185, 0.79, 0, wMat, 0.006, 0.002, pGrp);
      addRoundedBox(0.40, 0.065, 0.032, 0, 0.06, 0, wMat, 0.006, 0.002, pGrp);
      addRoundedBox(0.40, 0.038, 0.034, 0, 1.56, 0, wMat, 0.008, 0.002, pGrp);
      // Translucent warm linen backing sheet
      addBox(0.34, 1.44, 0.008, 0, 0.82, -0.008, backingMat, pGrp);
      // 7 crisp vertical fluted wood slats
      for (let s = -3; s <= 3; s++) {
        const slat = addRoundedBox(0.022, 1.44, 0.022, s * 0.048, 0.82, 0.006, slatMat, 0.004, 0.001, pGrp);
        slat.castShadow = castShadows;
      }
      // Subtle brass hinge barrels on sides
      for (const hy of [0.38, 1.24]) {
        const hinge = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.048, 8)), goldMat);
        hinge.position.set(0.206, hy, 0);
        pGrp.add(hinge);
      }
      group.add(pGrp);
    };
    buildPanel(-0.37, 0.065, 0.34);
    buildPanel(0, -0.01, 0);
    buildPanel(0.37, 0.065, -0.34);
  } else if (kind === 'floor-lamp-fabric') {
    // Designer walnut tripod / weighted brass floor lamp with pleated linen drum shade & pull-chain!
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E2B654', roughness: 0.24, metalness: 0.84 }));
    const woodPoleMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture('#6E492C', maxAnisotropy)), roughness: 0.48 }));
    const shadeMat = tMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: '#FFD07A',
        emissiveIntensity: 0.62,
        roughness: 0.86,
        side: THREE.DoubleSide,
      })
    );
    const bulbMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFBF0', emissive: '#FFE08E', emissiveIntensity: 1.8 }));

    // Heavy stepped marble & brass base
    const baseMarble = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.155, 0.168, 0.036, 26)),
      tMat(new THREE.MeshStandardMaterial({ map: tTex(createMarbleTopTexture('#EAE6DE', maxAnisotropy)), roughness: 0.18 }))
    );
    baseMarble.position.y = 0.018;
    const baseCap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.052, 0.088, 0.032, 20)), goldMat);
    baseCap.position.y = 0.050;
    const stem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.016, 1.18, 14)), goldMat);
    stem.position.y = 0.65;
    const woodSleeve = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 14)), woodPoleMat);
    woodSleeve.position.y = 0.56;
    stem.castShadow = castShadows;
    group.add(baseMarble, baseCap, stem, woodSleeve);

    // Flared pleated fabric drum shade + brass trim rings + inner warm bulb
    const shade = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.172, 0.218, 0.30, 32, 1, true)), shadeMat);
    shade.position.y = 1.38;
    const topRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.172, 0.006, 8, 28)), goldMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = 1.53;
    const botRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.218, 0.006, 8, 28)), goldMat);
    botRing.rotation.x = Math.PI / 2;
    botRing.position.y = 1.23;
    const bulb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.044, 12, 10)), bulbMat);
    bulb.position.y = 1.34;
    // Delicate brass pull-chain hanging below shade
    const chain = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0022, 0.0022, 0.14, 6)), goldMat);
    chain.position.set(0.052, 1.18, 0.02);
    const bead = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 8)), goldMat);
    bead.position.set(0.052, 1.105, 0.02);
    group.add(shade, topRing, botRing, bulb, chain, bead);

    setLampLit = (lit: boolean) => {
      shadeMat.emissiveIntensity = lit ? 0.62 : 0.0;
      bulbMat.emissiveIntensity = lit ? 1.8 : 0.04;
    };
  } else if (kind === 'robot-vacuum') {
    // Luxury auto-empty charging tower dock + smart autonomous LiDAR robot vacuum puck with spinning brush & mop pad!
    const shellMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.20, metalness: 0.14 }));
    const darkMat = tMat(new THREE.MeshStandardMaterial({ color: '#1B2028', roughness: 0.26, metalness: 0.42 }));
    const accentTrim = tMat(new THREE.MeshStandardMaterial({ color: '#DFC08A', roughness: 0.22, metalness: 0.80 }));
    const copperMat = tMat(new THREE.MeshStandardMaterial({ color: '#D48A54', roughness: 0.28, metalness: 0.84 }));
    const ledMat = tMat(new THREE.MeshStandardMaterial({ color: '#6CD6FF', emissive: '#38BAFF', emissiveIntensity: 1.15 }));
    const mopMat = tMat(new THREE.MeshStandardMaterial({ color: '#6DA4CC', roughness: 0.90 }));

    // Anchored luxury auto-empty charging tower dock at (0, 0, -0.14)
    addRoundedBox(0.36, 0.022, 0.24, 0, 0.011, -0.06, darkMat, 0.008, 0.002);
    // Angled charging ramp & twin glowing copper contacts
    const ramp = addRoundedBox(0.28, 0.012, 0.09, 0, 0.016, 0.045, darkMat, 0.004, 0.001);
    ramp.rotation.x = 0.12;
    for (const cx of [-0.042, 0.042]) {
      addBox(0.024, 0.006, 0.024, cx, 0.025, 0.008, copperMat).castShadow = false;
    }
    // Vertical ribbed dust-bag tower with champagne trim & status LED bar
    addRoundedBox(0.26, 0.42, 0.20, 0, 0.22, -0.14, shellMat, 0.028, 0.006);
    addRoundedBox(0.21, 0.042, 0.15, 0, 0.432, -0.14, darkMat, 0.012, 0.003);
    addBox(0.24, 0.008, 0.008, 0, 0.365, -0.038, accentTrim);
    addBox(0.14, 0.007, 0.008, 0, 0.345, -0.038, ledMat).castShadow = false;
    // Lower acoustic intake ribs & IR docking window
    for (let s = -3; s <= 3; s++) {
      addBox(0.008, 0.056, 0.006, s * 0.022, 0.165, -0.038, darkMat);
    }
    addRoundedBox(0.16, 0.036, 0.010, 0, 0.072, -0.038, darkMat, 0.008, 0.002);

    // Smart Autonomous Roaming Robot Puck Group (animated in MySimsHouseViewport3D!)
    const puckGrp = new THREE.Group();
    puckGrp.name = 'robot-vacuum-puck';
    puckGrp.position.set(0, 0, 0.085);

    const puck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.166, 0.172, 0.068, 32)), shellMat);
    puck.position.set(0, 0.038, 0);
    puck.castShadow = castShadows;
    const topCap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.154, 0.166, 0.012, 32)), shellMat);
    topCap.position.set(0, 0.076, 0);
    const trimRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.164, 0.004, 8, 32)), accentTrim);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.set(0, 0.072, 0);
    // Low rubber bumper skirt + recessed front glossy IR/3D obstacle sensor bar (+Z nose!)
    const bumper = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.169, 0.009, 8, 32)), darkMat);
    bumper.rotation.x = Math.PI / 2;
    bumper.position.set(0, 0.032, 0);
    const sensorArc = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.173, 0.173, 0.022, 18, 1, true, -0.62, 1.24)), darkMat);
    sensorArc.position.set(0, 0.044, 0);
    const sensorEye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.006, 8, 6)), ledMat);
    sensorEye.position.set(0, 0.044, 0.172);
    // Raised chamfered LiDAR laser turret with rotating inner lens prism & halo LED ring
    const lidar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.046, 0.052, 0.026, 20)), darkMat);
    lidar.position.set(0, 0.092, -0.022);
    const lidarTrim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.046, 0.0035, 6, 20)), accentTrim);
    lidarTrim.rotation.x = Math.PI / 2;
    lidarTrim.position.set(0, 0.092, -0.022);
    const lidarRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.032, 0.0038, 6, 18)), ledMat);
    lidarRing.rotation.x = Math.PI / 2;
    lidarRing.position.set(0, 0.105, -0.022);
    const scanner = new THREE.Group();
    scanner.position.set(0, 0.095, -0.022);
    const lensDot = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, 0.010, 0.046)), ledMat);
    lensDot.position.z = 0.014;
    scanner.add(lensDot);
    // Twin tactile top buttons (Power & Home dock)
    const btnPower = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.005, 12)), ledMat);
    btnPower.position.set(0, 0.083, 0.082);
    const btnHome = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.004, 12)), darkMat);
    btnHome.position.set(0, 0.083, 0.114);
    // Subtle sky-blue microfiber rear mop pad edge peeking neatly behind underside
    const mop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.012, 18, 1, false, Math.PI * 0.62, Math.PI * 0.76)), mopMat);
    mop.position.set(0, 0.008, -0.068);
    // Spinning 3-arm side sweeping brush extending neatly off the front-right edge
    const brushGrp = new THREE.Group();
    brushGrp.position.set(0.125, 0.010, 0.105);
    const bHub = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.010, 10)), accentTrim);
    brushGrp.add(bHub);
    for (let bi = 0; bi < 3; bi++) {
      const ba = (bi / 3) * Math.PI * 2;
      const bristle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0022, 0.004, 0.072, 6)), darkMat);
      bristle.rotation.z = Math.PI / 2;
      bristle.rotation.y = ba;
      bristle.position.set(Math.cos(ba) * 0.036, -0.001, -Math.sin(ba) * 0.036);
      brushGrp.add(bristle);
    }

    puckGrp.add(puck, topCap, trimRing, bumper, sensorArc, sensorEye, lidar, lidarTrim, lidarRing, scanner, btnPower, btnHome, mop, brushGrp);
    group.add(puckGrp);
    tickInteractive = (elapsed: number) => {
      ledMat.emissiveIntensity = 0.78 + Math.sin(elapsed * 2.4) * 0.28;
      brushGrp.rotation.y = elapsed * 8.5;
      scanner.rotation.y = elapsed * 5.2;
    };
  } else if (kind === 'arched-led-mirror') {
    // Tall freestanding arched full-length boutique mirror with EXACT geometric LED halo & clean REAR kickstand (never pokes through glass!)
    const frameMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.80 }));
    const footPadMat = tMat(new THREE.MeshStandardMaterial({ color: '#24262B', roughness: 0.82 }));
    const mirrorMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createMirrorGlassTexture(maxAnisotropy)),
        roughness: 0.07,
        metalness: 0.62,
      })
    );
    const ledMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFDF8',
        emissive: '#FFE8B8',
        emissiveIntensity: 1.50,
        roughness: 0.14,
      })
    );
    // Mirror group tilted gently backward on its bottom edge
    const tiltX = -0.10;
    const pivotY = 0.02;
    const pivotZ = 0.02;
    const mGrp = new THREE.Group();
    mGrp.position.set(0, pivotY, pivotZ);
    mGrp.rotation.x = tiltX;

    const archShape = new THREE.Shape();
    archShape.moveTo(-0.27, 0);
    archShape.lineTo(0.27, 0);
    archShape.lineTo(0.27, 1.34);
    archShape.absarc(0, 1.34, 0.27, 0, Math.PI, false);
    archShape.lineTo(-0.27, 0);
    const frameGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: 0.030,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    frameGeo.translate(0, 0, -0.015);
    frameGeo.computeVertexNormals();
    const frame = new THREE.Mesh(tGeo(frameGeo), frameMat);
    frame.castShadow = castShadows;
    mGrp.add(frame);

    const glassShape = new THREE.Shape();
    glassShape.moveTo(-0.240, 0.028);
    glassShape.lineTo(0.240, 0.028);
    glassShape.lineTo(0.240, 1.34);
    glassShape.absarc(0, 1.34, 0.240, 0, Math.PI, false);
    glassShape.lineTo(-0.240, 0.028);
    const glass = new THREE.Mesh(tGeo(new THREE.ShapeGeometry(glassShape, 36)), mirrorMat);
    glass.position.z = 0.022;
    mGrp.add(glass);

    // EXACT straight vertical/bottom LED bars + EXACT semicircular arch torus (ZERO spline overshoot!)
    const ledR = 0.0068;
    const ledX = 0.220;
    const ledBotY = 0.044;
    const ledArchY = 1.34;
    const ledZ = 0.026;
    const sideLen = ledArchY - ledBotY;
    for (const sx of [-ledX, ledX]) {
      const vBar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(ledR, ledR, sideLen, 10)), ledMat);
      vBar.position.set(sx, ledBotY + sideLen * 0.5, ledZ);
      mGrp.add(vBar);
    }
    const bBar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(ledR, ledR, ledX * 2, 10)), ledMat);
    bBar.rotation.z = Math.PI / 2;
    bBar.position.set(0, ledBotY, ledZ);
    const topArch = new THREE.Mesh(tGeo(new THREE.TorusGeometry(ledX, ledR, 10, 40, Math.PI)), ledMat);
    topArch.position.set(0, ledArchY, ledZ);
    // Subtle corner caps connecting straight LED bars seamlessly into bottom bar
    for (const cx of [-ledX, ledX]) {
      const joint = new THREE.Mesh(tGeo(new THREE.SphereGeometry(ledR, 8, 8)), ledMat);
      joint.position.set(cx, ledBotY, ledZ);
      mGrp.add(joint);
    }
    // Delicate illuminated touch-sensor power dot near bottom center of mirror glass
    const touchRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.015, 0.0022, 6, 18)), ledMat);
    touchRing.position.set(0, 0.145, ledZ + 0.001);
    mGrp.add(bBar, topArch, touchRing);

    // Subtle anti-slip floor foot caps at bottom frame corners
    for (const fx of [-0.21, 0.21]) {
      addRoundedBox(0.046, 0.018, 0.040, fx, -0.008, 0, footPadMat, 0.004, 0.001, mGrp);
    }
    // Small brass hinge bracket strictly on the BACK of the mirror frame
    addRoundedBox(0.064, 0.056, 0.018, 0, 0.88, -0.024, frameMat, 0.004, 0.001, mGrp);
    group.add(mGrp);

    // Rear folding easel kickstand drawn strictly BEHIND the tilted mirror frame in world space!
    const hingeLocalY = 0.88;
    const hingeLocalZ = -0.032;
    const hingeWorld = new THREE.Vector3(
      0,
      pivotY + hingeLocalY * Math.cos(tiltX) - hingeLocalZ * Math.sin(tiltX),
      pivotZ + hingeLocalY * Math.sin(tiltX) + hingeLocalZ * Math.cos(tiltX)
    );
    const kickFootWorld = new THREE.Vector3(0, 0.012, -0.34);
    const kickCurve = new THREE.LineCurve3(hingeWorld, kickFootWorld);
    const kickMesh = new THREE.Mesh(tGeo(new THREE.TubeGeometry(kickCurve, 4, 0.011, 8, false)), frameMat);
    kickMesh.castShadow = castShadows;
    const kickFoot = addRoundedBox(0.044, 0.018, 0.044, kickFootWorld.x, 0.009, kickFootWorld.z, footPadMat, 0.004, 0.001);
    // Horizontal stabilizer tie strut strictly between rear frame and kickstand
    const stayStart = new THREE.Vector3(
      0,
      pivotY + 0.28 * Math.cos(tiltX) - (-0.022) * Math.sin(tiltX),
      pivotZ + 0.28 * Math.sin(tiltX) + (-0.022) * Math.cos(tiltX)
    );
    const tStay = (stayStart.y - hingeWorld.y) / (kickFootWorld.y - hingeWorld.y);
    const stayEnd = new THREE.Vector3(0, stayStart.y, hingeWorld.z + (kickFootWorld.z - hingeWorld.z) * tStay);
    const stayMesh = new THREE.Mesh(tGeo(new THREE.TubeGeometry(new THREE.LineCurve3(stayStart, stayEnd), 2, 0.005, 6, false)), frameMat);
    group.add(kickMesh, kickFoot, stayMesh);

    setLampLit = (lit: boolean) => {
      ledMat.emissiveIntensity = lit ? 1.50 : 0.02;
      ledMat.color.set(lit ? '#FFFDF8' : '#C8CCD4');
    };
  } else if (kind === 'a-frame-clothes-rack') {
    // Stylish Scandinavian A-frame wooden garment rack with hanging shirts/coats, bottom slatted shelf, sneakers & woven box!
    const wMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture(color, maxAnisotropy)), roughness: 0.54 }));
    const metalBar = tMat(new THREE.MeshStandardMaterial({ color: '#D4A850', roughness: 0.26, metalness: 0.78 }));

    for (const sx of [-0.43, 0.43]) {
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.016, 1.52, 10)), wMat);
        leg.position.set(sx, 0.74, side * 0.105);
        leg.rotation.x = side * -0.14;
        leg.castShadow = castShadows;
        group.add(leg);
      }
      addRoundedBox(0.026, 0.026, 0.40, sx, 0.22, 0, wMat, 0.005, 0.002);
    }
    // Hanging brass rail & bottom slatted shoe shelf
    const rail = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.88, 12)), metalBar);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 1.44, 0);
    group.add(rail);
    for (let s = -2; s <= 2; s++) {
      addRoundedBox(0.84, 0.016, 0.042, 0, 0.23, s * 0.068, wMat, 0.003, 0.001);
    }
    // 5 colorful hanging outfits on slim wood hangers
    const garments: Array<[number, string, number, number]> = [
      [-0.28, '#E68A9E', 0.52, 0.19],
      [-0.14, '#F4EFE6', 0.44, 0.17],
      [0.01, '#6C9CC4', 0.58, 0.20],
      [0.16, '#84B490', 0.48, 0.18],
      [0.30, '#D49E66', 0.62, 0.21],
    ];
    for (const [gx, gCol, gLen, gW] of garments) {
      const hook = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.014, 0.003, 6, 12, Math.PI)), metalBar);
      hook.position.set(gx, 1.445, 0);
      const hanger = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.02, 0.22, 4)), wMat);
      hanger.rotation.z = Math.PI / 2;
      hanger.scale.set(0.18, 1.0, 0.5);
      hanger.position.set(gx, 1.39, 0);
      const clothMat = tMat(new THREE.MeshStandardMaterial({ color: gCol, roughness: 0.84 }));
      const body = addRoundedBox(0.056, gLen, gW, gx, 1.38 - gLen * 0.5, 0, clothMat, 0.016, 0.004);
      body.castShadow = castShadows;
      group.add(hook, hanger);
    }
    // Bottom shelf storage: woven basket box + pair of crisp white sneakers
    const boxMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWovenHamperTexture('#C89E68', maxAnisotropy)), roughness: 0.82 }));
    addRoundedBox(0.28, 0.16, 0.26, -0.22, 0.318, 0, boxMat, 0.012, 0.003);
    const shoeMat = tMat(new THREE.MeshStandardMaterial({ color: '#F6F6F2', roughness: 0.48 }));
    const soleMat = tMat(new THREE.MeshStandardMaterial({ color: '#D8CFC2', roughness: 0.72 }));
    for (const sx of [0.14, 0.24]) {
      addRoundedBox(0.072, 0.018, 0.17, sx, 0.248, 0.02, soleMat, 0.006, 0.002);
      addRoundedBox(0.068, 0.048, 0.15, sx, 0.278, 0.01, shoeMat, 0.016, 0.004);
    }
  } else if (kind === 'aroma-diffuser') {
    // Luxury fluted ceramic aroma diffuser on an oval walnut tray with companion amber essential-oil dropper bottle, brass nozzle & animated vapor plumes!
    const baseWood = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture('#A87444', maxAnisotropy)), roughness: 0.48 }));
    const bodyMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.34 }));
    const brassMat2 = tMat(new THREE.MeshStandardMaterial({ color: '#DFB654', roughness: 0.22, metalness: 0.85 }));
    const glowRingMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFF8E0', emissive: '#FFCC78', emissiveIntensity: 1.45 }));

    // Sculpted oval walnut coaster tray with soft raised rim
    const tray = addRoundedBox(0.245, 0.016, 0.148, 0.012, 0.008, 0, baseWood, 0.036, 0.004);
    tray.castShadow = castShadows;
    // Recessed walnut diffuser collar foot + glowing ambient LED seam
    const woodFoot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.064, 0.068, 0.024, 24)), baseWood);
    woodFoot.position.set(-0.028, 0.026, 0);
    const glowRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.065, 0.0048, 8, 28)), glowRingMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(-0.028, 0.039, 0);

    // Graceful fluted ceramic teardrop vase body
    const profile = [
      new THREE.Vector2(0.0, 0.038),
      new THREE.Vector2(0.061, 0.038),
      new THREE.Vector2(0.070, 0.076),
      new THREE.Vector2(0.060, 0.128),
      new THREE.Vector2(0.028, 0.178),
      new THREE.Vector2(0.017, 0.194),
      new THREE.Vector2(0.009, 0.194),
    ];
    const dGrp = new THREE.Group();
    dGrp.position.set(-0.028, 0, 0);
    const body = new THREE.Mesh(tGeo(new THREE.LatheGeometry(profile, 28)), bodyMat);
    body.castShadow = castShadows;
    dGrp.add(body);
    // 18 delicate vertical fluted ceramic ribs curving along the waist
    for (let fi = 0; fi < 18; fi++) {
      const a = (fi / 18) * Math.PI * 2;
      const flute = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.0055, 0.056, 4, 6)), bodyMat);
      flute.position.set(Math.cos(a) * 0.066, 0.088, Math.sin(a) * 0.066);
      flute.rotation.z = Math.cos(a) * 0.18;
      flute.rotation.x = -Math.sin(a) * 0.18;
      dGrp.add(flute);
    }
    // Brushed-brass mist chimney collar ring & twin tiny tactile front buttons
    const nozzle = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.0155, 0.0038, 8, 20)), brassMat2);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.y = 0.195;
    dGrp.add(nozzle);
    for (const bx of [-0.012, 0.012]) {
      const btn = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 10)), brassMat2);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(bx, 0.054, 0.066);
      dGrp.add(btn);
    }
    group.add(woodFoot, glowRing, dGrp);

    // Companion amber glass essential-oil dropper bottle resting on tray right!
    const oilGrp = new THREE.Group();
    oilGrp.position.set(0.078, 0.016, 0.012);
    const amberGlass = tMat(new THREE.MeshPhysicalMaterial({ color: '#A85818', roughness: 0.12, transparent: true, opacity: 0.88 }));
    const bottle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.020, 0.020, 0.058, 16)), amberGlass);
    bottle.position.y = 0.029;
    const label = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0208, 0.0208, 0.028, 16, 1, true, -1.2, 2.4)), whiteMat);
    label.position.y = 0.028;
    const shoulder = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.020, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), amberGlass);
    shoulder.scale.set(1, 0.55, 1);
    shoulder.position.y = 0.058;
    const cap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.013, 0.014, 12)), darkTrimMat);
    cap.position.y = 0.072;
    const pipette = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.0065, 0.014, 4, 8)), darkTrimMat);
    pipette.position.y = 0.088;
    oilGrp.add(bottle, label, shoulder, cap, pipette);
    group.add(oilGrp);

    const mistMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.40, depthWrite: false }));
    const puffs: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), mistMat.clone());
      tMat(p.material);
      p.position.set(-0.028, 0.205 + i * 0.024, 0);
      puffs.push(p);
      group.add(p);
    }
    let litOn = true;
    setLampLit = (lit: boolean) => {
      litOn = lit;
      glowRingMat.emissiveIntensity = lit ? 1.45 : 0.02;
      puffs.forEach((p) => {
        p.visible = lit;
      });
    };
    tickInteractive = (elapsed: number) => {
      if (!litOn) return;
      puffs.forEach((p, idx) => {
        const phase = (elapsed * 0.55 + idx * 0.25) % 1;
        p.position.set(-0.028 + Math.sin(elapsed * 2.0 + idx) * 0.011 * phase, 0.200 + phase * 0.115, Math.cos(elapsed * 1.6 + idx) * 0.006 * phase);
        p.scale.setScalar(0.65 + phase * 1.50);
        (p.material as THREE.MeshBasicMaterial).opacity = Math.sin(phase * Math.PI) * 0.42;
      });
    };
  } else if (kind === 'sunset-lamp') {
    // Detailed minimalist studio sunset projection lamp with weighted base, knurled telescoping rod, U-gimbal & thick optical lens
    const matteBlk = tMat(new THREE.MeshStandardMaterial({ color: '#1F232A', roughness: 0.36, metalness: 0.58 }));
    const steelMat = tMat(new THREE.MeshStandardMaterial({ color: '#C8CFD8', roughness: 0.22, metalness: 0.86 }));
    const brassMat2 = tMat(new THREE.MeshStandardMaterial({ color: '#E2BA5C', roughness: 0.24, metalness: 0.84 }));

    // Weighted bevelled circular plinth + anti-slip ring + inline cord switch stub
    const baseBot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.068, 0.072, 0.010, 28)), matteBlk);
    baseBot.position.y = 0.005;
    const baseTop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.056, 0.068, 0.012, 28)), matteBlk);
    baseTop.position.y = 0.016;
    const baseRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.056, 0.0022, 6, 28)), brassMat2);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.022;
    // Lower tube + knurled brass lock collar + thinner upper telescoping rod
    const poleLow = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0095, 0.0105, 0.115, 14)), matteBlk);
    poleLow.position.y = 0.078;
    const collar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0135, 0.0135, 0.018, 16)), brassMat2);
    collar.position.y = 0.136;
    const poleHi = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0068, 0.0072, 0.064, 12)), steelMat);
    poleHi.position.y = 0.172;
    // Brass U-shaped gimbal yoke + side pivot knobs
    const yokeBase = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.112, 0.009, 0.016)), brassMat2);
    yokeBase.position.y = 0.204;
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.008, 0.052, 0.015)), brassMat2);
      arm.position.set(s * 0.052, 0.228, 0);
      const knob = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.010, 12)), matteBlk);
      knob.rotation.z = Math.PI / 2;
      knob.position.set(s * 0.060, 0.242, 0);
      group.add(arm, knob);
    }
    group.add(baseBot, baseTop, baseRing, poleLow, collar, poleHi, yokeBase);

    const headGrp = new THREE.Group();
    headGrp.position.set(0, 0.242, 0);
    headGrp.rotation.x = -0.18;
    // Stepped aluminum heatsink barrel + cooling fins + brass bezel
    const barrelBack = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.032, 0.026, 0.032, 24)), matteBlk);
    barrelBack.rotation.x = Math.PI / 2;
    barrelBack.position.z = -0.020;
    const barrelMain = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.034, 0.044, 24)), matteBlk);
    barrelMain.rotation.x = Math.PI / 2;
    barrelMain.position.z = 0.010;
    for (let fi = 0; fi < 3; fi++) {
      const fin = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.032 + fi * 0.003, 0.0018, 6, 24)), steelMat);
      fin.position.z = -0.018 + fi * 0.008;
      headGrp.add(fin);
    }
    const ring = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.044, 0.0042, 8, 28)), brassMat2);
    ring.position.z = 0.033;

    // Thick convex dome optical lens glowing with warm golden-coral sunset gradient
    const glowTex = tTex(createSunsetGlowTexture(color));
    const lensMat = tMat(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true }));
    const lens = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.042, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.42)), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.scale.set(1, 0.45, 1);
    lens.position.z = 0.026;
    // Crisp glass dome sheen overlay
    const lensGlass = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(0.0435, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.42)),
      tMat(new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1.0, depthWrite: false }))
    );
    lensGlass.rotation.x = Math.PI / 2;
    lensGlass.scale.set(1, 0.48, 1);
    lensGlass.position.z = 0.027;
    // Soft double-layered warm sunset projection halo
    const aura = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.118, 28)),
      tMat(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.46, depthWrite: false }))
    );
    aura.position.z = 0.048;
    const auraOuter = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.168, 28)),
      tMat(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.18, depthWrite: false }))
    );
    auraOuter.position.z = 0.052;
    headGrp.add(barrelBack, barrelMain, ring, lens, lensGlass, aura, auraOuter);
    group.add(headGrp);

    setLampLit = (lit: boolean) => {
      lens.visible = lit;
      aura.visible = lit;
      auraOuter.visible = lit;
    };
  } else if (kind === 'plush-body-pillow') {
    // Ultra-cute plump stitched kawaii animal body pillow with floppy ears, happy embroidered face, scarf & tucked paws
    const furMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.92 }));
    const earInMat = tMat(new THREE.MeshStandardMaterial({ color: '#F7CFD6', roughness: 0.88 }));
    const bellyMat = tMat(new THREE.MeshStandardMaterial({ color: '#FCF6EE', roughness: 0.94 }));
    const cheekMat = tMat(new THREE.MeshStandardMaterial({ color: '#F28FA8', roughness: 0.86 }));
    const ribbonMat = tMat(new THREE.MeshStandardMaterial({ color: '#E85D75', roughness: 0.65 }));
    const stitchMat = tMat(new THREE.MeshStandardMaterial({ color: '#4A3832', roughness: 0.80 }));

    // Plump slightly tapered bolster body
    const body = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.084, 0.28, 16, 24)), furMat);
    body.rotation.z = Math.PI / 2;
    body.scale.set(0.96, 1.02, 0.98);
    body.position.set(0.02, 0.084, 0);
    body.castShadow = castShadows;
    // Slightly fuller round head sphere blending seamlessly
    const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.090, 20, 16)), furMat);
    head.scale.set(0.92, 0.96, 1.0);
    head.position.set(-0.145, 0.088, 0);
    // Soft cream tummy patch
    const belly = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.068, 0.23, 12, 18)), bellyMat);
    belly.rotation.z = Math.PI / 2;
    belly.scale.set(0.62, 1.0, 0.88);
    belly.position.set(0.03, 0.066, 0.026);
    // Soft cream snout/face patch
    const facePatch = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.062, 16, 12)), bellyMat);
    facePatch.scale.set(0.42, 0.86, 0.96);
    facePatch.position.set(-0.205, 0.078, 0);
    // Cute rounded plush ears with pink inner felt + tiny brow tufts
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.022, 0.034, 8, 12)), furMat);
      ear.position.set(-0.132, 0.168, s * 0.056);
      ear.rotation.set(s * 0.42, 0, 0.26);
      const earIn = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.013, 0.022, 6, 10)), earInMat);
      earIn.position.set(-0.144, 0.166, s * 0.056);
      earIn.rotation.set(s * 0.42, 0, 0.26);
      // Sleepy happy curved ^^ embroidered eye arc
      const eyeArc = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.010, 0.0024, 6, 10, Math.PI)), stitchMat);
      eyeArc.position.set(-0.228, 0.100, s * 0.030);
      eyeArc.rotation.set(0, -Math.PI / 2, 0);
      // Rosy oval blush cheek
      const cheek = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.015, 8, 6)), cheekMat);
      cheek.scale.set(0.26, 0.60, 1.0);
      cheek.position.set(-0.222, 0.080, s * 0.048);
      // Tiny tucked front & rear paws with cream toe pad!
      const fPaw = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.018, 0.026, 8, 10)), furMat);
      fPaw.rotation.z = Math.PI / 2;
      fPaw.position.set(-0.068, 0.024, s * 0.066);
      const bPaw = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.020, 0.028, 8, 10)), furMat);
      bPaw.rotation.z = Math.PI / 2;
      bPaw.position.set(0.142, 0.024, s * 0.068);
      group.add(ear, earIn, eyeArc, cheek, fPaw, bPaw);
    }
    // Cute triangular embroidered nose & tiny 'w' smile
    const nose = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009, 8, 6)), stitchMat);
    nose.scale.set(0.75, 0.72, 1.15);
    nose.position.set(-0.232, 0.082, 0);
    for (const s of [-1, 1]) {
      const smile = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.0085, 0.0020, 6, 10, Math.PI)), stitchMat);
      smile.rotation.set(Math.PI, -Math.PI / 2, 0);
      smile.position.set(-0.230, 0.072, s * 0.0085);
      group.add(smile);
    }
    // Cute cozy red neck ribbon collar + side bow
    const collar = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.082, 0.0085, 8, 22)), ribbonMat);
    collar.rotation.y = Math.PI / 2;
    collar.position.set(-0.072, 0.086, 0);
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 8, 6)), ribbonMat);
      loop.scale.set(0.45, 0.7, 1.25);
      loop.position.set(-0.072, 0.168, s * 0.016);
      group.add(loop);
    }
    // Fluffy curled tail + center seam ridge
    const tail = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.030, 0.016, 8, 16, Math.PI * 1.45)), furMat);
    tail.position.set(0.228, 0.122, 0);
    tail.rotation.y = Math.PI / 2;
    const tailTip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.017, 8, 6)), bellyMat);
    tailTip.position.set(0.228, 0.148, 0.016);
    group.add(body, head, belly, facePatch, nose, collar, tail, tailTip);
  } else if (kind === 'gaming-chair' || kind === 'gaming-chair-blue') {
    // Sleek sculpted ergonomic studio/gaming chair (both crimson/charcoal & crisp ocean-blue variants!) — topY = 0.36
    const accentCol = kind === 'gaming-chair-blue' && color === '#1E242E' ? '#3B82F6' : color;
    const accentMat = tMat(new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.42 }));
    const meshClothMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(accentCol, kind === 'gaming-chair-blue' ? 0.90 : 0.85), roughness: 0.78 }));
    const darkShell = tMat(new THREE.MeshStandardMaterial({ color: '#1F242C', roughness: 0.36, metalness: 0.22 }));
    const aluMat = tMat(new THREE.MeshStandardMaterial({ color: '#D0D6DE', roughness: 0.20, metalness: 0.88 }));

    // Sculpted arched 5-star aluminum base + hooded dual-wheel rolling casters
    const hub = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.044, 0.048, 16)), aluMat);
    hub.position.y = 0.088;
    group.add(hub);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.028, 0.086, Math.sin(a) * 0.028),
        new THREE.Vector3(Math.cos(a) * 0.165, 0.072, Math.sin(a) * 0.165),
        new THREE.Vector3(Math.cos(a) * 0.258, 0.048, Math.sin(a) * 0.258),
      ]);
      group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(legCurve, 10, 0.013, 8, false)), aluMat));
      // Hooded caster fork & twin wheels
      const stem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 8)), aluMat);
      stem.position.set(Math.cos(a) * 0.258, 0.034, Math.sin(a) * 0.258);
      const wheel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.032, 14)), darkShell);
      wheel.rotation.x = Math.PI / 2;
      wheel.rotation.y = -a;
      wheel.position.set(Math.cos(a) * 0.258, 0.024, Math.sin(a) * 0.258);
      const wCap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.034, 10)), accentMat);
      wCap.rotation.x = Math.PI / 2;
      wCap.rotation.y = -a;
      wCap.position.set(Math.cos(a) * 0.258, 0.024, Math.sin(a) * 0.258);
      group.add(stem, wheel, wCap);
    }

    // Telescoping gas cylinder + under-seat ergonomic tilt mechanism & recline lever
    const pistonOuter = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.11, 14)), darkShell);
    pistonOuter.position.y = 0.145;
    const pistonInner = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 14)), aluMat);
    pistonInner.position.y = 0.215;
    addRoundedBox(0.20, 0.044, 0.20, 0, 0.268, 0.01, darkShell, 0.008, 0.002);
    const lever = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6)), aluMat);
    lever.rotation.z = Math.PI / 2;
    lever.position.set(0.15, 0.268, 0.02);
    const knob = addRoundedBox(0.034, 0.016, 0.020, 0.215, 0.268, 0.02, darkShell, 0.004, 0.001);
    knob.castShadow = false;
    group.add(pistonOuter, pistonInner, lever);

    // Contoured waterfall ergonomic seat cushion (top surface = 0.36 matching computeSeatPose!)
    const seatShell = addRoundedBox(0.47, 0.042, 0.44, 0, 0.302, 0.026, darkShell, 0.016, 0.006);
    seatShell.castShadow = castShadows;
    const cushion = addRoundedBox(0.46, 0.064, 0.43, 0, 0.330, 0.028, meshClothMat, 0.026, 0.010);
    cushion.castShadow = castShadows;
    // Rounded ergonomic front waterfall bolster lip for thigh comfort
    const frontLip = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.43, 14)), meshClothMat);
    frontLip.rotation.z = Math.PI / 2;
    frontLip.position.set(0, 0.332, 0.228);
    // Subtle contrast perimeter piping along seat flanks
    for (const s of [-1, 1]) {
      const pipe = addRoundedBox(0.014, 0.022, 0.38, s * 0.226, 0.348, 0.024, accentMat, 0.006, 0.002);
      pipe.castShadow = false;
      // Sleek curved anodized T-armrests with plush soft PU pads
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.14, 0.268, 0.01),
        new THREE.Vector3(s * 0.262, 0.315, 0.01),
        new THREE.Vector3(s * 0.270, 0.478, 0.018),
      ]);
      group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(armCurve, 12, 0.014, 8, false)), aluMat));
      addRoundedBox(0.072, 0.024, 0.225, s * 0.270, 0.490, 0.032, darkShell, 0.010, 0.004);
      addRoundedBox(0.062, 0.006, 0.195, s * 0.270, 0.503, 0.032, accentMat, 0.002, 0.001);
    }
    group.add(frontLip);

    // Swept aluminum rear spine connecting under-seat cleanly to a SEAMLESS monolithic ExtrudeGeometry backrest shell (ZERO floating tubes/gaps!)
    const backGrp = new THREE.Group();
    backGrp.position.set(0, 0.34, -0.175);
    backGrp.rotation.x = -0.10;

    // Single sturdy rear aluminum L-spine bracket strictly behind the backrest
    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.06, 0.08),
      new THREE.Vector3(0, 0.02, -0.028),
      new THREE.Vector3(0, 0.24, -0.042),
      new THREE.Vector3(0, 0.44, -0.034),
    ]);
    backGrp.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(spineCurve, 14, 0.018, 10, false)), aluMat));

    // Helper: clean tapered rounded ergonomic backrest silhouette Shape
    const makeBackShape = (scaleX: number, scaleY: number, yOff: number) => {
      const sh = new THREE.Shape();
      const bw = 0.165 * scaleX;
      const ww = 0.155 * scaleX;
      const sw = 0.195 * scaleX;
      const h = 0.58 * scaleY;
      sh.moveTo(-bw, yOff + 0.04);
      sh.quadraticCurveTo(-bw, yOff, -bw + 0.04, yOff);
      sh.lineTo(bw - 0.04, yOff);
      sh.quadraticCurveTo(bw, yOff, bw, yOff + 0.04);
      sh.bezierCurveTo(bw + 0.01, yOff + h * 0.28, ww, yOff + h * 0.45, sw, yOff + h * 0.68);
      sh.quadraticCurveTo(sw + 0.005, yOff + h * 0.90, sw * 0.62, yOff + h * 0.96);
      sh.quadraticCurveTo(0, yOff + h * 1.03, -sw * 0.62, yOff + h * 0.96);
      sh.quadraticCurveTo(-sw - 0.005, yOff + h * 0.90, -sw, yOff + h * 0.68);
      sh.bezierCurveTo(-ww, yOff + h * 0.45, -bw - 0.01, yOff + h * 0.28, -bw, yOff + 0.04);
      return sh;
    };

    // Monolithic sculpted dark outer shell (flush perimeter bezel framing the cushion cleanly!)
    const shellGeo = new THREE.ExtrudeGeometry(makeBackShape(1.0, 1.0, 0.03), {
      depth: 0.030,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 4,
    });
    shellGeo.translate(0, 0, -0.022);
    shellGeo.computeVertexNormals();
    const shellMesh = new THREE.Mesh(tGeo(shellGeo), darkShell);
    shellMesh.castShadow = castShadows;
    backGrp.add(shellMesh);

    // Flush inset breathable colored cushion panel nestled tightly INSIDE the dark shell (zero gap!)
    const padGeo = new THREE.ExtrudeGeometry(makeBackShape(0.89, 0.93, 0.048), {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.008,
      bevelSegments: 3,
    });
    padGeo.translate(0, 0, 0.004);
    padGeo.computeVertexNormals();
    const padMesh = new THREE.Mesh(tGeo(padGeo), meshClothMat);
    padMesh.castShadow = castShadows;
    backGrp.add(padMesh);

    // Subtle soft horizontal contour stitching pleats flush on the cushion face
    for (const [py, pw] of [[0.29, 0.25], [0.40, 0.27], [0.50, 0.24]] as const) {
      const seam = addRoundedBox(pw, 0.008, 0.008, 0, py, 0.038, shadeHex(accentCol, 0.72) ? tMat(new THREE.MeshStandardMaterial({ color: shadeHex(accentCol, 0.76), roughness: 0.8 })) : accentMat, 0.003, 0.001, backGrp);
      seam.castShadow = false;
    }

    // Soft contoured lumbar support cushion strapped tightly against the lower curve
    const lumbar = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.038, 0.20, 8, 14)), darkShell);
    lumbar.rotation.z = Math.PI / 2;
    lumbar.scale.set(0.88, 1.0, 0.56);
    lumbar.position.set(0, 0.168, 0.042);
    backGrp.add(lumbar);

    // Sleek contoured ergonomic headrest pillow on recessed twin chrome posts (zero ugly front box!)
    for (const hx of [-0.044, 0.044]) {
      const neck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0065, 0.0065, 0.095, 8)), aluMat);
      neck.position.set(hx, 0.648, -0.006);
      neck.rotation.x = 0.16;
      backGrp.add(neck);
    }
    const headrest = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.048, 0.13, 10, 16)), meshClothMat);
    headrest.rotation.z = Math.PI / 2;
    headrest.scale.set(1.0, 1.0, 0.62);
    headrest.position.set(0, 0.715, 0.014);
    headrest.rotation.x = 0.12;
    backGrp.add(headrest);
    group.add(backGrp);
  } else if (kind === 'wall-pegboard') {
    // Rich studio pegboard organizer with dual shelves, steel hooks, scissors, ruler, pen cup, succulent, headphones, gamepad & polaroid notes!
    const boardMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.40 }));
    const frameTrim = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.80), roughness: 0.44 }));
    const woodShelf = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture('#B88552', maxAnisotropy)), roughness: 0.48 }));
    const steelHookMat = tMat(new THREE.MeshStandardMaterial({ color: '#BFC6CE', roughness: 0.24, metalness: 0.85 }));

    addRoundedBox(0.88, 0.60, 0.022, 0, 0.31, 0.020, boardMat, 0.018, 0.004);
    addRoundedBox(0.90, 0.018, 0.028, 0, 0.612, 0.022, frameTrim, 0.005, 0.002);
    addRoundedBox(0.90, 0.016, 0.028, 0, 0.012, 0.022, frameTrim, 0.005, 0.002);
    // Crisp perforated hole grid
    const holeGeo = tGeo(new THREE.CylinderGeometry(0.0052, 0.0052, 0.006, 8));
    holeGeo.rotateX(Math.PI / 2);
    const holeMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 0.56), roughness: 0.78 }));
    const cols = 14;
    const rows = 9;
    const holeInst = new THREE.InstancedMesh(holeGeo, holeMat, cols * rows);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        dummy.position.set(-0.375 + c * 0.058, 0.068 + r * 0.060, 0.032);
        dummy.updateMatrix();
        holeInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    holeInst.instanceMatrix.needsUpdate = true;
    group.add(holeInst);

    // Lower wooden display shelf with steel brackets, ceramic succulent & pastel organizer cup
    addRoundedBox(0.42, 0.016, 0.116, -0.18, 0.155, 0.074, woodShelf, 0.004, 0.002);
    for (const bx of [-0.34, -0.02]) {
      addBox(0.010, 0.038, 0.014, bx, 0.132, 0.038, steelHookMat);
      addBox(0.010, 0.010, 0.082, bx, 0.145, 0.072, steelHookMat);
    }
    const cup = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.024, 0.054, 14)), whiteMat);
    cup.position.set(-0.31, 0.190, 0.076);
    const soilDisc = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#4E3728', roughness: 0.9 })));
    soilDisc.position.set(-0.31, 0.214, 0.076);
    const succMat = tMat(new THREE.MeshStandardMaterial({ color: '#58A866', roughness: 0.60 }));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pet = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.015, 6, 5)), succMat);
      pet.scale.set(1.35, 0.42, 0.68);
      pet.position.set(-0.31 + Math.cos(a) * 0.016, 0.226 + (i % 2) * 0.006, 0.076 + Math.sin(a) * 0.016);
      pet.rotation.set(0.35, -a, -0.35);
      group.add(pet);
    }
    group.add(cup, soilDisc);

    // Tall pastel pen cup + pens, highlighter & wooden ruler
    const penCup = addRoundedBox(0.088, 0.088, 0.070, -0.14, 0.208, 0.072, tMat(new THREE.MeshStandardMaterial({ color: '#82B6D6', roughness: 0.38 })), 0.010, 0.002);
    penCup.castShadow = false;
    for (const [px, pc, h, rz] of [
      [-0.162, '#E6687A', 0.105, 0.12],
      [-0.145, '#F2C24E', 0.095, -0.04],
      [-0.126, '#4EB888', 0.102, -0.10],
      [-0.112, '#7E72D8', 0.092, -0.18],
    ] as const) {
      const pen = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0042, 0.0042, h, 8)), tMat(new THREE.MeshStandardMaterial({ color: pc, roughness: 0.42 })));
      pen.position.set(px, 0.254, 0.072);
      pen.rotation.z = rz;
      group.add(pen);
    }
    // Mini wooden ruler tucked in pen cup
    const ruler = addBox(0.018, 0.115, 0.004, -0.155, 0.262, 0.060, woodShelf);
    ruler.rotation.z = 0.22;

    // Upper mini utility shelf + diffuser candle jar & tape roll
    addRoundedBox(0.24, 0.014, 0.092, 0.27, 0.505, 0.064, woodShelf, 0.004, 0.002);
    const candle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.046, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#D49E72', transparent: true, opacity: 0.85, roughness: 0.22 })));
    candle.position.set(0.21, 0.536, 0.064);
    const lid = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.023, 0.023, 0.008, 12)), darkTrimMat);
    lid.position.set(0.21, 0.562, 0.064);
    const miniFrame = addRoundedBox(0.072, 0.086, 0.008, 0.32, 0.556, 0.056, whiteMat, 0.002, 0.001);
    miniFrame.rotation.x = -0.14;
    addBox(0.058, 0.056, 0.003, 0.32, 0.564, 0.060, tMat(new THREE.MeshStandardMaterial({ color: '#A6D0E8', roughness: 0.55 })));
    group.add(candle, lid);

    // Steel hanging hook + craft scissors on center-left
    const scHook = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.010, 0.0024, 6, 12, Math.PI)), steelHookMat);
    scHook.position.set(-0.02, 0.34, 0.042);
    group.add(scHook);
    for (const s of [-1, 1]) {
      const handle = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.014, 0.0036, 6, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#E88B6E', roughness: 0.48 })));
      handle.position.set(-0.02 + s * 0.014, 0.325, 0.046);
      const blade = addBox(0.007, 0.072, 0.003, -0.02 + s * 0.003, 0.278, 0.044, steelHookMat);
      blade.rotation.z = s * -0.08;
      group.add(handle);
    }

    // Over-ear studio headphones hanging on padded steel peg (right-middle)
    const hpPeg = addBox(0.014, 0.014, 0.052, 0.24, 0.415, 0.048, steelHookMat);
    hpPeg.castShadow = false;
    const hpGrp = new THREE.Group();
    hpGrp.position.set(0.24, 0.348, 0.074);
    const hpMat = tMat(new THREE.MeshStandardMaterial({ color: '#242934', roughness: 0.32 }));
    const padMat = tMat(new THREE.MeshStandardMaterial({ color: '#EAA0B2', roughness: 0.62 }));
    const band = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.068, 0.009, 8, 22, Math.PI)), hpMat);
    band.position.y = 0.012;
    hpGrp.add(band);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.024, 16)), hpMat);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(s * 0.068, -0.008, 0);
      const cushion = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.026, 0.008, 8, 16)), padMat);
      cushion.rotation.y = Math.PI / 2;
      cushion.position.set(s * 0.054, -0.008, 0);
      hpGrp.add(ear, cushion);
    }
    group.add(hpGrp);

    // Sculpted wireless gamepad hanging below headphones with joysticks & buttons
    const gpGrp = new THREE.Group();
    gpGrp.position.set(0.24, 0.145, 0.056);
    const gpWhite = tMat(new THREE.MeshStandardMaterial({ color: '#F2F4F8', roughness: 0.34 }));
    addRoundedBox(0.118, 0.056, 0.022, 0, 0, 0, gpWhite, 0.014, 0.004, gpGrp);
    for (const s of [-1, 1]) {
      const grip = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.016, 0.036, 6, 10)), gpWhite);
      grip.position.set(s * 0.052, -0.020, 0);
      grip.rotation.z = s * 0.38;
      const stick = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.010, 10)), darkTrimMat);
      stick.rotation.x = Math.PI / 2;
      stick.position.set(s * 0.022, -0.004, 0.014);
      gpGrp.add(grip, stick);
    }
    group.add(gpGrp);

    // Cute sticky notes, mini polaroid card & round pushpin magnets on upper left
    for (const [nx, ny, nc, rz] of [
      [-0.29, 0.455, '#FFF09E', 0.08],
      [-0.14, 0.435, '#FFD4E2', -0.06],
      [-0.01, 0.470, '#CBEEDB', 0.09],
    ] as const) {
      const note = addBox(0.094, 0.098, 0.003, nx, ny, 0.036, tMat(new THREE.MeshStandardMaterial({ color: nc, roughness: 0.85 })));
      note.rotation.z = rz;
      const pin = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.006, 8, 6)), tMat(new THREE.MeshStandardMaterial({ color: '#E05B6A', roughness: 0.32 })));
      pin.position.set(nx, ny + 0.038, 0.041);
      group.add(pin);
    }
    // Tiny hanging keychain tag on lower hook
    const keyTag = addRoundedBox(0.032, 0.048, 0.006, -0.01, 0.145, 0.046, tMat(new THREE.MeshStandardMaterial({ color: '#F6BA54', roughness: 0.55 })), 0.008, 0.002);
    keyTag.rotation.z = -0.08;
  } else if (kind === 'figure-display-cabinet') {
    // ULTRA-DETAILED Museum-Grade 4-Tier Illuminated Glass Anime/Chibi Figure Display Vitrine!
    const frameMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.35 }));
    const innerMat = tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color, 1.25), roughness: 0.42 }));
    const mirrorBack = tMat(new THREE.MeshStandardMaterial({ map: tTex(createMirrorGlassTexture(maxAnisotropy)), roughness: 0.12, metalness: 0.58 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#DFB654', roughness: 0.22, metalness: 0.84 }));
    const glassMat = tMat(new THREE.MeshPhysicalMaterial({ color: '#E2F2FA', transparent: true, opacity: 0.18, roughness: 0.06, depthWrite: false }));
    const ledMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#E6F4FF', emissiveIntensity: 1.65, roughness: 0.14 }));
    const riserMat = tMat(new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.40, roughness: 0.08 }));

    // Lower closed collector box storage cabinet (0..0.34)
    addRoundedBox(0.94, 0.32, 0.40, 0, 0.17, 0, frameMat, 0.010, 0.003);
    for (const sx of [-0.225, 0.225]) {
      addRoundedBox(0.42, 0.24, 0.020, sx, 0.18, 0.204, innerMat, 0.006, 0.002);
      addBox(0.12, 0.010, 0.020, sx, 0.24, 0.220, goldMat);
    }
    // Tall aluminum-framed display shell with mirrored rear panel (0.33..1.88)
    addBox(0.036, 1.50, 0.38, -0.452, 1.09, -0.01, frameMat);
    addBox(0.036, 1.50, 0.38, 0.452, 1.09, -0.01, frameMat);
    addBox(0.87, 1.50, 0.018, 0, 1.09, -0.188, mirrorBack);
    addRoundedBox(0.96, 0.056, 0.42, 0, 1.855, 0, frameMat, 0.010, 0.003);

    // Perimeter LED light strips + top gallery downlights
    for (const sx of [-0.426, 0.426]) {
      addBox(0.010, 1.46, 0.010, sx, 1.09, 0.155, ledMat).castShadow = false;
    }
    for (const lx of [-0.26, 0, 0.26]) {
      const spot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.034, 0.016, 14)), ledMat);
      spot.position.set(lx, 1.820, 0.02);
      group.add(spot);
    }

    // Helper: richly sculpted museum-grade chibi/mecha collectible figurines on acrylic pedestals!
    const buildHeroFig = (fx: number, fy: number, fz: number, style: 'mecha' | 'astronaut' | 'kimono' | 'fox' | 'dragon' | 'hero' | 'shiba' | 'witch' | 'trophy', primary: string, sec: string) => {
      const pMat = tMat(new THREE.MeshStandardMaterial({ color: primary, roughness: 0.24, metalness: style === 'mecha' || style === 'trophy' ? 0.68 : 0.10 }));
      const sMat = tMat(new THREE.MeshStandardMaterial({ color: sec, roughness: 0.28, metalness: style === 'mecha' ? 0.38 : 0.06 }));
      const skinMat = tMat(new THREE.MeshStandardMaterial({ color: '#FCE2CC', roughness: 0.50 }));
      const eyeMat = tMat(new THREE.MeshStandardMaterial({ color: '#1A1C22', roughness: 0.18 }));
      const fg = new THREE.Group();
      fg.position.set(fx, fy, fz);
      // Stepped display pedestal disc + chamfered brass collar + collector nameplate
      const base = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.058, 0.062, 0.016, 20)), darkMetalMat);
      base.position.y = 0.008;
      const baseRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.058, 0.0025, 6, 20)), goldMat);
      baseRim.rotation.x = Math.PI / 2;
      baseRim.position.y = 0.016;
      const plaque = addBox(0.044, 0.011, 0.004, 0, 0.008, 0.060, goldMat, fg);
      plaque.castShadow = false;
      fg.add(base, baseRim);

      if (style === 'trophy') {
        const marblePlinth = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.040, 0.028, 16)), whiteMat);
        marblePlinth.position.y = 0.030;
        const cup = new THREE.Mesh(
          tGeo(new THREE.LatheGeometry([
            new THREE.Vector2(0, 0.042),
            new THREE.Vector2(0.024, 0.048),
            new THREE.Vector2(0.013, 0.088),
            new THREE.Vector2(0.048, 0.162),
            new THREE.Vector2(0.038, 0.162),
          ], 20)),
          goldMat
        );
        for (const hs of [-1, 1]) {
          const handle = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.024, 0.0045, 6, 14, Math.PI * 1.15)), goldMat);
          handle.position.set(hs * 0.044, 0.128, 0);
          handle.rotation.z = hs > 0 ? -Math.PI * 0.55 : Math.PI * 0.45;
          fg.add(handle);
        }
        const star = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.024, 0)), ledMat);
        star.position.y = 0.194;
        fg.add(marblePlinth, cup, star);
      } else {
        // Sculpted lower body / armored boots / layered robes
        if (style === 'kimono' || style === 'witch') {
          const robe = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.046, 0.108, 16)), pMat);
          robe.position.y = 0.068;
          const hem = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.045, 0.005, 6, 18)), sMat);
          hem.rotation.x = Math.PI / 2;
          hem.position.y = 0.018;
          fg.add(robe, hem);
        } else {
          for (const ls of [-0.017, 0.017]) {
            const leg = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.0115, 0.038, 5, 8)), style === 'mecha' ? sMat : pMat);
            leg.position.set(ls, 0.044, 0);
            const boot = addRoundedBox(0.024, 0.018, 0.034, ls, 0.022, 0.008, style === 'mecha' ? pMat : sMat, 0.006, 0.002, fg);
            boot.castShadow = false;
            fg.add(leg);
          }
        }
        // Layered torso + belt/obi + arms with expressive poses
        const torso = addRoundedBox(0.054, 0.064, 0.038, 0, 0.100, 0, pMat, 0.011, 0.003, fg);
        torso.castShadow = false;
        addBox(0.036, 0.022, 0.014, 0, 0.108, 0.019, sMat, fg);
        for (const as of [-1, 1]) {
          const arm = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.0095, 0.036, 5, 8)), pMat);
          arm.position.set(as * 0.038, 0.102, as > 0 ? 0.010 : 0.002);
          arm.rotation.z = as * (style === 'witch' && as > 0 ? 0.72 : 0.34);
          fg.add(arm);
        }
        // Head + expressive chibi eyes & shine glints!
        const headMat = style === 'astronaut' ? whiteMat : style === 'shiba' ? pMat : skinMat;
        const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.039, 16, 14)), headMat);
        head.position.y = 0.165;
        fg.add(head);
        if (style !== 'astronaut' && style !== 'mecha') {
          for (const es of [-0.014, 0.014]) {
            const eye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0052, 8, 6)), eyeMat);
            eye.scale.set(0.85, 1.25, 0.6);
            eye.position.set(es, 0.163, 0.035);
            const glint = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0020, 6, 4)), whiteMat);
            glint.position.set(es + 0.0018, 0.166, 0.038);
            fg.add(eye, glint);
          }
        }

        // Distinctive high-craft sculpted accessories per character!
        if (style === 'mecha') {
          // Layered shoulder pauldrons, golden V-fin, glowing visor, swept wing binders & energy blade!
          for (const hs of [-1, 1]) {
            const pauldron = addRoundedBox(0.034, 0.030, 0.044, hs * 0.042, 0.128, 0, sMat, 0.006, 0.002, fg);
            pauldron.rotation.z = hs * -0.25;
            const vFin = addBox(0.056, 0.008, 0.008, hs * 0.025, 0.204, 0.028, goldMat, fg);
            vFin.rotation.z = hs * 0.62;
            const wing = addBox(0.088, 0.026, 0.008, hs * 0.068, 0.132, -0.028, sMat, fg);
            wing.rotation.z = hs * 0.52;
            const subWing = addBox(0.062, 0.016, 0.006, hs * 0.054, 0.102, -0.028, pMat, fg);
            subWing.rotation.z = hs * 0.22;
          }
          addBox(0.048, 0.014, 0.012, 0, 0.167, 0.032, ledMat, fg);
          const hilt = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.026, 6)), darkMetalMat);
          hilt.position.set(0.052, 0.102, 0.024);
          const blade = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.002, 0.004, 0.095, 6)), tMat(new THREE.MeshBasicMaterial({ color: '#8BF2FF' })));
          blade.position.set(0.064, 0.148, 0.038);
          blade.rotation.z = -0.26;
          blade.rotation.x = 0.22;
          fg.add(hilt, blade);
        } else if (style === 'astronaut') {
          const collarRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.028, 0.006, 6, 16)), sMat);
          collarRing.rotation.x = Math.PI / 2;
          collarRing.position.y = 0.134;
          const visor = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.030, 14, 12)), goldMat);
          visor.position.set(0, 0.167, 0.018);
          const pack = addRoundedBox(0.054, 0.064, 0.032, 0, 0.106, -0.030, whiteMat, 0.008, 0.002, fg);
          pack.castShadow = false;
          const ant = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.002, 0.002, 0.058, 6)), darkMetalMat);
          ant.position.set(-0.022, 0.168, -0.036);
          const antTip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.005, 6, 6)), tMat(new THREE.MeshBasicMaterial({ color: '#FF4E4E' })));
          antTip.position.set(-0.022, 0.198, -0.036);
          fg.add(collarRing, visor, ant, antTip);
        } else if (style === 'fox') {
          // Tall inner-lined fox ears + 3 lush curved white-tipped tails + side kitsune mask crest
          for (const es of [-1, 1]) {
            const ear = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.015, 0.038, 6)), pMat);
            ear.position.set(es * 0.026, 0.206, 0);
            ear.rotation.z = es * -0.24;
            const eIn = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.008, 0.024, 6)), sMat);
            eIn.position.set(es * 0.026, 0.204, 0.006);
            eIn.rotation.z = es * -0.24;
            fg.add(ear, eIn);
          }
          for (const ta of [-0.55, 0, 0.55]) {
            const tail = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.014, 0.052, 5, 8)), pMat);
            tail.position.set(Math.sin(ta) * 0.032, 0.092, -0.038);
            tail.rotation.z = -ta;
            const tip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 6)), sMat);
            tip.position.set(Math.sin(ta) * 0.052, 0.122, -0.042);
            fg.add(tail, tip);
          }
          const bell = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.008, 8, 6)), goldMat);
          bell.position.set(0, 0.126, 0.028);
          fg.add(bell);
        } else if (style === 'shiba') {
          for (const es of [-1, 1]) {
            const ear = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.014, 0.032, 6)), pMat);
            ear.position.set(es * 0.024, 0.202, 0);
            ear.rotation.z = es * -0.22;
            fg.add(ear);
          }
          const muzzle = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 10, 8)), sMat);
          muzzle.scale.set(1.2, 0.78, 0.85);
          muzzle.position.set(0, 0.154, 0.032);
          // Flowing bright crimson hero scarf & curled tail!
          const scarfMat = tMat(new THREE.MeshStandardMaterial({ color: '#E03C46', roughness: 0.68 }));
          const scarf = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.028, 0.008, 6, 14)), scarfMat);
          scarf.rotation.x = Math.PI / 2;
          scarf.position.y = 0.130;
          const tailScarf = addRoundedBox(0.020, 0.010, 0.068, 0.032, 0.122, -0.022, scarfMat, 0.004, 0.001, fg);
          tailScarf.rotation.y = 0.55;
          const tail = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.018, 0.010, 6, 12, Math.PI * 1.4)), pMat);
          tail.position.set(0, 0.088, -0.034);
          tail.rotation.y = Math.PI / 2;
          fg.add(muzzle, scarf, tail);
        } else if (style === 'kimono') {
          const hair = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.042, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)), tMat(new THREE.MeshStandardMaterial({ color: '#24202C', roughness: 0.45 })));
          hair.position.y = 0.169;
          const obi = addRoundedBox(0.062, 0.026, 0.046, 0, 0.088, 0, sMat, 0.008, 0.002, fg);
          obi.castShadow = false;
          const bow = addRoundedBox(0.056, 0.032, 0.020, 0, 0.092, -0.034, sMat, 0.006, 0.002, fg);
          bow.castShadow = false;
          const pin = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.010, 8, 6)), goldMat);
          pin.position.set(0.032, 0.194, 0.014);
          // Delicate handheld folded fan
          const fan = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.004, 10, 1, false, -0.9, 1.8)), goldMat);
          fan.rotation.x = Math.PI / 2;
          fan.position.set(0.046, 0.104, 0.026);
          fg.add(hair, pin, fan);
        } else if (style === 'witch') {
          const brim = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.064, 0.064, 0.006, 18)), sMat);
          brim.position.y = 0.195;
          const band = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.032, 0.034, 0.012, 14)), pMat);
          band.position.y = 0.203;
          const cone = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.034, 0.082, 14)), sMat);
          cone.position.set(-0.005, 0.238, -0.004);
          cone.rotation.z = 0.14;
          const wand = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0025, 0.0025, 0.098, 6)), goldMat);
          wand.position.set(0.056, 0.132, 0.024);
          wand.rotation.z = -0.35;
          const starTip = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.012, 0)), ledMat);
          starTip.position.set(0.072, 0.174, 0.024);
          fg.add(brim, band, cone, wand, starTip);
        } else if (style === 'dragon') {
          for (const hs of [-1, 1]) {
            const horn = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.0085, 0.040, 6)), goldMat);
            horn.position.set(hs * 0.024, 0.206, -0.004);
            horn.rotation.z = hs * -0.25;
            const wing = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.032, 0.098, 4)), sMat);
            wing.rotation.z = hs * -1.08;
            wing.position.set(hs * 0.062, 0.132, -0.022);
            fg.add(horn, wing);
          }
          const gem = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.010, 0)), ledMat);
          gem.position.set(0, 0.108, 0.026);
          const dTail = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.032, 0.008, 6, 14, Math.PI * 1.1)), pMat);
          dTail.position.set(0, 0.058, -0.034);
          dTail.rotation.x = Math.PI * 0.35;
          fg.add(gem, dTail);
        } else {
          // Stylized anime hair locks + flowing mini hero cape
          const hair = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.042, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.60)), sMat);
          hair.position.y = 0.168;
          const crest = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.010, 0)), goldMat);
          crest.position.set(0, 0.112, 0.026);
          const cape = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.056, 0.088, 0.006)), sMat);
          cape.position.set(0, 0.092, -0.028);
          cape.rotation.x = 0.22;
          fg.add(hair, crest, cape);
        }
      }
      group.add(fg);
    };

    // 3 crystal-clear glass shelves with acrylic risers & 10 upgraded collector figures!
    const tierYs = [0.34, 0.72, 1.10, 1.48];
    for (let t = 1; t < tierYs.length; t++) {
      const sh = addBox(0.86, 0.012, 0.34, 0, tierYs[t], -0.01, glassMat);
      sh.castShadow = false;
      addBox(0.84, 0.006, 0.008, 0, tierYs[t] - 0.008, -0.17, ledMat).castShadow = false;
    }
    // Tier 1 (top, y=1.49): Center hero Mecha + flanking Astronaut & Dragon
    buildHeroFig(0, 1.49, 0.02, 'mecha', '#3468C2', '#E8424A');
    buildHeroFig(-0.26, 1.49, 0.02, 'astronaut', '#4A9BFF', '#F4C852');
    buildHeroFig(0.26, 1.49, 0.02, 'dragon', '#2C9E76', '#FF8E42');
    // Tier 2 (y=1.11): Elevated acrylic riser + Kimono doll + Fox spirit + Witch
    addBox(0.68, 0.058, 0.12, 0, 1.145, -0.08, riserMat).castShadow = false;
    buildHeroFig(-0.24, 1.174, -0.08, 'kimono', '#E87098', '#FFE4EC');
    buildHeroFig(0, 1.11, 0.06, 'fox', '#FF8E48', '#FFF5EA');
    buildHeroFig(0.24, 1.174, -0.08, 'witch', '#684498', '#2C223A');
    // Tier 3 (y=0.73): Shiba Hero + Gold Star Trophy + Mint Hero
    buildHeroFig(-0.26, 0.73, 0.02, 'shiba', '#D89652', '#FFF2DC');
    buildHeroFig(0, 0.73, 0.02, 'trophy', '#E8B84E', '#FFF8C8');
    buildHeroFig(0.26, 0.73, 0.02, 'hero', '#52B496', '#2A4E68');
    // Bottom tier (y=0.34): Deluxe boxed collector editions!
    for (const [bx, bc] of [[-0.24, '#C83C48'], [0.02, '#3464A8'], [0.26, '#7C48A8']] as const) {
      addRoundedBox(0.16, 0.24, 0.12, bx, 0.46, 0.0, tMat(new THREE.MeshStandardMaterial({ color: bc, roughness: 0.30 })), 0.008, 0.002);
      addBox(0.12, 0.16, 0.008, bx, 0.47, 0.061, glassMat).castShadow = false;
    }

    // Frameless ultra-clear glass doors with ONLY slim brushed-brass bar pulls
    for (const sx of [-0.22, 0.22]) {
      const door = addBox(0.42, 1.46, 0.008, sx, 1.09, 0.184, glassMat);
      door.castShadow = false;
      door.renderOrder = 3;
      addBox(0.010, 0.22, 0.018, sx > 0 ? 0.036 : -0.036, 1.06, 0.200, goldMat);
    }
    setLampLit = (lit: boolean) => {
      ledMat.emissiveIntensity = lit ? 1.65 : 0.02;
      ledMat.color.set(lit ? '#FFFFFF' : '#9AA4B2');
    };
  } else if (kind === 'bearbrick-display-cabinet') {
    // Sleek Gallery Bearbrick Showcase with clean flat roof, FRAMELESS ultra-clear glass doors (ONLY twin brass handles!) & 9 glossy designer bears!
    const frameMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.38 }));
    const velvetMat = tMat(new THREE.MeshStandardMaterial({ color: '#211E26', roughness: 0.92 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#E8BE5A', roughness: 0.20, metalness: 0.88 }));
    const glassMat = tMat(new THREE.MeshPhysicalMaterial({ color: '#F4F8FC', transparent: true, opacity: 0.12, roughness: 0.04, depthWrite: false }));
    const ledMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFDF4', emissive: '#FFDA8E', emissiveIntensity: 1.62, roughness: 0.12 }));

    // Stepped clean gallery plinth base (NO cluttering thick borders!)
    addRoundedBox(1.06, 0.26, 0.44, 0, 0.13, 0, frameMat, 0.010, 0.003);
    addBox(0.98, 0.008, 0.010, 0, 0.258, 0.220, goldMat);
    // Clean side walls, dark velvet rear wall & flat recessed cornice roof (ZERO sticking-up arch!)
    addBox(0.036, 1.54, 0.42, -0.512, 1.03, 0, frameMat);
    addBox(0.036, 1.54, 0.42, 0.512, 1.03, 0, frameMat);
    addBox(0.99, 1.54, 0.022, 0, 1.03, -0.198, velvetMat);
    addRoundedBox(1.08, 0.052, 0.45, 0, 1.825, 0, frameMat, 0.008, 0.002);
    // Subtle recessed thin warm cornice LED strip tucked cleanly UNDER the flat roof edge
    addBox(0.98, 0.008, 0.010, 0, 1.796, 0.185, ledMat).castShadow = false;

    // Warm gallery vertical LED strips & 4 ceiling spotlights
    for (const sx of [-0.486, 0.486]) {
      addBox(0.008, 1.50, 0.008, sx, 1.03, 0.172, ledMat).castShadow = false;
    }
    for (const lx of [-0.33, -0.11, 0.11, 0.33]) {
      const spot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.030, 0.016, 14)), ledMat);
      spot.position.set(lx, 1.792, 0.04);
      group.add(spot);
    }

    // Helper: Iconic glossy sculpted Bearbrick-style designer art bear with collector plaque!
    const buildBearbrick = (bx: number, by: number, bz: number, scale: number, primary: string, secondary: string, metal = 0.25, rough = 0.10) => {
      const bMat = tMat(new THREE.MeshStandardMaterial({ color: primary, roughness: rough, metalness: metal }));
      const sMat = tMat(new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.14, metalness: metal * 0.6 }));
      const bg = new THREE.Group();
      bg.position.set(bx, by, bz);
      bg.scale.setScalar(scale);

      // Tiny sleek acrylic riser disc + brass nameplate right in front
      const pDisc = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.095, 0.098, 0.008, 20)), darkMetalMat);
      pDisc.position.y = 0.004;
      const pTag = addBox(0.056, 0.008, 0.004, 0, 0.004, 0.098, goldMat, bg);
      pTag.castShadow = false;
      bg.add(pDisc);

      // Feet & chunky block-articulated legs
      for (const ls of [-0.038, 0.038]) {
        const foot = addRoundedBox(0.056, 0.026, 0.068, ls, 0.021, 0.010, bMat, 0.008, 0.002, bg);
        foot.castShadow = false;
        const leg = addRoundedBox(0.052, 0.105, 0.052, ls, 0.080, 0, bMat, 0.012, 0.003, bg);
        leg.castShadow = false;
      }
      // Signature wide bearbrick belly torso with collar trim & contrasting chest emblem
      const waist = addRoundedBox(0.118, 0.036, 0.068, 0, 0.140, 0, sMat, 0.010, 0.002, bg);
      waist.castShadow = false;
      const chest = addRoundedBox(0.124, 0.118, 0.074, 0, 0.210, 0, bMat, 0.018, 0.004, bg);
      chest.castShadow = false;
      const emblem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.008, 16)), sMat);
      emblem.rotation.x = Math.PI / 2;
      emblem.position.set(0, 0.216, 0.036);
      const collar = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.046, 0.005, 6, 16)), sMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.268, 0);
      bg.add(emblem, collar);
      // Curved articulated bear arms & paws
      for (const as of [-1, 1]) {
        const arm = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.024, 0.108, 6, 10)), bMat);
        arm.position.set(as * 0.084, 0.202, 0.008);
        arm.rotation.z = as * 0.20;
        const paw = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.025, 10, 8)), sMat);
        paw.position.set(as * 0.095, 0.134, 0.010);
        bg.add(arm, paw);
      }
      // Iconic oversized bear head, snout & crisp circular ears!
      const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.082, 20, 16)), bMat);
      head.scale.set(1.06, 0.90, 0.92);
      head.position.set(0, 0.334, 0);
      const snout = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.030, 12, 10)), sMat);
      snout.scale.set(1.22, 0.85, 0.82);
      snout.position.set(0, 0.316, 0.064);
      const nose = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.010, 8, 6)), darkTrimMat);
      nose.position.set(0, 0.324, 0.088);
      bg.add(head, snout, nose);
      for (const es of [-1, 1]) {
        const ear = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.020, 16)), bMat);
        ear.rotation.x = Math.PI / 2;
        ear.position.set(es * 0.060, 0.400, 0);
        const earIn = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.022, 12)), sMat);
        earIn.rotation.x = Math.PI / 2;
        earIn.position.set(es * 0.060, 0.400, 0.002);
        const eye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009, 8, 6)), darkTrimMat);
        eye.position.set(es * 0.030, 0.340, 0.068);
        bg.add(ear, earIn, eye);
      }
      group.add(bg);
    };

    // 3 ultra-clear glass showcase decks with thin warm back LEDs (0.27, 0.82, 1.32)
    for (const sy of [0.82, 1.32]) {
      addBox(0.99, 0.012, 0.38, 0, sy, -0.01, glassMat).castShadow = false;
      addBox(0.97, 0.007, 0.008, 0, sy - 0.008, -0.18, ledMat).castShadow = false;
    }
    // Bottom Deck (y=0.265): TWO monumental 1000% centerpiece Bearbricks (Chrome Gold & Pearl Obsidian!)
    buildBearbrick(-0.24, 0.265, 0.02, 1.24, '#E8BE48', '#1C1E24', 0.92, 0.09);
    buildBearbrick(0.24, 0.265, 0.02, 1.24, '#1B1F28', '#F2EDE4', 0.50, 0.09);
    // Middle Deck (y=0.828): THREE vibrant 400% edition bears (Sakura Pink, Neon Cyan, Crimson Velvet!)
    buildBearbrick(-0.30, 0.828, 0.02, 0.92, '#F4A2BE', '#FFF4F8', 0.18, 0.11);
    buildBearbrick(0, 0.828, 0.02, 0.92, '#34B4E8', '#E2F8FF', 0.55, 0.09);
    buildBearbrick(0.30, 0.828, 0.02, 0.92, '#C82A3A', '#FFD86B', 0.32, 0.13);
    // Top Deck (y=1.328): FOUR collectible edition bears (Panda, Galaxy Violet, Emerald, Chrome Silver!)
    buildBearbrick(-0.34, 1.328, 0.02, 0.78, '#F6F6F2', '#1C1E24', 0.08, 0.14);
    buildBearbrick(-0.11, 1.328, 0.02, 0.78, '#5838A8', '#F2A2FF', 0.65, 0.10);
    buildBearbrick(0.11, 1.328, 0.02, 0.78, '#28946E', '#F0F6E8', 0.42, 0.12);
    buildBearbrick(0.34, 1.328, 0.02, 0.78, '#D2DAE4', '#2C3442', 0.95, 0.08);

    // FRAMELESS ultra-clear gallery glass doors — NO obstructing gold border bars, ONLY slim twin brushed-brass handles!
    for (const sx of [-0.245, 0.245]) {
      const door = addBox(0.47, 1.50, 0.008, sx, 1.03, 0.198, glassMat);
      door.castShadow = false;
      door.renderOrder = 3;
      addBox(0.011, 0.24, 0.020, sx > 0 ? 0.040 : -0.040, 1.02, 0.214, goldMat);
    }
    setLampLit = (lit: boolean) => {
      ledMat.emissiveIntensity = lit ? 1.62 : 0.02;
      ledMat.color.set(lit ? '#FFFDF4' : '#969288');
    };
  } else if (kind === 'art-easel-stand') {
    // Classic A-frame walnut studio painting easel holding a rich coastal sunset canvas + wooden palette & brushes!
    const wMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture(color, maxAnisotropy)), roughness: 0.56 }));
    const goldMat = tMat(new THREE.MeshStandardMaterial({ color: '#D8AC4E', roughness: 0.28, metalness: 0.78 }));

    // Front splayed A-frame legs + adjustable canvas shelf tray + rear tripod brace
    for (const s of [-1, 1]) {
      const fLeg = addRoundedBox(0.030, 1.52, 0.028, s * 0.175, 0.74, 0.075, wMat, 0.005, 0.002);
      fLeg.rotation.z = s * 0.11;
      fLeg.rotation.x = -0.14;
      fLeg.castShadow = castShadows;
    }
    const rLeg = addRoundedBox(0.030, 1.48, 0.028, 0, 0.72, -0.22, wMat, 0.005, 0.002);
    rLeg.rotation.x = 0.26;
    addRoundedBox(0.56, 0.028, 0.095, 0, 0.64, 0.092, wMat, 0.005, 0.002);
    addBox(0.030, 1.04, 0.022, 0, 1.04, 0.030, wMat).rotation.x = -0.14;
    // Top clamp holder + brass wing-nuts
    addRoundedBox(0.14, 0.044, 0.042, 0, 1.44, -0.022, wMat, 0.006, 0.002);
    for (const sx of [-0.20, 0.20]) {
      const nut = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 8)), goldMat);
      nut.rotation.x = Math.PI / 2;
      nut.position.set(sx, 0.64, 0.142);
      group.add(nut);
    }

    // Stretched gallery canvas with rich sunset sailboat artwork!
    const canvasGrp = new THREE.Group();
    canvasGrp.position.set(0, 1.04, 0.042);
    canvasGrp.rotation.x = -0.14;
    const frame = addRoundedBox(0.52, 0.72, 0.028, 0, 0, 0, tMat(new THREE.MeshStandardMaterial({ color: '#F2EFE6', roughness: 0.72 })), 0.004, 0.002, canvasGrp);
    frame.castShadow = castShadows;
    const art = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(0.49, 0.69)),
      tMat(new THREE.MeshStandardMaterial({ map: tTex(createStudioPaintingTexture(maxAnisotropy)), roughness: 0.64 }))
    );
    art.position.z = 0.016;
    canvasGrp.add(art);
    group.add(canvasGrp);

    // Colorful wooden artist palette + jar with paintbrushes sitting on the ledge tray!
    const palShape = new THREE.Shape();
    palShape.ellipse(0, 0, 0.072, 0.050, 0, Math.PI * 2, false, 0);
    const pal = new THREE.Mesh(tGeo(new THREE.ExtrudeGeometry(palShape, { depth: 0.008, bevelEnabled: false })), tMat(new THREE.MeshStandardMaterial({ color: '#D8B07C', roughness: 0.52 })));
    pal.position.set(-0.18, 0.668, 0.11);
    pal.rotation.x = -Math.PI / 2 + 0.15;
    group.add(pal);
    const dabs = ['#E84E4E', '#F2C14E', '#4B96E8', '#58C478', '#FFFFFF'];
    dabs.forEach((dc, i) => {
      const dab = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.010, 8, 6)), tMat(new THREE.MeshStandardMaterial({ color: dc, roughness: 0.3 })));
      dab.scale.set(1.1, 0.45, 1.0);
      dab.position.set(-0.22 + i * 0.020, 0.678, 0.112 + (i % 2) * 0.018);
      group.add(dab);
    });
    const jar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.022, 0.058, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#DCE8EE', transparent: true, opacity: 0.72, roughness: 0.12 })));
    jar.position.set(0.20, 0.684, 0.105);
    group.add(jar);
    for (const [bx, bc] of [[0.192, '#C84E42'], [0.208, '#3E72A8']] as const) {
      const br = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0032, 0.0038, 0.11, 6)), tMat(new THREE.MeshStandardMaterial({ color: bc, roughness: 0.5 })));
      br.position.set(bx, 0.72, 0.105);
      br.rotation.z = (bx - 0.20) * 6;
      group.add(br);
    }
  } else if (kind === 'desk-globe') {
    // Classic brass-meridian illuminated desktop Earth globe on turned walnut pedestal!
    const brassMat2 = tMat(new THREE.MeshStandardMaterial({ color: '#E0B552', roughness: 0.22, metalness: 0.86 }));
    const walnutMat = tMat(new THREE.MeshStandardMaterial({ map: tTex(createWoodGrainTexture('#5E3B22', maxAnisotropy)), roughness: 0.46 }));
    // Turned stepped pedestal base
    const pedProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.072, 0.0),
      new THREE.Vector2(0.068, 0.014),
      new THREE.Vector2(0.048, 0.028),
      new THREE.Vector2(0.020, 0.048),
      new THREE.Vector2(0.016, 0.088),
      new THREE.Vector2(0.0, 0.088),
    ];
    group.add(new THREE.Mesh(tGeo(new THREE.LatheGeometry(pedProfile, 24)), walnutMat));
    const brassCollar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.016, 16)), brassMat2);
    brassCollar.position.y = 0.084;
    group.add(brassCollar);

    // Tilted brass meridian semi-arc + spinning glowing Earth sphere!
    const gCenterY = 0.205;
    const meridian = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.118, 0.0065, 8, 32, Math.PI * 1.18)), brassMat2);
    meridian.position.y = gCenterY;
    meridian.rotation.z = -Math.PI * 0.5 - 0.14;
    group.add(meridian);

    const axisGrp = new THREE.Group();
    axisGrp.position.y = gCenterY;
    axisGrp.rotation.z = -0.38; // Authentic 23.4° axial tilt!
    const earthMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createEarthGlobeTexture(color, maxAnisotropy)),
        emissive: '#FFE8B6',
        emissiveMap: tTex(createEarthGlobeTexture(color, maxAnisotropy)),
        emissiveIntensity: 0.42,
        roughness: 0.26,
        metalness: 0.04,
      })
    );
    const earth = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.104, 32, 24)), earthMat);
    earth.castShadow = castShadows;
    const pinTop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.028, 8)), brassMat2);
    pinTop.position.y = 0.108;
    const pinBot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.028, 8)), brassMat2);
    pinBot.position.y = -0.108;
    axisGrp.add(earth, pinTop, pinBot);
    group.add(axisGrp);

    setLampLit = (lit: boolean) => {
      earthMat.emissiveIntensity = lit ? 0.48 : 0.0;
    };
    tickInteractive = (elapsed: number) => {
      earth.rotation.y = elapsed * 0.22;
    };
  } else {
    const pack2Res = buildFurniturePack2Mesh({
      group,
      kind,
      color,
      maxAnisotropy,
      castShadows,
      tGeo,
      tMat,
      tTex,
      addBox,
      addRoundedBox,
      shadeHex,
      createWoodGrainTexture,
    });
    if (pack2Res.handled) {
      if (pack2Res.setLampLit) setLampLit = pack2Res.setLampLit;
      if (pack2Res.tickInteractive) tickInteractive = pack2Res.tickInteractive;
    }
  }

  // Paint bucket mesh (visible ONLY in Build Mode with prominent animated glow highlight)
  const catItem = getCatalogItem(kind);
  if (catItem.isPaintBucket) {
    const canMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#EDF2F7', roughness: 0.34, metalness: 0.42 })
    );
    const paintPoolMat = tMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.28,
        roughness: 0.18,
      })
    );
    const pail = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.112, 0.096, 0.192, 18)),
      canMat
    );
    pail.position.y = 0.096;
    pail.castShadow = castShadows;
    for (const ry of [0.055, 0.145]) {
      const rib = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(ry > 0.1 ? 0.108 : 0.101, 0.005, 6, 18)),
        metalMat
      );
      rib.rotation.x = Math.PI / 2;
      rib.position.y = ry;
      group.add(rib);
    }
    const labelBand = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.109, 0.104, 0.072, 18)),
      paintPoolMat
    );
    labelBand.position.y = 0.098;
    const topRim = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.111, 0.011, 8, 20)),
      metalMat
    );
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = 0.194;
    const paintPool = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.100, 0.100, 0.010, 18)),
      paintPoolMat
    );
    paintPool.position.y = 0.188;
    const drip = new THREE.Mesh(
      tGeo(new THREE.CapsuleGeometry(0.010, 0.032, 4, 6)),
      paintPoolMat
    );
    drip.position.set(0.02, 0.168, 0.110);
    const bail = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.118, 0.007, 6, 18, Math.PI)),
      metalMat
    );
    bail.position.set(0, 0.188, 0);
    bail.rotation.x = 0.45;
    // Wooden paintbrush resting diagonally across top rim
    const brushGrp = new THREE.Group();
    brushGrp.position.set(0.02, 0.208, 0);
    brushGrp.rotation.y = 0.55;
    addBox(0.10, 0.012, 0.022, -0.04, 0, 0, woodMat, brushGrp);
    addBox(0.022, 0.014, 0.026, 0.022, 0, 0, metalMat, brushGrp);
    addBox(0.042, 0.016, 0.028, 0.056, 0, 0, paintPoolMat, brushGrp);
    group.add(pail, labelBand, topRim, paintPool, drip, bail, brushGrp);

    // Prominent luminous highlight aura around paint bucket (Build Mode visibility beacon)
    const paintAuraMat = tMat(
      new THREE.MeshBasicMaterial({
        color: '#FFE96B',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      })
    );
    const paintDiscMat = tMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const auraRing = new THREE.Mesh(
      tGeo(new THREE.RingGeometry(0.155, 0.210, 28)),
      paintAuraMat
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.008;
    const auraDisc = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(0.155, 24)),
      paintDiscMat
    );
    auraDisc.rotation.x = -Math.PI / 2;
    auraDisc.position.y = 0.006;
    group.add(auraRing, auraDisc);

    setPaintHighlightPulse = (pulse: number) => {
      const s = 0.94 + pulse * 0.14;
      auraRing.scale.set(s, s, 1);
      paintAuraMat.opacity = 0.56 + pulse * 0.36;
      paintDiscMat.opacity = 0.20 + pulse * 0.22;
      paintPoolMat.emissiveIntensity = 0.24 + pulse * 0.34;
    };
  }

  // Selection ring with polygonOffset (vertical against wall for wall items, horizontal for floor items!)
  const isWallItem = catItem.placementType === 'wall';
  const selectRingMat = tMat(
    new THREE.MeshBasicMaterial({
      color: '#4CE05A',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const ringRadius = isWallItem
    ? Math.min(0.58, Math.max(catItem.width, catItem.height) * 0.48)
    : catItem.isPaintBucket
    ? 0.24
    : kind === 'cozy-rug'
    ? 0.76
    : kind === 'cozy-bed'
    ? 0.72
    : kind === 'cozy-bathtub'
    ? 0.88
    : kind === 'xmas-tree'
    ? 0.56
    : kind === 'xmas-sleigh-deco' || kind === 'xmas-gift-pile' || kind === 'plant-shelf-2tier'
    ? 0.48
    : kind === 'glass-shower'
    ? 0.66
    : kind === 'kitchen-counter' ||
      kind === 'vanity-mirror' ||
      kind === 'cozy-sofa' ||
      kind === 'wardrobe-closet' ||
      kind === 'fireplace-cozy' ||
      kind === 'upright-piano' ||
      kind === 'dresser-mirror' ||
      kind === 'wood-room-divider' ||
      kind === 'figure-display-cabinet' ||
      kind === 'bearbrick-display-cabinet' ||
      kind === 'folding-drying-rack' ||
      kind === 'rect-aquarium'
    ? 0.62
    : kind === 'wood-table' ||
      kind === 'wood-shelf' ||
      kind === 'tall-bookshelf' ||
      kind === 'computer-desk' ||
      kind === 'coffee-bar' ||
      kind === 'cup-collection-cabinet' ||
      kind === 'plate-collection-cabinet' ||
      kind === 'nested-marble-table' ||
      kind === 'led-wine-cabinet' ||
      kind === 'smart-shoe-cabinet' ||
      kind === 'a-frame-clothes-rack' ||
      kind === 'side-by-side-fridge' ||
      kind === 'cat-tree-tower' ||
      kind === 'tet-kumquat-tree'
    ? 0.55
    : kind === 'cozy-tv' ||
      kind === 'cozy-armchair' ||
      kind === 'desktop-pc' ||
      kind === 'tet-mai-tree' ||
      kind === 'tet-dao-tree' ||
      kind === 'tree-bookshelf' ||
      kind === 'gaming-chair' ||
      kind === 'gaming-chair-blue' ||
      kind === 'art-easel-stand' ||
      kind === 'arched-led-mirror'
    ? 0.48
    : kind === 'viet-altar-cabinet'
    ? 0.78
    : kind === 'fridge-floral' ||
      kind === 'stove-retro' ||
      kind === 'washing-machine' ||
      kind === 'bathroom-shelf-tower' ||
      kind === 'water-dispenser' ||
      kind === 'fan-tall' ||
      kind === 'coat-rack-stand' ||
      kind === 'floor-lamp-fabric' ||
      kind === 'robot-vacuum' ||
      kind === 'snake-plant-striped' ||
      kind === 'money-tree-fengshui' ||
      kind === 'tet-orchid-pot'
    ? 0.40
    : kind === 'potted-monstera' ||
      kind === 'guitar-stand' ||
      kind === 'fan-medium' ||
      kind === 'tet-five-fruit-tray' ||
      kind === 'tet-banh-chung-tray' ||
      kind === 'plush-body-pillow' ||
      kind === 'smart-sensor-trash-bin' ||
      kind === 'dish-drying-rack' ||
      kind === 'altar-betel-teaset' ||
      kind === 'altar-crane-tortoise-pair' ||
      kind === 'tet-jam-tray' ||
      kind === 'midautumn-revolving-lantern'
    ? 0.28
    : 0.22;
  const selectRing = new THREE.Mesh(
    tGeo(new THREE.RingGeometry(ringRadius * 0.85, ringRadius, 28)),
    selectRingMat
  );
  if (isWallItem) {
    selectRing.position.set(0, catItem.height * 0.5, 0.018);
  } else {
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.position.y = kind === 'cozy-rug' ? 0.028 : 0.010;
  }
  selectRing.visible = false;
  group.add(selectRing);

  const setSelected = (selected: boolean) => {
    selectRing.visible = selected;
  };

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return {
    group,
    setLampLit,
    setSelected,
    setPaintHighlightPulse,
    setTvOn,
    setWashingOn,
    setBathtubActive,
    setShowerActive,
    setBedOccupied,
    tickInteractive,
    dispose,
  };
}

/**
 * Iconic spinning bright green MySims Plumbob floating above the active Sim!
 */
export function createPlumbobMesh(): {
  mesh: THREE.Mesh;
  dispose: () => void;
} {
  const geo = new THREE.OctahedronGeometry(0.095, 0);
  geo.scale(0.68, 1.45, 0.68);
  const mat = new THREE.MeshStandardMaterial({
    color: '#34D93B',
    emissive: '#22C932',
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.08,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return {
    mesh,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
