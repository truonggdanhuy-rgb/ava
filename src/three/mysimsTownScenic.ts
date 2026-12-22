import * as THREE from 'three';
import {
  BRIDGE_HALF_WIDTH,
  BRIDGE_Z,
  EAST_BRIDGE_X0,
  EAST_BRIDGE_X1,
  ISLAND_RADIUS,
  LAKE_CENTER_X,
  LAKE_CENTER_Z,
  LAKE_RX,
  LAKE_RZ,
  LAKE_WATER_Y,
  WEST_BRIDGE_X0,
  WEST_BRIDGE_X1,
} from '../types/mysimsTown';

const VN_FONT = '"Segoe UI", "Roboto", "DejaVu Sans", Arial, sans-serif';

let _scenicLowEnd = false;
export function setScenicLowEnd(enabled: boolean): void {
  _scenicLowEnd = enabled;
}

function makeTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const s = _scenicLowEnd ? 0.5 : 1;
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
  tex.anisotropy = _scenicLowEnd ? 1 : Math.min(4, maxAnisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

// Smooth winding centerline for the Sakura corridor (x: 16.2 .. 36.8)
export function sakuraPathCenterZ(x: number): number {
  const t = Math.max(0, Math.min(1, (x - 16.2) / 20.6));
  return Math.sin(t * Math.PI * 1.35) * 1.25;
}

// Seeded pseudo-random helper so every refresh looks identical & curated
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Crisp heart-shaped 2D shape for glowing bollard lamps
function createHeartShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.34 * scale);
  s.bezierCurveTo(0.46 * scale, -0.04 * scale, 0.5 * scale, 0.36 * scale, 0.23 * scale, 0.43 * scale);
  s.bezierCurveTo(0.08 * scale, 0.46 * scale, 0, 0.31 * scale, 0, 0.22 * scale);
  s.bezierCurveTo(0, 0.31 * scale, -0.08 * scale, 0.46 * scale, -0.23 * scale, 0.43 * scale);
  s.bezierCurveTo(-0.5 * scale, 0.36 * scale, -0.46 * scale, -0.04 * scale, 0, -0.34 * scale);
  return s;
}

// Smooth 3D heart-outline tube loop for vintage Sakura streetlamps (no goofy floating torus ears!)
function createHeartFrameCurve(scale = 0.32): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const samples = 28;
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3) * (scale / 16);
    const y =
      (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) *
      (scale / 16);
    pts.push(new THREE.Vector3(x, y, 0));
  }
  return new THREE.CatmullRomCurve3(pts, true);
}

// Painterly multi-petal Cherry Blossom cluster texture (NO dark edges, airy individual petals!)
function makePainterlySakuraTex(maxAnisotropy: number, seed: number): THREE.CanvasTexture {
  const rand = mulberry32(seed);
  return makeTex(
    512,
    512,
    (ctx) => {
      ctx.clearRect(0, 0, 512, 512);
      const colors = ['#FCE7F3', '#FBCFE8', '#F9A8D4', '#F472B6', '#FFF5FA', '#FFD9EA'];

      // Delicate twig ribs inside cluster
      ctx.strokeStyle = 'rgba(138, 92, 98, 0.55)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let b = 0; b < 5; b++) {
        const ang = (b / 5) * Math.PI * 2 + rand() * 0.4;
        ctx.beginPath();
        ctx.moveTo(256, 286);
        ctx.quadraticCurveTo(
          256 + Math.cos(ang) * 75,
          266 + Math.sin(ang) * 60,
          256 + Math.cos(ang) * 165,
          256 + Math.sin(ang) * 135
        );
        ctx.stroke();
      }

      // Draw ~95 delicate 5-petal sakura blossoms arranged organically in an airy spray
      for (let i = 0; i < 95; i++) {
        const u = Math.pow(rand(), 0.62);
        const a = rand() * Math.PI * 2;
        const cx = 256 + Math.cos(a) * u * 198;
        const cy = 256 + Math.sin(a) * u * 176;
        const sz = 16 + rand() * 19;
        const baseCol = colors[Math.floor(rand() * colors.length)];
        const rot = rand() * Math.PI * 2;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = baseCol;
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(
            Math.cos(pa) * sz * 0.56,
            Math.sin(pa) * sz * 0.56,
            sz * 0.52,
            sz * 0.34,
            pa,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        // Soft sunlit pink/cream blossom center
        ctx.fillStyle = rand() > 0.4 ? '#FFF9FC' : '#FDE2E8';
        ctx.beginPath();
        ctx.arc(0, 0, sz * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
    maxAnisotropy
  );
}

// Painterly lush deciduous green leaf-spray texture (Image 4 & Image 8bb440cc exact sunlit canopy!)
function makePainterlyLeafTex(
  maxAnisotropy: number,
  palette: string[],
  seed: number
): THREE.CanvasTexture {
  const rand = mulberry32(seed);
  return makeTex(
    512,
    512,
    (ctx) => {
      ctx.clearRect(0, 0, 512, 512);
      // Soft tiny leaf sprays forming an organic scalloped silhouette with airy sky gaps
      for (let i = 0; i < 190; i++) {
        const u = Math.pow(rand(), 0.6);
        const a = rand() * Math.PI * 2;
        const cx = 256 + Math.cos(a) * u * 204;
        const cy = 256 + Math.sin(a) * u * 184;
        const len = 18 + rand() * 20;
        const wid = 9 + rand() * 10;
        const rot = rand() * Math.PI * 2;
        // Brighter lime/sunlit green near top/upper crown, deeper emerald toward bottom
        const tLight = Math.max(0, Math.min(1, 1 - cy / 480 + (rand() - 0.5) * 0.35));
        const cIdx = Math.min(
          palette.length - 1,
          Math.max(0, Math.floor(tLight * palette.length))
        );
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = palette[cIdx];
        ctx.beginPath();
        ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
    maxAnisotropy
  );
}

// Shared helper: smooth curved tapered branch via TubeGeometry along CatmullRomCurve3
function addCurvedBranch(
  parent: THREE.Group,
  pts: THREE.Vector3[],
  rBottom: number,
  rTop: number,
  mat: THREE.Material,
  radialSegs = 7
) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 8;
  const geo = new THREE.TubeGeometry(curve, segs, 1, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, center);
    const radius = rBottom * (1 - t) + rTop * t;
    for (let j = 0; j <= radialSegs; j++) {
      const idx = i * (radialSegs + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(radius).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

// Create a slightly curved organic foliage card (prevents razor-flat plane look!)
function createCurvedFoliageCardGeo(w: number, h: number, dome = 0.24): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(w, h, 3, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (w * 0.5);
    const ny = y / (h * 0.5);
    const z = (1 - Math.min(1, nx * nx * 0.65 + ny * ny * 0.65)) * dome;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export interface SharedTreeAssets {
  barkMat: THREE.Material;
  leafMatBright: THREE.Material;
  leafMatMid: THREE.Material;
  leafMatDeep: THREE.Material;
  leafCardGeo: THREE.BufferGeometry;
  sakuraMatLight: THREE.Material;
  sakuraMatPink: THREE.Material;
  sakuraCardGeo: THREE.BufferGeometry;
  dispose: () => void;
}

export function createOrganicTreeAssets(maxAnisotropy: number): SharedTreeAssets {
  const barkTex = makeTex(
    128,
    256,
    (ctx) => {
      ctx.fillStyle = '#6D4830';
      ctx.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#573622' : '#80573B';
        ctx.fillRect((i * 19) % 128, 0, 5 + (i % 4) * 2, 256);
      }
    },
    maxAnisotropy,
    1,
    2
  );
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.92 });

  const leafTexA = makePainterlyLeafTex(
    maxAnisotropy,
    ['#1B7A2F', '#2E9D38', '#4AC145', '#7BE04F', '#A8EF66'],
    101
  );
  const leafTexB = makePainterlyLeafTex(
    maxAnisotropy,
    ['#156B2B', '#278E35', '#44B440', '#6AD44A', '#97E55C'],
    213
  );
  const leafTexC = makePainterlyLeafTex(
    maxAnisotropy,
    ['#268F34', '#3CB83F', '#67D44B', '#98E85E', '#BEF57E'],
    337
  );
  // Zero dark border halo via high alphaTest + crisp sRGB colors + double side!
  const leafMatDeep = new THREE.MeshStandardMaterial({
    map: leafTexB,
    alphaTest: 0.44,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const leafMatMid = new THREE.MeshStandardMaterial({
    map: leafTexA,
    alphaTest: 0.44,
    roughness: 0.76,
    side: THREE.DoubleSide,
  });
  const leafMatBright = new THREE.MeshStandardMaterial({
    map: leafTexC,
    alphaTest: 0.44,
    roughness: 0.74,
    side: THREE.DoubleSide,
  });

  const sakTexA = makePainterlySakuraTex(maxAnisotropy, 511);
  const sakTexB = makePainterlySakuraTex(maxAnisotropy, 733);
  const sakuraMatLight = new THREE.MeshStandardMaterial({
    map: sakTexA,
    alphaTest: 0.42,
    roughness: 0.8,
    side: THREE.DoubleSide,
    emissive: '#FCE7F3',
    emissiveIntensity: 0.08,
  });
  const sakuraMatPink = new THREE.MeshStandardMaterial({
    map: sakTexB,
    alphaTest: 0.42,
    roughness: 0.8,
    side: THREE.DoubleSide,
    emissive: '#F9A8D4',
    emissiveIntensity: 0.06,
  });

  const leafCardGeo = createCurvedFoliageCardGeo(2.25, 1.95, 0.32);
  const sakuraCardGeo = createCurvedFoliageCardGeo(2.15, 1.85, 0.30);

  return {
    barkMat,
    leafMatBright,
    leafMatMid,
    leafMatDeep,
    leafCardGeo,
    sakuraMatLight,
    sakuraMatPink,
    sakuraCardGeo,
    dispose: () => {
      barkTex.dispose();
      leafTexA.dispose();
      leafTexB.dispose();
      leafTexC.dispose();
      sakTexA.dispose();
      sakTexB.dispose();
      barkMat.dispose();
      leafMatBright.dispose();
      leafMatMid.dispose();
      leafMatDeep.dispose();
      sakuraMatLight.dispose();
      sakuraMatPink.dispose();
      leafCardGeo.dispose();
      sakuraCardGeo.dispose();
    },
  };
}

// ZERO-EGG Sculpted Cherry Blossom Tree (Image 3 exact airy layered pink canopy!)
export function buildOrganicSakuraTree(
  assets: SharedTreeAssets,
  scale = 1,
  seed = 1,
  enableShadows = true
): THREE.Group {
  const rand = mulberry32(seed * 97 + 13);
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  // Curved flared trunk leaning gently
  const leanX = (rand() - 0.5) * 0.28;
  const leanZ = (rand() - 0.5) * 0.28;
  const trunk = addCurvedBranch(
    g,
    [
      new THREE.Vector3(0, -0.05, 0),
      new THREE.Vector3(leanX * 0.4, 1.15, leanZ * 0.4),
      new THREE.Vector3(leanX, 2.35, leanZ),
    ],
    0.29,
    0.15,
    assets.barkMat,
    8
  );
  trunk.castShadow = enableShadows;

  // 4 sweeping main forked limbs fanning upward
  const branchTips: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rand() * 0.5;
    const reach = 1.08 + rand() * 0.45;
    const mid = new THREE.Vector3(
      leanX + Math.cos(a) * reach * 0.45,
      2.7 + rand() * 0.2,
      leanZ + Math.sin(a) * reach * 0.45
    );
    const tip = new THREE.Vector3(
      leanX + Math.cos(a) * reach,
      3.35 + rand() * 0.45,
      leanZ + Math.sin(a) * reach
    );
    addCurvedBranch(
      g,
      [new THREE.Vector3(leanX, 2.1, leanZ), mid, tip],
      0.13,
      0.045,
      assets.barkMat,
      6
    );
    branchTips.push(tip);
  }
  branchTips.push(new THREE.Vector3(leanX, 4.05, leanZ));

  // Layered multi-angle curved blossom cards around every branch tip (ZERO spheres/eggs!)
  branchTips.forEach((tip, ti) => {
    const layers = ti === 4 ? 5 : 4;
    for (let k = 0; k < layers; k++) {
      const mat = (ti + k) % 2 === 0 ? assets.sakuraMatLight : assets.sakuraMatPink;
      const card = new THREE.Mesh(assets.sakuraCardGeo, mat);
      const oy = (k - 1) * 0.22 + (rand() - 0.5) * 0.18;
      const ox = (rand() - 0.5) * 0.65;
      const oz = (rand() - 0.5) * 0.65;
      card.position.set(tip.x + ox, tip.y + oy, tip.z + oz);
      card.rotation.set(
        -0.55 + rand() * 1.1,
        (k / layers) * Math.PI + rand() * 0.6,
        (rand() - 0.5) * 0.45
      );
      const cs = (ti === 4 ? 1.18 : 0.96) * (0.88 + rand() * 0.34);
      card.scale.set(cs, cs * (0.85 + rand() * 0.2), cs);
      g.add(card);
    }
  });

  // One horizontal canopy crown layer so top-down orbiting is equally lush & full!
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const cap = new THREE.Mesh(
      assets.sakuraCardGeo,
      i % 2 === 0 ? assets.sakuraMatLight : assets.sakuraMatPink
    );
    cap.position.set(
      leanX + Math.cos(a) * 0.85,
      3.85 + (i % 2) * 0.28,
      leanZ + Math.sin(a) * 0.85
    );
    cap.rotation.set(-Math.PI / 2 + (rand() - 0.5) * 0.42, a, (rand() - 0.5) * 0.25);
    cap.scale.setScalar(1.08 + rand() * 0.2);
    g.add(cap);
  }

  return g;
}

// ZERO-EGG Giant Lush Sunlit Green Deciduous Tree (Image 4 & Image 8bb440cc exact oak!)
export function buildOrganicParkTree(
  assets: SharedTreeAssets,
  scale = 1,
  seed = 1,
  enableShadows = true
): THREE.Group {
  const rand = mulberry32(seed * 131 + 29);
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const leanX = (rand() - 0.5) * 0.22;
  const leanZ = (rand() - 0.5) * 0.22;
  const trunk = addCurvedBranch(
    g,
    [
      new THREE.Vector3(0, -0.05, 0),
      new THREE.Vector3(leanX * 0.5, 1.35, leanZ * 0.5),
      new THREE.Vector3(leanX, 2.55, leanZ),
    ],
    0.32,
    0.17,
    assets.barkMat,
    8
  );
  trunk.castShadow = enableShadows;

  // Exposed spreading surface roots anchoring trunk cleanly into grass
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + rand() * 0.5;
    addCurvedBranch(
      g,
      [
        new THREE.Vector3(Math.cos(a) * 0.16, 0.36, Math.sin(a) * 0.16),
        new THREE.Vector3(Math.cos(a) * 0.48, 0.02, Math.sin(a) * 0.48),
      ],
      0.11,
      0.04,
      assets.barkMat,
      5
    );
  }

  const tips: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rand() * 0.45;
    const reach = 1.18 + rand() * 0.45;
    const tip = new THREE.Vector3(
      leanX + Math.cos(a) * reach,
      3.55 + rand() * 0.55,
      leanZ + Math.sin(a) * reach
    );
    addCurvedBranch(
      g,
      [
        new THREE.Vector3(leanX, 2.25, leanZ),
        new THREE.Vector3(leanX + Math.cos(a) * reach * 0.5, 2.95, leanZ + Math.sin(a) * reach * 0.5),
        tip,
      ],
      0.14,
      0.05,
      assets.barkMat,
      6
    );
    tips.push(tip);
  }
  tips.push(new THREE.Vector3(leanX, 4.45, leanZ));

  // Rich airy multi-tone leaf cards (deep underside, mid body, bright sunlit crown!)
  tips.forEach((tip, ti) => {
    const count = ti === 4 ? 5 : 4;
    for (let k = 0; k < count; k++) {
      const mat =
        k === 0
          ? assets.leafMatDeep
          : ti === 4 || k === count - 1
          ? assets.leafMatBright
          : assets.leafMatMid;
      const card = new THREE.Mesh(assets.leafCardGeo, mat);
      const oy = (k - 1) * 0.28 + (rand() - 0.5) * 0.16;
      const ox = (rand() - 0.5) * 0.65;
      const oz = (rand() - 0.5) * 0.65;
      card.position.set(tip.x + ox, tip.y + oy, tip.z + oz);
      card.rotation.set(
        -0.55 + rand() * 1.1,
        (k / count) * Math.PI + rand() * 0.6,
        (rand() - 0.5) * 0.4
      );
      const cs = (ti === 4 ? 1.24 : 1.04) * (0.86 + rand() * 0.32);
      card.scale.set(cs, cs * 0.92, cs);
      g.add(card);
    }
  });

  // Sunlit horizontal top dome cards for gorgeous overhead views
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const cap = new THREE.Mesh(assets.leafCardGeo, i % 2 === 0 ? assets.leafMatBright : assets.leafMatMid);
    cap.position.set(
      leanX + Math.cos(a) * 0.92,
      4.35 + (i % 2) * 0.25,
      leanZ + Math.sin(a) * 0.92
    );
    cap.rotation.set(-Math.PI / 2 + (rand() - 0.5) * 0.4, a, (rand() - 0.5) * 0.25);
    cap.scale.setScalar(1.16 + rand() * 0.22);
    g.add(cap);
  }

  return g;
}

// ---------------------------------------------------------------------------
// INSTANCED TREE FOREST BUILDER (ZERO-LOSS DRAW-CALL COLLAPSE: ~1,560 -> ~10!)
// ---------------------------------------------------------------------------
function mergeScenicBufferGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIdx = 0;
  let hasUv = true;
  for (const g of geos) {
    const pos = g.getAttribute('position');
    if (!pos) continue;
    totalVerts += pos.count;
    const idx = g.getIndex();
    totalIdx += idx ? idx.count : pos.count;
    if (!g.getAttribute('uv')) hasUv = false;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  const indices = new Uint32Array(totalIdx);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of geos) {
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    if (!pos) continue;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const norm = g.getAttribute('normal') as THREE.BufferAttribute;
    const uv = g.getAttribute('uv') as THREE.BufferAttribute | undefined;
    const count = pos.count;
    for (let i = 0; i < count; i++) {
      const o3 = (vOffset + i) * 3;
      positions[o3] = pos.getX(i);
      positions[o3 + 1] = pos.getY(i);
      positions[o3 + 2] = pos.getZ(i);
      normals[o3] = norm.getX(i);
      normals[o3 + 1] = norm.getY(i);
      normals[o3 + 2] = norm.getZ(i);
      if (uvs && uv) {
        const o2 = (vOffset + i) * 2;
        uvs[o2] = uv.getX(i);
        uvs[o2 + 1] = uv.getY(i);
      }
    }
    const idx = g.getIndex();
    if (idx) {
      for (let i = 0; i < idx.count; i++) {
        indices[iOffset + i] = idx.getX(i) + vOffset;
      }
      iOffset += idx.count;
    } else {
      for (let i = 0; i < count; i++) {
        indices[iOffset + i] = vOffset + i;
      }
      iOffset += count;
    }
    vOffset += count;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

interface MergedTreeBucket {
  mat: THREE.Material;
  geos: THREE.BufferGeometry[];
  isBark: boolean;
}

function bakeTreeGroupToInstancedParts(
  treeGroup: THREE.Group,
  barkMat: THREE.Material
): Array<{ geo: THREE.BufferGeometry; mat: THREE.Material; isBark: boolean }> {
  treeGroup.updateMatrixWorld(true);
  const buckets = new Map<THREE.Material, MergedTreeBucket>();
  const matArr: THREE.Material[] = [];

  treeGroup.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    let bucket = buckets.get(mat);
    if (!bucket) {
      bucket = { mat, geos: [], isBark: mat === barkMat };
      buckets.set(mat, bucket);
      matArr.push(mat);
    }
    const cloned = obj.geometry.clone();
    cloned.applyMatrix4(obj.matrixWorld);
    bucket.geos.push(cloned);
  });

  const out: Array<{ geo: THREE.BufferGeometry; mat: THREE.Material; isBark: boolean }> = [];
  for (const m of matArr) {
    const b = buckets.get(m)!;
    if (b.geos.length === 0) continue;
    out.push({ geo: mergeScenicBufferGeos(b.geos), mat: b.mat, isBark: b.isBark });
    for (const g of b.geos) g.dispose();
  }
  // Dispose temporary cloned branch TubeGeometries created by builder (keep shared leaf/sakura card geos!)
  treeGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const m = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (m === barkMat) obj.geometry.dispose();
    }
  });
  return out;
}

