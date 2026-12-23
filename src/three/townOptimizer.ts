import * as THREE from 'three';

export type TownQualityPreference = 'auto' | 'low' | 'high';

const QUALITY_STORAGE_KEY = 'ava_town_quality_v1';

export function getTownQualityPreference(): TownQualityPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const val = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    if (val === 'low' || val === 'high' || val === 'auto') return val;
  } catch {
    // Ignore storage errors in private mode
  }
  return 'auto';
}

export function setTownQualityPreference(pref: TownQualityPreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUALITY_STORAGE_KEY, pref);
  } catch {
    // Ignore storage errors
  }
}

export interface BatchEntry {
  geo: THREE.BufferGeometry;
  matWorld: THREE.Matrix4;
  srcMesh: THREE.Mesh;
}

export interface SpatialChunkRecord {
  group: THREE.Group;
  centerX: number;
  centerZ: number;
  radius: number;
  meshes: THREE.Mesh[];
}

export interface SpatialChunkSystem {
  root: THREE.Group;
  chunks: SpatialChunkRecord[];
  updateVisibility: (
    focusX: number,
    focusZ: number,
    camX: number,
    camZ: number,
    frustum?: THREE.Frustum,
    maxDrawDistOverride?: number
  ) => void;
  dispose: () => void;
}

