import * as THREE from 'three';
import { YardItemKind } from '../types/mysimsYardFarm';
import { buildYardFestivePackMesh } from './mysimsYardFestivePack';
import { buildYardExpansionPackMesh } from './mysimsYardExpansionPack';

export interface YardDecorTracker {
  geo: <T extends THREE.BufferGeometry>(g: T) => T;
  mat: <T extends THREE.Material>(m: T) => T;
  tex: <T extends THREE.Texture>(t: T) => T;
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvasTex(
  t: YardDecorTracker,
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const tex = t.tex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/** Shared high-resolution painterly blossom spray texture (transparent edges, zero blocky blobs!) */
function makeBlossomSprayTex(
  t: YardDecorTracker,
  palette: string[],
  centerCol: string,
  twigCol: string,
  count: number,
  seed: number,
  isLeafOnly = false
): THREE.CanvasTexture {
  const rand = seededRng(seed);
  return makeCanvasTex(t, 256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const half = s * 0.5;
    if (!isLeafOnly) {
      ctx.strokeStyle = twigCol;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2 + rand() * 0.4;
        ctx.beginPath();
        ctx.moveTo(half, half + 12);
        ctx.quadraticCurveTo(
          half + Math.cos(a) * 38,
          half + Math.sin(a) * 28,
          half + Math.cos(a) * 84,
          half + Math.sin(a) * 72
        );
        ctx.stroke();
      }
    }
    for (let i = 0; i < count; i++) {
      const u = Math.pow(clamp01(rand()), 0.62);
      const a = rand() * Math.PI * 2;
      const cx = half + Math.cos(a) * u * (half * 0.78);
      const cy = half + Math.sin(a) * u * (half * 0.72);
      const col = palette[Math.floor(rand() * palette.length)];
      const rot = rand() * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      if (isLeafOnly) {
        const len = 10 + rand() * 11;
        const wid = 4.6 + rand() * 5.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sz = 7.5 + rand() * 9.5;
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
        ctx.fillStyle = centerCol;
        ctx.beginPath();
        ctx.arc(0, 0, sz * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  });
}

/** Dense manicured boxwood tiny-leaf seamless CanvasTexture for trimmed hedges */
function makeBoxwoodTex(t: YardDecorTracker, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const rand = seededRng(20261299);
  return makeCanvasTex(
    t,
    256,
    (ctx, s) => {
      ctx.fillStyle = '#255528';
      ctx.fillRect(0, 0, s, s);
      const greens = ['#2F6B33', '#3D823A', '#4E9943', '#62B04E', '#76C15B', '#285C2C'];
      for (let i = 0; i < 620; i++) {
        const x = rand() * s;
        const y = rand() * s;
        const rx = 5 + rand() * 8;
        const ry = 3 + rand() * 5;
        const ang = rand() * Math.PI;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = greens[Math.floor(rand() * greens.length)];
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
    repeatX,
    repeatY
  );
}

/** Warm terracotta scalloped roof shingle CanvasTexture */
function makeShingleTex(t: YardDecorTracker, base = '#B9583E', rx = 2, ry = 1): THREE.CanvasTexture {
  return makeCanvasTex(
    t,
    256,
    (ctx, s) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, s, s);
      const rows = 8;
      const cols = 8;
      const rw = s / cols;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * rw + off;
          const y = r * rh;
          ctx.fillStyle = (r + c) % 3 === 0 ? 'rgba(0,0,0,0.08)' : (r + c) % 3 === 1 ? 'rgba(255,220,180,0.1)' : 'rgba(0,0,0,0.02)';
          ctx.fillRect(x, y, rw - 2, rh - 2);
          ctx.strokeStyle = 'rgba(70, 26, 16, 0.35)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x + rw * 0.5, y + rh * 0.65, rw * 0.48, 0, Math.PI);
          ctx.stroke();
        }
      }
    },
    rx,
    ry
  );
}

/** Natural carved granite/stone speckle CanvasTexture */
function makeStoneTex(t: YardDecorTracker, base = '#C6BFB3', rx = 1, ry = 1): THREE.CanvasTexture {
  const rand = seededRng(88421);
  return makeCanvasTex(
    t,
    256,
    (ctx, s) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const x = rand() * s;
        const y = rand() * s;
        const sz = 1 + rand() * 3.5;
        const v = rand();
        ctx.fillStyle = v < 0.33 ? 'rgba(255,255,255,0.22)' : v < 0.66 ? 'rgba(85,80,72,0.16)' : 'rgba(130,122,108,0.18)';
        ctx.fillRect(x, y, sz, sz);
      }
    },
    rx,
    ry
  );
}

/** Smooth tapered organic branch/trunk along a CatmullRomCurve3 (strictly clamped u >= 0) */
function createTaperedBranch(
  t: YardDecorTracker,
  curve: THREE.CatmullRomCurve3,
  segments: number,
  rStart: number,
  rEnd: number,
  radial = 8
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, false);
  const verts: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = clamp01(i / segments);
    const pt = curve.getPointAt(u);
    const r = rStart + (rEnd - rStart) * Math.pow(u, 0.85);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const wob = 1 + Math.sin(a * 3 + u * 8) * 0.04;
      tmp
        .copy(pt)
        .addScaledVector(N, Math.cos(a) * r * wob)
        .addScaledVector(B, Math.sin(a) * r * wob);
      verts.push(tmp.x, tmp.y, tmp.z);
      uvs.push(j / radial, u * 2);
    }
  }
  const stride = radial + 1;
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return t.geo(geo);
}

/** Gently domed organic alpha-cutout foliage spray card (zero flat-plane look!) */
function createCurvedSprayCardGeo(t: YardDecorTracker, w: number, h: number, dome = 0.16): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(w, h, 3, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = w > 0 ? x / (w * 0.5) : 0;
    const ny = h > 0 ? y / (h * 0.5) : 0;
    pos.setZ(i, (1 - Math.min(1, nx * nx * 0.65 + ny * ny * 0.65)) * dome);
  }
  geo.computeVertexNormals();
  return t.geo(geo);
}

/** Smooth curved botanical leaf/frond geometry (strictly Float32-clamped v!) */
function createCurvedBladeGeo(
  t: YardDecorTracker,
  len: number,
  wid: number,
  arch: number,
  vFold: number,
  segX = 4,
  segY = 8
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(wid, len, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const ux = wid > 0 ? pos.getX(i) / (wid * 0.5) : 0;
    const v = clamp01((pos.getY(i) + len * 0.5) / len);
    const profile = Math.sin(Math.pow(v, 0.72) * Math.PI);
    const x = ux * (wid * 0.5) * (0.06 + profile * 0.96);
    const y = Math.sin(v * Math.PI * 0.85) * arch - Math.pow(v, 2.15) * arch * 0.84;
    const z = -v * len;
    const cup = Math.abs(ux) * vFold * profile;
    pos.setXYZ(i, x, y - cup, z);
  }
  geo.computeVertexNormals();
  return t.geo(geo);
}

/** Sculpted feathered pinnate palm frond (central arching spine + crisp V-angled leaflets!) */
function createPalmFrond(
  t: YardDecorTracker,
  spineMat: THREE.Material,
  leafMat: THREE.Material,
  len = 1.24,
  castShadows = true
): THREE.Group {
  const frond = new THREE.Group();
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.24, -len * 0.34),
    new THREE.Vector3(0, 0.14, -len * 0.68),
    new THREE.Vector3(0, -0.26, -len),
  ]);
  const spine = new THREE.Mesh(createTaperedBranch(t, spineCurve, 10, 0.018, 0.005, 5), spineMat);
  spine.castShadow = castShadows;
  frond.add(spine);

  const leafletGeo = createCurvedBladeGeo(t, 0.32, 0.046, 0.03, 0.008, 1, 4);
  const pairs = 11;
  for (let i = 1; i <= pairs; i++) {
    const u = i / (pairs + 1);
    const pt = spineCurve.getPointAt(u);
    const scale = 0.45 + Math.sin(u * Math.PI) * 0.72;
    for (const sgn of [-1, 1]) {
      const lf = new THREE.Mesh(leafletGeo, leafMat);
      lf.position.copy(pt);
      lf.scale.set(scale, scale, scale);
      lf.rotation.set(-0.38 - u * 0.22, sgn * 1.18, sgn * -0.18);
      frond.add(lf);
    }
  }
  return frond;
}

/** Delicate 5-petal rose/daisy blossom rosette */
function createFlowerRosette(
  t: YardDecorTracker,
  petalMat: THREE.Material,
  centerMat: THREE.Material,
  r = 0.044
): THREE.Group {
  const g = new THREE.Group();
  const pGeo = t.geo(new THREE.SphereGeometry(r * 0.45, 7, 5));
  pGeo.scale(1.22, 0.38, 0.88);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.Mesh(pGeo, petalMat);
    p.position.set(Math.cos(a) * r * 0.56, 0, Math.sin(a) * r * 0.56);
    p.rotation.y = -a;
    g.add(p);
  }
  const c = new THREE.Mesh(t.geo(new THREE.SphereGeometry(r * 0.24, 6, 5)), centerMat);
  c.position.y = r * 0.1;
  g.add(c);
  return g;
}

/** Sculpted tulip goblet */
function createTulipCupGeo(t: YardDecorTracker): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.025, 0.008),
    new THREE.Vector2(0.044, 0.036),
    new THREE.Vector2(0.047, 0.068),
    new THREE.Vector2(0.036, 0.095),
  ];
  return t.geo(new THREE.LatheGeometry(pts, 8));
}

/** 12-petal sculpted golden sunflower ring */
function createSunflowerPetalsGeo(t: YardDecorTracker): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const count = 12;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pa = -sa;
    const pb = ca;
    const lz = i % 2 === 0 ? 0.006 : -0.004;
    const base = positions.length / 3;
    positions.push(
      ca * 0.056 + pa * 0.01, sa * 0.056 + pb * 0.01, lz,
      ca * 0.056 - pa * 0.01, sa * 0.056 - pb * 0.01, lz,
      ca * 0.106 + pa * 0.021, sa * 0.106 + pb * 0.021, lz + 0.006,
      ca * 0.106 - pa * 0.021, sa * 0.106 - pb * 0.021, lz + 0.006,
      ca * 0.155, sa * 0.155, lz - 0.01
    );
    indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3, base + 2, base + 4, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return t.geo(geo);
}

/** Multi-whorl tapered lavender floret spike */
function createLavenderSpikeGeo(t: YardDecorTracker): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.012, 0.01),
    new THREE.Vector2(0.032, 0.036),
    new THREE.Vector2(0.018, 0.062),
    new THREE.Vector2(0.033, 0.095),
    new THREE.Vector2(0.016, 0.125),
    new THREE.Vector2(0.028, 0.155),
    new THREE.Vector2(0.014, 0.185),
    new THREE.Vector2(0.02, 0.212),
    new THREE.Vector2(0.0, 0.245),
  ];
  return t.geo(new THREE.LatheGeometry(pts, 7));
}

function createStarGeo(t: YardDecorTracker, outerR = 0.068, innerR = 0.028, depth = 0.016): THREE.BufferGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
  geo.center();
  return t.geo(geo);
}

/** Raised wood/stone planter bed border */
function buildRaisedBedBase(
  t: YardDecorTracker,
  group: THREE.Group,
  castShadows: boolean,
  borderColor = '#C7BDAE'
) {
  const borderMat = t.mat(new THREE.MeshStandardMaterial({ color: borderColor, roughness: 0.85 }));
  const capMat = t.mat(new THREE.MeshStandardMaterial({ color: '#EAE3D6', roughness: 0.72 }));
  const soilMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4E3422', roughness: 0.96 }));
  const base = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.24, 0.16, 0.6)), borderMat);
  base.position.y = 0.08;
  base.castShadow = castShadows;
  base.receiveShadow = castShadows;
  const lip = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.3, 0.04, 0.66)), capMat);
  lip.position.y = 0.165;
  lip.castShadow = castShadows;
  const soil = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.12, 0.06, 0.48)), soilMat);
  soil.position.y = 0.165;
  group.add(base, lip, soil);
}

/** Shared curved spray canopy builder for lush Sakura, Flamboyant, Crape Myrtle & climbing arches */
function populateSprayCanopy(
  t: YardDecorTracker,
  parent: THREE.Group,
  centers: THREE.Vector3[],
  cardW: number,
  cardH: number,
  matA: THREE.Material,
  matB: THREE.Material,
  seed: number,
  cardsPerCenter = 6
) {
  const rand = seededRng(seed);
  const cardGeo = createCurvedSprayCardGeo(t, cardW, cardH, cardW * 0.18);
  for (const pt of centers) {
    for (let k = 0; k < cardsPerCenter; k++) {
      const card = new THREE.Mesh(cardGeo, (k + Math.floor(rand() * 2)) % 2 === 0 ? matA : matB);
      card.position.set(
        pt.x + (rand() - 0.5) * cardW * 0.44,
        pt.y + (rand() - 0.5) * cardH * 0.28,
        pt.z + (rand() - 0.5) * cardW * 0.44
      );
      card.rotation.set(
        (rand() - 0.5) * 0.9,
        (k / cardsPerCenter) * Math.PI * 2 + rand() * 0.5,
        (rand() - 0.5) * 0.5
      );
      const sc = 0.8 + rand() * 0.34;
      card.scale.setScalar(sc);
      parent.add(card);
    }
  }
}

/**
 * Rebuilt high-craft procedural 3D builder for ALL 49 yard decor items
 * (including upgraded legacy lantern, flower box, bench, tea table, arch, well,
 * 3 new Chinese/Asian lanterns, painterly alpha-cutout trees, fixed Toro lantern,
 * single sculpted stepping stone, boardwalk wood path, slim ground-staked string lights,
 * curved resort parasols, adorable sculpted statues, spoked vintage bicycle & more!).
 */
