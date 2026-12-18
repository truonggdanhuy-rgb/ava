import * as THREE from 'three';
import {
  TOWN_BISTRO_SEATS,
  TOWN_EMPTY_LOTS,
  TownBistroSeat,
  TownEmptyLot,
} from '../types/mysimsTown';

export interface TownSceneHandle {
  group: THREE.Group;
  lampGlowMeshes: THREE.Mesh[];
  lotHighlightRings: Map<string, THREE.Mesh>;
  interactables: THREE.Object3D[];
  dispose: () => void;
}

function makeCanvasTexture(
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
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function tagInteractable(
  obj: THREE.Object3D,
  kind: 'lot' | 'bench' | 'picnic' | 'landmark',
  id: string,
  title: string,
  subtitle: string
) {
  obj.userData.townInteract = { kind, id, title, subtitle };
  obj.traverse((child) => {
    child.userData.townInteract = { kind, id, title, subtitle };
  });
}

function buildFlowerCluster(colors: string[], count: number, spread: number): THREE.Group {
  const g = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: '#4B8E38', roughness: 0.85 });
  const centerMat = new THREE.MeshStandardMaterial({ color: '#F6D85B', roughness: 0.65 });
  const petalGeo = new THREE.SphereGeometry(0.052, 8, 6);
  petalGeo.scale(1, 0.52, 1);

  for (let i = 0; i < count; i++) {
    const fx = (((i * 73) % 100) / 100 - 0.5) * spread;
    const fz = (((i * 137) % 100) / 100 - 0.5) * spread * 0.65;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), stemMat);
    leaf.scale.set(1.2, 0.44, 1.2);
    leaf.position.set(fx, 0.03, fz);
    g.add(leaf);

    const col = colors[i % colors.length];
    const petalMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 });
    const fl = new THREE.Group();
    fl.position.set(fx, 0.085, fz);
    for (let p = 0; p < 4; p++) {
      const a = (p * Math.PI) / 2;
      const pet = new THREE.Mesh(petalGeo, petalMat);
      pet.position.set(Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04);
      fl.add(pet);
    }
    const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), centerMat);
    ctr.position.y = 0.015;
    fl.add(ctr);
    g.add(fl);
  }
  return g;
}

function makeScallopedRoofTileTex(
  baseColor: string,
  darkColor: string,
  highlightColor: string,
  maxAnisotropy: number,
  repX = 4,
  repY = 3
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, 256, 256);
      const rows = 6;
      const cols = 6;
      const rowH = 256 / rows;
      const colW = 256 / cols;
      for (let r = rows - 1; r >= 0; r--) {
        const yTop = r * rowH;
        const shift = r % 2 === 0 ? 0 : colW * 0.5;
        for (let c = -1; c <= cols; c++) {
          const cx = c * colW + shift + colW * 0.5;
          const cy = yTop + rowH * 0.45;
          // Drop shadow under scallop
          ctx.fillStyle = darkColor;
          ctx.beginPath();
          ctx.arc(cx, cy + 5, colW * 0.49, 0, Math.PI, false);
          ctx.lineTo(cx - colW * 0.49, yTop);
          ctx.lineTo(cx + colW * 0.49, yTop);
          ctx.closePath();
          ctx.fill();

          // Main tile face
          ctx.fillStyle = (c + r) % 2 === 0 ? baseColor : highlightColor;
          ctx.beginPath();
          ctx.arc(cx, cy, colW * 0.47, 0, Math.PI, false);
          ctx.lineTo(cx - colW * 0.47, yTop);
          ctx.lineTo(cx + colW * 0.47, yTop);
          ctx.closePath();
          ctx.fill();

          // Subtle ridge highlight
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, colW * 0.36, 0.15, Math.PI - 0.15, false);
          ctx.stroke();
        }
      }
    },
    maxAnisotropy,
    repX,
    repY
  );
}

function makePastelSidingTex(
  stripeA: string,
  stripeB: string,
  trimColor: string,
  maxAnisotropy: number,
  withDots = false
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx) => {
      const cols = 8;
      const cw = 256 / cols;
      for (let i = 0; i < cols; i++) {
        ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
        ctx.fillRect(i * cw, 0, cw + 1, 256);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(i * cw, 0, 3, 256);
      }
      // Subtle horizontal plank joints
      ctx.fillStyle = 'rgba(90, 65, 95, 0.08)';
      for (let y = 32; y < 256; y += 32) {
        ctx.fillRect(0, y, 256, 2);
      }
      if (withDots) {
        ctx.fillStyle = trimColor;
        for (let y = 18; y < 256; y += 36) {
          for (let x = 16; x < 256; x += 36) {
            ctx.beginPath();
            ctx.arc(x + ((y / 36) % 2) * 18, y, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    },
    maxAnisotropy,
    2,
    1
  );
}

function buildAwning(
  width: number,
  depth: number,
  height: number,
  stripes: string[],
  maxAnisotropy: number
): THREE.Group {
  const g = new THREE.Group();
  const tex = makeCanvasTexture(
    256,
    128,
    (ctx) => {
      const sw = 256 / stripes.length;
      stripes.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(i * sw, 0, sw + 1, 128);
      });
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, 110, 256, 18);
    },
    maxAnisotropy
  );

  const geo = new THREE.CylinderGeometry(
    depth * 0.42,
    depth * 0.72,
    width,
    14,
    1,
    false,
    0,
    Math.PI
  );
  geo.rotateZ(Math.PI / 2);
  geo.scale(1, height / (depth * 0.62), 1);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68 });
  const canopy = new THREE.Mesh(geo, mat);
  g.add(canopy);

  // Scalloped front fringe medallions matching stripe colors
  const count = Math.max(4, Math.min(10, stripes.length * 2));
  const rScallop = (width / count) * 0.46;
  for (let i = 0; i < count; i++) {
    const col = stripes[i % stripes.length];
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(rScallop, rScallop, 0.045, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.68 })
    );
    disc.rotation.x = Math.PI / 2;
    const x = -width * 0.5 + (i + 0.5) * (width / count);
    disc.position.set(x, -height * 0.06, depth * 0.69);
    g.add(disc);
  }

  return g;
}

function buildFairyStringLights(width: number, sag: number, bulbCount = 5): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = (t - 0.5) * width;
    const y = -Math.sin(t * Math.PI) * sag;
    pts.push(new THREE.Vector3(x, y, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 16, 0.013, 6, false),
    new THREE.MeshStandardMaterial({ color: '#333C4A', roughness: 0.7 })
  );
  g.add(wire);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#FFF9D6',
    emissive: '#FFE58F',
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  for (let b = 0; b < bulbCount; b++) {
    const t = (b + 0.7) / (bulbCount + 0.4);
    const pos = curve.getPoint(t);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), bulbMat);
    bulb.position.set(pos.x, pos.y - 0.032, pos.z);
    g.add(bulb);
  }
  return g;
}

function buildDownspoutPipe(height: number, pipeColor = '#E7E9F0'): THREE.Group {
  const g = new THREE.Group();
  const pipeMat = new THREE.MeshStandardMaterial({ color: pipeColor, roughness: 0.45, metalness: 0.15 });
  const ringMat = new THREE.MeshStandardMaterial({ color: '#B4BAC8', roughness: 0.45, metalness: 0.35 });

  const mainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, height, 10), pipeMat);
  mainPipe.position.y = height * 0.5;
  g.add(mainPipe);

  // Top & bottom elbow joints
  const topElbow = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.12, 10), ringMat);
  topElbow.position.y = height - 0.04;
  g.add(topElbow);

  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 10), ringMat);
  boot.position.set(0, 0.08, 0.04);
  boot.rotation.x = 0.45;
  g.add(boot);

  for (let ry = 0.55; ry < height - 0.25; ry += 0.9) {
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.045, 10), ringMat);
    clamp.position.y = ry;
    g.add(clamp);
  }
  return g;
}

function buildHangingBasket(flowerColors: string[]): THREE.Group {
  const g = new THREE.Group();
  const chainMat = new THREE.MeshStandardMaterial({ color: '#5D6975', metalness: 0.4, roughness: 0.5 });
  const potMat = new THREE.MeshStandardMaterial({ color: '#A37149', roughness: 0.85 });

  const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6), chainMat);
  hook.position.y = 0.12;
  g.add(hook);

  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.13, 10), potMat);
  basket.position.y = -0.02;
  g.add(basket);

  const foliage = new THREE.Mesh(
    new THREE.SphereGeometry(0.155, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#4E9E44', roughness: 0.82 })
  );
  foliage.scale.set(1.1, 0.72, 1.1);
  foliage.position.y = 0.06;
  g.add(foliage);

  const blooms = buildFlowerCluster(flowerColors, 4, 0.18);
  blooms.scale.setScalar(0.65);
  blooms.position.y = 0.08;
  g.add(blooms);
  return g;
}

function buildDetailedWindow(
  width: number,
  height: number,
  trimMat: THREE.Material,
  glassMat: THREE.Material,
  boxMat: THREE.Material,
  stripes: string[],
  flowerColors: string[],
  maxAnisotropy: number,
  withAwning = true,
  shutterMat?: THREE.Material
): THREE.Group {
  const wg = new THREE.Group();

  // Clear Z-offsets (+0.048 forward from wall plane 0) so frames & shutters never Z-fight
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), trimMat);
  frame.position.z = 0.052;
  wg.add(frame);

  if (shutterMat) {
    const sW = width * 0.23;
    for (const side of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(sW, height - 0.08, 0.045), shutterMat);
      sh.position.set(side * (width * 0.5 + sW * 0.5 + 0.025), 0.01, 0.042);
      wg.add(sh);
    }
  }

  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.065, 0.15), trimMat);
  sill.position.set(0, -height * 0.5 - 0.045, 0.095);
  wg.add(sill);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, height - 0.14, 0.024), glassMat);
  glass.position.z = 0.104;
  wg.add(glass);

  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.038, height - 0.14, 0.024), trimMat);
  mullionV.position.z = 0.124;
  wg.add(mullionV);
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, 0.038, 0.024), trimMat);
  mullionH.position.z = 0.132;
  wg.add(mullionH);

  if (withAwning) {
    const awning = buildAwning(width + 0.16, 0.34, 0.22, stripes, maxAnisotropy);
    awning.position.set(0, height * 0.5 + 0.05, 0.2);
    wg.add(awning);
  }

  const box = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.15, 0.2), boxMat);
  box.position.set(0, -height * 0.5 - 0.175, 0.17);
  wg.add(box);

  const blossoms = buildFlowerCluster(flowerColors, 6, width * 0.72);
  blossoms.position.set(0, -height * 0.5 - 0.085, 0.17);
  wg.add(blossoms);

  return wg;
}