export interface TreePlacement {
  x: number;
  y?: number;
  z: number;
  scale: number;
  rotY: number;
  castShadow?: boolean;
}

/**
 * Populates an entire forest of organic zero-egg Sakura or Park oak trees
 * across 2 natural seed variants using THREE.InstancedMesh — identical lush visual quality
 * with ~99% fewer draw calls!
 */
export function populateOrganicTreeForest(
  parent: THREE.Object3D,
  placements: TreePlacement[],
  assets: SharedTreeAssets,
  species: 'sakura' | 'park',
  enableShadows: boolean
): void {
  if (placements.length === 0) return;

  const variantCount = placements.length >= 6 ? 2 : 1;
  const groups: TreePlacement[][] = Array.from({ length: variantCount }, () => []);
  placements.forEach((p, idx) => groups[idx % variantCount].push(p));

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  const tints =
    species === 'sakura'
      ? ['#FFFFFF', '#FFF1F7', '#FDE8F2', '#FFF7FA']
      : ['#FFFFFF', '#F4FDE8', '#E9F8ED', '#FCFBE3'];

  groups.forEach((list, vIdx) => {
    if (list.length === 0) return;
    const proto =
      species === 'sakura'
        ? buildOrganicSakuraTree(assets, 1, vIdx === 0 ? 11 : 47, false)
        : buildOrganicParkTree(assets, 1, vIdx === 0 ? 303 : 719, false);
    const parts = bakeTreeGroupToInstancedParts(proto, assets.barkMat);
    const hasShadowCaster = enableShadows && list.some((p) => p.castShadow !== false);

    for (const part of parts) {
      const inst = new THREE.InstancedMesh(part.geo, part.mat, list.length);
      inst.castShadow = hasShadowCaster && part.isBark;
      inst.receiveShadow = false;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        dummy.position.set(p.x, p.y ?? 0, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        const sy = p.scale * (0.96 + (i % 3) * 0.035);
        dummy.scale.set(p.scale, sy, p.scale);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        if (!part.isBark) {
          tintColor.set(tints[(i + vIdx) % tints.length]);
          inst.setColorAt(i, tintColor);
        }
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      parent.add(inst);
    }
  });
}

// Elegant Vintage Heart-Frame Streetlamp (sculpted heart tube cradling warm globe!)
function buildHeartStreetlamp(glowMat: THREE.Material, poleMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.56, 12), poleMat);
  base.position.y = 0.28;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 16), poleMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.56;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.082, 2.86, 10), poleMat);
  pole.position.y = 1.98;
  g.add(base, ring, pole);

  const heartCurve = createHeartFrameCurve(0.36);
  const heartFrame = new THREE.Mesh(new THREE.TubeGeometry(heartCurve, 32, 0.038, 8, true), poleMat);
  heartFrame.position.set(0, 3.62, 0);
  heartFrame.rotation.y = Math.PI / 2; // faces nicely along the path!
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), glowMat);
  globe.position.set(0, 3.58, 0);
  g.add(heartFrame, globe);
  return g;
}

// Glowing Heart Garden Bollard Lamp (Image 4 & Image 8bb440cc!)
function buildHeartBollard(glowMat: THREE.Material, poleMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.12, 10), poleMat);
  foot.position.y = 0.06;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 0.54, 10), poleMat);
  post.position.y = 0.33;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.08, 10), poleMat);
  collar.position.y = 0.60;
  const heartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.62), {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.045,
    bevelSegments: 3,
  });
  heartGeo.center();
  const heart = new THREE.Mesh(heartGeo, glowMat);
  heart.position.y = 0.80;
  g.add(foot, post, collar, heart);
  return g;
}

// Arched Wooden Footbridge (Image 4 left & right bridges!)
function buildArchedWoodenBridge(
  x0: number,
  x1: number,
  zCenter: number,
  halfWidth: number,
  archHeight: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  stoneMat: THREE.Material,
  enableShadows: boolean,
  outBridgeDecks: THREE.Object3D[]
): THREE.Group {
  const g = new THREE.Group();
  const len = x1 - x0;
  const planks = 28;
  const plankW = (len / planks) * 0.94;

  // Solid stone shore abutments seated deep into embankment
  for (const ax of [x0 - 0.24, x1 + 0.24]) {
    const ab = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.68, halfWidth * 2 + 0.44), stoneMat);
    ab.position.set(ax, -0.22, zCenter);
    ab.receiveShadow = enableShadows;
    g.add(ab);
  }

  for (let i = 0; i < planks; i++) {
    const t = (i + 0.5) / planks;
    const x = x0 + t * len;
    const y = 0.04 + Math.sin(t * Math.PI) * archHeight;
    const dy = (Math.cos(t * Math.PI) * Math.PI * archHeight) / len;
    const slope = Math.atan(dy);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(plankW, 0.09, halfWidth * 2), woodMat);
    plank.position.set(x, y, zCenter);
    plank.rotation.z = slope;
    plank.receiveShadow = enableShadows;
    plank.castShadow = enableShadows;
    g.add(plank);
  }

  // Smooth invisible curved raycast deck matching exact top of wooden planks
  // so clicking anywhere on the bridge selects the bridge instead of water below!
  const hitSegs = 24;
  const hitPos: number[] = [];
  const hitIdx: number[] = [];
  const hitHW = halfWidth + 0.06;
  for (let i = 0; i <= hitSegs; i++) {
    const t = i / hitSegs;
    const x = x0 - 0.18 + t * (len + 0.36);
    const clampedT = Math.max(0, Math.min(1, (x - x0) / len));
    const y = 0.04 + Math.sin(clampedT * Math.PI) * archHeight + 0.05;
    hitPos.push(x, y, zCenter - hitHW, x, y, zCenter + hitHW);
    if (i < hitSegs) {
      const k = i * 2;
      hitIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const hitGeo = new THREE.BufferGeometry();
  hitGeo.setAttribute('position', new THREE.Float32BufferAttribute(hitPos, 3));
  hitGeo.setIndex(hitIdx);
  hitGeo.computeVertexNormals();
  const hitDeck = new THREE.Mesh(
    hitGeo,
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  g.add(hitDeck);
  outBridgeDecks.push(hitDeck);

  // Curved side stringers supporting bridge arch cleanly over water
  for (const sz of [-1, 1]) {
    const railZ = zCenter + sz * (halfWidth - 0.06);
    const stringerPts: THREE.Vector3[] = [];
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const x = x0 + t * len;
      const y = 0.04 + Math.sin(t * Math.PI) * archHeight;
      stringerPts.push(new THREE.Vector3(x, y - 0.07, railZ));
      railPts.push(new THREE.Vector3(x, y + 0.68, railZ));
    }
    const stringer = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stringerPts), 24, 0.08, 8, false),
      darkWoodMat
    );
    const rail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 24, 0.056, 8, false),
      darkWoodMat
    );
    rail.castShadow = enableShadows;
    g.add(stringer, rail);

    const midPts = railPts.map((p) => new THREE.Vector3(p.x, p.y - 0.34, p.z));
    const midRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), 24, 0.032, 6, false),
      darkWoodMat
    );
    g.add(midRail);

    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const x = x0 + t * len;
      const baseY = 0.04 + Math.sin(t * Math.PI) * archHeight;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.1), darkWoodMat);
      post.position.set(x, baseY + 0.39, railZ);
      g.add(post);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.065, 0.14), woodMat);
      cap.position.set(x, baseY + 0.80, railZ);
      g.add(cap);
    }
  }

  return g;
}

// Detailed Wooden Slatted Lakeside Park Bench (calibrated to 0.95m Sim height, seat y = 0.245m)
function buildLakesideBench(woodMat: THREE.Material, darkWoodMat: THREE.Material, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  const stonePadMat = new THREE.MeshStandardMaterial({ color: '#CBD5D1', roughness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#D4A53A', roughness: 0.32, metalness: 0.68 });
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.036, 0.088), woodMat);
    slat.position.set(0, 0.245, -0.145 + i * 0.095);
    slat.castShadow = enableShadows;
    g.add(slat);
  }
  for (let i = 0; i < 5; i++) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.048, 0.032), woodMat);
    back.position.set(0, 0.33 + i * 0.06, -0.205 - i * 0.009);
    back.rotation.x = -0.15;
    back.castShadow = enableShadows;
    g.add(back);
  }
  for (const sx of [-0.50, 0.50]) {
    // Stone anchor foot pads
    for (const fz of [-0.19, 0.16]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.11), stonePadMat);
      pad.position.set(sx, 0.012, fz);
      g.add(pad);
    }
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.37, 0.056), darkWoodMat);
    legF.position.set(sx, 0.185, 0.16);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.64, 0.056), darkWoodMat);
    legB.position.set(sx, 0.32, -0.19);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.045, 0.36), darkWoodMat);
    rail.position.set(sx, 0.21, -0.015);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.04, 0.42), woodMat);
    arm.position.set(sx, 0.37, -0.01);
    const armCap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.04, 8), woodMat);
    armCap.position.set(sx, 0.37, 0.195);
    // Decorative brass bolt studs on front/rear frame
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.064, 6), brassMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(sx, 0.245, 0.16);
    g.add(legF, legB, rail, arm, armCap, bolt);
  }
  const underCross = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.035, 0.045), darkWoodMat);
  underCross.position.set(0, 0.12, -0.02);
  g.add(underCross);
  return g;
}

// Tall Broadleaf Tropical Plant (Image 8bb440cc signature lakeside foliage!)
function buildBroadleafPlant(scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const stemMat = new THREE.MeshStandardMaterial({ color: '#1F7A32', roughness: 0.78 });
  const leafMatA = new THREE.MeshStandardMaterial({ color: '#1D8F3B', roughness: 0.62, side: THREE.DoubleSide });
  const leafMatB = new THREE.MeshStandardMaterial({ color: '#38B34A', roughness: 0.62, side: THREE.DoubleSide });

  const leafGeo = new THREE.PlaneGeometry(0.46, 0.88, 2, 4);
  const lp = leafGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < lp.count; i++) {
    const y = lp.getY(i);
    const t = (y + 0.44) / 0.88;
    const taper = Math.sin(t * Math.PI);
    lp.setX(i, lp.getX(i) * (0.35 + taper * 0.85));
    lp.setZ(i, Math.sin(t * Math.PI) * 0.14 - t * t * 0.22);
  }
  leafGeo.computeVertexNormals();

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (i % 2) * 0.25;
    const tilt = 0.28 + (i % 3) * 0.18;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.038, 0.65, 6), stemMat);
    stem.position.set(Math.cos(a) * 0.12, 0.3, Math.sin(a) * 0.12);
    stem.rotation.z = -Math.cos(a) * 0.25;
    stem.rotation.x = Math.sin(a) * 0.25;
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafMatA : leafMatB);
    leaf.position.set(Math.cos(a) * 0.3, 0.72 + (i % 2) * 0.22, Math.sin(a) * 0.3);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = tilt;
    g.add(stem, leaf);
  }
  return g;
}

// Smooth River Boulder (rounded organic stone instead of harsh black box rock!)
function buildSmoothBoulder(rx: number, ry: number, rz: number, mat: THREE.Material, seed = 1): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const bump = 1 + Math.sin(vx * 3.1 + seed) * 0.09 + Math.cos(vz * 2.7 - seed) * 0.08;
    pos.setXYZ(i, vx * rx * bump, Math.max(-0.22, vy * ry * bump), vz * rz * bump);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
}

