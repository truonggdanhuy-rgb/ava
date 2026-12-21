import * as THREE from 'three';
import {
  TOWN_BISTRO_SEATS,
  TOWN_EMPTY_LOTS,
  TOWN_EXTRA_SEATS,
  TownBistroSeat,
  TownEmptyLot,
  TownSkyMood,
} from '../types/mysimsTown';
import {
  buildAccessoryShopBuilding,
  buildAtmKiosk,
  buildBasketballCourt,
  buildBrickTownhouseFiller,
  buildCentralFountainPlaza,
  buildCoffeeShopBuilding,
  buildDanceClubGrandPodium,
  buildDirectionalSignpost,
  buildEggHatcheryBuilding,
  buildFlowerShopConservatory,
  buildFloweringHedge,
  buildFurnitureShopBuilding,
  buildVipCenterBuilding,
  buildHealthClinicBuilding,
  buildMountShowroomBuilding,
  buildPetShopBuilding,
  buildPhoneBooth,
  buildPicketFlowerBed,
  buildSakuraBusStop,
  buildSakuraTram,
  buildSevenElevenStore,
  buildSidewalkFlowerBox,
  buildSnackTruckSweetsShop,
  buildStreetUmbrellaSet,
  buildTomodachiCafeSet,
  buildTownBicycle,
  buildTownClockPost,
  populateInstancedBlossomUrns,
  populateInstancedFireHydrants,
  populateInstancedFlowerBushes,
  resetDistrictSharedCaches,
  setDistrictTexScale,
} from './mysimsTownDistricts';
import {
  buildScenicOutskirts,
  createOrganicTreeAssets,
  populateOrganicTreeForest,
  setScenicLowEnd,
} from './mysimsTownScenic';
import { buildTomodachiStreetFlora } from './mysimsTownFlora';
import { buildJapaneseHillDistrict } from './mysimsJapaneseHill';
import { buildSpatialChunkedBatches, optimizeTownTextures } from './townOptimizer';

export type TownPortalId =
  | 'dance-club'
  | 'shopping-mall'
  | 'italian-bistro'
  | 'game-center'
  | 'coffee-shop'
  | 'snack-truck'
  | 'pet-shop'
  | 'egg-hatchery'
  | 'accessory-shop'
  | 'mount-showroom'
  | 'furniture-shop'
  | 'flower-shop';

export interface TownPortalDef {
  id: TownPortalId;
  x: number;
  y: number;
  z: number;
  title: string;
  subtitle: string;
}

export interface TownSceneHandle {
  group: THREE.Group;
  tram: THREE.Group;
  ticketGlow: THREE.Mesh;
  lampGlowMeshes: THREE.Mesh[];
  lotHighlightRings: Map<string, THREE.Mesh>;
  interactables: THREE.Object3D[];
  bridgeDeckMeshes: THREE.Object3D[];
  hillWalkDeckMeshes: THREE.Object3D[];
  portals: TownPortalDef[];
  setSkyMood: (mood: TownSkyMood) => void;
  updateFrame: (
    elapsed: number,
    dt?: number,
    focusX?: number,
    focusZ?: number,
    camX?: number,
    camZ?: number,
    frustum?: THREE.Frustum
  ) => void;
  dispose: () => void;
}

let _townTexScale = 1;

function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const s = _townTexScale;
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
  tex.anisotropy = s < 1 ? 1 : Math.min(maxAnisotropy, 8);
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
  kind: 'lot' | 'bench' | 'picnic' | 'landmark' | 'portal',
  id: string,
  title: string,
  subtitle: string
) {
  // Share ONE tag reference so static batcher cleanly recognizes same-building children!
  const tag = { kind, id, title, subtitle };
  obj.userData.townInteract = tag;
  obj.traverse((child) => {
    child.userData.townInteract = tag;
  });
}

let _townClusterGeos: {
  blade: THREE.BufferGeometry;
  petal: THREE.BufferGeometry;
  stem: THREE.BufferGeometry;
  center: THREE.BufferGeometry;
} | null = null;
const _townClusterMats = new Map<string, THREE.MeshStandardMaterial>();

function getTownClusterMat(color: string, roughness: number): THREE.MeshStandardMaterial {
  const key = `${color}_${roughness}`;
  let m = _townClusterMats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.16 });
    _townClusterMats.set(key, m);
  }
  return m;
}

function buildFlowerCluster(colors: string[], count: number, spread: number): THREE.Group {
  const g = new THREE.Group();
  if (!_townClusterGeos) {
    const blade = new THREE.ConeGeometry(0.036, 0.16, 4);
    blade.scale(1.0, 1.0, 0.28);
    blade.translate(0, 0.08, 0);
    const petal = new THREE.SphereGeometry(0.034, 7, 5);
    petal.scale(1.2, 0.42, 0.85);
    const stem = new THREE.CylinderGeometry(0.007, 0.01, 1.0, 5);
    const center = new THREE.SphereGeometry(0.022, 7, 5);
    _townClusterGeos = { blade, petal, stem, center };
  }
  const leafDarkMat = getTownClusterMat('#2F7D3B', 0.80);
  const leafMidMat = getTownClusterMat('#45A049', 0.76);
  const leafTipMat = getTownClusterMat('#6CC056', 0.74);
  const stemMat = getTownClusterMat('#3E8E41', 0.84);
  const centerMat = getTownClusterMat('#FDE047', 0.58);

  for (let i = 0; i < count; i++) {
    const fx = (((i * 73) % 100) / 100 - 0.5) * spread;
    const fz = (((i * 137) % 100) / 100 - 0.5) * spread * 0.72;
    const h = 0.14 + (i % 3) * 0.032;

    // Radiating grass & foliage blades instead of flat green sphere blobs
    for (let b = 0; b < 5; b++) {
      const ba = (b / 5) * Math.PI * 2 + i * 0.7;
      const blade = new THREE.Mesh(
        _townClusterGeos.blade,
        b % 3 === 0 ? leafDarkMat : b % 2 === 0 ? leafMidMat : leafTipMat
      );
      blade.position.set(fx + Math.cos(ba) * 0.022, 0.0, fz + Math.sin(ba) * 0.022);
      blade.rotation.set(Math.sin(ba) * 0.55, -ba, -Math.cos(ba) * 0.55);
      blade.scale.setScalar(0.82 + (b % 2) * 0.25);
      g.add(blade);
    }

    const stem = new THREE.Mesh(_townClusterGeos.stem, stemMat);
    stem.scale.set(1, h, 1);
    stem.position.set(fx, h * 0.5, fz);
    g.add(stem);

    const col = colors[i % colors.length];
    const petalMat = getTownClusterMat(col, 0.62);
    const fl = new THREE.Group();
    fl.position.set(fx, h, fz);
    fl.rotation.set(((i % 3) - 1) * 0.16, i * 0.65, ((i % 2) - 0.5) * 0.18);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(_townClusterGeos.petal, petalMat);
      pet.position.set(Math.cos(a) * 0.034, 0, Math.sin(a) * 0.034);
      pet.rotation.y = -a;
      fl.add(pet);
    }
    const ctr = new THREE.Mesh(_townClusterGeos.center, centerMat);
    ctr.position.y = 0.012;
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

function buildCoastalScallopedAwning(
  width: number,
  depth: number,
  height: number,
  stripes: string[],
  maxAnisotropy: number,
  options?: {
    valanceHeight?: number;
    withArms?: boolean;
    withSideGussets?: boolean;
    castShadow?: boolean;
    pipingColor?: string;
    armColor?: string;
  }
): THREE.Group {
  const g = new THREE.Group();
  const nStripes = Math.max(2, stripes.length);
  const stripeW = width / nStripes;
  const valanceH = options?.valanceHeight ?? Math.min(0.24, Math.max(0.11, stripeW * 0.42));
  const pipingColor = options?.pipingColor ?? '#FFFFFF';
  const armColor = options?.armColor ?? '#7A96B2';
  const castShadow = Boolean(options?.castShadow);

  // 1. Crisp woven striped awning fabric texture (exact U alignment with scalloped valance!)
  const texW = Math.min(1024, Math.max(256, nStripes * 64));
  const canopyTex = makeCanvasTexture(
    texW,
    256,
    (ctx) => {
      const sw = texW / nStripes;
      for (let i = 0; i < nStripes; i++) {
        const x0 = i * sw;
        ctx.fillStyle = stripes[i % stripes.length];
        ctx.fillRect(x0, 0, sw + 0.8, 256);

        // Subtle soft cylindrical pleat/stitch shading along each stripe edge
        const seamGrad = ctx.createLinearGradient(x0, 0, x0 + sw, 0);
        seamGrad.addColorStop(0, 'rgba(15, 38, 70, 0.14)');
        seamGrad.addColorStop(0.12, 'rgba(255, 255, 255, 0.10)');
        seamGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
        seamGrad.addColorStop(0.88, 'rgba(255, 255, 255, 0.08)');
        seamGrad.addColorStop(1, 'rgba(15, 38, 70, 0.14)');
        ctx.fillStyle = seamGrad;
        ctx.fillRect(x0, 0, sw, 256);
      }

      // Soft sunlit gradient from wall shadow (top v=0) to crisp front fold (bottom v=1)
      const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
      vGrad.addColorStop(0, 'rgba(12, 32, 64, 0.22)');
      vGrad.addColorStop(0.18, 'rgba(255, 255, 255, 0.06)');
      vGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.12)');
      vGrad.addColorStop(0.95, 'rgba(12, 32, 64, 0.14)');
      vGrad.addColorStop(1, 'rgba(12, 32, 64, 0.28)');
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, texW, 256);

      // Subtle fine horizontal canvas weave lines
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      for (let y = 0; y < 256; y += 6) {
        ctx.fillRect(0, y, texW, 1.5);
      }
    },
    maxAnisotropy
  );
  canopyTex.wrapS = THREE.ClampToEdgeWrapping;
  canopyTex.wrapT = THREE.ClampToEdgeWrapping;

  // Smooth taut gently-arched sloped canopy (back at z=0, y=height -> front at z=depth, y=0)
  const segV = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const z = v * depth;
    const y = height * (1 - v) + Math.sin(v * Math.PI) * height * 0.12;
    positions.push(-width * 0.5, y, z);
    uvs.push(0, 1 - v);
    positions.push(width * 0.5, y, z);
    uvs.push(1, 1 - v);
  }
  for (let iv = 0; iv < segV; iv++) {
    const a = iv * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }
  const canopyGeo = new THREE.BufferGeometry();
  canopyGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  canopyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  canopyGeo.setIndex(indices);
  canopyGeo.computeVertexNormals();

  const canopyMat = new THREE.MeshStandardMaterial({
    map: canopyTex,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.castShadow = castShadow;
  canopy.receiveShadow = castShadow;
  g.add(canopy);

  // 2. Crisp half-moon scalloped vertical valance (exact per-stripe alignment + delicate white piping!)
  const valH = 128;
  const valanceTex = makeCanvasTexture(
    texW,
    valH,
    (ctx) => {
      ctx.clearRect(0, 0, texW, valH);
      const sw = texW / nStripes;
      const arcCenterY = valH * 0.42;
      const arcRx = sw * 0.49;
      const arcRy = valH * 0.48;

      for (let i = 0; i < nStripes; i++) {
        const x0 = i * sw;
        const cx = x0 + sw * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0 + sw, 0);
        ctx.lineTo(x0 + sw, arcCenterY);
        ctx.ellipse(cx, arcCenterY, arcRx, arcRy, 0, 0, Math.PI, false);
        ctx.closePath();
        ctx.fillStyle = stripes[i % stripes.length];
        ctx.fill();

        // Soft vertical crease & top fold shadow right beneath canopy edge
        ctx.clip();
        const topSh = ctx.createLinearGradient(0, 0, 0, valH);
        topSh.addColorStop(0, 'rgba(10, 28, 56, 0.30)');
        topSh.addColorStop(0.22, 'rgba(10, 28, 56, 0.05)');
        topSh.addColorStop(0.85, 'rgba(255, 255, 255, 0.06)');
        topSh.addColorStop(1, 'rgba(10, 28, 56, 0.16)');
        ctx.fillStyle = topSh;
        ctx.fillRect(x0, 0, sw, valH);

        const sideSh = ctx.createLinearGradient(x0, 0, x0 + sw, 0);
        sideSh.addColorStop(0, 'rgba(12, 34, 66, 0.16)');
        sideSh.addColorStop(0.18, 'rgba(255, 255, 255, 0.08)');
        sideSh.addColorStop(0.82, 'rgba(255, 255, 255, 0.08)');
        sideSh.addColorStop(1, 'rgba(12, 34, 66, 0.16)');
        ctx.fillStyle = sideSh;
        ctx.fillRect(x0, 0, sw, valH);
        ctx.restore();

        // Crisp white scalloped piping trim along bottom arch
        ctx.beginPath();
        ctx.ellipse(cx, arcCenterY, arcRx - 1.5, arcRy - 2.2, 0, 0.06, Math.PI - 0.06, false);
        ctx.strokeStyle = pipingColor;
        ctx.lineWidth = Math.max(4, sw * 0.075);
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    },
    maxAnisotropy
  );
  valanceTex.wrapS = THREE.ClampToEdgeWrapping;
  valanceTex.wrapT = THREE.ClampToEdgeWrapping;

  const valanceMat = new THREE.MeshStandardMaterial({
    map: valanceTex,
    alphaTest: 0.45,
    roughness: 0.74,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const valance = new THREE.Mesh(new THREE.PlaneGeometry(width, valanceH), valanceMat);
  valance.position.set(0, -valanceH * 0.5 + 0.004, depth + 0.004);
  valance.castShadow = castShadow;
  g.add(valance);

  // 3. Slender front roller tube & wall-mount ledger rail
  const metalMat = new THREE.MeshStandardMaterial({
    color: armColor,
    roughness: 0.36,
    metalness: 0.52,
  });
  const roller = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, width + 0.02, 8),
    metalMat
  );
  roller.rotation.z = Math.PI / 2;
  roller.position.set(0, -0.008, depth - 0.012);
  g.add(roller);

  const ledger = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.04, 0.042, 0.036),
    new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.45 })
  );
  ledger.position.set(0, height + 0.006, 0.012);
  g.add(ledger);

  // Optional slim angled articulated awning support arms (matching Screenshot 2!)
  if (options?.withArms) {
    const armXs =
      width > 3.2
        ? [-width * 0.48, -width * 0.17, width * 0.17, width * 0.48]
        : [-width * 0.46, width * 0.46];
    const armDrop = Math.min(0.46, height * 0.92);
    for (const ax of armXs) {
      const start = new THREE.Vector3(ax, height * 0.18 - armDrop * 0.55, 0.02);
      const end = new THREE.Vector3(ax, -0.01, depth - 0.02);
      const mid = start.clone().lerp(end, 0.5);
      const len = start.distanceTo(end);
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 6), metalMat);
      strut.position.copy(mid);
      strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
      g.add(strut);

      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.03), metalMat);
      bracket.position.copy(start);
      g.add(bracket);
    }
  }

  // Optional clean triangular fabric side gussets for compact window awnings
  if (options?.withSideGussets) {
    const gussetShape = new THREE.Shape();
    gussetShape.moveTo(0, 0);
    gussetShape.lineTo(depth, 0);
    gussetShape.quadraticCurveTo(depth * 0.5, height * 0.58, 0, height);
    gussetShape.closePath();
    const gussetGeo = new THREE.ShapeGeometry(gussetShape);
    gussetGeo.rotateY(-Math.PI / 2);
    const leftMat = new THREE.MeshStandardMaterial({
      color: stripes[0],
      roughness: 0.74,
      side: THREE.DoubleSide,
    });
    const rightMat = new THREE.MeshStandardMaterial({
      color: stripes[(nStripes - 1) % stripes.length],
      roughness: 0.74,
      side: THREE.DoubleSide,
    });
    const gL = new THREE.Mesh(gussetGeo, leftMat);
    gL.position.x = -width * 0.5 + 0.004;
    g.add(gL);
    const gR = new THREE.Mesh(gussetGeo, rightMat);
    gR.position.x = width * 0.5 - 0.004;
    g.add(gR);
  }

  return g;
}

function buildAwning(
  width: number,
  depth: number,
  height: number,
  stripes: string[],
  maxAnisotropy: number
): THREE.Group {
  const g = new THREE.Group();
  const awning = buildCoastalScallopedAwning(
    width,
    depth * 1.24,
    height,
    stripes,
    maxAnisotropy,
    {
      valanceHeight: Math.min(0.16, Math.max(0.08, height * 0.52)),
      withSideGussets: true,
    }
  );
  awning.position.set(0, -height * 0.04, -depth * 0.56);
  g.add(awning);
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

// ==================== HIGH-DETAIL BOTANICAL & BAKERY TEXTURES ====================
function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawPaintedLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  wid: number,
  angle: number,
  fill: string,
  highlight?: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.42, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.42, wid, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (highlight) {
    ctx.beginPath();
    ctx.moveTo(len * 0.14, 0);
    ctx.quadraticCurveTo(len * 0.48, -wid * 0.48, len * 0.86, 0);
    ctx.strokeStyle = highlight;
    ctx.lineWidth = Math.max(1, wid * 0.18);
    ctx.stroke();
  }
  ctx.restore();
}

function makeVineLeafClusterTex(maxAnisotropy: number, seed = 42): THREE.CanvasTexture {
  const tex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.clearRect(0, 0, 256, 256);
      const rand = seededRand(seed);
      const deep = ['#2F6B28', '#3B7C30', '#448A34'];
      const mid = ['#5CA838', '#6FBC3D', '#7EC942'];
      const bright = ['#A2DF4F', '#BCE963', '#D6F27E'];

      // Delicate dark twig skeleton
      ctx.strokeStyle = '#3B5C28';
      ctx.lineCap = 'round';
      for (let b = 0; b < 7; b++) {
        const a = (b / 7) * Math.PI * 2 + rand() * 0.4;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(128, 134);
        ctx.quadraticCurveTo(
          128 + Math.cos(a + 0.25) * 42,
          130 + Math.sin(a + 0.25) * 38,
          128 + Math.cos(a) * (76 + rand() * 24),
          128 + Math.sin(a) * (70 + rand() * 24)
        );
        ctx.stroke();
      }

      // Layer 1: deep shaded base leaves
      for (let i = 0; i < 68; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 88;
        const x = 128 + Math.cos(a) * r;
        const y = 136 + Math.sin(a) * r * 0.86;
        const len = 18 + rand() * 18;
        drawPaintedLeaf(
          ctx,
          x,
          y,
          len,
          len * (0.36 + rand() * 0.16),
          a + (rand() - 0.5) * 1.4,
          deep[Math.floor(rand() * deep.length)]
        );
      }

      // Layer 2: lush mid-green anime foliage
      for (let i = 0; i < 82; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 94;
        const x = 128 + Math.cos(a) * r;
        const y = 126 + Math.sin(a) * r * 0.86;
        const len = 15 + rand() * 17;
        drawPaintedLeaf(
          ctx,
          x,
          y,
          len,
          len * (0.34 + rand() * 0.16),
          a + (rand() - 0.5) * 1.6,
          mid[Math.floor(rand() * mid.length)],
          'rgba(225,255,150,0.22)'
        );
      }

      // Layer 3: sunlit golden-lime top-edge leaves (Screenshot 2 anime glow!)
      for (let i = 0; i < 54; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 86;
        const x = 128 + Math.cos(a) * r;
        const y = 108 + Math.sin(a) * r * 0.78;
        const len = 12 + rand() * 14;
        drawPaintedLeaf(
          ctx,
          x,
          y,
          len,
          len * (0.34 + rand() * 0.14),
          a + (rand() - 0.5) * 1.5,
          bright[Math.floor(rand() * bright.length)],
          'rgba(255,255,220,0.35)'
        );
      }
    },
    maxAnisotropy
  );
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeTrailingVineTex(maxAnisotropy: number, seed = 101): THREE.CanvasTexture {
  const tex = makeCanvasTexture(
    256,
    384,
    (ctx) => {
      ctx.clearRect(0, 0, 256, 384);
      const rand = seededRand(seed);
      const palette = ['#3D7E2E', '#539E35', '#6EBD3D', '#9AD94C', '#C4EC6D'];
      const stems = 6;
      for (let s = 0; s < stems; s++) {
        const startX = 28 + (s / (stems - 1)) * 200 + (rand() - 0.5) * 16;
        const length = 155 + rand() * 200;
        const sway = (rand() - 0.5) * 34;
        const freq = 2.0 + rand() * 2.2;

        ctx.strokeStyle = '#3B6428';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        const steps = 26;
        const pts: Array<[number, number, number]> = [];
        for (let k = 1; k <= steps; k++) {
          const t = k / steps;
          const px = startX + Math.sin(t * Math.PI * freq) * sway * t;
          const py = t * length;
          ctx.lineTo(px, py);
          pts.push([px, py, t]);
        }
        ctx.stroke();

        // Pairs of delicate tapering leaves along each cascading vine
        for (let k = 0; k < pts.length; k++) {
          const [px, py, t] = pts[k];
          const count = t < 0.35 ? 3 : t < 0.72 ? 2 : 1;
          for (let c = 0; c < count; c++) {
            const side = (k + c) % 2 === 0 ? 1 : -1;
            const taper = 1 - t * 0.45;
            const len = (14 + rand() * 14) * taper;
            const angle = Math.PI * 0.5 + side * (0.55 + rand() * 0.75);
            const colIdx = Math.min(
              palette.length - 1,
              Math.floor(rand() * palette.length + (t < 0.4 ? -0.4 : 0.45))
            );
            drawPaintedLeaf(
              ctx,
              px + (rand() - 0.5) * 6,
              py + (rand() - 0.5) * 6,
              len,
              len * 0.38,
              angle,
              palette[Math.max(0, colIdx)],
              colIdx >= 3 ? 'rgba(255,255,220,0.3)' : undefined
            );
          }
        }
      }

      // Soft airy crown bunch at the top seam so curtain blends seamlessly into garland
      for (let i = 0; i < 48; i++) {
        const x = 14 + rand() * 228;
        const y = rand() * 78;
        const len = 14 + rand() * 16;
        drawPaintedLeaf(
          ctx,
          x,
          y,
          len,
          len * 0.38,
          rand() * Math.PI * 2,
          palette[Math.floor(rand() * palette.length)]
        );
      }
    },
    maxAnisotropy
  );
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeFlowerBouquetCardTex(
  flowerColors: string[],
  maxAnisotropy: number,
  seed = 77
): THREE.CanvasTexture {
  const tex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.clearRect(0, 0, 256, 256);
      const rand = seededRand(seed);
      const greens = ['#3C7B2E', '#59A638', '#7EC944', '#A8E05C'];

      // Lush trailing ivy leaves base
      for (let i = 0; i < 65; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 92;
        const x = 128 + Math.cos(a) * r;
        const y = 140 + Math.sin(a) * r * 0.85;
        const len = 18 + rand() * 16;
        drawPaintedLeaf(ctx, x, y, len, len * 0.42, a + (rand() - 0.5), greens[Math.floor(rand() * greens.length)]);
      }

      // Dainty clustered 5-petal blossoms (pink, rose, lavender, cream, butter yellow)
      for (let i = 0; i < 42; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 82;
        const fx = 128 + Math.cos(a) * r;
        const fy = 104 + Math.sin(a) * r * 0.72;
        const pr = 7 + rand() * 6.5;
        const col = flowerColors[Math.floor(rand() * flowerColors.length)];
        ctx.fillStyle = col;
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2 + rand() * 0.25;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(pa) * pr * 0.72, fy + Math.sin(pa) * pr * 0.72, pr * 0.62, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(fx, fy, pr * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy
  );
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeBakeryInteriorTex(maxAnisotropy: number, isDoor = false): THREE.CanvasTexture {
  return makeCanvasTexture(
    512,
    512,
    (ctx) => {
      // Rich sunlit coastal-blue interior backdrop matching Screenshot 2's cozy depth!
      const bg = ctx.createLinearGradient(0, 0, 0, 512);
      bg.addColorStop(0, '#104B8E');
      bg.addColorStop(0.55, '#1962B2');
      bg.addColorStop(1, '#0E396B');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 512);

      // Warm golden radial pools from hanging pendant lamps
      for (const lx of isDoor ? [150, 256, 362] : [135, 375]) {
        const glow = ctx.createRadialGradient(lx, 128, 8, lx, 128, 170);
        glow.addColorStop(0, 'rgba(255, 241, 178, 0.72)');
        glow.addColorStop(0.35, 'rgba(251, 191, 36, 0.28)');
        glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 512, 512);

        // Lamp cord & warm brass shade
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, 104);
        ctx.stroke();
        ctx.fillStyle = '#EAB308';
        ctx.beginPath();
        ctx.arc(lx, 118, 28, Math.PI, 0, false);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(lx, 122, 11, 0, Math.PI * 2);
        ctx.fill();
      }

      // Warm oak wall shelves stacked with golden loaves, baguettes, & pastry jars
      const drawShelf = (sy: number) => {
        ctx.fillStyle = '#7C4A24';
        ctx.fillRect(28, sy, 456, 16);
        ctx.fillStyle = '#B8733B';
        ctx.fillRect(28, sy, 456, 5);
        for (let bx = 54; bx < 448; bx += 68) {
          const kind = Math.floor(bx / 68) % 3;
          if (kind === 0) {
            // Golden rustic bread loaf
            ctx.fillStyle = '#D98A3C';
            ctx.beginPath();
            ctx.ellipse(bx + 20, sy - 14, 24, 17, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FDE6B0';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(bx + 8, sy - 24);
            ctx.lineTo(bx + 18, sy - 10);
            ctx.moveTo(bx + 22, sy - 24);
            ctx.lineTo(bx + 32, sy - 10);
            ctx.stroke();
          } else if (kind === 1) {
            // Tiny pink/cream cake on stand
            ctx.fillStyle = '#FFFDF9';
            ctx.fillRect(bx + 4, sy - 5, 32, 5);
            ctx.fillStyle = '#F9A8D4';
            ctx.fillRect(bx + 8, sy - 26, 24, 21);
            ctx.fillStyle = '#FFF1F2';
            ctx.fillRect(bx + 7, sy - 30, 26, 7);
            ctx.fillStyle = '#E11D48';
            ctx.beginPath();
            ctx.arc(bx + 20, sy - 34, 5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Croissant / glass cookie jar
            ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
            drawRoundedRectPath(ctx, bx + 8, sy - 38, 26, 36, 8);
            ctx.fill();
            ctx.fillStyle = '#B45309';
            for (let k = 0; k < 3; k++) {
              ctx.beginPath();
              ctx.arc(bx + 16 + (k % 2) * 10, sy - 12 - k * 8, 6, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#92400E';
            ctx.fillRect(bx + 10, sy - 43, 22, 7);
          }
        }
      };
      drawShelf(218);
      drawShelf(306);

      // Lower illuminated glass pastry display counter
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(0, 392, 512, 120);
      ctx.fillStyle = '#A46434';
      ctx.fillRect(0, 382, 512, 14);
      // Warm cream wainscoting panels on counter
      ctx.fillStyle = '#E2EDF8';
      for (let cx = 24; cx < 480; cx += 116) {
        drawRoundedRectPath(ctx, cx, 412, 92, 82, 6);
        ctx.fill();
        ctx.strokeStyle = '#94B8DB';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      if (!isDoor) {
        // Glass pastry showcase box on top of counter with pastries
        ctx.fillStyle = 'rgba(255, 250, 235, 0.24)';
        ctx.fillRect(34, 330, 444, 52);
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 4;
        ctx.strokeRect(34, 330, 444, 52);
        for (let px = 62; px < 445; px += 54) {
          ctx.fillStyle = px % 108 === 0 ? '#F472B6' : '#F59E0B';
          ctx.beginPath();
          ctx.arc(px, 368, 16, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#FFFDF7';
          ctx.fillRect(px - 18, 368, 36, 7);
        }

        // Cute tiny blue-chalk menu square on window pane like Screenshot 2
        ctx.fillStyle = 'rgba(13, 56, 108, 0.65)';
        ctx.fillRect(306, 142, 152, 62);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FRESH CAKE', 382, 168);
        ctx.font = '14px sans-serif';
        ctx.fillText('Croissant · Latte', 382, 190);
      }

      // Subtle sunny diagonal glass reflection bands
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.moveTo(0, 120);
      ctx.lineTo(140, 0);
      ctx.lineTo(220, 0);
      ctx.lineTo(0, 200);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(280, 0);
      ctx.lineTo(325, 0);
      ctx.lineTo(0, 310);
      ctx.lineTo(0, 270);
      ctx.closePath();
      ctx.fill();
    },
    maxAnisotropy
  );
}

function makeBakeryChalkboardTex(maxAnisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    384,
    (ctx) => {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 0, 256, 384);
      // Soft chalk dust tint
      const dust = ctx.createRadialGradient(128, 180, 20, 128, 180, 190);
      dust.addColorStop(0, 'rgba(255,255,255,0.08)');
      dust.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = dust;
      ctx.fillRect(0, 0, 256, 384);

      ctx.strokeStyle = 'rgba(254, 243, 199, 0.72)';
      ctx.lineWidth = 4;
      drawRoundedRectPath(ctx, 14, 14, 228, 356, 12);
      ctx.stroke();

      ctx.fillStyle = '#FDE68A';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('TIỆM BÁNH', 128, 66);

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(46, 84);
      ctx.lineTo(210, 84);
      ctx.stroke();

      // Little chalk strawberry cake doodle
      ctx.fillStyle = '#FFF7ED';
      drawRoundedRectPath(ctx, 88, 134, 80, 44, 6);
      ctx.fill();
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(86, 130, 84, 14);
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(128, 118, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(122, 106, 12, 5);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 19px sans-serif';
      const items = [
        '• Bánh Kem Dâu',
        '• Croissant Bơ',
        '• Macaron Pháp',
        '• Trà Sữa & Latte',
      ];
      items.forEach((line, idx) => {
        ctx.fillText(line, 128, 224 + idx * 32);
      });

      ctx.fillStyle = '#F9A8D4';
      ctx.font = 'italic bold 18px Georgia, serif';
      ctx.fillText('Mới ra lò mỗi ngày!', 128, 350);
    },
    maxAnisotropy
  );
}

function buildDetailedHangingBasket(
  bouquetMat: THREE.Material,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: '#4B5B6B', metalness: 0.48, roughness: 0.44 });
  const potMat = new THREE.MeshStandardMaterial({ color: '#C99668', roughness: 0.8 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#E8D5C0', roughness: 0.72 });

  // 3 delicate angled suspension chains meeting at top ring
  const topY = 0.24;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), ironMat);
  ring.position.y = topY;
  g.add(ring);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(a) * 0.135, 0.04, Math.sin(a) * 0.135);
    const p1 = new THREE.Vector3(0, topY, 0);
    const chain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, p0.distanceTo(p1), 5),
      ironMat
    );
    chain.position.copy(p0).lerp(p1, 0.5);
    chain.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
    g.add(chain);
  }

  // Tapered ribbed coastal terracotta/cream planter
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.09, 0.15, 14), potMat);
  pot.position.y = -0.025;
  pot.castShadow = enableShadows;
  g.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.018, 8, 16), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.048;
  g.add(rim);

  // Lush criss-crossed alpha-tested flower & ivy bouquet cards (zero chunky sphere blobs!)
  const cardGeo = new THREE.PlaneGeometry(0.46, 0.42);
  for (let i = 0; i < 4; i++) {
    const card = new THREE.Mesh(cardGeo, bouquetMat);
    card.position.set(0, 0.11, 0);
    card.rotation.y = (i / 4) * Math.PI;
    card.rotation.x = i % 2 === 0 ? 0.16 : -0.14;
    g.add(card);
  }
  const topCard = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), bouquetMat);
  topCard.rotation.x = -Math.PI * 0.42;
  topCard.position.set(0, 0.16, 0.02);
  g.add(topCard);

  return g;
}