function buildSideBracketSign(
  bgColor: string,
  borderColor: string,
  iconText: string,
  maxAnisotropy: number
): THREE.Group {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: '#393244', metalness: 0.45, roughness: 0.45 });

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.055), ironMat);
  arm.position.set(0.23, 0.22, 0);
  g.add(arm);
  const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 8), ironMat);
  brace.position.set(0.14, 0.12, 0);
  brace.rotation.z = -0.78;
  g.add(brace);

  const tex = makeCanvasTexture(
    192,
    192,
    (ctx) => {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, 192, 192);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 14;
      ctx.strokeRect(8, 8, 176, 176);
      ctx.fillStyle = '#3A2844';
      ctx.font = 'bold 88px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(iconText, 96, 102);
    },
    maxAnisotropy
  );

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.36, 0.36),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 })
  );
  box.position.set(0.32, 0, 0);
  g.add(box);
  return g;
}

function buildParkedBicycle(frameColor: string): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, metalness: 0.42, roughness: 0.35 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#2F3640', roughness: 0.78 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.75, roughness: 0.2 });

  for (const wx of [-0.26, 0.26]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 8, 16), tireMat);
    tire.position.set(wx, 0.18, 0);
    g.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8), chromeMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.18, 0);
    g.add(hub);
  }
  const bar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8), frameMat);
  bar1.rotation.z = Math.PI / 2 - 0.12;
  bar1.position.set(0, 0.34, 0);
  g.add(bar1);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 8), frameMat);
  fork.position.set(0.22, 0.32, 0);
  fork.rotation.z = 0.25;
  g.add(fork);
  const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 8), frameMat);
  seatPost.position.set(-0.14, 0.32, 0);
  seatPost.rotation.z = 0.22;
  g.add(seatPost);
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.04, 0.08),
    new THREE.MeshStandardMaterial({ color: '#E5DCCD', roughness: 0.7 })
  );
  seat.position.set(-0.17, 0.47, 0);
  g.add(seat);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 8), chromeMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0.19, 0.48, 0);
  g.add(handle);
  return g;
}

function buildItalianRestaurant(maxAnisotropy: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();

  // Sunlit Coastal White & Sky-Blue Bistro inspired directly by Screenshot 2 (image_0b5c7122.png):
  // Crisp white stucco facade, arched French windows, open glass double doorway, blue-and-white
  // striped scalloped awnings + angled side awning, lush cascading green ivy foliage, hanging
  // floral baskets, and crisp coastal flat terrace parapet (zero ConeGeometry clipping!).
  const whiteStuccoTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#F7FAFE';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = 'rgba(202, 222, 240, 0.28)';
      for (let y = 32; y < 256; y += 32) {
        ctx.fillRect(0, y, 256, 2);
      }
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(220,235,248,0.22)';
        ctx.fillRect((i * 53) % 240, (i * 89) % 240, 14, 8);
      }
    },
    maxAnisotropy,
    2,
    2
  );

  const wallMat = new THREE.MeshStandardMaterial({ map: whiteStuccoTex, roughness: 0.76 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.48 });
  const coastalBlueMat = new THREE.MeshStandardMaterial({ color: '#1F83E0', roughness: 0.52 });
  const softBlueMat = new THREE.MeshStandardMaterial({ color: '#78BEEF', roughness: 0.56 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#7B4C28', roughness: 0.72 });
  const oakWoodMat = new THREE.MeshStandardMaterial({ color: '#BD7D48', roughness: 0.68 });
  const interiorBlueMat = new THREE.MeshStandardMaterial({
    color: '#1D6FC8',
    emissive: '#0B4991',
    emissiveIntensity: 0.24,
    roughness: 0.55,
  });
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: '#DFF3FF',
    emissive: '#60BDF8',
    emissiveIntensity: 0.26,
    roughness: 0.14,
  });
  const warmLampMat = new THREE.MeshStandardMaterial({
    color: '#FFF6D1',
    emissive: '#FBBF24',
    emissiveIntensity: 0.85,
    roughness: 0.24,
  });

  // 1. Crisp White Stone Base Plinth (kept strictly behind outdoor patio at local z: -1.38..+1.38)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.36, 0.22, 2.76), trimMat);
  plinth.position.set(0, 0.11, 0);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  // 2. Main Single-Volume Coastal Cafe Body
  const cafeBody = new THREE.Mesh(new THREE.BoxGeometry(5.06, 2.26, 2.48), wallMat);
  cafeBody.position.set(0, 1.35, -0.02);
  cafeBody.castShadow = enableShadows;
  cafeBody.receiveShadow = enableShadows;
  g.add(cafeBody);

  // Subtle Vertical White Corner Pilasters (clear +0.025 proud of wall face z=+1.22)
  for (const px of [-2.42, -0.82, 0.82, 2.42]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.26, 0.08), trimMat);
    pilaster.position.set(px, 1.35, 1.24);
    pilaster.castShadow = enableShadows;
    g.add(pilaster);
  }

  // Lower Dado Wainscoting Trim Strip on Left & Right Bays (avoiding center doorway)
  for (const bx of [-1.62, 1.62]) {
    const dadoCap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.08), trimMat);
    dadoCap.position.set(bx, 0.92, 1.25);
    g.add(dadoCap);
  }

  // 3. Arched French Storefront Windows (Left & Right Bays) matching Screenshot 2
  const addArchedCafeWindow = (cx: number) => {
    const wg = new THREE.Group();
    wg.position.set(cx, 1.46, 1.24);

    // Interior deep sky-blue cafe depth + lower window pane
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.84, 0.04), interiorBlueMat);
    back.position.z = 0.02;
    wg.add(back);

    const archFill = new THREE.Mesh(
      new THREE.CircleGeometry(0.58, 18, 0, Math.PI),
      warmGlassMat
    );
    archFill.position.set(0, 0.41, 0.045);
    wg.add(archFill);

    const lowerGlass = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.78, 0.028), warmGlassMat);
    lowerGlass.position.set(0, 0.02, 0.046);
    wg.add(lowerGlass);

    // White arch border ring & vertical/horizontal window mullions
    const archRim = new THREE.Mesh(
      new THREE.RingGeometry(0.53, 0.62, 18, 1, 0, Math.PI),
      trimMat
    );
    archRim.position.set(0, 0.41, 0.068);
    wg.add(archRim);

    const sideFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.06), trimMat);
    sideFrameL.position.set(-0.57, 0.02, 0.055);
    wg.add(sideFrameL);
    const sideFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.06), trimMat);
    sideFrameR.position.set(0.57, 0.02, 0.055);
    wg.add(sideFrameR);

    for (const mx of [-0.18, 0.18]) {
      const mv = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.84, 0.026), trimMat);
      mv.position.set(mx, 0.04, 0.068);
      wg.add(mv);
    }
    const mh = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.042, 0.026), trimMat);
    mh.position.set(0, 0.4, 0.072);
    wg.add(mh);

    // Tiny potted herb on window sill
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.07, 0.16), trimMat);
    sill.position.set(0, -0.42, 0.08);
    wg.add(sill);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.1, 10), oakWoodMat);
    pot.position.set(0.24, -0.34, 0.12);
    wg.add(pot);
    const herb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#5EB83B', roughness: 0.78 })
    );
    herb.position.set(0.24, -0.24, 0.12);
    wg.add(herb);

    g.add(wg);
  };

  addArchedCafeWindow(-1.62);
  addArchedCafeWindow(1.62);

  // 4. Center Open French Double Doorway + Warm Espresso Counter Inside + Wooden Bistro Plaque
  const doorRecess = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.68, 0.08), interiorBlueMat);
  doorRecess.position.set(0, 1.06, 1.23);
  g.add(doorRecess);

  const doorArch = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.68, 18, 1, 0, Math.PI),
    trimMat
  );
  doorArch.position.set(0, 1.64, 1.29);
  g.add(doorArch);

  // Tiny warm counter & bottle shelf inside doorway + hanging amber bulb
  const innerBar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.42, 0.12), oakWoodMat);
  innerBar.position.set(0, 0.56, 1.26);
  g.add(innerBar);
  const innerBulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), warmLampMat);
  innerBulb.position.set(0, 1.48, 1.27);
  g.add(innerBulb);

  // Twin Open Glass-Paned French Doors angled slightly open outward!
  for (const side of [-1, 1]) {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(side * 0.62, 1.02, 1.28);
    doorPivot.rotation.y = side * -0.58;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.42, 0.05), trimMat);
    frame.position.x = -side * 0.23;
    doorPivot.add(frame);

    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.22, 0.065), warmGlassMat);
    pane.position.x = -side * 0.23;
    doorPivot.add(pane);

    const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.075), trimMat);
    midBar.position.set(-side * 0.23, 0.04, 0);
    doorPivot.add(midBar);

    g.add(doorPivot);
  }

  // Rustic Wooden "Bella" Cafe Plaque above the open French doors (Screenshot 2 detail!)
  const plaqueTex = makeCanvasTexture(
    256,
    96,
    (ctx) => {
      ctx.fillStyle = '#8B542C';
      ctx.fillRect(0, 0, 256, 96);
      ctx.strokeStyle = '#EBCBA0';
      ctx.lineWidth = 6;
      drawRoundedRectPath(ctx, 6, 6, 244, 84, 14);
      ctx.stroke();
      ctx.fillStyle = '#FFF9EC';
      ctx.font = 'italic bold 42px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Bella Café', 128, 50);
    },
    maxAnisotropy
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.38, 0.07),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.65 })
  );
  plaque.position.set(0, 1.98, 1.38);
  g.add(plaque);

  // Hanging Floral Baskets flanking the open French doors
  for (const bx of [-0.82, 0.82]) {
    const basket = buildHangingBasket(['#F472B6', '#FACC15', '#FFFFFF']);
    basket.position.set(bx, 1.72, 1.46);
    g.add(basket);
  }

  // 5. Crisp Sky-Blue & White Striped Scalloped Awning + Angled Side Coastal Awning!
  const blueStripes = [
    '#1D88E5',
    '#FFFFFF',
    '#1D88E5',
    '#FFFFFF',
    '#1D88E5',
    '#FFFFFF',
    '#1D88E5',
    '#FFFFFF',
    '#1D88E5',
  ];
  const mainAwning = buildAwning(5.28, 0.72, 0.34, blueStripes, maxAnisotropy);
  mainAwning.position.set(0, 2.28, 1.56);
  g.add(mainAwning);

  const sideAwning = buildAwning(1.56, 0.56, 0.26, ['#1D88E5', '#FFFFFF', '#1D88E5', '#FFFFFF', '#1D88E5'], maxAnisotropy);
  sideAwning.rotation.y = Math.PI / 2;
  sideAwning.position.set(2.74, 2.24, 0.15);
  g.add(sideAwning);

  // 6. Sunlit Cascading Green Ivy Foliage Draped Across Top of Awning (Screenshot 2 signature!)
  const ivyBrightMat = new THREE.MeshStandardMaterial({ color: '#84D645', roughness: 0.78 });
  const ivyMidMat = new THREE.MeshStandardMaterial({ color: '#5EB635', roughness: 0.8 });
  const ivyDeepMat = new THREE.MeshStandardMaterial({ color: '#429228', roughness: 0.82 });
  const ivyMats = [ivyBrightMat, ivyMidMat, ivyDeepMat];

  const ivyPuffs = 26;
  for (let i = 0; i < ivyPuffs; i++) {
    const t = i / (ivyPuffs - 1);
    const ix = -2.42 + t * 4.84;
    const wave = Math.sin(i * 1.9) * 0.08;
    const iy = 2.48 + (i % 3 === 0 ? 0.06 : -0.02) + wave * 0.4;
    const iz = 1.48 + (i % 2 === 0 ? 0.24 : 0.12);
    const r = 0.16 + (i % 3) * 0.045;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 8), ivyMats[i % 3]);
    puff.scale.set(1.18, 0.86, 1.05);
    puff.position.set(ix, iy, iz);
    puff.castShadow = enableShadows;
    g.add(puff);

    // Occasional trailing green vine tendril hanging down over the stripes
    if (i % 2 === 0) {
      const tendril = new THREE.Mesh(new THREE.SphereGeometry(r * 0.72, 8, 6), ivyMats[(i + 1) % 3]);
      tendril.scale.set(0.85, 1.45, 0.85);
      tendril.position.set(ix + 0.05, iy - 0.18, iz + 0.16);
      g.add(tendril);
    }
  }

  // 7. Crisp Sunlit Coastal Terrace Upper Parapet Roof (Clean & Bug-Free — zero ConeGeometry!)
  const corniceBand = new THREE.Mesh(new THREE.BoxGeometry(5.32, 0.14, 2.74), trimMat);
  corniceBand.position.set(0, 2.58, -0.02);
  corniceBand.castShadow = enableShadows;
  g.add(corniceBand);

  const upperParapet = new THREE.Mesh(new THREE.BoxGeometry(4.96, 0.7, 2.42), wallMat);
  upperParapet.position.set(0, 3.0, -0.04);
  upperParapet.castShadow = enableShadows;
  g.add(upperParapet);

  const blueTileRibbon = new THREE.Mesh(new THREE.BoxGeometry(5.04, 0.12, 2.5), coastalBlueMat);
  blueTileRibbon.position.set(0, 3.24, -0.04);
  g.add(blueTileRibbon);

  const roofDeckCap = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 2.66), trimMat);
  roofDeckCap.position.set(0, 3.41, -0.04);
  g.add(roofDeckCap);

  // Coastal White Rooftop Fence Posts & Railings
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(4.96, 0.06, 0.06), trimMat);
  topRail.position.set(0, 3.74, 1.18);
  g.add(topRail);
  for (let px = -2.35; px <= 2.36; px += 0.47) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.3, 0.065), trimMat);
    post.position.set(px, 3.6, 1.18);
    g.add(post);
  }

  // Cute Coastal Rooftop Bracket Lantern on Upper Right Corner (Screenshot 2 detail!)
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), softBlueMat);
  lanternPost.position.set(2.44, 3.62, 1.18);
  g.add(lanternPost);
  const lanternArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.04), softBlueMat);
  lanternArm.position.set(2.6, 3.8, 1.18);
  g.add(lanternArm);
  const lanternShade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.1, 10), softBlueMat);
  lanternShade.position.set(2.72, 3.74, 1.18);
  g.add(lanternShade);
  const lanternOrb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), warmLampMat);
  lanternOrb.position.set(2.72, 3.67, 1.18);
  g.add(lanternOrb);

  // Compact Italian Bistro Pasta Plate Emblem on Left Rooftop Terrace
  const signGroup = new THREE.Group();
  signGroup.position.set(-1.35, 3.48, -0.05);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.4, 0.09, 20), trimMat);
  plate.position.y = 0.05;
  signGroup.add(plate);
  const pasta = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#F3D882', roughness: 0.62 })
  );
  pasta.scale.set(1.05, 0.55, 1.05);
  pasta.position.y = 0.14;
  signGroup.add(pasta);
  const meatballMat = new THREE.MeshStandardMaterial({ color: '#C03B2B', roughness: 0.46 });
  for (const [mx, mz] of [
    [-0.12, 0.08],
    [0.12, -0.06],
    [0.02, 0.13],
  ]) {
    const mb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), meatballMat);
    mb.position.set(mx, 0.28, mz);
    signGroup.add(mb);
  }
  g.add(signGroup);

  // Side Pasta Bracket Sign & Rain Downspout
  const sideSign = buildSideBracketSign('#F4FAFF', '#1F83E0', '🍝', maxAnisotropy);
  sideSign.position.set(-2.58, 2.04, 0.65);
  sideSign.rotation.y = Math.PI;
  g.add(sideSign);

  const pipe = buildDownspoutPipe(3.18, '#E4EEF7');
  pipe.position.set(2.58, 0.22, 1.08);
  g.add(pipe);

  return g;
}

