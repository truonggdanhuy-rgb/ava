import * as THREE from 'three';
import { MOUNT_BY_ID } from '../types/mounts';
import { buildVespaScooter3D } from './mysimsMounts';

let _districtTexScale = 1;
export function setDistrictTexScale(scale: number): void {
  _districtTexScale = Math.max(0.4, Math.min(1, scale));
}

function makeTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const s = _districtTexScale;
  const rw = Math.max(64, Math.round(w * s));
  const rh = Math.max(64, Math.round(h * s));
  const canvas = document.createElement('canvas');
  canvas.width = rw;
  canvas.height = rh;
  const ctx = canvas.getContext('2d')!;
  if (s !== 1) ctx.scale(rw / w, rh / h);
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = s < 1 ? 1 : Math.min(4, maxAnisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

function makeStripeTex(
  colorA: string,
  colorB: string,
  maxAnisotropy: number,
  stripes = 8,
  scalloped = false
): THREE.CanvasTexture {
  return makeTex(
    256,
    128,
    (ctx) => {
      const sw = 256 / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
        ctx.fillRect(i * sw, 0, sw + 1, 128);
      }
      if (scalloped) {
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, 108, 256, 20);
      }
    },
    maxAnisotropy
  );
}

function makeBrickTex(
  base: string,
  mortar: string,
  alt: string,
  maxAnisotropy: number,
  repX = 2,
  repY = 2
): THREE.CanvasTexture {
  return makeTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = mortar;
      ctx.fillRect(0, 0, 256, 256);
      const rows = 8;
      const cols = 4;
      const rh = 256 / rows;
      const cw = 256 / cols;
      for (let r = 0; r < rows; r++) {
        const off = r % 2 === 0 ? 0 : cw * 0.5;
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = (r + c) % 3 === 0 ? alt : base;
          ctx.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
        }
      }
    },
    maxAnisotropy,
    repX,
    repY
  );
}

function makeWoodPlankTex(
  base: string,
  dark: string,
  maxAnisotropy: number,
  vertical = true,
  repX = 2,
  repY = 1
): THREE.CanvasTexture {
  return makeTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 256, 256);
      const count = 8;
      const step = 256 / count;
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
        if (vertical) {
          ctx.fillRect(i * step, 0, step, 256);
          ctx.fillStyle = dark;
          ctx.fillRect(i * step, 0, 2, 256);
        } else {
          ctx.fillRect(0, i * step, 256, step);
          ctx.fillStyle = dark;
          ctx.fillRect(0, i * step, 256, 2);
        }
      }
    },
    maxAnisotropy,
    repX,
    repY
  );
}

function makeFlagstoneTex(maxAnisotropy: number, repX = 2, repY = 1): THREE.CanvasTexture {
  return makeTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#DED3BE';
      ctx.fillRect(0, 0, 256, 256);
      const stones = [
        [8, 8, 56, 36, '#B88456'],
        [72, 10, 48, 34, '#C89B6E'],
        [128, 6, 60, 38, '#9D6A42'],
        [196, 10, 52, 34, '#C09266'],
        [12, 54, 44, 40, '#A67247'],
        [64, 52, 66, 38, '#D2AE84'],
        [138, 54, 46, 40, '#BA885A'],
        [192, 52, 56, 40, '#96633B'],
        [8, 102, 62, 38, '#C89A6C'],
        [78, 100, 54, 42, '#A7744A'],
        [140, 104, 56, 36, '#C49364'],
        [204, 102, 44, 40, '#B58152'],
        [10, 150, 48, 42, '#A16E44'],
        [66, 152, 62, 38, '#C8996B'],
        [136, 148, 48, 44, '#D0AB7F'],
        [192, 150, 56, 40, '#A8764C'],
        [10, 200, 64, 44, '#BA8758'],
        [82, 202, 50, 42, '#9C6840'],
        [140, 200, 60, 44, '#CCA173'],
        [208, 202, 40, 42, '#B07D50'],
      ] as const;
      for (const [x, y, w, h, c] of stones) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 8);
        ctx.fill();
      }
    },
    maxAnisotropy,
    repX,
    repY
  );
}

const VN_FONT_STACK = '"Segoe UI", "Roboto", "DejaVu Sans", Arial, sans-serif';

function makeSignboardTex(
  title: string,
  subtitle: string,
  bg: string,
  border: string,
  textColor: string,
  subColor: string,
  maxAnisotropy: number,
  drawIcon?: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  return makeTex(
    768,
    256,
    (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 768, 256);
      // Soft top sheen highlight
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, 'rgba(255,255,255,0.16)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.12)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 768, 256);

      ctx.strokeStyle = border;
      ctx.lineWidth = 14;
      ctx.strokeRect(14, 14, 740, 228);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 28, 712, 200);

      const centerX = drawIcon ? 338 : 384;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 66px ${VN_FONT_STACK}`;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      const titleY = subtitle ? 104 : 128;
      ctx.strokeText(title, centerX, titleY);
      ctx.fillStyle = textColor;
      ctx.fillText(title, centerX, titleY);

      if (subtitle) {
        ctx.font = `700 34px ${VN_FONT_STACK}`;
        ctx.fillStyle = subColor;
        ctx.fillText(subtitle, centerX, 178);
      }
      if (drawIcon) {
        ctx.save();
        ctx.scale(1.5, 1.33);
        drawIcon(ctx);
        ctx.restore();
      }
    },
    maxAnisotropy
  );
}

function makeChalkMenuTex(title: string, lines: string[], maxAnisotropy: number): THREE.CanvasTexture {
  return makeTex(
    320,
    460,
    (ctx) => {
      ctx.fillStyle = '#1E3F2E';
      ctx.fillRect(0, 0, 320, 460);
      ctx.strokeStyle = '#7A5230';
      ctx.lineWidth = 16;
      ctx.strokeRect(8, 8, 304, 444);
      ctx.fillStyle = '#FEF9C3';
      ctx.font = `800 36px ${VN_FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillText(title, 160, 66);
      ctx.strokeStyle = '#A8D5B5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(46, 90);
      ctx.lineTo(274, 90);
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.font = `700 25px ${VN_FONT_STACK}`;
      lines.forEach((ln, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#FAF7EB' : '#D5EBD9';
        ctx.fillText(ln, 38, 142 + i * 46);
      });
    },
    maxAnisotropy
  );
}

function addMullionWindow(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  frameColor: string,
  glassMat: THREE.Material,
  shutterColor?: string
) {
  const winG = new THREE.Group();
  winG.position.set(x, y, z);
  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.56 });
  const backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06), frameMat);
  winG.add(backing);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.075), glassMat);
  winG.add(pane);
  const barV = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, 0.095), frameMat);
  const barH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, 0.095), frameMat);
  winG.add(barV, barH);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.07, 0.16), frameMat);
  sill.position.set(0, -h * 0.5 - 0.045, 0.05);
  winG.add(sill);
  if (shutterColor) {
    const shMat = new THREE.MeshStandardMaterial({ color: shutterColor, roughness: 0.68 });
    for (const sx of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.18, h + 0.02, 0.055), shMat);
      sh.position.set(sx * (w * 0.5 + 0.14), 0, 0.02);
      winG.add(sh);
    }
  }
  parent.add(winG);
}

function addStripedAwning(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  depth: number,
  colorA: string,
  colorB: string,
  maxAnisotropy: number,
  stripes = 8,
  enableShadows = true
) {
  const mat = new THREE.MeshStandardMaterial({
    map: makeStripeTex(colorA, colorB, maxAnisotropy, stripes, true),
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const ag = new THREE.Group();
  ag.position.set(x, y, z);
  const slope = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, depth), mat);
  slope.rotation.x = 0.44;
  slope.position.set(0, -0.04, depth * 0.42);
  slope.castShadow = enableShadows;
  ag.add(slope);
  const valance = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, 0.04), mat);
  valance.position.set(0, -depth * 0.24 - 0.04, depth * 0.85);
  ag.add(valance);
  // Scalloped bottom tabs
  const tabCount = stripes;
  const tabW = w / tabCount;
  const tabGeo = new THREE.CircleGeometry(tabW * 0.5, 10, Math.PI, Math.PI);
  for (let i = 0; i < tabCount; i++) {
    const tMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? colorA : colorB,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const tab = new THREE.Mesh(tabGeo, tMat);
    tab.position.set(-w * 0.5 + (i + 0.5) * tabW, -depth * 0.24 - 0.115, depth * 0.87);
    ag.add(tab);
  }
  parent.add(ag);
}

function addPottedPlant(parent: THREE.Group, x: number, y: number, z: number, scale = 1) {
  const pg = new THREE.Group();
  pg.position.set(x, y, z);
  pg.scale.setScalar(scale);
  const potMat = new THREE.MeshStandardMaterial({ color: '#C67B48', roughness: 0.78 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#4E3726', roughness: 0.94 });
  const leafDark = new THREE.MeshStandardMaterial({ color: '#2F7D3B', roughness: 0.76 });
  const leafBright = new THREE.MeshStandardMaterial({ color: '#58AE4B', roughness: 0.72 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.28, 12), potMat);
  pot.position.y = 0.14;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.185, 0.055, 12), potMat);
  rim.position.y = 0.27;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.03, 10), soilMat);
  soil.position.y = 0.265;
  pg.add(pot, rim, soil);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.038, 0.26, 7),
    new THREE.MeshStandardMaterial({ color: '#6E4C2D', roughness: 0.86 })
  );
  stem.position.y = 0.38;
  pg.add(stem);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const f = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), i % 2 === 0 ? leafDark : leafBright);
    f.scale.set(1.1, 0.65, 0.8);
    f.position.set(Math.cos(a) * 0.13, 0.54 + (i % 2) * 0.09, Math.sin(a) * 0.13);
    pg.add(f);
  }
  const top = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), leafBright);
  top.position.set(0, 0.68, 0);
  top.scale.set(1.0, 0.72, 1.0);
  pg.add(top);
  parent.add(pg);
}

// ---------------------------------------------------------------------------
// SHARED TIỆM BÁNH-QUALITY PAINTED INTERIOR & ARCHED FRENCH WINDOW TOOLKIT
// ---------------------------------------------------------------------------
type ShopInteriorTheme = 'sweets' | 'cafe' | 'arcade' | 'pet' | 'egg' | 'accessory' | 'furniture';

function makeShopInteriorTex(theme: ShopInteriorTheme, maxAnisotropy: number): THREE.CanvasTexture {
  return makeTex(
    320,
    256,
    (ctx) => {
      // Warm cozy gradient backdrop matched to each shop's storytelling palette
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      if (theme === 'arcade') {
        grad.addColorStop(0, '#23164B');
        grad.addColorStop(0.6, '#3B1E6E');
        grad.addColorStop(1, '#1E1138');
      } else if (theme === 'pet') {
        grad.addColorStop(0, '#FFF8E8');
        grad.addColorStop(1, '#F3DEC0');
      } else if (theme === 'egg') {
        grad.addColorStop(0, '#FFF8DC');
        grad.addColorStop(0.55, '#F5E7FF');
        grad.addColorStop(1, '#E6D4F8');
      } else if (theme === 'accessory') {
        grad.addColorStop(0, '#FFF1F6');
        grad.addColorStop(1, '#F8D4E4');
      } else if (theme === 'furniture') {
        grad.addColorStop(0, '#FAF0DC');
        grad.addColorStop(1, '#E2C9A2');
      } else if (theme === 'cafe') {
        grad.addColorStop(0, '#6E4528');
        grad.addColorStop(1, '#432714');
      } else {
        grad.addColorStop(0, '#FFF2F7');
        grad.addColorStop(1, '#FAD9E8');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 320, 256);

      // Subtle warm glowing pendant lamps near top of interior
      const drawPendant = (px: number, glow: string) => {
        ctx.strokeStyle = 'rgba(70,45,30,0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, 34);
        ctx.stroke();
        const lg = ctx.createRadialGradient(px, 42, 4, px, 42, 54);
        lg.addColorStop(0, glow);
        lg.addColorStop(1, 'rgba(255,240,180,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(px, 42, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFDF0';
        ctx.beginPath();
        ctx.arc(px, 38, 10, 0, Math.PI * 2);
        ctx.fill();
      };
      drawPendant(88, theme === 'arcade' ? 'rgba(56,189,248,0.55)' : 'rgba(255,232,150,0.62)');
      drawPendant(232, theme === 'arcade' ? 'rgba(244,114,182,0.55)' : 'rgba(255,232,150,0.62)');

      // Theme-specific shelves, merchandise & silhouettes
      if (theme === 'arcade') {
        // Prize wall shelves with glowing neon plushies & tokens
        ctx.fillStyle = '#181034';
        ctx.fillRect(18, 72, 284, 16);
        ctx.fillRect(18, 126, 284, 16);
        const prizeCols = ['#F472B6', '#38BDF8', '#FACC15', '#4ADE80', '#C084FC'];
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = prizeCols[i % prizeCols.length];
          ctx.beginPath();
          ctx.arc(46 + i * 44, 58, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(36 + i * 44, 100, 22, 26);
        }
        // Claw machine & arcade cabinet screens
        const drawCab = (cx: number, bodyCol: string, screenCol: string) => {
          ctx.fillStyle = bodyCol;
          ctx.beginPath();
          ctx.roundRect(cx, 138, 66, 118, 8);
          ctx.fill();
          ctx.fillStyle = screenCol;
          ctx.fillRect(cx + 8, 152, 50, 40);
          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = 0.35;
          ctx.fillRect(cx + 12, 156, 18, 12);
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(cx + 22, 208, 6, 0, Math.PI * 2);
          ctx.arc(cx + 42, 208, 6, 0, Math.PI * 2);
          ctx.fill();
        };
        drawCab(28, '#EC4899', '#A5F3FC');
        drawCab(126, '#3B82F6', '#FDE047');
        drawCab(224, '#8B5CF6', '#FBCFE8');
      } else if (theme === 'pet') {
        // Warm wooden shelves with food jars & toys
        ctx.fillStyle = '#9C6B3B';
        ctx.fillRect(16, 86, 288, 12);
        ctx.fillRect(16, 142, 288, 12);
        const cols = ['#F87171', '#60A5FA', '#FACC15', '#4ADE80', '#F472B6'];
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = cols[i];
          ctx.beginPath();
          ctx.roundRect(36 + i * 54, 56, 26, 30, 6);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(49 + i * 54, 126, 14, 0, Math.PI * 2);
          ctx.fill();
        }
        // Cute cozy puppy & kitten beds + silhouettes behind counter
        ctx.fillStyle = '#F28482';
        ctx.beginPath();
        ctx.ellipse(86, 220, 44, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D99E6A';
        ctx.beginPath();
        ctx.arc(86, 198, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(66, 190, 8, 16, 0.3, 0, Math.PI * 2);
        ctx.ellipse(106, 190, 8, 16, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7CC6EE';
        ctx.beginPath();
        ctx.ellipse(230, 220, 44, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F5F5F4';
        ctx.beginPath();
        ctx.arc(230, 200, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(214, 188);
        ctx.lineTo(222, 170);
        ctx.lineTo(230, 186);
        ctx.moveTo(230, 186);
        ctx.lineTo(238, 170);
        ctx.lineTo(246, 188);
        ctx.fill();
      } else if (theme === 'egg') {
        // Golden glass incubator shelves with glowing speckled pastel eggs!
        ctx.fillStyle = '#B47B2B';
        ctx.fillRect(20, 108, 280, 12);
        ctx.fillRect(20, 186, 280, 12);
        const eggs = [
          [72, 82, '#FBCFE8', '#EC4899'],
          [160, 78, '#FEF08A', '#F59E0B'],
          [248, 82, '#BFDBFE', '#3B82F6'],
          [92, 158, '#A7F3D0', '#10B981'],
          [168, 154, '#DDD6FE', '#8B5CF6'],
          [236, 158, '#FED7AA', '#F97316'],
        ] as const;
        for (const [ex, ey, fill, dot] of eggs) {
          ctx.fillStyle = '#D97706';
          ctx.beginPath();
          ctx.ellipse(ex, ey + 20, 24, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.ellipse(ex, ey, 17, 23, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = dot;
          ctx.beginPath();
          ctx.arc(ex - 6, ey - 5, 4, 0, Math.PI * 2);
          ctx.arc(ex + 6, ey + 4, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (theme === 'accessory') {
        // Chic boutique shelving with pastel handbags, hats & sparkling necklace busts
        ctx.fillStyle = '#D4A373';
        ctx.fillRect(18, 92, 284, 9);
        ctx.fillRect(18, 168, 284, 9);
        // Hats on top shelf
        const drawHat = (hx: number, c: string) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.ellipse(hx, 84, 28, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(hx, 78, 15, Math.PI, 0);
          ctx.fill();
        };
        drawHat(74, '#F9A8D4');
        drawHat(160, '#FDE68A');
        drawHat(246, '#C4B5FD');
        // Handbags on middle shelf
        const drawBag = (bx: number, c: string) => {
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(bx + 18, 134, 11, Math.PI, 0);
          ctx.stroke();
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.roundRect(bx, 134, 36, 32, 6);
          ctx.fill();
        };
        drawBag(42, '#DB2777');
        drawBag(142, '#60A5FA');
        drawBag(242, '#F59E0B');
        // Jewelry busts & bow display
        ctx.fillStyle = '#FFF5F8';
        for (const jx of [96, 224]) {
          ctx.beginPath();
          ctx.ellipse(jx, 218, 24, 32, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#EAB308';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(jx, 206, 12, 0, Math.PI);
          ctx.stroke();
        }
      } else if (theme === 'furniture') {
        // Framed wall art + tall oak bookshelf + cozy coral sofa + floor lamp!
        ctx.fillStyle = '#8B5A2B';
        ctx.fillRect(36, 56, 68, 52);
        ctx.fillStyle = '#A7F3D0';
        ctx.fillRect(42, 62, 56, 40);
        // Bookshelf
        ctx.fillStyle = '#7C4F28';
        ctx.fillRect(216, 64, 72, 138);
        const bCols = ['#F87171', '#60A5FA', '#FBBF24', '#34D399'];
        for (let r = 0; r < 3; r++) {
          ctx.fillStyle = '#4A2C12';
          ctx.fillRect(222, 74 + r * 42, 60, 32);
          for (let b = 0; b < 5; b++) {
            ctx.fillStyle = bCols[(r + b) % bCols.length];
            ctx.fillRect(226 + b * 10, 82 + r * 42, 8, 24);
          }
        }
        // Floor lamp
        ctx.fillStyle = '#784A28';
        ctx.fillRect(190, 126, 5, 92);
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.moveTo(174, 134);
        ctx.lineTo(210, 134);
        ctx.lineTo(202, 104);
        ctx.lineTo(182, 104);
        ctx.closePath();
        ctx.fill();
        // Cozy terracotta sofa
        ctx.fillStyle = '#D96B52';
        ctx.beginPath();
        ctx.roundRect(24, 168, 152, 58, 14);
        ctx.fill();
        ctx.fillStyle = '#E88B73';
        ctx.beginPath();
        ctx.roundRect(38, 186, 124, 34, 8);
        ctx.fill();
      } else if (theme === 'cafe') {
        // Warm timber cafe shelves with coffee jars, mugs & espresso machine!
        ctx.fillStyle = '#9A6934';
        ctx.fillRect(16, 84, 288, 12);
        ctx.fillRect(16, 144, 288, 12);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#FEF3C7' : '#D6B892';
          ctx.fillRect(34 + i * 44, 54, 24, 30);
          ctx.fillStyle = '#FFFDF7';
          ctx.beginPath();
          ctx.arc(46 + i * 44, 130, 11, 0, Math.PI * 2);
          ctx.fill();
        }
        // Espresso machine silhouette
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.roundRect(42, 174, 84, 58, 8);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.fillRect(54, 200, 60, 26);
        // Pastry glass cloche
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.ellipse(226, 212, 34, 16, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(184, 212, 84, 10);
      } else {
        // 'sweets' truck interior: cupcake shelves, pastel macarons, smoothie blenders!
        ctx.fillStyle = '#F9C4D6';
        ctx.fillRect(16, 88, 288, 12);
        ctx.fillRect(16, 152, 288, 12);
        const sCols = ['#F472B6', '#FDE047', '#A7F3D0', '#C4B5FD', '#FDBA74'];
        for (let i = 0; i < 5; i++) {
          // Cupcakes
          ctx.fillStyle = '#D99B66';
          ctx.fillRect(34 + i * 56, 70, 28, 18);
          ctx.fillStyle = sCols[i];
          ctx.beginPath();
          ctx.arc(48 + i * 56, 68, 15, Math.PI, 0);
          ctx.fill();
          // Candy jars
          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = 0.65;
          ctx.fillRect(34 + i * 56, 114, 28, 38);
          ctx.globalAlpha = 1;
          ctx.fillStyle = sCols[(i + 2) % sCols.length];
          ctx.fillRect(38 + i * 56, 128, 20, 22);
        }
        // Pastel display cake counter at bottom
        ctx.fillStyle = '#F5D0FE';
        ctx.fillRect(16, 198, 288, 58);
        ctx.fillStyle = '#FFFDF9';
        ctx.fillRect(16, 192, 288, 10);
      }

      // Warm cozy vignette rim so panes feel deeply recessed
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, 320, 256);
    },
    maxAnisotropy
  );
}

function addBakeryStyleArchedWindow(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  width: number,
  rectHeight: number,
  frameColor: string,
  interiorMat: THREE.Material,
  glassOverlayMat: THREE.Material,
  options?: { flowerColorA?: string; flowerColorB?: string; showFlowerBox?: boolean }
) {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.48 });
  const r = width * 0.5;
  const archBaseY = rectHeight * 0.5;

  // 1. Backing frame plate cleanly anchored behind interior (never z-fights with wall!)
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.14, rectHeight + 0.08, 0.03),
    frameMat
  );
  backing.position.set(0, 0, 0.015);
  wg.add(backing);

  // 2. Painted warm shop interior (rect + semicircle arch) at z = +0.036
  const backLower = new THREE.Mesh(new THREE.PlaneGeometry(width, rectHeight), interiorMat);
  backLower.position.set(0, 0, 0.036);
  wg.add(backLower);
  const archBack = new THREE.Mesh(new THREE.CircleGeometry(r, 20, 0, Math.PI), interiorMat);
  archBack.position.set(0, archBaseY, 0.036);
  wg.add(archBack);

  // 3. Glossy translucent reflection glass overlay at z = +0.058 (depthWrite: false!)
  const lowerGlass = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.02, rectHeight - 0.02), glassOverlayMat);
  lowerGlass.position.set(0, 0, 0.058);
  wg.add(lowerGlass);
  const archGlass = new THREE.Mesh(new THREE.CircleGeometry(r - 0.01, 20, 0, Math.PI), glassOverlayMat);
  archGlass.position.set(0, archBaseY, 0.058);
  wg.add(archGlass);

  // 4. Stepped arch frame ring + radial sunburst fanlight muntins at z = +0.082
  const archRim = new THREE.Mesh(new THREE.RingGeometry(r - 0.04, r + 0.065, 22, 1, 0, Math.PI), frameMat);
  archRim.position.set(0, archBaseY, 0.084);
  wg.add(archRim);
  for (const ang of [Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.024, r - 0.03, 0.024), frameMat);
    spoke.position.set(Math.cos(ang) * (r * 0.48), archBaseY + Math.sin(ang) * (r * 0.48), 0.076);
    spoke.rotation.z = ang - Math.PI * 0.5;
    wg.add(spoke);
  }

  // 5. Side mullions & crisp grid bars strictly offset in front of glass
  for (const sx of [-r, r]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.075, rectHeight + 0.04, 0.06), frameMat);
    side.position.set(sx, 0, 0.068);
    wg.add(side);
  }
  const transBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.045, 0.055), frameMat);
  transBar.position.set(0, archBaseY, 0.08);
  wg.add(transBar);
  const midV = new THREE.Mesh(new THREE.BoxGeometry(0.028, rectHeight, 0.03), frameMat);
  midV.position.set(0, 0, 0.078);
  wg.add(midV);
  const midH = new THREE.Mesh(new THREE.BoxGeometry(width, 0.028, 0.03), frameMat);
  midH.position.set(0, 0, 0.08);
  wg.add(midH);

  // 6. Projecting molded sill
  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, 0.065, 0.16), frameMat);
  sill.position.set(0, -rectHeight * 0.5 - 0.032, 0.095);
  wg.add(sill);

  // Optional cute window flower box matching Tiệm Bánh!
  if (options?.showFlowerBox !== false) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.11, 0.14), frameMat);
    box.position.set(0, -rectHeight * 0.5 - 0.115, 0.13);
    wg.add(box);
    const leafMat = new THREE.MeshStandardMaterial({ color: '#3F9E4A', roughness: 0.78 });
    const faMat = new THREE.MeshStandardMaterial({ color: options?.flowerColorA ?? '#F472B6', roughness: 0.6 });
    const fbMat = new THREE.MeshStandardMaterial({ color: options?.flowerColorB ?? '#FDE047', roughness: 0.6 });
    for (let i = -1; i <= 1; i++) {
      const fx = i * (width * 0.24);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), leafMat);
      leaf.scale.set(1.25, 0.72, 0.9);
      leaf.position.set(fx, -rectHeight * 0.5 - 0.035, 0.16);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), i === 0 ? fbMat : faMat);
      fl.position.set(fx + (i === 0 ? 0.02 : -0.02), -rectHeight * 0.5 + 0.015, 0.185);
      wg.add(leaf, fl);
    }
  }

  parent.add(wg);
}

function makeGlossyWindowGlassMat(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.24,
    depthWrite: false,
  });
}

// ---------------------------------------------------------------------------
// EXACT ARCHITECTURAL ROOF & BOTANICAL FLORAL HELPERS (Zero 45° Cone Hacks!)
// ---------------------------------------------------------------------------
function makeRoofShingleTex(
  base: string,
  dark: string,
  highlight: string,
  maxAnisotropy: number,
  repX = 4,
  repY = 3
): THREE.CanvasTexture {
  return makeTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 256, 256);
      const rows = 6;
      const cols = 6;
      const rh = 256 / rows;
      const cw = 256 / cols;
      for (let r = 0; r < rows; r++) {
        const off = r % 2 === 0 ? 0 : cw * 0.5;
        for (let c = -1; c <= cols; c++) {
          const sx = c * cw + off;
          const sy = r * rh;
          ctx.fillStyle = (r + c) % 3 === 0 ? highlight : base;
          ctx.beginPath();
          ctx.arc(sx + cw * 0.5, sy + rh * 0.48, cw * 0.54, 0, Math.PI, false);
          ctx.lineTo(sx, sy);
          ctx.lineTo(sx + cw, sy);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = dark;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(sx + cw * 0.5, sy + rh * 0.48, cw * 0.52, 0.15, Math.PI - 0.15, false);
          ctx.stroke();
        }
      }
    },
    maxAnisotropy,
    repX,
    repY
  );
}

/**
 * Exact rectangular pitched gable roof extruded along X.
 * Front/back slopes face ±Z; triangular gable ends sit flush at ±w/2.
 */
function addPitchedGableRoof(
  parent: THREE.Group,
  w: number,
  d: number,
  h: number,
  yBase: number,
  zCenter: number,
  roofMat: THREE.Material,
  gableWallMat: THREE.Material,
  trimMat: THREE.Material,
  enableShadows: boolean
) {
  const rg = new THREE.Group();
  rg.position.set(0, yBase, zCenter);

  const halfD = d * 0.5;
  const slopeAng = Math.atan2(h, halfD);
  const cosA = Math.cos(slopeAng);
  const sinA = Math.sin(slopeAng);
  const thick = 0.12;
  const eaveOver = 0.22;

  // Solid triangular gable core strictly INSET inside roof underside & bargeboards (ZERO Z-fighting!)
  const coreHalfD = Math.max(0.12, halfD - 0.08);
  const coreH = Math.max(0.08, h - 0.10);
  const coreW = Math.max(0.16, w - 0.42);
  const coreShape = new THREE.Shape();
  coreShape.moveTo(-coreHalfD, 0);
  coreShape.lineTo(coreHalfD, 0);
  coreShape.lineTo(0, coreH);
  coreShape.closePath();

  const coreGeo = new THREE.ExtrudeGeometry(coreShape, { depth: coreW, bevelEnabled: false });
  coreGeo.translate(0, 0, -coreW * 0.5);
  coreGeo.rotateY(Math.PI / 2);
  const coreMesh = new THREE.Mesh(coreGeo, gableWallMat);
  coreMesh.castShadow = enableShadows;
  coreMesh.receiveShadow = enableShadows;
  rg.add(coreMesh);

  // Thick overhanging sloped roof planes shifted strictly outward along surface normal
  // Top edge stops short inside the ridge cap so left/right slabs NEVER collide or cross!
  const rawSlopeLen = Math.hypot(halfD, h);
  const ridgeGap = 0.055;
  const slabLen = Math.max(0.18, rawSlopeLen - ridgeGap + eaveOver);
  const midAlong = (eaveOver + ridgeGap) * 0.5; // shift down-slope from raw midpoint
  const normalOffset = thick * 0.5 + 0.018;
  const slabW = Math.max(0.2, w - 0.14); // tucks strictly inside bargeboards (ZERO coplanar ends!)

  for (const side of [-1, 1]) {
    const midY = h * 0.5 - sinA * midAlong + cosA * normalOffset;
    const midZ = side * (halfD * 0.5 + cosA * midAlong + sinA * normalOffset);

    const slab = new THREE.Mesh(new THREE.BoxGeometry(slabW, thick, slabLen), roofMat);
    slab.position.set(0, midY, midZ);
    slab.rotation.x = side * slopeAng;
    slab.castShadow = enableShadows;
    slab.receiveShadow = enableShadows;
    rg.add(slab);

    // Crisp horizontal eave fascia board strictly in front of lower slab lip
    const eaveY = -sinA * eaveOver + cosA * (normalOffset * 0.45);
    const eaveZ = side * (halfD + cosA * (eaveOver + 0.045));
    const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.11, 0.065), trimMat);
    eave.position.set(0, eaveY, eaveZ);
    rg.add(eave);

    // Gable end bargeboards strictly taller/longer than slabs (ZERO shared coplanar face!)
    for (const ex of [-w * 0.5 + 0.045, w * 0.5 - 0.045]) {
      const barge = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, thick + 0.055, slabLen + 0.04),
        trimMat
      );
      barge.position.set(ex, midY, midZ);
      barge.rotation.x = side * slopeAng;
      rg.add(barge);
    }
  }

  // Sculpted ridge cap beam sitting cleanly over both upper slab edges
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.10, 0.14, 0.24), trimMat);
  ridge.position.set(0, h + cosA * normalOffset + 0.04, 0);
  rg.add(ridge);

  parent.add(rg);
}

/**
 * Exact rectangular hip/mansard frustum BufferGeometry with outward-facing normals.
 * Bottom spans (±w/2, 0, ±d/2); top spans (±(w/2 - insetX), h, ±(d/2 - insetZ)).
 */