function getMatSig(mat: THREE.Material): string {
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

/**
 * Merges static geometries while PRESERVING vertex indexing whenever possible!
 * Compared to unrolling triangles, this reduces vertex RAM/VRAM usage by ~55-70%
 * and cuts GPU vertex-shader invocations massively on 2GB RAM devices.
 */
function mergeIndexedBatchEntries(
  entries: BatchEntry[],
  rootInv: THREE.Matrix4
): THREE.BufferGeometry | null {
  if (entries.length === 0) return null;

  let totalVerts = 0;
  let totalIndices = 0;
  let hasUv = true;

  for (let i = 0; i < entries.length; i++) {
    const g = entries[i].geo;
    const pos = g.attributes.position;
    if (!pos) continue;
    totalVerts += pos.count;
    totalIndices += g.index ? g.index.count : pos.count;
    if (!g.attributes.uv) hasUv = false;
  }
  if (totalVerts === 0 || totalIndices === 0) return null;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  const useUint32 = totalVerts > 65535;
  const indices = useUint32 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  const relMat = new THREE.Matrix4();
  const nMat = new THREE.Matrix3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  let vertOffset = 0;
  let idxOffset = 0;

  for (let ei = 0; ei < entries.length; ei++) {
    const g = entries[ei].geo;
    const pos = g.attributes.position;
    if (!pos) continue;
    if (!g.attributes.normal) g.computeVertexNormals();
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const idx = g.index;
    const vCount = pos.count;

    relMat.multiplyMatrices(rootInv, entries[ei].matWorld);
    nMat.getNormalMatrix(relMat);

    for (let i = 0; i < vCount; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(relMat);
      n.fromBufferAttribute(norm, i).applyMatrix3(nMat).normalize();
      const o3 = (vertOffset + i) * 3;
      positions[o3] = v.x;
      positions[o3 + 1] = v.y;
      positions[o3 + 2] = v.z;
      normals[o3] = n.x;
      normals[o3 + 1] = n.y;
      normals[o3 + 2] = n.z;
      if (uvs && uv) {
        const o2 = (vertOffset + i) * 2;
        uvs[o2] = uv.getX(i);
        uvs[o2 + 1] = uv.getY(i);
      }
    }

    if (idx) {
      const iCount = idx.count;
      for (let i = 0; i < iCount; i++) {
        indices[idxOffset + i] = idx.getX(i) + vertOffset;
      }
      idxOffset += iCount;
    } else {
      for (let i = 0; i < vCount; i++) {
        indices[idxOffset + i] = i + vertOffset;
      }
      idxOffset += vCount;
    }

    vertOffset += vCount;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Spatial Grid Chunk Batcher:
 * Splits static meshes across the entire town into 16m x 16m world-space chunks
 * so Three.js frustum-culls every chunk off-screen AND distance-culls far chunks!
 * Also safely disposes unmerged source geometries not used elsewhere.
 */
export function buildSpatialChunkedBatches(
  meshes: THREE.Mesh[],
  sharedMatPool: Map<string, THREE.Material>,
  preserveRefRoot: THREE.Object3D,
  skipSet: Set<THREE.Object3D>,
  chunkSize = 16,
  lowEndMode = false
): SpatialChunkSystem {
  const root = new THREE.Group();
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();
  const tmpCenter = new THREE.Vector3();

  type Bucket = {
    mat: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    entries: BatchEntry[];
  };

  // Chunk key -> matKey -> Bucket
  const chunkBuckets = new Map<string, { cx: number; cz: number; isGlobal: boolean; buckets: Map<string, Bucket> }>();
  const sourceGeosToMaybeDispose = new Set<THREE.BufferGeometry>();

  for (let i = 0; i < meshes.length; i++) {
    const obj = meshes[i];
    if (Array.isArray(obj.material)) continue;
    if (obj.material.transparent && obj.material.opacity === 0) continue;

    obj.updateMatrixWorld(true);
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    if (!obj.geometry.boundingBox) continue;

    tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
    tmpBox.getSize(tmpSize);
    tmpBox.getCenter(tmpCenter);

    // Oversized horizontal pieces (long roads/meadow borders) stay in always-visible global chunk
    const isGlobal = tmpSize.x > chunkSize * 1.1 || tmpSize.z > chunkSize * 1.1;
    const gx = isGlobal ? 9999 : Math.floor(tmpCenter.x / chunkSize);
    const gz = isGlobal ? 9999 : Math.floor(tmpCenter.z / chunkSize);
    const chunkKey = `${gx},${gz}`;

    let chunkData = chunkBuckets.get(chunkKey);
    if (!chunkData) {
      chunkData = {
        cx: isGlobal ? 15 : (gx + 0.5) * chunkSize,
        cz: isGlobal ? -6 : (gz + 0.5) * chunkSize,
        isGlobal,
        buckets: new Map<string, Bucket>(),
      };
      chunkBuckets.set(chunkKey, chunkData);
    }

    const srcMat = obj.material;
    const matSig = getMatSig(srcMat);
    let canonicalMat = sharedMatPool.get(matSig);
    if (!canonicalMat) {
      canonicalMat = srcMat;
      sharedMatPool.set(matSig, srcMat);
    }

    // Smart shadow culling: tiny trims, flat decals, and cutout foliage cards never cast shadows
    const hasAlphaTest =
      'alphaTest' in srcMat && (srcMat as THREE.MeshStandardMaterial).alphaTest > 0;
    let cast = obj.castShadow;
    if (
      cast &&
      (hasAlphaTest ||
        tmpSize.y < 0.14 ||
        (tmpSize.y < 0.28 && tmpSize.x * tmpSize.y * tmpSize.z < 0.045))
    ) {
      cast = false;
    }

    const bucketKey = `${matSig}#${cast ? 1 : 0}#${obj.receiveShadow ? 1 : 0}`;
    let b = chunkData.buckets.get(bucketKey);
    if (!b) {
      b = { mat: canonicalMat, castShadow: cast, receiveShadow: obj.receiveShadow, entries: [] };
      chunkData.buckets.set(bucketKey, b);
    }
    b.entries.push({
      geo: obj.geometry,
      matWorld: obj.matrixWorld.clone(),
      srcMesh: obj,
    });
    sourceGeosToMaybeDispose.add(obj.geometry);
    obj.parent?.remove(obj);
  }

  const identityInv = new THREE.Matrix4();
  const chunks: SpatialChunkRecord[] = [];

  chunkBuckets.forEach((data) => {
    const cGroup = new THREE.Group();
    const cMeshes: THREE.Mesh[] = [];
    const cBox = new THREE.Box3();
    let hasBounds = false;

    data.buckets.forEach((b) => {
      const mergedGeo = mergeIndexedBatchEntries(b.entries, identityInv);
      if (!mergedGeo) return;
      const mesh = new THREE.Mesh(mergedGeo, b.mat);
      mesh.castShadow = b.castShadow;
      mesh.receiveShadow = b.receiveShadow;
      mesh.frustumCulled = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      cGroup.add(mesh);
      cMeshes.push(mesh);
      if (mergedGeo.boundingBox) {
        if (!hasBounds) {
          cBox.copy(mergedGeo.boundingBox);
          hasBounds = true;
        } else {
          cBox.union(mergedGeo.boundingBox);
        }
      }
    });

    if (cMeshes.length === 0) return;
    cGroup.matrixAutoUpdate = false;
    cGroup.updateMatrix();
    root.add(cGroup);

    const sphere = new THREE.Sphere();
    if (hasBounds) {
      cBox.getBoundingSphere(sphere);
    } else {
      sphere.center.set(data.cx, 1, data.cz);
      sphere.radius = chunkSize * 0.85;
    }

    // Keep global chunk permanently immune to distance cull by giving huge negative radius sentinel
    chunks.push({
      group: cGroup,
      centerX: sphere.center.x,
      centerZ: sphere.center.z,
      radius: data.isGlobal ? -1 : sphere.radius,
      meshes: cMeshes,
    });
  });

  // Collect geometries still actively used by remaining scene objects so we NEVER dispose a live geometry
  const liveGeos = new Set<THREE.BufferGeometry>();
  preserveRefRoot.traverse((o) => {
    if (o instanceof THREE.Mesh && o.geometry) {
      liveGeos.add(o.geometry);
    }
  });
  skipSet.forEach((s) => {
    s.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry) {
        liveGeos.add(o.geometry);
      }
    });
  });
  sourceGeosToMaybeDispose.forEach((g) => {
    if (!liveGeos.has(g)) {
      g.dispose();
    }
  });

  const _cullSphere = new THREE.Sphere();
  const defaultMaxDist = lowEndMode ? 32 : 46;

  const updateVisibility = (
    focusX: number,
    focusZ: number,
    camX: number,
    camZ: number,
    frustum?: THREE.Frustum,
    maxDrawDistOverride?: number
  ) => {
    const maxDist = maxDrawDistOverride ?? defaultMaxDist;
    for (let i = 0; i < chunks.length; i++) {
      const ch = chunks[i];
      if (ch.radius < 0) {
        ch.group.visible = true;
        continue;
      }
      const allowDist = maxDist + ch.radius;
      const allowDistSq = allowDist * allowDist;
      const dpSq = (focusX - ch.centerX) ** 2 + (focusZ - ch.centerZ) ** 2;
      const dcSq = (camX - ch.centerX) ** 2 + (camZ - ch.centerZ) ** 2;
      if (dpSq > allowDistSq && dcSq > allowDistSq) {
        ch.group.visible = false;
        continue;
      }
      if (frustum) {
        _cullSphere.center.set(ch.centerX, 1.5, ch.centerZ);
        _cullSphere.radius = ch.radius + 1.5;
        ch.group.visible = frustum.intersectsSphere(_cullSphere);
      } else {
        ch.group.visible = true;
      }
    }
  };

  const dispose = () => {
    const seen = new Set<THREE.BufferGeometry>();
    for (const ch of chunks) {
      for (const m of ch.meshes) {
        if (!seen.has(m.geometry)) {
          seen.add(m.geometry);
          m.geometry.dispose();
        }
      }
    }
  };

  return { root, chunks, updateVisibility, dispose };
}