function buildBistroOutdoorPatio(
  seats: TownBistroSeat[],
  maxAnisotropy: number,
  enableShadows: boolean
): { patioGroup: THREE.Group; seatInteractables: THREE.Object3D[] } {
  const patioGroup = new THREE.Group();
  const seatInteractables: THREE.Object3D[] = [];

  // Warm sunlit terracotta tile apron matching Screenshot 2's brick terrace (y = 0.054 flush!)
  const brickPatioTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#E8D6C3';
      ctx.fillRect(0, 0, 256, 256);
      const tones = ['#D98862', '#E5A27B', '#CE7853', '#DF956F'];
      const rows = 4;
      const cols = 4;
      const cw = 256 / cols;
      const ch = 256 / rows;
      for (let r = 0; r < rows; r++) {
        const shift = r % 2 === 0 ? 0 : cw * 0.5;
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = tones[(r * 3 + c + 7) % tones.length];
          drawRoundedRectPath(ctx, c * cw + shift + 4, r * ch + 4, cw - 8, ch - 8, 6);
          ctx.fill();
        }
      }
    },
    maxAnisotropy,
    3.5,
    1.5
  );

  const patioMat = new THREE.MeshStandardMaterial({ map: brickPatioTex, roughness: 0.85 });
  const oakMat = new THREE.MeshStandardMaterial({ color: '#B3733E', roughness: 0.68 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#6E4526', roughness: 0.72 });
  const slateMat = new THREE.MeshStandardMaterial({ color: '#24303F', roughness: 0.85 });
  const whiteMetalMat = new THREE.MeshStandardMaterial({ color: '#F3F6FA', roughness: 0.42, metalness: 0.25 });
  const cupMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3 });

  // Terracotta Patio Floor (world x: -4.75..-1.15, z: -2.96..-1.62, top y = 0.054)
  const patioSlab = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.052, 1.36), patioMat);
  patioSlab.position.set(-2.95, 0.028, -2.29);
  patioSlab.receiveShadow = enableShadows;
  patioGroup.add(patioSlab);

  // Wooden A-Frame Chalkboard Menu Sign next to cafe doorway
  const menuGroup = new THREE.Group();
  menuGroup.position.set(-3.36, 0.054, -2.58);
  menuGroup.rotation.y = 0.22;
  const boardFront = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.03), oakMat);
  boardFront.position.set(0, 0.24, 0.06);
  boardFront.rotation.x = -0.18;
  boardFront.castShadow = enableShadows;
  menuGroup.add(boardFront);
  const chalkFace = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.38), slateMat);
  chalkFace.position.set(0, 0.24, 0.078);
  chalkFace.rotation.x = -0.18;
  menuGroup.add(chalkFace);
  const boardBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.03), oakMat);
  boardBack.position.set(0, 0.24, -0.06);
  boardBack.rotation.x = 0.18;
  menuGroup.add(boardBack);
  patioGroup.add(menuGroup);

  // Potted Olive/Bay Cafe Bushes framing the left & right corners of the patio
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#509C34', roughness: 0.8 });
  for (const px of [-4.52, -1.38]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.2, 10), whiteMetalMat);
    pot.position.set(px, 0.154, -2.6);
    pot.castShadow = enableShadows;
    patioGroup.add(pot);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), shrubMat);
    bush.position.set(px, 0.38, -2.6);
    bush.castShadow = enableShadows;
    patioGroup.add(bush);
  }

  // Two Square Cafe Tables (Left at x=-3.87, Right at x=-2.03, z=-2.18)
  for (const tx of [-3.87, -2.03]) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0.054, -2.18);

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.38, 10), whiteMetalMat);
    ped.position.y = 0.19;
    ped.castShadow = enableShadows;
    tg.add(ped);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.28), whiteMetalMat);
    foot.position.y = 0.015;
    tg.add(foot);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.42), oakMat);
    top.position.y = 0.39;
    top.castShadow = enableShadows;
    top.receiveShadow = enableShadows;
    tg.add(top);

    // Cute espresso cup & saucer on table
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.016, 10), cupMat);
    saucer.position.set(-0.07, 0.42, 0.05);
    tg.add(saucer);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.048, 10), cupMat);
    cup.position.set(-0.07, 0.45, 0.05);
    tg.add(cup);

    patioGroup.add(tg);
  }

  // Four Sittable Wooden Bistro Chairs (matching TOWN_BISTRO_SEATS exact positions & yaws!)
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  for (const seat of seats) {
    const cg = new THREE.Group();
    cg.position.set(seat.x, 0.054, seat.z);
    cg.rotation.y = seat.yaw;

    // Seat height relative to patio y=0.054 -> world seat top = 0.054 + 0.198 = 0.252!
    const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.038, 0.26), oakMat);
    seatPlank.position.set(0, 0.18, 0);
    seatPlank.castShadow = enableShadows;
    cg.add(seatPlank);

    for (const [lx, lz] of [
      [-0.1, -0.09],
      [0.1, -0.09],
      [-0.1, 0.09],
      [0.1, 0.09],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.18, 6), darkWoodMat);
      leg.position.set(lx, 0.09, lz);
      cg.add(leg);
    }

    // Slatted wooden chair backrest (behind local -Z so Sim sitting facing +Z leans cleanly against it!)
    for (const px of [-0.105, 0.105]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.34, 0.032), darkWoodMat);
      post.position.set(px, 0.34, -0.115);
      post.rotation.x = -0.08;
      cg.add(post);
    }
    for (const ry of [0.3, 0.44]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.025), oakMat);
      rail.position.set(0, ry, -0.12);
      rail.rotation.x = -0.08;
      cg.add(rail);
    }

    // Generous invisible tap target so clicking the chair is super effortless
    const clickPad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.42), hitMat);
    clickPad.position.set(0, 0.28, 0);
    cg.add(clickPad);

    tagInteractable(cg, 'bench', seat.id, seat.title, seat.subtitle);
    cg.userData.benchSeat = seat;
    cg.traverse((child) => {
      child.userData.benchSeat = seat;
    });

    patioGroup.add(cg);
    seatInteractables.push(cg);
  }

  return { patioGroup, seatInteractables };
}

