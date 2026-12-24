import * as THREE from 'three';
import { YardItemKind } from '../types/mysimsYardFarm';
import type { YardDecorTracker } from './mysimsYardDecorPack';

const VN_FONT = "'Segoe UI', 'Roboto', 'Noto Sans', Arial, sans-serif";

function makeTex(
  t: YardDecorTracker,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = t.tex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Smoothly displaced organic river boulder seated cleanly on y=0 */
function createOrganicRockGeo(
  t: YardDecorTracker,
  rx: number,
  ry: number,
  rz: number,
  seed: number,
  detail = 3
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const n1 = Math.sin(x * 2.7 + seed) * Math.cos(z * 2.4 - seed * 0.7);
    const n2 = Math.sin(y * 3.1 + x * 1.9 + seed * 1.3);
    const n3 = Math.cos(z * 3.5 - y * 2.2 + seed * 0.4);
    const disp = 1 + n1 * 0.14 + n2 * 0.08 + n3 * 0.05;
    x *= rx * disp;
    z *= rz * disp;
    if (y < 0) {
      y *= ry * 0.46; // gentle flat seating underside
    } else {
      y *= ry * disp;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return t.geo(geo);
}

/** Smooth scalloped bell pine skirt via LatheGeometry — cozy plush silhouette, zero harsh spikes */
function createPlushPineTierGeo(
  t: YardDecorTracker,
  rBottom: number,
  rTop: number,
  height: number,
  lobes: number,
  depthRatio: number
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(rBottom * 0.90, height * 0.02),
    new THREE.Vector2(rBottom, height * 0.07),
    new THREE.Vector2(rBottom * 0.93, height * 0.22),
    new THREE.Vector2(rBottom * 0.78 + rTop * 0.18, height * 0.46),
    new THREE.Vector2(rBottom * 0.48 + rTop * 0.48, height * 0.74),
    new THREE.Vector2(rTop, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 40);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const rad = Math.hypot(x, z);
    if (rad > 0.02) {
      const ang = Math.atan2(z, x);
      const tH = Math.max(0, Math.min(1, y / height));
      const scallop = 1 + Math.sin(ang * lobes) * depthRatio * (1 - tH * 0.65);
      const droop = -Math.pow(Math.max(0, Math.sin(ang * lobes)), 1.5) * height * 0.06 * (1 - tH);
      pos.setXYZ(i, x * scallop, y + droop, z * scallop);
    }
  }
  geo.computeVertexNormals();
  return t.geo(geo);
}

/** Smooth frosted snow glaze hugging the outer bottom rim of a plush pine tier */
function createSnowRimGeo(
  t: YardDecorTracker,
  rBottom: number,
  height: number,
  lobes: number,
  depthRatio: number
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(rBottom * 0.86, height * 0.05),
    new THREE.Vector2(rBottom * 1.015, height * 0.09),
    new THREE.Vector2(rBottom * 0.96, height * 0.17),
    new THREE.Vector2(rBottom * 0.86, height * 0.25),
    new THREE.Vector2(rBottom * 0.78, height * 0.27),
  ];
  const geo = new THREE.LatheGeometry(pts, 40);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const tH = Math.max(0, Math.min(1, y / height));
    const scallop = 1 + Math.sin(ang * lobes) * depthRatio * (1 - tH * 0.65);
    const droop = -Math.pow(Math.max(0, Math.sin(ang * lobes)), 1.5) * height * 0.06 * (1 - tH);
    pos.setXYZ(i, x * scallop, y + droop + 0.008, z * scallop);
  }
  geo.computeVertexNormals();
  return t.geo(geo);
}

/** Crisp double-sided equilateral pennant flag hanging downward from y=0 */
function createPennantGeo(t: YardDecorTracker, halfW: number, len: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(0, -len);
  shape.closePath();
  return t.geo(new THREE.ShapeGeometry(shape));
}

/** Delicate sculpted butterfly wing (forewing + hindwing) extending toward +X */
function createButterflyWingGeo(t: YardDecorTracker, scale = 1): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.004 * scale);
  s.bezierCurveTo(0.015 * scale, 0.036 * scale, 0.056 * scale, 0.052 * scale, 0.064 * scale, 0.022 * scale);
  s.bezierCurveTo(0.066 * scale, 0.006 * scale, 0.044 * scale, -0.004 * scale, 0.028 * scale, -0.004 * scale);
  s.bezierCurveTo(0.046 * scale, -0.012 * scale, 0.042 * scale, -0.044 * scale, 0.018 * scale, -0.046 * scale);
  s.bezierCurveTo(0.006 * scale, -0.046 * scale, 0.001 * scale, -0.024 * scale, 0, -0.006 * scale);
  s.closePath();
  return t.geo(new THREE.ShapeGeometry(s, 14));
}