// Coastal Lakeside Café Kiosk (Quán Nước Ven Hồ) + Umbrella Patio Table + Menu Easel
function buildCoastalRefreshmentKiosk(enableShadows: boolean, maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#C99663', roughness: 0.76 });
  const warmWoodMat = new THREE.MeshStandardMaterial({ color: '#B27C4A', roughness: 0.72 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#6E4526', roughness: 0.8 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#FFFBF2', roughness: 0.5 });
  const mintWallMat = new THREE.MeshStandardMaterial({ color: '#BFE5DE', roughness: 0.65 });
  const tealMat = new THREE.MeshStandardMaterial({ color: '#0D9488', roughness: 0.38 });
  const skyTealMat = new THREE.MeshStandardMaterial({ color: '#14B8A6', roughness: 0.42 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#E2B44F', roughness: 0.28, metalness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#DCF5FC', roughness: 0.16, transparent: true, opacity: 0.74 });
  const coconutMat = new THREE.MeshStandardMaterial({ color: '#4D9B45', roughness: 0.7 });
  const lemonMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: '#FB923C', roughness: 0.5 });
  const coralMat = new THREE.MeshStandardMaterial({ color: '#FB7185', roughness: 0.48 });
  const matchaMat = new THREE.MeshStandardMaterial({ color: '#65A30D', roughness: 0.52 });
  const terraMat = new THREE.MeshStandardMaterial({ color: '#C46F49', roughness: 0.78 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#5A3D28', roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#3E9B52', roughness: 0.72 });
  const blossomMat = new THREE.MeshStandardMaterial({ color: '#FFF1F2', roughness: 0.55 });
  const bulbGlowMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });

  // Crisp coastal teal & cream striped canvas texture
  const awningTex = makeTex(
    256,
    128,
    (ctx) => {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#0D9488' : '#FFFBF0';
        ctx.fillRect(i * 32, 0, 32, 128);
      }
      ctx.fillStyle = '#0F766E';
      ctx.fillRect(0, 114, 256, 14);
    },
    maxAnisotropy
  );
  const awningMat = new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.62, side: THREE.DoubleSide });

  // Counter front vertical wood-slat texture for cozy artisan craft feel
  const slatTex = makeTex(
    256,
    128,
    (ctx) => {
      ctx.fillStyle = '#C99663';
      ctx.fillRect(0, 0, 256, 128);
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = x % 32 === 0 ? 'rgba(255,245,225,0.16)' : 'rgba(90,52,24,0.12)';
        ctx.fillRect(x, 0, 14, 128);
        ctx.fillStyle = 'rgba(72,40,18,0.28)';
        ctx.fillRect(x + 14, 0, 2, 128);
      }
      ctx.fillStyle = '#0D9488';
      ctx.fillRect(0, 102, 256, 16);
      ctx.fillStyle = '#FFFBF0';
      ctx.fillRect(0, 98, 256, 4);
    },
    maxAnisotropy
  );
  const slatMat = new THREE.MeshStandardMaterial({ map: slatTex, roughness: 0.72 });

  // 1. Slatted timber kiosk deck + outer dark trim border (sits flush on ground!)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.09, 2.08), warmWoodMat);
  deck.position.set(0, 0.045, 0.06);
  deck.receiveShadow = enableShadows;
  const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.05, 2.16), darkWoodMat);
  deckTrim.position.set(0, 0.025, 0.06);
  deckTrim.receiveShadow = enableShadows;
  g.add(deckTrim, deck);

  // Subtle stepping timber apron in front of counter
  const stepPad = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.036, 0.42), woodMat);
  stepPad.position.set(0, 0.018, 1.24);
  stepPad.receiveShadow = enableShadows;
  g.add(stepPad);

  // 2. 4 turned corner timber posts with brass base shoes & capital collars
  for (const px of [-1.32, 1.32]) {
    for (const pz of [-0.74, 0.78]) {
      const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.088, 0.09, 10), brassMat);
      shoe.position.set(px, 0.135, pz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.068, 1.98, 10), darkWoodMat);
      post.position.set(px, 1.08, pz);
      post.castShadow = enableShadows;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.07, 10), creamMat);
      cap.position.set(px, 2.04, pz);
      g.add(shoe, post, cap);
    }
  }

  // 3. Cozy decorated back wall (cream upper plaster + mint wainscoting + wood dado rail)
  const backUpper = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.92, 0.09), creamMat);
  backUpper.position.set(0, 1.48, -0.74);
  const backLower = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.92, 0.10), mintWallMat);
  backLower.position.set(0, 0.55, -0.74);
  const dadoRail = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.065, 0.13), warmWoodMat);
  dadoRail.position.set(0, 1.02, -0.74);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 1.52), slatMat);
  sideL.position.set(-1.30, 0.46, 0.02);
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 1.52), slatMat);
  sideR.position.set(1.30, 0.46, 0.02);
  g.add(backUpper, backLower, dadoRail, sideL, sideR);

  // Cute circular painted coastal crest mounted on upper back wall
  const crestTex = makeTex(
    128,
    128,
    (ctx) => {
      ctx.fillStyle = '#0D9488';
      ctx.beginPath();
      ctx.arc(64, 64, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.arc(64, 52, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(64, 64, 52, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#FFFBF0';
      ctx.beginPath();
      ctx.arc(64, 64, 52, 0.24 * Math.PI, 0.76 * Math.PI);
      ctx.fill();
    },
    maxAnisotropy
  );
  const crestFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.036, 18), brassMat);
  crestFrame.rotation.x = Math.PI / 2;
  crestFrame.position.set(0, 1.62, -0.68);
  const crestFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.21, 18),
    new THREE.MeshStandardMaterial({ map: crestTex, roughness: 0.45 })
  );
  crestFace.position.set(0, 1.62, -0.66);
  g.add(crestFrame, crestFace);

  // 4. Slat-paneled front counter + beveled cream marble countertop
  const frontCounter = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.70, 0.48), slatMat);
  frontCounter.position.set(0, 0.44, 0.56);
  frontCounter.castShadow = enableShadows;
  frontCounter.receiveShadow = enableShadows;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.07, 0.62), creamMat);
  counterTop.position.set(0, 0.815, 0.58);
  counterTop.receiveShadow = enableShadows;
  const counterLip = new THREE.Mesh(new THREE.BoxGeometry(2.80, 0.025, 0.04), brassMat);
  counterLip.position.set(0, 0.81, 0.88);
  g.add(frontCounter, counterTop, counterLip);

  // 5. Rich counter café props: dispenser, mint blender, coconuts, iced cups & woven fruit bowl
  const dispBase = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.108, 0.10, 10), darkWoodMat);
  dispBase.position.set(-0.92, 0.90, 0.56);
  const dispJar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.25, 12), glassMat);
  dispJar.position.set(-0.92, 1.07, 0.56);
  const dispJuice = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.094, 0.18, 10), lemonMat);
  dispJuice.position.set(-0.92, 1.04, 0.56);
  const dispLid = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.032, 12), tealMat);
  dispLid.position.set(-0.92, 1.205, 0.56);
  const dispSpigot = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.06), brassMat);
  dispSpigot.position.set(-0.92, 0.97, 0.69);
  g.add(dispBase, dispJar, dispJuice, dispLid, dispSpigot);

  // Pastel mint smoothie blender
  const blenderBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.18), skyTealMat);
  blenderBase.position.set(-0.56, 0.915, 0.56);
  const blenderCup = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.20, 10), glassMat);
  blenderCup.position.set(-0.56, 1.08, 0.56);
  const blenderSmoothie = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.048, 0.12, 8), coralMat);
  blenderSmoothie.position.set(-0.56, 1.04, 0.56);
  const blenderLid = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.025, 10), creamMat);
  blenderLid.position.set(-0.56, 1.19, 0.56);
  g.add(blenderBase, blenderCup, blenderSmoothie, blenderLid);

  // Fresh green coconuts with angled coral straws
  for (const [cx, cz] of [[-0.18, 0.58], [0.02, 0.61], [0.22, 0.56]]) {
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), coconutMat);
    coco.position.set(cx, 0.915, cz);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 5), coralMat);
    straw.position.set(cx + 0.02, 0.99, cz);
    straw.rotation.z = -0.34;
    g.add(coco, straw);
  }

  // Woven fruit basket with tropical oranges & lemons
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.075, 10), warmWoodMat);
  basket.position.set(0.58, 0.885, 0.58);
  g.add(basket);
  for (const [fx, fz, fm] of [
    [0.54, 0.56, orangeMat],
    [0.62, 0.59, lemonMat],
    [0.57, 0.63, orangeMat],
  ] as const) {
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), fm);
    fruit.position.set(fx, 0.935, fz);
    g.add(fruit);
  }

  // Tall iced drinks cups (matcha & strawberry)
  for (let s = 0; s < 3; s++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.105, 8), glassMat);
    cup.position.set(0.88 + s * 0.12, 0.90, 0.56);
    const drink = new THREE.Mesh(
      new THREE.CylinderGeometry(0.033, 0.024, 0.07, 8),
      s === 0 ? matchaMat : s === 1 ? coralMat : lemonMat
    );
    drink.position.set(0.88 + s * 0.12, 0.885, 0.56);
    g.add(cup, drink);
  }

  // Double timber back shelves lined with syrup bottles & stacked ceramic mugs
  for (const sy of [1.22, 1.56]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.22), warmWoodMat);
    shelf.position.set(-0.78, sy, -0.60);
    const shelfR = shelf.clone();
    shelfR.position.x = 0.78;
    g.add(shelf, shelfR);
  }
  const bottleMats = [coralMat, lemonMat, skyTealMat, matchaMat, orangeMat];
  bottleMats.forEach((mat, i) => {
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.17, 8), mat);
    bot.position.set(-1.02 + i * 0.12, 1.325, -0.60);
    g.add(bot);
  });
  for (let i = 0; i < 4; i++) {
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.085, 8), creamMat);
    mug.position.set(0.56 + i * 0.13, 1.28, -0.60);
    g.add(mug);
  }

  // 6. Pitched coastal striped awning + timber rafters + scalloped front valance + warm Edison lights
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.09, 2.58), awningMat);
  roof.position.set(0, 2.08, 0.10);
  roof.rotation.x = 0.18;
  roof.castShadow = enableShadows;
  g.add(roof);

  // Subtle dark wood fascia trim along front & back eaves
  const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.09, 0.09), darkWoodMat);
  frontBeam.position.set(0, 1.84, 1.32);
  g.add(frontBeam);

  // Cute sculpted scalloped awning tabs across the front overhang
  const scallopCount = 10;
  const tabW = 3.40 / scallopCount;
  for (let s = 0; s < scallopCount; s++) {
    const sx = -1.70 + (s + 0.5) * tabW;
    const mat = s % 2 === 0 ? tealMat : creamMat;
    const tab = new THREE.Mesh(new THREE.CylinderGeometry(tabW * 0.5, tabW * 0.5, 0.04, 10, 1, false, 0, Math.PI), mat);
    tab.rotation.set(Math.PI * 0.5, Math.PI, 0);
    tab.position.set(sx, 1.79, 1.35);
    g.add(tab);
  }

  // Warm glowing bistro Edison string lights hanging under the front eave!
  const bulbCount = 9;
  for (let b = 0; b < bulbCount; b++) {
    const t = b / (bulbCount - 1);
    const bx = -1.35 + t * 2.70;
    const sag = Math.sin(t * Math.PI) * 0.12;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08 + sag * 0.3, 5), darkWoodMat);
    cord.position.set(bx, 1.78 - sag * 0.4, 1.24);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), bulbGlowMat);
    bulb.position.set(bx, 1.72 - sag, 1.24);
    g.add(cord, bulb);
  }

  // 7. Flanking terracotta corner planters with lush leaves & white blossoms
  for (const px of [-1.72, 1.72]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.28, 10), terraMat);
    pot.position.set(px, 0.14, 0.72);
    pot.castShadow = enableShadows;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.19, 0.055, 10), terraMat);
    rim.position.set(px, 0.27, 0.72);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.03, 10), soilMat);
    soil.position.set(px, 0.285, 0.72);
    g.add(pot, rim, soil);
    for (let l = 0; l < 5; l++) {
      const a = (l / 5) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.105 + (l % 2) * 0.025, 0), leafMat);
      puff.position.set(px + Math.cos(a) * 0.09, 0.39 + (l % 2) * 0.04, 0.72 + Math.sin(a) * 0.09);
      g.add(puff);
    }
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 5), blossomMat);
    fl.position.set(px + 0.04, 0.52, 0.75);
    g.add(fl);
  }

  // 8. Refined Coastal Signboard Header on brass mounting posts
  const signTex = makeTex(
    448,
    96,
    (ctx) => {
      ctx.fillStyle = '#0F4C5C';
      ctx.fillRect(0, 0, 448, 96);
      ctx.strokeStyle = '#F6D365';
      ctx.lineWidth = 6;
      ctx.strokeRect(5, 5, 438, 86);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 32px ${VN_FONT}`;
      ctx.fillStyle = '#FFFBF0';
      ctx.fillText('QUÁN NƯỚC VEN HỒ', 224, 38);
      ctx.font = `600 18px ${VN_FONT}`;
      ctx.fillStyle = '#FDE68A';
      ctx.fillText('Dừa Tươi · Trà Chanh · Sinh Tố', 224, 70);
    },
    maxAnisotropy
  );
  for (const sx of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.38, 8), brassMat);
    post.position.set(sx, 2.26, 0.96);
    g.add(post);
  }
  const headerSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.56, 0.50, 0.085),
    [
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42 }),
      darkWoodMat,
    ]
  );
  headerSign.position.set(0, 2.40, 0.96);
  headerSign.castShadow = enableShadows;
  g.add(headerSign);

  // 9. Realistic A-frame wooden MENU easel standing beside the kiosk
  const menuTex = makeTex(
    220,
    320,
    (ctx) => {
      ctx.fillStyle = '#FFFBF2';
      ctx.fillRect(0, 0, 220, 320);
      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 10;
      ctx.strokeRect(6, 6, 208, 308);
      ctx.fillStyle = '#0F4C5C';
      ctx.font = `800 28px ${VN_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('MENU', 110, 48);
      ctx.strokeStyle = '#F6D365';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(28, 66); ctx.lineTo(192, 66); ctx.stroke();
      ctx.font = `700 18px ${VN_FONT}`;
      ctx.fillStyle = '#1E293B';
      [
        'Dừa Tươi ...... 20k',
        'Trà Chanh ..... 15k',
        'Nước Mía ...... 12k',
        'Sữa Đá ........ 18k',
        'Sinh Tố Dâu ... 25k',
      ].forEach((t, i) => ctx.fillText(t, 110, 108 + i * 38));
    },
    maxAnisotropy
  );
  const menuStand = new THREE.Group();
  menuStand.position.set(1.98, 0, 1.38);
  menuStand.rotation.y = -0.34;
  const mPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.80, 0.045),
    [woodMat, woodMat, woodMat, woodMat, new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.56 }), woodMat]
  );
  mPanel.position.set(0, 0.44, 0.08);
  mPanel.rotation.x = -0.18;
  mPanel.castShadow = enableShadows;
  const mBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.80, 0.04), darkWoodMat);
  mBack.position.set(0, 0.44, -0.08);
  mBack.rotation.x = 0.18;
  menuStand.add(mPanel, mBack);
  g.add(menuStand);

  // 10. Charming lakeside patio bistro table + striped beach umbrella + 3 matching wood café chairs
  const addCafeChair = (x: number, z: number, ry: number, cushionMat: THREE.Material) => {
    const ch = new THREE.Group();
    ch.position.set(x, 0, z);
    ch.rotation.y = ry;
    const seatFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.036, 12), warmWoodMat);
    seatFrame.position.y = 0.255;
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.146, 0.028, 12), cushionMat);
    cushion.position.y = 0.282;
    const backPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.30, 6), warmWoodMat);
    backPostL.position.set(-0.11, 0.40, -0.12);
    backPostL.rotation.x = -0.14;
    const backPostR = backPostL.clone();
    backPostR.position.x = 0.11;
    const backTop = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.08, 0.026), warmWoodMat);
    backTop.position.set(0, 0.515, -0.14);
    backTop.rotation.x = -0.14;
    const backMid = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.038, 0.022), cushionMat);
    backMid.position.set(0, 0.40, -0.122);
    backMid.rotation.x = -0.14;
    ch.add(seatFrame, cushion, backPostL, backPostR, backTop, backMid);
    for (const [lx, lz] of [[-0.10, -0.10], [0.10, -0.10], [-0.10, 0.10], [0.10, 0.10]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, 0.26, 6), darkWoodMat);
      leg.position.set(lx, 0.13, lz);
      leg.rotation.x = lz * 0.45;
      leg.rotation.z = -lx * 0.45;
      ch.add(leg);
    }
    return ch;
  };

  const seatArea = new THREE.Group();
  seatArea.position.set(-0.08, 0, 2.22);
  // Subtle round stone-wood patio base mat grounding the table neatly
  const patioMat = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.15, 0.022, 20), new THREE.MeshStandardMaterial({ color: '#EAE1CC', roughness: 0.92 }));
  patioMat.position.y = 0.011;
  patioMat.receiveShadow = enableShadows;
  seatArea.add(patioMat);

  const tblBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.04, 12), darkWoodMat);
  tblBase.position.y = 0.03;
  const tblPed = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.42, 8), darkWoodMat);
  tblPed.position.y = 0.23;
  const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.45, 0.042, 18), warmWoodMat);
  tblTop.position.y = 0.44;
  tblTop.castShadow = enableShadows;
  tblTop.receiveShadow = enableShadows;
  seatArea.add(tblBase, tblPed, tblTop);

  // Cute iced drinks on table + small cream flower vase
  for (const [gx, gz, fm] of [[-0.18, 0.09, lemonMat], [0.16, -0.07, coralMat]] as const) {
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.085, 8), glassMat);
    gl.position.set(gx, 0.50, gz);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.019, 0.058, 8), fm);
    liq.position.set(gx, 0.49, gz);
    seatArea.add(gl, liq);
  }
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.075, 8), creamMat);
  vase.position.set(-0.02, 0.495, -0.18);
  const vFlower = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 5), blossomMat);
  vFlower.position.set(-0.02, 0.555, -0.18);
  seatArea.add(vase, vFlower);

  // Coastal striped beach umbrella shading the patio table
  const umbGroup = new THREE.Group();
  umbGroup.position.set(0, 0.45, 0);
  umbGroup.rotation.z = 0.08;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.32, 8), darkWoodMat);
  pole.position.y = 0.66;
  pole.castShadow = enableShadows;
  const umbSegs = 8;
  const umbCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.96, 0.34, umbSegs, 1, true),
    awningMat
  );
  umbCone.position.y = 1.24;
  umbCone.castShadow = enableShadows;
  const umbCap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), brassMat);
  umbCap.position.y = 1.42;
  umbGroup.add(pole, umbCone, umbCap);
  seatArea.add(umbGroup);

  seatArea.add(
    addCafeChair(-0.62, 0.04, Math.PI / 2, skyTealMat),
    addCafeChair(0.62, 0.04, -Math.PI / 2, creamMat),
    addCafeChair(0, 0.62, Math.PI, coralMat)
  );
  g.add(seatArea);

  return g;
}

// Shared low-poly shoreline flora geometries (cuts hundreds of duplicate GPU buffers!)
let _shoreFloraGeos: {
  reedBlade: THREE.BufferGeometry;
  cattailTip: THREE.BufferGeometry;
  grassBlade: THREE.BufferGeometry;
  lilyPad: THREE.BufferGeometry;
  lilyPadTex: THREE.CanvasTexture;
  lotusPetal: THREE.BufferGeometry;
  lotusCore: THREE.BufferGeometry;
  lotusStamen: THREE.BufferGeometry;
  pebble: THREE.BufferGeometry;
  shrubLobe: THREE.BufferGeometry;
  shrubFlower: THREE.BufferGeometry;
} | null = null;

function getShoreFloraGeos() {
  if (!_shoreFloraGeos) {
    const reedBlade = new THREE.ConeGeometry(0.018, 1.0, 4);
    const cattailTip = new THREE.CapsuleGeometry(0.022, 0.08, 4, 6);
    const grassBlade = new THREE.ConeGeometry(0.022, 1.0, 4);
    const lilyPad = new THREE.CircleGeometry(1.0, 18, 0.24, Math.PI * 1.86);
    lilyPad.rotateX(-Math.PI / 2);

    // Delicate radial veined lily pad texture
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, '#6BC059');
    grad.addColorStop(0.7, '#3B9E52');
    grad.addColorStop(1, '#266E36');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(187, 247, 208, 0.42)';
    ctx.lineWidth = 2;
    for (let v = 0; v < 14; v++) {
      const va = (v / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(64, 64);
      ctx.lineTo(64 + Math.cos(va) * 60, 64 + Math.sin(va) * 60);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(20, 83, 45, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(64, 64, 61, 0, Math.PI * 2);
    ctx.stroke();
    const lilyPadTex = new THREE.CanvasTexture(c);
    lilyPadTex.colorSpace = THREE.SRGBColorSpace;

    // Sculpted cupped pointed lotus petal geometry
    const lotusPetalShape = new THREE.Shape();
    lotusPetalShape.moveTo(0, 0);
    lotusPetalShape.quadraticCurveTo(0.044, 0.045, 0.036, 0.098);
    lotusPetalShape.quadraticCurveTo(0.015, 0.132, 0, 0.145);
    lotusPetalShape.quadraticCurveTo(-0.015, 0.132, -0.036, 0.098);
    lotusPetalShape.quadraticCurveTo(-0.044, 0.045, 0, 0);
    const lotusPetal = new THREE.ShapeGeometry(lotusPetalShape, 6);
    const pPos = lotusPetal.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pPos.count; i++) {
      const px = pPos.getX(i);
      const py = pPos.getY(i);
      const t = py / 0.145;
      pPos.setZ(i, -(px * px) * 3.8 + Math.sin(t * Math.PI) * 0.012);
    }
    lotusPetal.computeVertexNormals();

    const lotusCore = new THREE.CylinderGeometry(0.036, 0.022, 0.032, 10);
    const lotusStamen = new THREE.TorusGeometry(0.044, 0.008, 6, 14);
    lotusStamen.rotateX(Math.PI / 2);

    const pebble = new THREE.DodecahedronGeometry(1.0, 0);
    const shrubLobe = new THREE.IcosahedronGeometry(1.0, 1);
    const shrubFlower = new THREE.SphereGeometry(0.032, 6, 5);
    _shoreFloraGeos = {
      reedBlade,
      cattailTip,
      grassBlade,
      lilyPad,
      lilyPadTex,
      lotusPetal,
      lotusCore,
      lotusStamen,
      pebble,
      shrubLobe,
      shrubFlower,
    };
  }
  return _shoreFloraGeos;
}

// Delicate Lakeside Reeds & Cattails (Sim-scaled aquatic shoreline flora)
function buildLakesideReedClump(seed: number, reedMat: THREE.Material, tipMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const geos = getShoreFloraGeos();
  const rnd = mulberry32(seed);
  const count = 7 + Math.floor(rnd() * 4);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 0.04 + rnd() * 0.16;
    const h = 0.28 + rnd() * 0.28;
    const blade = new THREE.Mesh(geos.reedBlade, reedMat);
    blade.scale.set(1, h, 1);
    blade.position.set(Math.cos(a) * r, h * 0.45, Math.sin(a) * r);
    blade.rotation.z = (rnd() - 0.5) * 0.42;
    blade.rotation.x = (rnd() - 0.5) * 0.42;
    g.add(blade);
    if (i < 2 && h > 0.42) {
      const cattail = new THREE.Mesh(geos.cattailTip, tipMat);
      cattail.position.set(
        blade.position.x - Math.sin(blade.rotation.z) * (h * 0.36),
        h * 0.78,
        blade.position.z + Math.sin(blade.rotation.x) * (h * 0.36)
      );
      cattail.rotation.copy(blade.rotation);
      g.add(cattail);
    }
  }
  return g;
}

// Soft Dainty Grass Blade Tuft
function buildGrassTuft(seed: number, matA: THREE.Material, matB: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const geos = getShoreFloraGeos();
  const rnd = mulberry32(seed);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rnd() * 0.4;
    const h = 0.11 + rnd() * 0.09;
    const blade = new THREE.Mesh(geos.grassBlade, i % 2 === 0 ? matA : matB);
    blade.scale.set(1, h, 1);
    blade.position.set(Math.cos(a) * 0.055, h * 0.42, Math.sin(a) * 0.055);
    blade.rotation.z = -Math.cos(a) * 0.36;
    blade.rotation.x = Math.sin(a) * 0.36;
    g.add(blade);
  }
  return g;
}