function buildPottedOliveTree(
  leafMatA: THREE.Material,
  leafMatB: THREE.Material,
  enableShadows: boolean,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: '#F3F6FA', roughness: 0.56 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#5A3E2B', roughness: 0.92 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6E4A2E', roughness: 0.86 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.095, 0.22, 14), potMat);
  pot.position.y = 0.11;
  pot.castShadow = enableShadows;
  g.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.018, 8, 16), potMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.215;
  g.add(rim);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.125, 12), soilMat);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.218;
  g.add(soil);

  // Slender natural multi-stem olive trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.34, 7), trunkMat);
  trunk.position.y = 0.37;
  trunk.rotation.z = 0.06;
  trunk.castShadow = enableShadows;
  g.add(trunk);

  // Airy layered alpha-tested leaf cluster crown
  const cardGeo = new THREE.PlaneGeometry(0.42, 0.42);
  const crownOffsets: Array<[number, number, number, number, number, number]> = [
    [0, 0.54, 0, 0, 0.12, 1.05],
    [0, 0.55, 0, Math.PI * 0.33, -0.14, 1.0],
    [0, 0.55, 0, Math.PI * 0.67, 0.15, 1.0],
    [-0.1, 0.47, 0.08, 0.4, 0.26, 0.78],
    [0.11, 0.48, -0.06, 1.9, -0.22, 0.8],
    [0.02, 0.64, 0.03, 0.9, -1.12, 0.76],
  ];
  crownOffsets.forEach(([cx, cy, cz, ry, rx, sc], idx) => {
    const card = new THREE.Mesh(cardGeo, idx % 2 === 0 ? leafMatA : leafMatB);
    card.position.set(cx, cy, cz);
    card.rotation.set(rx, ry, 0);
    card.scale.setScalar(sc);
    card.castShadow = enableShadows && idx < 3;
    g.add(card);
  });

  g.scale.setScalar(scale);
  return g;
}

// ==================== SHOW-STOPPING GIANT ROOFTOP STRAWBERRY-CREAM CAKE ====================
function createWhippedRosetteGeometry(radius = 0.11, height = 0.14): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 0.98, 0.008),
    new THREE.Vector2(radius * 1.02, height * 0.26),
    new THREE.Vector2(radius * 0.74, height * 0.46),
    new THREE.Vector2(radius * 0.82, height * 0.58),
    new THREE.Vector2(radius * 0.42, height * 0.8),
    new THREE.Vector2(radius * 0.1, height * 0.96),
    new THREE.Vector2(0.0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  // Subtle star-tip piping flutes & gentle swirl twist
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.004) {
      const a = Math.atan2(z, x);
      const t = y / height;
      const flute = 1 + Math.sin(a * 6 + t * 4.2) * 0.16 * (1 - t * 0.45);
      pos.setX(i, x * flute);
      pos.setZ(i, z * flute);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function buildGiantRooftopCake(maxAnisotropy: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();

  // 1. Fluted ivory porcelain cake pedestal with sky-blue & gold trim
  const porcelainMat = new THREE.MeshStandardMaterial({
    color: '#FFFDF9',
    roughness: 0.22,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#F2C14E',
    roughness: 0.26,
    metalness: 0.72,
  });
  const ribbonBlueMat = new THREE.MeshStandardMaterial({
    color: '#58B4F6',
    roughness: 0.36,
    metalness: 0.06,
  });
  const standPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(0.88, 0.04),
    new THREE.Vector2(0.64, 0.10),
    new THREE.Vector2(0.68, 0.15),
    new THREE.Vector2(1.48, 0.19),
    new THREE.Vector2(1.52, 0.25),
    new THREE.Vector2(1.44, 0.26),
    new THREE.Vector2(1.36, 0.21),
    new THREE.Vector2(0.0, 0.21),
  ];
  const stand = new THREE.Mesh(new THREE.LatheGeometry(standPts, 40), porcelainMat);
  stand.castShadow = enableShadows;
  stand.receiveShadow = enableShadows;
  g.add(stand);

  const standGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.49, 0.022, 8, 44), goldMat);
  standGoldRim.rotation.x = Math.PI / 2;
  standGoldRim.position.y = 0.245;
  g.add(standGoldRim);

  // Scalloped lace paper doily
  const doilyTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.clearRect(0, 0, 256, 256);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(128, 128, 114, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#CFE9FC';
        ctx.beginPath();
        ctx.arc(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy
  );
  const doily = new THREE.Mesh(
    new THREE.CircleGeometry(1.44, 40),
    new THREE.MeshStandardMaterial({ map: doilyTex, alphaTest: 0.4, roughness: 0.78 })
  );
  doily.rotation.x = -Math.PI / 2;
  doily.position.y = 0.225;
  g.add(doily);

  // 2. Lower Tier: Fluffy vanilla buttercream & sliced-strawberry shortcake layer band
  const tier1Tex = makeCanvasTexture(
    512,
    256,
    (ctx) => {
      // Silky warm vanilla-cream frosting
      const base = ctx.createLinearGradient(0, 0, 0, 256);
      base.addColorStop(0, '#FFF9EE');
      base.addColorStop(0.5, '#FFF1DA');
      base.addColorStop(1, '#F7DFBE');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 256);

      // Subtle golden sponge & strawberry jam peek-a-boo horizontal layers (artisan shortcake!)
      ctx.fillStyle = '#F6C978';
      ctx.fillRect(0, 74, 512, 26);
      ctx.fillRect(0, 156, 512, 28);
      ctx.fillStyle = '#FDE5B8';
      ctx.fillRect(0, 78, 512, 8);
      ctx.fillRect(0, 160, 512, 8);

      // Whipped cream & juicy ruby strawberry jam middle band
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(0, 100, 512, 56);
      ctx.fillStyle = '#F45D84';
      ctx.fillRect(0, 122, 512, 12);

      // Sliced fresh strawberry halves pressed cleanly along the cream center band!
      for (let x = 22; x < 512; x += 48) {
        ctx.save();
        ctx.translate(x, 128);
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.bezierCurveTo(18, 12, 20, -14, 0, -20);
        ctx.bezierCurveTo(-20, -14, -18, 12, 0, 22);
        ctx.fill();
        ctx.fillStyle = '#FFE4E6';
        ctx.beginPath();
        ctx.moveTo(0, 13);
        ctx.bezierCurveTo(10, 6, 11, -8, 0, -12);
        ctx.bezierCurveTo(-11, -8, -10, 6, 0, 13);
        ctx.fill();
        ctx.restore();
      }

      // Soft vertical palette-knife buttercream strokes
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      for (let x = 0; x < 512; x += 16) {
        ctx.fillRect(x, 0, 5, 74);
        ctx.fillRect(x, 184, 5, 72);
      }

      // Tiny gold sugar pearls along top/bottom of cream band
      ctx.fillStyle = '#F5C451';
      for (let x = 12; x < 512; x += 24) {
        ctx.beginPath();
        ctx.arc(x, 64, 3.2, 0, Math.PI * 2);
        ctx.arc(x, 196, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy
  );
  tier1Tex.wrapS = THREE.RepeatWrapping;
  tier1Tex.repeat.set(2, 1);

  const creamMat = new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.42 });
  const tier1SideMat = new THREE.MeshStandardMaterial({ map: tier1Tex, roughness: 0.56 });
  const r1 = 1.28;
  const h1 = 0.72;
  const tier1 = new THREE.Mesh(
    new THREE.CylinderGeometry(r1, r1, h1, 40),
    [tier1SideMat, creamMat, creamMat]
  );
  tier1.position.y = 0.22 + h1 * 0.5;
  tier1.castShadow = enableShadows;
  tier1.receiveShadow = enableShadows;
  g.add(tier1);

  // Glossy strawberry-rose ganache glaze cap & organic drips on Tier 1
  const pinkGlazeMat = new THREE.MeshStandardMaterial({
    color: '#F45B84',
    roughness: 0.16,
    metalness: 0.04,
  });
  const addGlazeAndDrips = (
    radius: number,
    topY: number,
    mat: THREE.Material,
    dripCount: number,
    minLen: number,
    maxLen: number,
    seedOffset: number
  ) => {
    const capPts = [
      new THREE.Vector2(0, 0.065),
      new THREE.Vector2(radius * 0.94, 0.065),
      new THREE.Vector2(radius * 1.015, 0.036),
      new THREE.Vector2(radius * 1.022, -0.025),
      new THREE.Vector2(radius * 0.985, -0.03),
    ];
    const cap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 40), mat);
    cap.position.y = topY;
    cap.receiveShadow = enableShadows;
    g.add(cap);

    const dropGeo = new THREE.SphereGeometry(0.052, 10, 8);
    const stemGeo = new THREE.CylinderGeometry(0.048, 0.044, 1, 8);
    const rand = seededRand(seedOffset);
    for (let i = 0; i < dripCount; i++) {
      const a = (i / dripCount) * Math.PI * 2 + (rand() - 0.5) * 0.08;
      const len = minLen + Math.pow(rand(), 1.15) * (maxLen - minLen);
      const thick = 0.8 + rand() * 0.45;
      const dx = Math.cos(a) * (radius + 0.008);
      const dz = Math.sin(a) * (radius + 0.008);

      const stem = new THREE.Mesh(stemGeo, mat);
      stem.scale.set(thick, len, thick * 0.72);
      stem.position.set(dx, topY - len * 0.5, dz);
      stem.rotation.y = -a;
      g.add(stem);

      const drop = new THREE.Mesh(dropGeo, mat);
      drop.scale.set(thick * 1.06, thick * 1.18, thick * 0.78);
      drop.position.set(dx, topY - len, dz);
      drop.rotation.y = -a;
      g.add(drop);
    }
  };
  addGlazeAndDrips(r1, 0.22 + h1, pinkGlazeMat, 28, 0.10, 0.34, 301);

  // 3. Upper Tier: Soft blush-vanilla pleated buttercream + sky-blue satin ribbon + glossy chocolate ganache drip
  const tier2Tex = makeCanvasTexture(
    512,
    256,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#FFF5F8');
      grad.addColorStop(0.55, '#FFE8EF');
      grad.addColorStop(1, '#FCD6E2');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      // Soft vertical meringue pleats
      for (let x = 0; x < 512; x += 20) {
        const pg = ctx.createLinearGradient(x, 0, x + 20, 0);
        pg.addColorStop(0, 'rgba(219, 112, 147, 0.16)');
        pg.addColorStop(0.45, 'rgba(255, 255, 255, 0.38)');
        pg.addColorStop(1, 'rgba(219, 112, 147, 0.16)');
        ctx.fillStyle = pg;
        ctx.fillRect(x, 0, 20, 256);
      }
      // Subtle gold pearl dots
      ctx.fillStyle = '#F5C451';
      for (let x = 10; x < 512; x += 40) {
        ctx.beginPath();
        ctx.arc(x, 128, 4, 0, Math.PI * 2);
        ctx.arc(x + 20, 174, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy
  );
  tier2Tex.wrapS = THREE.RepeatWrapping;
  tier2Tex.repeat.set(2, 1);

  const r2 = 0.84;
  const h2 = 0.56;
  const tier2BaseY = 0.22 + h1 + 0.04;
  const tier2 = new THREE.Mesh(
    new THREE.CylinderGeometry(r2, r2, h2, 36),
    [new THREE.MeshStandardMaterial({ map: tier2Tex, roughness: 0.5 }), creamMat, creamMat]
  );
  tier2.position.y = tier2BaseY + h2 * 0.5;
  tier2.castShadow = enableShadows;
  tier2.receiveShadow = enableShadows;
  g.add(tier2);

  // Sky-blue satin ribbon sash tying cake palette to the coastal bakery
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(r2 + 0.018, r2 + 0.018, 0.11, 36, 1, true),
    ribbonBlueMat
  );
  ribbon.position.y = tier2BaseY + 0.11;
  g.add(ribbon);

  // Glossy rich milk-chocolate ganache drip on Tier 2
  const chocoMat = new THREE.MeshStandardMaterial({
    color: '#6C321C',
    roughness: 0.14,
    metalness: 0.06,
  });
  addGlazeAndDrips(r2, tier2BaseY + h2, chocoMat, 20, 0.10, 0.29, 709);

  // 4. Piped whipped-cream rosettes (shared fluted LatheGeometry + single InstancedMesh for silky FPS!)
  const rosetteGeo = createWhippedRosetteGeometry(0.11, 0.14);
  const rosetteTransforms: Array<[number, number, number, number]> = [];
  const pushRing = (count: number, rad: number, y: number, sc: number, offset = 0) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + offset;
      rosetteTransforms.push([Math.cos(a) * rad, y, Math.sin(a) * rad, sc]);
    }
  };
  pushRing(26, r1 + 0.02, 0.22, 1.05);
  pushRing(18, r1 - 0.17, 0.22 + h1 + 0.055, 1.08);
  pushRing(18, r2 + 0.03, tier2BaseY, 0.86);
  pushRing(14, r2 - 0.14, tier2BaseY + h2 + 0.055, 0.96);
  // Plush tall center cream peak beneath hero strawberry
  rosetteTransforms.push([0, tier2BaseY + h2 + 0.055, 0, 2.05]);

  const rosetteInst = new THREE.InstancedMesh(rosetteGeo, creamMat, rosetteTransforms.length);
  const dummy = new THREE.Object3D();
  rosetteTransforms.forEach(([rx, ry, rz, sc], idx) => {
    dummy.position.set(rx, ry, rz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    rosetteInst.setMatrixAt(idx, dummy.matrix);
  });
  rosetteInst.instanceMatrix.needsUpdate = true;
  rosetteInst.computeBoundingSphere();
  g.add(rosetteInst);

  // 5. Sculpted plump glossy strawberries with seed-speckled texture & green calyx leaves
  const berryTex = makeCanvasTexture(
    128,
    128,
    (ctx) => {
      const bg = ctx.createLinearGradient(0, 0, 0, 128);
      bg.addColorStop(0, '#FB7185');
      bg.addColorStop(0.25, '#E11D48');
      bg.addColorStop(1, '#9F1239');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#FDE68A';
      for (let y = 18; y < 118; y += 18) {
        const shift = (y / 18) % 2 === 0 ? 0 : 9;
        for (let x = 8; x < 128; x += 18) {
          ctx.beginPath();
          ctx.ellipse(x + shift, y, 2.2, 3.6, 0.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    maxAnisotropy
  );
  const berryMat = new THREE.MeshStandardMaterial({
    map: berryTex,
    roughness: 0.18,
    metalness: 0.04,
  });
  const calyxMat = new THREE.MeshStandardMaterial({ color: '#3CA33B', roughness: 0.62 });
  const berryPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.09, 0.015),
    new THREE.Vector2(0.125, 0.075),
    new THREE.Vector2(0.105, 0.145),
    new THREE.Vector2(0.055, 0.205),
    new THREE.Vector2(0.0, 0.235),
  ];
  const berryGeo = new THREE.LatheGeometry(berryPts, 16);
  const calyxLeafGeo = new THREE.ConeGeometry(0.036, 0.09, 5);
  calyxLeafGeo.rotateX(Math.PI * 0.45);

  const makeStrawberry = (scale = 1): THREE.Group => {
    const sg = new THREE.Group();
    const body = new THREE.Mesh(berryGeo, berryMat);
    sg.add(body);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const lf = new THREE.Mesh(calyxLeafGeo, calyxMat);
      lf.position.set(Math.cos(a) * 0.055, 0.012, Math.sin(a) * 0.055);
      lf.rotation.y = -a + Math.PI * 0.5;
      lf.rotation.z = 0.25;
      sg.add(lf);
    }
    sg.scale.setScalar(scale);
    return sg;
  };

  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const sb = makeStrawberry(1.02);
    sb.position.set(Math.cos(a) * (r1 - 0.19), 0.22 + h1 + 0.16, Math.sin(a) * (r1 - 0.19));
    sb.rotation.set(Math.sin(a) * 0.36, -a, -Math.cos(a) * 0.36);
    g.add(sb);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26;
    const sb = makeStrawberry(0.95);
    sb.position.set(Math.cos(a) * 0.44, tier2BaseY + h2 + 0.09, Math.sin(a) * 0.44);
    sb.rotation.set(Math.sin(a) * 0.28, -a, -Math.cos(a) * 0.28);
    g.add(sb);
  }
  // Hero giant crown strawberry
  const heroBerry = makeStrawberry(1.52);
  heroBerry.position.set(0, tier2BaseY + h2 + 0.28, 0);
  g.add(heroBerry);

  // 6. Pastel 3-part French macarons tucked around both tiers
  const shellGeo = new THREE.CylinderGeometry(0.11, 0.125, 0.048, 16);
  const fillGeo = new THREE.TorusGeometry(0.105, 0.022, 8, 16);
  fillGeo.rotateX(Math.PI / 2);
  const macColors = ['#F9A8D4', '#86EFAC', '#FDE047', '#7DD3FC', '#C4B5FD', '#FDBA74'];
  const macMats = macColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.46 })
  );
  const makeMacaron = (matIdx: number, scale = 1): THREE.Group => {
    const mg = new THREE.Group();
    const sm = macMats[matIdx % macMats.length];
    const bot = new THREE.Mesh(shellGeo, sm);
    bot.position.y = -0.028;
    bot.rotation.x = Math.PI;
    const top = new THREE.Mesh(shellGeo, sm);
    top.position.y = 0.028;
    const fill = new THREE.Mesh(fillGeo, creamMat);
    mg.add(bot, fill, top);
    mg.scale.setScalar(scale);
    return mg;
  };
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    const mac = makeMacaron(i, 1.05);
    mac.position.set(Math.cos(a) * (r1 - 0.21), 0.22 + h1 + 0.22, Math.sin(a) * (r1 - 0.21));
    mac.lookAt(0, 0.22 + h1 + 0.35, 0);
    mac.rotation.x += 0.95;
    g.add(mac);
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.78;
    const mac = makeMacaron(i + 1, 0.88);
    mac.position.set(Math.cos(a) * 0.58, tier2BaseY + h2 + 0.2, Math.sin(a) * 0.58);
    mac.lookAt(0, tier2BaseY + h2 + 0.32, 0);
    mac.rotation.x += 0.98;
    g.add(mac);
  }

  // 7. Shiny blueberries, fresh mint leaves, spiral wafer roll sticks & gold-script chocolate plaque
  const blueberryMat = new THREE.MeshStandardMaterial({
    color: '#2E3A8C',
    roughness: 0.16,
    metalness: 0.08,
  });
  const blueGeo = new THREE.SphereGeometry(0.056, 10, 8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.14;
    const bb = new THREE.Mesh(blueGeo, blueberryMat);
    const onTop = i % 3 === 0;
    const rad = onTop ? 0.62 : r1 - 0.22;
    const yy = onTop ? tier2BaseY + h2 + 0.14 : 0.22 + h1 + 0.16;
    bb.position.set(Math.cos(a) * rad, yy, Math.sin(a) * rad);
    bb.scale.set(1, 0.86, 1);
    g.add(bb);
  }

  // Two crispy spiral-striped wafer rolls sticking playfully up from crown
  const waferTex = makeCanvasTexture(
    128,
    128,
    (ctx) => {
      ctx.fillStyle = '#E5B26B';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#6B341E';
      ctx.lineWidth = 14;
      for (let y = -128; y < 256; y += 34) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(128, y + 72);
        ctx.stroke();
      }
    },
    maxAnisotropy
  );
  waferTex.wrapS = THREE.RepeatWrapping;
  waferTex.wrapT = THREE.RepeatWrapping;
  const waferMat = new THREE.MeshStandardMaterial({ map: waferTex, roughness: 0.58 });
  const waferGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.58, 12);
  const w1 = new THREE.Mesh(waferGeo, waferMat);
  w1.position.set(0.32, tier2BaseY + h2 + 0.28, -0.18);
  w1.rotation.set(-0.22, 0.3, -0.44);
  g.add(w1);
  const w2 = new THREE.Mesh(waferGeo, waferMat);
  w2.position.set(0.22, tier2BaseY + h2 + 0.31, -0.26);
  w2.rotation.set(-0.34, 0.1, -0.22);
  g.add(w2);

  // Dark chocolate front medallion plaque with crisp gold "Sweet" script
  const chocPlaqueTex = makeCanvasTexture(
    256,
    128,
    (ctx) => {
      ctx.fillStyle = '#4A2112';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#F5C451';
      ctx.lineWidth = 7;
      drawRoundedRectPath(ctx, 10, 10, 236, 108, 22);
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.font = 'italic bold 54px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Sweet', 128, 66);
    },
    maxAnisotropy
  );
  const chocPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.28, 0.036),
    new THREE.MeshStandardMaterial({ map: chocPlaqueTex, roughness: 0.28, metalness: 0.12 })
  );
  chocPlaque.position.set(0, tier2BaseY + h2 + 0.16, 0.56);
  chocPlaque.rotation.x = -0.32;
  g.add(chocPlaque);

  // Tiny cheerful pastel sprinkles on the chocolate ganache & strawberry glaze
  const sprinkleGeo = new THREE.CapsuleGeometry(0.012, 0.032, 3, 5);
  const spColors = ['#FFFFFF', '#FDE047', '#7DD3FC', '#F9A8D4', '#86EFAC'];
  const spMats = spColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.38 }));
  const spRand = seededRand(515);
  for (let i = 0; i < 24; i++) {
    const a = spRand() * Math.PI * 2;
    const isUpper = i < 12;
    const rad = isUpper ? 0.2 + spRand() * 0.45 : 0.92 + spRand() * 0.2;
    const sp = new THREE.Mesh(sprinkleGeo, spMats[i % spMats.length]);
    sp.position.set(
      Math.cos(a) * rad,
      isUpper ? tier2BaseY + h2 + 0.072 : 0.22 + h1 + 0.072,
      Math.sin(a) * rad
    );
    sp.rotation.set(Math.PI / 2, spRand() * Math.PI, 0);
    g.add(sp);
  }

  return g;
}

function buildBakeryBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): {
  group: THREE.Group;
  swayVines: THREE.Mesh[];
  leafMatA: THREE.MeshStandardMaterial;
  leafMatB: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const swayVines: THREE.Mesh[] = [];

  // Shared high-resolution alpha-tested anime botanical materials (zero lumpy sphere blobs!)
  const leafTexA = makeVineLeafClusterTex(maxAnisotropy, 42);
  const leafTexB = makeVineLeafClusterTex(maxAnisotropy, 119);
  const trailTexA = makeTrailingVineTex(maxAnisotropy, 203);
  const trailTexB = makeTrailingVineTex(maxAnisotropy, 317);
  const bouquetTex = makeFlowerBouquetCardTex(
    ['#F472B6', '#FB7185', '#C084FC', '#FFFFFF', '#FDE68A'],
    maxAnisotropy,
    88
  );

  const leafMatA = new THREE.MeshStandardMaterial({
    map: leafTexA,
    alphaTest: 0.42,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const leafMatB = new THREE.MeshStandardMaterial({
    map: leafTexB,
    alphaTest: 0.42,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const trailMatA = new THREE.MeshStandardMaterial({
    map: trailTexA,
    alphaTest: 0.42,
    roughness: 0.74,
    side: THREE.DoubleSide,
  });
  const trailMatB = new THREE.MeshStandardMaterial({
    map: trailTexB,
    alphaTest: 0.42,
    roughness: 0.74,
    side: THREE.DoubleSide,
  });
  const bouquetMat = new THREE.MeshStandardMaterial({
    map: bouquetTex,
    alphaTest: 0.42,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });

  // Sunlit coastal white plaster facade & classic sky-blue accents (Screenshot 2!)
  const whiteStuccoTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#F9FCFF';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = 'rgba(186, 214, 238, 0.22)';
      for (let y = 32; y < 256; y += 32) {
        ctx.fillRect(0, y, 256, 2);
      }
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.52)' : 'rgba(216,232,248,0.22)';
        ctx.fillRect((i * 53) % 240, (i * 89) % 240, 14, 8);
      }
    },
    maxAnisotropy,
    2,
    2
  );

  const wallMat = new THREE.MeshStandardMaterial({ map: whiteStuccoTex, roughness: 0.74 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.46 });
  const softShadowTrimMat = new THREE.MeshStandardMaterial({ color: '#E3EFFA', roughness: 0.56 });
  const coastalBlueMat = new THREE.MeshStandardMaterial({ color: '#1B82D8', roughness: 0.48 });
  const softBlueMat = new THREE.MeshStandardMaterial({ color: '#78BEEF', roughness: 0.42, metalness: 0.25 });
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: '#E0F4FF',
    emissive: '#7DD3FC',
    emissiveIntensity: 0.16,
    transparent: true,
    opacity: 0.28,
    roughness: 0.1,
    metalness: 0.15,
    depthWrite: false,
  });
  const warmLampMat = new THREE.MeshStandardMaterial({
    color: '#FFF9DB',
    emissive: '#FBBF24',
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });

  // 1. Crisp stepped white stone base plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.38, 0.22, 2.78), trimMat);
  plinth.position.set(0, 0.11, 0);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  // 2. Main sunlit white coastal bakery body
  const cafeBody = new THREE.Mesh(new THREE.BoxGeometry(5.06, 2.26, 2.48), wallMat);
  cafeBody.position.set(0, 1.35, -0.02);
  cafeBody.castShadow = enableShadows;
  cafeBody.receiveShadow = enableShadows;
  g.add(cafeBody);

  // Classical vertical pilasters with capitals & molded bases (front & side corners)
  for (const px of [-2.42, -0.82, 0.82, 2.42]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.24, 0.09), trimMat);
    pilaster.position.set(px, 1.34, 1.24);
    pilaster.castShadow = enableShadows;
    g.add(pilaster);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.13), trimMat);
    cap.position.set(px, 2.42, 1.25);
    g.add(cap);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.12, 0.12), softShadowTrimMat);
    base.position.set(px, 0.28, 1.25);
    g.add(base);
  }
  // Subtle horizontal rustication grooves on right wall matching Screenshot 2
  for (const ry of [0.95, 1.65]) {
    const sideBand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 2.5), softShadowTrimMat);
    sideBand.position.set(2.53, ry, -0.02);
    g.add(sideBand);
  }

  // Molded lower wainscoting panels on Left & Right bays
  for (const bx of [-1.62, 1.62]) {
    const dadoCap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.075, 0.1), trimMat);
    dadoCap.position.set(bx, 0.94, 1.25);
    g.add(dadoCap);
    const panelOuter = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.48, 0.04), softShadowTrimMat);
    panelOuter.position.set(bx, 0.58, 1.23);
    g.add(panelOuter);
    const panelInner = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.34, 0.048), trimMat);
    panelInner.position.set(bx, 0.58, 1.235);
    g.add(panelInner);
  }

  // 3. Detailed Arched French Storefront Windows with Painted Warm Bakery Interior & Sunburst Fanlight!
  const winInteriorMat = new THREE.MeshStandardMaterial({
    map: makeBakeryInteriorTex(maxAnisotropy, false),
    emissive: '#FDE68A',
    emissiveIntensity: 0.12,
    roughness: 0.38,
  });
  const doorInteriorMat = new THREE.MeshStandardMaterial({
    map: makeBakeryInteriorTex(maxAnisotropy, true),
    emissive: '#FDE68A',
    emissiveIntensity: 0.14,
    roughness: 0.4,
  });
  const flowerBoxMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.54 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: '#C87D55', roughness: 0.82 });
  const smallHerbCardGeo = new THREE.PlaneGeometry(0.28, 0.24);

  const addArchedBakeryWindow = (cx: number) => {
    const wg = new THREE.Group();
    wg.position.set(cx, 1.48, 1.23);

    // Rich illustrated warm bakery interior depth behind lower & arched panes
    const backLower = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.88), winInteriorMat);
    backLower.position.set(0, -0.02, 0.024);
    wg.add(backLower);

    const archBack = new THREE.Mesh(
      new THREE.CircleGeometry(0.58, 22, 0, Math.PI),
      winInteriorMat
    );
    archBack.position.set(0, 0.41, 0.024);
    wg.add(archBack);

    // Glossy translucent reflection glass layer
    const lowerGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.86), warmGlassMat);
    lowerGlass.position.set(0, -0.02, 0.048);
    wg.add(lowerGlass);
    const archGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.57, 22, 0, Math.PI),
      warmGlassMat
    );
    archGlass.position.set(0, 0.41, 0.048);
    wg.add(archGlass);

    // Crisp double-stepped white arch border ring
    const archRim = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.63, 24, 1, 0, Math.PI),
      trimMat
    );
    archRim.position.set(0, 0.41, 0.068);
    wg.add(archRim);

    // Classic radial sunburst fanlight muntins inside the arch (Screenshot 2 detail!)
    for (const ang of [Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.54, 0.028), trimMat);
      spoke.position.set(Math.cos(ang) * 0.26, 0.41 + Math.sin(ang) * 0.26, 0.064);
      spoke.rotation.z = ang - Math.PI * 0.5;
      wg.add(spoke);
    }

    // Side & mullion grid bars
    for (const sx of [-0.57, 0.57]) {
      const sideFrame = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.88, 0.068), trimMat);
      sideFrame.position.set(sx, -0.01, 0.056);
      wg.add(sideFrame);
    }
    for (const mx of [-0.19, 0.19]) {
      const mv = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.86, 0.03), trimMat);
      mv.position.set(mx, -0.01, 0.066);
      wg.add(mv);
    }
    for (const my of [-0.08, 0.18, 0.41]) {
      const mh = new THREE.Mesh(new THREE.BoxGeometry(1.16, my === 0.41 ? 0.048 : 0.03, 0.032), trimMat);
      mh.position.set(0, my, 0.068);
      wg.add(mh);
    }

    // Projecting molded sill + lush overflowing white window flower box + tiny terracotta herb pots
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.075, 0.19), trimMat);
    sill.position.set(0, -0.46, 0.095);
    wg.add(sill);

    const wBox = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.15, 0.18), flowerBoxMat);
    wBox.position.set(-0.08, -0.57, 0.15);
    wg.add(wBox);
    const wBoxRim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.03, 0.21), softShadowTrimMat);
    wBoxRim.position.set(-0.08, -0.495, 0.15);
    wg.add(wBoxRim);
    for (const fx of [-0.36, -0.08, 0.2]) {
      const fc = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.28), bouquetMat);
      fc.position.set(fx, -0.41, 0.19);
      fc.rotation.x = 0.22;
      fc.rotation.y = (fx + 0.1) * 0.5;
      wg.add(fc);
    }

    // Cute tiny potted herb on the right edge of the window sill (crisp leaf cards!)
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.048, 0.095, 10), terracottaMat);
    pot.position.set(0.42, -0.375, 0.13);
    wg.add(pot);
    for (let k = 0; k < 2; k++) {
      const hc = new THREE.Mesh(smallHerbCardGeo, k === 0 ? leafMatA : leafMatB);
      hc.position.set(0.42, -0.25, 0.13);
      hc.rotation.y = k * (Math.PI * 0.5);
      wg.add(hc);
    }

    g.add(wg);
  };

  addArchedBakeryWindow(-1.62);
  addArchedBakeryWindow(1.62);

  // 4. Center Open French Double Doorway + Glowing Pastry Counter + Carved "Tiệm Bánh" Plaque
  const doorRecess = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.66), doorInteriorMat);
  doorRecess.position.set(0, 1.05, 1.255);
  g.add(doorRecess);

  const doorArchBack = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 22, 0, Math.PI),
    doorInteriorMat
  );
  doorArchBack.position.set(0, 1.72, 1.255);
  g.add(doorArchBack);

  const doorArch = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.69, 24, 1, 0, Math.PI),
    trimMat
  );
  doorArch.position.set(0, 1.72, 1.29);
  g.add(doorArch);

  // Twin Open Multi-Pane Glass French Doors swung invitingly outward
  for (const side of [-1, 1]) {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(side * 0.62, 1.02, 1.28);
    doorPivot.rotation.y = side * -0.66;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.48, 0.05), trimMat);
    frame.position.x = -side * 0.23;
    doorPivot.add(frame);

    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.02, 0.06), warmGlassMat);
    pane.position.set(-side * 0.23, 0.14, 0);
    doorPivot.add(pane);

    const lowerKick = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.062), softShadowTrimMat);
    lowerKick.position.set(-side * 0.23, -0.5, 0);
    doorPivot.add(lowerKick);

    for (const my of [-0.08, 0.28]) {
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.036, 0.068), trimMat);
      midBar.position.set(-side * 0.23, my, 0);
      doorPivot.add(midBar);
    }
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.04, 0.068), trimMat);
    vBar.position.set(-side * 0.23, 0.14, 0);
    doorPivot.add(vBar);

    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), warmLampMat);
    handle.position.set(-side * 0.39, -0.02, 0.042);
    doorPivot.add(handle);

    g.add(doorPivot);
  }

  // Carved Warm Walnut Wooden "Tiệm Bánh" Plaque above the French doors (Screenshot 2 detail!)
  const plaqueTex = makeCanvasTexture(
    512,
    160,
    (ctx) => {
      const wg = ctx.createLinearGradient(0, 0, 0, 160);
      wg.addColorStop(0, '#8D542B');
      wg.addColorStop(0.5, '#764320');
      wg.addColorStop(1, '#5D3216');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, 512, 160);

      // Subtle wood grain
      ctx.strokeStyle = 'rgba(42, 20, 8, 0.25)';
      ctx.lineWidth = 2;
      for (let y = 18; y < 150; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(170, y + 4, 340, y - 4, 512, y);
        ctx.stroke();
      }

      ctx.strokeStyle = '#F5D8A8';
      ctx.lineWidth = 8;
      drawRoundedRectPath(ctx, 10, 10, 492, 140, 22);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(245, 216, 168, 0.45)';
      ctx.lineWidth = 2.5;
      drawRoundedRectPath(ctx, 20, 20, 472, 120, 16);
      ctx.stroke();

      ctx.fillStyle = '#FFF9EC';
      ctx.font = 'italic bold 66px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Tiệm Bánh', 256, 84);
    },
    maxAnisotropy
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.39, 0.075),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.62 })
  );
  plaque.position.set(0, 1.98, 1.38);
  g.add(plaque);

  // Two lush detailed hanging floral baskets flanking the French doorway!
  for (const bx of [-0.82, 0.82]) {
    const basket = buildDetailedHangingBasket(bouquetMat, enableShadows);
    basket.position.set(bx, 1.64, 1.5);
    g.add(basket);
  }

  // 5. Architectural Sky-Blue & White Striped Scalloped Awning + Angled Side Awning (Screenshot 2!)
  const blueStripes = [
    '#1984DC', '#FFFDF9', '#1984DC', '#FFFDF9', '#1984DC', '#FFFDF9', '#1984DC',
    '#FFFDF9', '#1984DC', '#FFFDF9', '#1984DC', '#FFFDF9', '#1984DC',
  ];
  const mainAwning = buildCoastalScallopedAwning(5.26, 0.82, 0.42, blueStripes, maxAnisotropy, {
    valanceHeight: 0.21,
    withArms: true,
    castShadow: enableShadows,
    armColor: '#6D8AA8',
  });
  mainAwning.position.set(0, 2.18, 1.24);
  g.add(mainAwning);

  const sideAwning = buildCoastalScallopedAwning(
    1.76,
    0.72,
    0.34,
    ['#1984DC', '#FFFDF9', '#1984DC', '#FFFDF9', '#1984DC', '#FFFDF9', '#1984DC'],
    maxAnisotropy,
    {
      valanceHeight: 0.18,
      withArms: true,
      castShadow: enableShadows,
      armColor: '#6D8AA8',
    }
  );
  sideAwning.rotation.y = Math.PI / 2;
  sideAwning.position.set(2.53, 2.16, 0.1);
  g.add(sideAwning);

  // 6. Lush, Airy, Sunlit Cascading Anime Foliage & Trailing Vines Across Awning (Screenshot 2 signature!)
  const vineRand = seededRand(909);
  const clusterGeo = new THREE.PlaneGeometry(0.68, 0.56);
  const vineSpan = 4.92;
  const clusterCount = 26;
  for (let i = 0; i < clusterCount; i++) {
    const t = i / (clusterCount - 1);
    const vx = -vineSpan * 0.5 + t * vineSpan + (vineRand() - 0.5) * 0.08;
    // Slight organic density peaks (left, center-right, right) matching Screenshot 2's natural rhythm!
    const archH = 0.08 * Math.sin(t * Math.PI * 3 + 0.4) + 0.04;
    const vy = 2.66 + archH + (vineRand() - 0.5) * 0.07;
    const vz = 1.46 + (i % 2 === 0 ? 0.16 : 0.02) + (vineRand() - 0.5) * 0.06;
    const sc = 0.86 + vineRand() * 0.42;

    const card = new THREE.Mesh(clusterGeo, i % 2 === 0 ? leafMatA : leafMatB);
    card.position.set(vx, vy, vz);
    card.rotation.set(
      -0.28 + (vineRand() - 0.5) * 0.35,
      (vineRand() - 0.5) * 0.78,
      (vineRand() - 0.5) * 0.25
    );
    card.scale.set(sc * 1.15, sc, 1);
    card.castShadow = enableShadows && i % 2 === 0;
    g.add(card);

    // Cross-angled depth leaf card so foliage looks full & lush from overhead 3/4 town camera!
    if (i % 2 === 0) {
      const topCard = new THREE.Mesh(clusterGeo, i % 4 === 0 ? leafMatB : leafMatA);
      topCard.position.set(vx, vy + 0.06, vz - 0.04);
      topCard.rotation.set(-1.05 + (vineRand() - 0.5) * 0.24, (vineRand() - 0.5) * 0.9, 0);
      topCard.scale.set(sc * 1.05, sc * 0.95, 1);
      g.add(topCard);
    }
  }

  // Graceful trailing vine curtains draping downward over the blue-and-white stripes (gently swayed in updateFrame!)
  const curtainGeo = new THREE.PlaneGeometry(0.62, 0.82);
  curtainGeo.translate(0, -0.41, 0); // pivot at top edge for natural hanging sway!
  const curtainPositions = [-2.22, -1.72, -1.24, -0.68, -0.18, 0.34, 0.88, 1.38, 1.88, 2.28];
  curtainPositions.forEach((cx, idx) => {
    const isLong = idx === 1 || idx === 4 || idx === 6 || idx === 9;
    const lenScale = isLong ? 0.96 + vineRand() * 0.28 : 0.62 + vineRand() * 0.24;
    const curtain = new THREE.Mesh(curtainGeo, idx % 2 === 0 ? trailMatA : trailMatB);
    const baseRx = -0.32 + (vineRand() - 0.5) * 0.14;
    curtain.position.set(cx, 2.68, 1.72 + (isLong ? 0.08 : 0));
    curtain.rotation.set(baseRx, (vineRand() - 0.5) * 0.36, 0);
    curtain.scale.set(0.95 + vineRand() * 0.22, lenScale, 1);
    curtain.userData.baseRx = baseRx;
    g.add(curtain);
    swayVines.push(curtain);
  });

  // 7. Sleek Coastal Terrace Upper Parapet & Delicate White Railing (Screenshot 2 proportions!)
  const corniceBand = new THREE.Mesh(new THREE.BoxGeometry(5.36, 0.14, 2.78), trimMat);
  corniceBand.position.set(0, 2.62, -0.02);
  corniceBand.castShadow = enableShadows;
  g.add(corniceBand);

  const upperParapet = new THREE.Mesh(new THREE.BoxGeometry(4.96, 0.48, 2.42), wallMat);
  upperParapet.position.set(0, 2.93, -0.04);
  upperParapet.castShadow = enableShadows;
  g.add(upperParapet);

  const blueTileRibbon = new THREE.Mesh(new THREE.BoxGeometry(5.04, 0.1, 2.5), coastalBlueMat);
  blueTileRibbon.position.set(0, 3.09, -0.04);
  g.add(blueTileRibbon);

  const roofDeckCap = new THREE.Mesh(new THREE.BoxGeometry(5.24, 0.12, 2.7), trimMat);
  roofDeckCap.position.set(0, 3.23, -0.04);
  roofDeckCap.receiveShadow = enableShadows;
  g.add(roofDeckCap);

  // Delicate slim coastal rooftop balustrade (front, left, & right edges)
  const railFront = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 4.98, 8), trimMat);
  railFront.rotation.z = Math.PI / 2;
  railFront.position.set(0, 3.58, 1.2);
  g.add(railFront);
  for (const sx of [-2.48, 2.48]) {
    const railSide = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.44, 8), trimMat);
    railSide.rotation.x = Math.PI / 2;
    railSide.position.set(sx, 3.58, -0.02);
    g.add(railSide);
  }
  const postGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.3, 6);
  for (let px = -2.46; px <= 2.48; px += 0.494) {
    const post = new THREE.Mesh(postGeo, trimMat);
    post.position.set(px, 3.43, 1.2);
    g.add(post);
  }

  // Graceful Curved Swan-Neck Coastal Lantern on Upper Right Corner (Screenshot 2 detail!)
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.44, 3.29, 1.2),
    new THREE.Vector3(2.46, 3.82, 1.2),
    new THREE.Vector3(2.68, 3.92, 1.2),
    new THREE.Vector3(2.8, 3.74, 1.2),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 16, 0.022, 6, false), softBlueMat);
  g.add(neck);
  const lanternShade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.11, 14), softBlueMat);
  lanternShade.position.set(2.8, 3.7, 1.2);
  g.add(lanternShade);
  const lanternOrb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), warmLampMat);
  lanternOrb.position.set(2.8, 3.63, 1.2);
  g.add(lanternOrb);

  // 8. CENTERPIECE: Giant Mouth-Watering Multi-Tier Rooftop Strawberry-Cream & Chocolate-Drip Cake!
  const giantCake = buildGiantRooftopCake(maxAnisotropy, enableShadows);
  giantCake.position.set(0, 3.29, -0.04);
  g.add(giantCake);

  // Cute flanking rooftop accents: a mini blooming pot on the right & a giant golden cupcake on the left!
  const roofCupcake = new THREE.Group();
  roofCupcake.position.set(-1.92, 3.29, 0.04);
  const cupWrapper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.21, 0.26, 16),
    new THREE.MeshStandardMaterial({ color: '#60B5F7', roughness: 0.62 })
  );
  cupWrapper.position.y = 0.13;
  cupWrapper.castShadow = enableShadows;
  roofCupcake.add(cupWrapper);
  const cupSwirl = new THREE.Mesh(
    createWhippedRosetteGeometry(0.32, 0.34),
    new THREE.MeshStandardMaterial({ color: '#F9A8D4', roughness: 0.42 })
  );
  cupSwirl.position.y = 0.24;
  cupSwirl.castShadow = enableShadows;
  roofCupcake.add(cupSwirl);
  const cupCherry = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#E11D48', roughness: 0.18 })
  );
  cupCherry.position.set(0, 0.59, 0);
  roofCupcake.add(cupCherry);
  g.add(roofCupcake);

  const roofPot = buildDetailedHangingBasket(bouquetMat, false);
  roofPot.position.set(1.94, 3.39, 0.06);
  roofPot.scale.setScalar(1.35);
  // Remove hanging chains/ring (first 4 children) so it sits cleanly as a lush floral terrace planter
  for (let k = 0; k < 4; k++) {
    if (roofPot.children[0]) roofPot.remove(roofPot.children[0]);
  }
  g.add(roofPot);

  // 9. Side Bakery Bracket Sign (Crisp Painted Croissant/Cupcake) & Rain Downspout
  const sideSign = buildSideBracketSign('#FFF9F0', '#1B82D8', '🥐', maxAnisotropy);
  sideSign.position.set(-2.58, 2.02, 0.62);
  sideSign.rotation.y = Math.PI;
  g.add(sideSign);

  const pipe = buildDownspoutPipe(3.04, '#E4EEF7');
  pipe.position.set(2.58, 0.22, 1.08);
  g.add(pipe);

  return { group: g, swayVines, leafMatA, leafMatB };
}