function makeMansardRoofGeo(
  w: number,
  d: number,
  h: number,
  insetX: number,
  insetZ: number
): THREE.BufferGeometry {
  const bx = w * 0.5;
  const bz = d * 0.5;
  const tx = bx - insetX;
  const tz = bz - insetZ;

  // 8 corners: 0..3 bottom (FL, FR, BR, BL), 4..7 top (FL, FR, BR, BL)
  const p = [
    [-bx, 0, bz],
    [bx, 0, bz],
    [bx, 0, -bz],
    [-bx, 0, -bz],
    [-tx, h, tz],
    [tx, h, tz],
    [tx, h, -tz],
    [-tx, h, -tz],
  ];

  const quads: Array<[number, number, number, number]> = [
    [0, 1, 5, 4], // Front (+Z)
    [1, 2, 6, 5], // Right (+X)
    [2, 3, 7, 6], // Back (-Z)
    [3, 0, 4, 7], // Left (-X)
    [4, 5, 6, 7], // Top
    [3, 2, 1, 0], // Bottom
  ];

  const pos: number[] = [];
  const uv: number[] = [];
  for (const [a, b, c, dd] of quads) {
    pos.push(...p[a], ...p[b], ...p[c], ...p[a], ...p[c], ...p[dd]);
    uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

// Shared module-level caches for flower tufts (cuts ~450 duplicate materials/geos with ZERO visual change!)
let _sharedFlowerGeos: {
  blade: THREE.BufferGeometry;
  petal: THREE.BufferGeometry;
  stem: THREE.BufferGeometry;
  core: THREE.BufferGeometry;
} | null = null;
const _sharedFlowerMats = new Map<string, THREE.MeshStandardMaterial>();

function getSharedFlowerAssets() {
  if (!_sharedFlowerGeos) {
    const blade = new THREE.ConeGeometry(0.052, 0.22, 4);
    blade.scale(1.0, 1.0, 0.28);
    blade.translate(0, 0.11, 0);
    const petal = new THREE.SphereGeometry(0.034, 7, 5);
    petal.scale(1.18, 0.42, 0.85);
    const stem = new THREE.CylinderGeometry(0.008, 0.011, 1.0, 5);
    const core = new THREE.SphereGeometry(0.022, 6, 5);
    _sharedFlowerGeos = { blade, petal, stem, core };
  }
  return _sharedFlowerGeos;
}

function getSharedFlowerMat(color: string, roughness = 0.58): THREE.MeshStandardMaterial {
  const key = `${color}_${roughness}`;
  let mat = _sharedFlowerMats.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.16 });
    _sharedFlowerMats.set(key, mat);
  }
  return mat;
}

export function resetDistrictSharedCaches() {
  if (_sharedFlowerGeos) {
    _sharedFlowerGeos.blade.dispose();
    _sharedFlowerGeos.petal.dispose();
    _sharedFlowerGeos.stem.dispose();
    _sharedFlowerGeos.core.dispose();
    _sharedFlowerGeos = null;
  }
  _sharedFlowerMats.forEach((m) => m.dispose());
  _sharedFlowerMats.clear();
}

/**
 * Rich, delicate multi-petal flower tuft with radiating leaf blades, stems, 5-petal rosettes & buds.
 */
function buildLushFlowerTuft(colors: string[], seed = 1, scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const geos = getSharedFlowerAssets();
  const leafDark = getSharedFlowerMat('#2F7D3B', 0.78);
  const leafMid = getSharedFlowerMat('#45A049', 0.74);
  const leafTip = getSharedFlowerMat('#6CC056', 0.72);
  const stemMat = getSharedFlowerMat('#3E8E41', 0.82);
  const centerMat = getSharedFlowerMat('#FDE047', 0.55);

  // Radiating layered pointed foliage blades (organic, never flat green balls!)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + seed * 0.43;
    const tilt = 0.48 + (i % 3) * 0.22;
    const blade = new THREE.Mesh(
      geos.blade,
      i % 3 === 0 ? leafDark : i % 2 === 0 ? leafMid : leafTip
    );
    blade.position.set(Math.cos(a) * 0.035, 0.0, Math.sin(a) * 0.035);
    blade.rotation.set(Math.sin(a) * tilt, -a, -Math.cos(a) * tilt);
    const sc = 0.78 + ((i * 37 + seed * 13) % 10) * 0.04;
    blade.scale.set(sc, sc * (0.9 + (i % 2) * 0.24), 1);
    g.add(blade);
  }

  // Slender stems carrying 5-petal rosettes & delicate buds at varied heights
  const bloomCount = Math.min(4, Math.max(2, colors.length));
  for (let i = 0; i < bloomCount; i++) {
    const ang = (i / bloomCount) * Math.PI * 2 + seed * 0.87;
    const rad = i === 0 ? 0.015 : 0.088 + (i % 2) * 0.025;
    const h = i === 0 ? 0.24 : 0.165 + ((i * 19 + seed) % 5) * 0.018;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;

    const stem = new THREE.Mesh(geos.stem, stemMat);
    stem.scale.set(1, h, 1);
    stem.position.set(bx * 0.6, h * 0.5, bz * 0.6);
    stem.rotation.z = -bx * 1.1;
    stem.rotation.x = bz * 1.1;
    g.add(stem);

    const head = new THREE.Group();
    head.position.set(bx, h, bz);
    head.rotation.set(bz * 1.6, ang, -bx * 1.6);
    const pMat = getSharedFlowerMat(colors[i % colors.length], 0.58);
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(geos.petal, pMat);
      pet.position.set(Math.cos(pa) * 0.034, 0, Math.sin(pa) * 0.034);
      pet.rotation.y = -pa;
      head.add(pet);
    }
    const core = new THREE.Mesh(geos.core, centerMat);
    core.position.y = 0.012;
    head.add(core);
    g.add(head);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 1. XE ĂN VẶT — DETAILED RETRO BAKERY/SWEETS FOOD TRUCK (Zero Flicker, Zero Clipping!)
// ---------------------------------------------------------------------------
export function buildSnackTruckSweetsShop(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({
    map: makeTex(
      256,
      256,
      (ctx) => {
        ctx.fillStyle = '#FCECF2';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = '#F3C7DA';
        ctx.lineWidth = 4;
        for (let i = 0; i <= 256; i += 64) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, 256);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(256, i);
          ctx.stroke();
        }
      },
      maxAnisotropy,
      3,
      2
    ),
    roughness: 0.84,
  });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.052, 2.95), padMat);
  pad.position.set(0, 0.026, 0.1);
  pad.receiveShadow = enableShadows;
  g.add(pad);

  const creamMat = new THREE.MeshStandardMaterial({ color: '#FFF9FC', roughness: 0.42 });
  const pastelPinkMat = new THREE.MeshStandardMaterial({ color: '#F9B8D0', roughness: 0.45 });
  const roseTrimMat = new THREE.MeshStandardMaterial({ color: '#EC7AA6', roughness: 0.4 });
  const lavenderMat = new THREE.MeshStandardMaterial({ color: '#DFC7F2', roughness: 0.48 });
  const butterMat = new THREE.MeshStandardMaterial({ color: '#FDE8B0', roughness: 0.52 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#F5C451', metalness: 0.55, roughness: 0.28 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#4B5563', roughness: 0.78 });
  const hubMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', metalness: 0.45, roughness: 0.3 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FDE68A',
    emissiveIntensity: 1.0,
    roughness: 0.18,
  });
  const heartGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFE4EC',
    emissive: '#F472B6',
    emissiveIntensity: 0.82,
    roughness: 0.2,
  });
  const sweetsInteriorMat = new THREE.MeshStandardMaterial({
    map: makeShopInteriorTex('sweets', maxAnisotropy),
    emissive: '#FDE68A',
    emissiveIntensity: 0.14,
    roughness: 0.4,
  });
  const glassOverlay = makeGlossyWindowGlassMat();

  // Main truck group facing -Z (toward Main Avenue & Coffee Shop)
  const truck = new THREE.Group();
  truck.position.set(0.18, 0.052, 0.52);
  truck.rotation.y = Math.PI;
  g.add(truck);

  // Clean pastel side paneling texture (non-overlapping frosting band!)
  const sideStripeTex = makeTex(
    256,
    128,
    (ctx) => {
      ctx.fillStyle = '#FFF7FA';
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#F9C2D4';
      ctx.fillRect(0, 0, 256, 26);
      ctx.fillStyle = '#FCE6AE';
      ctx.fillRect(0, 26, 256, 18);
      ctx.fillStyle = '#E5D3F4';
      ctx.fillRect(0, 86, 256, 42);
      ctx.fillStyle = '#F48CB3';
      for (let x = 0; x < 256; x += 32) {
        ctx.beginPath();
        ctx.arc(x + 16, 26, 11, 0, Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = '#F472B6';
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(16 + i * 32, 66, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy
  );
  const bodySideMat = new THREE.MeshStandardMaterial({ map: sideStripeTex, roughness: 0.46 });

  // Lower chassis (top at y=0.92, back at z=-0.68, front at z=+0.68)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.68, 1.36), bodySideMat);
  chassis.position.set(0, 0.58, 0);
  chassis.castShadow = enableShadows;
  chassis.receiveShadow = enableShadows;
  truck.add(chassis);

  // Cream waist belt molding cleanly separating chassis & upper cabin (zero coplanar seam!)
  const waistTrim = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.06, 1.42), creamMat);
  waistTrim.position.set(0, 0.92, 0);
  truck.add(waistTrim);

  // Metallic bumper trim cleanly outside chassis faces (front & rear!)
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.1, 0.08), creamMat);
  frontBumper.position.set(0, 0.28, 0.72);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.1, 0.08), creamMat);
  rearBumper.position.set(0, 0.28, -0.72);
  truck.add(frontBumper, rearBumper);

  // Cute glowing taillights on exterior rear chassis
  for (const tx of [-1.02, 1.02]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.04), heartGlowMat);
    tail.position.set(tx, 0.56, -0.70);
    truck.add(tail);
  }

  // Left & Right side pillars strictly between waistTrim top (0.95) and roof bottom (1.92),
  // slightly inset in Z (-0.66..0.66) so ZERO coplanar overlap with chassis!
  for (const sx of [-1.26, 1.26]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.97, 1.32), bodySideMat);
    pillar.position.set(sx, 1.435, 0);
    pillar.castShadow = enableShadows;
    truck.add(pillar);
  }

  // Back wall trimmed STRICTLY between the two pillars (x: -1.18..1.18, y: 0.95..1.92, z: -0.66..-0.52)
  // ZERO overlap with pillars, chassis, or roof!
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.97, 0.14), bodySideMat);
  backWall.position.set(0, 1.435, -0.59);
  backWall.castShadow = enableShadows;
  truck.add(backWall);

  // Neat pastel rear decorative window & heart emblem strictly proud of backWall (-0.66 -> -0.685)
  const rearFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.56, 0.03), creamMat);
  rearFrame.position.set(0, 1.48, -0.675);
  const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.42, 0.03), pastelPinkMat);
  rearStripe.position.set(0, 1.48, -0.695);
  const rearHeart = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 16), heartGlowMat);
  rearHeart.position.set(0, 1.48, -0.715);
  truck.add(rearFrame, rearStripe, rearHeart);

  const interiorBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 0.92), sweetsInteriorMat);
  interiorBackdrop.position.set(0, 1.43, -0.50);
  truck.add(interiorBackdrop);

  // Front window frame strictly between pillars & non-overlapping with headerBar
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.14, 0.08), creamMat);
  headerBar.position.set(0, 1.85, 0.67);
  const windowLeft = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.96, 0.08), creamMat);
  windowLeft.position.set(-1.14, 1.43, 0.67);
  const windowRight = windowLeft.clone();
  windowRight.position.x = 1.14;
  truck.add(headerBar, windowLeft, windowRight);

  // Cute sculpted rounded roof overhang strictly seated on pillar top (y=1.92)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.80, 0.20, 1.50), pastelPinkMat);
  roof.position.set(0, 2.02, 0);
  roof.castShadow = enableShadows;
  const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.08, 1.32), creamMat);
  roofCrown.position.set(0, 2.16, 0);
  truck.add(roof, roofCrown);

  // Cute rounded driver cab (strictly clear of left chassis face at x=-1.34!)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.94, 1.20), lavenderMat);
  cab.position.set(-1.69, 0.80, 0);
  cab.castShadow = enableShadows;
  const cabRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 1.18, 16, 1, false, 0, Math.PI),
    creamMat
  );
  cabRoof.rotation.set(Math.PI / 2, 0, 0);
  cabRoof.position.set(-1.49, 1.26, 0);
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.44, 0.96),
    new THREE.MeshStandardMaterial({ color: '#BAE6FD', roughness: 0.12, metalness: 0.3 })
  );
  windshield.position.set(-2.03, 1.10, 0);
  windshield.rotation.z = -0.18;
  // Round headlights
  for (const hz of [-0.36, 0.36]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), lampGlowMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(-2.04, 0.56, hz);
    truck.add(hl);
  }
  truck.add(cab, cabRoof, windshield);

  // 4 detailed rounded tires with hubcaps strictly outside chassis faces
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.16, 18);
  wheelGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12);
  hubGeo.rotateX(Math.PI / 2);
  for (const [wx, wz] of [
    [-1.12, 0.72],
    [0.92, 0.72],
    [-1.12, -0.72],
    [0.92, -0.72],
  ]) {
    const wh = new THREE.Mesh(wheelGeo, tireMat);
    wh.position.set(wx, 0.28, wz);
    const hb = new THREE.Mesh(hubGeo, hubMat);
    hb.position.set(wx, 0.28, wz + (wz > 0 ? 0.09 : -0.09));
    truck.add(wh, hb);
  }

  // 3D Interior Props clearly visible inside the open serving bay!
  const tileBackCounter = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.28, 0.34), lavenderMat);
  tileBackCounter.position.set(0, 1.08, -0.32);
  const counterTopSlab = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.05, 0.38), creamMat);
  counterTopSlab.position.set(0, 1.24, -0.32);
  truck.add(tileBackCounter, counterTopSlab);

  // Glowing neon heart wall sconce on back interior wall
  const wallHeart = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 18), heartGlowMat);
  wallHeart.position.set(0.0, 1.56, -0.45);
  const wallHeartDot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), lampGlowMat);
  wallHeartDot.position.set(0.0, 1.56, -0.44);
  truck.add(wallHeart, wallHeartDot);

  // 2-tier Glass Pastry Display Case with colorful miniature cupcakes & cake slices!
  const caseGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.38, 0.32),
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      depthWrite: false,
    })
  );
  caseGlass.position.set(-0.62, 1.18, 0.22);
  const caseBase = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.05, 0.34), creamMat);
  caseBase.position.set(-0.62, 0.98, 0.22);
  const caseShelf = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.025, 0.28), creamMat);
  caseShelf.position.set(-0.62, 1.17, 0.22);
  truck.add(caseBase, caseShelf, caseGlass);
  const pastryColors = ['#F472B6', '#FDE047', '#A7F3D0', '#C4B5FD', '#FB923C', '#FFFFFF'];
  for (let i = 0; i < 6; i++) {
    const px = -0.90 + (i % 3) * 0.28;
    const py = i < 3 ? 1.03 : 1.22;
    const cupW = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.036, 0.055, 8),
      butterMat
    );
    cupW.position.set(px, py, 0.22);
    const frost = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 6),
      new THREE.MeshStandardMaterial({ color: pastryColors[i], roughness: 0.48 })
    );
    frost.position.set(px, py + 0.042, 0.22);
    truck.add(cupW, frost);
  }

  // Pastel Mint Soft-Serve Ice Cream Machine (left rear counter)
  const machineBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.44, 0.28),
    new THREE.MeshStandardMaterial({ color: '#99F6E4', roughness: 0.36, metalness: 0.15 })
  );
  machineBody.position.set(-0.76, 1.46, -0.32);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.10, 8), goldMat);
  nozzle.position.set(-0.76, 1.44, -0.16);
  const swirl = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.12, 8), pastelPinkMat);
  swirl.position.set(-0.76, 1.33, -0.16);
  truck.add(machineBody, nozzle, swirl);

  // Blender & colorful boba cups (right rear counter)
  const blenderBase = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.10, 10), roseTrimMat);
  blenderBase.position.set(0.68, 1.30, -0.30);
  const blenderJar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.052, 0.20, 10),
    new THREE.MeshStandardMaterial({ color: '#FBCFE8', transparent: true, opacity: 0.65, roughness: 0.12 })
  );
  blenderJar.position.set(0.68, 1.45, -0.30);
  truck.add(blenderBase, blenderJar);
  for (const [bx, col] of [
    [0.44, '#FDE047'],
    [0.92, '#C4B5FD'],
  ] as const) {
    const boba = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.036, 0.13, 8),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 })
    );
    boba.position.set(bx, 1.32, -0.30);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 5), roseTrimMat);
    straw.position.set(bx, 1.42, -0.30);
    straw.rotation.z = 0.2;
    truck.add(boba, straw);
  }

  // Adorable pink bunny baker mascot peeking cheerfully behind counter (x=0.06, z=-0.02)
  const mascotBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 10), creamMat);
  mascotBody.position.set(0.06, 1.04, -0.02);
  const mascotHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), pastelPinkMat);
  mascotHead.position.set(0.06, 1.24, -0.02);
  truck.add(mascotBody, mascotHead);
  for (const ex of [-0.08, 0.08]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.15, 8), pastelPinkMat);
    ear.position.set(0.06 + ex, 1.42, -0.02);
    truck.add(ear);
  }

  // Warm interior hanging pendant lights on slim cords
  for (const px of [-0.62, 0, 0.62]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 5), goldMat);
    cord.position.set(px, 1.84, 0.12);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.075, 10), pastelPinkMat);
    shade.position.set(px, 1.72, 0.12);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), lampGlowMat);
    bulb.position.set(px, 1.67, 0.12);
    truck.add(cord, shade, bulb);
  }

  // Wide front wooden-white serving counter shelf protruding cleanly forward (z=0.90)
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.08, 0.42), creamMat);
  shelf.position.set(0, 0.94, 0.90);
  shelf.castShadow = enableShadows;
  truck.add(shelf);
  // Crisp bunting flags strictly in front of chassis (z=1.10)
  const triGeo = new THREE.ConeGeometry(0.075, 0.14, 3);
  triGeo.rotateZ(Math.PI);
  for (let i = 0; i < 9; i++) {
    const bx = -0.88 + i * 0.22;
    const tri = new THREE.Mesh(triGeo, i % 2 === 0 ? roseTrimMat : lavenderMat);
    tri.position.set(bx, 0.82, 1.09);
    truck.add(tri);
  }

  // Counter props cleanly spaced on shelf (y=0.98+, z=0.90 — zero clipping with window frames!)
  const counterCake = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.14, 14), butterMat);
  counterCake.position.set(-0.56, 1.05, 0.92);
  const counterCakeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14), roseTrimMat);
  counterCakeTop.position.set(-0.56, 1.16, 0.92);
  truck.add(counterCake, counterCakeTop);
  for (const cx of [0.16, 0.34]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.13, 10), roseTrimMat);
    cup.position.set(cx, 1.045, 0.92);
    truck.add(cup);
  }
  // Glowing Heart Counter Lamp neatly perched on far right end of shelf (x=0.78, z=0.92)
  const heartStand = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.05, 10), goldMat);
  heartStand.position.set(0.78, 1.005, 0.92);
  const heartRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 10, 20), heartGlowMat);
  heartRing.position.set(0.78, 1.14, 0.92);
  const heartCore = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), lampGlowMat);
  heartCore.position.set(0.78, 1.14, 0.92);
  truck.add(heartStand, heartRing, heartCore);

  // Scalloped awning with crisp metal support arms & warm hanging bulbs
  addStripedAwning(truck, 0, 1.94, 0.72, 2.52, 0.56, '#FFFFFF', '#F7A8C4', maxAnisotropy, 8, enableShadows);
  for (let i = 0; i < 8; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), lampGlowMat);
    bulb.position.set(-0.98 + i * 0.28, 1.62 - Math.sin((i / 7) * Math.PI) * 0.04, 0.84);
    truck.add(bulb);
  }

  // Rooftop balustrade + crisp separated giant candy lollipop & cupcake display!
  const railH = 0.26;
  const addRailSegment = (x0: number, z0: number, x1: number, z1: number, posts: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.05), creamMat);
    bar.position.set((x0 + x1) * 0.5, 2.20 + railH, (z0 + z1) * 0.5);
    bar.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    truck.add(bar);
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, railH, 8), creamMat);
      p.position.set(x0 + (x1 - x0) * t, 2.20 + railH * 0.5, z0 + (z1 - z0) * t);
      truck.add(p);
    }
  };
  addRailSegment(-1.18, 0.60, 1.18, 0.60, 8);
  addRailSegment(-1.18, -0.60, 1.18, -0.60, 8);
  addRailSegment(-1.18, -0.60, -1.18, 0.60, 4);
  addRailSegment(1.18, -0.60, 1.18, 0.60, 4);

  // Rooftop Giant Striped Cupcake & Cherry Cake (raised cleanly above roofCrown at y=2.20!)
  const cupBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.34, 0.52, 18),
    new THREE.MeshStandardMaterial({
      map: makeStripeTex('#F9A8C4', '#FFFFFF', maxAnisotropy, 12),
      roughness: 0.58,
    })
  );
  cupBase.position.set(0.36, 2.46, 0);
  cupBase.castShadow = enableShadows;
  const cupFrosting = new THREE.Mesh(new THREE.SphereGeometry(0.43, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), butterMat);
  cupFrosting.position.set(0.36, 2.70, 0);
  cupFrosting.scale.set(1, 0.7, 1);
  truck.add(cupBase, cupFrosting);

  const cake2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.28, 16), pastelPinkMat);
  cake2.position.set(-0.46, 2.34, 0);
  const cherry = new THREE.Mesh(
    new THREE.SphereGeometry(0.10, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#E11D48', roughness: 0.22 })
  );
  cherry.position.set(-0.46, 2.58, 0);
  const stem = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.014, 6, 12, Math.PI * 1.1),
    new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.55 })
  );
  stem.position.set(-0.46, 2.68, 0);
  truck.add(cake2, cherry, stem);

  // Side framed decorative window (cleanly clear of candy sticks & stools!)
  addBakeryStyleArchedWindow(truck, 1.35, 1.38, 0, 0.74, 0.54, '#FFFFFF', sweetsInteriorMat, glassOverlay, {
    showFlowerBox: false,
  });
  // Rotate side window to face +X wall cleanly
  const sideWin = truck.children[truck.children.length - 1];
  sideWin.rotation.y = Math.PI / 2;

  // Standing coral bar stools strictly clear of side wall
  const stoolMat = new THREE.MeshStandardMaterial({ color: '#F59E7B', roughness: 0.5 });
  for (const sz of [-0.26, 0.26]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.068, 0.28, 10), creamMat);
    leg.position.set(1.76, 0.14, sz);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.055, 14), stoolMat);
    seat.position.set(1.76, 0.30, sz);
    truck.add(leg, seat);
  }

  // Outdoor round lace rug (slightly raised at y=0.058 to prevent z-fighting with pad y=0.052)
  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 24),
    new THREE.MeshStandardMaterial({ color: '#FFF5F8', roughness: 0.9 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(-1.18, 0.058, -0.82);
  g.add(rug);

  // Sim-proportioned café table (y=0.40) + tiny cake
  const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.10, 0.38, 10), creamMat);
  tblLeg.position.set(-1.35, 0.24, -0.82);
  const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.042, 16), creamMat);
  tblTop.position.set(-1.35, 0.44, -0.82);
  const tblCake = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 14), pastelPinkMat);
  tblCake.position.set(-1.35, 0.53, -0.82);
  const tblBow = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshStandardMaterial({ color: '#F43F5E' }));
  tblBow.position.set(-1.35, 0.62, -0.82);
  g.add(tblLeg, tblTop, tblCake, tblBow);

  // Two cute Sim-scaled outdoor chairs (seat top y=0.22m, aligned with snack-chair-1 & 2)
  for (const [cx, cz, ry] of [
    [-1.68, -0.82, 0.45],
    [-1.06, -0.88, -0.4],
  ]) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0.052, cz);
    cg.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.036, 12), creamMat);
    seat.position.y = 0.21;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.21, 0.03), creamMat);
    back.position.set(0, 0.32, -0.12);
    cg.add(seat, back);
    for (const [lx, lz] of [
      [-0.085, -0.085],
      [0.085, -0.085],
      [-0.085, 0.085],
      [0.085, 0.085],
    ]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.21, 6), creamMat);
      l.position.set(lx, 0.105, lz);
      cg.add(l);
    }
    g.add(cg);
  }

  // Tall standing pastel balloons anchored strictly clear of truck & candy window!
  for (const [bx, bz, col, h] of [
    [-1.92, -0.18, '#F9A8D4', 1.42],
    [1.82, -0.45, '#FBCFE8', 1.50],
  ] as const) {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, h, 6), creamMat);
    stick.position.set(bx, h * 0.5 + 0.05, bz);
    const balloon = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.05 })
    );
    balloon.position.set(bx, h + 0.16, bz);
    balloon.scale.set(1, 1.08, 1);
    g.add(stick, balloon);
  }

  // Cute chalk menu A-frame board
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.48, 0.045),
    new THREE.MeshStandardMaterial({
      map: makeChalkMenuTex('MENU', ['Kem dâu', 'Bánh su', 'Trà sữa', 'Macaron'], maxAnisotropy),
      roughness: 0.75,
    })
  );
  board.position.set(1.24, 0.30, -0.96);
  board.rotation.x = 0.18;
  g.add(board);

  return g;
}

// ---------------------------------------------------------------------------
// 2. QUÁN CÀ PHÊ — COZY TWO-STORY TIMBER COFFEE SHOP (Inspired 100% by Image 2)
// ---------------------------------------------------------------------------
export function buildCoffeeShopBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    map: makeFlagstoneTex(maxAnisotropy, 3, 2),
    roughness: 0.86,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: makeWoodPlankTex('#D8A35A', '#9A6934', maxAnisotropy, true, 3, 1),
    roughness: 0.76,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#5A3A22', roughness: 0.78 });
  const shingleMat = new THREE.MeshStandardMaterial({ color: '#6E5035', roughness: 0.84 });
  const stuccoMat = new THREE.MeshStandardMaterial({ color: '#F6F4EC', roughness: 0.8 });
  const glassWarmMat = new THREE.MeshStandardMaterial({
    color: '#FFEBC2',
    emissive: '#F59E0B',
    emissiveIntensity: 0.32,
    roughness: 0.18,
  });

  // Raised flagstone terrace patio (front patio z: +0.98..+2.05 walkable!)
  const patio = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.082, 3.28), stoneMat);
  patio.position.set(0, 0.041, 0.42);
  patio.receiveShadow = enableShadows;
  g.add(patio);

  // Subtle step along the cafe front counter wall
  const counterStep = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.1, 0.56), stoneMat);
  counterStep.position.set(-0.35, 0.12, 0.92);
  g.add(counterStep);

  // First floor timber shop core (left/center)
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(2.88, 1.38, 1.95), woodMat);
  f1.position.set(-0.38, 0.77, -0.22);
  f1.castShadow = enableShadows;
  f1.receiveShadow = enableShadows;
  g.add(f1);

  // Wide open serving counter recessed interior (painted warm coffee bar shelves & espresso machine!)
  const interior = new THREE.Mesh(
    new THREE.PlaneGeometry(1.98, 0.84),
    new THREE.MeshStandardMaterial({
      map: makeShopInteriorTex('cafe', maxAnisotropy),
      emissive: '#FDE68A',
      emissiveIntensity: 0.14,
      roughness: 0.55,
    })
  );
  interior.position.set(-0.22, 0.86, 0.785);
  g.add(interior);
  const counterShelf = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 0.42), woodMat);
  counterShelf.position.set(-0.22, 0.62, 0.88);
  g.add(counterShelf);
  // Tiny espresso cup & plant on counter
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.045, 0.09, 10),
    new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.3 })
  );
  cup.position.set(-0.1, 0.70, 0.92);
  g.add(cup);

  // 3 Wooden bar stools along front counter (aligned with TOWN_EXTRA_SEATS cafe-stool-1..3)
  for (const sx of [-1.08, -0.28, 0.52]) {
    const stool = new THREE.Group();
    stool.position.set(sx, 0.082, 1.43);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.24), darkWoodMat);
    top.position.y = 0.30;
    stool.add(top);
    for (const [lx, lz] of [
      [-0.09, -0.08],
      [0.09, -0.08],
      [-0.09, 0.08],
      [0.09, 0.08],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.3, 6), darkWoodMat);
      leg.position.set(lx, 0.15, lz);
      stool.add(leg);
    }
    g.add(stool);
  }

  // Dark green chalkboard menu mounted on left side of counter (Image 2 signature!)
  const menuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.88, 0.05),
    new THREE.MeshStandardMaterial({
      map: makeChalkMenuTex('CÀ PHÊ', ['Đen đá', 'Sữa tươi', 'Bạc xỉu', 'Matcha', 'Cacao', 'Bánh sừng'], maxAnisotropy),
      roughness: 0.72,
    })
  );
  menuBoard.position.set(-1.46, 0.92, 0.78);
  g.add(menuBoard);

  // Brown-and-white striped scalloped awning spanning serving window
  addStripedAwning(g, -0.22, 1.44, 0.76, 2.24, 0.62, '#6E472A', '#F7F1E5', maxAnisotropy, 10, enableShadows);

  // Right-side white steps & sturdy square wooden porch columns
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.1, 0.42), stuccoMat);
    step.position.set(1.48, 0.13 + s * 0.1, 0.95 - s * 0.24);
    g.add(step);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 1.65), stuccoMat);
  deck.position.set(1.48, 0.24, -0.3);
  g.add(deck);
  for (const px of [1.14, 1.82]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.42, 0.18), woodMat);
    col.position.set(px, 0.84, 0.62);
    col.castShadow = enableShadows;
    g.add(col);
  }

  // Deep flat overhanging first-floor wooden eave roof
  const eave1 = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.16, 2.65), shingleMat);
  eave1.position.set(0.05, 1.54, 0.02);
  eave1.castShadow = enableShadows;
  g.add(eave1);

  // Second floor crisp white stucco box
  const f2 = new THREE.Mesh(new THREE.BoxGeometry(2.96, 1.05, 1.72), stuccoMat);
  f2.position.set(-0.28, 2.12, -0.28);
  f2.castShadow = enableShadows;
  g.add(f2);
  const eave2 = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.14, 2.2), shingleMat);
  eave2.position.set(-0.28, 2.68, -0.24);
  eave2.castShadow = enableShadows;
  g.add(eave2);

  // Second-floor windows with mini brown-and-white awnings
  addMullionWindow(g, -1.16, 2.12, 0.59, 0.66, 0.58, '#5A3A22', glassWarmMat);
  addStripedAwning(g, -1.16, 2.48, 0.6, 0.78, 0.28, '#6E472A', '#F7F1E5', maxAnisotropy, 6, false);
  addMullionWindow(g, 0.62, 2.12, 0.59, 0.66, 0.58, '#5A3A22', glassWarmMat);
  addStripedAwning(g, 0.62, 2.48, 0.6, 0.78, 0.28, '#6E472A', '#F7F1E5', maxAnisotropy, 6, false);

  // Signature overhead wooden signboard: "Tiệm Cà Phê"
  const signMat = new THREE.MeshStandardMaterial({
    map: makeSignboardTex(
      'Tiệm Cà Phê',
      'Coffee & Bakery',
      '#785233',
      '#E8D3B0',
      '#FFFDF7',
      '#F3DEC0',
      maxAnisotropy,
      (ctx) => {
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.arc(440, 108, 26, 0, Math.PI);
        ctx.fill();
        ctx.fillRect(414, 86, 52, 22);
        ctx.strokeStyle = '#FFFDF7';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(466, 100, 10, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
    ),
    roughness: 0.7,
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 0.1), signMat);
  sign.position.set(-0.28, 2.02, 0.68);
  sign.castShadow = enableShadows;
  g.add(sign);

  // Rustic wooden ranch fence flanking left & right patio edges
  for (const fx of [-2.02, 2.02]) {
    for (let pz = -0.8; pz <= 1.7; pz += 0.85) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.08), darkWoodMat);
      post.position.set(fx, 0.36, pz);
      g.add(post);
    }
    for (const ry of [0.22, 0.42, 0.6]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.65), darkWoodMat);
      rail.position.set(fx, ry, 0.45);
      g.add(rail);
    }
  }

  // Lush potted coffee plants
  addPottedPlant(g, -1.78, 0.082, 1.38, 1.0);
  addPottedPlant(g, 1.72, 0.24, 0.62, 1.15);

  return g;
}

