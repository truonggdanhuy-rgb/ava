import * as THREE from 'three';
import { FurnitureKind } from '../types/mysimsHouse';

export interface FurniturePack2BuildCtx {
  group: THREE.Group;
  kind: FurnitureKind;
  color: string;
  maxAnisotropy: number;
  castShadows: boolean;
  tGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  tMat: <T extends THREE.Material>(m: T) => T;
  tTex: <T extends THREE.Texture>(t: T) => T;
  addBox: (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    parent?: THREE.Object3D
  ) => THREE.Mesh;
  addRoundedBox: (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    radius?: number,
    bevel?: number,
    parent?: THREE.Object3D
  ) => THREE.Mesh;
  shadeHex: (hex: string, factor: number) => string;
  createWoodGrainTexture: (baseHex: string, maxAnisotropy: number) => THREE.CanvasTexture;
}

export interface FurniturePack2Result {
  handled: boolean;
  setLampLit?: (lit: boolean) => void;
  tickInteractive?: (elapsed: number) => void;
}

const pack2TexCache = new Map<string, THREE.CanvasTexture>();

function cachedP2Tex(key: string, factory: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const existing = pack2TexCache.get(key);
  if (existing) return existing;
  const created = factory();
  pack2TexCache.set(key, created);
  return created;
}

function makeP2Tex(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  wrap: THREE.Wrapping = THREE.ClampToEdgeWrapping,
  rx = 1,
  ry = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 4);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(rx, ry);
  tex.needsUpdate = true;
  return tex;
}

function createBrushedMetalTex(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex(`p2:brushed:${baseHex}`, () => {
    const w = 128;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const a = 0.02 + Math.sin(y * 1.7) * 0.025 + ((y * 37) % 13) * 0.004;
      ctx.fillStyle = y % 2 === 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
      ctx.fillRect(0, y, w, 1);
    }
    return makeP2Tex(c, maxAnisotropy, THREE.RepeatWrapping, 1, 1);
  });
}

function createSisalRopeTex(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex('p2:sisal-rope', () => {
    const w = 128;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#C9A875';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      const g = ctx.createLinearGradient(0, y, 0, y + 8);
      g.addColorStop(0, '#9B7A4B');
      g.addColorStop(0.45, '#DFC493');
      g.addColorStop(0.82, '#C29F6A');
      g.addColorStop(1, '#8D6E41');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, w, 8);
      ctx.strokeStyle = 'rgba(90,65,32,0.32)';
      ctx.lineWidth = 1.2;
      for (let x = -8; x < w + 8; x += 10) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 7, y + 8);
        ctx.stroke();
      }
    }
    return makeP2Tex(c, maxAnisotropy, THREE.RepeatWrapping, 1, 2);
  });
}