// Floating Veined Water Lily Pad + Rich 3-Tier Sculpted Lotus Flower!
function buildWaterLilyCluster(
  seed: number,
  padMat: THREE.Material,
  padOliveMat: THREE.Material,
  isPink: boolean,
  centerMat: THREE.Material,
  withFlower: boolean
): THREE.Group {
  const g = new THREE.Group();
  const geos = getShoreFloraGeos();
  const rnd = mulberry32(seed);
  const padCount = 4 + Math.floor(rnd() * 3);
  for (let i = 0; i < padCount; i++) {
    const pr = 0.16 + rnd() * 0.15;
    const pad = new THREE.Mesh(geos.lilyPad, i % 3 === 1 ? padOliveMat : padMat);
    pad.scale.setScalar(pr);
    pad.rotation.y = rnd() * Math.PI * 2;
    const ang = i * 2.08 + seed * 0.4;
    const rad = i === 0 ? 0 : 0.24 + rnd() * 0.24;
    pad.position.set(Math.cos(ang) * rad, i * 0.002, Math.sin(ang) * rad);
    g.add(pad);
  }
  if (withFlower) {
    const flower = new THREE.Group();
    flower.position.set(0.05, 0.016, -0.02);
    const outerM = new THREE.MeshLambertMaterial({ color: isPink ? '#F472B6' : '#FBCFE8', side: THREE.DoubleSide });
    const midM = new THREE.MeshLambertMaterial({ color: isPink ? '#F9A8D4' : '#FFFBEB', side: THREE.DoubleSide });
    const innerM = new THREE.MeshLambertMaterial({ color: isPink ? '#FCE7F3' : '#FFFFFF', side: THREE.DoubleSide });
    const podM = new THREE.MeshLambertMaterial({ color: '#BEF264' });
    // Outer ring: 10 wide open drooping petals
    for (let p = 0; p < 10; p++) {
      const pa = (p / 10) * Math.PI * 2;
      const piv = new THREE.Group();
      piv.rotation.y = pa;
      const pet = new THREE.Mesh(geos.lotusPetal, outerM);
      pet.position.set(0, 0.004, 0.022);
      pet.rotation.x = 1.18;
      pet.scale.set(1.06, 1.12, 1.0);
      piv.add(pet);
      flower.add(piv);
    }
    // Mid ring: 8 cupped petals
    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2 + 0.32;
      const piv = new THREE.Group();
      piv.rotation.y = pa;
      const pet = new THREE.Mesh(geos.lotusPetal, midM);
      pet.position.set(0, 0.014, 0.018);
      pet.rotation.x = 0.72;
      pet.scale.set(0.92, 0.96, 1.0);
      piv.add(pet);
      flower.add(piv);
    }
    // Inner crown: 6 upright delicate petals
    for (let p = 0; p < 6; p++) {
      const pa = (p / 6) * Math.PI * 2 + 0.18;
      const piv = new THREE.Group();
      piv.rotation.y = pa;
      const pet = new THREE.Mesh(geos.lotusPetal, innerM);
      pet.position.set(0, 0.024, 0.012);
      pet.rotation.x = 0.36;
      pet.scale.set(0.76, 0.80, 1.0);
      piv.add(pet);
      flower.add(piv);
    }
    const core = new THREE.Mesh(geos.lotusCore, podM);
    core.position.y = 0.036;
    const stamens = new THREE.Mesh(geos.lotusStamen, centerMat);
    stamens.position.y = 0.044;
    flower.add(core, stamens);
    g.add(flower);
  }
  return g;
}