// ---------------------------------------------------------------------------
// 3. VIP CENTER — BRAND-NEW MODERN LUXURY ENTERTAINMENT CENTER
//    (Exact 6.10m x 4.05m footprint, curved LED glass bays, tall rooftop LED!)
// ---------------------------------------------------------------------------
export function buildVipCenterBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): { group: THREE.Group; updateLed: (elapsed: number, active?: boolean) => void } {
  const g = new THREE.Group();

  // Procedural cream honeycomb facade texture matching reference architectural panels
  const honeycombTex = makeTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#F3ECD6';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(202, 188, 152, 0.55)';
      ctx.lineWidth = 2;
      const r = 20;
      const dx = r * 1.732;
      const dy = r * 1.5;
      for (let row = -1; row <= Math.ceil(256 / dy) + 1; row++) {
        for (let col = -1; col <= Math.ceil(256 / dx) + 1; col++) {
          const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const cy = row * dy;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3 - Math.PI / 6;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
    },
    maxAnisotropy,
    3,
    2
  );

  // Sleek slate-grey tiled apron texture
  const slateApronTex = makeTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#929AA5';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(62, 70, 82, 0.45)';
      ctx.lineWidth = 3;
      const step = 64;
      for (let x = 0; x <= 256; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      for (let y = 0; y <= 256; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
    },
    maxAnisotropy,
    4,
    3
  );

  // Materials
  const creamMat = new THREE.MeshStandardMaterial({ map: honeycombTex, roughness: 0.56, metalness: 0.04 });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#AEB7C4', roughness: 0.3, metalness: 0.62 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.38, metalness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#F4C430', roughness: 0.28, metalness: 0.58 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#6E5A3C', roughness: 0.36, metalness: 0.52 });
  const slateMat = new THREE.MeshStandardMaterial({ map: slateApronTex, roughness: 0.8 });
  const darkGlassMat = new THREE.MeshStandardMaterial({
    color: '#2B3E4B',
    roughness: 0.14,
    metalness: 0.65,
    emissive: '#102A38',
    emissiveIntensity: 0.25,
  });
  const mullionMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.45, metalness: 0.55 });
  const ledBlueMat = new THREE.MeshBasicMaterial({ color: '#8EE4FF' });
  const doorGlowMat = new THREE.MeshBasicMaterial({ color: '#FFFBEB' });
  const boxwoodMat = new THREE.MeshLambertMaterial({ color: '#3E8F43' });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.72 });

  // 1) Sleek paved apron — EXACT same footprint (6.10m x 4.00m)!
  const apron = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.14, 4.0), slateMat);
  apron.position.set(0, 0.07, 0.0);
  apron.receiveShadow = enableShadows;
  g.add(apron);

  // Subtle recessed dark perimeter plinth strip
  const baseLip = new THREE.Mesh(new THREE.BoxGeometry(5.58, 0.08, 2.98), steelMat);
  baseLip.position.set(0, 0.18, -0.2);
  g.add(baseLip);

  // 2) Main 2-story cream honeycomb body (y: 0.14 -> 3.38)
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(5.48, 3.2, 2.86), creamMat);
  mainBody.position.set(0, 1.78, -0.22);
  mainBody.castShadow = enableShadows;
  mainBody.receiveShadow = enableShadows;
  g.add(mainBody);

  // Projecting middle-floor cream honeycomb balcony fascia band wrapping front-right corner!
  const midBand = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.52, 3.16), creamMat);
  midBand.position.set(1.24, 1.62, -0.06);
  midBand.castShadow = enableShadows;
  g.add(midBand);

  // Glowing ice-blue LED cove strips under mid-floor fascia & roof overhang
  const midLedFront = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.045, 0.05), ledBlueMat);
  midLedFront.position.set(1.24, 1.36, 1.52);
  const midLedRight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 3.14), ledBlueMat);
  midLedRight.position.set(2.86, 1.36, -0.06);
  const balTopRail = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.04, 0.04), ledBlueMat);
  balTopRail.position.set(1.98, 2.18, 1.52);
  const balGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.28, 0.03),
    new THREE.MeshBasicMaterial({ color: '#BAE6FD', transparent: true, opacity: 0.34, depthWrite: false })
  );
  balGlass.position.set(1.98, 2.02, 1.52);
  balGlass.userData.noBatch = true;
  g.add(midLedFront, midLedRight, balTopRail, balGlass);

  // 3) Brushed metallic-silver flat roof cap & overhang cornice (y: 3.38 -> 3.64)
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(5.82, 0.24, 3.24), silverMat);
  roofCap.position.set(0.04, 3.5, -0.14);
  roofCap.castShadow = enableShadows;
  const roofTrimTop = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.06, 3.32), steelMat);
  roofTrimTop.position.set(0.04, 3.63, -0.14);
  const roofLedStrip = new THREE.Mesh(new THREE.BoxGeometry(5.76, 0.04, 0.05), ledBlueMat);
  roofLedStrip.position.set(0.04, 3.36, 1.46);
  g.add(roofCap, roofTrimTop, roofLedStrip);

  // 4) LEFT ENTRANCE TOWER (twin vertical yellow ribs + bronze arch VIP canopy + side narrow window)
  // Narrow rounded vertical glass accent window on far left corner
  const sideWinGlass = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.88, 0.06), darkGlassMat);
  sideWinGlass.position.set(-2.4, 2.18, 1.22);
  const sideWinLed = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.06), ledBlueMat);
  sideWinLed.position.set(-2.4, 3.13, 1.23);
  const sideWinLedB = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.06), ledBlueMat);
  sideWinLedB.position.set(-2.4, 1.23, 1.23);
  const sideWinMull = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.08), mullionMat);
  sideWinMull.position.set(-2.4, 2.24, 1.24);
  g.add(sideWinGlass, sideWinLed, sideWinLedB, sideWinMull);

  // Two sleek vertical golden-amber architectural pilasters flanking entrance bay
  for (const px of [-1.96, -0.58]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.18, 0.16), goldMat);
    rib.position.set(px, 1.78, 1.25);
    const ribBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.18, 0.08), silverMat);
    ribBack.position.set(px, 1.78, 1.21);
    g.add(rib, ribBack);
  }

  // Curved bronze/champagne-gold arch canopy framing VIP double glass doors!
  const canopyOuter = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.18, 0.56), bronzeMat);
  canopyOuter.position.set(-1.27, 0.74, 1.46);
  const canopyRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.56, 18, 1, false, 0, Math.PI), bronzeMat);
  canopyRoof.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  canopyRoof.scale.set(1, 0.36, 1);
  canopyRoof.position.set(-1.27, 1.31, 1.46);
  // Recessed dark glass double doors + glowing horizontal light strip
  const vipDoors = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.0, 0.08), darkGlassMat);
  vipDoors.position.set(-1.27, 0.65, 1.72);
  const doorMidBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.02, 0.1), mullionMat);
  doorMidBar.position.set(-1.27, 0.65, 1.73);
  const doorLeftBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.02, 0.1), mullionMat);
  doorLeftBar.position.set(-1.53, 0.65, 1.73);
  const doorRightBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.02, 0.1), mullionMat);
  doorRightBar.position.set(-1.01, 0.65, 1.73);
  const doorLight = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.045, 0.06), doorGlowMat);
  doorLight.position.set(-1.27, 1.21, 1.73);
  g.add(canopyOuter, canopyRoof, vipDoors, doorMidBar, doorLeftBar, doorRightBar, doorLight);

  // Gleaming chunky 3D golden "VIP" letters standing atop the bronze canopy!
  const vipSignTex = makeTex(
    256,
    96,
    (ctx) => {
      ctx.clearRect(0, 0, 256, 96);
      ctx.font = `900 76px ${VN_FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#5C430C';
      ctx.strokeText('VIP', 128, 52);
      ctx.fillStyle = '#FACC15';
      ctx.fillText('VIP', 128, 52);
    },
    maxAnisotropy
  );
  const vipTextMat = new THREE.MeshBasicMaterial({ map: vipSignTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide });
  const vipLetters = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.36), vipTextMat);
  vipLetters.position.set(-1.27, 1.59, 1.62);
  vipLetters.userData.noBatch = true;
  // Subtle extrusion backing plate so letters look solid 3D from side angles
  const vipLettersBack = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.36), vipTextMat);
  vipLettersBack.position.set(-1.27, 1.59, 1.57);
  vipLettersBack.userData.noBatch = true;
  g.add(vipLetters, vipLettersBack);

  // 5) RIGHT PANORAMIC CURVED STADIUM GLASS CURTAIN WALLS (Both floors!)
  const makeStadiumGlassShape = (w: number, h: number) => {
    const r = h * 0.5;
    const s = new THREE.Shape();
    s.moveTo(-w * 0.5 + r, -r);
    s.lineTo(w * 0.5, -r);
    s.lineTo(w * 0.5, r);
    s.lineTo(-w * 0.5 + r, r);
    s.absarc(-w * 0.5 + r, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    return s;
  };
  // Helper: sleek ice-blue LED trim outline curving around stadium left arc + top + bottom!
  const addStadiumLedRim = (x: number, y: number, z: number, w: number, h: number) => {
    const r = h * 0.5;
    const pts: THREE.Vector3[] = [];
    pts.push(new THREE.Vector3(w * 0.5, r, 0));
    pts.push(new THREE.Vector3(-w * 0.5 + r, r, 0));
    for (let i = 1; i <= 11; i++) {
      const a = Math.PI * 0.5 + (i / 12) * Math.PI;
      pts.push(new THREE.Vector3(-w * 0.5 + r + Math.cos(a) * r, Math.sin(a) * r, 0));
    }
    pts.push(new THREE.Vector3(-w * 0.5 + r, -r, 0));
    pts.push(new THREE.Vector3(w * 0.5, -r, 0));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.032, 6, false), ledBlueMat);
    tube.position.set(x, y, z);
    g.add(tube);
  };

  // Lower floor curved panoramic glass bay (wraps to right wall corner!)
  const lowShape = makeStadiumGlassShape(2.82, 1.18);
  const lowGlass = new THREE.Mesh(new THREE.ShapeGeometry(lowShape, 16), darkGlassMat);
  lowGlass.position.set(1.33, 0.75, 1.24);
  const lowSideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.18, 2.38), darkGlassMat);
  lowSideGlass.position.set(2.74, 0.75, 0.04);
  g.add(lowGlass, lowSideGlass);
  addStadiumLedRim(1.33, 0.75, 1.27, 2.84, 1.21);
  for (const mx of [0.35, 0.98, 1.62, 2.25]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.16, 0.06), mullionMat);
    m.position.set(mx, 0.75, 1.255);
    g.add(m);
  }
  const lowHoriz = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.035, 0.06), mullionMat);
  lowHoriz.position.set(1.52, 0.72, 1.255);
  g.add(lowHoriz);

  // Upper floor cantilevered curved panoramic glass bay!
  const upShape = makeStadiumGlassShape(2.96, 1.28);
  const upGlass = new THREE.Mesh(new THREE.ShapeGeometry(upShape, 16), darkGlassMat);
  upGlass.position.set(1.34, 2.58, 1.26);
  const upSideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.28, 2.48), darkGlassMat);
  upSideGlass.position.set(2.82, 2.58, 0.02);
  g.add(upGlass, upSideGlass);
  addStadiumLedRim(1.34, 2.58, 1.29, 2.98, 1.31);
  for (const mx of [0.28, 0.92, 1.56, 2.22]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.24, 0.06), mullionMat);
    m.position.set(mx, 2.58, 1.275);
    g.add(m);
  }
  const upHoriz = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.035, 0.06), mullionMat);
  upHoriz.position.set(1.5, 2.6, 1.275);
  g.add(upHoriz);

  // Secondary right-front "PLAYER" golden sign plate matching reference balcony accent!
  const playerTex = makeTex(
    256,
    72,
    (ctx) => {
      ctx.clearRect(0, 0, 256, 72);
      ctx.font = `900 48px ${VN_FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#5C430C';
      ctx.strokeText('PLAYER', 128, 38);
      ctx.fillStyle = '#FACC15';
      ctx.fillText('PLAYER', 128, 38);
    },
    maxAnisotropy
  );
  const playerMat = new THREE.MeshBasicMaterial({ map: playerTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide });
  const playerSign = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.26), playerMat);
  playerSign.position.set(2.26, 2.02, 1.58);
  playerSign.userData.noBatch = true;
  g.add(playerSign);

  // 6) LIVE INTEGRATED DYNAMIC LED CANVAS (SHARED BY TALL ROOFTOP BILLBOARD + WALL BANNER!)
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const screenTex = new THREE.CanvasTexture(canvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(4, maxAnisotropy);

  const slides = [
    {
      bgA: '#1E1B4B',
      bgB: '#0284C7',
      bgC: '#38BDF8',
      badge: '★ THỊ TRẤN ĐẢO CHIBI ★',
      title: 'VIP CENTER',
      sub: 'Khu Giải Trí Đẳng Cấp & Minigame',
      accent: '#FACC15',
    },
    {
      bgA: '#4C1D95',
      bgB: '#DB2777',
      bgC: '#F472B6',
      badge: '★ KHU VỰC NỔI BẬT ★',
      title: 'PHÒNG NHẢY VŨ ĐẠO',
      sub: 'Showroom Tọa Kỵ · Tiệm Phụ Kiện',
      accent: '#FDE047',
    },
    {
      bgA: '#7F1D1D',
      bgB: '#E11D48',
      bgC: '#FDA4AF',
      badge: '★ ĐỒI NHẬT BẢN ★',
      title: 'ĐỀN MÈO THẦN TÀI',
      sub: 'Tiệm Gacha May Mắn & Sushi Gấu Trúc',
      accent: '#FFFBEB',
    },
  ];
  let lastSlide = -1;
  const drawSlide = (idx: number) => {
    const s = slides[idx];
    const grad = ctx.createLinearGradient(0, 0, 768, 384);
    grad.addColorStop(0, s.bgA);
    grad.addColorStop(0.6, s.bgB);
    grad.addColorStop(1, s.bgC);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 384);

    // Soft glass-like geometric accent bands
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(500, 0); ctx.lineTo(605, 0); ctx.lineTo(445, 384); ctx.lineTo(340, 384);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(640, 0); ctx.lineTo(695, 0); ctx.lineTo(535, 384); ctx.lineTo(480, 384);
    ctx.closePath(); ctx.fill();

    // Crisp radial ambient glow instead of flat solid circles
    const glowA = ctx.createRadialGradient(140, 100, 12, 140, 100, 190);
    glowA.addColorStop(0, 'rgba(255,255,255,0.22)');
    glowA.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glowA;
    ctx.fillRect(0, 0, 768, 384);

    // Refined inner hairline frame
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 728, 344);
    ctx.fillStyle = s.accent;
    ctx.fillRect(280, 126, 208, 4);

    // Clean modern editorial typography (zero heavy black outlines!)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 24px ${VN_FONT_STACK}`;
    ctx.fillStyle = s.accent;
    ctx.fillText(s.badge, 384, 92);

    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    ctx.font = `800 66px ${VN_FONT_STACK}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(s.title, 384, 198);

    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    ctx.font = `600 30px ${VN_FONT_STACK}`;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(s.sub, 384, 282);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Subtle LED scanlines
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let y = 0; y < 384; y += 6) {
      ctx.fillRect(0, y, 768, 1);
    }
    screenTex.needsUpdate = true;
  };
  drawSlide(0);
  lastSlide = 0;

  const ledScreenMat = new THREE.MeshBasicMaterial({ map: screenTex });

  // Wall-mounted sleek rounded LED banner above VIP doorway
  const wallLedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.70, 0.09), steelMat);
  wallLedFrame.position.set(-1.27, 2.38, 1.29);
  const wallLedTrim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.04, 0.11), goldMat);
  wallLedTrim.position.set(-1.27, 2.02, 1.30);
  const wallLedScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.58), ledScreenMat);
  wallLedScreen.position.set(-1.27, 2.38, 1.345);
  wallLedScreen.userData.noBatch = true;
  g.add(wallLedFrame, wallLedTrim, wallLedScreen);

  // SLEEK 4-LEG ROOFTOP LED BILLBOARD (Slim modern bezel + floating gold accent line!)
  const roofSign = new THREE.Group();
  roofSign.position.set(0.18, 3.66, -0.05);
  // Exactly 4 clean slender steel support legs (front-left, back-left, front-right, back-right)
  for (const lx of [-1.18, 1.18]) {
    for (const lz of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.58, 10), steelMat);
      leg.position.set(lx, 0.29, lz);
      leg.castShadow = enableShadows;
      roofSign.add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.05, 10), silverMat);
      foot.position.set(lx, 0.025, lz);
      roofSign.add(foot);
    }
  }
  // Cross brace ties between front & back leg pairs for crisp structural silhouette
  for (const lx of [-1.18, 1.18]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.30), silverMat);
    brace.position.set(lx, 0.28, 0);
    roofSign.add(brace);
  }
  const baseBeam = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.09, 0.34), silverMat);
  baseBeam.position.set(0, 0.58, 0);
  const goldAccentBar = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.045, 0.36), goldMat);
  goldAccentBar.position.set(0, 0.645, 0);
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.075, 0.28), silverMat);
  topCap.position.set(0, 2.34, 0);
  roofSign.add(baseBeam, goldAccentBar, topCap);

  // Slim architectural housing + crisp frameless LED panel
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(3.38, 1.64, 0.18), steelMat);
  signBack.position.set(0, 1.49, -0.04);
  signBack.castShadow = enableShadows;
  roofSign.add(signBack);

  const roofScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.26, 1.54), ledScreenMat);
  roofScreen.position.set(0, 1.49, 0.062);
  roofScreen.userData.noBatch = true;
  roofSign.add(roofScreen);

  // Thin vertical metallic side trims (no chunky side slabs!)
  for (const sx of [-1.70, 1.70]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.72, 0.22), silverMat);
    cap.position.set(sx, 1.49, -0.03);
    roofSign.add(cap);
  }
  // Subtle LED top accent light strip
  const topStrip = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.03, 0.04), ledBlueMat);
  topStrip.position.set(0, 2.31, 0.11);
  roofSign.add(topStrip);
  g.add(roofSign);

  // 7) SLEEK MINIMALIST SURROUNDING DECOR (Integrated cleanly on apron!)
  // 3 iconic golden-yellow U-shaped bike racks along front-right apron (reference image homage!)
  for (const rx of [0.68, 1.28, 1.88]) {
    const rack = new THREE.Group();
    rack.position.set(rx, 0.14, 1.72);
    const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 6), goldMat);
    lPost.position.set(-0.18, 0.17, 0);
    const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 6), goldMat);
    rPost.position.set(0.18, 0.17, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.38, 6), goldMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.34, 0);
    rack.add(lPost, rPost, bar);
    g.add(rack);
  }

  // 2 sleek modern LED bollard lights flanking the entrance plaza
  for (const bx of [-2.28, 2.52]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.56, 8), steelMat);
    bol.position.set(bx, 0.42, 1.72);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.12, 8), ledBlueMat);
    glow.position.set(bx, 0.62, 1.72);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 8), silverMat);
    cap.position.set(bx, 0.7, 1.72);
    g.add(bol, glow, cap);
  }

  // 1 sleek architectural concrete planter with manicured twin emerald boxwood spheres at far-left edge!
  const planter = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.32, 0.44), concreteMat);
  planter.position.set(-2.5, 0.3, 1.6);
  const shrubA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), boxwoodMat);
  shrubA.position.set(-2.7, 0.56, 1.6);
  const shrubB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 1), boxwoodMat);
  shrubB.position.set(-2.3, 0.52, 1.6);
  g.add(planter, shrubA, shrubB);

  const updateLed = (elapsed: number, active = true) => {
    if (!active) return;
    const idx = Math.floor(elapsed / 4.2) % slides.length;
    if (idx !== lastSlide) {
      drawSlide(idx);
      lastSlide = idx;
    }
  };

  return { group: g, updateLed };
}

// ---------------------------------------------------------------------------
// 4. TIỆM THÚ CƯNG — BAKERY-QUALITY PET CARE BOUTIQUE
// ---------------------------------------------------------------------------
export function buildPetShopBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#F0FBF8', roughness: 0.72 });
  const gableMat = new THREE.MeshStandardMaterial({ color: '#E2F5F0', roughness: 0.74 });
  const dadoMat = new THREE.MeshStandardMaterial({ color: '#C8E6DF', roughness: 0.76 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: makeRoofShingleTex('#3D8EC2', '#28648D', '#5EA9DA', maxAnisotropy, 5, 3),
    roughness: 0.62,
  });
  const coralMat = new THREE.MeshStandardMaterial({ color: '#F28482', roughness: 0.48 });
  const furGoldMat = new THREE.MeshStandardMaterial({ color: '#E0A458', roughness: 0.72 });
  const furCreamMat = new THREE.MeshStandardMaterial({ color: '#FFF3DC', roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9C623E', roughness: 0.78 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#3B2820', roughness: 0.4 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.46 });
  const petInteriorMat = new THREE.MeshStandardMaterial({
    map: makeShopInteriorTex('pet', maxAnisotropy),
    emissive: '#FDE68A',
    emissiveIntensity: 0.14,
    roughness: 0.4,
  });
  const glassOverlay = makeGlossyWindowGlassMat();

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(3.96, 0.10, 2.76),
    new THREE.MeshStandardMaterial({ color: '#D7E9E4', roughness: 0.84 })
  );
  plinth.position.set(0, 0.05, 0.08);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.52, 2.12, 2.14), wallMat);
  body.position.set(0, 1.16, -0.14);
  body.castShadow = enableShadows;
  body.receiveShadow = enableShadows;
  g.add(body);

  // Classical corner & bay pilasters + lower wainscoting dado panels
  for (const px of [-1.68, -0.62, 0.62, 1.68]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.12, 0.12), trimMat);
    pil.position.set(px, 1.16, 0.95);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.16), trimMat);
    cap.position.set(px, 2.16, 0.96);
    g.add(pil, cap);
  }
  for (const bx of [-1.15, 1.15]) {
    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.05), dadoMat);
    dado.position.set(bx, 0.36, 0.94);
    g.add(dado);
  }

  // Molded cornice seated cleanly below exact pitched slate-blue gable roof!
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.78, 0.14, 2.38), trimMat);
  cornice.position.set(0, 2.26, -0.14);
  cornice.castShadow = enableShadows;
  g.add(cornice);

  addPitchedGableRoof(g, 3.96, 2.48, 0.96, 2.32, -0.14, roofMat, gableMat, trimMat, enableShadows);

  // Cute Cross-Gable Front Dormer strictly above cornice (yBase=2.34, zFront=0.98) — ZERO signboard overlap!
  const dormerBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.84), wallMat);
  dormerBox.position.set(0, 2.62, 0.52);
  dormerBox.castShadow = enableShadows;
  g.add(dormerBox);
  const dormerRoof = new THREE.Group();
  dormerRoof.position.set(0, 2.905, 0.52);
  dormerRoof.rotation.y = Math.PI / 2;
  addPitchedGableRoof(dormerRoof, 0.98, 1.38, 0.46, 0, 0, roofMat, gableMat, trimMat, enableShadows);
  g.add(dormerRoof);

  // Cute Sculpted 3D Golden Puppy Emblem framed inside the clean cross-gable dormer!
  const pup = new THREE.Group();
  pup.position.set(0, 2.66, 0.985);
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20), trimMat);
  medallion.rotation.x = Math.PI / 2;
  const medRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 8, 22), coralMat);
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), furGoldMat);
  pHead.position.set(0, -0.01, 0.06);
  pHead.scale.set(1.06, 0.95, 0.72);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), furCreamMat);
  muzzle.position.set(0, -0.065, 0.13);
  muzzle.scale.set(1.15, 0.75, 0.65);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), darkMat);
  nose.position.set(0, -0.04, 0.185);
  pup.add(medallion, medRim, pHead, muzzle, nose);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), woodMat);
    ear.scale.set(0.62, 1.35, 0.48);
    ear.position.set(sx * 0.155, -0.02, 0.04);
    ear.rotation.z = sx * 0.35;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), darkMat);
    eye.position.set(sx * 0.06, 0.025, 0.165);
    pup.add(ear, eye);
  }
  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.04), coralMat);
  bow.position.set(0, -0.17, 0.08);
  pup.add(bow);
  g.add(pup);

  // Crisp Vietnamese Signboard cleanly centered BETWEEN cornice (2.26) and awning (1.48) — front face only
  const petSignFrameMat = new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.46 });
  const petSignFrontMat = new THREE.MeshStandardMaterial({
    map: makeSignboardTex('Tiệm Thú Cưng', 'Pet Care & Toys', '#256F9E', '#FFFDF8', '#FFFFFF', '#E0F2FE', maxAnisotropy),
    roughness: 0.46,
  });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.06, 0.46, 0.08),
    [petSignFrameMat, petSignFrameMat, petSignFrameMat, petSignFrameMat, petSignFrontMat, petSignFrameMat]
  );
  sign.position.set(0, 1.94, 1.08);
  g.add(sign);

  // Scalloped coral-and-cream striped awning seated well below signboard
  addStripedAwning(g, 0, 1.50, 0.94, 3.12, 0.48, '#F28482', '#FFFFFF', maxAnisotropy, 10, enableShadows);

  // Bakery-quality arched French windows showing puppy/kitten beds & pet shelves!
  addBakeryStyleArchedWindow(g, -1.15, 0.86, 0.93, 0.78, 0.56, '#FFFFFF', petInteriorMat, glassOverlay, {
    flowerColorA: '#F28482',
    flowerColorB: '#FDE047',
  });
  addBakeryStyleArchedWindow(g, 1.15, 0.86, 0.93, 0.78, 0.56, '#FFFFFF', petInteriorMat, glassOverlay, {
    flowerColorA: '#60A5FA',
    flowerColorB: '#FFFFFF',
  });
  addBakeryStyleArchedWindow(g, 0, 0.66, 0.93, 0.88, 0.82, '#FFFFFF', petInteriorMat, glassOverlay, {
    showFlowerBox: false,
  });

  // Adorable zero-flicker sculpted miniature doghouse kennel with deck, arched trim, cushion & bone plaque!
  const doghouse = new THREE.Group();
  doghouse.position.set(-1.52, 0.10, 1.24);
  const dhDeck = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.44), woodMat);
  dhDeck.position.y = 0.02;
  const dhMatBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.012, 0.14),
    new THREE.MeshStandardMaterial({ color: '#7DD3FC', roughness: 0.85 })
  );
  dhMatBase.position.set(0, 0.046, 0.22);
  const dhBody = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.28, 0.34), furCreamMat);
  dhBody.position.y = 0.18;
  dhBody.castShadow = enableShadows;
  // 4 cute proud corner trim posts hiding vertical edges cleanly
  for (const [cx, cz] of [
    [-0.195, -0.165],
    [0.195, -0.165],
    [-0.195, 0.165],
    [0.195, 0.165],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.28, 0.042), woodMat);
    post.position.set(cx, 0.18, cz);
    doghouse.add(post);
  }
  // Clean extruded dark arch recess strictly proud of wall (+0.17 -> +0.192)
  const archW = 0.088;
  const archH = 0.09;
  const archHoleShape = new THREE.Shape();
  archHoleShape.moveTo(-archW, 0);
  archHoleShape.lineTo(archW, 0);
  archHoleShape.lineTo(archW, archH);
  archHoleShape.absarc(0, archH, archW, 0, Math.PI, false);
  archHoleShape.closePath();
  const archDoor = new THREE.Mesh(
    new THREE.ExtrudeGeometry(archHoleShape, { depth: 0.022, bevelEnabled: false }),
    darkMat
  );
  archDoor.position.set(0, 0.042, 0.168);
  // Crisp white arched outer frame ring strictly proud of dark opening
  const archOuter = new THREE.Shape();
  const fw = 0.112;
  archOuter.moveTo(-fw, 0);
  archOuter.lineTo(fw, 0);
  archOuter.lineTo(fw, archH);
  archOuter.absarc(0, archH, fw, 0, Math.PI, false);
  archOuter.closePath();
  const archCut = new THREE.Path();
  archCut.moveTo(-archW, 0);
  archCut.lineTo(-archW, archH);
  archCut.absarc(0, archH, archW, Math.PI, 0, true);
  archCut.lineTo(archW, 0);
  archCut.closePath();
  archOuter.holes.push(archCut);
  const archFrame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(archOuter, { depth: 0.018, bevelEnabled: false }),
    trimMat
  );
  archFrame.position.set(0, 0.042, 0.186);
  // Cozy coral cushion peeking inside the doorway
  const dhPillow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.07), coralMat);
  dhPillow.position.set(0, 0.058, 0.162);
  // Tiny bone nameplate above the arch
  const boneBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.016), trimMat);
  boneBar.position.set(0, 0.275, 0.184);
  const boneKnobL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), trimMat);
  boneKnobL.position.set(-0.055, 0.275, 0.186);
  const boneKnobR = boneKnobL.clone();
  boneKnobR.position.x = 0.055;
  // Crisp overhanging coral gable roof seated strictly above dhBody (y=0.32 -> ridge at 0.48)
  const dhGableShape = new THREE.Shape();
  dhGableShape.moveTo(-0.20, 0);
  dhGableShape.lineTo(0.20, 0);
  dhGableShape.lineTo(0, 0.14);
  dhGableShape.closePath();
  const dhGableGeo = new THREE.ExtrudeGeometry(dhGableShape, { depth: 0.30, bevelEnabled: false });
  dhGableGeo.translate(0, 0, -0.15);
  const dhGable = new THREE.Mesh(dhGableGeo, furCreamMat);
  dhGable.position.y = 0.32;
  const dhAng = Math.atan2(0.16, 0.26);
  for (const sx of [-1, 1]) {
    const rSlab = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.038, 0.48), coralMat);
    rSlab.position.set(sx * 0.135, 0.405, 0);
    rSlab.rotation.z = -sx * dhAng;
    rSlab.castShadow = enableShadows;
    doghouse.add(rSlab);
  }
  const dhRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.50, 10), trimMat);
  dhRidge.rotation.x = Math.PI / 2;
  dhRidge.position.set(0, 0.488, 0);
  doghouse.add(
    dhDeck,
    dhMatBase,
    dhBody,
    archDoor,
    archFrame,
    dhPillow,
    boneBar,
    boneKnobL,
    boneKnobR,
    dhGable,
    dhRidge
  );
  g.add(doghouse);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.065, 12), coralMat);
  bowl.position.set(-1.02, 0.135, 1.26);
  g.add(bowl);
  addPottedPlant(g, 1.54, 0.10, 1.24, 0.78);
  const flowerTuft = buildLushFlowerTuft(['#F28482', '#FDE047', '#FFFFFF'], 3, 0.82);
  flowerTuft.position.set(1.18, 0.10, 1.28);
  g.add(flowerTuft);
  return g;
}

// ---------------------------------------------------------------------------
// 5. TIỆM ẤP TRỨNG — BAKERY-QUALITY CONSERVATORY EGG HATCHERY
// ---------------------------------------------------------------------------
export function buildEggHatcheryBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#F6EEFF', roughness: 0.68 });
  const dadoMat = new THREE.MeshStandardMaterial({ color: '#E6D6F9', roughness: 0.74 });
  const butterMat = new THREE.MeshStandardMaterial({ color: '#FBF1CE', roughness: 0.68 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.46 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#D4A017', metalness: 0.62, roughness: 0.28 });
  const strawMat = new THREE.MeshStandardMaterial({ color: '#C89B54', roughness: 0.9 });
  const mossMat = new THREE.MeshStandardMaterial({ color: '#58A65C', roughness: 0.84 });
  const glassPaneMat = new THREE.MeshStandardMaterial({
    color: '#E0F7FA',
    emissive: '#A7F3D0',
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.30,
    roughness: 0.08,
    metalness: 0.18,
    depthWrite: false,
  });
  const eggInteriorMat = new THREE.MeshStandardMaterial({
    map: makeShopInteriorTex('egg', maxAnisotropy),
    emissive: '#FDE68A',
    emissiveIntensity: 0.18,
    roughness: 0.36,
  });
  const glassOverlay = makeGlossyWindowGlassMat();
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FDE047',
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.88, 0.10, 2.74), butterMat);
  plinth.position.set(0, 0.05, 0.06);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.46, 2.08, 2.14), wallMat);
  body.position.set(0, 1.14, -0.14);
  body.castShadow = enableShadows;
  body.receiveShadow = enableShadows;
  g.add(body);

  // Classical pilasters & wainscoting dado panels
  for (const px of [-1.65, -0.62, 0.62, 1.65]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.08, 0.12), trimMat);
    pil.position.set(px, 1.14, 0.95);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.16), goldMat);
    cap.position.set(px, 2.16, 0.96);
    g.add(pil, cap);
  }
  for (const bx of [-1.14, 1.14]) {
    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.05), dadoMat);
    dado.position.set(bx, 0.36, 0.94);
    g.add(dado);
  }

  // Flat clean cornice + low cream parapet wall around conservatory terrace!
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.74, 0.14, 2.38), trimMat);
  cornice.position.set(0, 2.24, -0.14);
  g.add(cornice);
  for (const [pw, pd, px, pz] of [
    [3.56, 0.12, 0, 0.96],
    [3.56, 0.12, 0, -1.24],
    [0.12, 2.18, -1.72, -0.14],
    [0.12, 2.18, 1.72, -0.14],
  ] as const) {
    const par = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.14, pd), trimMat);
    par.position.set(px, 2.38, pz);
    g.add(par);
  }

  // Raised Victorian Botanical Glasshouse strictly INSIDE parapet (zCenter=-0.28, front at z=+0.43 — ZERO rib penetration!)
  const ghW = 2.66;
  const ghD = 1.42;
  const ghH = 0.72;
  const ghZ = -0.28;
  const ghBase = new THREE.Mesh(new THREE.BoxGeometry(ghW + 0.12, 0.14, ghD + 0.12), trimMat);
  ghBase.position.set(0, 2.38, ghZ);
  g.add(ghBase);

  // Interior cozy mossy nests holding 3 small charming pastel speckled eggs!
  const eggDefs = [
    { x: -0.78, color: '#FBCFE8', dot: '#EC4899', sc: 0.95 },
    { x: 0.0, color: '#FEF08A', dot: '#F59E0B', sc: 1.08 },
    { x: 0.78, color: '#BAE6FD', dot: '#0284C7', sc: 0.95 },
  ];
  for (const ed of eggDefs) {
    const nestPad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 14), mossMat);
    nestPad.position.set(ed.x, 2.48, ghZ + 0.06);
    const twigRing = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 7, 16), strawMat);
    twigRing.rotation.x = Math.PI / 2;
    twigRing.position.set(ed.x, 2.52, ghZ + 0.06);
    const eggTex = makeTex(
      128,
      128,
      (ctx) => {
        ctx.fillStyle = ed.color;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = ed.dot;
        for (const [dx, dy, r] of [
          [28, 36, 10],
          [82, 44, 12],
          [56, 78, 9],
          [100, 92, 8],
          [22, 88, 10],
        ]) {
          ctx.beginPath();
          ctx.arc(dx, dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      maxAnisotropy
    );
    const tinyEgg = new THREE.Mesh(
      new THREE.SphereGeometry(0.14 * ed.sc, 14, 12),
      new THREE.MeshStandardMaterial({ map: eggTex, roughness: 0.28 })
    );
    tinyEgg.scale.set(0.84, 1.16, 0.84);
    tinyEgg.position.set(ed.x, 2.66 + (ed.sc - 0.95) * 0.14, ghZ + 0.06);
    g.add(nestPad, twigRing, tinyEgg);
  }
  // Tiny hanging incubator warmth lamp inside glasshouse peak
  const ghLamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), warmGlowMat);
  ghLamp.position.set(0, 3.30, ghZ);
  g.add(ghLamp);

  // Glasshouse vertical walls (clear tinted glass panes with slim gold framing mullions)
  const ghWalls = new THREE.Mesh(new THREE.BoxGeometry(ghW, ghH, ghD), glassPaneMat);
  ghWalls.position.set(0, 2.45 + ghH * 0.5, ghZ);
  g.add(ghWalls);
  for (const mx of [-ghW * 0.5, -ghW * 0.18, ghW * 0.18, ghW * 0.5]) {
    for (const mz of [ghZ - ghD * 0.5, ghZ + ghD * 0.5]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.045, ghH + 0.04, 0.045), goldMat);
      m.position.set(mx, 2.45 + ghH * 0.5, mz);
      g.add(m);
    }
  }
  for (const hy of [2.45, 2.45 + ghH]) {
    const railF = new THREE.Mesh(new THREE.BoxGeometry(ghW + 0.06, 0.05, 0.05), goldMat);
    railF.position.set(0, hy, ghZ + ghD * 0.5);
    const railB = railF.clone();
    railB.position.z = ghZ - ghD * 0.5;
    g.add(railF, railB);
  }

  // Exact pitched rectangular glasshouse gable roof seated strictly on glasshouse frame!
  addPitchedGableRoof(g, ghW + 0.24, ghD + 0.12, 0.48, 2.45 + ghH, ghZ, glassPaneMat, glassPaneMat, goldMat, false);

  // Crisp purple-gold signboard strictly below cornice (2.24) and above awning (1.50)
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.46, 0.08),
    new THREE.MeshStandardMaterial({
      map: makeSignboardTex('Tiệm Ấp Trứng', 'Egg Hatchery', '#6D28D9', '#FDE68A', '#FFFDF8', '#F3E8FF', maxAnisotropy),
      roughness: 0.44,
    })
  );
  sign.position.set(0, 1.94, 1.08);
  g.add(sign);

  addStripedAwning(g, 0, 1.50, 0.94, 3.06, 0.48, '#C4B5FD', '#FFFFFF', maxAnisotropy, 10, enableShadows);

  // Bakery-quality arched French windows revealing glowing speckled egg incubators inside!
  addBakeryStyleArchedWindow(g, -1.14, 0.86, 0.93, 0.78, 0.56, '#D4A017', eggInteriorMat, glassOverlay, {
    flowerColorA: '#C084FC',
    flowerColorB: '#FDE047',
  });
  addBakeryStyleArchedWindow(g, 1.14, 0.86, 0.93, 0.78, 0.56, '#D4A017', eggInteriorMat, glassOverlay, {
    flowerColorA: '#F9A8D4',
    flowerColorB: '#A7F3D0',
  });
  addBakeryStyleArchedWindow(g, 0, 0.66, 0.93, 0.88, 0.82, '#D4A017', eggInteriorMat, glassOverlay, {
    showFlowerBox: false,
  });

  // Charming white garden urn planters filled with lavender blooms at front plinth corners (NO gold cones!)
  for (const lx of [-1.48, 1.48]) {
    const urnBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.10, 12), trimMat);
    urnBase.position.set(lx, 0.15, 1.22);
    const urnStem = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.16, 10), trimMat);
    urnStem.position.set(lx, 0.27, 1.22);
    const urnBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.11, 0.18, 14), trimMat);
    urnBowl.position.set(lx, 0.42, 1.22);
    const lavender = buildLushFlowerTuft(['#A78BFA', '#E9D5FF', '#F9A8D4', '#FEF08A'], lx > 0 ? 5 : 2, 0.92);
    lavender.position.set(lx, 0.50, 1.22);
    g.add(urnBase, urnStem, urnBowl, lavender);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 6. TIỆM PHỤ KIỆN — BAKERY-QUALITY CHIC PARISIAN BOUTIQUE
// ---------------------------------------------------------------------------
export function buildAccessoryShopBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const creamMat = new THREE.MeshStandardMaterial({ color: '#FFF6F8', roughness: 0.64 });
  const blushMat = new THREE.MeshStandardMaterial({ color: '#F9B8CE', roughness: 0.56 });
  const dadoMat = new THREE.MeshStandardMaterial({ color: '#F4DAE4', roughness: 0.7 });
  const satinPinkMat = new THREE.MeshStandardMaterial({ color: '#EC4899', roughness: 0.34, metalness: 0.08 });
  const mansardMat = new THREE.MeshStandardMaterial({
    map: makeRoofShingleTex('#433459', '#2A1F3B', '#5C4A78', maxAnisotropy, 5, 2),
    roughness: 0.54,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#F5C451', metalness: 0.68, roughness: 0.24 });
  const pearlMat = new THREE.MeshStandardMaterial({ color: '#FFFDFB', roughness: 0.14, metalness: 0.18 });
  const accInteriorMat = new THREE.MeshStandardMaterial({
    map: makeShopInteriorTex('accessory', maxAnisotropy),
    emissive: '#FBCFE8',
    emissiveIntensity: 0.14,
    roughness: 0.38,
  });
  const glassOverlay = makeGlossyWindowGlassMat();

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(4.06, 0.10, 2.80),
    new THREE.MeshStandardMaterial({ color: '#F5E1E9', roughness: 0.82 })
  );
  plinth.position.set(0, 0.05, 0.06);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.68, 2.38, 2.20), creamMat);
  body.position.set(0, 1.29, -0.14);
  body.castShadow = enableShadows;
  body.receiveShadow = enableShadows;
  g.add(body);

  // Sculpted blush corner pilasters & wainscoting dado panels
  for (const px of [-1.76, -0.74, 0.74, 1.76]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.38, 0.14), blushMat);
    pil.position.set(px, 1.29, 0.98);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.18), goldMat);
    cap.position.set(px, 2.46, 0.99);
    g.add(pil, cap);
  }
  for (const bx of [-1.25, 1.25]) {
    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.44, 0.05), dadoMat);
    dado.position.set(bx, 0.36, 0.975);
    g.add(dado);
  }
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.16, 2.48), blushMat);
  cornice.position.set(0, 2.54, -0.14);
  cornice.castShadow = enableShadows;
  g.add(cornice);

  // EXACT rectangular Parisian Mansard Roof (BufferGeometry — ZERO rotated Cylinder hack!)
  const mansardGeo = makeMansardRoofGeo(4.00, 2.54, 0.86, 0.44, 0.34);
  const mansard = new THREE.Mesh(mansardGeo, mansardMat);
  mansard.position.set(0, 2.62, -0.14);
  mansard.castShadow = enableShadows;
  mansard.receiveShadow = enableShadows;
  g.add(mansard);

  // Slim gold roof parapet cap & delicate crest rail
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.08, 1.90), creamMat);
  roofCap.position.set(0, 3.51, -0.14);
  const capTrim = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.04, 1.96), goldMat);
  capTrim.position.set(0, 3.56, -0.14);
  g.add(roofCap, capTrim);

  // 2 Crisp Front-Facing (+Z) Arched Dormer Windows seated flush against the flat front mansard slope!
  for (const dx of [-1.02, 1.02]) {
    const dg = new THREE.Group();
    dg.position.set(dx, 2.64, 0.72);
    const dBox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.44), creamMat);
    dBox.position.set(0, 0.28, 0.10);
    const dCap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.50), goldMat);
    dCap.position.set(0, 0.58, 0.12);
    dg.add(dBox, dCap);
    addBakeryStyleArchedWindow(dg, 0, 0.24, 0.30, 0.38, 0.22, '#F5C451', accInteriorMat, glassOverlay, {
      showFlowerBox: false,
    });
    g.add(dg);
  }

  // Delicate Parisian Satin Bow & Golden Tiara Crest (NO chunky donut ring!)
  const crest = new THREE.Group();
  crest.position.set(0, 3.60, 0.62);
  // Subtle gold tiara band + gems
  const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 8, 22, Math.PI), goldMat);
  tiara.position.set(0, 0.02, 0.06);
  tiara.scale.set(1.15, 0.85, 1);
  crest.add(tiara);
  for (const [gx, gy] of [
    [-0.22, 0.16],
    [0, 0.28],
    [0.22, 0.16],
  ]) {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), pearlMat);
    gem.position.set(gx, gy, 0.06);
    crest.add(gem);
  }
  // Sculpted flattened satin ribbon bow nestled in front of tiara
  const bowG = new THREE.Group();
  bowG.position.set(0, 0.12, 0.14);
  const loopGeo = new THREE.SphereGeometry(0.18, 14, 10);
  loopGeo.scale(1.45, 0.72, 0.36);
  const loopL = new THREE.Mesh(loopGeo, satinPinkMat);
  loopL.position.set(-0.22, 0.04, 0);
  loopL.rotation.z = 0.18;
  const loopR = loopL.clone();
  loopR.position.x = 0.22;
  loopR.rotation.z = -0.18;
  const tailGeo = new THREE.BoxGeometry(0.10, 0.30, 0.035);
  const tailL = new THREE.Mesh(tailGeo, satinPinkMat);
  tailL.position.set(-0.09, -0.14, 0.02);
  tailL.rotation.z = 0.26;
  const tailR = tailL.clone();
  tailR.position.x = 0.09;
  tailR.rotation.z = -0.26;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), goldMat);
  knot.scale.set(1, 0.9, 0.65);
  bowG.add(loopL, loopR, tailL, tailR, knot);
  crest.add(bowG);
  g.add(crest);

  // Ornate Vietnamese Boutique Signboard cleanly separated above awning (gap ~0.38m!)
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 0.50, 0.08),
    new THREE.MeshStandardMaterial({
      map: makeSignboardTex(
        'TIỆM PHỤ KIỆN',
        'Thời Trang & Trang Sức',
        '#FCE7F3',
        '#DB2777',
        '#831843',
        '#BE185D',
        maxAnisotropy
      ),
      emissive: '#FBCFE8',
      emissiveIntensity: 0.14,
      roughness: 0.36,
    })
  );
  sign.position.set(0, 2.18, 1.12);
  g.add(sign);

  // Scalloped striped awning cleanly below signboard
  addStripedAwning(g, 0, 1.54, 0.96, 3.36, 0.48, '#EC4899', '#FFFFFF', maxAnisotropy, 12, enableShadows);

  // Bakery-quality arched French windows showing handbags, hats & jewelry busts!
  addBakeryStyleArchedWindow(g, -1.25, 0.86, 0.97, 0.82, 0.56, '#F5C451', accInteriorMat, glassOverlay, {
    flowerColorA: '#EC4899',
    flowerColorB: '#FFFFFF',
  });
  addBakeryStyleArchedWindow(g, 1.25, 0.86, 0.97, 0.82, 0.56, '#F5C451', accInteriorMat, glassOverlay, {
    flowerColorA: '#F472B6',
    flowerColorB: '#FDE047',
  });
  addBakeryStyleArchedWindow(g, 0, 0.70, 0.97, 1.02, 0.90, '#F5C451', accInteriorMat, glassOverlay, {
    showFlowerBox: false,
  });

  // Compact sidewalk dress rack & lush floral rose bush cleanly anchored on plinth apron
  const rackStand = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.28), goldMat);
  rackStand.position.set(-1.52, 0.12, 1.26);
  const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.54, 6), goldMat);
  rackBar.rotation.z = Math.PI / 2;
  rackBar.position.set(-1.52, 0.74, 1.26);
  for (const rx of [-1.74, -1.30]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 6), goldMat);
    leg.position.set(rx, 0.43, 1.26);
    g.add(leg);
  }
  for (const [dx, col] of [
    [-1.66, '#F472B6'],
    [-1.52, '#FDE047'],
    [-1.38, '#C084FC'],
  ] as const) {
    const dress = new THREE.Mesh(
      new THREE.ConeGeometry(0.092, 0.32, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
    );
    dress.position.set(dx, 0.56, 1.26);
    g.add(dress);
  }
  g.add(rackStand, rackBar);
  addPottedPlant(g, 1.56, 0.10, 1.22, 0.8);
  const roses = buildLushFlowerTuft(['#EC4899', '#FBCFE8', '#FFFFFF'], 8, 0.78);
  roses.position.set(1.22, 0.10, 1.28);
  g.add(roses);
  return g;
}

// ---------------------------------------------------------------------------
// 7. SHOWROOM TỌA KỴ — LUXURY ITALIAN BOUTIQUE VESPA GALLERY (Redecorated!)
// ---------------------------------------------------------------------------
export function buildMountShowroomBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const creamWallMat = new THREE.MeshStandardMaterial({ color: '#FAF4E8', roughness: 0.72 });
  const warmTimberMat = new THREE.MeshStandardMaterial({ color: '#B8875A', roughness: 0.66 });
  const darkBronzeMat = new THREE.MeshStandardMaterial({ color: '#2B2520', roughness: 0.36, metalness: 0.42 });
  const whiteMarbleMat = new THREE.MeshStandardMaterial({ color: '#F8F6F2', roughness: 0.22, metalness: 0.08 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#E8EDF2', metalness: 0.90, roughness: 0.14 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#DFAD4A', metalness: 0.80, roughness: 0.22 });
  const roseGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFE4EE',
    emissive: '#F472B6',
    emissiveIntensity: 0.88,
    roughness: 0.16,
  });
  const skyGlowMat = new THREE.MeshStandardMaterial({
    color: '#E0F2FE',
    emissive: '#38BDF8',
    emissiveIntensity: 0.88,
    roughness: 0.16,
  });
  const warmSpotMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FDE68A',
    emissiveIntensity: 1.0,
    roughness: 0.18,
  });
  const planterPotMat = new THREE.MeshStandardMaterial({ color: '#EFE5D5', roughness: 0.68 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: '#4E8F5B', roughness: 0.74 });
  const foliageDarkMat = new THREE.MeshStandardMaterial({ color: '#3B7247', roughness: 0.76 });
  const glassBayMat = new THREE.MeshStandardMaterial({
    color: '#E0F2FE',
    transparent: true,
    opacity: 0.20,
    roughness: 0.05,
    metalness: 0.28,
    depthWrite: false,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: makeTex(
      256,
      256,
      (ctx) => {
        ctx.fillStyle = '#F7F1E5';
        ctx.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#FAF6EE' : '#EAE1D2';
            ctx.fillRect(c * 64, r * 64, 64, 64);
          }
        }
        ctx.strokeStyle = 'rgba(180,155,120,0.22)';
        ctx.lineWidth = 2;
        for (let i = 0; i <= 256; i += 64) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, 256);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(256, i);
          ctx.stroke();
        }
      },
      maxAnisotropy,
      3,
      2
    ),
    roughness: 0.26,
    metalness: 0.12,
  });

  // Helper: Potted boutique olive / monstera plant for showroom decor
  const addPlanter = (px: number, py: number, pz: number, sc = 1) => {
    const potGrp = new THREE.Group();
    potGrp.position.set(px, py, pz);
    potGrp.scale.setScalar(sc);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 14), planterPotMat);
    pot.position.y = 0.14;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 8, 16), goldMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.28;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.42, 8), warmTimberMat);
    trunk.position.y = 0.42;
    potGrp.add(pot, rim, trunk);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        i % 2 === 0 ? foliageMat : foliageDarkMat
      );
      leaf.scale.set(1.0, 0.72, 0.9);
      leaf.position.set(Math.cos(a) * 0.11, 0.58 + (i % 2) * 0.08, Math.sin(a) * 0.11);
      potGrp.add(leaf);
    }
    const topLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), foliageMat);
    topLeaf.position.set(0, 0.70, 0);
    potGrp.add(topLeaf);
    g.add(potGrp);
  };

  // Raised cream marble boutique showroom floor apron
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.14, 3.30), floorMat);
  plinth.position.set(0, 0.07, 0.08);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);
  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(4.60, 0.04, 3.34), goldMat);
  plinthTrim.position.set(0, 0.125, 0.08);
  g.add(plinthTrim);

  // Warm cream architectural back & side gallery walls with bronze frame trim
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.12, 2.30, 0.22), creamWallMat);
  backWall.position.set(0, 1.29, -1.16);
  backWall.castShadow = enableShadows;
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.30, 2.26), creamWallMat);
  sideL.position.set(-1.96, 1.29, -0.14);
  const sideR = sideL.clone();
  sideR.position.x = 1.96;
  g.add(backWall, sideL, sideR);

  // Interior warm oak vertical acoustic slats behind the two hero Vespas
  for (let i = -14; i <= 14; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.88, 0.03), warmTimberMat);
    slat.position.set(i * 0.13, 1.18, -1.03);
    g.add(slat);
  }
  // Arch-accent backlit gallery panel strips framing each Vespa
  for (const [ax, mat] of [
    [-1.02, roseGlowMat],
    [1.02, skyGlowMat],
  ] as const) {
    const archPanel = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.48, 0.04), whiteMarbleMat);
    archPanel.position.set(ax, 1.04, -1.01);
    const topGlow = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.045, 0.05), mat);
    topGlow.position.set(ax, 1.78, -0.99);
    const botGlow = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.032, 0.05), mat);
    botGlow.position.set(ax, 0.30, -0.99);
    g.add(archPanel, topGlow, botGlow);
  }

  // Interior hanging warm brass globe pendant lamps
  for (const lx of [-1.02, 0, 1.02]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.34, 6), goldMat);
    cord.position.set(lx, 2.12, -0.10);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), warmSpotMat);
    globe.position.set(lx, 1.94, -0.10);
    g.add(cord, globe);
  }

  // TWO gorgeous new sculpted Vespas INSIDE panoramic glass showroom (Pink on left, Blue on right!)
  for (const [sx, spec, glowMat, rot] of [
    [-1.02, MOUNT_BY_ID['vespa-pink'], roseGlowMat, 0.62],
    [1.02, MOUNT_BY_ID['vespa-blue'], skyGlowMat, -0.62],
  ] as const) {
    const padBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.07, 28), darkBronzeMat);
    padBase.position.set(sx, 0.175, -0.02);
    const padTop = new THREE.Mesh(new THREE.CylinderGeometry(0.73, 0.74, 0.04, 28), whiteMarbleMat);
    padTop.position.set(sx, 0.225, -0.02);
    const padRing = new THREE.Mesh(new THREE.TorusGeometry(0.745, 0.018, 8, 30), glowMat);
    padRing.rotation.x = Math.PI * 0.5;
    padRing.position.set(sx, 0.215, -0.02);
    const padGold = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.011, 8, 28), goldMat);
    padGold.rotation.x = Math.PI * 0.5;
    padGold.position.set(sx, 0.246, -0.02);

    const vespa = buildVespaScooter3D(spec, maxAnisotropy, enableShadows);
    vespa.group.scale.setScalar(1.06);
    vespa.group.position.set(sx, 0.245, -0.02);
    vespa.group.rotation.y = rot;

    // Minimalist angled boutique spec placard
    const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.28, 8), goldMat);
    standPost.position.set(sx + (sx < 0 ? 0.56 : -0.56), 0.28, 0.56);
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.018), whiteMarbleMat);
    card.position.set(sx + (sx < 0 ? 0.56 : -0.56), 0.44, 0.56);
    card.rotation.x = -0.45;
    g.add(padBase, padTop, padRing, padGold, vespa.group, standPost, card);
  }

  // Potted indoor plants decorating the center gap & exterior corners
  addPlanter(0, 0.14, -0.68, 0.92);
  addPlanter(-2.06, 0.02, 1.32, 0.95);
  addPlanter(2.06, 0.02, 1.32, 0.95);

  // Crystal-clear panoramic front glass curtain wall & sleek champagne-gold mullions
  const glassFront = new THREE.Mesh(new THREE.BoxGeometry(3.72, 1.98, 0.045), glassBayMat);
  glassFront.position.set(0, 1.13, 0.94);
  g.add(glassFront);
  for (const mx of [-1.78, -0.62, 0.62, 1.78]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.068, 2.08, 0.095), darkBronzeMat);
    mullion.position.set(mx, 1.17, 0.95);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 2.06, 0.102), goldMat);
    strip.position.set(mx, 1.17, 0.95);
    g.add(mullion, strip);
  }

  // Sweeping cantilevered cream-white roof canopy with brushed champagne cornice & soft under-eave lights
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.72, 0.22, 3.04), whiteMarbleMat);
  roof.position.set(0, 2.41, -0.02);
  roof.castShadow = enableShadows;
  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(4.76, 0.08, 3.08), goldMat);
  goldTrim.position.set(0, 2.55, -0.02);
  const darkFascia = new THREE.Mesh(new THREE.BoxGeometry(4.66, 0.06, 0.08), darkBronzeMat);
  darkFascia.position.set(0, 2.31, 1.48);
  g.add(roof, goldTrim, darkFascia);

  for (const lx of [-1.32, 0, 1.32]) {
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.03, 12), warmSpotMat);
    spot.position.set(lx, 2.29, 1.18);
    g.add(spot);
  }

  // Luxury Rooftop Turntable showcasing our brand-new flagship Vespa Xanh Bậc A!
  const turntableBase = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.24, 0.22, 32), darkBronzeMat);
  turntableBase.position.set(0, 2.69, -0.08);
  const turntableDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.08, 0.06, 32), whiteMarbleMat);
  turntableDeck.position.set(0, 2.82, -0.08);
  const ringSky = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.032, 10, 34), skyGlowMat);
  ringSky.rotation.x = Math.PI * 0.5;
  ringSky.position.set(0, 2.78, -0.08);
  const ringRose = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.018, 8, 32), goldMat);
  ringRose.rotation.x = Math.PI * 0.5;
  ringRose.position.set(0, 2.852, -0.08);

  const roofVespa = buildVespaScooter3D(MOUNT_BY_ID['vespa-blue'], maxAnisotropy, enableShadows);
  roofVespa.group.scale.setScalar(1.38);
  roofVespa.group.position.set(0, 2.85, -0.08);
  roofVespa.group.rotation.y = 0.72;
  g.add(turntableBase, turntableDeck, ringSky, ringRose, roofVespa.group);

  // Subtle decorative chrome rooftop stanchions behind the turntable
  for (const fx of [-1.52, 1.52]) {
    const miniSpot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.18, 12), chromeMat);
    miniSpot.position.set(fx, 2.66, 0.58);
    miniSpot.rotation.z = fx < 0 ? -0.45 : 0.45;
    miniSpot.rotation.x = -0.35;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), warmSpotMat);
    lens.position.set(fx + (fx < 0 ? 0.04 : -0.04), 2.74, 0.52);
    lens.lookAt(0, 3.25, -0.08);
    g.add(miniSpot, lens);
  }

  // Sleek Beveled Champagne-Gold Marquee Signboard!
  const signTex = makeTex(
    768,
    224,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 768, 224);
      grad.addColorStop(0, '#241E1A');
      grad.addColorStop(0.5, '#3B2F28');
      grad.addColorStop(1, '#241E1A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 768, 224);
      ctx.strokeStyle = '#E5B95C';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 748, 204);
      ctx.strokeStyle = '#F29CB8';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, 720, 176);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 60px ${VN_FONT_STACK}`;
      ctx.fillStyle = '#FFF9EE';
      ctx.fillText('SHOWROOM TỌA KỴ', 384, 90);

      ctx.fillStyle = '#56AEE6';
      ctx.fillRect(204, 134, 180, 4);
      ctx.fillStyle = '#F29CB8';
      ctx.fillRect(384, 134, 180, 4);

      ctx.font = `700 31px ${VN_FONT_STACK}`;
      ctx.fillStyle = '#FDE68A';
      ctx.fillText('★  Vespa Bậc A  ·  Hồng & Xanh  ★', 384, 170);
    },
    maxAnisotropy
  );
  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.72, 0.14), goldMat);
  signFrame.position.set(0, 2.06, 1.40);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.90, 0.62),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signFace.position.set(0, 2.06, 1.476);
  g.add(signFrame, signFace);

  // Cute boutique pennant flags matching Pink & Blue Vespa editions!
  for (const fx of [-1.86, 1.86]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 1.66, 8), goldMat);
    pole.position.set(fx, 0.90, 1.48);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), chromeMat);
    finial.position.set(fx, 1.75, 1.48);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.64, 0.026),
      new THREE.MeshStandardMaterial({ color: fx < 0 ? '#F29CB8' : '#56AEE6', roughness: 0.42 })
    );
    flag.position.set(fx + (fx < 0 ? 0.20 : -0.20), 1.34, 1.48);
    g.add(pole, finial, flag);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 8. TIỆM TRANG TRÍ NỘI THẤT — BAKERY-QUALITY FURNITURE ATELIER