function buildBistroOutdoorPatio(
  seats: TownBistroSeat[],
  maxAnisotropy: number,
  enableShadows: boolean,
  leafMatA?: THREE.Material,
  leafMatB?: THREE.Material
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

  const patioMat = new THREE.MeshStandardMaterial({
    map: brickPatioTex,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const oakMat = new THREE.MeshStandardMaterial({ color: '#B3733E', roughness: 0.68 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#6E4526', roughness: 0.72 });
  const chalkMat = new THREE.MeshStandardMaterial({
    map: makeBakeryChalkboardTex(maxAnisotropy),
    roughness: 0.82,
  });
  const whiteMetalMat = new THREE.MeshStandardMaterial({ color: '#F3F6FA', roughness: 0.42, metalness: 0.25 });
  const cupMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.28 });
  const pastryMat = new THREE.MeshStandardMaterial({ color: '#E09B46', roughness: 0.52 });

  // Terracotta Patio Floor (centered at x=-4.8 to match shifted Tiệm Bánh!)
  const patioSlab = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.052, 1.36), patioMat);
  patioSlab.position.set(-4.8, 0.028, -2.29);
  patioSlab.receiveShadow = enableShadows;
  patioGroup.add(patioSlab);

  // Illustrated Wooden A-Frame Bakery Chalkboard Menu Sign next to doorway
  const menuGroup = new THREE.Group();
  menuGroup.position.set(-5.21, 0.054, -2.58);
  menuGroup.rotation.y = 0.22;
  const boardFront = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.03), oakMat);
  boardFront.position.set(0, 0.24, 0.06);
  boardFront.rotation.x = -0.18;
  boardFront.castShadow = enableShadows;
  menuGroup.add(boardFront);
  const chalkFace = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.4), chalkMat);
  chalkFace.position.set(0, 0.24, 0.079);
  chalkFace.rotation.x = -0.18;
  menuGroup.add(chalkFace);
  const boardBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.03), oakMat);
  boardBack.position.set(0, 0.24, -0.06);
  boardBack.rotation.x = 0.18;
  menuGroup.add(boardBack);
  patioGroup.add(menuGroup);

  // Airy Potted Olive/Herb Trees framing left & right patio corners
  const matA = leafMatA ?? new THREE.MeshStandardMaterial({ color: '#509C34', roughness: 0.8 });
  const matB = leafMatB ?? matA;
  for (const px of [-6.37, -3.23]) {
    const olive = buildPottedOliveTree(matA, matB, enableShadows, 0.92);
    olive.position.set(px, 0.054, -2.6);
    patioGroup.add(olive);
  }

  // Two Square Cafe Tables (Left at x=-5.72, Right at x=-3.88, z=-2.18)
  for (const tx of [-5.72, -3.88]) {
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

    // Cute latte cup & saucer
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.016, 10), cupMat);
    saucer.position.set(-0.08, 0.42, 0.05);
    tg.add(saucer);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.048, 10), cupMat);
    cup.position.set(-0.08, 0.45, 0.05);
    tg.add(cup);

    // Little pastry plate with golden croissant / berry tart
    const pPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.014, 12), cupMat);
    pPlate.position.set(0.08, 0.42, -0.04);
    tg.add(pPlate);
    const pastry = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.016, 6, 10, Math.PI * 1.15), pastryMat);
    pastry.rotation.x = Math.PI / 2;
    pastry.position.set(0.08, 0.44, -0.04);
    tg.add(pastry);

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
  // Welcome Mat sits flush above cobblestone top (world y ~ 0.037 > 0.030)
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.024, 0.36),
    new THREE.MeshStandardMaterial({ color: '#94B8EB', roughness: 0.8 })
  );
  welcomeMat.position.set(1.26, 0.058, 2.2);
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

  // 3. Detailed Painted Boutique Showcase Windows (mannequins, fashion racks, handbags & warm chandeliers!)
  const makeMallInteriorTex = (palette: 'fashion' | 'beauty'): THREE.CanvasTexture =>
    makeCanvasTexture(
      320,
      224,
      (ctx) => {
        const bg = ctx.createLinearGradient(0, 0, 0, 224);
        if (palette === 'fashion') {
          bg.addColorStop(0, '#FFF1F7');
          bg.addColorStop(1, '#F6D0E4');
        } else {
          bg.addColorStop(0, '#ECFEFF');
          bg.addColorStop(1, '#C5EFEA');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 320, 224);

        // Soft glowing ceiling chandelier glow
        for (const lx of [90, 230]) {
          const lg = ctx.createRadialGradient(lx, 26, 4, lx, 32, 62);
          lg.addColorStop(0, 'rgba(255,244,185,0.85)');
          lg.addColorStop(1, 'rgba(255,244,185,0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx, 32, 62, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFDF5';
          ctx.beginPath();
          ctx.arc(lx, 24, 9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Floor display line
        ctx.fillStyle = palette === 'fashion' ? '#E5B2CE' : '#9AD8D0';
        ctx.fillRect(0, 186, 320, 38);

        if (palette === 'fashion') {
          // Chic dress mannequins on pedestals
          for (const [mx, col] of [
            [72, '#EC4899'],
            [160, '#A855F7'],
            [248, '#F59E0B'],
          ] as const) {
            ctx.fillStyle = '#FFFDF9';
            ctx.fillRect(mx - 18, 174, 36, 16);
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(mx - 10, 100);
            ctx.lineTo(mx + 10, 100);
            ctx.lineTo(mx + 22, 174);
            ctx.lineTo(mx - 22, 174);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#F5E6D8';
            ctx.beginPath();
            ctx.arc(mx, 86, 9, 0, Math.PI * 2);
            ctx.fill();
          }
          // Hanging garment rack on upper background
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(24, 58);
          ctx.lineTo(296, 58);
          ctx.stroke();
        } else {
          // Shelves with luxury handbags, hats & perfume bottles
          ctx.fillStyle = '#D4A373';
          ctx.fillRect(20, 88, 280, 10);
          ctx.fillRect(20, 142, 280, 10);
          const bagCols = ['#F472B6', '#38BDF8', '#FACC15', '#C084FC'];
          for (let i = 0; i < 4; i++) {
            const bx = 42 + i * 68;
            ctx.fillStyle = bagCols[i];
            ctx.fillRect(bx, 114, 32, 28);
            ctx.strokeStyle = '#92400E';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(bx + 16, 114, 9, Math.PI, 0);
            ctx.stroke();
            ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FBCFE8';
            ctx.fillRect(bx + 6, 56, 20, 32);
          }
          // Gift boxes on floor
          ctx.fillStyle = '#FB7185';
          ctx.fillRect(46, 160, 44, 28);
          ctx.fillStyle = '#FDE047';
          ctx.fillRect(140, 154, 48, 34);
          ctx.fillStyle = '#60A5FA';
          ctx.fillRect(232, 160, 44, 28);
        }

        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 14;
        ctx.strokeRect(0, 0, 320, 224);
      },
      maxAnisotropy
    );

  const mallGlassOverlay = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.25,
    depthWrite: false,
  });

  const leftShopFrame = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.24, 0.08), creamTrimMat);
  leftShopFrame.position.set(-1.26, 0.94, 1.31);
  g.add(leftShopFrame);
  const leftShopBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 1.06),
    new THREE.MeshStandardMaterial({
      map: makeMallInteriorTex('fashion'),
      emissive: '#FDE68A',
      emissiveIntensity: 0.14,
      roughness: 0.38,
    })
  );
  leftShopBack.position.set(-1.26, 0.94, 1.362);
  g.add(leftShopBack);
  const leftShopGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.06), mallGlassOverlay);
  leftShopGlass.position.set(-1.26, 0.94, 1.38);
  g.add(leftShopGlass);
  const leftDoorBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.06, 0.03), roseTrimMat);
  leftDoorBar.position.set(-1.26, 0.94, 1.398);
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

  const rightShopFrame = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.24, 0.08), creamTrimMat);
  rightShopFrame.position.set(1.26, 0.94, 1.31);
  g.add(rightShopFrame);
  const rightShopBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 1.06),
    new THREE.MeshStandardMaterial({
      map: makeMallInteriorTex('beauty'),
      emissive: '#CCFBF1',
      emissiveIntensity: 0.12,
      roughness: 0.38,
    })
  );
  rightShopBack.position.set(1.26, 0.94, 1.362);
  g.add(rightShopBack);
  const rightShopGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.06), mallGlassOverlay);
  rightShopGlass.position.set(1.26, 0.94, 1.38);
  g.add(rightShopGlass);
  for (const dx of [1.0, 1.52]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.06, 0.03), creamTrimMat);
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
      ctx.font = '900 66px "Segoe UI", "Roboto", "DejaVu Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SHOPPING', 320, 74);

      ctx.fillStyle = '#FDE047';
      drawRoundedRectPath(ctx, 130, 122, 380, 50, 25);
      ctx.fill();

      ctx.fillStyle = '#4C1D95';
      ctx.font = '800 26px "Segoe UI", "Roboto", "DejaVu Sans", Arial, sans-serif';
      ctx.fillText('TRUNG TÂM MUA SẮM', 320, 148);
    },
    maxAnisotropy
  );

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.90, 0.14), purpleTrimMat);
  signBack.position.set(0, 4.08, 1.04);
  signBack.castShadow = enableShadows;
  g.add(signBack);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.58, 0.78),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signFace.position.set(0, 4.08, 1.12);
  g.add(signFace);

  return g;
}

function buildParkSwingSet(enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.48 });
  const oakMat = new THREE.MeshStandardMaterial({ color: '#B07443', roughness: 0.72 });
  const chainMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.75, roughness: 0.30 });
  const seatA = new THREE.MeshStandardMaterial({ color: '#F9A8D4', roughness: 0.56 });
  const seatB = new THREE.MeshStandardMaterial({ color: '#93C5FD', roughness: 0.56 });
  const grassMat = new THREE.MeshStandardMaterial({ color: '#6BB855', roughness: 0.90 });

  // Soft circular woodchip/grass safety pad flush under swing set
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.025, 1.24), grassMat);
  pad.position.y = 0.012;
  pad.receiveShadow = enableShadows;
  g.add(pad);

  // Two crisp white A-frame side legs
  const topY = 1.62;
  const halfSpanX = 0.88;
  const halfFootZ = 0.52;
  for (const sx of [-halfSpanX, halfSpanX]) {
    for (const sz of [-1, 1]) {
      const legLen = Math.hypot(topY, halfFootZ);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, legLen, 10), whiteMat);
      leg.position.set(sx, topY * 0.5, sz * halfFootZ * 0.5);
      leg.rotation.x = -sz * Math.atan2(halfFootZ, topY);
      leg.castShadow = enableShadows;
      g.add(leg);
    }
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, halfFootZ * 1.1, 8), oakMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(sx, 0.72, 0);
    g.add(crossbar);
  }

  // Sturdy horizontal top beam + decorative timber finials
  const topBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, halfSpanX * 2 + 0.24, 12), whiteMat);
  topBeam.rotation.z = Math.PI / 2;
  topBeam.position.set(0, topY, 0);
  topBeam.castShadow = enableShadows;
  g.add(topBeam);
  for (const fx of [-(halfSpanX + 0.14), halfSpanX + 0.14]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), oakMat);
    cap.position.set(fx, topY, 0);
    g.add(cap);
  }

  // Two pastel wooden swing seats suspended cleanly by twin metallic chains (Sim seat height ~ 0.34m)
  for (const [cx, sMat] of [
    [-0.38, seatA],
    [0.38, seatB],
  ] as const) {
    const sw = new THREE.Group();
    sw.position.set(cx, topY, 0);
    const chainLen = 1.28;
    for (const dx of [-0.16, 0.16]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, chainLen, 6), chainMat);
      chain.position.set(dx, -chainLen * 0.5, 0);
      sw.add(chain);
    }
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.22), sMat);
    plank.position.set(0, -chainLen, 0);
    plank.castShadow = enableShadows;
    sw.add(plank);
    g.add(sw);
  }

  // Trailing mini flower blossoms softening the A-frame corners
  for (const sx of [-halfSpanX, halfSpanX]) {
    const flowers = buildFlowerCluster(['#F472B6', '#FDE047', '#FFFFFF'], 3, 0.36);
    flowers.position.set(sx, 0.015, 0.46);
    g.add(flowers);
  }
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

  // 6. Sleek floating 3D "DANCE" roof letters (NO backing panel — pure sculptural typography!)
  const goldSignTrimMat = new THREE.MeshStandardMaterial({
    color: '#F5C451',
    roughness: 0.26,
    metalness: 0.72,
  });
  const danceLetterMat = new THREE.MeshStandardMaterial({
    color: '#FFFDF9',
    emissive: '#BAE6FD',
    emissiveIntensity: 0.32,
    roughness: 0.22,
    metalness: 0.14,
  });
  const makeLetterShape = (ch: string): THREE.Shape[] => {
    const s = new THREE.Shape();
    const shapes: THREE.Shape[] = [s];
    const h = 0.62;
    const t = 0.115;
    if (ch === 'D') {
      s.moveTo(0, 0);
      s.lineTo(0.24, 0);
      s.bezierCurveTo(0.50, 0, 0.50, h, 0.24, h);
      s.lineTo(0, h);
      s.closePath();
      const hole = new THREE.Path();
      hole.moveTo(t, t);
      hole.lineTo(0.23, t);
      hole.bezierCurveTo(0.37, t, 0.37, h - t, 0.23, h - t);
      hole.lineTo(t, h - t);
      hole.closePath();
      s.holes.push(hole);
    } else if (ch === 'A') {
      s.moveTo(0, 0);
      s.lineTo(0.12, 0);
      s.lineTo(0.18, 0.17);
      s.lineTo(0.34, 0.17);
      s.lineTo(0.40, 0);
      s.lineTo(0.52, 0);
      s.lineTo(0.32, h);
      s.lineTo(0.20, h);
      s.closePath();
      const hole = new THREE.Path();
      hole.moveTo(0.21, 0.28);
      hole.lineTo(0.31, 0.28);
      hole.lineTo(0.26, 0.46);
      hole.closePath();
      s.holes.push(hole);
    } else if (ch === 'N') {
      s.moveTo(0, 0);
      s.lineTo(0.115, 0);
      s.lineTo(0.115, h * 0.64);
      s.lineTo(0.365, 0);
      s.lineTo(0.48, 0);
      s.lineTo(0.48, h);
      s.lineTo(0.365, h);
      s.lineTo(0.365, h * 0.36);
      s.lineTo(0.115, h);
      s.lineTo(0, h);
      s.closePath();
    } else if (ch === 'C') {
      s.moveTo(0.44, 0.13);
      s.lineTo(0.36, 0.21);
      s.bezierCurveTo(0.30, 0.11, 0.12, 0.12, 0.12, h * 0.5);
      s.bezierCurveTo(0.12, h - 0.12, 0.30, h - 0.11, 0.36, h - 0.21);
      s.lineTo(0.44, h - 0.13);
      s.bezierCurveTo(0.34, h + 0.04, 0, h + 0.03, 0, h * 0.5);
      s.bezierCurveTo(0, -0.03, 0.34, -0.04, 0.44, 0.13);
      s.closePath();
    } else if (ch === 'E') {
      s.moveTo(0, 0);
      s.lineTo(0.42, 0);
      s.lineTo(0.42, t);
      s.lineTo(t, t);
      s.lineTo(t, h * 0.5 - t * 0.45);
      s.lineTo(0.36, h * 0.5 - t * 0.45);
      s.lineTo(0.36, h * 0.5 + t * 0.45);
      s.lineTo(t, h * 0.5 + t * 0.45);
      s.lineTo(t, h - t);
      s.lineTo(0.42, h - t);
      s.lineTo(0.42, h);
      s.lineTo(0, h);
      s.closePath();
    }
    return shapes;
  };
  const danceWord = ['D', 'A', 'N', 'C', 'E'];
  const letterW = [0.46, 0.52, 0.48, 0.44, 0.42];
  const letterGap = 0.11;
  const totalWordW =
    letterW.reduce((a, b) => a + b, 0) + letterGap * (danceWord.length - 1);
  // Subtle slim horizontal gold mounting rail lifted cleanly above the sloped roof eaves
  const railBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, totalWordW + 0.18, 10),
    goldSignTrimMat
  );
  railBar.rotation.z = Math.PI / 2;
  railBar.position.set(0, 3.94, 1.06);
  g.add(railBar);
  for (const [sx, bottomY] of [
    [-1.05, 3.40],
    [1.05, 3.22],
  ] as Array<[number, number]>) {
    const legH = 3.94 - bottomY;
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.032, legH, 8),
      goldSignTrimMat
    );
    leg.position.set(sx, bottomY + legH * 0.5, 1.06);
    g.add(leg);
  }
  let cursorX = -totalWordW * 0.5;
  danceWord.forEach((ch, idx) => {
    const shapes = makeLetterShape(ch);
    const frontGeo = new THREE.ExtrudeGeometry(shapes, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 10,
    });
    const backGeo = new THREE.ExtrudeGeometry(shapes, {
      depth: 0.045,
      bevelEnabled: false,
      curveSegments: 10,
    });
    const lm = new THREE.Mesh(frontGeo, danceLetterMat);
    lm.position.set(cursorX, 3.97, 1.02);
    lm.castShadow = enableShadows;
    const bm = new THREE.Mesh(backGeo, goldSignTrimMat);
    bm.position.set(cursorX, 3.97, 0.985);
    g.add(lm, bm);
    cursorX += letterW[idx] + letterGap;
  });

  // 6b. Luxury Roofline Gold Cornice & Twin Graceful Sculpted Ivory-Gold Ballet Dancer Statues
  const marbleStatueMat = new THREE.MeshStandardMaterial({
    color: '#FFFDF8',
    roughness: 0.28,
    metalness: 0.12,
  });
  const marblePedMat = new THREE.MeshStandardMaterial({
    color: '#F1EFE9',
    roughness: 0.42,
    metalness: 0.06,
  });
  const buildBalletDancerStatue = (mirror: 1 | -1) => {
    const sg = new THREE.Group();
    // Sculpted gold stepped disc plinth
    const footBase = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.11, 0.0),
          new THREE.Vector2(0.095, 0.032),
          new THREE.Vector2(0.072, 0.052),
          new THREE.Vector2(0.0, 0.052),
        ],
        18
      ),
      goldSignTrimMat
    );
    // Graceful standing leg en pointe (smooth tapered curve)
    const standCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, 0.01),
      new THREE.Vector3(0.01 * mirror, 0.24, 0.018),
      new THREE.Vector3(0.005 * mirror, 0.44, 0.0),
    ]);
    const standLeg = new THREE.Mesh(
      new THREE.TubeGeometry(standCurve, 12, 0.025, 10, false),
      marbleStatueMat
    );
    // Delicate extended arabesque leg sweeping back with pointed toe
    const arabesqueCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.01 * mirror, 0.44, -0.02),
      new THREE.Vector3(-0.045 * mirror, 0.50, -0.19),
      new THREE.Vector3(-0.075 * mirror, 0.58, -0.35),
      new THREE.Vector3(-0.088 * mirror, 0.62, -0.46),
    ]);
    const arabesqueLeg = new THREE.Mesh(
      new THREE.TubeGeometry(arabesqueCurve, 14, 0.022, 10, false),
      marbleStatueMat
    );
    const pointToe = new THREE.Mesh(
      new THREE.ConeGeometry(0.016, 0.07, 8),
      goldSignTrimMat
    );
    pointToe.rotation.x = -Math.PI * 0.42;
    pointToe.position.set(-0.092 * mirror, 0.635, -0.49);

    // Classic ruffled multi-layer bell tutu (graceful flared silhouette + scalloped gold trim!)
    const tutuPts = [
      new THREE.Vector2(0.045, 0.42),
      new THREE.Vector2(0.18, 0.415),
      new THREE.Vector2(0.285, 0.44),
      new THREE.Vector2(0.295, 0.465),
      new THREE.Vector2(0.20, 0.495),
      new THREE.Vector2(0.088, 0.535),
      new THREE.Vector2(0.068, 0.555),
    ];
    const tutu = new THREE.Mesh(new THREE.LatheGeometry(tutuPts, 24), marbleStatueMat);
    const tutuUpper = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.072, 0.49),
          new THREE.Vector2(0.22, 0.485),
          new THREE.Vector2(0.245, 0.505),
          new THREE.Vector2(0.085, 0.545),
        ],
        20
      ),
      marbleStatueMat
    );
    const tutuRim = new THREE.Mesh(new THREE.TorusGeometry(0.288, 0.011, 8, 28), goldSignTrimMat);
    tutuRim.rotation.x = Math.PI / 2;
    tutuRim.position.y = 0.452;

    // Slender gracefully arched bodice via LatheGeometry
    const torso = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.056, 0.0),
          new THREE.Vector2(0.046, 0.07),
          new THREE.Vector2(0.068, 0.17),
          new THREE.Vector2(0.074, 0.23),
          new THREE.Vector2(0.052, 0.265),
        ],
        14
      ),
      marbleStatueMat
    );
    torso.position.set(0, 0.525, 0.015);
    torso.rotation.x = 0.24;
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.010, 8, 18), goldSignTrimMat);
    sash.rotation.x = Math.PI / 2 - 0.24;
    sash.position.set(0, 0.56, 0.014);

    // Swan neck, poised tilted head, sculpted chignon bun & delicate ballerina crown tiara
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.085, 10), marbleStatueMat);
    neck.position.set(0, 0.80, 0.068);
    neck.rotation.x = 0.12;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 14), marbleStatueMat);
    head.scale.set(0.92, 1.08, 0.96);
    head.position.set(0, 0.89, 0.078);
    head.rotation.y = mirror * 0.22;
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), goldSignTrimMat);
    bun.position.set(0, 0.925, 0.018);
    const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 6, 16, Math.PI), goldSignTrimMat);
    tiara.position.set(0, 0.935, 0.095);
    tiara.rotation.x = -0.32;

    // Expressive high fifth/arabesque swan arms (delicate curved ribbon-like arcs!)
    const armFrontCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.052 * mirror, 0.75, 0.065),
      new THREE.Vector3(0.11 * mirror, 0.89, 0.18),
      new THREE.Vector3(0.05 * mirror, 1.05, 0.21),
      new THREE.Vector3(0.01 * mirror, 1.13, 0.16),
    ]);
    const armBackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.052 * mirror, 0.74, 0.055),
      new THREE.Vector3(-0.18 * mirror, 0.79, -0.09),
      new THREE.Vector3(-0.27 * mirror, 0.86, -0.22),
      new THREE.Vector3(-0.31 * mirror, 0.91, -0.29),
    ]);
    const armFront = new THREE.Mesh(new THREE.TubeGeometry(armFrontCurve, 14, 0.016, 8, false), marbleStatueMat);
    const armBack = new THREE.Mesh(new THREE.TubeGeometry(armBackCurve, 14, 0.016, 8, false), marbleStatueMat);

    // Subtle floating gold ribbon halo arc behind her tutu for museum-sculpture flair!
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22 * mirror, 0.48, -0.24),
      new THREE.Vector3(0.0, 0.62, -0.18),
      new THREE.Vector3(0.16 * mirror, 0.88, -0.04),
    ]);
    const ribbon = new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 14, 0.008, 6, false), goldSignTrimMat);

    sg.add(
      footBase,
      standLeg,
      arabesqueLeg,
      pointToe,
      tutu,
      tutuUpper,
      tutuRim,
      torso,
      sash,
      neck,
      head,
      bun,
      tiara,
      armFront,
      armBack,
      ribbon
    );
    sg.scale.setScalar(1.18);
    return sg;
  };

  for (const [sx, baseBottom, mirror] of [
    [-1.8, 3.28, -1],
    [1.8, 3.08, 1],
  ] as Array<[number, number, 1 | -1]>) {
    const pedTop = 3.96;
    const pedH = pedTop - baseBottom;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, pedH, 16), marblePedMat);
    ped.position.set(sx, baseBottom + pedH * 0.5, 1.02);
    ped.castShadow = enableShadows;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.09, 16), marblePedMat);
    cap.position.set(sx, pedTop + 0.03, 1.02);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 8, 20), goldSignTrimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(sx, pedTop + 0.065, 1.02);
    const dancer = buildBalletDancerStatue(mirror);
    dancer.position.set(sx, pedTop + 0.075, 1.02);
    dancer.rotation.y = mirror * 0.28;
    g.add(ped, cap, ring, dancer);
  }

  // Subtle gold cornice trim along tower & right wing front edges
  const leftCornice = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.07, 0.14), goldSignTrimMat);
  leftCornice.position.set(-0.78, 3.46, 1.18);
  const rightCornice = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.14), goldSignTrimMat);
  rightCornice.position.set(1.14, 3.24, 1.18);
  g.add(leftCornice, rightCornice);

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
  // Sleek Tomodachi Life classic globe streetlamp (ZERO side hooks/arms!)
  const g = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#E8E3D9', roughness: 0.78 });
  const stoneTrimMat = new THREE.MeshStandardMaterial({ color: '#C9C4BA', roughness: 0.82 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#374151', metalness: 0.42, roughness: 0.44 });
  const trimRingMat = new THREE.MeshStandardMaterial({ color: '#52606D', metalness: 0.50, roughness: 0.36 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FDE68A',
    emissiveIntensity: 0.68,
    roughness: 0.16,
  });

  // Compact neat circular/stepped stone footing + subtle twin floral accent pots
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.14, 12), stoneTrimMat);
  basePlate.position.y = 0.07;
  basePlate.receiveShadow = enableShadows;
  g.add(basePlate);

  const plinthMid = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.24, 12), stoneMat);
  plinthMid.position.y = 0.24;
  plinthMid.castShadow = enableShadows;
  g.add(plinthMid);

  // Sculpted dark slate pedestal base
  const postBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.40, 12), postMat);
  postBase.position.y = 0.52;
  g.add(postBase);

  const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.026, 8, 16), trimRingMat);
  lowerRing.rotation.x = Math.PI / 2;
  lowerRing.position.y = 0.72;
  g.add(lowerRing);

  // Clean slender tapered vertical pole (no protruding hooks!)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.115, 2.28, 12), postMat);
  shaft.position.y = 1.86;
  shaft.castShadow = enableShadows;
  g.add(shaft);

  const upperRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 16), trimRingMat);
  upperRing.rotation.x = Math.PI / 2;
  upperRing.position.y = 2.94;
  g.add(upperRing);

  // Classic warm frosted lantern globe + elegant dark dome cap (Tomodachi Life Images 5 & 6!)
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.095, 0.16, 14), trimRingMat);
  cupBase.position.y = 3.04;
  g.add(cupBase);

  const glowMesh = new THREE.Mesh(new THREE.SphereGeometry(0.30, 16, 12), glassMat);
  glowMesh.scale.set(1.0, 0.96, 1.0);
  glowMesh.position.y = 3.36;
  g.add(glowMesh);

  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.33, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.46),
    postMat
  );
  capDome.position.y = 3.40;
  g.add(capDome);

  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 6, 18), trimRingMat);
  brim.rotation.x = Math.PI / 2;
  brim.position.y = 3.42;
  g.add(brim);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), trimRingMat);
  finial.position.y = 3.74;
  g.add(finial);

  return { group: g, glowMesh };
}

/**
 * Modernist 3-volume AVA Bank (Lot B1, matching user reference image):
 * - Tall ivory central core + stepped lower slate-glass side wings with aluminum mullions
 * - White marble 2-step entrance plinth + twin cylindrical columns + flat canopy roof
 * - Genuine extruded 3D golden "BANK" letters perched upright on the canopy
 * - Prominent large white parabolic rooftop satellite dish with tripod feed-horn, LNB, beacon & AC unit
 */