function buildShoppingMall(maxAnisotropy: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();

  // Twin Pastel Candy Boutique Wings with strictly non-overlapping bounds (ZERO Z-fighting flicker!)
  const pinkWallTex = makePastelSidingTex('#F6CBE6', '#FDF5FA', '#E5B0DC', maxAnisotropy, true);
  const mintWallTex = makePastelSidingTex('#BAE9E0', '#FDF9F2', '#F8A8C8', maxAnisotropy, true);

  const pinkWallMat = new THREE.MeshStandardMaterial({ map: pinkWallTex, roughness: 0.78 });
  const mintWallMat = new THREE.MeshStandardMaterial({ map: mintWallTex, roughness: 0.78 });
  const creamTrimMat = new THREE.MeshStandardMaterial({ color: '#FFFDF9', roughness: 0.56 });
  const purpleTrimMat = new THREE.MeshStandardMaterial({ color: '#9D68C8', roughness: 0.58 });
  const roseTrimMat = new THREE.MeshStandardMaterial({ color: '#EC8AB2', roughness: 0.58 });
  const butterRoofMat = new THREE.MeshStandardMaterial({ color: '#F5DF89', roughness: 0.62 });
  const shutterPinkMat = new THREE.MeshStandardMaterial({ color: '#E8A5CE', roughness: 0.66 });
  const shutterMintMat = new THREE.MeshStandardMaterial({ color: '#95D6CC', roughness: 0.66 });
  const glassWarmMat = new THREE.MeshStandardMaterial({
    color: '#FFF1C9',
    emissive: '#FBBF24',
    emissiveIntensity: 0.36,
    roughness: 0.14,
  });
  const glassWindowMat = new THREE.MeshStandardMaterial({
    color: '#C7ECFC',
    emissive: '#60A5FA',
    emissiveIntensity: 0.22,
    roughness: 0.15,
  });

  // 1. Plinth stops cleanly at z = +1.42 so steps in front (z = 1.44..1.94) never intersect!
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.16, 0.22, 3.16), creamTrimMat);
  plinth.position.set(0, 0.11, -0.16);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  for (const sx of [-1.26, 1.26]) {
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 0.22), creamTrimMat);
    s2.position.set(sx, 0.07, 1.56);
    g.add(s2);
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.26), roseTrimMat);
    s1.position.set(sx, 0.04, 1.82);
    g.add(s1);
  }
  // Welcome Mat sits cleanly above cobblestone top (y = 0.098 > 0.054)
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.024, 0.36),
    new THREE.MeshStandardMaterial({ color: '#94B8EB', roughness: 0.8 })
  );
  welcomeMat.position.set(1.26, 0.098, 2.2);
  g.add(welcomeMat);

  // 2. Twin Wings + Recessed Central Cream Connector (clean >= 0.16 X-gap -> zero wing overlap!)
  const centerSpine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.12, 2.52), creamTrimMat);
  centerSpine.position.set(0, 1.78, -0.2);
  g.add(centerSpine);

  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(2.22, 3.22, 2.84), pinkWallMat);
  leftWing.position.set(-1.26, 1.83, -0.16);
  leftWing.castShadow = enableShadows;
  leftWing.receiveShadow = enableShadows;
  g.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(2.24, 3.22, 2.84), mintWallMat);
  rightWing.position.set(1.26, 1.83, -0.16);
  rightWing.castShadow = enableShadows;
  rightWing.receiveShadow = enableShadows;
  g.add(rightWing);

  // Strictly non-overlapping Horizontal Moldings (clear vertical & center X gaps!)
  for (const [wx, wW, trimM] of [
    [-1.26, 2.34, purpleTrimMat],
    [1.26, 2.36, roseTrimMat],
  ] as Array<[number, number, THREE.Material]>) {
    // midLedge y: 1.83..1.95
    const midLedge = new THREE.Mesh(new THREE.BoxGeometry(wW, 0.12, 2.98), trimM);
    midLedge.position.set(wx, 1.89, -0.16);
    g.add(midLedge);

    // creamBelt y: 1.98..2.05 (0.03 vertical clearance above midLedge!)
    const creamBelt = new THREE.Mesh(new THREE.BoxGeometry(wW - 0.04, 0.07, 2.92), creamTrimMat);
    creamBelt.position.set(wx, 2.015, -0.16);
    g.add(creamBelt);

    // topLedge y: 3.47..3.61 (clear above wall top 3.44!)
    const topLedge = new THREE.Mesh(new THREE.BoxGeometry(wW + 0.06, 0.14, 3.02), trimM);
    topLedge.position.set(wx, 3.54, -0.16);
    g.add(topLedge);
  }

  // 3. Large Glowing 1F Showcase Windows (every layer shifted clearly forward of front face z=1.26)
  const leftShopFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.22, 0.08), creamTrimMat);
  leftShopFrame.position.set(-1.26, 0.94, 1.31);
  g.add(leftShopFrame);
  const leftShopGlass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.04, 0.03), glassWarmMat);
  leftShopGlass.position.set(-1.26, 0.94, 1.368);
  g.add(leftShopGlass);
  const leftDoorBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.04, 0.03), roseTrimMat);
  leftDoorBar.position.set(-0.92, 0.94, 1.398);
  g.add(leftDoorBar);
  const leftAwning = buildAwning(
    1.88,
    0.5,
    0.26,
    ['#BA50A5', '#FFFFFF', '#BA50A5', '#88B4E7', '#FFFFFF'],
    maxAnisotropy
  );
  leftAwning.position.set(-1.26, 1.7, 1.56);
  g.add(leftAwning);

  const rightShopFrame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.22, 0.08), creamTrimMat);
  rightShopFrame.position.set(1.26, 0.94, 1.31);
  g.add(rightShopFrame);
  const rightShopGlass = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.04, 0.03), glassWarmMat);
  rightShopGlass.position.set(1.26, 0.94, 1.368);
  g.add(rightShopGlass);
  for (const dx of [1.04, 1.48]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.04, 0.03), creamTrimMat);
    mullion.position.set(dx, 0.94, 1.398);
    g.add(mullion);
  }
  const rightAwning = buildAwning(
    1.94,
    0.5,
    0.26,
    ['#F593B4', '#FFFFFF', '#F593B4', '#FFFFFF', '#F593B4', '#FFFFFF'],
    maxAnisotropy
  );
  rightAwning.position.set(1.26, 1.7, 1.56);
  g.add(rightAwning);

  // 4. Shuttered 2F Windows (wall front z = 1.26)
  const pinkWindowStripes = ['#A3BCEB', '#FFFFFF', '#A3BCEB', '#FFFFFF'];
  const mintWindowStripes = ['#F596B6', '#FFFFFF', '#F596B6', '#FFFFFF'];
  for (const wx of [-1.72, -0.82]) {
    const win = buildDetailedWindow(
      0.52,
      0.64,
      creamTrimMat,
      glassWindowMat,
      creamTrimMat,
      pinkWindowStripes,
      ['#C06AE0', '#EC6D92', '#FFFFFF'],
      maxAnisotropy,
      true,
      shutterPinkMat
    );
    win.position.set(wx, 2.74, 1.27);
    g.add(win);
  }
  for (const wx of [0.8, 1.72]) {
    const win = buildDetailedWindow(
      0.52,
      0.64,
      creamTrimMat,
      glassWindowMat,
      creamTrimMat,
      mintWindowStripes,
      ['#F48FB1', '#FFFFFF', '#FDE047'],
      maxAnisotropy,
      true,
      shutterMintMat
    );
    win.position.set(wx, 2.74, 1.27);
    g.add(win);
  }

  // 5. Pipes, Fairy Lights, Hanging Side Signs, Pastel Pot
  for (const px of [0, 2.42]) {
    const pipe = buildDownspoutPipe(3.3, '#EAECEF');
    pipe.position.set(px, 0.22, 1.32);
    g.add(pipe);
  }
  const fairyL = buildFairyStringLights(1.48, 0.12, 5);
  fairyL.position.set(-1.26, 1.96, 1.52);
  g.add(fairyL);
  const fairyR = buildFairyStringLights(1.52, 0.12, 5);
  fairyR.position.set(1.26, 1.96, 1.52);
  g.add(fairyR);

  const sideSignCenter = buildSideBracketSign('#FFF7FA', '#EC8AB2', '🛍', maxAnisotropy);
  sideSignCenter.position.set(-0.08, 2.34, 1.44);
  sideSignCenter.rotation.y = -Math.PI / 2;
  g.add(sideSignCenter);

  const sideSignLeft = buildSideBracketSign('#F6F0FF', '#9D68C8', '🎀', maxAnisotropy);
  sideSignLeft.position.set(-2.42, 2.48, 0.52);
  sideSignLeft.rotation.y = Math.PI;
  g.add(sideSignLeft);

  const potTreePot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.1, 0.22, 10),
    purpleTrimMat
  );
  potTreePot.position.set(0, 0.33, 1.34);
  g.add(potTreePot);
  const potTreeBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#45A049', roughness: 0.78 })
  );
  potTreeBall.position.set(0, 0.62, 1.34);
  g.add(potTreeBall);

  // 6. Clean Rooftop Terrace Boxes (seated cleanly above topLedge top y=3.61!) + Marquee
  const leftRoofBox = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.4, 1.54), butterRoofMat);
  leftRoofBox.position.set(-1.26, 3.82, -0.35);
  g.add(leftRoofBox);
  const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.34, 14), creamTrimMat);
  domeBase.position.set(-1.26, 4.2, -0.35);
  g.add(domeBase);
  const domeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), roseTrimMat);
  domeOrb.position.set(-1.26, 4.48, -0.35);
  g.add(domeOrb);

  const rightRoofBox = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.42, 1.54), butterRoofMat);
  rightRoofBox.position.set(1.26, 3.83, -0.35);
  g.add(rightRoofBox);

  const signTex = makeCanvasTexture(
    640,
    208,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 640, 208);
      grad.addColorStop(0, '#5E328A');
      grad.addColorStop(0.5, '#8B48B8');
      grad.addColorStop(1, '#5E328A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 208);

      ctx.strokeStyle = '#FCD34D';
      ctx.lineWidth = 10;
      drawRoundedRectPath(ctx, 10, 10, 620, 188, 22);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 66px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SHOPPING', 320, 74);

      ctx.fillStyle = '#FDE047';
      drawRoundedRectPath(ctx, 145, 122, 350, 50, 25);
      ctx.fill();

      ctx.fillStyle = '#4C1D95';
      ctx.font = '900 29px sans-serif';
      ctx.fillText('COMING SOON', 320, 148);
    },
    maxAnisotropy
  );

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.88, 0.14), purpleTrimMat);
  signBack.position.set(0, 4.06, 1.04);
  signBack.castShadow = enableShadows;
  g.add(signBack);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.48, 0.76),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signFace.position.set(0, 4.06, 1.12);
  g.add(signFace);

  return g;
}