// ---------------------------------------------------------------------------
export function buildFurnitureShopBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#EAEFE1', roughness: 0.74 });
  const gableMat = new THREE.MeshStandardMaterial({ color: '#DCE5CE', roughness: 0.76 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: '#784A28', roughness: 0.74 });
  const oakMat = new THREE.MeshStandardMaterial({ color: '#C68E55', roughness: 0.68 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#FAF6EB', roughness: 0.48 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: makeRoofShingleTex('#C25E3A', '#8A3E24', '#DA7A54', maxAnisotropy, 5, 3),
    roughness: 0.72,
  });
  const sofaMat = new THREE.MeshStandardMaterial({ color: '#E07A5F', roughness: 0.62 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.72 });
  const sageAccentMat = new THREE.MeshStandardMaterial({ color: '#52796F', roughness: 0.7 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#EAB308', metalness: 0.68, roughness: 0.26 });
  const lampShadeMat = new THREE.MeshStandardMaterial({
    color: '#FEF3C7',
    emissive: '#FDE68A',
    emissiveIntensity: 0.58,
    roughness: 0.5,
  });
  const glassOverlay = makeGlossyWindowGlassMat();
  const furnInteriorMat = new THREE.MeshStandardMaterial({
    map: makeShopInteriorTex('furniture', maxAnisotropy),
    emissive: '#FDE68A',
    emissiveIntensity: 0.14,
    roughness: 0.4,
  });

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(3.98, 0.10, 2.74),
    new THREE.MeshStandardMaterial({ color: '#D8D4C5', roughness: 0.84 })
  );
  plinth.position.set(0, 0.05, 0.06);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  // Main house shell recessed slightly on left front to showcase panoramic 3D furniture diorama!
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.56, 2.12, 2.12), wallMat);
  body.position.set(0, 1.16, -0.14);
  body.castShadow = enableShadows;
  body.receiveShadow = enableShadows;
  g.add(body);

  // Classical pilasters
  for (const px of [-1.70, -0.58, 0.68, 1.70]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.12, 0.12), trimMat);
    pil.position.set(px, 1.16, 0.94);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.08, 0.16), trimMat);
    cap.position.set(px, 2.18, 0.95);
    g.add(pil, cap);
  }

  // Molded cornice + EXACT terracotta shingled pitched gable roof + brick chimney!
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.14, 2.38), trimMat);
  cornice.position.set(0, 2.26, -0.14);
  cornice.castShadow = enableShadows;
  g.add(cornice);
  addPitchedGableRoof(g, 4.02, 2.48, 0.98, 2.32, -0.14, roofMat, gableMat, trimMat, enableShadows);

  // Cozy brick chimney on left roof slope
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.42), new THREE.MeshStandardMaterial({ color: '#9E4B35', roughness: 0.85 }));
  chim.position.set(-1.18, 2.98, -0.32);
  chim.castShadow = enableShadows;
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.08, 0.50), trimMat);
  chimCap.position.set(-1.18, 3.36, -0.32);
  g.add(chim, chimCap);

  // Cute front dormer window on roof slope (roof strictly above box top 2.86, window proud of box front 0.89!)
  const dBox = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.52, 0.78), wallMat);
  dBox.position.set(0.22, 2.60, 0.50);
  const dRoof = new THREE.Group();
  dRoof.position.set(0.22, 2.865, 0.50);
  dRoof.rotation.y = Math.PI / 2;
  addPitchedGableRoof(dRoof, 0.92, 1.32, 0.42, 0, 0, roofMat, gableMat, trimMat, enableShadows);
  g.add(dBox, dRoof);
  addBakeryStyleArchedWindow(g, 0.22, 2.58, 0.905, 0.50, 0.28, '#784A28', furnInteriorMat, glassOverlay, {
    showFlowerBox: false,
  });

  // Clean signboard strictly below cornice (2.26) and well above awning (1.50)!
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.18, 0.46, 0.08),
    new THREE.MeshStandardMaterial({
      map: makeSignboardTex('NỘI THẤT', 'Home & Decor Atelier', '#476542', '#FDE68A', '#FFFDF8', '#DCFCE7', maxAnisotropy),
      roughness: 0.52,
    })
  );
  sign.position.set(0, 1.94, 1.06);
  g.add(sign);

  addStripedAwning(g, 0, 1.50, 0.94, 3.16, 0.48, '#6B8E62', '#FAF6EB', maxAnisotropy, 10, enableShadows);

  // PANORAMIC 3D MINIATURE FURNITURE SHOWCASE WINDOW (Left-center bay: real sofa, lamp, table & bookshelf!)
  const bayFrame = new THREE.Group();
  bayFrame.position.set(-0.48, 0.76, 0.92);
  // Warm interior box backing behind the 3D furniture diorama
  const bayBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 1.12, 0.05),
    new THREE.MeshStandardMaterial({ color: '#FAF0DA', roughness: 0.85 })
  );
  bayBack.position.set(0, 0, 0.01);
  // Outer oak window frame box projecting slightly so 3D furniture sits inside real depth!
  const bayFloor = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.07, 0.34), oakMat);
  bayFloor.position.set(0, -0.54, 0.14);
  const bayTop = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.07, 0.34), oakMat);
  bayTop.position.set(0, 0.56, 0.14);
  for (const fx of [-0.90, 0.90]) {
    const fSide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.16, 0.34), oakMat);
    fSide.position.set(fx, 0.01, 0.14);
    bayFrame.add(fSide);
  }
  bayFrame.add(bayBack, bayFloor, bayTop);

  // Miniature framed artwork hanging on back wall
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.025), woodDarkMat);
  artFrame.position.set(-0.28, 0.28, 0.045);
  const artCanvas = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.22), sageAccentMat);
  artCanvas.position.set(-0.28, 0.28, 0.062);
  bayFrame.add(artFrame, artCanvas);

  // Real 3D tufted coral sofa + mustard throw pillows
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.20), sofaMat);
  sofaBase.position.set(-0.24, -0.42, 0.14);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.26, 0.07), sofaMat);
  sofaBack.position.set(-0.24, -0.26, 0.07);
  for (const ax of [-0.63, 0.15]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.20), sofaMat);
    arm.position.set(ax, -0.34, 0.14);
    bayFrame.add(arm);
  }
  for (const px of [-0.46, -0.02]) {
    const pill = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.05), pillowMat);
    pill.position.set(px, -0.28, 0.12);
    pill.rotation.z = px < -0.2 ? 0.18 : -0.18;
    bayFrame.add(pill);
  }
  bayFrame.add(sofaBase, sofaBack);

  // Slim brass floor lamp with warm glowing shade
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.62, 6), brassMat);
  lampPole.position.set(0.30, -0.19, 0.12);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.11, 0.14, 10), lampShadeMat);
  shade.position.set(0.30, 0.14, 0.12);
  bayFrame.add(lampPole, shade);

  // Tall oak bookshelf with tiny colorful books on right side of diorama!
  const shelfBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.78, 0.16), woodDarkMat);
  shelfBox.position.set(0.62, -0.11, 0.11);
  bayFrame.add(shelfBox);
  const bookCols = ['#F87171', '#60A5FA', '#FDE047', '#34D399', '#C084FC'];
  const bookGeo = new THREE.BoxGeometry(0.052, 0.14, 0.12);
  for (let r = 0; r < 3; r++) {
    for (let b = 0; b < 4; b++) {
      const bk = new THREE.Mesh(bookGeo, getSharedFlowerMat(bookCols[(r + b) % bookCols.length], 0.68));
      bk.position.set(0.51 + b * 0.072, -0.34 + r * 0.24, 0.15);
      bayFrame.add(bk);
    }
  }
  // Thin crystal glass pane cleanly in front of diorama (z=0.31)
  const bayGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.04), glassOverlay);
  bayGlass.position.set(0, 0.01, 0.31);
  bayFrame.add(bayGlass);
  g.add(bayFrame);

  // Arched wood-framed shop doorway on right side
  addBakeryStyleArchedWindow(g, 1.18, 0.66, 0.93, 0.76, 0.82, '#784A28', furnInteriorMat, glassOverlay, {
    showFlowerBox: false,
  });

  // Charming outdoor wooden armchair vignette beside entrance + lush floral plants!
  const porchChair = new THREE.Group();
  porchChair.position.set(-1.38, 0.10, 1.24);
  porchChair.rotation.y = 0.28;
  const pcSeat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.28), sofaMat);
  pcSeat.position.y = 0.19;
  const pcBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.06), sofaMat);
  pcBack.position.set(0, 0.32, -0.11);
  for (const [lx, lz] of [
    [-0.12, -0.10],
    [0.12, -0.10],
    [-0.12, 0.10],
    [0.12, 0.10],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.18, 6), woodDarkMat);
    leg.position.set(lx, 0.09, lz);
    porchChair.add(leg);
  }
  porchChair.add(pcSeat, pcBack);
  g.add(porchChair);

  addPottedPlant(g, 1.54, 0.10, 1.22, 0.80);
  const tuft = buildLushFlowerTuft(['#F59E0B', '#FB7185', '#FFFFFF'], 11, 0.80);
  tuft.position.set(-0.92, 0.10, 1.28);
  g.add(tuft);
  return g;
}