// Procedural colorful Koi Fish pattern texture (Kohaku, Sanke, Yamabuki, Pearl, Slate!)
function makeKoiPatternTex(
  base: string,
  spotA: string,
  spotB: string | null,
  maxAnisotropy: number
): THREE.CanvasTexture {
  return makeTex(
    128,
    64,
    (ctx) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = spotA;
      ctx.beginPath();
      ctx.ellipse(34, 24, 18, 12, 0.2, 0, Math.PI * 2);
      ctx.ellipse(72, 36, 20, 14, -0.3, 0, Math.PI * 2);
      ctx.ellipse(104, 28, 12, 9, 0.1, 0, Math.PI * 2);
      ctx.fill();
      if (spotB) {
        ctx.fillStyle = spotB;
        ctx.beginPath();
        ctx.ellipse(52, 42, 10, 7, 0.4, 0, Math.PI * 2);
        ctx.ellipse(88, 18, 9, 6, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Tiny dark eyes near nose (+x head)
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(116, 18, 3, 0, Math.PI * 2);
      ctx.arc(116, 46, 3, 0, Math.PI * 2);
      ctx.fill();
    },
    maxAnisotropy
  );
}

interface KoiSwimmer {
  root: THREE.Group;
  tail: THREE.Mesh;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
  dir: 1 | -1;
  baseY: number;
}

// Lush Instanced Rainbow Tulip Meadow (Image 1 — dense velvety 3-tulip clumps in just 2 draw calls!)
function populateTulipMeadows(parent: THREE.Group, enableShadows: boolean) {
  interface TulipClumpSpot {
    x: number;
    z: number;
    scale: number;
    rotY: number;
    tiltX: number;
    tiltZ: number;
    color: string;
  }

  const spots: TulipClumpSpot[] = [];
  const rnd = mulberry32(4041);

  const driftColor = (x: number, z: number, jitter: number): string => {
    const wave = Math.sin(x * 0.21 + z * 0.17) * 0.5 + 0.5;
    const band = (wave + jitter * 0.20 + Math.cos(x * 0.08 - z * 0.13) * 0.24 + 1) % 1;
    if (band < 0.22) return '#F9A8D4'; // Blush pastel pink
    if (band < 0.39) return '#E879F9'; // Orchid lavender-pink
    if (band < 0.54) return '#FFFDF7'; // Creamy ivory white
    if (band < 0.69) return '#FDE047'; // Sunny butter yellow
    if (band < 0.84) return '#EF4444'; // Velvety scarlet red
    if (band < 0.93) return '#FB923C'; // Apricot tangerine
    return '#C084FC'; // Soft lilac violet
  };

  // Curving stepping-stone path through South Tulip Meadow so players can stroll through!
  const isSouthPath = (x: number, z: number) => {
    const pz = 18.0 + Math.sin((x + 6) * 0.18) * 1.15;
    return Math.abs(z - pz) < 1.12;
  };

  // Adaptive density: still a full lush rainbow carpet on 2GB RAM phones with ~11x fewer triangles!
  const stepX = _scenicLowEnd ? 0.78 : 0.60;
  const stepZ = _scenicLowEnd ? 0.74 : 0.58;
  const clumpBoost = _scenicLowEnd ? 1.16 : 1.0;

  // 1) Grand South Rainbow Tulip Meadow (dense overlapping drifts, x: -18.8..18.0, z: 15.55..21.95)
  for (let gx = -18.7; gx <= 17.9; gx += stepX) {
    for (let gz = 15.65; gz <= 21.85; gz += stepZ) {
      const tx = gx + (rnd() - 0.5) * 0.28;
      const tz = gz + (rnd() - 0.5) * 0.26;
      if (isSouthPath(tx, tz)) continue;
      spots.push({
        x: tx,
        z: tz,
        scale: (0.88 + rnd() * 0.34) * clumpBoost,
        rotY: rnd() * Math.PI * 2,
        tiltX: (rnd() - 0.5) * 0.08,
        tiltZ: (rnd() - 0.5) * 0.08,
        color: driftColor(tx, tz, rnd() - 0.5),
      });
    }
  }

  // 2) West Garden Tulip Strip (framing West houses at x: -26.4..-24.2, z: -9.6..9.6)
  for (let gx = -26.3; gx <= -24.3; gx += stepX) {
    for (let gz = -9.5; gz <= 9.5; gz += stepZ) {
      const tx = gx + (rnd() - 0.5) * 0.24;
      const tz = gz + (rnd() - 0.5) * 0.24;
      spots.push({
        x: tx,
        z: tz,
        scale: (0.86 + rnd() * 0.30) * clumpBoost,
        rotY: rnd() * Math.PI * 2,
        tiltX: (rnd() - 0.5) * 0.08,
        tiltZ: (rnd() - 0.5) * 0.08,
        color: driftColor(tx + 8, tz, rnd() - 0.5),
      });
    }
  }

  // 3) Sakura Entrance Tulip Drifts (lush ribbons flanking North & South borders outside bollards!)
  const sakuraRows = _scenicLowEnd ? 2 : 3;
  for (let gx = 20.6; gx <= 34.4; gx += _scenicLowEnd ? 0.86 : 0.66) {
    for (const side of [-1, 1]) {
      for (let row = 0; row < sakuraRows; row++) {
        const tx = gx + (rnd() - 0.5) * 0.28;
        const cz = sakuraPathCenterZ(tx);
        const tz = cz + side * (5.60 + row * (_scenicLowEnd ? 0.72 : 0.56)) + (rnd() - 0.5) * 0.22;
        spots.push({
          x: tx,
          z: tz,
          scale: (0.88 + rnd() * 0.30) * clumpBoost,
          rotY: rnd() * Math.PI * 2,
          tiltX: (rnd() - 0.5) * 0.08,
          tiltZ: (rnd() - 0.5) * 0.08,
          color: side === -1 ? (row === 0 ? '#F9A8D4' : driftColor(tx, tz, rnd() - 0.5)) : driftColor(tx + 5, tz, rnd() - 0.5),
        });
      }
    }
  }

  // 4) North Meadow Tulip Accents flanking Gazebo Park & Flower Shop
  for (const [x0, x1, z0, z1] of [
    [-19.5, -12.0, -21.8, -16.8],
    [2.4, 8.2, -21.8, -17.2],
  ] as Array<[number, number, number, number]>) {
    for (let gx = x0; gx <= x1; gx += _scenicLowEnd ? 0.88 : 0.70) {
      for (let gz = z0; gz <= z1; gz += _scenicLowEnd ? 0.84 : 0.68) {
        if (rnd() < 0.14) continue;
        const tx = gx + (rnd() - 0.5) * 0.28;
        const tz = gz + (rnd() - 0.5) * 0.28;
        // Keep the new Health Clinic plaza & courtyard clear of overlapping tulips
        if (tx > -17.3 && tx < -10.2 && tz > -21.8 && tz < -16.0) continue;
        spots.push({
          x: tx,
          z: tz,
          scale: (0.86 + rnd() * 0.32) * clumpBoost,
          rotY: rnd() * Math.PI * 2,
          tiltX: (rnd() - 0.5) * 0.08,
          tiltZ: (rnd() - 0.5) * 0.08,
          color: driftColor(tx - 4, tz + 6, rnd() - 0.5),
        });
      }
    }
  }

  // Lightweight sculpted 6-sided tulip goblet (only 24 tris/cup vs 72 previously — smooth velvety look!)
  const makeTulipGobletGeo = (height: number, radius: number, ox: number, oy: number, oz: number, rx: number, rz: number) => {
    const ringSegs = 6;
    const rings = [
      { y: 0.0, r: radius * 0.28 },
      { y: height * 0.45, r: radius * 1.06 },
      { y: height * 1.0, r: radius * 0.80 },
    ];
    const verts: number[] = [];
    const uvs: number[] = [];
    const idxs: number[] = [];
    for (let ri = 0; ri < rings.length; ri++) {
      const rg = rings[ri];
      const v = ri / (rings.length - 1);
      for (let si = 0; si <= ringSegs; si++) {
        const u = si / ringSegs;
        const a = u * Math.PI * 2;
        const pr = rg.r * (ri === 2 && si % 2 === 0 ? 1.12 : 0.96);
        const py = rg.y + (ri === 2 && si % 2 === 0 ? height * 0.14 : 0);
        verts.push(Math.cos(a) * pr, py, Math.sin(a) * pr);
        uvs.push(u, v);
      }
    }
    const stride = ringSegs + 1;
    for (let ri = 0; ri < rings.length - 1; ri++) {
      for (let si = 0; si < ringSegs; si++) {
        const a = ri * stride + si;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idxs.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idxs);
    geo.computeVertexNormals();
    geo.rotateX(rx);
    geo.rotateZ(rz);
    geo.translate(ox, oy, oz);
    return geo;
  };

  // Build 1 luscious 3-tulip CLUMP (72 tris of blooms total — ~3x lighter & equally rich!)
  const bloomParts = [
    makeTulipGobletGeo(0.205, 0.095, 0.0, 0.30, 0.0, 0.05, -0.04),
    makeTulipGobletGeo(0.188, 0.086, 0.15, 0.25, 0.09, 0.12, -0.16),
    makeTulipGobletGeo(0.178, 0.082, -0.14, 0.235, -0.095, -0.13, 0.15),
  ];
  const clumpBloomGeo = mergeScenicBufferGeos(bloomParts);
  bloomParts.forEach((p) => p.dispose());

  // Ultra-lean stems + 3 broad curving sword leaves per clump (covers ground richly in ~24 tris!)
  const makeArchLeafGeo = (ang: number, len: number, width: number, tilt: number, ox: number, oz: number) => {
    const geo = new THREE.PlaneGeometry(width, len, 1, 2);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i) + len * 0.5;
      const t = py / len;
      const taper = t < 0.4 ? 0.72 + (t / 0.4) * 0.28 : Math.max(0.12, 1.0 - (t - 0.4) * 1.45);
      const archZ = t * t * len * tilt;
      pos.setXYZ(i, pos.getX(i) * taper, py * (0.94 - t * 0.16), archZ);
    }
    geo.computeVertexNormals();
    geo.rotateY(ang);
    geo.translate(ox, 0.0, oz);
    return geo;
  };
  const foliageParts: THREE.BufferGeometry[] = [];
  const stemSpecs: Array<[number, number, number, number, number]> = [
    [0.0, 0.33, 0.0, 0.03, -0.02],
    [0.15, 0.27, 0.09, 0.08, -0.11],
    [-0.14, 0.25, -0.095, -0.08, 0.10],
  ];
  for (const [sx, sh, sz, rx, rz] of stemSpecs) {
    const st = new THREE.CylinderGeometry(0.015, 0.020, sh, 3);
    st.translate(0, sh * 0.5, 0);
    st.rotateX(rx);
    st.rotateZ(rz);
    st.translate(sx * 0.55, 0, sz * 0.55);
    foliageParts.push(st);
  }
  foliageParts.push(
    makeArchLeafGeo(0.3, 0.38, 0.145, 0.56, 0.02, 0.01),
    makeArchLeafGeo(2.4, 0.35, 0.140, 0.60, -0.03, 0.02),
    makeArchLeafGeo(4.5, 0.34, 0.138, 0.55, 0.02, -0.03)
  );
  const clumpFoliageGeo = mergeScenicBufferGeos(foliageParts);
  foliageParts.forEach((p) => p.dispose());

  // Compact painted tulip petal gradient texture (64x64 uses 16KB VRAM!)
  const petalCanvas = document.createElement('canvas');
  petalCanvas.width = 64;
  petalCanvas.height = 64;
  const pCtx = petalCanvas.getContext('2d')!;
  const pGrad = pCtx.createLinearGradient(0, 64, 0, 0);
  pGrad.addColorStop(0.0, '#7B746E');
  pGrad.addColorStop(0.28, '#CCC4C0');
  pGrad.addColorStop(0.68, '#F5F2F0');
  pGrad.addColorStop(1.0, '#FFFFFF');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 64, 64);
  for (let p = 0; p < 6; p++) {
    const px = (p / 6) * 64;
    pCtx.fillStyle = 'rgba(0,0,0,0.14)';
    pCtx.fillRect(px, 0, 1, 64);
    pCtx.fillStyle = 'rgba(255,255,255,0.24)';
    pCtx.fillRect(px + 4, 0, 2, 64);
  }
  const petalTex = new THREE.CanvasTexture(petalCanvas);
  petalTex.colorSpace = THREE.SRGBColorSpace;
  petalTex.wrapS = THREE.RepeatWrapping;

  const foliageMat = new THREE.MeshLambertMaterial({ color: '#3B9E44', side: THREE.DoubleSide });
  const bloomMat = new THREE.MeshLambertMaterial({ color: '#FFFFFF', map: petalTex, side: THREE.DoubleSide });

  // Split instanced tulips into 5 spatial chunks sharing 1 geometry & material pair so Three.js
  // frustum-culls off-screen tulip zones automatically instead of rendering the whole map every frame!
  const chunks: TulipClumpSpot[][] = [[], [], [], [], []];
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    if (s.x < -21.5) chunks[2].push(s); // West Garden Strip
    else if (s.x > 19.0) chunks[3].push(s); // Sakura Entrance Borders
    else if (s.z < 0) chunks[4].push(s); // North Meadow Accents
    else if (s.x < 0) chunks[0].push(s); // South-West Meadow
    else chunks[1].push(s); // South-East Meadow
  }

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  for (const list of chunks) {
    if (list.length === 0) continue;
    const foliageInst = new THREE.InstancedMesh(clumpFoliageGeo, foliageMat, list.length);
    const bloomInst = new THREE.InstancedMesh(clumpBloomGeo, bloomMat, list.length);
    foliageInst.castShadow = false;
    foliageInst.receiveShadow = enableShadows;
    bloomInst.castShadow = false;
    bloomInst.receiveShadow = enableShadows;
    foliageInst.userData.noBatch = true;
    bloomInst.userData.noBatch = true;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      dummy.position.set(s.x, 0.004, s.z);
      dummy.rotation.set(s.tiltX, s.rotY, s.tiltZ);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      foliageInst.setMatrixAt(i, dummy.matrix);
      bloomInst.setMatrixAt(i, dummy.matrix);
      cTmp.set(s.color);
      bloomInst.setColorAt(i, cTmp);
    }
    foliageInst.instanceMatrix.needsUpdate = true;
    bloomInst.instanceMatrix.needsUpdate = true;
    if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
    foliageInst.computeBoundingSphere();
    bloomInst.computeBoundingSphere();
    parent.add(foliageInst, bloomInst);
  }

  // Cream stepping stones winding gracefully through South Tulip Meadow
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#F3EBDC', roughness: 0.84 });
  const stoneGeo = new THREE.CylinderGeometry(0.46, 0.50, 0.05, 10);
  const stepXs: number[] = [];
  for (let sx = -18.0; sx <= 17.5; sx += 1.45) stepXs.push(sx);
  const stepInst = new THREE.InstancedMesh(stoneGeo, stoneMat, stepXs.length);
  stepXs.forEach((sx, i) => {
    const sz = 18.0 + Math.sin((sx + 6) * 0.18) * 1.15;
    dummy.position.set(sx, 0.02, sz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(1.12 + (i % 2) * 0.12, 1, 0.92 + ((i + 1) % 2) * 0.12);
    dummy.updateMatrix();
    stepInst.setMatrixAt(i, dummy.matrix);
  });
  stepInst.instanceMatrix.needsUpdate = true;
  stepInst.computeBoundingSphere();
  stepInst.receiveShadow = enableShadows;
  parent.add(stepInst);

  // Charming low white picket border along the North edge of South Tulip Meadow
  const picketMat = new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.62 });
  const postGeo = new THREE.BoxGeometry(0.08, 0.44, 0.08);
  const railGeo = new THREE.BoxGeometry(1.42, 0.055, 0.035);
  const postPositions: number[] = [];
  for (let px = -18.6; px <= 17.8; px += 1.4) {
    // Leave clean walkways at West Blvd, West NS, Center NS, East NS, and East Blvd
    if (Math.abs(px) < 1.9 || Math.abs(px + 8.8) < 1.4 || Math.abs(px - 8.8) < 1.4) continue;
    postPositions.push(px);
  }
  const postInst = new THREE.InstancedMesh(postGeo, picketMat, postPositions.length);
  postPositions.forEach((px, i) => {
    dummy.position.set(px, 0.22, 15.22);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    postInst.setMatrixAt(i, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  parent.add(postInst);

  // Connect adjacent posts with top & bottom rails
  const railMatrices: THREE.Matrix4[] = [];
  for (let i = 0; i < postPositions.length - 1; i++) {
    if (postPositions[i + 1] - postPositions[i] > 1.6) continue;
    const mx = (postPositions[i] + postPositions[i + 1]) * 0.5;
    for (const ry of [0.16, 0.34]) {
      dummy.position.set(mx, ry, 15.22);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      railMatrices.push(dummy.matrix.clone());
    }
  }
  if (railMatrices.length > 0) {
    const railInst = new THREE.InstancedMesh(railGeo, picketMat, railMatrices.length);
    railMatrices.forEach((m, i) => railInst.setMatrixAt(i, m));
    railInst.instanceMatrix.needsUpdate = true;
    railInst.computeBoundingSphere();
    parent.add(railInst);
  }
}

// Waterfront Sandpit Playground (Image 7 — wrought-iron fence, red monkey bars, seesaw, spring-riders & corner planters!)
function buildLakesidePlayground(
  enableShadows: boolean
): { group: THREE.Group; seesawBeam: THREE.Group } {
  const g = new THREE.Group();
  const sandMat = new THREE.MeshStandardMaterial({ color: '#E8B36D', roughness: 0.94 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#DFD6C5', roughness: 0.80 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.58 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.38, metalness: 0.18 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#D98C45', roughness: 0.68 });
  const tealMat = new THREE.MeshStandardMaterial({ color: '#0EA5E9', roughness: 0.42 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#C26D4A', roughness: 0.82 });
  const pineMat = new THREE.MeshStandardMaterial({ color: '#2F7D43', roughness: 0.86 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6E482E', roughness: 0.88 });
  const lampGlow = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FBBF24',
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  // Soft grass lawn pad + raised warm golden sandpit bordered by pale stone curb
  const sand = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.055, 5.2), sandMat);
  sand.position.y = 0.028;
  sand.receiveShadow = enableShadows;
  g.add(sand);
  const edgeW = 10.9;
  const edgeD = 5.5;
  for (const ez of [-edgeD * 0.5, edgeD * 0.5]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(edgeW, 0.09, 0.24), rimMat);
    curb.position.set(0, 0.045, ez);
    g.add(curb);
  }
  for (const ex of [-edgeW * 0.5, edgeW * 0.5]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, edgeD), rimMat);
    curb.position.set(ex, 0.045, 0);
    g.add(curb);
  }

  // Low dark wrought-iron perimeter fence with wide North walkway opening toward the lake!
  const addFenceSpan = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const seg = new THREE.Group();
    seg.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    seg.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    for (const ry of [0.16, 0.54]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.04), ironMat);
      rail.position.y = ry;
      seg.add(rail);
    }
    const posts = Math.max(2, Math.round(len / 0.48));
    for (let i = 0; i <= posts; i++) {
      const px = -len * 0.5 + (i / posts) * len;
      const isMain = i === 0 || i === posts || i % 4 === 0;
      const h = isMain ? 0.66 : 0.56;
      const post = new THREE.Mesh(new THREE.BoxGeometry(isMain ? 0.055 : 0.028, h, isMain ? 0.055 : 0.028), ironMat);
      post.position.set(px, h * 0.5, 0);
      seg.add(post);
    }
    g.add(seg);
  };
  addFenceSpan(-5.5, 2.85, 5.5, 2.85);   // South fence
  addFenceSpan(-5.5, -2.85, -5.5, 2.85); // West fence
  addFenceSpan(5.5, -2.85, 5.5, 2.85);   // East fence
  addFenceSpan(-5.5, -2.85, -1.5, -2.85); // North-West fence (leaving wide 3m entrance!)
  addFenceSpan(1.5, -2.85, 5.5, -2.85);   // North-East fence

  // Bright Red Climbing Monkey Bars (Image 7 hero prop!)
  const bars = new THREE.Group();
  bars.position.set(-3.05, 0.05, -0.85);
  bars.castShadow = enableShadows;
  for (const bx of [-1.05, 1.05]) {
    for (const bz of [-0.52, 0.52]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 1.48, 8), redMat);
      leg.position.set(bx, 0.74, bz);
      leg.castShadow = enableShadows;
      bars.add(leg);
    }
    const sideTop = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 1.08, 8), redMat);
    sideTop.rotation.x = Math.PI / 2;
    sideTop.position.set(bx, 1.48, 0);
    bars.add(sideTop);
    for (const ry of [0.36, 0.72, 1.08]) {
      const rungSide = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.08, 8), redMat);
      rungSide.rotation.x = Math.PI / 2;
      rungSide.position.set(bx, ry, 0);
      bars.add(rungSide);
    }
  }
  for (const bz of [-0.52, 0.52]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.16, 8), redMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 1.48, bz);
    bars.add(rail);
  }
  for (let i = -3; i <= 3; i++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.06, 8), redMat);
    rung.rotation.x = Math.PI / 2;
    rung.position.set(i * 0.28, 1.48, 0);
    bars.add(rung);
  }
  g.add(bars);

  // Cute Rocking Seesaw (Image 7!)
  const pivotBase = new THREE.Group();
  pivotBase.position.set(1.55, 0.05, 0.85);
  const fLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.34, 8), tealMat);
  fLegL.position.set(0, 0.16, -0.14);
  const fLegR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.34, 8), tealMat);
  fLegR.position.set(0, 0.16, 0.14);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), ironMat);
  axle.rotation.x = Math.PI / 2;
  axle.position.y = 0.29;
  pivotBase.add(fLegL, fLegR, axle);
  const seesawBeam = new THREE.Group();
  seesawBeam.userData.noBatch = true;
  seesawBeam.position.y = 0.31;
  const plank = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.065, 0.26), woodMat);
  plank.castShadow = enableShadows;
  seesawBeam.add(plank);
  for (const hx of [-0.88, 0.88]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12, Math.PI), tealMat);
    handle.position.set(hx, 0.08, 0);
    seesawBeam.add(handle);
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 10), redMat);
    cushion.position.set(hx * 1.12, 0.045, 0);
    seesawBeam.add(cushion);
  }
  pivotBase.add(seesawBeam);
  g.add(pivotBase);

  // Two detailed, symmetrically aligned spring-rider horses (facing South walkway!)
  const horseConfigs = [
    { x: 2.38, coat: '#D97706', mane: '#FFFBEB', saddle: '#EF4444' },
    { x: 3.78, coat: '#FFFDF7', mane: '#F472B6', saddle: '#0EA5E9' },
  ];
  for (const hc of horseConfigs) {
    const rider = new THREE.Group();
    rider.position.set(hc.x, 0.05, -1.25);
    rider.rotation.y = Math.PI * 0.5;
    const coatMat = new THREE.MeshStandardMaterial({ color: hc.coat, roughness: 0.44 });
    const maneMat = new THREE.MeshStandardMaterial({ color: hc.mane, roughness: 0.55 });
    const saddleMat = new THREE.MeshStandardMaterial({ color: hc.saddle, roughness: 0.42 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.7 });

    // Concrete base plate + coiled metal spring stack
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 12), rimMat);
    basePlate.position.y = 0.015;
    rider.add(basePlate);
    for (let c = 0; c < 4; c++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 6, 12), ironMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.055 + c * 0.048;
      rider.add(coil);
    }
    // Sculpted horse body + chest + saddle + foot pegs
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.28, 6, 10), coatMat);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.34;
    body.castShadow = enableShadows;
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.24), saddleMat);
    saddle.position.set(-0.02, 0.44, 0);
    const footPeg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 6), ironMat);
    footPeg.rotation.x = Math.PI / 2;
    footPeg.position.set(0.08, 0.26, 0);
    // Neck, head, snout, pointed ears, eyes, mane & tail
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.088, 0.22, 8), coatMat);
    neck.position.set(0.18, 0.47, 0);
    neck.rotation.z = -0.36;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), coatMat);
    head.scale.set(1.18, 0.92, 0.85);
    head.position.set(0.25, 0.58, 0);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.11, 8), maneMat);
    muzzle.rotation.z = Math.PI / 2 + 0.18;
    muzzle.position.set(0.35, 0.555, 0);
    for (const ez of [-0.042, 0.042]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.065, 5), coatMat);
      ear.position.set(0.21, 0.675, ez);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 5), darkMat);
      eye.position.set(0.29, 0.605, ez * 1.65);
      rider.add(ear, eye);
    }
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 6), ironMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0.16, 0.54, 0);
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.036), maneMat);
    mane.position.set(0.14, 0.52, 0);
    mane.rotation.z = -0.36;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.20, 7), maneMat);
    tail.position.set(-0.26, 0.34, 0);
    tail.rotation.z = 1.9;
    rider.add(body, saddle, footPeg, neck, head, muzzle, handle, mane, tail);
    g.add(rider);
  }

  // Static sculpted Sandcastle (lâu đài cát) + bucket & shovel in South sandpit!
  const castle = new THREE.Group();
  castle.position.set(-0.35, 0.055, 1.48);
  const castleSandMat = new THREE.MeshStandardMaterial({ color: '#E2B474', roughness: 0.92 });
  const castleDarkMat = new THREE.MeshStandardMaterial({ color: '#B8894E', roughness: 0.95 });
  const flagMat = new THREE.MeshStandardMaterial({ color: '#EF4444', side: THREE.DoubleSide });
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.72), castleSandMat);
  cBase.position.y = 0.07;
  const cKeep = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.36), castleSandMat);
  cKeep.position.y = 0.26;
  const cDoor = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 0.04), castleDarkMat);
  cDoor.position.set(0, 0.09, 0.35);
  castle.add(cBase, cKeep, cDoor);
  for (const [tx, tz] of [[-0.36, -0.30], [0.36, -0.30], [-0.36, 0.30], [0.36, 0.30]]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, 0.42, 10), castleSandMat);
    tower.position.set(tx, 0.21, tz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.14, 10), castleDarkMat);
    roof.position.set(tx, 0.49, tz);
    castle.add(tower, roof);
  }
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5), ironMat);
  flagPole.position.set(0, 0.54, 0);
  const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 3), flagMat);
  pennant.rotation.z = -Math.PI / 2;
  pennant.position.set(0.06, 0.62, 0);
  castle.add(flagPole, pennant);
  // Colorful sand bucket & tiny shovel beside castle
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.072, 0.16, 10), tealMat);
  bucket.position.set(0.68, 0.08, 0.16);
  const shovel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.018), redMat);
  shovel.position.set(0.84, 0.09, 0.22);
  shovel.rotation.z = 0.55;
  castle.add(bucket, shovel);
  g.add(castle);

  // Static Playing-Card House (lâu đài xếp bài) resting on a neat low play mat!
  const cardHouse = new THREE.Group();
  cardHouse.position.set(-0.68, 0.058, -1.28);
  const matBoard = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.025, 0.72), new THREE.MeshStandardMaterial({ color: '#FDF2F8', roughness: 0.72 }));
  matBoard.position.y = 0.012;
  cardHouse.add(matBoard);
  const cardFrontA = new THREE.MeshStandardMaterial({ color: '#FFFDF9', roughness: 0.5, side: THREE.DoubleSide });
  const cardBackRed = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.48, side: THREE.DoubleSide });
  const cardBackBlue = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.48, side: THREE.DoubleSide });
  const addCardPair = (px: number, py: number, mat: THREE.Material) => {
    const cL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.22, 0.15), mat);
    cL.position.set(px - 0.062, py, 0);
    cL.rotation.z = -0.34;
    const cR = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.22, 0.15), cardFrontA);
    cR.position.set(px + 0.062, py, 0);
    cR.rotation.z = 0.34;
    cardHouse.add(cL, cR);
  };
  // Tier 1: 3 triangles + flat bridge cards
  addCardPair(-0.28, 0.12, cardBackRed);
  addCardPair(0.0, 0.12, cardBackBlue);
  addCardPair(0.28, 0.12, cardBackRed);
  for (const bx of [-0.14, 0.14]) {
    const flat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.008, 0.15), cardFrontA);
    flat.position.set(bx, 0.225, 0);
    cardHouse.add(flat);
  }
  // Tier 2: 2 triangles + flat bridge card
  addCardPair(-0.14, 0.33, cardBackBlue);
  addCardPair(0.14, 0.33, cardBackRed);
  const flatTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.008, 0.15), cardFrontA);
  flatTop.position.set(0, 0.435, 0);
  cardHouse.add(flatTop);
  // Tier 3: crown peak!
  addCardPair(0.0, 0.54, cardBackRed);
  g.add(cardHouse);

  // 4 Brick Circular Corner Flower Planters overflowing with detailed 5-petal rosettes & leaves!
  const flCols = ['#F97316', '#FDE047', '#F472B6', '#FFFFFF'];
  const leafGeo = new THREE.ConeGeometry(0.055, 0.16, 4);
  leafGeo.rotateX(Math.PI * 0.42);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#2F853B', roughness: 0.72 });
  const petalGeo = new THREE.CircleGeometry(0.042, 7);
  const centerGeo = new THREE.SphereGeometry(0.022, 6, 5);
  const centerMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.5 });

  for (const [px, pz] of [
    [-4.85, 2.25],
    [4.85, 2.25],
    [-4.85, -2.25],
    [4.85, -2.25],
  ]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.34, 16), brickMat);
    pot.position.set(px, 0.17, pz);
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.036, 7, 18), brickMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.set(px, 0.335, pz);
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 0.04, 14),
      new THREE.MeshStandardMaterial({ color: '#4A3525', roughness: 0.94 })
    );
    soil.position.set(px, 0.34, pz);
    g.add(pot, potRim, soil);

    for (let lf = 0; lf < 10; lf++) {
      const la = (lf / 10) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(px + Math.cos(la) * 0.24, 0.39, pz + Math.sin(la) * 0.24);
      leaf.rotation.y = -la + Math.PI / 2;
      g.add(leaf);
    }
    for (let f = 0; f < 9; f++) {
      const a = (f / 9) * Math.PI * 2;
      const r = f === 0 ? 0 : 0.17 + (f % 2) * 0.12;
      const fg = new THREE.Group();
      fg.position.set(px + Math.cos(a) * r, 0.43 + (f % 2) * 0.045, pz + Math.sin(a) * r);
      const pm = new THREE.MeshStandardMaterial({ color: flCols[f % flCols.length], roughness: 0.52, side: THREE.DoubleSide });
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(petalGeo, pm);
        pet.rotation.x = -Math.PI * 0.4;
        pet.position.set(Math.cos(pa) * 0.036, 0, Math.sin(pa) * 0.036);
        fg.add(pet);
      }
      fg.add(new THREE.Mesh(centerGeo, centerMat));
      g.add(fg);
    }
  }

  // 2 Warm Park Lantern Posts + 2 Tiered Conifer Trees framing Playground edges (Image 7!)
  for (const lx of [-2.0, 2.0]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.06, 2.15, 8), ironMat);
    pole.position.set(lx, 1.075, -2.85);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.12, 4), ironMat);
    cap.position.set(lx, 2.34, -2.85);
    cap.rotation.y = Math.PI / 4;
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), lampGlow);
    bulb.position.set(lx, 2.18, -2.85);
    g.add(pole, cap, bulb);
  }
  for (const tx of [-6.15, 6.15]) {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, -1.2);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 8), trunkMat);
    tr.position.y = 0.45;
    tGroup.add(tr);
    for (let tier = 0; tier < 3; tier++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05 - tier * 0.24, 1.25, 8), pineMat);
      cone.position.y = 1.25 + tier * 0.68;
      cone.castShadow = enableShadows;
      tGroup.add(cone);
    }
    g.add(tGroup);
  }

  return { group: g, seesawBeam };
}

// Natural Multi-Stone River Boulder Cluster with Pebbles
function buildNaturalBoulderCluster(
  seed: number,
  rockMat: THREE.Material,
  mossyRockMat: THREE.Material,
  pebbleMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const geos = getShoreFloraGeos();
  const rnd = mulberry32(seed);
  const main = buildSmoothBoulder(0.34 + rnd() * 0.12, 0.18 + rnd() * 0.06, 0.28 + rnd() * 0.1, rockMat, seed);
  main.position.y = 0.01;
  main.rotation.y = rnd() * Math.PI;
  g.add(main);

  const sub1 = buildSmoothBoulder(0.18 + rnd() * 0.06, 0.12 + rnd() * 0.05, 0.16 + rnd() * 0.05, mossyRockMat, seed + 3);
  sub1.position.set(0.28 + rnd() * 0.1, 0.0, 0.14 + (rnd() - 0.5) * 0.12);
  sub1.rotation.y = rnd() * Math.PI;
  g.add(sub1);

  if (rnd() > 0.35) {
    const sub2 = buildSmoothBoulder(0.14 + rnd() * 0.05, 0.09 + rnd() * 0.03, 0.12 + rnd() * 0.04, pebbleMat, seed + 7);
    sub2.position.set(-0.24 - rnd() * 0.08, 0.0, 0.12 + (rnd() - 0.5) * 0.14);
    g.add(sub2);
  }
  for (let p = 0; p < 3; p++) {
    const pa = rnd() * Math.PI * 2;
    const pr = 0.28 + rnd() * 0.18;
    const psz = 0.05 + rnd() * 0.03;
    const peb = new THREE.Mesh(geos.pebble, pebbleMat);
    peb.scale.set(psz * 1.2, psz * 0.55, psz * 0.95);
    peb.position.set(Math.cos(pa) * pr, 0.015, Math.sin(pa) * pr);
    g.add(peb);
  }
  return g;
}