function buildDanceClubBuilding(maxAnisotropy: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();

  // Dynamic L-shaped Dance Studio ("VŨ ĐẠO") — NOT boxy! Features a cantilevered trapezoidal
  // 2F bay window jutting forward ("góc bung cửa sổ ra"), a panoramic corner glass loft,
  // stepped facade volumes, and mathematically exact ExtrudeGeometry slanted studio roofs.
  const wallTex = makePastelSidingTex('#DCEFFE', '#FFFFFF', '#76BEF8', maxAnisotropy, false);
  const roofTex = makeScallopedRoofTileTex('#4B9BE0', '#2D6DA6', '#72BAF2', maxAnisotropy, 5, 3);

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.48 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#D7E5F4', roughness: 0.7 });
  const skyBlueMat = new THREE.MeshStandardMaterial({ color: '#2782D8', roughness: 0.48 });
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.62 });
  const studioGlowMat = new THREE.MeshStandardMaterial({
    color: '#D8F3FF',
    emissive: '#38BDF8',
    emissiveIntensity: 0.36,
    roughness: 0.14,
  });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFF4CE',
    emissive: '#FBBF24',
    emissiveIntensity: 0.36,
    roughness: 0.16,
  });
  const speakerMat = new THREE.MeshStandardMaterial({ color: '#243449', roughness: 0.56 });
  const neonCyanMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#0EA5E9',
    emissiveIntensity: 0.78,
    roughness: 0.22,
  });

  // 1. Stepped L-Shaped Base Plinth & Carpeted Entry
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.22, 3.36), stoneMat);
  plinth.position.set(0, 0.11, -0.05);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  const entryStep = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 0.34), trimMat);
  entryStep.position.set(0.15, 0.06, 1.8);
  g.add(entryStep);

  const blueCarpet = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.03, 0.42), skyBlueMat);
  blueCarpet.position.set(0.15, 0.132, 1.76);
  g.add(blueCarpet);

  // 2. Stepped Dual-Mass Architecture (Taller Left Studio Tower + Recessed Right Lobby Wing)
  const leftTower = new THREE.Mesh(new THREE.BoxGeometry(2.14, 3.22, 2.38), wallMat);
  leftTower.position.set(-0.78, 1.83, -0.14);
  leftTower.castShadow = enableShadows;
  leftTower.receiveShadow = enableShadows;
  g.add(leftTower);

  const rightLobby1F = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.66, 2.12), wallMat);
  rightLobby1F.position.set(1.1, 1.05, -0.22);
  rightLobby1F.castShadow = enableShadows;
  rightLobby1F.receiveShadow = enableShadows;
  g.add(rightLobby1F);

  // Ground-Floor Entrance Columns + Glowing Double Studio Doors + Striped Awning
  for (const px of [-0.52, 0.82]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.64, 0.24), trimMat);
    col.position.set(px, 1.04, 1.12);
    col.castShadow = enableShadows;
    g.add(col);
  }
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.38, 0.05), studioGlowMat);
  doorGlass.position.set(0.15, 0.91, 1.08);
  g.add(doorGlass);
  const doorBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.38, 0.07), skyBlueMat);
  doorBar.position.set(0.15, 0.91, 1.1);
  g.add(doorBar);

  const clubAwning = buildAwning(
    1.56,
    0.5,
    0.25,
    ['#3B96E0', '#FFFFFF', '#0EA5E9', '#FFFFFF', '#3B96E0'],
    maxAnisotropy
  );
  clubAwning.position.set(0.15, 1.76, 1.36);
  g.add(clubAwning);

  // 1F Left Side Studio Window
  const left1FWin = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.88, 0.08), trimMat);
  left1FWin.position.set(-1.26, 1.06, 1.08);
  g.add(left1FWin);
  const left1FGlass = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.72, 0.04), warmGlowMat);
  left1FGlass.position.set(-1.26, 1.06, 1.11);
  g.add(left1FGlass);

  // 3. SIGNATURE "GÓC BUNG CỬA SỔ RA" #1: 2F Cantilevered Trapezoidal Bay Window jutting forward!
  const bayGroup = new THREE.Group();
  bayGroup.position.set(-0.78, 2.26, 1.05);

  const bayShape = new THREE.Shape();
  bayShape.moveTo(-0.72, 0);
  bayShape.lineTo(0.72, 0);
  bayShape.lineTo(0.46, 0.56);
  bayShape.lineTo(-0.46, 0.56);
  bayShape.closePath();

  const bayFloorGeo = new THREE.ExtrudeGeometry(bayShape, { depth: 0.1, bevelEnabled: false });
  bayFloorGeo.rotateX(Math.PI / 2);
  const bayFloor = new THREE.Mesh(bayFloorGeo, trimMat);
  bayFloor.position.y = 0.06;
  bayFloor.castShadow = enableShadows;
  bayGroup.add(bayFloor);

  // Sculpted Under-Bay Corbel Brackets supporting the cantilever
  for (const bx of [-0.46, 0.46]) {
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.42), skyBlueMat);
    corbel.position.set(bx, -0.1, 0.2);
    corbel.rotation.x = 0.45;
    bayGroup.add(corbel);
  }

  // Bay Center & Angled Side Glass Panels + Neon Frame Mullions
  const bayCenterGlass = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.05), studioGlowMat);
  bayCenterGlass.position.set(0, 0.46, 0.52);
  bayGroup.add(bayCenterGlass);
  const bayTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.08), trimMat);
  bayTopBar.position.set(0, 0.87, 0.52);
  bayGroup.add(bayTopBar);

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.84, 0.08), trimMat);
    post.position.set(side * 0.46, 0.46, 0.54);
    bayGroup.add(post);

    const sidePane = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.78, 0.05), warmGlowMat);
    sidePane.position.set(side * 0.58, 0.46, 0.28);
    sidePane.rotation.y = side * -1.14;
    bayGroup.add(sidePane);
  }

  // Trapezoidal Bay Window Roof Hood (cleanly matched to bayShape!)
  const bayHoodGeo = new THREE.ExtrudeGeometry(bayShape, { depth: 0.14, bevelEnabled: false });
  bayHoodGeo.rotateX(Math.PI / 2);
  const bayHood = new THREE.Mesh(bayHoodGeo, roofMat);
  bayHood.scale.set(1.08, 1.0, 1.08);
  bayHood.position.y = 1.02;
  bayHood.castShadow = enableShadows;
  bayGroup.add(bayHood);
  g.add(bayGroup);

  // 4. SIGNATURE "GÓC BUNG CỬA SỔ RA" #2: 2F Cantilevered Corner Glass Dance Showcase!
  const cornerFloor = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 2.26), trimMat);
  cornerFloor.position.set(1.14, 1.94, -0.02);
  cornerFloor.castShadow = enableShadows;
  g.add(cornerFloor);

  const cornerBackWall = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.24, 0.2), wallMat);
  cornerBackWall.position.set(1.12, 2.6, -1.04);
  g.add(cornerBackWall);

  // Glowing Interior Rehearsal Loft Block jutting right out to front-right corner!
  const cornerGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.08, 1.88), studioGlowMat);
  cornerGlass.position.set(1.14, 2.54, 0.04);
  g.add(cornerGlass);

  for (const [cx, cz] of [
    [0.42, 1.06],
    [1.18, 1.06],
    [1.96, 1.06],
    [1.96, 0.0],
    [1.96, -0.98],
  ]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.24, 0.085), trimMat);
    mullion.position.set(cx, 2.6, cz);
    g.add(mullion);
  }
  const cornerRail = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.24, 0.14), skyBlueMat);
  cornerRail.position.set(1.18, 2.1, 1.08);
  g.add(cornerRail);

  // 5. Mathematically Exact Sloped Extruded Roofs (Zero ConeGeometry Clipping!)
  const makePitchedRoof = (w: number, d: number, rise: number) => {
    const s = new THREE.Shape();
    s.moveTo(-d * 0.5, 0);
    s.lineTo(d * 0.5, 0);
    s.lineTo(d * 0.5, rise * 0.24);
    s.lineTo(-d * 0.2, rise);
    s.lineTo(-d * 0.5, rise * 0.55);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-w * 0.5, 0, 0);
    return geo;
  };

  const towerRoof = new THREE.Mesh(makePitchedRoof(2.38, 2.64, 0.68), roofMat);
  towerRoof.position.set(-0.78, 3.44, -0.14);
  towerRoof.castShadow = enableShadows;
  g.add(towerRoof);

  const cornerRoof = new THREE.Mesh(makePitchedRoof(1.86, 2.38, 0.44), roofMat);
  cornerRoof.position.set(1.14, 3.22, -0.02);
  cornerRoof.castShadow = enableShadows;
  g.add(cornerRoof);

  // 6. Bright "VŨ ĐẠO" Neon Marquee perched cleanly above Studio Roof
  for (const tx of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.52, 8), trimMat);
    post.position.set(tx, 3.68, 0.68);
    g.add(post);
  }

  const vuDaoTex = makeCanvasTexture(
    768,
    256,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 768, 256);
      grad.addColorStop(0, '#0F3675');
      grad.addColorStop(0.5, '#2272D4');
      grad.addColorStop(1, '#0F3675');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 768, 256);

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 12;
      drawRoundedRectPath(ctx, 12, 12, 744, 232, 26);
      ctx.stroke();

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 5;
      drawRoundedRectPath(ctx, 26, 26, 716, 204, 18);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 16;
      ctx.font = '900 108px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VŨ ĐẠO', 384, 128);
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold 48px sans-serif';
      ctx.fillText('★', 92, 128);
      ctx.fillText('★', 676, 128);
    },
    maxAnisotropy
  );

  const roofSignHousing = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.96, 0.14), skyBlueMat);
  roofSignHousing.position.set(0, 4.22, 0.68);
  roofSignHousing.castShadow = enableShadows;
  g.add(roofSignHousing);
  const roofSignFront = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 0.82),
    new THREE.MeshBasicMaterial({ map: vuDaoTex })
  );
  roofSignFront.position.set(0, 4.22, 0.76);
  g.add(roofSignFront);
  const roofSignBack = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 0.82),
    new THREE.MeshBasicMaterial({ map: vuDaoTex })
  );
  roofSignBack.rotation.y = Math.PI;
  roofSignBack.position.set(0, 4.22, 0.6);
  g.add(roofSignBack);

  // 7. Dance Studio Accents: Neon Side Note Sign, Speakers, Fairy Lights, Downspout
  const pipe = buildDownspoutPipe(3.15, '#E2EEFA');
  pipe.position.set(-1.86, 0.22, 1.04);
  g.add(pipe);

  const fairy = buildFairyStringLights(1.42, 0.12, 5);
  fairy.position.set(0.15, 1.54, 1.38);
  g.add(fairy);

  const musicSign = buildSideBracketSign('#EFF8FF', '#3B96E0', '🎵', maxAnisotropy);
  musicSign.position.set(2.02, 2.08, 0.56);
  g.add(musicSign);

  for (const sx of [-0.76, 1.06]) {
    const spk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.26), speakerMat);
    spk.position.set(sx, 0.48, 1.24);
    g.add(spk);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 14), neonCyanMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(sx, 0.42, 1.38);
    g.add(ring);
  }

  return g;
}