function createSnakeLeafTex(
  edgeHex: string,
  baseGreenHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  return cachedP2Tex(`p2:snake-leaf:${edgeHex}:${baseGreenHex}`, () => {
    const w = 128;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    // Deep emerald center body
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#2B683F');
    bg.addColorStop(0.5, baseGreenHex);
    bg.addColorStop(1, '#193E25');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Transverse Sansevieria tiger banding
    for (let i = 0; i < 34; i++) {
      const y = i * 15 + ((i * 19) % 7);
      const bandH = 4 + ((i * 5) % 6);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 178, 118, 0.48)' : 'rgba(18, 48, 28, 0.42)';
      ctx.beginPath();
      ctx.moveTo(0, y + ((i * 3) % 5));
      for (let x = 0; x <= w; x += 16) {
        const wave = Math.sin(x * 0.1 + i * 1.4) * 4.5 + Math.cos(x * 0.04 + i) * 2.5;
        ctx.lineTo(x, y + wave);
      }
      for (let x = w; x >= 0; x -= 16) {
        const wave = Math.sin(x * 0.11 + i * 1.4) * 4.5 + Math.cos(x * 0.045 + i) * 2.2;
        ctx.lineTo(x, y + bandH + wave);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Subtle longitudinal fiber lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 14; x < w - 14; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Signature variegated golden-yellow margins (left & right)
    const leftGrad = ctx.createLinearGradient(0, 0, 22, 0);
    leftGrad.addColorStop(0, edgeHex);
    leftGrad.addColorStop(0.55, edgeHex);
    leftGrad.addColorStop(0.75, 'rgba(220,210,96,0.6)');
    leftGrad.addColorStop(1, 'rgba(220,210,96,0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, 22, h);

    const rightGrad = ctx.createLinearGradient(w - 22, 0, w, 0);
    rightGrad.addColorStop(0, 'rgba(220,210,96,0)');
    rightGrad.addColorStop(0.25, 'rgba(220,210,96,0.6)');
    rightGrad.addColorStop(0.45, edgeHex);
    rightGrad.addColorStop(1, edgeHex);
    ctx.fillStyle = rightGrad;
    ctx.fillRect(w - 22, 0, 22, h);

    return makeP2Tex(c, maxAnisotropy, THREE.ClampToEdgeWrapping);
  });
}

function createStripedPotTex(baseHex: string, stripeHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex(`p2:striped-pot:${baseHex}:${stripeHex}`, () => {
    const w = 256;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical ceramic fluting shadows + alternating clean stripes
    const numStripes = 16;
    const sw = w / numStripes;
    for (let i = 0; i < numStripes; i++) {
      const x = i * sw;
      const g = ctx.createLinearGradient(x, 0, x + sw, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.06)');
      g.addColorStop(0.25, 'rgba(255,255,255,0.22)');
      g.addColorStop(0.5, i % 2 === 0 ? stripeHex : baseHex);
      g.addColorStop(0.75, 'rgba(255,255,255,0.08)');
      g.addColorStop(1, 'rgba(0,0,0,0.08)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, sw, h);
    }

    // Crisp rim glaze accent near bottom/top
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillStyle = 'rgba(218,178,96,0.25)';
    ctx.fillRect(0, h - 18, w, 5);
    return makeP2Tex(c, maxAnisotropy, THREE.RepeatWrapping, 2, 1);
  });
}

function createMoneyLeafTex(hex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex(`p2:money-leaf:${hex}`, () => {
    const w = 128;
    const h = 192;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(w * 0.42, h * 0.36, 10, w * 0.5, h * 0.5, h * 0.62);
    g.addColorStop(0, '#4FA958');
    g.addColorStop(0.45, hex);
    g.addColorStop(1, '#113A20');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Central glossy midrib + delicate feather veins
    ctx.strokeStyle = 'rgba(182, 232, 150, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h);
    ctx.lineTo(w * 0.5, h * 0.08);
    ctx.stroke();

    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(182, 232, 150, 0.24)';
    for (let y = 36; y < h - 18; y += 22) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5, y);
      ctx.quadraticCurveTo(w * 0.28, y - 10, w * 0.08, y - 22);
      ctx.moveTo(w * 0.5, y);
      ctx.quadraticCurveTo(w * 0.72, y - 10, w * 0.92, y - 22);
      ctx.stroke();
    }
    return makeP2Tex(c, maxAnisotropy);
  });
}

function createBatTrangPorcelainTex(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex('p2:battrang-porcelain', () => {
    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#F2F5FA';
    ctx.fillRect(0, 0, w, h);

    // Cobalt border bands
    ctx.fillStyle = '#1E4E9C';
    ctx.fillRect(0, 8, w, 6);
    ctx.fillRect(0, 18, w, 2.5);
    ctx.fillRect(0, h - 14, w, 6);
    ctx.fillRect(0, h - 22, w, 2.5);

    // Traditional cobalt lotus & scrolling vines
    ctx.strokeStyle = '#2359AD';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const cx = i * 64 + 32;
      ctx.beginPath();
      ctx.moveTo(cx - 32, 64);
      ctx.bezierCurveTo(cx - 16, 40, cx + 16, 88, cx + 32, 64);
      ctx.stroke();

      // Cobalt lotus blossom
      ctx.fillStyle = '#2C64B8';
      for (let p = -2; p <= 2; p++) {
        ctx.save();
        ctx.translate(cx, 66);
        ctx.rotate(p * 0.36);
        ctx.beginPath();
        ctx.ellipse(0, -14, 6, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#DCE8FA';
      ctx.beginPath();
      ctx.arc(cx, 64, 5, 0, Math.PI * 2);
      ctx.fill();

      // Dot accents
      ctx.fillStyle = '#1E4E9C';
      ctx.beginPath();
      ctx.arc(cx - 26, 44, 2.8, 0, Math.PI * 2);
      ctx.arc(cx + 26, 84, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    return makeP2Tex(c, maxAnisotropy, THREE.RepeatWrapping, 1, 1);
  });
}

function createTetJamLidTex(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex(`p2:tet-jam-lid:${baseHex}`, () => {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    const cx = s / 2;
    const cy = s / 2;

    const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 128);
    grad.addColorStop(0, '#C82222');
    grad.addColorStop(0.7, baseHex);
    grad.addColorStop(1, '#5F0A0E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Concentric gilded rings & floral corner motifs
    ctx.strokeStyle = '#F2C95A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 94, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 80, 0, Math.PI * 2);
    ctx.stroke();

    // 8 golden apricot blossom petals around the ring
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const fx = cx + Math.cos(a) * 62;
      const fy = cy + Math.sin(a) * 62;
      ctx.fillStyle = '#F7D872';
      for (let p = 0; p < 5; p++) {
        const pa = (p * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(pa) * 7, fy + Math.sin(pa) * 7, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#B81B1D';
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center gold medallion
    ctx.fillStyle = '#F4C955';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8C1515';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 29, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#8C1515';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Xuân', cx, cy + 1);
    return makeP2Tex(c, maxAnisotropy);
  });
}

function createHoiAnSilkTex(hex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex(`p2:hoian-silk:${hex}`, () => {
    const w = 256;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, hex);
    g.addColorStop(0.5, hex);
    g.addColorStop(1, '#3B1D14');
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, w, h);

    // Warm translucent center glow gradient
    const rg = ctx.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, 140);
    rg.addColorStop(0, 'rgba(255,244,195,0.45)');
    rg.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);

    // Gold woven silk brocade medallions
    ctx.strokeStyle = 'rgba(248, 212, 110, 0.55)';
    ctx.lineWidth = 2.2;
    for (let x = 32; x < w; x += 64) {
      for (let y = 52; y < h; y += 76) {
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 224, 128, 0.40)';
        for (let p = 0; p < 5; p++) {
          const a = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Subtle vertical bamboo ribbing shadows
    ctx.strokeStyle = 'rgba(30,10,5,0.34)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= w; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    return makeP2Tex(c, maxAnisotropy, THREE.RepeatWrapping, 1, 1);
  });
}

function createMidAutumnSilhouetteTex(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex('p2:midautumn-silhouette', () => {
    const w = 512;
    const h = 160;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#2A120A';

    // Repeating Mid-Autumn folklore cutouts: Rabbit, Carp, Horse, Star, Moon-lady silhouette
    const drawRabbit = (ox: number) => {
      ctx.beginPath();
      ctx.ellipse(ox, 108, 22, 16, -0.1, 0, Math.PI * 2);
      ctx.ellipse(ox + 18, 86, 12, 10, 0.2, 0, Math.PI * 2);
      ctx.ellipse(ox + 14, 62, 5, 19, -0.25, 0, Math.PI * 2);
      ctx.ellipse(ox + 22, 62, 5, 19, 0.1, 0, Math.PI * 2);
      ctx.arc(ox - 24, 104, 7, 0, Math.PI * 2);
      ctx.fill();
    };
    const drawCarp = (ox: number) => {
      ctx.beginPath();
      ctx.ellipse(ox, 88, 30, 14, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ox - 26, 86);
      ctx.lineTo(ox - 48, 66);
      ctx.lineTo(ox - 40, 88);
      ctx.lineTo(ox - 50, 108);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ox - 6, 76);
      ctx.quadraticCurveTo(ox + 8, 56, ox + 16, 76);
      ctx.closePath();
      ctx.fill();
    };
    const drawBanyan = (ox: number) => {
      ctx.fillRect(ox - 6, 76, 12, 64);
      ctx.beginPath();
      ctx.arc(ox, 68, 26, 0, Math.PI * 2);
      ctx.arc(ox - 20, 74, 18, 0, Math.PI * 2);
      ctx.arc(ox + 20, 74, 18, 0, Math.PI * 2);
      ctx.fill();
    };
    const drawHorse = (ox: number) => {
      ctx.fillRect(ox - 20, 96, 7, 38);
      ctx.fillRect(ox + 14, 96, 7, 38);
      ctx.beginPath();
      ctx.ellipse(ox, 88, 24, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(ox + 24, 68, 10, 16, 0.4, 0, Math.PI * 2);
      ctx.ellipse(ox + 34, 60, 10, 6, 0.1, 0, Math.PI * 2);
      ctx.fill();
    };

    drawRabbit(68);
    drawBanyan(170);
    drawCarp(286);
    drawHorse(416);

    // Decorative top & bottom scalloped shadow fringe
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 14, w, 14);
    for (let x = 0; x < w; x += 24) {
      ctx.beginPath();
      ctx.arc(x + 12, 10, 8, 0, Math.PI);
      ctx.fill();
    }
    return makeP2Tex(c, maxAnisotropy, THREE.RepeatWrapping, 1, 1);
  });
}

function createDongHoPaintingTex(variantHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex(`p2:dongho:${variantHex}`, () => {
    const w = 512;
    const h = 340;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    // Authentic giấy Dó parchment texture
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (variantHex === '#2A4B7C') {
      bg.addColorStop(0, '#E9E2CF');
      bg.addColorStop(1, '#D2C4A1');
    } else if (variantHex === '#2C6A50') {
      bg.addColorStop(0, '#F4ECD6');
      bg.addColorStop(1, '#DFC99B');
    } else {
      bg.addColorStop(0, '#F5E8C8');
      bg.addColorStop(1, '#E4C58D');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle paper grain flecks
    for (let i = 0; i < 420; i++) {
      const px = (i * 97) % w;
      const py = (i * 53) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130,90,45,0.08)' : 'rgba(255,250,235,0.16)';
      ctx.fillRect(px, py, 2 + (i % 3), 1);
    }

    // Inner double folk border
    const borderCol = variantHex === '#2A4B7C' ? '#1E3A63' : '#9C261E';
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.lineWidth = 2;
    ctx.strokeRect(23, 23, w - 46, h - 46);

    // Rising golden sun halo (Vũ Môn Dragon Gate mood)
    const sunGrad = ctx.createRadialGradient(358, 92, 8, 358, 92, 68);
    sunGrad.addColorStop(0, '#FFF1A8');
    sunGrad.addColorStop(0.65, '#E4492E');
    sunGrad.addColorStop(1, 'rgba(228,73,46,0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(358, 92, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D93B26';
    ctx.beginPath();
    ctx.arc(358, 92, 34, 0, Math.PI * 2);
    ctx.fill();

    // Stylized folk swirling clouds (Đông Hồ motif)
    ctx.strokeStyle = '#7D542E';
    ctx.fillStyle = '#FCF3DC';
    ctx.lineWidth = 2.5;
    const drawCloud = (cx: number, cy: number, sc: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.beginPath();
      ctx.arc(-18, 4, 14, Math.PI * 0.5, Math.PI * 1.6);
      ctx.arc(0, -6, 18, Math.PI, Math.PI * 2);
      ctx.arc(20, 4, 13, Math.PI * 1.4, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawCloud(112, 88, 1.05);
    drawCloud(250, 62, 0.85);
    drawCloud(416, 144, 0.9);

    // Rolling stylized waves along bottom
    const waveColors =
      variantHex === '#2A4B7C'
        ? ['#224D7F', '#396FA6', '#83B2D9']
        : ['#256076', '#3A8296', '#86C1C9'];
    waveColors.forEach((wc, idx) => {
      ctx.fillStyle = wc;
      ctx.beginPath();
      ctx.moveTo(23, h - 23);
      for (let x = 23; x <= w - 23; x += 18) {
        const y = h - 78 + idx * 18 + Math.sin(x * 0.045 + idx * 1.2) * 11;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w - 23, h - 23);
      ctx.closePath();
      ctx.fill();
    });

    // Stylized pink lotus flower & green pads on bottom left
    ctx.fillStyle = '#2F6F42';
    ctx.beginPath();
    ctx.ellipse(98, 258, 36, 13, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DF5F7A';
    for (let p = -2; p <= 2; p++) {
      ctx.save();
      ctx.translate(114, 240);
      ctx.rotate(p * 0.34);
      ctx.beginPath();
      ctx.ellipse(0, -14, 8, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#F7C948';
    ctx.beginPath();
    ctx.arc(114, 236, 6, 0, Math.PI * 2);
    ctx.fill();

    // Hero Leaping Golden-Vermilion Carp ("Cá Chép Hóa Rồng")
    ctx.save();
    ctx.translate(258, 186);
    ctx.rotate(-0.46);
    const fishGrad = ctx.createLinearGradient(-80, -30, 80, 30);
    if (variantHex === '#2C6A50') {
      fishGrad.addColorStop(0, '#F5CE52');
      fishGrad.addColorStop(0.55, '#E36B2C');
      fishGrad.addColorStop(1, '#A6241F');
    } else if (variantHex === '#2A4B7C') {
      fishGrad.addColorStop(0, '#F7E092');
      fishGrad.addColorStop(0.5, '#DC8E32');
      fishGrad.addColorStop(1, '#B33528');
    } else {
      fishGrad.addColorStop(0, '#FBE26F');
      fishGrad.addColorStop(0.45, '#E84F2A');
      fishGrad.addColorStop(1, '#9E1A16');
    }

    // Flowing tail fin
    ctx.fillStyle = '#D94326';
    ctx.strokeStyle = '#331A10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-64, 4);
    ctx.quadraticCurveTo(-112, -46, -138, -22);
    ctx.quadraticCurveTo(-98, 6, -132, 42);
    ctx.quadraticCurveTo(-96, 36, -64, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dorsal fin
    ctx.fillStyle = '#F4B93B';
    ctx.beginPath();
    ctx.moveTo(-26, -24);
    ctx.quadraticCurveTo(10, -58, 42, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Carp body curve
    ctx.fillStyle = fishGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 74, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gold scales pattern
    ctx.strokeStyle = 'rgba(255,232,140,0.75)';
    ctx.lineWidth = 1.8;
    for (let sx = -42; sx <= 22; sx += 16) {
      for (let sy = -14; sy <= 14; sy += 14) {
        ctx.beginPath();
        ctx.arc(sx, sy + (sx % 32 === 0 ? 4 : -2), 8, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
      }
    }

    // Eye & whiskers
    ctx.fillStyle = '#FFF9E8';
    ctx.beginPath();
    ctx.arc(48, -6, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E1410';
    ctx.beginPath();
    ctx.arc(50, -6, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#331A10';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(64, 12);
    ctx.quadraticCurveTo(92, 26, 108, 12);
    ctx.moveTo(62, 16);
    ctx.quadraticCurveTo(84, 38, 96, 30);
    ctx.stroke();
    ctx.restore();

    // Traditional Vietnamese folk calligraphy + red artist seal stamp
    ctx.fillStyle = '#2B1B14';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('Lý Ngư', 44, 60);
    ctx.fillText('Vọng Nguyệt', 44, 86);
    ctx.fillStyle = '#B82320';
    ctx.fillRect(422, 250, 44, 44);
    ctx.strokeStyle = '#F7E7C4';
    ctx.lineWidth = 2;
    ctx.strokeRect(426, 254, 36, 36);
    ctx.fillStyle = '#F7E7C4';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ĐÔNG', 444, 269);
    ctx.fillText('HỒ', 444, 285);

    return makeP2Tex(c, maxAnisotropy);
  });
}

function createAquariumBgTex(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex('p2:aqua-bg', () => {
    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#4AB6D6');
    g.addColorStop(0.5, '#1D6B8B');
    g.addColorStop(1, '#0F3647');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    return makeP2Tex(c, maxAnisotropy);
  });
}

function createKnifeBoardWoodTex(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex('p2:butcher-block', () => {
    const w = 256;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const colors = ['#C89862', '#B27C47', '#D3A66F', '#9F6B3A', '#BE8B55'];
    const stripW = 32;
    for (let i = 0; i < w / stripW; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(i * stripW, 0, stripW, h);
      ctx.strokeStyle = 'rgba(70,40,18,0.18)';
      ctx.lineWidth = 2;
      for (let g = 4; g < stripW; g += 8) {
        ctx.beginPath();
        ctx.moveTo(i * stripW + g, 0);
        ctx.bezierCurveTo(i * stripW + g - 3, h * 0.35, i * stripW + g + 3, h * 0.65, i * stripW + g, h);
        ctx.stroke();
      }
    }
    return makeP2Tex(c, maxAnisotropy, THREE.RepeatWrapping, 1, 1);
  });
}

/** Build a tapered organic sword blade geometry for Sansevieria (snake plant) */
function createSnakeBladeGeo(
  height: number,
  width: number,
  twistRad: number,
  bendZ: number
): THREE.BufferGeometry {
  const segY = 14;
  const segX = 4;
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  // Shift bottom to y = 0
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, y / height));
    // Taper to crisp spear tip near top, slightly narrower at soil base
    const widthProfile =
      t < 0.14
        ? 0.62 + (t / 0.14) * 0.38
        : t < 0.72
        ? 1.0 - (t - 0.14) * 0.16
        : Math.max(0.02, (1 - t) / 0.28 * 0.9);
    const nx = x * widthProfile;
    // Slight cup/channel curvature across width for realistic stiffness
    const normX = width > 0 ? x / (width * 0.5) : 0;
    const cupZ = (normX * normX) * 0.011 * (1 - t * 0.5);
    // Gentle outward arch + organic longitudinal twist
    const archZ = bendZ * t * t;
    const waveZ = Math.sin(t * Math.PI * 2.1) * 0.009 * t;
    const ang = twistRad * Math.pow(t, 1.15);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const rx = nx * ca - (cupZ + waveZ) * sa;
    const rz = nx * sa + (cupZ + waveZ) * ca + archZ;
    pos.setXYZ(i, rx, y, rz);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build a plump glossy oval Zamioculcas (Kim Tiền) leaflet */
function createMoneyLeafletGeo(len = 0.09, wid = 0.052): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(wid * 0.85, len * 0.18, wid * 0.82, len * 0.72, 0, len);
  shape.bezierCurveTo(-wid * 0.82, len * 0.72, -wid * 0.85, len * 0.18, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0055,
    bevelEnabled: true,
    bevelThickness: 0.0022,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Normalize UVs across leaf shape so texture vein aligns down the center!
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    // Gentle convex arch along the leaflet
    const ny = py / len;
    const arch = Math.sin(ny * Math.PI) * 0.008 - Math.abs(px / wid) * 0.004;
    pos.setZ(i, pz + arch);
    uv.setXY(i, px / (wid * 1.45) + 0.5, ny);
  }
  geo.rotateX(-Math.PI * 0.5); // Point outward along -Z
  geo.computeVertexNormals();
  return geo;
}

/** Build a delicate Phalaenopsis butterfly orchid blossom group */
function buildOrchidBlossom(
  petalMat: THREE.Material,
  lipMat: THREE.Material,
  throatMat: THREE.Material,
  tGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  scale = 1
): THREE.Group {
  const f = new THREE.Group();
  const wingGeo = tGeo(new THREE.SphereGeometry(0.036 * scale, 10, 8));
  wingGeo.scale(1.18, 0.92, 0.18);
  const petalGeo = tGeo(new THREE.SphereGeometry(0.028 * scale, 10, 8));
  petalGeo.scale(0.86, 1.15, 0.18);

  // Two large rounded side butterfly wings
  const leftWing = new THREE.Mesh(wingGeo, petalMat);
  leftWing.position.set(-0.032 * scale, 0.004 * scale, 0);
  leftWing.rotation.set(0.08, -0.18, 0.2);
  const rightWing = new THREE.Mesh(wingGeo, petalMat);
  rightWing.position.set(0.032 * scale, 0.004 * scale, 0);
  rightWing.rotation.set(0.08, 0.18, -0.2);

  // Dorsal top sepal + two lower lateral sepals
  const topSepal = new THREE.Mesh(petalGeo, petalMat);
  topSepal.position.set(0, 0.034 * scale, -0.006 * scale);
  topSepal.rotation.x = -0.16;
  const botLeft = new THREE.Mesh(petalGeo, petalMat);
  botLeft.position.set(-0.022 * scale, -0.028 * scale, -0.008 * scale);
  botLeft.rotation.z = 0.58;
  const botRight = new THREE.Mesh(petalGeo, petalMat);
  botRight.position.set(0.022 * scale, -0.028 * scale, -0.008 * scale);
  botRight.rotation.z = -0.58;

  // Contrasting labellum (lip) & golden throat dot
  const lip = new THREE.Mesh(
    tGeo(new THREE.SphereGeometry(0.015 * scale, 8, 6)),
    lipMat
  );
  lip.scale.set(0.9, 1.25, 0.72);
  lip.position.set(0, -0.008 * scale, 0.012 * scale);
  const throat = new THREE.Mesh(
    tGeo(new THREE.SphereGeometry(0.009 * scale, 8, 6)),
    throatMat
  );
  throat.position.set(0, 0.001 * scale, 0.016 * scale);

  f.add(leftWing, rightWing, topSepal, botLeft, botRight, lip, throat);
  return f;
}

function createCitrusLeafTex(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex(`p2:citrus-leaf:${baseHex}`, () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#3C8C42');
    g.addColorStop(0.5, baseHex);
    g.addColorStop(1, '#1A4E22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(182,232,140,0.48)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 126);
    ctx.lineTo(64, 6);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(170,225,130,0.28)';
    for (let i = 1; i <= 5; i++) {
      const y = 112 - i * 18;
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.quadraticCurveTo(42, y - 8, 18, y - 20);
      ctx.moveTo(64, y);
      ctx.quadraticCurveTo(86, y - 8, 110, y - 20);
      ctx.stroke();
    }
    return makeP2Tex(c, maxAnisotropy);
  });
}

function createAquascapeBgTex(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex('p2:aquascape-bg-v2', () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    // Deep serene Nature Aquarium underwater gradient
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#B9EEFA');
    g.addColorStop(0.24, '#79CDE2');
    g.addColorStop(0.58, '#3B8FA9');
    g.addColorStop(1, '#1E4C5C');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle sunlit surface glow near top center
    const rg = ctx.createRadialGradient(256, 12, 16, 256, 56, 230);
    rg.addColorStop(0, 'rgba(235,253,255,0.68)');
    rg.addColorStop(0.45, 'rgba(145,228,244,0.28)');
    rg.addColorStop(1, 'rgba(30,90,110,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 512, 256);

    // Soft diagonal underwater caustic light rays
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const rx = 50 + i * 82;
      const rw = 26 + (i % 3) * 14;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx + 28, 220);
      rayGrad.addColorStop(0, 'rgba(230,252,255,0.18)');
      rayGrad.addColorStop(0.7, 'rgba(170,235,248,0.06)');
      rayGrad.addColorStop(1, 'rgba(170,235,248,0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx - rw * 0.4, 0);
      ctx.lineTo(rx + rw * 0.6, 0);
      ctx.lineTo(rx + rw * 1.45, 256);
      ctx.lineTo(rx - rw * 0.25, 256);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Very soft distant underwater valley mist silhouettes for depth
    ctx.fillStyle = 'rgba(22,74,82,0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(0, 152);
    ctx.quadraticCurveTo(95, 130, 185, 178);
    ctx.quadraticCurveTo(255, 204, 330, 172);
    ctx.quadraticCurveTo(425, 128, 512, 158);
    ctx.lineTo(512, 256);
    ctx.closePath();
    ctx.fill();

    // Soft distant blurred flora tufts behind foreground plants
    ctx.fillStyle = 'rgba(30,96,78,0.20)';
    for (let i = 0; i < 18; i++) {
      const bx = i < 9 ? 10 + i * 19 : 330 + (i - 9) * 20;
      const bh = 68 + ((i * 31) % 62);
      ctx.beginPath();
      ctx.ellipse(bx, 256 - bh * 0.45, 14, bh * 0.6, ((i % 3) - 1) * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    return makeP2Tex(c, maxAnisotropy);
  });
}

/** Smooth indexed curved leaf geometry (zero faceted triangle glare!) */
function createSmoothLeafGeo(
  len = 0.068,
  wid = 0.036,
  arch = 0.009,
  vFold = 0.0045
): THREE.BufferGeometry {
  const segX = 4;
  const segY = 6;
  const geo = new THREE.PlaneGeometry(wid, len, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / (wid * 0.5); // -1..1
    const v = Math.max(0, Math.min(1, (pos.getY(i) + len * 0.5) / len)); // 0 (base) .. 1 (tip)
    // Natural pointed citrus/botanical teardrop contour
    const profile = Math.sin(Math.pow(v, 0.72) * Math.PI);
    const x = ux * (wid * 0.5) * (0.12 + profile * 0.96);
    const y = v * len;
    // Gentle midrib V-cup + graceful natural arch along length (zero sharp seams)
    const z = Math.sin(v * Math.PI) * arch - Math.abs(ux) * vFold * profile;
    pos.setXYZ(i, x, y, z);
    uv.setXY(i, ux * 0.5 + 0.5, v);
  }
  geo.rotateX(-Math.PI * 0.5); // Base at origin, pointing outward along -Z
  geo.computeVertexNormals();
  return geo;
}

/** Smooth gently arching ribbon-shaped aquatic grass/Vallisneria blade */
function createAquaticBladeGeo(len = 0.24, wid = 0.015, curveAmt = 0.045): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(wid, len, 1, 7);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const v = Math.max(0, Math.min(1, (pos.getY(i) + len * 0.5) / len)); // 0..1
    const taper = 1 - Math.pow(v, 1.45) * 0.88;
    const x = pos.getX(i) * taper;
    const y = v * len;
    const z = Math.pow(v, 1.85) * curveAmt;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Organic tapering curved driftwood branch along a CatmullRomCurve3 */
function createTaperedBranchGeo(
  curve: THREE.CatmullRomCurve3,
  segments = 16,
  rStart = 0.018,
  rEnd = 0.003,
  radialSegments = 8
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, false);
  const verts: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const vTmp = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const r = rStart + (rEnd - rStart) * Math.pow(t, 0.82);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegments; j++) {
      const a = (j / radialSegments) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 3 + t * 10) * 0.08;
      vTmp
        .copy(pt)
        .addScaledVector(N, Math.cos(a) * r * wobble)
        .addScaledVector(B, Math.sin(a) * r * wobble);
      verts.push(vTmp.x, vTmp.y, vTmp.z);
      uvs.push(j / radialSegments, t * 2);
    }
  }
  const stride = radialSegments + 1;
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createTowelStripeTex(mainHex: string, stripeHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex(`p2:towel:${mainHex}:${stripeHex}`, () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = mainHex;
    ctx.fillRect(0, 0, 128, 128);
    // Subtle terry weave dots
    ctx.fillStyle = 'rgba(0,0,0,0.035)';
    for (let y = 0; y < 128; y += 4) {
      for (let x = (y % 8 === 0 ? 0 : 2); x < 128; x += 4) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
    ctx.fillStyle = stripeHex;
    ctx.fillRect(0, 16, 128, 10);
    ctx.fillRect(0, 32, 128, 4);
    ctx.fillRect(0, 92, 128, 4);
    ctx.fillRect(0, 102, 128, 10);
    return makeP2Tex(c, maxAnisotropy);
  });
}

function createCorkBoardTex(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex('p2:cork-board', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#C4915C';
    ctx.fillRect(0, 0, 256, 256);
    const colors = ['#A97442', '#D4A572', '#956235', '#DFB684', '#B6814D'];
    for (let i = 0; i < 2400; i++) {
      const x = (i * 73 + (i % 17) * 19) % 256;
      const y = (i * 137 + (i % 23) * 11) % 256;
      const s = 1 + (i % 4);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.45 + (i % 5) * 0.08;
      ctx.fillRect(x, y, s, s * 0.8);
    }
    ctx.globalAlpha = 1;
    return makeP2Tex(c, maxAnisotropy, THREE.RepeatWrapping, 2, 1.5);
  });
}

function createPolaroidPhotoTex(idx: number, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex(`p2:polaroid:${idx}`, () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const mode = idx % 8;
    if (mode === 0) {
      // Sunset beach
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#FF9E7D');
      g.addColorStop(0.55, '#FFD39B');
      g.addColorStop(0.62, '#4A89A8');
      g.addColorStop(1, '#2D607B');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#FFF4C8';
      ctx.beginPath();
      ctx.arc(64, 62, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,180,0.6)';
      ctx.fillRect(42, 76, 44, 5);
      ctx.fillRect(50, 86, 28, 4);
    } else if (mode === 1) {
      // Cafe latte & croissant
      ctx.fillStyle = '#EFE3D0';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#C9A178';
      ctx.fillRect(0, 74, 128, 54);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(54, 72, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8F5A38';
      ctx.beginPath();
      ctx.arc(54, 72, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F7EFE4';
      ctx.beginPath();
      ctx.arc(54, 72, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D99142';
      ctx.beginPath();
      ctx.ellipse(94, 86, 18, 11, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 2) {
      // Pastel cherry blossom alley
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#9AD0EC');
      g.addColorStop(1, '#F6E8EE');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#5D4037';
      ctx.fillRect(14, 24, 12, 104);
      ctx.fillRect(102, 18, 10, 110);
      for (const [bx, by, r, col] of [
        [24, 34, 26, '#F7B7C9'],
        [48, 22, 22, '#FAD2DE'],
        [96, 30, 28, '#F4A6BC'],
        [78, 42, 18, '#FCE4EC'],
      ] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#D6C6B8';
      ctx.fillRect(0, 96, 128, 32);
    } else if (mode === 3) {
      // Cute cozy cat silhouette
      ctx.fillStyle = '#DDE5DD';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#FFF9EE';
      ctx.beginPath();
      ctx.arc(64, 72, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4A3C35';
      ctx.beginPath();
      ctx.arc(64, 70, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(46, 56); ctx.lineTo(44, 36); ctx.lineTo(58, 52); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(82, 56); ctx.lineTo(84, 36); ctx.lineTo(70, 52); ctx.fill();
      ctx.fillStyle = '#FFD27A';
      ctx.beginPath();
      ctx.arc(56, 68, 3, 0, Math.PI * 2);
      ctx.arc(72, 68, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 4) {
      // Mountain lake morning
      const g = ctx.createLinearGradient(0, 0, 0, 82);
      g.addColorStop(0, '#6B9CC4');
      g.addColorStop(1, '#DCEBF2');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#5B7C82';
      ctx.beginPath();
      ctx.moveTo(0, 84); ctx.lineTo(40, 34); ctx.lineTo(78, 84); ctx.fill();
      ctx.fillStyle = '#73989E';
      ctx.beginPath();
      ctx.moveTo(46, 84); ctx.lineTo(90, 42); ctx.lineTo(128, 84); ctx.fill();
      ctx.fillStyle = '#4E7D94';
      ctx.fillRect(0, 84, 128, 44);
    } else if (mode === 5) {
      // Vintage film street
      ctx.fillStyle = '#363230';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#C99E76';
      ctx.fillRect(0, 0, 34, 128);
      ctx.fillStyle = '#A88062';
      ctx.fillRect(92, 0, 36, 128);
      ctx.fillStyle = '#76706C';
      ctx.beginPath();
      ctx.moveTo(34, 128); ctx.lineTo(58, 56); ctx.lineTo(70, 56); ctx.lineTo(92, 128); ctx.fill();
      ctx.fillStyle = '#FFDE92';
      ctx.beginPath();
      ctx.arc(64, 42, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 6) {
      // Monochromatic hand-holding / minimalist editorial art
      ctx.fillStyle = '#EAEAEA';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#323232';
      ctx.beginPath();
      ctx.arc(64, 58, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#BDBDBD';
      ctx.beginPath();
      ctx.arc(72, 68, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EAEAEA';
      ctx.fillRect(0, 86, 128, 42);
      ctx.fillStyle = '#3A3A3A';
      ctx.fillRect(28, 98, 72, 4);
    } else {
      // Warm night fairy room / lanterns
      ctx.fillStyle = '#2B2336';
      ctx.fillRect(0, 0, 128, 128);
      for (const [lx, ly, col] of [
        [28, 38, '#FFB84D'],
        [64, 28, '#FF7D5A'],
        [98, 42, '#FFE07D'],
        [46, 68, '#FF9E64'],
        [82, 74, '#FF6F8A'],
      ] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(lx, ly, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#533E68';
      ctx.fillRect(0, 96, 128, 32);
    }
    return makeP2Tex(c, maxAnisotropy);
  });
}

function createImprovedMidAutumnDrumTex(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedP2Tex('p2:midautumn-drum-v2', () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 0, 192);
    bg.addColorStop(0, '#FFF2C0');
    bg.addColorStop(0.5, '#FFD36B');
    bg.addColorStop(1, '#FFAE3B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 192);

    // Bold crimson decorative borders top & bottom
    ctx.fillStyle = '#A81C1C';
    ctx.fillRect(0, 0, 512, 14);
    ctx.fillRect(0, 178, 512, 14);

    // High-contrast crisp shadow-puppet motifs
    ctx.fillStyle = '#3B1510';
    // 1. Banyan tree & Jade rabbit (x~60)
    ctx.fillRect(58, 92, 14, 72);
    ctx.beginPath();
    ctx.arc(65, 76, 34, 0, Math.PI * 2);
    ctx.arc(40, 86, 20, 0, Math.PI * 2);
    ctx.arc(90, 88, 22, 0, Math.PI * 2);
    ctx.fill();
    // Rabbit beside tree
    ctx.beginPath();
    ctx.ellipse(116, 148, 16, 12, -0.2, 0, Math.PI * 2);
    ctx.arc(128, 132, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(123, 108, 4, 20);
    ctx.fillRect(130, 110, 4, 18);

    // 2. Chú Cuội sitting holding flute (x~205)
    ctx.beginPath();
    ctx.arc(204, 88, 16, 0, Math.PI * 2); // head
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(180, 164); ctx.lineTo(188, 106); ctx.lineTo(220, 106); ctx.lineTo(228, 164); ctx.fill();
    ctx.fillRect(216, 98, 38, 4); // flute

    // 3. Leaping Carp (Cá chép trông trăng) (x~330)
    ctx.beginPath();
    ctx.ellipse(330, 112, 34, 18, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(298, 130); ctx.lineTo(276, 152); ctx.lineTo(308, 144); ctx.fill();
    ctx.fillStyle = '#FFF0BE';
    ctx.beginPath();
    ctx.arc(348, 102, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3B1510';

    // 4. Full Moon + stylized swirling cloud + lotus flower (x~440)
    ctx.fillStyle = '#D92B2B';
    ctx.beginPath();
    ctx.arc(445, 72, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3B1510';
    ctx.beginPath();
    ctx.ellipse(445, 132, 34, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(424, 118, 18, 8, -0.5, 0, Math.PI * 2);
    ctx.ellipse(466, 118, 18, 8, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return makeP2Tex(c, maxAnisotropy, THREE.RepeatWrapping, 1, 1);
  });
}

export function buildFurniturePack2Mesh(ctx: FurniturePack2BuildCtx): FurniturePack2Result {
  const {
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
  } = ctx;

  // Common reusable PBR materials for this pack item
  const brassMat = tMat(
    new THREE.MeshStandardMaterial({ color: '#DFB656', roughness: 0.24, metalness: 0.84 })
  );
  const chromeMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#D9E0E6',
      map: tTex(createBrushedMetalTex('#DCE3EA', maxAnisotropy)),
      roughness: 0.20,
      metalness: 0.88,
    })
  );
  const darkMetalMat = tMat(
    new THREE.MeshStandardMaterial({ color: '#262B33', roughness: 0.38, metalness: 0.58 })
  );
  const walnutMat = tMat(
    new THREE.MeshStandardMaterial({
      map: tTex(createWoodGrainTexture('#5C3A22', maxAnisotropy)),
      roughness: 0.58,
      envMapIntensity: 0.32,
    })
  );
  const oakMat = tMat(
    new THREE.MeshStandardMaterial({
      map: tTex(createWoodGrainTexture('#B88958', maxAnisotropy)),
      roughness: 0.68,
      envMapIntensity: 0.28,
    })
  );

  // =========================================================================
  // 47. TỦ LẠNH SIDE-BY-SIDE 2 CÁNH KÍNH ĐEN
  // =========================================================================
  if (kind === 'side-by-side-fridge') {
    const bodyW = 0.88;
    const bodyH = 1.76;
    const bodyD = 0.58;
    const bodyMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#1E232B',
        roughness: 0.42,
        metalness: 0.35,
      })
    );
    const glassDoorMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: color || '#111419',
        roughness: 0.06,
        metalness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.95,
        envMapIntensity: 0.95,
      })
    );
    const edgeTrimMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#6C7582',
        roughness: 0.26,
        metalness: 0.82,
      })
    );

    // Recessed leveling feet + vented toe plinth
    addBox(bodyW - 0.06, 0.055, bodyD - 0.06, 0, 0.0275, -0.01, darkMetalMat);
    for (let i = -3; i <= 3; i++) {
      addBox(0.08, 0.012, 0.016, i * 0.105, 0.032, bodyD * 0.5 - 0.032, edgeTrimMat);
    }

    // Main insulated cabinet chassis
    addRoundedBox(bodyW, bodyH - 0.06, bodyD - 0.06, 0, 0.055 + (bodyH - 0.06) * 0.5, -0.03, bodyMat, 0.02, 0.008);

    // Side cooling louver trim strips
    for (const sx of [-bodyW * 0.5 - 0.002, bodyW * 0.5 + 0.002]) {
      for (let i = 0; i < 4; i++) {
        addBox(0.006, 0.018, 0.24, sx, 0.22 + i * 0.038, -0.10, darkMetalMat);
      }
    }

    // Subtle interior cool LED seam glow between doors
    const seamGlowMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#8DE0FF', transparent: true, opacity: 0.35 })
    );
    addBox(0.014, bodyH - 0.12, 0.016, -0.02, 0.91, bodyD * 0.5 - 0.055, seamGlowMat);

    // Left (Freezer 38%) & Right (Fridge 62%) beveled glossy black glass doors
    const leftW = 0.37;
    const rightW = 0.49;
    const doorH = bodyH - 0.085;
    const doorY = 0.072 + doorH * 0.5;
    const leftX = -bodyW * 0.5 + leftW * 0.5 + 0.004;
    const rightX = bodyW * 0.5 - rightW * 0.5 - 0.004;
    const doorZ = bodyD * 0.5 - 0.024;

    addRoundedBox(leftW, doorH, 0.052, leftX, doorY, doorZ, edgeTrimMat, 0.016, 0.005);
    addRoundedBox(leftW - 0.014, doorH - 0.016, 0.014, leftX, doorY, doorZ + 0.024, glassDoorMat, 0.012, 0.004);

    addRoundedBox(rightW, doorH, 0.052, rightX, doorY, doorZ, edgeTrimMat, 0.016, 0.005);
    addRoundedBox(rightW - 0.014, doorH - 0.016, 0.014, rightX, doorY, doorZ + 0.024, glassDoorMat, 0.012, 0.004);

    // Recessed brushed aluminum vertical handles positioned beside the split seam
    for (const hx of [leftX + leftW * 0.5 - 0.036, rightX - rightW * 0.5 + 0.036]) {
      const hBar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.72, 12)), chromeMat);
      hBar.position.set(hx, 1.04, doorZ + 0.058);
      hBar.castShadow = castShadows;
      group.add(hBar);
      for (const hy of [0.74, 1.34]) {
        const post = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, 0.018, 0.034)), chromeMat);
        post.position.set(hx, hy, doorZ + 0.042);
        group.add(post);
      }
    }

    // Illuminated LED Ice & Water Dispenser niche on the freezer door
    const dispFrame = addRoundedBox(0.18, 0.30, 0.018, leftX - 0.02, 1.08, doorZ + 0.027, darkMetalMat, 0.012, 0.003);
    dispFrame.receiveShadow = false;
    const ledBlueMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#88E5FF',
        emissive: '#38B8FF',
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );
    const ledWhiteMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#E8F7FF' })
    );
    // Digital temp display bar
    addBox(0.13, 0.045, 0.006, leftX - 0.02, 1.19, doorZ + 0.037, ledBlueMat);
    // Touch icon dots
    for (let i = -1; i <= 1; i++) {
      addBox(0.022, 0.008, 0.005, leftX - 0.02 + i * 0.042, 1.145, doorZ + 0.038, ledWhiteMat);
    }
    // Dispenser recess tray + nozzle
    addBox(0.14, 0.14, 0.010, leftX - 0.02, 1.03, doorZ + 0.035, tMat(new THREE.MeshStandardMaterial({ color: '#0A0D12', roughness: 0.8 })));
    addBox(0.036, 0.024, 0.018, leftX - 0.02, 1.09, doorZ + 0.041, chromeMat);
    addBox(0.14, 0.012, 0.024, leftX - 0.02, 0.96, doorZ + 0.041, chromeMat);

    // Subtle right-door digital temperature panel (minimal luxury)
    addBox(0.095, 0.026, 0.004, rightX + 0.07, 1.38, doorZ + 0.033, ledBlueMat);
    // Metallic top hinge caps
    addBox(0.08, 0.022, 0.07, -bodyW * 0.5 + 0.06, bodyH + 0.006, doorZ - 0.01, darkMetalMat);
    addBox(0.08, 0.022, 0.07, bodyW * 0.5 - 0.06, bodyH + 0.006, doorZ - 0.01, darkMetalMat);

    return {
      handled: true,
      tickInteractive: (elapsed: number) => {
        ledBlueMat.emissiveIntensity = 1.15 + Math.sin(elapsed * 2.2) * 0.25;
      },
    };
  }

  // =========================================================================
  // 54. ẤM TRÀ TỬ SA + BỘ CHÉN TRÀ GỐM GỖ
  // =========================================================================
  if (kind === 'zisha-tea-set') {
    const clayMat = tMat(
      new THREE.MeshStandardMaterial({
        color: color || '#6E3524',
        roughness: 0.62,
        metalness: 0.06,
      })
    );
    const glazedCupMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#EDE4D1',
        roughness: 0.22,
        clearcoat: 0.65,
      })
    );
    const teaLiquidMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#A85C1C',
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.88,
      })
    );
    const trayWoodMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture('#6B4426', maxAnisotropy)),
        roughness: 0.52,
      })
    );

    // Carved wooden draining tea tray (`khay trà gỗ`) with slotted top slats
    addRoundedBox(0.36, 0.026, 0.23, 0, 0.013, 0, trayWoodMat, 0.018, 0.004);
    const slotDarkMat = tMat(new THREE.MeshStandardMaterial({ color: '#2B180B', roughness: 0.9 }));
    addBox(0.32, 0.004, 0.19, 0, 0.027, 0, slotDarkMat);
    for (let i = -5; i <= 5; i++) {
      addBox(0.018, 0.008, 0.19, i * 0.029, 0.030, 0, oakMat);
    }

    // Centerpiece Yixing Zisha Teapot (`ấm trà tử sa`) using sculpted LatheGeometry
    const potGrp = new THREE.Group();
    potGrp.position.set(-0.065, 0.034, -0.02);
    potGrp.rotation.y = 0.45;
    const potProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.036, 0),
      new THREE.Vector2(0.056, 0.022),
      new THREE.Vector2(0.060, 0.044),
      new THREE.Vector2(0.048, 0.068),
      new THREE.Vector2(0.032, 0.078),
      new THREE.Vector2(0.035, 0.082),
      new THREE.Vector2(0.028, 0.082),
    ];
    const potBody = new THREE.Mesh(tGeo(new THREE.LatheGeometry(potProfile, 24)), clayMat);
    potBody.castShadow = castShadows;
    const potLid = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.030, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48)), clayMat);
    potLid.scale.y = 0.55;
    potLid.position.y = 0.076;
    const potKnob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009, 10, 8)), clayMat);
    potKnob.position.y = 0.098;
    const potRimRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.029, 0.003, 6, 18)), brassMat);
    potRimRing.rotation.x = Math.PI / 2;
    potRimRing.position.y = 0.079;

    // Curved S-spout
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.050, 0.032, 0),
      new THREE.Vector3(0.078, 0.044, 0),
      new THREE.Vector3(0.092, 0.068, 0),
    ]);
    const spout = new THREE.Mesh(tGeo(new THREE.TubeGeometry(spoutCurve, 14, 0.009, 8, false)), clayMat);
    const spoutTip = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0065, 0.009, 0.012, 10)), clayMat);
    spoutTip.position.set(0.094, 0.072, 0);
    spoutTip.rotation.z = -0.35;

    // Ear loop handle
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.044, 0.066, 0),
      new THREE.Vector3(-0.082, 0.060, 0),
      new THREE.Vector3(-0.084, 0.030, 0),
      new THREE.Vector3(-0.048, 0.022, 0),
    ]);
    const handle = new THREE.Mesh(tGeo(new THREE.TubeGeometry(handleCurve, 14, 0.0065, 8, false)), clayMat);
    potGrp.add(potBody, potLid, potKnob, potRimRing, spout, spoutTip, handle);
    group.add(potGrp);

    // Ceramic tea pitcher (`chén tống`) + bamboo tea caddy (`hộp trà`)
    const caddy = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.068, 18)), oakMat);
    caddy.position.set(-0.118, 0.068, 0.055);
    const caddyLid = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.018, 18)), clayMat);
    caddyLid.position.set(-0.118, 0.104, 0.055);
    const caddyKnob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.006, 8, 6)), brassMat);
    caddyKnob.position.set(-0.118, 0.116, 0.055);
    group.add(caddy, caddyLid, caddyKnob);

    // 4 Ceramic teacups filled with warm amber tea
    const cupPos: Array<[number, number]> = [
      [0.055, -0.045],
      [0.118, -0.042],
      [0.058, 0.042],
      [0.120, 0.045],
    ];
    const cupProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.013, 0),
      new THREE.Vector2(0.022, 0.016),
      new THREE.Vector2(0.024, 0.032),
      new THREE.Vector2(0.020, 0.032),
      new THREE.Vector2(0.018, 0.012),
      new THREE.Vector2(0, 0.009),
    ];
    const cupGeo = tGeo(new THREE.LatheGeometry(cupProfile, 16));
    const teaGeo = tGeo(new THREE.CircleGeometry(0.019, 14));
    for (const [cx, cz] of cupPos) {
      const saucer = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.020, 0.004, 16)), clayMat);
      saucer.position.set(cx, 0.036, cz);
      const cup = new THREE.Mesh(cupGeo, glazedCupMat);
      cup.position.set(cx, 0.038, cz);
      cup.castShadow = castShadows;
      const tea = new THREE.Mesh(teaGeo, teaLiquidMat);
      tea.rotation.x = -Math.PI / 2;
      tea.position.set(cx, 0.062, cz);
      group.add(saucer, cup, tea);
    }

    // Tiny golden jade tea pet (`linh vật trà`) tucked near front edge
    const pet = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 10, 8)), tMat(new THREE.MeshStandardMaterial({ color: '#C8A14F', roughness: 0.28, metalness: 0.35 })));
    pet.scale.set(1.2, 0.78, 1.0);
    pet.position.set(-0.028, 0.044, 0.068);
    group.add(pet);

    // Subtle rising steam wisps from the teapot spout
    const steamMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.28, depthWrite: false })
    );
    const puffs: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), steamMat);
      group.add(puff);
      puffs.push(puff);
    }
    return {
      handled: true,
      tickInteractive: (elapsed: number) => {
        puffs.forEach((p, idx) => {
          const t = (elapsed * 0.6 + idx * 0.33) % 1;
          p.position.set(
            0.015 + Math.sin(elapsed * 2 + idx) * 0.012,
            0.125 + t * 0.085,
            -0.06 + Math.cos(elapsed * 1.6 + idx) * 0.008
          );
          const sc = 0.6 + t * 1.15;
          p.scale.set(sc, sc * 1.1, sc);
        });
      },
    };
  }

  // =========================================================================
  // 55. KHAY BÁNH MACARON / THÁP BÁNH 3 TẦNG
  // =========================================================================
  if (kind === 'macaron-tower') {
    const porcelainMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: color || '#FAF6EE',
        roughness: 0.14,
        clearcoat: 0.85,
      })
    );
    // Stepped porcelain pedestal foot + central gold spindle + ring handle
    const foot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.052, 0.072, 0.022, 24)), porcelainMat);
    foot.position.y = 0.011;
    const spindle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0065, 0.008, 0.335, 12)), brassMat);
    spindle.position.y = 0.18;
    const topRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.022, 0.0045, 8, 22)), brassMat);
    topRing.position.y = 0.358;
    group.add(foot, spindle, topRing);

    const tiers = [
      { y: 0.062, r: 0.128, count: 7 },
      { y: 0.168, r: 0.098, count: 5 },
      { y: 0.268, r: 0.068, count: 3 },
    ];
    const macColors = [
      ['#F29CB4', '#FFF3F6'], // Rose
      ['#98CF8E', '#F0F9EB'], // Pistachio
      ['#F6DB75', '#FFFBE6'], // Lemon
      ['#C3A2E6', '#F8F2FF'], // Lavender
      ['#85C9E6', '#EEF8FC'], // Sky
      ['#E87886', '#FCECEF'], // Raspberry
      ['#F4B082', '#FFF4EC'], // Peach
    ];

    const shellGeo = tGeo(new THREE.SphereGeometry(0.024, 14, 10));
    shellGeo.scale(1, 0.48, 1);
    const creamGeo = tGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.007, 14));

    tiers.forEach((tier, ti) => {
      const plate = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(tier.r, tier.r * 0.86, 0.010, 28)), porcelainMat);
      plate.position.y = tier.y;
      plate.castShadow = castShadows;
      plate.receiveShadow = castShadows;
      const goldRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(tier.r - 0.002, 0.003, 6, 28)), brassMat);
      goldRim.rotation.x = Math.PI / 2;
      goldRim.position.y = tier.y + 0.004;
      const collar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.010, 12)), brassMat);
      collar.position.y = tier.y + 0.008;
      group.add(plate, goldRim, collar);

      // Arrange 3-layer macarons cleanly around each tier
      const ringR = tier.r * 0.62;
      for (let i = 0; i < tier.count; i++) {
        const a = (i * Math.PI * 2) / tier.count + ti * 0.55;
        const pair = macColors[(i + ti * 2) % macColors.length];
        const sMat = tMat(new THREE.MeshStandardMaterial({ color: pair[0], roughness: 0.52 }));
        const cMat = tMat(new THREE.MeshStandardMaterial({ color: pair[1], roughness: 0.62 }));
        const mac = new THREE.Group();
        mac.position.set(Math.cos(a) * ringR, tier.y + 0.024, Math.sin(a) * ringR);
        mac.rotation.set(0.28 * Math.sin(i), a, 0.34);
        const sBot = new THREE.Mesh(shellGeo, sMat);
        sBot.position.y = -0.006;
        const cream = new THREE.Mesh(creamGeo, cMat);
        const sTop = new THREE.Mesh(shellGeo, sMat);
        sTop.position.y = 0.006;
        mac.add(sBot, cream, sTop);
        group.add(mac);
      }
    });
    return { handled: true };
  }

  // =========================================================================
  // 56. HŨ KẸO THỦY TINH NHIỀU MÀU NẮP GỖ
  // =========================================================================
  if (kind === 'candy-jar-set') {
    const glassMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#EAF7FF',
        transparent: true,
        opacity: 0.34,
        roughness: 0.05,
        metalness: 0.06,
        clearcoat: 1.0,
        depthWrite: false,
      })
    );
    const gasketMat = tMat(new THREE.MeshStandardMaterial({ color: '#F2EEE8', roughness: 0.6 }));

    // Optional slim wooden serving coaster beneath all 3 jars
    addRoundedBox(0.32, 0.014, 0.145, 0, 0.007, 0, oakMat, 0.02, 0.003);

    const jars = [
      { x: -0.095, z: -0.005, r: 0.044, h: 0.155, colors: ['#FF6B8A', '#FFBA52', '#FFE875', '#88D89E'] },
      { x: 0.0, z: 0.010, r: 0.050, h: 0.195, colors: ['#86C5F4', '#B992EC', '#FF8FB2', '#FFFFFF'] },
      { x: 0.098, z: -0.008, r: 0.040, h: 0.128, colors: ['#F97C5E', '#75CF86', '#FCE16B', '#F492B6'] },
    ];
    const candyGeo = tGeo(new THREE.SphereGeometry(0.012, 8, 6));

    jars.forEach((jar, ji) => {
      // Fill candies inside before outer transparent glass!
      const count = 24 + ji * 4;
      for (let i = 0; i < count; i++) {
        const layer = Math.floor(i / 6);
        const ang = i * 2.39996 + ji;
        const rr = ((i * 17) % 100) / 100 * (jar.r - 0.016);
        const cy = 0.028 + layer * 0.020 + ((i % 3) * 0.005);
        if (cy > jar.h - 0.02) continue;
        const cMat = tMat(
          new THREE.MeshStandardMaterial({
            color: jar.colors[i % jar.colors.length],
            roughness: 0.25,
          })
        );
        const drop = new THREE.Mesh(candyGeo, cMat);
        drop.position.set(jar.x + Math.cos(ang) * rr, cy, jar.z + Math.sin(ang) * rr);
        drop.scale.set(1.0 + (i % 2) * 0.22, 0.85, 0.92);
        drop.rotation.set(i * 0.4, i * 0.7, 0);
        group.add(drop);
      }

      // Outer crystal glass body & base thickness
      const glassWall = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(jar.r, jar.r, jar.h, 22)),
        glassMat
      );
      glassWall.position.set(jar.x, 0.014 + jar.h * 0.5, jar.z);
      glassWall.renderOrder = 2;
      const rim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(jar.r, 0.004, 6, 22)), glassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(jar.x, 0.014 + jar.h, jar.z);
      group.add(glassWall, rim);

      // Silicone gasket + turned acacia wooden lid + round knob
      const gasket = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(jar.r * 0.93, jar.r * 0.93, 0.014, 18)), gasketMat);
      gasket.position.set(jar.x, 0.014 + jar.h - 0.002, jar.z);
      const lid = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(jar.r * 1.03, jar.r * 1.03, 0.022, 20)), walnutMat);
      lid.position.set(jar.x, 0.014 + jar.h + 0.014, jar.z);
      lid.castShadow = castShadows;
      const knob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 12, 10)), walnutMat);
      knob.position.set(jar.x, 0.014 + jar.h + 0.035, jar.z);
      group.add(gasket, lid, knob);

      // Mini twine & craft tag label
      const labelMat = tMat(new THREE.MeshStandardMaterial({ color: '#F3E9D2', roughness: 0.85 }));
      addBox(0.032, 0.022, 0.002, jar.x, 0.014 + jar.h * 0.62, jar.z + jar.r + 0.002, labelMat);
    });
    return { handled: true };
  }

  // =========================================================================
  // 58. THỚT GỖ TREO + BỘ DAO CẮM ĐẾ GỖ NAM CHÂM
  // =========================================================================
  if (kind === 'knife-board-set') {
    const boardMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createKnifeBoardWoodTex(maxAnisotropy)),
        roughness: 0.62,
      })
    );
    const bladeMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#E2E7EC',
        roughness: 0.14,
        metalness: 0.94,
      })
    );
    const gripMat = tMat(
      new THREE.MeshStandardMaterial({
        color: color || '#452A1B',
        roughness: 0.44,
      })
    );

    // Base plank plinth supporting cutting board + magnetic slanted block
    addRoundedBox(0.35, 0.018, 0.16, 0, 0.009, 0, walnutMat, 0.014, 0.004);

    // Butcher block standing cutting board on left side with handle cutout & brass ring
    const boardGrp = new THREE.Group();
    boardGrp.position.set(-0.088, 0.018, -0.026);
    boardGrp.rotation.x = -0.14;
    addRoundedBox(0.148, 0.22, 0.020, 0, 0.11, 0, boardMat, 0.016, 0.004, boardGrp);
    // Top handle paddle + brass hanging loop
    addRoundedBox(0.052, 0.052, 0.020, 0, 0.236, 0, boardMat, 0.012, 0.003, boardGrp);
    const loop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.014, 0.0035, 8, 18)), brassMat);
    loop.position.set(0, 0.268, 0);
    boardGrp.add(loop);
    // Juice groove frame recess
    const grooveMat = tMat(new THREE.MeshStandardMaterial({ color: '#6E4728', roughness: 0.78 }));
    addBox(0.116, 0.005, 0.004, 0, 0.20, 0.010, grooveMat, boardGrp);
    addBox(0.116, 0.005, 0.004, 0, 0.028, 0.010, grooveMat, boardGrp);
    group.add(boardGrp);

    // Slanted Magnetic Walnut Knife Block on right side
    const blockGrp = new THREE.Group();
    blockGrp.position.set(0.078, 0.018, 0.012);
    blockGrp.rotation.x = -0.24;
    addRoundedBox(0.165, 0.225, 0.030, 0, 0.112, 0, walnutMat, 0.012, 0.004, blockGrp);
    // Brushed stainless magnetic bar inlay across front
    addBox(0.146, 0.020, 0.004, 0, 0.15, 0.016, chromeMat, blockGrp);
    addBox(0.146, 0.020, 0.004, 0, 0.095, 0.016, chromeMat, blockGrp);

    // 4Chef Knives hanging edge-up vertically + riveted pakkawood handles
    const knives = [
      { x: -0.056, bladeW: 0.040, bladeH: 0.135, isCleaver: true },
      { x: -0.012, bladeW: 0.026, bladeH: 0.130, isCleaver: false },
      { x: 0.024, bladeW: 0.022, bladeH: 0.112, isCleaver: false },
      { x: 0.058, bladeW: 0.016, bladeH: 0.092, isCleaver: false },
    ];
    knives.forEach((kn) => {
      const k = new THREE.Group();
      k.position.set(kn.x, 0.115, 0.021);
      // Shiny bevel blade
      const blade = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(kn.bladeW, kn.bladeH, 0.003)),
        bladeMat
      );
      blade.position.y = kn.isCleaver ? -0.015 : -0.01;
      // Bolster collar
      const bolster = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.014, 0.012, 0.010)), chromeMat);
      bolster.position.y = kn.bladeH * 0.5 - 0.008;
      // Handle
      const handle = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.015, 0.088, 0.014)), gripMat);
      handle.position.y = kn.bladeH * 0.5 + 0.040;
      // 3 Steel handle rivets
      for (let r = 0; r < 3; r++) {
        const rivet = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0022, 0.0022, 0.016, 6)), chromeMat);
        rivet.rotation.x = Math.PI / 2;
        rivet.position.set(0, kn.bladeH * 0.5 + 0.016 + r * 0.024, 0);
        k.add(rivet);
      }
      k.add(blade, bolster, handle);
      blockGrp.add(k);
    });
    group.add(blockGrp);
    return { handled: true };
  }

  // =========================================================================
  // 59. KHAY ÚP CHÉN BÁT INOX CẠNH BỒN RỬA
  // =========================================================================
  if (kind === 'dish-drying-rack') {
    const trayMat = tMat(
      new THREE.MeshStandardMaterial({
        color: color || '#38414A',
        roughness: 0.44,
        metalness: 0.14,
      })
    );
    const dishWhiteMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#FAF8F4', roughness: 0.16, clearcoat: 0.85 })
    );
    const dishPastelMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#A8D0DC', roughness: 0.18, clearcoat: 0.8 })
    );
    const mugPeachMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#F0B6A2', roughness: 0.22, clearcoat: 0.65 })
    );

    // Sloped drip tray + swivel water drain spout protruding left
    addRoundedBox(0.42, 0.018, 0.28, 0, 0.009, 0, trayMat, 0.018, 0.004);
    addBox(0.075, 0.012, 0.036, -0.23, 0.010, 0.02, trayMat);

    // Chrome perimeter rail frame & 4 corner feet
    const railH = 0.082;
    for (const sx of [-0.195, 0.195]) {
      for (const sz of [-0.125, 0.125]) {
        const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, railH, 8)), chromeMat);
        leg.position.set(sx, 0.018 + railH * 0.5, sz);
        group.add(leg);
      }
    }
    for (const ry of [0.032, 0.098]) {
      addBox(0.39, 0.006, 0.006, 0, ry, -0.125, chromeMat);
      addBox(0.39, 0.006, 0.006, 0, ry, 0.125, chromeMat);
      addBox(0.006, 0.006, 0.25, -0.195, ry, 0, chromeMat);
      addBox(0.006, 0.006, 0.25, 0.195, ry, 0, chromeMat);
    }

    // Wire plate divider arches (left/center zone)
    for (let i = 0; i < 6; i++) {
      const px = -0.145 + i * 0.038;
      const arch = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(0.052, 0.0032, 6, 14, Math.PI)),
        chromeMat
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(px, 0.034, -0.02);
      group.add(arch);
    }

    // 4 Upright ceramic dinner plates standing in wire slots
    for (let i = 0; i < 4; i++) {
      const pMat = i % 2 === 0 ? dishWhiteMat : dishPastelMat;
      const plate = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.082, 0.068, 0.012, 22)), pMat);
      plate.rotation.z = Math.PI / 2 - 0.16;
      plate.position.set(-0.126 + i * 0.038, 0.118, -0.02);
      plate.castShadow = castShadows;
      group.add(plate);
    }

    // 2 Inverted bowls on right side
    for (const bz of [-0.048, 0.054]) {
      const bowl = new THREE.Mesh(
        tGeo(new THREE.SphereGeometry(0.048, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        bz < 0 ? dishWhiteMat : dishPastelMat
      );
      bowl.position.set(0.095, 0.040, bz);
      bowl.castShadow = castShadows;
      group.add(bowl);
    }

    // Side cutlery caddy hanging on right rim with chopsticks & spoons
    addRoundedBox(0.056, 0.096, 0.105, 0.215, 0.084, 0, trayMat, 0.008, 0.002);
    const chopMat = tMat(new THREE.MeshStandardMaterial({ color: '#D4A56A', roughness: 0.55 }));
    for (let i = 0; i < 3; i++) {
      const stick = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0028, 0.0038, 0.15, 6)), chopMat);
      stick.position.set(0.214 + (i - 1) * 0.011, 0.128, -0.025 + i * 0.008);
      stick.rotation.z = -0.14 + i * 0.08;
      group.add(stick);
    }
    const spoonHandle = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.006, 0.135, 0.003)), chromeMat);
    spoonHandle.position.set(0.218, 0.125, 0.026);
    spoonHandle.rotation.z = 0.12;
    group.add(spoonHandle);

    // Inverted peach ceramic mug perched on front-left corner
    const mug = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.068, 14)), mugPeachMat);
    mug.position.set(-0.12, 0.068, 0.088);
    group.add(mug);
    return { handled: true };
  }

  // =========================================================================
  // 61. THÙNG RÁC THÔNG MINH CẢM ỨNG NẮP BẬT
  // =========================================================================
  if (kind === 'smart-sensor-trash-bin') {
    const bodyMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: color || '#EEF1F4',
        roughness: 0.28,
        metalness: color === '#2B3038' || color === '#B8C2CC' ? 0.55 : 0.08,
        clearcoat: 0.45,
      })
    );
    const collarMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#252A32',
        roughness: 0.34,
        metalness: 0.4,
      })
    );
    // Weighted plinth base
    addRoundedBox(0.30, 0.028, 0.24, 0, 0.014, 0, collarMat, 0.045, 0.005);
    // Sleek vertical oval-rectangular stainless/matte body
    addRoundedBox(0.295, 0.46, 0.235, 0, 0.258, 0, bodyMat, 0.048, 0.008);
    // Top ABS bevel rim collar
    addRoundedBox(0.304, 0.062, 0.244, 0, 0.515, 0, collarMat, 0.050, 0.006);
    // Butterfly dual-wing split lid seam
    const lidMat = tMat(
      new THREE.MeshStandardMaterial({ color: shadeHex(color || '#EEF1F4', 0.92), roughness: 0.24, metalness: 0.16 })
    );
    addRoundedBox(0.132, 0.018, 0.205, -0.070, 0.550, 0, lidMat, 0.022, 0.004);
    addRoundedBox(0.132, 0.018, 0.205, 0.070, 0.550, 0, lidMat, 0.022, 0.004);
    // Subtle dark hinge seam bar
    addBox(0.010, 0.016, 0.202, 0, 0.550, 0, darkMetalMat);
    // Front infrared sensor window + glowing animated cyan LED ring
    addRoundedBox(0.095, 0.032, 0.010, 0, 0.516, 0.123, tMat(new THREE.MeshStandardMaterial({ color: '#0A0D12', roughness: 0.1 })), 0.010, 0.002);
    const ledMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#6CF2FF',
        emissive: '#00D5FF',
        emissiveIntensity: 1.5,
        roughness: 0.18,
      })
    );
    const sensorRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.011, 0.0025, 6, 18)), ledMat);
    sensorRing.position.set(-0.022, 0.516, 0.129);
    const sensorDot = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.006, 12)), darkMetalMat);
    sensorDot.position.set(0.022, 0.516, 0.129);
    group.add(sensorRing, sensorDot);

    return {
      handled: true,
      tickInteractive: (elapsed: number) => {
        ledMat.emissiveIntensity = 1.0 + Math.sin(elapsed * 2.8) * 0.6;
      },
    };
  }

  // =========================================================================
  // 64. GIÀN PHƠI ĐỒ INOX GẤP GỌN TRONG NHÀ
  // =========================================================================
  if (kind === 'folding-drying-rack') {
    const rubberMat = tMat(new THREE.MeshStandardMaterial({ color: '#2D343D', roughness: 0.85 }));
    const frameMat = tMat(
      new THREE.MeshStandardMaterial({
        color: color || '#DCE2E8',
        roughness: 0.22,
        metalness: 0.86,
      })
    );
    const clipWoodMat = tMat(new THREE.MeshStandardMaterial({ color: '#D4A874', roughness: 0.72 }));

    // Center X-frame folding legs (2 pairs left/right) — PRAISED BY USER, KEPT CLEAN!
    const cxSpan = 0.28;
    for (const sz of [-0.21, 0.21]) {
      for (const dir of [-1, 1]) {
        const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.96, 10)), frameMat);
        leg.position.set(0, 0.42, sz);
        leg.rotation.z = dir * 0.52;
        leg.castShadow = castShadows;
        group.add(leg);
        const foot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.028, 10)), rubberMat);
        foot.position.set(dir * 0.24, 0.014, sz);
        group.add(foot);
      }
      const bolt = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.028, 12)), rubberMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(0, 0.42, sz);
      group.add(bolt);
    }

    // Center main drying bed rails (y = 0.82)
    for (const sz of [-0.21, 0.21]) {
      const rail = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, cxSpan * 2, 10)), frameMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, 0.82, sz);
      group.add(rail);
    }
    // Lower flat sweater/shoe rack shelf (y = 0.34)
    for (const sz of [-0.21, 0.21]) {
      const lr = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 8)), frameMat);
      lr.rotation.z = Math.PI / 2;
      lr.position.set(0, 0.34, sz);
      group.add(lr);
    }
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.42, 8)), frameMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(i * 0.06, 0.34, 0);
      group.add(bar);
    }

    // Helper: realistic curved arch-draped striped towel wrapping smoothly over a horizontal drying rod
    const addDrapedTowel = (
      parent: THREE.Object3D,
      x: number,
      y: number,
      z: number,
      width: number,
      drop: number,
      mainHex: string,
      stripeHex: string,
      tiltZ = 0
    ) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.z = tiltZ;
      const mat = tMat(
        new THREE.MeshStandardMaterial({
          map: tTex(createTowelStripeTex(mainHex, stripeHex, maxAnisotropy)),
          roughness: 0.92,
          side: THREE.DoubleSide,
        })
      );
      // Curved cloth wrap over the rod
      const arch = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.016, width, 12, 1, true, 0, Math.PI)), mat);
      arch.rotation.x = Math.PI / 2;
      arch.rotation.z = Math.PI / 2;
      // Front & back softly hanging cloth panels with slight wave
      const front = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.009, drop, width)), mat);
      front.position.set(0.014, -drop * 0.5, 0);
      front.rotation.z = 0.04;
      front.castShadow = castShadows;
      const back = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.009, drop * 0.88, width)), mat);
      back.position.set(-0.014, -drop * 0.44, 0);
      back.rotation.z = -0.04;
      back.castShadow = castShadows;
      g.add(arch, front, back);
      parent.add(g);
    };

    // Helper: sculpted hanging T-shirt on wire hanger
    const addHangingShirt = (parent: THREE.Object3D, x: number, y: number, z: number, hex: string, rotZ = 0) => {
      const sg = new THREE.Group();
      sg.position.set(x, y, z);
      sg.rotation.z = rotZ;
      const sMat = tMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.86 }));
      // Wire hook & shoulder triangle
      const hook = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.012, 0.002, 5, 10, Math.PI * 1.4)), chromeMat);
      hook.position.y = 0.004;
      hook.rotation.y = Math.PI / 2;
      const hBarL = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.002, 0.002, 0.105, 5)), chromeMat);
      hBarL.position.set(0, -0.022, 0.045);
      hBarL.rotation.x = 0.42;
      const hBarR = hBarL.clone();
      hBarR.position.z = -0.045;
      hBarR.rotation.x = -0.42;
      // Shirt torso + ribbed crew neck collar + short angled sleeves!
      const torso = addRoundedBox(0.022, 0.24, 0.175, 0, -0.155, 0, sMat, 0.008, 0.003, sg);
      torso.castShadow = castShadows;
      const collar = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.026, 0.004, 6, 14)), sMat);
      collar.rotation.x = Math.PI / 2;
      collar.scale.set(0.55, 1, 1);
      collar.position.set(0, -0.036, 0);
      for (const s of [-1, 1]) {
        const sleeve = addRoundedBox(0.020, 0.075, 0.068, 0, -0.076, s * 0.106, sMat, 0.007, 0.002, sg);
        sleeve.rotation.x = s * 0.52;
      }
      sg.add(hook, hBarL, hBarR, collar);
      parent.add(sg);
    };

    // Helper: hanging sock pair clipped with tiny wooden clothespins
    const addSockPair = (parent: THREE.Object3D, x: number, y: number, z: number, hex: string, stripeHex: string) => {
      const skMat = tMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.90 }));
      const stMat = tMat(new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.88 }));
      for (const s of [-1, 1]) {
        const sk = new THREE.Group();
        sk.position.set(x, y, z + s * 0.034);
        const leg = addRoundedBox(0.014, 0.095, 0.038, 0, -0.052, 0, skMat, 0.006, 0.002, sk);
        leg.castShadow = castShadows;
        addBox(0.015, 0.014, 0.039, 0, -0.022, 0, stMat, sk);
        const foot = addRoundedBox(0.014, 0.036, 0.062, 0, -0.094, 0.014, skMat, 0.006, 0.002, sk);
        foot.rotation.x = 0.08;
        // Tiny wooden clothespin clipping sock onto rod
        addBox(0.018, 0.028, 0.009, 0, 0.004, 0, clipWoodMat, sk);
        parent.add(sk);
      }
    };

    // Angled left & right gull-wing extension arms (`cánh gấp mở`)
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * cxSpan, 0.82, 0);
      wing.rotation.z = side * 0.38;
      for (const sz of [-0.21, 0.21]) {
        const arm = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.32, 8)), frameMat);
        arm.rotation.z = Math.PI / 2;
        arm.position.set(side * 0.16, 0, sz);
        wing.add(arm);
        const cap = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 6)), rubberMat);
        cap.position.set(side * 0.32, 0, sz);
        wing.add(cap);
      }
      for (let r = 1; r <= 4; r++) {
        const rod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.42, 8)), frameMat);
        rod.rotation.x = Math.PI / 2;
        rod.position.set(side * r * 0.072, 0, 0);
        wing.add(rod);
      }
      if (side < 0) {
        // Left wing: striped blush bath towel draped cleanly over outer rod
        addDrapedTowel(wing, -0.216, 0, -0.02, 0.24, 0.28, '#F6DDE3', '#DC7F96', -side * 0.38);
      } else {
        // Right wing: crisp pastel blue T-shirt on hanger + pair of mint socks with clothespins!
        addHangingShirt(wing, 0.216, 0, 0.03, '#89BBE0', -side * 0.38);
        addSockPair(wing, 0.072, 0, -0.10, '#FAF7F2', '#7EC49E');
      }
      group.add(wing);
    }

    // Center horizontal rods
    for (let i = -3; i <= 3; i++) {
      const rod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.42, 8)), frameMat);
      rod.rotation.x = Math.PI / 2;
      rod.position.set(i * 0.078, 0.82, 0);
      group.add(rod);
    }
    // Center garments: folded indigo denim jeans draped smoothly + cream/ochre striped hand towel!
    const jeanMat = tMat(new THREE.MeshStandardMaterial({ color: '#4B6B94', roughness: 0.90 }));
    const jeanGrp = new THREE.Group();
    jeanGrp.position.set(-0.078, 0.82, 0.06);
    const jArch = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.017, 0.017, 0.16, 10, 1, true, 0, Math.PI)), jeanMat);
    jArch.rotation.x = Math.PI / 2;
    jArch.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      // Split trouser legs clearly hanging down!
      const legF = addRoundedBox(0.013, 0.27, 0.068, 0.016, -0.135, s * 0.042, jeanMat, 0.005, 0.002, jeanGrp);
      legF.castShadow = castShadows;
      const legB = addRoundedBox(0.013, 0.23, 0.068, -0.016, -0.115, s * 0.042, jeanMat, 0.005, 0.002, jeanGrp);
      legB.castShadow = castShadows;
    }
    jeanGrp.add(jArch);
    group.add(jeanGrp);

    // Cream & mustard striped towel on adjacent center bar
    addDrapedTowel(group, 0.078, 0.82, -0.06, 0.20, 0.22, '#FAF3E4', '#E5B24C');
    // Pastel coral sock pair clipped near lower-left wing end
    addSockPair(group, -0.156, 0.82, -0.14, '#FAD2CB', '#E06E62');

    return { handled: true };
  }

  // =========================================================================
  // 67. KỆ ĐỂ MÁY SẤY TÓC & LƯỢC GẮN TƯỜNG (ENLARGED, 3 CLEAN NON-OVERLAPPING ZONES!)
  // =========================================================================
  if (kind === 'hairdryer-wall-rack') {
    const rackMat = tMat(
      new THREE.MeshStandardMaterial({
        color: color || '#F2EFEA',
        roughness: 0.30,
        metalness: 0.14,
      })
    );
    const dryerBodyMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#2A303B',
        roughness: 0.22,
        metalness: 0.38,
        clearcoat: 0.72,
      })
    );
    const cordMat = tMat(new THREE.MeshStandardMaterial({ color: '#1F2329', roughness: 0.78 }));

    // Continuous wide wall backplate + deep lower shelf tray + brass gallery rail
    addRoundedBox(0.44, 0.14, 0.018, 0, 0.19, 0.009, rackMat, 0.014, 0.003);
    addRoundedBox(0.44, 0.018, 0.15, 0, 0.128, 0.082, rackMat, 0.012, 0.003);
    // Low raised shelf lip + front brass rail posts clear of accessories
    const rail = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.40, 10)), brassMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0.172, 0.146);
    for (const px of [-0.196, 0.196]) {
      const post = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.044, 8)), brassMat);
      post.position.set(px, 0.152, 0.146);
      group.add(post);
    }
    group.add(rail);

    // ZONE 1 (LEFT, x = -0.135): Open brass cradle ring cleanly supporting sleek metallic hairdryer
    const strut = addBox(0.022, 0.012, 0.056, -0.135, 0.192, 0.036, brassMat);
    strut.castShadow = false;
    const ring = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.046, 0.006, 8, 24)), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-0.135, 0.192, 0.092);
    group.add(ring);

    const dryer = new THREE.Group();
    dryer.position.set(-0.135, 0.212, 0.092);
    dryer.rotation.set(0.14, 0.16, 0);
    const barrel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.034, 0.125, 20)), dryerBodyMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.034, 0.002);
    const nozzle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.033, 0.032, 18)), brassMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.034, 0.074);
    const rearGrille = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.030, 0.030, 0.009, 16)), chromeMat);
    rearGrille.rotation.x = Math.PI / 2;
    rearGrille.position.set(0, 0.034, -0.062);
    const handle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.014, 0.138, 14)), dryerBodyMat);
    handle.position.set(0, -0.036, -0.008);
    handle.rotation.x = 0.20;
    const btn = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.008, 0.024, 0.006)), brassMat);
    btn.position.set(0, -0.018, 0.010);
    dryer.add(barrel, nozzle, rearGrille, handle, btn);
    group.add(dryer);

    // ZONE 2 (CENTER, x = -0.005): Dedicated bottom hook holding neatly coiled power cord (no collisions!)
    const hook = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.012, 0.0036, 6, 14, Math.PI)), brassMat);
    hook.position.set(-0.005, 0.118, 0.072);
    hook.rotation.z = Math.PI;
    for (let ci = 0; ci < 3; ci++) {
      const cordCoil = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.028, 0.0040, 6, 20)), cordMat);
      cordCoil.position.set(-0.005, 0.072, 0.066 + ci * 0.009);
      cordCoil.scale.y = 1.48;
      group.add(cordCoil);
    }
    const plug = addRoundedBox(0.020, 0.026, 0.016, 0.020, 0.044, 0.078, dryerBodyMat, 0.004, 0.001);
    plug.castShadow = false;
    group.add(hook);

    // ZONE 3 (RIGHT, x = +0.125): Tall ceramic organizer cup + paddle hairbrush + wide comb + amber serum bottle
    const cup = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.048, 0.043, 0.104, 22)), rackMat);
    cup.position.set(0.125, 0.188, 0.082);
    const cupRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.048, 0.0038, 6, 22)), brassMat);
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.set(0.125, 0.240, 0.082);
    const bStick = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.006, 0.095, 8)), oakMat);
    bStick.position.set(0.108, 0.236, 0.086);
    bStick.rotation.z = 0.20;
    const bPad = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.030, 12, 8)), oakMat);
    bPad.scale.set(0.85, 1.22, 0.34);
    bPad.position.set(0.094, 0.284, 0.086);
    bPad.rotation.z = 0.20;
    const comb = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.030, 0.112, 0.005)), tMat(new THREE.MeshStandardMaterial({ color: '#E29AA8', roughness: 0.4 })));
    comb.position.set(0.144, 0.258, 0.068);
    comb.rotation.z = -0.18;
    // Small amber hair oil pump bottle neatly beside cup!
    const bottle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.072, 14)), tMat(new THREE.MeshPhysicalMaterial({ color: '#C67A34', transparent: true, opacity: 0.86, roughness: 0.16, clearcoat: 0.9 })));
    bottle.position.set(0.042, 0.172, 0.088);
    const bPump = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.007, 0.009, 0.022, 10)), darkMetalMat);
    bPump.position.set(0.042, 0.218, 0.088);
    group.add(cup, cupRim, bStick, bPad, comb, bottle, bPump);

    return { handled: true };
  }

  // =========================================================================
  // 72. BỘ CỌ TOILET & CHAI RỬA SỨ TỐI GIẢN (COMPLETE 3-PIECE SPA SET!)
  // =========================================================================
  if (kind === 'ceramic-toilet-brush') {
    const ceramicMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: color || '#F5F2EC',
        roughness: 0.16,
        clearcoat: 0.88,
      })
    );
    const accentMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#2B3038',
        roughness: 0.34,
        metalness: 0.35,
      })
    );

    // Oval glazed porcelain spa drip tray tying all 3 pieces cleanly together
    const trayBase = addRoundedBox(0.28, 0.014, 0.15, 0, 0.007, 0, ceramicMat, 0.048, 0.003);
    trayBase.castShadow = castShadows;
    const trayRim = addRoundedBox(0.262, 0.008, 0.132, 0, 0.016, 0, tMat(new THREE.MeshStandardMaterial({ color: shadeHex(color || '#F5F2EC', 0.90), roughness: 0.28 })), 0.042, 0.002);
    trayRim.castShadow = false;

    // PIECE 1 (LEFT, x = -0.068): Tapered ceramic brush holder with oak & brass handle
    const holderGrp = new THREE.Group();
    holderGrp.position.set(-0.068, 0.014, 0);
    const profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.056, 0),
      new THREE.Vector2(0.062, 0.018),
      new THREE.Vector2(0.056, 0.128),
      new THREE.Vector2(0.046, 0.154),
      new THREE.Vector2(0.050, 0.160),
      new THREE.Vector2(0.040, 0.160),
      new THREE.Vector2(0.036, 0.122),
    ];
    const holder = new THREE.Mesh(tGeo(new THREE.LatheGeometry(profile, 24)), ceramicMat);
    holder.castShadow = castShadows;
    const baseRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.057, 0.0035, 6, 24)), brassMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.006;
    const collar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.016, 20)), brassMat);
    collar.position.y = 0.160;
    const shaft = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.007, 0.205, 12)), chromeMat);
    shaft.position.y = 0.266;
    const grip = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.013, 0.068, 6, 12)), oakMat);
    grip.position.y = 0.362;
    grip.castShadow = castShadows;
    holderGrp.add(holder, baseRing, collar, shaft, grip);
    group.add(holderGrp);

    // PIECE 2 (CENTER-RIGHT, x = +0.032, z = -0.01): Matching porcelain cleaner pump bottle with stainless pump head
    const pumpGrp = new THREE.Group();
    pumpGrp.position.set(0.036, 0.014, -0.012);
    const bottle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.034, 0.036, 0.145, 22)), ceramicMat);
    bottle.position.y = 0.0725;
    bottle.castShadow = castShadows;
    const label = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.0362, 0.0366, 0.058, 22, 1, true, -0.9, 1.8)),
      tMat(new THREE.MeshStandardMaterial({ color: '#E8E0D4', roughness: 0.72 }))
    );
    label.position.y = 0.068;
    const neck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.016, 0.022, 0.022, 16)), brassMat);
    neck.position.y = 0.156;
    const stem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.028, 10)), chromeMat);
    stem.position.y = 0.178;
    const spout = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.012, 0.010, 0.038)), accentMat);
    spout.position.set(0, 0.194, 0.014);
    pumpGrp.add(bottle, label, neck, stem, spout);
    group.add(pumpGrp);

    // PIECE 3 (FRONT-RIGHT, x = +0.095, z = +0.022): Mini ceramic reed diffuser vase with eucalyptus/rattan sticks!
    const diffGrp = new THREE.Group();
    diffGrp.position.set(0.096, 0.014, 0.020);
    const vase = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.020, 0.026, 0.076, 18)), ceramicMat);
    vase.position.y = 0.038;
    const vCollar = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.020, 0.003, 6, 18)), brassMat);
    vCollar.rotation.x = Math.PI / 2;
    vCollar.position.y = 0.076;
    diffGrp.add(vase, vCollar);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const reed = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0018, 0.0018, 0.138, 5)), oakMat);
      reed.position.set(Math.cos(a) * 0.012, 0.118, Math.sin(a) * 0.012);
      reed.rotation.set(Math.sin(a) * 0.24, 0, -Math.cos(a) * 0.24);
      diffGrp.add(reed);
    }
    group.add(diffGrp);

    return { handled: true };
  }

  // =========================================================================
  // 75. CÂY LƯỠI HỔ CHẬU SỨ SỌC TRẮNG (EXTRA DETAILED!)
  // =========================================================================
  if (kind === 'snake-plant-striped') {
    const potBaseHex = color || '#F4F3EF';
    const stripeHex = shadeHex(potBaseHex, 0.90);
    const potMat = tMat(
      new THREE.MeshPhysicalMaterial({
        map: tTex(createStripedPotTex(potBaseHex, stripeHex, maxAnisotropy)),
        roughness: 0.24,
        clearcoat: 0.65,
      })
    );
    const rimGoldMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#E0B962', roughness: 0.32, metalness: 0.68 })
    );
    const soilMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#3B2C20', roughness: 0.95 })
    );
    const pebbleMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#E6E1D6', roughness: 0.48 })
    );
    const leafMatVariegated = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createSnakeLeafTex('#E6D64E', '#2D6D42', maxAnisotropy)),
        roughness: 0.34,
        metalness: 0.03,
        side: THREE.DoubleSide,
      })
    );
    const leafMatDeep = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createSnakeLeafTex('#C6D64A', '#225A34', maxAnisotropy)),
        roughness: 0.38,
        metalness: 0.03,
        side: THREE.DoubleSide,
      })
    );

    // Mid-century crossed oak 4-leg plant stand (`chân đế gỗ chéo`)
    addBox(0.32, 0.022, 0.026, 0, 0.145, 0, oakMat);
    addBox(0.026, 0.022, 0.32, 0, 0.145, 0, oakMat);
    const legPos: Array<[number, number]> = [
      [0.145, 0],
      [-0.145, 0],
      [0, 0.145],
      [0, -0.145],
    ];
    for (const [lx, lz] of legPos) {
      const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.015, 0.011, 0.25, 10)), oakMat);
      leg.position.set(lx, 0.125, lz);
      leg.castShadow = castShadows;
      const cap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0115, 0.0115, 0.024, 10)), rimGoldMat);
      cap.position.set(lx, 0.012, lz);
      group.add(leg, cap);
    }

    // Fluted/striped matte-white ceramic cylinder planter
    const potH = 0.285;
    const potY = 0.155;
    const potWall = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.142, 0.130, potH, 32)),
      potMat
    );
    potWall.position.y = potY + potH * 0.5;
    potWall.castShadow = castShadows;
    potWall.receiveShadow = castShadows;
    const potRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.140, 0.010, 8, 32)), potMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = potY + potH - 0.004;
    const potBaseTrim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.131, 0.006, 6, 32)), rimGoldMat);
    potBaseTrim.rotation.x = Math.PI / 2;
    potBaseTrim.position.y = potY + 0.012;
    const soil = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.130, 0.130, 0.018, 24)), soilMat);
    soil.position.y = potY + potH - 0.024;
    group.add(potWall, potRim, potBaseTrim, soil);

    // Decorative white river pebbles scattered across soil surface
    const pebGeo = tGeo(new THREE.SphereGeometry(0.016, 8, 6));
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996;
      const rr = 0.04 + ((i * 23) % 100) / 100 * 0.075;
      const p = new THREE.Mesh(pebGeo, pebbleMat);
      p.scale.set(1.2, 0.52, 0.9);
      p.position.set(Math.cos(a) * rr, potY + potH - 0.014, Math.sin(a) * rr);
      p.rotation.y = a;
      group.add(p);
    }

    // 15 Sculpted, twisted, tiger-striped Sansevieria sword blades!
    const foliageGrp = new THREE.Group();
    foliageGrp.position.y = potY + potH - 0.032;
    const blades = [
      // Tall inner heroes
      { h: 0.56, w: 0.074, r: 0.018, a: 0.2, twist: 0.72, bend: 0.025, deep: false },
      { h: 0.52, w: 0.070, r: 0.026, a: 2.3, twist: -0.82, bend: 0.038, deep: true },
      { h: 0.49, w: 0.068, r: 0.022, a: 4.1, twist: 0.95, bend: 0.032, deep: false },
      { h: 0.46, w: 0.066, r: 0.040, a: 1.15, twist: -0.68, bend: 0.048, deep: true },
      { h: 0.45, w: 0.064, r: 0.042, a: 3.25, twist: 0.85, bend: 0.044, deep: false },
      // Mid ring
      { h: 0.41, w: 0.062, r: 0.064, a: 0.65, twist: 1.05, bend: 0.058, deep: true },
      { h: 0.38, w: 0.058, r: 0.068, a: 1.85, twist: -0.78, bend: 0.062, deep: false },
      { h: 0.39, w: 0.060, r: 0.066, a: 2.85, twist: 0.64, bend: 0.054, deep: false },
      { h: 0.36, w: 0.056, r: 0.065, a: 4.75, twist: -0.92, bend: 0.058, deep: true },
      { h: 0.37, w: 0.056, r: 0.062, a: 5.55, twist: 0.72, bend: 0.050, deep: false },
      // Outer youthful pups
      { h: 0.29, w: 0.050, r: 0.088, a: 0.15, twist: -0.58, bend: 0.068, deep: false },
      { h: 0.26, w: 0.046, r: 0.090, a: 1.48, twist: 0.66, bend: 0.072, deep: true },
      { h: 0.28, w: 0.048, r: 0.086, a: 3.68, twist: -0.62, bend: 0.066, deep: false },
      { h: 0.24, w: 0.044, r: 0.088, a: 4.98, twist: 0.54, bend: 0.070, deep: true },
      { h: 0.22, w: 0.040, r: 0.052, a: 5.95, twist: -0.45, bend: 0.038, deep: false },
    ];
    blades.forEach((b) => {
      const geo = tGeo(createSnakeBladeGeo(b.h, b.w, b.twist, b.bend));
      const mesh = new THREE.Mesh(geo, b.deep ? leafMatDeep : leafMatVariegated);
      mesh.position.set(Math.cos(b.a) * b.r, 0, Math.sin(b.a) * b.r);
      mesh.rotation.y = -b.a + Math.PI * 0.5;
      mesh.castShadow = castShadows;
      mesh.receiveShadow = castShadows;
      foliageGrp.add(mesh);
    });
    group.add(foliageGrp);

    return {
      handled: true,
      tickInteractive: (elapsed: number) => {
        foliageGrp.rotation.z = Math.sin(elapsed * 0.8) * 0.012;
        foliageGrp.rotation.x = Math.cos(elapsed * 0.65) * 0.009;
      },
    };
  }

  // =========================================================================
  // 76. CÂY KIM TIỀN CHẬU PHONG THỦY (EXTRA DETAILED!)
  // =========================================================================
  if (kind === 'money-tree-fengshui') {
    const potHex = color || '#F2EFE9';
    const isDarkPot = potHex.toLowerCase().startsWith('#1') || potHex.toLowerCase().startsWith('#2');
    const potMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: potHex,
        roughness: isDarkPot ? 0.18 : 0.24,
        metalness: 0.04,
        clearcoat: 0.85,
      })
    );
    const goldMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#DFB654', roughness: 0.24, metalness: 0.86 })
    );
    const redCordMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#C62828', roughness: 0.55 })
    );
    const stemMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#2F6E39', roughness: 0.36, clearcoat: 0.35 })
    );
    const shootMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#65B24C', roughness: 0.32, clearcoat: 0.35 })
    );
    const leafDarkMat = tMat(
      new THREE.MeshPhysicalMaterial({
        map: tTex(createMoneyLeafTex('#206233', maxAnisotropy)),
        roughness: 0.18,
        clearcoat: 0.82,
        clearcoatRoughness: 0.14,
        side: THREE.DoubleSide,
      })
    );
    const leafMidMat = tMat(
      new THREE.MeshPhysicalMaterial({
        map: tTex(createMoneyLeafTex('#2E7D3F', maxAnisotropy)),
        roughness: 0.20,
        clearcoat: 0.78,
        side: THREE.DoubleSide,
      })
    );
    const leafYoungMat = tMat(
      new THREE.MeshPhysicalMaterial({
        map: tTex(createMoneyLeafTex('#56A84C', maxAnisotropy)),
        roughness: 0.22,
        clearcoat: 0.72,
        side: THREE.DoubleSide,
      })
    );

    // Sleek mid-century walnut 4-leg stand (matching the praised snake-plant silhouette)
    const standH = 0.175;
    const potBotY = 0.095;
    const legGeo = tGeo(new THREE.CylinderGeometry(0.013, 0.009, standH, 10));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(legGeo, walnutMat);
      leg.position.set(Math.cos(a) * 0.142, standH * 0.5, Math.sin(a) * 0.142);
      leg.castShadow = castShadows;
      group.add(leg);
    }
    for (const rotY of [Math.PI / 4, -Math.PI / 4]) {
      const bar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.295, 0.016, 0.018)), walnutMat);
      bar.position.y = potBotY - 0.008;
      bar.rotation.y = rotY;
      bar.castShadow = castShadows;
      group.add(bar);
    }

    // Crisp hollow tall fluted/ribbed glazed ceramic cylinder planter
    const potOuter = new THREE.Mesh(
      tGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0, 0),
            new THREE.Vector2(0.118, 0),
            new THREE.Vector2(0.128, 0.012),
            new THREE.Vector2(0.136, 0.242),
            new THREE.Vector2(0.140, 0.256),
            new THREE.Vector2(0.132, 0.264),
            new THREE.Vector2(0.122, 0.252),
            new THREE.Vector2(0.118, 0.215),
          ],
          32
        )
      ),
      potMat
    );
    potOuter.position.y = potBotY;
    potOuter.castShadow = castShadows;
    potOuter.receiveShadow = castShadows;
    group.add(potOuter);

    // Subtle vertical architectural ceramic ribs wrapping pot body
    const ribGeo = tGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.215, 6));
    const ribInst = new THREE.InstancedMesh(ribGeo, potMat, 28);
    const rDummy = new THREE.Object3D();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      rDummy.position.set(Math.cos(a) * 0.133, potBotY + 0.128, Math.sin(a) * 0.133);
      rDummy.updateMatrix();
      ribInst.setMatrixAt(i, rDummy.matrix);
    }
    ribInst.instanceMatrix.needsUpdate = true;
    group.add(ribInst);

    // Slim recessed brass rim inlay band
    const brassCollar = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.135, 0.0032, 6, 36)), goldMat);
    brassCollar.rotation.x = Math.PI / 2;
    brassCollar.position.y = potBotY + 0.252;
    group.add(brassCollar);

    // Recessed dark potting soil + smooth white/slate/jade pebbles
    const soilY = potBotY + 0.228;
    const soil = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.120, 0.118, 0.014, 24)),
      tMat(new THREE.MeshStandardMaterial({ color: '#2F2218', roughness: 0.96 }))
    );
    soil.position.y = soilY;
    group.add(soil);

    const pebCols = ['#E8E3DA', '#768278', '#B8B2A6', '#56615A'];
    for (let i = 0; i < 18; i++) {
      const a = i * 2.39996;
      const rr = 0.055 + ((i * 13) % 10) * 0.0055;
      const st = new THREE.Mesh(
        tGeo(new THREE.SphereGeometry(0.011 + (i % 3) * 0.003, 7, 5)),
        tMat(new THREE.MeshPhysicalMaterial({ color: pebCols[i % pebCols.length], roughness: 0.34, clearcoat: 0.4 }))
      );
      st.scale.set(1.25, 0.46, 0.92);
      st.position.set(Math.cos(a) * rr, soilY + 0.009, Math.sin(a) * rr);
      st.rotation.y = a;
      group.add(st);
    }

    // Small tasteful brass coin charm & thin red silk tassel tied to frontmost stem (no bulky bow!)
    const charmCord = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.016, 0.0022, 6, 16)), redCordMat);
    charmCord.position.set(0.025, soilY + 0.115, 0.068);
    charmCord.rotation.y = 0.35;
    const charmCoin = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.012, 0.0035, 6, 14)), goldMat);
    charmCoin.position.set(0.026, soilY + 0.088, 0.075);
    const tasselThread = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.002, 0.0045, 0.036, 6)), redCordMat);
    tasselThread.position.set(0.026, soilY + 0.056, 0.075);
    group.add(charmCord, charmCoin, tasselThread);

    // 11 upright-arching plump Zamioculcas (Kim Tiền) stems carrying 110+ glossy paired leaflets!
    const foliageGrp = new THREE.Group();
    foliageGrp.position.y = soilY + 0.004;
    const leafletGeo = tGeo(createMoneyLeafletGeo(0.078, 0.044));
    const stemConfigs = [
      { a: 0.15, h: 0.56, lean: 0.14, r: 0.018, stage: 0, pairs: 6 },
      { a: 1.38, h: 0.52, lean: 0.18, r: 0.028, stage: 0, pairs: 6 },
      { a: 2.62, h: 0.58, lean: 0.16, r: 0.024, stage: 0, pairs: 6 },
      { a: 3.85, h: 0.50, lean: 0.22, r: 0.034, stage: 1, pairs: 5 },
      { a: 5.05, h: 0.54, lean: 0.19, r: 0.030, stage: 0, pairs: 6 },
      { a: 0.78, h: 0.43, lean: 0.31, r: 0.048, stage: 1, pairs: 5 },
      { a: 2.02, h: 0.45, lean: 0.29, r: 0.046, stage: 1, pairs: 5 },
      { a: 3.24, h: 0.41, lean: 0.33, r: 0.050, stage: 0, pairs: 5 },
      { a: 4.46, h: 0.44, lean: 0.30, r: 0.047, stage: 1, pairs: 5 },
      { a: 5.66, h: 0.39, lean: 0.34, r: 0.044, stage: 2, pairs: 4 },
      { a: 1.05, h: 0.32, lean: 0.10, r: 0.012, stage: 2, pairs: 4 },
    ];

    stemConfigs.forEach((sc, idx) => {
      const sGrp = new THREE.Group();
      sGrp.position.set(Math.cos(sc.a) * sc.r, 0, Math.sin(sc.a) * sc.r);
      sGrp.rotation.y = -sc.a;

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(sc.lean * 0.12, sc.h * 0.34, 0),
        new THREE.Vector3(sc.lean * 0.32, sc.h * 0.70, 0),
        new THREE.Vector3(sc.lean * 0.52, sc.h, 0),
      ]);
      const isYoung = sc.stage === 2;
      const stemMesh = new THREE.Mesh(
        tGeo(new THREE.TubeGeometry(curve, 12, isYoung ? 0.0065 : 0.0095, 7, false)),
        isYoung ? shootMat : stemMat
      );
      stemMesh.castShadow = castShadows;
      sGrp.add(stemMesh);

      // Swollen rhizome stem base (`củ kim tiền`)
      const bulb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.016, 8, 6)), isYoung ? shootMat : stemMat);
      bulb.scale.set(0.95, 1.35, 0.95);
      bulb.position.y = 0.014;
      sGrp.add(bulb);

      const lMat = sc.stage === 2 ? leafYoungMat : sc.stage === 1 ? leafMidMat : leafDarkMat;
      for (let p = 0; p < sc.pairs; p++) {
        const t = 0.24 + (p / Math.max(1, sc.pairs - 1)) * 0.68;
        const pt = curve.getPoint(t);
        const lScale = (0.76 + (1 - Math.abs(t - 0.55) * 1.2) * 0.32) * (isYoung ? 0.76 : 0.96);
        for (const side of [-1, 1]) {
          const lf = new THREE.Mesh(leafletGeo, lMat);
          lf.position.set(pt.x, pt.y, pt.z + side * 0.006);
          lf.scale.setScalar(lScale);
          // Opposite pairs angled naturally upward like waxy ZZ leaflets catching light
          lf.rotation.order = 'YXZ';
          lf.rotation.y = side * (Math.PI * 0.5 - 0.16) + ((idx + p) % 2) * 0.04;
          lf.rotation.x = -0.32 - (1 - t) * 0.18;
          lf.rotation.z = side * 0.18;
          lf.castShadow = castShadows;
          sGrp.add(lf);
        }
      }
      // Crisp upright terminal leaflet
      const tip = new THREE.Mesh(leafletGeo, lMat);
      tip.position.copy(curve.getPoint(0.99));
      tip.scale.setScalar(isYoung ? 0.64 : 0.78);
      tip.rotation.set(-0.25, 0, 0);
      sGrp.add(tip);

      foliageGrp.add(sGrp);
    });
    group.add(foliageGrp);

    return {
      handled: true,
      tickInteractive: (elapsed: number) => {
        foliageGrp.rotation.z = Math.sin(elapsed * 0.85) * 0.012;
      },
    };
  }

  // =========================================================================
  // 77. BỂ CÁ THỦY SINH HÌNH CHỮ NHẬT CÓ ĐÈN LED (Nature Aquarium — Gallery Grade)
  // =========================================================================
  if (kind === 'rect-aquarium') {
    const cabHex = color || '#252B34';
    const cabMat = tMat(
      new THREE.MeshStandardMaterial({
        color: cabHex,
        roughness: 0.48,
        metalness: 0.05,
      })
    );
    const doorMat = tMat(
      new THREE.MeshStandardMaterial({
        color: shadeHex(cabHex, 0.94),
        roughness: 0.42,
      })
    );
    const tankW = 0.90;
    const tankD = 0.36;
    const tankH = 0.44;
    const cabH = 0.68;

    // Exact interior glass cavity — EVERYTHING inside is mathematically clamped within these bounds!
    const glassWall = 0.008;
    const innerW = tankW - glassWall * 2 - 0.006; // 0.878
    const innerD = tankD - glassWall * 2 - 0.006; // 0.338
    const innerHW = innerW * 0.5;                 // 0.439
    const innerHD = innerD * 0.5;                 // 0.169
    const waterH = tankH - 0.030;                 // 0.410

    // Minimalist ADA-style flush cabinet stand with shadow reveal & recessed plinth
    addRoundedBox(tankW - 0.04, 0.036, tankD - 0.04, 0, 0.018, 0, darkMetalMat, 0.004, 0.002);
    addRoundedBox(tankW, cabH - 0.036, tankD, 0, 0.036 + (cabH - 0.036) * 0.5, 0, cabMat, 0.004, 0.002);
    addRoundedBox(tankW * 0.488, cabH - 0.068, 0.014, -tankW * 0.249, 0.052 + (cabH - 0.068) * 0.5, tankD * 0.5 + 0.002, doorMat, 0.003, 0.001);
    addRoundedBox(tankW * 0.488, cabH - 0.068, 0.014, tankW * 0.249, 0.052 + (cabH - 0.068) * 0.5, tankD * 0.5 + 0.002, doorMat, 0.003, 0.001);
    // Thin leveling mat
    addBox(tankW + 0.004, 0.008, tankD + 0.004, 0, cabH + 0.004, 0, tMat(new THREE.MeshStandardMaterial({ color: '#171B20', roughness: 0.92 })));

    const tankBaseY = cabH + 0.008;

    // Rich backlit underwater depth backdrop (rays + cool aqua-emerald gradient)
    const bgMat = tMat(
      new THREE.MeshBasicMaterial({ map: tTex(createAquascapeBgTex(maxAnisotropy)) })
    );
    const bgPlane = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(innerW, tankH - 0.012)), bgMat);
    bgPlane.position.set(0, tankBaseY + (tankH - 0.012) * 0.5, -innerHD + 0.002);
    group.add(bgPlane);

    // Subtle deep inner floor slab
    const floorMat = tMat(new THREE.MeshStandardMaterial({ color: '#241B14', roughness: 0.95 }));
    addBox(innerW, 0.008, innerD, 0, tankBaseY + 0.004, 0, floorMat);

    // --- SCULPTED TERRAIN (exact innerW × innerD box, ZERO poke-through!) ---
    const riverCenterX = (z: number) => Math.sin(z * 11.5) * 0.052 + z * 0.08;
    const riverHalfW = (z: number) => 0.072 - ((innerHD - z) / innerD) * 0.032; // wider at front beach, narrows toward back canyon
    const terrainHeight = (x: number, z: number) => {
      const backSlope = ((innerHD - z) / innerD); // 0 front .. 1 back
      const rx = riverCenterX(z);
      const dist = Math.abs(x - rx);
      const rw = riverHalfW(z);
      const bank = Math.max(0, Math.min(1, (dist - rw) / 0.14));
      const bankSmooth = bank * bank * (3 - 2 * bank);
      const ripple = Math.sin(x * 16 + z * 10) * 0.004 + Math.cos(x * 23 - z * 19) * 0.0025;
      // Left bank slightly taller than right for golden-ratio Iwagumi composition
      const sideBoost = x < rx ? 0.022 : 0.008;
      return 0.022 + backSlope * 0.026 + bankSmooth * (0.044 + backSlope * 0.058 + sideBoost) + ripple;
    };

    const segX = 28;
    const segZ = 12;
    const terrGeo = new THREE.PlaneGeometry(innerW, innerD, segX, segZ);
    terrGeo.rotateX(-Math.PI / 2);
    const tPos = terrGeo.attributes.position as THREE.BufferAttribute;
    const tCols = new Float32Array(tPos.count * 3);
    const soilDark = new THREE.Color('#2E241C');
    const soilWarm = new THREE.Color('#423326');
    const sandLight = new THREE.Color('#DFD1B0');
    const sandMid = new THREE.Color('#C8B48E');
    const tmpCol = new THREE.Color();

    for (let i = 0; i < tPos.count; i++) {
      const x = tPos.getX(i);
      const z = tPos.getZ(i);
      const h = terrainHeight(x, z);
      tPos.setY(i, tankBaseY + h);
      const dist = Math.abs(x - riverCenterX(z));
      const rw = riverHalfW(z);
      const blend = Math.max(0, Math.min(1, (dist - (rw - 0.014)) / 0.036));
      const noise = 0.5 + 0.5 * Math.sin(x * 41 + z * 37);
      if (blend < 1) {
        tmpCol.copy(sandLight).lerp(sandMid, noise * 0.45);
        const bankTint = tmpCol.clone().lerp(soilWarm, blend);
        tmpCol.copy(bankTint).lerp(soilDark, blend * blend * 0.55);
      } else {
        tmpCol.copy(soilDark).lerp(soilWarm, noise * 0.55);
      }
      tCols[i * 3] = tmpCol.r;
      tCols[i * 3 + 1] = tmpCol.g;
      tCols[i * 3 + 2] = tmpCol.b;
    }
    terrGeo.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
    terrGeo.computeVertexNormals();
    const terrMat = tMat(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.96,
        metalness: 0.0,
      })
    );
    const terrainMesh = new THREE.Mesh(tGeo(terrGeo), terrMat);
    group.add(terrainMesh);

    // Flush glass-hugging cross-section substrate walls around all 4 inner edges!
    const buildSkirt = (points: Array<[number, number]>) => {
      const verts: number[] = [];
      const cols: number[] = [];
      const idxs: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [x, z] = points[i];
        const h = terrainHeight(x, z);
        const dist = Math.abs(x - riverCenterX(z));
        const rw = riverHalfW(z);
        const blend = Math.max(0, Math.min(1, (dist - (rw - 0.012)) / 0.032));
        tmpCol.copy(sandMid).lerp(soilDark, blend);
        // Top vertex
        verts.push(x, tankBaseY + h, z);
        cols.push(tmpCol.r, tmpCol.g, tmpCol.b);
        // Bottom vertex flush with tank base
        verts.push(x, tankBaseY + 0.002, z);
        cols.push(tmpCol.r * 0.72, tmpCol.g * 0.72, tmpCol.b * 0.72);
        if (i < points.length - 1) {
          const a = i * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          idxs.push(a, b, c, b, d, c);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      g.setIndex(idxs);
      g.computeVertexNormals();
      const m = new THREE.Mesh(tGeo(g), tMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, side: THREE.DoubleSide })));
      group.add(m);
    };
    const frontPts: Array<[number, number]> = [];
    const backPts: Array<[number, number]> = [];
    for (let ix = 0; ix <= segX; ix++) {
      const x = -innerHW + (ix / segX) * innerW;
      frontPts.push([x, innerHD]);
      backPts.push([x, -innerHD]);
    }
    const leftPts: Array<[number, number]> = [];
    const rightPts: Array<[number, number]> = [];
    for (let iz = 0; iz <= segZ; iz++) {
      const z = -innerHD + (iz / segZ) * innerD;
      leftPts.push([-innerHW, z]);
      rightPts.push([innerHW, z]);
    }
    buildSkirt(frontPts);
    buildSkirt(backPts);
    buildSkirt(leftPts);
    buildSkirt(rightPts);

    // Subtle tiny river pebbles lining the edges of the pale sand canyon
    const pebCols = ['#8E9498', '#6B7278', '#B8B09E', '#5B6268'];
    for (let i = 0; i < 20; i++) {
      const z = -innerHD + 0.04 + (i / 19) * (innerD - 0.07);
      const side = i % 2 === 0 ? -1 : 1;
      const x = THREE.MathUtils.clamp(
        riverCenterX(z) + side * (riverHalfW(z) + 0.004 + (i % 3) * 0.008),
        -innerHW + 0.03,
        innerHW - 0.03
      );
      const py = tankBaseY + terrainHeight(x, z) + 0.002;
      const pMat = tMat(new THREE.MeshStandardMaterial({ color: pebCols[i % pebCols.length], roughness: 0.85 }));
      const peb = new THREE.Mesh(tGeo(new THREE.DodecahedronGeometry(0.009 + (i % 3) * 0.004, 1)), pMat);
      peb.scale.set(1.2, 0.58, 0.95);
      peb.position.set(x, py, z);
      peb.rotation.set(i * 0.5, i * 1.1, 0);
      group.add(peb);
    }

    // --- LAYERED SEIRYU STONE HARDCORE (angular Iwagumi crags deeply anchored in soil!) ---
    const createSeiryuGeo = (rx: number, ry: number, rz: number, seed: number) => {
      const g = new THREE.IcosahedronGeometry(1, 1);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i);
        const vy = p.getY(i);
        const vz = p.getZ(i);
        const strata = 0.86 + Math.sin(vy * 5.2 + seed) * 0.14 + Math.cos(vx * 3.8 + vz * 2.9 + seed) * 0.08;
        p.setXYZ(i, vx * rx * strata, vy * ry * (vy < 0 ? 0.65 : 1.08), vz * rz * strata);
      }
      g.computeVertexNormals();
      return g;
    };
    const rockDarkMat = tMat(new THREE.MeshStandardMaterial({ color: '#47535E', roughness: 0.88, flatShading: true }));
    const rockMidMat = tMat(new THREE.MeshStandardMaterial({ color: '#616F7A', roughness: 0.84, flatShading: true }));
    const rockLightMat = tMat(new THREE.MeshStandardMaterial({ color: '#7D8B96', roughness: 0.80, flatShading: true }));
    const rockSpecs = [
      // Left main crag trio (Oyaishi + Fukuishi + Soeishi)
      { x: -0.25, z: -0.055, rx: 0.095, ry: 0.145, rz: 0.072, tiltZ: -0.24, tiltX: 0.06, mat: rockDarkMat },
      { x: -0.15, z: -0.025, rx: 0.058, ry: 0.095, rz: 0.052, tiltZ: -0.16, tiltX: 0.12, mat: rockMidMat },
      { x: -0.34, z: -0.01, rx: 0.068, ry: 0.082, rz: 0.055, tiltZ: -0.36, tiltX: 0.05, mat: rockLightMat },
      { x: -0.21, z: 0.048, rx: 0.044, ry: 0.048, rz: 0.038, tiltZ: 0.12, tiltX: -0.08, mat: rockMidMat },
      // Right secondary crag
      { x: 0.25, z: -0.055, rx: 0.082, ry: 0.118, rz: 0.064, tiltZ: 0.22, tiltX: 0.08, mat: rockDarkMat },
      { x: 0.16, z: -0.018, rx: 0.048, ry: 0.074, rz: 0.044, tiltZ: 0.14, tiltX: 0.06, mat: rockLightMat },
      { x: 0.34, z: 0.015, rx: 0.052, ry: 0.060, rz: 0.045, tiltZ: 0.34, tiltX: -0.06, mat: rockMidMat },
      { x: 0.20, z: 0.055, rx: 0.036, ry: 0.038, rz: 0.032, tiltZ: -0.12, tiltX: 0.1, mat: rockLightMat },
    ];
    rockSpecs.forEach((rk, ri) => {
      const mesh = new THREE.Mesh(tGeo(createSeiryuGeo(rk.rx, rk.ry, rk.rz, ri * 2.1 + 0.5)), rk.mat);
      const baseH = terrainHeight(rk.x, rk.z);
      mesh.position.set(rk.x, tankBaseY + baseH + rk.ry * 0.42, rk.z);
      mesh.rotation.set(rk.tiltX, ri * 0.6, rk.tiltZ);
      group.add(mesh);
    });

    // --- TAPERED ORGANIC DRIFTWOOD SCULPTURE (stays strictly inside glass!) ---
    const woodRootMat = tMat(new THREE.MeshStandardMaterial({ color: '#5A3A20', roughness: 0.84 }));
    const driftwoodDefs = [
      {
        r0: 0.022, r1: 0.004,
        pts: [
          new THREE.Vector3(-0.34, tankBaseY + 0.08, -0.07),
          new THREE.Vector3(-0.24, tankBaseY + 0.19, -0.045),
          new THREE.Vector3(-0.11, tankBaseY + 0.26, -0.025),
          new THREE.Vector3(0.02, tankBaseY + 0.30, -0.038),
        ],
      },
      {
        r0: 0.012, r1: 0.0025,
        pts: [
          new THREE.Vector3(-0.21, tankBaseY + 0.20, -0.04),
          new THREE.Vector3(-0.13, tankBaseY + 0.18, 0.02),
          new THREE.Vector3(-0.04, tankBaseY + 0.145, 0.065),
        ],
      },
      {
        r0: 0.011, r1: 0.002,
        pts: [
          new THREE.Vector3(-0.20, tankBaseY + 0.21, -0.04),
          new THREE.Vector3(-0.18, tankBaseY + 0.295, -0.075),
          new THREE.Vector3(-0.13, tankBaseY + 0.348, -0.06),
        ],
      },
      {
        r0: 0.010, r1: 0.0025,
        pts: [
          new THREE.Vector3(-0.09, tankBaseY + 0.255, -0.025),
          new THREE.Vector3(-0.01, tankBaseY + 0.235, -0.085),
          new THREE.Vector3(0.08, tankBaseY + 0.265, -0.095),
        ],
      },
      {
        r0: 0.018, r1: 0.003,
        pts: [
          new THREE.Vector3(0.32, tankBaseY + 0.07, -0.065),
          new THREE.Vector3(0.24, tankBaseY + 0.17, -0.04),
          new THREE.Vector3(0.14, tankBaseY + 0.23, 0.005),
        ],
      },
    ];
    driftwoodDefs.forEach((dw) => {
      const c = new THREE.CatmullRomCurve3(dw.pts);
      group.add(new THREE.Mesh(tGeo(createTaperedBranchGeo(c, 16, dw.r0, dw.r1, 8)), woodRootMat));
    });

    // --- LUSH, TRUE-BOTANICAL AQUATIC FLORA (ZERO cone spikes, ZERO coin pads!) ---
    const plantSwayGroups: THREE.Group[] = [];
    const aquaLeafGeo = tGeo(createSmoothLeafGeo(0.046, 0.022, 0.006, 0.0025));
    const smallLeafGeo = tGeo(createSmoothLeafGeo(0.026, 0.016, 0.004, 0.0018));
    const bladeTallGeo = tGeo(createAquaticBladeGeo(0.24, 0.016, 0.048));
    const bladeMedGeo = tGeo(createAquaticBladeGeo(0.16, 0.013, 0.032));
    const hairGrassGeo = tGeo(createAquaticBladeGeo(0.048, 0.0055, 0.014));

    const fernMat = tMat(new THREE.MeshStandardMaterial({ color: '#2E8A3A', roughness: 0.68, side: THREE.DoubleSide }));
    const stemGreenMat = tMat(new THREE.MeshStandardMaterial({ color: '#45A946', roughness: 0.66, side: THREE.DoubleSide }));
    const stemLimeMat = tMat(new THREE.MeshStandardMaterial({ color: '#7AC94E', roughness: 0.64, side: THREE.DoubleSide }));
    const stemRedMat = tMat(new THREE.MeshStandardMaterial({ color: '#C84E48', roughness: 0.64, side: THREE.DoubleSide }));
    const mossMatA = tMat(new THREE.MeshStandardMaterial({ color: '#3E8F36', roughness: 0.90 }));
    const mossMatB = tMat(new THREE.MeshStandardMaterial({ color: '#58AA3F', roughness: 0.88 }));

    // 1. Background Vallisneria arching curved ribbon curtains (left & right corners behind rocks)
    for (let i = 0; i < 18; i++) {
      const isLeft = i < 10;
      const tIdx = isLeft ? i / 9 : (i - 10) / 7;
      const px = isLeft ? -innerHW + 0.035 + tIdx * 0.25 : innerHW - 0.035 - tIdx * 0.21;
      const pz = -innerHD + 0.025 + (i % 3) * 0.014;
      const th = terrainHeight(px, pz);
      const sg = new THREE.Group();
      sg.position.set(px, tankBaseY + th - 0.006, pz);
      const isMed = i % 3 === 0;
      const baseLen = isMed ? 0.16 : 0.24;
      const maxAllow = Math.max(0.10, waterH - 0.026 - th);
      const desired = baseLen * (0.76 + (i % 4) * 0.12);
      const blade = new THREE.Mesh(isMed ? bladeMedGeo : bladeTallGeo, i % 2 === 0 ? stemGreenMat : stemLimeMat);
      blade.scale.y = Math.min(desired, maxAllow) / baseLen;
      blade.rotation.y = (isLeft ? 0.3 : -0.3) + ((i % 3) - 1) * 0.45;
      blade.rotation.z = isLeft ? -0.14 : 0.14;
      sg.add(blade);
      group.add(sg);
      plantSwayGroups.push(sg);
    }

    // 2. Bushy Rotala & Ludwigia multi-whorl leafy stem clusters (true stacked round leaves!)
    const stemClusterSpots: Array<[number, number, number, boolean]> = [
      [-0.36, -0.10, 0.21, false],
      [-0.31, -0.115, 0.24, false],
      [-0.22, -0.125, 0.26, true],
      [-0.16, -0.12, 0.22, true],
      [-0.11, -0.13, 0.18, true],
      [0.14, -0.125, 0.20, true],
      [0.20, -0.12, 0.24, true],
      [0.28, -0.115, 0.23, false],
      [0.35, -0.10, 0.20, false],
      [0.38, -0.075, 0.16, false],
    ];
    stemClusterSpots.forEach(([sx, sz, rawSh, isRed], ci) => {
      const sg = new THREE.Group();
      const th = terrainHeight(sx, sz);
      const sh = Math.min(rawSh, Math.max(0.11, waterH - 0.036 - th));
      const baseY = tankBaseY + th - 0.008;
      sg.position.set(sx, baseY, sz);
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.sin(ci) * 0.012, sh * 0.5, 0.008),
        new THREE.Vector3(Math.cos(ci) * 0.016, sh, 0.014),
      ]);
      sg.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(stemCurve, 6, 0.0022, 4, false)), isRed ? stemRedMat : stemGreenMat));
      const leafMat = isRed ? stemRedMat : ci % 2 === 0 ? stemLimeMat : stemGreenMat;
      for (let w = 1; w <= 6; w++) {
        const pt = stemCurve.getPoint(w / 6.3);
        const leavesInWhorl = 3;
        for (let l = 0; l < leavesInWhorl; l++) {
          const la = (l / leavesInWhorl) * Math.PI * 2 + w * 0.9;
          const lf = new THREE.Mesh(smallLeafGeo, leafMat);
          lf.position.copy(pt);
          lf.rotation.set(0.35 + (w / 6) * 0.2, la, 0);
          lf.scale.setScalar(0.85 + (w / 6) * 0.25);
          sg.add(lf);
        }
      }
      group.add(sg);
      plantSwayGroups.push(sg);
    });

    // 3. Lush Anubias & Java Fern rosettes nestled in rock & driftwood joints
    const rosetteSpots: Array<[number, number, number]> = [
      [-0.23, 0.145, -0.025], [-0.16, 0.115, 0.015], [-0.28, 0.105, 0.025],
      [-0.12, 0.215, -0.032], [0.18, 0.115, -0.018], [0.27, 0.125, 0.008],
      [0.31, 0.088, 0.038],
    ];
    rosetteSpots.forEach(([ax, ay, az], ai) => {
      const rg = new THREE.Group();
      rg.position.set(ax, tankBaseY + ay, az);
      for (let li = 0; li < 6; li++) {
        const la = (li / 6) * Math.PI * 2 + ai * 0.7;
        const lf = new THREE.Mesh(aquaLeafGeo, li % 3 === 0 ? stemGreenMat : fernMat);
        lf.rotation.set(-0.22 - (li % 2) * 0.28, la, 0);
        lf.scale.setScalar(0.82 + (li % 3) * 0.16);
        rg.add(lf);
      }
      group.add(rg);
    });

    // 4. Organic Java Moss cushions clinging gently to driftwood & rock shoulders
    const mossSpots: Array<[number, number, number, number]> = [
      [-0.24, 0.19, -0.04, 0.022], [-0.19, 0.22, -0.03, 0.020],
      [-0.14, 0.25, -0.025, 0.018], [-0.30, 0.11, -0.02, 0.024],
      [0.24, 0.165, -0.035, 0.021], [0.18, 0.20, -0.01, 0.018],
    ];
    mossSpots.forEach(([mx, my, mz, mr], mi) => {
      for (let k = 0; k < 4; k++) {
        const a = k * 1.6 + mi;
        const m = new THREE.Mesh(tGeo(new THREE.DodecahedronGeometry(mr * (0.72 + (k % 2) * 0.22), 1)), (mi + k) % 2 === 0 ? mossMatA : mossMatB);
        m.scale.set(1.25, 0.62, 1.05);
        m.position.set(mx + Math.cos(a) * mr * 0.65, tankBaseY + my + (k % 2) * 0.006, mz + Math.sin(a) * mr * 0.55);
        group.add(m);
      }
    });

    // 5. Dense delicate Dwarf Hairgrass tufts hugging the left & right foreground soil banks!
    const grassCount = 54;
    const grassInst = new THREE.InstancedMesh(hairGrassGeo, stemLimeMat, grassCount);
    const gDummy = new THREE.Object3D();
    const gCol = new THREE.Color();
    let gPlaced = 0;
    for (let i = 0; i < 120 && gPlaced < grassCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -0.02 + (((i * 37) % 100) / 100) * (innerHD - 0.008);
      const minX = riverHalfW(z) + 0.018;
      const spanX = innerHW - 0.03 - minX;
      if (spanX <= 0.02) continue;
      const x = side * (minX + (((i * 53) % 100) / 100) * spanX) + riverCenterX(z) * 0.35;
      if (Math.abs(x) > innerHW - 0.022) continue;
      const y = tankBaseY + terrainHeight(x, z) - 0.004;
      gDummy.position.set(x, y, z);
      gDummy.rotation.set(0.08, (i * 2.1) % (Math.PI * 2), (side * 0.14));
      gDummy.scale.setScalar(0.68 + (i % 5) * 0.15);
      gDummy.updateMatrix();
      grassInst.setMatrixAt(gPlaced, gDummy.matrix);
      gCol.set(gPlaced % 3 === 0 ? '#E4F7CE' : gPlaced % 2 === 0 ? '#BCE2A2' : '#96CC7E');
      grassInst.setColorAt(gPlaced, gCol);
      gPlaced++;
    }
    grassInst.count = gPlaced;
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
    group.add(grassInst);

    // Clear Glass Lily Pipe outflow arcing cleanly inside back-left rim
    const glassPipeMat = tMat(new THREE.MeshPhysicalMaterial({ color: '#E8F8FF', transparent: true, opacity: 0.44, roughness: 0.08, clearcoat: 0.9 }));
    const lilyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-innerHW + 0.025, tankBaseY + tankH - 0.12, -innerHD + 0.025),
      new THREE.Vector3(-innerHW + 0.025, tankBaseY + tankH + 0.026, -innerHD + 0.025),
      new THREE.Vector3(-innerHW + 0.068, tankBaseY + tankH + 0.026, -innerHD + 0.055),
      new THREE.Vector3(-innerHW + 0.095, tankBaseY + tankH - 0.065, -innerHD + 0.072),
    ]);
    group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(lilyCurve, 14, 0.0075, 8, false)), glassPipeMat));

    // --- STREAMLINED SCULPTED SWIMMING FISH (6 Neon Tetras + 2 Angelfish + 1 Honey Gourami) ---
    const fishes: Array<{ grp: THREE.Group; tail: THREE.Mesh; phase: number; speed: number; radX: number; yBase: number; zBase: number }> = [];
    const buildFish = (opts: { body: string; stripe?: string; fin: string; len: number; h: number; isAngel?: boolean }) => {
      const fg = new THREE.Group();
      const bMat = tMat(new THREE.MeshStandardMaterial({ color: opts.body, emissive: opts.body, emissiveIntensity: 0.22, roughness: 0.34 }));
      const fMat = tMat(new THREE.MeshStandardMaterial({ color: opts.fin, transparent: true, opacity: 0.78, roughness: 0.3, side: THREE.DoubleSide }));
      const bodyGeo = tGeo(new THREE.SphereGeometry(opts.len * 0.5, 12, 9));
      bodyGeo.scale(1.0, opts.h / opts.len, 0.30);
      const body = new THREE.Mesh(bodyGeo, bMat);
      fg.add(body);
      if (opts.stripe) {
        const sMat = tMat(new THREE.MeshBasicMaterial({ color: opts.stripe }));
        const stripe = new THREE.Mesh(tGeo(new THREE.BoxGeometry(opts.len * 0.62, opts.h * 0.16, opts.len * 0.165)), sMat);
        stripe.position.set(opts.len * 0.04, opts.h * 0.08, 0);
        fg.add(stripe);
      }
      // Subtle glossy eye dots
      const eyeMat = tMat(new THREE.MeshBasicMaterial({ color: '#11161C' }));
      for (const ez of [-1, 1]) {
        const eye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(opts.len * 0.055, 6, 5)), eyeMat);
        eye.position.set(opts.len * 0.34, opts.h * 0.10, ez * opts.len * 0.115);
        fg.add(eye);
      }
      // Forked fan tail built as smooth triangle shape
      const tailShape = new THREE.Shape();
      tailShape.moveTo(0, 0);
      tailShape.quadraticCurveTo(-opts.len * 0.32, opts.h * 0.42, -opts.len * 0.38, opts.h * 0.36);
      tailShape.quadraticCurveTo(-opts.len * 0.18, 0, -opts.len * 0.38, -opts.h * 0.36);
      tailShape.quadraticCurveTo(-opts.len * 0.32, -opts.h * 0.42, 0, 0);
      const tail = new THREE.Mesh(tGeo(new THREE.ShapeGeometry(tailShape, 5)), fMat);
      tail.position.x = -opts.len * 0.44;
      fg.add(tail);

      if (opts.isAngel) {
        // Tall graceful swept dorsal & anal ribbons
        const finShape = new THREE.Shape();
        finShape.moveTo(opts.len * 0.12, 0);
        finShape.quadraticCurveTo(-opts.len * 0.15, opts.h * 0.85, -opts.len * 0.42, opts.h * 1.15);
        finShape.quadraticCurveTo(-opts.len * 0.25, opts.h * 0.42, -opts.len * 0.34, 0);
        const dorsal = new THREE.Mesh(tGeo(new THREE.ShapeGeometry(finShape, 6)), fMat);
        dorsal.position.y = opts.h * 0.36;
        const ventral = dorsal.clone();
        ventral.scale.y = -1;
        ventral.position.y = -opts.h * 0.36;
        fg.add(dorsal, ventral);
      }
      return { fg, tail };
    };

    const fishDefs = [
      { body: '#D8F2FF', stripe: '#00E5FF', fin: '#FF3E55', len: 0.036, h: 0.013, radX: 0.24, y: 0.19, z: 0.03, speed: 0.56 },
      { body: '#D8F2FF', stripe: '#00E5FF', fin: '#FF3E55', len: 0.034, h: 0.012, radX: 0.23, y: 0.205, z: 0.01, speed: 0.56 },
      { body: '#D8F2FF', stripe: '#00E5FF', fin: '#FF3E55', len: 0.035, h: 0.013, radX: 0.25, y: 0.178, z: 0.04, speed: 0.56 },
      { body: '#D8F2FF', stripe: '#00E5FF', fin: '#FF3E55', len: 0.033, h: 0.012, radX: 0.22, y: 0.218, z: 0.02, speed: 0.56 },
      { body: '#D8F2FF', stripe: '#00E5FF', fin: '#FF3E55', len: 0.034, h: 0.012, radX: 0.24, y: 0.188, z: -0.01, speed: 0.56 },
      { body: '#F8F4EA', stripe: '#2B323A', fin: '#ECE4D2', len: 0.052, h: 0.044, isAngel: true, radX: 0.18, y: 0.28, z: -0.02, speed: 0.32 },
      { body: '#FFE09E', stripe: '#D69A42', fin: '#FFF0CC', len: 0.046, h: 0.040, isAngel: true, radX: 0.16, y: 0.24, z: 0.04, speed: 0.35 },
      { body: '#FF9844', stripe: '#FFD466', fin: '#FFB86C', len: 0.040, h: 0.020, radX: 0.21, y: 0.255, z: -0.045, speed: 0.44 },
    ];
    fishDefs.forEach((fd, i) => {
      const { fg, tail } = buildFish(fd);
      group.add(fg);
      fishes.push({
        grp: fg,
        tail,
        phase: i < 5 ? i * 0.26 : i * 1.6,
        speed: fd.speed,
        radX: Math.min(fd.radX, innerHW - 0.08),
        yBase: tankBaseY + fd.y,
        zBase: THREE.MathUtils.clamp(fd.z, -innerHD + 0.06, innerHD - 0.05),
      });
    });

    // Delicate rising CO2 micro-bubbles from right corner glass diffuser
    const bubbleMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.62 }));
    const bubbles: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0036, 5, 4)), bubbleMat);
      group.add(b);
      bubbles.push(b);
    }

    // Translucent aqua water volume tint recessed strictly inside the glass
    const waterTintMat = tMat(
      new THREE.MeshBasicMaterial({
        color: '#5CCCE6',
        transparent: true,
        opacity: 0.10,
        depthWrite: false,
      })
    );
    const waterBlock = new THREE.Mesh(tGeo(new THREE.BoxGeometry(innerW, waterH - 0.01, innerD)), waterTintMat);
    waterBlock.position.set(0, tankBaseY + waterH * 0.5, 0);
    waterBlock.renderOrder = 1;
    group.add(waterBlock);

    // Rimless ultra-clear low-iron glass outer pane (ZERO corner bars, ZERO top brace!)
    const glassMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#E6F9FF',
        transparent: true,
        opacity: 0.12,
        roughness: 0.04,
        clearcoat: 0.85,
        depthWrite: false,
      })
    );
    const glassBox = new THREE.Mesh(tGeo(new THREE.BoxGeometry(tankW, tankH, tankD)), glassMat);
    glassBox.position.set(0, tankBaseY + tankH * 0.5, 0);
    glassBox.renderOrder = 2;
    group.add(glassBox);

    // Thin emerald-tinted polished glass corner seams (signature ADA rimless aesthetic)
    const seamMat = tMat(new THREE.MeshBasicMaterial({ color: '#8ED6CF', transparent: true, opacity: 0.52 }));
    for (const sx of [-tankW * 0.5, tankW * 0.5]) {
      for (const sz of [-tankD * 0.5, tankD * 0.5]) {
        const seam = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.0032, tankH, 0.0032)), seamMat);
        seam.position.set(sx, tankBaseY + tankH * 0.5, sz);
        group.add(seam);
      }
    }

    // Crisp shimmering water surface meniscus
    const waterTopMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#D0F6FF', transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    const waterTop = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(innerW, innerD)), waterTopMat);
    waterTop.rotation.x = -Math.PI / 2;
    waterTop.position.set(0, tankBaseY + waterH, 0);
    group.add(waterTop);

    // Floating ultra-slim anodized aluminum LED bar on whisper-thin corner wire risers
    const ledBarY = tankBaseY + tankH + 0.115;
    for (const lx of [-tankW * 0.495, tankW * 0.495]) {
      const clamp = addBox(0.014, 0.018, 0.024, lx, tankBaseY + tankH - 0.002, 0, chromeMat);
      clamp.castShadow = false;
      const rod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0026, 0.0026, 0.118, 6)), chromeMat);
      rod.position.set(lx, tankBaseY + tankH + 0.058, 0);
      group.add(rod);
    }
    addRoundedBox(tankW - 0.02, 0.011, 0.052, 0, ledBarY, 0, chromeMat, 0.004, 0.002);
    const ledStripMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        emissive: '#B8F0FF',
        emissiveIntensity: 1.45,
        roughness: 0.2,
      })
    );
    const strip = addBox(tankW - 0.06, 0.005, 0.032, 0, ledBarY - 0.006, 0, ledStripMat);
    strip.castShadow = false;

    let isLit = true;
    const setLampLit = (lit: boolean) => {
      isLit = lit;
      ledStripMat.emissiveIntensity = lit ? 1.45 : 0.0;
      bgMat.color.set(lit ? '#FFFFFF' : '#3C5462');
      waterTopMat.opacity = lit ? 0.24 : 0.08;
      waterTintMat.opacity = lit ? 0.10 : 0.04;
    };

    return {
      handled: true,
      setLampLit,
      tickInteractive: (elapsed: number) => {
        fishes.forEach((f, fi) => {
          const t = elapsed * f.speed + f.phase;
          const x = Math.sin(t) * f.radX;
          const dx = Math.cos(t) * f.radX;
          f.grp.position.set(x, f.yBase + Math.sin(t * 2.1 + fi) * 0.012, f.zBase + Math.cos(t * 0.85) * 0.022);
          f.grp.rotation.y = dx >= 0 ? 0 : Math.PI;
          f.tail.rotation.y = Math.sin(elapsed * 8.5 + fi) * 0.28;
        });
        bubbles.forEach((b, i) => {
          const t = (elapsed * 0.42 + i * 0.13) % 1;
          b.position.set(0.32 + Math.sin(elapsed * 3.8 + i) * 0.010, tankBaseY + 0.08 + t * (waterH - 0.09), -0.06);
        });
        plantSwayGroups.forEach((sg, i) => {
          sg.rotation.z = Math.sin(elapsed * 1.25 + i * 0.65) * 0.032;
        });
        if (isLit) {
          ledStripMat.emissiveIntensity = 1.40 + Math.sin(elapsed * 1.8) * 0.10;
        }
      },
    };
  }

  // =========================================================================
  // 78. BỂ CÁ TRÒN ĐỂ BÀN (CÁ BETTA / CÁ VÀNG — ULTRA DETAILED)
  // =========================================================================
  if (kind === 'desktop-fish-bowl') {
    // Carved hollowed walnut ring base with chamfered foot rim
    const standOuter = new THREE.Mesh(
      tGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.056, 0),
            new THREE.Vector2(0.092, 0),
            new THREE.Vector2(0.088, 0.014),
            new THREE.Vector2(0.078, 0.028),
            new THREE.Vector2(0.068, 0.028),
            new THREE.Vector2(0.062, 0.016),
            new THREE.Vector2(0.056, 0),
          ],
          28
        )
      ),
      walnutMat
    );
    standOuter.castShadow = castShadows;
    group.add(standOuter);

    const bowlY = 0.126;
    const bowlR = 0.118;

    // Layered white quartz sand bed + smooth river pebbles
    const sandMat = tMat(new THREE.MeshStandardMaterial({ color: '#EDE2CB', roughness: 0.92 }));
    const sand = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(bowlR - 0.014, 22, 12, 0, Math.PI * 2, Math.PI * 0.67, Math.PI * 0.33)),
      sandMat
    );
    sand.position.y = bowlY;
    group.add(sand);
    const pebColors = ['#8F9498', '#C6BBA6', '#697074', '#E2D8C4'];
    for (let i = 0; i < 10; i++) {
      const a = i * 2.39996;
      const rr = 0.022 + (i % 4) * 0.014;
      const pb = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009 + (i % 2) * 0.003, 7, 5)), tMat(new THREE.MeshStandardMaterial({ color: pebColors[i % pebColors.length], roughness: 0.52 })));
      pb.scale.set(1.2, 0.55, 0.9);
      pb.position.set(Math.cos(a) * rr, 0.058 + (rr > 0.05 ? 0.008 : 0), Math.sin(a) * rr);
      group.add(pb);
    }

    // Mini Seiryu stones, curving driftwood twig, glossy Anubias leaves & marimo moss ball!
    const miniRockMat = tMat(new THREE.MeshStandardMaterial({ color: '#586268', roughness: 0.82, flatShading: true }));
    for (const [rx, ry, rz, sx, sy, sz] of [
      [-0.032, 0.072, -0.024, 0.032, 0.046, 0.024],
      [-0.010, 0.064, -0.036, 0.022, 0.030, 0.020],
      [0.036, 0.060, -0.018, 0.020, 0.022, 0.018],
    ] as const) {
      const r = new THREE.Mesh(tGeo(new THREE.OctahedronGeometry(0.62, 1)), miniRockMat);
      r.scale.set(sx, sy, sz);
      r.position.set(rx, ry, rz);
      r.rotation.set(0.2, rx * 20, -0.25);
      group.add(r);
    }
    const twig = new THREE.Mesh(
      tGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.045, 0.065, -0.028),
            new THREE.Vector3(-0.015, 0.105, -0.030),
            new THREE.Vector3(0.025, 0.145, -0.020),
          ]),
          10,
          0.0045,
          6,
          false
        )
      ),
      tMat(new THREE.MeshStandardMaterial({ color: '#6E4A2E', roughness: 0.82 }))
    );
    group.add(twig);

    const moss = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 10, 8)), tMat(new THREE.MeshStandardMaterial({ color: '#3F8E44', roughness: 0.94 })));
    moss.position.set(0.036, 0.064, 0.022);
    const leafGeo = tGeo(createMoneyLeafletGeo(0.034, 0.018));
    const anubiasMat = tMat(new THREE.MeshPhysicalMaterial({ color: '#2F8A44', roughness: 0.32, clearcoat: 0.4, side: THREE.DoubleSide }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lf = new THREE.Mesh(leafGeo, anubiasMat);
      lf.position.set(-0.028 + Math.cos(a) * 0.016, 0.088 + (i % 2) * 0.014, -0.022 + Math.sin(a) * 0.016);
      lf.rotation.set(0.55 + (i % 3) * 0.2, a, 0.2);
      group.add(lf);
    }
    group.add(moss);

    // Sculpted Halfmoon Betta with shimmering iridescent body, billowing fan tail, dorsal & ventral fins!
    const fishGrp = new THREE.Group();
    const fCol = color || '#FF5438';
    const finCol = shadeHex(fCol, 1.24);
    const fishMat = tMat(new THREE.MeshPhysicalMaterial({ color: fCol, emissive: fCol, emissiveIntensity: 0.24, roughness: 0.20, clearcoat: 0.85 }));
    const tailMat = tMat(new THREE.MeshStandardMaterial({ color: finCol, emissive: finCol, emissiveIntensity: 0.16, transparent: true, opacity: 0.78, side: THREE.DoubleSide }));

    const fBody = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 12, 8)), fishMat);
    fBody.scale.set(1.55, 0.82, 0.42);
    // Flowing translucent Halfmoon tail fan (2 overlapping ruffled sheets!)
    const fTailA = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.032, 16, Math.PI * 0.58, Math.PI * 0.84)), tailMat);
    fTailA.position.set(-0.012, 0, 0);
    const fTailB = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.029, 14, Math.PI * 0.62, Math.PI * 0.76)), tailMat);
    fTailB.position.set(-0.012, 0.002, 0.002);
    fTailB.rotation.y = 0.22;
    // Tall billowing dorsal & lower anal fins
    const dorsal = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.018, 10, 0.2, Math.PI * 0.68)), tailMat);
    dorsal.position.set(-0.004, 0.008, 0);
    dorsal.rotation.z = 0.45;
    const analFin = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.020, 10, Math.PI * 1.15, Math.PI * 0.65)), tailMat);
    analFin.position.set(-0.004, -0.008, 0);
    analFin.rotation.z = -0.25;
    // Tiny dark glossy fish eyes
    const eyeMat = tMat(new THREE.MeshBasicMaterial({ color: '#111418' }));
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0022, 6, 5)), eyeMat);
      eye.position.set(0.015, 0.003, s * 0.0048);
      fishGrp.add(eye);
    }
    fishGrp.add(fBody, fTailA, fTailB, dorsal, analFin);
    group.add(fishGrp);

    // Water surface disc + tiny floating duckweed leaves
    const waterTopMat = tMat(new THREE.MeshBasicMaterial({ color: '#AEEBFF', transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
    const waterDisc = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.094, 28)), waterTopMat);
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.y = 0.194;
    group.add(waterDisc);
    const dwMat = tMat(new THREE.MeshBasicMaterial({ color: '#5AC458' }));
    for (let i = 0; i < 8; i++) {
      const a = i * 2.1;
      const rr = 0.045 + (i % 3) * 0.014;
      const dw = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.0045 + (i % 2) * 0.002, 6)), dwMat);
      dw.rotation.x = -Math.PI / 2;
      dw.position.set(Math.cos(a) * rr, 0.1955, Math.sin(a) * rr);
      group.add(dw);
    }

    // Ultra-clear hand-blown crystal open-top glass bowl with smooth rolled lip
    const glassMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: '#E2F8FF',
        transparent: true,
        opacity: 0.22,
        roughness: 0.03,
        clearcoat: 1.0,
        depthWrite: false,
      })
    );
    const glass = new THREE.Mesh(tGeo(new THREE.SphereGeometry(bowlR, 28, 22, 0, Math.PI * 2, 0.56, Math.PI - 0.88)), glassMat);
    glass.position.y = bowlY;
    glass.renderOrder = 2;
    const lip = new THREE.Mesh(tGeo(new THREE.TorusGeometry(Math.sin(0.56) * bowlR, 0.0048, 8, 32)), tMat(new THREE.MeshPhysicalMaterial({ color: '#D4F4FF', transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1.0 })));
    lip.rotation.x = Math.PI / 2;
    lip.position.y = bowlY + Math.cos(0.56) * bowlR;
    group.add(glass, lip);

    return {
      handled: true,
      tickInteractive: (elapsed: number) => {
        const a = elapsed * 0.72;
        fishGrp.position.set(Math.cos(a) * 0.044, 0.136 + Math.sin(elapsed * 1.8) * 0.014, Math.sin(a) * 0.044);
        fishGrp.rotation.y = -a + Math.PI * 0.5;
        fTailA.rotation.y = Math.sin(elapsed * 6.5) * 0.26;
        fTailB.rotation.y = -Math.sin(elapsed * 6.5 + 0.5) * 0.22;
      },
    };
  }

  // =========================================================================
  // 79. NHÀ CÂY LEO CHO MÈO (CAT TREE) NHIỀU TẦNG
  // =========================================================================
  if (kind === 'cat-tree-tower') {
    const plushMat = tMat(
      new THREE.MeshStandardMaterial({
        color: color || '#EDE2D2',
        roughness: 0.96,
      })
    );
    const trimMat = tMat(
      new THREE.MeshStandardMaterial({
        color: shadeHex(color || '#EDE2D2', 0.84),
        roughness: 0.94,
      })
    );
    const sisalMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createSisalRopeTex(maxAnisotropy)),
        roughness: 0.92,
      })
    );

    // Wide weighted plush floor base plate
    addRoundedBox(0.64, 0.042, 0.52, 0, 0.021, 0, plushMat, 0.036, 0.006);

    // 4 Vertical sisal-rope scratching posts
    const postSpecs = [
      { x: -0.18, z: -0.08, h: 0.56 },
      { x: 0.18, z: -0.08, h: 0.92 },
      { x: -0.14, z: 0.12, h: 0.42 },
      { x: 0.14, z: 0.12, h: 0.42 },
    ];
    postSpecs.forEach((p) => {
      const post = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.042, 0.042, p.h, 16)), sisalMat);
      post.position.set(p.x, 0.042 + p.h * 0.5, p.z);
      post.castShadow = castShadows;
      group.add(post);
    });

    // Enclosed cozy plush cat cave cubby (left bottom level)
    addRoundedBox(0.32, 0.30, 0.28, -0.13, 0.19, -0.04, plushMat, 0.026, 0.006);
    const archHoleMat = tMat(new THREE.MeshStandardMaterial({ color: '#2B221B', roughness: 0.95 }));
    const hole = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.085, 18)), archHoleMat);
    hole.position.set(-0.13, 0.18, 0.104);
    group.add(hole);
    // Cute cat-ear silhouette tabs framing cubby
    for (const ex of [-0.21, -0.05]) {
      const ear = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.034, 0.052, 4)), trimMat);
      ear.position.set(ex, 0.36, -0.04);
      ear.rotation.y = Math.PI * 0.25;
      group.add(ear);
    }

    // Slanted climbing ramp ladder on right front
    const ramp = new THREE.Group();
    ramp.position.set(0.16, 0.25, 0.14);
    ramp.rotation.x = -0.66;
    addRoundedBox(0.16, 0.024, 0.46, 0, 0, 0, trimMat, 0.012, 0.003, ramp);
    for (let i = -2; i <= 2; i++) {
      addBox(0.14, 0.012, 0.022, 0, 0.014, i * 0.082, sisalMat, ramp);
    }
    group.add(ramp);

    // Mid-level lounge platform + cozy hammock basket
    addRoundedBox(0.40, 0.038, 0.34, 0.10, 0.48, -0.02, plushMat, 0.03, 0.005);
    const hammock = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(0.125, 18, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)),
      trimMat
    );
    hammock.scale.y = 0.72;
    hammock.position.set(-0.22, 0.62, 0.06);
    group.add(hammock);
    const hRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.125, 0.018, 8, 22)), plushMat);
    hRim.rotation.x = Math.PI / 2;
    hRim.position.set(-0.22, 0.62, 0.06);
    group.add(hRim);

    // Upper sisal post supporting top crown perch
    const topPost = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.34, 16)), sisalMat);
    topPost.position.set(0.18, 1.12, -0.08);
    group.add(topPost);

    // Top-level round plush crown perch bed
    const topBed = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.195, 0.185, 0.042, 24)), plushMat);
    topBed.position.set(0.18, 1.29, -0.08);
    topBed.castShadow = castShadows;
    const topRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.182, 0.038, 10, 26)), trimMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.set(0.18, 1.325, -0.08);
    group.add(topBed, topRim);

    // Cute miniature curled-up sleeping calico/orange cat tucked on top perch!
    const catGrp = new THREE.Group();
    catGrp.position.set(0.17, 1.325, -0.07);
    const catFurMat = tMat(new THREE.MeshStandardMaterial({ color: '#E89B54', roughness: 0.88 }));
    const catWhiteMat = tMat(new THREE.MeshStandardMaterial({ color: '#FAF6F0', roughness: 0.9 }));
    const cBody = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.082, 12, 10)), catFurMat);
    cBody.scale.set(1.25, 0.68, 1.0);
    const cHead = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.056, 12, 10)), catFurMat);
    cHead.position.set(0.068, 0.034, 0.042);
    const cMuzzle = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.024, 8, 6)), catWhiteMat);
    cMuzzle.position.set(0.11, 0.024, 0.058);
    for (const ez of [0.02, 0.064]) {
      const ear = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.018, 0.036, 4)), catFurMat);
      ear.position.set(0.062, 0.085, ez);
      catGrp.add(ear);
    }
    catGrp.add(cBody, cHead, cMuzzle);
    group.add(catGrp);

    // Swaying dangling pom-pom string toy hanging under upper platform
    const toyGrp = new THREE.Group();
    toyGrp.position.set(-0.02, 0.96, 0.08);
    const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0025, 0.0025, 0.19, 6)), sisalMat);
    cord.position.y = -0.095;
    const pom = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.028, 10, 8)), tMat(new THREE.MeshStandardMaterial({ color: '#F08CA4', roughness: 0.96 })));
    pom.position.y = -0.19;
    toyGrp.add(cord, pom);
    group.add(toyGrp);

    // Secondary platform holding toy mount
    addRoundedBox(0.32, 0.034, 0.28, 0.06, 0.96, -0.02, plushMat, 0.028, 0.005);

    return {
      handled: true,
      tickInteractive: (elapsed: number) => {
        toyGrp.rotation.z = Math.sin(elapsed * 2.1) * 0.16;
        catGrp.scale.y = 1.0 + Math.sin(elapsed * 1.4) * 0.035;
      },
    };
  }

  // =========================================================================
  // 85. CÂY QUẤT TẾT SAI TRĨU QUẢ VÀNG CHẬU GỐM (Lush Cozy 3D Stylized Rebuild)
  // =========================================================================
  if (kind === 'tet-kumquat-tree') {
    const potHex = color || '#C23426';
    const potMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: potHex, roughness: 0.28, clearcoat: 0.45 })
    );
    const goldMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#E4BA52', roughness: 0.28, metalness: 0.82 })
    );
    const redSilkMat = tMat(new THREE.MeshStandardMaterial({ color: '#D62020', roughness: 0.48 }));
    const barkMat = tMat(new THREE.MeshStandardMaterial({ color: '#784E2E', roughness: 0.88 }));
    const soilMat = tMat(new THREE.MeshStandardMaterial({ color: '#3B281B', roughness: 0.96 }));
    const pebbleLightMat = tMat(new THREE.MeshStandardMaterial({ color: '#D8CFC0', roughness: 0.82 }));
    const pebbleSageMat = tMat(new THREE.MeshStandardMaterial({ color: '#7C9368', roughness: 0.88 }));

    // Rich sunlit botanical palette — pure FrontSide closed 3D volumes (ZERO black backfaces, ZERO white glare!)
    const canopyDeepMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#2F7D33', roughness: 0.78, metalness: 0.0 })
    );
    const canopyMidMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#3E963B', roughness: 0.76, metalness: 0.0 })
    );
    const canopyBrightMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#58B044', roughness: 0.74, metalness: 0.0 })
    );
    const leafSolidMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.72, metalness: 0.0 })
    );

    const fruitTangerineMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#FF7B14', roughness: 0.40, metalness: 0.0 })
    );
    const fruitAmberMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#FFB018', roughness: 0.38, metalness: 0.0 })
    );
    const fruitYellowMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#FFD12A', roughness: 0.38, metalness: 0.0 })
    );
    const fruitLimeMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#7CC636', roughness: 0.42, metalness: 0.0 })
    );
    const blossomMat = tMat(new THREE.MeshStandardMaterial({ color: '#FFFDF6', roughness: 0.58 }));
    const calyxMat = tMat(new THREE.MeshStandardMaterial({ color: '#266126', roughness: 0.76 }));

    // Hollow sculpted glazed ceramic Tết planter with rolled rim sitting on stepped walnut saucer
    const saucer = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.190, 0.202, 0.022, 28)), walnutMat);
    saucer.position.y = 0.011;
    const potProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.130, 0),
      new THREE.Vector2(0.166, 0.068),
      new THREE.Vector2(0.194, 0.162),
      new THREE.Vector2(0.200, 0.242),
      new THREE.Vector2(0.212, 0.262),
      new THREE.Vector2(0.194, 0.276),
      new THREE.Vector2(0.176, 0.258),
      new THREE.Vector2(0.170, 0.216),
    ];
    const pot = new THREE.Mesh(tGeo(new THREE.LatheGeometry(potProfile, 30)), potMat);
    pot.position.y = 0.022;
    pot.castShadow = castShadows;
    pot.receiveShadow = castShadows;
    const rimGold = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.198, 0.0052, 6, 36)), goldMat);
    rimGold.rotation.x = Math.PI / 2;
    rimGold.position.y = 0.293;
    const waistGold = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.196, 0.0038, 6, 36)), goldMat);
    waistGold.rotation.x = Math.PI / 2;
    waistGold.position.y = 0.202;

    // Neat festive red silk waist band & bow on pot front
    const sash = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.194, 0.0058, 6, 36)), redSilkMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.234;
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.019, 10, 7)), redSilkMat);
      loop.scale.set(1.25, 0.62, 0.42);
      loop.position.set(s * 0.021, 0.234, 0.198);
      loop.rotation.z = s * -0.22;
      const tail = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.010, 0.054, 0.003)), redSilkMat);
      tail.position.set(s * 0.013, 0.200, 0.200);
      tail.rotation.z = s * 0.22;
      group.add(loop, tail);
    }
    const knot = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0095, 8, 6)), redSilkMat);
    knot.position.set(0, 0.234, 0.202);

    // Clean recessed dark potting soil bed decorated with tasteful white & sage garden pebbles
    const soilY = 0.264;
    const soil = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.172, 24, 10)), soilMat);
    soil.scale.set(1, 0.12, 1);
    soil.position.y = soilY - 0.004;
    group.add(saucer, pot, rimGold, waistGold, sash, knot, soil);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996;
      const rr = 0.068 + ((i * 17) % 10) * 0.009;
      const peb = new THREE.Mesh(
        tGeo(new THREE.SphereGeometry(0.010 + (i % 3) * 0.0035, 8, 6)),
        i % 3 === 0 ? pebbleSageMat : pebbleLightMat
      );
      peb.scale.set(1.2, 0.50, 0.95);
      peb.position.set(Math.cos(a) * rr, soilY + 0.013 + (1 - rr / 0.18) * 0.006, Math.sin(a) * rr);
      peb.rotation.y = a;
      group.add(peb);
    }

    // Sturdy warm curving woody trunk with subtle flared roots + two supporting lower forks
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, soilY - 0.004, 0),
      new THREE.Vector3(0.014, soilY + 0.12, 0.008),
      new THREE.Vector3(-0.008, soilY + 0.28, -0.005),
      new THREE.Vector3(0.004, soilY + 0.48, 0.002),
      new THREE.Vector3(0, soilY + 0.64, 0),
    ]);
    const mainTrunk = new THREE.Mesh(tGeo(createTaperedBranchGeo(trunkCurve, 12, 0.030, 0.011, 10)), barkMat);
    mainTrunk.castShadow = castShadows;
    group.add(mainTrunk);
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI * 0.5) + 0.35;
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, soilY + 0.052, 0),
        new THREE.Vector3(Math.cos(a) * 0.044, soilY + 0.022, Math.sin(a) * 0.044),
        new THREE.Vector3(Math.cos(a) * 0.072, soilY + 0.002, Math.sin(a) * 0.072),
      ]);
      group.add(new THREE.Mesh(tGeo(createTaperedBranchGeo(rCurve, 6, 0.012, 0.005, 6)), barkMat));
    }

    // Helper mapping normalized height (0 bottom skirt .. 1 crown tip) to classic manicured conical Tết radius
    const canopyCenterY = soilY + 0.16; // canopy starts gracefully above pot rim showing sturdy trunk
    const canopyHeight = 0.56;
    const canopyRadiusAt = (u: number) => {
      // Soft rounded teardrop-cone (widest gently near u = 0.20, tapering smoothly to rounded crown!)
      const env = Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI * 0.5);
      return (1 - Math.pow(u, 1.18)) * 0.225 * (0.78 + 0.22 * env);
    };

    // 1. Dense overlapping sculpted 3D foliage bunches (plump, rounded, soft matte — ZERO pancakes, ZERO holes!)
    const bunchGeo = tGeo(new THREE.SphereGeometry(1, 12, 9));
    const canopyGrp = new THREE.Group();
    const clusterCount = 30;
    for (let i = 0; i < clusterCount; i++) {
      const u = Math.pow(i / (clusterCount - 1), 0.92); // denser near wide bottom skirt
      const a = i * 2.39996;
      const maxR = canopyRadiusAt(u);
      const rr = i === clusterCount - 1 ? 0 : maxR * (0.62 + (i % 3) * 0.11);
      const y = canopyCenterY + u * canopyHeight;
      const br = (0.068 + (1 - u) * 0.030) * (0.88 + (i % 2) * 0.16);
      const mat = u < 0.30 ? canopyDeepMat : u < 0.68 ? canopyMidMat : canopyBrightMat;
      const puff = new THREE.Mesh(bunchGeo, mat);
      puff.scale.set(br * 1.12, br * 0.86, br * 1.08);
      puff.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
      puff.rotation.set((i % 3) * 0.25, a, (i % 2) * 0.2);
      puff.castShadow = castShadows;
      puff.receiveShadow = castShadows;
      canopyGrp.add(puff);
    }
    // Inner core fill so no gap ever shows through from below or straight on
    const coreA = new THREE.Mesh(bunchGeo, canopyDeepMat);
    coreA.scale.set(0.155, 0.145, 0.155);
    coreA.position.y = canopyCenterY + 0.14;
    const coreB = new THREE.Mesh(bunchGeo, canopyMidMat);
    coreB.scale.set(0.125, 0.15, 0.125);
    coreB.position.y = canopyCenterY + 0.31;
    const coreC = new THREE.Mesh(bunchGeo, canopyBrightMat);
    coreC.scale.set(0.088, 0.105, 0.088);
    coreC.position.y = canopyCenterY + 0.45;
    canopyGrp.add(coreA, coreB, coreC);

    // 2. 112 plump SOLID 3D oval citrus leaf pillows fanning gently across the canopy exterior!
    // Closed FrontSide geometry = silky cozy shading from EVERY angle, ZERO black specks or white shards!
    const plumpLeafGeo = tGeo(new THREE.SphereGeometry(0.030, 8, 6));
    plumpLeafGeo.scale(0.58, 0.22, 1.18);
    const leafCount = 112;
    const leafInst = new THREE.InstancedMesh(plumpLeafGeo, leafSolidMat, leafCount);
    const lDummy = new THREE.Object3D();
    const lColor = new THREE.Color();
    const plumpShades = ['#2D8235', '#3A983C', '#4CAE44', '#63BE4C', '#348E38'];
    for (let i = 0; i < leafCount; i++) {
      const u = Math.pow(i / (leafCount - 1), 0.88);
      const a = i * 2.39996 + 0.4;
      const surfaceR = canopyRadiusAt(u) + 0.036 + ((i * 7) % 3) * 0.008;
      const lx = Math.cos(a) * surfaceR;
      const lz = Math.sin(a) * surfaceR;
      const ly = canopyCenterY + u * canopyHeight + ((i % 3) - 1) * 0.012;
      lDummy.position.set(lx, ly, lz);
      lDummy.lookAt(lx * 2.2, ly + 0.055, lz * 2.2);
      lDummy.rotateX(0.32 + (i % 3) * 0.14);
      lDummy.scale.setScalar(0.82 + (1 - u) * 0.30 + (i % 2) * 0.08);
      lDummy.updateMatrix();
      leafInst.setMatrixAt(i, lDummy.matrix);
      lColor.set(plumpShades[(i + Math.floor(u * 3)) % plumpShades.length]);
      leafInst.setColorAt(i, lColor);
    }
    leafInst.castShadow = false;
    leafInst.receiveShadow = false;
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    canopyGrp.add(leafInst);

    // 3. 48 plump juicy vibrant orange, amber, gold & lime-green kumquat fruits nestled on the outer crown!
    const fruitGeo = tGeo(new THREE.SphereGeometry(0.0225, 11, 8));
    fruitGeo.scale(0.92, 1.12, 0.92);
    const calyxGeo = tGeo(new THREE.CylinderGeometry(0.005, 0.0025, 0.006, 6));
    const fruitCount = 48;
    const fruitMats = [fruitTangerineMat, fruitAmberMat, fruitYellowMat, fruitTangerineMat, fruitAmberMat, fruitLimeMat];
    for (let i = 0; i < fruitCount; i++) {
      const u = 0.06 + (i / (fruitCount - 1)) * 0.86;
      const a = i * 2.39996 + 1.25;
      const fr = canopyRadiusAt(u) + 0.044 + (i % 2) * 0.008;
      const fx = Math.cos(a) * fr;
      const fz = Math.sin(a) * fr;
      const fy = canopyCenterY + u * canopyHeight + ((i % 3) - 1) * 0.010;
      const fruit = new THREE.Mesh(fruitGeo, fruitMats[i % fruitMats.length]);
      fruit.scale.setScalar(0.86 + (i % 3) * 0.10);
      fruit.position.set(fx, fy, fz);
      fruit.rotation.z = Math.cos(a) * 0.16;
      const calyx = new THREE.Mesh(calyxGeo, calyxMat);
      calyx.position.set(fx, fy + 0.022, fz);
      canopyGrp.add(fruit, calyx);
    }

    // 4. 12 cute delicate white 5-petal citrus blossoms dotting the outer upper crown
    for (let i = 0; i < 12; i++) {
      const u = 0.25 + (i / 11) * 0.68;
      const a = i * 2.39996 + 2.2;
      const br = canopyRadiusAt(u) + 0.052;
      const bx = Math.cos(a) * br;
      const bz = Math.sin(a) * br;
      const by = canopyCenterY + u * canopyHeight + 0.018;
      const fl = new THREE.Group();
      fl.position.set(bx, by, bz);
      fl.lookAt(bx * 2.5, by + 0.1, bz * 2.5);
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0068, 6, 5)), blossomMat);
        pet.scale.set(1.0, 1.0, 0.42);
        pet.position.set(Math.cos(pa) * 0.0085, Math.sin(pa) * 0.0085, 0);
        fl.add(pet);
      }
      fl.add(new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0048, 6, 5)), fruitYellowMat));
      canopyGrp.add(fl);
    }

    // 5. 5 gently swaying miniature red & gold lucky envelopes (`bao lì xì`) hung neatly on outer edges
    const lixiMat = tMat(new THREE.MeshStandardMaterial({ color: '#DC1E22', roughness: 0.46 }));
    const lixiSpots: Array<{ u: number; a: number }> = [
      { u: 0.16, a: 0.25 },
      { u: 0.22, a: 1.85 },
      { u: 0.30, a: 3.35 },
      { u: 0.46, a: 4.85 },
      { u: 0.62, a: 1.05 },
    ];
    const lixiGroups: THREE.Group[] = [];
    lixiSpots.forEach(({ u, a }, idx) => {
      const r = canopyRadiusAt(u) + 0.068;
      const lg = new THREE.Group();
      lg.position.set(Math.cos(a) * r, canopyCenterY + u * canopyHeight, Math.sin(a) * r);
      const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0014, 0.0014, 0.024, 5)), goldMat);
      cord.position.y = -0.012;
      const env = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.032, 0.052, 0.0055)), lixiMat);
      env.position.y = -0.049;
      const goldSeal = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.0085, 10)), goldMat);
      goldSeal.position.set(0, -0.046, 0.0038);
      const goldSealBack = goldSeal.clone();
      goldSealBack.rotation.y = Math.PI;
      goldSealBack.position.z = -0.0038;
      const tassel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0024, 0.0055, 0.026, 6)), goldMat);
      tassel.position.y = -0.088;
      lg.rotation.y = -a + Math.PI * 0.5;
      lg.add(cord, env, goldSeal, goldSealBack, tassel);
      canopyGrp.add(lg);
      lixiGroups.push(lg);
    });

    group.add(canopyGrp);
    return {
      handled: true,
      tickInteractive: (elapsed: number) => {
        canopyGrp.rotation.z = Math.sin(elapsed * 0.9) * 0.008;
        lixiGroups.forEach((lg, idx) => {
          lg.rotation.z = Math.sin(elapsed * 2.0 + idx * 1.3) * 0.085;
        });
      },
    };
  }

  // =========================================================================
  // 87. CHẬU LAN HỒ ĐIỆP SANG TRỌNG (Trắng / Tím / Vàng)
  // =========================================================================
  if (kind === 'tet-orchid-pot') {
    const flowerHex = color || '#FAF7F2';
    const isPurple = flowerHex.toLowerCase() === '#b85aa8' || flowerHex.toLowerCase() === '#9b4d96';
    const isYellow = flowerHex.toLowerCase() === '#f4cc42' || flowerHex.toLowerCase() === '#f2c038';
    const petalMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: flowerHex, roughness: 0.42, clearcoat: 0.25, side: THREE.DoubleSide })
    );
    const lipMat = tMat(
      new THREE.MeshStandardMaterial({ color: isPurple ? '#6D184A' : isYellow ? '#D44828' : '#D95694', roughness: 0.48 })
    );
    const throatMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#F5C938', roughness: 0.35 })
    );
    const potMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#F7F3EB', roughness: 0.16, clearcoat: 0.9 })
    );
    const leafMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#2F6E35', roughness: 0.26, clearcoat: 0.45, side: THREE.DoubleSide })
    );

    // Luxury boat/chalice glazed white ceramic planter with gold collar ring
    const potProf = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.095, 0),
      new THREE.Vector2(0.115, 0.036),
      new THREE.Vector2(0.168, 0.145),
      new THREE.Vector2(0.156, 0.215),
      new THREE.Vector2(0.145, 0.215),
    ];
    const pot = new THREE.Mesh(tGeo(new THREE.LatheGeometry(potProf, 28)), potMat);
    pot.castShadow = castShadows;
    const goldBand = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.164, 0.008, 8, 28)), brassMat);
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = 0.165;
    // Festive moss bed
    const moss = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.146, 0.146, 0.022, 22)), tMat(new THREE.MeshStandardMaterial({ color: '#4E7D38', roughness: 0.95 })));
    moss.position.y = 0.205;
    group.add(pot, goldBand, moss);

    // Fleshy drooping dark-green basal strap leaves
    const strapGeo = tGeo(createMoneyLeafletGeo(0.20, 0.072));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + 0.2;
      const lf = new THREE.Mesh(strapGeo, leafMat);
      lf.position.set(Math.cos(a) * 0.04, 0.212, Math.sin(a) * 0.04);
      lf.rotation.set(0.45, -a + Math.PI * 0.5, 0);
      group.add(lf);
    }

    // 3 Graceful arching flower spikes laden with sculpted butterfly orchid blossoms!
    const spikes = [
      { x: -0.055, z: -0.015, h: 0.52, leanX: -0.22, rotY: -0.35 },
      { x: 0.0, z: -0.03, h: 0.60, leanX: 0.04, rotY: 0.1 },
      { x: 0.055, z: -0.01, h: 0.49, leanX: 0.22, rotY: 0.45 },
    ];
    spikes.forEach((sp) => {
      const sGrp = new THREE.Group();
      sGrp.rotation.y = sp.rotY;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sp.x, 0.205, sp.z),
        new THREE.Vector3(sp.x + sp.leanX * 0.18, 0.205 + sp.h * 0.45, sp.z + 0.01),
        new THREE.Vector3(sp.x + sp.leanX * 0.45, 0.205 + sp.h * 0.85, sp.z + 0.07),
        new THREE.Vector3(sp.x + sp.leanX * 0.68, 0.205 + sp.h * 0.72, sp.z + 0.17),
      ]);
      const stem = new THREE.Mesh(tGeo(new THREE.TubeGeometry(curve, 16, 0.0055, 6, false)), leafMat);
      sGrp.add(stem);

      // 6 Blooming blossoms marching cleanly along each arching spike
      for (let b = 0; b < 6; b++) {
        const t = 0.34 + b * 0.11;
        const pt = curve.getPoint(t);
        const blossom = buildOrchidBlossom(petalMat, lipMat, throatMat, tGeo, 1.0 - b * 0.06);
        blossom.position.copy(pt).add(new THREE.Vector3((b % 2 === 0 ? -1 : 1) * 0.014, 0, 0.022));
        blossom.rotation.set(0.18, (b % 2 === 0 ? -0.18 : 0.18), 0);
        sGrp.add(blossom);
      }
      // Pearlescent closed bud at tip
      const bud = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 6)), petalMat);
      bud.position.copy(curve.getPoint(0.98));
      sGrp.add(bud);

      group.add(sGrp);
    });
    return { handled: true };
  }

  // =========================================================================
  // 90. ĐĨA TRẦU CAU & ẤM CHÉN BÁT TRÀNG ĐẶT BÀN THỜ
  // =========================================================================
  if (kind === 'altar-betel-teaset') {
    const lacquerMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#9E1B1A', roughness: 0.16, clearcoat: 0.92 })
    );
    const porcelainMat = tMat(
      new THREE.MeshPhysicalMaterial({
        map: tTex(createBatTrangPorcelainTex(maxAnisotropy)),
        roughness: 0.14,
        clearcoat: 0.95,
      })
    );
    const pureWhiteMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#F5F7FA', roughness: 0.14, clearcoat: 0.9 })
    );
    const betelLeafMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#1F6A32', roughness: 0.32, clearcoat: 0.4, side: THREE.DoubleSide })
    );
    const arecaNutMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#589C34', roughness: 0.42 })
    );

    // LEFT: Red-lacquer gilded altar platter holding betel leaves & fanned areca nuts
    const leftX = -0.115;
    const plate = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.095, 0.072, 0.018, 26)), lacquerMat);
    plate.position.set(leftX, 0.009, 0);
    const pRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.094, 0.0045, 6, 26)), brassMat);
    pRim.rotation.x = Math.PI / 2;
    pRim.position.set(leftX, 0.018, 0);
    group.add(plate, pRim);

    const bLeafGeo = tGeo(createMoneyLeafletGeo(0.088, 0.056));
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * 0.72 + Math.PI * 0.5;
      const lf = new THREE.Mesh(bLeafGeo, betelLeafMat);
      lf.position.set(leftX, 0.022 + i * 0.002, 0.01);
      lf.rotation.set(0.08, a, 0);
      group.add(lf);
    }
    // 5 plump green areca nuts (`quả cau`) stacked harmoniously
    const nutGeo = tGeo(new THREE.SphereGeometry(0.017, 10, 8));
    nutGeo.scale(0.88, 1.35, 0.88);
    const nutPos: Array<[number, number, number]> = [
      [-0.022, 0.036, 0.018],
      [0.022, 0.036, 0.018],
      [0.0, 0.036, -0.020],
      [-0.014, 0.056, 0.0],
      [0.014, 0.056, 0.0],
    ];
    for (const [nx, ny, nz] of nutPos) {
      const nut = new THREE.Mesh(nutGeo, arecaNutMat);
      nut.position.set(leftX + nx, ny, nz);
      nut.rotation.z = nx * 6;
      group.add(nut);
    }

    // RIGHT: Cobalt-blue & white Bát Tràng altar teapot & 3 miniature cups on saucer tray
    const rightX = 0.115;
    const tray = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.098, 0.082, 0.014, 24)), pureWhiteMat);
    tray.position.set(rightX, 0.007, 0);
    const trayRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.097, 0.0035, 6, 24)), tMat(new THREE.MeshStandardMaterial({ color: '#1F51A1', roughness: 0.25 })));
    trayRim.rotation.x = Math.PI / 2;
    trayRim.position.set(rightX, 0.014, 0);
    group.add(tray, trayRim);

    const tPotGrp = new THREE.Group();
    tPotGrp.position.set(rightX, 0.015, -0.026);
    const potBody = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.044, 18, 14)), porcelainMat);
    potBody.scale.y = 0.88;
    potBody.position.y = 0.038;
    const lid = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 14, 10)), pureWhiteMat);
    lid.scale.y = 0.55;
    lid.position.y = 0.074;
    const knob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.007, 8, 6)), tMat(new THREE.MeshStandardMaterial({ color: '#1F51A1', roughness: 0.2 })));
    knob.position.y = 0.090;
    const spout = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.006, 0.010, 0.046, 10)), pureWhiteMat);
    spout.position.set(0.048, 0.048, 0);
    spout.rotation.z = -0.78;
    const handle = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.022, 0.0045, 6, 16, Math.PI * 1.15)), pureWhiteMat);
    handle.position.set(-0.042, 0.042, 0);
    handle.rotation.z = Math.PI * 0.45;
    tPotGrp.add(potBody, lid, knob, spout, handle);
    group.add(tPotGrp);

    // 3 Small Bát Tràng altar offering cups lined up neatly at front
    for (let i = -1; i <= 1; i++) {
      const cup = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.017, 0.012, 0.028, 16)), porcelainMat);
      cup.position.set(rightX + i * 0.042, 0.028, 0.045);
      group.add(cup);
    }
    return { handled: true };
  }

  // =========================================================================
  // 91. CẶP HẠC ĐỒNG CƯỠI RÙA TRANG NGHIÊM
  // =========================================================================
  if (kind === 'altar-crane-tortoise-pair') {
    const bronzeHex = color || '#B4863E';
    const bronzeMat = tMat(
      new THREE.MeshStandardMaterial({
        color: bronzeHex,
        roughness: 0.24,
        metalness: 0.88,
      })
    );
    const brightGoldMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#E8C25E',
        roughness: 0.20,
        metalness: 0.90,
      })
    );
    const antiqueDarkMat = tMat(
      new THREE.MeshStandardMaterial({
        color: shadeHex(bronzeHex, 0.50),
        roughness: 0.44,
        metalness: 0.74,
      })
    );
    const lotusMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#F2C964',
        emissive: '#6E4C10',
        emissiveIntensity: 0.14,
        roughness: 0.22,
        metalness: 0.86,
      })
    );

    const buildCraneOnTortoise = (ox: number, facingRight: boolean) => {
      const cg = new THREE.Group();
      cg.position.set(ox, 0, 0);
      cg.rotation.y = facingRight ? 0.34 : -0.34;

      // 1. Tiered lotus-molded octagonal heirloom plinth
      const plinthBot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.072, 0.082, 0.016, 8)), antiqueDarkMat);
      plinthBot.position.y = 0.008;
      const plinthMid = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.062, 0.068, 0.010, 8)), brightGoldMat);
      plinthMid.position.y = 0.020;
      const plinthTop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.066, 0.060, 0.010, 8)), antiqueDarkMat);
      plinthTop.position.y = 0.028;
      cg.add(plinthBot, plinthMid, plinthTop);

      // 2. Sacred Dragon-Tortoise (`quy`) with carved hexagonal carapace rim, dragon head, claws & tail
      const shellBaseY = 0.044;
      const plastron = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.048, 0.044, 0.014, 10)), antiqueDarkMat);
      plastron.scale.set(1.0, 1, 1.32);
      plastron.position.y = shellBaseY;
      const shell = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.052, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), bronzeMat);
      shell.scale.set(1.0, 0.68, 1.34);
      shell.position.y = shellBaseY + 0.002;
      shell.castShadow = castShadows;
      const shellRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.051, 0.0045, 6, 16)), brightGoldMat);
      shellRim.rotation.x = Math.PI / 2;
      shellRim.scale.set(1.0, 1.32, 1);
      shellRim.position.y = shellBaseY + 0.004;
      // Hexagonal carapace armor plate boss ridges across shell dome
      for (const [rx, ry, rz] of [
        [0, 0.036, 0.006],
        [0, 0.031, -0.026],
        [0, 0.031, 0.034],
        [-0.024, 0.028, -0.008],
        [0.024, 0.028, -0.008],
      ] as const) {
        const plate = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.015, 0.007, 6)), brightGoldMat);
        plate.position.set(rx, shellBaseY + ry, rz);
        plate.rotation.x = rz * 6;
        plate.rotation.z = -rx * 8;
        cg.add(plate);
      }
      // Curved raised dragon-tortoise head + snout + neck + tail
      const tNeck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.014, 0.032, 10)), bronzeMat);
      tNeck.rotation.x = Math.PI * 0.36;
      tNeck.position.set(0, shellBaseY + 0.016, 0.068);
      const tHead = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.015, 10, 8)), brightGoldMat);
      tHead.scale.set(0.92, 0.78, 1.32);
      tHead.position.set(0, shellBaseY + 0.026, 0.088);
      const tTail = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.008, 0.028, 6)), antiqueDarkMat);
      tTail.rotation.x = -Math.PI * 0.44;
      tTail.position.set(0, shellBaseY + 0.004, -0.078);
      cg.add(plastron, shell, shellRim, tNeck, tHead, tTail);
      // 4 sturdy splayed tortoise legs with tiny claws
      for (const lx of [-0.038, 0.038]) {
        for (const lz of [-0.042, 0.040]) {
          const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.013, 0.026, 8)), antiqueDarkMat);
          leg.position.set(lx, 0.038, lz);
          leg.rotation.z = lx > 0 ? -0.18 : 0.18;
          cg.add(leg);
        }
      }

      // 3. Tall regal bronze Crane (`hạc`) standing on tortoise back with knee joints
      for (const lx of [-0.015, 0.015]) {
        const shin = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0042, 0.0034, 0.115, 8)), brightGoldMat);
        shin.position.set(lx, 0.126, -0.004);
        const knee = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0055, 6, 5)), bronzeMat);
        knee.position.set(lx, 0.182, -0.006);
        const thigh = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0085, 0.0052, 0.052, 8)), bronzeMat);
        thigh.position.set(lx, 0.205, 0.002);
        thigh.rotation.x = 0.28;
        cg.add(shin, knee, thigh);
      }

      // Sculpted teardrop torso + feathered breast collar
      const cBody = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.036, 16, 12)), bronzeMat);
      cBody.scale.set(0.84, 0.90, 1.56);
      cBody.position.set(0, 0.238, 0.006);
      cBody.rotation.x = -0.32;
      cBody.castShadow = castShadows;
      const chest = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.026, 12, 10)), brightGoldMat);
      chest.scale.set(0.88, 1.05, 1.0);
      chest.position.set(0, 0.244, 0.036);

      // Layered fanned tail plumage (5 sculpted feather blades!)
      for (let ti = -2; ti <= 2; ti++) {
        const feather = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.012, 0.072 - Math.abs(ti) * 0.010, 5)), ti % 2 === 0 ? antiqueDarkMat : bronzeMat);
        feather.scale.set(0.85, 1, 0.28);
        feather.position.set(ti * 0.011, 0.206 - Math.abs(ti) * 0.004, -0.056);
        feather.rotation.set(-2.22, 0, ti * 0.22);
        cg.add(feather);
      }

      // 3-layer sculpted overlapping embossed wing plumage on both sides!
      for (const side of [-1, 1]) {
        for (let wi = 0; wi < 3; wi++) {
          const wingBlade = new THREE.Mesh(
            tGeo(new THREE.SphereGeometry(0.026 - wi * 0.003, 10, 8)),
            wi === 1 ? brightGoldMat : antiqueDarkMat
          );
          wingBlade.scale.set(0.24, 0.56 - wi * 0.08, 1.48 - wi * 0.18);
          wingBlade.position.set(side * (0.028 + wi * 0.004), 0.246 - wi * 0.012, -0.006 - wi * 0.018);
          wingBlade.rotation.set(-0.28 - wi * 0.08, side * 0.12, side * 0.12);
          cg.add(wingBlade);
        }
      }

      // Graceful sweeping S-curved crane neck + crown crest + pointed beak
      const neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.258, 0.040),
        new THREE.Vector3(0, 0.312, 0.062),
        new THREE.Vector3(0, 0.368, 0.024),
        new THREE.Vector3(0, 0.412, 0.044),
      ]);
      const neck = new THREE.Mesh(tGeo(new THREE.TubeGeometry(neckCurve, 18, 0.0076, 8, false)), bronzeMat);
      const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 12, 8)), brightGoldMat);
      head.scale.set(0.88, 0.92, 1.18);
      head.position.set(0, 0.418, 0.048);
      // Graceful curved rear crown crest plumes
      for (let ci = 0; ci < 2; ci++) {
        const crest = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.0055, 0.028 - ci * 0.006, 6)), brightGoldMat);
        crest.position.set(0, 0.432 - ci * 0.006, 0.032 - ci * 0.006);
        crest.rotation.x = -0.68 - ci * 0.25;
        cg.add(crest);
      }
      const beak = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.0044, 0.052, 6)), brightGoldMat);
      beak.position.set(0, 0.418, 0.078);
      beak.rotation.x = Math.PI / 2 - 0.12;

      // Sculpted 3D golden lotus blossom held upright by beak!
      const lotusStem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0026, 0.0026, 0.088, 6)), lotusMat);
      lotusStem.position.set(0, 0.440, 0.098);
      const lotusGrp = new THREE.Group();
      lotusGrp.position.set(0, 0.486, 0.098);
      const budCore = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 6)), lotusMat);
      budCore.scale.set(0.85, 1.35, 0.85);
      lotusGrp.add(budCore);
      for (let pi = 0; pi < 6; pi++) {
        const pa = (pi / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.009, 6, 5)), brightGoldMat);
        petal.scale.set(0.55, 1.35, 0.24);
        petal.position.set(Math.cos(pa) * 0.010, -0.002, Math.sin(pa) * 0.010);
        petal.rotation.set(0.32, -pa, 0);
        lotusGrp.add(petal);
      }
      cg.add(cBody, chest, neck, head, beak, lotusStem, lotusGrp);
      group.add(cg);
    };

    buildCraneOnTortoise(-0.132, true);
    buildCraneOnTortoise(0.132, false);
    return { handled: true };
  }

  // =========================================================================
  // 92. KHAY MỨT TẾT LỤC GIÁC SƠN MÀI ĐỎ
  // =========================================================================
  if (kind === 'tet-jam-tray') {
    const lacquerHex = color || '#A8181A';
    const lacquerMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: lacquerHex, roughness: 0.14, clearcoat: 0.96 })
    );
    const innerDarkMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#420B0B', roughness: 0.42 })
    );
    const lidMat = tMat(
      new THREE.MeshPhysicalMaterial({
        map: tTex(createTetJamLidTex(lacquerHex, maxAnisotropy)),
        roughness: 0.14,
        clearcoat: 0.95,
      })
    );
    const porcelainMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: '#FAF6EE', roughness: 0.18, clearcoat: 0.82 })
    );

    // True HOLLOW recessed hexagonal lacquer box (outer shell + recessed interior floor + 6 thick outer walls — zero overlap!)
    const outerR = 0.172;
    const innerR = 0.156;
    const floor = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(outerR, outerR * 0.94, 0.022, 6)), lacquerMat);
    floor.position.y = 0.011;
    floor.castShadow = castShadows;
    floor.receiveShadow = castShadows;
    const innerFloor = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(innerR, innerR, 0.004, 6)), innerDarkMat);
    innerFloor.position.y = 0.023;
    innerFloor.rotation.y = 0;
    group.add(floor, innerFloor);

    // 6 clean perimeter lacquer wall segments matching hexagonal flat faces exactly
    const faceDist = innerR * Math.cos(Math.PI / 6);
    const wallLen = innerR * 1.04;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      const wg = new THREE.Group();
      wg.rotation.y = -a;
      const wall = addBox(0.014, 0.044, wallLen, faceDist + 0.007, 0.042, 0, lacquerMat, wg);
      wall.castShadow = castShadows;
      // Thin crisp gold rim line sitting flush on top edge of wall
      addBox(0.015, 0.004, wallLen + 0.006, faceDist + 0.007, 0.066, 0, brassMat, wg);
      group.add(wg);
    }

    // Center hexagonal porcelain dish strictly inside inner perimeter
    const centerDish = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.040, 0.036, 0.032, 6)), porcelainMat);
    centerDish.position.set(0, 0.040, 0);
    group.add(centerDish);
    const seedMat = tMat(new THREE.MeshStandardMaterial({ color: '#D42824', roughness: 0.48 }));
    for (let i = 0; i < 9; i++) {
      const a = i * 1.7;
      const rr = i === 0 ? 0 : 0.016 + (i % 2) * 0.006;
      const s = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0075, 6, 5)), seedMat);
      s.scale.set(1.4, 0.55, 0.72);
      s.position.set(Math.cos(a) * rr, 0.056 + (i % 3) * 0.004, Math.sin(a) * rr);
      s.rotation.y = a;
      group.add(s);
    }

    // 6 neatly separated outer trapezoidal-feel porcelain wedge dishes strictly inside innerR
    const ringTreats = [
      { col: '#FAF2E4', kind: 'ribbon' }, // Mứt dừa trắng
      { col: '#9AD88C', kind: 'ribbon' }, // Mứt dừa lá dứa
      { col: '#FFBC32', kind: 'round' },  // Mứt quất vàng
      { col: '#F5B848', kind: 'round' },  // Mứt sen
      { col: '#F498B0', kind: 'ribbon' }, // Mứt dừa hồng
      { col: '#DE8638', kind: 'round' },  // Mứt gừng
    ];
    ringTreats.forEach((tr, i) => {
      const a = (i * Math.PI) / 3;
      const dx = Math.cos(a) * 0.088;
      const dz = Math.sin(a) * 0.088;
      const cup = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.031, 0.032, 6)), porcelainMat);
      cup.position.set(dx, 0.040, dz);
      cup.rotation.y = -a;
      group.add(cup);
      const tMat1 = tMat(new THREE.MeshStandardMaterial({ color: tr.col, roughness: 0.48 }));
      for (let k = 0; k < 6; k++) {
        const ka = (k * Math.PI * 2) / 6;
        const rr = k === 0 ? 0 : 0.015;
        const piece =
          tr.kind === 'ribbon'
            ? new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.0085, 0.0032, 5, 10, Math.PI * 1.4)), tMat1)
            : new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0082, 7, 6)), tMat1);
        piece.position.set(dx + Math.cos(ka) * rr, 0.056 + (k % 2) * 0.005, dz + Math.sin(ka) * rr);
        piece.rotation.set(k * 0.4, ka, 0.25);
        group.add(piece);
      }
    });

    // Ornate hexagonal lid cleanly propped upright behind box with zero clipping!
    const lidGrp = new THREE.Group();
    lidGrp.position.set(0, 0.018, -0.188);
    lidGrp.rotation.x = -1.26;
    const lidDisc = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(outerR - 0.004, outerR - 0.004, 0.018, 6)), [lacquerMat, lidMat, lacquerMat]);
    lidDisc.position.set(0, 0.009, outerR * 0.90);
    lidDisc.castShadow = castShadows;
    const lidGoldRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(outerR - 0.005, 0.004, 6, 6)), brassMat);
    lidGoldRim.rotation.x = Math.PI / 2;
    lidGoldRim.position.set(0, 0.019, outerR * 0.90);
    const lidKnob = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.015, 10, 8)), brassMat);
    lidKnob.position.set(0, 0.028, outerR * 0.90);
    lidGrp.add(lidDisc, lidGoldRim, lidKnob);
    group.add(lidGrp);

    return { handled: true };
  }

  // =========================================================================
  // 94. LỒNG ĐÈN HỘI AN (Wall bracket + glowing ribbed silk lantern!)
  // =========================================================================
  if (kind === 'hoian-silk-lantern') {
    const silkHex = color || '#D92E28';
    const silkMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createHoiAnSilkTex(silkHex, maxAnisotropy)),
        emissive: silkHex,
        emissiveIntensity: 0.72,
        roughness: 0.52,
      })
    );
    const woodDarkMat = walnutMat;
    const tasselMat = tMat(new THREE.MeshStandardMaterial({ color: '#D62020', roughness: 0.72 }));

    // Carved wooden wall mounting bracket projecting into room (+Z)
    addRoundedBox(0.056, 0.16, 0.024, 0, 0.44, 0.012, woodDarkMat, 0.008, 0.002);
    addBox(0.024, 0.024, 0.21, 0, 0.495, 0.115, woodDarkMat);
    const brace = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.018, 0.018, 0.14)), woodDarkMat);
    brace.position.set(0, 0.445, 0.068);
    brace.rotation.x = -0.68;
    group.add(brace);

    // Swinging silk lantern pendulum pivot at tip of bracket arm!
    const swingGrp = new THREE.Group();
    swingGrp.position.set(0, 0.482, 0.185);
    const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.003, 0.003, 0.072, 6)), brassMat);
    cord.position.y = -0.036;
    swingGrp.add(cord);

    // Classic ribbed round/teardrop Hội An silk lantern profile
    const lanProf = [
      new THREE.Vector2(0.032, 0.0),
      new THREE.Vector2(0.074, 0.038),
      new THREE.Vector2(0.115, 0.095),
      new THREE.Vector2(0.122, 0.135),
      new THREE.Vector2(0.108, 0.180),
      new THREE.Vector2(0.066, 0.216),
      new THREE.Vector2(0.032, 0.232),
    ];
    const lanBody = new THREE.Mesh(tGeo(new THREE.LatheGeometry(lanProf, 20)), silkMat);
    lanBody.position.y = -0.295;
    lanBody.castShadow = castShadows;
    const capTop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.038, 0.044, 0.024, 16)), woodDarkMat);
    capTop.position.y = -0.065;
    const capBot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.044, 0.036, 0.024, 16)), woodDarkMat);
    capBot.position.y = -0.302;
    const goldTop = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.042, 0.004, 6, 16)), brassMat);
    goldTop.rotation.x = Math.PI / 2;
    goldTop.position.y = -0.074;
    const goldBot = goldTop.clone();
    goldBot.position.y = -0.292;

    // Flowing red silk hanging tassel with golden bead collar
    const bead = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), brassMat);
    bead.position.y = -0.326;
    const tassel = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.019, 0.115, 10)), tasselMat);
    tassel.position.y = -0.392;

    swingGrp.add(lanBody, capTop, capBot, goldTop, goldBot, bead, tassel);
    group.add(swingGrp);

    let isLit = true;
    return {
      handled: true,
      setLampLit: (lit: boolean) => {
        isLit = lit;
        silkMat.emissiveIntensity = lit ? 0.72 : 0.04;
      },
      tickInteractive: (elapsed: number) => {
        swingGrp.rotation.z = Math.sin(elapsed * 1.15) * 0.05;
        swingGrp.rotation.x = Math.cos(elapsed * 0.85) * 0.025;
        if (isLit) {
          silkMat.emissiveIntensity = 0.68 + Math.sin(elapsed * 3.1) * 0.08;
        }
      },
    };
  }

  // =========================================================================
  // 96. ĐÈN KÉO QUÂN TRUNG THU XOAY PHÁT SÁNG
  // =========================================================================
  if (kind === 'midautumn-revolving-lantern') {
    const frameHex = color || '#8E1D1B';
    const frameMat = tMat(
      new THREE.MeshPhysicalMaterial({ color: frameHex, roughness: 0.26, clearcoat: 0.55 })
    );
    const goldMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#E8C058', roughness: 0.24, metalness: 0.86 })
    );
    const redSilkMat = tMat(new THREE.MeshStandardMaterial({ color: '#D41E22', roughness: 0.45 }));
    const ricePaperMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FFF6D8',
        emissive: '#FFBD48',
        emissiveIntensity: 0.82,
        roughness: 0.82,
        transparent: true,
        opacity: 0.54,
        side: THREE.DoubleSide,
      })
    );
    const drumMat = tMat(
      new THREE.MeshBasicMaterial({
        map: tTex(createImprovedMidAutumnDrumTex(maxAnisotropy)),
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    // Tiered octagonal carved rosewood & gold plinth with 6 tiny feet
    const footRing = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.156, 0.172, 0.024, 6)), walnutMat);
    footRing.position.y = 0.012;
    footRing.castShadow = castShadows;
    const baseDeck = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.148, 0.152, 0.022, 6)), frameMat);
    baseDeck.position.y = 0.035;
    const baseGold = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.148, 0.0055, 6, 6)), goldMat);
    baseGold.rotation.x = Math.PI / 2;
    baseGold.position.y = 0.047;
    group.add(footRing, baseDeck, baseGold);

    // 6 carved corner pillars, lower fretwork gallery rails, upturned gilded eaves & hanging crimson/gold silk tassels!
    const tassels: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const nextA = ((i + 1) * Math.PI * 2) / 6;
      const px = Math.cos(a) * 0.136;
      const pz = Math.sin(a) * 0.136;
      const post = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 8)), frameMat);
      post.position.set(px, 0.215, pz);
      const collarTop = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 8)), goldMat);
      collarTop.position.set(px, 0.352, pz);
      const collarBot = collarTop.clone();
      collarBot.position.y = 0.082;
      group.add(post, collarTop, collarBot);

      // Decorative fretwork horizontal mullion bars on each hexagonal face
      const mx = (Math.cos(a) + Math.cos(nextA)) * 0.5 * 0.134;
      const mz = (Math.sin(a) + Math.sin(nextA)) * 0.5 * 0.134;
      const midAngle = Math.atan2(mz, mx);
      for (const my of [0.095, 0.335]) {
        const rail = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.005, 0.010, 0.128)), goldMat);
        rail.position.set(mx, my, mz);
        rail.rotation.y = -midAngle;
        group.add(rail);
      }

      // Upturned gilded pagoda dragon eave finial at every roof corner
      const eave = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.014, 0.068, 6)), goldMat);
      eave.position.set(px * 1.24, 0.398, pz * 1.24);
      eave.rotation.set(Math.sin(a) * 0.92, 0, -Math.cos(a) * 0.92);
      group.add(eave);

      // Hanging red silk & gold bead tassel on ALL 6 eaves!
      const tg = new THREE.Group();
      tg.position.set(px * 1.26, 0.376, pz * 1.26);
      const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0018, 0.0018, 0.044, 5)), goldMat);
      cord.position.y = -0.022;
      const bead = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0085, 8, 6)), goldMat);
      bead.position.y = -0.048;
      const skirt = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.004, 0.011, 0.062, 8)), redSilkMat);
      skirt.position.y = -0.084;
      tg.add(cord, bead, skirt);
      group.add(tg);
      tassels.push(tg);
    }

    // Two-tier hexagonal scalloped pavilion roof with gilded ridge ribs & hanging crown ring
    const lowerRoof = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.194, 0.078, 6)), frameMat);
    lowerRoof.position.y = 0.408;
    lowerRoof.castShadow = castShadows;
    const midCollar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.082, 0.092, 0.036, 6)), goldMat);
    midCollar.position.y = 0.448;
    const upperRoof = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.118, 0.072, 6)), frameMat);
    upperRoof.position.y = 0.492;
    const finial = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.016, 10, 8)), goldMat);
    finial.position.y = 0.534;
    const topRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.024, 0.0042, 6, 18)), goldMat);
    topRing.position.y = 0.562;
    group.add(lowerRoof, midCollar, upperRoof, finial, topRing);

    // Warm translucent outer rice-paper hexagon panels
    const paperHex = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.129, 0.129, 0.30, 6, 1, true)), ricePaperMat);
    paperHex.position.y = 0.215;
    paperHex.renderOrder = 2;
    group.add(paperHex);

    // Vivid large inner revolving shadow-puppet drum (`lồng quân xoay`)!
    const innerDrum = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.104, 0.104, 0.24, 24, 1, true)), drumMat);
    innerDrum.position.y = 0.215;
    innerDrum.renderOrder = 1;
    group.add(innerDrum);

    // Flickering warm candle flame inside center brass holder
    const holder = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.018, 12)), goldMat);
    holder.position.y = 0.056;
    const candle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.052, 8)), tMat(new THREE.MeshStandardMaterial({ color: '#FAF0DA' })));
    candle.position.y = 0.088;
    const flameMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFE468' }));
    const flame = new THREE.Mesh(tGeo(new THREE.ConeGeometry(0.011, 0.032, 8)), flameMat);
    flame.position.y = 0.130;
    group.add(holder, candle, flame);

    let isLit = true;
    return {
      handled: true,
      setLampLit: (lit: boolean) => {
        isLit = lit;
        ricePaperMat.emissiveIntensity = lit ? 0.82 : 0.02;
        flame.visible = lit;
      },
      tickInteractive: (elapsed: number) => {
        tassels.forEach((tg, i) => {
          tg.rotation.z = Math.sin(elapsed * 2.2 + i * 0.9) * 0.07;
        });
        if (isLit) {
          innerDrum.rotation.y = elapsed * 0.78;
          const flick = 0.93 + Math.sin(elapsed * 9.5) * 0.07 + Math.cos(elapsed * 13.2) * 0.04;
          ricePaperMat.emissiveIntensity = 0.80 * flick;
          flame.scale.set(1, flick, 1);
        }
      },
    };
  }

  // =========================================================================
  // 99. TRANH ĐÔNG HỒ / CÁ CHÉP HÓA RỒNG ĐÓNG KHUNG GỖ (Wall-mounted!)
  // =========================================================================
  if (kind === 'dongho-carp-painting') {
    const fw = 0.86;
    const fh = 0.58;
    const frameThick = 0.046;
    const artVariant = color || '#9E2A22';
    const frameMat = walnutMat;

    // 4-piece stepped mitered rosewood frame (`khung gỗ gụ`)
    addRoundedBox(fw, frameThick, 0.036, 0, fh - frameThick * 0.5, 0.018, frameMat, 0.006, 0.003);
    addRoundedBox(fw, frameThick, 0.036, 0, frameThick * 0.5, 0.018, frameMat, 0.006, 0.003);
    addRoundedBox(frameThick, fh - frameThick * 2, 0.036, -fw * 0.5 + frameThick * 0.5, fh * 0.5, 0.018, frameMat, 0.006, 0.003);
    addRoundedBox(frameThick, fh - frameThick * 2, 0.036, fw * 0.5 - frameThick * 0.5, fh * 0.5, 0.018, frameMat, 0.006, 0.003);

    // Inner recessed gold fillet border
    const innerGold = brassMat;
    addBox(fw - frameThick * 1.9, 0.010, 0.022, 0, fh - frameThick, 0.024, innerGold);
    addBox(fw - frameThick * 1.9, 0.010, 0.022, 0, frameThick, 0.024, innerGold);
    addBox(0.010, fh - frameThick * 1.9, 0.022, -fw * 0.5 + frameThick, fh * 0.5, 0.024, innerGold);
    addBox(0.010, fh - frameThick * 1.9, 0.022, fw * 0.5 - frameThick, fh * 0.5, 0.024, innerGold);

    // 4 Brass corner inlay plates
    for (const cx of [-fw * 0.5 + 0.024, fw * 0.5 - 0.024]) {
      for (const cy of [0.024, fh - 0.024]) {
        addBox(0.028, 0.028, 0.004, cx, cy, 0.037, brassMat);
      }
    }

    // Crisp giấy Dó folk artwork canvas plane
    const artMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createDongHoPaintingTex(artVariant, maxAnisotropy)),
        roughness: 0.72,
      })
    );
    addBox(fw - frameThick * 2, fh - frameThick * 2, 0.012, 0, fh * 0.5, 0.016, artMat);

    return { handled: true };
  }

  // =========================================================================
  // NEW: BẢNG GHIM NOTE KHUNG GỖ (Wall-mounted!)
  // =========================================================================
  if (kind === 'cork-pin-board') {
    const fw = 0.80;
    const fh = 0.54;
    const ft = 0.030;
    const frameMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color || '#B88450', maxAnisotropy)),
        roughness: 0.54,
      })
    );
    const corkMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCorkBoardTex(maxAnisotropy)),
        roughness: 0.90,
      })
    );

    // Recessed cork panel + 4 mitered solid wood frame bars (flush against z = 0)
    addBox(fw - ft * 1.4, fh - ft * 1.4, 0.016, 0, fh * 0.5, 0.010, corkMat);
    addRoundedBox(fw, ft, 0.028, 0, fh - ft * 0.5, 0.014, frameMat, 0.004, 0.002);
    addRoundedBox(fw, ft, 0.028, 0, ft * 0.5, 0.014, frameMat, 0.004, 0.002);
    addRoundedBox(ft, fh - ft * 2, 0.028, -fw * 0.5 + ft * 0.5, fh * 0.5, 0.014, frameMat, 0.004, 0.002);
    addRoundedBox(ft, fh - ft * 2, 0.028, fw * 0.5 - ft * 0.5, fh * 0.5, 0.014, frameMat, 0.004, 0.002);

    // Helper: 3D glossy pushpin
    const addPin = (px: number, py: number, hex: string) => {
      const pMat = tMat(new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.24, clearcoat: 0.8 }));
      const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0075, 10, 8)), pMat);
      head.position.set(px, py, 0.028);
      const collar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.0038, 0.0055, 0.008, 8)), pMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(px, py, 0.023);
      group.add(head, collar);
    };

    // Pastel sticky notes with slight realistic tilt & pushpins
    const notes: Array<{ x: number; y: number; w: number; h: number; col: string; rz: number; pin: string }> = [
      { x: -0.26, y: 0.36, w: 0.115, h: 0.115, col: '#FFF09A', rz: 0.07, pin: '#E05252' },
      { x: -0.11, y: 0.38, w: 0.105, h: 0.110, col: '#FFD1E0', rz: -0.06, pin: '#3E8EDE' },
      { x: -0.24, y: 0.20, w: 0.110, h: 0.105, col: '#C8F0D8', rz: -0.08, pin: '#F29C38' },
      { x: 0.05, y: 0.18, w: 0.120, h: 0.108, col: '#DDD2FA', rz: 0.05, pin: '#E65E8A' },
    ];
    notes.forEach((n) => {
      const card = addBox(n.w, n.h, 0.003, n.x, n.y, 0.020, tMat(new THREE.MeshStandardMaterial({ color: n.col, roughness: 0.86 })));
      card.rotation.z = n.rz;
      addPin(n.x, n.y + n.h * 0.38, n.pin);
    });

    // Crisp lined white to-do card on right
    const todo = addBox(0.145, 0.215, 0.003, 0.25, 0.34, 0.020, tMat(new THREE.MeshStandardMaterial({ color: '#FCFBF7', roughness: 0.88 })));
    todo.rotation.z = -0.03;
    const ruleMat = tMat(new THREE.MeshBasicMaterial({ color: '#B4BCC6' }));
    for (let li = 0; li < 6; li++) {
      const line = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.105, 0.003, 0.001)), ruleMat);
      line.position.set(0.25, 0.40 - li * 0.026, 0.0225);
      line.rotation.z = -0.03;
      group.add(line);
    }
    addPin(0.25, 0.435, '#2E9E6E');

    // Mini Polaroid photo pinned near center-top
    const polGrp = new THREE.Group();
    polGrp.position.set(0.06, 0.37, 0.022);
    polGrp.rotation.z = 0.06;
    addBox(0.118, 0.140, 0.003, 0, 0, 0, tMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.72 })), polGrp);
    const pPhoto = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(0.098, 0.098)),
      tMat(new THREE.MeshStandardMaterial({ map: tTex(createPolaroidPhotoTex(2, maxAnisotropy)), roughness: 0.55 }))
    );
    pPhoto.position.set(0, 0.011, 0.0022);
    polGrp.add(pPhoto);
    group.add(polGrp);
    addPin(0.06, 0.430, '#E85D75');

    // Tiny hanging twine line with mini calendar slip bottom-right
    const twineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.105, 0.025),
      new THREE.Vector3(-0.08, 0.075, 0.027),
      new THREE.Vector3(0.20, 0.100, 0.025),
    ]);
    group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(twineCurve, 12, 0.0018, 5, false)), tMat(new THREE.MeshStandardMaterial({ color: '#D4B992', roughness: 0.9 }))));
    addPin(-0.34, 0.105, '#D4AF37');
    addPin(0.20, 0.100, '#D4AF37');
    const ticket = addBox(0.112, 0.068, 0.003, 0.25, 0.145, 0.020, tMat(new THREE.MeshStandardMaterial({ color: '#FCE7C8', roughness: 0.85 })));
    ticket.rotation.z = -0.05;
    addPin(0.25, 0.170, '#DE5B4E');

    return { handled: true };
  }

  // Helper: build a tilted Polaroid photo card + metallic clip
  const addPolaroidCard = (
    x: number,
    y: number,
    z: number,
    w: number,
    photoIdx: number,
    rotZ: number,
    clipMat: THREE.Material
  ) => {
    const h = w * 1.24;
    const pg = new THREE.Group();
    pg.position.set(x, y, z);
    pg.rotation.z = rotZ;
    pg.rotation.x = -0.04;
    const card = addBox(w, h, 0.003, 0, -h * 0.44, 0, tMat(new THREE.MeshStandardMaterial({ color: '#FCFBF8', roughness: 0.65 })), pg);
    card.castShadow = false;
    const imgSize = w * 0.84;
    const img = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(imgSize, imgSize)),
      tMat(new THREE.MeshStandardMaterial({ map: tTex(createPolaroidPhotoTex(photoIdx, maxAnisotropy)), roughness: 0.48 }))
    );
    img.position.set(0, -h * 0.36, 0.0022);
    pg.add(img);
    // Metallic binder clip clamping top center of photo
    const clipBody = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.018, 0.014, 0.009)), clipMat);
    clipBody.position.set(0, h * 0.04, 0.001);
    const clipRing = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.007, 0.0014, 5, 10)), clipMat);
    clipRing.position.set(0, h * 0.11, 0.001);
    pg.add(clipBody, clipRing);
    group.add(pg);
  };

  // =========================================================================
  // NEW: LƯỚI TREO ẢNH TRẮNG ĐÈN LED (Matches user's reference photo!)
  // =========================================================================
  if (kind === 'photo-grid-white') {
    const gw = 0.72;
    const gh = 0.64;
    const cols = 10;
    const rows = 9;
    const zWire = 0.018;
    const wireMat = tMat(
      new THREE.MeshStandardMaterial({
        color: color || '#F7F8FA',
        roughness: 0.28,
        metalness: 0.35,
      })
    );
    const roseGoldMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#DFABA0', roughness: 0.22, metalness: 0.88 })
    );
    const bulbMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#FFF6D8' })
    );
    const haloMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#FFE4A8', transparent: true, opacity: 0.40, depthWrite: false })
    );
    const fairyWireMat = tMat(new THREE.MeshStandardMaterial({ color: '#D8DDE2', roughness: 0.3, metalness: 0.8 }));

    // Outer steel perimeter bars (slightly thicker than inner mesh wires)
    const addBar = (bw: number, bh: number, x: number, y: number, r = 0.0038) => {
      const m = new THREE.Mesh(tGeo(new THREE.BoxGeometry(bw, bh, r * 2)), wireMat);
      m.position.set(x, y, zWire);
      group.add(m);
    };
    addBar(gw, 0.006, 0, gh, 0.0035);
    addBar(gw, 0.006, 0, 0.04, 0.0035);
    addBar(0.006, gh - 0.04, -gw * 0.5, (gh + 0.04) * 0.5, 0.0035);
    addBar(0.006, gh - 0.04, gw * 0.5, (gh + 0.04) * 0.5, 0.0035);

    // Clear top wall hook mount
    const hookPlate = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.048, 0.048, 0.006)),
      tMat(new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.42, roughness: 0.1 }))
    );
    hookPlate.position.set(0, gh + 0.004, 0.004);
    const hookPin = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.010, 0.0022, 6, 12)), chromeMat);
    hookPin.position.set(0, gh + 0.002, 0.016);
    group.add(hookPlate, hookPin);

    // Fine square steel grid wires
    for (let c = 1; c < cols; c++) {
      const x = -gw * 0.5 + (c / cols) * gw;
      addBar(0.0028, gh - 0.04, x, (gh + 0.04) * 0.5, 0.0018);
    }
    for (let r = 1; r < rows; r++) {
      const y = 0.04 + (r / rows) * (gh - 0.04);
      addBar(gw, 0.0028, 0, y, 0.0018);
    }

    // 9 tilted Polaroids with rose-gold binder clips matching reference layout!
    const polaroids: Array<[number, number, number, number, number]> = [
      [-0.29, 0.62, 0.095, 0, 0.14],
      [-0.12, 0.51, 0.092, 1, -0.04],
      [0.08, 0.51, 0.092, 2, 0.05],
      [0.21, 0.45, 0.105, 3, -0.10],
      [0.31, 0.36, 0.086, 4, 0.06],
      [-0.01, 0.39, 0.105, 5, -0.03],
      [-0.22, 0.33, 0.108, 6, 0.16],
      [0.10, 0.25, 0.102, 7, -0.05],
      [0.23, 0.26, 0.096, 1, 0.04],
      [-0.13, 0.19, 0.098, 2, 0.03],
    ];
    polaroids.forEach(([px, py, pw, pid, rz]) => {
      addPolaroidCard(px, py, zWire + 0.008, pw, pid, rz, roseGoldMat);
    });

    // Warm round fairy lights draped around perimeter + delicate copper connecting wire
    const bulbSpots: Array<[number, number]> = [
      [-0.20, gh - 0.02], [-0.01, gh - 0.02], [0.18, gh - 0.02], [0.35, gh - 0.01],
      [gw * 0.5 + 0.01, 0.48], [gw * 0.5 + 0.01, 0.19],
      [-gw * 0.5 - 0.01, 0.50], [-gw * 0.5 - 0.01, 0.36], [-gw * 0.5 - 0.01, 0.22],
      [-0.31, 0.02], [-0.15, 0.02], [0.02, 0.02], [0.19, 0.02], [0.34, 0.025],
    ];
    const bulbMeshes: THREE.Mesh[] = [];
    const haloMeshes: THREE.Mesh[] = [];
    bulbSpots.forEach(([bx, by]) => {
      const b = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 10, 8)), bulbMat);
      b.position.set(bx, by, zWire + 0.014);
      const h = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.032, 14)), haloMat);
      h.position.set(bx, by, zWire + 0.012);
      group.add(b, h);
      bulbMeshes.push(b);
      haloMeshes.push(h);
    });
    const wirePts = [
      new THREE.Vector3(-gw * 0.5, 0.50, zWire + 0.010),
      new THREE.Vector3(-0.20, gh - 0.01, zWire + 0.010),
      new THREE.Vector3(0.0, gh - 0.015, zWire + 0.010),
      new THREE.Vector3(0.20, gh - 0.008, zWire + 0.010),
      new THREE.Vector3(gw * 0.5, 0.48, zWire + 0.010),
      new THREE.Vector3(gw * 0.5, 0.19, zWire + 0.010),
      new THREE.Vector3(0.19, 0.03, zWire + 0.010),
      new THREE.Vector3(-0.15, 0.03, zWire + 0.010),
      new THREE.Vector3(-gw * 0.5, 0.22, zWire + 0.010),
    ];
    group.add(new THREE.Mesh(tGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 36, 0.0014, 4, true)), fairyWireMat));

    let isLit = true;
    return {
      handled: true,
      setLampLit: (lit: boolean) => {
        isLit = lit;
        bulbMat.color.set(lit ? '#FFF6D8' : '#CFCBC4');
        haloMeshes.forEach((h) => (h.visible = lit));
      },
      tickInteractive: (elapsed: number) => {
        if (!isLit) return;
        haloMeshes.forEach((h, i) => {
          const s = 0.90 + Math.sin(elapsed * 2.2 + i * 0.9) * 0.12;
          h.scale.setScalar(s);
        });
      },
    };
  }

  // =========================================================================
  // NEW: LƯỚI TREO ẢNH ĐEN TỐI GIẢN CÓ GIỎ ĐỒ (Wall-mounted!)
  // =========================================================================
  if (kind === 'photo-grid-black') {
    const gw = 0.72;
    const gh = 0.56;
    const cols = 10;
    const rows = 8;
    const zWire = 0.018;
    const wireMat = tMat(
      new THREE.MeshStandardMaterial({
        color: color || '#22262E',
        roughness: 0.34,
        metalness: 0.62,
      })
    );
    const goldClipMat = tMat(new THREE.MeshStandardMaterial({ color: '#E2BA58', roughness: 0.22, metalness: 0.88 }));
    const bulbMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFECB3' }));
    const haloMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFD878', transparent: true, opacity: 0.36, depthWrite: false }));

    const addBar = (bw: number, bh: number, x: number, y: number, r = 0.0036) => {
      const m = new THREE.Mesh(tGeo(new THREE.BoxGeometry(bw, bh, r * 2)), wireMat);
      m.position.set(x, y, zWire);
      group.add(m);
    };
    addBar(gw, 0.006, 0, gh, 0.0036);
    addBar(gw, 0.006, 0, 0.04, 0.0036);
    addBar(0.006, gh - 0.04, -gw * 0.5, (gh + 0.04) * 0.5, 0.0036);
    addBar(0.006, gh - 0.04, gw * 0.5, (gh + 0.04) * 0.5, 0.0036);
    for (let c = 1; c < cols; c++) {
      addBar(0.0028, gh - 0.04, -gw * 0.5 + (c / cols) * gw, (gh + 0.04) * 0.5, 0.0018);
    }
    for (let r = 1; r < rows; r++) {
      addBar(gw, 0.0028, 0, 0.04 + (r / rows) * (gh - 0.04), 0.0018);
    }

    // Mini snap-on wire basket shelf lower-right holding cute tiny succulent pot!
    const bkW = 0.24;
    const bkD = 0.088;
    const bkX = 0.20;
    const bkY = 0.14;
    addBox(bkW, 0.004, bkD, bkX, bkY, zWire + bkD * 0.5, wireMat);
    addBox(bkW, 0.004, 0.004, bkX, bkY + 0.056, zWire + bkD, wireMat);
    for (const sx of [-bkW * 0.5, bkW * 0.5]) {
      addBox(0.004, 0.056, 0.004, bkX + sx, bkY + 0.028, zWire + bkD, wireMat);
      addBox(0.004, 0.004, bkD, bkX + sx, bkY + 0.056, zWire + bkD * 0.5, wireMat);
    }
    // Tiny white pot + succulent inside basket
    const pot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.021, 0.046, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#FAF8F4', roughness: 0.35 })));
    pot.position.set(bkX - 0.048, bkY + 0.026, zWire + 0.044);
    const succMat = tMat(new THREE.MeshStandardMaterial({ color: '#58A866', roughness: 0.6 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pet = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 6, 5)), succMat);
      pet.scale.set(1.25, 0.42, 0.7);
      pet.position.set(bkX - 0.048 + Math.cos(a) * 0.014, bkY + 0.056, zWire + 0.044 + Math.sin(a) * 0.014);
      pet.rotation.set(0.3, -a, -0.3);
      group.add(pet);
    }
    group.add(pot);
    // Tiny stacked notebooks in basket
    addBox(0.072, 0.088, 0.014, bkX + 0.048, bkY + 0.046, zWire + 0.042, tMat(new THREE.MeshStandardMaterial({ color: '#D4A878', roughness: 0.8 })));

    // 6 stylish tilted Polaroids + pastel sticky notes with gold clips
    addPolaroidCard(-0.24, 0.49, zWire + 0.008, 0.112, 5, 0.06, goldClipMat);
    addPolaroidCard(-0.04, 0.50, zWire + 0.008, 0.104, 6, -0.05, goldClipMat);
    addPolaroidCard(0.18, 0.49, zWire + 0.008, 0.112, 4, 0.04, goldClipMat);
    addPolaroidCard(-0.20, 0.28, zWire + 0.008, 0.106, 0, -0.08, goldClipMat);
    addPolaroidCard(-0.02, 0.29, zWire + 0.008, 0.100, 7, 0.05, goldClipMat);

    // Subtle warm micro fairy light bulbs along top edge
    const halos: THREE.Mesh[] = [];
    for (let i = 0; i < 7; i++) {
      const lx = -0.30 + i * 0.10;
      const b = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0085, 8, 6)), bulbMat);
      b.position.set(lx, gh - 0.004, zWire + 0.012);
      const h = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.024, 12)), haloMat);
      h.position.set(lx, gh - 0.004, zWire + 0.010);
      group.add(b, h);
      halos.push(h);
    }

    let isLit = true;
    return {
      handled: true,
      setLampLit: (lit: boolean) => {
        isLit = lit;
        bulbMat.color.set(lit ? '#FFECB3' : '#9E9E9E');
        halos.forEach((h) => (h.visible = lit));
      },
      tickInteractive: (elapsed: number) => {
        if (!isLit) return;
        halos.forEach((h, i) => {
          h.scale.setScalar(0.9 + Math.sin(elapsed * 2.0 + i * 0.8) * 0.1);
        });
      },
    };
  }

  // =========================================================================
  // NEW: LƯỚI TREO ẢNH HÌNH TRÁI TIM (Wall-mounted!)
  // =========================================================================
  if (kind === 'photo-grid-heart') {
    const zWire = 0.018;
    const wireMat = tMat(
      new THREE.MeshStandardMaterial({
        color: color || '#E5A8A0',
        roughness: 0.26,
        metalness: 0.82,
      })
    );
    const clipWoodMat = tMat(new THREE.MeshStandardMaterial({ color: '#D8B084', roughness: 0.72 }));
    const bulbMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFF2C6' }));
    const haloMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFD89C', transparent: true, opacity: 0.36, depthWrite: false }));

    const scale = 0.0195;
    const cy = 0.32;
    // Parametric heart outer steel tube
    const heartPts: THREE.Vector3[] = [];
    for (let i = 0; i < 48; i++) {
      const t = (i / 48) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * scale;
      const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale + cy;
      heartPts.push(new THREE.Vector3(hx, hy, zWire));
    }
    const heartTube = new THREE.Mesh(
      tGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(heartPts, true), 64, 0.0052, 8, true)),
      wireMat
    );
    group.add(heartTube);

    // Inner wire cross-grid clipped strictly inside heart silhouette (via analytic boundary check)
    const insideHeart = (wx: number, wy: number) => {
      const x = wx / (scale * 16);
      const y = (wy - cy + 0.032) / (scale * 14.5);
      const a = x * x + y * y - 1;
      return a * a * a - x * x * y * y * y < -0.06;
    };
    const step = 0.062;
    for (let gy = 0.08; gy <= 0.54; gy += step) {
      let xMin = 99;
      let xMax = -99;
      for (let gx = -0.32; gx <= 0.32; gx += 0.01) {
        if (insideHeart(gx, gy)) {
          if (gx < xMin) xMin = gx;
          if (gx > xMax) xMax = gx;
        }
      }
      if (xMax > xMin + 0.02) {
        const bar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(xMax - xMin, 0.0028, 0.0028)), wireMat);
        bar.position.set((xMin + xMax) * 0.5, gy, zWire);
        group.add(bar);
      }
    }
    for (let gx = -0.26; gx <= 0.26; gx += step) {
      let yMin = 99;
      let yMax = -99;
      for (let gy = 0.06; gy <= 0.56; gy += 0.01) {
        if (insideHeart(gx, gy)) {
          if (gy < yMin) yMin = gy;
          if (gy > yMax) yMax = gy;
        }
      }
      if (yMax > yMin + 0.02) {
        const bar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.0028, yMax - yMin, 0.0028)), wireMat);
        bar.position.set(gx, (yMin + yMax) * 0.5, zWire);
        group.add(bar);
      }
    }

    // 5 sweet mini Polaroids clipped inside heart with warm wooden clothespins!
    addPolaroidCard(-0.12, 0.44, zWire + 0.008, 0.095, 2, 0.12, clipWoodMat);
    addPolaroidCard(0.11, 0.45, zWire + 0.008, 0.092, 0, -0.10, clipWoodMat);
    addPolaroidCard(-0.01, 0.33, zWire + 0.008, 0.102, 3, 0.03, clipWoodMat);
    addPolaroidCard(-0.14, 0.27, zWire + 0.008, 0.088, 1, -0.14, clipWoodMat);
    addPolaroidCard(0.13, 0.26, zWire + 0.008, 0.088, 7, 0.11, clipWoodMat);

    // Warm LED micro-fairy bulbs hugging the heart frame perimeter
    const halos: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const p = heartPts[Math.floor((i / 12) * heartPts.length)];
      const b = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.0085, 8, 6)), bulbMat);
      b.position.set(p.x, p.y, zWire + 0.010);
      const h = new THREE.Mesh(tGeo(new THREE.CircleGeometry(0.024, 12)), haloMat);
      h.position.set(p.x, p.y, zWire + 0.008);
      group.add(b, h);
      halos.push(h);
    }

    let isLit = true;
    return {
      handled: true,
      setLampLit: (lit: boolean) => {
        isLit = lit;
        bulbMat.color.set(lit ? '#FFF2C6' : '#C8BDB9');
        halos.forEach((h) => (h.visible = lit));
      },
      tickInteractive: (elapsed: number) => {
        if (!isLit) return;
        halos.forEach((h, i) => {
          h.scale.setScalar(0.9 + Math.sin(elapsed * 2.4 + i * 0.7) * 0.12);
        });
      },
    };
  }

  return { handled: false };
}