export function buildYardDecorPackMesh(
  kind: YardItemKind,
  group: THREE.Group,
  t: YardDecorTracker,
  castShadows: boolean
): { handled: boolean; updateBadge?: (elapsed: number) => void } {
  const oakMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C8925A', roughness: 0.68 }));
  const teakMat = t.mat(new THREE.MeshStandardMaterial({ color: '#9E683B', roughness: 0.62 }));
  const darkWoodMat = t.mat(new THREE.MeshStandardMaterial({ color: '#5A3A24', roughness: 0.78 }));
  const whiteMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FAF6EE', roughness: 0.55 }));
  const creamMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F3E8D4', roughness: 0.68 }));
  const stoneTex = makeStoneTex(t, '#C8C1B5');
  const stoneMat = t.mat(new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.84 }));
  const darkStoneMat = t.mat(new THREE.MeshStandardMaterial({ map: makeStoneTex(t, '#868077'), roughness: 0.88 }));
  const ironMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2E343B', roughness: 0.38, metalness: 0.76 }));
  const bronzeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6E5338', roughness: 0.36, metalness: 0.62 }));
  const brassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E3B954', roughness: 0.26, metalness: 0.82 }));
  const terracottaMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C46848', roughness: 0.72 }));
  const leafDarkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2D6B33', roughness: 0.68 }));
  const leafMidMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4B9440', roughness: 0.66 }));
  const leafBrightMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6AB552', roughness: 0.64 }));
  const petalPinkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F7A9C4', roughness: 0.48 }));
  const warmGlowMat = (color = '#FFF5D0', emissive = '#FFB73B', intensity = 1.05) =>
    t.mat(new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: intensity, roughness: 0.2 }));

  const makeAlphaSprayMat = (tex: THREE.CanvasTexture) =>
    t.mat(
      new THREE.MeshStandardMaterial({
        map: tex,
        alphaTest: 0.22,
        side: THREE.DoubleSide,
        roughness: 0.74,
      })
    );

  // =========================================================================
  // 1. ĐÈN LỒNG SÂN VƯỜN (Nâng cấp: trụ mảnh hơn, đèn to ấm nổi bật hơn!)
  // =========================================================================
  if (kind === 'yard-lantern') {
    const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.145, 0.08, 12)), darkStoneMat);
    base.position.y = 0.04;
    base.castShadow = castShadows;
    const pole = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.024, 0.032, 1.38, 10)), ironMat);
    pole.position.y = 0.73;
    pole.castShadow = castShadows;
    const collar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.045, 0.052, 0.06, 10)), brassMat);
    collar.position.y = 0.11;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.36, 0),
      new THREE.Vector3(0.06, 1.54, 0),
      new THREE.Vector3(0.24, 1.52, 0),
      new THREE.Vector3(0.28, 1.39, 0),
    ]);
    const arm = new THREE.Mesh(t.geo(new THREE.TubeGeometry(armCurve, 16, 0.016, 7, false)), ironMat);
    arm.castShadow = castShadows;
    const curl = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.065, 0.01, 6, 12)), brassMat);
    curl.position.set(0.08, 1.35, 0);

    const glowMat = warmGlowMat('#FFF6D4', '#FFBC42', 1.15);
    const glass = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.145, 0.105, 0.28, 6)), glowMat);
    glass.position.set(0.28, 1.18, 0);
    // Crisp bronze corner cage bars around the oversized glowing glass!
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 5)), ironMat);
      rib.position.set(0.28 + Math.cos(a) * 0.128, 1.18, Math.sin(a) * 0.128);
      rib.rotation.set(Math.sin(a) * 0.13, 0, -Math.cos(a) * 0.13);
      group.add(rib);
    }
    const roofPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.195, 0.0),
      new THREE.Vector2(0.13, 0.075),
      new THREE.Vector2(0.032, 0.125),
      new THREE.Vector2(0.0, 0.14),
    ];
    const roof = new THREE.Mesh(t.geo(new THREE.LatheGeometry(roofPts, 6)), ironMat);
    roof.position.set(0.28, 1.31, 0);
    const botCap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.115, 0.04, 0.065, 6)), ironMat);
    botCap.position.set(0.28, 1.02, 0);
    const finial = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.025, 8, 6)), brassMat);
    finial.position.set(0.28, 0.97, 0);
    group.add(base, pole, collar, arm, curl, glass, roof, botCap, finial);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        glowMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 2.2) * 0.14;
      },
    };
  }

  // =========================================================================
  // 1B. 3 MẪU ĐÈN LỒNG TRUNG HOA / Á ĐÔNG MỚI (Trụ mảnh, đèn to lộng lẫy!)
  // =========================================================================
  if (kind === 'yard-lantern-palace') {
    const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.12, 0.15, 0.08, 6)), darkStoneMat);
    base.position.y = 0.04;
    const pole = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.024, 0.03, 1.52, 10)), darkWoodMat);
    pole.position.y = 0.8;
    pole.castShadow = castShadows;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.48, 0),
      new THREE.Vector3(0.08, 1.68, 0),
      new THREE.Vector3(0.26, 1.66, 0),
      new THREE.Vector3(0.32, 1.52, 0),
    ]);
    const arm = new THREE.Mesh(t.geo(new THREE.TubeGeometry(armCurve, 16, 0.017, 7, false)), darkWoodMat);
    const redSilkMat = warmGlowMat('#FF5C4D', '#D92D20', 0.95);
    const body = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.165, 0.145, 0.34, 6)), redSilkMat);
    body.position.set(0.32, 1.24, 0);
    // Gold octagonal crown eaves & corner dragon-curl finials
    const crownTop = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.2, 0.175, 0.055, 6)), brassMat);
    crownTop.position.set(0.32, 1.42, 0);
    const crownBot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.155, 0.12, 0.05, 6)), brassMat);
    crownBot.position.set(0.32, 1.06, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 5)), brassMat);
      bar.position.set(0.32 + Math.cos(a) * 0.162, 1.24, Math.sin(a) * 0.162);
      const bead = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.018, 6, 5)), brassMat);
      bead.position.set(0.32 + Math.cos(a) * 0.21, 1.43, Math.sin(a) * 0.21);
      group.add(bar, bead);
    }
    const tassel = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.01, 0.028, 0.22, 8)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.72 }))
    );
    tassel.position.set(0.32, 0.92, 0);
    const knot = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.026, 0.008, 6, 10)), brassMat);
    knot.position.set(0.32, 1.02, 0);
    group.add(base, pole, arm, body, crownTop, crownBot, tassel, knot);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        redSilkMat.emissiveIntensity = 0.88 + Math.sin(elapsed * 2.0) * 0.16;
      },
    };
  }

  if (kind === 'yard-lantern-silk-pair') {
    const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.14, 0.06, 12)), darkStoneMat);
    base.position.y = 0.03;
    const pole = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.028, 1.56, 8)), ironMat);
    pole.position.y = 0.8;
    pole.castShadow = castShadows;
    const silkGlow = warmGlowMat('#FF5A4E', '#E03124', 0.98);
    const tasselMat = t.mat(new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.75 }));
    const specs: Array<[number, number, number]> = [
      [-0.24, 1.38, 1.0],
      [0.24, 1.18, 0.88],
    ];
    for (const [lx, ly, sc] of specs) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, ly + 0.18, 0),
        new THREE.Vector3(lx * 0.6, ly + 0.3, 0),
        new THREE.Vector3(lx, ly + 0.24, 0),
        new THREE.Vector3(lx, ly + 0.16 * sc, 0),
      ]);
      group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(armCurve, 12, 0.012, 6, false)), ironMat));
      const bulb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.145 * sc, 16, 12)), silkGlow);
      bulb.scale.set(1.12, 0.88, 1.12);
      bulb.position.set(lx, ly, 0);
      const capT = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.07 * sc, 0.08 * sc, 0.032, 12)), brassMat);
      capT.position.set(lx, ly + 0.128 * sc, 0);
      const capB = capT.clone();
      capB.position.y = ly - 0.128 * sc;
      const tas = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.022, 0.18 * sc, 7)), tasselMat);
      tas.position.set(lx, ly - 0.22 * sc, 0);
      group.add(bulb, capT, capB, tas);
    }
    group.add(base, pole);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        silkGlow.emissiveIntensity = 0.9 + Math.sin(elapsed * 2.2 + 0.4) * 0.15;
      },
    };
  }

  if (kind === 'yard-lantern-jade') {
    const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.14, 0.07, 8)), stoneMat);
    base.position.y = 0.035;
    const pole = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.028, 1.48, 10)), bronzeMat);
    pole.position.y = 0.77;
    pole.castShadow = castShadows;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.44, 0),
      new THREE.Vector3(0.08, 1.62, 0),
      new THREE.Vector3(0.28, 1.58, 0),
      new THREE.Vector3(0.28, 1.44, 0),
    ]);
    group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(armCurve, 14, 0.015, 7, false)), bronzeMat));
    const jadeGlow = warmGlowMat('#DFF8EE', '#5EEAD4', 0.85);
    const frameJade = t.mat(new THREE.MeshStandardMaterial({ color: '#4B8E7E', roughness: 0.32, metalness: 0.15 }));
    const lantern = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.145, 0.125, 0.32, 8)), jadeGlow);
    lantern.position.set(0.28, 1.21, 0);
    const topCap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.08, 0.19, 0.08, 8)), frameJade);
    topCap.position.set(0.28, 1.4, 0);
    const botCap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.145, 0.07, 0.06, 8)), frameJade);
    botCap.position.set(0.28, 1.03, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.33, 5)), bronzeMat);
      bar.position.set(0.28 + Math.cos(a) * 0.142, 1.21, Math.sin(a) * 0.142);
      group.add(bar);
    }
    const tas = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.009, 0.022, 0.18, 8)), frameJade);
    tas.position.set(0.28, 0.91, 0);
    group.add(base, pole, lantern, topCap, botCap, tas);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        jadeGlow.emissiveIntensity = 0.78 + Math.sin(elapsed * 1.9) * 0.16;
      },
    };
  }

  // =========================================================================
  // 2. BỒN HOA GỖ (Vẽ lại hoàn toàn: thùng ván gỗ, nẹp đồng, hoa & lá vẽ tay mềm mại!)
  // =========================================================================
  if (kind === 'yard-flower-box') {
    // Timber planked planter with recessed corner posts, mitered rim & brass rivets
    const body = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.02, 0.3, 0.44)), oakMat);
    body.position.y = 0.16;
    body.castShadow = castShadows;
    body.receiveShadow = castShadows;
    for (const py of [0.11, 0.22]) {
      const groove = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.03, 0.014, 0.45)), darkWoodMat);
      groove.position.y = py;
      group.add(groove);
    }
    for (const cx of [-0.49, 0.49]) {
      for (const cz of [-0.2, 0.2]) {
        const post = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.06, 0.34, 0.06)), teakMat);
        post.position.set(cx, 0.17, cz);
        const nail = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.012, 6, 5)), brassMat);
        nail.position.set(cx, 0.26, cz + (cz > 0 ? 0.032 : -0.032));
        group.add(post, nail);
      }
    }
    const rim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.08, 0.048, 0.5)), teakMat);
    rim.position.y = 0.325;
    rim.castShadow = castShadows;
    const soil = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.92, 0.04, 0.36)), darkWoodMat);
    soil.position.y = 0.335;
    group.add(body, rim, soil);

    const leafSprayMat = makeAlphaSprayMat(
      makeBlossomSprayTex(t, ['#3B7E39', '#4E9943', '#68B350', '#81C762'], '#FFF3B0', '#3E6E35', 56, 102, true)
    );
    populateSprayCanopy(
      t,
      group,
      [new THREE.Vector3(-0.32, 0.46, 0), new THREE.Vector3(0, 0.49, 0), new THREE.Vector3(0.32, 0.46, 0)],
      0.42,
      0.34,
      leafSprayMat,
      leafSprayMat,
      103,
      5
    );
    const flPalette = ['#F472B6', '#FDE047', '#FB7185', '#C084FC', '#FFFDF7'];
    const flMats = flPalette.map((c) => t.mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 })));
    const stemGeo = t.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.18, 5));
    for (let i = 0; i < 11; i++) {
      const fx = -0.38 + i * 0.076;
      const fz = (i % 2 === 0 ? 1 : -1) * 0.075;
      const fy = 0.56 + (i % 3) * 0.042;
      const st = new THREE.Mesh(stemGeo, leafMidMat);
      st.position.set(fx, fy - 0.1, fz);
      const ros = createFlowerRosette(t, flMats[i % flMats.length], brassMat, 0.056);
      ros.position.set(fx, fy, fz);
      ros.rotation.set(0.28 * (fz > 0 ? 1 : -1), i * 0.7, 0);
      group.add(st, ros);
    }
    return { handled: true };
  }

  // =========================================================================
  // 3. GHẾ GỖ SÂN VƯỜN (Nâng cấp mềm mại, nan gỗ cong, đệm kem êm, ngồi được!)
  // =========================================================================
  if (kind === 'yard-bench') {
    for (const sx of [-0.56, 0.56]) {
      const frame = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0, 0.21),
        new THREE.Vector3(sx, 0.38, 0.2),
        new THREE.Vector3(sx, 0.58, 0.16),
        new THREE.Vector3(sx, 0.56, -0.18),
        new THREE.Vector3(sx, 0.86, -0.26),
      ]);
      const fMesh = new THREE.Mesh(t.geo(new THREE.TubeGeometry(frame, 20, 0.032, 8, false)), whiteMat);
      fMesh.castShadow = castShadows;
      const bLeg = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.4, 8)), whiteMat);
      bLeg.position.set(sx, 0.2, -0.19);
      bLeg.castShadow = castShadows;
      const brace = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.04, 0.045, 0.4)), whiteMat);
      brace.position.set(sx, 0.2, 0.01);
      group.add(fMesh, bLeg, brace);
    }
    // Slatted seat & arched backrest
    for (let i = 0; i < 4; i++) {
      const slat = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.16, 0.032, 0.088)), oakMat);
      slat.position.set(0, 0.39, -0.14 + i * 0.1);
      slat.castShadow = castShadows;
      slat.receiveShadow = castShadows;
      group.add(slat);
    }
    for (let i = 0; i < 3; i++) {
      const bs = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.16, 0.085, 0.032)), oakMat);
      bs.position.set(0, 0.58 + i * 0.11, -0.21 - i * 0.02);
      bs.rotation.x = -0.18;
      bs.castShadow = castShadows;
      group.add(bs);
    }
    // Cozy linen bench cushion + 2 pastel throw pillows!
    const cush = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.06, 0.065, 0.38)), creamMat);
    cush.position.set(0, 0.435, 0.01);
    const p1 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.24, 0.22, 0.085)), t.mat(new THREE.MeshStandardMaterial({ color: '#F5C2C7', roughness: 0.88 })));
    p1.position.set(-0.36, 0.56, -0.12);
    p1.rotation.set(-0.22, 0.18, 0.08);
    const p2 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.24, 0.22, 0.085)), t.mat(new THREE.MeshStandardMaterial({ color: '#C8DEC9', roughness: 0.88 })));
    p2.position.set(0.36, 0.56, -0.12);
    p2.rotation.set(-0.22, -0.18, -0.06);
    group.add(cush, p1, p2);
    return { handled: true };
  }

  // =========================================================================
  // 4. BÀN TRÀ NGOÀI TRỜI (Rộng đẹp đúng tỉ lệ người, bộ trà sứ & 2 ghế uốn ngồi được!)
  // =========================================================================
  if (kind === 'yard-tea-table') {
    const marbleTex = makeCanvasTex(t, 256, (ctx, s) => {
      ctx.fillStyle = '#F7F3EB';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(155, 148, 138, 0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.3);
      ctx.bezierCurveTo(s * 0.3, s * 0.5, s * 0.65, s * 0.18, s, s * 0.62);
      ctx.stroke();
      ctx.strokeStyle = '#C9A86A';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s * 0.44, 0, Math.PI * 2);
      ctx.stroke();
    });
    const top = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 24)),
      t.mat(new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.26 }))
    );
    top.position.y = 0.66;
    top.castShadow = castShadows;
    top.receiveShadow = castShadows;
    const brassRim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.422, 0.015, 8, 28)), brassMat);
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = 0.66;
    const pedPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0.22, 0.04),
      new THREE.Vector2(0.06, 0.16), new THREE.Vector2(0.048, 0.46), new THREE.Vector2(0.09, 0.56),
      new THREE.Vector2(0.048, 0.64), new THREE.Vector2(0, 0.64),
    ];
    const ped = new THREE.Mesh(t.geo(new THREE.LatheGeometry(pedPts, 14)), ironMat);
    ped.castShadow = castShadows;
    // Detailed porcelain tea service (teapot w/ spout/handle/lid + 2 cups & saucers)
    const porcMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFDF9', roughness: 0.18 }));
    const tealMat = t.mat(new THREE.MeshStandardMaterial({ color: '#5FA89C', roughness: 0.22 }));
    const tBody = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.072, 12, 10)), tealMat);
    tBody.scale.set(1, 0.84, 1);
    tBody.position.set(0.02, 0.74, -0.02);
    const tKnob = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.018, 8, 6)), brassMat);
    tKnob.position.set(0.02, 0.81, -0.02);
    const tSpout = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.012, 0.022, 0.08, 7)), tealMat);
    tSpout.position.set(0.095, 0.75, -0.02);
    tSpout.rotation.z = -0.85;
    const tHandle = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.036, 0.008, 6, 12, Math.PI * 1.4)), tealMat);
    tHandle.position.set(-0.055, 0.745, -0.02);
    tHandle.rotation.z = Math.PI * 0.3;
    for (const [cx, cz] of [[-0.14, 0.14], [0.16, 0.12]]) {
      const saucer = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.056, 0.038, 0.012, 12)), porcMat);
      saucer.position.set(cx, 0.69, cz);
      const cup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.034, 0.024, 0.044, 10)), porcMat);
      cup.position.set(cx, 0.715, cz);
      group.add(saucer, cup);
    }
    group.add(top, brassRim, ped, tBody, tKnob, tSpout, tHandle);

    // 2 full-scale charming bistro chairs facing each other comfortably!
    const sageCush = t.mat(new THREE.MeshStandardMaterial({ color: '#B7D4B9', roughness: 0.82 }));
    for (const side of [-1, 1]) {
      const ch = new THREE.Group();
      ch.position.set(side * 0.56, 0, 0.08);
      ch.rotation.y = side > 0 ? -Math.PI * 0.56 : Math.PI * 0.56;
      const seat = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.21, 0.21, 0.032, 16)), ironMat);
      seat.position.y = 0.41;
      seat.castShadow = castShadows;
      const cush = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.185, 0.185, 0.038, 16)), sageCush);
      cush.position.y = 0.435;
      for (const [lx, lz] of [[-0.14, 0.14], [0.14, 0.14], [-0.14, -0.14], [0.14, -0.14]]) {
        const leg = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.013, 0.011, 0.41, 6)), ironMat);
        leg.position.set(lx, 0.205, lz);
        leg.castShadow = castShadows;
        ch.add(leg);
      }
      const backCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.17, 0.42, -0.15),
        new THREE.Vector3(-0.17, 0.78, -0.2),
        new THREE.Vector3(0, 0.86, -0.21),
        new THREE.Vector3(0.17, 0.78, -0.2),
        new THREE.Vector3(0.17, 0.42, -0.15),
      ]);
      ch.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(backCurve, 20, 0.013, 6, false)), ironMat));
      const heartRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.095, 0.009, 6, 14)), brassMat);
      heartRing.position.set(0, 0.65, -0.185);
      ch.add(seat, cush, heartRing);
      group.add(ch);
    }
    return { handled: true };
  }

  // =========================================================================
  // 5. CỔNG VÒM HOA LÁ (Giàn trellis thanh mảnh phủ lá leo & hoa hồng nước!)
  // =========================================================================
  if (kind === 'yard-hedge-arch') {
    for (const sx of [-0.74, 0.74]) {
      for (const sz of [-0.16, 0.16]) {
        const p = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.055, 1.48, 0.055)), whiteMat);
        p.position.set(sx, 0.74, sz);
        p.castShadow = castShadows;
        group.add(p);
      }
      for (let i = 0; i < 6; i++) {
        const rung = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.022, 0.022, 0.34)), whiteMat);
        rung.position.set(sx, 0.24 + i * 0.22, 0);
        group.add(rung);
      }
    }
    for (const sz of [-0.16, 0.16]) {
      const aCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.74, 1.46, sz),
        new THREE.Vector3(-0.56, 2.02, sz),
        new THREE.Vector3(0, 2.22, sz),
        new THREE.Vector3(0.56, 2.02, sz),
        new THREE.Vector3(0.74, 1.46, sz),
      ]);
      const arch = new THREE.Mesh(t.geo(new THREE.TubeGeometry(aCurve, 26, 0.028, 8, false)), whiteMat);
      arch.castShadow = castShadows;
      group.add(arch);
    }
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      const bar = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.024, 0.024, 0.36)), whiteMat);
      bar.position.set(-Math.cos(a) * 0.72, 1.46 + Math.sin(a) * 0.75, 0);
      group.add(bar);
    }
    const vineTex = makeBlossomSprayTex(t, ['#3B7E39', '#529C47', '#6BB554', '#86C866'], '#FFF5B8', '#3F6A34', 65, 511, true);
    const roseTex = makeBlossomSprayTex(t, ['#FCE7F3', '#FBCFE8', '#F472B6', '#FB7185', '#FFF8FB'], '#FDE68A', '#4D7C46', 44, 512, false);
    const vineMat = makeAlphaSprayMat(vineTex);
    const roseMat = makeAlphaSprayMat(roseTex);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      pts.push(new THREE.Vector3(-Math.cos(a) * 0.76, 1.44 + Math.sin(a) * 0.79, 0));
    }
    pts.push(new THREE.Vector3(-0.76, 0.92, 0.05), new THREE.Vector3(0.76, 0.92, -0.05));
    populateSprayCanopy(t, group, pts, 0.48, 0.42, vineMat, roseMat, 513, 4);
    return { handled: true };
  }

  // =========================================================================
  // 6. GIẾNG ĐÁ MINI (Xây từng viên đá cuội, mái ngói đất nung, ròng rọc gầu gỗ!)
  // =========================================================================
  if (kind === 'yard-well') {
    const innerCyl = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.39, 0.39, 0.54, 18)), darkStoneMat);
    innerCyl.position.y = 0.27;
    const water = new THREE.Mesh(
      t.geo(new THREE.CircleGeometry(0.38, 18)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#4EAAD6', roughness: 0.14, metalness: 0.2 }))
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.44;
    const brickGeo = t.geo(new THREE.BoxGeometry(0.22, 0.14, 0.12));
    for (let row = 0; row < 4; row++) {
      const cnt = 12;
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2 + (row % 2) * (Math.PI / cnt);
        const br = new THREE.Mesh(brickGeo, (i + row) % 3 === 0 ? darkStoneMat : stoneMat);
        br.position.set(Math.cos(a) * 0.45, 0.075 + row * 0.138, Math.sin(a) * 0.45);
        br.rotation.y = -a + Math.PI / 2;
        br.castShadow = castShadows;
        group.add(br);
      }
    }
    const rim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.455, 0.055, 10, 22)), creamMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.59;
    rim.castShadow = castShadows;
    for (const px of [-0.46, 0.46]) {
      const post = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.075, 1.12, 0.075)), darkWoodMat);
      post.position.set(px, 1.04, 0);
      post.castShadow = castShadows;
      group.add(post);
    }
    const bar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.036, 0.036, 1.06, 10)), oakMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 1.12;
    const crank = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.024, 0.16, 0.024)), ironMat);
    crank.position.set(0.55, 1.16, 0.04);
    const rope = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6)), creamMat);
    rope.position.set(0, 0.96, 0);
    const bucket = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.115, 0.088, 0.17, 12)), oakMat);
    bucket.position.set(0, 0.74, 0);
    const hoop = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.105, 0.008, 6, 14)), ironMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(0, 0.78, 0);
    const roofMat = t.mat(new THREE.MeshStandardMaterial({ map: makeShingleTex(t, '#B6583E', 2, 1), roughness: 0.72 }));
    const rF = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.16, 0.055, 0.62)), roofMat);
    rF.position.set(0, 1.66, 0.22);
    rF.rotation.x = 0.56;
    rF.castShadow = castShadows;
    const rB = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.16, 0.055, 0.62)), roofMat);
    rB.position.set(0, 1.66, -0.22);
    rB.rotation.x = -0.56;
    rB.castShadow = castShadows;
    const ridge = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.036, 0.036, 1.18, 10)), whiteMat);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.y = 1.84;
    group.add(innerCyl, water, rim, bar, crank, rope, bucket, hoop, rF, rB, ridge);
    return { handled: true };
  }

  // =========================================================================
  // 126. LỐI ĐI GIÁ RẺ (1 tảng đá tự nhiên / Lối ván gỗ / Gạch cổ châu Âu)
  // =========================================================================
  if (kind === 'yard-step-stone') {
    // ONE clean sculpted organic flat river-stone slab with soft rounded bevels!
    const s = new THREE.Shape();
    s.moveTo(-0.22, -0.08);
    s.bezierCurveTo(-0.24, 0.14, -0.06, 0.24, 0.14, 0.2);
    s.bezierCurveTo(0.28, 0.16, 0.26, -0.06, 0.16, -0.19);
    s.bezierCurveTo(0.04, -0.26, -0.18, -0.22, -0.22, -0.08);
    const slabGeo = t.geo(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.026,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.016,
        bevelSegments: 3,
      })
    );
    slabGeo.rotateX(Math.PI / 2);
    const slab = new THREE.Mesh(slabGeo, stoneMat);
    slab.position.y = 0.038;
    slab.receiveShadow = castShadows;
    group.add(slab);
    return { handled: true };
  }

  if (kind === 'yard-step-wood') {
    // Clean rustic wooden boardwalk path tile (4 beveled weathered oak planks on 2 recessed joists)
    const joistMat = darkWoodMat;
    for (const jx of [-0.24, 0.24]) {
      const j = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.06, 0.018, 0.66)), joistMat);
      j.position.set(jx, 0.009, 0);
      group.add(j);
    }
    const tones = ['#C89460', '#B98450', '#D2A16E', '#BF8B58'];
    for (let i = 0; i < 4; i++) {
      const pMat = t.mat(new THREE.MeshStandardMaterial({ color: tones[i], roughness: 0.78 }));
      const plank = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.68, 0.026, 0.145)), pMat);
      plank.position.set(0, 0.03, -0.245 + i * 0.164);
      plank.receiveShadow = castShadows;
      group.add(plank);
      for (const nx of [-0.24, 0.24]) {
        const nail = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 6)), ironMat);
        nail.position.set(nx, 0.044, plank.position.z);
        group.add(nail);
      }
    }
    return { handled: true };
  }

  if (kind === 'yard-step-brick') {
    const fanTex = makeCanvasTex(t, 256, (ctx, s) => {
      ctx.fillStyle = '#9E9487';
      ctx.fillRect(0, 0, s, s);
      const colors = ['#D2A68C', '#C4B6A4', '#DFC7AF', '#B99884', '#D6B99A'];
      for (let row = 0; row < 5; row++) {
        const rad = 28 + row * 46;
        const count = 4 + row * 2;
        for (let i = 0; i < count; i++) {
          const a = Math.PI * (0.06 + (i / count) * 0.88);
          ctx.save();
          ctx.translate(s / 2 + Math.cos(a) * rad, s - 12 - Math.sin(a) * rad);
          ctx.rotate(-a + Math.PI / 2);
          ctx.fillStyle = colors[(row * 5 + i) % colors.length];
          ctx.fillRect(-16, -12, 32, 24);
          ctx.restore();
        }
      }
    });
    const slab = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(0.82, 0.034, 0.82)),
      t.mat(new THREE.MeshStandardMaterial({ map: fanTex, roughness: 0.86 }))
    );
    slab.position.y = 0.017;
    slab.receiveShadow = castShadows;
    group.add(slab);
    return { handled: true };
  }

  // =========================================================================
  // 137. HÀNG RÀO CÂY CẮT TỈA VUÔNG VỨC (Texture lá boxwood dày mịn + viền lá thật!)
  // =========================================================================
  if (kind === 'yard-hedge-corner') {
    const pot = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.56, 0.34, 0.56)), stoneMat);
    pot.position.y = 0.17;
    pot.castShadow = castShadows;
    const rim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.62, 0.05, 0.62)), creamMat);
    rim.position.y = 0.35;
    const boxTex = makeBoxwoodTex(t, 1, 1);
    const boxMat = t.mat(new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.86 }));
    const cube = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.54, 0.52, 0.54)), boxMat);
    cube.position.y = 0.63;
    cube.castShadow = castShadows;
    cube.receiveShadow = castShadows;
    const sprigMat = makeAlphaSprayMat(makeBlossomSprayTex(t, ['#3B7E39', '#529C47', '#6BB554', '#86C866'], '#86C866', '#3B7E39', 36, 912, true));
    populateSprayCanopy(
      t,
      group,
      [
        new THREE.Vector3(-0.24, 0.88, 0.24),
        new THREE.Vector3(0.24, 0.88, -0.22),
        new THREE.Vector3(0.22, 0.68, 0.26),
        new THREE.Vector3(-0.25, 0.62, -0.24),
      ],
      0.22,
      0.22,
      sprigMat,
      sprigMat,
      913,
      2
    );
    group.add(pot, rim, cube);
    return { handled: true };
  }

  if (kind === 'yard-hedge-cube') {
    const curb = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.52, 0.12, 0.48)), stoneMat);
    curb.position.y = 0.06;
    curb.castShadow = castShadows;
    const cap = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.56, 0.036, 0.52)), creamMat);
    cap.position.y = 0.135;
    const boxTex = makeBoxwoodTex(t, 3, 2);
    const boxMat = t.mat(new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.86 }));
    const wall = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.48, 0.72, 0.42)), boxMat);
    wall.position.y = 0.51;
    wall.castShadow = castShadows;
    wall.receiveShadow = castShadows;
    const sprigMat = makeAlphaSprayMat(makeBlossomSprayTex(t, ['#3B7E39', '#529C47', '#6BB554', '#86C866'], '#86C866', '#3B7E39', 36, 922, true));
    populateSprayCanopy(
      t,
      group,
      [
        new THREE.Vector3(-0.62, 0.85, 0.16),
        new THREE.Vector3(-0.18, 0.88, -0.14),
        new THREE.Vector3(0.28, 0.86, 0.15),
        new THREE.Vector3(0.68, 0.84, -0.12),
      ],
      0.26,
      0.22,
      sprigMat,
      sprigMat,
      923,
      2
    );
    group.add(curb, cap, wall);
    return { handled: true };
  }

  // =========================================================================
  // 122. LUỐNG HOA (Tulip / Lavender / Hướng dương)
  // =========================================================================
  if (kind === 'yard-bed-tulip') {
    buildRaisedBedBase(t, group, castShadows);
    const cupGeo = createTulipCupGeo(t);
    const stemGeo = t.geo(new THREE.CylinderGeometry(0.008, 0.011, 0.24, 5));
    const leafGeo = createCurvedBladeGeo(t, 0.22, 0.065, 0.07, 0.012, 2, 5);
    const palette = ['#F43F5E', '#FACC15', '#FB7185', '#A855F7', '#F97316', '#FFFFFF'];
    const pMats = palette.map((c) => t.mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, side: THREE.DoubleSide })));
    const spots: Array<[number, number, number]> = [
      [-0.44, -0.1, 0.25], [-0.26, 0.12, 0.28], [-0.1, -0.12, 0.3],
      [0.06, 0.1, 0.27], [0.24, -0.1, 0.29], [0.42, 0.1, 0.26],
      [-0.36, 0.02, 0.31], [-0.14, 0.04, 0.24], [0.16, 0.02, 0.32], [0.36, -0.04, 0.25],
    ];
    spots.forEach(([x, z, h], idx) => {
      const st = new THREE.Mesh(stemGeo, leafMidMat);
      st.scale.y = h / 0.24;
      st.position.set(x, 0.18 + h * 0.5, z);
      const cup = new THREE.Mesh(cupGeo, pMats[idx % pMats.length]);
      cup.position.set(x, 0.18 + h - 0.01, z);
      cup.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.12;
      const lf = new THREE.Mesh(leafGeo, leafBrightMat);
      lf.position.set(x, 0.19, z);
      lf.rotation.set(-0.9, idx * 1.4, 0);
      group.add(st, cup, lf);
    });
    return { handled: true };
  }

  if (kind === 'yard-bed-lavender') {
    buildRaisedBedBase(t, group, castShadows, '#B98D60');
    const spikeGeo = createLavenderSpikeGeo(t);
    const sageMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6F9974', roughness: 0.8 }));
    const stemGeo = t.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.22, 5));
    const purpMats = ['#8B5CF6', '#A78BFA', '#7C3AED', '#9F7AEA'].map((c) =>
      t.mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }))
    );
    const sageSpray = makeAlphaSprayMat(makeBlossomSprayTex(t, ['#5E8A65', '#6F9974', '#85B08A'], '#85B08A', '#5E8A65', 42, 701, true));
    for (const bx of [-0.36, 0, 0.36]) {
      populateSprayCanopy(t, group, [new THREE.Vector3(bx, 0.29, 0)], 0.34, 0.24, sageSpray, sageSpray, 702 + Math.round(bx * 10), 4);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + bx;
        const rad = 0.07 + (i % 2) * 0.06;
        const dx = bx + Math.cos(a) * rad;
        const dz = Math.sin(a) * rad * 0.82;
        const st = new THREE.Mesh(stemGeo, sageMat);
        st.position.set(dx, 0.34, dz);
        st.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22);
        const sp = new THREE.Mesh(spikeGeo, purpMats[(i + 10) % purpMats.length]);
        sp.position.set(dx + Math.cos(a) * 0.03, 0.43 + (i % 2) * 0.04, dz + Math.sin(a) * 0.03);
        sp.rotation.copy(st.rotation);
        group.add(st, sp);
      }
    }
    return { handled: true };
  }

  if (kind === 'yard-bed-sunflower') {
    buildRaisedBedBase(t, group, castShadows, '#A8794D');
    const seedTex = makeCanvasTex(t, 96, (ctx, s) => {
      const grad = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
      grad.addColorStop(0, '#3C220E');
      grad.addColorStop(0.6, '#5A3418');
      grad.addColorStop(1, '#3D210B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#85532A';
      for (let i = 1; i < 95; i++) {
        const r = Math.sqrt(i / 95) * (s * 0.42);
        const a = i * 2.3999632;
        ctx.beginPath();
        ctx.arc(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const petalGeo = createSunflowerPetalsGeo(t);
    const petalMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.48, side: THREE.DoubleSide }));
    const discMat = t.mat(new THREE.MeshStandardMaterial({ map: seedTex, roughness: 0.9 }));
    const leafGeo = createCurvedBladeGeo(t, 0.22, 0.14, 0.05, 0.015, 2, 5);
    for (const [fx, fz, h, rot] of [[-0.4, -0.06, 0.62, 0.15], [-0.14, 0.08, 0.54, -0.1], [0.14, -0.08, 0.68, 0.08], [0.42, 0.04, 0.58, -0.18]]) {
      const st = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.014, 0.018, h, 7)), leafDarkMat);
      st.position.set(fx, 0.18 + h * 0.5, fz);
      st.castShadow = castShadows;
      const head = new THREE.Group();
      head.position.set(fx, 0.18 + h, fz + 0.02);
      head.rotation.set(-0.22, rot, 0);
      const pet = new THREE.Mesh(petalGeo, petalMat);
      const disc = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.062, 0.062, 0.024, 14)), discMat);
      disc.rotation.x = Math.PI / 2;
      head.add(pet, disc);
      for (let l = 0; l < 2; l++) {
        const lf = new THREE.Mesh(leafGeo, leafMidMat);
        lf.position.set(fx, 0.34 + l * 0.16, fz);
        lf.rotation.set(0.3, rot + (l === 0 ? 1.1 : -1.1), 0);
        group.add(lf);
      }
      group.add(st, head);
    }
    return { handled: true };
  }

  // =========================================================================
  // 142 & 141. ĐÈN LỐI ĐI & ĐÈN ĐÁ NHẬT TORO (FIXED NORMALS + CỬA SỔ ĐÈN!)
  // =========================================================================
  if (kind === 'yard-path-lantern-paper') {
    const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.08, 0.11, 0.05, 10)), stoneMat);
    base.position.y = 0.025;
    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.07, 0.04, 0),
      new THREE.Vector3(-0.07, 0.72, 0),
      new THREE.Vector3(0.01, 0.96, 0),
      new THREE.Vector3(0.14, 0.93, 0),
      new THREE.Vector3(0.15, 0.82, 0),
    ]);
    group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(hookCurve, 22, 0.012, 7, false)), ironMat));
    const glowMat = warmGlowMat('#FFF5D6', '#FFA93A', 1.0);
    const body = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.105, 14, 12)), glowMat);
    body.scale.set(0.88, 1.32, 0.88);
    body.position.set(0.15, 0.68, 0);
    const capT = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.048, 0.055, 0.022, 10)), darkWoodMat);
    capT.position.set(0.15, 0.81, 0);
    const capB = capT.clone();
    capB.position.y = 0.55;
    const ribGeo = t.geo(new THREE.TorusGeometry(0.09, 0.0045, 5, 16));
    for (const ry of [0.62, 0.68, 0.74]) {
      const rb = new THREE.Mesh(ribGeo, darkWoodMat);
      rb.rotation.x = Math.PI / 2;
      rb.position.set(0.15, ry, 0);
      group.add(rb);
    }
    const tas = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.007, 0.018, 0.1, 7)), t.mat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.7 })));
    tas.position.set(0.15, 0.49, 0);
    group.add(base, body, capT, capB, tas);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        glowMat.emissiveIntensity = 0.9 + Math.sin(elapsed * 2.1) * 0.14;
      },
    };
  }

  if (kind === 'yard-path-mushroom-lamp') {
    const glowMat = warmGlowMat('#FFF5D6', '#FFC15E', 1.25);
    const stemMat = warmGlowMat('#FFF3DD', '#FFD28A', 0.32);
    const capRed = t.mat(new THREE.MeshStandardMaterial({ color: '#DC2C26', roughness: 0.32 }));
    const dotMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFDF5', roughness: 0.48 }));
    const mossMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4E823A', roughness: 0.92 }));
    const stemPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.036, 0.1),
      new THREE.Vector2(0.028, 0.24),
      new THREE.Vector2(0.048, 0.29),
      new THREE.Vector2(0.028, 0.33),
      new THREE.Vector2(0.034, 0.37),
      new THREE.Vector2(0.0, 0.37),
    ];
    const stemGeo = t.geo(new THREE.LatheGeometry(stemPts, 14));
    const capBellPts = [
      new THREE.Vector2(0.155, 0.0),
      new THREE.Vector2(0.145, 0.042),
      new THREE.Vector2(0.105, 0.098),
      new THREE.Vector2(0.048, 0.132),
      new THREE.Vector2(0.0, 0.142),
    ];
    const capGeo = t.geo(new THREE.LatheGeometry(capBellPts, 18));

    const baseMoss = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.24, 14, 8)), mossMat);
    baseMoss.scale.set(1.15, 0.14, 1.0);
    baseMoss.position.y = 0.012;
    group.add(baseMoss);

    const cluster: Array<[number, number, number, number]> = [
      [0.0, 0.0, 1.05, 0.04],
      [-0.145, 0.09, 0.72, -0.16],
      [0.135, -0.075, 0.62, 0.18],
    ];
    for (const [mx, mz, sc, tilt] of cluster) {
      const m = new THREE.Group();
      m.position.set(mx, 0.015, mz);
      m.scale.setScalar(sc);
      m.rotation.z = tilt;
      const st = new THREE.Mesh(stemGeo, stemMat);
      st.castShadow = castShadows;
      const gill = new THREE.Mesh(t.geo(new THREE.CircleGeometry(0.148, 16)), glowMat);
      gill.rotation.x = Math.PI / 2;
      gill.position.y = 0.355;
      const bulb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.046, 10, 8)), glowMat);
      bulb.position.y = 0.345;
      const cap = new THREE.Mesh(capGeo, capRed);
      cap.position.y = 0.35;
      cap.castShadow = castShadows;
      m.add(st, gill, bulb, cap);
      // Iconic Snow White cream-white polka dots hugging the rounded red cap!
      const spotOffsets: Array<[number, number, number]> = [
        [0.0, 0.486, 0.01],
        [0.088, 0.44, 0.052],
        [-0.084, 0.445, 0.048],
        [0.058, 0.425, -0.09],
        [-0.068, 0.42, -0.075],
        [0.015, 0.405, 0.125],
      ];
      for (const [dx, dy, dz] of spotOffsets) {
        const dot = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 8, 6)), dotMat);
        dot.scale.set(1.12, 0.42, 1.12);
        dot.position.set(dx, dy, dz);
        dot.lookAt(0, 0.32, 0);
        dot.rotateX(Math.PI / 2);
        m.add(dot);
      }
      group.add(m);
    }
    return {
      handled: true,
      updateBadge: (elapsed) => {
        glowMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 2.0) * 0.22;
      },
    };
  }

  if (kind === 'yard-toro-lantern') {
    // Authentic carved granite Kasuga Toro lantern with PROPER OUTWARD-FACING bottom-to-top Lathe winding!
    const basePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.3, 0.07),
      new THREE.Vector2(0.24, 0.11),
      new THREE.Vector2(0.18, 0.16),
      new THREE.Vector2(0.0, 0.16),
    ];
    const base = new THREE.Mesh(t.geo(new THREE.LatheGeometry(basePts, 6)), darkStoneMat);
    base.castShadow = castShadows;
    const shaft = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.088, 0.105, 0.44, 12)), stoneMat);
    shaft.position.y = 0.38;
    shaft.castShadow = castShadows;
    const midPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.14, 0.0),
      new THREE.Vector2(0.23, 0.05),
      new THREE.Vector2(0.25, 0.095),
      new THREE.Vector2(0.0, 0.095),
    ];
    const chudai = new THREE.Mesh(t.geo(new THREE.LatheGeometry(midPts, 6)), darkStoneMat);
    chudai.position.y = 0.6;
    const glowMat = warmGlowMat('#FFF2C6', '#FFB347', 1.15);
    const paperCore = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.115, 0.115, 0.23, 6)), glowMat);
    paperCore.position.y = 0.81;
    // Open hexagonal firebox frame mullions
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bar = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.032, 0.245, 0.032)), darkStoneMat);
      bar.position.set(Math.cos(a) * 0.14, 0.81, Math.sin(a) * 0.14);
      bar.rotation.y = -a;
      group.add(bar);
    }
    const roofPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.39, 0.025),
      new THREE.Vector2(0.3, 0.065),
      new THREE.Vector2(0.16, 0.13),
      new THREE.Vector2(0.055, 0.19),
      new THREE.Vector2(0.0, 0.19),
    ];
    const roof = new THREE.Mesh(t.geo(new THREE.LatheGeometry(roofPts, 6)), stoneMat);
    roof.position.y = 0.93;
    roof.castShadow = castShadows;
    const finialPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.075, 0.015),
      new THREE.Vector2(0.06, 0.055),
      new THREE.Vector2(0.022, 0.11),
      new THREE.Vector2(0.0, 0.135),
    ];
    const finial = new THREE.Mesh(t.geo(new THREE.LatheGeometry(finialPts, 10)), darkStoneMat);
    finial.position.y = 1.12;
    group.add(base, shaft, chudai, paperCore, roof, finial);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        glowMat.emissiveIntensity = 1.0 + Math.sin(elapsed * 2.2) * 0.16;
      },
    };
  }

  // =========================================================================
  // 139. DÂY ĐÈN TREO NGOÀI TRỜI (Dài 3.0m, trụ kim loại siêu mảnh cắm thẳng đất!)
  // =========================================================================
  if (
    kind === 'yard-string-lights-warm' ||
    kind === 'yard-string-lights-pastel' ||
    kind === 'yard-string-lights-star'
  ) {
    const isStar = kind === 'yard-string-lights-star';
    const isPastel = kind === 'yard-string-lights-pastel';
    const postX = 1.46;
    const postH = 2.08;
    const poleMat = isPastel ? bronzeMat : ironMat;

    for (const sx of [-postX, postX]) {
      const stake = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.016, 0.02, postH, 8)), poleMat);
      stake.position.set(sx, postH * 0.5, 0);
      stake.castShadow = castShadows;
      const cap = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.026, 8, 6)), brassMat);
      cap.position.set(sx, postH + 0.01, 0);
      group.add(stake, cap);
      if (isStar) {
        const crook = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx, postH - 0.08, 0),
          new THREE.Vector3(sx > 0 ? sx - 0.14 : sx + 0.14, postH + 0.16, 0),
          new THREE.Vector3(sx > 0 ? sx - 0.24 : sx + 0.24, postH + 0.08, 0),
        ]);
        group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(crook, 10, 0.01, 6, false)), ironMat));
      }
    }

    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-postX, postH - 0.02, 0),
      new THREE.Vector3(-0.72, postH - 0.26, 0),
      new THREE.Vector3(0, postH - 0.36, 0),
      new THREE.Vector3(0.72, postH - 0.26, 0),
      new THREE.Vector3(postX, postH - 0.02, 0),
    ]);
    group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(cordCurve, 30, 0.009, 6, false)), ironMat));

    const bulbMats: THREE.MeshStandardMaterial[] = [];
    const pastelCols = ['#FFA1A8', '#FFE27A', '#9DE8C9', '#99D5F7', '#E4B7F7'];
    const bulbGeo = t.geo(isPastel ? new THREE.SphereGeometry(0.088, 12, 10) : new THREE.SphereGeometry(0.056, 10, 8));
    const starGeo = createStarGeo(t, 0.082, 0.035, 0.018);
    const dropGeo = t.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.11, 5));

    const count = isPastel ? 9 : 11;
    for (let i = 1; i <= count; i++) {
      const pt = cordCurve.getPointAt(i / (count + 1));
      const drop = new THREE.Mesh(dropGeo, ironMat);
      drop.position.set(pt.x, pt.y - 0.055, 0);
      group.add(drop);
      const col = isPastel ? pastelCols[(i - 1) % pastelCols.length] : '#FFF6CC';
      const em = isPastel ? col : '#FFBE3F';
      const mat = warmGlowMat(col, em, 1.15);
      bulbMats.push(mat);
      const m = new THREE.Mesh(isStar && i % 2 === 1 ? starGeo : bulbGeo, mat);
      m.position.set(pt.x, pt.y - (isPastel ? 0.16 : 0.12), 0);
      group.add(m);
    }
    return {
      handled: true,
      updateBadge: (elapsed) => {
        bulbMats.forEach((bm, idx) => {
          bm.emissiveIntensity = 0.92 + Math.sin(elapsed * 2.2 + idx * 0.8) * 0.2;
        });
      },
    };
  }

  // =========================================================================
  // 102. DÙ CHE NẮNG NGOÀI TRỜI (Vòm cong resort thanh lịch + 8 nan sườn dưới tán!)
  // =========================================================================
  if (
    kind === 'yard-parasol-cream' ||
    kind === 'yard-parasol-beach' ||
    kind === 'yard-parasol-floral'
  ) {
    const colA = kind === 'yard-parasol-cream' ? '#FAF3E3' : kind === 'yard-parasol-beach' ? '#2A628F' : '#F4CFD5';
    const colB = kind === 'yard-parasol-cream' ? '#8A9A78' : kind === 'yard-parasol-beach' ? '#F8FBFE' : '#FCF6F2';
    const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.24, 0.29, 0.08, 16)), darkStoneMat);
    base.position.y = 0.04;
    base.castShadow = castShadows;
    const poleMat = kind === 'yard-parasol-cream' ? teakMat : whiteMat;
    const pole = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.024, 0.028, 2.1, 10)), poleMat);
    pole.position.y = 1.09;
    pole.castShadow = castShadows;
    // Graceful curved resort dome profile (NOT a stiff cone!)
    const domePts = [
      new THREE.Vector2(1.06, 0.0),
      new THREE.Vector2(0.92, 0.14),
      new THREE.Vector2(0.68, 0.28),
      new THREE.Vector2(0.36, 0.37),
      new THREE.Vector2(0.0, 0.41),
    ];
    const canopyTex = makeCanvasTex(t, 256, (ctx, s) => {
      const segs = 16;
      for (let i = 0; i < segs; i++) {
        ctx.fillStyle = i % 2 === 0 ? colA : colB;
        ctx.fillRect((i * s) / segs, 0, s / segs + 1, s);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, s * 0.9, s, s * 0.1);
    });
    const canopyMat = t.mat(new THREE.MeshStandardMaterial({ map: canopyTex, roughness: 0.72, side: THREE.DoubleSide }));
    const dome = new THREE.Mesh(t.geo(new THREE.LatheGeometry(domePts, 16)), canopyMat);
    dome.position.y = 1.76;
    dome.castShadow = castShadows;
    const valance = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(1.06, 1.06, 0.085, 16, 1, true)), canopyMat);
    valance.position.y = 1.72;
    // 8 visible under-canopy radial wooden ribs!
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.009, 0.009, 1.04, 5)), teakMat);
      rib.position.set(Math.cos(a) * 0.5, 1.88, Math.sin(a) * 0.5);
      rib.rotation.set(0, -a, Math.PI / 2 - 0.24);
      group.add(rib);
    }
    const finial = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.048, 8, 6)), brassMat);
    finial.position.y = 2.2;
    group.add(base, pole, dome, valance, finial);
    return { handled: true };
  }

  // =========================================================================
  // 147. HỘP THƯ ĐỎ LÁ CỜ GẠT
  // =========================================================================
  if (kind === 'yard-mailbox-red') {
    const redMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C93232', roughness: 0.28, metalness: 0.28 }));
    const darkRedMat = t.mat(new THREE.MeshStandardMaterial({ color: '#8F1E1E', roughness: 0.42, metalness: 0.25 }));
    const flagRedMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E11D48', roughness: 0.34, metalness: 0.15 }));
    const numberTex = makeCanvasTex(t, 256, (ctx, s) => {
      ctx.fillStyle = '#F7F1E1';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#B8893A';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, s - 20, s - 20);
      ctx.fillStyle = '#2B241E';
      ctx.font = 'bold 92px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('18', s / 2, s / 2 + 4);
    });
    const paperTex = makeCanvasTex(t, 128, (ctx, s) => {
      ctx.fillStyle = '#F4EFE4';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#334155';
      ctx.fillRect(10, 14, s - 20, 16);
      ctx.fillStyle = '#64748B';
      for (let y = 44; y < s - 12; y += 14) {
        ctx.fillRect(12, y, s - 24, 5);
      }
    });

    // Stepped round stone plinth with decorative moss collar & cute flower tuft
    const basePlinth = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.055, 16)), stoneMat);
    basePlinth.position.y = 0.027;
    basePlinth.receiveShadow = castShadows;
    const baseCap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.14, 0.19, 0.06, 12)), stoneMat);
    baseCap.position.y = 0.082;
    const postCollar = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.14, 0.06, 0.14)), whiteMat);
    postCollar.position.y = 0.135;
    group.add(basePlinth, baseCap, postCollar);

    // Mini flower bed tuft tucked beside the base
    const grassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4E9A4E', roughness: 0.78 }));
    for (let i = 0; i < 4; i++) {
      const a = -0.6 + i * 0.65;
      const tuft = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.055, 8, 6)), grassMat);
      tuft.scale.set(1.2, 0.62, 1.0);
      tuft.position.set(Math.cos(a) * 0.19, 0.06, Math.sin(a) * 0.19);
      const fl = createFlowerRosette(t, i % 2 === 0 ? whiteMat : t.mat(new THREE.MeshStandardMaterial({ color: '#F9A8D4', roughness: 0.5 })), brassMat, 0.036);
      fl.position.set(Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2);
      group.add(tuft, fl);
    }

    // Carved chamfered white wooden post + turned finial cap + curved knee brace!
    const post = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.088, 0.88, 0.088)), whiteMat);
    post.position.y = 0.56;
    post.castShadow = castShadows;
    const postTrim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.12, 0.032, 0.12)), whiteMat);
    postTrim.position.y = 0.72;
    const postTop = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.126, 0.034, 0.126)), whiteMat);
    postTop.position.y = 0.99;
    const brace = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.052, 0.28, 0.048)), whiteMat);
    brace.position.set(0, 0.86, 0.13);
    brace.rotation.x = 0.78;
    const braceB = brace.clone();
    braceB.position.z = -0.13;
    braceB.rotation.x = -0.78;
    const bracket = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.18, 0.042, 0.50)), whiteMat);
    bracket.position.y = 1.015;
    bracket.castShadow = castShadows;
    group.add(post, postTrim, postTop, brace, braceB, bracket);

    // Classic brass address plaque mounted neatly under front arm
    const plaqueMat = t.mat(new THREE.MeshStandardMaterial({ map: numberTex, roughness: 0.42 }));
    const plaque = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.022, 0.12, 0.16)), [plaqueMat, plaqueMat, brassMat, brassMat, brassMat, brassMat]);
    plaque.position.set(0, 0.84, 0.0);
    group.add(plaque);

    // Newspaper hollow tube cubby beneath shelf + rolled morning newspaper peeking out
    const newsTube = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.064, 0.064, 0.34, 16, 1, true)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#8F1E1E', roughness: 0.36, metalness: 0.28, side: THREE.DoubleSide }))
    );
    newsTube.rotation.x = Math.PI / 2;
    newsTube.position.set(0, 0.925, 0.12);
    const rolledPaper = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.28, 12)),
      t.mat(new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.78 }))
    );
    rolledPaper.rotation.x = Math.PI / 2;
    rolledPaper.rotation.z = 0.08;
    rolledPaper.position.set(0, 0.912, 0.19);
    group.add(newsTube, rolledPaper);

    // Arched classic extruded metal mailbox body with bevelled lip + dark recessed door seam
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-0.135, 0);
    bodyShape.lineTo(-0.135, 0.145);
    bodyShape.absarc(0, 0.145, 0.135, Math.PI, 0, true);
    bodyShape.lineTo(0.135, 0);
    bodyShape.closePath();
    const bodyGeo = t.geo(
      new THREE.ExtrudeGeometry(bodyShape, {
        depth: 0.44,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 2,
      })
    );
    bodyGeo.translate(0, 0, -0.22);
    const boxBody = new THREE.Mesh(bodyGeo, redMat);
    boxBody.position.y = 1.04;
    boxBody.castShadow = castShadows;
    boxBody.receiveShadow = castShadows;

    // Decorative gold trim stripe wrapping arched body + embossed front door frame
    const doorShape = new THREE.Shape();
    doorShape.moveTo(-0.12, 0.01);
    doorShape.lineTo(-0.12, 0.145);
    doorShape.absarc(0, 0.145, 0.12, Math.PI, 0, true);
    doorShape.lineTo(0.12, 0.01);
    doorShape.closePath();
    const doorGeo = t.geo(
      new THREE.ExtrudeGeometry(doorShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 })
    );
    const doorPanel = new THREE.Mesh(doorGeo, darkRedMat);
    doorPanel.position.set(0, 1.04, 0.228);
    const mailSlot = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.13, 0.018, 0.012)), brassMat);
    mailSlot.position.set(0, 1.18, 0.246);
    const handle = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 10, 8)), brassMat);
    handle.position.set(0, 1.245, 0.256);
    const hingeL = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.048, 8)), brassMat);
    hingeL.rotation.z = Math.PI / 2;
    hingeL.position.set(-0.075, 1.055, 0.245);
    const hingeR = hingeL.clone();
    hingeR.position.x = 0.075;
    // Gold embossed trim bands on side faces
    for (const sx of [-0.144, 0.144]) {
      const strip = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.008, 0.022, 0.41)), brassMat);
      strip.position.set(sx, 1.08, 0);
      group.add(strip);
    }

    // Classic raised metal red flag mounted on a round brass pivot bolt!
    const pivot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.026, 12)), brassMat);
    pivot.rotation.z = Math.PI / 2;
    pivot.position.set(0.146, 1.11, -0.06);
    const flagArm = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.012, 0.22, 0.022)), flagRedMat);
    flagArm.position.set(0.156, 1.21, -0.06);
    const flagTip = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.012, 0.072, 0.105)), flagRedMat);
    flagTip.position.set(0.156, 1.295, -0.018);
    // Cute gold finial rivet on top of rear ridge
    const backRivet = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 10)), brassMat);
    backRivet.position.set(0, 1.32, -0.18);

    group.add(boxBody, doorPanel, mailSlot, handle, hingeL, hingeR, pivot, flagArm, flagTip, backRivet);
    return { handled: true };
  }

  // =========================================================================
  // 157. TƯỢNG GỐM SÂN VƯỜN (Chú ếch ngọc trên lá sen & Chú lùn cổ tích đáng yêu!)
  // =========================================================================
  if (kind === 'yard-statue-frog') {
    // Lush notched lotus pad with subtle vein ribs & multi-petal pink lotus blossom
    const padShape = new THREE.Shape();
    padShape.absarc(0, 0, 0.29, 0.28, Math.PI * 2 - 0.28, false);
    padShape.lineTo(0, 0);
    padShape.closePath();
    const padGeo = t.geo(
      new THREE.ExtrudeGeometry(padShape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      })
    );
    padGeo.rotateX(Math.PI / 2);
    const padMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4F9E5A', roughness: 0.56 }));
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = 0.028;
    pad.receiveShadow = castShadows;
    group.add(pad);

    // Subtle lotus pad veins
    const veinMat = t.mat(new THREE.MeshStandardMaterial({ color: '#78C77C', roughness: 0.6 }));
    for (let i = 0; i < 6; i++) {
      const va = 0.75 + i * 0.85;
      const vein = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.22, 0.006, 0.009)), veinMat);
      vein.position.set(Math.cos(va) * 0.11, 0.036, Math.sin(va) * 0.11);
      vein.rotation.y = -va;
      group.add(vein);
    }

    // Smooth glossy chibi celadon frog (watertight Lathe body + wide happy head + front & hind limbs!)
    const frogMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6FC86A', roughness: 0.22, metalness: 0.04 }));
    const bellyMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F0FAE4', roughness: 0.32 }));
    const blushMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F59BB2', roughness: 0.38 }));
    const eyeWhiteMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.1 }));
    const pupilMat = t.mat(new THREE.MeshStandardMaterial({ color: '#1F242A', roughness: 0.08 }));
    const smileMat = t.mat(new THREE.MeshStandardMaterial({ color: '#39733C', roughness: 0.45 }));

    const bodyPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.115, 0.008),
      new THREE.Vector2(0.155, 0.068),
      new THREE.Vector2(0.15, 0.145),
      new THREE.Vector2(0.115, 0.21),
      new THREE.Vector2(0, 0.225),
    ];
    const body = new THREE.Mesh(t.geo(new THREE.LatheGeometry(bodyPts, 24)), frogMat);
    body.position.set(0, 0.032, -0.02);
    body.scale.set(1.06, 1, 0.96);
    body.castShadow = castShadows;
    body.receiveShadow = castShadows;

    const belly = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.112, 18, 14)), bellyMat);
    belly.scale.set(0.96, 0.88, 0.56);
    belly.position.set(0, 0.135, 0.072);

    const head = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.128, 22, 18)), frogMat);
    head.scale.set(1.22, 0.82, 0.96);
    head.position.set(0, 0.275, 0.015);
    head.castShadow = castShadows;

    // Gentle happy smiling mouth arc on front face
    const smile = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.056, 0.008, 6, 16, Math.PI * 0.8)), smileMat);
    smile.rotation.set(0.15, 0, Math.PI * 1.1);
    smile.position.set(0, 0.274, 0.124);
    group.add(body, belly, head, smile);

    // Symmetrical eye domes, glossy pupils, sparkles, blush cheeks, tucked hind legs & front arms!
    for (const s of [-1, 1]) {
      const dome = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.054, 16, 12)), frogMat);
      dome.position.set(s * 0.072, 0.352, 0.038);
      dome.castShadow = castShadows;
      const iris = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.034, 14, 12)), eyeWhiteMat);
      iris.position.set(s * 0.072, 0.355, 0.068);
      const pupil = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 12, 10)), pupilMat);
      pupil.position.set(s * 0.072, 0.355, 0.088);
      const spark = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.0075, 8, 6)), eyeWhiteMat);
      spark.position.set(s * 0.072 + 0.008, 0.365, 0.105);
      const blush = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.024, 10, 8)), blushMat);
      blush.scale.set(1.25, 0.65, 0.42);
      blush.position.set(s * 0.098, 0.256, 0.102);

      // Tucked folded hind leg + flat webbed foot resting flush on pad
      const thigh = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.068, 14, 12)), frogMat);
      thigh.scale.set(0.84, 0.72, 1.24);
      thigh.position.set(s * 0.125, 0.084, -0.045);
      thigh.rotation.y = s * -0.35;
      thigh.castShadow = castShadows;
      const hindFoot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.044, 0.05, 0.02, 10)), frogMat);
      hindFoot.scale.set(0.95, 1, 1.32);
      hindFoot.position.set(s * 0.145, 0.042, 0.032);
      hindFoot.rotation.y = s * 0.28;

      // Adorable front arm leaning slightly inward onto pad
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.105, 0.195, 0.025),
        new THREE.Vector3(s * 0.118, 0.115, 0.095),
        new THREE.Vector3(s * 0.078, 0.045, 0.122),
      ]);
      const arm = new THREE.Mesh(t.geo(new THREE.TubeGeometry(armCurve, 10, 0.026, 10, false)), frogMat);
      arm.castShadow = castShadows;
      const hand = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.03, 10, 8)), frogMat);
      hand.scale.set(1.15, 0.55, 1.2);
      hand.position.set(s * 0.076, 0.042, 0.128);
      group.add(dome, iris, pupil, spark, blush, thigh, hindFoot, arm, hand);
    }

    // Scalloped 5-point golden mini crown sitting flush between eye domes
    const crownBand = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.042, 0.035, 0.034, 12)), brassMat);
    crownBand.position.set(0, 0.382, 0.014);
    group.add(crownBand);
    for (let i = 0; i < 5; i++) {
      const ca = (i / 5) * Math.PI * 2;
      const pt = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.014, 0.032, 6)), brassMat);
      pt.position.set(Math.cos(ca) * 0.032, 0.408, 0.014 + Math.sin(ca) * 0.032);
      const bead = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.008, 8, 6)), brassMat);
      bead.position.set(Math.cos(ca) * 0.032, 0.424, 0.014 + Math.sin(ca) * 0.032);
      group.add(pt, bead);
    }

    // Sculpted multi-petal pink lotus blossom beside frog
    const lotusGrp = new THREE.Group();
    lotusGrp.position.set(0.195, 0.038, 0.125);
    const lotusCenter = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 10, 8)), brassMat);
    lotusCenter.scale.set(1, 0.72, 1);
    lotusCenter.position.y = 0.014;
    lotusGrp.add(lotusCenter);
    const lotusPink = t.mat(new THREE.MeshStandardMaterial({ color: '#F48FB1', roughness: 0.42 }));
    for (let ring = 0; ring < 2; ring++) {
      const count = ring === 0 ? 6 : 6;
      const tilt = ring === 0 ? 0.55 : 0.95;
      for (let i = 0; i < count; i++) {
        const pa = (i / count) * Math.PI * 2 + ring * 0.5;
        const petal = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.028, 8, 6)), ring === 0 ? petalPinkMat : lotusPink);
        petal.scale.set(0.65, 1.35, 0.35);
        petal.position.set(Math.cos(pa) * (0.024 + ring * 0.016), 0.02, Math.sin(pa) * (0.024 + ring * 0.016));
        petal.rotation.y = -pa + Math.PI / 2;
        petal.rotation.x = tilt;
        lotusGrp.add(petal);
      }
    }
    group.add(lotusGrp);
    return { handled: true };
  }

  if (kind === 'yard-statue-gnome') {
    // Clean round mossy-stone garden plinth
    const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.21, 0.235, 0.045, 22)), stoneMat);
    base.position.y = 0.0225;
    base.receiveShadow = castShadows;
    const redMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D94B3E', roughness: 0.34 }));
    const tealMat = t.mat(new THREE.MeshStandardMaterial({ color: '#458373', roughness: 0.42 }));
    const skinMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FAD0B4', roughness: 0.46 }));
    const noseMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F2A38F', roughness: 0.4 }));
    const beardMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFBF2', roughness: 0.82 }));
    const bootMat = t.mat(new THREE.MeshStandardMaterial({ color: '#5A3B2B', roughness: 0.55 }));
    const eyeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#24201E', roughness: 0.14 }));

    // Cute rounded boots peeking cleanly beneath the tunic
    for (const s of [-1, 1]) {
      const boot = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.056, 12, 10)), bootMat);
      boot.scale.set(0.82, 0.65, 1.32);
      boot.position.set(s * 0.072, 0.068, 0.045);
      boot.castShadow = castShadows;
      group.add(boot);
    }

    // Smooth closed ceramic bell tunic (Lathe bottom-to-top)
    const tunicPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.148, 0.008),
      new THREE.Vector2(0.162, 0.10),
      new THREE.Vector2(0.142, 0.21),
      new THREE.Vector2(0.105, 0.295),
      new THREE.Vector2(0, 0.305),
    ];
    const tunic = new THREE.Mesh(t.geo(new THREE.LatheGeometry(tunicPts, 24)), tealMat);
    tunic.position.y = 0.065;
    tunic.castShadow = castShadows;
    const belt = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.146, 0.017, 10, 24)), bootMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.215;
    const buckle = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.052, 0.046, 0.022)), brassMat);
    buckle.position.set(0, 0.215, 0.155);
    const buckleInner = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.028, 0.024, 0.026)), bootMat);
    buckleInner.position.set(0, 0.215, 0.155);
    group.add(base, tunic, belt, buckle, buckleInner);

    // Chubby friendly ceramic head WITH twinkling eyes, rosy cheeks & round button nose!
    const head = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.102, 20, 16)), skinMat);
    head.position.set(0, 0.39, 0.005);
    head.castShadow = castShadows;
    const nose = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.031, 14, 10)), noseMat);
    nose.position.set(0, 0.382, 0.112);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.013, 10, 8)), eyeMat);
      eye.position.set(s * 0.038, 0.408, 0.094);
      const glint = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.0045, 6, 5)), beardMat);
      glint.position.set(s * 0.038 + 0.004, 0.413, 0.105);
      const cheek = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.02, 8, 6)), noseMat);
      cheek.scale.set(1.25, 0.72, 0.45);
      cheek.position.set(s * 0.068, 0.382, 0.082);
      // Cute fluffy mustache curl under nose
      const stache = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.038, 12, 8)), beardMat);
      stache.scale.set(1.25, 0.62, 0.72);
      stache.position.set(s * 0.036, 0.355, 0.098);
      stache.rotation.z = s * -0.25;
      group.add(eye, glint, cheek, stache);
    }

    // Lush sculpted beard hugging tunic smoothly (no floating flat disc!)
    const beardPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.045, 0.028),
      new THREE.Vector2(0.088, 0.11),
      new THREE.Vector2(0.095, 0.175),
      new THREE.Vector2(0, 0.195),
    ];
    const beard = new THREE.Mesh(t.geo(new THREE.LatheGeometry(beardPts, 18)), beardMat);
    beard.scale.set(1.06, 1, 0.62);
    beard.position.set(0, 0.185, 0.09);
    beard.castShadow = castShadows;
    group.add(head, nose, beard);

    // Sculpted arms & mittens (right arm holding a warm little iron lantern by its ring!)
    for (const s of [-1, 1]) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.112, 0.315, 0.0),
        new THREE.Vector3(s * 0.158, 0.255, 0.032),
        new THREE.Vector3(s * 0.145, 0.228, 0.09),
      ]);
      const arm = new THREE.Mesh(t.geo(new THREE.TubeGeometry(armCurve, 10, 0.034, 10, false)), tealMat);
      arm.castShadow = castShadows;
      const mitten = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.033, 10, 8)), skinMat);
      mitten.position.set(s * 0.145, 0.228, 0.098);
      group.add(arm, mitten);
    }
    // Lantern securely dangling from the gnome's right mitten!
    const ironMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2F353B', roughness: 0.42, metalness: 0.65 }));
    const lanternGrp = new THREE.Group();
    lanternGrp.position.set(0.148, 0.155, 0.11);
    const lHandle = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.024, 0.005, 6, 14, Math.PI)), ironMat);
    lHandle.position.y = 0.056;
    const lCap = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.044, 0.03, 8)), ironMat);
    lCap.position.y = 0.042;
    const lGlass = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.026, 0.06, 8)), warmGlowMat('#FFF1C4', '#FFBF54', 1.15));
    const lBase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.034, 0.036, 0.016, 8)), ironMat);
    lBase.position.y = -0.036;
    lanternGrp.add(lHandle, lCap, lGlass, lBase);
    group.add(lanternGrp);

    // Smooth seamless drooping red pointed hat built with plump rolled brim + bent Lathe cone!
    const hatBrim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.105, 0.028, 12, 24)), beardMat);
    hatBrim.rotation.x = Math.PI / 2 - 0.14;
    hatBrim.position.set(0, 0.445, -0.008);
    const hatPts = [
      new THREE.Vector2(0.118, 0),
      new THREE.Vector2(0.106, 0.08),
      new THREE.Vector2(0.082, 0.17),
      new THREE.Vector2(0.05, 0.26),
      new THREE.Vector2(0.022, 0.34),
      new THREE.Vector2(0, 0.38),
    ];
    const hatGeo = t.geo(new THREE.LatheGeometry(hatPts, 22));
    // Gently bend the hat vertices backward into an adorable fairy-tale droop (zero seam holes!)
    const pos = hatGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const tBend = Math.max(0, y / 0.38);
      pos.setZ(i, pos.getZ(i) - tBend * tBend * 0.14);
      pos.setX(i, pos.getX(i) + tBend * tBend * 0.045);
    }
    hatGeo.computeVertexNormals();
    const hat = new THREE.Mesh(hatGeo, redMat);
    hat.position.set(0, 0.44, -0.008);
    hat.rotation.x = -0.14;
    hat.castShadow = castShadows;
    const pom = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.028, 10, 8)), beardMat);
    pom.position.set(0.045, 0.79, -0.2);
    group.add(hatBrim, hat, pom);
    return { handled: true };
  }

  // =========================================================================
  // 150. NHÀ CHIM CỘT GỖ CAO (Board-and-batten cottage birdhouse + 2 songbirds!)
  // =========================================================================
  if (kind === 'yard-birdhouse') {
    const mound = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.15, 0.2, 0.06, 12)), stoneMat);
    mound.position.y = 0.03;
    const post = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.036, 0.044, 1.32, 10)), whiteMat);
    post.position.y = 0.68;
    post.castShadow = castShadows;
    const plat = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.38, 0.038, 0.38)), creamMat);
    plat.position.y = 1.34;
    const house = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.28, 0.28, 0.28)), t.mat(new THREE.MeshStandardMaterial({ color: '#9CC5B6', roughness: 0.56 })));
    house.position.y = 1.5;
    house.castShadow = castShadows;
    const roofMat = t.mat(new THREE.MeshStandardMaterial({ map: makeShingleTex(t, '#C96D4E', 1, 1), roughness: 0.68 }));
    const rF = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.38, 0.038, 0.24)), roofMat);
    rF.position.set(0, 1.7, 0.085);
    rF.rotation.x = 0.62;
    const rB = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.38, 0.038, 0.24)), roofMat);
    rB.position.set(0, 1.7, -0.085);
    rB.rotation.x = -0.62;
    const holeRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.056, 0.012, 6, 14)), whiteMat);
    holeRing.position.set(0, 1.52, 0.145);
    const hole = new THREE.Mesh(t.geo(new THREE.CircleGeometry(0.05, 14)), darkWoodMat);
    hole.position.set(0, 1.52, 0.143);
    const perch = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 6)), teakMat);
    perch.rotation.x = Math.PI / 2;
    perch.position.set(0, 1.44, 0.19);
    // Cute perched blue & yellow songbirds with tail feathers!
    for (const [col, bx, by, bz, ry] of [['#38BDF8', 0, 1.47, 0.2, 0.15], ['#FACC15', -0.08, 1.75, 0.07, -0.4]] as const) {
      const bm = t.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 }));
      const bg = new THREE.Group();
      bg.position.set(bx, by, bz);
      bg.rotation.y = ry;
      const body = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.042, 10, 8)), bm);
      body.scale.set(0.85, 0.85, 1.3);
      const hd = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.03, 10, 8)), bm);
      hd.position.set(0, 0.035, 0.04);
      const bk = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.01, 0.03, 5)), brassMat);
      bk.rotation.x = Math.PI / 2;
      bk.position.set(0, 0.035, 0.075);
      const tail = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.016, 0.055, 5)), bm);
      tail.rotation.x = -1.2;
      tail.position.set(0, 0.02, -0.065);
      bg.add(body, hd, bk, tail);
      group.add(bg);
    }
    group.add(mound, post, plat, house, rF, rB, holeRing, hole, perch);
    return { handled: true };
  }

  // =========================================================================
  // 132. BÃI NẤM ĐỎ CỔ TÍCH (Chân nấm Lathe cong mềm + mang nấm phát sáng + chấm trắng tinh tế!)
  // =========================================================================
  if (kind === 'yard-fairy-mushrooms') {
    const mound = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.56, 20, 12)), t.mat(new THREE.MeshStandardMaterial({ color: '#4E823A', roughness: 0.92 })));
    mound.scale.set(1, 0.12, 1);
    mound.position.y = 0.01;
    group.add(mound);
    const stemPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.065, 0), new THREE.Vector2(0.048, 0.12),
      new THREE.Vector2(0.035, 0.28), new THREE.Vector2(0.065, 0.34), new THREE.Vector2(0.032, 0.38),
      new THREE.Vector2(0.038, 0.44), new THREE.Vector2(0, 0.44),
    ];
    const stemGeo = t.geo(new THREE.LatheGeometry(stemPts, 14));
    const capPts = [
      new THREE.Vector2(0.18, 0), new THREE.Vector2(0.165, 0.05), new THREE.Vector2(0.115, 0.115),
      new THREE.Vector2(0.045, 0.155), new THREE.Vector2(0, 0.162),
    ];
    const capGeo = t.geo(new THREE.LatheGeometry(capPts, 20));
    const capRed = t.mat(new THREE.MeshStandardMaterial({ color: '#DE2B26', roughness: 0.3 }));
    const dotMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFDF5', roughness: 0.44 }));
    const stemGlow = warmGlowMat('#FFF6E0', '#FFD282', 0.34);
    const orbGlow = warmGlowMat('#E3FFF2', '#64F5AC', 1.25);
    const grassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4B8E3B', roughness: 0.72, side: THREE.DoubleSide }));

    const list: Array<[number, number, number, number]> = [
      [0.02, -0.02, 1.08, 0.05],
      [-0.26, 0.16, 0.8, -0.15],
      [0.25, 0.14, 0.68, 0.18],
      [-0.22, -0.22, 0.56, -0.1],
      [0.22, -0.2, 0.48, 0.12],
    ];
    for (const [mx, mz, sc, tilt] of list) {
      const m = new THREE.Group();
      m.position.set(mx, 0.02, mz);
      m.scale.setScalar(sc);
      m.rotation.z = tilt;
      const st = new THREE.Mesh(stemGeo, stemGlow);
      st.castShadow = castShadows;
      const cap = new THREE.Mesh(capGeo, capRed);
      cap.position.y = 0.41;
      cap.castShadow = castShadows;
      const gill = new THREE.Mesh(t.geo(new THREE.CircleGeometry(0.175, 18)), stemGlow);
      gill.rotation.x = Math.PI / 2;
      gill.position.y = 0.412;
      m.add(st, cap, gill);
      const spots: Array<[number, number, number, number]> = [
        [0.01, 0.568, 0.015, 1.15],
        [0.098, 0.522, 0.048, 1.0],
        [-0.094, 0.525, 0.052, 0.92],
        [0.055, 0.502, -0.098, 0.9],
        [-0.068, 0.495, -0.088, 1.05],
        [0.018, 0.478, 0.136, 0.86],
        [0.132, 0.474, -0.032, 0.82],
      ];
      for (const [dx, dy, dz, ds] of spots) {
        const dot = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022 * ds, 8, 6)), dotMat);
        dot.scale.set(1.15, 0.42, 1.15);
        dot.position.set(dx, dy, dz);
        dot.lookAt(0, 0.39, 0);
        dot.rotateX(Math.PI / 2);
        m.add(dot);
      }
      group.add(m);
    }
    // Delicate grass tufts around the mossy fairy mound
    for (let i = 0; i < 8; i++) {
      const ga = (i / 8) * Math.PI * 2 + 0.25;
      const blade = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.024, 0.13 + (i % 3) * 0.03, 4)), grassMat);
      blade.position.set(Math.cos(ga) * 0.38, 0.07, Math.sin(ga) * 0.38);
      blade.rotation.set((i % 2 === 0 ? 1 : -1) * 0.18, ga, 0.14);
      group.add(blade);
    }
    const orbs: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const o = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.028, 8, 6)), orbGlow);
      o.position.set(Math.cos(a) * 0.4, 0.16 + (i % 2) * 0.08, Math.sin(a) * 0.4);
      orbs.push(o);
      group.add(o);
    }
    return {
      handled: true,
      updateBadge: (elapsed) => {
        orbGlow.emissiveIntensity = 0.9 + Math.sin(elapsed * 2.5) * 0.35;
        orbs.forEach((o, i) => {
          o.position.y = 0.16 + (i % 2) * 0.08 + Math.sin(elapsed * 1.9 + i) * 0.03;
        });
      },
    };
  }

  // =========================================================================
  // 153. XE ĐẨY GỖ CHỞ HOA (Thùng gỗ vát thanh thoát + hoa hồng/lá vẽ tay mềm!)
  // =========================================================================
  if (kind === 'yard-flower-wheelbarrow') {
    const tire = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.18, 0.02, 8, 22)), ironMat);
    tire.position.set(-0.46, 0.2, 0);
    tire.castShadow = castShadows;
    const hub = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.055, 8)), oakMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(-0.46, 0.2, 0);
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.34, 5)), teakMat);
      sp.position.set(-0.46, 0.2, 0);
      sp.rotation.z = (i / 8) * Math.PI;
      group.add(sp);
    }
    for (const sz of [-0.18, 0.18]) {
      const shaft = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 8)), teakMat);
      shaft.rotation.z = Math.PI / 2 + 0.11;
      shaft.position.set(0.08, 0.3, sz);
      shaft.castShadow = castShadows;
      const leg = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.034, 0.29, 0.034)), darkWoodMat);
      leg.position.set(0.28, 0.145, sz);
      group.add(shaft, leg);
    }
    // Tapered slatted wooden garden barrow tray
    const floor = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.62, 0.03, 0.38)), oakMat);
    floor.position.set(-0.02, 0.31, 0);
    for (const sz of [-0.2, 0.2]) {
      const side = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.68, 0.22, 0.03)), oakMat);
      side.position.set(-0.02, 0.42, sz);
      side.rotation.x = sz > 0 ? 0.14 : -0.14;
      side.castShadow = castShadows;
      group.add(side);
    }
    const front = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.03, 0.24, 0.42)), teakMat);
    front.position.set(-0.34, 0.43, 0);
    front.rotation.z = 0.22;
    const back = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.03, 0.2, 0.42)), teakMat);
    back.position.set(0.3, 0.41, 0);
    back.rotation.z = -0.14;
    const leafTex = makeBlossomSprayTex(t, ['#3B7E39', '#529C47', '#6BB554', '#86C866'], '#86C866', '#3B7E39', 50, 811, true);
    const flowerTex = makeBlossomSprayTex(t, ['#FBCFE8', '#F472B6', '#FDE047', '#C084FC', '#FFFFFF'], '#F59E0B', '#4B7A43', 44, 812, false);
    populateSprayCanopy(
      t,
      group,
      [new THREE.Vector3(-0.16, 0.56, 0), new THREE.Vector3(0.08, 0.59, 0), new THREE.Vector3(0.22, 0.54, 0)],
      0.42,
      0.34,
      makeAlphaSprayMat(leafTex),
      makeAlphaSprayMat(flowerTex),
      813,
      5
    );
    group.add(tire, hub, floor, front, back);
    return { handled: true };
  }

  // =========================================================================
  // 151. XE ĐẠP CỔ GIỎ HOA (Khung cong Dutch cruiser mượt, 12 nan hoa mảnh!)
  // =========================================================================
  if (kind === 'yard-vintage-bicycle') {
    const mintMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6CC4B8', roughness: 0.24, metalness: 0.35 }));
    const tireMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2F3033', roughness: 0.82 }));
    const leatherMat = t.mat(new THREE.MeshStandardMaterial({ color: '#8C5230', roughness: 0.52 }));
    const wickerMat = t.mat(new THREE.MeshStandardMaterial({ color: '#CE9B5E', roughness: 0.82 }));
    const chromeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E5E7EB', roughness: 0.16, metalness: 0.9 }));

    for (const wx of [-0.42, 0.42]) {
      const tire = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.245, 0.024, 10, 28)), tireMat);
      tire.position.set(wx, 0.268, 0);
      tire.castShadow = castShadows;
      const whitewall = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.226, 0.008, 6, 26)), creamMat);
      whitewall.position.set(wx, 0.268, 0);
      const rim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.215, 0.009, 6, 26)), chromeMat);
      rim.position.set(wx, 0.268, 0);
      group.add(tire, whitewall, rim);
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.0035, 0.0035, 0.425, 4)), chromeMat);
        sp.position.set(wx, 0.268, 0);
        sp.rotation.z = (i / 6) * Math.PI;
        group.add(sp);
      }
      const fender = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.272, 0.015, 6, 20, Math.PI * 0.88)), mintMat);
      fender.position.set(wx, 0.268, 0);
      fender.rotation.z = 0.22;
      group.add(fender);
    }
    const addCurveTube = (pts: THREE.Vector3[], r = 0.015) => {
      const m = new THREE.Mesh(t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, r, 7, false)), mintMat);
      m.castShadow = castShadows;
      group.add(m);
    };
    addCurveTube([new THREE.Vector3(-0.42, 0.268, 0), new THREE.Vector3(-0.08, 0.27, 0)]);
    addCurveTube([new THREE.Vector3(-0.42, 0.268, 0), new THREE.Vector3(-0.16, 0.62, 0)]);
    addCurveTube([new THREE.Vector3(-0.08, 0.27, 0), new THREE.Vector3(-0.19, 0.72, 0)]);
    addCurveTube([new THREE.Vector3(-0.08, 0.27, 0), new THREE.Vector3(0.08, 0.34, 0), new THREE.Vector3(0.29, 0.68, 0)]);
    addCurveTube([new THREE.Vector3(-0.15, 0.56, 0), new THREE.Vector3(0.05, 0.44, 0), new THREE.Vector3(0.28, 0.62, 0)]);
    addCurveTube([new THREE.Vector3(0.42, 0.268, 0), new THREE.Vector3(0.28, 0.86, 0)]);
    const seat = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.09, 10, 8)), leatherMat);
    seat.scale.set(1.18, 0.32, 0.78);
    seat.position.set(-0.2, 0.74, 0);
    const hBarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, 0.86, -0.18),
      new THREE.Vector3(0.28, 0.89, -0.09),
      new THREE.Vector3(0.28, 0.88, 0),
      new THREE.Vector3(0.28, 0.89, 0.09),
      new THREE.Vector3(0.2, 0.86, 0.18),
    ]);
    group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(hBarCurve, 16, 0.011, 6, false)), chromeMat));
    const bell = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.024, 8, 6)), brassMat);
    bell.position.set(0.27, 0.915, 0.09);
    const basket = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.145, 0.115, 0.2, 12)), wickerMat);
    basket.position.set(0.42, 0.73, 0);
    basket.castShadow = castShadows;
    const fTex = makeBlossomSprayTex(t, ['#FBCFE8', '#F472B6', '#FDE047', '#FFFFFF'], '#F59E0B', '#4B7A43', 32, 822, false);
    populateSprayCanopy(t, group, [new THREE.Vector3(0.42, 0.86, 0)], 0.28, 0.24, makeAlphaSprayMat(fTex), makeAlphaSprayMat(fTex), 823, 3);
    const stand = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.28, 5)), ironMat);
    stand.position.set(-0.1, 0.14, 0.08);
    stand.rotation.x = 0.42;
    group.add(seat, bell, basket, stand);
    return { handled: true };
  }

  // =========================================================================
  // 109. GHẾ BĂNG CÔNG VIÊN CHÂN SẮT UỐN
  // =========================================================================
  if (kind === 'yard-park-bench-iron') {
    for (const sx of [-0.58, 0.58]) {
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.02, 0.2),
        new THREE.Vector3(sx, 0.36, 0.18),
        new THREE.Vector3(sx, 0.56, 0.14),
        new THREE.Vector3(sx, 0.55, -0.18),
        new THREE.Vector3(sx, 0.8, -0.25),
      ]);
      const frame = new THREE.Mesh(t.geo(new THREE.TubeGeometry(legCurve, 22, 0.024, 7, false)), ironMat);
      frame.castShadow = castShadows;
      const backLeg = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 6)), ironMat);
      backLeg.position.set(sx, 0.19, -0.18);
      const scroll = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.082, 0.013, 6, 14)), ironMat);
      scroll.rotation.y = Math.PI / 2;
      scroll.position.set(sx, 0.24, 0.02);
      group.add(frame, backLeg, scroll);
    }
    for (let i = 0; i < 4; i++) {
      const slat = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.36, 0.032, 0.082)), teakMat);
      slat.position.set(0, 0.38, -0.13 + i * 0.098);
      slat.castShadow = castShadows;
      group.add(slat);
    }
    for (let i = 0; i < 3; i++) {
      const bSlat = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.36, 0.085, 0.032)), teakMat);
      bSlat.position.set(0, 0.56 + i * 0.115, -0.21 - i * 0.022);
      bSlat.rotation.x = -0.22;
      bSlat.castShadow = castShadows;
      group.add(bSlat);
    }
    return { handled: true };
  }

  // =========================================================================
  // 110. BÀN PICNIC GỖ BĂNG LIỀN (Nan gỗ từng thanh + khăn caro rủ mềm, ngồi được!)
  // =========================================================================
  if (kind === 'yard-picnic-table') {
    const runnerTex = makeCanvasTex(t, 128, (ctx, s) => {
      ctx.fillStyle = '#FFF9F0';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(208, 72, 66, 0.58)';
      for (let i = 0; i < s; i += 32) {
        ctx.fillRect(i, 0, 16, s);
        ctx.fillRect(0, i, s, 16);
      }
    }, 2, 1);
    const rMat = t.mat(new THREE.MeshStandardMaterial({ map: runnerTex, roughness: 0.82 }));
    for (const sx of [-0.62, 0.62]) {
      const legL = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.075, 0.82, 0.075)), darkWoodMat);
      legL.position.set(sx, 0.37, 0.24);
      legL.rotation.x = -0.34;
      legL.castShadow = castShadows;
      const legR = legL.clone();
      legR.position.z = -0.24;
      legR.rotation.x = 0.34;
      const bar = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.07, 0.065, 1.38)), darkWoodMat);
      bar.position.set(sx, 0.34, 0);
      group.add(legL, legR, bar);
    }
    // Individual beveled tabletop planks
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.66, 0.048, 0.165)), oakMat);
      pl.position.set(0, 0.74, -0.26 + i * 0.174);
      pl.castShadow = castShadows;
      pl.receiveShadow = castShadows;
      group.add(pl);
    }
    const runner = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.46, 0.056, 0.74)), rMat);
    runner.position.y = 0.744;
    for (const sz of [-0.375, 0.375]) {
      const flap = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.46, 0.14, 0.016)), rMat);
      flap.position.set(0, 0.675, sz);
      group.add(flap);
    }
    for (const sz of [-0.56, 0.56]) {
      for (const off of [-0.058, 0.058]) {
        const bp = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.66, 0.046, 0.108)), oakMat);
        bp.position.set(0, 0.4, sz + off);
        bp.castShadow = castShadows;
        group.add(bp);
      }
    }
    // Cute woven picnic basket & pitcher!
    const basket = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.28, 0.14, 0.2)), t.mat(new THREE.MeshStandardMaterial({ color: '#CE9B5E', roughness: 0.82 })));
    basket.position.set(-0.34, 0.835, 0.02);
    const bLid = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.295, 0.032, 0.215)), oakMat);
    bLid.position.set(-0.34, 0.915, 0.02);
    const bowl = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.125, 0.075, 0.055, 14)), whiteMat);
    bowl.position.set(0.02, 0.8, 0);
    const ap = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.038, 8, 6)), t.mat(new THREE.MeshStandardMaterial({ color: '#DC3B34', roughness: 0.3 })));
    ap.position.set(-0.01, 0.84, 0.02);
    const or = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 8, 6)), t.mat(new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.36 })));
    or.position.set(0.05, 0.836, -0.02);
    group.add(runner, basket, bLid, bowl, ap, or);
    return { handled: true };
  }

  // =========================================================================
  // 101. BỘ BÀN GHẾ ĐÁ CÔNG VIÊN
  // =========================================================================
  if (kind === 'yard-stone-table-set') {
    const granTex = makeStoneTex(t, '#E7E1D7');
    const granMat = t.mat(new THREE.MeshStandardMaterial({ map: granTex, roughness: 0.3 }));
    const rimMat = t.mat(new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.56 }));
    const tableTop = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.56, 0.56, 0.075, 24)), granMat);
    tableTop.position.y = 0.72;
    tableTop.castShadow = castShadows;
    tableTop.receiveShadow = castShadows;
    const pedPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.28, 0), new THREE.Vector2(0.24, 0.1),
      new THREE.Vector2(0.14, 0.3), new THREE.Vector2(0.19, 0.56), new THREE.Vector2(0.28, 0.69),
      new THREE.Vector2(0, 0.69),
    ];
    const ped = new THREE.Mesh(t.geo(new THREE.LatheGeometry(pedPts, 16)), rimMat);
    ped.castShadow = castShadows;
    group.add(tableTop, ped);
    const tray = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.17, 0.16, 0.018, 16)), teakMat);
    tray.position.y = 0.768;
    const pot = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.068, 10, 8)), whiteMat);
    pot.position.set(-0.04, 0.825, -0.02);
    const cup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.022, 0.036, 8)), whiteMat);
    cup.position.set(0.075, 0.794, 0.04);
    group.add(tray, pot, cup);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sx = Math.cos(a) * 0.76;
      const sz = Math.sin(a) * 0.76;
      const st = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.18, 0.16, 0.38, 14)), rimMat);
      st.position.set(sx, 0.19, sz);
      st.castShadow = castShadows;
      const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 14)), granMat);
      cap.position.set(sx, 0.4, sz);
      cap.castShadow = castShadows;
      group.add(st, cap);
    }
    return { handled: true };
  }

  // =========================================================================
  // 115. XƯỞNG VẼ & KỆ LÀM GỐM (Sửa lỗi chân giá vẽ đâm xuyên tranh & khay chạm bàn!)
  // =========================================================================
  if (kind === 'yard-pottery-easel') {
    const paintTex = makeCanvasTex(t, 256, (ctx, s) => {
      const g = ctx.createLinearGradient(0, 0, 0, s);
      g.addColorStop(0, '#6AB7EE');
      g.addColorStop(0.45, '#BCE4FA');
      g.addColorStop(0.62, '#FDE7BC');
      g.addColorStop(1, '#79B46B');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      // Soft clouds
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(s * 0.28, s * 0.24, 18, 0, Math.PI * 2);
      ctx.arc(s * 0.36, s * 0.22, 22, 0, Math.PI * 2);
      ctx.arc(s * 0.45, s * 0.25, 16, 0, Math.PI * 2);
      ctx.fill();
      // Sun
      ctx.fillStyle = '#FFE26A';
      ctx.beginPath();
      ctx.arc(s * 0.78, s * 0.24, 22, 0, Math.PI * 2);
      ctx.fill();
      // Distant blue hill
      ctx.fillStyle = '#6A9C72';
      ctx.beginPath();
      ctx.moveTo(0, s * 0.62);
      ctx.quadraticCurveTo(s * 0.3, s * 0.4, s * 0.62, s * 0.58);
      ctx.quadraticCurveTo(s * 0.82, s * 0.46, s, s * 0.58);
      ctx.lineTo(s, s);
      ctx.lineTo(0, s);
      ctx.fill();
      // Foreground meadow hill
      ctx.fillStyle = '#4E8E52';
      ctx.beginPath();
      ctx.moveTo(0, s * 0.74);
      ctx.quadraticCurveTo(s * 0.42, s * 0.54, s * 0.82, s * 0.72);
      ctx.lineTo(s, s * 0.66);
      ctx.lineTo(s, s);
      ctx.lineTo(0, s);
      ctx.fill();
      // Cute wildflower dots
      const dots = ['#FFF7D6', '#F9A8D4', '#FDE047'];
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = dots[i % 3];
        ctx.beginPath();
        ctx.arc(18 + ((i * 37) % (s - 36)), s * 0.78 + ((i * 23) % 44), 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Properly spaced wooden A-frame easel: legs, tray & framed canvas ALL share the SAME tilted plane!
    const easel = new THREE.Group();
    easel.position.set(-0.46, 0, 0.02);
    easel.rotation.y = 0.14;

    const frontPlane = new THREE.Group();
    frontPlane.position.set(0, 0, 0.16);
    frontPlane.rotation.x = -0.14; // Tilts top gently backward (-Z); legs stay strictly BEHIND canvas!

    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.036, 1.38, 0.036)), oakMat);
      leg.position.set(sx * 0.16, 0.69, -0.025);
      leg.rotation.z = sx * 0.1;
      leg.castShadow = castShadows;
      const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.02, 0.022, 0.035, 8)), brassMat);
      cap.position.set(sx * 0.225, 0.018, -0.025);
      frontPlane.add(leg, cap);
    }
    const midBar = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.36, 0.036, 0.03)), oakMat);
    midBar.position.set(0, 0.66, -0.028);
    const tray = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.5, 0.034, 0.1)), teakMat);
    tray.position.set(0, 0.69, 0.035);
    tray.castShadow = castShadows;
    const lip = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.5, 0.026, 0.016)), teakMat);
    lip.position.set(0, 0.715, 0.08);
    // Framed canvas sits cleanly IN FRONT of the front legs (z = +0.018 vs leg z = -0.025!)
    const frameOuter = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.49, 0.59, 0.032)), teakMat);
    frameOuter.position.set(0, 1.005, 0.018);
    frameOuter.castShadow = castShadows;
    const canvasFace = new THREE.Mesh(
      t.geo(new THREE.PlaneGeometry(0.43, 0.53)),
      t.mat(new THREE.MeshStandardMaterial({ map: paintTex, roughness: 0.72 }))
    );
    canvasFace.position.set(0, 1.005, 0.036);
    // Paint tubes resting neatly on easel tray
    const tube1 = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.013, 0.07, 8)), t.mat(new THREE.MeshStandardMaterial({ color: '#E05248', roughness: 0.45 })));
    tube1.rotation.z = Math.PI / 2;
    tube1.position.set(-0.14, 0.718, 0.055);
    const tube2 = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.013, 0.07, 8)), t.mat(new THREE.MeshStandardMaterial({ color: '#4B8BE0', roughness: 0.45 })));
    tube2.rotation.z = Math.PI / 2;
    tube2.position.set(0.14, 0.718, 0.055);
    frontPlane.add(midBar, tray, lip, frameOuter, canvasFace, tube1, tube2);

    // Rear hinged support leg leaning smoothly behind!
    const backLeg = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.036, 1.24, 0.036)), oakMat);
    backLeg.position.set(0, 0.6, -0.22);
    backLeg.rotation.x = -0.32;
    backLeg.castShadow = castShadows;
    const backCap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.02, 0.022, 0.035, 8)), brassMat);
    backCap.position.set(0, 0.018, -0.41);
    const brace = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.024, 0.024, 0.36)), darkWoodMat);
    brace.position.set(0, 0.48, -0.09);
    easel.add(frontPlane, backLeg, backCap, brace);
    group.add(easel);

    // Clearly separated Pottery & Painting Worktable at tx = 0.36!
    const tx = 0.36;
    const top = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.76, 0.048, 0.54)), teakMat);
    top.position.set(tx, 0.58, 0);
    top.castShadow = castShadows;
    top.receiveShadow = castShadows;
    for (const lx of [-0.31, 0.31]) {
      for (const lz of [-0.21, 0.21]) {
        const lg = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.022, 0.56, 8)), darkWoodMat);
        lg.position.set(tx + lx, 0.28, lz);
        lg.castShadow = castShadows;
        const fc = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.023, 0.025, 0.03, 8)), brassMat);
        fc.position.set(tx + lx, 0.015, lz);
        group.add(lg, fc);
      }
    }
    const lowerShelf = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.62, 0.026, 0.4)), oakMat);
    lowerShelf.position.set(tx, 0.19, 0);
    lowerShelf.receiveShadow = castShadows;
    group.add(top, lowerShelf);

    // Authentic Pottery Wheel with splash pan, concentric metal turntable & half-thrown clay vase!
    const pan = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.16, 0.145, 0.048, 18)), creamMat);
    pan.position.set(tx - 0.15, 0.628, 0.08);
    const wheelHead = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.115, 0.115, 0.022, 20)), t.mat(new THREE.MeshStandardMaterial({ color: '#9BA3AB', roughness: 0.3, metalness: 0.65 })));
    wheelHead.position.set(tx - 0.15, 0.654, 0.08);
    const wetClayPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.056, 0), new THREE.Vector2(0.072, 0.045),
      new THREE.Vector2(0.042, 0.095), new THREE.Vector2(0.052, 0.12), new THREE.Vector2(0.036, 0.12),
      new THREE.Vector2(0.032, 0.09), new THREE.Vector2(0, 0.09),
    ];
    const wetClay = new THREE.Mesh(t.geo(new THREE.LatheGeometry(wetClayPts, 16)), terracottaMat);
    wetClay.position.set(tx - 0.15, 0.665, 0.08);
    wetClay.castShadow = castShadows;
    group.add(pan, wheelHead, wetClay);

    // Glazed finished vases sitting safely back from the edge
    const vPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.055, 0), new THREE.Vector2(0.084, 0.09),
      new THREE.Vector2(0.04, 0.18), new THREE.Vector2(0.054, 0.22), new THREE.Vector2(0.042, 0.22),
      new THREE.Vector2(0.03, 0.18), new THREE.Vector2(0, 0.18),
    ];
    const turqVase = new THREE.Mesh(
      t.geo(new THREE.LatheGeometry(vPts, 16)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#5BA9BA', roughness: 0.22 }))
    );
    turqVase.scale.setScalar(0.86);
    turqVase.position.set(tx + 0.12, 0.604, -0.11);
    turqVase.castShadow = castShadows;
    const creamBowl = new THREE.Mesh(
      t.geo(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.05, 0), new THREE.Vector2(0.085, 0.058), new THREE.Vector2(0.075, 0.062), new THREE.Vector2(0, 0.02)], 16)),
      creamMat
    );
    creamBowl.position.set(tx - 0.16, 0.604, -0.13);
    // Cute mason brush jar + brushes
    const jar = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.044, 0.042, 0.1, 12)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#D8EEF2', transparent: true, opacity: 0.72, roughness: 0.14 }))
    );
    jar.position.set(tx + 0.25, 0.654, -0.06);
    const brushCols = ['#D9483B', '#3E82C4', '#EAB308'];
    for (let i = 0; i < 3; i++) {
      const br = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.006, 0.005, 0.19, 6)), oakMat);
      br.position.set(tx + 0.24 + i * 0.012, 0.71, -0.06 + (i - 1) * 0.01);
      br.rotation.z = (i - 1) * 0.22;
      const tip = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.009, 0.026, 6)), t.mat(new THREE.MeshStandardMaterial({ color: brushCols[i], roughness: 0.6 })));
      tip.position.set(tx + 0.24 + i * 0.012 - Math.sin((i - 1) * 0.22) * 0.098, 0.805, -0.06 + (i - 1) * 0.01);
      tip.rotation.z = (i - 1) * 0.22;
      group.add(br, tip);
    }
    // Painter's wooden palette with bright paint dots
    const pal = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 16)), oakMat);
    pal.scale.set(1.22, 1, 0.85);
    pal.position.set(tx + 0.16, 0.61, 0.12);
    const paintDabs = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7'];
    for (let i = 0; i < 5; i++) {
      const pa = -0.8 + i * 0.55;
      const dab = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.014, 6, 5)), t.mat(new THREE.MeshStandardMaterial({ color: paintDabs[i], roughness: 0.35 })));
      dab.scale.set(1.1, 0.45, 1.1);
      dab.position.set(tx + 0.16 + Math.cos(pa) * 0.072, 0.619, 0.12 + Math.sin(pa) * 0.05);
      group.add(dab);
    }
    // Extra terracotta pot on lower shelf
    const shelfPot = new THREE.Mesh(t.geo(new THREE.LatheGeometry(vPts, 14)), terracottaMat);
    shelfPot.scale.setScalar(0.75);
    shelfPot.position.set(tx - 0.14, 0.203, 0);
    group.add(turqVase, creamBowl, jar, pal, shelfPot);
    return { handled: true };
  }

  // =========================================================================
  // 112. LÒ NƯỚNG BBQ THAN CÓ NẮP
  // =========================================================================
  if (kind === 'yard-bbq-grill') {
    const enamelMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2E343D', roughness: 0.34, metalness: 0.42, side: THREE.DoubleSide }));
    const rubberMat = t.mat(new THREE.MeshStandardMaterial({ color: '#1F2328', roughness: 0.82 }));
    const steelMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C6CDD5', roughness: 0.24, metalness: 0.86 }));
    const coalGlow = warmGlowMat('#47180B', '#FF5511', 1.2);
    const charMat = t.mat(new THREE.MeshStandardMaterial({ color: '#1F1B1A', roughness: 0.92 }));

    // 3 clean symmetric tubular tripod legs grounded flush on rubber foot caps (no wheels, no stray foot!)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const topPt = new THREE.Vector3(Math.cos(a) * 0.145, 0.56, Math.sin(a) * 0.145);
      const botPt = new THREE.Vector3(Math.cos(a) * 0.285, 0.028, Math.sin(a) * 0.285);
      const legCurve = new THREE.LineCurve3(topPt, botPt);
      const leg = new THREE.Mesh(t.geo(new THREE.TubeGeometry(legCurve, 2, 0.017, 10, false)), steelMat);
      leg.castShadow = castShadows;
      const foot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.027, 0.032, 12)), rubberMat);
      foot.position.set(botPt.x, 0.016, botPt.z);
      foot.castShadow = castShadows;
      group.add(leg, foot);
    }
    // Lower storage shelf hugging the 3 tripod legs + ash catcher cup under bowl
    const shelf = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.225, 0.225, 0.018, 20)), steelMat);
    shelf.position.set(0, 0.22, 0);
    const shelfRim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.225, 0.008, 6, 22)), steelMat);
    shelfRim.rotation.x = Math.PI / 2;
    shelfRim.position.y = 0.226;
    const ashCup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.08, 0.09, 16)), steelMat);
    ashCup.position.y = 0.44;
    group.add(shelf, shelfRim, ashCup);

    // Watertight rounded kettle bowl (Lathe bottom-to-top with rolled rim!)
    const bowlPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.12, 0.012),
      new THREE.Vector2(0.24, 0.068),
      new THREE.Vector2(0.32, 0.165),
      new THREE.Vector2(0.34, 0.265),
      new THREE.Vector2(0.355, 0.275),
      new THREE.Vector2(0.33, 0.285),
    ];
    const kettle = new THREE.Mesh(t.geo(new THREE.LatheGeometry(bowlPts, 24)), enamelMat);
    kettle.position.y = 0.49;
    kettle.castShadow = castShadows;
    kettle.receiveShadow = castShadows;
    // Wooden stay-cool front handle
    const fHandle = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8)), oakMat);
    fHandle.rotation.x = Math.PI / 2;
    fHandle.position.set(0.39, 0.72, 0);
    const hBracket = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.065, 0.022, 0.18)), steelMat);
    hBracket.position.set(0.35, 0.72, 0);
    group.add(kettle, fHandle, hBracket);

    // Glowing ember bed & charcoal briquettes inside kettle
    const coals = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.26, 0.22, 0.06, 16)), coalGlow);
    coals.position.y = 0.67;
    group.add(coals);
    for (let i = 0; i < 8; i++) {
      const ca = (i / 8) * Math.PI * 2;
      const ch = new THREE.Mesh(t.geo(new THREE.DodecahedronGeometry(0.036, 0)), i % 2 === 0 ? charMat : coalGlow);
      ch.position.set(Math.cos(ca) * 0.11 + (i % 3 - 1) * 0.04, 0.705, Math.sin(ca) * 0.11);
      group.add(ch);
    }

    // Stainless circular cooking grate (bars run along X)
    const grateY = 0.755;
    const grateRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.315, 0.011, 8, 24)), steelMat);
    grateRing.rotation.x = Math.PI / 2;
    grateRing.position.y = grateY;
    group.add(grateRing);
    for (let i = -3; i <= 3; i++) {
      const bz = i * 0.075;
      const len = Math.sqrt(Math.max(0.01, 0.31 * 0.31 - bz * bz)) * 1.96;
      const bar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.005, 0.005, len, 6)), steelMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, grateY, bz);
      group.add(bar);
    }

    // Delicious sausages oriented VERTICALLY (front-to-back along Z, perpendicular across X bars!)
    const sauMat = t.mat(new THREE.MeshStandardMaterial({ color: '#AD3E20', roughness: 0.36 }));
    for (const mx of [-0.14, -0.05, 0.04]) {
      const sausage = new THREE.Mesh(t.geo(new THREE.CapsuleGeometry(0.023, 0.155, 6, 10)), sauMat);
      sausage.rotation.x = Math.PI / 2;
      sausage.position.set(mx, grateY + 0.026, -0.02 + (mx === -0.05 ? 0.03 : 0));
      sausage.castShadow = castShadows;
      group.add(sausage);
    }
    // Golden grilled corn on the cob (also aligned front-to-back along Z)
    const cornMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F5C138', roughness: 0.56 }));
    const corn = new THREE.Mesh(t.geo(new THREE.CapsuleGeometry(0.032, 0.13, 6, 10)), cornMat);
    corn.rotation.x = Math.PI / 2;
    corn.position.set(0.15, grateY + 0.032, 0.03);
    group.add(corn);

    // Properly hinged open dome lid on sturdy back steel brackets!
    const hingeGrp = new THREE.Group();
    hingeGrp.position.set(0, 0.77, -0.34);
    for (const hx of [-0.08, 0.08]) {
      const hb = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.026, 0.06, 0.04)), steelMat);
      hb.position.set(hx, 0.01, -0.01);
      hingeGrp.add(hb);
    }
    const lidPivot = new THREE.Group();
    lidPivot.rotation.x = -1.12;
    const lidPts = [
      new THREE.Vector2(0.345, 0),
      new THREE.Vector2(0.325, 0.105),
      new THREE.Vector2(0.245, 0.195),
      new THREE.Vector2(0.12, 0.248),
      new THREE.Vector2(0, 0.262),
    ];
    const lidMesh = new THREE.Mesh(t.geo(new THREE.LatheGeometry(lidPts, 24)), enamelMat);
    lidMesh.position.set(0, 0, 0.34);
    lidMesh.castShadow = castShadows;
    const lidHandle = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8)), oakMat);
    lidHandle.rotation.z = Math.PI / 2;
    lidHandle.position.set(0, 0.285, 0.34);
    const gauge = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 12)), creamMat);
    gauge.position.set(0, 0.22, 0.51);
    gauge.rotation.x = 0.65;
    lidPivot.add(lidMesh, lidHandle, gauge);
    hingeGrp.add(lidPivot);
    group.add(hingeGrp);

    // Slatted wooden side prep table + BBQ sauce bottle
    const trayGrp = new THREE.Group();
    trayGrp.position.set(0.46, 0.72, 0);
    for (let i = 0; i < 4; i++) {
      const sl = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.28, 0.028, 0.072)), oakMat);
      sl.position.set(0, 0, -0.12 + i * 0.08);
      sl.castShadow = castShadows;
      trayGrp.add(sl);
    }
    const bottle = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.03, 0.125, 10)), t.mat(new THREE.MeshStandardMaterial({ color: '#B92B27', roughness: 0.32 })));
    bottle.position.set(0.03, 0.076, -0.05);
    const bCap = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.016, 0.036, 8)), creamMat);
    bCap.position.set(0.03, 0.156, -0.05);
    trayGrp.add(bottle, bCap);
    group.add(trayGrp);

    return {
      handled: true,
      updateBadge: (elapsed) => {
        coalGlow.emissiveIntensity = 1.0 + Math.sin(elapsed * 3.1) * 0.26;
      },
    };
  }

  // =========================================================================
  // 113. QUẦY NƯỚC ÉP CHANH TƯƠI
  // =========================================================================
  if (kind === 'yard-lemonade-stand') {
    const bodyTex = makeCanvasTex(t, 256, (ctx, s) => {
      ctx.fillStyle = '#FFF7D6';
      ctx.fillRect(0, 0, s, s);
      // Crisp beadboard vertical wood slats
      for (let x = 0; x < s; x += 24) {
        ctx.fillStyle = x % 48 === 0 ? '#FFEFA8' : '#FFF8DC';
        ctx.fillRect(x, 0, 22, s);
        ctx.fillStyle = 'rgba(195, 162, 68, 0.32)';
        ctx.fillRect(x + 22, 0, 2, s);
      }
      ctx.fillStyle = '#D9B24C';
      ctx.fillRect(0, 0, s, 14);
      ctx.fillRect(0, s - 14, s, 14);
    });
    const signTex = makeCanvasTex(t, 256, (ctx, s) => {
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, s - 20, s - 20);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(46, s * 0.5, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#529C47';
      ctx.beginPath();
      ctx.ellipse(58, s * 0.3, 12, 6, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7A4E16';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LEMONADE', s * 0.56, s * 0.48);
      ctx.fillStyle = '#D97706';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('FRESH & ICED', s * 0.56, s * 0.68);
    });
    const awningTex = makeCanvasTex(t, 256, (ctx, s) => {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#F9C74F' : '#FFFDF7';
        ctx.fillRect((i * s) / 8, 0, s / 8, s);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, s - 16, s, 16);
    });
    const awningMat = t.mat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.72, side: THREE.DoubleSide }));
    const bodyMat = t.mat(new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.62 }));
    const trimYellow = t.mat(new THREE.MeshStandardMaterial({ color: '#F6C945', roughness: 0.5 }));

    // Cart body with vertical beadboard texture & corner pilasters
    const cart = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.16, 0.66, 0.62)), bodyMat);
    cart.position.y = 0.44;
    cart.castShadow = castShadows;
    cart.receiveShadow = castShadows;
    for (const cx of [-0.57, 0.57]) {
      for (const cz of [-0.3, 0.3]) {
        const pil = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.06, 0.68, 0.06)), whiteMat);
        pil.position.set(cx, 0.44, cz);
        group.add(pil);
      }
    }
    const signBoard = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(0.88, 0.34, 0.028)),
      [oakMat, oakMat, oakMat, oakMat, t.mat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })), oakMat]
    );
    signBoard.position.set(0, 0.46, 0.32);
    // Butcher block overhanging countertop
    const counter = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.28, 0.056, 0.72)), oakMat);
    counter.position.y = 0.79;
    counter.castShadow = castShadows;
    counter.receiveShadow = castShadows;
    // 4 matched, proportional spoked vintage wooden cart wheels resting flush on y=0 + front & rear axles!
    for (const wx of [-0.38, 0.38]) {
      const axle = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.68, 8)), brassMat);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(wx, 0.118, 0);
      group.add(axle);
      for (const wz of [-0.32, 0.32]) {
        const wheelGrp = new THREE.Group();
        wheelGrp.position.set(wx, 0.118, wz);
        const rim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.104, 0.014, 8, 20)), darkWoodMat);
        rim.castShadow = castShadows;
        const tire = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.116, 0.005, 6, 20)), brassMat);
        const hub = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.044, 12)), brassMat);
        hub.rotation.x = Math.PI / 2;
        wheelGrp.add(rim, tire, hub);
        for (let s = 0; s < 4; s++) {
          const sp = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6)), darkWoodMat);
          sp.rotation.z = (s * Math.PI) / 4;
          wheelGrp.add(sp);
        }
        group.add(wheelGrp);
      }
    }
    // Cute push handle bar on right side
    const handleBar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8)), oakMat);
    handleBar.rotation.x = Math.PI / 2;
    handleBar.position.set(0.76, 0.72, 0);
    for (const hz of [-0.2, 0.2]) {
      const br = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.18, 0.028, 0.028)), brassMat);
      br.position.set(0.67, 0.72, hz);
      group.add(br);
    }
    // Slim painted awning posts with brass ball finials
    for (const px of [-0.55, 0.55]) {
      for (const pz of [-0.26, 0.26]) {
        const post = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.024, 0.028, 1.06, 10)), whiteMat);
        post.position.set(px, 1.32, pz);
        post.castShadow = castShadows;
        const fin = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 8, 6)), brassMat);
        fin.position.set(px, 1.88, pz);
        group.add(post, fin);
      }
    }
    // Sloped striped awning + scalloped valance flaps!
    const roofGrp = new THREE.Group();
    roofGrp.position.set(0, 1.84, 0);
    const roofF = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.36, 0.038, 0.54)), awningMat);
    roofF.position.set(0, 0.06, 0.24);
    roofF.rotation.x = 0.24;
    roofF.castShadow = castShadows;
    const roofB = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.36, 0.038, 0.54)), awningMat);
    roofB.position.set(0, 0.06, -0.24);
    roofB.rotation.x = -0.24;
    roofGrp.add(roofF, roofB);
    for (let i = 0; i < 8; i++) {
      const sx = -0.595 + i * 0.17;
      const scMat = i % 2 === 0 ? trimYellow : whiteMat;
      const flapF = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.024, 12)), scMat);
      flapF.rotation.x = Math.PI / 2;
      flapF.position.set(sx, -0.015, 0.49);
      const flapB = flapF.clone();
      flapB.position.z = -0.49;
      roofGrp.add(flapF, flapB);
    }
    // Pennant bunting flags hanging cheerfully across the front opening
    const buntCols = ['#FACC15', '#FFFFFF', '#76C15B', '#F9A8D4'];
    for (let i = 0; i < 7; i++) {
      const pen = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.048, 0.095, 3)), t.mat(new THREE.MeshStandardMaterial({ color: buntCols[i % 4], roughness: 0.7 })));
      pen.rotation.x = Math.PI;
      pen.position.set(-0.42 + i * 0.14, 1.69 - Math.sin((i / 6) * Math.PI) * 0.05, 0.36);
      group.add(pen);
    }
    // Lathe-turned glass lemonade dispenser with glowing juice & brass spigot!
    const dispPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.095, 0), new THREE.Vector2(0.118, 0.045),
      new THREE.Vector2(0.118, 0.25), new THREE.Vector2(0.085, 0.3), new THREE.Vector2(0.095, 0.32),
    ];
    const dispStand = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.092, 0.105, 0.065, 14)), darkWoodMat);
    dispStand.position.set(-0.28, 0.85, 0.0);
    const jarGlass = new THREE.Mesh(
      t.geo(new THREE.LatheGeometry(dispPts, 18)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#FFF8B8', transparent: true, opacity: 0.8, roughness: 0.1 }))
    );
    jarGlass.position.set(-0.28, 0.882, 0.0);
    const juice = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.102, 0.102, 0.21, 14)), t.mat(new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.22 })));
    juice.position.set(-0.28, 0.995, 0.0);
    const jarLid = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.098, 0.098, 0.028, 16)), brassMat);
    jarLid.position.set(-0.28, 1.21, 0.0);
    const spigot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.068, 8)), brassMat);
    spigot.rotation.x = Math.PI / 2;
    spigot.position.set(-0.28, 0.93, 0.14);
    // Serving glasses with bright straws
    const strawMat = t.mat(new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.4 }));
    for (let i = 0; i < 3; i++) {
      const gx = 0.02 + i * 0.092;
      const cup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.036, 0.026, 0.095, 12)), t.mat(new THREE.MeshStandardMaterial({ color: '#FEF08A', transparent: true, opacity: 0.84, roughness: 0.12 })));
      cup.position.set(gx, 0.865, 0.12);
      const straw = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.13, 6)), strawMat);
      straw.position.set(gx + 0.01, 0.905, 0.12);
      straw.rotation.z = -0.22;
      group.add(cup, straw);
    }
    // Slatted wooden crate overflowing with plump bright yellow lemons!
    const crate = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.3, 0.105, 0.24)), oakMat);
    crate.position.set(0.38, 0.87, -0.08);
    const lemonMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.34 }));
    for (let i = 0; i < 7; i++) {
      const lm = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.042, 10, 8)), lemonMat);
      lm.scale.set(1.22, 0.92, 0.92);
      lm.position.set(0.3 + (i % 3) * 0.078, i < 6 ? 0.938 : 0.975, -0.13 + Math.floor((i % 6) / 3) * 0.088);
      lm.rotation.y = i * 0.6;
      group.add(lm);
    }
    group.add(cart, signBoard, counter, handleBar, roofGrp, dispStand, jarGlass, juice, jarLid, spigot, crate);
    return { handled: true };
  }

  // =========================================================================
  // 111. HỐ LỬA TRẠI XẾP ĐÁ & 3 ĐÔN GỖ
  // =========================================================================
  if (kind === 'yard-fire-pit') {
    const gravelMat = t.mat(new THREE.MeshStandardMaterial({ map: makeStoneTex(t, '#C8C0B2'), roughness: 0.92 }));
    const pad = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.96, 1.0, 0.032, 24)), gravelMat);
    pad.position.y = 0.016;
    pad.receiveShadow = castShadows;
    group.add(pad);

    const ash = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.38, 0.42, 0.06, 18)), darkStoneMat);
    ash.position.y = 0.04;
    const emberBed = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.04, 14)), warmGlowMat('#47180A', '#FF5111', 1.15));
    emberBed.position.y = 0.07;
    group.add(ash, emberBed);

    // Organic 2-tier stacked river-stone fire ring (varied warm sandstone/slate boulders!)
    const stonePalette = [
      t.mat(new THREE.MeshStandardMaterial({ color: '#9D968A', roughness: 0.84 })),
      t.mat(new THREE.MeshStandardMaterial({ color: '#827C74', roughness: 0.86 })),
      t.mat(new THREE.MeshStandardMaterial({ color: '#B0A696', roughness: 0.8 })),
    ];
    const rand = seededRng(11109);
    for (let tier = 0; tier < 2; tier++) {
      const count = tier === 0 ? 11 : 10;
      const rRing = tier === 0 ? 0.41 : 0.39;
      const ty = tier === 0 ? 0.078 : 0.165;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + tier * 0.28 + (rand() - 0.5) * 0.1;
        const rock = new THREE.Mesh(
          t.geo(new THREE.SphereGeometry(0.102, 10, 8)),
          stonePalette[(i + tier) % 3]
        );
        rock.scale.set(1.22 + rand() * 0.28, 0.56 + rand() * 0.12, 0.88 + rand() * 0.18);
        rock.position.set(Math.cos(a) * rRing, ty, Math.sin(a) * rRing);
        rock.rotation.y = -a + Math.PI / 2 + (rand() - 0.5) * 0.25;
        rock.castShadow = castShadows;
        rock.receiveShadow = castShadows;
        group.add(rock);
      }
    }

    // Teepee-stacked charred campfire logs
    const barkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4A3423', roughness: 0.94 }));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.2;
      const log = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.044, 0.42, 8)), barkMat);
      log.position.set(Math.cos(a) * 0.1, 0.16, Math.sin(a) * 0.1);
      log.rotation.set(Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62);
      log.castShadow = castShadows;
      group.add(log);
    }

    // Multi-layered stylized warm flickering flame tongues + floating sparks
    const fOuterMat = warmGlowMat('#FF6F1F', '#FF3B00', 1.5);
    const fMidMat = warmGlowMat('#FFA92E', '#FF7B00', 1.65);
    const fInnerMat = warmGlowMat('#FFF096', '#FFCA38', 1.9);
    const flameGroup = new THREE.Group();
    flameGroup.position.y = 0.14;
    const fMain = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.135, 0.42, 10)), fOuterMat);
    fMain.position.y = 0.2;
    const fSide1 = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.085, 0.3, 8)), fMidMat);
    fSide1.position.set(0.06, 0.14, 0.03);
    fSide1.rotation.z = -0.22;
    const fSide2 = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.075, 0.26, 8)), fMidMat);
    fSide2.position.set(-0.065, 0.13, -0.025);
    fSide2.rotation.z = 0.2;
    const fCore = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.068, 0.24, 8)), fInnerMat);
    fCore.position.y = 0.12;
    flameGroup.add(fMain, fSide1, fSide2, fCore);
    group.add(flameGroup);

    const sparks: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.016, 6, 5)), fInnerMat);
      sp.position.set(Math.cos(i * 1.7) * 0.12, 0.42 + i * 0.08, Math.sin(i * 1.7) * 0.12);
      sparks.push(sp);
      group.add(sp);
    }

    // 3 cozy tree-stump seats with wood-ring top texture, soft cushions & marshmallow roasting sticks!
    const ringTex = makeCanvasTex(t, 128, (ctx, s) => {
      ctx.fillStyle = '#E4C498';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(138, 92, 50, 0.42)';
      for (let r = 10; r < s * 0.5; r += 11) {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s / 2, s / 2, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    const ringTopMat = t.mat(new THREE.MeshStandardMaterial({ map: ringTex, roughness: 0.78 }));
    const cushCols = ['#E07A5F', '#81B29A', '#F2CC8F'];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.52;
      const sx = Math.cos(a) * 0.82;
      const sz = Math.sin(a) * 0.82;
      const stump = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.165, 0.18, 0.3, 14)), [barkMat, ringTopMat, barkMat]);
      stump.position.set(sx, 0.15, sz);
      stump.castShadow = castShadows;
      stump.receiveShadow = castShadows;
      const cush = new THREE.Mesh(
        t.geo(new THREE.CylinderGeometry(0.145, 0.152, 0.055, 14)),
        t.mat(new THREE.MeshStandardMaterial({ color: cushCols[i], roughness: 0.86 }))
      );
      cush.position.set(sx, 0.325, sz);
      group.add(stump, cush);
    }
    // Leaning marshmallow stick on first seat
    const stick = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.009, 0.48, 6)), oakMat);
    stick.position.set(0.56, 0.28, 0.22);
    stick.rotation.set(0.2, 0, 0.72);
    const marsh = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.036, 8)), whiteMat);
    marsh.position.set(0.39, 0.42, 0.25);
    marsh.rotation.z = 0.72;
    group.add(stick, marsh);

    return {
      handled: true,
      updateBadge: (elapsed) => {
        const flick = 1 + Math.sin(elapsed * 9.5) * 0.1 + Math.cos(elapsed * 6.2) * 0.08;
        flameGroup.scale.set(1 + Math.sin(elapsed * 7) * 0.06, flick, 1 + Math.cos(elapsed * 8) * 0.06);
        fOuterMat.emissiveIntensity = 1.3 + Math.sin(elapsed * 8.5) * 0.3;
        sparks.forEach((sp, i) => {
          const p = (elapsed * 0.65 + i * 0.25) % 1;
          sp.position.y = 0.36 + p * 0.44;
          sp.scale.setScalar(Math.max(0.1, 1 - p));
        });
      },
    };
  }

  // =========================================================================
  // 158. CỐI XAY GIÓ GỖ MINI (Trục vươn xa phía trước, cánh quạt KHÔNG BAO GIỜ chạm thân!)
  // =========================================================================
  if (kind === 'yard-windmill') {
    const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.45, 0.54, 0.36, 10)), stoneMat);
    base.position.y = 0.18;
    base.castShadow = castShadows;
    base.receiveShadow = castShadows;
    const baseTrim = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.465, 0.465, 0.045, 10)), darkWoodMat);
    baseTrim.position.y = 0.37;
    const tower = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.26, 0.43, 1.32, 10)), creamMat);
    tower.position.y = 1.04;
    tower.castShadow = castShadows;
    tower.receiveShadow = castShadows;
    const topTrim = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.29, 0.275, 0.055, 10)), darkWoodMat);
    topTrim.position.y = 1.69;
    const roof = new THREE.Mesh(
      t.geo(new THREE.ConeGeometry(0.37, 0.5, 10)),
      t.mat(new THREE.MeshStandardMaterial({ map: makeShingleTex(t, '#C25F44', 2, 1), roughness: 0.72 }))
    );
    roof.position.y = 1.96;
    roof.castShadow = castShadows;
    const finial = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.045, 8, 6)), brassMat);
    finial.position.y = 2.22;
    // Cute arched front door with stone threshold
    const step = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.32, 0.06, 0.16)), darkStoneMat);
    step.position.set(0, 0.03, 0.52);
    const door = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.22, 0.34, 0.06)), darkWoodMat);
    door.position.set(0, 0.23, 0.44);
    const doorArch = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12)), darkWoodMat);
    doorArch.rotation.x = Math.PI / 2;
    doorArch.position.set(0, 0.4, 0.44);
    const knob = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.018, 6, 5)), brassMat);
    knob.position.set(0.065, 0.24, 0.48);
    // Warm glowing side round windows
    const winMat = warmGlowMat('#FFF5C2', '#FFC254', 0.85);
    for (const sx of [-1, 1]) {
      const wf = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.085, 0.016, 6, 12)), darkWoodMat);
      wf.position.set(sx * 0.31, 1.05, 0.04);
      wf.rotation.y = (sx * Math.PI) / 2;
      const wg = new THREE.Mesh(t.geo(new THREE.CircleGeometry(0.08, 12)), winMat);
      wg.position.set(sx * 0.315, 1.05, 0.04);
      wg.rotation.y = (sx * Math.PI) / 2;
      group.add(wf, wg);
    }
    group.add(base, baseTrim, tower, topTrim, roof, finial, step, door, doorArch, knob);

    // Extended sturdy wooden nacelle axle beam projecting well FORWARD past BOTH roof (0.37) & base (0.43)!
    const nacelle = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.16, 0.16, 0.34)), darkWoodMat);
    nacelle.position.set(0, 1.56, 0.32);
    const axleShaft = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10)), ironMat);
    axleShaft.rotation.x = Math.PI / 2;
    axleShaft.position.set(0, 1.56, 0.51);
    group.add(nacelle, axleShaft);

    // Rotating sail hub mounted cleanly at z = 0.60 — generously clear of the entire tower & roof!
    const hubGrp = new THREE.Group();
    hubGrp.position.set(0, 1.56, 0.6);
    const hubCap = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.072, 12, 10)), brassMat);
    hubCap.scale.set(1, 1, 0.72);
    hubGrp.add(hubCap);
    const sailMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FBF3E4', roughness: 0.84, side: THREE.DoubleSide }));
    for (let i = 0; i < 4; i++) {
      const armGrp = new THREE.Group();
      armGrp.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.036, 0.84, 0.034)), darkWoodMat);
      spar.position.y = 0.42;
      spar.castShadow = castShadows;
      const frameOuter = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.016, 0.6, 0.016)), darkWoodMat);
      frameOuter.position.set(0.19, 0.52, 0.008);
      for (let r = 0; r < 6; r++) {
        const rib = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.19, 0.014, 0.016)), darkWoodMat);
        rib.position.set(0.095, 0.24 + r * 0.112, 0.008);
        armGrp.add(rib);
      }
      const canvas = new THREE.Mesh(t.geo(new THREE.PlaneGeometry(0.175, 0.57)), sailMat);
      canvas.position.set(0.098, 0.52, 0.014);
      canvas.rotation.y = 0.1;
      armGrp.add(spar, frameOuter, canvas);
      hubGrp.add(armGrp);
    }
    group.add(hubGrp);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        hubGrp.rotation.z = -elapsed * 0.62;
      },
    };
  }

  // =========================================================================
  // 103. XÍCH ĐU GỖ 2 CHỖ CÓ MÁI CHE (Ngồi được & đung đưa!)
  // =========================================================================
  if (kind === 'yard-wood-swing') {
    for (const sx of [-0.84, 0.84]) {
      const fLeg = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.09, 1.98, 0.09)), darkWoodMat);
      fLeg.position.set(sx, 0.94, 0.28);
      fLeg.rotation.x = -0.24;
      fLeg.castShadow = castShadows;
      const bLeg = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.09, 1.98, 0.09)), darkWoodMat);
      bLeg.position.set(sx, 0.94, -0.28);
      bLeg.rotation.x = 0.24;
      bLeg.castShadow = castShadows;
      const bar = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.08, 0.075, 0.76)), teakMat);
      bar.position.set(sx, 0.72, 0);
      group.add(fLeg, bLeg, bar);
    }
    const topBeam = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.9, 0.11, 0.11)), darkWoodMat);
    topBeam.position.y = 1.9;
    topBeam.castShadow = castShadows;
    const roofMat = t.mat(new THREE.MeshStandardMaterial({ map: makeShingleTex(t, '#C26146', 3, 1), roughness: 0.72 }));
    const rF = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.04, 0.055, 0.68)), roofMat);
    rF.position.set(0, 2.06, 0.24);
    rF.rotation.x = 0.34;
    rF.castShadow = castShadows;
    const rB = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.04, 0.055, 0.68)), roofMat);
    rB.position.set(0, 2.06, -0.24);
    rB.rotation.x = -0.34;
    group.add(topBeam, rF, rB);

    const swingPivot = new THREE.Group();
    swingPivot.position.set(0, 1.88, 0);
    for (const cx of [-0.62, 0.62]) {
      const ch = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.011, 1.38, 6)), ironMat);
      ch.position.set(cx, -0.69, 0);
      swingPivot.add(ch);
    }
    const seat = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.26, 0.065, 0.5)), oakMat);
    seat.position.set(0, -1.38, 0);
    seat.castShadow = castShadows;
    const back = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.26, 0.44, 0.06)), oakMat);
    back.position.set(0, -1.14, -0.23);
    back.rotation.x = -0.14;
    const c1 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.5, 0.11, 0.36)), t.mat(new THREE.MeshStandardMaterial({ color: '#F7D2C4', roughness: 0.85 })));
    c1.position.set(-0.3, -1.29, 0.02);
    const c2 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.5, 0.11, 0.36)), t.mat(new THREE.MeshStandardMaterial({ color: '#CBE4D2', roughness: 0.85 })));
    c2.position.set(0.3, -1.29, 0.02);
    swingPivot.add(seat, back, c1, c2);
    group.add(swingPivot);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        swingPivot.rotation.x = Math.sin(elapsed * 1.1) * 0.085;
      },
    };
  }

  // =========================================================================
  // XÍCH ĐU TÌNH YÊU ĐÔI (Vòm hoa hồng nước mềm mại + Ghế trái tim + Đèn dây!)
  // =========================================================================
  if (kind === 'yard-love-swing') {
    for (const sx of [-0.82, 0.82]) {
      const p = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.036, 0.044, 1.56, 10)), whiteMat);
      p.position.set(sx, 0.78, 0);
      p.castShadow = castShadows;
      group.add(p);
    }
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.82, 1.52, 0),
      new THREE.Vector3(-0.56, 2.04, 0),
      new THREE.Vector3(0, 2.24, 0),
      new THREE.Vector3(0.56, 2.04, 0),
      new THREE.Vector3(0.82, 1.52, 0),
    ]);
    const arch = new THREE.Mesh(t.geo(new THREE.TubeGeometry(archCurve, 28, 0.036, 10, false)), whiteMat);
    arch.castShadow = castShadows;
    group.add(arch);
    // Soft velvety pastel floral garland matching the dreamy chibi heart swing (no sharp dark alpha cards!)
    const softLeafA = t.mat(new THREE.MeshStandardMaterial({ color: '#9BD0A5', roughness: 0.9 }));
    const softLeafB = t.mat(new THREE.MeshStandardMaterial({ color: '#B7E0BE', roughness: 0.9 }));
    const pastelRoseMats = [
      t.mat(new THREE.MeshStandardMaterial({ color: '#FFD6E6', roughness: 0.78 })),
      t.mat(new THREE.MeshStandardMaterial({ color: '#F9B2CF', roughness: 0.78 })),
      t.mat(new THREE.MeshStandardMaterial({ color: '#FFF4F7', roughness: 0.82 })),
    ];
    const puffGeo = t.geo(new THREE.SphereGeometry(0.085, 10, 8));
    const budGeo = t.geo(new THREE.SphereGeometry(0.052, 10, 8));
    const swRand = seededRng(613);
    for (let i = 0; i <= 14; i++) {
      const pt = archCurve.getPointAt(i / 14);
      const isCrown = i >= 3 && i <= 11;
      const spread = isCrown ? 0.11 : 0.06;
      const leaf = new THREE.Mesh(puffGeo, i % 2 === 0 ? softLeafA : softLeafB);
      leaf.scale.set(1.15 + swRand() * 0.25, 0.78, 0.95);
      leaf.position.set(
        pt.x + (swRand() - 0.5) * spread,
        pt.y + 0.03 + (swRand() - 0.5) * 0.06,
        pt.z + (swRand() - 0.5) * 0.1
      );
      group.add(leaf);
      const roseCount = isCrown ? 2 : 1;
      for (let r = 0; r < roseCount; r++) {
        const rose = new THREE.Mesh(budGeo, pastelRoseMats[(i + r) % 3]);
        rose.scale.set(1.0 + swRand() * 0.3, 0.88, 1.0 + swRand() * 0.25);
        rose.position.set(
          pt.x + (swRand() - 0.5) * 0.16,
          pt.y + 0.04 + (swRand() - 0.5) * 0.08,
          pt.z + (r === 0 ? 0.075 : -0.065) + (swRand() - 0.5) * 0.04
        );
        group.add(rose);
      }
    }
    const fairyGlow = warmGlowMat('#FFF5D0', '#FFD166', 1.2);
    for (let i = 1; i <= 8; i++) {
      const pt = archCurve.getPointAt(i / 9);
      const b = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.026, 6, 5)), fairyGlow);
      b.position.set(pt.x, pt.y - 0.06, 0.06);
      group.add(b);
    }
    const swingPivot = new THREE.Group();
    swingPivot.position.set(0, 1.98, 0);
    for (const cx of [-0.48, 0.48]) {
      const ch = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.01, 0.01, 1.48, 6)), brassMat);
      ch.position.set(cx, -0.74, 0);
      swingPivot.add(ch);
    }
    const hShape = new THREE.Shape();
    hShape.moveTo(0, -0.18);
    hShape.bezierCurveTo(0.45, 0.1, 0.48, 0.48, 0, 0.34);
    hShape.bezierCurveTo(-0.48, 0.48, -0.45, 0.1, 0, -0.18);
    const heartGeo = t.geo(new THREE.ExtrudeGeometry(hShape, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2 }));
    heartGeo.center();
    const heartBack = new THREE.Mesh(heartGeo, t.mat(new THREE.MeshStandardMaterial({ color: '#F9A8D4', roughness: 0.58 })));
    heartBack.scale.set(1.22, 1.05, 1);
    heartBack.position.set(0, -1.14, -0.22);
    const seat = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.56, 0.56, 0.075, 22)), whiteMat);
    seat.scale.set(1.12, 1, 0.54);
    seat.position.set(0, -1.48, 0);
    const cushion = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.06, 0.095, 0.48)), t.mat(new THREE.MeshStandardMaterial({ color: '#FDA4AF', roughness: 0.85 })));
    cushion.position.set(0, -1.41, 0);
    swingPivot.add(heartBack, seat, cushion);
    group.add(swingPivot);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        swingPivot.rotation.x = Math.sin(elapsed * 1.05 + 0.4) * 0.085;
        fairyGlow.emissiveIntensity = 1.0 + Math.sin(elapsed * 2.4) * 0.22;
      },
    };
  }

  // =========================================================================
  // 108. LỀU CẮM TRẠI GLAMPING
  // =========================================================================
  if (kind === 'yard-glamping-tent') {
    const canvasTex = makeCanvasTex(t, 256, (ctx, s) => {
      ctx.fillStyle = '#F9F0DC';
      ctx.fillRect(0, 0, s, s);
      // Subtle linen seam stripes
      ctx.strokeStyle = 'rgba(182, 152, 112, 0.2)';
      ctx.lineWidth = 3;
      for (let x = 0; x < s; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, s);
        ctx.stroke();
      }
      // Cute terracotta boho trim border along bottom eaves
      ctx.fillStyle = '#C96F52';
      ctx.fillRect(0, s - 28, s, 10);
      ctx.fillStyle = '#E5B278';
      for (let x = 8; x < s; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, s - 16);
        ctx.lineTo(x + 8, s - 4);
        ctx.lineTo(x + 16, s - 16);
        ctx.fill();
      }
    });
    const canvasMat = t.mat(new THREE.MeshStandardMaterial({ map: canvasTex, roughness: 0.88, side: THREE.DoubleSide }));
    const creamCloth = t.mat(new THREE.MeshStandardMaterial({ color: '#FAF2E2', roughness: 0.88, side: THREE.DoubleSide }));
    const terraMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C96F52', roughness: 0.72 }));
    const rugTex = makeCanvasTex(t, 128, (ctx, s) => {
      ctx.fillStyle = '#E6B89C';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#9C4A3B';
      ctx.lineWidth = 8;
      ctx.strokeRect(12, 12, s - 24, s - 24);
      ctx.fillStyle = '#F7EFE2';
      ctx.beginPath();
      ctx.moveTo(s / 2, 24);
      ctx.lineTo(s - 24, s / 2);
      ctx.lineTo(s / 2, s - 24);
      ctx.lineTo(24, s / 2);
      ctx.closePath();
      ctx.fill();
    });
    const rugMat = t.mat(new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92 }));

    // Low circular wooden deck base under tent
    const deck = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(1.06, 1.08, 0.05, 24)), oakMat);
    deck.position.y = 0.025;
    deck.receiveShadow = castShadows;
    group.add(deck);

    // WATERTIGHT 360° bell-tent wall skirt & smooth drooping canopy (ZERO open slit holes!)
    const wall = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.94, 0.96, 0.34, 28)),
      canvasMat
    );
    wall.position.y = 0.22;
    wall.castShadow = castShadows;
    wall.receiveShadow = castShadows;

    const canopyPts = [
      new THREE.Vector2(1.02, 0.0),
      new THREE.Vector2(0.92, 0.14),
      new THREE.Vector2(0.58, 0.62),
      new THREE.Vector2(0.24, 1.06),
      new THREE.Vector2(0.02, 1.32),
      new THREE.Vector2(0.0, 1.34),
    ];
    const canopy = new THREE.Mesh(
      t.geo(new THREE.LatheGeometry(canopyPts, 28)),
      canvasMat
    );
    canopy.position.y = 0.37;
    canopy.castShadow = castShadows;
    canopy.receiveShadow = castShadows;

    // Brass collar ring at peak + wooden center king-pole + cute coral pennant flag
    const kingPole = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.032, 0.38, 10)), darkWoodMat);
    kingPole.position.y = 1.76;
    const peakCap = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.09, 0.08, 14)), brassMat);
    peakCap.position.y = 1.71;
    const flag = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.085, 0.22, 3)), terraMat);
    flag.rotation.z = -Math.PI / 2;
    flag.position.set(0.11, 1.88, 0);
    group.add(peakCap);

    // Projecting wooden A-frame porch gable & cozy warm recessed entrance alcove!
    const porchDepth = 0.44;
    const porchZ = 0.88;
    const porchRoofShape = new THREE.Shape();
    porchRoofShape.moveTo(-0.56, 0);
    porchRoofShape.lineTo(0, 0.84);
    porchRoofShape.lineTo(0.56, 0);
    porchRoofShape.lineTo(0.49, -0.05);
    porchRoofShape.lineTo(0, 0.72);
    porchRoofShape.lineTo(-0.49, -0.05);
    porchRoofShape.closePath();
    const porchRoofGeo = t.geo(new THREE.ExtrudeGeometry(porchRoofShape, { depth: porchDepth + 0.14, bevelEnabled: false }));
    const porchRoof = new THREE.Mesh(porchRoofGeo, creamCloth);
    porchRoof.position.set(0, 0.34, porchZ - porchDepth * 0.5 - 0.12);
    porchRoof.castShadow = castShadows;
    porchRoof.receiveShadow = castShadows;

    // Warm dark wood interior recessed backing + glowing doorway opening + lantern peeking out!
    const alcoveGeo = new THREE.Shape();
    alcoveGeo.moveTo(-0.46, 0);
    alcoveGeo.lineTo(0, 0.7);
    alcoveGeo.lineTo(0.46, 0);
    alcoveGeo.closePath();
    const lanternGlow = warmGlowMat('#FFF1C4', '#FFB347', 1.35);
    const innerBack = new THREE.Mesh(
      t.geo(new THREE.ShapeGeometry(alcoveGeo)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#4E3726', emissive: '#B86A24', emissiveIntensity: 0.38, roughness: 0.9, side: THREE.DoubleSide }))
    );
    innerBack.position.set(0, 0.05, porchZ + 0.06);
    const innerGlowArch = new THREE.Mesh(
      t.geo(new THREE.CircleGeometry(0.24, 16)),
      t.mat(new THREE.MeshBasicMaterial({ color: '#FFD27A', transparent: true, opacity: 0.28, depthWrite: false }))
    );
    innerGlowArch.position.set(0, 0.32, porchZ + 0.07);
    const lantern = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10)), lanternGlow);
    lantern.position.set(0.18, 0.12, porchZ + 0.15);
    const lanternCap = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.068, 0.055, 10)), brassMat);
    lanternCap.position.set(0.18, 0.205, porchZ + 0.15);
    const miniPillow = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.26, 0.1, 0.18)), terraMat);
    miniPillow.position.set(-0.14, 0.11, porchZ + 0.12);
    group.add(porchRoof, innerBack, innerGlowArch, lantern, lanternCap, miniPillow);

    // Clean front A-frame wooden poles & soft curved tied-back cream drapes flush against entrance!
    for (const sx of [-1, 1]) {
      const pCurve = new THREE.LineCurve3(
        new THREE.Vector3(sx * 0.48, 0.05, porchZ + 0.22),
        new THREE.Vector3(0, 1.12, porchZ + 0.22)
      );
      const aPole = new THREE.Mesh(t.geo(new THREE.TubeGeometry(pCurve, 2, 0.024, 8, false)), oakMat);
      aPole.castShadow = castShadows;

      const drapePts = [
        new THREE.Vector3(0, 1.04, porchZ + 0.14),
        new THREE.Vector3(sx * 0.22, 0.72, porchZ + 0.16),
        new THREE.Vector3(sx * 0.34, 0.38, porchZ + 0.17),
        new THREE.Vector3(sx * 0.38, 0.06, porchZ + 0.17),
      ];
      const drape = new THREE.Mesh(
        t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(drapePts), 14, 0.088, 10, false)),
        creamCloth
      );
      drape.scale.set(1, 1, 0.46);
      drape.castShadow = castShadows;
      const tie = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.068, 0.015, 6, 12)), terraMat);
      tie.position.set(sx * 0.34, 0.38, porchZ + 0.14);
      tie.rotation.x = Math.PI / 2;
      group.add(aPole, drape, tie);
    }

    // Subtle angled guy-ropes pinned to wooden ground stakes around the perimeter!
    const ropeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D4B996', roughness: 0.9 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.52;
      if (Math.sin(a) > 0.72) continue;
      const rCurve = new THREE.LineCurve3(
        new THREE.Vector3(Math.cos(a) * 0.98, 0.38, Math.sin(a) * 0.98),
        new THREE.Vector3(Math.cos(a) * 1.16, 0.04, Math.sin(a) * 1.16)
      );
      const rope = new THREE.Mesh(t.geo(new THREE.TubeGeometry(rCurve, 2, 0.008, 4, false)), ropeMat);
      const stake = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.016, 0.012, 0.12, 6)), darkWoodMat);
      stake.position.set(Math.cos(a) * 1.16, 0.05, Math.sin(a) * 1.16);
      group.add(rope, stake);
    }

    // Outdoor welcome mat + delicate warm fairy lights across porch & eaves!
    const outRug = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.84, 0.02, 0.56)), rugMat);
    outRug.position.set(0, 0.016, porchZ + 0.42);
    const bulbGeo = t.geo(new THREE.SphereGeometry(0.024, 6, 5));
    const swCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.48, 0.36, porchZ + 0.28),
      new THREE.Vector3(-0.24, 0.74, porchZ + 0.28),
      new THREE.Vector3(0, 1.1, porchZ + 0.28),
      new THREE.Vector3(0.24, 0.74, porchZ + 0.28),
      new THREE.Vector3(0.48, 0.36, porchZ + 0.28),
    ]);
    for (let i = 0; i <= 8; i++) {
      const p = swCurve.getPointAt(i / 8);
      const b = new THREE.Mesh(bulbGeo, lanternGlow);
      b.position.copy(p);
      group.add(b);
    }

    group.add(wall, canopy, kingPole, flag, outRug);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        lanternGlow.emissiveIntensity = 1.2 + Math.sin(elapsed * 2.2) * 0.24;
      },
    };
  }

  // =========================================================================
  // 120. CÂY CHUỐI CẢNH & CÂY DỪA CẢNH (Lá cọ/lá chuối xòe mảnh thật, không khối cứng!)
  // =========================================================================
  if (kind === 'yard-banana-plant') {
    const soilMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4E3829', roughness: 0.94 }));
    const ring = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.34, 0.4, 0.12, 16)), stoneMat);
    ring.position.y = 0.06;
    const soil = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 14)), soilMat);
    soil.position.y = 0.11;
    group.add(ring, soil);

    // Painted tropical banana leaf texture with midrib, parallel veins & natural wind-split notches!
    const bananaTex = makeCanvasTex(t, 256, (ctx, s) => {
      ctx.clearRect(0, 0, s, s);
      // Leaf silhouette
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(s * 0.5, s * 0.98);
      ctx.bezierCurveTo(s * 0.1, s * 0.82, s * 0.04, s * 0.34, s * 0.5, s * 0.02);
      ctx.bezierCurveTo(s * 0.96, s * 0.34, s * 0.9, s * 0.82, s * 0.5, s * 0.98);
      ctx.closePath();
      ctx.clip();

      const grad = ctx.createLinearGradient(0, s, 0, 0);
      grad.addColorStop(0, '#2F7A33');
      grad.addColorStop(0.55, '#4BA643');
      grad.addColorStop(1, '#79C451');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);

      // Parallel tropical leaf veins
      ctx.strokeStyle = 'rgba(205, 240, 152, 0.28)';
      ctx.lineWidth = 2;
      for (let y = 26; y < s - 16; y += 14) {
        ctx.beginPath();
        ctx.moveTo(s * 0.5, y);
        ctx.lineTo(0, y - 16);
        ctx.moveTo(s * 0.5, y);
        ctx.lineTo(s, y - 16);
        ctx.stroke();
      }
      // Crisp bright central midrib
      ctx.strokeStyle = '#CBE99A';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(s * 0.5, s);
      ctx.lineTo(s * 0.5, s * 0.05);
      ctx.stroke();
      ctx.restore();

      // Carve authentic wind-split notch slits using destination-out!
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      const slits: Array<[number, number, number]> = [
        [0, s * 0.32, 0.24],
        [1, s * 0.42, 0.26],
        [0, s * 0.56, 0.22],
        [1, s * 0.64, 0.22],
      ];
      for (const [side, sy, depth] of slits) {
        ctx.beginPath();
        const edgeX = side === 0 ? 0 : s;
        const tipX = side === 0 ? s * (0.5 - depth) : s * (0.5 + depth);
        ctx.moveTo(edgeX, sy - 7);
        ctx.lineTo(tipX, sy);
        ctx.lineTo(edgeX, sy + 7);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    });
    const bLeafMat = t.mat(new THREE.MeshStandardMaterial({
      map: bananaTex,
      alphaTest: 0.24,
      roughness: 0.44,
      side: THREE.DoubleSide,
    }));
    const stemMat = t.mat(new THREE.MeshStandardMaterial({ color: '#588E3F', roughness: 0.58 }));
    const stemDarkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#3E6E30', roughness: 0.64 }));

    // Tall graceful curved fibrous pseudostem (~1.68m trunk -> leaves soar to ~2.55m!)
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(0.04, 0.65, 0.02),
      new THREE.Vector3(0.02, 1.25, -0.02),
      new THREE.Vector3(0, 1.68, 0),
    ]);
    const mainTrunk = new THREE.Mesh(createTaperedBranch(t, mainCurve, 14, 0.128, 0.072, 12), stemMat);
    mainTrunk.castShadow = castShadows;
    group.add(mainTrunk);
    // Overlapping leaf-sheath collar rings at crown base
    for (let r = 0; r < 3; r++) {
      const collar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.082 + r * 0.012, 0.098 + r * 0.012, 0.14, 10)), r % 2 === 0 ? stemDarkMat : stemMat);
      collar.position.set(0, 1.32 + r * 0.14, 0);
      group.add(collar);
    }

    // Large arching split banana leaves radiating lushly at 2 tiers!
    const leafGeo = createCurvedBladeGeo(t, 1.28, 0.48, 0.44, 0.06, 6, 12);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (i % 2) * 0.18;
      const lf = new THREE.Mesh(leafGeo, bLeafMat);
      lf.position.set(0, 1.56 + (i % 2) * 0.12, 0);
      lf.rotation.set(-0.34 + (i % 2) * 0.24, a, 0);
      lf.castShadow = castShadows;
      group.add(lf);
    }
    const upperLeafGeo = createCurvedBladeGeo(t, 1.05, 0.4, 0.28, 0.05, 5, 10);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.35;
      const lf = new THREE.Mesh(upperLeafGeo, bLeafMat);
      lf.position.set(0, 1.66 + (i % 2) * 0.06, 0);
      lf.rotation.set(-0.78 + (i % 2) * 0.16, a, 0);
      lf.castShadow = castShadows;
      group.add(lf);
    }

    // Smaller baby banana pup shoot growing beside main trunk for lush natural silhouette!
    const pupCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 0.08, 0.12),
      new THREE.Vector3(-0.24, 0.45, 0.16),
      new THREE.Vector3(-0.28, 0.82, 0.18),
    ]);
    const pupStem = new THREE.Mesh(createTaperedBranch(t, pupCurve, 8, 0.062, 0.036, 8), stemMat);
    group.add(pupStem);
    const pupGeo = createCurvedBladeGeo(t, 0.72, 0.26, 0.22, 0.03, 4, 8);
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.Mesh(pupGeo, bLeafMat);
      pl.position.set(-0.28, 0.82, 0.18);
      pl.rotation.set(-0.56 + (i % 2) * 0.22, (i / 4) * Math.PI * 2 + 0.4, 0);
      group.add(pl);
    }

    // Curved stalk with lush hanging bunch of green-gold bananas + maroon banana blossom!
    const stalkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 1.54, 0.04),
      new THREE.Vector3(0.18, 1.56, 0.16),
      new THREE.Vector3(0.24, 1.38, 0.22),
      new THREE.Vector3(0.24, 1.06, 0.22),
    ]);
    const stalk = new THREE.Mesh(t.geo(new THREE.TubeGeometry(stalkCurve, 12, 0.022, 6, false)), stemDarkMat);
    const banMat = t.mat(new THREE.MeshStandardMaterial({ color: '#ECD048', roughness: 0.42 }));
    const banGreenMat = t.mat(new THREE.MeshStandardMaterial({ color: '#9CC74B', roughness: 0.45 }));
    for (let tier = 0; tier < 2; tier++) {
      for (let i = 0; i < 6; i++) {
        const ba = (i / 6) * Math.PI * 1.4 - 0.5;
        const b = new THREE.Mesh(t.geo(new THREE.CapsuleGeometry(0.022, 0.1, 5, 6)), tier === 0 ? banMat : banGreenMat);
        b.position.set(0.24 + Math.cos(ba) * 0.055, 1.34 - tier * 0.14, 0.22 + Math.sin(ba) * 0.055);
        b.rotation.z = 0.28;
        group.add(b);
      }
    }
    const blossom = new THREE.Mesh(
      t.geo(new THREE.ConeGeometry(0.052, 0.14, 10)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#7D2940', roughness: 0.48 }))
    );
    blossom.rotation.x = Math.PI;
    blossom.position.set(0.24, 1.02, 0.22);
    group.add(stalk, blossom);
    return { handled: true };
  }

  if (kind === 'yard-coconut-palm') {
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.08, 0.65, 0.04),
      new THREE.Vector3(0.22, 1.38, 0.08),
      new THREE.Vector3(0.14, 2.08, 0.04),
    ]);
    const trunkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#9E7B56', roughness: 0.86 }));
    const trunk = new THREE.Mesh(createTaperedBranch(t, trunkCurve, 16, 0.135, 0.062, 10), trunkMat);
    trunk.castShadow = castShadows;
    group.add(trunk);
    const crownPt = trunkCurve.getPointAt(1);
    const palmLeafMat = t.mat(new THREE.MeshStandardMaterial({ color: '#3F9842', roughness: 0.5, side: THREE.DoubleSide }));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const frond = createPalmFrond(t, leafDarkMat, i % 2 === 0 ? palmLeafMat : leafBrightMat, 1.18 + (i % 2) * 0.16, castShadows);
      frond.position.copy(crownPt);
      frond.rotation.set(-0.2 + (i % 2) * 0.22, a, 0);
      group.add(frond);
    }
    const cocoMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6AA83E', roughness: 0.48 }));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const c = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.07, 10, 8)), cocoMat);
      c.position.set(crownPt.x + Math.cos(a) * 0.08, crownPt.y - 0.09, crownPt.z + Math.sin(a) * 0.08);
      group.add(c);
    }
    return { handled: true };
  }

  // =========================================================================
  // 118 & 119. CÂY SAKURA / PHƯỢNG VĨ ĐỎ / BẰNG LĂNG TÍM (VẼ LẠI 100% BẰNG THẺ HOA TRANH NƯỚC!)
  // =========================================================================
  if (
    kind === 'yard-sakura-tree' ||
    kind === 'yard-flamboyant-tree' ||
    kind === 'yard-crape-myrtle-tree'
  ) {
    const isSakura = kind === 'yard-sakura-tree';
    const isRed = kind === 'yard-flamboyant-tree';
    const barkMat = t.mat(new THREE.MeshStandardMaterial({ color: isSakura ? '#5C4036' : isRed ? '#4F4238' : '#6A5648', roughness: 0.88 }));

    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(isSakura ? -0.06 : 0.05, 0.56, 0.04),
      new THREE.Vector3(isSakura ? 0.1 : -0.04, 1.18, -0.03),
      new THREE.Vector3(0, 1.56, 0),
    ]);
    const trunk = new THREE.Mesh(createTaperedBranch(t, trunkCurve, 14, 0.145, 0.07, 10), barkMat);
    trunk.castShadow = castShadows;
    group.add(trunk);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const rc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.08, 0.14, Math.sin(a) * 0.08),
        new THREE.Vector3(Math.cos(a) * 0.28, 0.02, Math.sin(a) * 0.28),
      ]);
      group.add(new THREE.Mesh(createTaperedBranch(t, rc, 6, 0.048, 0.015, 6), barkMat));
    }

    const boughEnds: THREE.Vector3[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.22;
      const reach = isRed ? 0.96 : 0.78;
      const end = new THREE.Vector3(
        Math.cos(a) * reach,
        (isRed ? 1.9 : 1.98) + (i % 2) * 0.26,
        Math.sin(a) * reach
      );
      const mid = new THREE.Vector3(Math.cos(a) * reach * 0.48, 1.64, Math.sin(a) * reach * 0.48);
      const bc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.38, 0), mid, end]);
      const br = new THREE.Mesh(createTaperedBranch(t, bc, 10, 0.06, 0.018, 7), barkMat);
      br.castShadow = castShadows;
      group.add(br);
      boughEnds.push(end);
    }
    boughEnds.push(new THREE.Vector3(0, 2.34, 0), new THREE.Vector3(0.28, 2.22, -0.22), new THREE.Vector3(-0.28, 2.18, 0.24));

    if (isSakura) {
      const sLight = makeAlphaSprayMat(makeBlossomSprayTex(t, ['#FCE7F3', '#FBCFE8', '#FFF5FA', '#FFD9EA'], '#FFF9FC', 'rgba(138,92,98,0.55)', 78, 301));
      const sPink = makeAlphaSprayMat(makeBlossomSprayTex(t, ['#F9A8D4', '#F472B6', '#FBCFE8', '#FCE7F3'], '#FDE2E8', 'rgba(138,92,98,0.55)', 78, 302));
      populateSprayCanopy(t, group, boughEnds, 1.05, 0.92, sLight, sPink, 303, 5);
    } else if (isRed) {
      const greenBase = makeAlphaSprayMat(makeBlossomSprayTex(t, ['#2D6B33', '#3D823A', '#529C47'], '#529C47', '#3D5E32', 85, 311, true));
      const redBlossoms = makeAlphaSprayMat(makeBlossomSprayTex(t, ['#EF4444', '#DC2626', '#F97316', '#FB923C'], '#FDE047', '#4D322A', 68, 312));
      populateSprayCanopy(t, group, boughEnds, 1.12, 0.88, greenBase, redBlossoms, 313, 6);
    } else {
      const greenBase = makeAlphaSprayMat(makeBlossomSprayTex(t, ['#3B7E39', '#4E9943', '#68B350'], '#68B350', '#3D5E32', 82, 321, true));
      const purpleBlossoms = makeAlphaSprayMat(makeBlossomSprayTex(t, ['#A855F7', '#9333EA', '#C084FC', '#E9D5FF'], '#FEF08A', '#5A4166', 68, 322));
      populateSprayCanopy(t, group, boughEnds, 1.02, 0.92, greenBase, purpleBlossoms, 323, 6);
    }

    const petalMatA = t.mat(new THREE.MeshStandardMaterial({ color: isSakura ? '#FBCFE8' : isRed ? '#EF4444' : '#C084FC', roughness: 0.6 }));
    const fallenGeo = t.geo(new THREE.CircleGeometry(0.032, 5));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.1;
      const r = 0.32 + (i % 4) * 0.17;
      const fp = new THREE.Mesh(fallenGeo, petalMatA);
      fp.rotation.x = -Math.PI / 2;
      fp.position.set(Math.cos(a) * r, 0.018, Math.sin(a) * r);
      group.add(fp);
    }

    if (isSakura) {
      const petals: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; speed: number; phase: number }> = [];
      for (let i = 0; i < 12; i++) {
        const pm = new THREE.Mesh(fallenGeo, petalMatA);
        const a = (i / 12) * Math.PI * 2;
        const r = 0.25 + (i % 3) * 0.26;
        petals.push({ mesh: pm, baseX: Math.cos(a) * r, baseZ: Math.sin(a) * r, speed: 0.32 + (i % 4) * 0.08, phase: i * 1.1 });
        group.add(pm);
      }
      return {
        handled: true,
        updateBadge: (elapsed) => {
          for (const p of petals) {
            const prog = ((elapsed * p.speed + p.phase) % 2.1) / 2.1;
            p.mesh.position.set(
              p.baseX + Math.sin(elapsed * 1.5 + p.phase) * 0.14,
              2.1 * (1 - prog) + 0.06,
              p.baseZ + Math.cos(elapsed * 1.2 + p.phase) * 0.12
            );
            p.mesh.rotation.set(elapsed * 1.4 + p.phase, elapsed * 0.9, elapsed * 1.1);
          }
        },
      };
    }
    return { handled: true };
  }

  // =========================================================================
  // MỚI 1: THẢM PICNIC CỔ TÍCH (4 đệm ngồi được + giỏ mây + bánh dâu + trái cây + nước chanh + sách + mũ cói!)
  // =========================================================================
  if (kind === 'yard-picnic-blanket') {
    const ginghamTex = makeCanvasTex(t, 512, (ctx, s) => {
      ctx.fillStyle = '#FFF9F0';
      ctx.fillRect(0, 0, s, s);
      // Warm coral-red gingham weave
      ctx.fillStyle = 'rgba(218, 92, 82, 0.42)';
      for (let i = 0; i < s; i += 48) {
        ctx.fillRect(i, 0, 24, s);
        ctx.fillRect(0, i, s, 24);
      }
      // Fine woven linen cross-hatch lines
      ctx.fillStyle = 'rgba(130, 88, 70, 0.05)';
      for (let i = 0; i < s; i += 8) {
        ctx.fillRect(i, 0, 1, s);
        ctx.fillRect(0, i, s, 1);
      }
    }, 3, 2);
    const wickerTex = makeCanvasTex(t, 256, (ctx, s) => {
      ctx.fillStyle = '#C99557';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) {
        for (let x = 0; x < s; x += 24) {
          const odd = ((y / 16) + (x / 24)) % 2 === 0;
          ctx.fillStyle = odd ? '#BA8344' : '#D9A76A';
          ctx.fillRect(x + 1, y + 1, 22, 14);
        }
      }
    }, 2, 1);
    const matBlanket = t.mat(new THREE.MeshStandardMaterial({ map: ginghamTex, roughness: 0.9 }));
    const matWicker = t.mat(new THREE.MeshStandardMaterial({ map: wickerTex, roughness: 0.78 }));
    const pipingMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFF4E2', roughness: 0.85 }));

    // Rounded bevelled picnic blanket base (spacious so cushions stay well clear of centered feast!)
    const blShape = new THREE.Shape();
    const bw = 2.34, bd = 1.98, br = 0.1;
    blShape.moveTo(-bw / 2 + br, -bd / 2);
    blShape.lineTo(bw / 2 - br, -bd / 2);
    blShape.quadraticCurveTo(bw / 2, -bd / 2, bw / 2, -bd / 2 + br);
    blShape.lineTo(bw / 2, bd / 2 - br);
    blShape.quadraticCurveTo(bw / 2, bd / 2, bw / 2 - br, bd / 2);
    blShape.lineTo(-bw / 2 + br, bd / 2);
    blShape.quadraticCurveTo(-bw / 2, bd / 2, -bw / 2, bd / 2 - br);
    blShape.lineTo(-bw / 2, -bd / 2 + br);
    blShape.quadraticCurveTo(-bw / 2, -bd / 2, -bw / 2 + br, -bd / 2);
    const blGeo = t.geo(
      new THREE.ExtrudeGeometry(blShape, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      })
    );
    blGeo.rotateX(Math.PI / 2);
    const blanket = new THREE.Mesh(blGeo, matBlanket);
    blanket.position.y = 0.024;
    blanket.receiveShadow = castShadows;
    group.add(blanket);

    // Subtle ivory border piping strips along 4 edges
    for (const sz of [-0.93, 0.93]) {
      const p = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.14, 0.008, 0.016)), pipingMat);
      p.position.set(0, 0.032, sz);
      group.add(p);
    }
    for (const sx of [-1.09, 1.09]) {
      const p = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.016, 0.008, 1.82)), pipingMat);
      p.position.set(sx, 0.032, 0);
      group.add(p);
    }

    // Delicate individual braided tassel strands on left & right edges
    for (const sx of [-1.18, 1.18]) {
      for (let i = -10; i <= 10; i++) {
        const strand = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.006, 0.009, 0.088, 6)), pipingMat);
        strand.rotation.z = Math.PI / 2;
        strand.rotation.y = (i % 3 - 1) * 0.07;
        strand.position.set(sx + (sx > 0 ? 0.04 : -0.04), 0.012, i * 0.08);
        group.add(strand);
      }
    }

    // 4 plump sculpted tufted floor cushions placed wide at corners so legs NEVER touch food!
    const cushCols = ['#F5B5C2', '#B7D8B6', '#FBE09B', '#E7A793'];
    const cushPos: Array<[number, number, number]> = [
      [-0.82, -0.58, 0.38],
      [0.82, -0.58, -0.38],
      [-0.82, 0.58, 2.74],
      [0.82, 0.58, -2.74],
    ];
    const cushPts = [
      new THREE.Vector2(0, 0.0),
      new THREE.Vector2(0.16, 0.0),
      new THREE.Vector2(0.22, 0.025),
      new THREE.Vector2(0.225, 0.052),
      new THREE.Vector2(0.18, 0.08),
      new THREE.Vector2(0.08, 0.082),
      new THREE.Vector2(0, 0.068),
    ];
    const cushGeo = t.geo(new THREE.LatheGeometry(cushPts, 22));
    cushPos.forEach(([cx, cz, ry], i) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0.028, cz);
      cg.rotation.y = ry;
      const body = new THREE.Mesh(
        cushGeo,
        t.mat(new THREE.MeshStandardMaterial({ color: cushCols[i], roughness: 0.86 }))
      );
      body.scale.set(1.06, 1, 0.96);
      body.castShadow = castShadows;
      body.receiveShadow = castShadows;
      const welt = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.22, 0.008, 6, 24)), pipingMat);
      welt.rotation.x = Math.PI / 2;
      welt.scale.set(1.06, 0.96, 1);
      welt.position.y = 0.044;
      const btn = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.02, 10, 8)), pipingMat);
      btn.scale.set(1, 0.55, 1);
      btn.position.y = 0.072;
      cg.add(body, welt, btn);
      group.add(cg);
    });

    // High-detail woven wicker picnic basket neatly tucked inside safe central zone!
    const leatherMat = t.mat(new THREE.MeshStandardMaterial({ color: '#8A522F', roughness: 0.58 }));
    const basketGrp = new THREE.Group();
    basketGrp.position.set(-0.22, 0.028, -0.18);
    basketGrp.rotation.y = 0.2;
    const bBody = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.32, 0.17, 0.22)), matWicker);
    bBody.position.y = 0.085;
    bBody.castShadow = castShadows;
    const bRim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.34, 0.02, 0.24)), leatherMat);
    bRim.position.y = 0.17;
    const bLiner = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.328, 0.032, 0.228)), matBlanket);
    bLiner.position.y = 0.174;
    const bDrape = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.18, 0.06, 0.012)), matBlanket);
    bDrape.position.set(0.02, 0.14, 0.116);
    bDrape.rotation.x = -0.18;
    const bLid = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.33, 0.02, 0.22)), matWicker);
    bLid.position.set(0, 0.245, -0.12);
    bLid.rotation.x = -0.82;
    bLid.castShadow = castShadows;
    for (const cx of [-0.09, 0.09]) {
      const clasp = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.02, 0.034, 0.014)), brassMat);
      clasp.position.set(cx, 0.155, 0.115);
      basketGrp.add(clasp);
    }
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, 0.16, 0),
      new THREE.Vector3(-0.14, 0.30, 0),
      new THREE.Vector3(0, 0.335, 0),
      new THREE.Vector3(0.14, 0.30, 0),
      new THREE.Vector3(0.15, 0.16, 0),
    ]);
    const bHandle = new THREE.Mesh(t.geo(new THREE.TubeGeometry(handleCurve, 20, 0.012, 8, false)), leatherMat);
    bHandle.castShadow = castShadows;
    const breadMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D78F3E', roughness: 0.68 }));
    const baguette = new THREE.Mesh(t.geo(new THREE.CapsuleGeometry(0.026, 0.19, 6, 10)), breadMat);
    baguette.position.set(-0.07, 0.225, 0.02);
    baguette.rotation.set(0.24, 0.2, 0.52);
    const croissant = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.038, 0.018, 8, 14, Math.PI * 1.15)), breadMat);
    croissant.position.set(0.07, 0.20, 0.03);
    croissant.rotation.set(Math.PI / 2 - 0.3, 0, 0.4);
    basketGrp.add(bBody, bRim, bLiner, bDrape, bLid, bHandle, baguette, croissant);
    group.add(basketGrp);

    // Scalloped porcelain plate with 3-layer strawberry shortcake centered safely inside!
    const cakePlate = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.145, 0.11, 0.02, 24)), whiteMat);
    cakePlate.position.set(-0.02, 0.038, 0.09);
    cakePlate.receiveShadow = castShadows;
    const cakeRim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.145, 0.007, 6, 24)), brassMat);
    cakeRim.rotation.x = Math.PI / 2;
    cakeRim.position.set(-0.02, 0.048, 0.09);
    const sponge = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.095, 0.098, 0.088, 22)), t.mat(new THREE.MeshStandardMaterial({ color: '#FBE8C8', roughness: 0.64 })));
    sponge.position.set(-0.02, 0.092, 0.09);
    sponge.castShadow = castShadows;
    const jam = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.098, 0.098, 0.016, 22)), t.mat(new THREE.MeshStandardMaterial({ color: '#E13D52', roughness: 0.35 })));
    jam.position.set(-0.02, 0.086, 0.09);
    const creamTop = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.099, 0.099, 0.02, 22)), whiteMat);
    creamTop.position.set(-0.02, 0.136, 0.09);
    const berryMat = t.mat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.28 }));
    const capMat = t.mat(new THREE.MeshStandardMaterial({ color: '#3F8E3B', roughness: 0.56 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ros = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.016, 8, 6)), whiteMat);
      ros.position.set(-0.02 + Math.cos(a) * 0.06, 0.15, 0.09 + Math.sin(a) * 0.06);
      const st = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.017, 0.032, 10)), berryMat);
      st.rotation.x = Math.PI;
      st.position.set(-0.02 + Math.cos(a) * 0.06, 0.172, 0.09 + Math.sin(a) * 0.06);
      const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.013, 0.004, 0.007, 6)), capMat);
      cap.position.set(st.position.x, 0.157, st.position.z);
      group.add(ros, st, cap);
    }
    group.add(cakePlate, cakeRim, sponge, jam, creamTop);

    // Compact wooden fruit & charcuterie board inside central safe zone
    const board = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.145, 0.14, 0.02, 20)), oakMat);
    board.scale.set(1.18, 1, 0.85);
    board.position.set(0.24, 0.038, -0.09);
    board.receiveShadow = castShadows;
    const boardHandle = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.075, 0.016, 0.044)), oakMat);
    boardHandle.position.set(0.41, 0.036, -0.09);
    const apple = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 12, 10)), berryMat);
    apple.position.set(0.17, 0.082, -0.13);
    const orange = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.034, 12, 10)), t.mat(new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.38 })));
    orange.position.set(0.26, 0.08, -0.14);
    const cheese = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.052, 0.052, 0.032, 3)), t.mat(new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.62 })));
    cheese.position.set(0.32, 0.064, -0.07);
    cheese.rotation.y = 0.6;
    const melonRind = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.072, 0.072, 0.024, 16, 1, false, 0, Math.PI)), t.mat(new THREE.MeshStandardMaterial({ color: '#3F8E3B', roughness: 0.5 })));
    melonRind.rotation.set(0, 0.55, Math.PI / 2);
    melonRind.position.set(0.25, 0.072, -0.03);
    const melonFlesh = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.062, 0.062, 0.026, 16, 1, false, 0, Math.PI)), t.mat(new THREE.MeshStandardMaterial({ color: '#F0525B', roughness: 0.38 })));
    melonFlesh.rotation.copy(melonRind.rotation);
    melonFlesh.position.copy(melonRind.position);
    const grapeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#7C4DA8', roughness: 0.28, metalness: 0.05 }));
    for (let i = 0; i < 10; i++) {
      const row = Math.floor(i / 4);
      const col = i % 4;
      const gr = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.015, 8, 6)), grapeMat);
      gr.position.set(0.14 + col * 0.02 + row * 0.008, 0.064 + (row === 0 ? 0.01 : 0), -0.05 + row * 0.02);
      group.add(gr);
    }
    group.add(board, boardHandle, apple, orange, cheese, melonRind, melonFlesh);

    // Clear glass carafe filled with golden lemonade + 2 tumblers centered safely inside!
    const glassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F2FAFF', transparent: true, opacity: 0.55, roughness: 0.1 }));
    const juiceMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FDE047', transparent: true, opacity: 0.88, roughness: 0.2 }));
    const carafePts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.058, 0.005), new THREE.Vector2(0.068, 0.065),
      new THREE.Vector2(0.056, 0.135), new THREE.Vector2(0.04, 0.172), new THREE.Vector2(0.048, 0.205),
    ];
    const carafe = new THREE.Mesh(t.geo(new THREE.LatheGeometry(carafePts, 20)), glassMat);
    carafe.position.set(0.22, 0.03, 0.18);
    const cJuice = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.05, 0.058, 0.105, 16)), juiceMat);
    cJuice.position.set(0.22, 0.088, 0.18);
    const cHandleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.265, 0.168, 0.18),
      new THREE.Vector3(0.31, 0.135, 0.18),
      new THREE.Vector3(0.28, 0.072, 0.18),
    ]);
    const cHandle = new THREE.Mesh(t.geo(new THREE.TubeGeometry(cHandleCurve, 12, 0.007, 6, false)), glassMat);
    group.add(carafe, cJuice, cHandle);
    for (const [gx, gz] of [[0.09, 0.26], [0.33, 0.24]]) {
      const cup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.024, 0.084, 14)), glassMat);
      cup.position.set(gx, 0.072, gz);
      const cj = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.027, 0.021, 0.056, 12)), juiceMat);
      cj.position.set(gx, 0.062, gz);
      const straw = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.125, 6)), t.mat(new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.36 })));
      straw.position.set(gx + 0.01, 0.108, gz);
      straw.rotation.z = -0.24;
      const lemonWheel = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.007, 10)), t.mat(new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.38 })));
      lemonWheel.rotation.z = Math.PI / 2;
      lemonWheel.position.set(gx - 0.029, 0.11, gz);
      group.add(cup, cj, straw, lemonWheel);
    }

    // Mini mason jar with white daisies + straw sunhat tucked cleanly on center-back & center-front edge
    const jar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.04, 0.044, 0.085, 14)), glassMat);
    jar.position.set(0.04, 0.072, -0.24);
    group.add(jar);
    for (let i = 0; i < 3; i++) {
      const da = createFlowerRosette(t, whiteMat, brassMat, 0.03);
      da.position.set(0.02 + i * 0.02, 0.16 + (i % 2) * 0.024, -0.24 + (i - 1) * 0.016);
      const st = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.095, 5)), capMat);
      st.position.set(da.position.x, 0.118, da.position.z);
      group.add(da, st);
    }
    const hatMat = t.mat(new THREE.MeshStandardMaterial({ color: '#EED5A4', roughness: 0.78 }));
    const hatPts = [
      new THREE.Vector2(0, 0.086), new THREE.Vector2(0.078, 0.084), new THREE.Vector2(0.094, 0.04),
      new THREE.Vector2(0.104, 0.016), new THREE.Vector2(0.18, 0.005), new THREE.Vector2(0.195, 0.014),
    ];
    const hat = new THREE.Mesh(t.geo(new THREE.LatheGeometry(hatPts, 24)), hatMat);
    hat.position.set(-0.29, 0.028, 0.24);
    hat.castShadow = castShadows;
    const ribbon = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.098, 0.102, 0.022, 22)), t.mat(new THREE.MeshStandardMaterial({ color: '#F472B6', roughness: 0.6 })));
    ribbon.position.set(-0.29, 0.052, 0.24);
    group.add(hat, ribbon);
    return { handled: true };
  }

  // =========================================================================
  // MỚI 2: QUẦY BAR SÂN VƯỜN SANG TRỌNG (Đá cẩm thạch + gỗ sọc dọc + biển LED/NEON "BAR" rực sáng!)
  // =========================================================================
  if (kind === 'yard-garden-bar') {
    const marbleTex = makeCanvasTex(t, 512, (ctx, s) => {
      ctx.fillStyle = '#FAF8F4';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(130, 128, 124, 0.28)';
      ctx.lineWidth = 5;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, s * (0.1 + i * 0.17));
        ctx.bezierCurveTo(s * 0.3, s * (0.04 + i * 0.2), s * 0.68, s * (0.36 + i * 0.12), s, s * (0.14 + i * 0.16));
        ctx.stroke();
      }
    }, 3, 1);
    // Crisp high-res glowing LED / Neon "BAR" sign texture!
    const neonTex = makeCanvasTex(t, 512, (ctx, s) => {
      ctx.fillStyle = '#151922';
      ctx.fillRect(0, 0, s, s * 0.45);
      // Warm neon border glow
      ctx.strokeStyle = '#FF6BA2';
      ctx.lineWidth = 10;
      ctx.shadowColor = '#FF3D8B';
      ctx.shadowBlur = 22;
      ctx.strokeRect(24, 24, s - 48, s * 0.45 - 48);
      // Glowing "BAR" typography
      ctx.fillStyle = '#FFF4D8';
      ctx.shadowColor = '#FFB84D';
      ctx.shadowBlur = 26;
      ctx.font = 'bold 124px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BAR', s * 0.56, s * 0.235);
      // Minimal neon cocktail glass icon on left
      ctx.strokeStyle = '#67E8F9';
      ctx.shadowColor = '#22D3EE';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(76, 68);
      ctx.lineTo(136, 68);
      ctx.lineTo(106, 118);
      ctx.closePath();
      ctx.moveTo(106, 118);
      ctx.lineTo(106, 158);
      ctx.moveTo(86, 158);
      ctx.lineTo(126, 158);
      ctx.stroke();
    }, 3, 1);

    const marbleMat = t.mat(new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.2, metalness: 0.06 }));
    const blackMat = t.mat(new THREE.MeshStandardMaterial({ color: '#1F232A', roughness: 0.36, metalness: 0.62 }));
    const slateMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2F3640', roughness: 0.62 }));
    const ledStrip = warmGlowMat('#FFF5D6', '#FFBE55', 1.15);
    const steelMat = t.mat(new THREE.MeshStandardMaterial({ color: '#DCE2E9', roughness: 0.16, metalness: 0.9 }));

    // Recessed toe-kick + warm under-counter LED strip + dark body core
    const toe = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.08, 0.09, 0.62)), blackMat);
    toe.position.y = 0.045;
    const kickLed = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.02, 0.02, 0.022)), ledStrip);
    kickLed.position.set(0, 0.088, 0.315);
    const topLed = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.08, 0.018, 0.022)), ledStrip);
    topLed.position.set(0, 0.96, 0.352);
    const body = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.14, 0.88, 0.68)), slateMat);
    body.position.y = 0.53;
    body.castShadow = castShadows;
    body.receiveShadow = castShadows;
    group.add(toe, kickLed, topLed, body);

    // Rich vertical fluted teak slats wrapping front & side panels
    for (let i = -14; i <= 14; i++) {
      const slat = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.85, 8)), teakMat);
      slat.position.set(i * 0.072, 0.53, 0.348);
      slat.castShadow = castShadows;
      group.add(slat);
    }
    for (const sx of [-1.072, 1.072]) {
      for (let j = -4; j <= 4; j++) {
        const slat = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.85, 8)), teakMat);
        slat.position.set(sx, 0.53, j * 0.072);
        group.add(slat);
      }
    }

    // Thick overhanging veined white marble countertop + brushed brass edge inlay
    const top = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.28, 0.072, 0.86)), marbleMat);
    top.position.set(0, 1.0, 0.04);
    top.castShadow = castShadows;
    top.receiveShadow = castShadows;
    const brassEdge = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.295, 0.02, 0.875)), brassMat);
    brassEdge.position.set(0, 0.98, 0.04);
    // Champagne brass front footrest rail + 3 wall brackets
    const footRail = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.018, 2.02, 12)), brassMat);
    footRail.rotation.z = Math.PI / 2;
    footRail.position.set(0, 0.24, 0.49);
    for (const bx of [-0.78, 0, 0.78]) {
      const br = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.032, 0.032, 0.17)), brassMat);
      br.position.set(bx, 0.24, 0.4);
      group.add(br);
    }
    // Folded cream bar towel draped neatly on front edge
    const towel = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.2, 0.18, 0.018)), creamMat);
    towel.position.set(-0.78, 0.94, 0.478);
    group.add(top, brassEdge, footRail, towel);

    // Sleek matte-black steel rear frame holding the glowing LED / NEON "BAR" sign (NO flower pergola!)
    for (const px of [-0.62, 0.62]) {
      const post = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.02, 0.024, 0.92, 10)), blackMat);
      post.position.set(px, 1.48, -0.32);
      post.castShadow = castShadows;
      const collar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.034, 0.034, 0.04, 10)), brassMat);
      collar.position.set(px, 1.05, -0.32);
      group.add(post, collar);
    }
    const signBack = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.32, 0.56, 0.042)), blackMat);
    signBack.position.set(0, 1.72, -0.32);
    signBack.castShadow = castShadows;
    const neonMat = t.mat(new THREE.MeshBasicMaterial({ map: neonTex }));
    const signFaceF = new THREE.Mesh(t.geo(new THREE.PlaneGeometry(1.24, 0.48)), neonMat);
    signFaceF.position.set(0, 1.72, -0.295);
    const signFaceB = new THREE.Mesh(t.geo(new THREE.PlaneGeometry(1.24, 0.48)), neonMat);
    signFaceB.position.set(0, 1.72, -0.345);
    signFaceB.rotation.y = Math.PI;
    const neonGlowFrame = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(1.35, 0.59, 0.022)),
      warmGlowMat('#FF70A6', '#FF3D8B', 0.8)
    );
    neonGlowFrame.position.set(0, 1.72, -0.32);
    group.add(signBack, neonGlowFrame, signFaceF, signFaceB);

    // Tiered walnut bottle riser with 7 colorful glass liquor bottles + foil caps!
    const riser = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.86, 0.075, 0.19)), darkWoodMat);
    riser.position.set(-0.18, 1.072, -0.2);
    group.add(riser);
    const bCols = ['#1F6F4A', '#D97706', '#BE123C', '#0284C7', '#E5E7EB', '#9333EA', '#EA580C'];
    bCols.forEach((col, i) => {
      const bx = -0.52 + i * 0.11;
      const bh = 0.16 + (i % 3) * 0.032;
      const bMat = t.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.18, transparent: true, opacity: 0.9 }));
      const btl = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.03, bh, 12)), bMat);
      btl.position.set(bx, 1.11 + bh * 0.5, -0.2);
      const neck = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.016, 0.07, 8)), bMat);
      neck.position.set(bx, 1.11 + bh + 0.03, -0.2);
      const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.024, 8)), brassMat);
      cap.position.set(bx, 1.11 + bh + 0.07, -0.2);
      const lbl = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.0305, 0.0305, 0.06, 12, 1, true)), creamMat);
      lbl.position.set(bx, 1.11 + bh * 0.45, -0.2);
      group.add(btl, neck, cap, lbl);
    });

    // Recessed stainless ice sink + curved brass gooseneck faucet!
    const sink = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.38, 0.018, 0.28)), steelMat);
    sink.position.set(0.68, 1.038, -0.14);
    const faucetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.68, 1.04, -0.29),
      new THREE.Vector3(0.68, 1.24, -0.29),
      new THREE.Vector3(0.68, 1.26, -0.2),
      new THREE.Vector3(0.68, 1.19, -0.17),
    ]);
    const faucet = new THREE.Mesh(t.geo(new THREE.TubeGeometry(faucetCurve, 14, 0.01, 8, false)), brassMat);
    group.add(sink, faucet);

    // Black rubber service mat, cocktail shaker, jigger, brass ice bucket, lime board & glassware!
    const matRub = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.46, 0.01, 0.24)), blackMat);
    matRub.position.set(-0.22, 1.04, 0.16);
    const shaker = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.04, 0.18, 14)), brassMat);
    shaker.position.set(-0.74, 1.125, -0.02);
    const shakerCap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.028, 0.05, 10)), steelMat);
    shakerCap.position.set(-0.74, 1.24, -0.02);
    const iceBucket = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.088, 0.072, 0.14, 16)), brassMat);
    iceBucket.position.set(0.38, 1.105, -0.16);
    const garnishBoard = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.24, 0.022, 0.18)), oakMat);
    garnishBoard.position.set(0.68, 1.047, 0.18);
    for (let i = 0; i < 3; i++) {
      const lime = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 10)), t.mat(new THREE.MeshStandardMaterial({ color: i === 2 ? '#F59E0B' : '#65A30D', roughness: 0.35 })));
      lime.position.set(0.62 + i * 0.058, 1.064, 0.17 + (i % 2) * 0.03);
      group.add(lime);
    }
    const glassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#ECFEFF', transparent: true, opacity: 0.65, roughness: 0.08 }));
    const pinkDrink = t.mat(new THREE.MeshStandardMaterial({ color: '#FB7185', transparent: true, opacity: 0.85, roughness: 0.2 }));
    for (const gx of [-0.36, -0.2]) {
      const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 12)), glassMat);
      base.position.set(gx, 1.048, 0.16);
      const stem = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.1, 6)), glassMat);
      stem.position.set(gx, 1.1, 0.16);
      const cup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.05, 0.012, 0.044, 14)), glassMat);
      cup.position.set(gx, 1.16, 0.16);
      const liq = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.044, 0.014, 0.024, 12)), pinkDrink);
      liq.position.set(gx, 1.162, 0.16);
      group.add(base, stem, cup, liq);
    }
    // Mini mint herb pot on corner
    const herbPot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.064, 0.048, 0.085, 12)), terracottaMat);
    herbPot.position.set(0.92, 1.078, -0.22);
    const mintMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4ADE80', roughness: 0.65 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ml = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.028, 8, 6)), mintMat);
      ml.scale.set(1.2, 0.55, 0.78);
      ml.position.set(0.92 + Math.cos(a) * 0.032, 1.14, -0.22 + Math.sin(a) * 0.032);
      group.add(ml);
    }
    group.add(matRub, shaker, shakerCap, iceBucket, garnishBoard, herbPot);

    return {
      handled: true,
      updateBadge: (elapsed) => {
        const pulse = 1.0 + Math.sin(elapsed * 2.8) * 0.18;
        neonGlowFrame.material.emissiveIntensity = 0.72 * pulse;
        ledStrip.emissiveIntensity = 1.05 + Math.sin(elapsed * 2.0) * 0.12;
      },
    };
  }

  // =========================================================================
  // MỚI 3: GHẾ QUẦY BAR SÂN VƯỜN (Chân thép mảnh vòng đồng, đệm kem êm, ngồi được!)
  // =========================================================================
  if (kind === 'yard-bar-stool') {
    const blackMat = t.mat(new THREE.MeshStandardMaterial({ color: '#24282E', roughness: 0.38, metalness: 0.62 }));
    const walnutMat = t.mat(new THREE.MeshStandardMaterial({ color: '#8F5830', roughness: 0.56 }));
    // 4 precisely tapered splayed steel legs anchored cleanly into seat underside + brass ferrule caps
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const legCurve = new THREE.LineCurve3(
        new THREE.Vector3(sx * 0.185, 0.0, sz * 0.185),
        new THREE.Vector3(sx * 0.12, 0.57, sz * 0.12)
      );
      const leg = new THREE.Mesh(t.geo(new THREE.TubeGeometry(legCurve, 2, 0.014, 10, false)), blackMat);
      leg.castShadow = castShadows;
      const foot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.016, 0.019, 0.048, 10)), brassMat);
      foot.position.set(sx * 0.183, 0.024, sz * 0.183);
      group.add(leg, foot);
    }
    // Exact footrest ring radius matching leg positions at y = 0.20 (r = hypot(0.162, 0.162) ≈ 0.229)
    const footRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.229, 0.011, 10, 28)), brassMat);
    footRing.rotation.x = Math.PI / 2;
    footRing.position.y = 0.20;
    footRing.castShadow = castShadows;
    // Lower steel cross-brace spider under seat pan
    const seatHub = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.024, 12)), blackMat);
    seatHub.position.y = 0.562;
    for (const ang of [Math.PI / 4, -Math.PI / 4]) {
      const cross = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.34, 0.018, 0.022)), blackMat);
      cross.position.y = 0.562;
      cross.rotation.y = ang;
      group.add(cross);
    }
    // Solid bevelled walnut seat pan + plump lathe-sculpted cream leather cushion with piping seam
    const seatPan = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.205, 0.195, 0.032, 24)), darkWoodMat);
    seatPan.position.y = 0.585;
    seatPan.castShadow = castShadows;
    seatPan.receiveShadow = castShadows;
    const cushPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.185, 0),
      new THREE.Vector2(0.198, 0.018),
      new THREE.Vector2(0.192, 0.048),
      new THREE.Vector2(0.14, 0.06),
      new THREE.Vector2(0, 0.058),
    ];
    const cushion = new THREE.Mesh(t.geo(new THREE.LatheGeometry(cushPts, 24)), creamMat);
    cushion.position.y = 0.6;
    cushion.castShadow = castShadows;
    cushion.receiveShadow = castShadows;
    const welt = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.192, 0.006, 6, 26)), brassMat);
    welt.rotation.x = Math.PI / 2;
    welt.position.y = 0.614;

    // Solid thick bevelled curved wooden backrest (ExtrudeGeometry arc — zero clipping or paper planes!)
    const arcIn = 0.168, arcOut = 0.198, aStart = -Math.PI * 0.36, aEnd = Math.PI * 0.36;
    const brShape = new THREE.Shape();
    brShape.absarc(0, 0, arcOut, aStart, aEnd, false);
    brShape.absarc(0, 0, arcIn, aEnd, aStart, true);
    brShape.closePath();
    const brGeo = t.geo(
      new THREE.ExtrudeGeometry(brShape, {
        depth: 0.105,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 2,
      })
    );
    brGeo.rotateX(Math.PI / 2);
    // Align arc opening toward +Z (front) so backrest wraps cleanly behind -Z!
    brGeo.rotateY(Math.PI / 2);
    const backRest = new THREE.Mesh(brGeo, walnutMat);
    backRest.position.set(0, 0.895, 0.0);
    backRest.castShadow = castShadows;

    // 2 solid curved steel upright posts attaching neatly from seat edge to back OUTER face of backrest!
    for (const sx of [-1, 1]) {
      const postCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.115, 0.578, -0.148),
        new THREE.Vector3(sx * 0.125, 0.70, -0.198),
        new THREE.Vector3(sx * 0.118, 0.84, -0.172),
      ]);
      const upright = new THREE.Mesh(t.geo(new THREE.TubeGeometry(postCurve, 14, 0.0115, 8, false)), blackMat);
      upright.castShadow = castShadows;
      const cap = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.013, 8, 6)), brassMat);
      cap.position.set(sx * 0.118, 0.84, -0.172);
      group.add(upright, cap);
    }

    group.add(footRing, seatHub, seatPan, cushion, welt, backRest);
    return { handled: true };
  }

  // Helper: delicate alpha-painted 3D butterfly (scalloped forewing + hindwing, veins, spots, antennae!)
  const addFlutteringButterflies = (
    count: number,
    wingPairs: Array<[string, string]>,
    baseY: number,
    orbitR: number,
    seed: number
  ) => {
    const rng = seededRng(seed);
    const items: Array<{
      grp: THREE.Group;
      wL: THREE.Mesh;
      wR: THREE.Mesh;
      phase: number;
      speed: number;
      radius: number;
      y0: number;
    }> = [];
    const wingGeo = t.geo(new THREE.PlaneGeometry(0.088, 0.105));
    wingGeo.translate(0.044, 0, 0);
    const bodyGeo = t.geo(new THREE.CapsuleGeometry(0.005, 0.056, 4, 6));
    bodyGeo.rotateX(Math.PI / 2);
    const headGeo = t.geo(new THREE.SphereGeometry(0.007, 6, 5));
    const bodyMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2B221F', roughness: 0.72 }));

    for (let i = 0; i < count; i++) {
      const grp = new THREE.Group();
      const [colMain, colEdge] = wingPairs[i % wingPairs.length];
      const wTex = makeCanvasTex(t, 128, (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        // Sculpted upper forewing
        const grad = ctx.createLinearGradient(0, s * 0.15, s * 0.92, s * 0.85);
        grad.addColorStop(0, colMain);
        grad.addColorStop(0.7, colEdge);
        grad.addColorStop(1, '#362B2F');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(6, s * 0.45);
        ctx.bezierCurveTo(s * 0.3, s * 0.02, s * 0.98, s * 0.04, s * 0.94, s * 0.38);
        ctx.bezierCurveTo(s * 0.88, s * 0.56, s * 0.4, s * 0.56, 6, s * 0.48);
        ctx.closePath();
        ctx.fill();
        // Delicate lower hindwing
        ctx.beginPath();
        ctx.moveTo(6, s * 0.48);
        ctx.bezierCurveTo(s * 0.42, s * 0.48, s * 0.78, s * 0.62, s * 0.68, s * 0.88);
        ctx.bezierCurveTo(s * 0.52, s * 0.98, s * 0.16, s * 0.9, 6, s * 0.54);
        ctx.closePath();
        ctx.fill();
        // Delicate dark veins
        ctx.strokeStyle = 'rgba(40, 28, 32, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(8, s * 0.46);
        ctx.lineTo(s * 0.74, s * 0.24);
        ctx.moveTo(8, s * 0.47);
        ctx.lineTo(s * 0.84, s * 0.4);
        ctx.moveTo(8, s * 0.5);
        ctx.lineTo(s * 0.54, s * 0.76);
        ctx.stroke();
        // Shimmering pearly white dots along margin
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        const dots = [[0.84, 0.22], [0.87, 0.34], [0.6, 0.78], [0.46, 0.86]];
        for (const [dx, dy] of dots) {
          ctx.beginPath();
          ctx.arc(s * dx, s * dy, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }, 2, 1);
      const wMat = t.mat(
        new THREE.MeshStandardMaterial({
          map: wTex,
          alphaTest: 0.35,
          transparent: true,
          side: THREE.DoubleSide,
          roughness: 0.35,
          emissive: colMain,
          emissiveIntensity: 0.28,
        })
      );
      const wL = new THREE.Mesh(wingGeo, wMat);
      wL.rotation.x = -Math.PI / 2;
      const wR = new THREE.Mesh(wingGeo, wMat);
      wR.rotation.x = -Math.PI / 2;
      wR.scale.x = -1;
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      const head = new THREE.Mesh(headGeo, bodyMat);
      head.position.set(0, 0.002, 0.032);
      // Delicate curved antennae
      for (const s of [-1, 1]) {
        const ant = new THREE.Mesh(
          t.geo(
            new THREE.TubeGeometry(
              new THREE.CatmullRomCurve3([
                new THREE.Vector3(s * 0.003, 0.004, 0.034),
                new THREE.Vector3(s * 0.014, 0.016, 0.048),
                new THREE.Vector3(s * 0.02, 0.018, 0.062),
              ]),
              4,
              0.0014,
              4,
              false
            )
          ),
          bodyMat
        );
        grp.add(ant);
      }
      grp.add(wL, wR, body, head);
      group.add(grp);
      items.push({
        grp,
        wL,
        wR,
        phase: (i / count) * Math.PI * 2 + rng() * 0.9,
        speed: 0.62 + rng() * 0.32,
        radius: orbitR * (0.7 + rng() * 0.38),
        y0: baseY + i * 0.14,
      });
    }
    return (elapsed: number) => {
      for (const b of items) {
        const tAng = elapsed * b.speed + b.phase;
        const nx = Math.cos(tAng) * b.radius;
        const nz = Math.sin(tAng * 2) * b.radius * 0.6;
        const ny = b.y0 + Math.sin(elapsed * 2.4 + b.phase) * 0.11;
        const dx = -Math.sin(tAng) * b.radius;
        const dz = Math.cos(tAng * 2) * b.radius * 1.2;
        b.grp.position.set(nx, ny, nz);
        b.grp.rotation.y = Math.atan2(dx, dz);
        b.grp.rotation.x = 0.16;
        const flap = 0.22 + Math.sin(elapsed * 15.5 + b.phase) * 0.72;
        b.wL.rotation.y = flap;
        b.wR.rotation.y = -flap;
      }
    };
  };

  // =========================================================================
  // MỚI 4: BỤI HOA BƯỚM BAY (Màu sáng tươi, ụ đất thấp sát mặt cỏ, bướm mảnh sắc nét!)
  // =========================================================================
  if (kind === 'yard-butterfly-bush') {
    const moundPts = [
      new THREE.Vector2(0, 0.026),
      new THREE.Vector2(0.32, 0.02),
      new THREE.Vector2(0.46, 0.008),
      new THREE.Vector2(0.50, 0),
    ];
    const mound = new THREE.Mesh(
      t.geo(new THREE.LatheGeometry(moundPts, 18)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#6E5B45', roughness: 0.92 }))
    );
    group.add(mound);
    const leafTex = makeBlossomSprayTex(t, ['#4CB94B', '#6AD45B', '#8EE370'], '#B8F28E', '#3E8A44', 58, 801, true);
    const flowerTex = makeBlossomSprayTex(t, ['#F0ABFC', '#FF85BA', '#FFF0F7', '#C084FC'], '#FEF08A', '#5FA658', 50, 802, false);
    const leafMat = t.mat(new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.64, emissive: '#59BA54', emissiveIntensity: 0.14 }));
    const flowerMat = t.mat(new THREE.MeshStandardMaterial({ map: flowerTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.56, emissive: '#F59FD0', emissiveIntensity: 0.16 }));
    const centers = [
      new THREE.Vector3(0, 0.4, 0),
      new THREE.Vector3(-0.24, 0.31, 0.18),
      new THREE.Vector3(0.24, 0.33, 0.16),
      new THREE.Vector3(-0.2, 0.35, -0.2),
      new THREE.Vector3(0.2, 0.32, -0.2),
    ];
    populateSprayCanopy(t, group, centers, 0.58, 0.48, leafMat, flowerMat, 803, 5);
    const updateFlies = addFlutteringButterflies(
      3,
      [['#60A5FA', '#A5F3FC'], ['#FBBF24', '#FDE68A'], ['#F472B6', '#FBCFE8']],
      0.86,
      0.46,
      804
    );
    return { handled: true, updateBadge: updateFlies };
  }

  // =========================================================================
  // MỚI 5: BỤI CẨM TÚ CẦU BƯỚM BAY (Xanh tươi rạng rỡ, ụ đất thấp, bướm mảnh sắc nét!)
  // =========================================================================
  if (kind === 'yard-hydrangea-bush') {
    const moundPts = [
      new THREE.Vector2(0, 0.026),
      new THREE.Vector2(0.34, 0.02),
      new THREE.Vector2(0.48, 0.008),
      new THREE.Vector2(0.52, 0),
    ];
    const mound = new THREE.Mesh(
      t.geo(new THREE.LatheGeometry(moundPts, 18)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#6E5B45', roughness: 0.92 }))
    );
    group.add(mound);
    const leafTex = makeBlossomSprayTex(t, ['#45B357', '#66CC63', '#8CE07A'], '#B3F08E', '#3D8446', 60, 811, true);
    const bloomTex = makeBlossomSprayTex(t, ['#7DD3FC', '#A5B4FC', '#F0F9FF', '#60A5FA'], '#FEF9C3', '#5AA85B', 54, 812, false);
    const leafMat = t.mat(new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.64, emissive: '#54B85D', emissiveIntensity: 0.14 }));
    const bloomMat = t.mat(new THREE.MeshStandardMaterial({ map: bloomTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.54, emissive: '#93C5FD', emissiveIntensity: 0.16 }));
    const centers = [
      new THREE.Vector3(0, 0.42, 0),
      new THREE.Vector3(-0.26, 0.33, 0.16),
      new THREE.Vector3(0.26, 0.33, 0.16),
      new THREE.Vector3(-0.2, 0.35, -0.22),
      new THREE.Vector3(0.22, 0.33, -0.2),
    ];
    populateSprayCanopy(t, group, centers, 0.62, 0.5, leafMat, bloomMat, 813, 5);
    const updateFlies = addFlutteringButterflies(
      2,
      [['#FDE047', '#FEF9C3'], ['#93C5FD', '#E0F2FE']],
      0.9,
      0.48,
      814
    );
    return { handled: true, updateBadge: updateFlies };
  }

  const festive = buildYardFestivePackMesh(kind, group, t, castShadows);
  if (festive.handled) return festive;

  const expansion = buildYardExpansionPackMesh(kind, group, t, castShadows);
  if (expansion.handled) return expansion;

  return { handled: false };
}