function buildAppleTreeMonument(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();

  const brickMat = new THREE.MeshStandardMaterial({ color: '#D78452', roughness: 0.8 });
  const ringRadius = 1.66;
  const brickCount = 24;
  for (let i = 0; i < brickCount; i++) {
    const a = (i / brickCount) * Math.PI * 2;
    const brick = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.4), brickMat);
    brick.position.set(Math.cos(a) * ringRadius, 0.09, Math.sin(a) * ringRadius);
    brick.rotation.y = -a + Math.PI / 2;
    brick.castShadow = enableShadows;
    brick.receiveShadow = enableShadows;
    g.add(brick);
  }

  const mossTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#537C35';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#73A648';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      for (let r = 28; r <= 108; r += 26) {
        ctx.beginPath();
        ctx.arc(128, 128, r, 0, Math.PI * 1.65);
        ctx.stroke();
      }
    },
    maxAnisotropy
  );
  const mossDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 0.12, 28),
    new THREE.MeshStandardMaterial({ map: mossTex, roughness: 0.9 })
  );
  mossDisc.position.y = 0.06;
  mossDisc.receiveShadow = enableShadows;
  g.add(mossDisc);

  const barkTex = makeCanvasTexture(
    128,
    256,
    (ctx) => {
      ctx.fillStyle = '#8C6A48';
      ctx.fillRect(0, 0, 128, 256);
      ctx.fillStyle = '#6A4C30';
      for (let x = 6; x < 128; x += 18) {
        ctx.fillRect(x, 0, 5, 256);
      }
    },
    maxAnisotropy
  );
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.88 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 1.54, 12), barkMat);
  trunk.position.y = 0.88;
  trunk.castShadow = enableShadows;
  g.add(trunk);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 0.56, 8), barkMat);
    root.position.set(Math.cos(a) * 0.34, 0.28, Math.sin(a) * 0.34);
    root.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
    g.add(root);
  }

  const branchL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 10), barkMat);
  branchL.position.set(-0.34, 1.66, 0.15);
  branchL.rotation.z = 0.58;
  g.add(branchL);

  const branchR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 10), barkMat);
  branchR.position.set(0.36, 1.68, -0.1);
  branchR.rotation.z = -0.52;
  g.add(branchR);

  const leafTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#4CA93D';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#5FC14D' : '#3C8E2F';
        const lx = (i * 67) % 256;
        const ly = (i * 113) % 256;
        ctx.beginPath();
        ctx.arc(lx, ly, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy,
    2,
    2
  );
  const canopyMat = new THREE.MeshStandardMaterial({ map: leafTex, roughness: 0.78 });

  const lobes: Array<[number, number, number, number]> = [
    [0, 2.6, 0, 1.26],
    [-0.86, 2.3, 0.35, 0.92],
    [0.82, 2.35, 0.32, 0.95],
    [0.1, 2.38, -0.82, 0.96],
    [-0.18, 2.88, 0.38, 0.88],
  ];
  for (const [cx, cy, cz, r] of lobes) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), canopyMat);
    puff.scale.set(1.05, 0.86, 1.05);
    puff.position.set(cx, cy, cz);
    puff.castShadow = enableShadows;
    puff.receiveShadow = enableShadows;
    g.add(puff);
  }

  const appleMat = new THREE.MeshStandardMaterial({ color: '#D63232', roughness: 0.28 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#614127', roughness: 0.85 });
  const appleSpots: Array<[number, number, number]> = [
    [0.95, 2.35, 0.88],
    [1.12, 2.7, 0.42],
    [-0.88, 2.1, 0.95],
    [0.38, 2.02, 1.05],
    [-0.3, 2.72, 1.02],
  ];
  for (const [ax, ay, az] of appleSpots) {
    const app = new THREE.Group();
    app.position.set(ax, ay, az);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), appleMat);
    body.scale.set(1.06, 0.96, 1.06);
    app.add(body);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.1, 6), stemMat);
    st.position.y = 0.21;
    app.add(st);
    g.add(app);
  }

  return g;
}

function buildPicnicBlanketSet(maxAnisotropy: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();

  const blanketTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#E89BC4';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#F5CEE2';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, 228, 228);

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(128, 28);
      ctx.lineTo(228, 128);
      ctx.lineTo(128, 228);
      ctx.lineTo(28, 128);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#F3B8D8';
      ctx.beginPath();
      ctx.arc(128, 128, 26, 0, Math.PI * 2);
      ctx.fill();
    },
    maxAnisotropy
  );

  // Cozy miniature picnic mat (1.42m x 1.42m, top at y = 0.045)
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.03, 1.42),
    new THREE.MeshStandardMaterial({ map: blanketTex, roughness: 0.88 })
  );
  matMesh.position.y = 0.03;
  matMesh.receiveShadow = enableShadows;
  g.add(matMesh);

  const potMat = new THREE.MeshStandardMaterial({ color: '#E8CE52', roughness: 0.38 });
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), potMat);
  pot.scale.set(1.05, 0.86, 1.05);
  pot.position.set(0.04, 0.12, -0.03);
  g.add(pot);

  const cupMat = new THREE.MeshStandardMaterial({ color: '#EDE9D7', roughness: 0.35 });
  for (const [cx, cz] of [
    [-0.14, 0.12],
    [0.02, 0.19],
    [0.16, 0.11],
  ]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.06, 12), cupMat);
    cup.position.set(cx, 0.075, cz);
    g.add(cup);
  }

  return g;
}