// ---------------------------------------------------------------------------
// 9. COZY EUROPEAN BRICK FILLER TOWNHOUSE (Inspired by Image 7)
// ---------------------------------------------------------------------------
export function buildBrickTownhouseFiller(
  palette: 'brick' | 'rose' | 'sage',
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const colors =
    palette === 'brick'
      ? { base: '#C96F4B', alt: '#B85D3B', trim: '#5B3A29', awningA: '#E8799B', awningB: '#FFFFFF', shutter: '#5B3A29' }
      : palette === 'rose'
      ? { base: '#E9B7B2', alt: '#DFABA5', trim: '#6D4C41', awningA: '#C6536C', awningB: '#FFF5F5', shutter: '#6D4C41' }
      : { base: '#BDD1C1', alt: '#AFC6B3', trim: '#3E5A45', awningA: '#52796F', awningB: '#FAF8F5', shutter: '#3E5A45' };

  const wallMat = new THREE.MeshStandardMaterial({
    map: makeBrickTex(colors.base, '#EED9C4', colors.alt, maxAnisotropy, 3, 2),
    roughness: 0.8,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: colors.trim, roughness: 0.72 });
  const glassWarmMat = new THREE.MeshStandardMaterial({
    color: '#FFF1BE',
    emissive: '#F59E0B',
    emissiveIntensity: 0.42,
    roughness: 0.16,
  });

  const patio = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 0.08, 3.12),
    new THREE.MeshStandardMaterial({ color: '#E8B892', roughness: 0.84 })
  );
  patio.position.set(0, 0.04, 0.28);
  patio.receiveShadow = enableShadows;
  g.add(patio);

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.55, 2.38, 2.18), wallMat);
  body.position.set(0, 1.25, -0.18);
  body.castShadow = enableShadows;
  g.add(body);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.22, 2.35), trimMat);
  cornice.position.set(0, 2.52, -0.18);
  g.add(cornice);

  // Chimney
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.36), trimMat);
  chim.position.set(1.05, 2.85, -0.35);
  g.add(chim);

  // Shuttered upper glowing windows
  for (const wx of [-1.05, 0, 1.05]) {
    addMullionWindow(g, wx, 1.88, 0.92, 0.48, 0.46, colors.trim, glassWarmMat, colors.shutter);
  }
  // Twin striped awnings (shallower 0.36m overhang -> front edge at z=1.28!)
  addStripedAwning(g, -0.88, 1.25, 0.92, 1.52, 0.36, colors.awningA, colors.awningB, maxAnisotropy, 6, enableShadows);
  addStripedAwning(g, 0.88, 1.25, 0.92, 1.52, 0.36, colors.awningA, colors.awningB, maxAnisotropy, 6, enableShadows);
  addMullionWindow(g, -0.88, 0.72, 0.92, 0.78, 0.78, colors.trim, glassWarmMat);
  addMullionWindow(g, 0.88, 0.72, 0.92, 0.78, 0.78, colors.trim, glassWarmMat);

  // Petite café table & parasol centered STRICTLY clear in front of BOTH awnings (z=1.74, r=0.38 -> back at 1.36 > 1.28!)
  const tblTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.035, 16),
    new THREE.MeshStandardMaterial({ color: '#FFFDF9', roughness: 0.48 })
  );
  tblTop.position.set(0, 0.44, 1.74);
  const tblBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.04, 12), trimMat);
  tblBase.position.set(0, 0.10, 1.74);
  const pPole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.92, 8), trimMat);
  pPole.position.set(0, 0.56, 1.74);
  const parasol = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.17, 14),
    new THREE.MeshStandardMaterial({ color: '#FFF7F9', roughness: 0.72 })
  );
  parasol.position.set(0, 1.04, 1.74);
  g.add(tblTop, tblBase, pPole, parasol);
  addPottedPlant(g, -1.55, 0.08, 1.24, 0.82);

  return g;
}

// ---------------------------------------------------------------------------
// 10. CENTRAL FOUNTAIN ROUNDABOUT (Compact Walkable Rim + Floral Trellis Arch!)
// ---------------------------------------------------------------------------
export function buildCentralFountainPlaza(
  maxAnisotropy: number,
  enableShadows: boolean
): { group: THREE.Group; apron: THREE.Mesh; waterJet: THREE.Mesh } {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#FAF0DA', roughness: 0.68 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#EAD8B5', roughness: 0.74 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#56CCF2',
    emissive: '#38BDF8',
    emissiveIntensity: 0.24,
    roughness: 0.10,
    metalness: 0.22,
  });
  const fPalettes = [
    ['#F472B6', '#FBCFE8', '#FFFFFF'],
    ['#FDE047', '#FDBA74', '#FFFFFF'],
    ['#C084FC', '#F9A8D4', '#FFFFFF'],
    ['#FB7185', '#FDE047', '#FFFFFF'],
  ];

  // Outer stepped circular plaza apron — raised cleanly to top y=0.070 (sunk bottom y=-0.010)
  // so NO road seam or intersection edge ever cuts through or flickers on top of the plaza!
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(2.78, 2.86, 0.08, 36), rimMat);
  apron.position.y = 0.03;
  apron.receiveShadow = enableShadows;

  // Compact open-air tiered stone basin (r = 0.86, NO wrought-iron cage arches!)
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.90, 0.18, 24), stoneMat);
  t1.position.y = 0.16;
  t1.castShadow = enableShadows;
  t1.receiveShadow = enableShadows;
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.22, 22), rimMat);
  t2.position.y = 0.36;
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.07, 22), waterMat);
  basin.position.y = 0.49;
  g.add(t1, t2, basin);

  // Rich, delicate multi-petal flowerbed encircling the open fountain rim!
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const tuft = buildLushFlowerTuft(fPalettes[i % fPalettes.length], i + 1, 0.92 + (i % 2) * 0.12);
    tuft.position.set(Math.cos(a) * 0.78, 0.22, Math.sin(a) * 0.78);
    tuft.rotation.y = a;
    g.add(tuft);
  }

  // Central sculpted fountain spire + animated crystal water jet
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.56, 14), stoneMat);
  spire.position.y = 0.76;
  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.11, 0.15, 14), rimMat);
  topBowl.position.y = 1.02;
  const waterJet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.18, 0.42, 12),
    new THREE.MeshStandardMaterial({
      color: '#BAE6FD',
      emissive: '#7DD3FC',
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.76,
      roughness: 0.08,
    })
  );
  waterJet.position.y = 1.28;
  waterJet.userData.noBatch = true;
  g.add(spire, topBowl, waterJet);

  void maxAnisotropy;
  return { group: g, apron, waterJet };
}

// ---------------------------------------------------------------------------
// 11. GIANT GLOWING LED BILLBOARD (Between Game Center & Dance Club!)
// ---------------------------------------------------------------------------
export function buildGiantLedBillboard(
  maxAnisotropy: number,
  enableShadows: boolean
): { group: THREE.Group; updateLed: (elapsed: number, active?: boolean) => void } {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.65, roughness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.6, roughness: 0.28 });
  const glowSpotMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FDE047',
    emissiveIntensity: 1.0,
    roughness: 0.15,
  });

  // Twin steel columns anchoring billboard firmly to plaza stone
  for (const px of [-1.05, 1.05]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.22, 12), steelMat);
    foot.position.set(px, 0.11, 0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.65, 10), steelMat);
    col.position.set(px, 1.92, 0);
    col.castShadow = enableShadows;
    g.add(foot, col);
  }
  // Cross bracing girder & bezel frame (fits cleanly inside 3.4m gap between Game Center & Dance Club!)
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(3.10, 1.96, 0.24), steelMat);
  bezel.position.set(0, 4.18, 0.08);
  bezel.castShadow = enableShadows;
  const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(3.16, 2.02, 0.14), trimMat);
  goldBorder.position.set(0, 4.18, 0.04);
  g.add(bezel, goldBorder);

  // Overhead spotlights shining on LED screen
  const catwalk = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.06, 0.42), steelMat);
  catwalk.position.set(0, 5.20, 0.3);
  g.add(catwalk);
  for (const sx of [-0.95, 0, 0.95]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), glowSpotMat);
    bulb.position.set(sx, 5.14, 0.48);
    g.add(bulb);
  }

  // Dynamic glowing LED screen cycling crisp Vietnamese slides!
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 448;
  const ctx = canvas.getContext('2d')!;
  const screenTex = new THREE.CanvasTexture(canvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(4, maxAnisotropy);

  const slides = [
    {
      bgA: '#3B0764',
      bgB: '#EC4899',
      badge: '★ THỊ TRẤN ĐẢO CHIBI ★',
      title: 'GAME CENTER',
      sub: '& Phòng Nhảy Vũ Đạo',
      accent: '#FDE047',
    },
    {
      bgA: '#0C4A6E',
      bgB: '#06B6D4',
      badge: '★ KHU VỰC MỚI MỞ ★',
      title: 'SHOWROOM TỌA KỴ',
      sub: 'Tiệm Phụ Kiện · Quán Cà Phê',
      accent: '#FDE68A',
    },
    {
      bgA: '#831843',
      bgB: '#FB7185',
      badge: '★ NGOẠI Ô HỮU TÌNH ★',
      title: 'ĐƯỜNG HOA ĐÀO',
      sub: 'Dạo Bước Ra Hồ Lớn Xanh Biếc →',
      accent: '#FFFBEB',
    },
  ];
  let lastSlide = -1;
  const drawSlide = (idx: number) => {
    const s = slides[idx];
    const grad = ctx.createLinearGradient(0, 0, 768, 448);
    grad.addColorStop(0, s.bgA);
    grad.addColorStop(1, s.bgB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 448);

    // Subtle decorative glowing circles
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(110, 90, 95, 0, Math.PI * 2);
    ctx.arc(680, 360, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 728, 408);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 32px ${VN_FONT_STACK}`;
    ctx.fillStyle = s.accent;
    ctx.fillText(s.badge, 384, 118);

    ctx.font = `900 72px ${VN_FONT_STACK}`;
    ctx.strokeStyle = 'rgba(0,0,0,0.32)';
    ctx.lineWidth = 10;
    ctx.strokeText(s.title, 384, 232);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(s.title, 384, 232);

    ctx.font = `700 38px ${VN_FONT_STACK}`;
    ctx.fillStyle = '#FFFDF5';
    ctx.fillText(s.sub, 384, 326);
    screenTex.needsUpdate = true;
  };
  drawSlide(0);
  lastSlide = 0;

  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.90, 1.76), screenMat);
  screen.position.set(0, 4.18, 0.21);
  g.add(screen);

  const updateLed = (elapsed: number, active = true) => {
    if (!active) return;
    const idx = Math.floor(elapsed / 4.2) % slides.length;
    if (idx !== lastSlide) {
      drawSlide(idx);
      lastSlide = idx;
    }
  };
  return { group: g, updateLed };
}

// ---------------------------------------------------------------------------
// 12. GRAND MARBLE PODIUM & SPEAKERS FOR DANCE CLUB (Twin scale with Game Center!)
// ---------------------------------------------------------------------------
export function buildDanceClubGrandPodium(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({
    map: makeBrickTex('#DCEEFF', '#FFFFFF', '#C6E2FC', maxAnisotropy, 5, 3),
    roughness: 0.56,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#F5C451', metalness: 0.65, roughness: 0.26 });
  const neonMat = new THREE.MeshStandardMaterial({
    color: '#E0F2FE',
    emissive: '#38BDF8',
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  const base1 = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.12, 4.05), trimMat);
  base1.position.set(0, 0.06, 0.05);
  base1.receiveShadow = enableShadows;
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.1, 3.72), marbleMat);
  base2.position.set(0, 0.16, 0.0);
  base2.receiveShadow = enableShadows;
  g.add(base1, base2);

  // Twin glowing neon light pillars framing the Dance Club VIP entrance
  for (const sx of [-2.42, 2.42]) {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.36, 12), trimMat);
    ped.position.set(sx, 0.38, 1.48);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.35, 12), neonMat);
    tube.position.set(sx, 1.24, 1.48);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldMat);
    orb.position.set(sx, 2.06, 1.48);
    g.add(ped, tube, orb);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 13. STREETSCAPE DECOR: SIM-SCALED UMBRELLA CAFÉ SETS & FLOWER PLANTER BOXES
// ---------------------------------------------------------------------------
export function buildStreetUmbrellaSet(
  umbrellaColor: string,
  stripeColor: string,
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#784A28', roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#3F4A59', roughness: 0.48, metalness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#D4A53A', roughness: 0.3, metalness: 0.65 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#FAF8F4', roughness: 0.32 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.25 });
  const teaAccentMat = new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.32 });
  const teaLiquidMat = new THREE.MeshStandardMaterial({ color: '#B46927', roughness: 0.2 });

  // Detailed café bistro table with sculpted pedestal base, brass rim & marble top (y=0.41m)
  const tblBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.04, 14), ironMat);
  tblBase.position.y = 0.02;
  const tblCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.05, 10), brassMat);
  tblCollar.position.y = 0.055;
  const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.36, 10), ironMat);
  tblLeg.position.y = 0.22;
  const tblRim = new THREE.Mesh(new THREE.CylinderGeometry(0.322, 0.312, 0.028, 22), brassMat);
  tblRim.position.y = 0.405;
  const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.308, 0.308, 0.034, 22), marbleMat);
  tblTop.position.y = 0.414;
  tblTop.castShadow = enableShadows;
  g.add(tblBase, tblCollar, tblLeg, tblRim, tblTop);

  // Ceramic Teapot + 2 Teacups on Saucers arranged neatly on tabletop!
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.012, 16), woodMat);
  tray.position.set(0, 0.436, 0);
  g.add(tray);

  const potBody = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), teaAccentMat);
  potBody.scale.set(1.05, 0.85, 1.05);
  potBody.position.set(-0.02, 0.484, -0.055);
  const potLid = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.014, 10), porcelainMat);
  potLid.position.set(-0.02, 0.532, -0.055);
  const potKnob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), brassMat);
  potKnob.position.set(-0.02, 0.548, -0.055);
  const potSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.015, 0.052, 7), porcelainMat);
  potSpout.rotation.z = -0.82;
  potSpout.position.set(0.04, 0.495, -0.055);
  const potHandle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 6, 10, Math.PI * 1.15), porcelainMat);
  potHandle.rotation.z = Math.PI * 0.5;
  potHandle.position.set(-0.072, 0.485, -0.055);
  g.add(potBody, potLid, potKnob, potSpout, potHandle);

  for (const [cx, cz] of [[-0.085, 0.065], [0.085, 0.055]]) {
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.032, 0.009, 12), porcelainMat);
    saucer.position.set(cx, 0.445, cz);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.036, 10), porcelainMat);
    cup.position.set(cx, 0.466, cz);
    const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 10), teaLiquidMat);
    tea.position.set(cx, 0.482, cz);
    const cHandle = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.004, 5, 8, Math.PI), porcelainMat);
    cHandle.rotation.z = -Math.PI / 2;
    cHandle.position.set(cx + 0.028, 0.467, cz);
    g.add(saucer, cup, tea, cHandle);
  }

  // Tall wooden umbrella pole + scalloped valance canopy + ribs + gold finial
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 1.24, 8), woodMat);
  pole.position.y = 0.65;
  const canopyMat = new THREE.MeshStandardMaterial({
    map: makeStripeTex(umbrellaColor, stripeColor, maxAnisotropy, 12),
    roughness: 0.64,
    side: THREE.DoubleSide,
  });
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.24, 16, 1, true), canopyMat);
  canopy.position.y = 1.21;
  canopy.castShadow = enableShadows;
  const valance = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.585, 0.075, 16, 1, true), canopyMat);
  valance.position.y = 1.06;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), brassMat);
  finial.position.y = 1.345;
  g.add(pole, canopy, valance, finial);
  for (let r = 0; r < 6; r++) {
    const a = (r / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.56, 4), woodMat);
    rib.position.set(Math.cos(a) * 0.28, 1.18, Math.sin(a) * 0.28);
    rib.rotation.z = Math.cos(a) * 1.16;
    rib.rotation.x = Math.sin(a) * 1.16;
    g.add(rib);
  }

  // Two detailed bistro chairs with cushioned seat, slatted backrest & wrought-iron legs
  const cushionMat = new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.72 });
  for (const sx of [-0.48, 0.48]) {
    const cg = new THREE.Group();
    cg.position.set(sx, 0, 0);
    cg.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    const seatFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.14, 0.022, 14), ironMat);
    seatFrame.position.y = 0.215;
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.024, 14), cushionMat);
    cushion.position.y = 0.232;
    cg.add(seatFrame, cushion);
    for (const bx of [-0.105, 0.105]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 6), ironMat);
      post.position.set(bx, 0.34, -0.125);
      post.rotation.x = -0.12;
      cg.add(post);
    }
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.018), woodMat);
      slat.position.set(0, 0.305 + s * 0.064, -0.122 - s * 0.009);
      slat.rotation.x = -0.12;
      cg.add(slat);
    }
    for (const [lx, lz] of [
      [-0.095, -0.095],
      [0.095, -0.095],
      [-0.095, 0.095],
      [0.095, 0.095],
    ]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.01, 0.22, 6), ironMat);
      l.position.set(lx, 0.11, lz);
      cg.add(l);
    }
    const crossA = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.19, 5), ironMat);
    crossA.rotation.z = Math.PI / 2;
    crossA.position.set(0, 0.08, -0.095);
    const crossB = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.19, 5), ironMat);
    crossB.rotation.z = Math.PI / 2;
    crossB.position.set(0, 0.08, 0.095);
    cg.add(crossA, crossB);
    g.add(cg);
  }
  return g;
}

export function buildSidewalkFlowerBox(
  flowerColorA: string,
  flowerColorB: string,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const woodMat = new THREE.MeshStandardMaterial({ color: '#9C623E', roughness: 0.80 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#6E4026', roughness: 0.78 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#4A3423', roughness: 0.94 });

  // Detailed framed wooden planter trough with corner cleats & rim molding
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.28, 0.40), woodMat);
  box.position.y = 0.14;
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.045, 0.46), trimMat);
  rim.position.y = 0.27;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.34), soilMat);
  soil.position.y = 0.275;
  g.add(box, rim, soil);
  for (const cx of [-0.46, 0.46]) {
    for (const cz of [-0.19, 0.19]) {
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.30, 0.06), trimMat);
      cleat.position.set(cx, 0.15, cz);
      g.add(cleat);
    }
  }

  // Lush varied multi-petal flowers, grass blades & leafy sprigs!
  const palette = [flowerColorA, flowerColorB, '#FFFFFF'];
  for (let i = 0; i < 4; i++) {
    const px = -0.33 + i * 0.22;
    const tuft = buildLushFlowerTuft(
      i % 2 === 0 ? palette : [flowerColorB, flowerColorA, '#FDE047'],
      i + 2,
      0.86 + (i % 2) * 0.12
    );
    tuft.position.set(px, 0.28, ((i % 2) - 0.5) * 0.06);
    tuft.rotation.y = i * 1.1;
    g.add(tuft);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 11. FLOWER SHOP & GLASS CONSERVATORY (Image 3 — Tiệm Hoa Nắng Mai!)
// ---------------------------------------------------------------------------
export function buildFlowerShopConservatory(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();

  const yellowWallMat = new THREE.MeshStandardMaterial({ color: '#FFF0A8', roughness: 0.72 });
  const pinkTrimMat = new THREE.MeshStandardMaterial({ color: '#F48FB1', roughness: 0.52 });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: '#FFFDF9', roughness: 0.48 });
  const blueShutterMat = new THREE.MeshStandardMaterial({ color: '#4A90C2', roughness: 0.62 });
  const roofWhiteMat = new THREE.MeshStandardMaterial({ color: '#F8F4F6', roughness: 0.56 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#D8F3FF',
    emissive: '#BAE6FD',
    emissiveIntensity: 0.16,
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.58,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.6 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#A96B42', roughness: 0.76 });

  // Flagstone courtyard terrace base (generous 6.4m x 4.4m pad)
  const patioTex = makeTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#D9D2C5';
      ctx.fillRect(0, 0, 256, 256);
      const tones = ['#BFB7A8', '#CFC8BA', '#B2AAA0', '#DED8CC'];
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = tones[i % tones.length];
        const x = (i * 59) % 240;
        const y = (i * 83) % 240;
        ctx.beginPath();
        ctx.roundRect(x, y, 30 + (i % 3) * 14, 22 + (i % 2) * 12, 8);
        ctx.fill();
      }
    },
    maxAnisotropy,
    2,
    2
  );
  const patio = new THREE.Mesh(
    new THREE.BoxGeometry(6.35, 0.08, 4.35),
    new THREE.MeshStandardMaterial({ map: patioTex, roughness: 0.86 })
  );
  patio.position.set(0.15, 0.04, 0.15);
  patio.receiveShadow = enableShadows;
  g.add(patio);

  // Main Pastel Yellow Cottage Body (shifted left so Glass Conservatory connects on East!)
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.15, 2.45), yellowWallMat);
  body.position.set(-1.1, 1.155, -0.35);
  body.castShadow = enableShadows;
  body.receiveShadow = enableShadows;
  g.add(body);

  // Signature Slanted Shed Roof (rising cleanly toward the right!)
  const roofGroup = new THREE.Group();
  roofGroup.position.set(-1.1, 2.46, -0.32);
  roofGroup.rotation.z = 0.19;
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.16, 3.06), roofWhiteMat);
  roofSlab.castShadow = enableShadows;
  const roofEdgeFront = new THREE.Mesh(new THREE.BoxGeometry(4.06, 0.12, 0.09), pinkTrimMat);
  roofEdgeFront.position.set(0, 0.04, 1.54);
  const roofEdgeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 3.08), pinkTrimMat);
  roofEdgeLeft.position.set(-2.02, 0.02, 0);
  const roofEdgeRight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 3.08), pinkTrimMat);
  roofEdgeRight.position.set(2.02, 0.02, 0);
  roofGroup.add(roofSlab, roofEdgeFront, roofEdgeLeft, roofEdgeRight);
  g.add(roofGroup);

  // Cute wedge triangular gable fill tucked cleanly UNDER slanted roof (offset back from roof edge)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.7, 0);
  gableShape.lineTo(1.7, 0);
  gableShape.lineTo(1.7, 0.64);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 2.38, bevelEnabled: false });
  gableGeo.translate(0, 0, -1.19);
  const gableFill = new THREE.Mesh(gableGeo, whiteTrimMat);
  gableFill.position.set(-1.1, 2.18, -0.35);
  g.add(gableFill);

  // Framed Clover Emblem Sign on the upper gable front (Image 3 signature!)
  const cloverTex = makeTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#F48FB1';
      ctx.lineWidth = 22;
      ctx.strokeRect(12, 12, 232, 232);
      ctx.fillStyle = '#4ADE80';
      const pts: Array<[number, number]> = [
        [106, 102],
        [150, 102],
        [106, 146],
        [150, 146],
      ];
      for (const [cx, cy] of pts) {
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(122, 146, 12, 54);
    },
    maxAnisotropy
  );
  const emblemFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.50, 0.07), pinkTrimMat);
  emblemFrame.position.set(-0.56, 2.34, 0.87);
  const emblemFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.40),
    new THREE.MeshStandardMaterial({ map: cloverTex, roughness: 0.45 })
  );
  emblemFace.position.set(-0.56, 2.34, 0.912);
  g.add(emblemFrame, emblemFace);

  // Yellow-white striped front awning (shallow overhang, clean above door/windows!)
  addStripedAwning(g, -1.1, 1.94, 0.89, 3.38, 0.62, '#FACC15', '#FFFFFF', maxAnisotropy, 10, enableShadows);

  // Pink glass-paned door + sky-blue louvered shuttered windows
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.48, 0.08), whiteTrimMat);
  doorFrame.position.set(-1.1, 0.82, 0.89);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.40, 0.09), pinkTrimMat);
  door.position.set(-1.1, 0.81, 0.91);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.11), glassMat);
  doorGlass.position.set(-1.1, 1.12, 0.915);
  const matWelcome = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.03, 0.34),
    new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.85 })
  );
  matWelcome.position.set(-1.1, 0.095, 1.14);
  g.add(doorFrame, door, doorGlass, matWelcome);

  addMullionWindow(g, -2.08, 1.06, 0.90, 0.62, 0.92, '#FFFDF9', glassMat, '#4A90C2');
  addMullionWindow(g, -0.12, 1.06, 0.90, 0.62, 0.92, '#FFFDF9', glassMat, '#4A90C2');

  // Wide custom-padded signboard above entrance so 'TIỆM HOA NẮNG MAI' never clips!
  const signTex = makeTex(
    512,
    96,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 512, 96);
      grad.addColorStop(0, '#EC4899');
      grad.addColorStop(1, '#DB2777');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 96);
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 6;
      ctx.strokeRect(5, 5, 502, 86);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 36px ${VN_FONT_STACK}`;
      ctx.fillStyle = '#FFFDF9';
      ctx.fillText('TIỆM HOA NẮNG MAI', 256, 38);
      ctx.font = `600 20px ${VN_FONT_STACK}`;
      ctx.fillStyle = '#FEF08A';
      ctx.fillText('Hoa Tươi & Nhà Kính', 256, 71);
    },
    maxAnisotropy
  );
  const flSignSideMat = new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.45 });
  const flSignFrontMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42 });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.76, 0.44, 0.08),
    [flSignSideMat, flSignSideMat, flSignSideMat, flSignSideMat, flSignFrontMat, flSignSideMat]
  );
  sign.position.set(-1.1, 2.02, 1.56);
  sign.rotation.x = 0.04;
  g.add(sign);

  // Attached White-Framed Glasshouse Conservatory on the East Side (Image 3!)
  const ghX = 1.78;
  const ghBase = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.14, 2.38), whiteTrimMat);
  ghBase.position.set(ghX, 0.15, -0.35);
  g.add(ghBase);
  const ghGlass = new THREE.Mesh(new THREE.BoxGeometry(2.08, 1.92, 2.22), glassMat);
  ghGlass.position.set(ghX, 1.18, -0.35);
  g.add(ghGlass);
  // Crisp white conservatory structural mullions
  for (const gx of [-1.05, -0.35, 0.35, 1.05]) {
    for (const gz of [-1.12, 1.12]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 0.08), whiteTrimMat);
      m.position.set(ghX + gx, 1.18, -0.35 + gz);
      g.add(m);
    }
  }
  for (const gy of [1.05, 2.15]) {
    const hF = new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.08, 0.08), whiteTrimMat);
    hF.position.set(ghX, gy, 0.77);
    const hB = new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.08, 0.08), whiteTrimMat);
    hB.position.set(ghX, gy, -1.47);
    const hR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.30), whiteTrimMat);
    hR.position.set(ghX + 1.08, gy, -0.35);
    g.add(hF, hB, hR);
  }
  // Peaked glasshouse roof rafters (sawtooth/gable conservatory look!)
  for (let r = 0; r < 3; r++) {
    const rz = -1.1 + r * 0.75;
    const rafterL = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.07), whiteTrimMat);
    rafterL.position.set(ghX - 0.52, 2.48, rz);
    rafterL.rotation.z = 0.56;
    const rafterR = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.07), whiteTrimMat);
    rafterR.position.set(ghX + 0.52, 2.48, rz);
    rafterR.rotation.z = -0.56;
    g.add(rafterL, rafterR);
  }
  // Sunflowers & leafy plants glowing warmly inside the glass conservatory!
  for (const [sx, sz, sh] of [
    [1.35, -0.65, 1.38],
    [1.92, -0.45, 1.56],
    [2.32, -0.78, 1.24],
    [1.62, 0.15, 1.08],
    [2.18, 0.25, 1.32],
  ]) {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.032, sh, 6),
      getSharedFlowerMat('#2F855A', 0.8)
    );
    stem.position.set(sx, 0.22 + sh * 0.5, sz);
    const petals = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.18, 0.05, 12),
      getSharedFlowerMat('#FACC15', 0.5)
    );
    petals.rotation.x = Math.PI / 2 - 0.25;
    petals.position.set(sx, 0.24 + sh, sz + 0.04);
    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.10, 8, 6),
      getSharedFlowerMat('#5C3A21', 0.85)
    );
    center.scale.set(1, 1, 0.45);
    center.position.set(sx, 0.24 + sh, sz + 0.07);
    g.add(stem, petals, center);
  }

  // Twin front white lattice picket flowerbeds with tall pink hollyhocks & sky-blue delphinium spikes!
  for (const bx of [-2.08, -0.12]) {
    const bed = buildPicketFlowerBed(1.22, 0.68, '#F472B6', '#38BDF8', bx > 0 ? 11 : 7);
    bed.position.set(bx, 0.08, 1.48);
    g.add(bed);
    // Tall iconic hollyhock & blue lupine spires inside each flowerbed (Image 3!)
    for (let s = 0; s < 3; s++) {
      const spX = bx - 0.36 + s * 0.36;
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(0.085, 0.58 + (s % 2) * 0.14, 7),
        getSharedFlowerMat(s % 2 === 0 ? '#38BDF8' : '#EC4899', 0.52)
      );
      spire.position.set(spX, 0.42, 1.44 + (s % 2) * 0.08);
      g.add(spire);
    }
  }

  // Hanging flower basket iron pole on left front corner + birdhouse & ceramic planters on right!
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.85, 8), ironMat);
  pole.position.set(-2.62, 0.98, 1.72);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 6, 12, Math.PI), ironMat);
  hook.position.set(-2.44, 1.86, 1.72);
  const basket = new THREE.Mesh(
    new THREE.ConeGeometry(0.19, 0.16, 10),
    getSharedFlowerMat('#EC4899', 0.55)
  );
  basket.rotation.x = Math.PI;
  basket.position.set(-2.26, 1.66, 1.72);
  const baskBloom = buildLushFlowerTuft(['#38BDF8', '#60A5FA', '#FFFFFF'], 99, 1.0);
  baskBloom.position.set(-2.26, 1.72, 1.72);
  g.add(pole, hook, basket, baskBloom);

  // Cute wooden birdhouse post + pastel ceramic flower pots on East side
  const bhPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.12, 8), woodMat);
  bhPost.position.set(2.58, 0.62, 1.35);
  const bhBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.22), woodMat);
  bhBox.position.set(2.58, 1.24, 1.35);
  const bhRoof = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 4), blueShutterMat);
  bhRoof.rotation.y = Math.PI / 4;
  bhRoof.position.set(2.58, 1.44, 1.35);
  g.add(bhPost, bhBox, bhRoof);
  addPottedPlant(g, 1.38, 0.08, 1.56, 0.92);
  addPottedPlant(g, 2.02, 0.08, 1.62, 0.78);

  return g;
}