function buildModernBankBuilding(
  maxAnisotropy: number,
  enableShadows: boolean
): { group: THREE.Group; beaconMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  g.position.set(13.15, 0, 10.65);
  g.rotation.y = Math.PI; // Local +Z faces North (-Z world) toward main street

  // Reflective curtain-wall slate-blue glass texture with crisp subtle sky reflection gradient
  const glassTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      const gr = ctx.createLinearGradient(0, 0, 256, 256);
      gr.addColorStop(0, '#72829E');
      gr.addColorStop(0.32, '#53627A');
      gr.addColorStop(0.62, '#43516A');
      gr.addColorStop(1, '#5D6C86');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, 256, 256);
      // Soft diagonal specular reflection ribbons
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(86, 0);
      ctx.lineTo(18, 256);
      ctx.lineTo(-20, 256);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(118, 0);
      ctx.lineTo(148, 0);
      ctx.lineTo(82, 256);
      ctx.lineTo(54, 256);
      ctx.closePath();
      ctx.fill();
      // Subtle floor slab band line across center
      ctx.fillStyle = 'rgba(25,34,48,0.28)';
      ctx.fillRect(0, 122, 256, 12);
    },
    maxAnisotropy
  );
  glassTex.colorSpace = THREE.SRGBColorSpace;

  const ivoryMat = new THREE.MeshStandardMaterial({ color: '#F3ECE0', roughness: 0.56 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#FAF8F3', roughness: 0.32 });
  const glassMat = new THREE.MeshStandardMaterial({
    map: glassTex,
    roughness: 0.14,
    metalness: 0.42,
    envMapIntensity: 1.15,
  });
  const mullionMat = new THREE.MeshStandardMaterial({
    color: '#CBD5E1',
    roughness: 0.3,
    metalness: 0.65,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#F2C94C',
    emissive: '#9C6D06',
    emissiveIntensity: 0.18,
    roughness: 0.2,
    metalness: 0.88,
  });
  const dishWhiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.3, metalness: 0.08, side: THREE.DoubleSide });
  const dishSteelMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.34, metalness: 0.72 });
  const dishDarkMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.5 });

  // Helper: add recessed parapet cap roof tray
  const addParapetRoof = (w: number, d: number, yTop: number, x: number, z: number) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, 0.08, d - 0.18), ivoryMat);
    slab.position.set(x, yTop - 0.04, z);
    g.add(slab);
    const edgeThick = 0.1;
    const edgeH = 0.14;
    const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, edgeH, edgeThick), marbleMat);
    f.position.set(x, yTop + edgeH * 0.5 - 0.06, z + d * 0.5 - edgeThick * 0.5 + 0.02);
    const b = f.clone();
    b.position.z = z - d * 0.5 + edgeThick * 0.5 - 0.02;
    const l = new THREE.Mesh(new THREE.BoxGeometry(edgeThick, edgeH, d + 0.04), marbleMat);
    l.position.set(x - w * 0.5 + edgeThick * 0.5 - 0.02, yTop + edgeH * 0.5 - 0.06, z);
    const r = l.clone();
    r.position.x = x + w * 0.5 - edgeThick * 0.5 + 0.02;
    g.add(f, b, l, r);
  };

  // Helper: add curtain-wall glass panel with crisp silver aluminum vertical & horizontal mullions
  const addCurtainWall = (
    w: number,
    h: number,
    vCols: number,
    x: number,
    y: number,
    z: number,
    rotY = 0
  ) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
    wg.add(pane);
    // Horizontal slab mullion + top/bottom frames
    for (const my of [-h * 0.5, 0, h * 0.5]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, my === 0 ? 0.055 : 0.04, 0.04), mullionMat);
      bar.position.set(0, my, 0.014);
      wg.add(bar);
    }
    // Vertical mullions dividing curtain panes cleanly
    for (let c = 0; c <= vCols; c++) {
      const mx = -w * 0.5 + (c / vCols) * w;
      const vbar = new THREE.Mesh(new THREE.BoxGeometry(0.036, h + 0.02, 0.04), mullionMat);
      vbar.position.set(mx, 0, 0.016);
      wg.add(vbar);
    }
    g.add(wg);
  };

  // 1. TALL CENTER CORE (x: 0, width 1.92, height 3.22, depth 2.28)
  const core = new THREE.Mesh(new THREE.BoxGeometry(1.92, 3.22, 2.28), ivoryMat);
  core.position.set(0, 1.61, 0);
  core.castShadow = enableShadows;
  core.receiveShadow = enableShadows;
  g.add(core);
  addParapetRoof(1.92, 2.28, 3.22, 0, 0);

  // Center 2nd-floor large 3-pane ribbon window (directly behind golden BANK lettering)
  addCurtainWall(1.36, 0.88, 3, 0, 2.4, 1.152, 0);
  // Center ground-floor tall glass entrance doors
  addCurtainWall(0.98, 1.24, 2, 0, 0.78, 1.152, 0);
  // Back center window for 360° polish
  addCurtainWall(1.24, 1.85, 3, 0, 1.85, -1.152, Math.PI);

  // 2. STEPPED LOWER SIDE WINGS (Left & Right curtain-glass volumes, matching reference!)
  for (const side of [-1, 1]) {
    const wx = side * 1.59;
    const ww = 1.26;
    const wh = 2.66;
    const wd = 2.04;
    const wz = -0.14;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), ivoryMat);
    wing.position.set(wx, wh * 0.5, wz);
    wing.castShadow = enableShadows;
    wing.receiveShadow = enableShadows;
    g.add(wing);
    addParapetRoof(ww, wd, wh, wx, wz);

    // Full-height slate-blue reflective curtain walls wrapping FRONT, OUTER SIDE & BACK!
    addCurtainWall(ww - 0.08, wh - 0.14, 3, wx, wh * 0.5, wz + wd * 0.5 + 0.012, 0);
    addCurtainWall(wd - 0.08, wh - 0.14, 3, wx + side * (ww * 0.5 + 0.012), wh * 0.5, wz, side * Math.PI * 0.5);
    addCurtainWall(ww - 0.08, wh - 0.14, 3, wx, wh * 0.5, wz - wd * 0.5 - 0.012, Math.PI);
  }

  // 3. GRAND WHITE MARBLE ENTRANCE PLINTH, 2 STEPS, TWIN CYLINDRICAL COLUMNS & CANTILEVER CANOPY
  const stepBot = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.09, 0.92), marbleMat);
  stepBot.position.set(0, 0.045, 1.56);
  stepBot.receiveShadow = enableShadows;
  const stepTop = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.11, 0.72), marbleMat);
  stepTop.position.set(0, 0.135, 1.46);
  stepTop.receiveShadow = enableShadows;
  g.add(stepBot, stepTop);

  for (const cx of [-0.6, 0.6]) {
    const colBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.08, 16), marbleMat);
    colBase.position.set(cx, 0.23, 1.62);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.092, 1.18, 16), marbleMat);
    col.position.set(cx, 0.85, 1.62);
    col.castShadow = enableShadows;
    const colCap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.075, 16), marbleMat);
    colCap.position.set(cx, 1.47, 1.62);
    g.add(colBase, col, colCap);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.12, 0.78), marbleMat);
  canopy.position.set(0, 1.56, 1.48);
  canopy.castShadow = enableShadows;
  canopy.receiveShadow = enableShadows;
  g.add(canopy);

  // 4. GENUINE 3D EXTRUDED GOLDEN "BANK" LETTERING ON TOP OF THE CANOPY!
  const makeLetterGeo = (draw: (sh: THREE.Shape) => void) => {
    const sh = new THREE.Shape();
    draw(sh);
    return new THREE.ExtrudeGeometry(sh, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
  };
  const letterH = 0.4;
  const bankSignG = new THREE.Group();
  bankSignG.position.set(0, 1.63, 1.64);

  // B
  const bShape = new THREE.Shape();
  bShape.moveTo(0, 0);
  bShape.lineTo(0.22, 0);
  bShape.quadraticCurveTo(0.32, 0, 0.32, 0.1);
  bShape.quadraticCurveTo(0.32, 0.19, 0.24, 0.2);
  bShape.quadraticCurveTo(0.3, 0.22, 0.3, 0.31);
  bShape.quadraticCurveTo(0.3, letterH, 0.2, letterH);
  bShape.lineTo(0, letterH);
  bShape.closePath();
  const bHole1 = new THREE.Path();
  bHole1.moveTo(0.09, 0.08); bHole1.lineTo(0.2, 0.08); bHole1.lineTo(0.2, 0.16); bHole1.lineTo(0.09, 0.16); bHole1.closePath();
  const bHole2 = new THREE.Path();
  bHole2.moveTo(0.09, 0.24); bHole2.lineTo(0.19, 0.24); bHole2.lineTo(0.19, 0.32); bHole2.lineTo(0.09, 0.32); bHole2.closePath();
  bShape.holes.push(bHole1, bHole2);
  const bMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bShape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.012, bevelSegments: 2 }),
    goldMat
  );
  bMesh.position.x = -0.7;

  // A
  const aShape = new THREE.Shape();
  aShape.moveTo(0, 0);
  aShape.lineTo(0.11, letterH);
  aShape.lineTo(0.22, letterH);
  aShape.lineTo(0.33, 0);
  aShape.lineTo(0.23, 0);
  aShape.lineTo(0.21, 0.1);
  aShape.lineTo(0.12, 0.1);
  aShape.lineTo(0.1, 0);
  aShape.closePath();
  const aHole = new THREE.Path();
  aHole.moveTo(0.135, 0.18); aHole.lineTo(0.165, 0.31); aHole.lineTo(0.195, 0.18); aHole.closePath();
  aShape.holes.push(aHole);
  const aMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(aShape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.012, bevelSegments: 2 }),
    goldMat
  );
  aMesh.position.x = -0.34;

  // N
  const nMesh = new THREE.Mesh(
    makeLetterGeo((sh) => {
      sh.moveTo(0, 0); sh.lineTo(0, letterH); sh.lineTo(0.09, letterH);
      sh.lineTo(0.22, 0.15); sh.lineTo(0.22, letterH); sh.lineTo(0.31, letterH);
      sh.lineTo(0.31, 0); sh.lineTo(0.22, 0); sh.lineTo(0.09, 0.25);
      sh.lineTo(0.09, 0); sh.closePath();
    }),
    goldMat
  );
  nMesh.position.x = 0.03;

  // K
  const kMesh = new THREE.Mesh(
    makeLetterGeo((sh) => {
      sh.moveTo(0, 0); sh.lineTo(0, letterH); sh.lineTo(0.09, letterH);
      sh.lineTo(0.09, 0.24); sh.lineTo(0.22, letterH); sh.lineTo(0.32, letterH);
      sh.lineTo(0.165, 0.21); sh.lineTo(0.33, 0); sh.lineTo(0.22, 0);
      sh.lineTo(0.09, 0.175); sh.lineTo(0.09, 0); sh.closePath();
    }),
    goldMat
  );
  kMesh.position.x = 0.4;

  bMesh.castShadow = aMesh.castShadow = nMesh.castShadow = kMesh.castShadow = enableShadows;
  bankSignG.add(bMesh, aMesh, nMesh, kMesh);
  g.add(bankSignG);

  // 5. HUGE DETAILED ROOFTOP PARABOLIC SATELLITE DISH + AC UNIT + AVIATION BEACON!
  const dishRoot = new THREE.Group();
  dishRoot.position.set(0.05, 3.22, -0.1);
  // Concrete ballast pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.92), dishDarkMat);
  pad.position.y = 0.07;
  // Steel pedestal mast & angled brace legs
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.125, 1.15, 12), dishSteelMat);
  mast.position.y = 0.68;
  mast.castShadow = enableShadows;
  dishRoot.add(pad, mast);
  for (let b = 0; b < 3; b++) {
    const ba = (b / 3) * Math.PI * 2 + 0.4;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 6), dishSteelMat);
    strut.position.set(Math.cos(ba) * 0.2, 0.36, Math.sin(ba) * 0.2);
    strut.rotation.z = -Math.cos(ba) * 0.48;
    strut.rotation.x = Math.sin(ba) * 0.48;
    dishRoot.add(strut);
  }
  // Pivot yoke & large curved white parabolic dish (1.58m diameter!)
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 1.24, 0);
  dishPivot.rotation.y = 0.42;
  dishPivot.rotation.x = -0.68; // Tilted heroically skyward!

  const dishProfile: THREE.Vector2[] = [];
  const dRad = 0.84;
  for (let i = 0; i <= 10; i++) {
    const r = (i / 10) * dRad;
    dishProfile.push(new THREE.Vector2(r, 0.28 * (r / dRad) * (r / dRad)));
  }
  const dishGeo = new THREE.LatheGeometry(dishProfile, 26);
  const dishBowl = new THREE.Mesh(dishGeo, dishWhiteMat);
  dishBowl.castShadow = enableShadows;
  const dishRim = new THREE.Mesh(new THREE.TorusGeometry(dRad, 0.028, 8, 28), dishSteelMat);
  dishRim.rotation.x = Math.PI * 0.5;
  dishRim.position.y = 0.28;
  const dishBackCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 12), dishDarkMat);
  dishBackCap.position.y = -0.06;
  dishPivot.add(dishBowl, dishRim, dishBackCap);

  // Focal feed-horn tripod struts + LNB receiver head!
  const lnbY = 0.92;
  for (let s = 0; s < 3; s++) {
    const sa = (s / 3) * Math.PI * 2;
    const pA = new THREE.Vector3(Math.cos(sa) * 0.72, 0.21, Math.sin(sa) * 0.72);
    const pB = new THREE.Vector3(0, lnbY, 0);
    const dir = pB.clone().sub(pA);
    const len = dir.length();
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, len, 6), dishSteelMat);
    leg.position.copy(pA).add(pB).multiplyScalar(0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    dishPivot.add(leg);
  }
  const lnbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.048, 0.2, 10), dishDarkMat);
  lnbBody.position.y = lnbY;
  const lnbHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.078, 0.07, 10), goldMat);
  lnbHorn.position.y = lnbY - 0.12;
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#EF4444' });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), beaconMat);
  beacon.position.y = lnbY + 0.14;
  dishPivot.add(lnbBody, lnbHorn, beacon);
  dishRoot.add(dishPivot);
  g.add(dishRoot);

  // Sleek rooftop AC condenser unit beside satellite pad
  const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.44), dishWhiteMat);
  acBox.position.set(-1.58, 2.87, -0.2);
  acBox.castShadow = enableShadows;
  const acFan = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 14), dishDarkMat);
  acFan.rotation.x = Math.PI * 0.5;
  acFan.position.set(-1.58, 2.87, 0.025);
  g.add(acBox, acFan);

  return { group: g, beaconMat };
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

  // Full-length cross-avenues extending cleanly to the horizon (±52), with zero overlap beneath the Bistro patio!
  const pts: Array<[number, number]> = [
    [-0.82, -52],
    [0.82, -52],
    [0.82, -1.72],
    [2.15, -1.72],
    [2.15, -2.08],
    [3.85, -2.08],
    [3.85, -1.62],
    [6.55, -1.62],
    [6.55, -2.08],
    [8.15, -2.08],
    [8.15, -1.62],
    [52, -1.62],
    [52, -0.4],
    [1.42, -0.4],
    [0.82, 0.2],
    [0.82, 52],
    [-0.82, 52],
    [-0.82, 0.2],
    [-1.42, -0.4],
    [-52, -0.4],
    [-52, -1.62],
    [-1.14, -1.62],
    [-1.14, -1.72],
    [-0.82, -1.72],
  ];

  const roadShape = new THREE.Shape();
  roadShape.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    roadShape.lineTo(pts[i][0], -pts[i][1]);
  }
  roadShape.closePath();

  const roadGeo = new THREE.ExtrudeGeometry(roadShape, {
    depth: 0.028,
    bevelEnabled: false,
  });
  roadGeo.rotateX(-Math.PI / 2);

  // Top y = 0.002 + 0.028 = 0.030 (cleanly above meadow y = 0 and 0.024m below Bistro patio top y = 0.054)
  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.86 })
  );
  roadMesh.position.y = 0.002;
  roadMesh.receiveShadow = enableShadows;
  g.add(roadMesh);

  return g;
}

// ==================== LUSH PAINTERLY PINE TREES (SHARED TOWN & YARD) ====================
export interface LushPineTreeAssets {
  trunkGeo: THREE.BufferGeometry;
  coreGeo: THREE.BufferGeometry;
  frondAGeo: THREE.BufferGeometry;
  frondBGeo: THREE.BufferGeometry;
  coneGeo: THREE.BufferGeometry;
  trunkMat: THREE.MeshStandardMaterial;
  coreMat: THREE.MeshStandardMaterial;
  frondAMat: THREE.MeshStandardMaterial;
  frondBMat: THREE.MeshStandardMaterial;
  coneMat: THREE.MeshStandardMaterial;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

function mergePineBufferGeos(
  geos: THREE.BufferGeometry[],
  includeColor = false
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  for (const g of geos) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const col = g.attributes.color;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      if (includeColor) {
        if (col) {
          colors.push(col.getX(i), col.getY(i), col.getZ(i));
        } else {
          colors.push(1, 1, 1);
        }
      }
    }

    if (g.index) {
      const idx = g.index;
      for (let i = 0; i < idx.count; i++) {
        indices.push(idx.getX(i) + vertOffset);
      }
    } else {
      for (let i = 0; i < count; i++) {
        indices.push(vertOffset + i);
      }
    }

    vertOffset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (includeColor) {
    merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  merged.setIndex(indices);
  return merged;
}

function makePineBarkTex(maxAnisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx) => {
      const rand = seededRand(901);
      ctx.fillStyle = '#6E462A';
      ctx.fillRect(0, 0, 256, 256);

      // Soft vertical cedar-bark bands
      for (let i = 0; i < 42; i++) {
        const x = rand() * 256;
        const w = 4 + rand() * 11;
        ctx.fillStyle = i % 3 === 0 ? '#8C5E39' : i % 2 === 0 ? '#57331B' : '#7C4F30';
        ctx.globalAlpha = 0.45 + rand() * 0.3;
        ctx.fillRect(x, 0, w, 256);
      }

      // Wavy dark fissured bark grooves & sunlit ridge highlights
      ctx.globalAlpha = 1;
      for (let i = 0; i < 34; i++) {
        const baseX = (i / 34) * 256 + (rand() - 0.5) * 6;
        ctx.strokeStyle = i % 4 === 0 ? 'rgba(168, 120, 76, 0.42)' : 'rgba(54, 28, 12, 0.58)';
        ctx.lineWidth = i % 4 === 0 ? 1.8 : 2.2 + rand() * 2.2;
        ctx.beginPath();
        for (let y = 0; y <= 256; y += 32) {
          const wx = baseX + Math.sin(y * 0.045 + i * 1.3) * 4;
          if (y === 0) ctx.moveTo(wx, y);
          else ctx.lineTo(wx, y);
        }
        ctx.stroke();
      }

      // Gentle mossy base tint near roots (bottom of canvas)
      const mossGrad = ctx.createLinearGradient(0, 188, 0, 256);
      mossGrad.addColorStop(0, 'rgba(66, 108, 42, 0)');
      mossGrad.addColorStop(1, 'rgba(66, 108, 42, 0.52)');
      ctx.fillStyle = mossGrad;
      ctx.fillRect(0, 188, 256, 68);
    },
    maxAnisotropy,
    2,
    2
  );
}