// Low Delicate Layered Flowering Shrub (Sim-scaled 0.22-0.30m tall!)
function buildDelicateShoreShrub(
  seed: number,
  leafMatA: THREE.Material,
  leafMatB: THREE.Material,
  flowerMat: THREE.Material,
  withFlowers: boolean
): THREE.Group {
  const g = new THREE.Group();
  const geos = getShoreFloraGeos();
  const rnd = mulberry32(seed);
  const lobes = 4;
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2 + rnd() * 0.5;
    const r = i === 0 ? 0.145 : 0.1 + rnd() * 0.045;
    const lobe = new THREE.Mesh(geos.shrubLobe, i % 2 === 0 ? leafMatA : leafMatB);
    const ox = i === 0 ? 0 : Math.cos(a) * 0.12;
    const oz = i === 0 ? 0 : Math.sin(a) * 0.1;
    lobe.scale.set(r * 1.2, r * 0.72, r * 1.1);
    lobe.position.set(ox, r * 0.58, oz);
    g.add(lobe);
  }
  if (withFlowers) {
    for (let f = 0; f < 6; f++) {
      const fa = (f / 6) * Math.PI * 2 + rnd() * 0.4;
      const fr = 0.07 + rnd() * 0.12;
      const fl = new THREE.Mesh(geos.shrubFlower, flowerMat);
      fl.position.set(Math.cos(fa) * fr, 0.17 + rnd() * 0.06, Math.sin(fa) * fr);
      g.add(fl);
    }
  }
  return g;
}

// Cute Yellow Mini Trampoline (Image 8bb440cc signature park prop!)
function buildYellowTrampoline(enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 });
  const matDark = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.35, metalness: 0.65 });

  const pad = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.13, 12, 32), padMat);
  pad.rotation.x = Math.PI / 2;
  pad.position.y = 0.34;
  pad.castShadow = enableShadows;
  const bounce = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.05, 28), matDark);
  bounce.position.y = 0.33;
  g.add(pad, bounce);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 8), metalMat);
    leg.position.set(Math.cos(a) * 0.86, 0.17, Math.sin(a) * 0.86);
    g.add(leg);
  }
  return g;
}

// Cute Lakeside Menu Chalkboard (Image 8bb440cc right edge!)
function buildLakesideChalkboard(maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8C522B', roughness: 0.82 });
  const boardTex = makeTex(
    256,
    384,
    (ctx) => {
      ctx.fillStyle = '#1E4631';
      ctx.fillRect(0, 0, 256, 384);
      ctx.strokeStyle = '#9C6235';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 242, 370);
      ctx.fillStyle = '#FEF9C3';
      ctx.font = `800 32px ${VN_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('HỒ LỚN', 128, 56);
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(34, 78);
      ctx.lineTo(222, 78);
      ctx.stroke();
      ctx.font = `700 22px ${VN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ['Trà Chanh', 'Cà Phê Sữa', 'Kem Dâu Tươi', 'Picnic Chiều', 'Ngắm Cầu Gỗ'].forEach((t, i) => {
        ctx.fillText(t, 128, 126 + i * 44);
      });
    },
    maxAnisotropy
  );
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.96, 0.06),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.72 })
  );
  panel.position.y = 0.66;
  panel.rotation.x = -0.14;
  for (const sx of [-0.28, 0.28]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.06), woodMat);
    leg.position.set(sx, 0.24, 0.08);
    g.add(leg);
  }
  g.add(panel);
  return g;
}

// Sculpted Terraced Terracotta Cliffs with Rounded Soft Grassy Caps (Image 3 & Image 4!)
function buildRoundedCliffMound(
  x: number,
  z: number,
  rx: number,
  rz: number,
  h: number,
  cliffMat: THREE.Material,
  grassCapMat: THREE.Material,
  seed: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const tiers = 2;
  for (let t = 0; t < tiers; t++) {
    const sc = 1 - t * 0.28;
    const th = h * (t === 0 ? 0.62 : 0.48);
    const baseY = t === 0 ? th * 0.45 : h * 0.62 + th * 0.35;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(rx * sc * 0.9, rx * sc * 1.06, th, 14),
      cliffMat
    );
    body.scale.set(1, 1, rz / rx);
    body.position.set((t === 1 ? (seed % 2 === 0 ? 0.55 : -0.55) : 0), baseY, 0);
    body.rotation.y = seed * 0.4 + t * 0.5;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(rx * sc * 0.96, rx * sc * 0.98, 0.38, 14),
      grassCapMat
    );
    cap.scale.set(1, 1, rz / rx);
    cap.position.set(body.position.x, baseY + th * 0.5 + 0.08, 0);
    cap.rotation.y = body.rotation.y;
    g.add(body, cap);
  }
  return g;
}

export interface ScenicOutskirtsHandle {
  group: THREE.Group;
  lampGlowMeshes: THREE.Mesh[];
  bridgeDeckMeshes: THREE.Object3D[];
  waterTex: THREE.CanvasTexture;
  updateFrame: (
    elapsed: number,
    dt: number,
    focusX?: number,
    focusZ?: number,
    camX?: number,
    camZ?: number,
    frustum?: THREE.Frustum
  ) => void;
  dispose: () => void;
}