// ---------------------------------------------------------------------------
// 12. OCTAGONAL PARK GAZEBO PLAZA & REFRESHMENT STANDS (Image 4!)
// ---------------------------------------------------------------------------
export function buildParkGazeboPlaza(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const pathMat = new THREE.MeshStandardMaterial({ color: '#EAE1CC', roughness: 0.84 });
  const brickBaseMat = new THREE.MeshStandardMaterial({
    map: makeBrickTex('#A96A4D', '#D9CBB8', '#985A3F', maxAnisotropy, 3, 1),
    roughness: 0.86,
  });
  const sageMat = new THREE.MeshStandardMaterial({ color: '#4B6456', roughness: 0.62 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: '#58786C', roughness: 0.74 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#EAE7DC', roughness: 0.62 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#E0BA45', roughness: 0.34, metalness: 0.56 });
  const redCanopyMat = new THREE.MeshStandardMaterial({ color: '#B03434', roughness: 0.68 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9C623E', roughness: 0.76 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.55 });

  // Non-overlapping cream stone footpaths radiating cleanly outward (zero coplanar center overlap!)
  const nsPath = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.04, 7.2), pathMat);
  nsPath.position.set(0, 0.02, 0.4);
  nsPath.receiveShadow = enableShadows;
  const ewLeft = new THREE.Mesh(new THREE.BoxGeometry(5.175, 0.04, 1.55), pathMat);
  ewLeft.position.set(-3.4125, 0.02, 0);
  ewLeft.receiveShadow = enableShadows;
  const ewRight = new THREE.Mesh(new THREE.BoxGeometry(5.175, 0.04, 1.55), pathMat);
  ewRight.position.set(3.4125, 0.02, 0);
  ewRight.receiveShadow = enableShadows;
  g.add(nsPath, ewLeft, ewRight);

  // Raised octagonal gazebo foundation & deck
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.45, 0.24, 8), brickBaseMat);
  base.position.y = 0.12;
  base.receiveShadow = enableShadows;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.32, 2.34, 0.06, 8), trimMat);
  deck.position.y = 0.25;
  g.add(base, deck);

  // 8 sage-green timber columns & perimeter railings (wide South & North entrance gaps!)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * 2.02;
    const cz = Math.sin(a) * 2.02;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.98, 8), sageMat);
    col.position.set(cx, 1.24, cz);
    col.castShadow = enableShadows;
    g.add(col);
    // Connect adjacent pillars with railing except South entrance (i=1) & North entrance (i=5)
    if (i !== 1 && i !== 5) {
      const nextA = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
      const nx = Math.cos(nextA) * 2.02;
      const nz = Math.sin(nextA) * 2.02;
      const len = Math.hypot(nx - cx, nz - cz);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.07), sageMat);
      rail.position.set((cx + nx) * 0.5, 0.72, (cz + nz) * 0.5);
      rail.rotation.y = -Math.atan2(nz - cz, nx - cx);
      const balBot = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), sageMat);
      balBot.position.set((cx + nx) * 0.5, 0.36, (cz + nz) * 0.5);
      balBot.rotation.y = rail.rotation.y;
      g.add(rail, balBot);
    }
  }

  // Octagonal eave fascia & cozy sage-teal shingled roof + gold spire finial
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(2.64, 2.68, 0.14, 8), trimMat);
  eave.position.y = 2.26;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.86, 1.26, 8), slateRoofMat);
  roof.position.y = 2.95;
  roof.castShadow = enableShadows;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), goldMat);
  finial.position.y = 3.62;
  g.add(eave, roof, finial);

  // Two cozy interior benches facing each other inside the shaded gazebo
  for (const bz of [-0.95, 0.95]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.36), woodMat);
    bench.position.set(0, 0.54, bz);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.3), ironMat);
    legL.position.set(-0.48, 0.40, bz);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.3), ironMat);
    legR.position.set(0.48, 0.40, bz);
    g.add(bench, legL, legR);
  }

  // Twin red-canopy park refreshment stands flanking South-West & South-East (Image 4!)
  for (const sx of [-4.9, 4.9]) {
    const kiosk = new THREE.Group();
    kiosk.position.set(sx, 0, 1.95);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.045, 1.45), pathMat);
    pad.position.y = 0.022;
    kiosk.add(pad);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.64, 0.56), woodMat);
    counter.position.y = 0.34;
    counter.castShadow = enableShadows;
    kiosk.add(counter);
    for (const px of [-0.68, 0.68]) {
      for (const pz of [-0.52, 0.52]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.56, 6), ironMat);
        leg.position.set(px, 0.78, pz);
        kiosk.add(leg);
      }
    }
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.48, 4), redCanopyMat);
    canopy.rotation.y = Math.PI / 4;
    canopy.position.y = 1.78;
    canopy.castShadow = enableShadows;
    kiosk.add(canopy);
    g.add(kiosk);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 13. TOMODACHI LIFE STREETSCAPE: Flowering Hedges, Picket Beds & Café Sets!
// ---------------------------------------------------------------------------
const _hedgeTexCache = new Map<string, THREE.CanvasTexture>();
function getFloweringHedgeTex(flowerColor: string): THREE.CanvasTexture {
  const key = flowerColor.toUpperCase();
  const cached = _hedgeTexCache.get(key);
  if (cached) return cached;
  const size = Math.max(64, Math.round(128 * _districtTexScale));
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const sc = size / 128;
  ctx.scale(sc, sc);
  // Rich warm-to-cool layered boxwood base
  const bg = ctx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, '#4AB848');
  bg.addColorStop(0.55, '#35943C');
  bg.addColorStop(1, '#256B2D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);
  // Painterly overlapping leaf clusters (Tomodachi Life style — zero harsh squares!)
  const leafTones = ['#2B7A33', '#3DA143', '#52C44E', '#67D45D', '#2F8A38'];
  for (let i = 0; i < 64; i++) {
    const lx = (i * 37 + (i % 5) * 11) % 128;
    const ly = (i * 53 + (i % 3) * 13) % 128;
    const r = 6 + (i % 4) * 2.5;
    ctx.fillStyle = leafTones[i % leafTones.length];
    ctx.beginPath();
    ctx.ellipse(lx, ly, r * 1.15, r * 0.85, (i * 0.7) % Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Delicate 5-petal tiny blossoms dotted evenly over upper 2/3
  if (flowerColor !== 'none') {
    for (let b = 0; b < 9; b++) {
      const fx = 14 + ((b * 43) % 100);
      const fy = 16 + ((b * 29) % 72);
      ctx.fillStyle = flowerColor;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + b;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 3.2, fy + Math.sin(a) * 3.2, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  _hedgeTexCache.set(key, tex);
  return tex;
}

const _hedgeMatCache = new Map<string, THREE.MeshStandardMaterial>();
export function buildFloweringHedge(
  length = 2.0,
  flowerColor = '#FFFFFF',
  seed = 1
): THREE.Group {
  const g = new THREE.Group();
  const w = Math.max(0.6, length);

  // Crisp cream-stone garden curb (zero blurry noise texture!)
  const curbMat = getSharedFlowerMat('#EAE1D2', 0.84);
  const soilMat = getSharedFlowerMat('#6E4C32', 0.94);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.10, 0.44), curbMat);
  curb.position.y = 0.05;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.04, 0.32), soilMat);
  soil.position.y = 0.10;
  g.add(curb, soil);

  // Sculpted airy multi-puff matte shrubs (crisp Tomodachi Life look!)
  const leafMats = [
    getSharedFlowerMat('#338E40', 0.88),
    getSharedFlowerMat('#42A84A', 0.88),
    getSharedFlowerMat('#56C054', 0.88),
  ];
  const count = Math.max(2, Math.round(w / 0.46));
  const spacing = (w - 0.34) / Math.max(1, count - 1);
  const puffGeo = new THREE.IcosahedronGeometry(0.21, 1);
  const flowerGeo = new THREE.DodecahedronGeometry(0.038, 0);
  const fMat = flowerColor === 'none' ? null : getSharedFlowerMat(flowerColor, 0.56);
  const centerMat = getSharedFlowerMat('#FDE047', 0.52);

  for (let i = 0; i < count; i++) {
    const px = count === 1 ? 0 : -(w - 0.34) * 0.5 + i * spacing;
    const hBoost = 0.035 * Math.sin(seed * 1.9 + i * 2.1);
    const bush = new THREE.Mesh(puffGeo, leafMats[(i + seed) % leafMats.length]);
    bush.position.set(px, 0.24 + hBoost, ((i % 2) - 0.5) * 0.04);
    bush.scale.set(1.18, 0.82 + ((i + seed) % 2) * 0.12, 0.94);
    bush.rotation.y = (i * 1.3 + seed) % Math.PI;
    g.add(bush);
    const topPuff = new THREE.Mesh(puffGeo, leafMats[(i + seed + 1) % leafMats.length]);
    topPuff.position.set(px + (i % 2 === 0 ? -0.05 : 0.05), 0.35 + hBoost, 0.02);
    topPuff.scale.set(0.66, 0.54, 0.64);
    g.add(topPuff);

    if (fMat) {
      for (const [fx, fy, fz] of [
        [-0.08, 0.31 + hBoost, 0.17],
        [0.10, 0.35 + hBoost, 0.15],
        [0.0, 0.44 + hBoost, 0.03],
      ] as Array<[number, number, number]>) {
        const fl = new THREE.Mesh(flowerGeo, fMat);
        fl.position.set(px + fx, fy, fz);
        const dt = new THREE.Mesh(flowerGeo, centerMat);
        dt.scale.setScalar(0.5);
        dt.position.set(px + fx, fy + 0.022, fz + 0.012);
        g.add(fl, dt);
      }
    }
  }
  return g;
}

export function buildPicketFlowerBed(
  width: number,
  depth: number,
  colorA: string,
  colorB: string,
  seed = 1
): THREE.Group {
  const g = new THREE.Group();
  const picketMat = getSharedFlowerMat('#FFFDF8', 0.62);
  const soilMat = getSharedFlowerMat('#4A3423', 0.94);

  const soil = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.06, depth - 0.08), soilMat);
  soil.position.y = 0.03;
  g.add(soil);

  // Cute white picket fence border wrapping all 4 edges
  const addEdge = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const seg = new THREE.Group();
    seg.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    seg.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.024), picketMat);
    rail.position.y = 0.14;
    seg.add(rail);
    const posts = Math.max(2, Math.round(len / 0.18));
    for (let i = 0; i <= posts; i++) {
      const px = -len * 0.5 + (i / posts) * len;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.28, 0.026), picketMat);
      slat.position.set(px, 0.14, 0);
      seg.add(slat);
    }
    g.add(seg);
  };
  const hw = width * 0.5;
  const hd = depth * 0.5;
  addEdge(-hw, -hd, hw, -hd);
  addEdge(-hw, hd, hw, hd);
  addEdge(-hw, -hd, -hw, hd);
  addEdge(hw, -hd, hw, hd);

  const cols = Math.max(2, Math.floor((width - 0.22) / 0.36));
  const rows = Math.max(1, Math.floor((depth - 0.18) / 0.34));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = -hw + 0.24 + (cols === 1 ? (width - 0.48) * 0.5 : (c / (cols - 1)) * (width - 0.48));
      const tz = -hd + 0.22 + (rows === 1 ? (depth - 0.44) * 0.5 : (r / (rows - 1)) * (depth - 0.44));
      const tuft = buildLushFlowerTuft([colorA, colorB, '#FFFFFF'], seed + r * 7 + c * 3, 0.85);
      tuft.position.set(tx, 0.05, tz);
      g.add(tuft);
    }
  }
  return g;
}

// Airy slatted wood café table + 2 chairs (Images 5 & 6 — zero oversized clipping parasols!)
export function buildTomodachiCafeSet(enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  const woodMat = getSharedFlowerMat('#D9AE7E', 0.72);
  const ironMat = getSharedFlowerMat('#3F464F', 0.46);

  const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16), woodMat);
  tblTop.position.y = 0.42;
  tblTop.castShadow = enableShadows;
  const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.42, 8), ironMat);
  tblLeg.position.y = 0.21;
  const tblBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.03, 12), ironMat);
  tblBase.position.y = 0.015;
  g.add(tblTop, tblLeg, tblBase);

  for (const sx of [-1, 1]) {
    const ch = new THREE.Group();
    ch.position.set(sx * 0.50, 0, 0);
    ch.rotation.y = sx === -1 ? Math.PI / 2 : -Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.26), woodMat);
    seat.position.y = 0.24;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.03), woodMat);
    back.position.set(0, 0.38, -0.12);
    ch.add(seat, back);
    for (const lx of [-0.11, 0.11]) {
      for (const lz of [-0.10, 0.10]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 6), ironMat);
        leg.position.set(lx, 0.12, lz);
        ch.add(leg);
      }
    }
    g.add(ch);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 14. BASKETBALL COURT (Emerald/Terracotta + Chain-Link Fence + Hoops + Vending!)
// ---------------------------------------------------------------------------
export function buildBasketballCourt(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const courtW = 7.0;
  const courtD = 4.5;
  const apronW = 8.4;
  const apronD = 5.8;

  // Red-brick perimeter apron (sits slightly above grass, clean base)
  const brickMat = new THREE.MeshStandardMaterial({
    map: makeBrickTex('#B94A2B', '#E5C3B0', '#A13C22', maxAnisotropy, 7, 5),
    roughness: 0.86,
  });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(apronW, 0.05, apronD), brickMat);
  apron.position.y = 0.025;
  apron.receiveShadow = enableShadows;
  g.add(apron);

  // Crisp painted emerald-teal & terracotta basketball court canvas texture
  const courtTex = makeTex(512, 320, (ctx) => {
    ctx.fillStyle = '#0DA67F';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 300);
    ctx.beginPath();
    ctx.moveTo(256, 10);
    ctx.lineTo(256, 310);
    ctx.stroke();
    ctx.fillStyle = '#D9532F';
    ctx.beginPath();
    ctx.arc(256, 160, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 112);
    ctx.lineTo(256, 208);
    ctx.stroke();
    for (const side of [0, 1]) {
      const cx = side === 0 ? 10 : 502;
      const startA = side === 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      const endA = side === 0 ? Math.PI * 0.5 : Math.PI * 1.5;
      ctx.fillStyle = '#D9532F';
      ctx.beginPath();
      ctx.arc(cx, 160, 74, startA, endA);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, 160, 44, startA, endA);
      ctx.stroke();
    }
  }, maxAnisotropy);
  const courtFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(courtW, courtD),
    new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.72 })
  );
  courtFloor.rotation.x = -Math.PI / 2;
  courtFloor.position.y = 0.056;
  courtFloor.receiveShadow = enableShadows;
  g.add(courtFloor);

  // Airy lighter silver-slate diamond chain-link fence (wider holes + softer color!)
  const chainTex = makeTex(64, 64, (ctx) => {
    ctx.clearRect(0, 0, 64, 64);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.78)';
    ctx.lineWidth = 2.6;
    for (let i = -64; i <= 128; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 64, 64);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 64, 0);
      ctx.lineTo(i, 64);
      ctx.stroke();
    }
  }, 1);
  chainTex.wrapS = THREE.RepeatWrapping;
  chainTex.wrapT = THREE.RepeatWrapping;
  const fenceMat = new THREE.MeshStandardMaterial({
    map: chainTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.48,
    metalness: 0.2,
  });
  const postMat = new THREE.MeshStandardMaterial({ color: '#64748B', metalness: 0.42, roughness: 0.46 });
  const fh = 1.66;
  const addFenceSeg = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const panelTex = chainTex.clone();
    panelTex.needsUpdate = true;
    panelTex.repeat.set(Math.max(1, Math.round(len * 1.45)), 2.1);
    const pm = fenceMat.clone();
    pm.map = panelTex;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, fh), pm);
    panel.position.set((x0 + x1) * 0.5, 0.05 + fh * 0.5, (z0 + z1) * 0.5);
    panel.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    g.add(panel);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), postMat);
    railTop.position.set(panel.position.x, 0.05 + fh, panel.position.z);
    railTop.rotation.y = panel.rotation.y;
    g.add(railTop);
    const posts = Math.max(2, Math.round(len / 2.1) + 1);
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, fh + 0.08, 6), postMat);
      p.position.set(x0 + (x1 - x0) * t, 0.05 + fh * 0.5, z0 + (z1 - z0) * t);
      g.add(p);
    }
  };
  const hx = apronW * 0.5;
  const hz = apronD * 0.5;
  addFenceSeg(-hx, -hz, hx, -hz); // Back North fence
  addFenceSeg(-hx, -hz, -hx, hz); // West fence
  addFenceSeg(hx, -hz, hx, hz);   // East fence
  addFenceSeg(-hx, hz, -1.15, hz); // South fence left of entrance
  addFenceSeg(1.15, hz, hx, hz);   // South fence right of entrance

  // Twin Basketball Hoops (left & right ends)
  const poleMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.65, roughness: 0.34 });
  const boardMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.22 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.38 });
  const netMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', wireframe: true });
  for (const side of [-1, 1] as const) {
    const px = side * (courtW * 0.5 + 0.25);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.2, 8), poleMat);
    pole.position.set(px, 1.15, 0);
    pole.castShadow = enableShadows;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.08), poleMat);
    arm.position.set(px - side * 0.26, 2.15, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.66, 0.94), boardMat);
    board.position.set(px - side * 0.52, 2.02, 0);
    const sq = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.24),
      new THREE.MeshBasicMaterial({ color: '#DC2626', wireframe: true })
    );
    sq.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    sq.position.set(px - side * 0.56, 1.98, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 6, 12), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(px - side * 0.68, 1.84, 0);
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.09, 0.24, 8, 1, true), netMat);
    net.position.set(px - side * 0.68, 1.72, 0);
    g.add(pole, arm, board, sq, rim, net);
  }

  // Green sideline benches + 2 cute corner vending machines (Image 2!)
  const benchMat = new THREE.MeshStandardMaterial({ color: '#1F6A3B', roughness: 0.68 });
  for (const bx of [-1.8, -0.4]) {
    const bTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.28), benchMat);
    bTop.position.set(bx, 0.28, -hz + 0.34);
    const bBack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.05), benchMat);
    bBack.position.set(bx, 0.42, -hz + 0.21);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.24), postMat);
    legL.position.set(bx - 0.42, 0.14, -hz + 0.34);
    const legR = legL.clone();
    legR.position.x = bx + 0.42;
    g.add(bTop, bBack, legL, legR);
  }
  for (const [vx, col] of [[1.75, '#F59E0B'], [2.45, '#334155']] as Array<[number, string]>) {
    const vm = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.08, 0.40), new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 }));
    vm.position.set(vx, 0.59, -hz + 0.34);
    const disp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.03), new THREE.MeshStandardMaterial({ color: '#E0F2FE', emissive: '#BAE6FD', emissiveIntensity: 0.3 }));
    disp.position.set(vx, 0.74, -hz + 0.54);
    g.add(vm, disp);
  }
  // Cute resting orange basketball on the court
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.55 })
  );
  ball.position.set(0.35, 0.165, 0.45);
  g.add(ball);

  return g;
}