export function buildYardExpansionPackMesh(
  kind: YardItemKind,
  group: THREE.Group,
  t: YardDecorTracker,
  castShadows: boolean
): { handled: boolean; updateBadge?: (elapsed: number) => void } {
  const goldMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E8BC52', roughness: 0.24, metalness: 0.82 }));
  const brassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C89B46', roughness: 0.3, metalness: 0.76 }));
  const whiteMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FAF8F4', roughness: 0.56 }));
  const creamMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F5EDE0', roughness: 0.74 }));
  const woodLightMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D49E66', roughness: 0.66 }));
  const woodWarmMat = t.mat(new THREE.MeshStandardMaterial({ color: '#B57B48', roughness: 0.7 }));
  const woodDarkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6E452A', roughness: 0.74 }));
  const barkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#563928', roughness: 0.88 }));
  const ironMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2F3640', roughness: 0.44, metalness: 0.56 }));
  const stoneMat = t.mat(new THREE.MeshStandardMaterial({ color: '#CFCBC2', roughness: 0.86 }));
  const snowMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F6FAFF', roughness: 0.78 }));

  const makeWoodChairBody = (parent: THREE.Group, width: number, withPillows: boolean, isDouble: boolean) => {
    const hw = width * 0.5;
    const seatY = 0.34;
    for (const sx of [-hw + 0.045, hw - 0.045]) {
      const fLeg = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.056, 0.50, 0.056)), woodDarkMat);
      fLeg.position.set(sx, 0.25, 0.22);
      fLeg.castShadow = castShadows;
      const bLeg = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.056, 0.76, 0.056)), woodDarkMat);
      bLeg.position.set(sx, 0.38, -0.22);
      bLeg.rotation.x = -0.10;
      bLeg.castShadow = castShadows;
      const sideRail = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.048, 0.048, 0.44)), woodDarkMat);
      sideRail.position.set(sx, 0.16, 0);
      const arm = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.088, 0.036, 0.54)), woodLightMat);
      arm.position.set(sx, 0.515, -0.01);
      arm.castShadow = castShadows;
      parent.add(fLeg, bLeg, sideRail, arm);
    }
    for (let i = 0; i < 4; i++) {
      const slat = new THREE.Mesh(t.geo(new THREE.BoxGeometry(width - 0.06, 0.032, 0.095)), woodLightMat);
      slat.position.set(0, seatY - 0.02, -0.165 + i * 0.11);
      slat.castShadow = castShadows;
      slat.receiveShadow = castShadows;
      parent.add(slat);
    }
    for (const rz of [-0.21, 0.21]) {
      const rail = new THREE.Mesh(t.geo(new THREE.BoxGeometry(width - 0.04, 0.056, 0.044)), woodWarmMat);
      rail.position.set(0, seatY - 0.05, rz);
      parent.add(rail);
    }
    const topRail = new THREE.Mesh(t.geo(new THREE.BoxGeometry(width - 0.02, 0.062, 0.048)), woodDarkMat);
    topRail.position.set(0, 0.76, -0.255);
    topRail.rotation.x = -0.10;
    const midRail = new THREE.Mesh(t.geo(new THREE.BoxGeometry(width - 0.04, 0.044, 0.042)), woodWarmMat);
    midRail.position.set(0, 0.44, -0.222);
    midRail.rotation.x = -0.10;
    parent.add(topRail, midRail);
    const slats = isDouble ? 9 : 4;
    for (let s = 0; s < slats; s++) {
      const fx = (s / (slats - 1)) * 2 - 1;
      const bs = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.068, 0.32, 0.026)), woodLightMat);
      bs.position.set(fx * (hw - 0.12), 0.60, -0.238);
      bs.rotation.x = -0.10;
      bs.castShadow = castShadows;
      parent.add(bs);
    }
    const cush = new THREE.Mesh(t.geo(new THREE.BoxGeometry(width - 0.13, 0.072, 0.42)), creamMat);
    cush.position.set(0, seatY + 0.026, 0.01);
    cush.castShadow = castShadows;
    cush.receiveShadow = castShadows;
    parent.add(cush);

    if (withPillows) {
      const stripeTex = makeTex(t, 128, 128, (ctx, s) => {
        ctx.fillStyle = '#FAF5EB';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#7FB098';
        for (let x = 0; x < s; x += 28) ctx.fillRect(x, 0, 12, s);
      });
      const pMat = t.mat(new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.85 }));
      const pMat2 = t.mat(new THREE.MeshStandardMaterial({ color: '#F3B6C6', roughness: 0.84 }));
      if (isDouble) {
        for (const [px, side] of [[-hw + 0.25, 1], [hw - 0.25, -1]] as const) {
          const p = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.24, 0.22, 0.085)), side > 0 ? pMat : pMat2);
          p.position.set(px, seatY + 0.16, -0.14);
          p.rotation.set(-0.22, side * 0.22, side * 0.08);
          p.castShadow = castShadows;
          parent.add(p);
        }
      } else {
        const p = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.25, 0.19, 0.08)), pMat);
        p.position.set(0, seatY + 0.14, -0.14);
        p.rotation.x = -0.2;
        parent.add(p);
      }
    }
  };

  // =========================================================================
  // NOEL 1: CÂY THÔNG NOEL ĐỔI MÀU (LOẠI THƯỜNG — MỊN MÀNG, KHÔNG LÒI LÁ, KHÔNG HỘP QUÀ!)
  // =========================================================================
  if (kind === 'yard-xmas-tree-regular') {
    const inner = new THREE.Group();
    inner.scale.setScalar(1.36);
    group.add(inner);

    const pineDark = t.mat(new THREE.MeshStandardMaterial({ color: '#1B5232', roughness: 0.82 }));
    const pineMat = t.mat(new THREE.MeshStandardMaterial({ color: '#246B3F', roughness: 0.76 }));
    const pineLight = t.mat(new THREE.MeshStandardMaterial({ color: '#2E824D', roughness: 0.72 }));
    const starGold = t.mat(new THREE.MeshStandardMaterial({ color: '#FFD15C', emissive: '#E59F22', emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.8 }));

    // Carved wooden stand (NO gift boxes underneath!)
    const baseDisc = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.22, 0.29, 0.08, 20)), woodDarkMat);
    baseDisc.position.y = 0.04;
    baseDisc.receiveShadow = castShadows;
    const baseRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.23, 0.015, 8, 24)), goldMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.078;
    const trunk = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.068, 0.094, 0.28, 16)), barkMat);
    trunk.position.y = 0.16;
    trunk.castShadow = castShadows;
    inner.add(baseDisc, baseRing, trunk);

    // 5 smooth scalloped bell-skirt pine tiers with gentle hugging snow rims
    const tiers = [
      { y: 0.24, rB: 0.49, rT: 0.22, h: 0.46, lobes: 11, mat: pineDark },
      { y: 0.54, rB: 0.41, rT: 0.18, h: 0.44, lobes: 10, mat: pineMat },
      { y: 0.82, rB: 0.33, rT: 0.14, h: 0.42, lobes: 9, mat: pineDark },
      { y: 1.09, rB: 0.24, rT: 0.09, h: 0.38, lobes: 8, mat: pineMat },
      { y: 1.33, rB: 0.15, rT: 0.015, h: 0.34, lobes: 7, mat: pineLight },
    ];
    tiers.forEach((tr, ti) => {
      const tier = new THREE.Mesh(createPlushPineTierGeo(t, tr.rB, tr.rT, tr.h, tr.lobes, 0.07), tr.mat);
      tier.position.y = tr.y;
      tier.rotation.y = ti * 0.42;
      tier.castShadow = castShadows;
      tier.receiveShadow = castShadows;
      inner.add(tier);

      if (ti < 4) {
        const sRim = new THREE.Mesh(createSnowRimGeo(t, tr.rB, tr.h, tr.lobes, 0.07), snowMat);
        sRim.position.y = tr.y;
        sRim.rotation.y = ti * 0.42;
        inner.add(sRim);
      }
    });

    // Double spiral gold tinsel garlands hugging the smooth bell silhouette
    for (let g = 0; g < 2; g++) {
      const garPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 52; i++) {
        const f = i / 52;
        const a = f * Math.PI * 2 * 3.5 + g * Math.PI;
        const r = 0.47 * (1 - f * 0.80) + 0.018;
        garPts.push(new THREE.Vector3(Math.cos(a) * r, 0.30 + f * 1.15, Math.sin(a) * r));
      }
      inner.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garPts), 68, 0.010, 6, false)), starGold));
    }

    // Color-changing glowing baubles nestled cleanly into the canopy
    const baubleMats: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < 6; i++) {
      baubleMats.push(t.mat(new THREE.MeshStandardMaterial({
        color: '#FF6B8B', emissive: '#FF6B8B', emissiveIntensity: 0.72, roughness: 0.14, metalness: 0.48,
      })));
    }
    for (let i = 0; i < 28; i++) {
      const f = i / 27;
      const y = 0.31 + f * 1.12;
      const r = 0.455 * (1 - f * 0.79) + 0.01;
      const a = i * 2.39996;
      const bm = baubleMats[i % baubleMats.length];
      const orb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 12, 10)), bm);
      orb.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.009, 0.011, 0.012, 8)), starGold);
      cap.position.set(Math.cos(a) * r, y + 0.033, Math.sin(a) * r);
      inner.add(orb, cap);
    }

    // 5-point Bethlehem star topper
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? 0.14 : 0.058;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else starShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 2 });
    starGeo.center();
    const star = new THREE.Mesh(t.geo(starGeo), starGold);
    star.position.y = 1.76;
    inner.add(star);

    const col = new THREE.Color();
    return {
      handled: true,
      updateBadge: (elapsed) => {
        for (let i = 0; i < baubleMats.length; i++) {
          const hue = (elapsed * 0.16 + i / baubleMats.length) % 1;
          col.setHSL(hue, 0.92, 0.60);
          baubleMats[i].color.copy(col);
          baubleMats[i].emissive.copy(col);
          baubleMats[i].emissiveIntensity = 0.58 + Math.sin(elapsed * 3.2 + i * 1.1) * 0.32;
        }
        star.rotation.y = elapsed * 0.55;
      },
    };
  }

  // =========================================================================
  // NOEL 2: CÂY THÔNG NOEL KHỔNG LỒ QUẢNG TRƯỜNG (MỊN MÀNG, KHÔNG LÒI LÁ, KHÔNG HỘP QUÀ!)
  // =========================================================================
  if (kind === 'yard-xmas-tree-giant') {
    const inner = new THREE.Group();
    group.add(inner);

    const pineDark = t.mat(new THREE.MeshStandardMaterial({ color: '#144729', roughness: 0.82 }));
    const pineMat = t.mat(new THREE.MeshStandardMaterial({ color: '#1E693C', roughness: 0.76 }));
    const pineLight = t.mat(new THREE.MeshStandardMaterial({ color: '#298049', roughness: 0.72 }));
    const velvetRed = t.mat(new THREE.MeshStandardMaterial({ color: '#C62828', roughness: 0.52 }));
    const starGold = t.mat(new THREE.MeshStandardMaterial({ color: '#FFE066', emissive: '#E59F22', emissiveIntensity: 0.75, roughness: 0.16, metalness: 0.82 }));

    // Monumental octagonal stone & gold-railing plaza planter base (NO gift boxes!)
    const octPlinth = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(1.06, 1.16, 0.24, 8)), stoneMat);
    octPlinth.position.y = 0.12;
    octPlinth.castShadow = castShadows;
    octPlinth.receiveShadow = castShadows;
    const octCap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(1.12, 1.10, 0.06, 8)), whiteMat);
    octCap.position.y = 0.26;
    const goldRail = new THREE.Mesh(t.geo(new THREE.TorusGeometry(1.02, 0.022, 8, 24)), starGold);
    goldRail.rotation.x = Math.PI / 2;
    goldRail.position.y = 0.36;
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2 + Math.PI / 8;
      const post = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.16, 8)), starGold);
      post.position.set(Math.cos(a) * 1.02, 0.31, Math.sin(a) * 1.02);
      inner.add(post);
    }
    const trunk = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.18, 0.25, 0.65, 16)), barkMat);
    trunk.position.y = 0.56;
    trunk.castShadow = castShadows;
    inner.add(octPlinth, octCap, goldRail, trunk);

    // 7 plush smooth scalloped pine tiers towering ~4.3m high with cohesive silhouette!
    const tiers = [
      { y: 0.62, rB: 1.16, rT: 0.68, h: 0.78, lobes: 14, mat: pineDark },
      { y: 1.16, rB: 0.99, rT: 0.56, h: 0.74, lobes: 13, mat: pineMat },
      { y: 1.68, rB: 0.83, rT: 0.46, h: 0.70, lobes: 12, mat: pineDark },
      { y: 2.18, rB: 0.67, rT: 0.35, h: 0.66, lobes: 11, mat: pineMat },
      { y: 2.64, rB: 0.51, rT: 0.24, h: 0.60, lobes: 9, mat: pineDark },
      { y: 3.06, rB: 0.35, rT: 0.14, h: 0.54, lobes: 8, mat: pineMat },
      { y: 3.44, rB: 0.21, rT: 0.02, h: 0.54, lobes: 7, mat: pineLight },
    ];
    tiers.forEach((tr, ti) => {
      const tier = new THREE.Mesh(createPlushPineTierGeo(t, tr.rB, tr.rT, tr.h, tr.lobes, 0.068), tr.mat);
      tier.position.y = tr.y;
      tier.rotation.y = ti * 0.38;
      tier.castShadow = castShadows;
      tier.receiveShadow = castShadows;
      inner.add(tier);

      if (ti < 6) {
        const sRim = new THREE.Mesh(createSnowRimGeo(t, tr.rB, tr.h, tr.lobes, 0.068), snowMat);
        sRim.position.y = tr.y;
        sRim.rotation.y = ti * 0.38;
        inner.add(sRim);
      }
    });

    // Triple sweeping spiral gold garlands & crimson velvet ribbon swags
    for (let g = 0; g < 3; g++) {
      const garPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 60; i++) {
        const f = i / 60;
        const a = f * Math.PI * 2 * 4.0 + (g * Math.PI * 2) / 3;
        const r = 1.11 * (1 - f * 0.84) + 0.032;
        garPts.push(new THREE.Vector3(Math.cos(a) * r, 0.72 + f * 2.92, Math.sin(a) * r));
      }
      inner.add(new THREE.Mesh(
        t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garPts), 76, g === 2 ? 0.022 : 0.017, 6, false)),
        g === 2 ? velvetRed : starGold
      ));
    }

    // Lush glowing color-changing baubles pulsing upward in a sparkling wave!
    const giantMats: THREE.MeshStandardMaterial[] = [];
    for (let m = 0; m < 8; m++) {
      giantMats.push(t.mat(new THREE.MeshStandardMaterial({
        color: '#FFD166', emissive: '#FFD166', emissiveIntensity: 0.85, roughness: 0.14, metalness: 0.52,
      })));
    }
    for (let i = 0; i < 48; i++) {
      const f = i / 47;
      const y = 0.76 + f * 2.84;
      const r = 1.07 * (1 - f * 0.83) + 0.025;
      const a = i * 2.39996;
      const bm = giantMats[Math.floor(f * 7.99) % giantMats.length];
      const rad = 0.068 * (1 - f * 0.36);
      const orb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(rad, 12, 10)), bm);
      orb.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(rad * 0.25, rad * 0.3, 0.018, 8)), starGold);
      cap.position.set(Math.cos(a) * r, y + rad * 0.92, Math.sin(a) * r);
      inner.add(orb, cap);
    }

    // Radiant oversized Bethlehem star topper
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? 0.34 : 0.14;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else starShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.048, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2 });
    starGeo.center();
    const star = new THREE.Mesh(t.geo(starGeo), starGold);
    star.position.y = 4.22;
    const starHalo = new THREE.Mesh(
      t.geo(new THREE.RingGeometry(0.24, 0.38, 24)),
      t.mat(new THREE.MeshBasicMaterial({ color: '#FFF3B0', transparent: true, opacity: 0.42, side: THREE.DoubleSide }))
    );
    starHalo.position.y = 4.22;
    inner.add(star, starHalo);

    const col = new THREE.Color();
    return {
      handled: true,
      updateBadge: (elapsed) => {
        for (let m = 0; m < giantMats.length; m++) {
          const hue = (elapsed * 0.18 - m * 0.11 + 10) % 1;
          col.setHSL(hue, 0.94, 0.60);
          giantMats[m].color.copy(col);
          giantMats[m].emissive.copy(col);
          giantMats[m].emissiveIntensity = 0.65 + 0.45 * (0.5 + 0.5 * Math.sin(elapsed * 3.8 - m * 0.8));
        }
        star.rotation.y = elapsed * 0.45;
        starHalo.rotation.y = -elapsed * 0.35;
      },
    };
  }

  // =========================================================================
  // BÀN GHẾ GỖ ĐƠN / ĐÔI SÂN VƯỜN
  // =========================================================================
  if (kind === 'yard-wood-chair-single') {
    makeWoodChairBody(group, 0.64, true, false);
    return { handled: true };
  }
  if (kind === 'yard-wood-loveseat-double') {
    makeWoodChairBody(group, 1.38, true, true);
    return { handled: true };
  }
  if (kind === 'yard-wood-garden-set') {
    const tblTop = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.42, 0.42, 0.044, 24)), woodLightMat);
    tblTop.position.y = 0.52;
    tblTop.castShadow = castShadows;
    tblTop.receiveShadow = castShadows;
    const tblRim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.41, 0.02, 8, 28)), woodDarkMat);
    tblRim.rotation.x = Math.PI / 2;
    tblRim.position.y = 0.515;
    for (let l = 0; l < 4; l++) {
      const a = (l / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.022, 0.51, 8)), woodDarkMat);
      leg.position.set(Math.cos(a) * 0.28, 0.255, Math.sin(a) * 0.28);
      leg.castShadow = castShadows;
      group.add(leg);
    }
    const lowerShelf = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.024, 18)), woodWarmMat);
    lowerShelf.position.y = 0.18;
    const tray = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.18, 0.16, 0.016, 16)), whiteMat);
    tray.position.y = 0.55;
    const pot = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.064, 14, 10)), t.mat(new THREE.MeshStandardMaterial({ color: '#84B59F', roughness: 0.26 })));
    pot.scale.set(1, 0.85, 1);
    pot.position.set(-0.04, 0.605, 0);
    for (const cx of [0.08, 0.02]) {
      const cup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.02, 0.04, 10)), whiteMat);
      cup.position.set(cx, 0.578, cx === 0.08 ? 0.04 : -0.07);
      group.add(cup);
    }
    group.add(tblTop, tblRim, lowerShelf, tray, pot);

    for (const [cx, ry] of [[-0.72, Math.PI / 2], [0.72, -Math.PI / 2]] as const) {
      const cg = new THREE.Group();
      cg.position.set(cx, 0, 0);
      cg.rotation.y = ry;
      makeWoodChairBody(cg, 0.58, true, false);
      group.add(cg);
    }
    return { handled: true };
  }

  // =========================================================================
  // TRẠM XE BUS (màu xanh dương tươi mát — bên map Thị trấn giữ nguyên màu hồng!)
  // =========================================================================
  if (kind === 'yard-bus-stop-shelter') {
    const blueMat = t.mat(new THREE.MeshStandardMaterial({ color: '#3B82F6', roughness: 0.44 }));
    const softBlueMat = t.mat(new THREE.MeshStandardMaterial({ color: '#DBEAFE', roughness: 0.52 }));
    const roofTileTex = makeTex(t, 256, 128, (ctx) => {
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(0, 0, 256, 128);
      for (let row = 0; row < 6; row++) {
        const y = row * 22;
        ctx.fillStyle = row % 2 === 0 ? '#2563EB' : '#60A5FA';
        ctx.fillRect(0, y, 256, 18);
        for (let col = 0; col < 10; col++) {
          ctx.strokeStyle = 'rgba(23, 37, 84, 0.25)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(col * 28 + (row % 2 === 0 ? 0 : 14), y + 14, 14, 0, Math.PI);
          ctx.stroke();
        }
      }
    });
    const roofTileMat = t.mat(new THREE.MeshStandardMaterial({ map: roofTileTex, roughness: 0.48 }));
    const pad = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.96, 0.08, 1.56)), stoneMat);
    pad.position.y = 0.04;
    pad.receiveShadow = castShadows;
    const frontCurb = new THREE.Mesh(t.geo(new THREE.BoxGeometry(3.02, 0.05, 0.14)), creamMat);
    frontCurb.position.set(0, 0.065, 0.74);
    group.add(pad, frontCurb);
    for (const tx of [-0.56, 0, 0.56]) {
      const tile = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.46, 0.016, 0.24)), blueMat);
      tile.position.set(tx, 0.088, 0.50);
      group.add(tile);
    }

    for (const px of [-1.02, 1.02]) {
      for (const pz of [-0.44, 0.24]) {
        const plinth = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.16, 0.16, 0.16)), stoneMat);
        plinth.position.set(px, 0.16, pz);
        const col = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.045, 0.052, 1.52, 10)), woodDarkMat);
        col.position.set(px, 0.96, pz);
        col.castShadow = castShadows;
        const cap = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.14, 0.06, 0.14)), creamMat);
        cap.position.set(px, 1.72, pz);
        group.add(plinth, col, cap);
      }
    }

    const backWainscot = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.04, 0.44, 0.08)), creamMat);
    backWainscot.position.set(0, 0.30, -0.44);
    const backCap = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.08, 0.06, 0.12)), woodDarkMat);
    backCap.position.set(0, 0.53, -0.44);
    const backGlass = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(1.96, 1.06, 0.036)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.34, roughness: 0.12, depthWrite: false }))
    );
    backGlass.position.set(0, 1.08, -0.44);
    const routeMapTex = makeTex(t, 256, 128, (ctx) => {
      ctx.fillStyle = '#F8FBFF';
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(0, 0, 256, 30);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 15px ${VN_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('TUYẾN XE BUÝT', 128, 20);
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 7;
      ctx.strokeRect(30, 50, 196, 52);
      [[30, 76, '#2563EB'], [96, 50, '#38BDF8'], [162, 50, '#F59E0B'], [226, 76, '#10B981']].forEach(([sx, sy, c]) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(Number(sx), Number(sy), 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = String(c);
        ctx.beginPath(); ctx.arc(Number(sx), Number(sy), 6, 0, Math.PI * 2); ctx.fill();
      });
    });
    const mapFrame = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.06, 0.56, 0.05)), woodDarkMat);
    mapFrame.position.set(0, 1.12, -0.40);
    const mapFace = new THREE.Mesh(t.geo(new THREE.PlaneGeometry(0.96, 0.46)), t.mat(new THREE.MeshBasicMaterial({ map: routeMapTex })));
    mapFace.position.set(0, 1.12, -0.372);
    group.add(backWainscot, backCap, backGlass, mapFrame, mapFace);

    const roofFrame = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.38, 0.09, 1.12)), creamMat);
    roofFrame.position.set(0, 1.75, -0.10);
    const frontSlope = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.50, 0.075, 0.72)), roofTileMat);
    frontSlope.position.set(0, 1.94, 0.22);
    frontSlope.rotation.x = 0.42;
    frontSlope.castShadow = castShadows;
    const backSlope = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.50, 0.075, 0.72)), roofTileMat);
    backSlope.position.set(0, 1.94, -0.42);
    backSlope.rotation.x = -0.42;
    backSlope.castShadow = castShadows;
    const ridge = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.055, 0.055, 2.54, 8)), creamMat);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.set(0, 2.11, -0.10);
    group.add(roofFrame, frontSlope, backSlope, ridge);
    for (const fx of [-1.26, 1.26]) {
      const fin = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.07, 10, 8)), goldMat);
      fin.position.set(fx, 2.13, -0.10);
      group.add(fin);
    }
    for (let i = -4; i <= 4; i++) {
      const scallop = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10)), softBlueMat);
      scallop.rotation.x = Math.PI / 2;
      scallop.position.set(i * 0.25, 1.71, 0.46);
      group.add(scallop);
    }
    const lanMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFF3C4', emissive: '#FFCC66', emissiveIntensity: 0.9, roughness: 0.28 }));
    for (const lx of [-0.72, 0.72]) {
      const cord = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 6)), ironMat);
      cord.position.set(lx, 1.65, 0.24);
      const lantern = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.085, 12, 10)), lanMat);
      lantern.scale.set(1, 1.18, 1);
      lantern.position.set(lx, 1.52, 0.24);
      const lCap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.05, 0.06, 0.025, 8)), blueMat);
      lCap.position.set(lx, 1.60, 0.24);
      group.add(cord, lantern, lCap);
    }

    const headerTex = makeTex(t, 256, 48, (ctx) => {
      ctx.fillStyle = '#F8FBFF';
      ctx.fillRect(0, 0, 256, 48);
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, 250, 42);
      ctx.fillStyle = '#1D4ED8';
      ctx.font = `900 22px ${VN_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TRẠM XE BUS', 128, 25);
    });
    const headerSign = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(1.16, 0.22, 0.06)),
      [creamMat, creamMat, creamMat, creamMat, t.mat(new THREE.MeshBasicMaterial({ map: headerTex })), creamMat]
    );
    headerSign.position.set(0, 1.94, 0.56);
    group.add(headerSign);

    for (const lz of [-0.22, -0.10, 0.02]) {
      const slat = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.48, 0.036, 0.092)), woodWarmMat);
      slat.position.set(0, 0.282, lz);
      slat.castShadow = castShadows;
      group.add(slat);
    }
    for (let b = 0; b < 2; b++) {
      const bs = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.48, 0.09, 0.036)), woodWarmMat);
      bs.position.set(0, 0.42 + b * 0.125, -0.28 - b * 0.015);
      bs.rotation.x = -0.12;
      group.add(bs);
    }
    for (const lx of [-0.66, 0, 0.66]) {
      const legF = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.05, 0.22, 0.05)), ironMat);
      legF.position.set(lx, 0.17, 0.02);
      const legB = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.05, 0.48, 0.05)), ironMat);
      legB.position.set(lx, 0.30, -0.27);
      group.add(legF, legB);
    }
    const leafMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4EA858', roughness: 0.78 }));
    for (const fx of [-0.94, 0.94]) {
      const box = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.32, 0.18, 0.30)), woodDarkMat);
      box.position.set(fx, 0.17, 0.46);
      const bush = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.14, 10, 8)), leafMat);
      bush.scale.set(1.1, 0.85, 1.0);
      bush.position.set(fx, 0.31, 0.46);
      const budA = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.048, 8, 6)), blueMat);
      budA.position.set(fx + 0.05, 0.39, 0.50);
      const budB = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.042, 8, 6)), whiteMat);
      budB.position.set(fx - 0.05, 0.37, 0.43);
      group.add(box, bush, budA, budB);
    }
    const pole = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.026, 1.85, 10)), ironMat);
    pole.position.set(1.30, 0.98, 0.48);
    pole.castShadow = castShadows;
    const discTex = makeTex(t, 128, 128, (ctx, s) => {
      ctx.fillStyle = '#2563EB';
      ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.48, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 34px ${VN_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BUS', s / 2, s / 2 + 2);
    });
    const signDisc = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.20, 0.20, 0.04, 20)),
      [goldMat, t.mat(new THREE.MeshBasicMaterial({ map: discTex })), t.mat(new THREE.MeshBasicMaterial({ map: discTex }))]
    );
    signDisc.rotation.x = Math.PI / 2;
    signDisc.position.set(1.30, 1.92, 0.48);
    group.add(pole, signDisc);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        lanMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 2.4) * 0.22;
      },
    };
  }

  // =========================================================================
  // TIỆC NGOÀI TRỜI 1: BÀN TIỆC BUFFET NGOÀI TRỜI (CAO CẤP, ĐẦY ĐỦ CHI TIẾT)
  // =========================================================================
  if (kind === 'yard-party-buffet-table') {
    const blushMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F9C5D5', roughness: 0.62 }));
    const satinRoseMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E89AB4', roughness: 0.36, metalness: 0.14 }));
    const berryMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E11D48', roughness: 0.34 }));
    const mintMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4ADE80', roughness: 0.62 }));
    const lemonMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.36 }));
    const leafMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4D9459', roughness: 0.68 }));
    const tealightMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFF3B0', emissive: '#FFAA33', emissiveIntensity: 1.25 }));

    const laceTex = makeTex(t, 256, 128, (ctx) => {
      ctx.fillStyle = '#FDFBF7';
      ctx.fillRect(0, 0, 256, 128);
      // Soft vertical fabric folds
      for (let x = 0; x < 256; x += 24) {
        const g = ctx.createLinearGradient(x, 0, x + 24, 0);
        g.addColorStop(0, 'rgba(205, 190, 175, 0.22)');
        g.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
        g.addColorStop(1, 'rgba(205, 190, 175, 0.18)');
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 24, 128);
      }
      // Scalloped gold-edged lace border near bottom
      ctx.strokeStyle = '#E2BC6B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 108);
      ctx.lineTo(256, 108);
      ctx.stroke();
      ctx.fillStyle = '#F5EDE0';
      for (let x = 0; x < 256; x += 16) {
        ctx.beginPath();
        ctx.arc(x + 8, 118, 7, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 188, 107, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });
    const clothMat = t.mat(new THREE.MeshStandardMaterial({ map: laceTex, roughness: 0.78 }));

    // Draped banquet table base with pleated lace skirt & rounded top
    const skirt = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.98, 0.75, 0.84)), clothMat);
    skirt.position.y = 0.375;
    skirt.castShadow = castShadows;
    skirt.receiveShadow = castShadows;
    const top = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.04, 0.048, 0.90)), whiteMat);
    top.position.y = 0.774;
    top.castShadow = castShadows;
    top.receiveShadow = castShadows;
    // Satin table runner draping over front & back edges with gold corner tassels
    const runner = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.46, 0.014, 0.92)), satinRoseMat);
    runner.position.y = 0.802;
    const runEdgeL = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.018, 0.016, 0.926)), goldMat);
    runEdgeL.position.set(-0.228, 0.802, 0);
    const runEdgeR = runEdgeL.clone();
    runEdgeR.position.x = 0.228;
    group.add(skirt, top, runner, runEdgeL, runEdgeR);
    for (const sz of [-0.456, 0.456]) {
      const drape = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.46, 0.28, 0.016)), satinRoseMat);
      drape.position.set(0, 0.655, sz);
      const hem = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.47, 0.018, 0.02)), goldMat);
      hem.position.set(0, 0.515, sz);
      group.add(drape, hem);
      for (const tx of [-0.21, 0.21]) {
        const tassel = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.02, 0.065, 8)), goldMat);
        tassel.position.set(tx, 0.478, sz);
        group.add(tassel);
      }
    }
    // 3D scalloped edge pleat ruffles around all four bottom edges
    for (let i = -5; i <= 5; i++) {
      for (const sz of [-0.42, 0.42]) {
        const fold = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.036, 0.74, 8)), whiteMat);
        fold.position.set(i * 0.175, 0.37, sz);
        group.add(fold);
      }
    }
    // Corner sculpted fabric drapes
    for (const cx of [-0.98, 0.98]) {
      for (const cz of [-0.41, 0.41]) {
        const cFold = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.056, 0.74, 10)), whiteMat);
        cFold.position.set(cx, 0.37, cz);
        group.add(cFold);
      }
    }

    // LEFT: 3-tier gold-rimmed porcelain pastry tower loaded with colorful macarons & cupcakes
    const tx = -0.68;
    const tz = -0.06;
    const pBase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.055, 0.085, 0.04, 16)), goldMat);
    pBase.position.set(tx, 0.818, tz);
    const pRod = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.014, 0.44, 10)), goldMat);
    pRod.position.set(tx, 1.04, tz);
    const pRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.024, 0.006, 8, 16)), goldMat);
    pRing.position.set(tx, 1.275, tz);
    group.add(pBase, pRod, pRing);
    const tierSpecs = [
      { y: 0.86, r: 0.20, n: 8 },
      { y: 1.02, r: 0.145, n: 6 },
      { y: 1.16, r: 0.095, n: 4 },
    ];
    const macCols = ['#F9A8D4', '#A7F3D0', '#FDE68A', '#DDD6FE', '#FDBA74', '#BAE6FD'];
    tierSpecs.forEach((ts, ti) => {
      const plate = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(ts.r, ts.r * 0.96, 0.016, 22)), whiteMat);
      plate.position.set(tx, ts.y, tz);
      const rim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(ts.r, 0.006, 6, 24)), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(tx, ts.y + 0.008, tz);
      group.add(plate, rim);
      for (let m = 0; m < ts.n; m++) {
        const a = (m / ts.n) * Math.PI * 2 + ti * 0.5;
        const mx = tx + Math.cos(a) * ts.r * 0.66;
        const mz = tz + Math.sin(a) * ts.r * 0.66;
        const mm = t.mat(new THREE.MeshStandardMaterial({ color: macCols[(m + ti * 2) % macCols.length], roughness: 0.44 }));
        const bot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.024, 0.012, 12)), mm);
        bot.position.set(mx, ts.y + 0.014, mz);
        const fill = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.008, 12)), whiteMat);
        fill.position.set(mx, ts.y + 0.022, mz);
        const cap = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.026, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), mm);
        cap.position.set(mx, ts.y + 0.024, mz);
        cap.scale.set(1, 0.62, 1);
        group.add(bot, fill, cap);
      }
    });

    // CENTER: 2-tier strawberry cream wedding/party cake on fluted porcelain pedestal
    const cPed = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.056, 0.095, 0.11, 18)), whiteMat);
    cPed.position.set(0, 0.855, -0.02);
    const cPlatter = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.215, 0.19, 0.022, 24)), whiteMat);
    cPlatter.position.set(0, 0.918, -0.02);
    const cPlatterRim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.214, 0.007, 8, 28)), goldMat);
    cPlatterRim.rotation.x = Math.PI / 2;
    cPlatterRim.position.set(0, 0.928, -0.02);
    const cBase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.175, 0.175, 0.125, 24)), creamMat);
    cBase.position.set(0, 0.99, -0.02);
    cBase.castShadow = castShadows;
    const cDrip = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.179, 0.179, 0.026, 24)), blushMat);
    cDrip.position.set(0, 1.045, -0.02);
    const cTop = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.118, 0.118, 0.10, 22)), whiteMat);
    cTop.position.set(0, 1.10, -0.02);
    cTop.castShadow = castShadows;
    // Piped cream rosettes & fresh strawberries with green calyx caps
    for (let b = 0; b < 10; b++) {
      const a = (b / 10) * Math.PI * 2;
      const ros = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.018, 8, 6)), whiteMat);
      ros.position.set(Math.cos(a) * 0.165, 0.935, -0.02 + Math.sin(a) * 0.165);
      group.add(ros);
    }
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2;
      const sx = Math.cos(a) * 0.072;
      const sz = -0.02 + Math.sin(a) * 0.072;
      const st = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.022, 0.042, 10)), berryMat);
      st.rotation.x = Math.PI;
      st.position.set(sx, 1.168, sz);
      const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.02, 0.008, 0.006, 6)), leafMat);
      cap.position.set(sx, 1.152, sz);
      group.add(st, cap);
    }
    const topperStem = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6)), goldMat);
    topperStem.position.set(0, 1.19, -0.02);
    const topperRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.04, 0.006, 8, 18)), goldMat);
    topperRing.position.set(0, 1.255, -0.02);
    group.add(cPed, cPlatter, cPlatterRim, cBase, cDrip, cTop, topperStem, topperRing);

    // RIGHT: Faceted glass lemonade beverage dispenser on brass stand + spigot + floating citrus
    const dx = 0.66;
    const dz = -0.08;
    for (let l = 0; l < 4; l++) {
      const a = (l / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.01, 0.012, 0.14, 8)), goldMat);
      leg.position.set(dx + Math.cos(a) * 0.11, 0.87, dz + Math.sin(a) * 0.11);
      group.add(leg);
    }
    const dRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.125, 0.01, 8, 22)), goldMat);
    dRing.rotation.x = Math.PI / 2;
    dRing.position.set(dx, 0.94, dz);
    const jarGlass = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.125, 0.12, 0.28, 12)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#F0F9FF', transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.15, depthWrite: false }))
    );
    jarGlass.position.set(dx, 1.08, dz);
    const juice = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.19, 14)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#FDA4AF', transparent: true, opacity: 0.78, roughness: 0.16 }))
    );
    juice.position.set(dx, 1.04, dz);
    const lid = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.036, 14)), goldMat);
    lid.position.set(dx, 1.235, dz);
    const lidKnob = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.024, 10, 8)), goldMat);
    lidKnob.position.set(dx, 1.27, dz);
    const spigot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8)), goldMat);
    spigot.rotation.x = Math.PI / 2;
    spigot.position.set(dx, 0.96, dz + 0.14);
    const sliceA = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 10)), lemonMat);
    sliceA.rotation.set(0.6, 0.4, 0.3);
    sliceA.position.set(dx - 0.03, 1.06, dz + 0.04);
    const sliceB = sliceA.clone();
    sliceB.position.set(dx + 0.04, 1.01, dz + 0.03);
    const mintL = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 8, 6)), mintMat);
    mintL.scale.set(1.2, 0.3, 0.8);
    mintL.position.set(dx + 0.01, 1.13, dz + 0.02);
    group.add(dRing, jarGlass, juice, lid, lidKnob, spigot, sliceA, sliceB, mintL);

    // Stacked gold-rimmed porcelain plates + rolled napkins + bud rose vase + glowing tealights
    for (let p = 0; p < 4; p++) {
      const pl = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.092, 0.08, 0.014, 18)), whiteMat);
      pl.position.set(-0.34, 0.808 + p * 0.015, 0.24);
      const pr = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.09, 0.004, 6, 18)), goldMat);
      pr.rotation.x = Math.PI / 2;
      pr.position.set(-0.34, 0.815 + p * 0.015, 0.24);
      group.add(pl, pr);
    }
    for (const [nx, nz] of [[0.34, 0.25], [0.43, 0.25]] as const) {
      const nap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 10)), blushMat);
      nap.rotation.x = Math.PI / 2;
      nap.position.set(nx, 0.822, nz);
      const nRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.022, 0.004, 6, 12)), goldMat);
      nRing.position.set(nx, 0.822, nz);
      group.add(nap, nRing);
    }
    // Petite rose vase behind left-center + tealights along front
    const vase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.042, 0.056, 0.12, 14)), whiteMat);
    vase.position.set(-0.34, 0.86, -0.22);
    group.add(vase);
    for (const [rx, ry, rz] of [[-0.36, 0.94, -0.22], [-0.31, 0.96, -0.20], [-0.34, 0.93, -0.26], [-0.38, 0.92, -0.19]] as const) {
      const rose = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.028, 10, 8)), rx === -0.31 ? blushMat : t.mat(new THREE.MeshStandardMaterial({ color: '#F472B6', roughness: 0.45 })));
      rose.position.set(rx, ry, rz);
      group.add(rose);
    }
    for (const [cx, cz] of [[0.32, -0.24], [0.70, 0.24]] as const) {
      const holder = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.028, 0.042, 12)), t.mat(new THREE.MeshStandardMaterial({ color: '#FFF8EC', transparent: true, opacity: 0.55, roughness: 0.16 })));
      holder.position.set(cx, 0.822, cz);
      const flame = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.016, 8, 6)), tealightMat);
      flame.position.set(cx, 0.84, cz);
      group.add(holder, flame);
    }

    return {
      handled: true,
      updateBadge: (elapsed) => {
        tealightMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 5.6) * 0.28;
      },
    };
  }

  // =========================================================================
  // TIỆC NGOÀI TRỜI 2: BÀN COCKTAIL TIỆC ĐỨNG (VÁY XẾP LY, NƠ LỤA, ĐÈN NẾN, HOA)
  // =========================================================================
  if (kind === 'yard-party-cocktail-table') {
    const blushSatin = t.mat(new THREE.MeshStandardMaterial({ color: '#F48FB1', roughness: 0.38, metalness: 0.12 }));
    const roseMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FB7185', roughness: 0.42 }));
    const leafMat = t.mat(new THREE.MeshStandardMaterial({ color: '#589C6D', roughness: 0.65 }));
    const marbleTex = makeTex(t, 256, 256, (ctx, s) => {
      ctx.fillStyle = '#FAF8F5';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(180, 175, 168, 0.32)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * 44);
        ctx.bezierCurveTo(s * 0.3, i * 44 + 18, s * 0.65, i * 44 - 22, s, i * 44 + 8);
        ctx.stroke();
      }
    });
    const marbleMat = t.mat(new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.24, metalness: 0.08 }));

    // Sculpted hourglass pleated linen skirt using sinusoidal radial LatheGeometry!
    const profile: THREE.Vector2[] = [];
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      const y = f * 0.99;
      const waistPinch = Math.exp(-Math.pow((f - 0.56) * 3.8, 2));
      const baseFlare = 0.36 - 0.245 * waistPinch + (f > 0.56 ? (f - 0.56) * 0.04 : 0);
      profile.push(new THREE.Vector2(Math.max(0.095, baseFlare), y));
    }
    const skirtGeo = new THREE.LatheGeometry(profile, 44);
    const pos = skirtGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const ang = Math.atan2(z, x);
      const waistDist = Math.abs(y / 0.99 - 0.56);
      const pleat = 1 + Math.sin(ang * 14) * 0.045 * Math.min(1, waistDist * 2.5);
      pos.setXYZ(i, (x / Math.max(0.001, r)) * r * pleat, y, (z / Math.max(0.001, r)) * r * pleat);
    }
    skirtGeo.computeVertexNormals();
    const skirt = new THREE.Mesh(t.geo(skirtGeo), creamMat);
    skirt.castShadow = castShadows;
    skirt.receiveShadow = castShadows;
    group.add(skirt);

    // Veined white marble tabletop + sleek brass bevel rim
    const top = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.37, 0.365, 0.036, 28)), marbleMat);
    top.position.y = 1.008;
    top.castShadow = castShadows;
    top.receiveShadow = castShadows;
    const topRim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.37, 0.009, 8, 32)), goldMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = 1.022;
    group.add(top, topRim);

    // Wide satin ribbon sash + sculpted double-loop bow + gracefully draping tails
    const sash = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.122, 0.126, 0.068, 28)), blushSatin);
    sash.position.y = 0.556;
    const bowKnot = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.044, 0.056, 0.038)), blushSatin);
    bowKnot.position.set(0, 0.556, 0.132);
    for (const side of [-1, 1] as const) {
      const loop = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.042, 0.018, 8, 16)), blushSatin);
      loop.scale.set(1.25, 0.78, 0.65);
      loop.position.set(side * 0.052, 0.562, 0.138);
      loop.rotation.z = side * -0.25;
      group.add(loop);

      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.018, 0.535, 0.135),
        new THREE.Vector3(side * 0.042, 0.42, 0.185),
        new THREE.Vector3(side * 0.068, 0.28, 0.255),
      ]);
      const tail = new THREE.Mesh(t.geo(new THREE.TubeGeometry(tailCurve, 12, 0.016, 6, false)), blushSatin);
      tail.scale.set(1.1, 1, 0.35);
      group.add(tail);
    }
    group.add(sash, bowKnot);

    // Hurricane glass candle lantern with warm flickering pillar candle
    const candleMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFF3B0', emissive: '#FFAA33', emissiveIntensity: 1.3 }));
    const lBase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.056, 0.062, 0.018, 16)), goldMat);
    lBase.position.set(-0.04, 1.035, -0.04);
    const pillar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.034, 0.095, 12)), creamMat);
    pillar.position.set(-0.04, 1.088, -0.04);
    const flame = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.012, 0.034, 8)), candleMat);
    flame.position.set(-0.04, 1.152, -0.04);
    const glassCyl = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.052, 0.052, 0.155, 16, 1, true)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#FFFBEB', transparent: true, opacity: 0.28, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false }))
    );
    glassCyl.position.set(-0.04, 1.12, -0.04);
    const lRim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.052, 0.004, 6, 18)), goldMat);
    lRim.rotation.x = Math.PI / 2;
    lRim.position.set(-0.04, 1.198, -0.04);
    group.add(lBase, pillar, flame, glassCyl, lRim);

    // Petite brass bud vase with 3 pink roses & eucalyptus sprigs
    const vase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.034, 0.095, 12)), goldMat);
    vase.position.set(0.09, 1.072, -0.07);
    group.add(vase);
    for (const [rx, ry, rz] of [[0.09, 1.15, -0.07], [0.068, 1.135, -0.052], [0.114, 1.135, -0.08]] as const) {
      const rMesh = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 10, 8)), rx === 0.09 ? roseMat : blushSatin);
      rMesh.position.set(rx, ry, rz);
      group.add(rMesh);
    }
    const sprig = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.034, 8, 6)), leafMat);
    sprig.scale.set(1.2, 0.5, 0.7);
    sprig.position.set(0.09, 1.12, -0.07);
    group.add(sprig);

    // 2 crystal champagne coupes with sparkling rosé
    const glassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.42, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false }));
    const roseLiquid = t.mat(new THREE.MeshStandardMaterial({ color: '#FDA4AF', roughness: 0.16 }));
    for (const [gx, gz] of [[-0.14, 0.12], [0.14, 0.10]] as const) {
      const foot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.034, 0.008, 14)), glassMat);
      foot.position.set(gx, 1.03, gz);
      const stem = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.005, 0.006, 0.088, 8)), glassMat);
      stem.position.set(gx, 1.076, gz);
      const bowl = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.046, 0.014, 0.046, 16)), glassMat);
      bowl.position.set(gx, 1.14, gz);
      const wine = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.040, 0.018, 0.024, 14)), roseLiquid);
      wine.position.set(gx, 1.14, gz);
      group.add(foot, stem, bowl, wine);
    }

    return {
      handled: true,
      updateBadge: (elapsed) => {
        candleMat.emissiveIntensity = 1.08 + Math.sin(elapsed * 5.8) * 0.28;
      },
    };
  }

  // =========================================================================
  // TIỆC NGOÀI TRỜI 3: DÂY CỜ LỄ HỘI SÂN VƯỜN (CỜ TAM GIÁC PHẲNG CHUẨN, KHÔNG LỖI HÌNH HỌC!)
  // =========================================================================
  if (kind === 'yard-party-bunting-poles') {
    for (const sx of [-1.36, 1.36]) {
      const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.075, 0.092, 0.036, 14)), ironMat);
      base.position.set(sx, 0.018, 0);
      base.receiveShadow = castShadows;
      const pole = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.016, 0.021, 2.38, 12)), ironMat);
      pole.position.set(sx, 1.20, 0);
      pole.castShadow = castShadows;
      const collar = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.022, 0.008, 8, 12)), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(sx, 2.34, 0);
      const fin = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.034, 12, 10)), goldMat);
      fin.position.set(sx, 2.41, 0);
      group.add(base, pole, collar, fin);
    }

    const cols = ['#FF8FAB', '#FCD34D', '#7DD3FC', '#6EE7B7', '#C4B5FD'];
    const flagMats = cols.map((c) => t.mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.58, side: THREE.DoubleSide })));
    const bulbMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFF6CC', emissive: '#FFBE3B', emissiveIntensity: 1.3 }));
    const pennantGeo = createPennantGeo(t, 0.078, 0.165);
    const flags: THREE.Mesh[] = [];

    // Crisp flat triangular fabric pennants hanging cleanly straight down from two sagging cords
    for (const [sag, yTop, count, offset] of [
      [0.34, 2.26, 13, 0],
      [0.24, 1.94, 11, 2],
    ] as const) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 18; i++) {
        const u = i / 18;
        pts.push(new THREE.Vector3(-1.36 + u * 2.72, yTop - Math.sin(u * Math.PI) * sag, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(curve, 32, 0.007, 6, false)), whiteMat));

      for (let f = 1; f <= count; f++) {
        const u = f / (count + 1);
        const p = curve.getPointAt(u);
        const flag = new THREE.Mesh(pennantGeo, flagMats[(f + offset) % flagMats.length]);
        flag.position.set(p.x, p.y - 0.002, 0);
        flag.castShadow = castShadows;
        group.add(flag);
        flags.push(flag);
      }
    }

    // Separate warm globe string-light garland gracefully swooping slightly above the upper bunting
    const bulbPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      bulbPts.push(new THREE.Vector3(-1.36 + u * 2.72, 2.34 - Math.sin(u * Math.PI) * 0.24, 0.02));
    }
    const bulbCurve = new THREE.CatmullRomCurve3(bulbPts);
    group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(bulbCurve, 28, 0.004, 5, false)), ironMat));
    for (let b = 1; b < 9; b++) {
      const p = bulbCurve.getPointAt(b / 9);
      const sock = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.013, 0.022, 8)), ironMat);
      sock.position.set(p.x, p.y - 0.012, p.z);
      const bulb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.026, 10, 8)), bulbMat);
      bulb.position.set(p.x, p.y - 0.036, p.z);
      group.add(sock, bulb);
    }

    return {
      handled: true,
      updateBadge: (elapsed) => {
        bulbMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 3.0) * 0.32;
        flags.forEach((f, idx) => {
          f.rotation.x = Math.sin(elapsed * 2.1 + idx * 0.48) * 0.09;
        });
      },
    };
  }

  // =========================================================================
  // TIỆC NGOÀI TRỜI 4: XE XÔ ĐÁ & BÓNG BAY TIỆC
  // =========================================================================
  if (kind === 'yard-party-champagne-stand') {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const post = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.86, 8)), goldMat);
      post.position.set(Math.cos(a) * 0.28, 0.46, Math.sin(a) * 0.28);
      const wheel = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 10)), ironMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(Math.cos(a) * 0.28, 0.036, Math.sin(a) * 0.28);
      group.add(post, wheel);
    }
    for (const ty of [0.22, 0.86]) {
      const slab = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.32, 0.32, 0.032, 22)), whiteMat);
      slab.position.y = ty;
      slab.receiveShadow = castShadows;
      const rim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.32, 0.014, 8, 24)), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = ty + 0.028;
      group.add(slab, rim);
    }
    const bucket = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.105, 0.075, 0.19, 16)), brassMat);
    bucket.position.set(-0.11, 0.97, -0.02);
    const ice = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.092, 0.092, 0.025, 14)), snowMat);
    ice.position.set(-0.11, 1.055, -0.02);
    const bottle = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.034, 0.04, 0.20, 12)), t.mat(new THREE.MeshStandardMaterial({ color: '#1F5C38', roughness: 0.2 })));
    bottle.position.set(-0.11, 1.12, -0.02);
    bottle.rotation.z = 0.22;
    const foil = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.015, 0.024, 0.10, 10)), goldMat);
    foil.position.set(-0.145, 1.24, -0.02);
    foil.rotation.z = 0.22;
    for (const [fx, fy, fz] of [[0.14, 0.93, 0.04], [0.20, 0.93, -0.02], [0.10, 0.93, -0.05], [0.145, 1.03, -0.01]] as const) {
      const glass = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.012, 0.095, 10)), t.mat(new THREE.MeshStandardMaterial({ color: '#FFE8B6', roughness: 0.15 })));
      glass.position.set(fx, fy, fz);
      group.add(glass);
    }
    const balloonGrp = new THREE.Group();
    const bCols = ['#FF9BB8', '#FCD34D', '#FAF5EE', '#93C5FD'];
    [[0.02, 1.56, -0.18, 0.13], [-0.12, 1.70, -0.22, 0.14], [0.14, 1.68, -0.14, 0.125], [0.0, 1.84, -0.20, 0.13]].forEach(([bx, by, bz, br], idx) => {
      const bStr = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.24, 0.88, -0.14), new THREE.Vector3(bx, by - br, bz)]);
      balloonGrp.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(bStr, 8, 0.003, 4, false)), goldMat));
      const bMesh = new THREE.Mesh(t.geo(new THREE.SphereGeometry(br, 16, 14)), t.mat(new THREE.MeshStandardMaterial({ color: bCols[idx], roughness: 0.2, metalness: idx === 1 ? 0.6 : 0.1 })));
      bMesh.position.set(bx, by, bz);
      bMesh.scale.set(1, 1.12, 1);
      bMesh.castShadow = castShadows;
      balloonGrp.add(bMesh);
    });
    group.add(bucket, ice, bottle, foil, balloonGrp);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        balloonGrp.rotation.z = Math.sin(elapsed * 1.4) * 0.04;
        balloonGrp.position.y = Math.sin(elapsed * 1.8) * 0.025;
      },
    };
  }

  // =========================================================================
  // THIÊN NHIÊN 1: HỒ ĐÁ HOA SEN MINI & CÁ KOI (TINH XẢO, NƯỚC NGỌC BÍCH, KOI BƠI)
  // =========================================================================
  if (kind === 'yard-nature-lotus-basin') {
    const pondTex = makeTex(t, 256, 256, (ctx, s) => {
      const g = ctx.createRadialGradient(s / 2, s / 2, 18, s / 2, s / 2, s / 2);
      g.addColorStop(0, '#5AD1D8');
      g.addColorStop(0.55, '#2E98A8');
      g.addColorStop(1, '#1B5E6F');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      // Soft underwater pebbles & caustic highlights
      for (let i = 0; i < 42; i++) {
        const a = i * 2.39996;
        const r = 18 + (i % 7) * 14;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(20,60,72,0.22)';
        ctx.beginPath();
        ctx.ellipse(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, 10, 6, a, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const waterMat = t.mat(new THREE.MeshStandardMaterial({ map: pondTex, roughness: 0.10, metalness: 0.24 }));
    const padTex = makeTex(t, 128, 128, (ctx, s) => {
      ctx.fillStyle = '#3D914E';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(134, 214, 128, 0.42)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(s / 2, s / 2);
        ctx.lineTo(s / 2 + Math.cos(a) * 60, s / 2 + Math.sin(a) * 60);
        ctx.stroke();
      }
    });
    const padMat = t.mat(new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.62 }));
    const lotusPink = t.mat(new THREE.MeshStandardMaterial({ color: '#FF91BA', roughness: 0.40 }));
    const lotusDeepPink = t.mat(new THREE.MeshStandardMaterial({ color: '#F472B6', roughness: 0.42 }));
    const lotusWhite = t.mat(new THREE.MeshStandardMaterial({ color: '#FFF7FA', roughness: 0.38 }));
    const bambooMat = t.mat(new THREE.MeshStandardMaterial({ color: '#7CA854', roughness: 0.54 }));
    const bambooNodeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#58783A', roughness: 0.62 }));
    const mossMat = t.mat(new THREE.MeshStandardMaterial({ color: '#64A34C', roughness: 0.88 }));
    const rockDarkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#7C827D', roughness: 0.88 }));
    const rockSlateMat = t.mat(new THREE.MeshStandardMaterial({ color: '#9DA29B', roughness: 0.84 }));

    // Sculpted recessed outer rim collar seated flush on lawn
    const rimCollar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.64, 0.70, 0.12, 28)), rockDarkMat);
    rimCollar.position.y = 0.06;
    rimCollar.receiveShadow = castShadows;
    const water = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.56, 0.56, 0.024, 32)), waterMat);
    water.position.y = 0.126;
    group.add(rimCollar, water);

    // Varied smooth organic slate boulders + mossy accents framing the edge naturally
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2;
      const r = 0.60 + (i % 3 === 0 ? 0.02 : -0.01);
      const rGeo = createOrganicRockGeo(t, 0.135 + (i % 3) * 0.022, 0.10 + (i % 2) * 0.04, 0.105 + ((i + 1) % 2) * 0.02, i * 1.7, 2);
      const rock = new THREE.Mesh(rGeo, i % 3 === 0 ? rockSlateMat : i % 3 === 1 ? rockDarkMat : stoneMat);
      rock.position.set(Math.cos(a) * r, 0.095, Math.sin(a) * r);
      rock.rotation.y = -a + i * 0.4;
      rock.castShadow = castShadows;
      rock.receiveShadow = castShadows;
      group.add(rock);
      if (i % 4 === 0) {
        const mTuft = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.06, 8, 6)), mossMat);
        mTuft.scale.set(1.3, 0.42, 1.0);
        mTuft.position.set(Math.cos(a) * (r + 0.04), 0.115, Math.sin(a) * (r + 0.04));
        group.add(mTuft);
      }
    }

    // Tall graceful reed/cattail clump at rear-left edge
    for (let r = 0; r < 5; r++) {
      const rx = -0.36 + (r - 2) * 0.045;
      const rz = -0.44 + (r % 2) * 0.05;
      const rh = 0.48 + (r % 3) * 0.14;
      const stalk = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.006, 0.009, rh, 6)), t.mat(new THREE.MeshStandardMaterial({ color: '#4E8F4E', roughness: 0.7 })));
      stalk.position.set(rx, 0.12 + rh * 0.5, rz);
      stalk.rotation.z = (r - 2) * 0.08;
      group.add(stalk);
      if (r === 1 || r === 3) {
        const cat = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.017, 0.017, 0.11, 8)), barkMat);
        cat.position.set(rx + (r - 2) * 0.03, 0.12 + rh - 0.06, rz);
        cat.rotation.z = (r - 2) * 0.08;
        group.add(cat);
      }
    }

    // Broad cupped notched lotus lily pads
    for (const [px, pz, pr, ry] of [
      [-0.22, 0.14, 0.145, 0.4],
      [0.24, -0.06, 0.135, 2.1],
      [-0.06, -0.26, 0.115, -1.2],
      [0.14, 0.30, 0.105, 0.9],
    ] as const) {
      const pad = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(pr, pr * 0.92, 0.016, 18, 1, false, 0.32, Math.PI * 1.82)), padMat);
      pad.position.set(px, 0.144, pz);
      pad.rotation.y = ry;
      pad.receiveShadow = castShadows;
      group.add(pad);
    }

    // Multi-ring exquisite blooming lotus blossoms around golden seed pods
    const buildLotus = (lx: number, lz: number, white: boolean) => {
      const g = new THREE.Group();
      g.position.set(lx, 0.152, lz);
      const outerMat = white ? lotusWhite : lotusDeepPink;
      const innerMat = white ? lotusWhite : lotusPink;
      for (let p = 0; p < 8; p++) {
        const pa = (p / 8) * Math.PI * 2;
        const pet = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.042, 8, 6)), outerMat);
        pet.scale.set(0.62, 0.35, 1.38);
        pet.position.set(Math.sin(pa) * 0.048, 0.016, Math.cos(pa) * 0.048);
        pet.rotation.set(-0.42, pa, 0);
        g.add(pet);
      }
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2 + 0.25;
        const pet = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.032, 8, 6)), innerMat);
        pet.scale.set(0.58, 0.48, 1.18);
        pet.position.set(Math.sin(pa) * 0.026, 0.030, Math.cos(pa) * 0.026);
        pet.rotation.set(-0.78, pa, 0);
        g.add(pet);
      }
      const pod = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.012, 0.022, 10)), goldMat);
      pod.position.y = 0.03;
      g.add(pod);
      group.add(g);
    };
    buildLotus(-0.18, 0.12, false);
    buildLotus(0.22, -0.08, true);

    // Twine-bound bamboo kakehi water spout pouring a sleek curved translucent water arc
    const bPost = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.030, 0.034, 0.56, 12)), bambooMat);
    bPost.position.set(0.08, 0.30, -0.58);
    bPost.castShadow = castShadows;
    for (const ny of [0.22, 0.38, 0.52]) {
      const node = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.032, 0.005, 6, 12)), bambooNodeMat);
      node.rotation.x = Math.PI / 2;
      node.position.set(0.08, ny, -0.58);
      group.add(node);
    }
    const bSpout = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.025, 0.36, 12)), bambooMat);
    bSpout.rotation.x = Math.PI / 2 + 0.16;
    bSpout.position.set(0.08, 0.44, -0.45);
    const twine = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.036, 0.008, 6, 12)), barkMat);
    twine.position.set(0.08, 0.46, -0.55);
    const arcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.41, -0.28),
      new THREE.Vector3(0.08, 0.32, -0.22),
      new THREE.Vector3(0.08, 0.135, -0.18),
    ]);
    const stream = new THREE.Mesh(
      t.geo(new THREE.TubeGeometry(arcCurve, 14, 0.009, 8, false)),
      t.mat(new THREE.MeshBasicMaterial({ color: '#E0F7FF', transparent: true, opacity: 0.78 }))
    );
    const rippleMat = t.mat(new THREE.MeshBasicMaterial({ color: '#E0F7FF', transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
    const rippleA = new THREE.Mesh(t.geo(new THREE.RingGeometry(0.03, 0.044, 20)), rippleMat);
    rippleA.rotation.x = -Math.PI / 2;
    rippleA.position.set(0.08, 0.141, -0.18);
    const rippleB = new THREE.Mesh(t.geo(new THREE.RingGeometry(0.03, 0.044, 20)), rippleMat);
    rippleB.rotation.x = -Math.PI / 2;
    rippleB.position.set(0.08, 0.141, -0.18);
    group.add(bPost, bSpout, twine, stream, rippleA, rippleB);

    // 2 articulated swimming koi fish with tails & bright markings
    const buildKoi = (bodyCol: string, spotCol: string) => {
      const k = new THREE.Group();
      const bMat = t.mat(new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.28 }));
      const sMat = t.mat(new THREE.MeshStandardMaterial({ color: spotCol, roughness: 0.28 }));
      const body = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.028, 12, 8)), bMat);
      body.scale.set(0.66, 0.52, 1.95);
      const spot = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.018, 8, 6)), sMat);
      spot.scale.set(0.8, 0.5, 1.2);
      spot.position.set(0, 0.008, 0.014);
      const tailShape = new THREE.Shape();
      tailShape.moveTo(0, 0);
      tailShape.lineTo(0.024, 0.038);
      tailShape.lineTo(0, 0.02);
      tailShape.lineTo(-0.024, 0.038);
      tailShape.closePath();
      const tail = new THREE.Mesh(t.geo(new THREE.ShapeGeometry(tailShape)), t.mat(new THREE.MeshStandardMaterial({ color: spotCol, roughness: 0.4, side: THREE.DoubleSide })));
      tail.rotation.x = -Math.PI / 2;
      tail.position.z = -0.048;
      k.add(body, spot, tail);
      group.add(k);
      return { k, tail };
    };
    const koiA = buildKoi('#F97316', '#FFF7ED');
    const koiB = buildKoi('#FFFFFF', '#EF4444');

    return {
      handled: true,
      updateBadge: (elapsed) => {
        const a1 = elapsed * 0.72;
        koiA.k.position.set(Math.cos(a1) * 0.29, 0.136, Math.sin(a1) * 0.24);
        koiA.k.rotation.y = -a1;
        koiA.tail.rotation.z = Math.sin(elapsed * 8.5) * 0.35;

        const a2 = -elapsed * 0.56 + 2.2;
        koiB.k.position.set(Math.cos(a2) * 0.37, 0.134, Math.sin(a2) * 0.33);
        koiB.k.rotation.y = -a2 + Math.PI;
        koiB.tail.rotation.z = Math.sin(elapsed * 7.8 + 1.5) * 0.35;

        const r1 = (elapsed * 0.75) % 1;
        rippleA.scale.setScalar(0.7 + r1 * 2.4);
        const r2 = (elapsed * 0.75 + 0.5) % 1;
        rippleB.scale.setScalar(0.7 + r2 * 2.4);
        rippleMat.opacity = 0.45 * (1 - r1 * 0.5);
      },
    };
  }

  // =========================================================================
  // THIÊN NHIÊN 2: GIÀN HOA TỬ ĐẰNG TÍM (KHUNG SẮT MẢNH THANH LỊCH + SUỐI HOA MỀM MẠI!)
  // =========================================================================
  if (kind === 'yard-nature-wisteria-arch') {
    const darkIronMat = t.mat(new THREE.MeshStandardMaterial({ color: '#333C42', roughness: 0.38, metalness: 0.65 }));
    const leafMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4E9454', roughness: 0.7 }));
    const leafLightMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6FB86D', roughness: 0.68 }));
    const wistCols = ['#A78BFA', '#C4B5FD', '#DDD6FE', '#F3E8FF', '#F5D0FE'];
    const wistMats = wistCols.map((c) => t.mat(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.08, roughness: 0.46 })));
    const fairyMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFF6CC', emissive: '#FFBE3B', emissiveIntensity: 1.15 }));

    // Slender graceful round wrought-iron posts (r=0.032 — airy, refined, NEVER chunky logs!)
    for (const sx of [-1.06, 1.06]) {
      for (const sz of [-0.34, 0.34]) {
        const foot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.068, 0.082, 0.04, 12)), stoneMat);
        foot.position.set(sx, 0.02, sz);
        const collar = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.038, 0.01, 8, 12)), darkIronMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(sx, 0.048, sz);
        const post = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.032, 2.28, 12)), darkIronMat);
        post.position.set(sx, 1.18, sz);
        post.castShadow = castShadows;
        const cap = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.038, 10, 8)), goldMat);
        cap.position.set(sx, 2.34, sz);
        group.add(foot, collar, post, cap);
      }
      // Graceful side cross-rungs & filigree scrollwork linking front/back posts
      for (const ry of [0.55, 1.10, 1.65, 2.26]) {
        const rung = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.68, 8)), darkIronMat);
        rung.rotation.x = Math.PI / 2;
        rung.position.set(sx, ry, 0);
        group.add(rung);
      }
      const sideArch = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.28, 0.01, 6, 16, Math.PI)), darkIronMat);
      sideArch.rotation.y = Math.PI / 2;
      sideArch.position.set(sx, 1.98, 0);
      group.add(sideArch);

      // Delicate arched scroll brackets curving upward toward overhead rafters
      const inward = sx < 0 ? 1 : -1;
      for (const sz of [-0.34, 0.34]) {
        const brkCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx, 1.92, sz),
          new THREE.Vector3(sx + inward * 0.14, 2.16, sz),
          new THREE.Vector3(sx + inward * 0.30, 2.30, sz),
        ]);
        group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(brkCurve, 12, 0.01, 6, false)), darkIronMat));
      }
    }

    // Airy gently arched lattice pergola roof
    for (const rz of [-0.34, -0.11, 0.11, 0.34]) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.26, 2.28, rz),
        new THREE.Vector3(-0.65, 2.48, rz),
        new THREE.Vector3(0, 2.55, rz),
        new THREE.Vector3(0.65, 2.48, rz),
        new THREE.Vector3(1.26, 2.28, rz),
      ]);
      const beam = new THREE.Mesh(t.geo(new THREE.TubeGeometry(archCurve, 24, 0.016, 8, false)), darkIronMat);
      beam.castShadow = castShadows;
      group.add(beam);
    }
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.21;
      const arcY = 2.55 - (x * x) * 0.16;
      const slat = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.88, 6)), darkIronMat);
      slat.rotation.x = Math.PI / 2;
      slat.position.set(x, arcY, 0);
      group.add(slat);
    }

    // Climbing gnarled vine tendrils twisting lightly up the outer posts
    for (const sx of [-1.06, 1.06]) {
      const vPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 14; i++) {
        const f = i / 14;
        const a = f * Math.PI * 3.5;
        vPts.push(new THREE.Vector3(sx + Math.cos(a) * 0.042, 0.10 + f * 2.18, 0.34 + Math.sin(a) * 0.042));
      }
      group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vPts), 28, 0.013, 6, false)), barkMat));
    }

    // Lush emerald canopy leaves + dense cascading waterfall of SLENDER tapering wisteria racemes!
    for (let i = 0; i < 24; i++) {
      const fx = -1.04 + (i / 23) * 2.08;
      const arcY = 2.55 - (fx * fx) * 0.155;
      const gz = ((i % 3) - 1) * 0.24 + Math.sin(i * 1.9) * 0.08;
      const tuft = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.15, 10, 8)), i % 2 === 0 ? leafMat : leafLightMat);
      tuft.scale.set(1.25, 0.38, 1.10);
      tuft.position.set(fx, arcY + 0.05, gz);
      group.add(tuft);
    }

    const racemes: THREE.Group[] = [];
    for (let i = 0; i < 28; i++) {
      const fx = -0.96 + (i / 27) * 1.92;
      const arcY = 2.53 - (fx * fx) * 0.155;
      const gz = ((i % 4) - 1.5) * 0.20 + Math.sin(i * 2.7) * 0.06;
      const rg = new THREE.Group();
      rg.position.set(fx, arcY - 0.01, gz);
      const count = 6 + (i % 4);
      for (let b = 0; b < count; b++) {
        const f = b / Math.max(1, count - 1);
        const rad = 0.036 * (1 - f * 0.56); // delicate tapering tip!
        const cIdx = Math.min(wistMats.length - 1, Math.floor(f * 3.8 + (i % 2)));
        const blossom = new THREE.Mesh(t.geo(new THREE.SphereGeometry(rad, 7, 6)), wistMats[cIdx]);
        blossom.position.set(Math.sin(b * 1.6 + i) * 0.012, -b * 0.066, Math.cos(b * 1.4 + i) * 0.012);
        rg.add(blossom);
      }
      if (i % 5 === 0) {
        const fb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.016, 6, 6)), fairyMat);
        fb.position.set(0, -0.14, 0.04);
        rg.add(fb);
      }
      racemes.push(rg);
      group.add(rg);
    }

    return {
      handled: true,
      updateBadge: (elapsed) => {
        racemes.forEach((g, idx) => {
          g.rotation.z = Math.sin(elapsed * 1.5 + idx * 0.42) * 0.055;
          g.rotation.x = Math.cos(elapsed * 1.1 + idx * 0.31) * 0.028;
        });
        fairyMat.emissiveIntensity = 0.95 + Math.sin(elapsed * 2.8) * 0.25;
      },
    };
  }

  // =========================================================================
  // THIÊN NHIÊN 3: LUỐNG THẢO MỘC GỖ THƠM (XUM XUÊ, CHI TIẾT, ĐẦY ĐẶN!)
  // =========================================================================
  if (kind === 'yard-nature-herb-bed') {
    const soilTex = makeTex(t, 128, 128, (ctx, s) => {
      ctx.fillStyle = '#4B3423';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#5C402B' : '#3A2619';
        ctx.beginPath();
        ctx.arc((i * 47) % s, (i * 83) % s, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const soilMat = t.mat(new THREE.MeshStandardMaterial({ map: soilTex, roughness: 0.96 }));
    const frame = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.52, 0.28, 0.74)), woodWarmMat);
    frame.position.y = 0.14;
    frame.castShadow = castShadows;
    frame.receiveShadow = castShadows;
    // Recessed horizontal plank trim line + wide chamfered cedar top ledge + matte iron corner brackets
    const plankGroove = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.53, 0.016, 0.75)), woodDarkMat);
    plankGroove.position.y = 0.14;
    const rim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.60, 0.046, 0.82)), woodDarkMat);
    rim.position.y = 0.286;
    rim.receiveShadow = castShadows;
    const soil = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.42, 0.032, 0.64)), soilMat);
    soil.position.y = 0.296;
    group.add(frame, plankGroove, rim, soil);
    for (const cx of [-0.755, 0.755]) {
      for (const cz of [-0.365, 0.365]) {
        const bracket = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.06, 0.28, 0.06)), ironMat);
        bracket.position.set(cx, 0.14, cz);
        group.add(bracket);
      }
    }

    const greenDark = t.mat(new THREE.MeshStandardMaterial({ color: '#2F6F41', roughness: 0.76 }));
    const greenMid = t.mat(new THREE.MeshStandardMaterial({ color: '#4B9654', roughness: 0.72 }));
    const greenFresh = t.mat(new THREE.MeshStandardMaterial({ color: '#6FB861', roughness: 0.68 }));
    const lavMat = t.mat(new THREE.MeshStandardMaterial({ color: '#9D7BEA', roughness: 0.52 }));
    const lavDeep = t.mat(new THREE.MeshStandardMaterial({ color: '#7C5CD6', roughness: 0.54 }));
    const mumOrange = t.mat(new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.48 }));
    const mumGold = t.mat(new THREE.MeshStandardMaterial({ color: '#FCD34D', roughness: 0.48 }));
    const copperMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D07A4E', roughness: 0.28, metalness: 0.72 }));

    // 1. Lush overflowing Rosemary bush (left) — 16 slender needle sprigs
    for (let r = 0; r < 16; r++) {
      const a = (r / 16) * Math.PI * 2;
      const rad = 0.04 + (r % 3) * 0.065;
      const sprig = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.028, 0.24 + (r % 2) * 0.07, 6)), r % 2 === 0 ? greenDark : greenMid);
      sprig.position.set(-0.50 + Math.cos(a) * rad, 0.41, Math.sin(a) * rad * 1.15);
      sprig.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
      sprig.castShadow = castShadows;
      group.add(sprig);
    }
    // 2. Dense packed Lavender hedge (mid-left) — 18 stalks + tapering violet spikes
    for (let l = 0; l < 18; l++) {
      const col = l % 6;
      const row = Math.floor(l / 6);
      const sx = -0.28 + col * 0.052 + (row % 2) * 0.02;
      const sz = -0.18 + row * 0.16 + Math.sin(l * 2.1) * 0.03;
      const h = 0.22 + (l % 3) * 0.055;
      const stalk = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.006, 0.009, h, 5)), greenDark);
      stalk.position.set(sx, 0.31 + h * 0.5, sz);
      stalk.rotation.z = Math.sin(l * 1.7) * 0.18;
      stalk.rotation.x = Math.cos(l * 1.3) * 0.14;
      const spike = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.026, 7, 6)), l % 2 === 0 ? lavMat : lavDeep);
      spike.scale.set(0.75, 2.5, 0.75);
      spike.position.set(sx - Math.sin(stalk.rotation.z) * h * 0.55, 0.33 + h, sz + Math.sin(stalk.rotation.x) * h * 0.45);
      group.add(stalk, spike);
    }
    // 3. Abundant Sweet Basil rosettes (mid-right) — overlapping cupped vibrant leaves
    for (let b = 0; b < 14; b++) {
      const a = (b / 14) * Math.PI * 2;
      const rad = b < 6 ? 0.05 : 0.14;
      const lf = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.068, 10, 8)), b % 2 === 0 ? greenFresh : greenMid);
      lf.scale.set(1.18, 0.56, 0.94);
      lf.position.set(0.18 + Math.cos(a) * rad, 0.37 + (b < 6 ? 0.06 : 0.01), Math.sin(a) * rad * 1.15);
      lf.rotation.y = a;
      lf.castShadow = castShadows;
      group.add(lf);
    }
    // 4. Ruffled golden Marigolds (right) — full cushions with bright multi-blossom clusters
    for (let m = 0; m < 10; m++) {
      const mx = 0.46 + ((m % 3) - 1) * 0.10 + Math.sin(m) * 0.02;
      const mz = -0.16 + Math.floor(m / 3) * 0.13;
      const tuft = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.062, 8, 6)), greenDark);
      tuft.scale.set(1.1, 0.65, 1.0);
      tuft.position.set(mx, 0.34, mz);
      const fl = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 8, 6)), m % 2 === 0 ? mumOrange : mumGold);
      fl.scale.set(1.15, 0.72, 1.15);
      fl.position.set(mx, 0.41 + (m % 2) * 0.025, mz);
      group.add(tuft, fl);
    }

    // Cute slanted wooden herb marker stakes along the front soil edge
    for (const [mx, col] of [[-0.50, '#2F6F41'], [-0.14, '#7C5CD6'], [0.18, '#4B9654'], [0.50, '#F59E0B']] as const) {
      const stake = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.018, 0.14, 0.008)), woodLightMat);
      stake.position.set(mx, 0.34, 0.25);
      const tag = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.095, 0.042, 0.012)), creamMat);
      tag.position.set(mx, 0.41, 0.255);
      tag.rotation.x = -0.35;
      const dot = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.068, 0.014, 0.014)), t.mat(new THREE.MeshStandardMaterial({ color: col })));
      dot.position.set(mx, 0.41, 0.258);
      dot.rotation.x = -0.35;
      group.add(stake, tag, dot);
    }

    // Detailed copper watering can with curved tubular handle, tapered spout & rose sprinkler head
    const canX = 0.60;
    const canZ = 0.48;
    const canBody = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.066, 0.078, 0.135, 16)), copperMat);
    canBody.position.set(canX, 0.068, canZ);
    canBody.castShadow = castShadows;
    const canRim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.066, 0.008, 6, 16)), brassMat);
    canRim.rotation.x = Math.PI / 2;
    canRim.position.set(canX, 0.134, canZ);
    const spout = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.010, 0.019, 0.14, 8)), copperMat);
    spout.rotation.z = -1.02;
    spout.position.set(canX + 0.105, 0.098, canZ);
    const roseHead = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.010, 0.018, 10)), brassMat);
    roseHead.rotation.z = -1.02;
    roseHead.position.set(canX + 0.172, 0.134, canZ);
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(canX - 0.065, 0.105, canZ),
      new THREE.Vector3(canX - 0.115, 0.15, canZ),
      new THREE.Vector3(canX - 0.055, 0.195, canZ),
      new THREE.Vector3(canX + 0.035, 0.135, canZ),
    ]);
    const handle = new THREE.Mesh(t.geo(new THREE.TubeGeometry(hCurve, 14, 0.008, 6, false)), brassMat);
    // Tiny garden hand trowel resting beside front corner
    const tHandle = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.09, 8)), woodDarkMat);
    tHandle.rotation.z = Math.PI / 2;
    tHandle.position.set(-0.56, 0.015, 0.48);
    const tBlade = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.032, 0.09, 6)), ironMat);
    tBlade.rotation.z = -Math.PI / 2;
    tBlade.scale.set(1, 1, 0.35);
    tBlade.position.set(-0.47, 0.015, 0.48);
    group.add(canBody, canRim, spout, roseHead, handle, tHandle, tBlade);
    return { handled: true };
  }

  // =========================================================================
  // THIÊN NHIÊN 4: TIỂU CẢNH ĐÁ RÊU, SUỐI MINI, DƯƠNG XỈ & BƯỚM CÁNH THẬT
  // =========================================================================
  if (kind === 'yard-nature-moss-stream-rocks') {
    const mossMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6AA84F', roughness: 0.9 }));
    const cloverMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4E9448', roughness: 0.84 }));
    const fernMat = t.mat(new THREE.MeshStandardMaterial({ color: '#3C8B48', roughness: 0.64, side: THREE.DoubleSide }));
    const graniteTex = makeTex(t, 128, 128, (ctx, s) => {
      const g = ctx.createLinearGradient(0, 0, 0, s);
      g.addColorStop(0, '#6CA653'); // natural mossy upper gradient blended right onto rock!
      g.addColorStop(0.32, '#8F9B82');
      g.addColorStop(0.55, '#9B9C95');
      g.addColorStop(1, '#787A74');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 140; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(40,45,42,0.18)';
        ctx.beginPath();
        ctx.arc((i * 53) % s, (i * 71) % s, 1.5 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const graniteMat = t.mat(new THREE.MeshStandardMaterial({ map: graniteTex, roughness: 0.86 }));

    // Flat clover moss base cushion blending softly onto the grass
    const mound = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.66, 0.72, 0.036, 26)), mossMat);
    mound.position.y = 0.018;
    mound.receiveShadow = castShadows;
    group.add(mound);

    // Shallow curving glassy streamlet winding organically between the rocks
    const streamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.039, -0.52),
      new THREE.Vector3(-0.08, 0.039, -0.14),
      new THREE.Vector3(0.08, 0.039, 0.22),
      new THREE.Vector3(0.30, 0.039, 0.56),
    ]);
    const streamGeo = new THREE.TubeGeometry(streamCurve, 26, 0.105, 8, false);
    const streamMesh = new THREE.Mesh(
      t.geo(streamGeo),
      t.mat(new THREE.MeshStandardMaterial({ color: '#58C4D4', roughness: 0.12, metalness: 0.22, transparent: true, opacity: 0.86 }))
    );
    streamMesh.scale.set(1, 0.14, 1);
    streamMesh.position.y = 0.035;
    group.add(streamMesh);

    // 4 sculpted organic mossy boulders (ZERO detached floating sphere caps!)
    const rockSpecs: Array<[number, number, number, number, number, number]> = [
      [-0.30, -0.06, 0.26, 0.26, 0.22, 1.2],
      [0.28, -0.10, 0.22, 0.20, 0.18, 3.7],
      [-0.14, 0.30, 0.15, 0.13, 0.13, 5.1],
      [0.26, 0.22, 0.12, 0.10, 0.11, 2.4],
    ];
    for (const [rx, rz, rw, rh, rd, seed] of rockSpecs) {
      const rock = new THREE.Mesh(createOrganicRockGeo(t, rw, rh, rd, seed, 3), graniteMat);
      rock.position.set(rx, 0.04, rz);
      rock.castShadow = castShadows;
      rock.receiveShadow = castShadows;
      group.add(rock);
    }
    // Tiny wet river pebbles nestled along the streamlet edge
    for (let p = 0; p < 8; p++) {
      const u = 0.1 + (p / 8) * 0.8;
      const pt = streamCurve.getPointAt(u);
      const side = p % 2 === 0 ? 1 : -1;
      const peb = new THREE.Mesh(createOrganicRockGeo(t, 0.042, 0.028, 0.036, p * 2.1, 1), stoneMat);
      peb.position.set(pt.x + side * 0.11, 0.032, pt.z);
      group.add(peb);
    }

    // Arching compound fern fronds (curved slender stem + paired leaflet blades!)
    const addFern = (fx: number, fz: number, angle: number, len: number) => {
      const fg = new THREE.Group();
      fg.position.set(fx, 0.038, fz);
      fg.rotation.y = angle;
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, len * 0.56, len * 0.34),
        new THREE.Vector3(0, len * 0.42, len * 0.90),
      ]);
      fg.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(stemCurve, 10, 0.005, 4, false)), cloverMat));
      for (let i = 1; i <= 6; i++) {
        const u = i / 6.5;
        const p = stemCurve.getPointAt(u);
        const w = 0.055 * (1 - u * 0.62);
        for (const side of [-1, 1] as const) {
          const lf = new THREE.Mesh(t.geo(new THREE.PlaneGeometry(w, 0.024)), fernMat);
          lf.position.set(side * (w * 0.52), p.y, p.z);
          lf.rotation.set(-0.7, side * 0.28, side * 0.15);
          fg.add(lf);
        }
      }
      group.add(fg);
    };
    addFern(-0.34, -0.32, 0.4, 0.38);
    addFern(-0.46, 0.12, -1.2, 0.34);
    addFern(0.42, -0.26, 2.3, 0.36);
    addFern(0.46, 0.12, 1.5, 0.30);
    addFern(-0.18, 0.40, -2.5, 0.28);

    // Layered white & lavender garden daisies on slender stems
    for (let d = 0; d < 7; d++) {
      const a = d * 0.95 + 0.35;
      const dx = Math.cos(a) * (0.46 + (d % 2) * 0.08);
      const dz = Math.sin(a) * 0.44;
      const pMat = d % 2 === 0 ? whiteMat : t.mat(new THREE.MeshStandardMaterial({ color: '#DDD6FE', roughness: 0.45 }));
      const stem = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.004, 0.005, 0.08, 5)), cloverMat);
      stem.position.set(dx, 0.07, dz);
      group.add(stem);
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.014, 6, 5)), pMat);
        pet.scale.set(1.5, 0.35, 0.72);
        pet.position.set(dx + Math.cos(pa) * 0.018, 0.112, dz + Math.sin(pa) * 0.018);
        pet.rotation.y = -pa;
        group.add(pet);
      }
      const mid = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.011, 6, 6)), goldMat);
      mid.position.set(dx, 0.116, dz);
      group.add(mid);
    }

    // Crisp delicate fluttering butterflies with real sculpted forewing+hindwing ShapeGeometry & antennae!
    const wingGeo = createButterflyWingGeo(t, 1.0);
    const flies: Array<{ g: THREE.Group; lW: THREE.Mesh; rW: THREE.Mesh; phase: number; rad: number }> = [];
    const bfPalettes: Array<[string, string]> = [
      ['#F9A8D4', '#BE185D'],
      ['#7DD3FC', '#0369A1'],
      ['#FDE047', '#B45309'],
    ];
    for (let i = 0; i < 3; i++) {
      const [mainCol, edgeCol] = bfPalettes[i];
      const wTex = makeTex(t, 64, 64, (ctx, s) => {
        ctx.fillStyle = mainCol;
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = edgeCol;
        ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.arc(s * 0.75, s * 0.3, 12, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.55, s * 0.72, 9, 0, Math.PI * 2); ctx.fill();
      });
      const wm = t.mat(new THREE.MeshBasicMaterial({ map: wTex, side: THREE.DoubleSide }));
      const bg = new THREE.Group();
      const body = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.004, 0.005, 0.05, 6)), ironMat);
      body.rotation.x = Math.PI / 2;
      const lW = new THREE.Mesh(wingGeo, wm);
      lW.rotation.x = -Math.PI / 2;
      const rW = new THREE.Mesh(wingGeo, wm);
      rW.rotation.x = -Math.PI / 2;
      rW.scale.x = -1;
      for (const side of [-1, 1] as const) {
        const ant = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.0015, 0.0015, 0.022, 4)), ironMat);
        ant.position.set(side * 0.006, 0.008, 0.032);
        ant.rotation.set(0.6, 0, side * -0.45);
        bg.add(ant);
      }
      bg.add(body, lW, rW);
      group.add(bg);
      flies.push({ g: bg, lW, rW, phase: i * 2.1, rad: 0.28 + i * 0.12 });
    }

    return {
      handled: true,
      updateBadge: (elapsed) => {
        for (const f of flies) {
          const tA = elapsed * 1.15 + f.phase;
          f.g.position.set(
            Math.cos(tA) * f.rad,
            0.52 + Math.sin(elapsed * 2.7 + f.phase) * 0.09,
            Math.sin(tA * 1.3) * f.rad * 0.82
          );
          f.g.rotation.y = -tA + Math.PI * 0.5;
          const flap = Math.sin(elapsed * 15 + f.phase) * 0.92;
          f.lW.rotation.y = flap;
          f.rW.rotation.y = -flap;
        }
      },
    };
  }

  return { handled: false };
}