export function buildScenicOutskirts(
  maxAnisotropy: number,
  enableShadows: boolean,
  sharedTrees: SharedTreeAssets,
  registerBenchInteractable: (
    obj: THREE.Object3D,
    id: string,
    title: string,
    subtitle: string,
    seatX: number,
    seatZ: number,
    seatY: number,
    yaw: number,
    approachX: number,
    approachZ: number
  ) => void
): ScenicOutskirtsHandle {
  const group = new THREE.Group();
  const lampGlowMeshes: THREE.Mesh[] = [];
  const bridgeDeckMeshes: THREE.Object3D[] = [];

  const poleMat = new THREE.MeshStandardMaterial({ color: '#4E3422', roughness: 0.62, metalness: 0.22 });
  const woodBridgeMat = new THREE.MeshStandardMaterial({ color: '#BF7842', roughness: 0.74 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#6E4223', roughness: 0.8 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#B4B0A8', roughness: 0.86 });
  const rockMat = new THREE.MeshStandardMaterial({ color: '#786E62', roughness: 0.88 });
  const cliffMat = new THREE.MeshStandardMaterial({ color: '#C98B5B', roughness: 0.9 });
  const grassCapMat = new THREE.MeshStandardMaterial({ color: '#53C45E', roughness: 0.86 });
  const bankSandMat = new THREE.MeshStandardMaterial({ color: '#C79B68', roughness: 0.92, side: THREE.DoubleSide });

  const heartPinkGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFF0F6',
    emissive: '#F472B6',
    emissiveIntensity: 0.9,
    roughness: 0.18,
  });
  const heartWarmGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FDE047',
    emissiveIntensity: 0.98,
    roughness: 0.18,
  });

  // =========================================================================
  // 1. VIBRANT MEADOW TERRAIN WITH A REAL ELLIPTICAL LAKE HOLE CUT OUT!
  //    Using THREE.Shape in (x, -z) rotated -PI/2 around X -> world (x, 0, z)!
  // =========================================================================
  const meadowTex = makeTex(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = '#55CC56';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 64; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#6ED960' : '#43B850';
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.arc((i * 89) % 512, (i * 137) % 512, 26 + (i % 4) * 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 16; i++) {
        const dx = (i * 113 + 31) % 512;
        const dy = (i * 197 + 53) % 512;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(dx, dy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy,
    1,
    1
  );
  // World-space tiling scale on ShapeGeometry UVs (which are raw world units!)
  meadowTex.wrapS = THREE.RepeatWrapping;
  meadowTex.wrapT = THREE.RepeatWrapping;
  meadowTex.repeat.set(0.14, 0.14);

  const meadowShape = new THREE.Shape();
  // Counter-clockwise outer bounds in (x, -z): x from 16.4 to 88, z from -32 to +32 (so -z: -32..32)
  meadowShape.moveTo(16.4, -32);
  meadowShape.lineTo(88, -32);
  meadowShape.lineTo(88, 32);
  meadowShape.lineTo(16.4, 32);
  meadowShape.closePath();

  // Clockwise elliptical lake cutout hole centered at (LAKE_CENTER_X, -LAKE_CENTER_Z)!
  const holePath = new THREE.Path();
  const hSegs = 64;
  for (let i = 0; i <= hSegs; i++) {
    const a = (i / hSegs) * Math.PI * 2;
    const hx = LAKE_CENTER_X + Math.cos(a) * LAKE_RX;
    const hy = -LAKE_CENTER_Z + Math.sin(a) * LAKE_RZ;
    if (i === 0) holePath.moveTo(hx, hy);
    else holePath.lineTo(hx, hy);
  }
  meadowShape.holes.push(holePath);

  const meadowGeo = new THREE.ShapeGeometry(meadowShape, 12);
  const meadow = new THREE.Mesh(
    meadowGeo,
    new THREE.MeshStandardMaterial({ map: meadowTex, roughness: 0.92 })
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = 0.008;
  meadow.receiveShadow = enableShadows;
  group.add(meadow);

  // =========================================================================
  // 2. SUNKEN CRYSTAL-TURQUOISE LAKE, SANDY BED & SCULPTED 3D SHORELINE BANK
  // =========================================================================
  // Sandy turquoise submerged bed
  const lakeBed = new THREE.Mesh(
    new THREE.CircleGeometry(1, 56),
    new THREE.MeshStandardMaterial({ color: '#1A7F99', roughness: 0.95 })
  );
  lakeBed.rotation.x = -Math.PI / 2;
  lakeBed.scale.set(LAKE_RX + 0.5, LAKE_RZ + 0.5, 1);
  lakeBed.position.set(LAKE_CENTER_X, -0.62, LAKE_CENTER_Z);
  group.add(lakeBed);

  // Sloped 3D shoreline embankment wall dropping smoothly from y=+0.012 down to y=-0.62!
  const bankSegs = 64;
  const bankPositions: number[] = [];
  const bankIndices: number[] = [];
  for (let i = 0; i <= bankSegs; i++) {
    const a = (i / bankSegs) * Math.PI * 2;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    // Top rim slightly overlapping meadow lip, bottom flaring inward below water
    const tx = LAKE_CENTER_X + cos * (LAKE_RX + 0.06);
    const tz = LAKE_CENTER_Z + sin * (LAKE_RZ + 0.06);
    const bx = LAKE_CENTER_X + cos * (LAKE_RX - 0.58);
    const bz = LAKE_CENTER_Z + sin * (LAKE_RZ - 0.58);
    bankPositions.push(tx, 0.012, tz, bx, -0.62, bz);
    if (i < bankSegs) {
      const k = i * 2;
      bankIndices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const bankGeo = new THREE.BufferGeometry();
  bankGeo.setAttribute('position', new THREE.Float32BufferAttribute(bankPositions, 3));
  bankGeo.setIndex(bankIndices);
  bankGeo.computeVertexNormals();
  const bankMesh = new THREE.Mesh(bankGeo, bankSandMat);
  bankMesh.receiveShadow = enableShadows;
  group.add(bankMesh);

  // Shimmering animated crystal-blue lake water (Image 8bb440cc exact turquoise sheen!)
  const waterTex = makeTex(
    512,
    512,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, '#1FB6DE');
      grad.addColorStop(0.45, '#3AD1F2');
      grad.addColorStop(0.75, '#25BFE6');
      grad.addColorStop(1, '#189BC4');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 48; i++) {
        const y = (i * 19 + 7) % 512;
        const x = (i * 73 + 13) % 512;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 28, y - 7, x + 58, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < 36; i++) {
        ctx.beginPath();
        ctx.ellipse((i * 97) % 512, (i * 131) % 512, 18, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy,
    3,
    3
  );
  const lakeWater = new THREE.Mesh(
    new THREE.CircleGeometry(1, 56),
    new THREE.MeshStandardMaterial({
      map: waterTex,
      roughness: 0.14,
      metalness: 0.14,
      emissive: '#38BDF8',
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.92,
    })
  );
  lakeWater.rotation.x = -Math.PI / 2;
  lakeWater.scale.set(LAKE_RX + 0.08, LAKE_RZ + 0.08, 1);
  lakeWater.position.set(LAKE_CENTER_X, LAKE_WATER_Y, LAKE_CENTER_Z);
  group.add(lakeWater);

  // Delicate sunlit turquoise foam rim hugging the waterline
  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(0.93, 0.995, 56),
    new THREE.MeshBasicMaterial({
      color: '#CCF7FF',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.scale.set(LAKE_RX, LAKE_RZ, 1);
  foamRing.position.set(LAKE_CENTER_X, LAKE_WATER_Y + 0.012, LAKE_CENTER_Z);
  group.add(foamRing);

  // =========================================================================
  // 3. WINDING CREAM-YELLOW SANDY SAKURA PATH (FIXED +Y NORMALS + SOFT EDGES!)
  // =========================================================================
  const sandEdgeTex = makeTex(
    256,
    256,
    (ctx) => {
      // Feathered horizontal gradient across V so borders blend softly onto green grass!
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, 'rgba(232, 223, 158, 0.0)');
      grad.addColorStop(0.14, 'rgba(232, 223, 158, 0.85)');
      grad.addColorStop(0.28, 'rgba(238, 228, 162, 1.0)');
      grad.addColorStop(0.5, 'rgba(245, 236, 178, 1.0)');
      grad.addColorStop(0.72, 'rgba(238, 228, 162, 1.0)');
      grad.addColorStop(0.86, 'rgba(232, 223, 158, 0.85)');
      grad.addColorStop(1.0, 'rgba(232, 223, 158, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      // Warm sandy speckles
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,215,0.65)' : 'rgba(208,195,124,0.55)';
        ctx.beginPath();
        ctx.arc((i * 53) % 256, 36 + ((i * 97) % 184), 3 + (i % 4) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle scattered fallen pink sakura petals
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251,207,232,0.85)' : 'rgba(249,168,212,0.75)';
        ctx.beginPath();
        ctx.ellipse((i * 71 + 19) % 256, 32 + ((i * 113) % 192), 4.5, 2.8, i * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy
  );
  sandEdgeTex.wrapS = THREE.RepeatWrapping;
  sandEdgeTex.wrapT = THREE.ClampToEdgeWrapping;
  sandEdgeTex.repeat.set(5, 1);

  const sandPathMat = new THREE.MeshStandardMaterial({
    map: sandEdgeTex,
    roughness: 0.94,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  // Winding ribbon from Town Avenue edge (x=16.2) cleanly up to West Bridge abutment (x=37.45)
  const pathSegs = 44;
  const pathPositions: number[] = [];
  const pathUvs: number[] = [];
  const pathIndices: number[] = [];
  for (let i = 0; i <= pathSegs; i++) {
    const t = i / pathSegs;
    const x = 16.2 + t * (37.45 - 16.2);
    const cz = sakuraPathCenterZ(x);
    const hw = 2.05 + Math.sin(t * Math.PI * 5) * 0.18;
    // v0 (north edge), v1 (south edge)
    pathPositions.push(x, 0.022, cz - hw, x, 0.022, cz + hw);
    pathUvs.push(t, 0, t, 1);
    if (i < pathSegs) {
      const a = i * 2;
      // FIXED +Y UPWARD WINDING: (v0 -> v1 -> v2) and (v1 -> v3 -> v2)
      pathIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const pathGeo = new THREE.BufferGeometry();
  pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(pathPositions, 3));
  pathGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pathUvs, 2));
  pathGeo.setIndex(pathIndices);
  pathGeo.computeVertexNormals();
  const pathMesh = new THREE.Mesh(pathGeo, sandPathMat);
  pathMesh.receiveShadow = enableShadows;
  group.add(pathMesh);

  // Seamless full sandy lakeside promenade ring connecting West Bridge -> North -> East Bridge 2 Plaza -> South -> West!
  const loopSegs = 72;
  const loopPos: number[] = [];
  const loopUv: number[] = [];
  const loopIdx: number[] = [];
  for (let i = 0; i <= loopSegs; i++) {
    const t = i / loopSegs;
    const a = t * Math.PI * 2;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const xIn = LAKE_CENTER_X + cos * (LAKE_RX + 0.18);
    const zIn = LAKE_CENTER_Z + sin * (LAKE_RZ + 0.18);
    const xOut = LAKE_CENTER_X + cos * (LAKE_RX + 2.2);
    const zOut = LAKE_CENTER_Z + sin * (LAKE_RZ + 2.2);
    loopPos.push(xIn, 0.018, zIn, xOut, 0.018, zOut);
    loopUv.push(t * 6, 0, t * 6, 1);
    if (i < loopSegs) {
      const k = i * 2;
      loopIdx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const loopGeo = new THREE.BufferGeometry();
  loopGeo.setAttribute('position', new THREE.Float32BufferAttribute(loopPos, 3));
  loopGeo.setAttribute('uv', new THREE.Float32BufferAttribute(loopUv, 2));
  loopGeo.setIndex(loopIdx);
  loopGeo.computeVertexNormals();
  const loopMesh = new THREE.Mesh(
    loopGeo,
    new THREE.MeshStandardMaterial({
      color: '#E5DC9F',
      roughness: 0.94,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  loopMesh.receiveShadow = enableShadows;
  group.add(loopMesh);

  // Smooth cream stone overlook terrace at the East end of Bridge 2 (giving Bridge 2 a clear purpose!)
  const eastTerrace = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.08, 6.4),
    new THREE.MeshStandardMaterial({ color: '#EAE1CC', roughness: 0.82 })
  );
  eastTerrace.position.set(61.5, 0.01, -0.2);
  eastTerrace.receiveShadow = enableShadows;
  group.add(eastTerrace);

  // =========================================================================
  // 4. SYMMETRICAL HEART STREETLAMPS & OVERHEAD FESTOON FAIRY LIGHTS (Image 3!)
  // =========================================================================
  const lampXs = [19.0, 22.8, 26.6, 30.4, 34.2];
  const cableMat = new THREE.MeshStandardMaterial({ color: '#4A3121', roughness: 0.72 });
  const festoonBulbPts: THREE.Vector3[] = [];
  for (const lx of lampXs) {
    const cz = sakuraPathCenterZ(lx);
    const zN = cz - 2.38;
    const zS = cz + 2.38;
    const lampN = buildHeartStreetlamp(heartWarmGlowMat, poleMat);
    lampN.position.set(lx, 0, zN);
    const lampS = buildHeartStreetlamp(heartWarmGlowMat, poleMat);
    lampS.position.set(lx, 0, zS);
    group.add(lampN, lampS);

    // Overhead gentle sagging festoon cable directly between the matching pair!
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 3.44, zN),
      new THREE.Vector3(lx, 3.04, cz),
      new THREE.Vector3(lx, 3.44, zS),
    ]);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.017, 6, false), cableMat);
    group.add(wire);
    for (let b = 1; b <= 7; b++) {
      const pt = curve.getPoint(b / 8);
      festoonBulbPts.push(new THREE.Vector3(pt.x, pt.y - 0.075, pt.z));
    }
  }
  // Batch all 35 festoon bulbs into 1 single InstancedMesh draw call!
  if (festoonBulbPts.length > 0) {
    const bulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const bulbInst = new THREE.InstancedMesh(bulbGeo, heartWarmGlowMat, festoonBulbPts.length);
    const bDummy = new THREE.Object3D();
    festoonBulbPts.forEach((pt, i) => {
      bDummy.position.copy(pt);
      bDummy.updateMatrix();
      bulbInst.setMatrixAt(i, bDummy.matrix);
    });
    bulbInst.instanceMatrix.needsUpdate = true;
    bulbInst.computeBoundingSphere();
    group.add(bulbInst);
  }

  // Symmetrical pink heart bollard lamps lining outer grassy edges of Sakura avenue
  for (const bx of [20.9, 24.7, 28.5, 32.3]) {
    const cz = sakuraPathCenterZ(bx);
    for (const sz of [-1, 1]) {
      // Leave clean space for the Sakura Bus Stop shelter at (20.9, -3.15)
      if (bx === 20.9 && sz === -1) continue;
      const hb = buildHeartBollard(heartPinkGlowMat, poleMat);
      hb.position.set(bx, 0, cz + sz * 3.18);
      group.add(hb);
      const stone = buildSmoothBoulder(0.42, 0.24, 0.34, rockMat, bx + sz * 7);
      stone.position.set(bx + 0.55, 0.04, cz + sz * 3.65);
      group.add(stone);
    }
  }

  // =========================================================================
  // 5. LUSH ZERO-EGG CHERRY BLOSSOM TREES LINING THE WINDING PATH (INSTANCED!)
  // =========================================================================
  const heroSakuraXs = [18.4, 21.8, 25.2, 28.6, 32.0, 35.0];
  const sakuraPlacements: TreePlacement[] = [];
  heroSakuraXs.forEach((sx, i) => {
    const cz = sakuraPathCenterZ(sx);
    // Front avenue rows (push tree at x=21.8 north behind the Sakura Bus Stop shelter so zero roof overlap!)
    sakuraPlacements.push({
      x: sx,
      z: i === 1 ? cz - 6.0 : cz - 4.35 - (i % 2) * 0.35,
      scale: i === 1 ? 0.96 : 1.06 + (i % 2) * 0.14,
      rotY: i * 1.1,
      castShadow: enableShadows,
    });
    sakuraPlacements.push({
      x: sx + 0.4,
      z: cz + 4.35 + ((i + 1) % 2) * 0.35,
      scale: 1.08 + ((i + 1) % 2) * 0.14,
      rotY: i * 1.4 + 0.5,
      castShadow: enableShadows,
    });
    // Second-row valley backdrop sakura grove (skip i===5 so no trunk pierces the lakeside drink kiosk roof!)
    sakuraPlacements.push({
      x: sx - 0.5,
      z: cz - 7.8,
      scale: 1.24 + (i % 3) * 0.08,
      rotY: i * 0.9,
      castShadow: false,
    });
    if (i !== 5) {
      sakuraPlacements.push({
        x: sx + 0.5,
        z: cz + 7.8,
        scale: 1.22 + (i % 2) * 0.1,
        rotY: i * 1.3 + 0.7,
        castShadow: false,
      });
    }
  });
  populateOrganicTreeForest(group, sakuraPlacements, sharedTrees, 'sakura', enableShadows);

  // Rounded organic terracotta cliffs with grassy caps framing Sakura Valley (cleared East of Ring Blvd!)
  for (let i = 0; i < 6; i++) {
    const cx = 21.4 + i * 3.0;
    group.add(buildRoundedCliffMound(cx, -12.6, 3.1, 2.1, 3.6 + (i % 3) * 1.1, cliffMat, grassCapMat, i + 1));
    group.add(buildRoundedCliffMound(cx + 0.4, 12.6, 3.1, 2.1, 3.4 + ((i + 1) % 3) * 1.1, cliffMat, grassCapMat, i + 7));
  }

  // Gentle falling pink sakura petals drifting smoothly along the corridor (distance-culled!)
  const petalCount = _scenicLowEnd ? 72 : 140;
  const petalPositions = new Float32Array(petalCount * 3);
  const petalPhases = new Float32Array(petalCount);
  const petalRand = mulberry32(888);
  for (let i = 0; i < petalCount; i++) {
    petalPositions[i * 3] = 17.5 + petalRand() * 19.0;
    petalPositions[i * 3 + 1] = 0.35 + petalRand() * 5.0;
    petalPositions[i * 3 + 2] = -7.2 + petalRand() * 14.4;
    petalPhases[i] = petalRand() * Math.PI * 2;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPositions, 3));
  const petalMat = new THREE.PointsMaterial({
    color: '#FFD4E8',
    size: 0.16,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const petalPoints = new THREE.Points(petalGeo, petalMat);
  group.add(petalPoints);

  // =========================================================================
  // 6. CENTRAL ISLAND & WHITE PERGOLA PAVILION
  // =========================================================================
  const islandWall = new THREE.Mesh(
    new THREE.CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 0.55, 0.72, 40),
    new THREE.MeshStandardMaterial({ color: '#BFA074', roughness: 0.9 })
  );
  islandWall.position.set(LAKE_CENTER_X, -0.31, LAKE_CENTER_Z);
  group.add(islandWall);

  const islandLawn = new THREE.Mesh(
    new THREE.CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 0.08, 0.12, 40),
    new THREE.MeshStandardMaterial({ color: '#61D45B', roughness: 0.88 })
  );
  islandLawn.position.set(LAKE_CENTER_X, 0.02, LAKE_CENTER_Z);
  islandLawn.receiveShadow = enableShadows;
  group.add(islandLawn);

  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.48, 2.54, 0.12, 28),
    new THREE.MeshStandardMaterial({ color: '#F5F0E6', roughness: 0.76 })
  );
  deck.position.set(LAKE_CENTER_X, 0.1, LAKE_CENTER_Z);
  deck.receiveShadow = enableShadows;
  group.add(deck);

  const whiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.42 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#E8BE5E', roughness: 0.34, metalness: 0.52 });
  const vineStemMat = new THREE.MeshStandardMaterial({ color: '#2F7D3B', roughness: 0.82 });
  const vinePinkMat = new THREE.MeshStandardMaterial({ color: '#F9A8D4', roughness: 0.58 });
  const vineLavenderMat = new THREE.MeshStandardMaterial({ color: '#D8B4FE', roughness: 0.58 });
  const vineWhiteMat = new THREE.MeshStandardMaterial({ color: '#FFFBEB', roughness: 0.55 });
  const potMat = new THREE.MeshStandardMaterial({ color: '#C67D52', roughness: 0.82 });
  const pergGroup = new THREE.Group();
  pergGroup.position.set(LAKE_CENTER_X, 0.145, LAKE_CENTER_Z - 0.55);

  const colCoords: Array<[number, number]> = [
    [-1.42, -0.95],
    [1.42, -0.95],
    [-1.42, 0.85],
    [1.42, 0.85],
  ];
  for (const [px, pz] of colCoords) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.26), whiteMat);
    plinth.position.set(px, 0.08, pz);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.98, 0.16), whiteMat);
    col.position.set(px, 1.07, pz);
    col.castShadow = enableShadows;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.24), whiteMat);
    cap.position.set(px, 2.04, pz);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.2), goldTrimMat);
    goldBand.position.set(px, 1.98, pz);
    pergGroup.add(plinth, col, cap, goldBand);
  }

  // Open slatted pergola roof beams (airy sunlight instead of solid white box slab!)
  for (const pz of [-0.95, 0.85]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.14, 0.18), whiteMat);
    beam.position.set(0, 2.13, pz);
    pergGroup.add(beam);
  }
  for (const px of [-1.42, 1.42]) {
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 2.42), whiteMat);
    sideBeam.position.set(px, 2.13, -0.05);
    pergGroup.add(sideBeam);
  }
  for (let i = -5; i <= 5; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.07, 2.58), whiteMat);
    slat.position.set(i * 0.31, 2.23, -0.05);
    slat.castShadow = enableShadows;
    pergGroup.add(slat);
  }
  for (let j = -2; j <= 2; j++) {
    const purlin = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 0.055), whiteMat);
    purlin.position.set(0, 2.28, -0.05 + j * 0.48);
    pergGroup.add(purlin);
  }

  // Cascading wisteria/bougainvillea floral vine trellis across roof & columns
  const blossomMats = [vinePinkMat, vineLavenderMat, vineWhiteMat];
  for (let i = 0; i < 9; i++) {
    const vx = -1.45 + i * 0.36;
    const vz = -0.82 + (i % 3) * 0.72;
    const card = new THREE.Mesh(
      sharedTrees.leafCardGeo,
      i % 2 === 0 ? sharedTrees.leafMatBright : sharedTrees.leafMatMid
    );
    card.position.set(vx, 2.34, vz);
    card.rotation.set(-Math.PI / 2 + (i % 2 === 0 ? 0.12 : -0.14), i * 0.8, 0);
    card.scale.set(0.46, 0.42, 0.46);
    pergGroup.add(card);
    for (let f = 0; f < 4; f++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 6, 5),
        blossomMats[(i + f) % blossomMats.length]
      );
      fl.position.set(
        vx + Math.cos(f * 1.6) * 0.18,
        2.32 + (f % 2) * 0.04,
        vz + Math.sin(f * 1.6) * 0.16
      );
      pergGroup.add(fl);
    }
  }
  // Trailing floral garlands draping across front eaves & spiraling down front pillars
  for (let d = 0; d < 7; d++) {
    const gx = -1.28 + d * 0.43;
    const hangLen = 0.24 + (d % 3) * 0.14;
    const trail = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(gx, 2.18, 0.96),
          new THREE.Vector3(gx + (d % 2 === 0 ? 0.04 : -0.04), 2.18 - hangLen * 0.55, 1.0),
          new THREE.Vector3(gx, 2.18 - hangLen, 0.98),
        ]),
        6,
        0.014,
        5,
        false
      ),
      vineStemMat
    );
    pergGroup.add(trail);
    for (let k = 0; k < 3; k++) {
      const bl = new THREE.Mesh(
        new THREE.SphereGeometry(0.048 - k * 0.008, 6, 5),
        blossomMats[(d + k) % blossomMats.length]
      );
      bl.position.set(gx, 2.12 - k * (hangLen * 0.34), 0.99);
      pergGroup.add(bl);
    }
  }
  for (const sx of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const a = t * Math.PI * 2.5;
      pts.push(new THREE.Vector3(sx * 1.42 + Math.cos(a) * 0.115, 0.25 + t * 1.85, 0.85 + Math.sin(a) * 0.115));
    }
    const climber = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.018, 5, false), vineStemMat);
    pergGroup.add(climber);
    for (let s = 1; s < 12; s += 2) {
      const pt = pts[s];
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 5), blossomMats[s % blossomMats.length]);
      bl.position.copy(pt);
      pergGroup.add(bl);
    }
  }

  // Warm fairy light swag across front and back pergola beams
  const pergWireMat = new THREE.MeshStandardMaterial({ color: '#5A4634', roughness: 0.7 });
  const pergBulbPts: THREE.Vector3[] = [];
  for (const lz of [0.95, -0.95]) {
    const swag = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.38, 2.02, lz),
      new THREE.Vector3(0, 1.84, lz),
      new THREE.Vector3(1.38, 2.02, lz),
    ]);
    pergGroup.add(new THREE.Mesh(new THREE.TubeGeometry(swag, 16, 0.011, 5, false), pergWireMat));
    for (let b = 1; b <= 7; b++) {
      const bp = swag.getPoint(b / 8);
      pergBulbPts.push(new THREE.Vector3(bp.x, bp.y - 0.036, bp.z));
    }
  }
  if (pergBulbPts.length > 0) {
    const pBulbGeo = new THREE.SphereGeometry(0.036, 7, 7);
    const pBulbInst = new THREE.InstancedMesh(pBulbGeo, heartWarmGlowMat, pergBulbPts.length);
    const pbDummy = new THREE.Object3D();
    pergBulbPts.forEach((pt, i) => {
      pbDummy.position.copy(pt);
      pbDummy.updateMatrix();
      pBulbInst.setMatrixAt(i, pbDummy.matrix);
    });
    pBulbInst.instanceMatrix.needsUpdate = true;
    pBulbInst.computeBoundingSphere();
    pergGroup.add(pBulbInst);
  }

  // 2 hanging flower baskets flanking the entrance
  for (const bx of [-0.95, 0.95]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 5), pergWireMat);
    chain.position.set(bx, 1.88, 0.85);
    const basket = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.14, 10), potMat);
    basket.rotation.x = Math.PI;
    basket.position.set(bx, 1.66, 0.85);
    const tuft = buildDelicateShoreShrub(
      bx > 0 ? 901 : 902,
      sharedTrees.leafMatBright,
      sharedTrees.leafMatMid,
      bx > 0 ? vinePinkMat : vineLavenderMat,
      true
    );
    tuft.scale.setScalar(0.82);
    tuft.position.set(bx, 1.68, 0.85);
    pergGroup.add(chain, basket, tuft);
  }

  // 2 terracotta corner flower pots beside front pillars
  for (const px of [-1.14, 1.14]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.22, 12), potMat);
    pot.position.set(px, 0.11, 0.72);
    const flBush = buildDelicateShoreShrub(
      px > 0 ? 911 : 912,
      sharedTrees.leafMatBright,
      sharedTrees.leafMatMid,
      vinePinkMat,
      true
    );
    flBush.scale.setScalar(0.75);
    flBush.position.set(px, 0.18, 0.72);
    pergGroup.add(pot, flBush);
  }

  // Sleek modern white-marble & oak island tea/cake lounge table beside the pergola bench!
  const teaGroup = new THREE.Group();
  teaGroup.position.set(0.95, 0, -0.25);
  const teaGoldRimMat = new THREE.MeshStandardMaterial({ color: '#D4A53A', roughness: 0.28, metalness: 0.72 });
  const oakLegMat = new THREE.MeshStandardMaterial({ color: '#B07D4F', roughness: 0.62 });
  const creamCakeMat = new THREE.MeshStandardMaterial({ color: '#FFFBEB', roughness: 0.55 });
  const berryMat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.4 });
  const teaAmberMat = new THREE.MeshStandardMaterial({ color: '#B46927', roughness: 0.2 });

  const tblRim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.34, 0.028, 22), teaGoldRimMat);
  tblRim.position.y = 0.355;
  const teaTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.032, 22), whiteMat);
  teaTbl.position.y = 0.362;
  teaTbl.castShadow = enableShadows;
  teaGroup.add(tblRim, teaTbl);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.36, 8), oakLegMat);
    leg.position.set(Math.cos(a) * 0.16, 0.18, Math.sin(a) * 0.16);
    leg.rotation.z = Math.cos(a) * 0.18;
    leg.rotation.x = -Math.sin(a) * 0.18;
    teaGroup.add(leg);
  }
  // 2-tier brass cake stand with frosted strawberry cake!
  const standStem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.24, 8), teaGoldRimMat);
  standStem.position.set(-0.08, 0.49, -0.06);
  const plateLo = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.01, 16), whiteMat);
  plateLo.position.set(-0.08, 0.42, -0.06);
  const cakeLo = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.048, 14), creamCakeMat);
  cakeLo.position.set(-0.08, 0.45, -0.06);
  const plateHi = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.01, 14), whiteMat);
  plateHi.position.set(-0.08, 0.56, -0.06);
  const cakeHi = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 12), vinePinkMat);
  cakeHi.position.set(-0.08, 0.585, -0.06);
  const berry = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), berryMat);
  berry.position.set(-0.08, 0.618, -0.06);
  teaGroup.add(standStem, plateLo, cakeLo, plateHi, cakeHi, berry);

  // Sculpted pastel teapot + 2 teacups on saucers
  const potBody = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), vinePinkMat);
  potBody.scale.set(1.06, 0.84, 1.06);
  potBody.position.set(0.11, 0.42, -0.07);
  const potLid = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.014, 10), whiteMat);
  potLid.position.set(0.11, 0.468, -0.07);
  const potSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.048, 7), whiteMat);
  potSpout.rotation.z = 0.82;
  potSpout.position.set(0.052, 0.43, -0.07);
  teaGroup.add(potBody, potLid, potSpout);
  for (const [cx, cz] of [[0.03, 0.13], [0.16, 0.08]]) {
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.03, 0.009, 12), whiteMat);
    saucer.position.set(cx, 0.383, cz);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.034, 10), whiteMat);
    cup.position.set(cx, 0.402, cz);
    const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.004, 10), teaAmberMat);
    tea.position.set(cx, 0.418, cz);
    teaGroup.add(saucer, cup, tea);
  }
  pergGroup.add(teaGroup);

  const islandBench = buildLakesideBench(woodBridgeMat, darkWoodMat, enableShadows);
  islandBench.position.set(0, 0, -0.45);
  pergGroup.add(islandBench);
  registerBenchInteractable(
    islandBench,
    'island-bench',
    'Chòi Nghỉ Giữa Hồ',
    'Ngồi thư giãn giữa ốc đảo xanh mát giữa lòng hồ lớn',
    LAKE_CENTER_X,
    LAKE_CENTER_Z - 1.0,
    0.39,
    0,
    LAKE_CENTER_X,
    LAKE_CENTER_Z - 0.15
  );
  group.add(pergGroup);

  // Cute organic shade tree on Island West-South corner
  const islandTree = buildOrganicParkTree(sharedTrees, 0.82, 202, enableShadows);
  islandTree.position.set(46.2, 0.04, 1.9);
  group.add(islandTree);

  // =========================================================================
  // 7. BOTH WALKABLE ARCHED WOODEN FOOTBRIDGES (West -> Island -> East Terrace!)
  // =========================================================================
  group.add(
    buildArchedWoodenBridge(
      WEST_BRIDGE_X0,
      WEST_BRIDGE_X1,
      BRIDGE_Z,
      BRIDGE_HALF_WIDTH,
      0.92,
      woodBridgeMat,
      darkWoodMat,
      stoneMat,
      enableShadows,
      bridgeDeckMeshes
    )
  );
  group.add(
    buildArchedWoodenBridge(
      EAST_BRIDGE_X0,
      EAST_BRIDGE_X1,
      BRIDGE_Z,
      BRIDGE_HALF_WIDTH,
      0.92,
      woodBridgeMat,
      darkWoodMat,
      stoneMat,
      enableShadows,
      bridgeDeckMeshes
    )
  );

  // =========================================================================
  // 8. SHORELINE BENCHES (FACING LAKE CENTER!) + COASTAL REFRESHMENT KIOSK
  // =========================================================================
  const westYaw = Math.atan2(LAKE_CENTER_X - 36.2, LAKE_CENTER_Z - 3.35);
  const westBench = buildLakesideBench(woodBridgeMat, darkWoodMat, enableShadows);
  westBench.position.set(36.2, 0.015, 3.35);
  westBench.rotation.y = westYaw;
  group.add(westBench);
  registerBenchInteractable(
    westBench,
    'lake-bench-west',
    'Ghế Gỗ Bờ Hồ Lớn',
    'Ngồi hóng gió ngắm cầu gỗ & mặt hồ xanh biếc',
    36.2,
    3.35,
    0.245,
    westYaw,
    36.2 + Math.sin(westYaw) * 0.92,
    3.35 + Math.cos(westYaw) * 0.92
  );

  const northYaw = Math.atan2(LAKE_CENTER_X - 42.2, LAKE_CENTER_Z - -12.6);
  const northBench = buildLakesideBench(woodBridgeMat, darkWoodMat, enableShadows);
  northBench.position.set(42.2, 0.015, -12.6);
  northBench.rotation.y = northYaw;
  group.add(northBench);
  registerBenchInteractable(
    northBench,
    'lake-bench-north',
    'Ghế Gỗ Bờ Hồ Bắc',
    'Góc yên bình ngắm đảo giữa hồ và hàng cây xanh',
    42.2,
    -12.6,
    0.245,
    northYaw,
    42.2 + Math.sin(northYaw) * 0.92,
    -12.6 + Math.cos(northYaw) * 0.92
  );

  // East Bridge destination bench aligned neatly toward lake center!
  const eastYaw = Math.atan2(LAKE_CENTER_X - 61.6, LAKE_CENTER_Z - 2.35);
  const eastBench = buildLakesideBench(woodBridgeMat, darkWoodMat, enableShadows);
  eastBench.position.set(61.6, 0.045, 2.35);
  eastBench.rotation.y = eastYaw;
  group.add(eastBench);
  registerBenchInteractable(
    eastBench,
    'lake-bench-east',
    'Ghế Gỗ Bến Đông Hồ Lớn',
    'Nghỉ chân ngắm hoàng hôn trên cầu ván gỗ bên bờ Đông',
    61.6,
    2.35,
    0.275,
    eastYaw,
    61.6 + Math.sin(eastYaw) * 0.92,
    2.35 + Math.cos(eastYaw) * 0.92
  );

  // Coastal beach-style refreshment kiosk + menu + Vietnamese plastic cafe table & chairs!
  const kiosk = buildCoastalRefreshmentKiosk(enableShadows, maxAnisotropy);
  kiosk.position.set(36.3, 0.012, 7.65);
  kiosk.rotation.y = Math.atan2(LAKE_CENTER_X - 36.3, LAKE_CENTER_Z - 7.65);
  group.add(kiosk);

  // =========================================================================
  // 9. EVENLY SPACED HEART BOLLARDS, BROADLEAF PLANTS, BOULDERS & BLOOMING BUSHES
  // =========================================================================
  const bushMat = new THREE.MeshStandardMaterial({ color: '#45B84B', roughness: 0.84 });
  const pinkFlowerMat = new THREE.MeshStandardMaterial({ color: '#F9A8D4', roughness: 0.6 });
  const whiteFlowerMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55 });

  // 10 evenly spaced glowing cream-yellow heart bollards cleanly ringing the outer shoreline bank!
  const bollardCount = 10;
  for (let i = 0; i < bollardCount; i++) {
    const a = (i / bollardCount) * Math.PI * 2 + 0.25;
    const bx = LAKE_CENTER_X + Math.cos(a) * (LAKE_RX + 0.72);
    const bz = LAKE_CENTER_Z + Math.sin(a) * (LAKE_RZ + 0.72);
    if (Math.abs(bz - BRIDGE_Z) < 1.8 && (bx < 40 || bx > 56)) continue;
    const hb = buildHeartBollard(heartWarmGlowMat, poleMat);
    hb.position.set(bx, 0.01, bz);
    group.add(hb);
  }
  // 2 matching heart bollards welcoming guests onto the Central Island deck
  for (const ix of [46.25, 50.75]) {
    const ihb = buildHeartBollard(heartWarmGlowMat, poleMat);
    ihb.position.set(ix, 0.06, -1.9);
    group.add(ihb);
  }

  // Delicate Sim-scaled boulder clusters, reeds/cattails, grass tufts, shrubs & floating lily pads
  const mossyRockMat = new THREE.MeshStandardMaterial({ color: '#6E7C64', roughness: 0.9 });
  const pebbleMat = new THREE.MeshStandardMaterial({ color: '#9A8F82', roughness: 0.86 });
  const reedMat = new THREE.MeshStandardMaterial({ color: '#3F8E47', roughness: 0.78 });
  const cattailTipMat = new THREE.MeshStandardMaterial({ color: '#6D4325', roughness: 0.88 });
  const grassBrightMat = new THREE.MeshStandardMaterial({ color: '#4AC454', roughness: 0.82 });
  const grassDeepMat = new THREE.MeshStandardMaterial({ color: '#2F9B47', roughness: 0.84 });
  const lilyPadMat = new THREE.MeshStandardMaterial({ color: '#3B9E52', roughness: 0.56, side: THREE.DoubleSide });
  const lotusPinkMat = new THREE.MeshStandardMaterial({ color: '#F9A8D4', roughness: 0.48 });
  const lotusWhiteMat = new THREE.MeshStandardMaterial({ color: '#FFFDF7', roughness: 0.48 });
  const lotusGoldMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.5 });

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const bx = LAKE_CENTER_X + Math.cos(a) * (LAKE_RX + 0.34);
    const bz = LAKE_CENTER_Z + Math.sin(a) * (LAKE_RZ + 0.34);
    // Keep bridge approaches, lakeside kiosk terrace & East terrace clear!
    if (Math.abs(bz - BRIDGE_Z) < 2.35 && (bx < 40 || bx > 56)) continue;
    if (Math.hypot(bx - 36.3, bz - 7.65) < 3.6) continue;

    // Natural multi-stone boulder + pebble clusters alternating with reeds
    if (i % 2 === 0) {
      const cluster = buildNaturalBoulderCluster(500 + i * 7, rockMat, mossyRockMat, pebbleMat);
      cluster.position.set(bx, 0.01, bz);
      cluster.rotation.y = i * 0.92;
      group.add(cluster);
    } else {
      const reeds = buildLakesideReedClump(600 + i * 5, reedMat, cattailTipMat);
      reeds.position.set(
        LAKE_CENTER_X + Math.cos(a) * (LAKE_RX - 0.12),
        LAKE_WATER_Y + 0.02,
        LAKE_CENTER_Z + Math.sin(a) * (LAKE_RZ - 0.12)
      );
      group.add(reeds);
    }

    // Dainty grass tufts nestled along shoreline
    const tuft = buildGrassTuft(700 + i * 3, grassBrightMat, grassDeepMat);
    tuft.position.set(
      bx + Math.cos(a + 0.25) * 0.38,
      0.01,
      bz + Math.sin(a + 0.25) * 0.38
    );
    group.add(tuft);

    // Properly Sim-scaled broadleaf plant accent (0.44-0.56 instead of towering!)
    if (i % 4 === 0) {
      const plant = buildBroadleafPlant(0.44 + (i % 3) * 0.06);
      plant.position.set(bx + Math.cos(a + 0.32) * 0.56, 0.01, bz + Math.sin(a + 0.32) * 0.56);
      plant.rotation.y = i * 1.3;
      group.add(plant);
    }

    // Delicate layered flowering shrubs (0.22-0.30m tall — much smaller than the Sim!)
    const fMat = i % 3 === 0 ? pinkFlowerMat : whiteFlowerMat;
    const shrub = buildDelicateShoreShrub(800 + i * 11, bushMat, grassDeepMat, fMat, i % 2 === 1);
    shrub.position.set(bx + Math.cos(a - 0.28) * 0.62, 0.01, bz + Math.sin(a - 0.28) * 0.62);
    shrub.rotation.y = i * 1.1;
    group.add(shrub);
  }

  // Aquatic floating veined lily pads & lush 3-tier sculpted lotus blossoms!
  const shoreGeos = getShoreFloraGeos();
  const lilyPadVeinedMat = new THREE.MeshStandardMaterial({ map: shoreGeos.lilyPadTex, roughness: 0.52, side: THREE.DoubleSide });
  const lilyPadOliveMat = new THREE.MeshStandardMaterial({ map: shoreGeos.lilyPadTex, color: '#D4EB82', roughness: 0.54, side: THREE.DoubleSide });
  const lilyCount = 20;
  for (let i = 0; i < lilyCount; i++) {
    const a = (i / lilyCount) * Math.PI * 2 + 0.14;
    const ringFrac = 0.52 + (i % 4) * 0.10;
    const lx = LAKE_CENTER_X + Math.cos(a) * (LAKE_RX * ringFrac);
    const lz = LAKE_CENTER_Z + Math.sin(a) * (LAKE_RZ * ringFrac);
    if (Math.hypot(lx - LAKE_CENTER_X, lz - LAKE_CENTER_Z) < ISLAND_RADIUS + 1.15) continue;
    if (Math.abs(lz - BRIDGE_Z) < 1.35 && (lx < 44.5 || lx > 52.5)) continue;

    const lily = buildWaterLilyCluster(
      950 + i * 13,
      lilyPadVeinedMat,
      lilyPadOliveMat,
      i % 2 === 0,
      lotusGoldMat,
      i % 2 === 0 || i % 3 === 0
    );
    lily.position.set(lx, LAKE_WATER_Y + 0.018, lz);
    group.add(lily);
  }

  // Gracefully swimming colorful Koi Fish school gliding beneath both arched bridges (Image 2!)
  const koiTextures = [
    makeKoiPatternTex('#FFFDF9', '#EA580C', null, maxAnisotropy),           // Kohaku orange-white
    makeKoiPatternTex('#FFFDF9', '#DC2626', '#1F2937', maxAnisotropy),      // Sanke tricolor
    makeKoiPatternTex('#FACC15', '#F97316', null, maxAnisotropy),           // Yamabuki golden
    makeKoiPatternTex('#E2E8F0', '#94A3B8', '#EF4444', maxAnisotropy),      // Platinum pearl
    makeKoiPatternTex('#475569', '#F97316', '#1E293B', maxAnisotropy),      // Slate charcoal koi
  ];
  const koiMats = koiTextures.map((tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34 }));
  const koiBodyGeo = new THREE.SphereGeometry(0.11, 10, 8);
  koiBodyGeo.scale(2.15, 0.72, 0.88);
  const koiTailGeo = new THREE.ConeGeometry(0.11, 0.24, 4);
  koiTailGeo.scale(0.32, 1.0, 0.9);
  koiTailGeo.rotateZ(Math.PI / 2);
  koiTailGeo.translate(-0.11, 0, 0);
  const koiFinGeo = new THREE.ConeGeometry(0.055, 0.14, 4);
  koiFinGeo.scale(0.28, 1.0, 0.6);
  koiFinGeo.rotateX(Math.PI / 2);
  const koiFinMat = new THREE.MeshStandardMaterial({ color: '#FFF7ED', roughness: 0.4, transparent: true, opacity: 0.86 });

  const koiSwimmers: KoiSwimmer[] = [];
  for (let k = 0; k < 18; k++) {
    const kRoot = new THREE.Group();
    const body = new THREE.Mesh(koiBodyGeo, koiMats[k % koiMats.length]);
    const tail = new THREE.Mesh(koiTailGeo, koiFinMat);
    tail.position.set(-0.22, 0, 0);
    const finL = new THREE.Mesh(koiFinGeo, koiFinMat);
    finL.position.set(0.06, -0.02, 0.09);
    finL.rotation.z = -0.35;
    const finR = new THREE.Mesh(koiFinGeo, koiFinMat);
    finR.position.set(0.06, -0.02, -0.09);
    finR.rotation.z = -0.35;
    finR.rotation.x = Math.PI;
    kRoot.add(body, tail, finL, finR);
    const kScale = 0.78 + (k % 4) * 0.14;
    kRoot.scale.setScalar(kScale);
    kRoot.userData.noBatch = true;
    group.add(kRoot);
    koiSwimmers.push({
      root: kRoot,
      tail,
      radiusX: ISLAND_RADIUS + 1.35 + (k % 5) * 0.98,
      radiusZ: ISLAND_RADIUS + 1.65 + (k % 5) * 1.04,
      speed: 0.11 + (k % 4) * 0.032,
      phase: (k / 18) * Math.PI * 2,
      dir: k % 2 === 0 ? 1 : -1,
      baseY: LAKE_WATER_Y - 0.10 - (k % 3) * 0.035,
    });
  }

  // Delicate shoreline reeds peeking around the Central Island bank
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    const ix = LAKE_CENTER_X + Math.cos(a) * (ISLAND_RADIUS + 0.18);
    const iz = LAKE_CENTER_Z + Math.sin(a) * (ISLAND_RADIUS + 0.18);
    if (Math.abs(iz - BRIDGE_Z) < 1.9) continue;
    const iReed = buildLakesideReedClump(1100 + i * 9, reedMat, cattailTipMat);
    iReed.scale.setScalar(0.85);
    iReed.position.set(ix, LAKE_WATER_Y + 0.02, iz);
    group.add(iReed);
  }

  // Lush giant zero-egg green deciduous shade trees encircling the Grand Lake Park + Island (INSTANCED!)
  const lakeTrees: Array<[number, number, number]> = [
    [35.0, -5.8, 1.18],
    [33.2, 11.2, 1.18],
    [39.8, -14.2, 1.28],
    [45.8, -14.8, 1.24],
    [52.6, -14.8, 1.32],
    [58.8, -12.0, 1.26],
    [63.2, -5.8, 1.22],
    [63.6, 5.2, 1.28],
    [59.0, 11.4, 1.24],
    [56.2, 17.8, 1.22],
    [41.0, 18.0, 1.20],
  ];
  const parkPlacements: TreePlacement[] = [
    { x: 46.2, y: 0.04, z: 1.9, scale: 0.82, rotY: 0.5, castShadow: enableShadows },
    ...lakeTrees.map(([tx, tz, sc], idx) => ({
      x: tx,
      z: tz,
      scale: sc,
      rotY: idx * 0.9,
      castShadow: enableShadows,
    })),
  ];
  populateOrganicTreeForest(group, parkPlacements, sharedTrees, 'park', enableShadows);

  // Waterfront Sandpit Playground overlooking the South bank of Grand Lake (Image 7!)
  const playground = buildLakesidePlayground(enableShadows);
  playground.group.position.set(48.5, 0.012, 15.3);
  group.add(playground.group);

  // Mark bridge decks noBatch so raycasting bridge clicks stays 100% intact after static batching
  bridgeDeckMeshes.forEach((bm) => {
    bm.userData.noBatch = true;
  });

  // Sweeping Instanced Rainbow Tulip Meadows (Image 1 — South Meadow + West Strip + Sakura Entrance!)
  populateTulipMeadows(group, enableShadows);

  // Rounded far eastern terraced hills gently closing the vista (cleared south of Playground!)
  for (let i = 0; i < 9; i++) {
    const ang = -Math.PI * 0.58 + (i / 8) * Math.PI * 1.16;
    const dist = Math.sin(ang) > 0.35 ? 24.5 : 21.0;
    const hx = LAKE_CENTER_X + Math.cos(ang) * dist;
    const hz = LAKE_CENTER_Z + Math.sin(ang) * dist;
    group.add(
      buildRoundedCliffMound(hx, hz, 4.6, 3.2, 4.6 + (i % 3) * 1.4, cliffMat, grassCapMat, i + 20)
    );
  }

  const lakeCullSphere = new THREE.Sphere(new THREE.Vector3(LAKE_CENTER_X, 0.5, LAKE_CENTER_Z), 22);
  const sakuraCullSphere = new THREE.Sphere(new THREE.Vector3(26.5, 2.2, 0), 12.5);

  const updateFrame = (
    elapsed: number,
    dt: number,
    focusX?: number,
    focusZ?: number,
    camX?: number,
    camZ?: number,
    frustum?: THREE.Frustum
  ) => {
    const hasPos = focusX !== undefined && focusZ !== undefined;
    const cX = camX ?? focusX ?? 26.5;
    const cZ = camZ ?? focusZ ?? 0;

    // Tight viewport frustum + distance culling for Lake water UV shimmer, swimming Koi & seesaw
    const lakeInView = !frustum || frustum.intersectsSphere(lakeCullSphere);
    const lakeNear =
      lakeInView &&
      (!hasPos ||
        (focusX - LAKE_CENTER_X) ** 2 + (focusZ - LAKE_CENTER_Z) ** 2 < 24 * 24 ||
        (cX - LAKE_CENTER_X) ** 2 + (cZ - LAKE_CENTER_Z) ** 2 < 24 * 24);
    if (lakeNear) {
      waterTex.offset.x = (elapsed * 0.028) % 1;
      waterTex.offset.y = Math.sin(elapsed * 0.25) * 0.035;
      for (let k = 0; k < koiSwimmers.length; k++) {
        const s = koiSwimmers[k];
        const ang = s.phase + s.dir * elapsed * s.speed;
        const kx = LAKE_CENTER_X + Math.cos(ang) * s.radiusX;
        const kz = LAKE_CENTER_Z + Math.sin(ang) * s.radiusZ;
        const tx = -Math.sin(ang) * s.dir * s.radiusX;
        const tz = Math.cos(ang) * s.dir * s.radiusZ;
        s.root.position.set(kx, s.baseY + Math.sin(elapsed * 1.6 + s.phase) * 0.015, kz);
        s.root.rotation.y = Math.atan2(-tz, tx);
        s.tail.rotation.y = Math.sin(elapsed * 6.5 + s.phase * 3) * 0.34;
      }
      // Playground seesaw stays 100% static (per user request for calm crisp park!)
    }

    // Tight 15.5m + frustum culling for Sakura falling petals (hidden & paused when far away!)
    const sakuraInView = !frustum || frustum.intersectsSphere(sakuraCullSphere);
    const sakuraNear =
      sakuraInView &&
      (!hasPos ||
        (focusX - 26.5) ** 2 + (focusZ - 0) ** 2 < 15.5 * 15.5 ||
        (cX - 26.5) ** 2 + (cZ - 0) ** 2 < 15.5 * 15.5);
    petalPoints.visible = sakuraNear;
    // Update CPU petal buffer at ~30Hz (halves GPU buffer uploads with equally silky drift!)
    if (sakuraNear && Math.floor(elapsed * 30) !== Math.floor((elapsed - dt) * 30)) {
      const stepDt = Math.max(dt, 1 / 30);
      const attr = petalGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < petalCount; i++) {
        const ph = petalPhases[i];
        arr[i * 3] += Math.sin(elapsed * 0.7 + ph) * 0.34 * stepDt;
        arr[i * 3 + 1] -= (0.46 + (i % 4) * 0.09) * stepDt;
        arr[i * 3 + 2] += Math.cos(elapsed * 0.55 + ph) * 0.2 * stepDt;
        if (arr[i * 3 + 1] < 0.08) {
          arr[i * 3 + 1] = 4.6 + (i % 5) * 0.22;
          arr[i * 3] = 17.5 + ((i * 7.3) % 18.5);
        }
      }
      attr.needsUpdate = true;
    }
  };

  const dispose = () => {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    const texs = new Set<THREE.Texture>();
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        if (obj.geometry) geos.add(obj.geometry);
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) {
          mats.add(m);
          const sm = m as THREE.MeshStandardMaterial;
          if (sm.map) texs.add(sm.map);
        }
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
    if (_shoreFloraGeos) {
      Object.values(_shoreFloraGeos).forEach((g) => g.dispose());
      _shoreFloraGeos = null;
    }
  };

  return { group, lampGlowMeshes, bridgeDeckMeshes, waterTex, updateFrame, dispose };
}