function buildCurvedHedgeAndBench(
  maxAnisotropy: number,
  enableShadows: boolean
): { hedgeGroup: THREE.Group; benchGroup: THREE.Group } {
  const hedgeGroup = new THREE.Group();
  const leafTex = makeCanvasTexture(
    128,
    128,
    (ctx) => {
      ctx.fillStyle = '#4B7B42';
      ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#598D4F' : '#3E6A36';
        ctx.beginPath();
        ctx.arc((i * 53) % 128, (i * 89) % 128, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy,
    3,
    1
  );
  const hedgeMat = new THREE.MeshStandardMaterial({ map: leafTex, roughness: 0.86 });

  // Compact chibi hedge arc (height ~0.50m, inner radius 0.58m, outer radius 0.90m)
  const arcShape = new THREE.Shape();
  const innerR = 0.58;
  const outerR = 0.90;
  const startA = -Math.PI * 0.42;
  const endA = Math.PI * 0.42;
  arcShape.absarc(0, 0, outerR, startA, endA, false);
  arcShape.lineTo(Math.cos(endA) * innerR, Math.sin(endA) * innerR);
  arcShape.absarc(0, 0, innerR, endA, startA, true);
  arcShape.closePath();

  const hedgeGeo = new THREE.ExtrudeGeometry(arcShape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 20,
  });
  hedgeGeo.rotateX(-Math.PI / 2);
  const hedgeMesh = new THREE.Mesh(hedgeGeo, hedgeMat);
  hedgeMesh.position.y = 0.04;
  hedgeMesh.castShadow = enableShadows;
  hedgeMesh.receiveShadow = enableShadows;
  hedgeGroup.add(hedgeMesh);

  // Cozy proportional chibi Wooden Park Bench (seat slat TOP = 0.25m!)
  const benchGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#C98548', roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#6E7F7A', metalness: 0.45, roughness: 0.44 });

  for (const sx of [-0.44, 0.44]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), ironMat);
    legF.position.set(sx, 0.12, 0.14);
    benchGroup.add(legF);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.06), ironMat);
    legB.position.set(sx, 0.24, -0.13);
    legB.rotation.x = -0.14;
    benchGroup.add(legB);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.32), ironMat);
    arm.position.set(sx, 0.31, 0.01);
    benchGroup.add(arm);
  }

  // Seat slats: centered at y = 0.234, height = 0.032 -> exact top surface = 0.250m!
  for (let s = 0; s < 3; s++) {
    const seatSlat = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.032, 0.085), woodMat);
    seatSlat.position.set(0, 0.234, -0.055 + s * 0.095);
    seatSlat.castShadow = enableShadows;
    benchGroup.add(seatSlat);
  }
  for (let b = 0; b < 3; b++) {
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.065, 0.034), woodMat);
    backSlat.position.set(0, 0.34 + b * 0.082, -0.14 - b * 0.011);
    backSlat.rotation.x = -0.15;
    backSlat.castShadow = enableShadows;
    benchGroup.add(backSlat);
  }

  return { hedgeGroup, benchGroup };
}

function buildStreetlampWithFlowerPlinth(enableShadows: boolean): {
  group: THREE.Group;
  glowMesh: THREE.Mesh;
} {
  const g = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#E3E1DC', roughness: 0.78 });
  const stoneTrimMat = new THREE.MeshStandardMaterial({ color: '#BFC2C7', roughness: 0.82 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#6A847F', metalness: 0.28, roughness: 0.48 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#4E6560', metalness: 0.32, roughness: 0.46 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#73D5E8',
    emissive: '#4DC4DA',
    emissiveIntensity: 0.52,
    roughness: 0.18,
  });

  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 0.78), stoneTrimMat);
  basePlate.position.y = 0.06;
  basePlate.receiveShadow = enableShadows;
  g.add(basePlate);

  for (const fx of [-0.76, 0.76]) {
    const trough = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.64), stoneMat);
    trough.position.set(fx, 0.24, 0);
    trough.castShadow = enableShadows;
    trough.receiveShadow = enableShadows;
    g.add(trough);

    const dirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.06, 0.5),
      new THREE.MeshStandardMaterial({ color: '#5A7B3B', roughness: 0.9 })
    );
    dirt.position.set(fx, 0.39, 0);
    g.add(dirt);

    const fl = buildFlowerCluster(['#E888B5', '#88BBE8', '#F2D664', '#BA8AE0'], 6, 0.5);
    fl.position.set(fx, 0.42, 0);
    g.add(fl);
  }

  const centerPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.68), stoneMat);
  centerPlinth.position.y = 0.33;
  centerPlinth.castShadow = enableShadows;
  g.add(centerPlinth);

  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.76), stoneTrimMat);
  plinthCap.position.y = 0.59;
  g.add(plinthCap);

  const postBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 12), postMat);
  postBase.position.y = 0.81;
  g.add(postBase);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, 1.92, 12), postMat);
  shaft.position.y = 1.94;
  shaft.castShadow = enableShadows;
  g.add(shaft);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.08), postMat);
    arm.position.set(side * 0.29, 2.38, 0);
    arm.rotation.z = side * 0.12;
    g.add(arm);
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.036, 8, 12, Math.PI * 1.4), postMat);
    curl.position.set(side * 0.56, 2.32, 0);
    curl.rotation.z = side * 0.4;
    g.add(curl);
  }

  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.12, 4), capMat);
  lanternBase.rotation.y = Math.PI / 4;
  lanternBase.position.y = 2.94;
  g.add(lanternBase);

  const glowMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.19, 0.44, 4), glassMat);
  glowMesh.rotation.y = Math.PI / 4;
  glowMesh.position.y = 3.22;
  g.add(glowMesh);

  const roofCap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.24, 4), capMat);
  roofCap.rotation.y = Math.PI / 4;
  roofCap.position.y = 3.55;
  g.add(roofCap);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), capMat);
  finial.position.y = 3.7;
  g.add(finial);

  return { group: g, glowMesh };
}

function buildEmptyLotWithSignboard(
  lot: TownEmptyLot,
  maxAnisotropy: number,
  enableShadows: boolean
): { group: THREE.Group; highlightRing: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(lot.x, 0, lot.z);

  const padTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#8CD25D';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#EFE9CF';
      ctx.lineWidth = 10;
      ctx.setLineDash([18, 12]);
      ctx.strokeRect(12, 12, 232, 232);
      ctx.setLineDash([]);
    },
    maxAnisotropy
  );

  const padMesh = new THREE.Mesh(
    new THREE.BoxGeometry(lot.width, 0.04, lot.depth),
    new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.9 })
  );
  padMesh.position.y = 0.02;
  padMesh.receiveShadow = enableShadows;
  g.add(padMesh);

  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(
      Math.min(lot.width, lot.depth) * 0.47,
      Math.min(lot.width, lot.depth) * 0.53,
      4
    ),
    new THREE.MeshBasicMaterial({
      color: '#FFD447',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    })
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.rotation.z = Math.PI / 4;
  highlightRing.position.y = 0.06;
  highlightRing.visible = false;
  g.add(highlightRing);

  const stakeMat = new THREE.MeshStandardMaterial({ color: '#9E6E42', roughness: 0.82 });
  const hw = lot.width * 0.46;
  const hd = lot.depth * 0.46;
  for (const [cx, cz] of [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.34, 8), stakeMat);
    post.position.set(cx, 0.19, cz);
    post.castShadow = enableShadows;
    g.add(post);
  }

  // Cute compact signboard
  const signGroup = new THREE.Group();
  signGroup.position.set(lot.signOffsetX, 0, lot.signOffsetZ);
  signGroup.rotation.y = lot.signRotY;
  signGroup.scale.setScalar(0.72);

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.96, 8), stakeMat);
  legL.position.set(-0.34, 0.48, 0);
  legL.castShadow = enableShadows;
  signGroup.add(legL);

  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.96, 8), stakeMat);
  legR.position.set(0.34, 0.48, 0);
  legR.castShadow = enableShadows;
  signGroup.add(legR);

  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.86, 0.08),
    new THREE.MeshStandardMaterial({ color: '#7A502C', roughness: 0.78 })
  );
  boardFrame.position.set(0, 1.0, 0);
  boardFrame.castShadow = enableShadows;
  signGroup.add(boardFrame);

  const signFaceTex = makeCanvasTexture(
    512,
    320,
    (ctx) => {
      ctx.fillStyle = '#FFF9E8';
      ctx.fillRect(0, 0, 512, 320);

      ctx.strokeStyle = '#C99B5E';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, 492, 300);

      ctx.fillStyle = '#36A652';
      drawRoundedRectPath(ctx, 28, 24, 456, 56, 12);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KHU ĐẤT TRỐNG', 256, 54);

      ctx.fillStyle = '#3B2816';
      ctx.font = '900 84px sans-serif';
      ctx.fillText(lot.code, 256, 160);

      ctx.fillStyle = '#7A5B3A';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(lot.locationNote, 256, 256);
    },
    maxAnisotropy
  );

  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.74),
    new THREE.MeshStandardMaterial({ map: signFaceTex, roughness: 0.55 })
  );
  boardFace.position.set(0, 1.0, 0.065);
  signGroup.add(boardFace);

  const boardBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.74),
    new THREE.MeshStandardMaterial({ map: signFaceTex, roughness: 0.55 })
  );
  boardBack.rotation.y = Math.PI;
  boardBack.position.set(0, 1.0, -0.065);
  signGroup.add(boardBack);

  g.add(signGroup);
  tagInteractable(g, 'lot', lot.id, lot.title, lot.locationNote);

  return { group: g, highlightRing };
}

function buildPerimeterTree(x: number, z: number, scale: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale * 0.74);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 1.25, 10),
    new THREE.MeshStandardMaterial({ color: '#835E3F', roughness: 0.88 })
  );
  trunk.position.y = 0.62;
  trunk.castShadow = enableShadows;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: '#4EA63F', roughness: 0.8 });
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 10), leafMat);
  c1.position.y = 1.72;
  c1.castShadow = enableShadows;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), leafMat);
  c2.position.set(0.45, 1.48, 0.25);
  g.add(c2);
  const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), leafMat);
  c3.position.set(-0.44, 1.52, -0.2);
  g.add(c3);

  return g;
}