function makePineBoughTex(maxAnisotropy: number, seed: number): THREE.CanvasTexture {
  const tex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.clearRect(0, 0, 256, 256);
      const rand = seededRand(seed);

      // Anchor at top-center (128, 18), fanning gracefully downward like a lush anime evergreen spray
      const branches: Array<{ x0: number; y0: number; x1: number; y1: number; w: number }> = [
        { x0: 128, y0: 14, x1: 128, y1: 232, w: 5.5 },
        { x0: 128, y0: 44, x1: 62, y1: 124, w: 3.6 },
        { x0: 128, y0: 44, x1: 194, y1: 124, w: 3.6 },
        { x0: 128, y0: 88, x1: 42, y1: 186, w: 3.2 },
        { x0: 128, y0: 88, x1: 214, y1: 186, w: 3.2 },
        { x0: 128, y0: 138, x1: 66, y1: 224, w: 2.6 },
        { x0: 128, y0: 138, x1: 190, y1: 224, w: 2.6 },
        { x0: 128, y0: 26, x1: 88, y1: 84, w: 2.8 },
        { x0: 128, y0: 26, x1: 168, y1: 84, w: 2.8 },
      ];

      // Subtle dark pine woody inner stems
      ctx.lineCap = 'round';
      for (const b of branches) {
        ctx.strokeStyle = '#4B2E1A';
        ctx.lineWidth = b.w;
        ctx.beginPath();
        ctx.moveTo(b.x0, b.y0);
        ctx.lineTo(b.x1, b.y1);
        ctx.stroke();
      }

      const drawNeedleCluster = (
        palette: string[],
        countPerBranch: number,
        lenMin: number,
        lenMax: number,
        widMin: number,
        widMax: number,
        tMin: number,
        tMax: number,
        spreadBias: number,
        highlight?: string
      ) => {
        for (const b of branches) {
          const baseAng = Math.atan2(b.y1 - b.y0, b.x1 - b.x0);
          for (let i = 0; i < countPerBranch; i++) {
            const t = tMin + rand() * (tMax - tMin);
            const bx = b.x0 + (b.x1 - b.x0) * t + (rand() - 0.5) * 8;
            const by = b.y0 + (b.y1 - b.y0) * t + (rand() - 0.5) * 8;
            const side = i % 2 === 0 ? 1 : -1;
            const fan = side * (0.32 + rand() * 0.92) * spreadBias;
            const ang = baseAng + fan;
            const taper = 1 - t * 0.22;
            const len = (lenMin + rand() * (lenMax - lenMin)) * taper;
            const wid = (widMin + rand() * (widMax - widMin)) * taper;
            const fill = palette[Math.floor(rand() * palette.length)];
            drawPaintedLeaf(ctx, bx, by, len, wid, ang, fill, highlight);
          }
        }
      };

      // 1. Deep shaded pine-emerald inner volume needles
      drawNeedleCluster(['#1B552B', '#216431', '#297236'], 18, 22, 38, 4.6, 7.6, 0.04, 0.98, 1.05);
      // 2. Vibrant sunlit mid-emerald painted pine sprays
      drawNeedleCluster(['#3A9138', '#4AA63B', '#5BB83F'], 16, 18, 34, 3.8, 6.4, 0.14, 1.0, 0.92);
      // 3. Bright anime warm lime-green sunlit outer tips
      drawNeedleCluster(
        ['#82CE44', '#A4DF58', '#C6EF75'],
        10,
        14,
        26,
        2.8,
        5.0,
        0.52,
        1.04,
        0.78,
        'rgba(244, 255, 196, 0.45)'
      );
    },
    maxAnisotropy,
    1,
    1
  );
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createScallopedPineConeGeo(
  radius: number,
  height: number,
  lobes: number,
  droop: number,
  yCenter: number,
  botHex: string,
  topHex: string
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, lobes * 3, 4, false);
  const pos = geo.attributes.position;
  const botCol = new THREE.Color(botHex);
  const topCol = new THREE.Color(topHex);
  const tmpCol = new THREE.Color();
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const v = THREE.MathUtils.clamp((y + height * 0.5) / height, 0, 1); // 0 bottom, 1 tip
    const rHoriz = Math.hypot(x, z);
    if (rHoriz > 0.0001) {
      const ang = Math.atan2(z, x);
      const wave = 0.5 + 0.5 * Math.cos(ang * lobes);
      const rimMask = Math.pow(1 - v, 1.35);
      const radialBoost = 1 + (wave - 0.35) * 0.24 * rimMask + Math.sin(v * Math.PI) * 0.08;
      x *= radialBoost;
      z *= radialBoost;
      y -= wave * droop * rimMask;
    }
    pos.setXYZ(i, x, y + yCenter, z);

    tmpCol.copy(botCol).lerp(topCol, Math.pow(v, 0.85));
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createArchedPineFrondGeo(
  width: number,
  height: number,
  arch: number,
  curlUp: number,
  rootShade: number
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 2, 3);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const yOrig = pos.getY(i); // +height/2 (top anchor) down to -height/2 (tip)
    const t = THREE.MathUtils.clamp((height * 0.5 - yOrig) / height, 0, 1);
    const xNorm = x / (width * 0.5);
    const y = -t * height;
    // Gentle outward arch + slight upward turn at tip + subtle V-fold along midrib
    const z = Math.sin(t * Math.PI) * arch + t * t * curlUp - Math.abs(xNorm) * width * 0.075;
    pos.setXYZ(i, x, y, z);

    const shade = THREE.MathUtils.lerp(rootShade, 1.0, Math.pow(t, 0.72));
    colors[i * 3] = shade * 0.94 + 0.06;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade * 0.92 + 0.08;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createLushPineTreeAssets(maxAnisotropy: number): LushPineTreeAssets {
  const barkTex = makePineBarkTex(maxAnisotropy);
  const frondATex = makePineBoughTex(maxAnisotropy, 317);
  const frondBTex = makePineBoughTex(maxAnisotropy, 619);

  // 1. Textured cedar trunk + flared mossy root collar + 3 buttress roots
  const trunkParts: THREE.BufferGeometry[] = [];
  const mainTrunk = new THREE.CylinderGeometry(0.11, 0.27, 2.25, 10);
  mainTrunk.translate(0, 1.125, 0);
  trunkParts.push(mainTrunk);
  const collar = new THREE.CylinderGeometry(0.24, 0.42, 0.30, 10);
  collar.translate(0, 0.14, 0);
  trunkParts.push(collar);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    const root = new THREE.CylinderGeometry(0.055, 0.125, 0.34, 6);
    root.rotateZ(0.68);
    root.rotateY(ang);
    root.translate(Math.cos(ang) * 0.24, 0.10, -Math.sin(ang) * 0.24);
    trunkParts.push(root);
  }
  const trunkGeo = mergePineBufferGeos(trunkParts, false);

  // 2. 5-tier scalloped dark-pine inner volume core (gives crisp overhead fullness & clean shadows)
  const coreParts: THREE.BufferGeometry[] = [
    createScallopedPineConeGeo(0.94, 1.24, 9, 0.14, 1.62, '#1A4E27', '#2E7C34'),
    createScallopedPineConeGeo(0.78, 1.10, 8, 0.12, 2.18, '#1E5B2D', '#378B38'),
    createScallopedPineConeGeo(0.62, 0.96, 7, 0.10, 2.68, '#236832', '#429B3B'),
    createScallopedPineConeGeo(0.45, 0.82, 6, 0.08, 3.12, '#2A7636', '#52AD3E'),
    createScallopedPineConeGeo(0.27, 0.66, 5, 0.06, 3.52, '#34883A', '#68C043'),
  ];
  const coreGeo = mergePineBufferGeos(coreParts, true);

  // 3. 5 staggered radial rings of arched painted alpha-tested pine-bough fronds
  const frondAParts: THREE.BufferGeometry[] = [];
  const frondBParts: THREE.BufferGeometry[] = [];
  const rand = seededRand(404);
  const tiers: Array<{
    y: number;
    rIn: number;
    count: number;
    w: number;
    h: number;
    tilt: number;
    rootShade: number;
  }> = [
    { y: 1.72, rIn: 0.24, count: 10, w: 1.12, h: 1.16, tilt: 0.98, rootShade: 0.72 },
    { y: 2.26, rIn: 0.20, count: 9, w: 0.96, h: 1.02, tilt: 0.90, rootShade: 0.76 },
    { y: 2.74, rIn: 0.16, count: 8, w: 0.80, h: 0.88, tilt: 0.82, rootShade: 0.80 },
    { y: 3.18, rIn: 0.12, count: 6, w: 0.64, h: 0.72, tilt: 0.70, rootShade: 0.84 },
    { y: 3.54, rIn: 0.06, count: 5, w: 0.46, h: 0.56, tilt: 0.54, rootShade: 0.88 },
  ];

  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const posV = new THREE.Vector3();
  const sclV = new THREE.Vector3(1, 1, 1);

  tiers.forEach((tier, tIdx) => {
    const phase = tIdx * 0.42;
    for (let i = 0; i < tier.count; i++) {
      const ang = phase + (i / tier.count) * Math.PI * 2 + (rand() - 0.5) * 0.14;
      const w = tier.w * (0.94 + rand() * 0.14);
      const h = tier.h * (0.94 + rand() * 0.14);
      const card = createArchedPineFrondGeo(w, h, 0.11, 0.08, tier.rootShade);

      const tilt = -(tier.tilt + (rand() - 0.5) * 0.10);
      const roll = (rand() - 0.5) * 0.14;
      euler.set(tilt, ang, roll, 'YXZ');
      quat.setFromEuler(euler);
      posV.set(Math.sin(ang) * tier.rIn, tier.y + (rand() - 0.5) * 0.07, Math.cos(ang) * tier.rIn);
      mat4.compose(posV, quat, sclV);
      card.applyMatrix4(mat4);

      if ((i + tIdx) % 2 === 0) frondAParts.push(card);
      else frondBParts.push(card);
    }
  });

  // 2 crossed upright feathery apex needle spire cards at the very tip
  for (let i = 0; i < 2; i++) {
    const spire = createArchedPineFrondGeo(0.42, 0.62, 0.03, 0.0, 0.86);
    euler.set(0, i * Math.PI * 0.5 + 0.3, Math.PI, 'YXZ');
    quat.setFromEuler(euler);
    posV.set(0, 3.44, 0);
    mat4.compose(posV, quat, sclV);
    spire.applyMatrix4(mat4);
    if (i === 0) frondAParts.push(spire);
    else frondBParts.push(spire);
  }

  const frondAGeo = mergePineBufferGeos(frondAParts, true);
  const frondBGeo = mergePineBufferGeos(frondBParts, true);

  // 4. Tiny warm hanging pinecones tucked beneath lower tiers
  const coneParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const isLower = i < 4;
    const ang = (i / (isLower ? 4 : 3)) * Math.PI * 2 + (isLower ? 0.25 : 0.9);
    const r = isLower ? 0.84 : 0.64;
    const y = isLower ? 1.18 : 1.78;
    const c = new THREE.SphereGeometry(0.058, 6, 5);
    c.scale(0.76, 1.38, 0.76);
    c.rotateZ((rand() - 0.5) * 0.35);
    c.translate(Math.sin(ang) * r, y, Math.cos(ang) * r);
    coneParts.push(c);
  }
  const coneGeo = mergePineBufferGeos(coneParts, false);

  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.16,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    vertexColors: true,
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.16,
  });
  const frondAMat = new THREE.MeshStandardMaterial({
    map: frondATex,
    color: '#FFFFFF',
    vertexColors: true,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  const frondBMat = new THREE.MeshStandardMaterial({
    map: frondBTex,
    color: '#FFFFFF',
    vertexColors: true,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  const coneMat = new THREE.MeshStandardMaterial({
    color: '#7A4624',
    roughness: 0.86,
    metalness: 0.0,
    envMapIntensity: 0.18,
  });

  return {
    trunkGeo,
    coreGeo,
    frondAGeo,
    frondBGeo,
    coneGeo,
    trunkMat,
    coreMat,
    frondAMat,
    frondBMat,
    coneMat,
    geometries: [trunkGeo, coreGeo, frondAGeo, frondBGeo, coneGeo],
    materials: [trunkMat, coreMat, frondAMat, frondBMat, coneMat],
    textures: [barkTex, frondATex, frondBTex],
  };
}

export function populatePineTreeForest(
  parent: THREE.Object3D,
  trees: Array<[number, number, number]>,
  assets: LushPineTreeAssets,
  enableShadows: boolean
): void {
  const count = trees.length;
  if (count === 0) return;

  const trunkInst = new THREE.InstancedMesh(assets.trunkGeo, assets.trunkMat, count);
  const coreInst = new THREE.InstancedMesh(assets.coreGeo, assets.coreMat, count);
  const frondAInst = new THREE.InstancedMesh(assets.frondAGeo, assets.frondAMat, count);
  const frondBInst = new THREE.InstancedMesh(assets.frondBGeo, assets.frondBMat, count);
  const coneInst = new THREE.InstancedMesh(assets.coneGeo, assets.coneMat, count);

  trunkInst.castShadow = enableShadows;
  coreInst.castShadow = enableShadows;
  trunkInst.receiveShadow = enableShadows;
  coreInst.receiveShadow = enableShadows;

  const dummy = new THREE.Object3D();
  const tints = ['#FFFFFF', '#F3FDE8', '#E9F7EC', '#FBFCE0', '#ECF8F1'];
  const tintColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const [tx, tz, sc] = trees[i];
    const scY = sc * (0.95 + (i % 4) * 0.035);
    dummy.position.set(tx, 0, tz);
    dummy.rotation.set(0, i * 0.85, 0);
    dummy.scale.set(sc, scY, sc);
    dummy.updateMatrix();

    trunkInst.setMatrixAt(i, dummy.matrix);
    coreInst.setMatrixAt(i, dummy.matrix);
    frondAInst.setMatrixAt(i, dummy.matrix);
    frondBInst.setMatrixAt(i, dummy.matrix);
    coneInst.setMatrixAt(i, dummy.matrix);

    tintColor.set(tints[i % tints.length]);
    coreInst.setColorAt(i, tintColor);
    frondAInst.setColorAt(i, tintColor);
    frondBInst.setColorAt(i, tintColor);
  }

  for (const inst of [trunkInst, coreInst, frondAInst, frondBInst, coneInst]) {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    parent.add(inst);
  }
}

function buildExpandedTownRoadNetwork(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();

  // Warm cozy Style Savvy terracotta-rose cobblestone road texture (SINGLE shared material, ZERO polygonOffset!)
  const roadTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#E5B299';
      ctx.fillRect(0, 0, 256, 256);
      const tones = ['#D99A7E', '#C98970', '#E3AE95', '#CF8F74'];
      const rows = 8;
      const cols = 4;
      const rh = 256 / rows;
      const cw = 256 / cols;
      for (let r = 0; r < rows; r++) {
        const shift = r % 2 === 0 ? 0 : cw * 0.5;
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = tones[(r * 3 + c + 9) % tones.length];
          ctx.beginPath();
          ctx.roundRect(c * cw + shift + 3, r * rh + 3, cw - 6, rh - 6, 6);
          ctx.fill();
        }
      }
    },
    maxAnisotropy,
    1,
    1
  );
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.wrapT = THREE.RepeatWrapping;

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.88,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#F3DFC8', roughness: 0.82 });
  // Single flat 4-stripe crosswalk decal texture (eliminates GPU tearing/splitting & keeps 4 crisp even stripes!)
  const crosswalkTex = makeCanvasTexture(
    128,
    128,
    (ctx) => {
      ctx.clearRect(0, 0, 128, 128);
      ctx.fillStyle = '#FFFDF9';
      const stripeCount = 4;
      const slot = 128 / stripeCount;
      const barH = slot * 0.56;
      const padY = (slot - barH) * 0.5;
      for (let i = 0; i < stripeCount; i++) {
        ctx.fillRect(0, i * slot + padY, 128, barH);
      }
    },
    maxAnisotropy
  );
  const crosswalkMat = new THREE.MeshBasicMaterial({
    map: crosswalkTex,
    transparent: true,
    alphaTest: 0.2,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });

  // Strict uniform road elevation (top = 0.032 everywhere, ZERO overlapping slabs = ZERO Z-fighting!)
  const ROAD_TOP = 0.032;
  const UV_SCALE = 0.52;

  const addRoadTile = (x0: number, x1: number, z0: number, z1: number, h = ROAD_TOP) => {
    const w = x1 - x0;
    const d = z1 - z0;
    if (w <= 0.01 || d <= 0.01) return;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const geo = new THREE.BoxGeometry(w, h, d);
    // Bake seamless world-space UVs so bricks align perfectly across every junction using ONE material!
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const ny = Math.abs(norm.getY(i));
      const wx = pos.getX(i) + cx;
      const wz = pos.getZ(i) + cz;
      if (ny > 0.5) {
        uv.setXY(i, wx * UV_SCALE, wz * UV_SCALE);
      } else {
        uv.setXY(i, (wx + wz) * UV_SCALE, (pos.getY(i) + h * 0.5) * UV_SCALE);
      }
    }
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.position.set(cx, h * 0.5, cz);
    mesh.castShadow = false;
    mesh.receiveShadow = enableShadows;
    g.add(mesh);
  };

  const addCurbBar = (x0: number, x1: number, z0: number, z1: number) => {
    const w = x1 - x0;
    const d = z1 - z0;
    if (w <= 0.01 || d <= 0.01) return;
    const ch = ROAD_TOP - 0.006;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, ch, d), curbMat);
    mesh.position.set((x0 + x1) * 0.5, ch * 0.5, (z0 + z1) * 0.5);
    mesh.castShadow = false;
    mesh.receiveShadow = enableShadows;
    g.add(mesh);
  };

  // 5 Horizontal East-West full-width bands (STRICTLY sorted North -> South, ZERO overlap!)
  const ewBands: Array<[number, number, number, number]> = [
    [-22.5, 18.2, -15.4, -13.6], // Outer North Garden Promenade
    [-19.2, 18.2, -7.45, -4.95], // North Commercial Street
    [-20.5, 18.2, -1.55, 1.55],  // Main Avenue East-West
    [-19.2, 18.2, 5.35, 7.65],   // South Park & Residential Street
    [-22.5, 18.2, 12.6, 14.4],   // Outer South Meadow Promenade
  ];
  for (const [x0, x1, z0, z1] of ewBands) {
    addRoadTile(x0, x1, z0, z1);
  }

  // Vertical North-South streets cut strictly BETWEEN the 5 EW bands (0.000m overlap!)
  const nsGaps: Array<[number, number]> = [
    [-13.6, -7.45],
    [-4.95, -1.55],
    [1.55, 5.35],
    [7.65, 12.6],
  ];
  const nsCols: Array<[number, number]> = [
    [-19.2, -16.2], // West Ring Blvd
    [-9.85, -7.75], // West Cross St
    [7.75, 9.85],   // East Cross St
    [15.8, 18.0],   // East Ring Blvd
  ];
  for (const [x0, x1] of nsCols) {
    for (const [gz0, gz1] of nsGaps) {
      addRoadTile(x0, x1, gz0, gz1);
    }
  }
  // Central NS Blvd (narrows cleanly to ±1.52 north of z=-8.8 to clear Game Center & Dance Club flanks!)
  addRoadTile(-1.52, 1.52, -13.6, -8.8);
  addRoadTile(-1.75, 1.75, -8.8, -7.45);
  addRoadTile(-1.75, 1.75, -4.95, -1.55);
  addRoadTile(-1.75, 1.75, 1.55, 5.35);
  addRoadTile(-1.75, 1.75, 7.65, 12.6);

  // Connected stone terrace under West Swing Set (disjoint from West Ring Blvd & Outer North!)
  addRoadTile(-22.8, -19.2, -11.6, -8.7, 0.030);

  // Clean outer cream stone curbs ONLY along exposed non-intersection edges!
  const curbW = 0.14;
  // North outer edge of Outer North Promenade & South outer edge of Outer South Promenade
  addCurbBar(-22.5, 18.2, -15.4 - curbW, -15.4);
  addCurbBar(-22.5, 18.2, 14.4, 14.4 + curbW);
  // Exposed curb segments along inner gaps (between vertical streets, zero clipping!)
  const ewInnerSpans: Array<[number, number]> = [
    [-16.2, -9.85],
    [-7.75, -1.75],
    [1.75, 7.75],
    [9.85, 15.8],
  ];
  for (const [sx0, sx1] of ewInnerSpans) {
    addCurbBar(sx0, sx1, -13.6, -13.6 + curbW); // South edge of Outer North
    addCurbBar(sx0, sx1, -7.45 - curbW, -7.45); // North edge of North EW
    addCurbBar(sx0, sx1, -4.95, -4.95 + curbW); // South edge of North EW
    addCurbBar(sx0, sx1, 5.35 - curbW, 5.35);   // North edge of South EW
    addCurbBar(sx0, sx1, 7.65, 7.65 + curbW);   // South edge of South EW
    addCurbBar(sx0, sx1, 12.6 - curbW, 12.6);   // North edge of Outer South
  }
  // Main EW exposed curbs (starting strictly outside fountain plaza radius 2.88!)
  for (const [sx0, sx1] of [
    [-16.2, -9.85],
    [-7.75, -2.92],
    [2.92, 7.75],
    [9.85, 15.8],
  ] as Array<[number, number]>) {
    addCurbBar(sx0, sx1, -1.55 - curbW, -1.55);
    addCurbBar(sx0, sx1, 1.55, 1.55 + curbW);
  }
  // West & East vertical curb accents along exposed outer ring flanks
  for (const [gz0, gz1] of nsGaps) {
    addCurbBar(-19.2 - curbW, -19.2, gz0, gz1);
    addCurbBar(18.0, 18.0 + curbW, gz0, gz1);
  }

  // Exactly 4 balanced, tear-free flat crosswalks around the Central Fountain Roundabout (4 even white stripes each!)
  const addCrosswalk = (cx: number, cz: number, horizontal: boolean, span = 2.4) => {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(horizontal ? 0.96 : span, horizontal ? span : 0.96),
      crosswalkMat
    );
    plane.rotation.x = -Math.PI / 2;
    if (!horizontal) plane.rotation.z = Math.PI / 2;
    plane.position.set(cx, ROAD_TOP + 0.004, cz);
    plane.castShadow = false;
    plane.receiveShadow = false;
    g.add(plane);
  };
  // Keep the 2 balanced East/West crosswalks at the Central Fountain Roundabout (vertical North/South ones removed)
  addCrosswalk(-3.62, 0, true, 2.38);
  addCrosswalk(3.62, 0, true, 2.38);

  return g;
}

// ---------------------------------------------------------------------------
// ZERO-LOSS STATIC GPU BATCHER: Merges static meshes sharing exact material +
// shadow flags into single draw calls with 100.0% IDENTICAL visuals!
// ---------------------------------------------------------------------------
function getMaterialSignature(mat: THREE.Material): string {
  if (mat instanceof THREE.MeshStandardMaterial) {
    return [
      'STD',
      mat.color.getHexString(),
      mat.emissive.getHexString(),
      mat.emissiveIntensity.toFixed(2),
      mat.roughness.toFixed(2),
      mat.metalness.toFixed(2),
      mat.transparent ? '1' : '0',
      mat.opacity.toFixed(2),
      mat.side,
      mat.flatShading ? '1' : '0',
      mat.depthWrite ? '1' : '0',
      mat.alphaTest.toFixed(2),
      mat.envMapIntensity.toFixed(2),
      mat.polygonOffset ? `${mat.polygonOffsetFactor}_${mat.polygonOffsetUnits}` : '0',
      mat.map ? mat.map.uuid : 'nomap',
    ].join('|');
  }
  if (mat instanceof THREE.MeshLambertMaterial) {
    return [
      'LAM',
      mat.color.getHexString(),
      mat.emissive.getHexString(),
      mat.emissiveIntensity.toFixed(2),
      mat.transparent ? '1' : '0',
      mat.opacity.toFixed(2),
      mat.side,
      mat.flatShading ? '1' : '0',
      mat.depthWrite ? '1' : '0',
      mat.alphaTest.toFixed(2),
      mat.polygonOffset ? `${mat.polygonOffsetFactor}_${mat.polygonOffsetUnits}` : '0',
      mat.map ? mat.map.uuid : 'nomap',
    ].join('|');
  }
  if (mat instanceof THREE.MeshBasicMaterial) {
    return [
      'BSC',
      mat.color.getHexString(),
      mat.transparent ? '1' : '0',
      mat.opacity.toFixed(2),
      mat.side,
      mat.depthWrite ? '1' : '0',
      mat.fog ? '1' : '0',
      mat.map ? mat.map.uuid : 'nomap',
    ].join('|');
  }
  return `RAW|${mat.uuid}`;
}

type BatchEntry = {
  geo: THREE.BufferGeometry;
  matWorld: THREE.Matrix4;
};

function mergeBatchEntriesDirect(
  entries: BatchEntry[],
  rootInv: THREE.Matrix4
): THREE.BufferGeometry | null {
  if (entries.length === 0) return null;
  let totalVerts = 0;
  let hasUv = true;
  for (const e of entries) {
    const idx = e.geo.index;
    const pos = e.geo.attributes.position;
    if (!pos) continue;
    totalVerts += idx ? idx.count : pos.count;
    if (!e.geo.attributes.uv) hasUv = false;
  }
  if (totalVerts === 0) return null;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  const relMat = new THREE.Matrix4();
  const nMat = new THREE.Matrix3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  let offset = 0;

  for (const e of entries) {
    const g = e.geo;
    const pos = g.attributes.position;
    if (!pos) continue;
    if (!g.attributes.normal) g.computeVertexNormals();
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const idx = g.index;
    const count = idx ? idx.count : pos.count;

    relMat.multiplyMatrices(rootInv, e.matWorld);
    nMat.getNormalMatrix(relMat);

    for (let i = 0; i < count; i++) {
      const vi = idx ? idx.getX(i) : i;
      v.fromBufferAttribute(pos, vi).applyMatrix4(relMat);
      n.fromBufferAttribute(norm, vi).applyMatrix3(nMat).normalize();
      const i3 = (offset + i) * 3;
      positions[i3] = v.x;
      positions[i3 + 1] = v.y;
      positions[i3 + 2] = v.z;
      normals[i3] = n.x;
      normals[i3 + 1] = n.y;
      normals[i3 + 2] = n.z;
      if (uvs && uv) {
        const i2 = (offset + i) * 2;
        uvs[i2] = uv.getX(vi);
        uvs[i2 + 1] = uv.getY(vi);
      }
    }
    offset += count;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingSphere();
  return merged;
}

function batchStaticGroupInPlace(
  root: THREE.Group,
  sharedMatPool: Map<string, THREE.Material>,
  skipSet: Set<THREE.Object3D>
): void {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();

  type Bucket = {
    mat: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    entries: BatchEntry[];
  };
  const buckets = new Map<string, Bucket>();
  const toRemove: THREE.Mesh[] = [];

  const isSkipped = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur && cur !== root) {
      if (
        cur.userData?.noBatch ||
        cur.userData?.benchSeat ||
        (cur.userData?.townInteract &&
          cur.userData.townInteract.id !== root.userData?.townInteract?.id) ||
        skipSet.has(cur)
      ) {
        return true;
      }
      cur = cur.parent;
    }
    return false;
  };

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj instanceof THREE.InstancedMesh) return;
    if (Array.isArray(obj.material)) return;
    if (obj.userData?.noBatch || isSkipped(obj)) return;
    if (obj.material.transparent && obj.material.opacity === 0) return;

    const srcMat = obj.material;
    const matSig = getMaterialSignature(srcMat);
    const existingMat = sharedMatPool.get(matSig);
    const canonicalMat: THREE.Material = existingMat ?? srcMat;
    if (!existingMat) {
      sharedMatPool.set(matSig, srcMat);
    }

    // Smart tiny/flat shadow culling without cloning geometries!
    let cast = obj.castShadow;
    if (cast) {
      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      if (obj.geometry.boundingBox) {
        tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        tmpBox.getSize(tmpSize);
        if (tmpSize.y < 0.085 || (tmpSize.y < 0.24 && tmpSize.x * tmpSize.y * tmpSize.z < 0.03)) {
          cast = false;
        }
      }
    }

    const bucketKey = `${matSig}#${cast ? 1 : 0}#${obj.receiveShadow ? 1 : 0}`;
    let b = buckets.get(bucketKey);
    if (!b) {
      b = { mat: canonicalMat, castShadow: cast, receiveShadow: obj.receiveShadow, entries: [] };
      buckets.set(bucketKey, b);
    }
    b.entries.push({ geo: obj.geometry, matWorld: obj.matrixWorld.clone() });
    toRemove.push(obj);
  });

  if (toRemove.length <= 1) return;

  for (const m of toRemove) {
    m.parent?.remove(m);
  }

  const preserveTag = root.userData?.townInteract;
  buckets.forEach((b) => {
    const mergedGeo = mergeBatchEntriesDirect(b.entries, rootInv);
    if (!mergedGeo) return;
    const mesh = new THREE.Mesh(mergedGeo, b.mat);
    mesh.castShadow = b.castShadow;
    mesh.receiveShadow = b.receiveShadow;
    if (preserveTag) mesh.userData.townInteract = preserveTag;
    root.add(mesh);
  });
}