/**
 * Low-RAM VRAM optimizer:
 * - Disables mipmaps & switches to LinearFilter on non-repeating CanvasTextures (saves 33% VRAM + zero mip gen stall!)
 * - Downscales oversized canvas textures cleanly on low-RAM / 2GB devices
 * - Caps anisotropy safely
 */
export function optimizeTownTextures(
  root: THREE.Object3D,
  lowEndMode: boolean,
  capMobile = false
): void {
  const seenTex = new Set<THREE.Texture>();
  const maxDim = lowEndMode ? 256 : capMobile ? 384 : 512;
  const shouldDownscale = lowEndMode || capMobile;

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      const tex = (m as THREE.MeshStandardMaterial).map;
      if (!tex || seenTex.has(tex)) continue;
      seenTex.add(tex);

      let mutated = false;
      const isRepeating =
        tex.wrapS === THREE.RepeatWrapping || tex.wrapT === THREE.RepeatWrapping;

      // Downscale non-sky, non-dynamic oversized CanvasTextures on low-end / mobile devices
      const isDynamicScreen =
        obj.geometry instanceof THREE.PlaneGeometry && m instanceof THREE.MeshBasicMaterial;
      if (
        shouldDownscale &&
        !isDynamicScreen &&
        tex instanceof THREE.CanvasTexture &&
        tex.image &&
        (tex.image as HTMLCanvasElement).width > maxDim &&
        !(obj.geometry instanceof THREE.SphereGeometry)
      ) {
        const src = tex.image as HTMLCanvasElement;
        const scale = maxDim / Math.max(src.width, src.height);
        const nw = Math.max(64, Math.round(src.width * scale));
        const nh = Math.max(64, Math.round(src.height * scale));
        const small = document.createElement('canvas');
        small.width = nw;
        small.height = nh;
        const ctx = small.getContext('2d');
        if (ctx) {
          ctx.drawImage(src, 0, 0, nw, nh);
          tex.image = small;
          // Free original large canvas backing buffer right away
          src.width = 0;
          src.height = 0;
          mutated = true;
        }
      }

      if (lowEndMode || capMobile) {
        if (tex.anisotropy !== 1) {
          tex.anisotropy = 1;
          mutated = true;
        }
        if (!isRepeating && (tex.generateMipmaps || tex.minFilter !== THREE.LinearFilter)) {
          tex.generateMipmaps = false;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          mutated = true;
        }
      }
      if (mutated) {
        tex.needsUpdate = true;
      }
    }
  });
}
