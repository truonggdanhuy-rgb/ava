import * as THREE from 'three';

function makeTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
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
// 3. GAME CENTER — GRAND LUXURY PALACE ARCADE (Zero Flicker, Painted Arcade Interiors!)
// ---------------------------------------------------------------------------
export function buildGameCenterBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const brickMat = new THREE.MeshStandardMaterial({
    map: makeBrickTex('#C86248', '#F2D8C0', '#B55139', maxAnisotropy, 4, 2),
    roughness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#FAF2E1', roughness: 0.46 });
  const sandstoneMat = new THREE.MeshStandardMaterial({ color: '#E8D2B5', roughness: 0.65 });
  const domeBlueMat = new THREE.MeshStandardMaterial({
    map: makeStripeTex('#3B78BA', '#1E4C82', maxAnisotropy, 16),
    roughness: 0.34,
    metalness: 0.28,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#F5C451',
    metalness: 0.7,
    roughness: 0.24,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: '#136F5E', roughness: 0.42 });
  const arcadeInteriorMat = new THREE.MeshStandardMaterial({
    map: makeShopInteriorTex('arcade', maxAnisotropy),
    emissive: '#A855F7',
    emissiveIntensity: 0.26,
    roughness: 0.36,
  });
  const glassOverlay = makeGlossyWindowGlassMat();
  const plazaMat = new THREE.MeshStandardMaterial({
    map: makeBrickTex('#E6B993', '#F5E4D0', '#DBAC84', maxAnisotropy, 5, 3),
    roughness: 0.78,
  });

  // Grand two-step terrace with STRICT vertical separation (step1 top=0.11, plaza top=0.21, carpet top=0.25)
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.11, 4.05), sandstoneMat);
  step1.position.set(0, 0.055, 0.05);
  step1.receiveShadow = enableShadows;
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.10, 3.72), plazaMat);
  plaza.position.set(0, 0.16, 0.0);
  plaza.receiveShadow = enableShadows;
  g.add(step1, plaza);

  // Monumental central pavilion (front face strictly at z = 1.00)
  const centerBody = new THREE.Mesh(new THREE.BoxGeometry(3.15, 3.04, 2.70), brickMat);
  centerBody.position.set(0, 1.73, -0.35);
  centerBody.castShadow = enableShadows;
  centerBody.receiveShadow = enableShadows;
  g.add(centerBody);

  // Horizontal molded cornices strictly wider/deeper than walls & pilasters (no z-fighting!)
  const belt1 = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.15, 2.94), trimMat);
  belt1.position.set(0, 1.62, -0.35);
  const belt2 = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.19, 3.04), trimMat);
  belt2.position.set(0, 3.25, -0.35);
  g.add(belt1, belt2);

  // Ornate cream pilasters projecting cleanly ahead of wall face (z = 1.05..1.19)
  for (const px of [-1.42, -0.82, 0.82, 1.42]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.96, 0.16), trimMat);
    pil.position.set(px, 1.73, 1.08);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.24), sandstoneMat);
    base.position.set(px, 0.33, 1.10);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.26), goldMat);
    cap.position.set(px, 3.16, 1.11);
    g.add(pil, base, cap);
  }

  // Two symmetrical grand flanking wings (front face strictly at z = 0.77)
  for (const sx of [-2.12, 2.12]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.48, 2.38), brickMat);
    wing.position.set(sx, 1.45, -0.42);
    wing.castShadow = enableShadows;
    const wBelt = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.13, 2.54), trimMat);
    wBelt.position.set(sx, 1.56, -0.42);
    const wCornice = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.15, 2.62), trimMat);
    wCornice.position.set(sx, 2.69, -0.42);
    const wRoof = new THREE.Mesh(new THREE.ConeGeometry(1.22, 0.96, 4), domeBlueMat);
    wRoof.rotation.y = Math.PI / 4;
    wRoof.scale.set(1.02, 1.0, 1.32);
    wRoof.position.set(sx, 3.24, -0.42);
    wRoof.castShadow = enableShadows;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldMat);
    finial.position.set(sx, 3.76, -0.42);
    g.add(wing, wBelt, wCornice, wRoof, finial);

    // Tall Bakery-quality arched windows showing glowing neon claw machines & prize shelves!
    addBakeryStyleArchedWindow(g, sx, 2.02, 0.78, 0.78, 0.42, '#FAF2E1', arcadeInteriorMat, glassOverlay, {
      showFlowerBox: false,
    });
    addBakeryStyleArchedWindow(g, sx, 0.78, 0.78, 0.92, 0.62, '#FAF2E1', arcadeInteriorMat, glassOverlay, {
      flowerColorA: '#38BDF8',
      flowerColorB: '#F472B6',
    });
    addStripedAwning(g, sx, 1.48, 0.80, 1.24, 0.36, '#136F5E', '#FAF2E1', maxAnisotropy, 6, enableShadows);
  }

  // Semicircular classical pediment crowning front facade + golden star medallion (offset forward!)
  const pediment = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.36, 0.24, 24, 1, false, 0, Math.PI),
    trimMat
  );
  pediment.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  pediment.position.set(0, 3.34, 0.94);
  const med = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), goldMat);
  med.position.set(0, 3.94, 1.16);
  g.add(pediment, med);

  // Monumental ribbed Sapphire-Blue Dome (strictly raised above drum so zero z-fighting!)
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.20, 1.30, 0.58, 24), trimMat);
  drum.position.set(0, 3.60, -0.42);
  const drumRing = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.06, 8, 28), goldMat);
  drumRing.rotation.x = Math.PI / 2;
  drumRing.position.set(0, 3.92, -0.42);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
    domeBlueMat
  );
  dome.position.set(0, 3.90, -0.42);
  dome.castShadow = enableShadows;
  for (let i = 0; i < 8; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.024, 6, 18, Math.PI * 0.5), goldMat);
    rib.rotation.y = (i / 8) * Math.PI * 2;
    rib.position.set(0, 3.90, -0.42);
    g.add(rib);
  }
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.36, 10), arcadeInteriorMat);
  lantern.position.set(0, 5.18, -0.42);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.16, 0.42, 10), goldMat);
  spire.position.set(0, 5.54, -0.42);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
  star.position.set(0, 5.88, -0.42);
  g.add(drum, drumRing, dome, lantern, spire, star);

  // Grand arched emerald-and-gold entrance portico canopy + twin brass columns
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.96, 0.96, 20, 1, true, 0, Math.PI),
    emeraldMat
  );
  canopy.rotation.set(0, Math.PI / 2, Math.PI / 2);
  canopy.position.set(0, 1.32, 1.54);
  const canopyTrim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.045, 8, 22, Math.PI), goldMat);
  canopyTrim.position.set(0, 1.32, 2.02);
  g.add(canopy, canopyTrim);
  for (const cx of [-0.92, 0.92]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.24, 12), goldMat);
    col.position.set(cx, 0.80, 1.96);
    g.add(col);
  }

  // Grand arched glowing arcade entrance doorway + upper transom window (zero coplanar overlap!)
  addBakeryStyleArchedWindow(g, 0, 0.78, 1.01, 1.20, 0.92, '#F5C451', arcadeInteriorMat, glassOverlay, {
    showFlowerBox: false,
  });
  addBakeryStyleArchedWindow(g, 0, 2.08, 1.01, 1.12, 0.44, '#FAF2E1', arcadeInteriorMat, glassOverlay, {
    showFlowerBox: false,
  });

  // Crisp illuminated Vietnamese Marquee Sign strictly in front of pilasters (z=1.28)
  const gcSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.78, 0.64, 0.12),
    new THREE.MeshStandardMaterial({
      map: makeSignboardTex(
        'GAME CENTER',
        'Khu Trò Chơi & Giải Trí',
        '#193561',
        '#F5C451',
        '#FFFDF2',
        '#FDE68A',
        maxAnisotropy
      ),
      roughness: 0.32,
      emissive: '#1E3A8A',
      emissiveIntensity: 0.28,
    })
  );
  gcSign.position.set(0, 2.98, 1.28);
  g.add(gcSign);

  // Festive glowing crystal star trees flanking plaza corners cleanly
  const makeFestiveCone = (x: number, z: number, h: number, r: number, color: string) => {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 14),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.26,
        roughness: 0.28,
        metalness: 0.28,
      })
    );
    cone.position.set(x, h * 0.5 + 0.21, z);
    cone.castShadow = enableShadows;
    const topper = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), goldMat);
    topper.position.set(x, h + 0.32, z);
    g.add(cone, topper);
  };
  makeFestiveCone(2.28, 1.38, 1.32, 0.36, '#C084FC');
  makeFestiveCone(-2.28, 1.38, 1.32, 0.36, '#F472B6');

  // Red carpet welcome runner cleanly raised above plaza top (0.21 + 0.03 = 0.24!)
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.035, 0.96),
    new THREE.MeshStandardMaterial({ color: '#BE123C', roughness: 0.85 })
  );
  carpet.position.set(0, 0.228, 1.54);
  g.add(carpet);

  return g;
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

  // Crisp Vietnamese Signboard cleanly centered BETWEEN cornice (2.26) and awning (1.48)
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.06, 0.46, 0.08),
    new THREE.MeshStandardMaterial({
      map: makeSignboardTex('Tiệm Thú Cưng', 'Pet Care & Toys', '#256F9E', '#FFFDF8', '#FFFFFF', '#E0F2FE', maxAnisotropy),
      roughness: 0.46,
    })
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
// 7. SHOWROOM TỌA KỴ — SLEEK LUXURY GLASS PAVILION (Upgraded!)
// ---------------------------------------------------------------------------
export function buildMountShowroomBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: '#142C38', roughness: 0.34, metalness: 0.38 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.34 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.88, roughness: 0.14 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#F5B73B', metalness: 0.78, roughness: 0.22 });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: '#ECFEFF',
    emissive: '#38BDF8',
    emissiveIntensity: 0.95,
    roughness: 0.14,
  });
  const warmSpotMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FDE68A',
    emissiveIntensity: 0.95,
    roughness: 0.16,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: '#FFE4E6',
    emissive: '#F43F5E',
    emissiveIntensity: 0.85,
    roughness: 0.18,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: '#BAE6FD',
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    metalness: 0.2,
  });
  const glassBayMat = new THREE.MeshStandardMaterial({
    color: '#BAE6FD',
    transparent: true,
    opacity: 0.32,
    roughness: 0.06,
    metalness: 0.35,
    depthWrite: false,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: makeTex(
      256,
      256,
      (ctx) => {
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#F8FAFC' : '#CBD5E1';
            ctx.fillRect(c * 64, r * 64, 64, 64);
          }
        }
      },
      maxAnisotropy,
      3,
      2
    ),
    roughness: 0.22,
    metalness: 0.28,
  });

  // Sculpted luxury retro Vespa scooter (curved fenders, shield, visor, luggage rack, spoked rims!)
  const makeScooter = (color: string, accent: string, scale = 1): THREE.Group => {
    const s = new THREE.Group();
    s.scale.setScalar(scale);
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.38 });
    const accentMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.35, metalness: 0.2 });
    const leather = new THREE.MeshStandardMaterial({ color: '#7C3E18', roughness: 0.58 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.82 });

    // Lower step-through deck floorboard
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.065, 0.32), tireMat);
    deck.position.set(0.05, 0.20, 0);
    const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.35), paint);
    deckTrim.position.set(0.05, 0.175, 0);

    // Curved rounded retro rear engine cowls (signature Vespa silhouette!)
    const rearBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), paint);
    rearBody.scale.set(1.42, 0.82, 0.92);
    rearBody.position.set(-0.22, 0.34, 0);
    for (const sz of [-0.14, 0.14]) {
      const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), accentMat);
      cowl.scale.set(1.4, 0.72, 0.45);
      cowl.position.set(-0.22, 0.32, sz);
      s.add(cowl);
    }

    // Sweeping curved front leg shield & rounded apron
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.54, 14), paint);
    shield.position.set(0.32, 0.44, 0);
    shield.rotation.z = 0.20;
    const shieldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.016, 8, 18, Math.PI), chromeMat);
    shieldTrim.position.set(0.38, 0.45, 0);
    shieldTrim.rotation.y = Math.PI / 2;
    shieldTrim.rotation.x = -0.2;

    // Curved front wheel fender arching cleanly over front tire
    const fender = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      paint
    );
    fender.position.set(0.42, 0.20, 0);
    fender.scale.set(1.05, 0.92, 0.58);

    // Stepped stitched cognac leather seat + chrome rear grab rail
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.28), leather);
    seat.position.set(-0.18, 0.53, 0);
    const seatFront = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.10, 12), leather);
    seatFront.position.set(0.02, 0.53, 0);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.26), leather);
    seatBack.position.set(-0.37, 0.56, 0);
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.02, 0.22), chromeMat);
    rack.position.set(-0.54, 0.50, 0);
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.12), tailLightMat);
    tailLight.position.set(-0.54, 0.36, 0);

    // Steering column, chrome handlebars, grips, round mirrors, headlight bezel & mini windshield!
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.18, 12), paint);
    neck.position.set(0.28, 0.72, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 10), chromeMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0.27, 0.78, 0);
    for (const gz of [-0.26, 0.26]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.10, 8), leather);
      grip.rotation.x = Math.PI / 2;
      grip.position.set(0.27, 0.78, gz);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), chromeMat);
      stalk.position.set(0.28, 0.86, gz * 0.78);
      const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.016, 12), chromeMat);
      mirror.rotation.z = Math.PI / 2;
      mirror.position.set(0.28, 0.94, gz * 0.84);
      s.add(grip, stalk, mirror);
    }
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.08, 14), chromeMat);
    bezel.rotation.z = Math.PI / 2;
    bezel.position.set(0.39, 0.74, 0);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), warmSpotMat);
    lamp.position.set(0.425, 0.74, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.34), visorMat);
    visor.position.set(0.38, 0.92, 0);
    visor.rotation.z = 0.28;

    // Alloy spoked wheels resting flush at y=0
    for (const wx of [-0.36, 0.42]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.048, 10, 20), tireMat);
      w.position.set(wx, 0.188, 0);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), chromeMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(wx, 0.188, 0);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.09, 10), goldMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(wx, 0.188, 0);
      s.add(w, rim, hub);
    }
    // Exhaust pipe peeking neatly at rear right
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.34, 8), chromeMat);
    exhaust.rotation.z = Math.PI / 2 + 0.12;
    exhaust.position.set(-0.36, 0.18, 0.18);

    s.add(deck, deckTrim, rearBody, shield, shieldTrim, fender, seat, seatFront, seatBack, rack, tailLight, neck, bar, bezel, lamp, visor, exhaust);
    return s;
  };

  // Glossy raised showroom apron
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.14, 3.25), floorMat);
  plinth.position.set(0, 0.07, 0.08);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  // Dark back & side architectural wall shell + glowing showroom display plinths
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.05, 2.28, 0.22), darkSlateMat);
  backWall.position.set(0, 1.28, -1.16);
  backWall.castShadow = enableShadows;
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.28, 2.25), darkSlateMat);
  sideL.position.set(-1.92, 1.28, -0.14);
  const sideR = sideL.clone();
  sideR.position.x = 1.92;
  g.add(backWall, sideL, sideR);

  // Subtle illuminated brand strip on interior back wall
  const backGlow = new THREE.Mesh(new THREE.BoxGeometry(3.40, 0.06, 0.04), ledStripMat);
  backGlow.position.set(0, 1.62, -1.03);
  g.add(backGlow);

  // TWO detailed Vespas on circular golden display rings INSIDE panoramic glass showroom!
  for (const [sx, col, acc, rot] of [
    [-0.98, '#2DD4BF', '#FFFFFF', 0.42],
    [0.98, '#FB7185', '#FFF5F7', -0.42],
  ] as const) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.06, 22), darkSlateMat);
    pad.position.set(sx, 0.17, -0.05);
    const padRing = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.018, 6, 24), goldMat);
    padRing.rotation.x = Math.PI / 2;
    padRing.position.set(sx, 0.20, -0.05);
    const sc = makeScooter(col, acc, 0.90);
    sc.position.set(sx, 0.20, -0.05);
    sc.rotation.y = rot;
    g.add(pad, padRing, sc);
  }

  // Panoramic front glass curtain walls & sleek chrome mullions
  const glassFront = new THREE.Mesh(new THREE.BoxGeometry(3.64, 1.96, 0.05), glassBayMat);
  glassFront.position.set(0, 1.12, 0.92);
  g.add(glassFront);
  for (const mx of [-1.75, -0.60, 0.60, 1.75]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.08, 0.11), chromeMat);
    mullion.position.set(mx, 1.16, 0.93);
    g.add(mullion);
  }

  // Sweeping cantilevered wing roof canopy with recessed LED glow strip & warm downlights!
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.64, 0.22, 2.98), whiteMat);
  roof.position.set(0, 2.40, -0.02);
  roof.castShadow = enableShadows;
  const ledBand = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.065, 0.08), ledStripMat);
  ledBand.position.set(0, 2.30, 1.46);
  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.07, 3.02), goldMat);
  goldTrim.position.set(0, 2.54, -0.02);
  g.add(roof, ledBand, goldTrim);

  for (const lx of [-1.25, 0, 1.25]) {
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12), warmSpotMat);
    spot.position.set(lx, 2.28, 1.18);
    g.add(spot);
  }

  // Illuminated Hero Rooftop Turntable showcasing sky-blue flagship Vespa!
  const turntable = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.12, 0.22, 30), darkSlateMat);
  turntable.position.set(0, 2.68, -0.1);
  const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.034, 8, 30), ledStripMat);
  ringGlow.rotation.x = Math.PI / 2;
  ringGlow.position.set(0, 2.77, -0.1);
  const ringGold = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.018, 6, 30), goldMat);
  ringGold.rotation.x = Math.PI / 2;
  ringGold.position.set(0, 2.80, -0.1);
  const heroScooter = makeScooter('#38BDF8', '#FFFFFF', 1.12);
  heroScooter.position.set(0, 2.80, -0.1);
  heroScooter.rotation.y = 0.28;
  g.add(turntable, ringGlow, ringGold, heroScooter);

  // Sleek Beveled Gold-Framed Backlit Glass Marquee Signboard!
  const signTex = makeTex(
    768,
    224,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 768, 224);
      grad.addColorStop(0, '#0B1F2E');
      grad.addColorStop(0.5, '#113A4D');
      grad.addColorStop(1, '#0B1F2E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 768, 224);
      ctx.strokeStyle = '#F5C451';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 748, 204);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, 720, 176);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 62px ${VN_FONT_STACK}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('SHOWROOM TỌA KỴ', 384, 92);

      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(214, 134, 340, 3);

      ctx.font = `700 32px ${VN_FONT_STACK}`;
      ctx.fillStyle = '#FDE68A';
      ctx.fillText('★  Xe Tay Ga  ·  Tọa Kỵ Cao Cấp  ★', 384, 168);
    },
    maxAnisotropy
  );
  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.72, 0.14), goldMat);
  signFrame.position.set(0, 2.04, 1.38);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.82, 0.62),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signFace.position.set(0, 2.04, 1.455);
  g.add(signFrame, signFace);

  // Sleek brass bollards & vertical pennant banners flanking entrance
  for (const fx of [-1.94, 1.94]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 1.70, 8), chromeMat);
    pole.position.set(fx, 0.94, 1.48);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), goldMat);
    finial.position.set(fx, 1.81, 1.48);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.72, 0.03),
      new THREE.MeshStandardMaterial({ color: fx < 0 ? '#0284C7' : '#D97706', roughness: 0.48 })
    );
    flag.position.set(fx + (fx < 0 ? 0.22 : -0.22), 1.36, 1.48);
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

  // Outer stepped circular plaza apron — returned SEPARATELY so players can click & walk right into the plaza!
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.82, 0.056, 36), rimMat);
  apron.position.y = 0.028;
  apron.receiveShadow = enableShadows;

  // Compact open-air tiered stone basin (r = 0.86, NO wrought-iron cage arches!)
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.90, 0.18, 30), stoneMat);
  t1.position.y = 0.14;
  t1.castShadow = enableShadows;
  t1.receiveShadow = enableShadows;
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.22, 26), rimMat);
  t2.position.y = 0.34;
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.07, 26), waterMat);
  basin.position.y = 0.47;
  g.add(t1, t2, basin);

  // Rich, delicate multi-petal flowerbed encircling the open fountain rim!
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const tuft = buildLushFlowerTuft(fPalettes[i % fPalettes.length], i + 1, 0.92 + (i % 2) * 0.12);
    tuft.position.set(Math.cos(a) * 0.78, 0.20, Math.sin(a) * 0.78);
    tuft.rotation.y = a;
    g.add(tuft);
  }

  // Central sculpted fountain spire + animated crystal water jet
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.56, 16), stoneMat);
  spire.position.y = 0.74;
  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.11, 0.15, 16), rimMat);
  topBowl.position.y = 1.00;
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
  waterJet.position.y = 1.26;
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
  const creamMat = new THREE.MeshStandardMaterial({ color: '#FFFDF7', roughness: 0.45 });

  // Properly proportioned to 0.95m Sim height (table top y=0.41m, canopy r=0.52m, seat y=0.22m)
  const tblBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.045, 12), woodMat);
  tblBase.position.y = 0.022;
  const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.38, 8), woodMat);
  tblLeg.position.y = 0.21;
  const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.036, 18), creamMat);
  tblTop.position.y = 0.41;
  tblTop.castShadow = enableShadows;
  g.add(tblBase, tblLeg, tblTop);

  // Neat petite scalloped pastel umbrella canopy
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.16, 8), woodMat);
  pole.position.y = 0.60;
  const canopyMat = new THREE.MeshStandardMaterial({
    map: makeStripeTex(umbrellaColor, stripeColor, maxAnisotropy, 10),
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.22, 14), canopyMat);
  canopy.position.y = 1.18;
  canopy.castShadow = enableShadows;
  g.add(pole, canopy);

  // Two cute Sim-scaled chairs
  for (const sx of [-0.44, 0.44]) {
    const cg = new THREE.Group();
    cg.position.set(sx, 0, 0);
    cg.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.125, 0.034, 12), creamMat);
    seat.position.y = 0.22;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.028), creamMat);
    back.position.set(0, 0.33, -0.11);
    cg.add(seat, back);
    for (const [lx, lz] of [
      [-0.08, -0.08],
      [0.08, -0.08],
      [-0.08, 0.08],
      [0.08, 0.08],
    ]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.22, 6), woodMat);
      l.position.set(lx, 0.11, lz);
      cg.add(l);
    }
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