function buildUnifiedCobblestoneRoad(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();

  const cobbleTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#8B806F';
      ctx.fillRect(0, 0, 256, 256);
      const tones = ['#C5BBA6', '#B7AD98', '#CFC6B3', '#ACA18C'];
      const rows = 5;
      const cols = 4;
      const cw = 256 / cols;
      const ch = 256 / rows;
      for (let r = 0; r < rows; r++) {
        const shift = r % 2 === 0 ? 0 : cw * 0.5;
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = tones[(r * 3 + c + 5) % tones.length];
          const x = c * cw + shift + 5;
          const y = r * ch + 5;
          const rw = cw - 10;
          const rh = ch - 10;
          drawRoundedRectPath(ctx, x, y, rw, rh, 14);
          ctx.fill();
        }
      }
    },
    maxAnisotropy,
    0.85,
    0.85
  );

  // Compact chibi cobblestone plaza & cross-avenues (forecourts stop at -2.08 cleanly ahead of building steps!)
  const pts: Array<[number, number]> = [
    [-0.82, -8.5],
    [0.82, -8.5],
    [0.82, -1.72],
    [2.15, -1.72],
    [2.15, -2.08],
    [3.85, -2.08],
    [3.85, -1.62],
    [6.55, -1.62],
    [6.55, -2.08],
    [8.15, -2.08],
    [8.15, -1.62],
    [9.4, -1.62],
    [9.4, -0.4],
    [1.42, -0.4],
    [0.82, 0.2],
    [0.82, 8.5],
    [-0.82, 8.5],
    [-0.82, 0.2],
    [-1.42, -0.4],
    [-8.6, -0.4],
    [-8.6, -1.62],
    [-3.85, -1.62],
    [-3.85, -2.08],
    [-2.15, -2.08],
    [-2.15, -1.72],
    [-0.82, -1.72],
  ];

  const roadShape = new THREE.Shape();
  roadShape.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    roadShape.lineTo(pts[i][0], -pts[i][1]);
  }
  roadShape.closePath();

  const roadGeo = new THREE.ExtrudeGeometry(roadShape, {
    depth: 0.032,
    bevelEnabled: false,
  });
  roadGeo.rotateX(-Math.PI / 2);

  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.86 })
  );
  roadMesh.position.y = 0.022;
  roadMesh.receiveShadow = enableShadows;
  g.add(roadMesh);

  return g;
}

export function buildMySimsTownScene(
  maxAnisotropy: number,
  enableShadows: boolean
): TownSceneHandle {
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const lotHighlightRings = new Map<string, THREE.Mesh>();

  // 0. Crisp Sunny Sky Dome matching Yard (prevents washed-out fog haze!)
  const skyTex = makeCanvasTexture(
    1024,
    512,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, '#4FA8E8');
      grad.addColorStop(0.5, '#85CAF2');
      grad.addColorStop(0.84, '#BEE6FA');
      grad.addColorStop(1, '#DCF2FC');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);

      ctx.fillStyle = 'rgba(255, 253, 245, 0.62)';
      for (let i = 0; i < 16; i++) {
        const cx = (i * 137 + 40) % 1024;
        const cy = 512 * 0.45 + ((i * 53) % 110);
        const rw = 58 + (i % 4) * 26;
        const rh = 20 + (i % 3) * 10;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - rw * 0.4, cy + 6, rw * 0.55, rh * 0.8, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + rw * 0.4, cy + 6, rw * 0.55, rh * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy
  );
  skyTex.wrapS = THREE.RepeatWrapping;
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(48, 32, 18),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  group.add(skyDome);

  // 1. Vibrant Sunny Meadow Ground matching Yard's rich saturated green
  const grassTex = makeCanvasTexture(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = '#5DBE3B';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 72; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#6ECC47' : '#4CA62D';
        ctx.globalAlpha = 0.56;
        const cx = (i * 97) % 512;
        const cy = (i * 151) % 512;
        ctx.beginPath();
        ctx.arc(cx, cy, 20 + (i % 4) * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 180; i++) {
        const x = (i * 97 + 11) % 512;
        const y = (i * 149 + 29) % 512;
        ctx.fillStyle = i % 5 === 0 ? '#8BE05F' : '#419127';
        ctx.fillRect(x, y, 3, 6);
      }
    },
    maxAnisotropy,
    12,
    12
  );

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(32, 48),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = enableShadows;
  group.add(ground);

  const valleyPoints = [
    new THREE.Vector2(13.5, 0.02),
    new THREE.Vector2(16.5, 0.35),
    new THREE.Vector2(21.0, 1.25),
    new THREE.Vector2(27.0, 1.85),
    new THREE.Vector2(31.5, 0.02),
  ];
  const valleyMesh = new THREE.Mesh(
    new THREE.LatheGeometry(valleyPoints, 40),
    new THREE.MeshStandardMaterial({ color: '#54AE33', roughness: 0.92 })
  );
  group.add(valleyMesh);

  // 2. Unified Seamless Cobblestone Cross-Plaza Road
  group.add(buildUnifiedCobblestoneRoad(maxAnisotropy, enableShadows));

  // 3. Upper-Left Coastal Italian Cafe "Bella Café" + Walkable Terracotta Patio & Sittable Bistro Chairs!
  const restaurant = buildItalianRestaurant(maxAnisotropy, enableShadows);
  restaurant.position.set(-2.95, 0, -3.96);
  restaurant.scale.setScalar(0.64);
  tagInteractable(
    restaurant,
    'landmark',
    'italian-bistro',
    'Nhà hàng Ý Bella Café',
    'Quán café & pasta kiểu Ý — bấm vào bàn ghế ngoài trời để ngồi thư giãn!'
  );
  group.add(restaurant);
  interactables.push(restaurant);

  const { patioGroup, seatInteractables } = buildBistroOutdoorPatio(
    TOWN_BISTRO_SEATS,
    maxAnisotropy,
    enableShadows
  );
  group.add(patioGroup);
  interactables.push(...seatInteractables);

  // 4. Upper-Right Twin Pastel Shopping Boutique ("SHOPPING · COMING SOON")
  const shoppingMall = buildShoppingMall(maxAnisotropy, enableShadows);
  shoppingMall.position.set(3.0, 0, -3.55);
  shoppingMall.scale.setScalar(0.64);
  tagInteractable(
    shoppingMall,
    'landmark',
    'shopping-mall',
    'Trung Tâm Shopping',
    'Coming soon · Khu mua sắm sắp khai trương!'
  );
  group.add(shoppingMall);
  interactables.push(shoppingMall);

  // 4B. Shifted East Lot A2 -> "VŨ ĐẠO" Dance Club (Click building to enter Dance Room!)
  const danceClub = buildDanceClubBuilding(maxAnisotropy, enableShadows);
  danceClub.position.set(7.35, 0, -3.45);
  danceClub.scale.setScalar(0.66);
  tagInteractable(
    danceClub,
    'landmark',
    'dance-club',
    'Phòng Nhảy Vũ Đạo',
    'Bấm để vào Phòng Nhảy ngay!'
  );
  group.add(danceClub);
  interactables.push(danceClub);

  // 5. Giant Apple Tree & Terracotta Brick Planter
  const appleTree = buildAppleTreeMonument(maxAnisotropy, enableShadows);
  appleTree.position.set(-3.45, 0, 2.25);
  appleTree.scale.setScalar(0.64);
  tagInteractable(
    appleTree,
    'landmark',
    'apple-tree',
    'Cây Táo Quảng Trường',
    'Cây táo cổ thụ biểu tượng của thị trấn'
  );
  group.add(appleTree);
  interactables.push(appleTree);

  // 6. Pink Picnic Blanket & Tea Set
  const picnic = buildPicnicBlanketSet(maxAnisotropy, enableShadows);
  picnic.position.set(-1.45, 0, 1.42);
  tagInteractable(
    picnic,
    'picnic',
    'picnic-mat',
    'Thảm Picnic Hồng',
    'Bấm để ngồi xuống thưởng trà chiều cùng mọi người'
  );
  group.add(picnic);
  interactables.push(picnic);

  // 7. Smooth Curved Hedge & Proportional Chibi Park Bench
  const { hedgeGroup, benchGroup } = buildCurvedHedgeAndBench(
    maxAnisotropy,
    enableShadows
  );
  hedgeGroup.position.set(1.75, 0, 2.35);
  group.add(hedgeGroup);

  benchGroup.position.set(1.68, 0, 2.35);
  benchGroup.rotation.y = -Math.PI / 2;
  tagInteractable(
    benchGroup,
    'bench',
    'park-bench',
    'Ghế Gỗ Công Viên',
    'Bấm để ngồi nghỉ ngắm quảng trường'
  );
  group.add(benchGroup);
  interactables.push(benchGroup);

  // 8. Symmetrical Twin MySims Streetlamps
  const lampGlowMeshes: THREE.Mesh[] = [];
  const leftLamp = buildStreetlampWithFlowerPlinth(enableShadows);
  leftLamp.group.position.set(-1.65, 0, 0.22);
  leftLamp.group.scale.setScalar(0.64);
  group.add(leftLamp.group);
  lampGlowMeshes.push(leftLamp.glowMesh);

  const rightLamp = buildStreetlampWithFlowerPlinth(enableShadows);
  rightLamp.group.position.set(1.65, 0, 0.22);
  rightLamp.group.scale.setScalar(0.64);
  group.add(rightLamp.group);
  lampGlowMeshes.push(rightLamp.glowMesh);

  // Scattered wildflower accents on open lawn
  for (const [fx, fz] of [
    [2.9, 0.7],
    [3.4, 2.5],
    [-2.7, 0.6],
    [-4.3, 0.45],
    [2.9, 3.6],
  ]) {
    const cl = buildFlowerCluster(['#E888B5', '#88BBE8', '#F2D664'], 4, 0.42);
    cl.position.set(fx, 0, fz);
    group.add(cl);
  }

  // 9. Empty Buildable Lots Facing the Road
  for (const lot of TOWN_EMPTY_LOTS) {
    const { group: lotGroup, highlightRing } = buildEmptyLotWithSignboard(
      lot,
      maxAnisotropy,
      enableShadows
    );
    group.add(lotGroup);
    lotHighlightRings.set(lot.id, highlightRing);
    interactables.push(lotGroup);
  }

  // 10. Natural Perimeter Trees Framing the Miniature Town
  const perimeterTrees: Array<[number, number, number]> = [
    [-9.2, -5.2, 1.1],
    [-6.6, -6.9, 1.0],
    [-1.2, -7.8, 1.15],
    [6.8, -6.9, 1.05],
    [9.9, -4.9, 1.12],
    [-9.1, 3.2, 1.05],
    [9.2, 3.1, 1.08],
    [-3.8, 7.6, 1.1],
    [4.4, 7.4, 1.05],
  ];
  for (const [tx, tz, sc] of perimeterTrees) {
    group.add(buildPerimeterTree(tx, tz, sc, enableShadows));
  }

  // Normalize PMREM environment reflection on matte surfaces to match Yard's crisp saturated contrast
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial && m.metalness < 0.25 && m.envMapIntensity === 1) {
          m.envMapIntensity = 0.16;
        }
      });
    }
  });

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          m.map?.dispose();
          m.dispose();
        });
      }
    });
  };

  return {
    group,
    lampGlowMeshes,
    lotHighlightRings,
    interactables,
    dispose,
  };
}