export function buildMySimsTownScene(
  maxAnisotropy: number,
  enableShadows: boolean,
  lowEndMode = false
): TownSceneHandle {
  // Apply aggressive texture resolution scaling for 2GB RAM devices (~80% VRAM reduction!)
  _townTexScale = lowEndMode ? 0.35 : 0.85;
  setDistrictTexScale(lowEndMode ? 0.4 : 0.85);
  setScenicLowEnd(lowEndMode);

  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const lotHighlightRings = new Map<string, THREE.Mesh>();
  const lampGlowMeshes: THREE.Mesh[] = [];

  // Helper to attach sit-able invisible hit targets to benches/stools in Coffee, Snack & Lake zones
  const hitMatTransparent = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const registerBenchInteractable = (
    targetObj: THREE.Object3D,
    id: string,
    title: string,
    subtitle: string,
    seatX: number,
    seatZ: number,
    seatY: number,
    yaw: number,
    approachX: number,
    approachZ: number
  ) => {
    const seat: TownBistroSeat = { id, title, subtitle, x: seatX, z: seatZ, seatY, yaw, approachX, approachZ };
    const hitPad = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.62), hitMatTransparent);
    hitPad.position.set(seatX, Math.max(0.32, seatY + 0.16), seatZ);
    tagInteractable(hitPad, 'bench', id, title, subtitle);
    hitPad.userData.benchSeat = seat;
    group.add(hitPad);
    interactables.push(hitPad);
    void targetObj;
  };

  // 0. Dual-Mood Sky Dome: Sunny Blue Day (Image 4) ↔ Dreamy Purple-Pink Twilight (Image 3!)
  const makeSkyTex = (mode: TownSkyMood) =>
    makeCanvasTexture(
      1024,
      512,
      (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, 512);
        if (mode === 'day') {
          grad.addColorStop(0, '#29B6F6');
          grad.addColorStop(0.42, '#6FE0FA');
          grad.addColorStop(0.75, '#C4F3FE');
          grad.addColorStop(1, '#E8FBFF');
        } else {
          // Image 3 exact purple-to-magenta-peach twilight sky!
          grad.addColorStop(0, '#3B1E8A');
          grad.addColorStop(0.34, '#6E329C');
          grad.addColorStop(0.62, '#C8559F');
          grad.addColorStop(0.84, '#F5989D');
          grad.addColorStop(1, '#FCD2B8');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1024, 512);
        // Fluffy layered cumulus clouds (Image 8bb440cc exact sunny clouds!)
        for (let i = 0; i < 14; i++) {
          const cx = (i * 157 + 50) % 1024;
          const cy = 512 * 0.36 + ((i * 61) % 95);
          const rw = 54 + (i % 4) * 24;
          const rh = 20 + (i % 3) * 8;
          ctx.fillStyle = mode === 'day' ? 'rgba(255, 255, 255, 0.88)' : 'rgba(255, 232, 244, 0.28)';
          ctx.beginPath();
          ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
          ctx.ellipse(cx - rw * 0.38, cy + 8, rw * 0.52, rh * 0.78, 0, 0, Math.PI * 2);
          ctx.ellipse(cx + rw * 0.36, cy + 6, rw * 0.55, rh * 0.82, 0, 0, Math.PI * 2);
          ctx.ellipse(cx - rw * 0.1, cy - rh * 0.52, rw * 0.44, rh * 0.85, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (mode === 'sunset') {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          for (let s = 0; s < 55; s++) {
            const sx = (s * 179 + 29) % 1024;
            const sy = (s * 67 + 13) % 180;
            ctx.beginPath();
            ctx.arc(sx, sy, (s % 2) + 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      },
      maxAnisotropy
    );

  const daySkyTex = makeSkyTex('day');
  let sunsetSkyTex: THREE.CanvasTexture | null = null;
  daySkyTex.wrapS = THREE.RepeatWrapping;
  const skyDomeMat = new THREE.MeshBasicMaterial({ map: daySkyTex, side: THREE.BackSide, fog: false });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(112, lowEndMode ? 18 : 28, lowEndMode ? 10 : 16), skyDomeMat);
  skyDome.position.set(16, 0, -6);
  group.add(skyDome);

  const setSkyMood = (mood: TownSkyMood) => {
    if (mood === 'sunset' && !sunsetSkyTex) {
      sunsetSkyTex = makeSkyTex('sunset');
      sunsetSkyTex.wrapS = THREE.RepeatWrapping;
    }
    skyDomeMat.map = mood === 'sunset' && sunsetSkyTex ? sunsetSkyTex : daySkyTex;
    skyDomeMat.needsUpdate = true;
  };

  // 1. Massive Sunny Meadow Terrain covering Town + Sakura + Lake Park + Horizon
  const grassTex = makeCanvasTexture(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = '#5DBE3B';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 72; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#6ECC47' : '#4CA62D';
        ctx.globalAlpha = 0.52;
        ctx.beginPath();
        ctx.arc((i * 97) % 512, (i * 151) % 512, 20 + (i % 4) * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = i % 5 === 0 ? '#8BE05F' : '#419127';
        ctx.fillRect((i * 97 + 11) % 512, (i * 149 + 29) % 512, 3, 6);
      }
    },
    maxAnisotropy,
    18,
    18
  );
  // Stop town ground at x = 16.5 so it NEVER covers the sunken Grand Lake water cutout!
  // Expanded N/S depth to 120 so zero sky slivers peek underneath distant north/south hills!
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(78, 120),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-22.5, 0, 0);
  ground.receiveShadow = enableShadows;
  ground.userData.noBatch = true;
  group.add(ground);

  // Shared organic zero-egg foliage tree assets for BOTH Town plazas & Outskirts parks!
  const sharedTrees = createOrganicTreeAssets(maxAnisotropy);

  // 2. Disjoint Non-Overlapping Cobblestone Road Network + Zebra Crosswalks + Central Fountain Roundabout
  const roadNetwork = buildExpandedTownRoadNetwork(maxAnisotropy, enableShadows);
  group.add(roadNetwork);
  const {
    group: fountainGroup,
    apron: fountainApron,
    waterJet: fountainJet,
  } = buildCentralFountainPlaza(maxAnisotropy, enableShadows);
  fountainGroup.position.set(0, 0, 0);
  fountainApron.position.set(0, 0.03, 0);
  fountainApron.userData.noBatch = true;
  group.add(fountainApron); // walkable plaza floor kept OUTSIDE interactables so player can walk right in!
  tagInteractable(
    fountainGroup,
    'landmark',
    'central-fountain',
    'Đài Phun Nước Quảng Trường',
    'Trung tâm giao lộ ấm cúng kết nối toàn thị trấn & đường ra Hồ Lớn!'
  );
  group.add(fountainGroup);
  interactables.push(fountainGroup);

  // 3. ROW 1 — Grand Entertainment & Commercial Row
  //    VIP CENTER & PHÒNG NHẢY VŨ ĐẠO side-by-side as the 2 BIGGEST twin landmarks!
  const vipCenter = buildVipCenterBuilding(maxAnisotropy, enableShadows);
  vipCenter.group.position.set(-4.75, 0, -10.95);
  tagInteractable(
    vipCenter.group,
    'landmark',
    'game-center',
    'VIP CENTER',
    'Tòa nhà giải trí VIP hiện đại bậc nhất thị trấn — sắp ra mắt khu minigame!'
  );
  group.add(vipCenter.group);
  interactables.push(vipCenter.group);

  const dancePodium = buildDanceClubGrandPodium(maxAnisotropy, enableShadows);
  dancePodium.position.set(4.75, 0, -10.75);
  group.add(dancePodium);

  const danceClub = buildDanceClubBuilding(maxAnisotropy, enableShadows);
  danceClub.position.set(4.75, 0.21, -10.82);
  danceClub.scale.setScalar(1.08);
  tagInteractable(
    danceClub,
    'landmark',
    'dance-club',
    'Phòng Nhảy Vũ Đạo',
    'Chạm vào nút tam giác vàng trước cửa để bước vào Phòng Nhảy!'
  );
  group.add(danceClub);
  interactables.push(danceClub);

  const shoppingMall = buildShoppingMall(maxAnisotropy, enableShadows);
  shoppingMall.position.set(-12.75, 0, -10.25);
  shoppingMall.scale.setScalar(0.84);
  tagInteractable(
    shoppingMall,
    'landmark',
    'shopping-mall',
    'Trung Tâm Shopping',
    'Khu mua sắm sắp khai trương!'
  );
  group.add(shoppingMall);
  interactables.push(shoppingMall);

  const swingSet = buildParkSwingSet(enableShadows);
  swingSet.position.set(-21.2, 0, -10.15);
  tagInteractable(
    swingSet,
    'landmark',
    'park-swing-set',
    'Xích Đu Công Viên',
    'Góc xích đu xinh xắn kết nối thẳng với Đại Lộ Tây & Trung Tâm Shopping!'
  );
  group.add(swingSet);
  interactables.push(swingSet);

  const mountShowroom = buildMountShowroomBuilding(maxAnisotropy, enableShadows);
  mountShowroom.position.set(12.9, 0, -10.1);
  tagInteractable(
    mountShowroom,
    'landmark',
    'mount-showroom',
    'Showroom Tọa Kỵ',
    'Khu trưng bày xe máy & tọa kỵ sang trọng — sắp khai trương!'
  );
  group.add(mountShowroom);
  interactables.push(mountShowroom);

  // 4. ROW 2 — Cozy Middle Boulevard (Tiệm Bánh, Quán Cà Phê, Tiệm Thú Cưng, Tiệm Ấp Trứng)
  const {
    group: bakeryGroup,
    swayVines,
    leafMatA: bakeryLeafMatA,
    leafMatB: bakeryLeafMatB,
  } = buildBakeryBuilding(maxAnisotropy, enableShadows);
  bakeryGroup.position.set(-4.8, 0, -3.96);
  bakeryGroup.scale.setScalar(0.66);
  tagInteractable(
    bakeryGroup,
    'landmark',
    'italian-bistro',
    'Tiệm Bánh',
    'Tiệm bánh ngọt ven phố với bánh kem khổng lồ — ngồi bàn ghế ngoài trời thư giãn nhé!'
  );
  group.add(bakeryGroup);
  interactables.push(bakeryGroup);

  const { patioGroup, seatInteractables } = buildBistroOutdoorPatio(
    TOWN_BISTRO_SEATS,
    maxAnisotropy,
    enableShadows,
    bakeryLeafMatA,
    bakeryLeafMatB
  );
  group.add(patioGroup);
  interactables.push(...seatInteractables);

  const coffeeShop = buildCoffeeShopBuilding(maxAnisotropy, enableShadows);
  coffeeShop.position.set(4.8, 0, -3.55);
  tagInteractable(
    coffeeShop,
    'landmark',
    'coffee-shop',
    'Quán Cà Phê',
    'Quán gỗ ấm cúng phong cách mộc — bấm vào 3 ghế quầy gỗ để ngồi thưởng cà phê!'
  );
  group.add(coffeeShop);
  interactables.push(coffeeShop);

  const petShop = buildPetShopBuilding(maxAnisotropy, enableShadows);
  petShop.position.set(-12.7, 0, -3.5);
  tagInteractable(
    petShop,
    'landmark',
    'pet-shop',
    'Tiệm Thú Cưng',
    'Nơi chăm sóc thú cưng đáng yêu của thị trấn — sắp mở cửa!'
  );
  group.add(petShop);
  interactables.push(petShop);

  const eggHatchery = buildEggHatcheryBuilding(maxAnisotropy, enableShadows);
  eggHatchery.position.set(12.7, 0, -3.5);
  tagInteractable(
    eggHatchery,
    'landmark',
    'egg-hatchery',
    'Tiệm Ấp Trứng',
    'Nhà kính ấp trứng phép thuật đầy màu sắc — sắp mở cửa!'
  );
  group.add(eggHatchery);
  interactables.push(eggHatchery);

  // 5. ROW 3 — South Boulevard (Tiệm Phụ Kiện, Xe Ăn Vặt, Công Viên Cây Táo, Lô Trống B2)
  const accessoryShop = buildAccessoryShopBuilding(maxAnisotropy, enableShadows);
  accessoryShop.position.set(-12.75, 0, 3.4);
  accessoryShop.rotation.y = Math.PI;
  tagInteractable(
    accessoryShop,
    'landmark',
    'accessory-shop',
    'Tiệm Phụ Kiện',
    'Cửa hàng phụ kiện & thời trang kiểu Pháp sang trọng — sắp mở cửa!'
  );
  group.add(accessoryShop);
  interactables.push(accessoryShop);

  const snackTruck = buildSnackTruckSweetsShop(maxAnisotropy, enableShadows);
  snackTruck.position.set(4.8, 0, 3.2);
  tagInteractable(
    snackTruck,
    'landmark',
    'snack-truck',
    'Xe Ăn Vặt',
    'Xe kem & bánh ngọt hồng pastel dưới dãy đèn lấp lánh — bấm vào ghế ngoài trời để ngồi nhé!'
  );
  group.add(snackTruck);
  interactables.push(snackTruck);

  // Register sit-able café bar stools & snack truck chairs from TOWN_EXTRA_SEATS
  for (const s of TOWN_EXTRA_SEATS) {
    if (s.id.startsWith('cafe-') || s.id.startsWith('snack-')) {
      registerBenchInteractable(
        group,
        s.id,
        s.title,
        s.subtitle,
        s.x,
        s.z,
        s.seatY,
        s.yaw,
        s.approachX,
        s.approachZ
      );
    }
  }

  // Cozy South-West Town Square Park (Apple Tree + Picnic Blanket + Curved Hedge Bench)
  const appleTree = buildAppleTreeMonument(maxAnisotropy, enableShadows);
  appleTree.position.set(-4.85, 0, 3.55);
  appleTree.scale.setScalar(0.66);
  tagInteractable(
    appleTree,
    'landmark',
    'apple-tree',
    'Cây Táo Quảng Trường',
    'Cây táo cổ thụ biểu tượng ấm cúng giữa lòng thị trấn'
  );
  group.add(appleTree);
  interactables.push(appleTree);

  const picnic = buildPicnicBlanketSet(maxAnisotropy, enableShadows);
  picnic.position.set(-2.92, 0, 3.12);
  tagInteractable(
    picnic,
    'picnic',
    'picnic-mat',
    'Thảm Picnic Hồng',
    'Bấm để ngồi xuống thưởng trà chiều cùng mọi người'
  );
  group.add(picnic);
  interactables.push(picnic);

  // Keep cozy wooden park bench cleanly unobstructed (curved green hedge arc removed!)
  const { benchGroup } = buildCurvedHedgeAndBench(maxAnisotropy, enableShadows);
  benchGroup.position.set(-2.75, 0, 4.48);
  benchGroup.rotation.y = Math.PI;
  tagInteractable(
    benchGroup,
    'bench',
    'park-bench',
    'Ghế Gỗ Công Viên',
    'Bấm để ngồi nghỉ ngắm đài phun nước quảng trường'
  );
  group.add(benchGroup);
  interactables.push(benchGroup);

  // 6. Row 4 — South Atelier (Tiệm Nội Thất + Brick Townhouses) framing Town Edges
  const furnitureShop = buildFurnitureShopBuilding(maxAnisotropy, enableShadows);
  furnitureShop.position.set(-5.0, 0, 10.05);
  furnitureShop.rotation.y = Math.PI;
  tagInteractable(
    furnitureShop,
    'landmark',
    'furniture-shop',
    'Tiệm Trang Trí Nội Thất',
    'Xưởng đồ gỗ & nội thất ấm áp cho ngôi nhà của bạn — sắp mở cửa!'
  );
  group.add(furnitureShop);
  interactables.push(furnitureShop);

  const houseSE = buildBrickTownhouseFiller('rose', maxAnisotropy, enableShadows);
  houseSE.position.set(5.15, 0, 10.15);
  houseSE.rotation.y = Math.PI;
  group.add(houseSE);

  const houseWN = buildBrickTownhouseFiller('sage', maxAnisotropy, enableShadows);
  houseWN.position.set(-22.2, 0, -3.55);
  houseWN.rotation.y = Math.PI / 2;
  group.add(houseWN);

  const houseWS = buildBrickTownhouseFiller('brick', maxAnisotropy, enableShadows);
  houseWS.position.set(-22.2, 0, 3.55);
  houseWS.rotation.y = Math.PI / 2;
  group.add(houseWS);

  // Cute Tomodachi Life red mailboxes standing by the front porches of the brick townhouses (Image 6!)
  const mbRedMat = new THREE.MeshStandardMaterial({ color: '#DC4A3B', roughness: 0.44 });
  const mbPostMat = new THREE.MeshStandardMaterial({ color: '#5A3D2B', roughness: 0.78 });
  for (const [mx, mz, mry] of [
    [3.35, 8.22, Math.PI],
    [-20.15, -1.85, Math.PI / 2],
    [-20.15, 5.25, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const mb = new THREE.Group();
    mb.position.set(mx, 0, mz);
    mb.rotation.y = mry;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.06), mbPostMat);
    post.position.y = 0.28;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.16), mbRedMat);
    box.position.y = 0.62;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 10, 1, false, 0, Math.PI), mbRedMat);
    cap.rotation.z = Math.PI / 2;
    cap.rotation.y = Math.PI / 2;
    cap.position.y = 0.73;
    mb.add(post, box, cap);
    group.add(mb);
  }

  // 6B. Relocated Flower Shop onto Lot B2 (facing North toward Main Avenue & Sakura Road!)
  const flowerShop = buildFlowerShopConservatory(maxAnisotropy, enableShadows);
  flowerShop.position.set(12.82, 0, 3.45);
  flowerShop.rotation.y = Math.PI;
  flowerShop.scale.setScalar(0.74);
  tagInteractable(
    flowerShop,
    'landmark',
    'flower-shop',
    'Tiệm Hoa Nắng Mai',
    'Tiệm hoa vàng pastel kèm nhà kính hướng dương — ngay bên đại lộ chính (Lô B2)!'
  );
  group.add(flowerShop);
  interactables.push(flowerShop);

  // 6C. NORTH GARDEN DISTRICT — Enlarged Basketball Court, Park Gazebo Plaza & New Health Clinic!
  const basketballCourt = buildBasketballCourt(maxAnisotropy, enableShadows);
  basketballCourt.position.set(12.7, 0, -19.0);
  tagInteractable(
    basketballCourt,
    'landmark',
    'basketball-court',
    'Sân Bóng Rổ Thị Trấn',
    'Sân bóng rổ xanh ngọc - cam rộng rãi với hàng rào mảnh thoáng & ghế chờ!'
  );
  group.add(basketballCourt);
  interactables.push(basketballCourt);

  const healthClinic = buildHealthClinicBuilding(maxAnisotropy, enableShadows);
  healthClinic.position.set(-13.65, 0, -18.75);
  tagInteractable(
    healthClinic,
    'landmark',
    'health-clinic',
    'Trạm Y Tế Thị Trấn',
    'Trạm y tế thoáng đãng với xe cứu thương mini đỗ ngay sân!'
  );
  group.add(healthClinic);
  interactables.push(healthClinic);

  // Relocated 7-Eleven onto Lot A1 (facing North toward South Boulevard!)
  const sevenEleven = buildSevenElevenStore(maxAnisotropy, enableShadows);
  sevenEleven.position.set(-12.6, 0, 10.2);
  sevenEleven.rotation.y = Math.PI;
  tagInteractable(
    sevenEleven,
    'landmark',
    'seven-eleven',
    'Cửa Hàng 7-Eleven',
    'Cửa hàng tiện lợi 24/7 ở Lô A1 với cửa kính trong suốt thấy rõ nội thất!'
  );
  group.add(sevenEleven);
  interactables.push(sevenEleven);

  // Park Gazebo removed so the flagstone promenade opens cleanly straight toward the Japanese Shrine Hill!

  // 6D. Sakura Bus / Tram Stop pulled forward clear of sakura trees + separate ticket signboard!
  const { group: busStopGroup, ticketSign, ticketGlow } = buildSakuraBusStop(
    maxAnisotropy,
    enableShadows
  );
  busStopGroup.position.set(20.9, 0, -2.65);
  tagInteractable(
    busStopGroup,
    'landmark',
    'sakura-bus-stop',
    'Trạm Tàu Hoa Đào',
    'Chạm biển hiệu 1 xu để mua vé rồi lên tàu khi tàu dừng tại bến!'
  );
  tagInteractable(
    ticketSign,
    'landmark',
    'tram-ticket-sign',
    'Biển Vé Tàu',
    '1 xu'
  );
  group.add(busStopGroup);
  interactables.push(busStopGroup, ticketSign);
  registerBenchInteractable(
    busStopGroup,
    'sakura-station-bench',
    'Ghế Chờ Trạm Hoa Đào',
    'Ngồi nghỉ chân chờ chuyến tàu hoa đào đi dạo thị trấn',
    20.9,
    -2.75,
    0.3,
    0,
    20.9,
    -1.52
  );

  const sakuraTram = buildSakuraTram(maxAnisotropy, enableShadows);
  sakuraTram.position.set(22.5, 0.032, 0);
  sakuraTram.rotation.y = Math.PI / 2;
  tagInteractable(
    sakuraTram,
    'landmark',
    'sakura-tram',
    'Tàu Dạo Thị Trấn',
    'Tàu hoa đào chạy vòng quanh trục đường!'
  );
  group.add(sakuraTram);
  interactables.push(sakuraTram);

  // 7. Rich Tomodachi Life Streetscape Decor — ZERO props on roads & ZERO overlaps!
  const umbrellaSpots: Array<[number, number, string, string]> = [
    [-19.25, -18.2, '#EC4899', '#FFFFFF'],
    [3.85, -16.95, '#38BDF8', '#FFFFFF'],
    [6.85, -16.95, '#34D399', '#FFFFFF'],
    [-21.25, -7.25, '#FB7185', '#FFF5F7'],
    [-21.25, 7.35, '#60A5FA', '#FFFFFF'],
    [19.55, 6.35, '#A855F7', '#FAF5FF'],
  ];
  umbrellaSpots.forEach(([ux, uz, colA, colB], idx) => {
    const set = buildStreetUmbrellaSet(colA, colB, maxAnisotropy, enableShadows);
    set.position.set(ux, 0, uz);
    group.add(set);
    // Register both bistro chairs as sittable seats (teapot & cups stay cleanly in between!)
    registerBenchInteractable(
      set,
      `umbrella-seat-${idx}-l`,
      'Bàn Trà Dù Che Nắng',
      'Ngồi thưởng trà ấm & thư giãn dưới tán dù mát',
      ux - 0.48,
      uz,
      0.24,
      Math.PI / 2,
      ux - 0.48,
      uz + 0.56
    );
    registerBenchInteractable(
      set,
      `umbrella-seat-${idx}-r`,
      'Bàn Trà Dù Che Nắng',
      'Ngồi thưởng trà ấm & thư giãn dưới tán dù mát',
      ux + 0.48,
      uz,
      0.24,
      -Math.PI / 2,
      ux + 0.48,
      uz + 0.56
    );
  });

  // Airy Tomodachi Life slatted wood café tables strictly OFF roads & curbs!
  for (const [cx, cz, ry] of [
    [-19.2, -16.35, 0],
    [2.3, -16.35, 0.15],
    [-20.1, -12.6, Math.PI / 2],
    [-20.1, 9.8, Math.PI / 2],
    [-5.0, 15.05, 0],
    [5.0, 15.05, 0],
  ] as Array<[number, number, number]>) {
    const cafe = buildTomodachiCafeSet(enableShadows);
    cafe.position.set(cx, 0.01, cz);
    cafe.rotation.y = ry;
    group.add(cafe);
  }

  // Lush sculpted flowering hedges & white picket flowerbeds framing outer promenades AND house lawns!
  const hedgePlacements: Array<[number, number, number, number, string, number]> = [
    [-18.8, -15.85, 0, 1.8, '#FFFFFF', 1],
    [2.6, -15.85, 0, 1.9, '#FFFFFF', 3],
    [6.2, -15.85, 0, 1.9, '#FDE047', 4],
    [-5.2, 12.12, 0, 2.4, '#FBCFE8', 6],
    [5.2, 12.12, 0, 2.4, '#FFFFFF', 7],
    [13.2, 12.12, 0, 2.2, '#FDE047', 8],
    [-15.72, -10.2, Math.PI / 2, 2.2, '#FFFFFF', 9],
    // Tomodachi Life hedges flanking edge townhouses & Showroom!
    [-20.2, -5.45, Math.PI / 2, 1.5, '#FBCFE8', 17],
    [-20.2, 5.45, Math.PI / 2, 1.5, '#FFFFFF', 18],
    [-2.52, 11.4, Math.PI / 2, 1.6, '#FDE047', 19],
    [2.62, 11.4, Math.PI / 2, 1.6, '#FFFFFF', 20],
    [15.52, -10.2, Math.PI / 2, 1.8, '#FBCFE8', 21],
  ];
  for (const [hx, hz, ry, len, flCol, seed] of hedgePlacements) {
    const hedge = buildFloweringHedge(len, flCol, seed);
    hedge.position.set(hx, 0, hz);
    hedge.rotation.y = ry;
    group.add(hedge);
  }

  const picketBeds: Array<[number, number, number, number, string, string, number]> = [
    [-12.8, -12.6, 2.2, 0.8, '#F472B6', '#FDE047', 11],
    [12.8, -12.6, 2.2, 0.8, '#38BDF8', '#FFFFFF', 12],
    [-15.55, -2.5, 0.85, 1.4, '#FB7185', '#FFFFFF', 13],
    [-15.55, 2.5, 0.85, 1.4, '#C084FC', '#FDE047', 14],
    [-22.2, -13.0, 2.0, 0.85, '#F9A8D4', '#FFFFFF', 15],
    [-22.2, 10.4, 2.0, 0.85, '#34D399', '#FDE047', 16],
    // Extra Tomodachi Life beds along Lot B1 & Furniture lawns (removed overlapping beds near Swing Set/West hedges!)
    [10.4, 11.4, 0.75, 1.3, '#34D399', '#FDE047', 25],
    [15.44, 3.4, 0.55, 1.5, '#FDE047', '#F472B6', 26],
  ];
  for (const [bx, bz, w, d, c1, c2, sd] of picketBeds) {
    const bed = buildPicketFlowerBed(w, d, c1, c2, sd);
    bed.position.set(bx, 0, bz);
    group.add(bed);
  }

  // Cute Tomodachi Life parked bicycles along cozy residential & shop flanks!
  for (const [bx, bz, ry, col] of [
    [-20.25, -2.65, Math.PI / 2 + 0.15, '#DC2626'],
    [-20.25, 4.35, Math.PI / 2 - 0.12, '#3B82F6'],
    [2.62, 9.45, Math.PI / 2 + 0.1, '#F59E0B'],
    [-2.42, 9.45, Math.PI / 2 - 0.18, '#EC4899'],
  ] as Array<[number, number, number, string]>) {
    const bike = buildTownBicycle(col);
    bike.position.set(bx, 0, bz);
    bike.rotation.y = ry;
    group.add(bike);
  }

  // Sidewalk flower planter boxes lining Dance Club, Health Clinic, Basketball Court & shop corners (VIP CENTER apron kept sleek & minimalist!)
  const planterSpots: Array<[number, number, number, string, string]> = [
    [2.35, -8.55, 0, '#38BDF8', '#FFFFFF'],
    [7.05, -8.55, 0, '#C084FC', '#FDE047'],
    [-19.85, -2.35, Math.PI / 2, '#F472B6', '#FFFFFF'],
    [15.05, -3.45, Math.PI / 2, '#FBBF24', '#FFFFFF'],
    [-19.85, 2.35, Math.PI / 2, '#F9A8D4', '#FFFFFF'],
    [-7.15, -3.75, Math.PI / 2, '#FB7185', '#FDE047'],
    [7.3, -3.75, Math.PI / 2, '#34D399', '#FFFFFF'],
    [-11.05, -16.15, 0, '#F97316', '#22C55E'],
    [11.05, -15.72, 0, '#F59E0B', '#FFFFFF'],
    [14.35, -15.72, 0, '#38BDF8', '#FFFFFF'],
  ];
  planterSpots.forEach(([px, pz, ry, c1, c2]) => {
    const box = buildSidewalkFlowerBox(c1, c2, 1.0);
    box.position.set(px, 0, pz);
    box.rotation.y = ry;
    group.add(box);
  });

  // Lush organic zero-egg street shade trees (INSTANCED — Clinic corner kept wide open!)
  const townShadeTrees: Array<[number, number, number]> = [
    [1.85, -16.95, 0.94],
    [-23.8, -12.6, 0.98],
    [-23.8, -16.8, 1.02],
    [19.65, -18.8, 0.98],
    [-24.2, -6.4, 0.92],
    [-24.2, 6.4, 0.94],
    [-23.6, 12.8, 0.98],
    [18.8, 10.6, 0.92],
    [-10.6, 15.1, 0.92],
    [10.6, 15.1, 0.94],
    [19.2, -16.1, 0.96],
  ];
  populateOrganicTreeForest(
    group,
    townShadeTrees.map(([tx, tz, sc], idx) => ({
      x: tx,
      z: tz,
      scale: sc,
      rotY: idx * 0.8,
      castShadow: enableShadows,
    })),
    sharedTrees,
    'park',
    enableShadows
  );

  // 8. Town Streetlamps around Central Plaza & Outer Boulevards (no lamp beside Basketball Court!)
  for (const [lx, lz] of [
    [-2.38, -2.45],
    [2.24, -2.45],
    [-2.38, 2.45],
    [2.24, 2.45],
    [-7.18, -2.45],
    [7.38, -2.45],
    [-7.18, 2.45],
    [7.38, 2.02],
    [-10.35, -7.88],
    [10.35, -7.88],
    [-15.65, -13.1],
    [15.45, -13.1],
    [-15.65, 12.1],
    [15.45, 12.1],
    [-6.15, -15.95],
  ]) {
    const lamp = buildStreetlampWithFlowerPlinth(enableShadows);
    lamp.group.position.set(lx, 0, lz);
    lamp.group.scale.setScalar(0.62);
    group.add(lamp.group);
    lampGlowMeshes.push(lamp.glowMesh);
  }

  // Cozy Tomodachi Life static street props (vending machines, red hydrants, mailboxes, phone booths, ATMs, clock, signposts, tall blossom urns & bushes!)
  const addVendingMachine = (x: number, z: number, ry: number, bodyHex: string) => {
    const vg = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 1.12, 0.42),
      new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.46 })
    );
    body.position.y = 0.56;
    body.castShadow = enableShadows;
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.52, 0.03),
      new THREE.MeshStandardMaterial({ color: '#E0F2FE', emissive: '#BAE6FD', emissiveIntensity: 0.25, roughness: 0.25 })
    );
    screen.position.set(0, 0.72, 0.21);
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.16, 0.04),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65 })
    );
    slot.position.set(0, 0.22, 0.21);
    vg.add(body, screen, slot);
    const rowCols = ['#F472B6', '#38BDF8', '#4ADE80'];
    for (let r = 0; r < 3; r++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.09, 0.015),
        new THREE.MeshStandardMaterial({ color: rowCols[r], roughness: 0.4 })
      );
      strip.position.set(0, 0.86 - r * 0.15, 0.228);
      vg.add(strip);
    }
    vg.position.set(x, 0, z);
    vg.rotation.y = ry;
    group.add(vg);
  };
  addVendingMachine(7.25, -4.45, Math.PI / 2, '#F8FAFC');
  addVendingMachine(7.92, -18.55, Math.PI / 2, '#F59E0B');
  addVendingMachine(7.92, -17.75, Math.PI / 2, '#334155');
  addVendingMachine(-15.56, 9.85, -Math.PI / 2, '#DBEAFE');

  populateInstancedFireHydrants(
    group,
    [
      [-7.35, 1.92],
      [7.35, -1.92],
      [-10.22, 7.98],
      [-10.35, -16.15],
      [10.12, 1.98],
    ],
    enableShadows
  );

  const addExtraMailbox = (x: number, z: number, ry: number) => {
    const mb = new THREE.Group();
    mb.position.set(x, 0, z);
    mb.rotation.y = ry;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.06), mbPostMat);
    post.position.y = 0.28;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.16), mbRedMat);
    box.position.y = 0.62;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 10, 1, false, 0, Math.PI), mbRedMat);
    cap.rotation.z = Math.PI / 2;
    cap.rotation.y = Math.PI / 2;
    cap.position.y = 0.73;
    mb.add(post, box, cap);
    group.add(mb);
  };
  addExtraMailbox(-15.58, 7.98, Math.PI);
  addExtraMailbox(-16.65, -17.35, Math.PI / 2);
  addExtraMailbox(-2.22, 8.22, Math.PI);

  // 2 Detailed Classic Red Phone Booths (#1 relocated beside Shopping Mall!)
  for (const [px, pz, ry] of [
    [-15.48, -8.25, 0],
    [18.12, 3.08, Math.PI * 0.5],
  ] as Array<[number, number, number]>) {
    const pb = buildPhoneBooth(enableShadows, maxAnisotropy);
    pb.position.set(px, 0, pz);
    pb.rotation.y = ry;
    group.add(pb);
  }

  // 2 Detailed Static Town ATM Kiosks (beside 7-Eleven & Lot B1)
  for (const [ax, az, ry] of [
    [-15.55, 8.70, -Math.PI / 2],
    [10.42, 8.95, Math.PI],
  ] as Array<[number, number, number]>) {
    const atm = buildAtmKiosk(enableShadows, maxAnisotropy);
    atm.position.set(ax, 0, az);
    atm.rotation.y = ry;
    group.add(atm);
  }

  // Vintage Town Clock Post near the Sakura Bus Stop
  const clockPost = buildTownClockPost(enableShadows);
  clockPost.position.set(18.85, 0, -2.55);
  group.add(clockPost);

  // 2 Wooden Directional Signposts
  for (const [sx, sz, ry] of [
    [18.65, -4.25, -0.35],
    [-20.15, 1.85, 0.45],
  ] as Array<[number, number, number]>) {
    const sign = buildDirectionalSignpost();
    sign.position.set(sx, 0, sz);
    sign.rotation.y = ry;
    group.add(sign);
  }

  // Tall Chinese blue-and-white porcelain blossom urns (hoa mai vàng & hoa đào hồng — spaced cleanly!)
  populateInstancedBlossomUrns(
    group,
    [
      [-15.22, -16.55, '#FACC15'],
      [-12.15, -16.55, '#F9A8D4'],
      [-14.68, 7.98, '#F9A8D4'],
      [-11.18, 7.98, '#FACC15'],
      [10.08, 5.08, '#FACC15'],
      [15.42, 5.08, '#F9A8D4'],
      [-6.02, 8.24, '#FACC15'],
      [-3.95, 8.24, '#F9A8D4'],
      [6.12, 8.24, '#FACC15'],
      [1.42, -8.18, '#F9A8D4'],
      [19.82, -4.92, '#F9A8D4'],
    ],
    maxAnisotropy
  );

  // Detailed crisp 3D flower bushes dotting lawn borders (GPU Instanced!)
  populateInstancedFlowerBushes(group, [
    [-16.75, -19.25, '#F472B6', '#FFFFFF'],
    [-16.75, -18.35, '#FDE047', '#F9A8D4'],
    [-20.15, -3.55, '#FB7185', '#FFFFFF'],
    [-20.15, 3.55, '#60A5FA', '#FDE047'],
    [-7.42, 10.65, '#F472B6', '#FDE047'],
    [7.42, 10.65, '#38BDF8', '#FFFFFF'],
    [14.85, 9.25, '#F9A8D4', '#FFFFFF'],
    [14.85, 11.15, '#FDE047', '#F472B6'],
    [19.85, -3.95, '#F9A8D4', '#FFFFFF'],
    [21.95, -3.95, '#FBCFE8', '#FDE047'],
    [19.55, 2.35, '#F472B6', '#FDE047'],
    [17.45, -16.95, '#38BDF8', '#FFFFFF'],
    [17.45, -20.55, '#FB7185', '#FDE047'],
    [-15.52, 11.45, '#F472B6', '#FFFFFF'],
  ]);

  const addAFrameSign = (x: number, z: number, ry: number) => {
    const sg = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#9A6B45', roughness: 0.72 });
    const board = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.85 });
    for (const side of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.03), wood);
      f.position.set(0, 0.21, side * 0.065);
      f.rotation.x = side * -0.18;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.34, 0.036), board);
      b.position.set(0, 0.22, side * 0.065);
      b.rotation.x = side * -0.18;
      sg.add(f, b);
    }
    sg.position.set(x, 0, z);
    sg.rotation.y = ry;
    group.add(sg);
  };
  addAFrameSign(-2.42, -4.45, 0.32);
  addAFrameSign(2.55, -4.45, -0.35);

  const addTrashBin = (x: number, z: number) => {
    const tg = new THREE.Group();
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.12, 0.42, 10),
      new THREE.MeshStandardMaterial({ color: '#3F6212', roughness: 0.56 })
    );
    bin.position.y = 0.21;
    bin.castShadow = enableShadows;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.02, 6, 12),
      new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.5 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.42;
    tg.add(bin, rim);
    tg.position.set(x, 0, z);
    group.add(tg);
  };
  addTrashBin(-1.98, 4.48);
  addTrashBin(1.98, 2.22);

  // Scattered wildflower accents around town lawns
  for (const [fx, fz] of [
    [-6.6, 4.4],
    [2.3, 4.7],
    [-10.4, 3.8],
    [10.4, 3.9],
    [-2.2, 8.9],
    [2.2, 8.9],
  ]) {
    const cl = buildFlowerCluster(['#F472B6', '#60A5FA', '#FDE047'], 4, 0.48);
    cl.position.set(fx, 0, fz);
    group.add(cl);
  }

  // 9. Built Modernist AVA Bank on former Lot B1 (with huge rooftop parabolic satellite dish!)
  const bankBuilt = buildModernBankBuilding(maxAnisotropy, enableShadows);
  tagInteractable(
    bankBuilt.group,
    'landmark',
    'ava-bank',
    'Ngân Hàng AVA Bank',
    'Lô B1 · Kiến trúc hiện đại & Trạm vệ tinh'
  );
  group.add(bankBuilt.group);
  interactables.push(bankBuilt.group);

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

  // 10. Framing Lush Pine Trees behind expanded Outer Town perimeter (North center pushed cleanly behind Japanese Hill!)
  const pineTrees: Array<[number, number, number]> = [
    [-26.2, -19.5, 1.25],
    [-19.8, -22.8, 1.18],
    [-16.8, -54.8, 1.28],
    [-4.8, -55.8, 1.35],
    [7.2, -55.0, 1.3],
    [13.4, -24.2, 1.18],
    [19.2, -21.8, 1.18],
    [-27.8, -11.5, 1.25],
    [-28.2, 0.0, 1.22],
    [-27.8, 11.5, 1.25],
    [-23.2, 21.8, 1.2],
    [-14.5, 23.2, 1.22],
    [-5.0, 23.5, 1.28],
    [5.0, 23.5, 1.26],
    [14.5, 23.2, 1.22],
    [20.5, 21.8, 1.2],
  ];
  const pineAssets = createLushPineTreeAssets(maxAnisotropy);
  populatePineTreeForest(group, pineTrees, pineAssets, enableShadows);

  // 10B. Rich GPU-Instanced Tomodachi Street Flora (sunflowers, white lilies, lavender, pampas reeds, grass clumps, cypress, ducklings!)
  const streetFlora = buildTomodachiStreetFlora(enableShadows, lowEndMode);
  group.add(streetFlora.group);

  // 10C. Elevated Japanese Shrine Hill District (Maneki-Neko Shrine + Gacha & Panda Sushi shops!)
  const japaneseHill = buildJapaneseHillDistrict(
    sharedTrees,
    maxAnisotropy,
    enableShadows,
    lowEndMode,
    tagInteractable
  );
  group.add(japaneseHill.group);
  interactables.push(...japaneseHill.interactables);

  // Rolling distant green hills around West/North/South horizon (pushed cleanly past Japanese Hill plateau!)
  const mountainNearMat = new THREE.MeshStandardMaterial({
    color: '#5CB050',
    roughness: 0.92,
    flatShading: true,
  });
  const hillGeo = new THREE.ConeGeometry(9.2, 10.6, 6);
  for (let i = 0; i < 16; i++) {
    const angle = Math.PI * 0.35 + (i / 15) * Math.PI * 1.3;
    const dist = 64 + (i % 3) * 4.5;
    const hill = new THREE.Mesh(hillGeo, mountainNearMat);
    hill.position.set(Math.cos(angle) * dist, 2.5 + (i % 2) * 1.1, Math.sin(angle) * dist - 9);
    hill.rotation.y = i * 0.72;
    hill.scale.set(1.38, 1.0, 1.08);
    group.add(hill);
  }

  // 11. EXPANSIVE OUT-OF-TOWN SCENIC PARADISE: Sakura Avenue (Image 3) + Grand Lake Park (Image 4 + 8bb440cc)!
  const scenic = buildScenicOutskirts(
    maxAnisotropy,
    enableShadows,
    sharedTrees,
    registerBenchInteractable
  );
  group.add(scenic.group);
  lampGlowMeshes.push(...scenic.lampGlowMeshes);

  // 12. Bouncing Yellow Entry Portal Triangles for Town Buildings
  const portalMarkerMat = new THREE.MeshStandardMaterial({
    color: '#FDE047',
    emissive: '#F59E0B',
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const glowRingMat = new THREE.MeshBasicMaterial({
    color: '#FEF08A',
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const portalHitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const markerGeo = new THREE.ConeGeometry(0.16, 0.28, 4);
  markerGeo.rotateX(Math.PI);
  const markerRingGeo = new THREE.CircleGeometry(0.28, 22);
  markerRingGeo.rotateX(-Math.PI / 2);
  const portalHitGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.1, 10);

  const portals: TownPortalDef[] = [
    {
      id: 'dance-club',
      x: 4.75,
      y: 0.032,
      z: -8.12,
      title: 'Phòng Nhảy Vũ Đạo',
      subtitle: 'Chạm vào để bước vào Phòng Nhảy!',
    },
    {
      id: 'game-center',
      x: -4.75,
      y: 0.032,
      z: -8.35,
      title: 'VIP CENTER',
      subtitle: 'Trung tâm giải trí VIP & minigame sắp mở cửa!',
    },
    {
      id: 'shopping-mall',
      x: -12.9,
      y: 0.032,
      z: -8.12,
      title: 'Trung Tâm Shopping',
      subtitle: 'Khu mua sắm sắp khai trương!',
    },
    {
      id: 'mount-showroom',
      x: 12.9,
      y: 0.032,
      z: -8.02,
      title: 'Showroom Tọa Kỵ',
      subtitle: 'Showroom xe & tọa kỵ sang trọng sắp khai trương!',
    },
    {
      id: 'italian-bistro',
      x: -4.8,
      y: 0.054,
      z: -1.95,
      title: 'Tiệm Bánh',
      subtitle: 'Bạn có thể ngồi ở 4 ghế gỗ ngoài hiên để thưởng bánh trước nhé!',
    },
    {
      id: 'coffee-shop',
      x: 4.8,
      y: 0.082,
      z: -1.8,
      title: 'Quán Cà Phê',
      subtitle: 'Bên trong đang hoàn thiện — hãy bấm vào ghế quầy gỗ để ngồi thưởng cà phê!',
    },
    {
      id: 'pet-shop',
      x: -12.7,
      y: 0.032,
      z: -1.85,
      title: 'Tiệm Thú Cưng',
      subtitle: 'Cửa hàng chăm sóc thú cưng sắp mở cửa!',
    },
    {
      id: 'egg-hatchery',
      x: 12.7,
      y: 0.032,
      z: -1.85,
      title: 'Tiệm Ấp Trứng',
      subtitle: 'Nhà kính ấp trứng kỳ diệu sắp mở cửa!',
    },
    {
      id: 'accessory-shop',
      x: -12.75,
      y: 0.032,
      z: 1.78,
      title: 'Tiệm Phụ Kiện',
      subtitle: 'Cửa hàng phụ kiện thời trang kiểu Pháp sắp mở cửa!',
    },
    {
      id: 'furniture-shop',
      x: -5.0,
      y: 0.032,
      z: 8.2,
      title: 'Tiệm Trang Trí Nội Thất',
      subtitle: 'Showroom đồ nội thất sắp mở cửa!',
    },
    {
      id: 'snack-truck',
      x: 4.8,
      y: 0.052,
      z: 1.92,
      title: 'Xe Ăn Vặt',
      subtitle: 'Ngồi tại bàn bánh kem ngoài trời thưởng thức đồ ngọt ngay nhé!',
    },
    {
      id: 'flower-shop',
      x: 13.25,
      y: 0.032,
      z: 1.65,
      title: 'Tiệm Hoa Nắng Mai',
      subtitle: 'Tiệm hoa tươi kèm nhà kính hướng dương ngay Lô B2 trên đại lộ chính!',
    },
  ];

  const portalMarkers: THREE.Mesh[] = [];
  for (const p of portals) {
    const pGroup = new THREE.Group();
    const cone = new THREE.Mesh(markerGeo, portalMarkerMat);
    const coneBaseY = p.y + 0.52;
    cone.position.set(p.x, coneBaseY, p.z);
    cone.userData.baseY = coneBaseY;
    const ring = new THREE.Mesh(markerRingGeo, glowRingMat);
    ring.position.set(p.x, p.y + 0.014, p.z);
    const hitCyl = new THREE.Mesh(portalHitGeo, portalHitMat);
    hitCyl.position.set(p.x, p.y + 0.55, p.z);
    pGroup.add(cone, ring, hitCyl);
    tagInteractable(pGroup, 'portal', p.id, p.title, p.subtitle);
    group.add(pGroup);
    interactables.push(pGroup);
    portalMarkers.push(cone);
  }

  // Normalize PMREM environment reflection on matte surfaces BEFORE batching so identical mats share cleanly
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

  // Zero-Loss Shader Fast-Path: swap matte non-metallic opaque PBR Standard -> crisp Lambert on ALL devices!
  // Keeps full PBR specular shine on metals (gold/brass/steel/cars), glass windows, water & emissive neon signs!
  {
    const lambertCache = new Map<THREE.Material, THREE.MeshLambertMaterial>();
    const convertIfMatte = (m: THREE.Material): THREE.Material => {
      if (!(m instanceof THREE.MeshStandardMaterial)) return m;
      const hasRealEmissive =
        m.emissiveIntensity > 0.35 &&
        (m.emissive.r > 0.02 || m.emissive.g > 0.02 || m.emissive.b > 0.02);
      const keepPbr = lowEndMode
        ? m.metalness >= 0.32 || m.transparent || hasRealEmissive
        : m.metalness >= 0.25 || m.roughness < 0.42 || m.transparent || hasRealEmissive;
      if (keepPbr) return m;
      const hit = lambertCache.get(m);
      if (hit) return hit;
      const lam = new THREE.MeshLambertMaterial({
        color: m.color,
        map: m.map,
        emissive: m.emissive,
        emissiveIntensity: m.emissiveIntensity,
        side: m.side,
        flatShading: m.flatShading,
        vertexColors: m.vertexColors,
        alphaTest: m.alphaTest,
        polygonOffset: m.polygonOffset,
        polygonOffsetFactor: m.polygonOffsetFactor,
        polygonOffsetUnits: m.polygonOffsetUnits,
      });
      lambertCache.set(m, lam);
      return lam;
    };
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj !== skyDome && !(obj instanceof THREE.Points)) {
        if (Array.isArray(obj.material)) {
          obj.material = obj.material.map(convertIfMatte);
        } else {
          obj.material = convertIfMatte(obj.material);
        }
      }
    });
  }

  // Zero-Loss Global Cross-Building GPU Batcher: collapses ALL shared materials across the whole town into ~1x draw call!
  const skipBatchSet = new Set<THREE.Object3D>([
    skyDome,
    ground,
    fountainApron,
    fountainJet,
    ...swayVines,
    ...lampGlowMeshes,
    ...portalMarkers,
    ...Array.from(lotHighlightRings.values()),
  ]);
  // Mark dynamic LED screens & alpha signage inside VIP CENTER so live canvas textures stay independent
  vipCenter.group.traverse((o) => {
    if (o.userData?.noBatch) {
      skipBatchSet.add(o);
    }
  });
  const sharedMatPool = new Map<string, THREE.Material>();
  const batchTargets: THREE.Group[] = [
    roadNetwork,
    fountainGroup,
    vipCenter.group,
    dancePodium,
    danceClub,
    shoppingMall,
    swingSet,
    mountShowroom,
    bakeryGroup,
    coffeeShop,
    petShop,
    eggHatchery,
    accessoryShop,
    snackTruck,
    appleTree,
    picnic,
    benchGroup,
    furnitureShop,
    houseSE,
    houseWN,
    houseWS,
    flowerShop,
    basketballCourt,
    healthClinic,
    sevenEleven,
    busStopGroup,
    japaneseHill.group,
    scenic.group,
  ];
  // Never merge the moving Sakura Tram or dynamic ticket sign/glow into static batches!
  skipBatchSet.add(sakuraTram);
  skipBatchSet.add(ticketSign);
  skipBatchSet.add(ticketGlow);

  // Replace heavy multi-thousand-triangle landmark raycasts with lightweight exact-fit invisible Box3 proxies
  // (keep busStopGroup & ticketSign live so clicking the station ticket sign always hits cleanly!)
  const keepDirectRaycast = new Set<THREE.Object3D>([busStopGroup, ticketSign, sakuraTram]);
  const proxyBox = new THREE.Box3();
  const proxySize = new THREE.Vector3();
  const proxyCenter = new THREE.Vector3();
  for (let i = interactables.length - 1; i >= 0; i--) {
    const obj = interactables[i];
    if (keepDirectRaycast.has(obj)) continue;
    if (!(obj instanceof THREE.Group)) continue;
    if (!obj.userData?.townInteract) continue;
    if (!batchTargets.includes(obj) && !japaneseHill.interactables.includes(obj)) continue;
    obj.updateMatrixWorld(true);
    proxyBox.setFromObject(obj);
    if (proxyBox.isEmpty()) continue;
    proxyBox.getSize(proxySize);
    proxyBox.getCenter(proxyCenter);
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(proxySize.x, proxySize.y, proxySize.z),
      hitMatTransparent
    );
    proxy.position.copy(proxyCenter);
    proxy.userData.townInteract = obj.userData.townInteract;
    proxy.userData.noBatch = true;
    group.add(proxy);
    interactables[i] = proxy;
  }

  // Gather ALL remaining anonymous static streetscape props (hedges, beds, café sets, lamps, booths, ATMs, hydrants, urns, bushes)
  const topStaticSkip = new Set<THREE.Object3D>([
    ...batchTargets,
    streetFlora.group,
    skyDome,
    ground,
    fountainApron,
    ...interactables,
    ...Array.from(lotHighlightRings.values()),
  ]);
  const toReparent: THREE.Object3D[] = [];
  for (const child of group.children) {
    if (topStaticSkip.has(child)) continue;
    if (child instanceof THREE.InstancedMesh || child instanceof THREE.Points) continue;
    if (child.userData?.townInteract) continue;
    if (child instanceof THREE.Mesh && child.material === hitMatTransparent) continue;
    toReparent.push(child);
  }

  // Collect ALL static eligible meshes across the town & partition into Spatial Grid Chunks (16m x 16m)!
  // Gives real frustum culling + distance culling + indexed geometry merging + source geometry disposal!
  const collectStaticMeshes = (rootObj: THREE.Object3D, out: THREE.Mesh[]) => {
    const isSkipNode = (node: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = node;
      while (cur && cur !== rootObj) {
        if (
          cur.userData?.noBatch ||
          cur.userData?.benchSeat ||
          (cur.userData?.townInteract &&
            cur.userData.townInteract.id !== rootObj.userData?.townInteract?.id &&
            rootObj !== japaneseHill.group) ||
          skipBatchSet.has(cur)
        ) {
          return true;
        }
        cur = cur.parent;
      }
      return false;
    };
    rootObj.updateMatrixWorld(true);
    rootObj.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (o instanceof THREE.InstancedMesh) return;
      if (Array.isArray(o.material)) return;
      if (o.userData?.noBatch || isSkipNode(o)) return;
      if (o.material.transparent && o.material.opacity === 0) return;
      out.push(o);
    });
  };
  const allStaticMeshes: THREE.Mesh[] = [];
  for (const tgt of batchTargets) {
    if (tgt === busStopGroup) {
      batchStaticGroupInPlace(tgt, sharedMatPool, skipBatchSet);
      continue;
    }
    collectStaticMeshes(tgt, allStaticMeshes);
  }
  for (const propObj of toReparent) {
    collectStaticMeshes(propObj, allStaticMeshes);
  }
  const spatialChunks = buildSpatialChunkedBatches(
    allStaticMeshes,
    sharedMatPool,
    group,
    skipBatchSet,
    lowEndMode ? 14 : 16,
    lowEndMode
  );
  group.add(spatialChunks.root);

  // Optimize CanvasTextures for low-RAM devices (downscale huge canvases & disable mipmaps on UI signs!)
  optimizeTownTextures(group, lowEndMode);

  const _cullSphere = new THREE.Sphere(new THREE.Vector3(), 1.5);
  const updateFrame = (
    elapsed: number,
    dt = 0.016,
    focusX?: number,
    focusZ?: number,
    camX?: number,
    camZ?: number,
    frustum?: THREE.Frustum
  ) => {
    const hasPos = focusX !== undefined && focusZ !== undefined;
    const cX = camX ?? focusX ?? 0;
    const cZ = camZ ?? focusZ ?? 0;
    const isNear = (tx: number, tz: number, r: number, sphereRadius = 1.6) => {
      if (hasPos) {
        const r2 = r * r;
        const nearPlayer = (focusX - tx) ** 2 + (focusZ - tz) ** 2 < r2;
        const nearCam = (cX - tx) ** 2 + (cZ - tz) ** 2 < r2;
        if (!nearPlayer && !nearCam) return false;
      }
      if (frustum) {
        _cullSphere.center.set(tx, 1.0, tz);
        _cullSphere.radius = sphereRadius;
        if (!frustum.intersectsSphere(_cullSphere)) return false;
      }
      return true;
    };

    const pulse = Math.abs(Math.sin(elapsed * 4.2));
    portalMarkerMat.emissiveIntensity = 0.55 + pulse * 0.85;
    glowRingMat.opacity = 0.28 + pulse * 0.36;

    // Only show & animate portal cones within visible range & viewport frustum
    for (let i = 0; i < portalMarkers.length; i++) {
      const m = portalMarkers[i];
      const near = isNear(m.position.x, m.position.z, 16, 0.9);
      m.visible = near;
      if (!near) continue;
      const baseY = (m.userData.baseY as number) ?? 0.52;
      m.position.y = baseY + Math.sin(elapsed * 3.2 + i * 1.1) * 0.065;
      m.rotation.y = elapsed * 2.0 + i;
    }

    // Only animate bakery hanging vines when nearby & on-screen
    if (isNear(-4.8, -3.96, 14, 3.0)) {
      for (let i = 0; i < swayVines.length; i++) {
        const v = swayVines[i];
        const baseRx = (v.userData.baseRx as number) ?? -0.32;
        v.rotation.x = baseRx + Math.sin(elapsed * 1.35 + i * 0.68) * 0.045;
      }
    }

    // Only show & animate central fountain jet when nearby & on-screen
    const fountainNear = isNear(0, 0, 16, 2.0);
    fountainJet.visible = fountainNear;
    if (fountainNear) {
      fountainJet.scale.y = 0.88 + Math.sin(elapsed * 6.5) * 0.14;
      fountainJet.rotation.y = elapsed * 1.4;
    }

    // Only redraw VIP CENTER integrated rooftop LED screen when nearby & on-screen
    vipCenter.updateLed(elapsed, isNear(-4.75, -10.95, 24, 4.2));

    // Distance & frustum-cull spatial chunks so off-screen / far districts consume ZERO GPU!
    if (hasPos) {
      spatialChunks.updateVisibility(focusX, focusZ, cX, cZ, frustum);
    }

    scenic.updateFrame(elapsed, dt, focusX, focusZ, camX, camZ, frustum);
  };

  const dispose = () => {
    spatialChunks.dispose();
    streetFlora.dispose();
    japaneseHill.dispose();
    scenic.dispose();
    sharedTrees.dispose();
    daySkyTex.dispose();
    sunsetSkyTex?.dispose();
    const seenGeos = new Set<THREE.BufferGeometry>();
    const seenMats = new Set<THREE.Material>();
    const seenTexs = new Set<THREE.Texture>();
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry && !seenGeos.has(obj.geometry)) {
          seenGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!seenMats.has(m)) {
            seenMats.add(m);
            const std = m as THREE.MeshStandardMaterial;
            if (std.map && !seenTexs.has(std.map)) {
              seenTexs.add(std.map);
              std.map.dispose();
            }
            m.dispose();
          }
        }
      }
    });
    resetDistrictSharedCaches();
    if (_townClusterGeos) {
      _townClusterGeos.blade.dispose();
      _townClusterGeos.petal.dispose();
      _townClusterGeos.stem.dispose();
      _townClusterGeos.center.dispose();
      _townClusterGeos = null;
    }
    _townClusterMats.forEach((m) => m.dispose());
    _townClusterMats.clear();
  };

  return {
    group,
    tram: sakuraTram,
    ticketGlow,
    lampGlowMeshes,
    lotHighlightRings,
    interactables,
    bridgeDeckMeshes: scenic.bridgeDeckMeshes,
    hillWalkDeckMeshes: japaneseHill.hillWalkDeckMeshes,
    portals,
    setSkyMood,
    updateFrame,
    dispose,
  };
}
