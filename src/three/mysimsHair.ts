import * as THREE from 'three';
import { MySimHairStyle } from '../types/mysims';
import { createDeerEarPlaidTexture } from './mysimsTextures';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function wrapAngle(a: number): number {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

function triSpike(phi: number, center: number, halfWidth: number): number {
  const d = Math.abs(wrapAngle(phi - center));
  return Math.max(0, 1 - d / halfWidth);
}

function softBell(phi: number, center: number, halfWidth: number): number {
  const d = Math.abs(wrapAngle(phi - center));
  if (d >= halfWidth) return 0;
  const x = d / halfWidth;
  return 0.5 * (1 + Math.cos(x * Math.PI));
}

/**
 * Exact tall rounded-cuboid MySims head surface (width ~0.96, height ~1.02, depth ~0.88).
 */
export function evalHeadSurface(
  theta: number,
  phi: number,
  headRadius: number,
  radialOffset = 0,
  yOffset = 0
): THREE.Vector3 {
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const sinP = Math.sin(phi);
  const cosP = Math.cos(phi);

  const nx = sinT * sinP;
  const ny = cosT;
  const nz = sinT * cosP;

  const p = 3.0;
  const superR = Math.pow(
    Math.pow(Math.abs(nx), p) + Math.pow(Math.abs(ny), p) + Math.pow(Math.abs(nz), p),
    -1 / p
  );
  const shapeScale = THREE.MathUtils.lerp(1.0, superR, 0.68);

  let x = headRadius * nx * shapeScale * 0.96;
  let y = headRadius * ny * shapeScale * 1.02;
  let z = headRadius * nz * shapeScale * 0.88;

  if (ny < -0.55) {
    y *= 1 - (-ny - 0.55) * 0.10;
  }

  if (radialOffset !== 0) {
    const len = Math.hypot(x, y, z) || 1;
    x += (x / len) * radialOffset;
    y += (y / len) * radialOffset;
    z += (z / len) * radialOffset;
  }

  y += yOffset;
  return new THREE.Vector3(x, y, z);
}

interface GridSpikeSpec {
  iu: number;
  iv: number;
  uRad: number;
  vRad: number;
  disp: THREE.Vector3;
}

function applyCreasedNormals(
  indexedGeo: THREE.BufferGeometry,
  flatBlend: number
): THREE.BufferGeometry {
  indexedGeo.computeVertexNormals();
  const smoothPos = indexedGeo.attributes.position;
  const smoothNorm = indexedGeo.attributes.normal;
  const smoothUv = indexedGeo.attributes.uv;
  const index = indexedGeo.index!;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const faceN = new THREE.Vector3();
  const vertN = new THREE.Vector3();

  for (let i = 0; i < index.count; i += 3) {
    const i0 = index.getX(i);
    const i1 = index.getX(i + 1);
    const i2 = index.getX(i + 2);

    a.fromBufferAttribute(smoothPos, i0);
    b.fromBufferAttribute(smoothPos, i1);
    c.fromBufferAttribute(smoothPos, i2);

    ab.subVectors(b, a);
    ac.subVectors(c, a);
    faceN.crossVectors(ab, ac).normalize();

    for (const idx of [i0, i1, i2]) {
      positions.push(
        smoothPos.getX(idx),
        smoothPos.getY(idx),
        smoothPos.getZ(idx)
      );
      uvs.push(smoothUv.getX(idx), smoothUv.getY(idx));

      vertN.fromBufferAttribute(smoothNorm, idx);
      vertN.lerp(faceN, flatBlend).normalize();
      normals.push(vertN.x, vertN.y, vertN.z);
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  indexedGeo.dispose();
  return out;
}

function getGridResolution(style: MySimHairStyle): { uSegs: number; vSegs: number } {
  if (style === 'spiky') return { uSegs: 40, vSegs: 12 };
  if (style === 'union-spiky') return { uSegs: 40, vSegs: 14 };
  if (style === 'spiky-star') return { uSegs: 36, vSegs: 12 };
  if (style === 'emo-spiky') return { uSegs: 40, vSegs: 14 };
  if (style === 'afro') return { uSegs: 36, vSegs: 16 };
  if (style === 'sasuke') return { uSegs: 48, vSegs: 16 };
  if (style === 'spiky-cool') return { uSegs: 40, vSegs: 14 };
  if (style === 'zigzag-crop') return { uSegs: 64, vSegs: 12 };
  if (style === 'flower-puffs') return { uSegs: 48, vSegs: 14 };
  if (style === 'fluffy-wave') return { uSegs: 56, vSegs: 24 };
  if (style === 'shaggy-anime') return { uSegs: 48, vSegs: 18 };
  if (style === 'curly-afro') return { uSegs: 48, vSegs: 16 };
  if (style === 'hime-cut') return { uSegs: 64, vSegs: 24 };
  if (style === 'sleek-long') return { uSegs: 64, vSegs: 22 };
  if (style === 'fluffy-low-bob') return { uSegs: 56, vSegs: 22 };
  if (style === 'braid-back') return { uSegs: 56, vSegs: 16 };
  if (style === 'textured-crop') return { uSegs: 64, vSegs: 14 };
  if (style === 'high-pony-bangs') return { uSegs: 56, vSegs: 16 };
  if (style === 'bowl-cut') return { uSegs: 56, vSegs: 16 };
  if (style === 'anime-messy') return { uSegs: 48, vSegs: 16 };
  if (style === 'side-ponytail') return { uSegs: 56, vSegs: 18 };
  if (style === 'swept-pomp') return { uSegs: 56, vSegs: 18 };
  if (style === 'curtain-part') return { uSegs: 56, vSegs: 18 };
  if (style === 'comma-part') return { uSegs: 56, vSegs: 16 };
  if (
    style === 'winter-reindeer-boy' ||
    style === 'winter-reindeer-girl' ||
    style === 'red-nose-reindeer'
  ) {
    return { uSegs: 64, vSegs: 22 };
  }
  if (style === 'handsome-boy') {
    return { uSegs: 68, vSegs: 24 };
  }
  return { uSegs: 48, vSegs: 16 };
}

function getStyleSpikes(style: MySimHairStyle, uSegs: number): GridSpikeSpec[] {
  if (style === 'spiky') {
    return [
      { iu: 21, iv: 4, uRad: 3.0, vRad: 3.0, disp: new THREE.Vector3(0.024, 0.048, 0.034) },
      { iu: 14, iv: 4, uRad: 3.0, vRad: 3.0, disp: new THREE.Vector3(-0.050, 0.028, 0.010) },
      { iu: 13, iv: 7, uRad: 3.2, vRad: 3.2, disp: new THREE.Vector3(-0.068, 0.070, 0.002) },
      { iu: 16, iv: 10, uRad: 3.2, vRad: 2.8, disp: new THREE.Vector3(-0.036, 0.092, 0.008) },
      { iu: 20, iv: 9, uRad: 3.2, vRad: 3.0, disp: new THREE.Vector3(-0.022, 0.102, 0.014) },
      { iu: 24, iv: 9, uRad: 3.2, vRad: 3.0, disp: new THREE.Vector3(-0.006, 0.088, 0.010) },
      { iu: 27, iv: 7, uRad: 3.2, vRad: 3.2, disp: new THREE.Vector3(0.060, 0.074, 0.002) },
      { iu: 27, iv: 4, uRad: 2.8, vRad: 2.8, disp: new THREE.Vector3(0.044, 0.028, 0.008) },
      { iu: 32, iv: 7, uRad: 3.4, vRad: 3.2, disp: new THREE.Vector3(0.046, 0.070, -0.050) },
      { iu: 8, iv: 7, uRad: 3.4, vRad: 3.2, disp: new THREE.Vector3(-0.050, 0.070, -0.050) },
      { iu: 36, iv: 9, uRad: 3.4, vRad: 3.0, disp: new THREE.Vector3(0.018, 0.086, -0.056) },
      { iu: 4, iv: 9, uRad: 3.4, vRad: 3.0, disp: new THREE.Vector3(-0.018, 0.086, -0.056) },
      { iu: 0, iv: 5, uRad: 3.5, vRad: 3.0, disp: new THREE.Vector3(0.0, 0.040, -0.056) },
    ];
  }

  if (style === 'union-spiky') {
    // Swept-up blonde crest spikes matching front & side views of Attachment 1
    return [
      { iu: 18, iv: 6, uRad: 3.0, vRad: 3.2, disp: new THREE.Vector3(-0.025, 0.088, 0.056) },
      { iu: 22, iv: 6, uRad: 3.0, vRad: 3.2, disp: new THREE.Vector3(0.022, 0.095, 0.054) },
      { iu: 14, iv: 6, uRad: 3.2, vRad: 3.2, disp: new THREE.Vector3(-0.064, 0.072, 0.022) },
      { iu: 26, iv: 6, uRad: 3.2, vRad: 3.2, disp: new THREE.Vector3(0.064, 0.076, 0.022) },
      { iu: 16, iv: 10, uRad: 3.4, vRad: 3.2, disp: new THREE.Vector3(-0.042, 0.110, 0.024) },
      { iu: 21, iv: 10, uRad: 3.4, vRad: 3.2, disp: new THREE.Vector3(0.012, 0.118, 0.026) },
      { iu: 25, iv: 10, uRad: 3.4, vRad: 3.2, disp: new THREE.Vector3(0.048, 0.102, 0.016) },
      { iu: 12, iv: 8, uRad: 3.2, vRad: 3.0, disp: new THREE.Vector3(-0.058, 0.064, -0.018) },
      { iu: 28, iv: 8, uRad: 3.2, vRad: 3.0, disp: new THREE.Vector3(0.058, 0.064, -0.018) },
      { iu: 8, iv: 9, uRad: 3.2, vRad: 3.0, disp: new THREE.Vector3(-0.042, 0.074, -0.046) },
      { iu: 32, iv: 9, uRad: 3.2, vRad: 3.0, disp: new THREE.Vector3(0.042, 0.074, -0.046) },
      { iu: 37, iv: 10, uRad: 3.4, vRad: 3.0, disp: new THREE.Vector3(0.012, 0.086, -0.052) },
      { iu: 3, iv: 10, uRad: 3.4, vRad: 3.0, disp: new THREE.Vector3(-0.012, 0.086, -0.052) },
    ];
  }

  if (style === 'spiky-star') {
    const spikes: GridSpikeSpec[] = [];
    for (const iu of [2, 6, 10, 14, 22, 26, 30, 34]) {
      const phi = (iu / uSegs - 0.5) * Math.PI * 2;
      const sx = Math.sin(phi);
      const sz = Math.cos(phi);
      const scale = Math.abs(phi) < 0.9 ? 0.074 : 0.098;
      spikes.push({
        iu,
        iv: 4,
        uRad: 2.6,
        vRad: 2.8,
        disp: new THREE.Vector3(sx * scale, 0.056, sz * scale * 0.9),
      });
    }
    for (const iu of [3, 9, 15, 21, 27, 33]) {
      const phi = (iu / uSegs - 0.5) * Math.PI * 2;
      const sx = Math.sin(phi);
      const sz = Math.cos(phi);
      spikes.push({
        iu,
        iv: 8,
        uRad: 3.2,
        vRad: 2.8,
        disp: new THREE.Vector3(sx * 0.070, 0.124, sz * 0.064),
      });
    }
    return spikes;
  }

  if (style === 'emo-spiky') {
    return [
      { iu: 28, iv: 6, uRad: 3.4, vRad: 3.4, disp: new THREE.Vector3(0.078, 0.025, 0.005) },
      { iu: 30, iv: 9, uRad: 3.6, vRad: 3.2, disp: new THREE.Vector3(0.064, 0.078, -0.020) },
      { iu: 13, iv: 7, uRad: 3.2, vRad: 3.2, disp: new THREE.Vector3(-0.054, 0.042, -0.012) },
      { iu: 18, iv: 11, uRad: 3.6, vRad: 2.8, disp: new THREE.Vector3(-0.020, 0.082, 0.0) },
      { iu: 4, iv: 9, uRad: 3.6, vRad: 3.2, disp: new THREE.Vector3(-0.042, 0.074, -0.058) },
      { iu: 36, iv: 9, uRad: 3.6, vRad: 3.2, disp: new THREE.Vector3(0.044, 0.072, -0.058) },
    ];
  }

  if (style === 'sasuke') {
    // Sleek front crown; crisp distinct staggered anime spikes around upper-crown, sides & rear fan
    // (uSegs=48, vSegs=16; iu=24 is front +Z, iu=0 is back -Z, iu=12 left -X, iu=36 right +X)
    return [
      // Top-crown spiky halo (sits behind smooth forehead dome, visible from front & 3/4)
      { iu: 24, iv: 13, uRad: 2.5, vRad: 2.2, disp: new THREE.Vector3(-0.008, 0.105, -0.045) },
      { iu: 18, iv: 12, uRad: 2.6, vRad: 2.4, disp: new THREE.Vector3(-0.098, 0.122, -0.042) },
      { iu: 30, iv: 12, uRad: 2.6, vRad: 2.4, disp: new THREE.Vector3(0.098, 0.122, -0.042) },
      // Wide radial side-halo spikes peeking cleanly behind the 2 cheek side-locks (front view star!)
      { iu: 13, iv: 9, uRad: 2.5, vRad: 2.3, disp: new THREE.Vector3(-0.152, 0.088, -0.068) },
      { iu: 35, iv: 9, uRad: 2.5, vRad: 2.3, disp: new THREE.Vector3(0.152, 0.088, -0.068) },
      { iu: 11, iv: 5, uRad: 2.5, vRad: 2.2, disp: new THREE.Vector3(-0.168, 0.012, -0.088) },
      { iu: 37, iv: 5, uRad: 2.5, vRad: 2.2, disp: new THREE.Vector3(0.168, 0.012, -0.088) },
      { iu: 10, iv: 2, uRad: 2.4, vRad: 2.1, disp: new THREE.Vector3(-0.132, -0.044, -0.096) },
      { iu: 38, iv: 2, uRad: 2.4, vRad: 2.1, disp: new THREE.Vector3(0.132, -0.044, -0.096) },
      // Distinct staggered rear duckbutt sawtooth tiers (crisp separate tips in side & back views)
      { iu: 6, iv: 11, uRad: 2.6, vRad: 2.3, disp: new THREE.Vector3(-0.098, 0.128, -0.146) },
      { iu: 42, iv: 11, uRad: 2.6, vRad: 2.3, disp: new THREE.Vector3(0.098, 0.128, -0.146) },
      { iu: 0, iv: 13, uRad: 2.6, vRad: 2.2, disp: new THREE.Vector3(0.0, 0.148, -0.184) },
      { iu: 4, iv: 6, uRad: 2.6, vRad: 2.2, disp: new THREE.Vector3(-0.092, 0.032, -0.178) },
      { iu: 44, iv: 6, uRad: 2.6, vRad: 2.2, disp: new THREE.Vector3(0.092, 0.032, -0.178) },
      { iu: 0, iv: 8, uRad: 2.6, vRad: 2.1, disp: new THREE.Vector3(0.0, 0.036, -0.212) },
      { iu: 5, iv: 2, uRad: 2.5, vRad: 2.1, disp: new THREE.Vector3(-0.078, -0.038, -0.146) },
      { iu: 43, iv: 2, uRad: 2.5, vRad: 2.1, disp: new THREE.Vector3(0.078, -0.038, -0.146) },
      { iu: 0, iv: 3, uRad: 2.6, vRad: 2.0, disp: new THREE.Vector3(0.0, -0.044, -0.172) },
    ];
  }

  if (style === 'spiky-cool') {
    // Wide bold jagged swept-back crest + sharp upturned temple wing-tips (same proven grid as union-spiky)
    return [
      // Sharp upturned temple wing-tips peeking outside sides of head
      { iu: 12, iv: 5, uRad: 2.2, vRad: 2.2, disp: new THREE.Vector3(-0.106, 0.092, 0.016) },
      { iu: 28, iv: 5, uRad: 2.2, vRad: 2.2, disp: new THREE.Vector3(0.106, 0.096, 0.016) },
      // Wide jagged 4-peak front-to-crown crest (asymmetric, tallest just left of center)
      { iu: 15, iv: 8, uRad: 2.4, vRad: 2.5, disp: new THREE.Vector3(-0.074, 0.098, -0.008) },
      { iu: 19, iv: 9, uRad: 2.5, vRad: 2.6, disp: new THREE.Vector3(-0.018, 0.132, -0.014) },
      { iu: 23, iv: 8, uRad: 2.4, vRad: 2.5, disp: new THREE.Vector3(0.044, 0.112, -0.012) },
      { iu: 26, iv: 8, uRad: 2.3, vRad: 2.4, disp: new THREE.Vector3(0.078, 0.092, -0.010) },
      // Secondary swept-back ridge behind main crest
      { iu: 14, iv: 11, uRad: 2.6, vRad: 2.6, disp: new THREE.Vector3(-0.062, 0.104, -0.042) },
      { iu: 20, iv: 12, uRad: 2.8, vRad: 2.6, disp: new THREE.Vector3(-0.006, 0.122, -0.050) },
      { iu: 26, iv: 11, uRad: 2.6, vRad: 2.6, disp: new THREE.Vector3(0.058, 0.102, -0.044) },
      // Neat swept rear crown spikes
      { iu: 9, iv: 9, uRad: 2.8, vRad: 2.6, disp: new THREE.Vector3(-0.046, 0.070, -0.058) },
      { iu: 31, iv: 9, uRad: 2.8, vRad: 2.6, disp: new THREE.Vector3(0.046, 0.070, -0.058) },
      { iu: 3, iv: 10, uRad: 3.0, vRad: 2.6, disp: new THREE.Vector3(-0.016, 0.072, -0.064) },
      { iu: 37, iv: 10, uRad: 3.0, vRad: 2.6, disp: new THREE.Vector3(0.016, 0.072, -0.064) },
    ];
  }

  if (style === 'shaggy-anime') {
    // 4 clean slim angled Mii crown tufts peeking out of a smooth round dome + 2 subtle mid-side flicks (uSegs=48, vSegs=18)
    return [
      { iu: 20, iv: 14, uRad: 1.9, vRad: 2.0, disp: new THREE.Vector3(-0.048, 0.078, -0.022) },
      { iu: 28, iv: 14, uRad: 1.9, vRad: 2.0, disp: new THREE.Vector3(0.048, 0.078, -0.022) },
      { iu: 15, iv: 11, uRad: 1.9, vRad: 2.0, disp: new THREE.Vector3(-0.078, 0.068, -0.026) },
      { iu: 33, iv: 11, uRad: 1.9, vRad: 2.0, disp: new THREE.Vector3(0.078, 0.068, -0.026) },
      // Mid-cheek feathered outer layer flicks (iconic Mii shaggy double-tier side silhouette)
      { iu: 12, iv: 5, uRad: 1.9, vRad: 2.1, disp: new THREE.Vector3(-0.052, -0.014, 0.008) },
      { iu: 36, iv: 5, uRad: 1.9, vRad: 2.1, disp: new THREE.Vector3(0.052, -0.014, 0.008) },
      // Subtle rear-crown balance tufts
      { iu: 6, iv: 12, uRad: 2.2, vRad: 2.1, disp: new THREE.Vector3(-0.036, 0.046, -0.044) },
      { iu: 42, iv: 12, uRad: 2.2, vRad: 2.1, disp: new THREE.Vector3(0.036, 0.046, -0.044) },
    ];
  }

  if (style === 'anime-messy') {
    // Bold chunky sweeping RPG protagonist spikes (wider uRad near crown so zero needle tips)
    return [
      { iu: 17, iv: 10, uRad: 4.4, vRad: 3.4, disp: new THREE.Vector3(-0.142, 0.126, 0.042) },
      { iu: 28, iv: 11, uRad: 4.2, vRad: 3.4, disp: new THREE.Vector3(0.084, 0.128, -0.012) },
      { iu: 34, iv: 9, uRad: 3.6, vRad: 3.0, disp: new THREE.Vector3(0.162, 0.082, -0.028) },
      { iu: 37, iv: 5, uRad: 3.5, vRad: 2.9, disp: new THREE.Vector3(0.174, 0.004, -0.052) },
      { iu: 38, iv: 2, uRad: 3.2, vRad: 2.6, disp: new THREE.Vector3(0.136, -0.048, -0.064) },
      { iu: 13, iv: 7, uRad: 3.5, vRad: 3.0, disp: new THREE.Vector3(-0.142, 0.048, -0.022) },
      { iu: 11, iv: 4, uRad: 3.3, vRad: 2.6, disp: new THREE.Vector3(-0.124, -0.018, -0.048) },
      { iu: 5, iv: 9, uRad: 3.8, vRad: 3.0, disp: new THREE.Vector3(-0.084, 0.088, -0.140) },
      { iu: 43, iv: 9, uRad: 3.8, vRad: 3.0, disp: new THREE.Vector3(0.098, 0.090, -0.144) },
      { iu: 0, iv: 6, uRad: 3.8, vRad: 3.0, disp: new THREE.Vector3(0.010, 0.020, -0.160) },
      { iu: 3, iv: 2, uRad: 3.2, vRad: 2.4, disp: new THREE.Vector3(-0.058, -0.044, -0.118) },
      { iu: 45, iv: 2, uRad: 3.2, vRad: 2.4, disp: new THREE.Vector3(0.064, -0.042, -0.124) },
    ];
  }

  return [];
}

/**
 * Builds ONE single continuous, smooth, well-proportioned MySims hair helmet cap.
 * Long curtains, curls, and side locks are built separately as rounded volumetric meshes
 * so there are zero flat jagged flaps sticking out near shoulders or face!
 */
function createUnifiedMySimHairHelmet(
  style: MySimHairStyle,
  headRadius: number
): THREE.BufferGeometry {
  const { uSegs, vSegs } = getGridResolution(style);
  const spikes = getStyleSpikes(style, uSegs);

  const getBottomPolarAngle = (phi: number): number => {
    const absPhi = Math.abs(phi);

    if (style === 'pigtails') {
      // Soft rounded bangs right above brows + neat sideburns & nape
      const isFront = 1 - smoothstep(0.76, 1.16, absPhi);
      const gentlePart = -softBell(phi, 0.0, 0.22) * 0.06;
      const frontAngle = 1.09 + gentlePart;
      const sideburns = (softBell(phi, -1.24, 0.24) + softBell(phi, 1.24, 0.24)) * 0.34;
      const backNape = smoothstep(1.55, 2.35, absPhi) * 0.34;
      return THREE.MathUtils.lerp(1.64 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'blunt-bob') {
      // Clean curved classic bob bangs + smooth ear-to-jaw contour
      const isFront = 1 - smoothstep(0.72, 1.12, absPhi);
      const softCurve = -softBell(phi, 0.0, 0.72) * 0.04;
      const frontAngle = 1.12 + softCurve;
      const sideBackAngle = 2.16;
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'bob') {
      // Soft center-parted bangs framing cheeks smoothly + medium rounded bob contour
      const isFront = 1 - smoothstep(0.66, 1.10, absPhi);
      const partDip = -softBell(phi, 0.0, 0.28) * 0.14;
      const browCurve = softBell(phi, -0.45, 0.35) * 0.08 + softBell(phi, 0.45, 0.35) * 0.08;
      const frontAngle = 1.04 + partDip + browCurve;
      const sideBackAngle = 2.18;
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'long-part') {
      // Graceful arched side-swept hairline (no harsh triangular shards!)
      const isFront = 1 - smoothstep(0.70, 1.18, absPhi);
      const partArch = -softBell(phi, 0.38, 0.34) * 0.14;
      const leftCurve = softBell(phi, -0.32, 0.48) * 0.14;
      const frontAngle = 1.02 + partArch + leftCurve;
      const sideBackAngle = 1.98; // Cleanly tucks into the volumetric back hair drape!
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'hime-cut') {
      // Crisp straight blunt princess bangs + iconic wide cheek-hugging blunt hime sidelocks + seamless long back
      const isFront = 1 - smoothstep(0.64, 0.76, absPhi);
      const microSplit =
        -triSpike(phi, -0.22, 0.045) * 0.025 - triSpike(phi, 0.22, 0.045) * 0.025;
      const frontAngle = 1.22 + microSplit - softBell(phi, 0.0, 0.68) * 0.012;
      const sideLockAngle = 2.22;
      const backAngle = 2.16;
      const backMask = smoothstep(1.16, 1.32, absPhi);
      const sideBackAngle = THREE.MathUtils.lerp(sideLockAngle, backAngle, backMask);
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'space-buns') {
      // Cute parted front fringe + neat sideburns & high-updo nape
      const isFront = 1 - smoothstep(0.76, 1.16, absPhi);
      const centerPart = -softBell(phi, 0.0, 0.24) * 0.10;
      const frontAngle = 1.08 + centerPart;
      const sideburns = (softBell(phi, -1.24, 0.24) + softBell(phi, 1.24, 0.24)) * 0.32;
      const backNape = smoothstep(1.55, 2.35, absPhi) * 0.32;
      return THREE.MathUtils.lerp(1.64 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'curly-wolf') {
      // Soft parted curtain bangs + medium fluffy layered wolf-cut contour
      const isFront = 1 - smoothstep(0.68, 1.14, absPhi);
      const curtainDip = -softBell(phi, 0.0, 0.26) * 0.13;
      const sideSweep = (softBell(phi, -0.45, 0.34) + softBell(phi, 0.45, 0.34)) * 0.10;
      const frontAngle = 1.03 + curtainDip + sideSweep;
      const sideBackAngle = 2.18;
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'emo-spiky') {
      const isFront = 1 - smoothstep(0.80, 1.24, absPhi);
      const diagSweep = softBell(phi, 0.20, 0.50) * 0.24;
      const frontAngle = 1.00 + diagSweep;
      const backJags = Math.cos(phi * 4.0) * 0.04;
      const sideBackAngle = 2.08 + backJags;
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'side-part') {
      // Handsome clean boy side-part with natural tapered sideburns & nape
      const isFront = 1 - smoothstep(0.82, 1.24, absPhi);
      const partLift = -softBell(phi, 0.38, 0.24) * 0.10;
      const frontSweep = softBell(phi, -0.14, 0.44) * 0.13;
      const frontAngle = 0.98 + partLift + frontSweep;
      const sideburns = (softBell(phi, -1.24, 0.24) + softBell(phi, 1.24, 0.24)) * 0.34;
      const backNape = smoothstep(1.55, 2.35, absPhi) * 0.40;
      return THREE.MathUtils.lerp(1.62 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'spiky') {
      const isFront = 1 - smoothstep(0.86, 1.24, absPhi);
      const widowsPeak = triSpike(phi, 0.0, 0.24) * 0.15;
      const templeNotch = (triSpike(phi, -0.78, 0.20) + triSpike(phi, 0.78, 0.20)) * 0.09;
      const frontAngle = 0.88 + widowsPeak + templeNotch;
      const sideburns = (softBell(phi, -1.24, 0.22) + softBell(phi, 1.24, 0.22)) * 0.34;
      const backNape = smoothstep(1.62, 2.35, absPhi) * 0.40;
      return THREE.MathUtils.lerp(1.58 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'union-spiky') {
      // Swept-up forehead hairline + crisp tapered sideburns & shaved brown undercut nape
      const isFront = 1 - smoothstep(0.88, 1.26, absPhi);
      const centerPeak = softBell(phi, 0.0, 0.36) * 0.05;
      const templeDip = (softBell(phi, -0.76, 0.24) + softBell(phi, 0.76, 0.24)) * 0.10;
      const frontAngle = 0.86 + centerPeak + templeDip;
      const sideburns = (softBell(phi, -1.28, 0.24) + softBell(phi, 1.28, 0.24)) * 0.36;
      const backNape = smoothstep(1.48, 2.30, absPhi) * 0.44;
      return THREE.MathUtils.lerp(1.66 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'spiky-star') {
      const isFront = 1 - smoothstep(0.86, 1.24, absPhi);
      const zig =
        triSpike(phi, 0.0, 0.22) * 0.13 +
        (triSpike(phi, -0.45, 0.20) + triSpike(phi, 0.45, 0.20)) * 0.09;
      const frontAngle = 0.90 + zig;
      const sideburns = (softBell(phi, -1.24, 0.22) + softBell(phi, 1.24, 0.22)) * 0.34;
      const backNape = smoothstep(1.62, 2.35, absPhi) * 0.42;
      return THREE.MathUtils.lerp(1.60 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'afro') {
      const isFront = 1 - smoothstep(0.88, 1.35, absPhi);
      return THREE.MathUtils.lerp(2.02, 0.92, isFront);
    }

    const step = (Math.PI * 2) / uSegs;

    if (style === 'sasuke') {
      // Iconic Yuki/Sasuke asymmetrical long center-left bang + 2 crisp flanking bangs + cheek-hugging side-locks
      const isFront = 1 - smoothstep(0.62, 0.80, absPhi);
      const bangs = Math.max(
        triSpike(phi, -4 * step, 1.45 * step) * 0.26,
        triSpike(phi, -1 * step, 2.05 * step) * 0.46,
        triSpike(phi, 2.4 * step, 1.60 * step) * 0.29
      );
      const frontAngle = 0.96 + bangs;
      // Seamless slightly wider pointed side-locks centered at ±6.8*step hugging cheeks to chin level
      const sideLock =
        triSpike(phi, -6.8 * step, 2.6 * step) + triSpike(phi, 6.8 * step, 2.6 * step);
      const backHem = 1.96 + smoothstep(1.6, 2.4, absPhi) * 0.14;
      const sideBackAngle = Math.max(backHem, 1.18 + sideLock * 1.10);
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'spiky-cool') {
      // Sharp V-shaped widow's peak + crisp zigzag hairline + tight tapered sides & nape
      const isFront = 1 - smoothstep(0.86, 1.22, absPhi);
      const widowsPeak = triSpike(phi, 0.0, 2.0 * step) * 0.28;
      const sideNotch =
        (triSpike(phi, -3.5 * step, 1.4 * step) + triSpike(phi, 3.5 * step, 1.4 * step)) * 0.14;
      const frontAngle = 0.88 + Math.max(widowsPeak, sideNotch);
      const sideburns = (softBell(phi, -1.24, 0.22) + softBell(phi, 1.24, 0.22)) * 0.34;
      const backNape = smoothstep(1.58, 2.35, absPhi) * 0.40;
      return THREE.MathUtils.lerp(1.56 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'zigzag-crop') {
      // 5 bold chunky even triangular sawtooth bangs aligned strictly to uSegs=64 vertices
      const isFront = 1 - smoothstep(9.0 * step, 11.4 * step, absPhi);
      const teeth = Math.max(
        triSpike(phi, -8 * step, 2 * step),
        triSpike(phi, -4 * step, 2 * step),
        triSpike(phi, 0, 2 * step),
        triSpike(phi, 4 * step, 2 * step),
        triSpike(phi, 8 * step, 2 * step)
      );
      const frontAngle = 0.98 + teeth * 0.28;
      const sideburns = (softBell(phi, -1.22, 0.20) + softBell(phi, 1.22, 0.20)) * 0.30;
      const backNape = smoothstep(1.58, 2.35, absPhi) * 0.40;
      return THREE.MathUtils.lerp(1.64 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'flower-puffs') {
      // Cute Poppy-style crisp tiny spiky-notched hairline + snug neat nape
      const isFront = 1 - smoothstep(0.84, 1.18, absPhi);
      const notches = Math.max(
        triSpike(phi, -4 * step, 1.2 * step) * 0.16,
        triSpike(phi, -1.5 * step, 1.3 * step) * 0.19,
        triSpike(phi, 1.5 * step, 1.3 * step) * 0.19,
        triSpike(phi, 4 * step, 1.2 * step) * 0.16
      );
      const frontAngle = 0.93 + notches;
      const sideburns = (softBell(phi, -1.24, 0.22) + softBell(phi, 1.24, 0.22)) * 0.28;
      const backNape = smoothstep(1.56, 2.32, absPhi) * 0.36;
      return THREE.MathUtils.lerp(1.62 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'fluffy-wave') {
      // MySims Candy-style chunky swept curved bangs dipping softly between brows + lush layered bell bob
      const isFront = 1 - smoothstep(0.68, 0.98, absPhi);
      const mainSwoop = softBell(phi, -0.04, 0.56) * 0.30;
      const browArchL = -softBell(phi, -0.52, 0.24) * 0.06;
      const browArchR = -softBell(phi, 0.46, 0.24) * 0.05;
      const frontAngle = 1.04 + mainSwoop + browArchL + browArchR;
      const sideBackAngle = 2.34;
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'shaggy-anime') {
      // Crisp Mii M-bangs: long sleek center spike between brows + high arches + dramatic jagged jaw/nape hem
      const isFront = 1 - smoothstep(4.8 * step, 6.4 * step, absPhi);
      const centerSpike = triSpike(phi, 0, 2.0 * step) * 0.46;
      const frontAngle = 0.94 + centerSpike;
      const hemJags = Math.max(
        triSpike(phi, -7 * step, 1.5 * step),
        triSpike(phi, 7 * step, 1.5 * step),
        triSpike(phi, -10.5 * step, 1.5 * step),
        triSpike(phi, 10.5 * step, 1.5 * step),
        triSpike(phi, -14.5 * step, 1.5 * step),
        triSpike(phi, 14.5 * step, 1.5 * step),
        triSpike(phi, -19 * step, 1.5 * step),
        triSpike(phi, 19 * step, 1.5 * step),
        triSpike(phi, Math.PI, 1.6 * step)
      );
      const sideBackAngle = 1.98 + hemJags * 0.34;
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'curly-afro') {
      // Compact neat Mii curly crop with plump rounded dome, cute scalloped hairline & tapered sideburns
      const isFront = 1 - smoothstep(0.84, 1.24, absPhi);
      const wave = Math.sin(phi * 12) * 0.024 + Math.cos(phi * 8) * 0.012;
      const frontAngle = 0.89 + wave;
      const sideburns = (softBell(phi, -1.24, 0.24) + softBell(phi, 1.24, 0.24)) * 0.28;
      const backNape = smoothstep(1.62, 2.38, absPhi) * 0.34;
      return THREE.MathUtils.lerp(1.56 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'braid-back') {
      // Screenshot 4: thick straight blunt bangs with 2 crisp tiny triangular notches + pointed sideburns + neat nape
      const isFront = 1 - smoothstep(0.74, 0.90, absPhi);
      const notches =
        triSpike(phi, -0.30, 0.078) * 0.14 + triSpike(phi, 0.26, 0.078) * 0.16;
      const frontAngle = 1.20 - notches;
      const sideburns =
        (triSpike(phi, -1.10, 0.18) + triSpike(phi, 1.10, 0.18)) * 0.44;
      const earArch = -(softBell(phi, -1.46, 0.22) + softBell(phi, 1.46, 0.22)) * 0.10;
      const backNape = smoothstep(1.68, 2.38, absPhi) * 0.36;
      return THREE.MathUtils.lerp(1.66 + sideburns + earArch + backNape, frontAngle, isFront);
    }

    if (style === 'bowl-cut') {
      // Plump rounded mushroom/bowl cut with crisp straight flat bangs
      const isFront = 1 - smoothstep(0.78, 0.98, absPhi);
      const micro = -triSpike(phi, -0.18, 0.05) * 0.03 - triSpike(phi, 0.24, 0.05) * 0.03;
      const frontAngle = 1.12 + micro;
      const sideburns = (triSpike(phi, -1.18, 0.18) + triSpike(phi, 1.18, 0.18)) * 0.28;
      const backNape = smoothstep(1.55, 2.25, absPhi) * 0.26;
      return THREE.MathUtils.lerp(1.62 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'comma-part') {
      // Sleek modern 7/3 asymmetric rounded side-part short hair (single smooth off-center arch)
      const isFront = 1 - smoothstep(0.66, 1.12, absPhi);
      const partArch = -softBell(phi, -0.22, 0.34) * 0.19;
      const rightSweep = softBell(phi, 0.38, 0.56) * 0.18;
      const frontAngle = 1.04 + partArch + rightSweep;
      const sideburns =
        (triSpike(phi, -1.10, 0.24) * 0.42 + triSpike(phi, 1.18, 0.22) * 0.28);
      const backNape = smoothstep(1.55, 2.35, absPhi) * 0.38;
      return THREE.MathUtils.lerp(1.62 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'sleek-long') {
      // Sleek center-parted shoulder-length straight hair with sharp tapered cheek curtains & smooth full back
      const isFront = 1 - smoothstep(0.46, 0.78, absPhi);
      const centerV = -softBell(phi, 0.0, 0.38) * 0.22;
      const frontAngle = 1.10 + centerV;
      const cheekCurtain =
        (triSpike(phi, -0.78, 0.22) + triSpike(phi, 0.78, 0.22)) * 0.28;
      const sideBackAngle = 2.12 + cheekCurtain;
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'textured-crop') {
      // Crisp modern boy textured crop with 4-5 uneven feathered diagonal bangs (uSegs=64)
      const isFront = 1 - smoothstep(8.2 * step, 10.6 * step, absPhi);
      const jags = Math.max(
        triSpike(phi, -6.5 * step, 1.8 * step) * 0.20,
        triSpike(phi, -3.0 * step, 1.9 * step) * 0.28,
        triSpike(phi, 0.5 * step, 1.7 * step) * 0.19,
        triSpike(phi, 3.8 * step, 1.9 * step) * 0.26,
        triSpike(phi, 7.0 * step, 1.7 * step) * 0.18
      );
      const frontAngle = 0.99 + jags;
      const sideburns = (triSpike(phi, -1.18, 0.20) + triSpike(phi, 1.18, 0.20)) * 0.34;
      const backNape = smoothstep(1.55, 2.30, absPhi) * 0.36;
      return THREE.MathUtils.lerp(1.62 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'high-pony-bangs') {
      // Crisp straight blunt bangs (2 tiny splits) + sleek high-updo nape for high ponytail
      const isFront = 1 - smoothstep(0.74, 0.90, absPhi);
      const splits =
        triSpike(phi, -0.24, 0.068) * 0.11 + triSpike(phi, 0.22, 0.068) * 0.12;
      const frontAngle = 1.18 - splits;
      const sideburns = (triSpike(phi, -1.16, 0.18) + triSpike(phi, 1.16, 0.18)) * 0.32;
      const backNape = smoothstep(1.60, 2.38, absPhi) * 0.30;
      return THREE.MathUtils.lerp(1.60 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'curtain-part') {
      // Classic fluffy K-pop center-parted 5/5 curtain bangs
      const isFront = 1 - smoothstep(0.68, 1.12, absPhi);
      const centerPart = -softBell(phi, 0.0, 0.30) * 0.22;
      const wings = (softBell(phi, -0.52, 0.38) + softBell(phi, 0.52, 0.38)) * 0.19;
      const frontAngle = 1.02 + centerPart + wings;
      const sideburns = (triSpike(phi, -1.16, 0.22) + triSpike(phi, 1.16, 0.22)) * 0.34;
      const backNape = smoothstep(1.55, 2.35, absPhi) * 0.36;
      return THREE.MathUtils.lerp(1.62 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'winter-reindeer-boy') {
      // Soft rounded layered wolf-cut cap with smooth forehead opening under sculpted swoopy bangs
      const isFront = 1 - smoothstep(0.68, 1.15, absPhi);
      const centerPart = -softBell(phi, 0.0, 0.24) * 0.14;
      const wings = (softBell(phi, -0.50, 0.38) + softBell(phi, 0.50, 0.38)) * 0.14;
      const frontAngle = 1.06 + centerPart + wings;
      const sideburns = (softBell(phi, -1.24, 0.28) + softBell(phi, 1.24, 0.28)) * 0.34;
      const backNape = smoothstep(1.50, 2.30, absPhi) * 0.44;
      return THREE.MathUtils.lerp(1.66 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'handsome-boy') {
      // Smooth continuous layered anime wolf-curtain base with clean ear-skimming sides & full nape
      const isFront = 1 - smoothstep(0.62, 1.12, absPhi);
      const offCenterPart = -softBell(phi, 0.14, 0.26) * 0.22;
      const frontWings = (softBell(phi, -0.46, 0.34) + softBell(phi, 0.56, 0.30)) * 0.14;
      const frontAngle = 1.02 + offCenterPart + frontWings;
      const sideburns = (softBell(phi, -1.18, 0.30) + softBell(phi, 1.18, 0.30)) * 0.34;
      const backNape = smoothstep(1.44, 2.20, absPhi) * 0.50;
      return THREE.MathUtils.lerp(1.70 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'winter-reindeer-girl') {
      // Smooth rounded cream-blonde dome with snug back nape and generous side coverage
      const isFront = 1 - smoothstep(0.65, 1.10, absPhi);
      const centerPart = -softBell(phi, 0.0, 0.24) * 0.12;
      const arch = (softBell(phi, -0.48, 0.38) + softBell(phi, 0.48, 0.38)) * 0.14;
      const frontAngle = 1.04 + centerPart + arch;
      const sideWrap = (softBell(phi, -1.32, 0.34) + softBell(phi, 1.32, 0.34)) * 0.30;
      const backNape = smoothstep(1.48, 2.32, absPhi) * 0.40;
      return THREE.MathUtils.lerp(1.66 + sideWrap + backNape, frontAngle, isFront);
    }

    if (style === 'red-nose-reindeer') {
      // Natural center-parted shoulder-bob framing the forehead in a soft inverted V
      const isFront = 1 - smoothstep(0.62, 1.04, absPhi);
      const centerPart = -softBell(phi, 0.0, 0.28) * 0.20;
      const sideWings = (softBell(phi, -0.48, 0.36) + softBell(phi, 0.48, 0.36)) * 0.18;
      const frontAngle = 1.02 + centerPart + sideWings;
      const sideWrap = (softBell(phi, -1.26, 0.36) + softBell(phi, 1.26, 0.36)) * 0.38;
      const backNape = smoothstep(1.45, 2.30, absPhi) * 0.48;
      return THREE.MathUtils.lerp(1.68 + sideWrap + backNape, frontAngle, isFront);
    }

    if (style === 'samurai-topknot') {
      // Slicked-back soft M hairline + slim face-framing temple wisps + tight high nape
      const isFront = 1 - smoothstep(0.84, 1.06, absPhi);
      const peak = triSpike(phi, 0.0, 0.28) * 0.14;
      const templeRecess = -(softBell(phi, -0.50, 0.24) + softBell(phi, 0.50, 0.24)) * 0.08;
      const frontAngle = 0.88 + peak + templeRecess;
      const wisps = (triSpike(phi, -1.14, 0.14) + triSpike(phi, 1.14, 0.14)) * 0.56;
      const backNape = smoothstep(1.60, 2.35, absPhi) * 0.30;
      return THREE.MathUtils.lerp(1.56 + wisps + backNape, frontAngle, isFront);
    }

    if (style === 'fluffy-low-bob') {
      // Cozy center-parted bob with plump curled-under pillowy lower volume
      const isFront = 1 - smoothstep(0.54, 0.90, absPhi);
      const centerV = -softBell(phi, 0.0, 0.36) * 0.20;
      const arch = (softBell(phi, -0.44, 0.34) + softBell(phi, 0.44, 0.34)) * 0.12;
      const frontAngle = 1.06 + centerV + arch;
      const earNotch = -(softBell(phi, -1.26, 0.16) + softBell(phi, 1.26, 0.16)) * 0.18;
      const sideBackAngle = 2.26 + earNotch;
      return THREE.MathUtils.lerp(sideBackAngle, frontAngle, isFront);
    }

    if (style === 'swept-pomp') {
      // Crisp short hair with thick sculpted diagonal side-swept forelock
      const isFront = 1 - smoothstep(0.78, 1.18, absPhi);
      const partDip = -softBell(phi, 0.48, 0.26) * 0.12;
      const sweep = softBell(phi, -0.18, 0.54) * 0.22;
      const frontAngle = 0.98 + partDip + sweep;
      const sideburns = (triSpike(phi, -1.18, 0.20) + triSpike(phi, 1.18, 0.20)) * 0.32;
      const backNape = smoothstep(1.55, 2.35, absPhi) * 0.38;
      return THREE.MathUtils.lerp(1.62 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'side-ponytail') {
      // Center-parted sleek face-framing curtains + smooth gathered low-left back nape for side ponytail
      const isFront = 1 - smoothstep(0.46, 0.78, absPhi);
      const centerV = -softBell(phi, 0.0, 0.36) * 0.22;
      const frontAngle = 1.08 + centerV;
      const curtains =
        (triSpike(phi, -0.86, 0.24) + triSpike(phi, 0.86, 0.24)) * 0.60;
      const backNape = smoothstep(1.52, 2.30, absPhi) * 0.46;
      const gather = softBell(phi, -2.18, 0.62) * 0.24;
      return THREE.MathUtils.lerp(1.58 + curtains + backNape + gather, frontAngle, isFront);
    }

    if (style === 'slick-back') {
      // Suave classic slicked-back short hair with clean gentle forehead wave
      const isFront = 1 - smoothstep(0.84, 1.22, absPhi);
      const partCurve = -softBell(phi, 0.40, 0.22) * 0.07 + softBell(phi, -0.15, 0.38) * 0.06;
      const frontAngle = 0.90 + partCurve;
      const sideburns = (triSpike(phi, -1.20, 0.20) + triSpike(phi, 1.20, 0.20)) * 0.32;
      const backNape = smoothstep(1.56, 2.35, absPhi) * 0.38;
      return THREE.MathUtils.lerp(1.60 + sideburns + backNape, frontAngle, isFront);
    }

    if (style === 'anime-messy') {
      // Wide chunky asymmetric front bang + jagged flanking bangs (uSegs=48)
      const isFront = 1 - smoothstep(0.70, 0.96, absPhi);
      const bangs = Math.max(
        triSpike(phi, -4.4 * step, 1.7 * step) * 0.30,
        triSpike(phi, -1.2 * step, 2.3 * step) * 0.42,
        triSpike(phi, 2.6 * step, 1.9 * step) * 0.34,
        triSpike(phi, 5.4 * step, 1.5 * step) * 0.22
      );
      const frontAngle = 0.98 + bangs;
      const sideburns = (triSpike(phi, -1.16, 0.22) + triSpike(phi, 1.16, 0.22)) * 0.34;
      const backJags = Math.cos(phi * 5.0) * 0.04;
      const backNape = smoothstep(1.55, 2.35, absPhi) * 0.36;
      return THREE.MathUtils.lerp(1.66 + sideburns + backNape + backJags, frontAngle, isFront);
    }

    if (style === 'widows-short') {
      // Ultra-clean compact crew crop with crisp gentle M-shaped hairline
      const isFront = 1 - smoothstep(0.84, 1.20, absPhi);
      const peak = triSpike(phi, 0.0, 0.28) * 0.16;
      const recess = -(softBell(phi, -0.52, 0.24) + softBell(phi, 0.52, 0.24)) * 0.09;
      const frontAngle = 0.90 + peak + recess;
      const sideburns = (triSpike(phi, -1.20, 0.18) + triSpike(phi, 1.20, 0.18)) * 0.30;
      const backNape = smoothstep(1.56, 2.35, absPhi) * 0.38;
      return THREE.MathUtils.lerp(1.58 + sideburns + backNape, frontAngle, isFront);
    }

    // Ponytail
    const isFront = 1 - smoothstep(0.84, 1.24, absPhi);
    const swept = softBell(phi, -0.22, 0.40) * 0.11 + softBell(phi, 0.28, 0.32) * 0.10;
    const frontAngle = 1.02 + swept;
    const sideburns = (softBell(phi, -1.22, 0.22) + softBell(phi, 1.22, 0.22)) * 0.34;
    const backNape = smoothstep(1.58, 2.35, absPhi) * 0.40;
    return THREE.MathUtils.lerp(1.64 + sideburns + backNape, frontAngle, isFront);
  };

  const evaluateVertex = (
    iu: number,
    iv: number,
    isInnerRim: boolean
  ): { pos: THREE.Vector3; uvV: number; spikeWeight: number } => {
    const u = iu / uSegs;
    const phi = (u - 0.5) * Math.PI * 2;
    const absPhi = Math.abs(phi);

    const v = isInnerRim ? 0.02 : (iv - 1) / vSegs;
    const botTheta = getBottomPolarAngle(phi);
    const rawTheta = THREE.MathUtils.lerp(botTheta, 0.0, v);
    const poleFade = 1 - smoothstep(0.82, 1.0, v);

    let offset = 0.018;
    let yLift = 0.016 * Math.sin(v * Math.PI * 0.55);

    if (style === 'blunt-bob' || style === 'bob') {
      const sideBackMask = smoothstep(0.70, 1.22, absPhi);
      // Soft pillowy bob volume curving gently inward at the hem!
      const bellCurve = Math.sin(Math.pow(1 - v, 0.72) * Math.PI * 0.92);
      const tuckIn = v < 0.14 ? -0.008 * (1 - v / 0.14) : 0;
      offset = 0.018 + (bellCurve * 0.022 + tuckIn) * sideBackMask;
      yLift = 0.020 * Math.sin(v * Math.PI * 0.58);
    } else if (style === 'long-part') {
      const sideBackMask = smoothstep(0.68, 1.22, absPhi);
      offset = 0.020 + 0.014 * Math.sin((1 - v) * Math.PI) * sideBackMask;
      yLift = 0.024 * Math.sin(v * Math.PI * 0.6);
    } else if (style === 'hime-cut') {
      const frontMask = 1 - smoothstep(0.0, 0.78, absPhi);
      const frontPuff = frontMask * smoothstep(0.68, 0.14, v) * 0.014;
      const sideBackMask = smoothstep(0.70, 1.18, absPhi);
      offset = 0.022 + frontPuff + 0.016 * Math.sin(Math.pow(1 - v, 0.8) * Math.PI) * sideBackMask;
      yLift = 0.024 * Math.sin(v * Math.PI * 0.58);
    } else if (style === 'curly-wolf') {
      const sideBackMask = smoothstep(0.62, 1.20, absPhi);
      const bounce = Math.sin((1 - v) * Math.PI * 1.1) * 0.032 + Math.sin(phi * 5) * 0.008;
      offset = 0.024 + bounce * sideBackMask;
      yLift = 0.028 * Math.sin(v * Math.PI * 0.62);
    } else if (style === 'emo-spiky') {
      offset = 0.017;
      yLift = 0.020 * Math.sin(v * Math.PI * 0.55);
    } else if (style === 'afro') {
      const afroGlow = Math.sin(Math.pow(v, 0.65) * Math.PI * 0.85);
      offset = 0.026 + afroGlow * 0.145;
      yLift = 0.075 * v;
    } else if (style === 'spiky') {
      offset = 0.015;
      yLift = 0.018 * Math.sin(v * Math.PI * 0.55);
    } else if (style === 'union-spiky') {
      // Shaved tight sides & nape (low offset), fuller crest rising toward top front
      const crownHeight = smoothstep(0.35, 0.85, v);
      offset = 0.012 + crownHeight * 0.016;
      yLift = 0.022 * Math.sin(v * Math.PI * 0.58) + crownHeight * 0.014;
    } else if (style === 'spiky-star') {
      offset = 0.016;
      yLift =
        0.030 * Math.sin(v * Math.PI * 0.55) +
        (v > 0.92 ? 0.040 * ((v - 0.92) / 0.08) : 0);
    } else if (style === 'sasuke') {
      const backMask = smoothstep(1.05, 2.1, absPhi);
      offset = 0.018 + backMask * 0.024 * Math.sin(v * Math.PI * 0.8);
      yLift = 0.020 * Math.sin(v * Math.PI * 0.58) + backMask * 0.014 * v;
    } else if (style === 'spiky-cool') {
      const crownHeight = smoothstep(0.32, 0.86, v);
      offset = 0.012 + crownHeight * 0.016;
      yLift = 0.018 * Math.sin(v * Math.PI * 0.56) + crownHeight * 0.016;
    } else if (style === 'zigzag-crop') {
      offset = 0.020;
      yLift = 0.021 * Math.sin(v * Math.PI * 0.56);
    } else if (style === 'flower-puffs') {
      offset = 0.017;
      yLift = 0.017 * Math.sin(v * Math.PI * 0.56);
    } else if (style === 'fluffy-wave') {
      const sideBackMask = smoothstep(0.60, 1.08, absPhi);
      const frontMask = 1 - smoothstep(0.0, 0.78, absPhi);
      const bangFade = smoothstep(0.66, 0.18, v);
      // Smooth round plush crown + soft forward-cushioned Candy bangs (zero crown ridge!)
      const frontPuff = frontMask * bangFade * 0.018;
      offset = 0.022 + frontPuff + smoothstep(0.88, 0.42, v) * 0.014 * sideBackMask;
      yLift = 0.026 * Math.sin(v * Math.PI * 0.60);
    } else if (style === 'shaggy-anime') {
      const sideBackMask = smoothstep(0.58, 1.08, absPhi);
      offset = 0.024 + smoothstep(0.88, 0.38, v) * 0.018 * sideBackMask;
      yLift = 0.026 * Math.sin(v * Math.PI * 0.60);
    } else if (style === 'curly-afro') {
      const crown = Math.sin(Math.pow(v, 0.56) * Math.PI * 0.86);
      const taperSides = smoothstep(0.08, 0.38, v);
      offset = 0.017 + (0.024 + crown * 0.044) * taperSides;
      yLift = 0.040 * v;
    } else if (style === 'bowl-cut') {
      const bowl = Math.sin(Math.pow(1 - v, 0.72) * Math.PI * 0.92);
      offset = 0.024 + bowl * 0.016;
      yLift = 0.026 * Math.sin(v * Math.PI * 0.58);
    } else if (style === 'comma-part') {
      const wave = (softBell(phi, 0.44, 0.44) + softBell(phi, -0.56, 0.34)) * smoothstep(0.65, 0.12, v);
      offset = 0.020 + wave * 0.014;
      yLift = 0.022 * Math.sin(v * Math.PI * 0.58);
    } else if (style === 'sleek-long' || style === 'side-ponytail') {
      const sideBackMask = smoothstep(0.56, 1.12, absPhi);
      const gatherBulge =
        style === 'side-ponytail'
          ? softBell(phi, -2.18, 0.56) * smoothstep(0.76, 0.12, v) * 0.018
          : 0;
      offset = 0.020 + 0.012 * Math.sin((1 - v) * Math.PI * 0.85) * sideBackMask + gatherBulge;
      yLift = 0.022 * Math.sin(v * Math.PI * 0.58);
    } else if (style === 'curtain-part') {
      const wings = (softBell(phi, -0.52, 0.38) + softBell(phi, 0.52, 0.38)) * smoothstep(0.72, 0.12, v);
      offset = 0.020 + wings * 0.015;
      yLift = 0.024 * Math.sin(v * Math.PI * 0.58);
    } else if (style === 'fluffy-low-bob') {
      const sideBackMask = smoothstep(0.58, 1.10, absPhi);
      offset = 0.022 + smoothstep(0.86, 0.36, v) * 0.012 * sideBackMask;
      yLift = 0.024 * Math.sin(v * Math.PI * 0.58);
    } else if (style === 'winter-reindeer-boy') {
      const backMask = smoothstep(0.85, 1.85, absPhi);
      offset = 0.025 + backMask * 0.018 * Math.sin(v * Math.PI * 0.85);
      yLift = 0.030 * Math.sin(v * Math.PI * 0.58);
    } else if (style === 'handsome-boy') {
      // Smooth balanced anime crown volume (no patchy bumps) with sleek tucked side profile
      const backMask = smoothstep(0.90, 2.0, absPhi);
      offset = 0.022 + backMask * 0.015 * Math.sin(v * Math.PI * 0.86);
      yLift = 0.028 * Math.sin(v * Math.PI * 0.60);
    } else if (style === 'winter-reindeer-girl') {
      const sideBackMask = smoothstep(0.58, 1.18, absPhi);
      offset = 0.028 + sideBackMask * 0.018 * Math.sin((1 - v) * Math.PI * 0.78);
      yLift = 0.034 * Math.sin(v * Math.PI * 0.58);
    } else if (style === 'red-nose-reindeer') {
      // Soft voluminous parted bob with flared lower chin contour
      const sideBackMask = smoothstep(0.54, 1.18, absPhi);
      const lowerFlare = Math.pow(smoothstep(0.55, 0.0, v), 1.35) * sideBackMask * 0.028;
      offset = 0.025 + sideBackMask * 0.016 * Math.sin((1 - v) * Math.PI * 0.80) + lowerFlare;
      yLift = 0.030 * Math.sin(v * Math.PI * 0.58);
    } else if (style === 'swept-pomp') {
      const quiff = softBell(phi, -0.18, 0.56) * smoothstep(0.82, 0.12, v);
      offset = 0.018 + quiff * 0.026;
      yLift = 0.022 * Math.sin(v * Math.PI * 0.58) + quiff * 0.016;
    } else if (style === 'slick-back') {
      const topWave = (1 - smoothstep(0.85, 1.95, absPhi)) * smoothstep(0.14, 0.72, v) * (1 - smoothstep(0.80, 1.0, v) * 0.45);
      offset = 0.018 + topWave * 0.014;
      yLift = 0.022 * Math.sin(v * Math.PI * 0.56) + topWave * 0.009;
    } else if (style === 'widows-short') {
      offset = 0.015;
      yLift = 0.016 * Math.sin(v * Math.PI * 0.56);
    } else if (style === 'anime-messy') {
      const backMask = smoothstep(0.95, 2.0, absPhi);
      offset = 0.020 + backMask * 0.018 * Math.sin(v * Math.PI * 0.85);
      yLift = 0.024 * Math.sin(v * Math.PI * 0.58);
    } else {
      offset = 0.019;
      yLift = 0.019 * Math.sin(v * Math.PI * 0.58);
    }

    if (isInnerRim) {
      offset = -0.010;
      yLift *= 0.35;
    }

    const pos = evalHeadSurface(rawTheta, phi, headRadius, offset, yLift);

    // Seamless sculpted vertical silhouettes directly on the unified helmet (zero glued-on tubes!)
    const step = (Math.PI * 2) / uSegs;
    if (style === 'sasuke') {
      const sideLock =
        triSpike(phi, -6.8 * step, 2.6 * step) + triSpike(phi, 6.8 * step, 2.6 * step);
      if (sideLock > 0.001) {
        const dropT = Math.pow(1 - v, 1.32) * sideLock;
        const sgn = Math.sign(phi) || 1;
        // Stop cleanly at chin/collar level (not touching shoulders) and hug the cheek curve inward
        pos.y -= dropT * 0.072;
        pos.x += sgn * (dropT * 0.038 - Math.pow(dropT, 1.85) * 0.048);
        pos.z += dropT * 0.042;
        if (isInnerRim) {
          pos.x -= sgn * 0.010 * sideLock;
          pos.y += 0.006 * sideLock;
        }
      }
    } else if (style === 'fluffy-wave') {
      const sideBackMask = smoothstep(0.68, 1.18, absPhi);
      const cheekHug = smoothstep(0.58, 0.90, absPhi) * (1 - smoothstep(0.90, 1.24, absPhi));
      // Soft rounded cheek cushion right beside the eyes (eliminates hollow vertical cutoff!)
      if (cheekHug > 0.001 && v < 0.70) {
        const tc = (0.70 - v) / 0.70;
        pos.z += Math.sin(tc * Math.PI * 0.85) * 0.018 * cheekHug;
        pos.x += Math.sign(phi) * Math.sin(tc * Math.PI * 0.85) * 0.012 * cheekHug;
      }
      if (sideBackMask > 0.001 && v < 0.80) {
        const tDown = (0.80 - v) / 0.80;
        // Balanced Candy-style A-line bob with 2 crisp stacked bouncy wave puffs + pinched valley between
        const bell = Math.pow(tDown, 0.82) * 0.068;
        const wave1 = Math.exp(-Math.pow((tDown - 0.40) / 0.13, 2)) * 0.032;
        const valley = -Math.exp(-Math.pow((tDown - 0.62) / 0.10, 2)) * 0.018;
        const wave2 = Math.exp(-Math.pow((tDown - 0.84) / 0.13, 2)) * 0.038;
        // Gentle lush back sweep matching Candy's side profile (without oversized balloon bulge)
        const backMask = smoothstep(1.35, 2.65, absPhi);
        const backPlump = backMask * Math.pow(tDown, 0.80) * 0.042;
        // Round pillowy tuck under the very bottom hem so it looks solid & plush
        const hemTuck = v < 0.16 ? Math.pow(1 - v / 0.16, 1.5) * 0.032 : 0;
        const flare = (bell + wave1 + valley + wave2 + backPlump - hemTuck) * sideBackMask;
        const rH = Math.hypot(pos.x, pos.z) || 1;
        pos.x += (pos.x / rH) * flare;
        pos.z += (pos.z / rH) * flare;
        pos.y -= Math.pow(tDown, 1.25) * 0.026 * sideBackMask;
        pos.y -= backMask * Math.pow(tDown, 1.5) * 0.016;
        if (isInnerRim) {
          pos.x *= 1 - 0.30 * sideBackMask;
          pos.z *= 1 - 0.30 * sideBackMask;
          pos.y += 0.030 * sideBackMask;
        }
      }
    } else if (style === 'shaggy-anime') {
      const sideBackMask = smoothstep(0.56, 0.98, absPhi);
      if (sideBackMask > 0.001 && v < 0.68) {
        const tDown = (0.68 - v) / 0.68;
        // Sleek face-framing swell around mid-cheek tapering gently inward toward the chin
        const swell = Math.sin(tDown * Math.PI * 0.88) * 0.044;
        const tipTaper = Math.pow(tDown, 1.85) * 0.022;
        const backFull = smoothstep(1.6, 2.7, absPhi) * tDown * 0.026;
        const flare = (swell - tipTaper + backFull) * sideBackMask;
        const rH = Math.hypot(pos.x, pos.z) || 1;
        pos.x += (pos.x / rH) * flare;
        pos.z += (pos.z / rH) * flare;
        pos.y -= Math.pow(tDown, 1.35) * 0.062 * sideBackMask;
        if (isInnerRim) {
          pos.x *= 1 - 0.16 * sideBackMask;
          pos.z *= 1 - 0.16 * sideBackMask;
          pos.y += 0.012 * sideBackMask;
        }
      }
    } else if (style === 'handsome-boy') {
      // Sculpt seamless cheek-hugging sideburns & layered wolf-tail nape directly on the unified helmet (zero patchy lumps!)
      const sgn = Math.sign(phi) || 1;
      const sideLockMask =
        smoothstep(0.76, 0.96, absPhi) * (1 - smoothstep(1.30, 1.56, absPhi));
      const backMask = smoothstep(1.48, 1.88, absPhi);

      if (sideLockMask > 0.001 && v < 0.66) {
        const tDown = Math.pow((0.66 - v) / 0.66, 1.15) * sideLockMask;
        // Gently hug cheeks downward past the ears and taper slightly inward at jaw level
        pos.y -= tDown * 0.052;
        pos.x += sgn * (Math.sin(tDown * Math.PI * 0.85) * 0.012 - Math.pow(tDown, 1.8) * 0.020);
        pos.z += tDown * 0.024;
        if (isInnerRim) {
          pos.x -= sgn * 0.012 * sideLockMask;
          pos.y += 0.008 * sideLockMask;
        }
      }

      if (backMask > 0.001 && v < 0.64) {
        const tDown = (0.64 - v) / 0.64;
        // Subtle cohesive outward curve + soft feathered wolf-tail points along the rear hem
        const gentleFlare = Math.sin(tDown * Math.PI * 0.88) * 0.022 + Math.pow(tDown, 1.8) * 0.018;
        const rH = Math.hypot(pos.x, pos.z) || 1;
        pos.x += (pos.x / rH) * gentleFlare * backMask;
        pos.z += (pos.z / rH) * gentleFlare * backMask;
        const featherTip = Math.pow(Math.max(0, Math.cos(phi * 4.5)), 1.6) * 0.030;
        pos.y -= (Math.pow(tDown, 1.25) * 0.052 + Math.pow(tDown, 1.5) * featherTip) * backMask;
        if (isInnerRim) {
          pos.x *= 1 - 0.14 * backMask;
          pos.z = THREE.MathUtils.lerp(pos.z, -0.08, 0.18 * backMask);
          pos.y += 0.014 * backMask;
        }
      }
    } else if (style === 'hime-cut') {
      // Seamless wide blunt cheek-hugging hime sidelocks + lush straight long back curtain (ZERO gaps/slivers!)
      const sgn = Math.sign(phi) || 1;
      const sideLockMask =
        smoothstep(0.68, 0.78, absPhi) * (1 - smoothstep(1.14, 1.24, absPhi));
      const backMask = smoothstep(1.16, 1.32, absPhi);

      if (sideLockMask > 0.001 && v < 0.72) {
        const tDown = (0.72 - v) / 0.72;
        const outCurve = Math.sin(tDown * Math.PI * 0.86) * 0.016;
        pos.x += sgn * outCurve * sideLockMask;
        pos.z += Math.sin(tDown * Math.PI * 0.80) * 0.024 * sideLockMask;
        if (v < 0.24) {
          const flatT = (1 - v / 0.24) * sideLockMask;
          pos.y = THREE.MathUtils.lerp(pos.y, -0.114, flatT * 0.90);
        }
        if (isInnerRim) {
          pos.x -= sgn * 0.016 * sideLockMask;
          pos.y += 0.012 * sideLockMask;
        }
      }

      if (backMask > 0.001 && v < 0.76) {
        const tDown = (0.76 - v) / 0.76;
        const straighten = Math.pow(tDown, 0.92) * 0.052;
        const hemTuck = v < 0.14 ? Math.pow(1 - v / 0.14, 1.4) * 0.014 : 0;
        const rH = Math.hypot(pos.x, pos.z) || 1;
        pos.x += (pos.x / rH) * (straighten - hemTuck) * backMask;
        pos.z += (pos.z / rH) * (straighten - hemTuck) * backMask;
        // Gently hug x inward & sweep side edges behind ears so silhouette is sleek & silky
        const earEdge = (1 - smoothstep(1.22, 1.88, absPhi)) * backMask;
        pos.z -= earEdge * Math.pow(tDown, 1.05) * 0.068;
        pos.x *= 1 - 0.075 * tDown * backMask;
        pos.y -= Math.pow(tDown, 1.18) * 0.238 * backMask;
        if (v < 0.20) {
          const hemFlat = (1 - v / 0.20) * backMask;
          const centerDip = Math.cos((Math.PI - absPhi) * 0.6) * 0.016;
          pos.y = THREE.MathUtils.lerp(pos.y, -0.340 - centerDip, hemFlat * 0.76);
        }
        if (isInnerRim) {
          pos.x *= 1 - 0.12 * backMask;
          pos.z = THREE.MathUtils.lerp(pos.z, -0.08, 0.22 * backMask);
          pos.y += 0.018 * backMask;
        }
      }
    } else if (style === 'sleek-long') {
      const sgn = Math.sign(phi) || 1;
      const cheekMask =
        smoothstep(0.48, 0.72, absPhi) * (1 - smoothstep(0.88, 1.08, absPhi));
      const backMask = smoothstep(0.96, 1.24, absPhi);
      if (cheekMask > 0.001 && v < 0.70) {
        const tDown = Math.pow((0.70 - v) / 0.70, 1.18) * cheekMask;
        pos.y -= tDown * 0.078;
        pos.x += sgn * (tDown * 0.028 - Math.pow(tDown, 1.8) * 0.042);
        pos.z += tDown * 0.048;
        if (isInnerRim) {
          pos.x -= sgn * 0.012 * cheekMask;
          pos.y += 0.008 * cheekMask;
        }
      }
      if (backMask > 0.001 && v < 0.72) {
        const tDown = (0.72 - v) / 0.72;
        const flare = Math.pow(tDown, 0.9) * 0.042 * backMask;
        const tuck = v < 0.16 ? Math.pow(1 - v / 0.16, 1.5) * 0.018 * backMask : 0;
        const rH = Math.hypot(pos.x, pos.z) || 1;
        pos.x += (pos.x / rH) * (flare - tuck);
        pos.z += (pos.z / rH) * (flare - tuck);
        pos.y -= Math.pow(tDown, 1.2) * 0.125 * backMask;
        if (isInnerRim) {
          pos.x *= 1 - 0.14 * backMask;
          pos.z = THREE.MathUtils.lerp(pos.z, -0.06, 0.20 * backMask);
          pos.y += 0.016 * backMask;
        }
      }
    } else if (style === 'fluffy-low-bob') {
      const sideBackMask = smoothstep(0.58, 1.10, absPhi);
      if (sideBackMask > 0.001 && v < 0.76) {
        const tDown = (0.76 - v) / 0.76;
        // Cozy balanced pillowy puff curling smoothly underneath
        const puff = Math.exp(-Math.pow((tDown - 0.72) / 0.26, 2)) * 0.050;
        const mid = Math.pow(tDown, 1.0) * 0.022;
        const underTuck = v < 0.22 ? Math.pow(1 - v / 0.22, 1.55) * 0.036 : 0;
        const backExtra = smoothstep(1.5, 2.7, absPhi) * Math.pow(tDown, 0.9) * 0.024;
        const flare = (puff + mid + backExtra - underTuck) * sideBackMask;
        const rH = Math.hypot(pos.x, pos.z) || 1;
        pos.x += (pos.x / rH) * flare;
        pos.z += (pos.z / rH) * flare;
        pos.y -= Math.pow(tDown, 1.28) * 0.024 * sideBackMask;
        if (isInnerRim) {
          pos.x *= 1 - 0.24 * sideBackMask;
          pos.z *= 1 - 0.24 * sideBackMask;
          pos.y += 0.028 * sideBackMask;
        }
      }
    } else if (style === 'swept-pomp') {
      const quiff = softBell(phi, -0.20, 0.56) * smoothstep(0.80, 0.08, v);
      if (quiff > 0.001) {
        pos.x -= quiff * 0.036;
        pos.z += quiff * 0.044;
        pos.y += Math.sin(quiff * Math.PI * 0.7) * 0.014;
        if (isInnerRim) {
          pos.z -= quiff * 0.028;
          pos.y += quiff * 0.012;
        }
      }
    } else if (style === 'curtain-part') {
      const sgn = Math.sign(phi) || 1;
      const wing = (softBell(phi, -0.52, 0.36) + softBell(phi, 0.52, 0.36)) * smoothstep(0.70, 0.06, v);
      if (wing > 0.001) {
        pos.x += sgn * wing * 0.018;
        pos.z += wing * 0.016;
        if (isInnerRim) {
          pos.z -= wing * 0.018;
          pos.y += wing * 0.010;
        }
      }
    } else if (style === 'side-ponytail') {
      const sgn = Math.sign(phi) || 1;
      const curtain = triSpike(phi, -0.86, 0.24) + triSpike(phi, 0.86, 0.24);
      if (curtain > 0.001) {
        const dropT = Math.pow(1 - v, 1.25) * curtain;
        pos.y -= dropT * 0.052;
        pos.x += sgn * (dropT * 0.026 - Math.pow(dropT, 1.8) * 0.032);
        pos.z += dropT * 0.040;
      }
    } else if (style === 'samurai-topknot') {
      const sgn = Math.sign(phi) || 1;
      const wisp = triSpike(phi, -1.14, 0.14) + triSpike(phi, 1.14, 0.14);
      if (wisp > 0.001) {
        const dropT = Math.pow(1 - v, 1.3) * wisp;
        pos.x += sgn * dropT * 0.012;
        pos.z += dropT * 0.018;
      }
    }

    let spikeWeight = 0;
    if (!isInnerRim && spikes.length > 0 && iv > 0) {
      const outerIv = iv - 1;
      for (const s of spikes) {
        let du = Math.abs(iu - s.iu);
        if (du > uSegs * 0.5) du = uSegs - du;
        const dv = Math.abs(outerIv - s.iv);

        const tU = du / s.uRad;
        const tV = dv / s.vRad;
        if (tU < 1 && tV < 1) {
          const dist = Math.max(tU, tV) * 0.56 + Math.hypot(tU, tV) * 0.44;
          const w = Math.max(0, 1 - dist);
          if (w > 0) {
            pos.addScaledVector(s.disp, w * (0.35 + 0.65 * Math.min(1, v * 1.8)));
            spikeWeight = Math.max(spikeWeight, w);
          }
        }
      }
    }

    if (!isInnerRim && style === 'afro' && iv > 1) {
      const puff =
        (Math.sin(phi * 7) * Math.cos(v * Math.PI * 4) * 0.016 +
          Math.cos(phi * 11 + v * 8) * 0.008) *
        poleFade;
      const len = pos.length() || 1;
      pos.addScaledVector(pos, puff / len);
    }

    if (!isInnerRim && style === 'curly-afro' && iv > 1) {
      const bump =
        (Math.sin(phi * 12) * Math.cos(v * Math.PI * 7) * 0.011 +
          Math.cos(phi * 18 - v * 11) * 0.006) *
        poleFade;
      const len = pos.length() || 1;
      pos.addScaledVector(pos, bump / len);
    }

    const uvV = isInnerRim ? 0.02 : Math.min(1.0, v + spikeWeight * 0.36);
    return { pos, uvV, spikeWeight };
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const spikeWeights: number[] = [];
  const indices: number[] = [];

  const totalVRings = vSegs + 1;

  for (let iv = 0; iv <= totalVRings; iv++) {
    const isInnerRim = iv === 0;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const wrappedIu = iu % uSegs;
      const res = evaluateVertex(wrappedIu, iv, isInnerRim);
      positions.push(res.pos.x, res.pos.y, res.pos.z);
      uvs.push(u * 2.5, res.uvV);
      spikeWeights.push(res.spikeWeight);
    }
  }

  const rowStride = uSegs + 1;
  for (let iv = 0; iv < totalVRings; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * rowStride + iu;
      const b = (iv + 1) * rowStride + iu;
      const c = (iv + 1) * rowStride + (iu + 1);
      const d = iv * rowStride + (iu + 1);

      const diagAC = spikeWeights[a] + spikeWeights[c];
      const diagBD = spikeWeights[b] + spikeWeights[d];
      if (diagAC >= diagBD) {
        indices.push(a, d, c);
        indices.push(a, c, b);
      } else {
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  if (
    style === 'spiky' ||
    style === 'union-spiky' ||
    style === 'spiky-star' ||
    style === 'emo-spiky' ||
    style === 'spiky-cool'
  ) {
    return applyCreasedNormals(geo, 0.70);
  }
  if (style === 'sasuke' || style === 'anime-messy') {
    return applyCreasedNormals(geo, style === 'anime-messy' ? 0.48 : 0.42);
  }
  if (style === 'curly-afro') {
    return applyCreasedNormals(geo, 0.34);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth, plump sculpted hair lock along a Catmull-Rom curve with rounded organic tips.
 */
function createSculptedHairLock(
  points: THREE.Vector3[],
  radii: number[],
  flattenZ = 0.72,
  radialSegments = 10,
  tubularSegments = 22,
  creased = false
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    const rPos = t * (radii.length - 1);
    const idx0 = Math.floor(rPos);
    const idx1 = Math.min(radii.length - 1, idx0 + 1);
    const r = THREE.MathUtils.lerp(radii[idx0], radii[idx1], rPos - idx0);

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta) * flattenZ;

      const vx = p.x + r * (cos * N.x + sin * B.x);
      const vy = p.y + r * (cos * N.y + sin * B.y);
      const vz = p.z + r * (cos * N.z + sin * B.z);
      positions.push(vx, vy, vz);
      uvs.push(u * 1.4, 1 - t * 0.90);
    }
  }

  const rowStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * rowStride + j;
      const b = (i + 1) * rowStride + j;
      const c = (i + 1) * rowStride + (j + 1);
      const d = i * rowStride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  if (creased) {
    return applyCreasedNormals(geo, 0.45);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Full rounded back hair drape for long hairstyles: wraps snugly behind head & neck
 * without floating cardboard corners or clipping into the arms!
 */
function createLongBackDrape(
  uSegs = 20,
  vSegs = 12
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = crown/ear line, 1 = soft curved shoulder hem
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs; // 0 = left behind ear, 1 = right behind ear
      const ang = THREE.MathUtils.lerp(-Math.PI * 0.56, Math.PI * 0.56, u);
      const centerFactor = Math.cos(ang * 0.72);

      // Gentle flare around shoulder height, curving softly inward at the hem
      const width = 0.212 + Math.sin(v * Math.PI * 0.85) * 0.022;
      const x = Math.sin(ang) * width;
      const y = THREE.MathUtils.lerp(0.02, -0.34 - centerFactor * 0.04, v);
      const baseZ = -0.015 - Math.cos(ang) * 0.185;
      const curveBack = Math.sin(v * Math.PI * 0.75) * 0.030;
      const curlTip = v > 0.78 ? -Math.pow((v - 0.78) / 0.22, 1.4) * 0.018 : 0;
      const z = baseZ - curveBack - curlTip;

      positions.push(x, y, z);
      uvs.push(u * 1.4, 1 - v * 0.85);
    }
  }

  // Create front + back volume thickness by extruding a twin inner wall!
  const frontCount = (vSegs + 1) * (uSegs + 1);
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const thick = 0.036 * (1 - 0.55 * v * v);
    for (let iu = 0; iu <= uSegs; iu++) {
      const idx = iv * (uSegs + 1) + iu;
      const x = positions[idx * 3];
      const y = positions[idx * 3 + 1];
      const z = positions[idx * 3 + 2] + thick;
      positions.push(x * 0.94, y + (iv === vSegs ? 0.008 : 0), z);
      uvs.push(uvs[idx * 2], uvs[idx * 2 + 1]);
    }
  }

  const stride = uSegs + 1;
  // Outer back wall
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = (iv + 1) * stride + (iu + 1);
      const d = iv * stride + (iu + 1);
      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }
  // Inner wall
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = frontCount + iv * stride + iu;
      const b = frontCount + (iv + 1) * stride + iu;
      const c = frontCount + (iv + 1) * stride + (iu + 1);
      const d = frontCount + iv * stride + (iu + 1);
      indices.push(a, c, b);
      indices.push(a, d, c);
    }
  }
  // Bottom curved hem cap + side edges so hair has thick clean edges
  for (let iu = 0; iu < uSegs; iu++) {
    const bOuter0 = vSegs * stride + iu;
    const bOuter1 = vSegs * stride + iu + 1;
    const bInner0 = frontCount + bOuter0;
    const bInner1 = frontCount + bOuter1;
    indices.push(bOuter0, bInner0, bInner1);
    indices.push(bOuter0, bInner1, bOuter1);
  }
  for (let iv = 0; iv < vSegs; iv++) {
    // Left side edge (iu = 0)
    const lO0 = iv * stride;
    const lO1 = (iv + 1) * stride;
    const lI0 = frontCount + lO0;
    const lI1 = frontCount + lO1;
    indices.push(lO0, lI0, lI1);
    indices.push(lO0, lI1, lO1);
    // Right side edge (iu = uSegs)
    const rO0 = iv * stride + uSegs;
    const rO1 = (iv + 1) * stride + uSegs;
    const rI0 = frontCount + rO0;
    const rI1 = frontCount + rO1;
    indices.push(rO0, rI1, rI0);
    indices.push(rO0, rO1, rI1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface MySimHairHandle {
  group: THREE.Group;
  pigtailLeft?: THREE.Group;
  pigtailRight?: THREE.Group;
}

export function buildMySimHair(
  style: MySimHairStyle,
  headRadius: number,
  hairMat: THREE.Material,
  hairTieMat: THREE.Material,
  castShadows: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat?: <T extends THREE.Material>(m: T) => T,
  maxAnisotropy = 1,
  trackTex?: <T extends THREE.Texture>(t: T) => T
): MySimHairHandle {
  const group = new THREE.Group();

  const helmetGeo = trackGeo(createUnifiedMySimHairHelmet(style, headRadius));
  const helmet = new THREE.Mesh(helmetGeo, hairMat);
  helmet.castShadow = castShadows;
  helmet.receiveShadow = castShadows;
  group.add(helmet);

  let pigtailLeft: THREE.Group | undefined;
  let pigtailRight: THREE.Group | undefined;

  if (style === 'long-part') {
    // Plush volumetric back hair flowing smoothly down past the collar
    const backDrape = new THREE.Mesh(trackGeo(createLongBackDrape()), hairMat);
    backDrape.castShadow = castShadows;
    backDrape.receiveShadow = castShadows;
    group.add(backDrape);

    // Smooth curved swept forelock bangs (graceful arch across forehead, no jagged points!)
    const sweptBangGeo = trackGeo(
      createSculptedHairLock(
        [
          new THREE.Vector3(0.08, 0.148, 0.135),
          new THREE.Vector3(0.01, 0.135, 0.178),
          new THREE.Vector3(-0.085, 0.102, 0.180),
          new THREE.Vector3(-0.165, 0.042, 0.145),
        ],
        [0.018, 0.036, 0.038, 0.028, 0.012],
        0.52,
        10,
        16
      )
    );
    const sweptBang = new THREE.Mesh(sweptBangGeo, hairMat);
    sweptBang.castShadow = castShadows;
    group.add(sweptBang);

    // Two soft face-framing side locks hugging cheeks and curling gently inward at collarbones
    for (const side of [-1, 1] as const) {
      const cheekLockGeo = trackGeo(
        createSculptedHairLock(
          [
            new THREE.Vector3(side * 0.165, 0.075, 0.095),
            new THREE.Vector3(side * 0.194, -0.035, 0.078),
            new THREE.Vector3(side * 0.196, -0.155, 0.048),
            new THREE.Vector3(side * 0.172, -0.255, 0.035),
          ],
          [0.026, 0.044, 0.046, 0.038, 0.014],
          0.68,
          10,
          18
        )
      );
      const lock = new THREE.Mesh(cheekLockGeo, hairMat);
      lock.castShadow = castShadows;
      group.add(lock);
    }
  } else if (style === 'bob') {
    // Soft wavy cheek-framing curls hugging each side of the bob
    for (const side of [-1, 1] as const) {
      const waveLockGeo = trackGeo(
        createSculptedHairLock(
          [
            new THREE.Vector3(side * 0.160, 0.092, 0.105),
            new THREE.Vector3(side * 0.205, 0.005, 0.072),
            new THREE.Vector3(side * 0.214, -0.078, 0.042),
            new THREE.Vector3(side * 0.184, -0.132, 0.030),
          ],
          [0.022, 0.042, 0.046, 0.038, 0.014],
          0.74,
          10,
          16
        )
      );
      const lock = new THREE.Mesh(waveLockGeo, hairMat);
      lock.castShadow = castShadows;
      group.add(lock);
    }
  } else if (style === 'blunt-bob') {
    // Neat inward-tucked side curls around jaw
    for (const side of [-1, 1] as const) {
      const sideCurlGeo = trackGeo(
        createSculptedHairLock(
          [
            new THREE.Vector3(side * 0.172, 0.068, 0.090),
            new THREE.Vector3(side * 0.202, -0.025, 0.064),
            new THREE.Vector3(side * 0.182, -0.105, 0.046),
          ],
          [0.024, 0.040, 0.038, 0.016],
          0.74,
          10,
          14
        )
      );
      const lock = new THREE.Mesh(sideCurlGeo, hairMat);
      lock.castShadow = castShadows;
      group.add(lock);
    }
  } else if (style === 'side-part') {
    // Soft sculpted front swept lock for tidy boy look
    const forelockGeo = trackGeo(
      createSculptedHairLock(
        [
          new THREE.Vector3(0.068, 0.156, 0.125),
          new THREE.Vector3(0.005, 0.146, 0.168),
          new THREE.Vector3(-0.078, 0.122, 0.170),
          new THREE.Vector3(-0.142, 0.095, 0.142),
        ],
        [0.016, 0.034, 0.032, 0.024, 0.010],
        0.56,
        10,
        14
      )
    );
    const forelock = new THREE.Mesh(forelockGeo, hairMat);
    forelock.castShadow = castShadows;
    group.add(forelock);
  } else if (style === 'pigtails') {
    const buildPigtail = (side: -1 | 1): THREE.Group => {
      const ptPivot = new THREE.Group();
      ptPivot.position.set(side * 0.152, 0.150, -0.015);

      const tie = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.044, 0.014, 10, 18)),
        hairTieMat
      );
      tie.rotation.y = side * (Math.PI * 0.36);
      tie.rotation.x = 0.22;
      ptPivot.add(tie);

      const strandGeo = trackGeo(
        createSculptedHairLock(
          [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(side * 0.092, 0.024, 0.004),
            new THREE.Vector3(side * 0.148, -0.085, 0.010),
            new THREE.Vector3(side * 0.158, -0.220, 0.008),
            new THREE.Vector3(side * 0.142, -0.330, 0.014),
            new THREE.Vector3(side * 0.174, -0.400, 0.018),
          ],
          [0.038, 0.082, 0.056, 0.080, 0.052, 0.070, 0.044, 0.056, 0.014],
          0.76,
          10,
          24,
          true
        )
      );
      const strand = new THREE.Mesh(strandGeo, hairMat);
      strand.castShadow = castShadows;
      strand.receiveShadow = castShadows;
      ptPivot.add(strand);

      return ptPivot;
    };

    pigtailLeft = buildPigtail(-1);
    pigtailRight = buildPigtail(1);
    group.add(pigtailLeft, pigtailRight);
  } else if (style === 'ponytail') {
    const ptPivot = new THREE.Group();
    ptPivot.position.set(0, 0.145, -0.165);

    const tie = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.046, 0.015, 10, 18)),
      hairTieMat
    );
    tie.rotation.x = 0.45;
    ptPivot.add(tie);

    const tailGeo = trackGeo(
      createSculptedHairLock(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0.036, -0.088),
          new THREE.Vector3(0, -0.095, -0.145),
          new THREE.Vector3(0, -0.235, -0.130),
          new THREE.Vector3(0, -0.350, -0.150),
        ],
        [0.042, 0.086, 0.066, 0.080, 0.054, 0.014],
        0.82,
        10,
        22,
        true
      )
    );
    const tail = new THREE.Mesh(tailGeo, hairMat);
    tail.castShadow = castShadows;
    tail.receiveShadow = castShadows;
    ptPivot.add(tail);
    pigtailLeft = ptPivot;
    group.add(ptPivot);
  } else if (style === 'space-buns') {
    const buildSpaceBun = (side: -1 | 1): THREE.Group => {
      const bunPivot = new THREE.Group();
      bunPivot.position.set(side * 0.168, 0.212, -0.022);

      // Cute scrunchie ring around base of bun
      const tie = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.062, 0.016, 10, 20)),
        hairTieMat
      );
      tie.rotation.x = Math.PI * 0.42;
      tie.rotation.y = side * 0.42;
      bunPivot.add(tie);

      // Plump main bun sphere
      const bunGeo = trackGeo(new THREE.SphereGeometry(0.092, 16, 14));
      bunGeo.scale(1.06, 0.92, 0.98);
      const bunMesh = new THREE.Mesh(bunGeo, hairMat);
      bunMesh.position.set(side * 0.026, 0.048, -0.008);
      bunMesh.castShadow = castShadows;
      bunMesh.receiveShadow = castShadows;
      bunPivot.add(bunMesh);

      // Soft top swirl puff for classic MySims hand-sculpted charm
      const puffGeo = trackGeo(new THREE.SphereGeometry(0.056, 12, 10));
      puffGeo.scale(1.1, 0.72, 1.0);
      const puffMesh = new THREE.Mesh(puffGeo, hairMat);
      puffMesh.position.set(side * 0.036, 0.106, -0.012);
      puffMesh.castShadow = castShadows;
      bunPivot.add(puffMesh);

      return bunPivot;
    };

    pigtailLeft = buildSpaceBun(-1);
    pigtailRight = buildSpaceBun(1);
    group.add(pigtailLeft, pigtailRight);

    // Cute soft cheek-framing wisps
    for (const side of [-1, 1] as const) {
      const wispGeo = trackGeo(
        createSculptedHairLock(
          [
            new THREE.Vector3(side * 0.155, 0.072, 0.095),
            new THREE.Vector3(side * 0.184, -0.015, 0.078),
            new THREE.Vector3(side * 0.172, -0.085, 0.058),
          ],
          [0.018, 0.028, 0.022, 0.010],
          0.72,
          8,
          12
        )
      );
      const wisp = new THREE.Mesh(wispGeo, hairMat);
      wisp.castShadow = castShadows;
      group.add(wisp);
    }
  } else if (style === 'hime-cut') {
    // Fully sculpted as one seamless single-block helmet (blunt bangs + wide cheek locks + long back drape)
  } else if (style === 'braid-back') {
    // Screenshot 4: cute chunky low tapered back braid with golden-yellow triangular ribbon tie
    const braidPivot = new THREE.Group();
    braidPivot.position.set(0, -0.118, -0.158);

    const yellowRibbonMat = (() => {
      const m = new THREE.MeshStandardMaterial({
        color: '#F2CF3A',
        roughness: 0.48,
        metalness: 0.04,
      });
      return trackMat ? trackMat(m) : m;
    })();

    const segGeo = trackGeo(new THREE.SphereGeometry(1, 12, 10));
    const pairs = 6;
    for (let i = 0; i < pairs; i++) {
      const t = i / (pairs - 1);
      const y = -0.022 - i * 0.036;
      const r = THREE.MathUtils.lerp(0.052, 0.034, t);
      const xOff = THREE.MathUtils.lerp(0.019, 0.012, t);
      const zCurve = -0.008 - Math.sin(t * Math.PI * 0.8) * 0.014;
      for (const side of [-1, 1] as const) {
        const lobe = new THREE.Mesh(segGeo, hairMat);
        lobe.scale.set(r * 0.92, r * 1.18, r * 0.82);
        lobe.position.set(side * xOff, y + (side === 1 ? -0.010 : 0), zCurve);
        lobe.rotation.z = side * 0.42;
        lobe.rotation.x = 0.08;
        lobe.castShadow = castShadows;
        lobe.receiveShadow = castShadows;
        braidPivot.add(lobe);
      }
    }

    // Golden-yellow ribbon wrap + iconic crisp triangular tie accent visible from side/back
    const band = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.033, 0.030, 14)),
      yellowRibbonMat
    );
    band.position.set(0, -0.238, -0.016);
    band.castShadow = castShadows;
    braidPivot.add(band);

    const triShape = new THREE.Shape();
    triShape.moveTo(0, 0.022);
    triShape.lineTo(0.038, -0.022);
    triShape.lineTo(-0.010, -0.030);
    triShape.closePath();
    const triGeo = trackGeo(
      new THREE.ExtrudeGeometry(triShape, {
        depth: 0.026,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.003,
        bevelSegments: 1,
      })
    );
    triGeo.translate(0, 0, -0.013);
    const triRibbon = new THREE.Mesh(triGeo, yellowRibbonMat);
    triRibbon.position.set(0, -0.242, -0.032);
    triRibbon.rotation.y = Math.PI * 0.5;
    triRibbon.castShadow = castShadows;
    braidPivot.add(triRibbon);

    // Sleek pointed tassel tip below the yellow ribbon
    const tipPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const r =
        t < 0.35
          ? THREE.MathUtils.lerp(0.022, 0.036, Math.sin((t / 0.35) * Math.PI * 0.5))
          : 0.036 * Math.pow(1 - (t - 0.35) / 0.65, 1.35);
      tipPts.push(new THREE.Vector2(Math.max(0.002, r), -t * 0.115));
    }
    const tipGeo = trackGeo(new THREE.LatheGeometry(tipPts, 14));
    tipGeo.scale(1.0, 1.0, 0.85);
    tipGeo.computeVertexNormals();
    const tip = new THREE.Mesh(tipGeo, hairMat);
    tip.position.set(0, -0.248, -0.016);
    tip.castShadow = castShadows;
    braidPivot.add(tip);

    pigtailLeft = braidPivot;
    group.add(braidPivot);
  } else if (style === 'high-pony-bangs') {
    // Voluminous sleek single-block high tapered ponytail
    const ptPivot = new THREE.Group();
    ptPivot.position.set(0, 0.194, -0.142);

    const tie = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.046, 0.015, 10, 18)),
      hairTieMat
    );
    tie.rotation.x = 0.52;
    ptPivot.add(tie);

    const tailGeo = trackGeo(
      createSculptedHairLock(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0.058, -0.072),
          new THREE.Vector3(0, -0.018, -0.148),
          new THREE.Vector3(0, -0.178, -0.142),
          new THREE.Vector3(0, -0.345, -0.118),
        ],
        [0.044, 0.096, 0.104, 0.074, 0.012],
        0.78,
        12,
        22,
        false
      )
    );
    const tail = new THREE.Mesh(tailGeo, hairMat);
    tail.castShadow = castShadows;
    tail.receiveShadow = castShadows;
    ptPivot.add(tail);
    pigtailLeft = ptPivot;
    group.add(ptPivot);
  } else if (style === 'samurai-topknot') {
    // Bold spiky fanned topknot on upper-back crown (Shikamaru style)
    const knotPivot = new THREE.Group();
    knotPivot.position.set(0, 0.172, -0.132);

    const tie = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.048, 0.016, 10, 18)),
      hairTieMat
    );
    tie.rotation.x = 0.62;
    knotPivot.add(tie);

    const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.054, 12, 10)), hairMat);
    core.position.set(0, 0.022, -0.024);
    knotPivot.add(core);

    const makeSpikeGeo = (len: number, maxR: number) => {
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const r =
          t < 0.30
            ? THREE.MathUtils.lerp(0.018, maxR, Math.sin((t / 0.30) * Math.PI * 0.5))
            : maxR * Math.pow(1 - (t - 0.30) / 0.70, 1.38);
        pts.push(new THREE.Vector2(Math.max(0.002, r), t * len));
      }
      const g = new THREE.LatheGeometry(pts, 10);
      return applyCreasedNormals(g, 0.48);
    };

    const up = new THREE.Vector3(0, 1, 0);
    const spikeSpecs: Array<{ dir: [number, number, number]; len: number; r: number }> = [
      { dir: [0.0, 0.94, -0.34], len: 0.275, r: 0.056 },
      { dir: [-0.52, 0.78, -0.36], len: 0.256, r: 0.054 },
      { dir: [0.52, 0.78, -0.36], len: 0.256, r: 0.054 },
      { dir: [-0.82, 0.36, -0.44], len: 0.236, r: 0.052 },
      { dir: [0.82, 0.36, -0.44], len: 0.236, r: 0.052 },
      { dir: [0.0, 0.52, -0.85], len: 0.264, r: 0.056 },
      { dir: [-0.46, 0.16, -0.87], len: 0.228, r: 0.050 },
      { dir: [0.46, 0.16, -0.87], len: 0.228, r: 0.050 },
    ];
    for (const s of spikeSpecs) {
      const m = new THREE.Mesh(trackGeo(makeSpikeGeo(s.len, s.r)), hairMat);
      m.position.set(0, 0.015, -0.018);
      m.quaternion.setFromUnitVectors(up, new THREE.Vector3(...s.dir).normalize());
      m.castShadow = castShadows;
      m.receiveShadow = castShadows;
      knotPivot.add(m);
    }
    pigtailLeft = knotPivot;
    group.add(knotPivot);
  } else if (style === 'side-ponytail') {
    // Graceful sleek tapered low side ponytail anchored onto the outer back-left hair shell, clear of the neck
    const ptPivot = new THREE.Group();
    ptPivot.position.set(-0.168, -0.044, -0.138);

    // Smooth gathered hair root mound connecting the helmet seamlessly into the hair tie
    const rootMound = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.052, 14, 12)),
      hairMat
    );
    rootMound.scale.set(1.08, 0.96, 1.05);
    rootMound.position.set(0.024, 0.014, 0.018);
    rootMound.castShadow = castShadows;
    rootMound.receiveShadow = castShadows;
    ptPivot.add(rootMound);

    const tie = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.040, 0.013, 10, 18)),
      hairTieMat
    );
    tie.rotation.set(Math.PI * 0.44, -0.34, -0.46);
    ptPivot.add(tie);

    const tailGeo = trackGeo(
      createSculptedHairLock(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-0.060, -0.058, 0.028),
          new THREE.Vector3(-0.088, -0.172, 0.098),
          new THREE.Vector3(-0.072, -0.292, 0.132),
        ],
        [0.042, 0.070, 0.056, 0.012],
        0.82,
        12,
        20,
        false
      )
    );
    const tail = new THREE.Mesh(tailGeo, hairMat);
    tail.castShadow = castShadows;
    tail.receiveShadow = castShadows;
    ptPivot.add(tail);
    pigtailLeft = ptPivot;
    group.add(ptPivot);
  } else if (style === 'curly-wolf') {
    // Fluffy layered curl clusters around ears, nape, and shoulders
    const curlSpecs: Array<[number, number, number, number]> = [
      [-0.195, 0.02, 0.02, 0.074],
      [0.195, 0.02, 0.02, 0.074],
      [-0.212, -0.072, -0.025, 0.078],
      [0.212, -0.072, -0.025, 0.078],
      [-0.168, -0.118, -0.118, 0.076],
      [0.168, -0.118, -0.118, 0.076],
      [-0.085, -0.135, -0.175, 0.082],
      [0.085, -0.135, -0.175, 0.082],
      [0.0, -0.145, -0.195, 0.084],
      [-0.115, 0.155, -0.125, 0.072],
      [0.115, 0.155, -0.125, 0.072],
    ];
    for (const [cx, cy, cz, cr] of curlSpecs) {
      const cGeo = trackGeo(new THREE.SphereGeometry(cr, 12, 10));
      cGeo.scale(1.06, 0.94, 1.04);
      const curl = new THREE.Mesh(cGeo, hairMat);
      curl.position.set(cx, cy, cz);
      curl.castShadow = castShadows;
      curl.receiveShadow = castShadows;
      group.add(curl);
    }

    // Softly curved front curtain wisps
    for (const side of [-1, 1] as const) {
      const curlBangGeo = trackGeo(
        createSculptedHairLock(
          [
            new THREE.Vector3(side * 0.06, 0.145, 0.148),
            new THREE.Vector3(side * 0.145, 0.085, 0.142),
            new THREE.Vector3(side * 0.192, -0.015, 0.095),
          ],
          [0.020, 0.036, 0.034, 0.014],
          0.72,
          10,
          14
        )
      );
      const bang = new THREE.Mesh(curlBangGeo, hairMat);
      bang.castShadow = castShadows;
      group.add(bang);
    }
  } else if (style === 'flower-puffs') {
    // MySims Poppy-style plump smooth tulip-bud twin puffs with crisp sculpted butterfly bows
    const makeBowMat = (hex: string) => {
      const m = new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.62,
        metalness: 0.02,
        envMapIntensity: 0.35,
      });
      return trackMat ? trackMat(m) : m;
    };
    const leftBowMat = makeBowMat('#E05A7E');
    const rightBowMat = makeBowMat('#E89B3C');

    // Smooth plump rounded teardrop-petal bud (LatheGeometry, zero harsh facets or needle tips!)
    const createSmoothTulipLobe = (length: number, maxR: number): THREE.BufferGeometry => {
      const pts: THREE.Vector2[] = [];
      const steps = 14;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        let r: number;
        if (t < 0.50) {
          const s = t / 0.50;
          r = THREE.MathUtils.lerp(0.019, maxR, Math.sin(s * Math.PI * 0.5));
        } else {
          const s = (t - 0.50) / 0.50;
          r = maxR * Math.pow(Math.max(0, 1 - s * s), 0.58) * (1 - 0.16 * s);
        }
        pts.push(new THREE.Vector2(Math.max(0.003, r), t * length));
      }
      const geo = new THREE.LatheGeometry(pts, 16);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setY(i, THREE.MathUtils.lerp(0.18, 0.86, uv.getY(i)));
      }
      geo.computeVertexNormals();
      return geo;
    };

    // Crisp single sculpted vertical butterfly-ribbon paddle (ExtrudeGeometry with soft bevel)
    const createRibbonPaddleGeo = (): THREE.BufferGeometry => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.bezierCurveTo(-0.015, 0.036, -0.031, 0.078, -0.020, 0.108);
      shape.quadraticCurveTo(0, 0.122, 0.020, 0.108);
      shape.bezierCurveTo(0.031, 0.078, 0.015, 0.036, 0, 0);
      shape.bezierCurveTo(0.016, -0.036, 0.032, -0.080, 0.019, -0.112);
      shape.quadraticCurveTo(0, -0.126, -0.019, -0.112);
      shape.bezierCurveTo(-0.032, -0.080, -0.016, -0.036, 0, 0);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.013,
        bevelEnabled: true,
        bevelThickness: 0.007,
        bevelSize: 0.005,
        bevelSegments: 2,
      });
      geo.translate(0, 0, -0.0065);
      geo.computeVertexNormals();
      return geo;
    };

    const paddleGeo = trackGeo(createRibbonPaddleGeo());
    const bandGeo = trackGeo(new THREE.TorusGeometry(0.048, 0.017, 12, 20));
    const knotGeo = trackGeo(new THREE.SphereGeometry(0.021, 10, 8));
    const upVec = new THREE.Vector3(0, 1, 0);

    const buildFlowerPuff = (side: -1 | 1, bowMat: THREE.Material): THREE.Group => {
      const ptPivot = new THREE.Group();
      ptPivot.position.set(side * 0.174, 0.126, -0.006);

      // Clean tilted ribbon tie snugly wrapping the pinched stem right beside the hair cap
      const bowGroup = new THREE.Group();
      bowGroup.position.set(side * 0.024, 0.008, 0.008);
      bowGroup.rotation.z = side * 0.24;

      const band = new THREE.Mesh(bandGeo, bowMat);
      band.rotation.y = Math.PI * 0.5;
      band.castShadow = castShadows;
      bowGroup.add(band);

      const paddle = new THREE.Mesh(paddleGeo, bowMat);
      paddle.position.set(side * 0.003, 0, 0.048);
      paddle.rotation.y = side * -0.08;
      paddle.castShadow = castShadows;
      bowGroup.add(paddle);

      const knot = new THREE.Mesh(knotGeo, bowMat);
      knot.position.set(side * 0.004, 0, 0.056);
      knot.scale.set(0.85, 0.95, 0.78);
      bowGroup.add(knot);
      ptPivot.add(bowGroup);

      // 4 plump smoothly tapered tulip-bud lobes fanning crisply like Poppy's flower puffs
      const lobes: Array<{ dir: [number, number, number]; len: number; maxR: number }> = [
        { dir: [side * 0.74, 0.68, 0.02], len: 0.225, maxR: 0.056 },
        { dir: [side * 0.98, 0.20, 0.08], len: 0.238, maxR: 0.062 },
        { dir: [side * 0.88, -0.22, 0.10], len: 0.212, maxR: 0.054 },
        { dir: [side * 0.82, 0.36, -0.38], len: 0.215, maxR: 0.056 },
      ];
      for (const spec of lobes) {
        const lGeo = trackGeo(createSmoothTulipLobe(spec.len, spec.maxR));
        const lobe = new THREE.Mesh(lGeo, hairMat);
        lobe.position.set(side * 0.018, 0.006, 0.0);
        lobe.quaternion.setFromUnitVectors(
          upVec,
          new THREE.Vector3(spec.dir[0], spec.dir[1], spec.dir[2]).normalize()
        );
        lobe.castShadow = castShadows;
        lobe.receiveShadow = castShadows;
        ptPivot.add(lobe);
      }

      return ptPivot;
    };

    pigtailLeft = buildFlowerPuff(-1, leftBowMat);
    pigtailRight = buildFlowerPuff(1, rightBowMat);
    group.add(pigtailLeft, pigtailRight);
  } else if (style === 'winter-reindeer-boy' || style === 'winter-reindeer-girl') {
    const isBoy = style === 'winter-reindeer-boy';
    const makeMat = (color: string, roughness = 0.86, metalness = 0.0) =>
      trackMat
        ? trackMat(new THREE.MeshStandardMaterial({ color, roughness, metalness }))
        : new THREE.MeshStandardMaterial({ color, roughness, metalness });

    const addSmoothLock = (
      pts: Array<[number, number, number]>,
      radii: number[],
      flattenZ = 0.56,
      radSegs = 14,
      tubSegs = 24,
      target: THREE.Group = group
    ) => {
      const vecs = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const geo = trackGeo(createSculptedHairLock(vecs, radii, flattenZ, radSegs, tubSegs, false));
      const mesh = new THREE.Mesh(geo, hairMat);
      mesh.castShadow = castShadows;
      mesh.receiveShadow = castShadows;
      target.add(mesh);
      return mesh;
    };

    // Helper: lush, chunky, gracefully curved chibi reindeer antler with 3 plush rounded branches!
    const buildRoundedAntler = (
      side: -1 | 1,
      mat: THREE.Material,
      scale = 1.0
    ): THREE.Group => {
      const antler = new THREE.Group();
      const addBranch = (
        pts: Array<[number, number, number]>,
        rBase: number,
        rTip: number,
        tubSegs = 20
      ) => {
        const vecs = pts.map(([x, y, z]) => new THREE.Vector3(x * side * scale, y * scale, z * scale));
        const curve = new THREE.CatmullRomCurve3(vecs);
        const midR = (rBase + rTip) * 0.5 * scale;
        const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, tubSegs, midR, 14, false));
        const posAttr = tubeGeo.attributes.position;
        const ringVerts = 15;
        for (let i = 0; i <= tubSegs; i++) {
          const t = i / tubSegs;
          const c = curve.getPointAt(t);
          // Smooth plump swell along branch ending in soft velvety rounded tip
          const targetR = THREE.MathUtils.lerp(rBase, rTip, Math.pow(t, 0.78)) * scale;
          const sc = targetR / midR;
          for (let j = 0; j < ringVerts; j++) {
            const idx = i * ringVerts + j;
            posAttr.setXYZ(
              idx,
              c.x + (posAttr.getX(idx) - c.x) * sc,
              c.y + (posAttr.getY(idx) - c.y) * sc,
              c.z + (posAttr.getZ(idx) - c.z) * sc
            );
          }
        }
        tubeGeo.computeVertexNormals();
        const beam = new THREE.Mesh(tubeGeo, mat);
        beam.castShadow = castShadows;
        beam.receiveShadow = castShadows;
        antler.add(beam);

        const tipCap = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(rTip * scale * 1.03, 14, 12)),
          mat
        );
        tipCap.position.copy(vecs[vecs.length - 1]);
        tipCap.castShadow = castShadows;
        antler.add(tipCap);

        const baseCap = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(rBase * scale * 1.02, 12, 10)),
          mat
        );
        baseCap.position.copy(vecs[0]);
        antler.add(baseCap);
      };

      // Main bold sweeping beam curving gracefully up & wide outward
      addBranch(
        [
          [0.0, 0.0, 0.0],
          [0.036, 0.056, 0.010],
          [0.076, 0.128, 0.004],
          [0.104, 0.198, -0.010],
        ],
        0.029,
        0.022
      );
      // Forward/inner brow tine curving gently forward & up
      addBranch(
        [
          [0.028, 0.054, 0.010],
          [0.016, 0.108, 0.038],
          [0.018, 0.152, 0.050],
        ],
        0.020,
        0.017
      );
      // Sweeping outer crown tine
      addBranch(
        [
          [0.058, 0.098, 0.006],
          [0.112, 0.112, 0.004],
          [0.148, 0.144, -0.002],
        ],
        0.020,
        0.017
      );
      // Upper short inner fork tip for unmistakable storybook reindeer silhouette!
      addBranch(
        [
          [0.078, 0.142, 0.002],
          [0.068, 0.184, 0.016],
          [0.064, 0.212, 0.020],
        ],
        0.016,
        0.015
      );
      return antler;
    };

    // Helper: delicate 6-point icy-blue & pearl-white crystal snowflake hair clip!
    const buildSnowflakeClip = (): THREE.Group => {
      const clip = new THREE.Group();
      const iceMat = makeMat('#CFE9FF', 0.28, 0.12);
      const pearlMat = makeMat('#F8FCFF', 0.32, 0.10);
      const gemMat = makeMat('#7EC2F8', 0.18, 0.35);

      const armGeo = trackGeo(new THREE.BoxGeometry(0.011, 0.088, 0.010));
      const barbGeo = trackGeo(new THREE.BoxGeometry(0.0075, 0.028, 0.009));
      const tipGeo = trackGeo(new THREE.OctahedronGeometry(0.0085, 0));

      for (let i = 0; i < 6; i++) {
        const armGroup = new THREE.Group();
        armGroup.rotation.z = (i * Math.PI) / 3;

        const arm = new THREE.Mesh(armGeo, i % 2 === 0 ? pearlMat : iceMat);
        arm.position.y = 0.024;
        armGroup.add(arm);

        const tip = new THREE.Mesh(tipGeo, pearlMat);
        tip.position.y = 0.068;
        tip.scale.set(0.85, 1.25, 0.65);
        armGroup.add(tip);

        for (const sd of [-1, 1] as const) {
          const barb = new THREE.Mesh(barbGeo, iceMat);
          barb.position.set(sd * 0.010, 0.044, 0.001);
          barb.rotation.z = -sd * 0.78;
          armGroup.add(barb);
        }
        clip.add(armGroup);
      }

      // Raised layered pearl rosette + sparkling icy blue center gem
      const rosette = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.019, 0.022, 0.010, 6)), pearlMat);
      rosette.rotation.x = Math.PI * 0.5;
      rosette.position.z = 0.003;
      const gem = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.012, 12, 10)), gemMat);
      gem.scale.set(1, 1, 0.65);
      gem.position.z = 0.009;
      clip.add(rosette, gem);
      return clip;
    };

    if (isBoy) {
      // ---- ĐÔNG AN LÀNH (NAM): Ultra-fluffy layered wolf-cut cocoa hair + bold antlers + plaid deer ears ----
      // Wide fluffy layered M-sweep bangs matching the WINTER reference boy!
      // Primary soft-angled sweeping forelock (left-to-center swoop)
      addSmoothLock(
        [
          [0.012, 0.214, 0.130],
          [-0.026, 0.158, 0.184],
          [-0.066, 0.094, 0.196],
          [-0.056, 0.028, 0.186],
        ],
        [0.030, 0.062, 0.056, 0.032, 0.005],
        0.42
      );
      // Right sweeping layered bang pairing naturally with gentle forehead airiness
      addSmoothLock(
        [
          [0.008, 0.214, 0.130],
          [0.064, 0.158, 0.182],
          [0.106, 0.096, 0.188],
          [0.098, 0.030, 0.176],
        ],
        [0.028, 0.058, 0.052, 0.030, 0.005],
        0.42
      );
      // Light center feathery tuft curving diagonally so brow feels soft & natural (never stiff!)
      addSmoothLock(
        [
          [-0.004, 0.206, 0.148],
          [0.018, 0.138, 0.196],
          [0.004, 0.072, 0.200],
          [-0.018, 0.038, 0.194],
        ],
        [0.020, 0.038, 0.030, 0.006],
        0.38
      );
      // Fluffy outer curtain sweeps framing temples + generous layered wolf-cut volume!
      for (const side of [-1, 1] as const) {
        // Crown side-lift fluff layer breaking up round helmet silhouette
        addSmoothLock(
          [
            [side * 0.018, 0.238, 0.055],
            [side * 0.106, 0.212, 0.096],
            [side * 0.178, 0.146, 0.098],
          ],
          [0.026, 0.052, 0.042, 0.010],
          0.52
        );
        // Outer forehead curtain wing
        addSmoothLock(
          [
            [side * 0.064, 0.198, 0.118],
            [side * 0.152, 0.132, 0.148],
            [side * 0.198, 0.048, 0.128],
            [side * 0.180, -0.028, 0.112],
          ],
          [0.028, 0.054, 0.050, 0.032, 0.006],
          0.50
        );
        // Mid cheek wolf-cut flare (softly sweeping out beneath ears!)
        addSmoothLock(
          [
            [side * 0.158, 0.096, 0.048],
            [side * 0.222, 0.012, 0.040],
            [side * 0.238, -0.060, 0.024],
            [side * 0.198, -0.112, 0.016],
          ],
          [0.030, 0.052, 0.046, 0.026, 0.006],
          0.56
        );
        // Lower feathery side wolf layer kept cleanly along jaw sides (no patchy lumps behind neck!)
        addSmoothLock(
          [
            [side * 0.160, -0.014, 0.008],
            [side * 0.194, -0.104, -0.010],
            [side * 0.200, -0.172, -0.020],
          ],
          [0.032, 0.044, 0.022, 0.005],
          0.56
        );
      }
      // Subtle fluffy crown top tuft
      addSmoothLock(
        [
          [-0.018, 0.222, -0.020],
          [0.012, 0.272, 0.028],
          [0.048, 0.264, 0.058],
        ],
        [0.026, 0.038, 0.010],
        0.64
      );

      // Bold, plump, sweeping cocoa-brown reindeer antlers!
      const antlerMat = makeMat('#7B5D42', 0.88);
      for (const side of [-1, 1] as const) {
        const antler = buildRoundedAntler(side, antlerMat, 1.12);
        antler.position.set(side * 0.094, 0.208, 0.012);
        antler.rotation.z = -side * 0.18;
        antler.rotation.x = 0.08;
        group.add(antler);
      }

      // Larger plush horizontal deer ears with crisp sage/cream plaid inner lining!
      const earOuterMat = makeMat('#86684C', 0.88);
      const earPlaidTex = createDeerEarPlaidTexture(maxAnisotropy);
      if (trackTex) trackTex(earPlaidTex);
      const earInnerMat = trackMat
        ? trackMat(new THREE.MeshStandardMaterial({ map: earPlaidTex, roughness: 0.90, metalness: 0.0 }))
        : new THREE.MeshStandardMaterial({ map: earPlaidTex, roughness: 0.90, metalness: 0.0 });

      const earOuterShape = new THREE.Shape();
      earOuterShape.moveTo(0, -0.034);
      earOuterShape.quadraticCurveTo(0.068, -0.058, 0.136, 0.002);
      earOuterShape.quadraticCurveTo(0.072, 0.054, 0, 0.034);
      earOuterShape.closePath();
      const earOuterGeo = trackGeo(
        new THREE.ExtrudeGeometry(earOuterShape, {
          depth: 0.020,
          bevelEnabled: true,
          bevelSize: 0.007,
          bevelThickness: 0.008,
          bevelSegments: 2,
        })
      );
      earOuterGeo.translate(0, 0, -0.010);

      const earInnerShape = new THREE.Shape();
      earInnerShape.moveTo(0.016, -0.022);
      earInnerShape.quadraticCurveTo(0.064, -0.038, 0.112, 0.002);
      earInnerShape.quadraticCurveTo(0.066, 0.036, 0.016, 0.022);
      earInnerShape.closePath();
      const earInnerGeo = trackGeo(
        new THREE.ExtrudeGeometry(earInnerShape, {
          depth: 0.009,
          bevelEnabled: true,
          bevelSize: 0.003,
          bevelThickness: 0.003,
          bevelSegments: 1,
        })
      );
      earInnerGeo.translate(0, 0, 0.008);

      for (const side of [-1, 1] as const) {
        const earGrp = new THREE.Group();
        earGrp.position.set(side * 0.194, 0.136, 0.008);
        earGrp.rotation.y = side === 1 ? 0.16 : Math.PI - 0.16;
        earGrp.rotation.z = side === 1 ? -0.08 : 0.08;
        const outer = new THREE.Mesh(earOuterGeo, earOuterMat);
        outer.castShadow = castShadows;
        const inner = new THREE.Mesh(earInnerGeo, earInnerMat);
        if (side === -1) {
          inner.position.z = -0.025;
        }
        earGrp.add(outer, inner);
        group.add(earGrp);
      }
    } else {
      // ---- ĐÔNG AN LÀNH (NỮ): Airy wide bangs + silky low twin tails + zero-clip headband + bold cream antlers + snowflake clip ----
      // Wide, airy, soft side-swept anime bangs spanning smoothly across forehead (ZERO pinched middle slit!)
      const bangStrands: Array<{
        pts: Array<[number, number, number]>;
        radii: number[];
        flatZ: number;
      }> = [
        // Graceful left-to-right overlapping brow fringe (soft asymmetrical anime sweep!)
        {
          pts: [
            [-0.088, 0.214, 0.128],
            [-0.128, 0.156, 0.164],
            [-0.148, 0.092, 0.166],
            [-0.138, 0.042, 0.152],
          ],
          radii: [0.028, 0.052, 0.048, 0.028, 0.006],
          flatZ: 0.36,
        },
        {
          pts: [
            [-0.036, 0.218, 0.134],
            [-0.068, 0.162, 0.180],
            [-0.086, 0.104, 0.190],
            [-0.072, 0.062, 0.182],
          ],
          radii: [0.028, 0.048, 0.042, 0.024, 0.006],
          flatZ: 0.34,
        },
        {
          pts: [
            [-0.008, 0.220, 0.138],
            [0.004, 0.164, 0.188],
            [0.018, 0.108, 0.198],
            [0.032, 0.068, 0.190],
          ],
          radii: [0.026, 0.044, 0.038, 0.022, 0.006],
          flatZ: 0.34,
        },
        {
          pts: [
            [0.038, 0.218, 0.134],
            [0.076, 0.162, 0.180],
            [0.098, 0.104, 0.188],
            [0.088, 0.060, 0.178],
          ],
          radii: [0.028, 0.048, 0.042, 0.024, 0.006],
          flatZ: 0.34,
        },
        {
          pts: [
            [0.086, 0.214, 0.128],
            [0.128, 0.156, 0.164],
            [0.148, 0.092, 0.166],
            [0.138, 0.042, 0.152],
          ],
          radii: [0.028, 0.052, 0.048, 0.028, 0.006],
          flatZ: 0.36,
        },
      ];
      for (const b of bangStrands) {
        addSmoothLock(b.pts, b.radii, b.flatZ, 14, 20);
      }

      // Smooth face-framing cheek locks hugging smoothly below chin (symmetric, soft, plush)
      for (const side of [-1, 1] as const) {
        addSmoothLock(
          [
            [side * 0.146, 0.126, 0.108],
            [side * 0.204, 0.012, 0.104],
            [side * 0.208, -0.104, 0.088],
            [side * 0.176, -0.188, 0.074],
          ],
          [0.030, 0.054, 0.050, 0.034, 0.007],
          0.54
        );
        // Secondary outer cheek fluff curving softly past ear
        addSmoothLock(
          [
            [side * 0.172, 0.076, 0.024],
            [side * 0.224, -0.026, 0.018],
            [side * 0.212, -0.122, 0.012],
          ],
          [0.028, 0.044, 0.026, 0.006],
          0.58
        );
      }

      // Soft airy ahoge curl on crown top-left like the WINTER reference!
      addSmoothLock(
        [
          [-0.042, 0.256, 0.020],
          [-0.092, 0.296, 0.024],
          [-0.126, 0.278, 0.030],
        ],
        [0.015, 0.016, 0.004],
        0.72,
        10,
        14
      );

      // Cute cozy twin bubble braids tucked naturally behind both ears (smooth rounded back dome, ZERO alien shelf!)
      const bandMat = makeMat('#7B5D44', 0.90);
      const buildBubbleTwinTail = (side: -1 | 1): THREE.Group => {
        const pt = new THREE.Group();
        pt.position.set(side * 0.168, 0.016, -0.046);

        // Root velvet hair-tie ring seating braid seamlessly against side dome
        const rootTie = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.050, 0.015, 10, 18)),
          bandMat
        );
        rootTie.position.set(side * 0.012, -0.012, 0.004);
        rootTie.rotation.x = Math.PI * 0.44;
        rootTie.rotation.y = side * 0.34;
        rootTie.castShadow = castShadows;
        pt.add(rootTie);

        // Soft graduated plush bubble puffs overlapping snugly for a sweet rounded chibi silhouette
        const bubbles: Array<{
          x: number;
          y: number;
          z: number;
          r: number;
          sx: number;
          sy: number;
          sz: number;
          tie?: boolean;
        }> = [
          { x: side * 0.026, y: -0.054, z: 0.006, r: 0.072, sx: 1.04, sy: 0.98, sz: 0.98, tie: true },
          { x: side * 0.052, y: -0.156, z: 0.014, r: 0.068, sx: 1.02, sy: 0.96, sz: 0.98, tie: true },
          { x: side * 0.068, y: -0.252, z: 0.024, r: 0.058, sx: 0.98, sy: 0.96, sz: 0.96, tie: true },
          { x: side * 0.070, y: -0.332, z: 0.032, r: 0.044, sx: 0.96, sy: 1.06, sz: 0.95 },
        ];

        bubbles.forEach((b, idx) => {
          const puff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(b.r, 18, 16)), hairMat);
          puff.position.set(b.x, b.y, b.z);
          puff.scale.set(b.sx, b.sy, b.sz);
          puff.castShadow = castShadows;
          puff.receiveShadow = castShadows;
          pt.add(puff);

          if (b.tie) {
            const nextB = bubbles[idx + 1];
            const midTie = new THREE.Mesh(
              trackGeo(new THREE.TorusGeometry(nextB.r * 0.62, 0.011, 8, 16)),
              bandMat
            );
            midTie.position.set((b.x + nextB.x) * 0.5, (b.y + nextB.y) * 0.5 + 0.006, (b.z + nextB.z) * 0.5);
            midTie.rotation.x = Math.PI * 0.5;
            midTie.rotation.y = side * 0.14;
            midTie.castShadow = castShadows;
            pt.add(midTie);
          }
        });

        // Soft tapered tip wisp rounding the bottom bubble cleanly
        const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.064, 14)), hairMat);
        tip.position.set(side * 0.068, -0.386, 0.036);
        tip.rotation.x = Math.PI - 0.10;
        tip.rotation.z = side * 0.06;
        tip.castShadow = castShadows;
        pt.add(tip);

        return pt;
      };
      pigtailLeft = buildBubbleTwinTail(-1);
      pigtailRight = buildBubbleTwinTail(1);
      group.add(pigtailLeft, pigtailRight);

      // Zero-clipping fluffy ribbed brown knit headband evaluated cleanly OUTSIDE hair dome with ends tucked smoothly behind ears!
      const bandPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const ang = THREE.MathUtils.lerp(-Math.PI * 0.56, Math.PI * 0.56, t);
        const theta = Math.abs(ang);
        const phi = ang >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        // Tuck ends gently inward near temples so headband never floats abruptly off the side!
        const endTuck = Math.pow(Math.max(0, (theta - Math.PI * 0.36) / (Math.PI * 0.20)), 2) * 0.022;
        const surf = evalHeadSurface(theta, phi, headRadius, 0.048 - endTuck, 0.044);
        surf.z = -0.020 * Math.cos(theta * 0.5) - 0.012;
        bandPts.push(surf);
      }
      const bandCurve = new THREE.CatmullRomCurve3(bandPts);
      const bandGeo = trackGeo(new THREE.TubeGeometry(bandCurve, 34, 0.022, 14, false));
      const bandMesh = new THREE.Mesh(bandGeo, bandMat);
      bandMesh.castShadow = castShadows;
      bandMesh.receiveShadow = castShadows;
      group.add(bandMesh);

      // Bold, plump, sweeping cream-oat reindeer antlers sprouting cleanly from the brown headband!
      const creamAntlerMat = makeMat('#DDD0BE', 0.90);
      for (const side of [-1, 1] as const) {
        const antler = buildRoundedAntler(side, creamAntlerMat, 1.06);
        antler.position.set(side * 0.104, 0.256, -0.008);
        antler.rotation.z = -side * 0.20;
        antler.rotation.x = 0.06;
        group.add(antler);
      }

      // Cute icy-blue & pearl-white crystal Snowflake Hair Clip mounted right on front-left temple!
      const snowflake = buildSnowflakeClip();
      snowflake.position.set(-0.156, 0.152, 0.166);
      snowflake.rotation.set(-0.22, -0.58, 0.18);
      snowflake.scale.setScalar(0.95);
      group.add(snowflake);
    }
  } else if (style === 'handsome-boy') {
    // ---- BOY ĐIỂN TRAI: Silky layered slate-grey wolf-curtain hair (refined flat-ribbon tapered locks, zero clay!) ----
    const addSilkLock = (
      pts: Array<[number, number, number]>,
      radii: number[],
      flattenZ = 0.40,
      radSegs = 14,
      tubSegs = 26
    ) => {
      const vecs = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const geo = trackGeo(createSculptedHairLock(vecs, radii, flattenZ, radSegs, tubSegs, false));
      const mesh = new THREE.Mesh(geo, hairMat);
      mesh.castShadow = castShadows;
      mesh.receiveShadow = castShadows;
      group.add(mesh);
      return mesh;
    };

    // 1. Iconic graceful ahoge cowlick emerging seamlessly from center-top crown
    addSilkLock(
      [
        [0.004, 0.242, 0.028],
        [-0.032, 0.304, 0.022],
        [0.018, 0.340, 0.008],
        [0.084, 0.320, -0.008],
      ],
      [0.024, 0.026, 0.017, 0.003],
      0.54,
      12,
      24
    );

    // 2. Sculpted parted curtain-wing bangs (sleek ribbon layers tapering to crisp fine tips!)
    // Thick sweeping LEFT front wing (viewer's left) framing brow gracefully
    addSilkLock(
      [
        [0.028, 0.224, 0.122],
        [-0.056, 0.188, 0.186],
        [-0.118, 0.124, 0.194],
        [-0.144, 0.058, 0.172],
      ],
      [0.032, 0.054, 0.042, 0.005],
      0.32
    );
    // Outer feathered left temple framing wing
    addSilkLock(
      [
        [-0.056, 0.214, 0.128],
        [-0.138, 0.156, 0.172],
        [-0.182, 0.082, 0.158],
        [-0.190, 0.012, 0.130],
      ],
      [0.030, 0.048, 0.036, 0.005],
      0.38
    );
    // Airy S-curved center dipping forelock right between eyes (signature look from reference!)
    addSilkLock(
      [
        [0.032, 0.220, 0.146],
        [0.018, 0.164, 0.198],
        [0.002, 0.106, 0.206],
        [0.020, 0.060, 0.192],
      ],
      [0.022, 0.034, 0.024, 0.004],
      0.30
    );
    // Delicate secondary right-center wispy strand overlapping brow slightly
    addSilkLock(
      [
        [0.044, 0.224, 0.136],
        [0.068, 0.162, 0.192],
        [0.064, 0.098, 0.198],
        [0.048, 0.058, 0.188],
      ],
      [0.020, 0.032, 0.022, 0.004],
      0.30
    );
    // Sweeping RIGHT front curtain wing curving cleanly outward across forehead
    addSilkLock(
      [
        [0.036, 0.228, 0.118],
        [0.108, 0.184, 0.178],
        [0.152, 0.114, 0.182],
        [0.162, 0.048, 0.158],
      ],
      [0.032, 0.052, 0.040, 0.005],
      0.34
    );
    // Outer soft layered right temple lock
    addSilkLock(
      [
        [0.104, 0.212, 0.108],
        [0.168, 0.146, 0.148],
        [0.198, 0.066, 0.128],
        [0.196, -0.006, 0.104],
      ],
      [0.028, 0.046, 0.034, 0.005],
      0.40
    );

    // Sides, temples, ears, and feathered wolf-tail nape are sculpted cleanly on the unified helmet
    // above so there are zero patchy lumps, seams, or floating mid-head stubs from any angle!
  } else if (style === 'red-nose-reindeer') {
    const makeMat = (color: string, roughness = 0.82, metalness = 0.0, emissive = '#000000', emissiveIntensity = 0) =>
      trackMat
        ? trackMat(
            new THREE.MeshStandardMaterial({
              color,
              roughness,
              metalness,
              emissive,
              emissiveIntensity,
            })
          )
        : new THREE.MeshStandardMaterial({
            color,
            roughness,
            metalness,
            emissive,
            emissiveIntensity,
          });

    const addBobLock = (
      pts: Array<[number, number, number]>,
      radii: number[],
      flattenZ = 0.52,
      radSegs = 14,
      tubSegs = 22
    ) => {
      const vecs = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const geo = trackGeo(createSculptedHairLock(vecs, radii, flattenZ, radSegs, tubSegs, false));
      const mesh = new THREE.Mesh(geo, hairMat);
      mesh.castShadow = castShadows;
      mesh.receiveShadow = castShadows;
      group.add(mesh);
      return mesh;
    };

    // --- 1. Center-parted fluffy medium bob framing cheeks & flipping subtly outward at jaw ---
    for (const side of [-1, 1] as const) {
      // Primary soft center-parted front drape framing brow & cheekbone
      addBobLock(
        [
          [side * 0.018, 0.214, 0.132],
          [side * 0.092, 0.168, 0.172],
          [side * 0.164, 0.088, 0.166],
          [side * 0.200, -0.022, 0.132],
          [side * 0.216, -0.136, 0.094],
        ],
        [0.032, 0.060, 0.064, 0.058, 0.038, 0.010],
        0.52
      );
      // Inner brow-framing soft curtain strand curving gracefully outward
      addBobLock(
        [
          [side * 0.012, 0.206, 0.146],
          [side * 0.068, 0.156, 0.190],
          [side * 0.122, 0.082, 0.192],
          [side * 0.148, 0.012, 0.172],
        ],
        [0.022, 0.044, 0.042, 0.024, 0.006],
        0.40
      );
      // Thick mid-cheek bob volume flaring gently outward past the jawline
      addBobLock(
        [
          [side * 0.118, 0.164, 0.082],
          [side * 0.204, 0.068, 0.072],
          [side * 0.242, -0.048, 0.052],
          [side * 0.238, -0.156, 0.032],
          [side * 0.208, -0.196, 0.026],
        ],
        [0.038, 0.064, 0.068, 0.056, 0.036, 0.012],
        0.60
      );
      // Outer subtle wispy flip strand just behind jaw
      addBobLock(
        [
          [side * 0.168, 0.078, 0.004],
          [side * 0.228, -0.032, -0.010],
          [side * 0.246, -0.140, -0.020],
          [side * 0.268, -0.188, -0.022],
        ],
        [0.034, 0.054, 0.044, 0.022, 0.006],
        0.60
      );
      // Back-side bob panel connecting cleanly into the rear nape
      addBobLock(
        [
          [side * 0.132, 0.106, -0.098],
          [side * 0.186, -0.018, -0.132],
          [side * 0.204, -0.134, -0.138],
          [side * 0.182, -0.198, -0.128],
        ],
        [0.048, 0.072, 0.068, 0.048, 0.016],
        0.68
      );
    }
    // Center rear bob fullness reaching smoothly down to the nape
    for (const bx of [-0.095, 0, 0.095]) {
      addBobLock(
        [
          [bx * 0.72, 0.088, -0.148],
          [bx, -0.034, -0.184],
          [bx * 1.06, -0.152, -0.180],
          [bx * 1.08, -0.206, -0.166],
        ],
        [0.058, 0.076, 0.070, 0.044, 0.014],
        0.66
      );
    }

    // --- 2. Festive Red & Dark-Rim Headband + Fluffy White Snow-Fur Trim + Holly Green Patch ---
    const redBandMat = makeMat('#D91A20', 0.62, 0.04);
    const darkRimMat = makeMat('#1C1918', 0.78, 0.05);
    const whiteFluffMat = makeMat('#F3F6FB', 0.90, 0.0);
    const frostShadeFluffMat = makeMat('#D7E3F0', 0.92, 0.0);
    const hollyGreenMat = makeMat('#1A6F38', 0.72, 0.02);

    // Center bright red Christmas arc resting snugly across crown behind center part
    const redArcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.155, 0.194, 0.072),
      new THREE.Vector3(-0.088, 0.252, 0.088),
      new THREE.Vector3(0.0, 0.268, 0.092),
      new THREE.Vector3(0.088, 0.252, 0.088),
      new THREE.Vector3(0.155, 0.194, 0.072),
    ]);
    const redArc = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(redArcCurve, 26, 0.026, 12, false)),
      redBandMat
    );
    redArc.scale.set(1.0, 0.84, 1.35);
    redArc.position.set(0, 0.026, -0.026);
    redArc.castShadow = castShadows;
    group.add(redArc);

    // Dark velvet inner band rim hugging right below the red arc (exact match to photo!)
    const darkArcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.150, 0.178, 0.082),
      new THREE.Vector3(-0.084, 0.236, 0.098),
      new THREE.Vector3(0.0, 0.250, 0.102),
      new THREE.Vector3(0.084, 0.236, 0.098),
      new THREE.Vector3(0.150, 0.178, 0.082),
    ]);
    const darkArc = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(darkArcCurve, 24, 0.015, 10, false)),
      darkRimMat
    );
    darkArc.scale.set(1.0, 0.78, 1.15);
    darkArc.position.set(0, 0.022, -0.018);
    group.add(darkArc);

    // Thick layered fluffy white fur puffs framing both sides of the hair band!
    const puffGeo = trackGeo(new THREE.SphereGeometry(0.026, 10, 8));
    for (const side of [-1, 1] as const) {
      const puffPts: Array<[number, number, number, number, number]> = [
        [0.068, 0.244, 0.072, 1.35, 1.0],
        [0.104, 0.228, 0.084, 1.48, 1.05],
        [0.136, 0.204, 0.094, 1.52, 1.12],
        [0.168, 0.174, 0.098, 1.50, 1.08],
        [0.194, 0.138, 0.096, 1.42, 1.05],
        [0.212, 0.098, 0.090, 1.32, 0.98],
        [0.220, 0.060, 0.078, 1.16, 0.90],
        // Back filler puffs so fur cuff wraps cleanly in 360°
        [0.118, 0.224, 0.032, 1.40, 1.0],
        [0.162, 0.184, 0.030, 1.36, 1.0],
        [0.196, 0.134, 0.028, 1.28, 0.96],
      ];
      puffPts.forEach(([px, py, pz, sx, sy], idx) => {
        const puff = new THREE.Mesh(
          puffGeo,
          idx % 3 === 1 ? frostShadeFluffMat : whiteFluffMat
        );
        puff.position.set(side * px, py, pz);
        puff.scale.set(sx, sy, 1.18);
        puff.rotation.z = side * (-0.52 + idx * 0.04);
        puff.castShadow = castShadows;
        group.add(puff);
      });
    }

    // Holly-green accent patch peeking beside the right-side (viewer's right, +X) fluffy cuff!
    const hollyLeaf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.058, 0.048, 0.046)),
      hollyGreenMat
    );
    hollyLeaf.position.set(0.188, 0.168, 0.064);
    hollyLeaf.rotation.set(0.24, -0.36, -0.52);
    hollyLeaf.castShadow = castShadows;
    group.add(hollyLeaf);

    // --- 3. Sculpted Brown Reindeer Ears + Gold Hoop Earring on viewer's right (+X) ear ---
    const earDarkMat = makeMat('#4A301F', 0.88);
    const earInnerMat = makeMat('#BD9870', 0.86);
    const goldMat = makeMat('#F0BE38', 0.18, 0.92);

    const deerEarShape = new THREE.Shape();
    deerEarShape.moveTo(0, -0.028);
    deerEarShape.quadraticCurveTo(0.072, -0.046, 0.156, 0.012);
    deerEarShape.quadraticCurveTo(0.076, 0.048, 0, 0.032);
    deerEarShape.closePath();
    const deerEarOuterGeo = trackGeo(
      new THREE.ExtrudeGeometry(deerEarShape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
      })
    );
    deerEarOuterGeo.translate(0, 0, -0.009);

    const deerEarInnerShape = new THREE.Shape();
    deerEarInnerShape.moveTo(0.016, -0.016);
    deerEarInnerShape.quadraticCurveTo(0.070, -0.028, 0.128, 0.008);
    deerEarInnerShape.quadraticCurveTo(0.070, 0.028, 0.016, 0.018);
    deerEarInnerShape.closePath();
    const deerEarInnerGeo = trackGeo(
      new THREE.ExtrudeGeometry(deerEarInnerShape, {
        depth: 0.008,
        bevelEnabled: true,
        bevelSize: 0.003,
        bevelThickness: 0.003,
        bevelSegments: 1,
      })
    );
    deerEarInnerGeo.translate(0, 0, 0.009);

    for (const side of [-1, 1] as const) {
      const earGrp = new THREE.Group();
      earGrp.position.set(side * 0.194, 0.132, 0.018);
      earGrp.rotation.y = side === 1 ? -0.14 : Math.PI + 0.14;
      earGrp.rotation.z = side === 1 ? -0.06 : 0.06;
      const outer = new THREE.Mesh(deerEarOuterGeo, earDarkMat);
      outer.castShadow = castShadows;
      const inner = new THREE.Mesh(deerEarInnerGeo, earInnerMat);
      if (side === -1) inner.position.z = -0.025;
      earGrp.add(outer, inner);

      // Gold hoop earring hanging on viewer's right ear (exact match to photo!)
      if (side === 1) {
        const hoop = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.024, 0.0052, 10, 20)),
          goldMat
        );
        hoop.position.set(0.118, -0.026, 0.006);
        hoop.rotation.y = 0.25;
        earGrp.add(hoop);
      }
      group.add(earGrp);
    }

    // --- 4. Tall Multi-Tined Natural Wood-Brown Reindeer Antlers (sharp graceful curves!) ---
    const antlerDarkMat = makeMat('#5E2D13', 0.72, 0.04);
    const antlerWarmMat = makeMat('#8B4A1E', 0.64, 0.05);

    const buildSharpAntler = (side: -1 | 1): THREE.Group => {
      const antler = new THREE.Group();
      const addTaperedTine = (
        pts: Array<[number, number, number]>,
        rBase: number,
        rTip: number,
        mat: THREE.Material,
        tubSegs = 20
      ) => {
        const vecs = pts.map(([x, y, z]) => new THREE.Vector3(x * side, y, z));
        const curve = new THREE.CatmullRomCurve3(vecs);
        const midR = Math.max(0.004, (rBase + rTip) * 0.5);
        const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, tubSegs, midR, 12, false));
        const pAttr = tubeGeo.attributes.position;
        const ringVerts = 13;
        for (let i = 0; i <= tubSegs; i++) {
          const t = i / tubSegs;
          const c = curve.getPointAt(t);
          // Smooth natural taper ending in crisp antler point
          const targetR = THREE.MathUtils.lerp(rBase, rTip, Math.pow(t, 0.85));
          const sc = targetR / midR;
          for (let j = 0; j < ringVerts; j++) {
            const idx = i * ringVerts + j;
            pAttr.setXYZ(
              idx,
              c.x + (pAttr.getX(idx) - c.x) * sc,
              c.y + (pAttr.getY(idx) - c.y) * sc,
              c.z + (pAttr.getZ(idx) - c.z) * sc
            );
          }
        }
        tubeGeo.computeVertexNormals();
        const mesh = new THREE.Mesh(tubeGeo, mat);
        mesh.castShadow = castShadows;
        mesh.receiveShadow = castShadows;
        antler.add(mesh);

        // Crisp pointed tip cone seamlessly aligned with final segment tangent
        const endPt = vecs[vecs.length - 1];
        const tan = curve.getTangentAt(1.0).normalize();
        const tipCone = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(rTip * 1.05, rTip * 3.8, 10)),
          mat
        );
        tipCone.position.copy(endPt).addScaledVector(tan, rTip * 1.6);
        tipCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
        antler.add(tipCone);
      };

      // Main dramatic sweeping outer beam rising sharply upward
      addTaperedTine(
        [
          [0.0, 0.0, 0.0],
          [0.052, 0.088, 0.014],
          [0.145, 0.172, 0.010],
          [0.176, 0.285, -0.008],
          [0.132, 0.388, -0.024],
        ],
        0.026,
        0.007,
        antlerDarkMat,
        24
      );
      // Lower inner brow spur jutting cleanly up-inward
      addTaperedTine(
        [
          [0.024, 0.052, 0.012],
          [0.004, 0.098, 0.028],
          [-0.008, 0.138, 0.036],
        ],
        0.015,
        0.005,
        antlerWarmMat,
        12
      );
      // Mid-upper tall vertical inner prong (matching dramatic twin silhouette!)
      addTaperedTine(
        [
          [0.122, 0.156, 0.010],
          [0.096, 0.252, 0.022],
          [0.068, 0.348, 0.018],
        ],
        0.017,
        0.005,
        antlerWarmMat,
        16
      );
      // Outer lower curved fork sweeping up outside the main beam
      addTaperedTine(
        [
          [0.142, 0.172, 0.008],
          [0.214, 0.208, -0.004],
          [0.236, 0.308, -0.018],
          [0.212, 0.376, -0.028],
        ],
        0.015,
        0.005,
        antlerWarmMat,
        18
      );
      // Small rear secondary crown tine
      addTaperedTine(
        [
          [0.164, 0.242, -0.002],
          [0.194, 0.296, -0.022],
          [0.190, 0.342, -0.034],
        ],
        0.012,
        0.004,
        antlerDarkMat,
        12
      );
      return antler;
    };

    for (const side of [-1, 1] as const) {
      const antler = buildSharpAntler(side);
      antler.position.set(side * 0.088, 0.204, 0.024);
      antler.rotation.z = -side * 0.08;
      antler.rotation.x = 0.08;
      group.add(antler);
    }

    // --- 5. Crisp Luminous 6-Pointed Crystalline White Snowflakes attached to Antlers ---
    const snowMat = makeMat('#FFFFFF', 0.20, 0.05, '#E4F4FF', 0.55);
    const buildCrispSnowflake = (scale: number): THREE.Group => {
      const sf = new THREE.Group();
      const armGeo = trackGeo(new THREE.BoxGeometry(0.0085 * scale, 0.118 * scale, 0.006 * scale));
      const barbGeo = trackGeo(new THREE.BoxGeometry(0.0058 * scale, 0.036 * scale, 0.0055 * scale));
      const tinyBarbGeo = trackGeo(new THREE.BoxGeometry(0.0048 * scale, 0.022 * scale, 0.005 * scale));
      for (let i = 0; i < 6; i++) {
        const armGrp = new THREE.Group();
        armGrp.rotation.z = (i * Math.PI) / 3;
        const arm = new THREE.Mesh(armGeo, snowMat);
        armGrp.add(arm);
        for (const sd of [-1, 1] as const) {
          const b1 = new THREE.Mesh(barbGeo, snowMat);
          b1.position.set(sd * 0.013 * scale, 0.030 * scale, 0);
          b1.rotation.z = -sd * 0.78;
          const b2 = new THREE.Mesh(tinyBarbGeo, snowMat);
          b2.position.set(sd * 0.009 * scale, 0.048 * scale, 0);
          b2.rotation.z = -sd * 0.78;
          armGrp.add(b1, b2);
        }
        sf.add(armGrp);
      }
      const core = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.011 * scale, 0)),
        snowMat
      );
      core.scale.set(1, 1, 0.5);
      sf.add(core);
      return sf;
    };

    // Exact snowflake placement matching image_70c008e2.png:
    // 1. Large snowflake on viewer's left lower antler fork
    const sfLeftMain = buildCrispSnowflake(1.10);
    sfLeftMain.position.set(-0.156, 0.342, 0.072);
    sfLeftMain.rotation.set(0.08, 0.14, 0.28);
    group.add(sfLeftMain);

    // 2. Small snowflake higher on viewer's left antler prong
    const sfLeftUpper = buildCrispSnowflake(0.56);
    sfLeftUpper.position.set(-0.244, 0.456, 0.046);
    sfLeftUpper.rotation.set(0.05, 0.10, -0.18);
    group.add(sfLeftUpper);

    // 3. Medium snowflake on viewer's right antler mid branch
    const sfRightMain = buildCrispSnowflake(0.84);
    sfRightMain.position.set(0.232, 0.394, 0.058);
    sfRightMain.rotation.set(0.06, -0.14, 0.15);
    group.add(sfRightMain);
  }

  return { group, pigtailLeft, pigtailRight };
}