// ---------------------------------------------------------------------------
// 15. UPGRADED 7-ELEVEN CONVENIENCE STORE (See-through 3D interior, sleek canopy & Lot A1 fit!)
// ---------------------------------------------------------------------------
export function buildSevenElevenStore(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const tileWall = new THREE.MeshStandardMaterial({
    map: makeBrickTex('#FAF8F2', '#EAE5DA', '#F1ECE2', maxAnisotropy, 5, 3),
    roughness: 0.58,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.42 });
  const darkFrameMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.35 });
  const innerFloorMat = new THREE.MeshStandardMaterial({ color: '#FEF3C7', roughness: 0.65 });
  const apronMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.84 });

  // Clean front sidewalk apron sized cleanly for Lot A1 (4.95 x 3.85m!)
  const apron = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.06, 3.85), apronMat);
  apron.position.y = 0.03;
  apron.receiveShadow = enableShadows;
  g.add(apron);

  // Warm recessed parking lines on front concrete apron
  const lineMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });
  for (const lx of [-2.22, -0.78]) {
    const ln = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 1.05), lineMat);
    ln.position.set(lx, 0.065, 1.25);
    g.add(ln);
  }

  // Hollow architectural shell so players see real 3D interior depth through crisp glass windows!
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.42, 2.02, 0.22), tileWall);
  backWall.position.set(0, 1.07, -1.52);
  backWall.castShadow = enableShadows;
  const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.02, 2.06), tileWall);
  sideWallL.position.set(-2.10, 1.07, -0.56);
  sideWallL.castShadow = enableShadows;
  const sideWallR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.02, 2.06), tileWall);
  sideWallR.position.set(2.10, 1.07, -0.56);
  sideWallR.castShadow = enableShadows;
  const floorIn = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.06, 1.98), innerFloorMat);
  floorIn.position.set(0, 0.08, -0.56);
  const ceilIn = new THREE.Mesh(
    new THREE.BoxGeometry(4.24, 0.14, 2.02),
    new THREE.MeshBasicMaterial({ color: '#FFFDF5' })
  );
  ceilIn.position.set(0, 2.02, -0.56);
  g.add(backWall, sideWallL, sideWallR, floorIn, ceilIn);

  // Real 3D stocked convenience-store interior (back wall shelves, island gondolas & cashier counter!)
  const shelfMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.5 });
  const itemCols = ['#F97316', '#22C55E', '#EF4444', '#FDE047', '#38BDF8', '#EC4899'];
  // Back cooler shelves
  const coolerBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 1.32, 0.26),
    new THREE.MeshStandardMaterial({ color: '#E0F2FE', emissive: '#BAE6FD', emissiveIntensity: 0.25 })
  );
  coolerBack.position.set(0.58, 0.78, -1.26);
  g.add(coolerBack);
  for (let r = 0; r < 3; r++) {
    const sy = 0.42 + r * 0.34;
    for (let c = 0; c < 6; c++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.18, 0.18),
        new THREE.MeshStandardMaterial({ color: itemCols[(r * 2 + c) % itemCols.length], roughness: 0.4 })
      );
      box.position.set(-0.42 + c * 0.38, sy, -1.16);
      g.add(box);
    }
  }
  // Low green-trimmed cashier counter on the left inside
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.62, 0.44), whiteMat);
  counter.position.set(-1.26, 0.42, -0.82);
  const counterBand = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 0.12, 0.46),
    new THREE.MeshStandardMaterial({ color: '#16A34A', roughness: 0.4 })
  );
  counterBand.position.set(-1.26, 0.56, -0.82);
  g.add(counter, counterBand);
  // Center snack gondola
  const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.56, 0.34), shelfMat);
  gondola.position.set(0.86, 0.39, -0.35);
  g.add(gondola);
  for (let c = 0; c < 5; c++) {
    const sn = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.24),
      new THREE.MeshStandardMaterial({ color: itemCols[(c + 1) % itemCols.length], roughness: 0.42 })
    );
    sn.position.set(0.38 + c * 0.24, 0.76, -0.35);
    g.add(sn);
  }

  // Crisp low ceramic wainscot knee-walls beneath transparent storefront windows
  for (const wx of [-1.36, 1.36]) {
    const knee = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.36, 0.14), tileWall);
    knee.position.set(wx, 0.24, 0.40);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 0.20), whiteMat);
    sill.position.set(wx, 0.44, 0.40);
    g.add(knee, sill);
  }

  // Clean transparent framed glass storefront + sliding auto doors (zero blurry flat rectangles!)
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#E0F2FE',
    transparent: true,
    opacity: 0.24,
    roughness: 0.1,
    metalness: 0.18,
    depthWrite: false,
  });
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(3.98, 1.48, 0.03), glassMat);
  frontGlass.position.set(0, 1.20, 0.40);
  g.add(frontGlass);
  // Crisp vertical slim mullions & door handle bars
  for (const mx of [-2.00, -0.68, 0.0, 0.68, 2.00]) {
    const mul = new THREE.Mesh(
      new THREE.BoxGeometry(mx === 0 ? 0.045 : 0.075, 1.88, 0.09),
      darkFrameMat
    );
    mul.position.set(mx, 1.00, 0.42);
    g.add(mul);
  }
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.10, 0.12), darkFrameMat);
  doorHeader.position.set(0, 1.92, 0.42);
  g.add(doorHeader);
  for (const hx of [-0.14, 0.14]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), whiteMat);
    bar.position.set(hx, 0.88, 0.46);
    g.add(bar);
  }

  // Sleek protruding modern 7-ELEVEN fascia canopy with recessed warm soffit lights!
  const fasciaTex = makeTex(512, 96, (ctx) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = '#F97316';
    ctx.fillRect(0, 12, 512, 20);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(0, 38, 512, 26);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(0, 70, 512, 14);
    ctx.strokeStyle = 'rgba(203,213,225,0.65)';
    ctx.lineWidth = 3;
    for (let x = 64; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 96);
      ctx.stroke();
    }
  }, maxAnisotropy);
  const logoTex = makeTex(160, 160, (ctx) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 160, 160);
    ctx.fillStyle = '#15803D';
    ctx.fillRect(10, 10, 140, 140);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(22, 18); ctx.lineTo(138, 18); ctx.lineTo(122, 142); ctx.lineTo(38, 142); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(42, 30, 72, 24);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(88, 30); ctx.lineTo(114, 30); ctx.lineTo(90, 130); ctx.lineTo(66, 130); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#15803D';
    ctx.font = `900 22px ${VN_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ELEVEN', 80, 88);
  }, maxAnisotropy);

  const fMat = new THREE.MeshStandardMaterial({ map: fasciaTex, roughness: 0.36 });
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(4.78, 0.56, 2.74),
    [fMat, fMat, whiteMat, whiteMat, fMat, whiteMat]
  );
  fascia.position.set(0, 2.34, -0.32);
  fascia.castShadow = enableShadows;
  g.add(fascia);
  // Subtle roof parapet rim
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.14, 2.48), new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.65 }));
  roofCap.position.set(0, 2.66, -0.32);
  g.add(roofCap);
  // Crisp raised 7-Eleven emblem box centered on front fascia
  const logoSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.68, 0.10),
    [whiteMat, whiteMat, whiteMat, whiteMat, new THREE.MeshBasicMaterial({ map: logoTex }), whiteMat]
  );
  logoSign.position.set(0, 2.34, 1.07);
  g.add(logoSign);
  // Warm soffit downlights tucked beneath overhang
  const downLightMat = new THREE.MeshBasicMaterial({ color: '#FEF9C3' });
  for (const lx of [-1.45, 0, 1.45]) {
    const dl = new THREE.Mesh(new THREE.CircleGeometry(0.08, 8), downLightMat);
    dl.rotation.x = Math.PI / 2;
    dl.position.set(lx, 2.055, 0.78);
    g.add(dl);
  }

  // Cute sleek parked kei mini-car, gachapon, green bicycle, trash bin & standing sign
  const car = new THREE.Group();
  const carMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.32, metalness: 0.14 });
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.30, 0.64), carMat);
  cBase.position.y = 0.27;
  const cCab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.30, 0.58), carMat);
  cCab.position.set(-0.06, 0.54, 0);
  const cGlass = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.20, 0.60), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.18 }));
  cGlass.position.set(-0.06, 0.53, 0);
  car.add(cBase, cCab, cGlass);
  const wMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 });
  for (const [wx, wz] of [[-0.36, 0.31], [0.36, 0.31], [-0.36, -0.31], [0.36, -0.31]]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.08, 10), wMat);
    wh.rotation.x = Math.PI / 2;
    wh.position.set(wx, 0.125, wz);
    car.add(wh);
  }
  car.position.set(-1.50, 0.06, 1.24);
  car.rotation.y = 0.08;
  g.add(car);

  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.64, 0.08),
    [darkFrameMat, darkFrameMat, darkFrameMat, darkFrameMat, new THREE.MeshBasicMaterial({ map: logoTex }), darkFrameMat]
  );
  stand.position.set(1.42, 0.38, 1.42);
  const trash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.13, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.55, roughness: 0.36 })
  );
  trash.position.set(0.86, 0.27, 0.84);
  const gacha = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.44, 0.26), darkFrameMat);
  gacha.position.set(1.92, 0.28, 0.84);
  const gTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.30, 0.24),
    new THREE.MeshStandardMaterial({ color: '#FDE68A', transparent: true, opacity: 0.72, roughness: 0.18 })
  );
  gTop.position.set(1.92, 0.64, 0.84);
  const bike = buildTownBicycle('#16A34A');
  bike.position.set(2.14, 0.06, 1.38);
  bike.rotation.y = -0.3;
  g.add(stand, trash, gacha, gTop, bike);

  return g;
}

// ---------------------------------------------------------------------------
// 15B. NEIGHBORHOOD HEALTH CLINIC (Trạm Y Tế — Mint/Ivory + Cross + Mini Ambulance!)
// ---------------------------------------------------------------------------
export function buildHealthClinicBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#FAFCFC', roughness: 0.52 });
  const mintMat = new THREE.MeshStandardMaterial({ color: '#54C0B4', roughness: 0.44 });
  const softMintMat = new THREE.MeshStandardMaterial({ color: '#BCEBE4', roughness: 0.56 });
  const darkMint = new THREE.MeshStandardMaterial({ color: '#267871', roughness: 0.42 });
  const whiteTrim = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.36 });
  const redCrossMat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.32 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.34, metalness: 0.62 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#D7F3FA',
    emissive: '#93D5E8',
    emissiveIntensity: 0.14,
    roughness: 0.16,
    metalness: 0.22,
  });
  const apronMat = new THREE.MeshStandardMaterial({ color: '#E3ECEA', roughness: 0.8 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#CBD5D3', roughness: 0.72 });
  const potMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.62 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#3F9A58', roughness: 0.76 });

  // Neat paved stone pad with raised perimeter border & entrance ramp step
  const apron = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.06, 3.55), apronMat);
  apron.position.y = 0.03;
  apron.receiveShadow = enableShadows;
  const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(5.24, 0.075, 0.12), curbMat);
  frontCurb.position.set(0, 0.038, 1.76);
  const entryStep = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.44), whiteTrim);
  entryStep.position.set(-0.42, 0.08, 0.82);
  g.add(apron, frontCurb, entryStep);

  // Two-tier architectural clinic massing: crisp main wing + recessed base plinth + cornice trim
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.92, 2.34, 2.12), wallMat);
  body.position.set(-0.42, 1.24, -0.46);
  body.castShadow = enableShadows;
  body.receiveShadow = enableShadows;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.28, 2.22), softMintMat);
  plinth.position.set(-0.42, 0.2, -0.46);
  const beltCourse = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.065, 2.2), mintMat);
  beltCourse.position.set(-0.42, 1.56, -0.46);
  const corniceLow = new THREE.Mesh(new THREE.BoxGeometry(4.08, 0.16, 2.28), mintMat);
  corniceLow.position.set(-0.42, 2.46, -0.46);
  const corniceTop = new THREE.Mesh(new THREE.BoxGeometry(4.14, 0.09, 2.34), whiteTrim);
  corniceTop.position.set(-0.42, 2.58, -0.46);
  const roofWell = new THREE.Mesh(new THREE.BoxGeometry(3.72, 0.06, 1.9), new THREE.MeshStandardMaterial({ color: '#E6F7F5', roughness: 0.72 }));
  roofWell.position.set(-0.42, 2.63, -0.46);
  g.add(body, plinth, beltCourse, corniceLow, corniceTop, roofWell);

  // Rooftop skylight + neat AC condenser box for realistic civic charm
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.68), glassMat);
  skylight.position.set(-0.42, 2.71, -0.62);
  const skylightFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.76), whiteTrim);
  skylightFrame.position.set(-0.42, 2.66, -0.62);
  const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.36), new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.45 }));
  acBox.position.set(0.92, 2.8, -0.78);
  const acFan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12), darkMint);
  acFan.rotation.x = Math.PI / 2;
  acFan.position.set(0.92, 2.8, -0.595);
  g.add(skylight, skylightFrame, acBox, acFan);

  // Illuminated Circular Red-Cross Emblem Rooftop Lightbox (with clean metallic rim & raised cross!)
  const signPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.14), darkMint);
  signPedestal.position.set(-0.42, 2.68, 0.46);
  const crossRim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 24), mintMat);
  crossRim.rotation.x = Math.PI / 2;
  crossRim.position.set(-0.42, 2.98, 0.46);
  const crossDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.155, 24), whiteTrim);
  crossDisc.rotation.x = Math.PI / 2;
  crossDisc.position.set(-0.42, 2.98, 0.46);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.145, 0.18), redCrossMat);
  crossH.position.set(-0.42, 2.98, 0.46);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.44, 0.18), redCrossMat);
  crossV.position.set(-0.42, 2.98, 0.46);
  g.add(signPedestal, crossRim, crossDisc, crossH, crossV);

  // Clean wide custom-padded Vietnamese signboard
  const signTex = makeTex(
    448,
    92,
    (ctx) => {
      ctx.fillStyle = '#267871';
      ctx.fillRect(0, 0, 448, 92);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.strokeRect(5, 5, 438, 82);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 38px ${VN_FONT_STACK}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('TRẠM Y TẾ', 224, 36);
      ctx.font = `600 19px ${VN_FONT_STACK}`;
      ctx.fillStyle = '#CCFBF1';
      ctx.fillText('Chăm Sóc Sức Khỏe Cộng Đồng', 224, 68);
    },
    maxAnisotropy
  );
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.44, 0.08),
    [darkMint, darkMint, darkMint, darkMint, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.36 }), darkMint]
  );
  sign.position.set(-0.42, 2.02, 0.64);
  g.add(sign);

  // Sleek frosted-glass & mint entrance awning supported by twin columns + tie rods
  const canopyFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.085, 0.78), mintMat);
  canopyFrame.position.set(-0.42, 1.56, 0.94);
  canopyFrame.castShadow = enableShadows;
  const canopyGlass = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.03, 0.60), glassMat);
  canopyGlass.position.set(-0.42, 1.60, 0.94);
  g.add(canopyFrame, canopyGlass);
  for (const px of [-1.08, 0.24]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.48, 8), whiteTrim);
    post.position.set(px, 0.80, 1.24);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.06, 8), darkMint);
    base.position.set(px, 0.09, 1.24);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 6), steelMat);
    rod.position.set(px, 1.76, 0.96);
    rod.rotation.x = 0.88;
    g.add(post, base, rod);
  }

  // Recessed 3D framed double sliding glass doors with stainless push bars + small red cross decals
  const doorOuterFrame = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.44, 0.08), whiteTrim);
  doorOuterFrame.position.set(-0.42, 0.80, 0.60);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.00, 1.32, 0.05), glassMat);
  doorGlass.position.set(-0.42, 0.78, 0.61);
  const doorDivider = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.32, 0.075), whiteTrim);
  doorDivider.position.set(-0.42, 0.78, 0.625);
  const pushBarL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 0.04), steelMat);
  pushBarL.position.set(-0.66, 0.76, 0.648);
  const pushBarR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 0.04), steelMat);
  pushBarR.position.set(-0.18, 0.76, 0.648);
  const dCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.015), redCrossMat);
  dCrossH.position.set(-0.66, 1.06, 0.642);
  const dCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.015), redCrossMat);
  dCrossV.position.set(-0.66, 1.06, 0.642);
  g.add(doorOuterFrame, doorGlass, doorDivider, pushBarL, pushBarR, dCrossH, dCrossV);

  // Recessed 3D framed windows left & right with mullions, soft curtains & mini flower boxes!
  const curtainMat = new THREE.MeshStandardMaterial({ color: '#E0F7F4', roughness: 0.82 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#5A412F', roughness: 0.92 });
  const bloomA = new THREE.MeshStandardMaterial({ color: '#FB7185', roughness: 0.6 });
  const bloomB = new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.6 });
  for (const wx of [-1.68, 0.84]) {
    const wFrame = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.96, 0.09), whiteTrim);
    wFrame.position.set(wx, 1.04, 0.595);
    const wGlass = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.05), glassMat);
    wGlass.position.set(wx, 1.04, 0.61);
    const curL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.055), curtainMat);
    curL.position.set(wx - 0.34, 1.04, 0.618);
    const curR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.055), curtainMat);
    curR.position.set(wx + 0.34, 1.04, 0.618);
    const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.84, 0.075), whiteTrim);
    mulV.position.set(wx, 1.04, 0.625);
    const mulH = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.036, 0.075), whiteTrim);
    mulH.position.set(wx, 1.04, 0.625);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.16), whiteTrim);
    sill.position.set(wx, 0.54, 0.635);
    const fBox = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.18), darkMint);
    fBox.position.set(wx, 0.48, 0.68);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.03, 0.13), soilMat);
    soil.position.set(wx, 0.545, 0.68);
    g.add(wFrame, wGlass, curL, curR, mulV, mulH, sill, fBox, soil);
    for (let f = -1; f <= 1; f++) {
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.065, 0), shrubMat);
      tuft.position.set(wx + f * 0.24, 0.585, 0.68);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), f === 0 ? bloomB : bloomA);
      fl.position.set(wx + f * 0.24, 0.635, 0.695);
      g.add(tuft, fl);
    }
  }

  // Twin sculpted potted olive shrubs flanking entrance
  for (const px of [-1.18, 0.34]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.24, 12), potMat);
    pot.position.set(px, 0.18, 1.38);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), shrubMat);
    bush.position.set(px, 0.42, 1.38);
    g.add(pot, bush);
  }

  // Detailed cute pastel-white miniature Ambulance parked on the East bay!
  const amb = new THREE.Group();
  const whitePaint = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.28, metalness: 0.08 });
  const aBody = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.62, 0.66), whitePaint);
  aBody.position.set(0.08, 0.46, 0);
  aBody.castShadow = enableShadows;
  const aCab = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.62), whitePaint);
  aCab.position.set(-0.62, 0.37, 0);
  aCab.castShadow = enableShadows;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 0.54), glassMat);
  windshield.position.set(-0.74, 0.46, 0);
  windshield.rotation.z = 0.26;
  const aStripe = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.085, 0.68), redCrossMat);
  aStripe.position.set(-0.1, 0.37, 0);
  const sirenBarL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.18), new THREE.MeshBasicMaterial({ color: '#EF4444' }));
  sirenBarL.position.set(-0.32, 0.805, 0.11);
  const sirenBarR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.18), new THREE.MeshBasicMaterial({ color: '#3B82F6' }));
  sirenBarR.position.set(-0.32, 0.805, -0.11);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.64), steelMat);
  bumper.position.set(-0.86, 0.20, 0);
  const headlightMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
  for (const hz of [-0.21, 0.21]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8), headlightMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(-0.85, 0.30, hz);
    amb.add(hl);
  }
  const wMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 });
  for (const [wx, wz] of [[-0.56, 0.33], [0.34, 0.33], [-0.56, -0.33], [0.34, -0.33]]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.09, 12), wMat);
    wh.rotation.x = Math.PI / 2;
    wh.position.set(wx, 0.135, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.098, 10), steelMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.135, wz);
    amb.add(wh, hub);
  }
  for (const sz of [0.336, -0.336]) {
    const aCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.02), redCrossMat);
    aCrossH.position.set(0.12, 0.56, sz);
    const aCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.02), redCrossMat);
    aCrossV.position.set(0.12, 0.56, sz);
    amb.add(aCrossH, aCrossV);
  }
  amb.add(aBody, aCab, windshield, aStripe, sirenBarL, sirenBarR, bumper);
  amb.position.set(2.0, 0.06, 0.28);
  amb.rotation.y = Math.PI / 2;
  g.add(amb);

  return g;
}

// ---------------------------------------------------------------------------
// 16. CUTE TOWN BICYCLE (Lightweight Tomodachi Life street prop)
// ---------------------------------------------------------------------------
export function buildTownBicycle(frameColor = '#DC2626'): THREE.Group {
  const g = new THREE.Group();
  const fMat = new THREE.MeshStandardMaterial({ color: frameColor, metalness: 0.35, roughness: 0.42 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.85 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.78 });
  for (const wx of [-0.26, 0.26]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 12), tireMat);
    tire.position.set(wx, 0.17, 0);
    g.add(tire);
  }
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.032, 0.032), fMat);
  barTop.position.set(0, 0.34, 0);
  const stemF = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.40, 6), fMat);
  stemF.position.set(0.22, 0.34, 0);
  stemF.rotation.z = 0.2;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 6), tireMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0.18, 0.53, 0);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.08), seatMat);
  saddle.position.set(-0.14, 0.42, 0);
  g.add(barTop, stemF, handle, saddle);
  return g;
}

// ---------------------------------------------------------------------------
// 17. SAKURA BUS / TRAM STOP SHELTER + SEPARATE TICKET SIGN (1 xu silent purchase!)
// ---------------------------------------------------------------------------
export function buildSakuraBusStop(
  maxAnisotropy: number,
  enableShadows: boolean
): { group: THREE.Group; ticketSign: THREE.Group; ticketGlow: THREE.Mesh } {
  const g = new THREE.Group();
  const pinkMat = new THREE.MeshStandardMaterial({ color: '#F48FB1', roughness: 0.48 });
  const softPinkMat = new THREE.MeshStandardMaterial({ color: '#FCE7F3', roughness: 0.54 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#FFFDF5', roughness: 0.58 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#E2DDD3', roughness: 0.84 });
  const slateMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.42, roughness: 0.46 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: '#7C4D30', roughness: 0.72 });
  const woodWarmMat = new THREE.MeshStandardMaterial({ color: '#C08552', roughness: 0.68 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#F5B942', roughness: 0.30, metalness: 0.65 });
  const roofTileTex = makeTex(256, 128, (ctx) => {
    ctx.fillStyle = '#E87DA3';
    ctx.fillRect(0, 0, 256, 128);
    for (let row = 0; row < 6; row++) {
      const y = row * 22;
      ctx.fillStyle = row % 2 === 0 ? '#D9648F' : '#EC84A8';
      ctx.fillRect(0, y, 256, 18);
      for (let col = 0; col < 10; col++) {
        ctx.strokeStyle = 'rgba(130, 32, 68, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(col * 28 + (row % 2 === 0 ? 0 : 14), y + 14, 14, 0, Math.PI);
        ctx.stroke();
      }
    }
  }, maxAnisotropy);
  const roofTileMat = new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.52 });

  // Elevated stone platform + molded curb + pink tactile boarding strip
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.08, 1.56), stoneMat);
  pad.position.y = 0.04;
  pad.receiveShadow = enableShadows;
  const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.05, 0.14), creamMat);
  frontCurb.position.set(0, 0.065, 0.74);
  g.add(pad, frontCurb);
  for (const tx of [-0.56, 0, 0.56]) {
    const tile = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.016, 0.24), pinkMat);
    tile.position.set(tx, 0.088, 0.50);
    g.add(tile);
  }

  // Four fluted timber-and-cream station columns on carved stone plinths
  for (const px of [-1.02, 1.02]) {
    for (const pz of [-0.44, 0.24]) {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), stoneMat);
      plinth.position.set(px, 0.16, pz);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 1.52, 10), woodDarkMat);
      col.position.set(px, 0.96, pz);
      col.castShadow = enableShadows;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.14), creamMat);
      cap.position.set(px, 1.72, pz);
      g.add(plinth, col, cap);
    }
  }

  // Slatted back wainscot + soft tinted shelter glass + framed Sakura Town Route Map
  const backWainscot = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.44, 0.08), creamMat);
  backWainscot.position.set(0, 0.30, -0.44);
  const backCap = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.06, 0.12), woodDarkMat);
  backCap.position.set(0, 0.53, -0.44);
  const backGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.96, 1.06, 0.036),
    new THREE.MeshStandardMaterial({
      color: '#E0F2FE',
      transparent: true,
      opacity: 0.30,
      roughness: 0.12,
      depthWrite: false,
    })
  );
  backGlass.position.set(0, 1.08, -0.44);
  const routeMapTex = makeTex(256, 128, (ctx) => {
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(0, 0, 256, 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 15px ${VN_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('TUYẾN TÀU HOA ĐÀO', 128, 20);
    // Cute rounded loop route line with station dots
    ctx.strokeStyle = '#F472B6';
    ctx.lineWidth = 7;
    ctx.strokeRect(30, 50, 196, 52);
    const stops: Array<[number, number, string]> = [
      [30, 76, '#EC4899'],
      [96, 50, '#38BDF8'],
      [162, 50, '#F59E0B'],
      [226, 76, '#10B981'],
      [162, 102, '#A855F7'],
      [96, 102, '#F43F5E'],
    ];
    for (const [sx, sy, col] of stops) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(sx, sy, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
    }
  }, maxAnisotropy);
  const mapFrame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.56, 0.05), woodDarkMat);
  mapFrame.position.set(0, 1.12, -0.40);
  const mapFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 0.46),
    new THREE.MeshBasicMaterial({ map: routeMapTex })
  );
  mapFace.position.set(0, 1.12, -0.372);
  g.add(backWainscot, backCap, backGlass, mapFrame, mapFace);

  // Vintage gabled tiled roof (two pitched slopes + ridge beam + gold finials + scalloped trim!)
  const roofFrame = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.09, 1.12), creamMat);
  roofFrame.position.set(0, 1.75, -0.10);
  const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.075, 0.72), roofTileMat);
  frontSlope.position.set(0, 1.94, 0.22);
  frontSlope.rotation.x = 0.42;
  frontSlope.castShadow = enableShadows;
  const backSlope = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.075, 0.72), roofTileMat);
  backSlope.position.set(0, 1.94, -0.42);
  backSlope.rotation.x = -0.42;
  backSlope.castShadow = enableShadows;
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.54, 8), creamMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 2.11, -0.10);
  g.add(roofFrame, frontSlope, backSlope, ridge);
  for (const fx of [-1.26, 1.26]) {
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), goldMat);
    fin.position.set(fx, 2.13, -0.10);
    g.add(fin);
  }
  // Cute front scalloped fascia dots & 2 glowing sakura paper lanterns
  for (let i = -4; i <= 4; i++) {
    const scallop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 8), softPinkMat);
    scallop.rotation.x = Math.PI / 2;
    scallop.position.set(i * 0.25, 1.71, 0.46);
    g.add(scallop);
  }
  for (const lx of [-0.72, 0.72]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 6), slateMat);
    cord.position.set(lx, 1.65, 0.24);
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#FFF3C4' })
    );
    lantern.scale.set(1, 1.18, 1);
    lantern.position.set(lx, 1.52, 0.24);
    const lCap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.025, 8), pinkMat);
    lCap.position.set(lx, 1.60, 0.24);
    g.add(cord, lantern, lCap);
  }
  // Overhead station nameplate ("TRẠM HOA ĐÀO")
  const headerTex = makeTex(256, 48, (ctx) => {
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(0, 0, 256, 48);
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 250, 42);
    ctx.fillStyle = '#9D174D';
    ctx.font = `900 22px ${VN_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TRẠM HOA ĐÀO', 128, 25);
  }, maxAnisotropy);
  const headerSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.22, 0.06),
    [creamMat, creamMat, creamMat, creamMat, new THREE.MeshBasicMaterial({ map: headerTex }), creamMat]
  );
  headerSign.position.set(0, 1.94, 0.56);
  g.add(headerSign);

  // Refined sit-able wooden waiting bench (exact seat top = y: 0.300m!) with wrought-iron armrests
  for (const lz of [-0.22, -0.10, 0.02]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.036, 0.092), woodWarmMat);
    slat.position.set(0, 0.282, lz);
    slat.castShadow = enableShadows;
    g.add(slat);
  }
  for (let b = 0; b < 2; b++) {
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.09, 0.036), woodWarmMat);
    backSlat.position.set(0, 0.42 + b * 0.125, -0.28 - b * 0.015);
    backSlat.rotation.x = -0.12;
    backSlat.castShadow = enableShadows;
    g.add(backSlat);
  }
  for (const lx of [-0.66, 0, 0.66]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), slateMat);
    legF.position.set(lx, 0.17, 0.02);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.05), slateMat);
    legB.position.set(lx, 0.30, -0.27);
    g.add(legF, legB);
  }
  for (const ax of [-0.73, 0.73]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, 0.32), slateMat);
    arm.position.set(ax, 0.37, -0.12);
    const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.10, 0.04), slateMat);
    armPost.position.set(ax, 0.32, 0.01);
    g.add(arm, armPost);
  }

  // Flanking miniature wooden flower planter boxes with sakura blooms
  for (const fx of [-0.94, 0.94]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.30), woodDarkMat);
    box.position.set(fx, 0.17, 0.46);
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: '#4ADE80', roughness: 0.85 })
    );
    bush.position.set(fx, 0.30, 0.46);
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), pinkMat);
    bud.position.set(fx + 0.06, 0.37, 0.50);
    g.add(box, bush, bud);
  }

  // Separate clickable Ticket Signboard (opens ticket confirmation modal!)
  const ticketSign = new THREE.Group();
  ticketSign.userData.noBatch = true;
  const boardTex = makeTex(128, 256, (ctx) => {
    ctx.fillStyle = '#FCE7F3';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(0, 0, 128, 48);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 18px ${VN_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('VÉ: 1 XU', 64, 31);
    ctx.fillStyle = '#F472B6';
    ctx.fillRect(14, 64, 100, 174);
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(22, 74, 84, 154);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(34, 98, 60, 36);
    ctx.fillStyle = '#92400E';
    ctx.font = `900 20px ${VN_FONT_STACK}`;
    ctx.fillText('1 XU', 64, 123);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#38BDF8' : '#EC4899';
      ctx.beginPath(); ctx.arc(40, 160 + i * 24, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(58, 156 + i * 24, 36, 7);
    }
  }, maxAnisotropy);
  const signPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.60, 1.32, 0.12),
    [creamMat, creamMat, creamMat, creamMat, new THREE.MeshBasicMaterial({ map: boardTex }), creamMat]
  );
  signPost.position.set(0, 0.74, 0);
  const signBase = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.10, 0.24), stoneMat);
  signBase.position.set(0, 0.08, 0);
  const signCap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.18), pinkMat);
  signCap.position.set(0, 1.43, 0);
  const coinDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14),
    goldMat
  );
  coinDot.rotation.x = Math.PI / 2;
  coinDot.position.set(0, 1.59, 0.02);
  const ticketGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.30, 0.44, 18),
    new THREE.MeshBasicMaterial({ color: '#FACC15', side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  ticketGlow.rotation.x = -Math.PI / 2;
  ticketGlow.position.set(0, 0.10, 0);
  ticketGlow.visible = false;
  ticketSign.add(signBase, signPost, signCap, coinDot, ticketGlow);
  ticketSign.position.set(-1.38, 0, 0.16);
  g.add(ticketSign);

  // Vintage Cream Station Clock (right side)
  const clockTex = makeTex(128, 128, (ctx) => {
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath(); ctx.arc(64, 64, 58, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#64748B'; ctx.lineWidth = 8; ctx.stroke();
    ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64, 28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(94, 52); ctx.stroke();
    ctx.fillStyle = '#EC4899'; ctx.beginPath(); ctx.arc(64, 64, 6, 0, Math.PI * 2); ctx.fill();
  }, maxAnisotropy);
  const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.056, 1.78, 8), creamMat);
  cPole.position.set(1.26, 0.96, 0.12);
  const cFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.09, 16),
    [creamMat, new THREE.MeshBasicMaterial({ map: clockTex }), new THREE.MeshBasicMaterial({ map: clockTex })]
  );
  cFace.rotation.x = Math.PI / 2;
  cFace.position.set(1.26, 1.88, 0.12);
  const cFin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), goldMat);
  cFin.position.set(1.26, 2.15, 0.12);
  g.add(cPole, cFace, cFin);

  // Pedestrian crossing signal light
  const tPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 1.85, 8), slateMat);
  tPole.position.set(-1.26, 0.96, 0.62);
  const tBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.22), slateMat);
  tBox.position.set(-1.26, 1.70, 0.66);
  const tGreen = new THREE.Mesh(new THREE.CircleGeometry(0.075, 10), new THREE.MeshBasicMaterial({ color: '#4ADE80' }));
  tGreen.position.set(-1.26, 1.60, 0.775);
  const tRed = new THREE.Mesh(new THREE.CircleGeometry(0.068, 10), new THREE.MeshBasicMaterial({ color: '#475569' }));
  tRed.position.set(-1.26, 1.79, 0.775);
  g.add(tPole, tBox, tGreen, tRed);

  return { group: g, ticketSign, ticketGlow };
}

// ---------------------------------------------------------------------------
// 18. GORGEOUS VINTAGE ENODEN / SAKURA TRAM (Panoramic clear cabin — player visible inside!)
// ---------------------------------------------------------------------------
export function buildSakuraTram(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const pinkMat = new THREE.MeshStandardMaterial({ color: '#F06A9E', roughness: 0.36, metalness: 0.08 });
  const deepRoseMat = new THREE.MeshStandardMaterial({ color: '#BE185D', roughness: 0.42 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#FFFDF5', roughness: 0.42 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#F5B942', roughness: 0.28, metalness: 0.70 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#6E3B23', roughness: 0.56 });
  const woodFloorMat = new THREE.MeshStandardMaterial({ color: '#C6905B', roughness: 0.74 });
  const woodBenchMat = new THREE.MeshStandardMaterial({ color: '#A36236', roughness: 0.68 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.56, metalness: 0.45 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.72, metalness: 0.25 });
  const headLightMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: '#FB7185' });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#E0F2FE',
    transparent: true,
    opacity: 0.14,
    roughness: 0.08,
    metalness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const faceTex = makeTex(128, 128, (ctx) => {
    ctx.fillStyle = '#F06A9E';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#FFFDF9';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20, 14, 20, a + Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FDE047';
    ctx.beginPath(); ctx.arc(64, 64, 10, 0, Math.PI * 2); ctx.fill();
  }, maxAnisotropy);

  const destTex = makeTex(192, 48, (ctx) => {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, 192, 48);
    ctx.strokeStyle = '#F5B942';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 186, 42);
    ctx.fillStyle = '#FEF3C7';
    ctx.font = `900 22px ${VN_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOA ĐÀO', 96, 25);
  }, maxAnisotropy);

  // Undercarriage frame & warm wooden interior deck (exact top surface = 0.41m -> world 0.442m!)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.16, 3.12), steelMat);
  chassis.position.y = 0.27;
  const floorIn = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.06, 2.98), woodFloorMat);
  floorIn.position.y = 0.38;
  g.add(chassis, floorIn);

  // Hollow lower skirt walls (ONLY waist-high so standing player shows fully inside panoramic windows!)
  for (const sx of [-0.67, 0.67]) {
    const skirtRear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.92), pinkMat);
    skirtRear.position.set(sx, 0.62, -1.04);
    skirtRear.castShadow = enableShadows;
    const skirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.92), pinkMat);
    skirtFront.position.set(sx, 0.62, 1.04);
    skirtFront.castShadow = enableShadows;
    // Lower rose molding band + twin gold belt stripes!
    const railLow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 3.04), goldMat);
    railLow.position.set(sx, 0.42, 0);
    const railTopRear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.94), goldMat);
    railTopRear.position.set(sx, 0.85, -1.04);
    const railTopFront = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.94), goldMat);
    railTopFront.position.set(sx, 0.85, 1.04);
    // Open side boarding step plate under center doorway bay!
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.86), goldMat);
    step.position.set(sx * 1.04, 0.26, 0);
    g.add(skirtRear, skirtFront, railLow, railTopRear, railTopFront, step);
  }
  // Solid front & rear curved lower aprons
  for (const end of [-1, 1] as const) {
    const endSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.48, 0.09), pinkMat);
    endSkirt.position.set(0, 0.62, end * 1.50);
    endSkirt.castShadow = enableShadows;
    const endTrim = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.055, 0.11), goldMat);
    endTrim.position.set(0, 0.86, end * 1.50);
    g.add(endSkirt, endTrim);
  }

  // Side wooden passenger benches inside cabin (clear center aisle for standing player!)
  for (const sx of [-0.50, 0.50]) {
    for (const sz of [-1.00, 1.00]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.82), woodBenchMat);
      seat.position.set(sx, 0.52, sz);
      g.add(seat);
    }
  }
  // Brass interior grab poles + hanging hand straps framed right behind the open doorway bay
  for (const [gx, gz] of [[-0.38, -0.44], [0.38, -0.44], [-0.38, 0.44], [0.38, 0.44]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.32, 6), goldMat);
    pole.position.set(gx, 1.06, gz);
    g.add(pole);
  }
  for (const sz of [-0.72, 0, 0.72]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.84, 6), goldMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 1.56, sz);
    g.add(rail);
  }

  // Tall cream window pillars (generous headroom up to y=1.74m so SIM_SCALE=0.84 stands cleanly!)
  for (const px of [-0.67, 0.67]) {
    for (const pz of [-1.48, -0.52, 0.52, 1.48]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.90, 0.08), creamMat);
      pil.position.set(px, 1.30, pz);
      g.add(pil);
    }
  }
  // Ultra-clear panoramic side/end window panes (leave center doorways open!)
  for (const sx of [-0.67, 0.67]) {
    for (const wz of [-1.00, 1.00]) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.82), glassMat);
      pane.rotation.y = Math.PI / 2;
      pane.position.set(sx, 1.29, wz);
      g.add(pane);
    }
  }
  for (const end of [-1, 1] as const) {
    const endPane = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.82), glassMat);
    endPane.position.set(0, 1.29, end * 1.49);
    g.add(endPane);
  }

  // Glowing warm ceiling light strip inside cabin
  const cabinGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.04, 2.34),
    new THREE.MeshBasicMaterial({ color: '#FEF3C7' })
  );
  cabinGlow.position.y = 1.72;
  g.add(cabinGlow);

  // Cream cornice eave + pre-baked curved walnut roof dome (zero Euler distortion!)
  const roofEave = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.08, 3.16), creamMat);
  roofEave.position.y = 1.76;
  const roofArchGeo = new THREE.CylinderGeometry(0.73, 0.73, 3.06, 16, 1, false, 0, Math.PI);
  roofArchGeo.rotateZ(Math.PI / 2);
  roofArchGeo.rotateY(Math.PI / 2);
  roofArchGeo.scale(1.0, 0.34, 1.0);
  const roofArch = new THREE.Mesh(roofArchGeo, roofMat);
  roofArch.position.y = 1.79;
  roofArch.castShadow = enableShadows;
  g.add(roofEave, roofArch);

  // Roof vent pods, AC unit & diamond brass pantograph
  const acUnit = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.82), creamMat);
  acUnit.position.set(0, 2.04, -0.66);
  for (const vz of [-0.08, 0.18]) {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 10), creamMat);
    vent.position.set(0, 2.03, vz);
    g.add(vent);
  }
  const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.56), wheelMat);
  pBase.position.set(0, 2.02, 0.68);
  const pArm1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), goldMat);
  pArm1.position.set(0, 2.20, 0.54);
  pArm1.rotation.x = 0.58;
  const pArm2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), goldMat);
  pArm2.position.set(0, 2.20, 0.82);
  pArm2.rotation.x = -0.58;
  const pTop = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.04, 0.06), goldMat);
  pTop.position.set(0, 2.38, 0.68);
  g.add(acUnit, pBase, pArm1, pArm2, pTop);

  // Front & rear Sakura emblem, cowcatcher bumper, headlights & HOA ĐÀO destination marquee!
  for (const end of [-1, 1] as const) {
    const emblem = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.40), new THREE.MeshBasicMaterial({ map: faceTex }));
    emblem.position.set(0, 0.62, end * 1.555);
    if (end === -1) emblem.rotation.y = Math.PI;
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.11, 0.12), goldMat);
    bumper.position.set(0, 0.28, end * 1.58);
    const dest = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.19, 0.06),
      [deepRoseMat, deepRoseMat, deepRoseMat, deepRoseMat, new THREE.MeshBasicMaterial({ map: destTex }), new THREE.MeshBasicMaterial({ map: destTex })]
    );
    dest.position.set(0, 1.76, end * 1.58);
    g.add(emblem, bumper, dest);
    for (const lx of [-0.46, 0.46]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 10), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(lx, 0.56, end * 1.54);
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.072, 10), end === 1 ? headLightMat : tailLightMat);
      bulb.position.set(lx, 0.56, end * 1.57);
      if (end === -1) bulb.rotation.y = Math.PI;
      g.add(ring, bulb);
    }
  }

  // Detailed steel bogie wheel trucks with connecting side bars!
  for (const [wx, wz] of [[-0.60, -0.94], [0.60, -0.94], [-0.60, 0.94], [0.60, 0.94]]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), wheelMat);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(wx, 0.18, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8), goldMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.18, wz);
    g.add(wh, hub);
  }
  for (const sx of [-0.66, 0.66]) {
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 1.98), steelMat);
    rod.position.set(sx, 0.18, 0);
    g.add(rod);
  }

  g.userData.noBatch = true;
  return g;
}

// ---------------------------------------------------------------------------
// 19. STATIC TOMODACHI LIFE STREETSCAPE PROPS (Phone Booth, ATM, Blossom Urns, Clock, Signpost, Bushes!)
// ---------------------------------------------------------------------------
export function buildPhoneBooth(enableShadows: boolean, maxAnisotropy = 1): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: '#C81E2B', roughness: 0.34, metalness: 0.14 });
  const darkRedMat = new THREE.MeshStandardMaterial({ color: '#8F1520', roughness: 0.44, metalness: 0.18 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#E7E2D8', roughness: 0.78 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#FFFDF7', roughness: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#F5C451', roughness: 0.28, metalness: 0.72 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.46, metalness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#DDF4FF',
    transparent: true,
    opacity: 0.32,
    roughness: 0.1,
    metalness: 0.18,
    depthWrite: false,
  });

  const signTex = makeTex(128, 32, (ctx) => {
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(0, 0, 128, 32);
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 124, 28);
    ctx.fillStyle = '#1E293B';
    ctx.font = `900 18px ${VN_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PHONE', 64, 17);
  }, maxAnisotropy);
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });

  // Stepped stone foundation + molded red iron kick plinth
  const stepBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.76), stoneMat);
  stepBase.position.y = 0.04;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.42, 0.64), redMat);
  plinth.position.y = 0.29;
  plinth.castShadow = enableShadows;
  const kickTrim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.68), darkRedMat);
  kickTrim.position.y = 0.11;
  const waistMold = new THREE.Mesh(new THREE.BoxGeometry(0.67, 0.055, 0.67), darkRedMat);
  waistMold.position.y = 0.51;
  g.add(stepBase, plinth, kickTrim, waistMold);

  // Recessed transparent glass cabin + 4 fluted corner pilasters
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.94, 0.56), glassMat);
  glass.position.y = 1.0;
  g.add(glass);
  for (const [px, pz] of [[-0.29, -0.29], [0.29, -0.29], [-0.29, 0.29], [0.29, 0.29]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.98, 0.075), redMat);
    post.position.set(px, 1.0, pz);
    post.castShadow = enableShadows;
    g.add(post);
  }
  // Crisp white/red leaded window mullions on all 4 sides
  for (let side = 0; side < 4; side++) {
    const mg = new THREE.Group();
    mg.rotation.y = (side * Math.PI) / 2;
    for (const my of [0.78, 1.04, 1.30]) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.024, 0.022), creamMat);
      hBar.position.set(0, my, 0.292);
      mg.add(hBar);
    }
    for (const mx of [-0.14, 0.14]) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.92, 0.022), creamMat);
      vBar.position.set(mx, 1.0, 0.292);
      mg.add(vBar);
    }
    g.add(mg);
  }
  // Molded front door frame & brass vertical pull handle
  const doorHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8), brassMat);
  doorHandle.position.set(0.20, 0.88, 0.325);
  const doorEscutcheon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.016), brassMat);
  doorEscutcheon.position.set(0.20, 0.88, 0.305);
  g.add(doorHandle, doorEscutcheon);

  // Interior phone shelf, retro payphone body, keypad, handset & warm dome lamp
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.92, 0.04), darkRedMat);
  backPanel.position.set(0, 1.0, -0.25);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.20), metalMat);
  shelf.position.set(0, 0.72, -0.14);
  const phoneBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.12), metalMat);
  phoneBox.position.set(0, 0.94, -0.18);
  const coinFace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.02), brassMat);
  coinFace.position.set(0, 0.99, -0.115);
  const handset = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.14, 4, 8), redMat);
  handset.position.set(-0.12, 0.94, -0.14);
  handset.rotation.z = 0.25;
  const lampDome = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), new THREE.MeshBasicMaterial({ color: '#FEF08A' }));
  lampDome.position.set(0, 1.44, 0);
  g.add(backPanel, shelf, phoneBox, coinFace, handset, lampDome);

  // Crown frieze with 4 glowing PHONE header signs + arched vintage domed roof!
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.18, 0.70), redMat);
  frieze.position.y = 1.56;
  frieze.castShadow = enableShadows;
  for (let i = 0; i < 4; i++) {
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.12), signMat);
    const ang = (i * Math.PI) / 2;
    sg.position.set(Math.sin(ang) * 0.354, 1.56, Math.cos(ang) * 0.354);
    sg.rotation.y = ang;
    g.add(sg);
  }
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.055, 0.74), darkRedMat);
  cornice.position.y = 1.67;
  const domeGeo = new THREE.CylinderGeometry(0.28, 0.38, 0.14, 16);
  const dome = new THREE.Mesh(domeGeo, redMat);
  dome.position.y = 1.76;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), redMat);
  cap.position.y = 1.82;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), brassMat);
  finial.position.y = 2.11;
  g.add(frieze, cornice, dome, cap, finial);
  return g;
}

