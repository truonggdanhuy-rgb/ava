import * as THREE from 'three';
import {
  FurnitureKind,
  getCatalogItem,
  ROOM_HALF_SIZE,
  RoomFloor,
  RoomWallpaper,
} from '../types/mysimsHouse';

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
  return cachedTex(`floral:${bgHex}:${roseHex}:${rx}:${ry}`, () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, size, size);

    const drawRose = (cx: number, cy: number, r: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#7DC466';
      ctx.fillRect(-3, r * 0.55, 6, r * 0.92);
      ctx.beginPath();
      ctx.ellipse(r * 0.42, r * 0.92, r * 0.38, r * 0.14, -0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = roseHex;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = shadeHex(roseHex, 0.72);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.18);
      ctx.lineTo(r * 0.5, r * 0.18);
      ctx.moveTo(0, -r * 0.05);
      ctx.lineTo(0, r * 0.62);
      ctx.stroke();
      ctx.restore();
    };

    drawRose(68, 72, 33);
    drawRose(194, 178, 33);
    drawRose(198, 52, 22);
    drawRose(56, 198, 22);

    return makeTex(c, maxAnisotropy, rx, ry);
  });
}

function createWallpaperTexture(
  wallpaper: RoomWallpaper,
  maxAnisotropy: number
): THREE.CanvasTexture {
  if (wallpaper === 'floral-mint') {
    return createFloralRoseTexture('#D8EDE0', '#DF7578', maxAnisotropy, 3, 2);
  }
  return cachedTex(`wall:${wallpaper}`, () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

  if (wallpaper === 'cozy-duo') {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#96B274');
    grad.addColorStop(0.62, '#829F63');
    grad.addColorStop(0.625, '#8A5B47');
    grad.addColorStop(1, '#754B3A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#5B3E2B';
    ctx.fillRect(0, size * 0.61, size, 10);
    return makeTex(c, maxAnisotropy, 2, 1);
  }

  if (wallpaper === 'warm-wood') {
    ctx.fillStyle = '#A8794B';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#8F6238';
    for (let x = 0; x < size; x += 42) {
      ctx.fillRect(x, 0, 4, size);
    }
    return makeTex(c, maxAnisotropy, 3, 1);
  }

  if (wallpaper === 'aqua-tile') {
    ctx.fillStyle = '#CBEAEB';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#E8F7F8';
    ctx.lineWidth = 4;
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
    // Cute pastel border stripe near top & middle
    ctx.fillStyle = '#9CD3D7';
    ctx.fillRect(0, 120, size, 12);
    return makeTex(c, maxAnisotropy, 3, 2);
  }

    ctx.fillStyle = '#F2E5C0';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(222, 185, 110, 0.28)';
    for (let x = 0; x < size; x += 64) ctx.fillRect(x, 0, 32, size);
    for (let y = 0; y < size; y += 64) ctx.fillRect(0, y, size, 32);
    return makeTex(c, maxAnisotropy, 3, 2);
  });
}

function createFloorTexture(floor: RoomFloor, maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex(`floor:${floor}`, () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    if (floor === 'dark-slate') {
      ctx.fillStyle = '#384349';
      ctx.fillRect(0, 0, size, size);
      const tones = ['#455359', '#3F4C52', '#4B5960', '#3C484E'];
      const step = 64;
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          ctx.fillStyle = tones[(r * 3 + col) % tones.length];
          ctx.fillRect(col * step + 3, r * step + 3, step - 6, step - 6);
        }
      }
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    if (floor === 'warm-terracotta') {
      ctx.fillStyle = '#5B3829';
      ctx.fillRect(0, 0, size, size);
      const tones = ['#794935', '#6E4130', '#814E39', '#673C2C'];
      const step = 64;
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          ctx.fillStyle = tones[(r * 3 + col) % tones.length];
          ctx.fillRect(col * step + 3, r * step + 3, step - 6, step - 6);
        }
      }
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    if (floor === 'aqua-mosaic') {
      ctx.fillStyle = '#97CED3';
      ctx.fillRect(0, 0, size, size);
      const tones = ['#BCE6EA', '#A7DCE2', '#7CBEC7', '#D8F1F4'];
      const step = 32;
      for (let r = 0; r < 8; r++) {
        for (let col = 0; col < 8; col++) {
          ctx.fillStyle = tones[(r * 5 + col * 3) % tones.length];
          ctx.fillRect(col * step + 2, r * step + 2, step - 4, step - 4);
        }
      }
      return makeTex(c, maxAnisotropy, 3, 3);
    }

    ctx.fillStyle = '#B8844F';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#976638';
    for (let y = 0; y < size; y += 32) ctx.fillRect(0, y, size, 3);
    for (let row = 0; row < 8; row++) {
      const offset = (row % 2) * 64;
      for (let x = offset; x < size; x += 128) ctx.fillRect(x, row * 32, 3, 32);
    }
    return makeTex(c, maxAnisotropy, 3, 3);
  });
}

function createWindowSkyTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return cachedTex('window-sky', () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.scale(0.5, 0.5);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#5FA8E8');
    grad.addColorStop(0.65, '#9BD1F8');
    grad.addColorStop(1, '#CDE9FB');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (const [cx, cy, r] of [
      [68, 86, 26],
      [94, 80, 32],
      [122, 88, 24],
      [176, 146, 22],
      [198, 142, 26],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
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
  castShadows: boolean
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
  const S = ROOM_HALF_SIZE; // 2.05
  const innerW = S * 2; // 4.10m exact inner floor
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
    const panelMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCabinetPanelTexture('#F3ECD8', maxAnisotropy)),
        roughness: 0.72,
      })
    );
    // Base cabinet (0..0.456) + counter slab (0.460..0.500 -> topY = 0.50)
    addBox(1.10, 0.456, 0.50, 0, 0.228, 0, mainMat);
    addBox(1.14, 0.040, 0.54, 0, 0.480, 0, darkTrimMat);

    for (const dx of [-0.27, 0.27]) {
      addBox(0.45, 0.14, 0.026, dx, 0.34, 0.266, panelMat);
      addBox(0.45, 0.14, 0.026, dx, 0.15, 0.266, panelMat);
      addBox(0.11, 0.032, 0.026, dx, 0.34, 0.295, mainMat);
      addBox(0.11, 0.032, 0.026, dx, 0.15, 0.295, mainMat);
    }

    // Left towel caddy shifted cleanly outside counter slab (x = -0.635 -> max X -0.580 < -0.570!)
    addBox(0.11, 0.36, 0.34, -0.635, 0.22, 0.02, lightCreamMat);
    addBox(0.126, 0.036, 0.356, -0.635, 0.422, 0.02, mainMat);
    addBox(0.122, 0.028, 0.352, -0.635, 0.22, 0.02, mainMat);

    // Left sink resting cleanly above counter slab (y = 0.500)
    const sx = -0.26;
    const sz = 0.04;
    addBox(0.34, 0.020, 0.24, sx, 0.512, sz, lightCreamMat);
    addBox(0.44, 0.036, 0.040, sx, 0.520, sz - 0.145, whiteMat);
    addBox(0.44, 0.036, 0.040, sx, 0.520, sz + 0.145, whiteMat);
    addBox(0.040, 0.036, 0.244, sx - 0.20, 0.520, sz, whiteMat);
    addBox(0.040, 0.036, 0.244, sx + 0.20, 0.520, sz, whiteMat);
    addBox(0.036, 0.080, 0.036, sx, 0.580, sz - 0.145, metalMat);
    addBox(0.032, 0.026, 0.100, sx, 0.635, sz - 0.105, metalMat);
    addBox(0.034, 0.026, 0.034, sx - 0.08, 0.553, sz - 0.145, metalMat);
    addBox(0.034, 0.026, 0.034, sx + 0.08, 0.553, sz - 0.145, metalMat);

    // Left mirror frame & glossy streaked glass
    addBox(0.53, 0.83, 0.058, -0.275, 0.919, -0.221, mainMat);
    addBox(
      0.40,
      0.68,
      0.024,
      -0.275,
      0.919,
      -0.178,
      tMat(
        new THREE.MeshStandardMaterial({
          map: tTex(createMirrorGlassTexture(maxAnisotropy)),
          roughness: 0.2,
          metalness: 0.22,
        })
      )
    );

    // Right backboard, shelf, upper cabinet & cap (topY = 1.36)
    addBox(0.52, 0.822, 0.048, 0.275, 0.915, -0.226, lightCreamMat);
    addBox(0.50, 0.048, 0.216, 0.275, 0.836, -0.090, mainMat);
    addBox(0.50, 0.314, 0.256, 0.275, 1.169, -0.070, mainMat);
    addBox(0.54, 0.030, 0.290, 0.275, 1.345, -0.070, lightCreamMat);
    for (const kx of [0.23, 0.32]) {
      const k = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.026, 10, 8)), metalMat);
      k.position.set(kx, 1.17, 0.076);
      group.add(k);
    }
  } else if (kind === 'fridge-floral') {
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
    for (const dx of [-0.22, 0, 0.22]) {
      const scallop = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.026, 12)),
        darkTrimMat
      );
      scallop.rotation.x = Math.PI / 2;
      scallop.position.set(dx, 0.808, 0.165);
      group.add(scallop);
    }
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
    for (const dx of [-0.22, 0, 0.22]) {
      const scallop = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.026, 12)),
        darkTrimMat
      );
      scallop.rotation.x = Math.PI / 2;
      scallop.position.set(dx, 0.808, 0.165);
      group.add(scallop);
    }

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
    for (const dx of [-0.22, 0, 0.22]) {
      const scallop = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.026, 12)),
        darkTrimMat
      );
      scallop.rotation.x = Math.PI / 2;
      scallop.position.set(dx, 0.808, 0.165);
      group.add(scallop);
    }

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
    const tvBodyMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.68,
      })
    );
    // 4 splayed mid-century legs (y = 0..0.18)
    for (const [lx, lz] of [
      [-0.27, -0.09],
      [0.27, -0.09],
      [-0.27, 0.09],
      [0.27, 0.09],
    ]) {
      const leg = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.022, 0.015, 0.19, 10)),
        darkTrimMat
      );
      leg.position.set(lx, 0.092, lz);
      leg.rotation.z = lx > 0 ? -0.14 : 0.14;
      leg.rotation.x = lz > 0 ? 0.10 : -0.10;
      leg.castShadow = castShadows;
      group.add(leg);
    }
    // Main beveled TV cabinet (y = 0.18..0.58, z = -0.130..+0.130)
    addRoundedBox(0.70, 0.40, 0.26, 0, 0.38, 0, tvBodyMat, 0.030, 0.010);
    // Dark recessed bezel surround (strictly clear in front of cabinet front z=0.130)
    addBox(0.47, 0.32, 0.012, -0.065, 0.38, 0.139, darkMetalMat);
    // Interactive screen mesh (strictly in front of bezel z=0.145)
    const tvTex = tTex(createTvScreenTexture(maxAnisotropy));
    const screenOffMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#202630',
        roughness: 0.18,
        metalness: 0.28,
      })
    );
    const screenOnMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tvTex,
        emissive: '#FFFFFF',
        emissiveMap: tvTex,
        emissiveIntensity: 0.68,
        roughness: 0.18,
      })
    );
    const screenMesh = addBox(0.425, 0.275, 0.008, -0.065, 0.38, 0.152, screenOffMat);
    screenMesh.castShadow = false;

    // Right-side retro control panel + speaker louvers + 2 brass dials + power LED
    addBox(0.115, 0.30, 0.012, 0.245, 0.38, 0.138, lightCreamMat);
    for (let i = 0; i < 4; i++) {
      addBox(0.072, 0.010, 0.006, 0.245, 0.475 - i * 0.022, 0.149, darkTrimMat);
    }
    for (const dy of [0.355, 0.295]) {
      const dial = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.016, 14)),
        brassMat
      );
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0.245, dy, 0.154);
      group.add(dial);
    }
    const ledMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#5A4A42',
        emissive: '#4CE05A',
        emissiveIntensity: 0,
        roughness: 0.3,
      })
    );
    const led = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.011, 8, 8)), ledMat);
    led.position.set(0.245, 0.248, 0.150);
    group.add(led);

    // Chrome rabbit-ear V antennas on top (y=0.58+)
    const antBase = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.038, 0.044, 0.022, 12)),
      darkMetalMat
    );
    antBase.position.set(0, 0.591, -0.02);
    group.add(antBase);
    for (const side of [-1, 1]) {
      const rod = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.005, 0.007, 0.22, 8)),
        metalMat
      );
      rod.position.set(side * 0.068, 0.692, -0.02);
      rod.rotation.z = -side * 0.54;
      const tip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 8)), brassMat);
      tip.position.set(side * 0.125, 0.785, -0.02);
      group.add(rod, tip);
    }

    let isTvOn = false;
    setTvOn = (on: boolean) => {
      isTvOn = on;
      screenMesh.material = on ? screenOnMat : screenOffMat;
      ledMat.color.set(on ? '#5BF26A' : '#5A4A42');
      ledMat.emissiveIntensity = on ? 1.1 : 0;
    };
    tickInteractive = (elapsed: number) => {
      if (isTvOn) {
        screenOnMat.emissiveIntensity = 0.62 + 0.10 * Math.sin(elapsed * 4.5);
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
        roughness: 0.76,
      })
    );
    const seat = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.18, 0.165, 0.054, 18)),
      seatMat
    );
    seat.position.y = 0.293;
    seat.castShadow = castShadows;
    seat.receiveShadow = castShadows;
    group.add(seat);
    const ring = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.022, 16)),
      darkTrimMat
    );
    ring.position.y = 0.252;
    group.add(ring);

    const legGeo = tGeo(new THREE.CylinderGeometry(0.026, 0.02, 0.245, 8));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(legGeo, darkTrimMat);
      leg.position.set(Math.sin(a) * 0.115, 0.124, Math.cos(a) * 0.115);
      leg.rotation.z = -Math.sin(a) * 0.1;
      leg.rotation.x = Math.cos(a) * 0.1;
      leg.castShadow = castShadows;
      group.add(leg);
    }
    // Stacked non-coplanar cross stretchers
    addBox(0.20, 0.022, 0.022, 0, 0.102, 0, darkTrimMat);
    addBox(0.022, 0.022, 0.20, 0, 0.128, 0, darkTrimMat);
  } else if (kind === 'cozy-sofa') {
    // Plush rounded MySims sofa with strictly separated clearances & zero Z-fighting
    for (const sx of [-0.456, 0.456]) {
      addRoundedBox(0.132, 0.228, 0.486, sx, 0.185, 0, darkTrimMat, 0.032, 0.012);
      const roll = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.470, 16)),
        mainMat
      );
      roll.rotation.x = Math.PI / 2;
      roll.position.set(sx, 0.372, 0);
      roll.castShadow = castShadows;
      roll.receiveShadow = castShadows;
      group.add(roll);
      for (const ez of [-0.235, 0.235]) {
        const cap = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.072, 12, 8)), mainMat);
        cap.scale.set(1, 1, 0.46);
        cap.position.set(sx, 0.372, ez);
        group.add(cap);
      }
    }
    // Plush rounded lower frame strictly BETWEEN armrests (inner face at +-0.390, frame +-0.376)
    addRoundedBox(0.752, 0.146, 0.490, 0, 0.142, 0.015, mainMat, 0.030, 0.012);
    // Twin deep rounded seat cushions (topY = 0.300 exact match for computeSeatPose)
    addRoundedBox(0.354, 0.084, 0.370, -0.184, 0.258, 0.075, lightCreamMat, 0.036, 0.016);
    addRoundedBox(0.354, 0.084, 0.370, 0.184, 0.258, 0.075, lightCreamMat, 0.036, 0.016);
    // Rounded backrest frame strictly BETWEEN armrests & ABOVE seat frame
    addRoundedBox(0.752, 0.365, 0.126, 0, 0.402, -0.186, mainMat, 0.035, 0.014);
    for (const bx of [-0.184, 0.184]) {
      addRoundedBox(0.350, 0.230, 0.066, bx, 0.415, -0.086, lightTrimMat, 0.034, 0.015);
      const tuft = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 6)), darkTrimMat);
      tuft.scale.set(1, 1, 0.5);
      tuft.position.set(bx, 0.422, -0.049);
      group.add(tuft);
    }
    // Cozy knitted throw blanket draped neatly over right seat corner without clipping cushion/armrest
    const blanketMat = tMat(new THREE.MeshStandardMaterial({ color: '#E88B68', roughness: 0.86 }));
    addRoundedBox(0.146, 0.018, 0.260, 0.290, 0.310, 0.110, blanketMat, 0.018, 0.006);
    addRoundedBox(0.016, 0.106, 0.240, 0.372, 0.244, 0.110, blanketMat, 0.008, 0.004);
    // Two plump tilted accent pillows resting cleanly in front of back cushions
    const pil1 = addRoundedBox(
      0.168,
      0.168,
      0.060,
      -0.238,
      0.394,
      0.006,
      tMat(new THREE.MeshStandardMaterial({ color: '#F3CB66', roughness: 0.8 })),
      0.032,
      0.014
    );
    pil1.rotation.set(-0.14, 0.18, 0.10);
    const pil2 = addRoundedBox(
      0.168,
      0.168,
      0.060,
      0.232,
      0.394,
      0.006,
      tMat(new THREE.MeshStandardMaterial({ color: '#78B99B', roughness: 0.8 })),
      0.032,
      0.014
    );
    pil2.rotation.set(-0.14, -0.18, -0.10);
    // Turned wooden feet strictly under armrests (0..0.064)
    for (const sx of [-0.456, 0.456]) {
      for (const sz of [-0.18, 0.18]) {
        const foot = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.036, 0.028, 0.064, 10)),
          woodMat
        );
        foot.position.set(sx, 0.032, sz);
        group.add(foot);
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
    addBox(0.25, 0.020, 0.15, 0, 0.010, 0, woodMat);
    const c2 = tMat(new THREE.MeshStandardMaterial({ color: '#E86E8C', roughness: 0.48 }));
    const c3 = tMat(new THREE.MeshStandardMaterial({ color: '#F3C84B', roughness: 0.48 }));
    const b1 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.128, 10)), mainMat);
    b1.position.set(-0.072, 0.086, 0.01);
    b1.castShadow = castShadows;
    const b2 = addBox(0.054, 0.152, 0.048, 0, 0.098, -0.015, c2);
    b2.castShadow = castShadows;
    const b3 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.108, 10)), c3);
    b3.position.set(0.072, 0.076, 0.015);
    b3.castShadow = castShadows;
    group.add(b1, b3);
    for (const [cx, cy, cz] of [
      [-0.072, 0.164, 0.01],
      [0, 0.188, -0.015],
      [0.072, 0.144, 0.015],
    ]) {
      const cap = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.02, 0.026, 8)), whiteMat);
      cap.position.set(cx, cy, cz);
      group.add(cap);
    }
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
    for (const fx of [-0.46, 0.46]) {
      for (const fz of [-0.21, 0.21]) {
        const leg = new THREE.Mesh(
          tGeo(new THREE.CylinderGeometry(0.032, 0.022, 0.064, 10)),
          woodMat
        );
        leg.position.set(fx, 0.032, fz);
        leg.castShadow = castShadows;
        group.add(leg);
      }
    }

    // Lower solid oval porcelain tub belly (y = 0.064..0.304)
    const lowerShape = createStadiumShape(1.24, 0.62, 0.29);
    const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    lowerGeo.rotateX(Math.PI / 2);
    lowerGeo.translate(0, 0.294, 0);
    lowerGeo.computeVertexNormals();
    const lowerTub = new THREE.Mesh(tGeo(lowerGeo), mainMat);
    lowerTub.castShadow = castShadows;
    lowerTub.receiveShadow = castShadows;
    group.add(lowerTub);

    // Upper hollow soaking tub rim walls (y = 0.308..0.444 -> strictly above solid lower hull!)
    const hollowWall = new THREE.Mesh(
      tGeo(createHollowStadiumGeo(1.26, 0.64, 0.30, 0.075, 0.120)),
      mainMat
    );
    hollowWall.position.y = 0.316;
    hollowWall.castShadow = castShadows;
    hollowWall.receiveShadow = castShadows;
    group.add(hollowWall);

    // Smooth rolled cream porcelain lip (y = 0.448..0.486)
    const rolledRim = new THREE.Mesh(
      tGeo(createHollowStadiumGeo(1.30, 0.68, 0.31, 0.088, 0.022)),
      lightCreamMat
    );
    rolledRim.position.y = 0.456;
    rolledRim.castShadow = castShadows;
    group.add(rolledRim);

    // Shimmering translucent turquoise bathwater surface at y = 0.382
    const waterShape = createStadiumShape(1.09, 0.47, 0.22);
    const waterGeo = new THREE.ShapeGeometry(waterShape, 16);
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
    waterMesh.position.y = 0.382;
    group.add(waterMesh);

    // Fluffy soap bubbles floating on water
    const bubbleGeo = tGeo(new THREE.SphereGeometry(0.056, 10, 8));
    const bubbles: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
    for (const [bx, by, bz, s, ph] of [
      [-0.14, 0.394, -0.09, 1.05, 0.0],
      [-0.02, 0.398, 0.10, 1.22, 1.1],
      [0.10, 0.395, -0.08, 0.96, 2.2],
      [0.20, 0.396, 0.07, 1.08, 3.1],
      [-0.23, 0.395, 0.09, 0.92, 4.0],
      [0.03, 0.402, 0.01, 0.88, 5.2],
    ]) {
      const b = new THREE.Mesh(bubbleGeo, whiteMat);
      b.scale.set(s, s * 0.68, s);
      b.position.set(bx, by, bz);
      group.add(b);
      bubbles.push({ mesh: b, baseY: by, phase: ph });
    }

    // Yellow rubber ducky floating gently beside the reclined Sim!
    const duckGroup = new THREE.Group();
    duckGroup.position.set(0.16, 0.384, 0.13);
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

    // Chrome faucet & hot/cold handles at right end (x = +0.58)
    addRoundedBox(0.085, 0.016, 0.22, 0.58, 0.482, 0, metalMat, 0.012, 0.003);
    for (const hz of [-0.072, 0.072]) {
      const stem = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.018, 0.042, 10)), metalMat);
      stem.position.set(0.58, 0.510, hz);
      const cross = addBox(0.042, 0.012, 0.012, 0.58, 0.534, hz, metalMat);
      const cross2 = addBox(0.012, 0.012, 0.042, 0.58, 0.534, hz, metalMat);
      cross.castShadow = false;
      cross2.castShadow = false;
      group.add(stem);
    }
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.58, 0.490, 0),
      new THREE.Vector3(0.58, 0.640, 0),
      new THREE.Vector3(0.50, 0.695, 0),
      new THREE.Vector3(0.43, 0.650, 0),
      new THREE.Vector3(0.42, 0.590, 0),
    ]);
    const spoutMesh = new THREE.Mesh(
      tGeo(new THREE.TubeGeometry(spoutCurve, 16, 0.017, 10, false)),
      metalMat
    );
    spoutMesh.castShadow = castShadows;
    const aerator = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.024, 0.020, 0.018, 12)),
      metalMat
    );
    aerator.position.set(0.42, 0.584, 0);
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
      tGeo(new THREE.CylinderGeometry(0.012, 0.018, 0.198, 10)),
      streamMat
    );
    streamOuter.position.set(0.42, 0.484, 0);
    const streamCore = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.006, 0.008, 0.190, 8)),
      tMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.65, depthWrite: false }))
    );
    streamCore.position.set(0.42, 0.484, 0);
    const rippleMat = tMat(
      new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const rippleRing1 = new THREE.Mesh(tGeo(new THREE.RingGeometry(0.024, 0.044, 18)), rippleMat);
    rippleRing1.rotation.x = -Math.PI / 2;
    rippleRing1.position.set(0.42, 0.386, 0);
    const rippleRing2 = new THREE.Mesh(tGeo(new THREE.RingGeometry(0.052, 0.068, 18)), rippleMat);
    rippleRing2.rotation.x = -Math.PI / 2;
    rippleRing2.position.set(0.42, 0.389, 0);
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
    const basket = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.18, 0.15, 0.346, 14)),
      mainMat
    );
    basket.position.y = 0.173;
    basket.castShadow = castShadows;
    const rim = new THREE.Mesh(
      tGeo(new THREE.TorusGeometry(0.176, 0.022, 8, 18)),
      darkTrimMat
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.354;
    group.add(basket, rim);
    addBox(0.24, 0.050, 0.22, 0, 0.373, 0, tMat(new THREE.MeshStandardMaterial({ color: '#8BC9D6' })));
    addBox(0.22, 0.042, 0.20, 0, 0.421, 0, tMat(new THREE.MeshStandardMaterial({ color: '#F09DB4' })));
  } else if (kind === 'sunny-window') {
    // Wall window: every part starts strictly >= 5mm from wall (z=0) & ZERO crossing overlap!
    const winGlassMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWindowSkyTexture(maxAnisotropy)),
        emissive: '#4D95D8',
        emissiveIntensity: 0.24,
        roughness: 0.32,
      })
    );
    addBox(0.90, 0.085, 0.11, 0, 0.0425, 0.060, mainMat); // Sill (topY = 0.085)
    addBox(0.86, 0.082, 0.07, 0, 0.999, 0.040, mainMat); // Top lintel
    addBox(0.084, 0.868, 0.06, -0.39, 0.521, 0.036, mainMat); // Left stile
    addBox(0.084, 0.868, 0.06, 0.39, 0.521, 0.036, mainMat); // Right stile
    addBox(0.692, 0.864, 0.022, 0, 0.521, 0.017, winGlassMat); // Glass strictly in back
    // Split horizontal mullions left/right so they NEVER overlap vertical center bar!
    addBox(0.036, 0.862, 0.026, 0, 0.521, 0.043, mainMat);
    addBox(0.324, 0.036, 0.026, -0.182, 0.535, 0.043, mainMat);
    addBox(0.324, 0.036, 0.026, 0.182, 0.535, 0.043, mainMat);
  } else if (kind === 'upper-cabinet') {
    const panelMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCabinetPanelTexture(color, maxAnisotropy)),
        roughness: 0.72,
      })
    );
    addBox(1.10, 0.296, 0.28, 0, 0.236, 0.145, panelMat);
    addBox(1.14, 0.054, 0.326, 0, 0.413, 0.168, woodMat);
    for (const dx of [-0.36, 0, 0.36]) {
      addBox(0.31, 0.256, 0.028, dx, 0.236, 0.301, panelMat);
      addBox(0.026, 0.07, 0.026, dx + 0.09, 0.21, 0.330, woodMat);
      const scallop = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.026, 12)),
        woodMat
      );
      scallop.rotation.x = Math.PI / 2;
      scallop.position.set(dx, 0.031, 0.255);
      group.add(scallop);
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
    const glassMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createMirrorGlassTexture(maxAnisotropy)),
        roughness: 0.2,
        metalness: 0.22,
      })
    );
    addBox(0.60, 0.055, 0.15, 0, 0.0275, 0.080, mainMat);
    addBox(0.56, 0.658, 0.04, 0, 0.391, 0.026, mainMat);
    addBox(0.44, 0.52, 0.020, 0, 0.391, 0.058, glassMat);
  } else if (kind === 'towel-rack') {
    addBox(0.54, 0.045, 0.030, 0, 0.34, 0.020, woodMat);
    addBox(0.035, 0.035, 0.050, -0.22, 0.34, 0.062, metalMat);
    addBox(0.035, 0.035, 0.050, 0.22, 0.34, 0.062, metalMat);
    addBox(0.48, 0.024, 0.024, 0, 0.34, 0.101, metalMat);
    addBox(0.18, 0.28, 0.032, -0.11, 0.20, 0.131, mainMat);
    addBox(0.16, 0.24, 0.032, 0.11, 0.22, 0.131, lightCreamMat);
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
    // Wall-mounted wooden bar + brass rail + hanging wooden spoon, spatula, ladle & mini pan
    addBox(0.70, 0.056, 0.024, 0, 0.295, 0.018, mainMat);
    for (const bx of [-0.30, 0.30]) {
      addBox(0.028, 0.030, 0.032, bx, 0.295, 0.048, metalMat);
    }
    const rail = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.66, 10)), metalMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0.295, 0.076);
    group.add(rail);

    const hookPositions = [-0.21, -0.07, 0.07, 0.22];
    for (const hx of hookPositions) {
      const hook = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.014, 0.005, 6, 10)), darkMetalMat);
      hook.position.set(hx, 0.275, 0.076);
      group.add(hook);
    }
    // 1. Wooden spoon
    addBox(0.018, 0.15, 0.014, -0.21, 0.185, 0.076, woodMat);
    const spoonBowl = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.028, 10, 8)), woodMat);
    spoonBowl.scale.set(0.95, 1.35, 0.42);
    spoonBowl.position.set(-0.21, 0.092, 0.076);
    group.add(spoonBowl);
    // 2. Pastel spatula
    addBox(0.016, 0.135, 0.014, -0.07, 0.192, 0.076, metalMat);
    addBox(0.052, 0.068, 0.012, -0.07, 0.090, 0.076, tMat(new THREE.MeshStandardMaterial({ color: '#E87E98', roughness: 0.55 })));
    // 3. Soup ladle
    addBox(0.016, 0.155, 0.014, 0.07, 0.182, 0.076, metalMat);
    const ladleCup = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.032, 10, 8)), metalMat);
    ladleCup.scale.set(1.0, 0.85, 0.65);
    ladleCup.position.set(0.07, 0.092, 0.076);
    group.add(ladleCup);
    // 4. Mini hanging skillet
    addBox(0.016, 0.105, 0.014, 0.22, 0.205, 0.076, woodMat);
    const miniPan = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.062, 0.056, 0.022, 14)), darkMetalMat);
    miniPan.rotation.x = Math.PI / 2;
    miniPan.position.set(0.22, 0.105, 0.076);
    miniPan.castShadow = castShadows;
    group.add(miniPan);
  } else if (kind === 'wall-spice-rack') {
    // Wall-mounted 2-tier spice rack with strict clearances (topY = 0.36)
    addBox(0.73, 0.326, 0.022, 0, 0.165, 0.017, mainMat); // z = 0.006..0.028
    for (const sx of [-0.35, 0.35]) {
      addBox(0.032, 0.326, 0.146, sx, 0.165, 0.104, darkTrimMat); // z = 0.031..0.177, y = 0.002..0.328
    }
    addBox(0.664, 0.026, 0.130, 0, 0.018, 0.096, mainMat); // bottom shelf
    addBox(0.664, 0.026, 0.130, 0, 0.182, 0.096, mainMat); // middle shelf
    addBox(0.74, 0.028, 0.166, 0, 0.346, 0.098, darkTrimMat); // top cap (0.332..0.360)
    // Front guard rails
    addBox(0.664, 0.018, 0.012, 0, 0.062, 0.170, lightCreamMat);
    addBox(0.664, 0.018, 0.012, 0, 0.226, 0.170, lightCreamMat);

    const jarColors = ['#E97C8F', '#F2C14B', '#72B893', '#6EB5CE', '#B68CE0', '#E88A52'];
    jarColors.forEach((hex, idx) => {
      const row = idx < 3 ? 0 : 1;
      const col = idx % 3;
      const jx = -0.20 + col * 0.20;
      const baseJ = row === 0 ? 0.033 : 0.197;
      const jarMat = tMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.44 }));
      const jar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.032, 0.034, 0.088, 12)), jarMat);
      jar.position.set(jx, baseJ + 0.044, 0.098);
      jar.castShadow = castShadows;
      const cork = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.020, 10)), woodMat);
      cork.position.set(jx, baseJ + 0.099, 0.098);
      const lbl = addBox(0.038, 0.032, 0.010, jx, baseJ + 0.044, 0.138, lightCreamMat);
      lbl.castShadow = false;
      group.add(jar, cork);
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
    const jar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.058, 0.052, 0.122, 14)), mainMat);
    jar.position.y = 0.061;
    jar.castShadow = castShadows;
    const lip = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.058, 0.009, 8, 16)), lightCreamMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.123;
    // Wooden spoon + spatula + ladle leaning cheerfully out
    const u1 = addBox(0.016, 0.145, 0.012, -0.018, 0.140, 0.01, woodMat);
    u1.rotation.z = 0.16;
    const u1Head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 10, 8)), woodMat);
    u1Head.scale.set(0.95, 1.35, 0.45);
    u1Head.position.set(-0.032, 0.215, 0.01);
    u1Head.rotation.z = 0.16;
    const u2 = addBox(0.016, 0.135, 0.012, 0.022, 0.135, -0.01, metalMat);
    u2.rotation.z = -0.18;
    const u2Head = addBox(0.044, 0.052, 0.010, 0.034, 0.205, -0.01, tMat(new THREE.MeshStandardMaterial({ color: '#E97C8F', roughness: 0.55 })));
    u2Head.rotation.z = -0.18;
    const u3 = addBox(0.014, 0.125, 0.012, 0.0, 0.130, -0.025, woodMat);
    u3.rotation.x = -0.18;
    group.add(jar, lip, u1Head);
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
    // 4 turned wood legs (y = 0..0.098)
    for (const [lx, lz] of [
      [-0.26, -0.20],
      [0.26, -0.20],
      [-0.26, 0.20],
      [0.26, 0.20],
    ]) {
      const leg = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.030, 0.020, 0.098, 10)),
        darkTrimMat
      );
      leg.position.set(lx, 0.049, lz);
      leg.castShadow = castShadows;
      group.add(leg);
    }
    const baseMat = mainMat.clone();
    disposables.push(baseMat);
    baseMat.color.multiplyScalar(0.86);
    // Side armrests (x = +-0.265 -> inner face +-0.210, y = 0.102..0.342 + bolsters)
    for (const sx of [-1, 1]) {
      addRoundedBox(0.11, 0.24, 0.52, sx * 0.265, 0.222, 0, baseMat, 0.024, 0.008);
      const bolster = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.50, 14)),
        mainMat
      );
      bolster.rotation.x = Math.PI / 2;
      bolster.position.set(sx * 0.265, 0.372, 0);
      bolster.castShadow = castShadows;
      group.add(bolster);
    }
    // Lower seat frame strictly BETWEEN armrests (w = 0.40 -> +-0.200)
    addRoundedBox(0.40, 0.116, 0.48, 0, 0.160, 0.01, baseMat, 0.024, 0.008);
    // Thick plush seat cushion strictly ABOVE frame (y = 0.220..0.300 -> seat topY = 0.30)
    addRoundedBox(0.39, 0.080, 0.38, 0, 0.260, 0.055, lightCreamMat, 0.026, 0.010);
    // Backrest strictly BETWEEN armrests & strictly BEHIND seat cushion (z = -0.205..-0.145)
    addRoundedBox(0.40, 0.38, 0.10, 0, 0.412, -0.195, mainMat, 0.028, 0.010);
    // Cute accent throw pillow tucked cleanly in front of backrest
    const pillow = addRoundedBox(0.22, 0.17, 0.058, -0.04, 0.395, -0.100, tMat(new THREE.MeshStandardMaterial({ color: '#F5CE6B', roughness: 0.78 })), 0.022, 0.010);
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
        roughness: 0.74,
      })
    );
    // Desktop surface (y = 0.474..0.520 -> topY = 0.52)
    addRoundedBox(1.00, 0.046, 0.54, 0, 0.497, 0, topMat, 0.018, 0.006);
    // Apron strictly below tabletop (y = 0.440..0.470)
    addBox(0.92, 0.030, 0.46, 0, 0.455, 0, darkTrimMat);
    // Modesty back panel strictly clear of pedestal & apron (y = 0.15..0.43)
    addBox(0.50, 0.28, 0.022, -0.15, 0.29, -0.21, topMat);
    // Left tapered legs (y = 0..0.436)
    for (const lz of [-0.20, 0.20]) {
      const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.018, 0.436, 10)), darkTrimMat);
      leg.position.set(-0.42, 0.218, lz);
      leg.castShadow = castShadows;
      group.add(leg);
    }
    // Right 3-drawer storage pedestal (x = +0.29, y = 0.044..0.434, z = -0.220..+0.220)
    addRoundedBox(0.34, 0.39, 0.44, 0.29, 0.239, 0, topMat, 0.016, 0.005);
    for (const dy of [0.118, 0.239, 0.360]) {
      // Strictly in front of pedestal z=+0.220 (z = 0.223..0.237)
      addBox(0.28, 0.096, 0.014, 0.29, dy, 0.230, lightCreamMat);
      addBox(0.068, 0.014, 0.014, 0.29, dy, 0.246, brassMat);
    }
    for (const fx of [0.16, 0.42]) {
      for (const fz of [-0.18, 0.18]) {
        const foot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.022, 0.018, 0.042, 8)), darkTrimMat);
        foot.position.set(fx, 0.021, fz);
        group.add(foot);
      }
    }
  } else if (kind === 'fireplace-cozy') {
    const stoneMat = tMat(new THREE.MeshStandardMaterial({ color: '#9CA3AC', roughness: 0.88 }));
    const brickMat = tMat(new THREE.MeshStandardMaterial({ color: '#B46C55', roughness: 0.86 }));
    // Stone hearth base (y = 0..0.080)
    addRoundedBox(1.04, 0.080, 0.44, 0, 0.040, 0, stoneMat, 0.016, 0.006);
    // Solid brick back wall strictly behind everything (y = 0.082..0.898, z = -0.200..-0.144)
    addBox(0.94, 0.816, 0.056, 0, 0.490, -0.172, brickMat);
    // Left & right brick pillars strictly IN FRONT of back wall (z = -0.141..+0.149)
    for (const sx of [-0.36, 0.36]) {
      addBox(0.22, 0.816, 0.290, sx, 0.490, 0.004, brickMat);
    }
    // Upper brick lintel strictly BETWEEN pillars (+-0.247, 3mm gap) & ABOVE firebox (y = 0.660..0.898)
    addBox(0.494, 0.238, 0.284, 0, 0.779, 0.001, brickMat);
    // Dark charcoal firebox cavity lining strictly inside opening (+-0.244, y = 0.086..0.654, z in front of -0.144)
    addBox(0.488, 0.568, 0.022, 0, 0.370, -0.130, darkMetalMat); // back firebrick
    for (const cx of [-0.236, 0.236]) {
      addBox(0.016, 0.568, 0.236, cx, 0.370, 0.002, darkMetalMat); // inner cheeks
    }
    addBox(0.452, 0.012, 0.236, 0, 0.092, 0.002, darkMetalMat); // ash tray floor (top 0.098)

    // Decorative timber mantel fascia strictly ABOVE brick surround (y = 0.900..0.962)
    addBox(0.96, 0.062, 0.38, 0, 0.931, -0.01, darkTrimMat);
    // Mantel top shelf strictly ABOVE fascia (y = 0.964..1.020 -> topY = 1.02)
    addRoundedBox(1.04, 0.056, 0.42, 0, 0.992, 0, mainMat, 0.016, 0.006);
    for (const cx of [-0.36, 0.36]) {
      addBox(0.08, 0.12, 0.050, cx, 0.838, 0.178, mainMat);
    }
    // Brass fireplace screen trim strictly above hearth (y = 0.084..0.106)
    addBox(0.50, 0.022, 0.018, 0, 0.095, 0.138, brassMat);

    // Firewood logs & glowing ember bed strictly above ash floor (y = 0.098)
    const emberMat = tMat(
      new THREE.MeshStandardMaterial({
        color: '#FF5D26',
        emissive: '#FF5D26',
        emissiveIntensity: 0.9,
        roughness: 0.6,
      })
    );
    const emberBed = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.020, 12)), emberMat);
    emberBed.position.set(0, 0.110, 0.00);
    const log1 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.040, 0.044, 0.32, 10)), woodMat);
    log1.rotation.z = Math.PI / 2;
    log1.rotation.y = 0.22;
    log1.position.set(0, 0.144, 0.00);
    const log2 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.038, 0.28, 10)), darkTrimMat);
    log2.rotation.z = Math.PI / 2;
    log2.rotation.y = -0.35;
    log2.position.set(0, 0.184, 0.005);
    group.add(emberBed, log1, log2);

    // Animated multi-tongue flame group toggled by setTvOn
    const flameGroup = new THREE.Group();
    flameGroup.position.set(0, 0.196, 0.005);
    const flameOuterMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#FF6B22', transparent: true, opacity: 0.88 })
    );
    const flameInnerMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#FFD84A', transparent: true, opacity: 0.94 })
    );
    const tongues: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
    for (const [fx, fh, fr, ph, mat] of [
      [-0.08, 0.18, 0.046, 0.0, flameOuterMat],
      [0.08, 0.17, 0.044, 1.9, flameOuterMat],
      [0.0, 0.24, 0.060, 0.8, flameOuterMat],
      [0.0, 0.16, 0.038, 2.7, flameInnerMat],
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
    // Cute perfume bottle sitting cleanly on corner
    const perf = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.026, 0.028, 0.062, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#F39CB8', roughness: 0.25 })));
    perf.position.set(0.34, 0.533, -0.06);
    const cap = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.014, 8, 8)), brassMat);
    cap.position.set(0.34, 0.576, -0.06);
    group.add(mirrorBack, mirrorGlass, perf, cap);
  } else if (kind === 'coffee-bar') {
    const panelMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createCabinetPanelTexture(color, maxAnisotropy)),
        roughness: 0.72,
      })
    );
    addBox(0.78, 0.046, 0.40, 0, 0.023, 0, darkTrimMat);
    addBox(0.80, 0.486, 0.42, 0, 0.291, 0, panelMat); // y = 0.048..0.534, z = -0.21..+0.21
    // Butcher-block wood counter top (y = 0.536..0.580 -> topY = 0.58)
    addRoundedBox(0.84, 0.044, 0.46, 0, 0.558, 0, woodMat, 0.016, 0.005);
    // Left open cubby recess strictly in front of z=+0.210 (z = 0.213..0.225)
    addBox(0.33, 0.20, 0.012, -0.19, 0.41, 0.219, darkTrimMat);
    addBox(0.33, 0.020, 0.056, -0.19, 0.298, 0.254, woodMat);
    const beanJar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.095, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#7A4C32', roughness: 0.45 })));
    beanJar.position.set(-0.26, 0.360, 0.254);
    const mug1 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.026, 0.056, 12)), lightCreamMat);
    mug1.position.set(-0.14, 0.340, 0.254);
    group.add(beanJar, mug1);
    // Right cabinet door strictly in front of z=+0.210 (z = 0.213..0.229) + brass pull
    addBox(0.34, 0.40, 0.016, 0.19, 0.30, 0.221, panelMat);
    addBox(0.018, 0.072, 0.016, 0.06, 0.33, 0.240, brassMat);
    // Side brass towel bar & hanging striped cloth strictly clear below bar
    addBox(0.036, 0.018, 0.26, -0.432, 0.44, 0, brassMat); // y = 0.431..0.449
    addBox(0.016, 0.19, 0.18, -0.446, 0.332, 0, lightCreamMat); // y = 0.237..0.427
  } else if (kind === 'bathroom-shelf-tower') {
    const frameMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tTex(createWoodGrainTexture(color, maxAnisotropy)),
        roughness: 0.72,
      })
    );
    // 4 vertical corner posts (y = 0..1.186)
    for (const px of [-0.21, 0.21]) {
      for (const pz of [-0.15, 0.15]) {
        addBox(0.036, 1.186, 0.036, px, 0.593, pz, frameMat);
      }
    }
    // 3 shelves strictly BETWEEN posts (w = 0.380, d = 0.260 -> clear of all posts!)
    for (const sy of [0.12, 0.49, 0.85]) {
      addBox(0.380, 0.028, 0.260, 0, sy, 0, frameMat);
    }
    // Top cap strictly ABOVE posts (y = 1.188..1.220 -> topY = 1.22)
    addRoundedBox(0.48, 0.032, 0.36, 0, 1.204, 0, frameMat, 0.012, 0.004);
    // Bottom woven basket (base y = 0.136)
    addRoundedBox(0.34, 0.22, 0.22, 0, 0.248, 0, tMat(new THREE.MeshStandardMaterial({ color: '#C9965B', roughness: 0.86 })), 0.018, 0.005);
    // Middle shelf: folded pastel towels
    addRoundedBox(0.30, 0.062, 0.21, 0, 0.537, 0, tMat(new THREE.MeshStandardMaterial({ color: '#86C2D4', roughness: 0.82 })), 0.014, 0.005);
    addRoundedBox(0.28, 0.056, 0.19, 0, 0.599, 0, whiteMat, 0.014, 0.005);
    // Upper shelf: rolled spa towels + glass bottle
    for (const rx of [-0.11, -0.02]) {
      const roll = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.21, 12)), tMat(new THREE.MeshStandardMaterial({ color: '#EFA1B6', roughness: 0.82 })));
      roll.rotation.x = Math.PI / 2;
      roll.position.set(rx, 0.902, 0.01);
      group.add(roll);
    }
    const bottle = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.12, 10)), tMat(new THREE.MeshStandardMaterial({ color: '#88C89E', roughness: 0.35 })));
    bottle.position.set(0.11, 0.926, 0);
    group.add(bottle);
  } else if (kind === 'wall-curtain') {
    // Wall-mounted curtain rod + pleated draped fabric panels + tie-backs (all >= 12mm from wall)
    for (const bx of [-0.46, 0.46]) {
      addBox(0.030, 0.044, 0.056, bx, 1.02, 0.036, brassMat);
      const finial = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.026, 10, 8)), brassMat);
      finial.position.set(bx + (bx > 0 ? 0.06 : -0.06), 1.02, 0.072);
      group.add(finial);
    }
    const rod = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.013, 0.013, 1.04, 12)), brassMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 1.02, 0.072);
    group.add(rod);

    const curtainMat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.84 }));
    for (const side of [-1, 1]) {
      const cx = side * 0.37;
      for (const f of [-0.072, 0, 0.072]) {
        const pleat = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.038, 0.042, 0.96, 10)), curtainMat);
        pleat.position.set(cx + f, 0.52, 0.066 + (f === 0 ? 0.010 : 0));
        pleat.castShadow = castShadows;
        group.add(pleat);
      }
      // Cream ribbon tie-back band wrapping cleanly around pleats
      addRoundedBox(0.244, 0.044, 0.124, cx, 0.38, 0.070, lightCreamMat, 0.012, 0.004);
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

    // 4 organic TubeGeometry trailing vine stems arching clear OVER the pot rim and draping downward
    const stemMat = tMat(new THREE.MeshStandardMaterial({ color: '#4E9448', roughness: 0.72 }));
    const vineDefs: Array<{ ang: number; drop: number; sway: number; leaves: number }> = [
      { ang: Math.PI * 0.55, drop: 0.022, sway: 0.024, leaves: 6 },
      { ang: Math.PI * 0.22, drop: 0.068, sway: -0.020, leaves: 5 },
      { ang: Math.PI * 0.84, drop: 0.056, sway: 0.018, leaves: 5 },
      { ang: Math.PI * 1.12, drop: 0.112, sway: -0.014, leaves: 4 },
    ];
    vineDefs.forEach((v, vIdx) => {
      const dx = Math.cos(v.ang);
      const dz = Math.sin(v.ang);
      const tx = -dz;
      const tz = dx;
      const midY = (0.258 + v.drop) * 0.5;
      const vineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx * 0.044, 0.256, zCtr + dz * 0.044),
        new THREE.Vector3(dx * 0.098, 0.272, zCtr + dz * 0.098),
        new THREE.Vector3(dx * 0.110 + tx * v.sway, 0.205, zCtr + dz * 0.110 + tz * v.sway),
        new THREE.Vector3(dx * 0.104 - tx * v.sway * 0.7, midY, zCtr + dz * 0.104 - tz * v.sway * 0.7),
        new THREE.Vector3(dx * 0.108 + tx * v.sway * 0.4, v.drop, zCtr + dz * 0.108 + tz * v.sway * 0.4),
      ]);
      const vineStem = new THREE.Mesh(
        tGeo(new THREE.TubeGeometry(vineCurve, 14, 0.0028, 5, false)),
        stemMat
      );
      group.add(vineStem);

      for (let li = 0; li < v.leaves; li++) {
        const t = 0.26 + (li / Math.max(1, v.leaves - 1)) * 0.72;
        const pt = vineCurve.getPointAt(t);
        const side = li % 2 === 0 ? 1 : -1;
        const leaf = new THREE.Mesh(leafGeo, leafMats[(vIdx + li) % 3]);
        leaf.position.copy(pt);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = Math.atan2(dx, dz) + side * 0.65;
        leaf.rotation.x = 1.95 + side * 0.18;
        leaf.scale.setScalar(0.84 - t * 0.24);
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
    // Non-overlapping wooden X-stand (split cross arm!) + pot cradled cleanly by 4 legs
    addBox(0.25, 0.022, 0.026, 0, 0.08, 0, woodMat);
    addBox(0.026, 0.022, 0.108, 0, 0.08, -0.070, woodMat);
    addBox(0.026, 0.022, 0.108, 0, 0.08, 0.070, woodMat);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.012, 0.22, 8)), woodMat);
      leg.position.set(Math.cos(a) * 0.124, 0.11, Math.sin(a) * 0.124);
      leg.castShadow = castShadows;
      group.add(leg);
    }
    const pot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.108, 0.088, 0.19, 16)), mainMat);
    pot.position.y = 0.195;
    pot.castShadow = castShadows;
    const potRim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.106, 0.011, 8, 18)), lightCreamMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.292;
    const soil = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.012, 14)), darkTrimMat);
    soil.position.y = 0.285;
    group.add(pot, potRim, soil);

    const leafMat = tMat(new THREE.MeshStandardMaterial({ color: '#459B50', roughness: 0.56 }));
    const leafMat2 = tMat(new THREE.MeshStandardMaterial({ color: '#5BB45E', roughness: 0.56 }));
    const leavesCfg: Array<[number, number, number, number]> = [
      [0, 0.56, 0.25, 1.15],
      [1.05, 0.52, 0.45, 1.0],
      [2.1, 0.58, 0.35, 1.1],
      [3.15, 0.48, 0.52, 0.95],
      [4.2, 0.54, 0.42, 1.05],
      [5.25, 0.46, 0.58, 0.92],
    ];
    for (const [ang, topH, tilt, sc] of leavesCfg) {
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.28, 0),
        new THREE.Vector3(Math.cos(ang) * 0.05, topH * 0.78, Math.sin(ang) * 0.05),
        new THREE.Vector3(Math.cos(ang) * 0.13, topH, Math.sin(ang) * 0.13),
      ]);
      const stem = new THREE.Mesh(tGeo(new THREE.TubeGeometry(stemCurve, 8, 0.007, 6, false)), leafMat);
      const blade = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.085 * sc, 10, 8)), sc > 1.0 ? leafMat : leafMat2);
      blade.scale.set(1.15, 0.14, 1.38);
      blade.position.set(Math.cos(ang) * 0.15, topH, Math.sin(ang) * 0.15);
      blade.rotation.y = -ang + Math.PI / 2;
      blade.rotation.x = tilt;
      blade.castShadow = castShadows;
      group.add(stem, blade);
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
    const bowlProfile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.052, 0),
      new THREE.Vector2(0.056, 0.012),
      new THREE.Vector2(0.095, 0.036),
      new THREE.Vector2(0.114, 0.068),
      new THREE.Vector2(0.104, 0.068),
      new THREE.Vector2(0.084, 0.038),
      new THREE.Vector2(0, 0.016),
    ];
    const bowlGeo = new THREE.LatheGeometry(bowlProfile, 20);
    bowlGeo.computeVertexNormals();
    const bowl = new THREE.Mesh(tGeo(bowlGeo), mainMat);
    bowl.castShadow = castShadows;
    group.add(bowl);

    const appleMat = tMat(new THREE.MeshStandardMaterial({ color: '#E2444B', roughness: 0.34 }));
    const orangeMat = tMat(new THREE.MeshStandardMaterial({ color: '#F28E2B', roughness: 0.52 }));
    const bananaMat = tMat(new THREE.MeshStandardMaterial({ color: '#F6CF45', roughness: 0.45 }));
    const grapeMat = tMat(new THREE.MeshStandardMaterial({ color: '#8C58B8', roughness: 0.38 }));

    for (const [ax, ay, az] of [[-0.042, 0.064, 0.025], [0.038, 0.068, 0.032]]) {
      const a = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.028, 12, 10)), appleMat);
      a.position.set(ax, ay, az);
      a.castShadow = castShadows;
      const stem = addBox(0.005, 0.016, 0.005, ax, ay + 0.032, az, woodMat);
      stem.castShadow = false;
      group.add(a);
    }
    for (const [ox, oy, oz] of [[-0.006, 0.072, -0.038], [0.052, 0.058, -0.022]]) {
      const o = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.027, 12, 10)), orangeMat);
      o.position.set(ox, oy, oz);
      group.add(o);
    }
    // Curved banana cluster
    const ban = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.056, 0.013, 8, 14, Math.PI * 0.72)), bananaMat);
    ban.rotation.set(0.65, 0.4, 0.25);
    ban.position.set(-0.02, 0.088, -0.01);
    group.add(ban);
    // Cluster of grapes
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), grapeMat);
      g.position.set(-0.048 + (i % 3) * 0.016, 0.078 + Math.floor(i / 3) * 0.014, -0.038 + (i % 2) * 0.015);
      group.add(g);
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
    // Monitor stand + slim rounded bezel display (setTvOn toggles ON/OFF)
    addRoundedBox(0.12, 0.014, 0.09, -0.04, 0.007, -0.05, metalMat, 0.008, 0.003); // y=0..0.014
    addBox(0.028, 0.074, 0.022, -0.04, 0.053, -0.075, metalMat); // y=0.016..0.090
    addRoundedBox(0.29, 0.185, 0.022, -0.04, 0.186, -0.06, mainMat, 0.014, 0.005); // y=0.0935..0.2785, z=-0.071..-0.049
    const pcTex = tTex(createDesktopScreenTexture(maxAnisotropy));
    const pcOffMat = tMat(new THREE.MeshStandardMaterial({ color: '#1F2530', roughness: 0.2, metalness: 0.25 }));
    const pcOnMat = tMat(
      new THREE.MeshStandardMaterial({
        map: pcTex,
        emissive: '#FFFFFF',
        emissiveMap: pcTex,
        emissiveIntensity: 0.65,
        roughness: 0.18,
      })
    );
    const monScreen = addBox(0.260, 0.155, 0.008, -0.04, 0.186, -0.043, pcOnMat); // z=-0.047..-0.039 (clear of -0.049!)
    monScreen.castShadow = false;

    // Compact mini PC tower on right
    addRoundedBox(0.095, 0.20, 0.17, 0.165, 0.100, -0.04, mainMat, 0.014, 0.005);
    const rgbStripMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#6DE4F6', emissive: '#6DE4F6', emissiveIntensity: 0.9 })
    );
    const rgbStrip = addBox(0.008, 0.14, 0.010, 0.165, 0.105, 0.052, rgbStripMat);
    rgbStrip.castShadow = false;

    // Mechanical keyboard + strictly above keycap plate + mouse on mousepad
    addRoundedBox(0.21, 0.012, 0.078, -0.04, 0.006, 0.085, lightCreamMat, 0.006, 0.003); // y=0..0.012
    addBox(0.185, 0.006, 0.056, -0.04, 0.017, 0.085, tMat(new THREE.MeshStandardMaterial({ color: '#86BFE6', roughness: 0.55 }))); // y=0.014..0.020
    addRoundedBox(0.085, 0.004, 0.095, 0.135, 0.002, 0.085, darkMetalMat, 0.008, 0.001); // y=0..0.004
    const mouse = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.022, 10, 8)), whiteMat);
    mouse.scale.set(0.85, 0.58, 1.35);
    mouse.position.set(0.135, 0.018, 0.085); // bottom at 0.018 - 0.0127 = 0.0053 (clear of 0.004!)
    group.add(mouse);

    let isPcOn = true;
    setTvOn = (on: boolean) => {
      isPcOn = on;
      monScreen.material = on ? pcOnMat : pcOffMat;
      rgbStripMat.emissiveIntensity = on ? 0.9 : 0;
    };
    tickInteractive = (elapsed: number) => {
      if (isPcOn) {
        pcOnMat.emissiveIntensity = 0.60 + 0.08 * Math.sin(elapsed * 3.8);
      }
    };
  } else if (kind === 'console-gamepad') {
    // 3-layer sandwich mini console + glowing strip + 2 gamepads + stacked game cases
    addRoundedBox(0.19, 0.010, 0.13, -0.04, 0.005, -0.03, whiteMat, 0.008, 0.003); // y=0..0.010
    addBox(0.17, 0.012, 0.112, -0.04, 0.018, -0.03, darkMetalMat); // y=0.012..0.024, front z=+0.026
    addRoundedBox(0.19, 0.010, 0.13, -0.04, 0.031, -0.03, whiteMat, 0.008, 0.003); // y=0.026..0.036
    const ledBar = addBox(
      0.13,
      0.006,
      0.006,
      -0.04,
      0.018,
      0.031,
      tMat(new THREE.MeshStandardMaterial({ color: '#58C4FF', emissive: '#58C4FF', emissiveIntensity: 0.95 }))
    );
    ledBar.castShadow = false;
    // 2 colorful wireless controllers
    for (const [gx, col] of [[-0.08, mainMat], [0.02, tMat(new THREE.MeshStandardMaterial({ color: '#F08CA4', roughness: 0.5 }))]] as const) {
      addRoundedBox(0.072, 0.016, 0.044, gx, 0.008, 0.072, col, 0.012, 0.003);
      for (const sx of [-0.018, 0.018]) {
        const stick = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 8)), darkMetalMat);
        stick.position.set(gx + sx, 0.021, 0.072);
        group.add(stick);
      }
    }
    // 3 stacked game boxes on right
    for (let i = 0; i < 3; i++) {
      const boxCol = ['#5CA5D6', '#E57A92', '#7BC48A'][i];
      addBox(0.068, 0.012, 0.095, 0.105, 0.006 + i * 0.014, -0.02, tMat(new THREE.MeshStandardMaterial({ color: boxCol, roughness: 0.5 })));
    }
  } else if (kind === 'guitar-stand') {
    // Metal A-frame stand
    for (const sx of [-0.11, 0.11]) {
      const leg = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.34, 8)), darkMetalMat);
      leg.position.set(sx, 0.145, -0.02);
      leg.rotation.z = sx > 0 ? 0.25 : -0.25;
      leg.rotation.x = 0.22;
      group.add(leg);
      addBox(0.018, 0.018, 0.15, sx * 0.85, 0.018, 0.04, darkMetalMat);
    }
    // Single seamless sculpted figure-8 acoustic guitar body (zero overlapping bouts!)
    const gGroup = new THREE.Group();
    gGroup.position.set(0, 0.24, 0.01);
    gGroup.rotation.x = -0.18;

    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(0, -0.165);
    bodyShape.bezierCurveTo(0.115, -0.165, 0.132, -0.045, 0.068, 0.005);
    bodyShape.bezierCurveTo(0.048, 0.022, 0.095, 0.060, 0.092, 0.112);
    bodyShape.bezierCurveTo(0.090, 0.155, 0.042, 0.165, 0, 0.165);
    bodyShape.bezierCurveTo(-0.042, 0.165, -0.090, 0.155, -0.092, 0.112);
    bodyShape.bezierCurveTo(-0.095, 0.060, -0.048, 0.022, -0.068, 0.005);
    bodyShape.bezierCurveTo(-0.132, -0.045, -0.115, -0.165, 0, -0.165);
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    bodyGeo.translate(0, 0, -0.026);
    bodyGeo.computeVertexNormals();
    const guitarBody = new THREE.Mesh(tGeo(bodyGeo), mainMat);
    guitarBody.castShadow = castShadows;
    guitarBody.receiveShadow = castShadows;

    // Soundhole & bridge strictly in front of body face (z = +0.030)
    const rosette = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.038, 0.004, 6, 18)), lightCreamMat);
    rosette.position.set(0, 0.055, 0.032);
    const soundhole = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.006, 16)), darkTrimMat);
    soundhole.rotation.x = Math.PI / 2;
    soundhole.position.set(0, 0.055, 0.033);
    const bridge = addBox(0.064, 0.018, 0.010, 0, -0.068, 0.035, darkTrimMat, gGroup);
    bridge.castShadow = false;
    // Neck strictly above body top (y=0.168..0.388) + headstock strictly above neck (y=0.390..0.466)
    addBox(0.036, 0.220, 0.016, 0, 0.278, 0.008, darkTrimMat, gGroup);
    addBox(0.050, 0.076, 0.014, 0, 0.428, 0.008, mainMat, gGroup);
    for (const px of [-0.030, 0.030]) {
      for (const py of [0.405, 0.428, 0.451]) {
        const peg = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.006, 6, 6)), brassMat);
        peg.position.set(px, py, 0.008);
        gGroup.add(peg);
      }
    }
    gGroup.add(guitarBody, rosette, soundhole);
    group.add(gGroup);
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
    : kind === 'cozy-bed' || kind === 'cozy-bathtub'
    ? 0.72
    : kind === 'glass-shower'
    ? 0.66
    : kind === 'kitchen-counter' ||
      kind === 'vanity-mirror' ||
      kind === 'cozy-sofa' ||
      kind === 'wardrobe-closet' ||
      kind === 'fireplace-cozy' ||
      kind === 'upright-piano' ||
      kind === 'dresser-mirror'
    ? 0.62
    : kind === 'wood-table' ||
      kind === 'wood-shelf' ||
      kind === 'tall-bookshelf' ||
      kind === 'computer-desk' ||
      kind === 'coffee-bar' ||
      kind === 'cup-collection-cabinet' ||
      kind === 'plate-collection-cabinet'
    ? 0.55
    : kind === 'cozy-tv' || kind === 'cozy-armchair'
    ? 0.46
    : kind === 'fridge-floral' ||
      kind === 'stove-retro' ||
      kind === 'washing-machine' ||
      kind === 'bathroom-shelf-tower'
    ? 0.40
    : kind === 'potted-monstera' || kind === 'guitar-stand' || kind === 'desktop-pc'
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
