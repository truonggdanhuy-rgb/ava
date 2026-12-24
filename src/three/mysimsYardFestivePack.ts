import * as THREE from 'three';
import { YardItemKind } from '../types/mysimsYardFarm';
import type { YardDecorTracker } from './mysimsYardDecorPack';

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

function makeBlossomTex(
  t: YardDecorTracker,
  palette: string[],
  centerCol: string,
  twigCol: string,
  count: number,
  seed: number,
  isNeedle = false
): THREE.CanvasTexture {
  const rand = seededRng(seed);
  return makeCanvasTex(t, 256, 256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const half = s * 0.5;
    if (!isNeedle) {
      ctx.strokeStyle = twigCol;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2 + rand() * 0.4;
        ctx.beginPath();
        ctx.moveTo(half, half + 14);
        ctx.quadraticCurveTo(
          half + Math.cos(a) * 36,
          half + Math.sin(a) * 26,
          half + Math.cos(a) * 86,
          half + Math.sin(a) * 74
        );
        ctx.stroke();
      }
      for (let i = 0; i < count; i++) {
        const u = Math.pow(clamp01(rand()), 0.6);
        const a = rand() * Math.PI * 2;
        const cx = half + Math.cos(a) * u * (half * 0.78);
        const cy = half + Math.sin(a) * u * (half * 0.74);
        const col = palette[Math.floor(rand() * palette.length)];
        const rot = rand() * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        const sz = 8 + rand() * 9.5;
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(pa) * sz * 0.55, Math.sin(pa) * sz * 0.55, sz * 0.48, sz * 0.36, pa, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = centerCol;
        ctx.beginPath();
        ctx.arc(0, 0, sz * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Feathery evergreen fir / spruce needle spray
      for (let i = 0; i < count; i++) {
        const u = Math.pow(clamp01(rand()), 0.55);
        const a = rand() * Math.PI * 2;
        const cx = half + Math.cos(a) * u * (half * 0.72);
        const cy = half + Math.sin(a) * u * (half * 0.72);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a + (rand() - 0.5) * 0.55);
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        ctx.beginPath();
        ctx.ellipse(0, 0, 16 + rand() * 14, 4.2 + rand() * 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  });
}

function makeSprayCross(
  group: THREE.Group,
  t: YardDecorTracker,
  mat: THREE.Material,
  center: THREE.Vector3,
  size: number,
  rotY: number
) {
  const geo = t.geo(new THREE.PlaneGeometry(size, size));
  for (const ang of [rotY, rotY + Math.PI / 3, rotY + (Math.PI * 2) / 3]) {
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(center);
    m.rotation.set((Math.sin(ang * 2) * 0.22), ang, 0.08 * Math.cos(ang));
    group.add(m);
  }
}

export function buildYardFestivePackMesh(
  kind: YardItemKind,
  group: THREE.Group,
  t: YardDecorTracker,
  castShadows: boolean
): { handled: boolean; updateBadge?: (elapsed: number) => void } {
  const goldMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E2B44F', roughness: 0.26, metalness: 0.85 }));
  const brassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C89B46', roughness: 0.3, metalness: 0.78 }));
  const darkWoodMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4B2E1E', roughness: 0.72 }));
  const rosewoodMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6E2C22', roughness: 0.44 }));
  const redLacquerMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C62828', roughness: 0.28, metalness: 0.1 }));
  const crimsonMat = t.mat(new THREE.MeshStandardMaterial({ color: '#B71C1C', roughness: 0.62 }));
  const whiteMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FAF7F0', roughness: 0.5 }));
  const creamMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F3E8D4', roughness: 0.65 }));
  const blackMat = t.mat(new THREE.MeshStandardMaterial({ color: '#22262D', roughness: 0.44, metalness: 0.55 }));
  const stoneMat = t.mat(new THREE.MeshStandardMaterial({ color: '#B6B4AC', roughness: 0.88 }));
  const barkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#5A3B28', roughness: 0.88 }));
  const glow = (c: string, e: string, i = 1.15) =>
    t.mat(new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, roughness: 0.28 }));

  const addMiniLantern = (pos: THREE.Vector3, col: string, scale = 1, emissiveCol = '#FF6B4A') => {
    const lg = new THREE.Group();
    lg.position.copy(pos);
    lg.scale.setScalar(scale);
    const body = new THREE.Mesh(
      t.geo(new THREE.SphereGeometry(0.068, 12, 10)),
      glow(col, emissiveCol, 0.85)
    );
    body.scale.set(1, 0.82, 1);
    const capT = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.036, 0.018, 10)), goldMat);
    capT.position.y = 0.055;
    const capB = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.034, 0.028, 0.016, 10)), goldMat);
    capB.position.y = -0.054;
    const cord = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 5)), goldMat);
    cord.position.y = 0.098;
    const tassel = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.016, 0.085, 8)), crimsonMat);
    tassel.rotation.x = Math.PI;
    tassel.position.y = -0.105;
    lg.add(body, capT, capB, cord, tassel);
    group.add(lg);
    return body.material as THREE.MeshStandardMaterial;
  };

  const addGiftBox = (x: number, z: number, w: number, h: number, d: number, boxCol: string, ribCol: string, rotY = 0) => {
    const bg = new THREE.Group();
    bg.position.set(x, h * 0.5 + 0.002, z);
    bg.rotation.y = rotY;
    const bMat = t.mat(new THREE.MeshStandardMaterial({ color: boxCol, roughness: 0.48 }));
    const lMat = t.mat(new THREE.MeshStandardMaterial({ color: boxCol, roughness: 0.44 }));
    const rMat = t.mat(new THREE.MeshStandardMaterial({ color: ribCol, roughness: 0.32, metalness: 0.32 }));
    const box = new THREE.Mesh(t.geo(new THREE.BoxGeometry(w, h, d)), bMat);
    box.castShadow = castShadows;
    box.receiveShadow = castShadows;
    const lid = new THREE.Mesh(t.geo(new THREE.BoxGeometry(w + 0.020, 0.036, d + 0.020)), lMat);
    lid.position.y = h * 0.5 - 0.004;
    // Ribbons strictly proud of both box AND lid faces on all sides (ZERO coplanar z-fighting!)
    const rx = new THREE.Mesh(t.geo(new THREE.BoxGeometry(w + 0.032, h + 0.026, 0.028)), rMat);
    rx.position.y = 0.011;
    const rz = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.028, h + 0.026, d + 0.032)), rMat);
    rz.position.y = 0.011;
    const bowL = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.030, 0.008, 6, 12)), rMat);
    bowL.position.set(-0.026, h * 0.5 + 0.034, 0);
    bowL.rotation.z = 0.45;
    const bowR = bowL.clone();
    bowR.position.x = 0.026;
    bowR.rotation.z = -0.45;
    bg.add(box, lid, rx, rz, bowL, bowR);
    group.add(bg);
  };

  // =========================================================================
  // TẾT VIỆT NAM 1: CÂY ĐÀO NHẬT TÂN ĐẠI THỤ
  // =========================================================================
  if (kind === 'yard-tet-peach-blossom') {
    const potPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0.32, 0.2),
      new THREE.Vector2(0.34, 0.38), new THREE.Vector2(0.37, 0.42), new THREE.Vector2(0.31, 0.44),
    ];
    const potTex = makeCanvasTex(t, 256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#F7F3E8';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#24528A';
      ctx.fillRect(0, 0, w, 16);
      ctx.fillRect(0, h - 18, w, 18);
      ctx.strokeStyle = '#2B62A2';
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(i * 46 + 20, h * 0.52, 22, 0, Math.PI * 1.4);
        ctx.stroke();
      }
    });
    const pot = new THREE.Mesh(
      t.geo(new THREE.LatheGeometry(potPts, 24)),
      t.mat(new THREE.MeshStandardMaterial({ map: potTex, roughness: 0.28, metalness: 0.06 }))
    );
    pot.castShadow = castShadows;
    pot.receiveShadow = castShadows;
    const soil = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 18)), darkWoodMat);
    soil.position.y = 0.41;
    group.add(pot, soil);

    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.4, 0),
      new THREE.Vector3(-0.08, 0.85, 0.04),
      new THREE.Vector3(0.06, 1.32, -0.05),
      new THREE.Vector3(0.0, 1.72, 0.02),
    ]);
    const trunk = new THREE.Mesh(t.geo(new THREE.TubeGeometry(trunkCurve, 18, 0.058, 10, false)), barkMat);
    trunk.castShadow = castShadows;
    group.add(trunk);

    const branchEnds: Array<THREE.Vector3> = [
      new THREE.Vector3(-0.48, 1.35, 0.24),
      new THREE.Vector3(0.46, 1.42, 0.18),
      new THREE.Vector3(-0.34, 1.65, -0.28),
      new THREE.Vector3(0.36, 1.72, -0.22),
      new THREE.Vector3(0.02, 1.98, 0.08),
      new THREE.Vector3(-0.24, 1.24, -0.34),
      new THREE.Vector3(0.28, 1.22, 0.34),
    ];
    for (const end of branchEnds) {
      const mid = end.clone().multiplyScalar(0.48);
      mid.y = Math.max(0.85, end.y - 0.34);
      const bc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, Math.min(1.38, end.y - 0.42), 0), mid, end]);
      const bm = new THREE.Mesh(t.geo(new THREE.TubeGeometry(bc, 10, 0.024, 7, false)), barkMat);
      bm.castShadow = castShadows;
      group.add(bm);
    }

    const blossomTex = makeBlossomTex(
      t,
      ['#FF8FB1', '#FFB4CC', '#F25C88', '#FFE3EC'],
      '#FFD166',
      '#6E4735',
      58,
      901
    );
    const blossomMat = t.mat(
      new THREE.MeshStandardMaterial({
        map: blossomTex,
        alphaTest: 0.38,
        side: THREE.DoubleSide,
        roughness: 0.56,
        emissive: '#FF9AB8',
        emissiveIntensity: 0.14,
      })
    );
    branchEnds.forEach((p, idx) => {
      makeSprayCross(group, t, blossomMat, p, 0.72 + (idx % 2) * 0.1, idx * 0.9);
    });
    makeSprayCross(group, t, blossomMat, new THREE.Vector3(0, 1.78, 0), 0.78, 0.4);

    // Hanging lucky red lì xì envelopes & glowing mini lanterns
    const lixiMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D32F2F', roughness: 0.42 }));
    const lPos = [
      new THREE.Vector3(-0.36, 1.15, 0.2),
      new THREE.Vector3(0.38, 1.24, 0.14),
      new THREE.Vector3(-0.18, 1.48, -0.22),
      new THREE.Vector3(0.24, 1.06, 0.26),
    ];
    lPos.forEach((lp) => {
      const env = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.06, 0.095, 0.012)), lixiMat);
      env.position.copy(lp);
      const seal = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 8)), goldMat);
      seal.rotation.x = Math.PI / 2;
      seal.position.set(lp.x, lp.y + 0.01, lp.z);
      const str = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.003, 0.003, 0.12, 4)), goldMat);
      str.position.set(lp.x, lp.y + 0.09, lp.z);
      group.add(env, seal, str);
    });
    const l1 = addMiniLantern(new THREE.Vector3(-0.44, 1.16, 0.22), '#E53935', 0.85, '#FF5722');
    const l2 = addMiniLantern(new THREE.Vector3(0.42, 1.26, -0.1), '#E53935', 0.85, '#FF5722');
    return {
      handled: true,
      updateBadge: (elapsed) => {
        const g = 0.78 + Math.sin(elapsed * 2.8) * 0.22;
        l1.emissiveIntensity = g;
        l2.emissiveIntensity = g;
      },
    };
  }

  // =========================================================================
  // TẾT VIỆT NAM 2: CÂY MAI VÀNG CỔ THỤ
  // =========================================================================
  if (kind === 'yard-tet-apricot-blossom') {
    const potPts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0.32, 0.2),
      new THREE.Vector2(0.35, 0.39), new THREE.Vector2(0.38, 0.43), new THREE.Vector2(0.32, 0.45),
    ];
    const pot = new THREE.Mesh(t.geo(new THREE.LatheGeometry(potPts, 24)), redLacquerMat);
    pot.castShadow = castShadows;
    pot.receiveShadow = castShadows;
    const goldBand = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.345, 0.014, 8, 28)), goldMat);
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = 0.35;
    const soil = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 18)), darkWoodMat);
    soil.position.y = 0.42;
    group.add(pot, goldBand, soil);

    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.41, 0),
      new THREE.Vector3(0.08, 0.86, -0.04),
      new THREE.Vector3(-0.07, 1.35, 0.05),
      new THREE.Vector3(0.0, 1.76, 0.0),
    ]);
    const trunk = new THREE.Mesh(t.geo(new THREE.TubeGeometry(trunkCurve, 18, 0.058, 10, false)), barkMat);
    trunk.castShadow = castShadows;
    group.add(trunk);

    const ends = [
      new THREE.Vector3(0.48, 1.36, 0.22),
      new THREE.Vector3(-0.46, 1.44, 0.16),
      new THREE.Vector3(0.36, 1.66, -0.26),
      new THREE.Vector3(-0.34, 1.72, -0.24),
      new THREE.Vector3(0.0, 2.02, 0.06),
      new THREE.Vector3(0.26, 1.24, -0.34),
      new THREE.Vector3(-0.28, 1.26, 0.32),
    ];
    for (const end of ends) {
      const mid = end.clone().multiplyScalar(0.5);
      mid.y = Math.max(0.86, end.y - 0.32);
      const bm = new THREE.Mesh(
        t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, Math.min(1.4, end.y - 0.42), 0), mid, end]), 10, 0.024, 7, false)),
        barkMat
      );
      bm.castShadow = castShadows;
      group.add(bm);
    }

    const maiTex = makeBlossomTex(
      t,
      ['#FACC15', '#FDE047', '#F59E0B', '#FEF08A'],
      '#EA580C',
      '#6E4735',
      60,
      912
    );
    const maiMat = t.mat(
      new THREE.MeshStandardMaterial({
        map: maiTex,
        alphaTest: 0.38,
        side: THREE.DoubleSide,
        roughness: 0.52,
        emissive: '#FACC15',
        emissiveIntensity: 0.18,
      })
    );
    ends.forEach((p, i) => makeSprayCross(group, t, maiMat, p, 0.74 + (i % 2) * 0.1, i * 0.85));
    makeSprayCross(group, t, maiMat, new THREE.Vector3(0, 1.8, 0), 0.78, 0.25);

    const l1 = addMiniLantern(new THREE.Vector3(0.42, 1.18, 0.18), '#DC2626', 0.82, '#FF7043');
    const l2 = addMiniLantern(new THREE.Vector3(-0.38, 1.28, -0.14), '#DC2626', 0.82, '#FF7043');
    // Hanging gold coin charm medallions
    for (const gp of [new THREE.Vector3(-0.22, 1.1, 0.28), new THREE.Vector3(0.24, 1.48, -0.2)]) {
      const coin = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.044, 0.044, 0.012, 14)), goldMat);
      coin.rotation.x = Math.PI / 2;
      coin.position.copy(gp);
      const tsl = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.016, 0.08, 8)), crimsonMat);
      tsl.rotation.x = Math.PI;
      tsl.position.set(gp.x, gp.y - 0.08, gp.z);
      group.add(coin, tsl);
    }
    return {
      handled: true,
      updateBadge: (elapsed) => {
        const g = 0.78 + Math.sin(elapsed * 2.6 + 1) * 0.22;
        l1.emissiveIntensity = g;
        l2.emissiveIntensity = g;
      },
    };
  }

  // =========================================================================
  // TẾT VIỆT NAM 3: BÀN TRÀ TẾT & MÂM NGŨ QUẢ
  // =========================================================================
  if (kind === 'yard-tet-banh-chung-table') {
    // Carved low Vietnamese rosewood table
    for (const [lx, lz] of [[-0.56, -0.34], [0.56, -0.34], [-0.56, 0.34], [0.56, 0.34]]) {
      const leg = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.072, 0.42, 0.072)), rosewoodMat);
      leg.position.set(lx, 0.21, lz);
      leg.castShadow = castShadows;
      const foot = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.086, 0.04, 0.086)), goldMat);
      foot.position.set(lx, 0.02, lz);
      group.add(leg, foot);
    }
    const top = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.28, 0.056, 0.84)), rosewoodMat);
    top.position.y = 0.44;
    top.castShadow = castShadows;
    top.receiveShadow = castShadows;
    const runner = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.3, 0.014, 0.36)), redLacquerMat);
    runner.position.y = 0.474;
    const trim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.31, 0.016, 0.022)), goldMat);
    trim.position.set(0, 0.476, 0.18);
    const trimB = trim.clone();
    trimB.position.z = -0.18;
    group.add(top, runner, trim, trimB);

    // Bánh chưng xanh tied cleanly with golden bamboo lạt ribbons
    const leafMat = t.mat(new THREE.MeshStandardMaterial({ color: '#3E7B3A', roughness: 0.72 }));
    const bcPlate = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.16, 0.14, 0.02, 18)), whiteMat);
    bcPlate.position.set(-0.34, 0.488, -0.02);
    const bc = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.185, 0.078, 0.185)), leafMat);
    bc.position.set(-0.34, 0.535, -0.02);
    bc.castShadow = castShadows;
    const latMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E2C382', roughness: 0.7 }));
    for (const o of [-0.04, 0.04]) {
      const l1 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.192, 0.084, 0.01)), latMat);
      l1.position.set(-0.34, 0.535, -0.02 + o);
      const l2 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.01, 0.084, 0.192)), latMat);
      l2.position.set(-0.34 + o, 0.535, -0.02);
      group.add(l1, l2);
    }
    group.add(bcPlate, bc);

    // Mâm ngũ quả wooden footed tray + pomelo, banana arc, tangerine, apple, papaya
    const trayFoot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.075, 0.105, 0.085, 16)), darkWoodMat);
    trayFoot.position.set(0.08, 0.52, -0.08);
    const trayDish = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.22, 0.12, 0.045, 20)), redLacquerMat);
    trayDish.position.set(0.08, 0.575, -0.08);
    const pomelo = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.075, 14, 12)), t.mat(new THREE.MeshStandardMaterial({ color: '#84CC16', roughness: 0.52 })));
    pomelo.position.set(0.08, 0.655, -0.08);
    const bananaArc = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.125, 0.028, 8, 16, Math.PI * 0.95)), t.mat(new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.5 })));
    bananaArc.rotation.set(Math.PI * 0.36, 0, Math.PI * 0.02);
    bananaArc.position.set(0.08, 0.635, -0.02);
    const orange = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.038, 10, 8)), t.mat(new THREE.MeshStandardMaterial({ color: '#F97316', roughness: 0.38 })));
    orange.position.set(0.19, 0.63, -0.06);
    const apple = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.04, 10, 8)), redLacquerMat);
    apple.position.set(-0.02, 0.63, -0.06);
    group.add(trayFoot, trayDish, pomelo, bananaArc, orange, apple);

    // Ceramic teapot + 4 mini teacups + vase of marigolds
    const teaPot = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.06, 12, 10)), whiteMat);
    teaPot.scale.set(1, 0.85, 1);
    teaPot.position.set(0.38, 0.532, 0.14);
    const lid = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 8, 6)), goldMat);
    lid.position.set(0.38, 0.585, 0.14);
    group.add(teaPot, lid);
    for (const [cx, cz] of [[0.24, 0.2], [0.34, 0.27], [0.46, 0.26], [0.51, 0.17]]) {
      const cup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.017, 0.032, 10)), whiteMat);
      cup.position.set(cx, 0.495, cz);
      group.add(cup);
    }
    const vase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.045, 0.056, 0.16, 14)), whiteMat);
    vase.position.set(0.42, 0.556, -0.18);
    const flowerMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.6 }));
    for (let i = 0; i < 4; i++) {
      const fl = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.034, 8, 6)), flowerMat);
      fl.position.set(0.42 + Math.cos(i * 1.6) * 0.038, 0.66 + (i % 2) * 0.03, -0.18 + Math.sin(i * 1.6) * 0.038);
      group.add(fl);
    }
    group.add(vase);
    return { handled: true };
  }

  // =========================================================================
  // TẾT VIỆT NAM 4: CỔNG CHÀO TẾT HOA MAI ĐÀO & CÂU ĐỐI (mái ngói cong đầu đao!)
  // =========================================================================
  if (kind === 'yard-tet-welcome-arch') {
    const bannerTex = makeCanvasTex(t, 512, 128, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#991B1B');
      grad.addColorStop(0.5, '#C62828');
      grad.addColorStop(1, '#8E1616');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#F5C542';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.fillStyle = '#FFE066';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CHÚC MỪNG NĂM MỚI', w / 2, h / 2 + 2);
    });
    const makeCoupletTex = (words: string[]) =>
      makeCanvasTex(t, 128, 384, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#B71C1C');
        g.addColorStop(1, '#D32F2F');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#F4C542';
        ctx.lineWidth = 7;
        ctx.strokeRect(7, 7, w - 14, h - 14);
        ctx.fillStyle = 'rgba(244, 197, 66, 0.25)';
        words.forEach((_, i) => {
          ctx.beginPath();
          ctx.moveTo(w / 2, 42 + i * 82);
          ctx.lineTo(w / 2 + 34, 72 + i * 82);
          ctx.lineTo(w / 2, 102 + i * 82);
          ctx.lineTo(w / 2 - 34, 72 + i * 82);
          ctx.closePath();
          ctx.fill();
        });
        ctx.fillStyle = '#FFE680';
        ctx.font = 'bold 34px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        words.forEach((ch, i) => ctx.fillText(ch, w / 2, 72 + i * 82));
      });
    const tileTex = makeCanvasTex(t, 256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#A8281E';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = x % 48 === 0 ? '#B92F24' : '#962219';
        ctx.fillRect(x, 0, 22, h);
        ctx.fillStyle = 'rgba(255,200,150,0.16)';
        ctx.fillRect(x + 2, 0, 6, h);
      }
      ctx.fillStyle = '#751812';
      for (let y = 0; y < h; y += 32) {
        ctx.fillRect(0, y, w, 4);
      }
    });
    const tileMat = t.mat(new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.44 }));
    const leftScrollMat = t.mat(new THREE.MeshStandardMaterial({ map: makeCoupletTex(['VẠN', 'SỰ', 'NHƯ', 'Ý']), side: THREE.DoubleSide, roughness: 0.44 }));
    const rightScrollMat = t.mat(new THREE.MeshStandardMaterial({ map: makeCoupletTex(['AN', 'KHANG', 'THỊNH', 'VƯỢNG']), side: THREE.DoubleSide, roughness: 0.44 }));

    for (const [idx, sx] of [-0.94, 0.94].entries()) {
      // Stepped carved octagonal stone plinths
      const p1 = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.21, 0.25, 0.11, 8)), stoneMat);
      p1.position.set(sx, 0.055, 0);
      p1.receiveShadow = castShadows;
      const p2 = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.145, 0.185, 0.12, 8)), stoneMat);
      p2.position.set(sx, 0.165, 0);
      const collar = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.105, 0.018, 8, 18)), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(sx, 0.24, 0);
      // Tapered lacquered vermilion column + ornate rings
      const pillar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.076, 0.098, 2.18, 18)), redLacquerMat);
      pillar.position.set(sx, 1.32, 0);
      pillar.castShadow = castShadows;
      pillar.receiveShadow = castShadows;
      for (const ry of [0.88, 2.08, 2.26]) {
        const ring = new THREE.Mesh(t.geo(new THREE.TorusGeometry(ry < 1 ? 0.096 : 0.084, 0.014, 8, 18)), goldMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(sx, ry, 0);
        group.add(ring);
      }
      // Hanging silk couplets offset clearly in front of pillar with turned golden rollers & tassels!
      const scroll = new THREE.Mesh(t.geo(new THREE.PlaneGeometry(0.22, 0.92)), idx === 0 ? leftScrollMat : rightScrollMat);
      scroll.position.set(sx, 1.48, 0.122);
      for (const ry of [1.94, 1.02]) {
        const rod = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.27, 10)), goldMat);
        rod.rotation.z = Math.PI / 2;
        rod.position.set(sx, ry, 0.122);
        group.add(rod);
      }
      const scTassel = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.02, 0.1, 8)), crimsonMat);
      scTassel.rotation.x = Math.PI;
      scTassel.position.set(sx, 0.95, 0.122);
      // Decorative scroll corbel bracket (con sơn) supporting the upper lintel
      const corbelCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 2.12, 0),
        new THREE.Vector3(sx - Math.sign(sx) * 0.18, 2.22, 0),
        new THREE.Vector3(sx - Math.sign(sx) * 0.26, 2.38, 0),
      ]);
      const corbel = new THREE.Mesh(t.geo(new THREE.TubeGeometry(corbelCurve, 12, 0.024, 8, false)), goldMat);
      group.add(p1, p2, collar, pillar, scroll, scTassel, corbel);

      // Tiny terracotta marigold accent pot beside outer base
      const potX = sx + Math.sign(sx) * 0.28;
      const pot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.082, 0.16, 12)), redLacquerMat);
      pot.position.set(potX, 0.08, 0.18);
      const bush = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.115, 10, 8)), t.mat(new THREE.MeshStandardMaterial({ color: '#3E7A38', roughness: 0.78 })));
      bush.scale.set(1.1, 0.8, 1.0);
      bush.position.set(potX, 0.21, 0.18);
      group.add(pot, bush);
      const mumMat = t.mat(new THREE.MeshStandardMaterial({ color: idx === 0 ? '#FACC15' : '#FB7185', roughness: 0.55 }));
      for (let m = 0; m < 5; m++) {
        const ma = (m / 5) * Math.PI * 2;
        const fl = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 8, 6)), mumMat);
        fl.position.set(potX + Math.cos(ma) * 0.068, 0.26 + (m % 2) * 0.03, 0.18 + Math.sin(ma) * 0.068);
        group.add(fl);
      }
    }

    // Ornate carved lintel beam + crisp offset signboard plaque (ZERO z-fighting!)
    const lintel = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.26, 0.28, 0.22)), redLacquerMat);
    lintel.position.set(0, 2.45, 0);
    lintel.castShadow = castShadows;
    const plaqueFrame = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.78, 0.42, 0.27)), goldMat);
    plaqueFrame.position.set(0, 2.45, 0);
    const bannerMat = t.mat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.36 }));
    const bF = new THREE.Mesh(t.geo(new THREE.PlaneGeometry(1.7, 0.35)), bannerMat);
    bF.position.set(0, 2.45, 0.141);
    const bB = bF.clone();
    bB.position.z = -0.141;
    bB.rotation.y = Math.PI;
    group.add(lintel, plaqueFrame, bF, bB);

    // Traditional curved Vietnamese tiled roof (mái ngói đỏ uốn cong đầu đao 2 bên!)
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-1.42, 0.14);
    roofShape.quadraticCurveTo(-1.05, -0.02, -0.5, 0.0);
    roofShape.lineTo(0.5, 0.0);
    roofShape.quadraticCurveTo(1.05, -0.02, 1.42, 0.14);
    roofShape.lineTo(1.46, 0.22);
    roofShape.quadraticCurveTo(1.02, 0.14, 0, 0.28);
    roofShape.quadraticCurveTo(-1.02, 0.14, -1.46, 0.22);
    roofShape.closePath();
    const roofGeo = t.geo(
      new THREE.ExtrudeGeometry(roofShape, {
        depth: 0.48,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.015,
        bevelSegments: 2,
      })
    );
    roofGeo.translate(0, 0, -0.24);
    const roofMesh = new THREE.Mesh(roofGeo, tileMat);
    roofMesh.position.set(0, 2.61, 0);
    roofMesh.castShadow = castShadows;
    // Golden ridge beam + curled corner dragon-tail finials (đầu đao)
    const ridgePts = [
      new THREE.Vector3(-1.44, 2.86, 0),
      new THREE.Vector3(-0.78, 2.79, 0),
      new THREE.Vector3(0, 2.91, 0),
      new THREE.Vector3(0.78, 2.79, 0),
      new THREE.Vector3(1.44, 2.86, 0),
    ];
    const ridge = new THREE.Mesh(t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ridgePts), 24, 0.028, 8, false)), goldMat);
    const pearl = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.068, 12, 10)), goldMat);
    pearl.position.set(0, 2.99, 0);
    group.add(roofMesh, ridge, pearl);
    for (const sx of [-1, 1]) {
      const tipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 1.38, 2.82, 0),
        new THREE.Vector3(sx * 1.52, 2.95, 0),
        new THREE.Vector3(sx * 1.46, 3.05, 0),
      ]);
      group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(tipCurve, 10, 0.02, 7, false)), goldMat));
    }

    // Lush mai + đào blossom boughs arching over eaves + glowing red silk lanterns
    const maiMat = t.mat(new THREE.MeshStandardMaterial({ map: makeBlossomTex(t, ['#FACC15', '#FDE047'], '#EA580C', '#6E4735', 52, 921), alphaTest: 0.38, side: THREE.DoubleSide, emissive: '#FACC15', emissiveIntensity: 0.14 }));
    const daoMat = t.mat(new THREE.MeshStandardMaterial({ map: makeBlossomTex(t, ['#FF8FB1', '#FFC2D6'], '#FDE047', '#6E4735', 52, 922), alphaTest: 0.38, side: THREE.DoubleSide, emissive: '#FF9AB8', emissiveIntensity: 0.14 }));
    makeSprayCross(group, t, maiMat, new THREE.Vector3(-0.98, 2.48, 0.28), 0.56, 0.2);
    makeSprayCross(group, t, daoMat, new THREE.Vector3(0.98, 2.48, 0.28), 0.56, 0.85);
    const l1 = addMiniLantern(new THREE.Vector3(-0.68, 2.12, 0.16), '#E53935', 1.12, '#FF5722');
    const l2 = addMiniLantern(new THREE.Vector3(0.68, 2.12, 0.16), '#E53935', 1.12, '#FF5722');
    return {
      handled: true,
      updateBadge: (elapsed) => {
        const g = 0.82 + Math.sin(elapsed * 2.5) * 0.22;
        l1.emissiveIntensity = g;
        l2.emissiveIntensity = g;
      },
    };
  }

  // =========================================================================
  // TẾT VIỆT NAM 5: TRỐNG MÚA LÂN & DÂY PHÁO ĐỎ (thùng trống Lathe cong, mặt vẽ hoa văn, dây pháo tết chặt!)
  // =========================================================================
  if (kind === 'yard-tet-firecracker-stand') {
    const drumSkinTex = makeCanvasTex(t, 256, 256, (ctx, s) => {
      const c = s / 2;
      ctx.fillStyle = '#F7EBD0';
      ctx.fillRect(0, 0, s, s);
      const gr = ctx.createRadialGradient(c, c, 20, c, c, c);
      gr.addColorStop(0, '#FFF8E7');
      gr.addColorStop(1, '#E2CDA0');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(c, c, c, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B71C1C';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(c, c, 96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#D4A036';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(c, c, 80, 0, Math.PI * 2);
      ctx.stroke();
      // Stylized twin swirling motif (traditional drum medallion)
      ctx.fillStyle = '#C62828';
      ctx.beginPath();
      ctx.arc(c, c, 34, -Math.PI / 2, Math.PI / 2, false);
      ctx.arc(c, c + 17, 17, Math.PI / 2, -Math.PI / 2, true);
      ctx.arc(c, c - 17, 17, Math.PI / 2, -Math.PI / 2, false);
      ctx.fill();
    });

    // Stepped bevelled rosewood display platform with brass corner shoes
    const base = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.06, 0.06, 0.68)), darkWoodMat);
    base.position.y = 0.03;
    base.receiveShadow = castShadows;
    const baseTrim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.08, 0.016, 0.70)), goldMat);
    baseTrim.position.y = 0.056;
    group.add(base, baseTrim);

    // Ornate curved X-cradle wooden drum stand + crossbar
    for (const sz of [-0.15, 0.15]) {
      for (const side of [-1, 1]) {
        const legCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.2 + side * 0.24, 0.06, sz),
          new THREE.Vector3(-0.2 + side * 0.06, 0.26, sz),
          new THREE.Vector3(-0.2 - side * 0.14, 0.36, sz),
        ]);
        const leg = new THREE.Mesh(t.geo(new THREE.TubeGeometry(legCurve, 12, 0.022, 8, false)), darkWoodMat);
        leg.castShadow = castShadows;
        const shoe = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.028, 8)), goldMat);
        shoe.position.set(-0.2 + side * 0.24, 0.074, sz);
        group.add(leg, shoe);
      }
    }
    const crossBar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8)), goldMat);
    crossBar.rotation.x = Math.PI / 2;
    crossBar.position.set(-0.2, 0.22, 0);
    group.add(crossBar);

    // True barrel-shaped curved LatheGeometry lion-dance drum + painted skins + brass studs!
    const barrelPts = [
      new THREE.Vector2(0.195, -0.2),
      new THREE.Vector2(0.225, -0.14),
      new THREE.Vector2(0.252, -0.05),
      new THREE.Vector2(0.256, 0),
      new THREE.Vector2(0.252, 0.05),
      new THREE.Vector2(0.225, 0.14),
      new THREE.Vector2(0.195, 0.2),
    ];
    const barrelGeo = t.geo(new THREE.LatheGeometry(barrelPts, 28));
    barrelGeo.rotateX(Math.PI / 2);
    const drumBody = new THREE.Mesh(barrelGeo, redLacquerMat);
    drumBody.position.set(-0.2, 0.45, 0);
    drumBody.castShadow = castShadows;
    drumBody.receiveShadow = castShadows;
    const skinMat = t.mat(new THREE.MeshStandardMaterial({ map: drumSkinTex, roughness: 0.72 }));
    for (const fz of [-0.202, 0.202]) {
      const skin = new THREE.Mesh(t.geo(new THREE.CircleGeometry(0.196, 26)), skinMat);
      skin.position.set(-0.2, 0.45, fz);
      if (fz < 0) skin.rotation.y = Math.PI;
      const rim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.196, 0.012, 8, 28)), goldMat);
      rim.position.set(-0.2, 0.45, fz * 0.98);
      group.add(skin, rim);
      // Double ring of shiny brass drum rivets
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const stud = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.012, 8, 6)), goldMat);
        stud.position.set(-0.2 + Math.cos(a) * 0.214, 0.45 + Math.sin(a) * 0.214, fz * 0.85);
        group.add(stud);
      }
    }
    // Resting wooden drumsticks with crimson cloth handles
    for (const [dz, ry] of [[-0.04, 0.28], [0.05, -0.22]] as const) {
      const stick = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.008, 0.34, 8)), creamMat);
      stick.rotation.z = Math.PI / 2;
      stick.rotation.y = ry;
      stick.position.set(-0.2, 0.715, dz);
      const knob = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.018, 8, 6)), crimsonMat);
      knob.position.set(-0.2 + Math.cos(ry) * 0.17, 0.715, dz - Math.sin(ry) * 0.17);
      group.add(stick, knob);
    }

    // Ornate carved vermilion stand pole + lotus medallion + lush braided firecracker string!
    const poleBase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.06, 0.095, 0.08, 12)), goldMat);
    poleBase.position.set(0.32, 0.1, -0.1);
    const poleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32, 0.12, -0.1),
      new THREE.Vector3(0.32, 0.96, -0.1),
      new THREE.Vector3(0.28, 1.38, -0.02),
      new THREE.Vector3(0.22, 1.34, 0.1),
    ]);
    const pole = new THREE.Mesh(t.geo(new THREE.TubeGeometry(poleCurve, 18, 0.02, 8, false)), darkWoodMat);
    pole.castShadow = castShadows;
    const poleTip = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.032, 10, 8)), goldMat);
    poleTip.position.set(0.22, 1.34, 0.1);

    // Traditional diamond "PHÚC" header plaque above firecracker string
    const plaque = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.14, 0.14, 0.018)), redLacquerMat);
    plaque.position.set(0.22, 1.2, 0.1);
    plaque.rotation.z = Math.PI / 4;
    const pBorder = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.155, 0.155, 0.012)), goldMat);
    pBorder.position.set(0.22, 1.2, 0.1);
    pBorder.rotation.z = Math.PI / 4;
    // Central braided golden core cord + tightly spiraled cylindrical firecrackers with gold paper caps!
    const braidCord = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.86, 8)), goldMat);
    braidCord.position.set(0.22, 0.72, 0.1);
    const crCount = 24;
    for (let i = 0; i < crCount; i++) {
      const f = i / (crCount - 1);
      const ang = i * 1.15;
      const fy = 1.07 - f * 0.74;
      const cr = new THREE.Mesh(
        t.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.075, 10)),
        i % 5 === 0 ? goldMat : redLacquerMat
      );
      cr.position.set(0.22 + Math.cos(ang) * 0.044, fy, 0.1 + Math.sin(ang) * 0.044);
      cr.rotation.order = 'YXZ';
      cr.rotation.y = -ang;
      cr.rotation.z = Math.PI / 2 - 0.34;
      const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 8)), goldMat);
      cap.position.copy(cr.position);
      cap.rotation.copy(cr.rotation);
      group.add(cr, cap);
    }
    const bigKnot = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.028, 0.01, 6, 12)), goldMat);
    bigKnot.position.set(0.22, 0.31, 0.1);
    const bigTassel = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.032, 0.14, 12)), crimsonMat);
    bigTassel.rotation.x = Math.PI;
    bigTassel.position.set(0.22, 0.21, 0.1);
    group.add(drumBody, poleBase, pole, poleTip, pBorder, plaque, braidCord, bigKnot, bigTassel);
    return { handled: true };
  }

  // =========================================================================
  // TẾT VIỆT NAM 6: CHIẾU ÔNG ĐỒ CHO CHỮ (chiếu cói viền gấm, nghiên mực, bình cuộn giấy, bình đào!)
  // =========================================================================
  if (kind === 'yard-tet-calligraphy-booth') {
    const matTex = makeCanvasTex(t, 512, 512, (ctx, s) => {
      ctx.fillStyle = '#EAD8AC';
      ctx.fillRect(0, 0, s, s);
      // Realistic woven sedge horizontal & subtle vertical warp lines
      for (let i = 0; i < s; i += 6) {
        ctx.fillStyle = i % 12 === 0 ? 'rgba(175, 134, 70, 0.24)' : 'rgba(255, 248, 224, 0.18)';
        ctx.fillRect(0, i, s, 3);
      }
      for (let i = 0; i < s; i += 32) {
        ctx.fillStyle = 'rgba(145, 108, 52, 0.12)';
        ctx.fillRect(i, 0, 2, s);
      }
      ctx.strokeStyle = '#B71C1C';
      ctx.lineWidth = 36;
      ctx.strokeRect(18, 18, s - 36, s - 36);
      ctx.strokeStyle = '#F5C542';
      ctx.lineWidth = 4;
      ctx.strokeRect(42, 42, s - 84, s - 84);
    });
    const scrollTex = (word: string) =>
      makeCanvasTex(t, 160, 320, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#B71C1C');
        g.addColorStop(1, '#D32F2F');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#F5C542';
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = 'rgba(245, 197, 66, 0.22)';
        ctx.beginPath();
        ctx.moveTo(w / 2, 70);
        ctx.lineTo(w - 26, h / 2);
        ctx.lineTo(w / 2, h - 70);
        ctx.lineTo(26, h / 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFE680';
        ctx.font = 'bold 42px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(word, w / 2, h / 2);
      });

    // Bevelled woven sedge mat + plush embroidered brocade sitting cushion
    const strawMat = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(1.56, 0.026, 1.24)),
      t.mat(new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.9 }))
    );
    strawMat.position.y = 0.013;
    strawMat.receiveShadow = castShadows;
    const cushion = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.2, 0.22, 0.068, 22)), redLacquerMat);
    cushion.position.set(-0.04, 0.06, 0.34);
    cushion.castShadow = castShadows;
    const cushPiping = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.205, 0.01, 6, 24)), goldMat);
    cushPiping.rotation.x = Math.PI / 2;
    cushPiping.position.set(-0.04, 0.088, 0.34);
    group.add(strawMat, cushion, cushPiping);

    // Carved low rosewood scholar desk with curved apron & brass foot ferrules
    for (const [lx, lz] of [[-0.44, -0.22], [0.44, -0.22], [-0.44, 0.16], [0.44, 0.16]]) {
      const leg = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.024, 0.33, 10)), rosewoodMat);
      leg.position.set(lx, 0.19, lz - 0.08);
      leg.castShadow = castShadows;
      const shoe = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.028, 0.036, 10)), goldMat);
      shoe.position.set(lx, 0.044, lz - 0.08);
      group.add(leg, shoe);
    }
    const apron = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.92, 0.056, 0.42)), darkWoodMat);
    apron.position.set(0, 0.32, -0.11);
    const desk = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.06, 0.042, 0.56)), rosewoodMat);
    desk.position.set(0, 0.36, -0.11);
    desk.castShadow = castShadows;
    desk.receiveShadow = castShadows;
    const deskTrim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.07, 0.014, 0.57)), goldMat);
    deskTrim.position.set(0, 0.348, -0.11);
    // Unrolled red calligraphy scroll paper + twin brass paperweights
    const redPaper = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.42, 0.008, 0.28)), redLacquerMat);
    redPaper.position.set(-0.08, 0.386, -0.11);
    for (const wz of [-0.22, 0.0]) {
      const weight = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.18, 0.014, 0.018)), goldMat);
      weight.position.set(-0.08, 0.396, wz);
      group.add(weight);
    }
    // Carved inkstone with glossy black ink pool, upright brush rack & porcelain teacup
    const inkstone = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.072, 0.078, 0.022, 16)), blackMat);
    inkstone.scale.set(0.88, 1, 1.25);
    inkstone.position.set(0.28, 0.392, -0.16);
    const inkPool = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.046, 0.046, 0.006, 12)), t.mat(new THREE.MeshStandardMaterial({ color: '#0B0D10', roughness: 0.08, metalness: 0.25 })));
    inkPool.position.set(0.28, 0.404, -0.15);
    const redInkBox = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.022, 12)), redLacquerMat);
    redInkBox.position.set(0.28, 0.392, 0.04);
    const brushStand = new THREE.Group();
    brushStand.position.set(0.42, 0.38, -0.18);
    const bsBase = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.14, 0.018, 0.06)), darkWoodMat);
    const bsBar = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.14, 0.014, 0.014)), darkWoodMat);
    bsBar.position.y = 0.16;
    for (const bx of [-0.06, 0.06]) {
      const p = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6)), darkWoodMat);
      p.position.set(bx, 0.08, 0);
      brushStand.add(p);
    }
    for (let b = -1; b <= 1; b++) {
      const handle = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.005, 0.006, 0.13, 6)), goldMat);
      handle.position.set(b * 0.032, 0.095, 0);
      const tip = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.007, 0.028, 6)), blackMat);
      tip.rotation.x = Math.PI;
      tip.position.set(b * 0.032, 0.024, 0);
      brushStand.add(handle, tip);
    }
    brushStand.add(bsBase, bsBar);
    const teaCup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.032, 0.024, 0.046, 12)), whiteMat);
    teaCup.position.set(-0.38, 0.404, 0.02);
    // Ceramic jar holding rolled red & yellow scrolls tied with gold ribbons
    const jar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.085, 0.072, 0.24, 16)), t.mat(new THREE.MeshStandardMaterial({ color: '#8BB5A8', roughness: 0.28 })));
    jar.position.set(-0.56, 0.146, -0.14);
    for (let r = 0; r < 3; r++) {
      const roll = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 10)), r % 2 === 0 ? redLacquerMat : goldMat);
      roll.position.set(-0.56 + (r - 1) * 0.028, 0.28, -0.14 + (r === 1 ? 0.022 : -0.015));
      roll.rotation.z = (r - 1) * 0.16;
      group.add(roll);
    }

    // Ornate bamboo & rosewood hanging calligraphy rack displaying 3 silk scrolls with rollers!
    for (const px of [-0.62, 0.62]) {
      const post = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.026, 1.48, 10)), darkWoodMat);
      post.position.set(px, 0.74, -0.46);
      post.castShadow = castShadows;
      const pFoot = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.08, 0.06, 0.24)), darkWoodMat);
      pFoot.position.set(px, 0.056, -0.46);
      const finial = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.032, 8, 6)), goldMat);
      finial.position.set(px, 1.5, -0.46);
      group.add(post, pFoot, finial);
    }
    const bar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.02, 0.02, 1.38, 10)), darkWoodMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.42, -0.46);
    const barL = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.014, 0.014, 1.24, 8)), goldMat);
    barL.rotation.z = Math.PI / 2;
    barL.position.set(0, 0.56, -0.46);
    group.add(apron, desk, deskTrim, redPaper, inkstone, inkPool, redInkBox, brushStand, teaCup, jar, bar, barL);
    ['PHÚC', 'LỘC', 'THỌ'].forEach((wd, i) => {
      const sx = -0.38 + i * 0.38;
      const scr = new THREE.Mesh(
        t.geo(new THREE.PlaneGeometry(0.3, 0.66)),
        t.mat(new THREE.MeshStandardMaterial({ map: scrollTex(wd), side: THREE.DoubleSide, roughness: 0.44 }))
      );
      scr.position.set(sx, 1.0, -0.448);
      for (const ry of [1.33, 0.67]) {
        const roller = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8)), goldMat);
        roller.rotation.z = Math.PI / 2;
        roller.position.set(sx, ry, -0.448);
        group.add(roller);
      }
      group.add(scr);
    });
    return { handled: true };
  }

  // =========================================================================
  // GIÁNG SINH / NOEL 1: CÂY THÔNG NOEL SÂN VƯỜN (chuyển thể từ cây thông nội thất đẹp sẵn, phóng to!)
  // =========================================================================
  if (kind === 'yard-xmas-tree-grand') {
    const inner = new THREE.Group();
    inner.scale.setScalar(1.38);
    group.add(inner);

    const pineDark = t.mat(new THREE.MeshStandardMaterial({ color: '#1F5C38', roughness: 0.84 }));
    const pineMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2A7A49', roughness: 0.78 }));
    const pineLight = t.mat(new THREE.MeshStandardMaterial({ color: '#39965C', roughness: 0.76 }));
    const snowMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F5FAFF', roughness: 0.82 }));
    const treeGoldMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F4C64E', emissive: '#D89E22', emissiveIntensity: 0.34, roughness: 0.22, metalness: 0.78 }));
    const redVelvet = t.mat(new THREE.MeshStandardMaterial({ color: '#C22C36', roughness: 0.82 }));

    // Pleated velvet tree skirt with fluffy white fur trim ring + sturdy wooden trunk
    const skirt = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.32, 0.39, 0.028, 24)), redVelvet);
    skirt.position.y = 0.014;
    skirt.receiveShadow = castShadows;
    const furTrim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.388, 0.022, 8, 28)), snowMat);
    furTrim.rotation.x = Math.PI / 2;
    furTrim.position.y = 0.020;
    const trunk = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.068, 0.095, 0.26, 14)), barkMat);
    trunk.position.y = 0.14;
    trunk.castShadow = castShadows;
    inner.add(skirt, furTrim, trunk);

    // 5 lush multi-angle scalloped pine bough tiers tipped with snowdrifts
    const tiers = [
      { y: 0.38, r: 0.46, count: 11, bLen: 0.26, bRad: 0.115 },
      { y: 0.66, r: 0.39, count: 10, bLen: 0.23, bRad: 0.105 },
      { y: 0.94, r: 0.31, count: 9, bLen: 0.20, bRad: 0.095 },
      { y: 1.20, r: 0.22, count: 7, bLen: 0.16, bRad: 0.082 },
      { y: 1.42, r: 0.12, count: 6, bLen: 0.12, bRad: 0.064 },
    ];
    for (let ti = 0; ti < tiers.length; ti++) {
      const tr = tiers[ti];
      const core = new THREE.Mesh(t.geo(new THREE.ConeGeometry(tr.r * 0.72, 0.34, 14)), pineDark);
      core.position.y = tr.y + 0.08;
      core.castShadow = castShadows;
      inner.add(core);
      for (let i = 0; i < tr.count; i++) {
        const a = (i / tr.count) * Math.PI * 2 + ti * 0.45;
        const bough = new THREE.Mesh(
          t.geo(new THREE.ConeGeometry(tr.bRad, tr.bLen, 8)),
          i % 2 === 0 ? pineMat : pineLight
        );
        bough.position.set(Math.cos(a) * tr.r * 0.68, tr.y - 0.02, Math.sin(a) * tr.r * 0.68);
        bough.rotation.order = 'YXZ';
        bough.rotation.y = -a + Math.PI / 2;
        bough.rotation.x = 1.05;
        bough.castShadow = castShadows;
        bough.receiveShadow = castShadows;
        inner.add(bough);
        const sPuff = new THREE.Mesh(t.geo(new THREE.SphereGeometry(tr.bRad * 0.42, 7, 6)), snowMat);
        sPuff.scale.set(1.15, 0.48, 0.95);
        sPuff.position.set(Math.cos(a) * tr.r * 0.88, tr.y - 0.022, Math.sin(a) * tr.r * 0.88);
        inner.add(sPuff);
      }
    }
    const crownTip = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.11, 0.24, 10)), pineLight);
    crownTip.position.y = 1.56;
    inner.add(crownTip);

    // Spiral gold-beaded tinsel garland wrapping smoothly up the tree
    const garPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const f = i / 48;
      const a = f * Math.PI * 2 * 3.4;
      const r = 0.43 * (1 - f * 0.78);
      garPts.push(new THREE.Vector3(Math.cos(a) * r, 0.34 + f * 1.12 + Math.sin(a * 3) * 0.02, Math.sin(a) * r));
    }
    inner.add(
      new THREE.Mesh(t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garPts), 64, 0.011, 6, false)), treeGoldMat)
    );

    // Glossy metallic baubles with gold hanger caps + twinkling warm fairy bulbs
    const ornColors = ['#E03542', '#F5C445', '#50ACE8', '#FF8EBC', '#FFF6EE'];
    const bulbMats = ornColors.map((hex) =>
      t.mat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.16, metalness: 0.65, emissive: hex, emissiveIntensity: 0.18 }))
    );
    const fairyMats = ['#FFE688', '#FF9AB8', '#80E4FF'].map((hex) =>
      t.mat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.95, roughness: 0.15 }))
    );
    for (let i = 0; i < 24; i++) {
      const f = i / 23;
      const y = 0.32 + f * 1.10;
      const r = 0.45 * (1 - f * 0.74);
      const a = i * 2.38;
      const orn = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 10, 8)), bulbMats[i % bulbMats.length]);
      orn.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.010, 0.012, 0.012, 8)), treeGoldMat);
      cap.position.set(Math.cos(a) * r, y + 0.034, Math.sin(a) * r);
      inner.add(orn, cap);
    }
    for (let i = 0; i < 18; i++) {
      const f = i / 17;
      const y = 0.38 + f * 1.04;
      const r = 0.46 * (1 - f * 0.75);
      const a = i * 1.72 + 0.6;
      const fBulb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.017, 6, 6)), fairyMats[i % fairyMats.length]);
      fBulb.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      inner.add(fBulb);
    }

    // Intricate 5-point bevelled glowing Bethlehem star topper
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? 0.135 : 0.056;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else starShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 2 });
    starGeo.center();
    const star = new THREE.Mesh(t.geo(starGeo), treeGoldMat);
    star.position.y = 1.74;
    inner.add(star);

    // 4 detailed ribbon-wrapped gifts tucked neatly on the velvet tree skirt
    const giftSpecs = [
      { x: -0.22, z: 0.18, w: 0.15, h: 0.13, c: '#3C7EC7', r: '#F7D25C', ry: 0.25 },
      { x: 0.20, z: 0.20, w: 0.17, h: 0.10, c: '#D8414C', r: '#FFF4DC', ry: -0.32 },
      { x: -0.02, z: 0.27, w: 0.12, h: 0.10, c: '#F0B642', r: '#C9363F', ry: 0.12 },
      { x: 0.26, z: -0.08, w: 0.14, h: 0.12, c: '#2E8052', r: '#F5C445', ry: 0.55 },
    ];
    for (const g of giftSpecs) {
      const gg = new THREE.Group();
      gg.position.set(g.x, g.h * 0.5 + 0.024, g.z);
      gg.rotation.y = g.ry;
      const bm = t.mat(new THREE.MeshStandardMaterial({ color: g.c, roughness: 0.45 }));
      const rm = t.mat(new THREE.MeshStandardMaterial({ color: g.r, roughness: 0.30, metalness: 0.35 }));
      const box = new THREE.Mesh(t.geo(new THREE.BoxGeometry(g.w, g.h, g.w)), bm);
      box.castShadow = castShadows;
      const ribA = new THREE.Mesh(t.geo(new THREE.BoxGeometry(g.w + 0.012, g.h + 0.006, 0.018)), rm);
      const ribB = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.018, g.h + 0.006, g.w + 0.012)), rm);
      gg.add(box, ribA, ribB);
      for (const s of [-1, 1]) {
        const bow = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.018, 0.006, 6, 10)), rm);
        bow.position.set(s * 0.016, g.h * 0.5 + 0.014, 0);
        gg.add(bow);
      }
      inner.add(gg);
    }

    return {
      handled: true,
      updateBadge: (elapsed) => {
        for (let i = 0; i < fairyMats.length; i++) {
          fairyMats[i].emissiveIntensity = 0.55 + 0.48 * (0.5 + 0.5 * Math.sin(elapsed * 3.4 + i * 2.0));
        }
        star.rotation.y = Math.sin(elapsed * 0.9) * 0.35;
      },
    };
  }

  // =========================================================================
  // GIÁNG SINH / NOEL 2: NGƯỜI TUYẾT KHĂN ĐỎ & ĐÈN BÃO (chuyển thể độ chi tiết từ nội thất!)
  // =========================================================================
  if (kind === 'yard-xmas-snowman') {
    const inner = new THREE.Group();
    inner.scale.setScalar(1.22);
    group.add(inner);

    const snowMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F6FAFF', roughness: 0.78 }));
    const knitTex = makeCanvasTex(t, 128, 128, (ctx, s) => {
      for (let i = 0; i < s; i += 16) {
        ctx.fillStyle = (i / 16) % 2 === 0 ? '#C93038' : '#FAF3E4';
        ctx.fillRect(0, i, s, 16);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      for (let x = 0; x < s; x += 6) ctx.fillRect(x, 0, 2, s);
    });
    const knitMat = t.mat(new THREE.MeshStandardMaterial({ map: knitTex, roughness: 0.88 }));
    const redMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C93038', roughness: 0.72 }));
    const hollyMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2B7D44', roughness: 0.65 }));
    const hatMat = t.mat(new THREE.MeshStandardMaterial({ color: '#22262E', roughness: 0.62 }));
    const carrotMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F07824', roughness: 0.56 }));
    const coalMat = t.mat(new THREE.MeshStandardMaterial({ color: '#1A1E24', roughness: 0.4 }));

    const mound = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.32, 0.38, 0.04, 22)), snowMat);
    mound.position.y = 0.02;
    mound.receiveShadow = castShadows;
    const s1 = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.245, 22, 18)), snowMat);
    s1.scale.set(1.06, 0.88, 1.06);
    s1.position.y = 0.22;
    s1.castShadow = castShadows;
    const s2 = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.185, 20, 16)), snowMat);
    s2.scale.set(1.02, 0.92, 1.02);
    s2.position.y = 0.51;
    s2.castShadow = castShadows;
    const s3 = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.138, 22, 18)), snowMat);
    s3.position.y = 0.77;
    s3.castShadow = castShadows;
    inner.add(mound, s1, s2, s3);

    // Cozy knitted striped scarf + fringed dangling tails
    const scarf = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.128, 0.036, 10, 24)), knitMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.65;
    const scarfTailA = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.068, 0.22, 0.024)), knitMat);
    scarfTailA.position.set(0.088, 0.54, 0.132);
    scarfTailA.rotation.set(-0.18, 0.15, -0.22);
    const scarfTailB = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.058, 0.16, 0.022)), knitMat);
    scarfTailB.position.set(0.052, 0.56, 0.145);
    scarfTailB.rotation.set(-0.22, -0.1, -0.05);
    for (let f = -2; f <= 2; f++) {
      const fr = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.005, 0.004, 0.032, 6)), whiteMat);
      fr.position.set(0.112 + f * 0.012, 0.425, 0.152);
      inner.add(fr);
    }
    inner.add(scarf, scarfTailA, scarfTailB);

    // Coal belly buttons
    for (const by of [0.38, 0.46, 0.54]) {
      const btn = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.019, 10, 8)), coalMat);
      btn.position.set(0, by, 0.178);
      inner.add(btn);
    }
    // Glossy eyes with white catchlights, rosy cheeks, curved coal smile, carrot nose
    for (const ex of [-0.048, 0.048]) {
      const eye = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.017, 10, 8)), coalMat);
      eye.position.set(ex, 0.80, 0.122);
      const glint = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.005, 6, 6)), whiteMat);
      glint.position.set(ex + 0.006, 0.807, 0.136);
      const cheek = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 8, 6)), t.mat(new THREE.MeshStandardMaterial({ color: '#F69EAD', roughness: 0.78 })));
      cheek.scale.set(1.1, 0.72, 0.55);
      cheek.position.set(ex * 1.48, 0.745, 0.114);
      inner.add(eye, glint, cheek);
    }
    for (let s = -2; s <= 2; s++) {
      const dot = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.0085, 6, 6)), coalMat);
      dot.position.set(s * 0.022, 0.708 + Math.abs(s) * Math.abs(s) * 0.004, 0.124 - Math.abs(s) * 0.008);
      inner.add(dot);
    }
    const nose = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.022, 0.115, 10)), carrotMat);
    nose.rotation.x = Math.PI / 2 + 0.06;
    nose.position.set(0, 0.762, 0.172);
    inner.add(nose);

    // Classic tilted black top hat with velvet ribbon, brass buckle, holly leaf & berries
    const hatGrp = new THREE.Group();
    hatGrp.position.set(0.01, 0.885, -0.005);
    hatGrp.rotation.z = -0.10;
    const brim = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.168, 0.168, 0.022, 24)), hatMat);
    const crown = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.115, 0.105, 0.18, 22)), hatMat);
    crown.position.y = 0.095;
    const hBand = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.110, 0.108, 0.036, 22)), redMat);
    hBand.position.y = 0.032;
    const buckle = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.030, 0.028, 0.012)), goldMat);
    buckle.position.set(0, 0.032, 0.108);
    for (const hl of [-1, 1]) {
      const leaf = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.026, 8, 6)), hollyMat);
      leaf.scale.set(1.3, 0.55, 0.35);
      leaf.rotation.z = hl * 0.48;
      leaf.position.set(0.068 + hl * 0.024, 0.045, 0.096);
      hatGrp.add(leaf);
    }
    for (const bx of [0.062, 0.078]) {
      const berry = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.011, 6, 6)), redMat);
      berry.position.set(bx, 0.042, 0.108);
      hatGrp.add(berry);
    }
    hatGrp.add(brim, crown, hBand, buckle);
    inner.add(hatGrp);

    // Forked twig arms wearing red knitted mittens with fluffy cuffs + warm brass lantern on left arm!
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.018, 0.25, 8)), barkMat);
      arm.position.set(side * 0.225, 0.565, 0.015);
      arm.rotation.z = side * -1.02;
      const mitten = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 10, 8)), redMat);
      mitten.scale.set(0.92, 1.15, 0.78);
      mitten.position.set(side * 0.325, 0.628, 0.025);
      const cuff = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.026, 0.010, 6, 12)), whiteMat);
      cuff.position.set(side * 0.305, 0.614, 0.022);
      cuff.rotation.y = Math.PI / 2;
      inner.add(arm, mitten, cuff);
    }
    const lanMat = glow('#FFF3C4', '#FFBF47', 1.35);
    const lGlass = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.034, 0.03, 0.078, 8)), lanMat);
    lGlass.position.set(0.34, 0.545, 0.035);
    const lRoof = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.048, 0.03, 8)), blackMat);
    lRoof.position.set(0.34, 0.595, 0.035);
    const lBase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.014, 8)), blackMat);
    lBase.position.set(0.34, 0.50, 0.035);
    const lWire = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.02, 0.004, 6, 10)), goldMat);
    lWire.position.set(0.34, 0.618, 0.035);
    inner.add(lGlass, lRoof, lBase, lWire);

    return {
      handled: true,
      updateBadge: (elapsed) => {
        lanMat.emissiveIntensity = 1.15 + Math.sin(elapsed * 4.2) * 0.25;
      },
    };
  }

  // =========================================================================
  // GIÁNG SINH / NOEL 3: XE TRƯỢT TUYẾT SANTA (chuyển thể ExtrudeGeometry uốn lượn từ nội thất, ngồi chuẩn!)
  // =========================================================================
  if (kind === 'yard-xmas-sleigh') {
    const inner = new THREE.Group();
    inner.scale.setScalar(2.0);
    group.add(inner);

    const sleighMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C62828', roughness: 0.28, metalness: 0.10 }));
    const velvetMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FAF2E4', roughness: 0.86 }));
    const redBlanket = t.mat(new THREE.MeshStandardMaterial({ color: '#B42632', roughness: 0.82 }));
    const pineMat = t.mat(new THREE.MeshStandardMaterial({ color: '#246B3E', roughness: 0.82 }));

    // Fine double-scrolled brass runners & cross-stays flush on y = 0
    for (const rz of [-0.185, 0.185]) {
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.39, 0.095, rz),
        new THREE.Vector3(-0.34, 0.014, rz),
        new THREE.Vector3(0.24, 0.012, rz),
        new THREE.Vector3(0.41, 0.085, rz),
        new THREE.Vector3(0.43, 0.205, rz),
        new THREE.Vector3(0.35, 0.248, rz),
        new THREE.Vector3(0.31, 0.215, rz),
      ]);
      const runner = new THREE.Mesh(t.geo(new THREE.TubeGeometry(rCurve, 36, 0.012, 10, false)), goldMat);
      runner.castShadow = castShadows;
      inner.add(runner);
      for (const lx of [-0.24, -0.02, 0.18]) {
        const strut = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.009, 0.145, 8)), goldMat);
        strut.position.set(lx, 0.09, rz);
        inner.add(strut);
      }
    }
    for (const cx of [-0.22, 0.16]) {
      const stay = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.37, 8)), goldMat);
      stay.rotation.x = Math.PI / 2;
      stay.position.set(cx, 0.085, 0);
      inner.add(stay);
    }

    // Sweeping curved sleigh carriage side panels (ExtrudeGeometry silhouette!)
    const sideShape = new THREE.Shape();
    sideShape.moveTo(-0.31, 0.155);
    sideShape.lineTo(0.24, 0.155);
    sideShape.quadraticCurveTo(0.34, 0.175, 0.31, 0.315);
    sideShape.quadraticCurveTo(0.26, 0.340, 0.22, 0.295);
    sideShape.quadraticCurveTo(0.04, 0.265, -0.14, 0.345);
    sideShape.quadraticCurveTo(-0.26, 0.455, -0.35, 0.435);
    sideShape.quadraticCurveTo(-0.37, 0.340, -0.31, 0.155);
    const sideGeo = t.geo(
      new THREE.ExtrudeGeometry(sideShape, {
        depth: 0.024,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.004,
        bevelSegments: 2,
      })
    );
    sideGeo.translate(0, 0, -0.012);
    for (const rz of [-0.185, 0.185]) {
      const panel = new THREE.Mesh(sideGeo, sleighMat);
      panel.position.z = rz;
      panel.castShadow = castShadows;
      panel.receiveShadow = castShadows;
      inner.add(panel);
      const trimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.35, 0.436, rz),
        new THREE.Vector3(-0.24, 0.432, rz),
        new THREE.Vector3(-0.12, 0.335, rz),
        new THREE.Vector3(0.05, 0.285, rz),
        new THREE.Vector3(0.22, 0.298, rz),
        new THREE.Vector3(0.305, 0.318, rz),
      ]);
      inner.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(trimCurve, 26, 0.009, 8, false)), goldMat));
      const bell = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.016, 10, 8)), goldMat);
      bell.position.set(0.31, 0.282, rz + Math.sign(rz) * 0.018);
      inner.add(bell);
    }

    // Solid floor, angled backrest & curved front dashboard
    const floor = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.56, 0.044, 0.37)), sleighMat);
    floor.position.set(-0.03, 0.175, 0);
    const backBoard = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.042, 0.29, 0.37)), sleighMat);
    backBoard.position.set(-0.31, 0.305, 0);
    backBoard.rotation.z = 0.24;
    const frontBoard = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.036, 0.175, 0.37)), sleighMat);
    frontBoard.position.set(0.275, 0.245, 0);
    frontBoard.rotation.z = -0.22;
    // Open tufted cream velvet seat bench clearly sized for seated avatar at lx = 0.14!
    const seatCush = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.36, 0.052, 0.33)), velvetMat);
    seatCush.position.set(0.07, 0.218, 0);
    const backCush = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.04, 0.15, 0.32)), redBlanket);
    backCush.position.set(-0.14, 0.275, 0);
    backCush.rotation.z = 0.2;
    inner.add(floor, backBoard, frontBoard, seatCush, backCush);

    // Mini evergreen wreath medallion with red bow on front dash
    const miniW = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.046, 0.013, 8, 16)), pineMat);
    miniW.rotation.y = Math.PI / 2;
    miniW.position.set(0.302, 0.252, 0);
    const miniBow = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.016, 0.022, 0.032)), redBlanket);
    miniBow.position.set(0.314, 0.292, 0);
    inner.add(miniW, miniBow);

    // Santa's red gift sack & 2 crisp gift boxes neatly tucked BEHIND the backrest on rear rack (zero clipping with player!)
    const rearRack = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.18, 0.02, 0.32)), goldMat);
    rearRack.position.set(-0.37, 0.19, 0);
    const sack = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.095, 16, 14)), redBlanket);
    sack.scale.set(0.86, 1.15, 1.05);
    sack.position.set(-0.37, 0.29, -0.02);
    const g1 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.09, 0.08, 0.09)), t.mat(new THREE.MeshStandardMaterial({ color: '#247A4B', roughness: 0.42 })));
    g1.position.set(-0.37, 0.24, 0.09);
    g1.rotation.y = 0.26;
    const g1Rib = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.094, 0.084, 0.014)), goldMat);
    g1Rib.position.copy(g1.position);
    g1Rib.rotation.copy(g1.rotation);
    inner.add(rearRack, sack, g1, g1Rib);
    return { handled: true };
  }

  // =========================================================================
  // GIÁNG SINH / NOEL 4: TUẦN LỘC ĐÈN VÀNG PHÁT SÁNG (giữ đúng dáng vàng óng cũ, chỉ sửa chân thon gọn chuẩn!)
  // =========================================================================
  if (kind === 'yard-xmas-reindeer-glow') {
    const inner = new THREE.Group();
    inner.scale.setScalar(1.0);
    group.add(inner);

    const snowMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F5FAFF', roughness: 0.84 }));
    const goldBodyMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F4DFB0', emissive: '#D8A23C', emissiveIntensity: 0.28, roughness: 0.24, metalness: 0.72 }));
    const ledMat = glow('#FFF8CC', '#FFC84A', 1.5);
    const pineMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2B6E43', roughness: 0.78 }));

    // Smooth elevated snow-dusted oval plinth (zero z-fighting slice!)
    const plinth = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.46, 0.51, 0.044, 28)), snowMat);
    plinth.scale.set(1.22, 1, 0.7);
    plinth.position.y = 0.022;
    plinth.receiveShadow = castShadows;
    inner.add(plinth);
    const groundY = 0.044;
    for (const [px, pz] of [[-0.38, 0.15], [0.36, -0.14]]) {
      const tuft = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.052, 0.075, 7)), pineMat);
      tuft.position.set(px, groundY + 0.036, pz);
      inner.add(tuft);
    }

    // Restore the beloved sleek golden sculpted metallic body!
    const bodyPts = [
      new THREE.Vector2(0.0, -0.34),
      new THREE.Vector2(0.092, -0.305),
      new THREE.Vector2(0.132, -0.17),
      new THREE.Vector2(0.106, -0.02),
      new THREE.Vector2(0.128, 0.175),
      new THREE.Vector2(0.142, 0.265),
      new THREE.Vector2(0.0, 0.34),
    ];
    const bodyGeo = t.geo(new THREE.LatheGeometry(bodyPts, 32));
    bodyGeo.rotateZ(-Math.PI / 2);
    const body = new THREE.Mesh(bodyGeo, goldBodyMat);
    body.position.set(0, 0.66, 0);
    body.scale.set(1, 0.96, 0.84);
    body.castShadow = castShadows;

    // Graceful arched neck curving organically into sculpted head & ears
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.22, 0.69, 0),
      new THREE.Vector3(0.29, 0.88, 0),
      new THREE.Vector3(0.36, 1.07, 0),
    ]);
    const neck = new THREE.Mesh(t.geo(new THREE.TubeGeometry(neckCurve, 18, 0.062, 16, false)), goldBodyMat);
    neck.castShadow = castShadows;
    const head = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.082, 20, 16)), goldBodyMat);
    head.scale.set(1.38, 0.88, 0.82);
    head.position.set(0.41, 1.11, 0);
    head.rotation.z = -0.18;
    const snout = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.044, 14, 12)), goldBodyMat);
    snout.scale.set(1.25, 0.8, 0.85);
    snout.position.set(0.51, 1.08, 0);
    const redNose = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 12, 10)), glow('#EF4444', '#FF2E2E', 1.35));
    redNose.position.set(0.555, 1.086, 0);
    const tail = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.036, 0.11, 12)), goldBodyMat);
    tail.rotation.z = 1.9;
    tail.position.set(-0.34, 0.72, 0);
    inner.add(body, neck, head, snout, redNose, tail);

    // Delicate pointed ears & multi-tine curved golden antlers
    for (const sz of [-1, 1]) {
      const ear = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.024, 0.095, 10)), goldBodyMat);
      ear.position.set(0.35, 1.17, sz * 0.07);
      ear.rotation.set(sz * 0.55, 0, 0.52);
      const antMain = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.36, 1.16, sz * 0.04),
        new THREE.Vector3(0.32, 1.32, sz * 0.12),
        new THREE.Vector3(0.26, 1.48, sz * 0.19),
        new THREE.Vector3(0.29, 1.56, sz * 0.21),
      ]);
      const ant = new THREE.Mesh(t.geo(new THREE.TubeGeometry(antMain, 14, 0.011, 8, false)), goldMat);
      const tineA = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.32, 1.31, sz * 0.11),
        new THREE.Vector3(0.41, 1.36, sz * 0.16),
      ]);
      const tineB = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.28, 1.42, sz * 0.16),
        new THREE.Vector3(0.36, 1.48, sz * 0.22),
      ]);
      inner.add(
        ear,
        ant,
        new THREE.Mesh(t.geo(new THREE.TubeGeometry(tineA, 8, 0.007, 6, false)), goldMat),
        new THREE.Mesh(t.geo(new THREE.TubeGeometry(tineB, 8, 0.006, 6, false)), goldMat)
      );
    }

    // Sleek, graceful, CORRECTLY TAPERED golden reindeer legs (wide cleanly at hip/shoulder -> slim at knee/hock -> delicate hoof!)
    const addTaperedSegment = (pTop: THREE.Vector3, pBot: THREE.Vector3, rTop: number, rBot: number) => {
      const dir = new THREE.Vector3().subVectors(pBot, pTop);
      const len = dir.length();
      // CylinderGeometry(radiusTop, radiusBottom): +Y aligns toward pTop -> pBot is -Y!
      const seg = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(rTop, rBot, len, 14)), goldBodyMat);
      seg.position.copy(pTop).addScaledVector(dir, 0.5);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
      seg.castShadow = castShadows;
      inner.add(seg);
      const joint = new THREE.Mesh(t.geo(new THREE.SphereGeometry(rBot, 10, 8)), goldBodyMat);
      joint.position.copy(pBot);
      inner.add(joint);
    };

    for (const sz of [-1, 1]) {
      const z = sz * 0.068;
      // Front leg (graceful poised straight stance with slight forward step on right leg)
      const fTop = new THREE.Vector3(0.195, 0.59, z);
      const fKnee = new THREE.Vector3(sz === 1 ? 0.22 : 0.20, 0.32, z);
      const fAnkle = new THREE.Vector3(sz === 1 ? 0.235 : 0.195, groundY + 0.036, z);
      addTaperedSegment(fTop, fKnee, 0.044, 0.025);
      addTaperedSegment(fKnee, fAnkle, 0.025, 0.017);
      const fHoof = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.024, 0.036, 12)), blackMat);
      fHoof.position.set(fAnkle.x + 0.005, groundY + 0.018, z);
      inner.add(fHoof);

      // Hind leg (proper subtle backward hock angle, narrowing cleanly into sleek lower leg!)
      const hTop = new THREE.Vector3(-0.205, 0.595, z);
      const hHock = new THREE.Vector3(-0.275, 0.33, z);
      const hAnkle = new THREE.Vector3(sz === 1 ? -0.23 : -0.255, groundY + 0.036, z);
      addTaperedSegment(hTop, hHock, 0.052, 0.026);
      addTaperedSegment(hHock, hAnkle, 0.026, 0.017);
      const hHoof = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.024, 0.036, 12)), blackMat);
      hHoof.position.set(hAnkle.x + 0.005, groundY + 0.018, z);
      inner.add(hHoof);
    }

    // Festive red velvet collar bow & golden jingle bell
    const collar = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.082, 0.017, 10, 22)), redLacquerMat);
    collar.rotation.set(Math.PI / 2 - 0.32, 0, 0);
    collar.position.set(0.28, 0.84, 0);
    const bell = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.028, 12, 10)), goldMat);
    bell.position.set(0.358, 0.785, 0);
    inner.add(collar, bell);

    // Sparkling wrap of tiny warm glowing LED fairy-light bulbs hugging body contour cleanly
    for (let i = 0; i < 16; i++) {
      const f = i / 15;
      const a = f * Math.PI * 2 * 2.2;
      const bx = -0.25 + f * 0.50;
      const br = 0.132 - Math.abs(f - 0.5) * 0.032;
      const bulb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.012, 8, 6)), ledMat);
      bulb.position.set(bx, 0.66 + Math.cos(a) * br, Math.sin(a) * (br * 0.84));
      inner.add(bulb);
    }
    return {
      handled: true,
      updateBadge: (elapsed) => {
        ledMat.emissiveIntensity = 1.1 + Math.abs(Math.sin(elapsed * 3.0)) * 0.7;
        goldBodyMat.emissiveIntensity = 0.24 + Math.sin(elapsed * 2.0) * 0.08;
      },
    };
  }

  // =========================================================================
  // GIÁNG SINH / NOEL 5: CỔNG VÒM VÒNG NGUYỆT QUẾ NOEL (tán thông tròn dày mềm, KHÔNG gai nhọn!)
  // =========================================================================
  if (kind === 'yard-xmas-arch-wreath') {
    const pineDeep = t.mat(new THREE.MeshStandardMaterial({ color: '#1B5232', roughness: 0.84 }));
    const pineMid = t.mat(new THREE.MeshStandardMaterial({ color: '#277344', roughness: 0.78 }));
    const pineLight = t.mat(new THREE.MeshStandardMaterial({ color: '#39945A', roughness: 0.74 }));
    const snowMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F6FAFF', roughness: 0.84 }));

    for (const sx of [-0.96, 0.96]) {
      const base = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.42, 0.34, 0.42)), redLacquerMat);
      base.position.set(sx, 0.19, 0);
      base.castShadow = castShadows;
      base.receiveShadow = castShadows;
      const trimBot = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.46, 0.036, 0.46)), goldMat);
      trimBot.position.set(sx, 0.018, 0);
      const trimTop = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.46, 0.036, 0.46)), goldMat);
      trimTop.position.set(sx, 0.365, 0);
      const snowTop = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.40, 0.044, 0.40)), snowMat);
      snowTop.position.set(sx, 0.402, 0);
      group.add(base, trimBot, trimTop, snowTop);
    }
    addGiftBox(-0.62, 0.18, 0.19, 0.15, 0.18, '#1E7A4C', '#F5C542', 0.32);
    addGiftBox(0.64, 0.16, 0.17, 0.14, 0.17, '#FAF5E8', '#C62828', -0.26);

    // Smooth continuous thick plush evergreen garland (overlapping soft rounded puffs — ZERO spikes!)
    const archPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const f = i / 28;
      if (f <= 0.25) {
        archPts.push(new THREE.Vector3(-0.96, 0.40 + (f / 0.25) * 0.98, 0));
      } else if (f >= 0.75) {
        archPts.push(new THREE.Vector3(0.96, 1.38 - ((f - 0.75) / 0.25) * 0.98, 0));
      } else {
        const a = Math.PI * (1 - (f - 0.25) / 0.5);
        archPts.push(new THREE.Vector3(Math.cos(a) * 0.96, 1.38 + Math.sin(a) * 0.98, 0));
      }
    }
    const archCurve = new THREE.CatmullRomCurve3(archPts);
    const core = new THREE.Mesh(t.geo(new THREE.TubeGeometry(archCurve, 48, 0.095, 12, false)), pineDeep);
    core.castShadow = castShadows;
    group.add(core);

    const puffGeo = t.geo(new THREE.SphereGeometry(0.088, 10, 8));
    for (let i = 0; i < 42; i++) {
      const u = i / 41;
      const p = archCurve.getPointAt(u);
      const tang = archCurve.getTangentAt(u);
      const norm = new THREE.Vector3(-tang.y, tang.x, 0).normalize();
      for (let k = 0; k < 4; k++) {
        const ang = i * 0.95 + (k * Math.PI) / 2;
        const off = norm.clone().multiplyScalar(Math.cos(ang) * 0.068).add(new THREE.Vector3(0, 0, Math.sin(ang) * 0.068));
        const mat = (i + k) % 3 === 0 ? pineLight : (i + k) % 3 === 1 ? pineMid : pineDeep;
        const puff = new THREE.Mesh(puffGeo, mat);
        puff.position.copy(p).add(off);
        puff.scale.set(0.9 + ((i + k) % 2) * 0.22, 0.85, 0.88);
        group.add(puff);
      }
    }

    // Velvety red garland ribbon spiraling gently around the lush pine arch
    const ribPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      const p = archCurve.getPointAt(u);
      const tang = archCurve.getTangentAt(u);
      const norm = new THREE.Vector3(-tang.y, tang.x, 0).normalize();
      const ang = u * Math.PI * 2 * 5.0;
      ribPts.push(p.clone().addScaledVector(norm, Math.cos(ang) * 0.145).add(new THREE.Vector3(0, 0, Math.sin(ang) * 0.145)));
    }
    group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 84, 0.014, 6, false)), redLacquerMat));

    // Gleaming metallic ornaments, winter berries & warm glowing fairy lights nestled softly on outer garland
    const bulbMat = glow('#FFF3B0', '#FFBE3B', 1.45);
    for (let i = 0; i < 20; i++) {
      const u = 0.05 + (i / 19) * 0.90;
      const p = archCurve.getPointAt(u);
      const zOff = 0.135;
      if (i % 2 === 0) {
        const orb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.044, 12, 10)), i % 4 === 0 ? redLacquerMat : goldMat);
        orb.position.set(p.x, p.y, zOff);
        group.add(orb);
      } else {
        const berryMat = redLacquerMat;
        for (const bo of [-0.018, 0.018]) {
          const br = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.016, 8, 6)), berryMat);
          br.position.set(p.x + bo, p.y + (bo > 0 ? 0.012 : -0.01), zOff);
          group.add(br);
        }
      }
      const bulb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.020, 8, 6)), bulbMat);
      bulb.position.set(p.x + (i % 2 === 0 ? 0.065 : -0.065), p.y, zOff + 0.012);
      group.add(bulb);
    }

    // Lush sculpted velvet crown bow & decorated hanging mini wreath
    const bowGrp = new THREE.Group();
    bowGrp.position.set(0, 2.40, 0.16);
    const knot = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.082, 0.068, 0.048)), redLacquerMat);
    const loopShape = new THREE.Shape();
    loopShape.moveTo(0, -0.016);
    loopShape.bezierCurveTo(0.11, -0.085, 0.19, -0.045, 0.19, 0.028);
    loopShape.bezierCurveTo(0.19, 0.092, 0.09, 0.082, 0, 0.022);
    const loopGeo = t.geo(new THREE.ExtrudeGeometry(loopShape, { depth: 0.020, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 }));
    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.028, 0);
    tailShape.lineTo(0.028, 0);
    tailShape.lineTo(0.048, -0.24);
    tailShape.lineTo(0, -0.18);
    tailShape.lineTo(-0.048, -0.24);
    tailShape.closePath();
    const tailGeo = t.geo(new THREE.ExtrudeGeometry(tailShape, { depth: 0.012, bevelEnabled: false }));
    for (const s of [-1, 1]) {
      const lp = new THREE.Mesh(loopGeo, redLacquerMat);
      lp.scale.x = s;
      lp.position.set(s * 0.016, 0, -0.01);
      lp.rotation.z = s * 0.12;
      const tl = new THREE.Mesh(tailGeo, redLacquerMat);
      tl.position.set(s * 0.036, -0.016, -0.018);
      tl.rotation.z = s * 0.24;
      bowGrp.add(lp, tl);
    }
    bowGrp.add(knot);
    const miniWreath = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.15, 0.044, 10, 24)), pineMid);
    miniWreath.position.set(0, 2.02, 0.02);
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      const br = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.018, 8, 6)), b % 2 === 0 ? goldMat : redLacquerMat);
      br.position.set(Math.cos(ba) * 0.15, 2.02 + Math.sin(ba) * 0.15, 0.068);
      group.add(br);
    }
    const hangRibbon = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 6)), goldMat);
    hangRibbon.position.set(0, 2.22, 0.02);
    group.add(bowGrp, miniWreath, hangRibbon);

    return {
      handled: true,
      updateBadge: (elapsed) => {
        bulbMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 3.0) * 0.4;
      },
    };
  }

  // =========================================================================
  // GIÁNG SINH / NOEL 6: XE ĐẨY CA CAO NÓNG & BÁNH GỪNG (nâng cấp chi tiết cao!)
  // =========================================================================
  if (kind === 'yard-xmas-hot-cocoa-cart') {
    const greenMat = t.mat(new THREE.MeshStandardMaterial({ color: '#1B5740', roughness: 0.42 }));
    const walnutMat = t.mat(new THREE.MeshStandardMaterial({ color: '#5A3825', roughness: 0.56 }));
    const awnTex = makeCanvasTex(t, 512, 256, (ctx, w, h) => {
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#C62828' : '#FAF6EE';
        ctx.fillRect((i * w) / 10, 0, w / 10, h);
      }
      ctx.fillStyle = '#E2B44F';
      ctx.fillRect(0, h - 18, w, 18);
    });
    const signTex = makeCanvasTex(t, 256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#1D2926';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#E8BC52';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#FFF5DC';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HOT COCOA', w / 2, h * 0.40);
      ctx.fillStyle = '#F9A8D4';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('& GINGERBREAD', w / 2, h * 0.68);
    });

    // Recessed framed vintage timber cart body + brass corner trims + front chalkboard sign
    const cartBody = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.18, 0.58, 0.62)), greenMat);
    cartBody.position.set(0, 0.49, 0);
    cartBody.castShadow = castShadows;
    cartBody.receiveShadow = castShadows;
    const baseFrame = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.24, 0.056, 0.68)), walnutMat);
    baseFrame.position.set(0, 0.21, 0);
    const counter = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.30, 0.058, 0.74)), creamMat);
    counter.position.set(0, 0.80, 0);
    counter.castShadow = castShadows;
    counter.receiveShadow = castShadows;
    const counterEdge = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.32, 0.016, 0.76)), goldMat);
    counterEdge.position.set(0, 0.78, 0);
    const menuPlaque = new THREE.Mesh(
      t.geo(new THREE.PlaneGeometry(0.68, 0.34)),
      t.mat(new THREE.MeshBasicMaterial({ map: signTex }))
    );
    menuPlaque.position.set(0, 0.50, 0.316);
    // Brass push handle bar on right side
    for (const hz of [-0.20, 0.20]) {
      const brk = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.20, 6)), brassMat);
      brk.rotation.z = Math.PI / 2;
      brk.position.set(0.68, 0.72, hz);
      group.add(brk);
    }
    const pushBar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 8)), walnutMat);
    pushBar.rotation.x = Math.PI / 2;
    pushBar.position.set(0.76, 0.72, 0);

    // 4 matching spoked wooden carriage wheels grounded flush on y = 0!
    for (const [wx, wz] of [[-0.42, -0.34], [-0.42, 0.34], [0.42, -0.34], [0.42, 0.34]] as const) {
      const r = 0.145;
      const wg = new THREE.Group();
      wg.position.set(wx, r + 0.018, wz);
      const rim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(r, 0.018, 8, 22)), walnutMat);
      const tire = new THREE.Mesh(t.geo(new THREE.TorusGeometry(r + 0.014, 0.008, 6, 22)), brassMat);
      const hub = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.044, 10)), brassMat);
      hub.rotation.x = Math.PI / 2;
      wg.add(rim, tire, hub);
      for (let s = 0; s < 6; s++) {
        const sp = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.007, 0.007, r * 1.9, 5)), walnutMat);
        sp.rotation.z = (s / 6) * Math.PI;
        wg.add(sp);
      }
      group.add(wg);
    }

    // Fluted brass canopy posts + arched striped fabric awning + scalloped valance & warm corner lights
    for (const [px, pz] of [[-0.56, -0.29], [0.56, -0.29], [-0.56, 0.29], [0.56, 0.29]]) {
      const post = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.022, 1.06, 10)), brassMat);
      post.position.set(px, 1.34, pz);
      group.add(post);
    }
    const awnCurveGeo = t.geo(new THREE.CylinderGeometry(0.50, 0.50, 1.44, 20, 1, false, 0, Math.PI));
    awnCurveGeo.rotateZ(Math.PI / 2);
    awnCurveGeo.scale(1, 0.44, 0.90);
    const awn = new THREE.Mesh(awnCurveGeo, t.mat(new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.65, side: THREE.DoubleSide })));
    awn.position.set(0, 1.84, 0);
    awn.castShadow = castShadows;
    const bulbMat = glow('#FFF5CC', '#FFBE3B', 1.3);
    for (const [lx, lz] of [[-0.64, 0.36], [-0.22, 0.36], [0.22, 0.36], [0.64, 0.36]]) {
      const bulb = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.024, 8, 6)), bulbMat);
      bulb.position.set(lx, 1.80, lz);
      group.add(bulb);
    }

    // Copper cocoa samovar urn with spigot, handles & finial + stacked marshmallow cocoa mugs
    const urn = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.092, 0.30, 18)), brassMat);
    urn.position.set(-0.32, 0.98, -0.06);
    const urnLid = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.108, 16, 10)), brassMat);
    urnLid.scale.set(1, 0.45, 1);
    urnLid.position.set(-0.32, 1.13, -0.06);
    const urnKnob = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.024, 8, 6)), goldMat);
    urnKnob.position.set(-0.32, 1.19, -0.06);
    const spigot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 6)), blackMat);
    spigot.rotation.x = Math.PI / 2;
    spigot.position.set(-0.32, 0.91, 0.06);
    for (const [mx, mz] of [[0.02, 0.14], [0.16, 0.14], [0.09, -0.04]]) {
      const mug = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.042, 0.036, 0.084, 12)), redLacquerMat);
      mug.position.set(mx, 0.87, mz);
      const cream = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 10, 8)), whiteMat);
      cream.position.set(mx, 0.918, mz);
      const straw = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 5)), t.mat(new THREE.MeshStandardMaterial({ color: '#78350F' })));
      straw.position.set(mx + 0.016, 0.945, mz);
      straw.rotation.z = -0.25;
      group.add(mug, cream, straw);
    }

    // Porcelain gingerbread cookie plate + glass candy cane jar
    const plate = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.12, 0.098, 0.020, 18)), whiteMat);
    plate.position.set(0.39, 0.84, 0.04);
    const gMat = t.mat(new THREE.MeshStandardMaterial({ color: '#A9693A', roughness: 0.78 }));
    for (const ox of [-0.04, 0.04]) {
      const gbHead = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.024, 8, 6)), gMat);
      gbHead.position.set(0.39 + ox, 0.888, 0.04);
      const gbBody = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.044, 0.056, 0.016)), gMat);
      gbBody.position.set(0.39 + ox, 0.858, 0.04);
      group.add(gbHead, gbBody);
    }
    const jar = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 14)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.45, roughness: 0.12 }))
    );
    jar.position.set(0.42, 0.90, -0.18);
    for (const cx of [-0.02, 0.02]) {
      const cane = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6)), redLacquerMat);
      cane.position.set(0.42 + cx, 0.94, -0.18);
      cane.rotation.z = cx * 5;
      group.add(cane);
    }

    group.add(cartBody, baseFrame, counter, counterEdge, menuPlaque, pushBar, awn, urn, urnLid, urnKnob, spigot, plate, jar);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        bulbMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 3.0) * 0.3;
      },
    };
  }

  // =========================================================================
  // QUỐC TẾ 1: CỔNG TORII NHẬT BẢN & ĐÈN LỒNG (chuẩn kiến trúc Myōjin, không chớp/đâm xuyên!)
  // =========================================================================
  if (kind === 'yard-intl-torii-gate') {
    const toriiMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C9372C', roughness: 0.36 }));
    const blackLacquer = t.mat(new THREE.MeshStandardMaterial({ color: '#1C1F24', roughness: 0.32, metalness: 0.25 }));
    const tabletTex = makeCanvasTex(t, 128, 256, (ctx, w, h) => {
      ctx.fillStyle = '#181A1F';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#E2B44F';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#F5CF6B';
      ctx.font = 'bold 72px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('和', w / 2, h * 0.36);
      ctx.fillText('福', w / 2, h * 0.68);
    });

    // Slight inward-leaning tapered vermilion hashira pillars anchored on black granite nemaki bases
    for (const side of [-1, 1]) {
      const botX = side * 0.82;
      const topX = side * 0.74;
      const stoneBase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.125, 0.165, 0.28, 16)), blackLacquer);
      stoneBase.position.set(botX, 0.14, 0);
      stoneBase.castShadow = castShadows;
      stoneBase.receiveShadow = castShadows;
      const baseRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.126, 0.015, 8, 16)), blackLacquer);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.set(botX, 0.28, 0);
      const pillar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.082, 0.102, 2.12, 18)), toriiMat);
      pillar.position.set((botX + topX) * 0.5, 1.32, 0);
      pillar.rotation.z = side * 0.036;
      pillar.castShadow = castShadows;
      pillar.receiveShadow = castShadows;
      // Clean raised black collar wedge (kusabi) wrapping around nuki piercing point
      const wedge = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.24, 0.16, 0.18)), blackLacquer);
      wedge.position.set(side * 0.765, 1.98, 0);
      group.add(stoneBase, baseRing, pillar, wedge);
    }

    // Horizontal lower tie-beam (nuki) with clean end caps
    const nuki = new THREE.Mesh(t.geo(new THREE.BoxGeometry(2.14, 0.12, 0.115)), toriiMat);
    nuki.position.set(0, 1.98, 0);
    nuki.castShadow = castShadows;
    group.add(nuki);

    // Properly centered curvature splines (y=0 center -> +0.16 upturned ends) so scaling NEVER causes z-fighting!
    const shimagiCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.16, 0.12, 0),
      new THREE.Vector3(-0.62, 0.02, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.62, 0.02, 0),
      new THREE.Vector3(1.16, 0.12, 0),
    ]);
    const shimagi = new THREE.Mesh(t.geo(new THREE.TubeGeometry(shimagiCurve, 30, 0.068, 10, false)), toriiMat);
    shimagi.scale.set(1, 0.68, 1.45);
    shimagi.position.y = 2.36;
    shimagi.castShadow = castShadows;

    const kasagiCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.28, 0.16, 0),
      new THREE.Vector3(-0.68, 0.025, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.68, 0.025, 0),
      new THREE.Vector3(1.28, 0.16, 0),
    ]);
    const kasagi = new THREE.Mesh(t.geo(new THREE.TubeGeometry(kasagiCurve, 32, 0.072, 10, false)), blackLacquer);
    kasagi.scale.set(1, 0.65, 1.72);
    // Strict vertical clearance above shimagi (2.36 + 0.046 = 2.406; kasagi bottom = 2.48 - 0.047 = 2.433!)
    kasagi.position.y = 2.48;
    kasagi.castShadow = castShadows;
    group.add(shimagi, kasagi);

    // Ornate central gakuzuka strut + framed kanji tablet cleanly offset from beam faces!
    const strut = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.14, 0.34, 0.11)), toriiMat);
    strut.position.set(0, 2.18, 0);
    const pFrame = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.28, 0.38, 0.13)), goldMat);
    pFrame.position.set(0, 2.18, 0);
    const tabMat = t.mat(new THREE.MeshStandardMaterial({ map: tabletTex, roughness: 0.34 }));
    const tF = new THREE.Mesh(t.geo(new THREE.PlaneGeometry(0.23, 0.33)), tabMat);
    tF.position.set(0, 2.18, 0.068);
    const tB = tF.clone();
    tB.position.z = -0.068;
    tB.rotation.y = Math.PI;
    group.add(strut, pFrame, tF, tB);

    // Hanging Japanese chōchin paper lanterns suspended on hooks cleanly below nuki!
    const l1 = addMiniLantern(new THREE.Vector3(-0.46, 1.74, 0.0), '#FFF5E1', 1.12, '#FFCC80');
    const l2 = addMiniLantern(new THREE.Vector3(0.46, 1.74, 0.0), '#FFF5E1', 1.12, '#FFCC80');
    return {
      handled: true,
      updateBadge: (elapsed) => {
        const g = 0.72 + Math.sin(elapsed * 2.1) * 0.18;
        l1.emissiveIntensity = g;
        l2.emissiveIntensity = g;
      },
    };
  }

  // =========================================================================
  // QUỐC TẾ 2: BÀN TRÀ HANAMI ANH ĐÀO NHẬT BẢN (rộng rãi, chi tiết, 2 đệm ngồi không đâm xuyên!)
  // =========================================================================
  if (kind === 'yard-intl-sakura-lantern-set') {
    const matTex = makeCanvasTex(t, 512, 512, (ctx, s) => {
      ctx.fillStyle = '#FDE7EC';
      ctx.fillRect(0, 0, s, s);
      // Fine tatami weave
      ctx.fillStyle = 'rgba(220, 165, 180, 0.16)';
      for (let y = 0; y < s; y += 8) ctx.fillRect(0, y, s, 2);
      ctx.strokeStyle = '#C96D88';
      ctx.lineWidth = 28;
      ctx.strokeRect(14, 14, s - 28, s - 28);
      ctx.strokeStyle = '#F5C542';
      ctx.lineWidth = 4;
      ctx.strokeRect(32, 32, s - 64, s - 64);
      // Scattered painted sakura petals on mat
      const rand = seededRng(512);
      for (let i = 0; i < 24; i++) {
        const px = 48 + rand() * (s - 96);
        const py = 48 + rand() * (s - 96);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rand() * Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#FFA5BE' : '#FFF7FA';
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });

    // Large spacious woven pink sakura mat (top at y = 0.024)
    const mat = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(1.94, 0.024, 1.52)),
      t.mat(new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.9 }))
    );
    mat.position.y = 0.012;
    mat.receiveShadow = castShadows;
    group.add(mat);

    // Generous low hinoki chabudai tea table (legs planted cleanly ON TOP of mat: y = 0.024..0.28!)
    const hinokiMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E2C398', roughness: 0.52 }));
    const tblTop = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.84, 0.044, 0.62)), hinokiMat);
    tblTop.position.y = 0.295;
    tblTop.castShadow = castShadows;
    tblTop.receiveShadow = castShadows;
    const tblApron = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.76, 0.048, 0.54)), darkWoodMat);
    tblApron.position.y = 0.262;
    for (const [lx, lz] of [[-0.35, -0.24], [0.35, -0.24], [-0.35, 0.24], [0.35, 0.24]]) {
      const leg = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.022, 0.256, 10)), hinokiMat);
      leg.position.set(lx, 0.152, lz);
      leg.castShadow = castShadows;
      group.add(leg);
    }
    group.add(tblTop, tblApron);

    // Lacquered bento tea tray resting cleanly on tabletop (y = 0.317)
    const tray = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.56, 0.018, 0.38)), redLacquerMat);
    tray.position.set(-0.04, 0.326, 0.0);
    // Cast-iron tetsubin teapot with curved handle, spout & lid knob
    const potBody = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.078, 16, 12)), blackMat);
    potBody.scale.set(1, 0.74, 1);
    potBody.position.set(-0.18, 0.386, -0.02);
    potBody.castShadow = castShadows;
    const potLid = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.02, 8, 6)), goldMat);
    potLid.position.set(-0.18, 0.448, -0.02);
    const potHandleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 0.405, -0.02),
      new THREE.Vector3(-0.23, 0.505, -0.02),
      new THREE.Vector3(-0.13, 0.505, -0.02),
      new THREE.Vector3(-0.12, 0.405, -0.02),
    ]);
    const potHandle = new THREE.Mesh(t.geo(new THREE.TubeGeometry(potHandleCurve, 14, 0.006, 6, false)), blackMat);
    const spout = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.009, 0.018, 0.068, 8)), blackMat);
    spout.position.set(-0.1, 0.405, -0.02);
    spout.rotation.z = -1.0;

    // 2 matcha ceramic bowls filled with frothy green tea
    const cupMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FAF6EE', roughness: 0.36 }));
    const matchaMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6AA86A', roughness: 0.42 }));
    for (const [cx, cz] of [[-0.14, 0.14], [0.16, 0.14]]) {
      const bowl = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.042, 0.028, 0.052, 14)), cupMat);
      bowl.position.set(cx, 0.36, cz);
      const tea = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 12)), matchaMat);
      tea.position.set(cx, 0.382, cz);
      group.add(bowl, tea);
    }

    // Porcelain plate holding 2 skewered 3-color Hanami dango sticks!
    const dPlate = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.24, 0.016, 0.14)), whiteMat);
    dPlate.position.set(0.11, 0.343, -0.07);
    const dCols = ['#F9A8D4', '#FFFDF9', '#86EFAC'];
    for (const sz of [-0.1, -0.04]) {
      const skewer = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.003, 0.003, 0.18, 5)), hinokiMat);
      skewer.rotation.z = Math.PI / 2;
      skewer.position.set(0.11, 0.37, sz);
      group.add(skewer);
      dCols.forEach((dc, i) => {
        const d = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 10, 8)), t.mat(new THREE.MeshStandardMaterial({ color: dc, roughness: 0.45 })));
        d.position.set(0.065 + i * 0.042, 0.37, sz);
        group.add(d);
      });
    }

    // Slender porcelain vase holding a blooming curved sakura twig!
    const vasePts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.045, 0), new THREE.Vector2(0.064, 0.07),
      new THREE.Vector2(0.032, 0.16), new THREE.Vector2(0.038, 0.2),
    ];
    const vase = new THREE.Mesh(t.geo(new THREE.LatheGeometry(vasePts, 16)), whiteMat);
    vase.position.set(0.32, 0.317, -0.18);
    const twigCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32, 0.46, -0.18),
      new THREE.Vector3(0.35, 0.62, -0.15),
      new THREE.Vector3(0.28, 0.74, -0.11),
    ]);
    const twig = new THREE.Mesh(t.geo(new THREE.TubeGeometry(twigCurve, 10, 0.007, 6, false)), barkMat);
    const sakMat = t.mat(new THREE.MeshStandardMaterial({ map: makeBlossomTex(t, ['#FFB4CC', '#FFE0EB', '#FF8FB1'], '#FDE047', '#6E4735', 38, 955), alphaTest: 0.38, side: THREE.DoubleSide }));
    makeSprayCross(group, t, sakMat, new THREE.Vector3(0.31, 0.7, -0.13), 0.34, 0.4);

    // 2 plump tufted silk zabuton floor cushions well outside table edge (gap = 9cm, ZERO clipping!)
    for (const [cx, col] of [[-0.72, '#F5A6BE'], [0.72, '#9ECDB0']] as const) {
      const cg = new THREE.Group();
      cg.position.set(cx, 0.024, 0);
      const cush = new THREE.Mesh(
        t.geo(new THREE.BoxGeometry(0.42, 0.078, 0.42)),
        t.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.84 }))
      );
      cush.position.y = 0.039;
      cush.castShadow = castShadows;
      cush.receiveShadow = castShadows;
      const trim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.435, 0.016, 0.435)), goldMat);
      trim.position.y = 0.04;
      const tuft = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.02, 8, 6)), goldMat);
      tuft.scale.set(1, 0.5, 1);
      tuft.position.y = 0.08;
      cg.add(cush, trim, tuft);
      group.add(cg);
    }

    // Charming glowing miniature bonbori paper lantern on corner of mat!
    const bonPost = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.48, 8)), darkWoodMat);
    bonPost.position.set(-0.76, 0.26, -0.52);
    const bonBase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.032, 12)), darkWoodMat);
    bonBase.position.set(-0.76, 0.04, -0.52);
    const bonMat = glow('#FFEBF0', '#FF99B8', 0.9);
    const bonShade = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.105, 14, 12)), bonMat);
    bonShade.scale.set(1, 0.86, 1);
    bonShade.position.set(-0.76, 0.54, -0.52);
    const bonCap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.05, 0.058, 0.022, 10)), blackMat);
    bonCap.position.set(-0.76, 0.635, -0.52);
    group.add(tray, potBody, potLid, potHandle, spout, dPlate, vase, twig, bonPost, bonBase, bonShade, bonCap);
    return {
      handled: true,
      updateBadge: (elapsed) => {
        bonMat.emissiveIntensity = 0.78 + Math.sin(elapsed * 2.4) * 0.18;
      },
    };
  }

  // =========================================================================
  // QUỐC TẾ 3: CỤM BÍ NGÔ HALLOWEEN & ĐÈN MA (múi bí tròn mềm, vẽ mặt trực tiếp không nổi/xuyên!)
  // =========================================================================
  if (kind === 'yard-intl-halloween-pumpkin-set') {
    const makePumpkinTex = (baseHex: string, ribHex: string, hasFace: boolean) =>
      makeCanvasTex(t, 512, 256, (ctx, w, h) => {
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, w, h);
        // Painted vertical rib shading wrapping cleanly around entire pumpkin
        for (let i = 0; i < 10; i++) {
          const x = (i / 10) * w;
          const grad = ctx.createLinearGradient(x, 0, x + w / 10, 0);
          grad.addColorStop(0, ribHex);
          grad.addColorStop(0.5, 'rgba(255,255,255,0.10)');
          grad.addColorStop(1, ribHex);
          ctx.fillStyle = grad;
          ctx.fillRect(x, 0, w / 10, h);
        }
        // Subtle stem dimple shading at top & bottom poles
        const topG = ctx.createLinearGradient(0, 0, 0, 38);
        topG.addColorStop(0, 'rgba(80,32,0,0.34)');
        topG.addColorStop(1, 'rgba(80,32,0,0)');
        ctx.fillStyle = topG;
        ctx.fillRect(0, 0, w, 38);
        const botG = ctx.createLinearGradient(0, h - 34, 0, h);
        botG.addColorStop(0, 'rgba(80,32,0,0)');
        botG.addColorStop(1, 'rgba(60,24,0,0.38)');
        ctx.fillStyle = botG;
        ctx.fillRect(0, h - 34, w, 34);

        if (hasFace) {
          // Center front of SphereGeometry UV = u=0.25 (x = w*0.25 -> rotate mesh to +Z!)
          const cx = w * 0.5;
          const cy = h * 0.52;
          ctx.save();
          // Crisp dark recessed carved rim
          const drawFaceShape = (fill: string, pad = 0) => {
            ctx.fillStyle = fill;
            for (const s of [-1, 1]) {
              ctx.beginPath();
              ctx.moveTo(cx + s * 32, cy - 34 - pad);
              ctx.quadraticCurveTo(cx + s * (50 + pad), cy - 8, cx + s * (46 + pad), cy + 2 + pad);
              ctx.quadraticCurveTo(cx + s * 30, cy - 4, cx + s * (18 - pad), cy + 2 + pad);
              ctx.closePath();
              ctx.fill();
            }
            // Cute rounded nose
            ctx.beginPath();
            ctx.arc(cx, cy + 12, 8 + pad * 0.5, 0, Math.PI * 2);
            ctx.fill();
            // Cheerful jack-o'-lantern smile
            ctx.beginPath();
            ctx.moveTo(cx - 48 - pad, cy + 24);
            ctx.quadraticCurveTo(cx, cy + 72 + pad, cx + 48 + pad, cy + 24);
            ctx.quadraticCurveTo(cx + 28, cy + 40, cx + 16, cy + 34);
            ctx.lineTo(cx, cy + 45);
            ctx.lineTo(cx - 16, cy + 34);
            ctx.quadraticCurveTo(cx - 28, cy + 40, cx - 48 - pad, cy + 24);
            ctx.fill();
          };
          drawFaceShape('#5A2204', 3.5);
          ctx.shadowColor = '#FFB300';
          ctx.shadowBlur = 12;
          drawFaceShape('#FFE566', 0);
          ctx.restore();
        }
      });

    // Warm rustic round slatted wooden harvest base + cozy square hay bale on the left
    const pallet = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.62, 0.66, 0.048, 24)), darkWoodMat);
    pallet.position.y = 0.024;
    pallet.receiveShadow = castShadows;
    const hayMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E3B95F', roughness: 0.92 }));
    const twineMat = t.mat(new THREE.MeshStandardMaterial({ color: '#A17436', roughness: 0.85 }));
    const hay = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.56, 0.22, 0.42)), hayMat);
    hay.position.set(-0.22, 0.158, -0.14);
    hay.rotation.y = 0.14;
    hay.castShadow = castShadows;
    hay.receiveShadow = castShadows;
    for (const tx of [-0.14, 0.14]) {
      const strap = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.018, 0.226, 0.428)), twineMat);
      strap.position.set(-0.22 + tx * Math.cos(0.14), 0.158, -0.14 - tx * Math.sin(0.14));
      strap.rotation.y = 0.14;
      group.add(strap);
    }
    group.add(pallet, hay);

    // Scattered crisp autumn maple leaves on base
    const leafCols = ['#EA580C', '#D97706', '#B91C1C', '#FACC15'];
    for (let i = 0; i < 12; i++) {
      const a = i * 0.98 + 0.3;
      const r = 0.38 + (i % 3) * 0.08;
      const leaf = new THREE.Mesh(
        t.geo(new THREE.CircleGeometry(0.048, 6)),
        t.mat(new THREE.MeshStandardMaterial({ color: leafCols[i % 4], roughness: 0.78, side: THREE.DoubleSide }))
      );
      leaf.rotation.x = -Math.PI / 2;
      leaf.rotation.z = i * 0.85;
      leaf.position.set(Math.cos(a) * r, 0.052, Math.sin(a) * r * 0.88);
      group.add(leaf);
    }

    // Smooth plump multi-lobe heirloom pumpkins (texture-mapped faces = ZERO floating decals or clipping!)
    const stemMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4E6B32', roughness: 0.84 }));
    const addPumpkin = (
      x: number,
      baseY: number,
      z: number,
      r: number,
      baseHex: string,
      ribHex: string,
      hasFace: boolean,
      rotY: number,
      withStem = true
    ) => {
      const pg = new THREE.Group();
      const h = r * 0.78;
      pg.position.set(x, baseY + h * 0.92, z);
      pg.rotation.y = rotY;
      const pTex = makePumpkinTex(baseHex, ribHex, hasFace);
      const pMat = t.mat(new THREE.MeshStandardMaterial({
        map: pTex,
        emissive: hasFace ? '#FF9800' : '#000000',
        emissiveIntensity: hasFace ? 0.14 : 0,
        roughness: 0.44,
      }));
      const body = new THREE.Mesh(t.geo(new THREE.SphereGeometry(r, 28, 20)), pMat);
      body.scale.set(1.06, 0.78, 1.0);
      // Orient UV u=0.5 directly toward +Z (in Three.js SphereGeometry u=0.5 is -X, so rotateY(-PI/2) puts face at +Z!)
      body.rotation.y = -Math.PI / 2;
      body.castShadow = castShadows;
      body.receiveShadow = castShadows;
      pg.add(body);

      // Soft scalloped side ridges giving authentic ribbed pumpkin silhouette with smooth shading
      const lobeMat = t.mat(new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.46 }));
      if (!hasFace) {
        for (let l = 0; l < 6; l++) {
          const la = (l / 6) * Math.PI * 2;
          const lobe = new THREE.Mesh(t.geo(new THREE.SphereGeometry(r * 0.62, 14, 12)), lobeMat);
          lobe.scale.set(0.95, 1.18, 0.95);
          lobe.position.set(Math.cos(la) * r * 0.46, 0, Math.sin(la) * r * 0.46);
          pg.add(lobe);
        }
      }

      if (withStem) {
        const stemCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, h * 0.85, 0),
          new THREE.Vector3(r * 0.08, h * 1.16, r * 0.02),
          new THREE.Vector3(r * 0.24, h * 1.28, -r * 0.04),
        ]);
        pg.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(stemCurve, 10, r * 0.14, 8, false)), stemMat));
        // Cute curling green tendril vine
        const vPts: THREE.Vector3[] = [];
        for (let v = 0; v <= 10; v++) {
          const f = v / 10;
          const va = f * Math.PI * 3.0;
          vPts.push(new THREE.Vector3(-r * 0.16 - f * r * 0.34, h * 0.92 + Math.sin(va) * 0.025, Math.cos(va) * 0.025 + r * 0.06));
        }
        pg.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vPts), 14, 0.008, 5, false)), stemMat));
      }
      group.add(pg);
    };

    // Hero jack-o'-lantern seated cleanly on wooden pallet front-center
    addPumpkin(-0.14, 0.048, 0.12, 0.22, '#F97316', 'rgba(154,52,18,0.28)', true, 0.14, true);
    // Secondary smiling golden-amber pumpkin seated cleanly front-right
    addPumpkin(0.28, 0.048, 0.18, 0.16, '#F59E0B', 'rgba(146,64,14,0.26)', true, -0.24, true);
    // Smooth ribbed ivory heirloom pumpkin perched atop the hay bale — wears the velvet witch hat cleanly (no stem!)
    addPumpkin(-0.22, 0.268, -0.14, 0.145, '#F8F0DE', 'rgba(175,155,120,0.28)', false, 0.18, false);

    // Floppy velvet witch hat sitting cleanly flush on the ivory pumpkin (zero clipping!)
    const hatGrp = new THREE.Group();
    hatGrp.position.set(-0.22, 0.48, -0.14);
    hatGrp.rotation.set(-0.08, 0.12, 0.14);
    const hatMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4B246D', roughness: 0.62 }));
    const brim = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.21, 0.22, 0.018, 28)), hatMat);
    const coneLower = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.068, 0.122, 0.16, 22)), hatMat);
    coneLower.position.y = 0.085;
    const coneTip = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.070, 0.20, 18)), hatMat);
    coneTip.position.set(-0.032, 0.23, -0.018);
    coneTip.rotation.z = 0.42;
    const hatBand = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.114, 0.126, 0.036, 22)), t.mat(new THREE.MeshStandardMaterial({ color: '#F97316', roughness: 0.45 })));
    hatBand.position.y = 0.028;
    const buckle = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.044, 0.038, 0.014)), goldMat);
    buckle.position.set(0, 0.028, 0.122);
    hatGrp.add(brim, coneLower, coneTip, hatBand, buckle);
    group.add(hatGrp);

    // Detailed miniature wrought-iron lantern with 4 corner mullions & flickering glowing candle
    const lanGrp = new THREE.Group();
    lanGrp.position.set(0.32, 0.048, -0.18);
    const lBase = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.15, 0.024, 0.15)), blackMat);
    lBase.position.y = 0.012;
    const lCap = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.115, 0.068, 4)), blackMat);
    lCap.rotation.y = Math.PI / 4;
    lCap.position.y = 0.254;
    const lRing = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.022, 0.005, 6, 12)), goldMat);
    lRing.position.y = 0.30;
    const candleMat = glow('#FFF5CC', '#FF9F1C', 1.4);
    const candle = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.088, 10)), creamMat);
    candle.position.y = 0.068;
    const flame = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.018, 0.056, 8)), candleMat);
    flame.position.y = 0.14;
    for (const [bx, bz] of [[-0.062, -0.062], [0.062, -0.062], [-0.062, 0.062], [0.062, 0.062]]) {
      const bar = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.012, 0.20, 0.012)), blackMat);
      bar.position.set(bx, 0.124, bz);
      lanGrp.add(bar);
    }
    const lGlass = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(0.112, 0.185, 0.112)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#FFE8A3', transparent: true, opacity: 0.28, roughness: 0.12, depthWrite: false }))
    );
    lGlass.position.y = 0.122;
    lanGrp.add(lBase, lCap, lRing, candle, flame, lGlass);
    group.add(lanGrp);

    // Cute tiny bobbing smiling ghost buddy floating gently beside the lantern!
    const ghostGrp = new THREE.Group();
    ghostGrp.position.set(0.10, 0.56, -0.22);
    const gMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFDF9', emissive: '#E0F2FE', emissiveIntensity: 0.22, roughness: 0.7 }));
    const gHead = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.082, 16, 14)), gMat);
    const gSkirt = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.080, 0.104, 0.12, 16)), gMat);
    gSkirt.position.y = -0.06;
    const gEyeMat = t.mat(new THREE.MeshBasicMaterial({ color: '#1F2937' }));
    for (const ex of [-0.028, 0.028]) {
      const ge = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.012, 8, 6)), gEyeMat);
      ge.position.set(ex, 0.01, 0.075);
      const cheek = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.012, 6, 6)), t.mat(new THREE.MeshBasicMaterial({ color: '#FCA5A5' })));
      cheek.scale.set(1.2, 0.65, 0.4);
      cheek.position.set(ex * 1.48, -0.012, 0.072);
      ghostGrp.add(ge, cheek);
    }
    ghostGrp.add(gHead, gSkirt);
    group.add(ghostGrp);

    return {
      handled: true,
      updateBadge: (elapsed) => {
        candleMat.emissiveIntensity = 1.15 + Math.sin(elapsed * 6.5) * 0.30;
        ghostGrp.position.y = 0.56 + Math.sin(elapsed * 2.2) * 0.045;
        ghostGrp.rotation.y = Math.sin(elapsed * 1.1) * 0.18;
      },
    };
  }

  // =========================================================================
  // QUỐC TẾ 4: THẢM RANGOLI & ĐÈN DẦU DIYA (Ấn Độ)
  // =========================================================================
  if (kind === 'yard-intl-diwali-rangoli') {
    const rangTex = makeCanvasTex(t, 512, 512, (ctx, s) => {
      const c = s / 2;
      ctx.clearRect(0, 0, s, s);
      const rings: Array<[number, string, number]> = [
        [242, '#BE185D', 16],
        [204, '#F59E0B', 12],
        [156, '#0D9488', 12],
        [110, '#FDE047', 10],
        [66, '#EC4899', 8],
      ];
      rings.forEach(([r, col, petals]) => {
        ctx.fillStyle = col;
        for (let i = 0; i < petals; i++) {
          const a = (i / petals) * Math.PI * 2;
          ctx.save();
          ctx.translate(c, c);
          ctx.rotate(a);
          ctx.beginPath();
          ctx.ellipse(r * 0.72, 0, r * 0.28, r * 0.16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(c, c, 32, 0, Math.PI * 2);
      ctx.fill();
    });
    const disc = new THREE.Mesh(
      t.geo(new THREE.CircleGeometry(0.68, 36)),
      t.mat(new THREE.MeshStandardMaterial({ map: rangTex, transparent: true, roughness: 0.86, side: THREE.DoubleSide }))
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.018;
    group.add(disc);
    const flameMat = glow('#FFF5B8', '#FF9100', 1.65);
    const diyaMat = t.mat(new THREE.MeshStandardMaterial({ color: '#B85D3B', roughness: 0.68 }));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dx = Math.cos(a) * 0.64;
      const dz = Math.sin(a) * 0.64;
      const bowl = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.055, 0.036, 0.034, 12)), diyaMat);
      bowl.position.set(dx, 0.022, dz);
      const flame = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.016, 0.048, 8)), flameMat);
      flame.position.set(dx, 0.06, dz);
      group.add(bowl, flame);
    }
    return {
      handled: true,
      updateBadge: (elapsed) => {
        flameMat.emissiveIntensity = 1.3 + Math.sin(elapsed * 7.2) * 0.35;
      },
    };
  }

  // =========================================================================
  // QUỐC TẾ 5: GIÀN HOA THÁP PARIS (thay tháp sắt thành giàn hoa leo hồng phấn & thường xuân!)
  // =========================================================================
  if (kind === 'yard-intl-eiffel-mini') {
    const soilMat = t.mat(new THREE.MeshStandardMaterial({ color: '#5A3E2B', roughness: 0.92 }));
    const ironMat = t.mat(new THREE.MeshStandardMaterial({ color: '#5C7263', roughness: 0.38, metalness: 0.62 }));
    const plaza = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.52, 0.56, 0.08, 22)), stoneMat);
    plaza.position.y = 0.04;
    plaza.receiveShadow = castShadows;
    const curb = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.51, 0.038, 8, 24)), stoneMat);
    curb.rotation.x = Math.PI / 2;
    curb.position.y = 0.082;
    const soil = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.47, 0.47, 0.025, 20)), soilMat);
    soil.position.y = 0.082;
    group.add(plaza, curb, soil);

    // 4 sweeping wrought-iron Parisian obelisk trellis ribs converging to a graceful crown globe!
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const ribPts = [
        new THREE.Vector3(sx * 0.31, 0.08, sz * 0.31),
        new THREE.Vector3(sx * 0.25, 0.72, sz * 0.25),
        new THREE.Vector3(sx * 0.16, 1.48, sz * 0.16),
        new THREE.Vector3(sx * 0.06, 2.04, sz * 0.06),
        new THREE.Vector3(0, 2.22, 0),
      ];
      const rib = new THREE.Mesh(t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 22, 0.015, 8, false)), ironMat);
      rib.castShadow = castShadows;
      group.add(rib);
    }
    // 3 decorative horizontal iron rings + crown finial globe
    for (const [ry, rr] of [[0.68, 0.35], [1.28, 0.27], [1.82, 0.17]] as const) {
      const hoop = new THREE.Mesh(t.geo(new THREE.TorusGeometry(rr, 0.012, 8, 24)), ironMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = ry;
      group.add(hoop);
    }
    const crown = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.052, 12, 10)), goldMat);
    crown.position.y = 2.26;
    const spire = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.014, 0.12, 8)), goldMat);
    spire.position.y = 2.34;
    group.add(crown, spire);

    // Lush spiraling ivy vines & pure pastel-pink 3D sculpted climbing roses (ZERO dark alpha borders!)
    const vineMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4E8C50', roughness: 0.72 }));
    const leafMat = t.mat(new THREE.MeshStandardMaterial({ color: '#5FA661', roughness: 0.68 }));
    const pinkMats = ['#FF8FB3', '#FFB3CB', '#FFD4E2', '#F472B6'].map((hex) =>
      t.mat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.08, roughness: 0.44 }))
    );
    const stamenMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.45 }));

    const addPinkRose = (pos: THREE.Vector3, scale: number, seed: number) => {
      const rg = new THREE.Group();
      rg.position.copy(pos);
      rg.scale.setScalar(scale);
      const pMat = pinkMats[seed % pinkMats.length];
      // Soft sage leaf pair tucked behind the rose
      for (const ls of [-1, 1]) {
        const lf = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.042, 8, 6)), leafMat);
        lf.scale.set(1.35, 0.32, 0.72);
        lf.position.set(ls * 0.048, -0.015, -0.01);
        lf.rotation.set(0.25, ls * 0.55, ls * 0.35);
        rg.add(lf);
      }
      // 5 plump soft-pink rounded outer petals + cupped center bud
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + seed * 0.4;
        const pet = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.032, 8, 6)), pMat);
        pet.scale.set(1.0, 0.72, 0.9);
        pet.position.set(Math.cos(pa) * 0.028, 0.008, Math.sin(pa) * 0.028);
        rg.add(pet);
      }
      const center = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.018, 8, 6)), stamenMat);
      center.position.y = 0.02;
      rg.add(center);
      group.add(rg);
    };

    for (let v = 0; v < 2; v++) {
      const vPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 28; i++) {
        const f = i / 28;
        const a = f * Math.PI * 4.0 + v * Math.PI;
        const rr = 0.37 * (1 - f * 0.72);
        const pt = new THREE.Vector3(Math.cos(a) * rr, 0.12 + f * 1.88, Math.sin(a) * rr);
        vPts.push(pt);
        if (i % 2 === 0) {
          addPinkRose(
            pt.clone().add(new THREE.Vector3(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03)),
            0.95 - f * 0.22,
            i + v * 7
          );
        }
      }
      group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vPts), 36, 0.011, 6, false)), vineMat));
    }
    // Fluffy mound of pure pastel pink climbing roses & soft green foliage around the stone bed
    for (let b = 0; b < 14; b++) {
      const a = (b / 14) * Math.PI * 2;
      const rr = 0.18 + (b % 3) * 0.1;
      addPinkRose(new THREE.Vector3(Math.cos(a) * rr, 0.14 + (b % 2) * 0.04, Math.sin(a) * rr), 1.05, b * 3);
    }
    return { handled: true };
  }

  // =========================================================================
  // QUỐC TẾ 6: CỔNG BÓNG BAY LỄ HỘI ĐA SẮC (xếp cụm 4 quả theo Frenet frame — KHÔNG đâm xuyên!)
  // =========================================================================
  if (kind === 'yard-intl-carnival-balloon-arch') {
    for (const sx of [-0.96, 0.96]) {
      const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.18, 0.23, 0.12, 18)), whiteMat);
      base.position.set(sx, 0.06, 0);
      base.receiveShadow = castShadows;
      const trim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.18, 0.016, 8, 20)), goldMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.set(sx, 0.115, 0);
      group.add(base, trim);
    }

    // Exact smooth arch spline spanning cleanly from pedestal to pedestal
    const archPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const f = i / 28;
      if (f <= 0.22) {
        archPts.push(new THREE.Vector3(-0.96, 0.16 + (f / 0.22) * 1.16, 0));
      } else if (f >= 0.78) {
        archPts.push(new THREE.Vector3(0.96, 1.32 - ((f - 0.78) / 0.22) * 1.16, 0));
      } else {
        const a = Math.PI * (1 - (f - 0.22) / 0.56);
        archPts.push(new THREE.Vector3(Math.cos(a) * 0.96, 1.32 + Math.sin(a) * 0.96, 0));
      }
    }
    const archCurve = new THREE.CatmullRomCurve3(archPts);
    const spine = new THREE.Mesh(t.geo(new THREE.TubeGeometry(archCurve, 44, 0.016, 8, false)), whiteMat);
    group.add(spine);

    const cols = ['#FF6B8B', '#FBBF24', '#60A5FA', '#34D399', '#C084FC', '#FDE68A', '#FB7185'];
    const bMats = cols.map((c, idx) =>
      t.mat(new THREE.MeshStandardMaterial({ color: c, roughness: idx === 5 ? 0.18 : 0.22, metalness: idx === 5 ? 0.72 : 0.08 }))
    );

    // Organize balloons into neat 4-balloon event-stylist quad rings alternating 45° along curve!
    const rings = 20;
    const worldZ = new THREE.Vector3(0, 0, 1);
    for (let r = 0; r <= rings; r++) {
      const u = r / rings;
      const center = archCurve.getPointAt(u);
      const tang = archCurve.getTangentAt(u).normalize();
      const norm = new THREE.Vector3().crossVectors(worldZ, tang).normalize();
      const twist = (r % 2) * (Math.PI / 4);
      for (let k = 0; k < 4; k++) {
        const a = twist + (k * Math.PI) / 2;
        const offsetDir = norm.clone().multiplyScalar(Math.cos(a)).addScaledVector(worldZ, Math.sin(a));
        const bRad = (r + k) % 3 === 0 ? 0.098 : 0.086;
        const pos = center.clone().addScaledVector(offsetDir, 0.092);
        const balloon = new THREE.Mesh(t.geo(new THREE.SphereGeometry(bRad, 14, 12)), bMats[(r * 2 + k) % bMats.length]);
        balloon.position.copy(pos);
        balloon.scale.set(1.0, 1.06, 1.0);
        balloon.castShadow = castShadows;
        group.add(balloon);
      }
      // Small gleaming metallic gold accent micro-balloon tucked on outer front edge
      if (r % 3 === 1) {
        const micro = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.044, 10, 8)), bMats[5]);
        micro.position.copy(center).addScaledVector(norm, 0.165).addScaledVector(worldZ, 0.095);
        group.add(micro);
      }
    }

    // Crisp fabric pennant bunting draped cleanly inside upper arch well clear of balloons!
    const penPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      penPts.push(new THREE.Vector3(-0.68 + u * 1.36, 1.88 - Math.sin(u * Math.PI) * 0.2, 0.0));
    }
    group.add(new THREE.Mesh(t.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(penPts), 16, 0.007, 5, false)), whiteMat));
    for (let i = 1; i <= 7; i++) {
      const p = penPts[i];
      const flag = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.056, 0.125, 3)), bMats[i % bMats.length]);
      flag.rotation.x = Math.PI;
      flag.position.set(p.x, p.y - 0.068, p.z);
      group.add(flag);
    }
    return { handled: true };
  }

  return { handled: false };
}