export function buildAtmKiosk(enableShadows: boolean, maxAnisotropy = 1): THREE.Group {
  const g = new THREE.Group();
  const navyMat = new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.38, metalness: 0.2 });
  const royalMat = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.34, metalness: 0.18 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.44 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.32, metalness: 0.65 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.55 });
  const greenLed = new THREE.MeshBasicMaterial({ color: '#4ADE80' });

  const headerTex = makeTex(128, 48, (ctx) => {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 128, 48);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(0, 40, 128, 8);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `900 30px ${VN_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ATM', 64, 22);
  }, maxAnisotropy);
  const screenTex = makeTex(128, 96, (ctx) => {
    const gr = ctx.createLinearGradient(0, 0, 0, 96);
    gr.addColorStop(0, '#0284C7');
    gr.addColorStop(1, '#1E40AF');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 128, 96);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(10, 10, 108, 16);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(12, 34, 48, 20);
    ctx.fillRect(68, 34, 48, 20);
    ctx.fillStyle = '#4ADE80';
    ctx.fillRect(12, 62, 48, 22);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(68, 62, 48, 22);
  }, maxAnisotropy);

  // Clean plinth + main bank kiosk cabinet + side privacy fins (zero coplanar/overlapping faces!)
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.10, 0.60), steelMat);
  base.position.set(0, 0.05, 0.02);
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.60, 1.17, 0.46), navyMat);
  cabinet.position.set(0, 0.685, 0);
  cabinet.castShadow = enableShadows;
  // Side fins offset cleanly outward from cabinet sides & proud of cabinet back (-0.230 -> -0.215)
  for (const sx of [-0.324, 0.324]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.044, 1.16, 0.60), royalMat);
    fin.position.set(sx, 0.685, 0.085);
    g.add(fin);
  }
  // White front fascia cleanly mounted proud of cabinet front (+0.230 -> +0.234..+0.264)
  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.88, 0.03), whiteMat);
  frontFascia.position.set(0, 0.80, 0.249);

  // Overhanging illuminated ATM marquee canopy seated cleanly above cabinet & fins (bottom = 1.285 > 1.270)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.66), royalMat);
  canopy.position.set(0, 1.405, 0.11);
  canopy.castShadow = enableShadows;
  // Marquee pushed +16mm proud of canopy front (0.440 -> 0.456) to prevent z-fighting at distance
  const marquee = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.19), new THREE.MeshBasicMaterial({ map: headerTex }));
  marquee.position.set(0, 1.405, 0.456);
  const downLight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.12), new THREE.MeshBasicMaterial({ color: '#FEF9C3' }));
  downLight.position.set(0, 1.272, 0.31);

  // Glowing ATM UI display, recessed screen bezel, card slot LED, keypad & cash bay (generous Z-separation!)
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.30, 0.026), darkMat);
  bezel.position.set(-0.04, 0.96, 0.281);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.25), new THREE.MeshBasicMaterial({ map: screenTex }));
  screen.position.set(-0.04, 0.96, 0.31);
  const cardSlot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.038), darkMat);
  cardSlot.position.set(0.20, 0.96, 0.287);
  const cardLed = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.012), greenLed);
  cardLed.position.set(0.20, 1.018, 0.318);
  const receiptSlot = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.024, 0.028), darkMat);
  receiptSlot.position.set(0.20, 0.84, 0.282);

  // Sloped keypad deck with keypad cleanly raised along the tilted surface normal (zero intersection!)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.072, 0.21), steelMat);
  deck.position.set(0, 0.72, 0.315);
  deck.rotation.x = 0.22;
  const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.12), darkMat);
  keypad.position.set(-0.08, 0.772, 0.326);
  keypad.rotation.x = 0.22;

  const cashBay = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.034), darkMat);
  cashBay.position.set(0, 0.56, 0.285);
  const cashLip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.022, 0.068), steelMat);
  cashLip.position.set(0, 0.50, 0.298);
  g.add(base, cabinet, frontFascia, canopy, marquee, downLight, bezel, screen, cardSlot, cardLed, receiptSlot, deck, keypad, cashBay, cashLip);
  return g;
}

export function buildFireHydrant(enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.36, metalness: 0.22 });
  const darkRedMat = new THREE.MeshStandardMaterial({ color: '#991B1B', roughness: 0.44, metalness: 0.28 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#EAB308', roughness: 0.32, metalness: 0.72 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.82 });

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.045, 12), stoneMat);
  collar.position.y = 0.022;
  const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.055, 10), darkRedMat);
  baseFlange.position.y = 0.068;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.38, 12), redMat);
  barrel.position.y = 0.28;
  barrel.castShadow = enableShadows;
  const neckRing = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.128, 0.05, 12), darkRedMat);
  neckRing.position.y = 0.47;
  const bonnet = new THREE.Mesh(
    new THREE.SphereGeometry(0.118, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    redMat
  );
  bonnet.position.y = 0.48;
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.065, 5), brassMat);
  nut.position.y = 0.61;
  // Twin side brass hose nozzles + front pumper nozzle cap
  const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.29, 10), redMat);
  sidePipe.rotation.z = Math.PI / 2;
  sidePipe.position.y = 0.34;
  for (const sx of [-0.155, 0.155]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 8), brassMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(sx, 0.34, 0);
    g.add(cap);
  }
  const frontNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.09, 10), redMat);
  frontNozzle.rotation.x = Math.PI / 2;
  frontNozzle.position.set(0, 0.31, 0.11);
  const frontCap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 8), brassMat);
  frontCap.rotation.x = Math.PI / 2;
  frontCap.position.set(0, 0.31, 0.165);
  // Subtle perimeter flange bolts
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), brassMat);
    bolt.position.set(Math.cos(a) * 0.125, 0.098, Math.sin(a) * 0.125);
    g.add(bolt);
  }
  g.add(collar, baseFlange, barrel, neckRing, bonnet, nut, sidePipe, frontNozzle, frontCap);
  return g;
}

export function buildTallBlossomPlanter(blossomHex = '#F9A8D4'): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: '#EAE1D2', roughness: 0.72 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#C28A62', roughness: 0.68 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6D4C41', roughness: 0.88 });
  const blMat = new THREE.MeshStandardMaterial({ color: blossomHex, roughness: 0.62 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.56, 12), potMat);
  pot.position.y = 0.28;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 12), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.56;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.68, 7), trunkMat);
  stem.position.y = 0.88;
  stem.rotation.z = 0.08;
  g.add(pot, rim, stem);
  for (const [bx, by, bz, r] of [
    [-0.14, 1.18, 0.06, 0.19],
    [0.14, 1.24, -0.04, 0.18],
    [0.0, 1.34, 0.02, 0.20],
    [-0.08, 1.06, -0.10, 0.14],
  ]) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), blMat);
    puff.position.set(bx, by, bz);
    g.add(puff);
  }
  return g;
}

export function buildTownClockPost(enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  const greenMat = new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.42, metalness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#F5C451', roughness: 0.3, metalness: 0.65 });
  const faceMat = new THREE.MeshBasicMaterial({ color: '#FFFDF7' });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 10), greenMat);
  base.position.y = 0.17;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.88, 10), greenMat);
  pole.position.y = 1.18;
  pole.castShadow = enableShadows;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 16), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.24;
  const dialF = new THREE.Mesh(new THREE.CircleGeometry(0.23, 14), faceMat);
  dialF.position.set(0, 2.24, 0.085);
  const dialB = dialF.clone();
  dialB.rotation.y = Math.PI;
  dialB.position.z = -0.085;
  const hand1 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.14, 0.02), greenMat);
  hand1.position.set(0, 2.29, 0.095);
  const hand2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.02), greenMat);
  hand2.position.set(0.05, 2.24, 0.095);
  g.add(base, pole, ring, dialF, dialB, hand1, hand2);
  return g;
}

export function buildDirectionalSignpost(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#784A28', roughness: 0.78 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 1.38, 8), postMat);
  pole.position.y = 0.69;
  g.add(pole);
  for (const [py, ry, col] of [
    [1.18, 0.25, '#FEF08A'],
    [0.98, -0.55, '#FBCFE8'],
    [0.78, 1.15, '#BAE6FD'],
  ] as Array<[number, number, string]>) {
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.14, 0.045),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.56 })
    );
    plank.position.set(0.16, py, 0);
    plank.rotation.y = ry;
    g.add(plank);
  }
  return g;
}

export function buildDetailedFlowerBush(colorA = '#F472B6', colorB = '#FDE047'): THREE.Group {
  const g = new THREE.Group();
  const g1 = new THREE.MeshStandardMaterial({ color: '#2F853B', roughness: 0.88 });
  const g2 = new THREE.MeshStandardMaterial({ color: '#45B04D', roughness: 0.88 });
  const b1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), g1);
  b1.position.set(0, 0.18, 0);
  b1.scale.set(1.25, 0.82, 1.05);
  const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), g2);
  b2.position.set(0.16, 0.24, 0.06);
  const b3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), g2);
  b3.position.set(-0.15, 0.20, -0.05);
  g.add(b1, b2, b3);
  const mA = new THREE.MeshStandardMaterial({ color: colorA, roughness: 0.55 });
  const mB = new THREE.MeshStandardMaterial({ color: colorB, roughness: 0.55 });
  for (const [fx, fy, fz, useB] of [
    [-0.12, 0.28, 0.18, false],
    [0.08, 0.34, 0.14, true],
    [0.20, 0.26, 0.14, false],
    [-0.02, 0.36, -0.04, true],
  ] as Array<[number, number, number, boolean]>) {
    const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.042, 0), useB ? mB : mA);
    fl.position.set(fx, fy, fz);
    g.add(fl);
  }
  return g;
}

// ---------------------------------------------------------------------------
// Instanced repeaters for identical town scenery props (1 geometry per part!)
// ---------------------------------------------------------------------------
export function populateInstancedFireHydrants(
  parent: THREE.Group,
  spots: Array<[number, number]>,
  enableShadows: boolean
): void {
  if (spots.length === 0) return;
  const redMat = new THREE.MeshLambertMaterial({ color: '#DC2626' });
  const darkRedMat = new THREE.MeshLambertMaterial({ color: '#991B1B' });
  const brassMat = new THREE.MeshLambertMaterial({ color: '#EAB308' });
  const stoneMat = new THREE.MeshLambertMaterial({ color: '#CBD5E1' });

  const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, ox: number, oy: number, oz: number, rx = 0, rz = 0, cast = false) => {
    const inst = new THREE.InstancedMesh(geo, mat, spots.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < spots.length; i++) {
      dummy.position.set(spots[i][0] + ox, oy, spots[i][1] + oz);
      dummy.rotation.set(rx, 0, rz);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.castShadow = cast;
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.userData.noBatch = true;
    parent.add(inst);
  };

  addPart(new THREE.CylinderGeometry(0.18, 0.20, 0.045, 10), stoneMat, 0, 0.022, 0);
  addPart(new THREE.CylinderGeometry(0.145, 0.16, 0.055, 10), darkRedMat, 0, 0.068, 0);
  addPart(new THREE.CylinderGeometry(0.105, 0.12, 0.38, 10), redMat, 0, 0.28, 0, 0, 0, enableShadows);
  addPart(new THREE.CylinderGeometry(0.132, 0.128, 0.05, 10), darkRedMat, 0, 0.47, 0);
  addPart(new THREE.SphereGeometry(0.118, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), redMat, 0, 0.48, 0);
  addPart(new THREE.CylinderGeometry(0.036, 0.044, 0.065, 5), brassMat, 0, 0.61, 0);
  addPart(new THREE.CylinderGeometry(0.042, 0.042, 0.29, 8), redMat, 0, 0.34, 0, 0, Math.PI / 2);
  addPart(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 8), brassMat, -0.155, 0.34, 0, 0, Math.PI / 2);
  addPart(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 8), brassMat, 0.155, 0.34, 0, 0, Math.PI / 2);
  addPart(new THREE.CylinderGeometry(0.052, 0.052, 0.09, 8), redMat, 0, 0.31, 0.11, Math.PI / 2, 0);
  addPart(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 8), brassMat, 0, 0.31, 0.165, Math.PI / 2, 0);
}

function createBlossomRosetteGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const petalCount = 5;
  const rInner = 0.018;
  const rMid = 0.068;
  const rTip = 0.095;
  const wMid = 0.036;
  const cupY = 0.022;

  for (let p = 0; p < petalCount; p++) {
    const a = (p / petalCount) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pa = -sa;
    const pb = ca;
    const base = positions.length / 3;

    // 5 vertices per gently cupped rounded petal
    const pts: Array<[number, number, number]> = [
      [ca * rInner, 0, sa * rInner],
      [ca * rMid + pa * wMid, cupY * 0.55, sa * rMid + pb * wMid],
      [ca * rTip + pa * (wMid * 0.45), cupY, sa * rTip + pb * (wMid * 0.45)],
      [ca * rTip - pa * (wMid * 0.45), cupY, sa * rTip - pb * (wMid * 0.45)],
      [ca * rMid - pa * wMid, cupY * 0.55, sa * rMid - pb * wMid],
    ];
    for (const [vx, vy, vz] of pts) {
      positions.push(vx, vy, vz);
      normals.push(ca * 0.16, 0.96, sa * 0.16);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3, base, base + 3, base + 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedUrnGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.17, 0.045),
    new THREE.Vector2(0.14, 0.085),
    new THREE.Vector2(0.215, 0.22),
    new THREE.Vector2(0.248, 0.36),
    new THREE.Vector2(0.232, 0.475),
    new THREE.Vector2(0.205, 0.525),
    new THREE.Vector2(0.242, 0.56),
    new THREE.Vector2(0.225, 0.575),
    new THREE.Vector2(0.18, 0.555),
    new THREE.Vector2(0.0, 0.555),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

function createUrnLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.046, 0.038, 0, 0.115);
  shape.quadraticCurveTo(-0.046, 0.038, 0, 0);
  const g = new THREE.ShapeGeometry(shape, 5);
  g.rotateX(-Math.PI * 0.42);
  return g;
}

export function populateInstancedBlossomUrns(
  parent: THREE.Group,
  spots: Array<[number, number, string]>,
  maxAnisotropy = 4
): void {
  if (spots.length === 0) return;

  // Classic blue-and-white Chinese porcelain glaze CanvasTexture!
  const porcelainTex = makeTex(
    256,
    128,
    (ctx) => {
      ctx.fillStyle = '#F7F9FC';
      ctx.fillRect(0, 0, 256, 128);
      // Top & bottom cobalt border bands
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(0, 6, 256, 8);
      ctx.fillRect(0, 18, 256, 3);
      ctx.fillRect(0, 106, 256, 4);
      ctx.fillRect(0, 114, 256, 8);
      // Repeating delicate wave/lotus scroll motif
      ctx.strokeStyle = '#1E40AF';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const cx = i * 32 + 16;
        ctx.beginPath();
        ctx.arc(cx, 62, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#3B82F6';
        ctx.beginPath();
        ctx.arc(cx, 62, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx - 16, 44);
        ctx.quadraticCurveTo(cx, 32, cx + 16, 44);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 16, 82);
        ctx.quadraticCurveTo(cx, 94, cx + 16, 82);
        ctx.stroke();
      }
      // Subtle lotus petals around foot
      ctx.fillStyle = '#2563EB';
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 16, 106);
        ctx.quadraticCurveTo(i * 16 + 8, 92, i * 16 + 16, 106);
        ctx.fill();
      }
    },
    maxAnisotropy
  );

  const potMat = new THREE.MeshLambertMaterial({ map: porcelainTex });
  const rimMat = new THREE.MeshLambertMaterial({ color: '#D4A53A' });
  const soilMat = new THREE.MeshLambertMaterial({ color: '#4A372B' });
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#5A3D2F' });
  const bloomMat = new THREE.MeshLambertMaterial({ color: '#FFFFFF', side: THREE.DoubleSide });
  const centerMat = new THREE.MeshLambertMaterial({ color: '#F59E0B' });
  const leafMat = new THREE.MeshLambertMaterial({ color: '#2F853B', side: THREE.DoubleSide });

  const urnGeo = createSculptedUrnGeometry();
  const footRingGeo = new THREE.TorusGeometry(0.165, 0.018, 6, 16);
  const lipRingGeo = new THREE.TorusGeometry(0.232, 0.024, 8, 16);
  const soilGeo = new THREE.CylinderGeometry(0.195, 0.18, 0.045, 14);

  // Curved main trunk + 5 graceful spreading limbs for full lush silhouette!
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.54, 0),
    new THREE.Vector3(-0.04, 0.78, 0.02),
    new THREE.Vector3(0.03, 1.02, -0.02),
    new THREE.Vector3(-0.01, 1.26, 0.01),
  ]);
  const trunkGeo = new THREE.TubeGeometry(mainCurve, 8, 0.036, 7, false);
  const limbGeo = new THREE.CylinderGeometry(0.014, 0.027, 0.36, 6);
  limbGeo.translate(0, 0.18, 0);

  const rosetteGeo = createBlossomRosetteGeometry();
  const stamenGeo = new THREE.SphereGeometry(0.024, 6, 5);
  const leafGeo = createUrnLeafGeometry();

  const limbs: Array<[number, number, number, number, number, number]> = [
    [0.01, 0.86, 0.0, 0.38, 0.3, 0.74],
    [-0.01, 0.96, 0.01, -0.34, -0.5, -0.80],
    [0.02, 1.06, -0.01, 0.52, 1.1, -0.35],
    [-0.02, 1.04, 0.02, -0.45, 0.8, 0.42],
    [0.01, 1.16, -0.02, 0.22, -1.2, -0.38],
  ];

  // 32 dense, sculpted 5-petal rosettes per porcelain urn!
  const blossoms: Array<[number, number, number, number, number, number, number]> = [
    // Left lush cluster
    [-0.22, 1.12, 0.11, 0.55, 0.2, 0.4, 1.12],
    [-0.17, 1.21, -0.02, 0.22, 0.9, -0.3, 0.98],
    [-0.29, 1.04, -0.04, 0.7, -0.6, 0.5, 0.92],
    [-0.13, 1.06, 0.16, 0.82, 0.1, 0.1, 0.96],
    [-0.25, 1.19, 0.08, 0.45, 0.4, 0.3, 0.9],
    [-0.31, 1.14, 0.04, 0.65, -0.2, 0.55, 0.86],
    [-0.19, 1.04, -0.13, -0.55, 0.5, 0.35, 0.9],
    [-0.24, 1.26, -0.06, 0.25, 1.1, 0.25, 0.88],
    // Right lush cluster
    [0.24, 1.18, -0.06, 0.4, -0.7, -0.45, 1.12],
    [0.18, 1.27, 0.08, 0.2, 0.6, 0.25, 1.02],
    [0.30, 1.09, 0.07, 0.75, 0.4, -0.55, 0.94],
    [0.16, 1.12, -0.14, 0.62, -0.9, -0.2, 0.96],
    [0.26, 1.24, 0.03, 0.35, -0.3, -0.35, 0.92],
    [0.32, 1.18, -0.04, 0.6, -0.8, -0.5, 0.86],
    [0.21, 1.04, 0.12, 0.7, 0.3, -0.35, 0.9],
    [0.14, 1.22, -0.18, -0.4, 0.7, -0.25, 0.88],
    // Upper dense crown
    [0.02, 1.34, 0.03, 0.12, 0.3, 0.1, 1.18],
    [-0.07, 1.31, 0.12, 0.48, 1.2, 0.22, 0.98],
    [0.09, 1.37, -0.07, 0.32, -0.5, -0.2, 1.04],
    [-0.03, 1.42, -0.03, -0.15, 0.8, 0.12, 0.96],
    [0.11, 1.33, 0.12, 0.4, -0.2, -0.22, 0.94],
    [-0.12, 1.35, -0.04, 0.32, 0.9, 0.18, 0.94],
    [0.04, 1.44, 0.07, 0.2, -0.6, 0.08, 0.9],
    [-0.05, 1.38, -0.14, -0.3, 0.4, 0.15, 0.9],
    // Front & back mid fullness
    [0.06, 1.18, 0.18, 0.9, 0.0, 0.15, 0.98],
    [-0.08, 1.16, -0.16, -0.82, 0.3, -0.2, 0.96],
    [0.11, 1.02, 0.06, 0.6, 0.5, -0.4, 0.88],
    [-0.09, 0.98, 0.08, 0.55, -0.4, 0.45, 0.9],
    [0.02, 1.12, -0.22, -0.78, 0.2, 0.1, 0.94],
    [-0.04, 1.10, 0.22, 0.85, -0.3, -0.1, 0.94],
    [0.15, 1.28, -0.12, 0.35, 0.6, -0.3, 0.9],
    [-0.15, 1.26, 0.14, 0.45, -0.6, 0.3, 0.9],
  ];

  // 20 glossy pointed leaves tucked organically around blooms!
  const leaves: Array<[number, number, number, number, number, number]> = [
    [-0.24, 1.06, 0.08, 0.3, 0.6, 0.5],
    [0.22, 1.12, -0.09, 0.3, -1.1, -0.4],
    [0.06, 1.26, 0.14, 0.2, 0.15, 0.25],
    [-0.12, 1.22, -0.11, 0.25, 2.1, -0.2],
    [0.13, 1.04, 0.11, 0.4, -0.4, -0.5],
    [-0.16, 1.14, -0.05, 0.35, 2.8, 0.35],
    [0.01, 1.33, -0.12, 0.2, 3.0, 0.1],
    [-0.02, 1.04, -0.13, 0.4, -2.5, -0.3],
    [-0.29, 1.11, -0.02, 0.35, 1.5, 0.45],
    [0.29, 1.14, 0.06, 0.38, -0.8, -0.45],
    [-0.18, 1.28, 0.09, 0.22, 0.9, 0.32],
    [0.19, 1.29, -0.06, 0.24, -1.4, -0.32],
    [0.05, 1.18, 0.21, 0.32, 0.0, 0.2],
    [-0.05, 1.16, -0.21, 0.32, 3.1, -0.2],
    [0.12, 1.38, 0.04, 0.18, -0.5, -0.2],
    [-0.11, 1.36, 0.05, 0.18, 1.2, 0.2],
    [-0.22, 1.02, -0.11, 0.42, 2.2, 0.4],
    [0.22, 1.03, 0.10, 0.42, -0.3, -0.4],
    [0.02, 1.00, 0.14, 0.45, 0.2, 0.1],
    [-0.01, 1.24, -0.17, 0.28, 2.8, -0.15],
  ];

  const n = spots.length;
  const potInst = new THREE.InstancedMesh(urnGeo, potMat, n);
  const footInst = new THREE.InstancedMesh(footRingGeo, rimMat, n);
  const lipInst = new THREE.InstancedMesh(lipRingGeo, rimMat, n);
  const soilInst = new THREE.InstancedMesh(soilGeo, soilMat, n);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, n);
  const limbInst = new THREE.InstancedMesh(limbGeo, trunkMat, n * limbs.length);
  const bloomInst = new THREE.InstancedMesh(rosetteGeo, bloomMat, n * blossoms.length);
  const stamenInst = new THREE.InstancedMesh(stamenGeo, centerMat, n * blossoms.length);
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, n * leaves.length);

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const baseC = new THREE.Color();

  for (let i = 0; i < n; i++) {
    const [x, z, col] = spots[i];
    const yaw = i * 1.17;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const rotXZ = (lx: number, lz: number): [number, number] => [x + lx * cy + lz * sy, z - lx * sy + lz * cy];

    dummy.position.set(x, 0, z); dummy.rotation.set(0, yaw, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    potInst.setMatrixAt(i, dummy.matrix);
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 0.045, z); dummy.rotation.set(Math.PI / 2, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    footInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 0.562, z); dummy.rotation.set(Math.PI / 2, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    lipInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 0.545, z); dummy.rotation.set(0, yaw, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    soilInst.setMatrixAt(i, dummy.matrix);

    for (let lb = 0; lb < limbs.length; lb++) {
      const [lx, ly, lz, rx, ry, rz] = limbs[lb];
      const [wx, wz] = rotXZ(lx, lz);
      dummy.position.set(wx, ly, wz);
      dummy.rotation.set(rx, yaw + ry, rz);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      limbInst.setMatrixAt(i * limbs.length + lb, dummy.matrix);
    }

    baseC.set(col);
    for (let b = 0; b < blossoms.length; b++) {
      const [bx, by, bz, rx, ry, rz, sc] = blossoms[b];
      const [wx, wz] = rotXZ(bx, bz);
      dummy.position.set(wx, by, wz);
      dummy.rotation.set(rx, yaw + ry, rz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      const idx = i * blossoms.length + b;
      bloomInst.setMatrixAt(idx, dummy.matrix);
      stamenInst.setMatrixAt(idx, dummy.matrix);

      cTmp.copy(baseC);
      const v = ((i * 7 + b * 13) % 5 - 2) * 0.035;
      cTmp.offsetHSL(0, 0.025, v);
      bloomInst.setColorAt(idx, cTmp);
    }

    for (let lf = 0; lf < leaves.length; lf++) {
      const [lx, ly, lz, rx, ry, rz] = leaves[lf];
      const [wx, wz] = rotXZ(lx, lz);
      dummy.position.set(wx, ly, wz);
      dummy.rotation.set(rx, yaw + ry, rz);
      dummy.scale.setScalar(1.08);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i * leaves.length + lf, dummy.matrix);
    }
  }

  for (const inst of [potInst, footInst, lipInst, soilInst, trunkInst, limbInst, bloomInst, stamenInst, leafInst]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.userData.noBatch = true;
    parent.add(inst);
  }
  if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
}

export function populateInstancedFlowerBushes(
  parent: THREE.Group,
  spots: Array<[number, number, string, string]>
): void {
  if (spots.length === 0) return;
  const g1 = new THREE.MeshLambertMaterial({ color: '#2F853B' });
  const g2 = new THREE.MeshLambertMaterial({ color: '#45B04D' });
  const flMat = new THREE.MeshLambertMaterial({ color: '#FFFFFF' });

  const b1Inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.24, 1), g1, spots.length);
  const subParts: Array<[number, number, number, number]> = [
    [0.16, 0.24, 0.06, 0.18],
    [-0.15, 0.20, -0.05, 0.16],
  ];
  const b2Inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), g2, spots.length * subParts.length);
  const flOffsets: Array<[number, number, number, boolean]> = [
    [-0.12, 0.28, 0.18, false],
    [0.08, 0.34, 0.14, true],
    [0.20, 0.26, 0.14, false],
    [-0.02, 0.36, -0.04, true],
  ];
  const flInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.042, 0), flMat, spots.length * flOffsets.length);

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  for (let i = 0; i < spots.length; i++) {
    const [x, z, cA, cB] = spots[i];
    dummy.position.set(x, 0.18, z); dummy.rotation.set(0, i * 0.5, 0); dummy.scale.set(1.25, 0.82, 1.05); dummy.updateMatrix();
    b1Inst.setMatrixAt(i, dummy.matrix);
    for (let s = 0; s < subParts.length; s++) {
      const [ox, oy, oz, r] = subParts[s];
      dummy.position.set(x + ox, oy, z + oz); dummy.rotation.set(0, s, 0); dummy.scale.setScalar(r); dummy.updateMatrix();
      b2Inst.setMatrixAt(i * subParts.length + s, dummy.matrix);
    }
    for (let f = 0; f < flOffsets.length; f++) {
      const [fx, fy, fz, useB] = flOffsets[f];
      dummy.position.set(x + fx, fy, z + fz); dummy.rotation.set(0, f, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      const idx = i * flOffsets.length + f;
      flInst.setMatrixAt(idx, dummy.matrix);
      cTmp.set(useB ? cB : cA);
      flInst.setColorAt(idx, cTmp);
    }
  }
  for (const inst of [b1Inst, b2Inst, flInst]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.userData.noBatch = true;
    parent.add(inst);
  }
  if (flInst.instanceColor) flInst.instanceColor.needsUpdate = true;
}
