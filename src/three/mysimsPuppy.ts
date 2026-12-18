import * as THREE from 'three';
import { getPetSpecies, PuppyConfig } from '../types/simsLife';

export type PuppyAnimState = 'idle' | 'walk' | 'sit' | 'sleep' | 'play';

export interface PuppyRig3D {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  leftEarPivot: THREE.Group;
  rightEarPivot: THREE.Group;
  legFL: THREE.Group;
  legFR: THREE.Group;
  legBL: THREE.Group;
  legBR: THREE.Group;
  isCat: boolean;
  dispose: () => void;
}

export function buildPuppy3D(
  config: PuppyConfig,
  castShadows: boolean
): PuppyRig3D {
  const isCat = getPetSpecies(config) === 'cat';
  const disposables: Array<{ dispose: () => void }> = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const root = new THREE.Group();
  root.name = isCat ? 'MySimsCat' : 'MySimsPuppy';

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const coatMat = tMat(
    new THREE.MeshStandardMaterial({
      color: config.coatColor,
      roughness: 0.80,
      metalness: 0.0,
      envMapIntensity: 0.24,
    })
  );
  const muzzleColor = new THREE.Color(config.coatColor).lerp(new THREE.Color('#FAF3E5'), 0.62);
  const creamFurMat = tMat(
    new THREE.MeshStandardMaterial({
      color: muzzleColor,
      roughness: 0.84,
      envMapIntensity: 0.22,
    })
  );
  const earColor = new THREE.Color(config.coatColor).multiplyScalar(0.76);
  const earMat = tMat(
    new THREE.MeshStandardMaterial({
      color: earColor,
      roughness: 0.84,
      envMapIntensity: 0.2,
    })
  );
  const innerEarMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#F3A2B6',
      roughness: 0.72,
    })
  );
  const darkMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#2A221E',
      roughness: 0.30,
      metalness: 0.05,
    })
  );
  const pinkNoseMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#EA7D96',
      roughness: 0.45,
    })
  );
  const collarMat = tMat(
    new THREE.MeshStandardMaterial({
      color: config.collarColor,
      roughness: 0.55,
    })
  );
  const bellMat = tMat(
    new THREE.MeshStandardMaterial({
      color: '#F3C84B',
      roughness: 0.28,
      metalness: 0.58,
    })
  );

  // Sleek rounded cat/puppy torso
  const torsoGeo = tGeo(
    isCat
      ? new THREE.CapsuleGeometry(0.076, 0.14, 6, 14)
      : new THREE.CapsuleGeometry(0.088, 0.13, 6, 14)
  );
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, isCat ? 0.155 : 0.165, 0);
  torso.castShadow = castShadows;
  torso.receiveShadow = castShadows;
  bodyPivot.add(torso);

  // Subtle cream chest puff (proud of torso front to avoid Z-fighting)
  const chest = new THREE.Mesh(
    tGeo(new THREE.SphereGeometry(isCat ? 0.058 : 0.068, 12, 10)),
    creamFurMat
  );
  chest.scale.set(0.95, 1.0, 0.72);
  chest.position.set(0, isCat ? 0.148 : 0.158, isCat ? 0.082 : 0.086);
  bodyPivot.add(chest);

  // 4 legs with soft paws
  const legGeo = tGeo(new THREE.CapsuleGeometry(isCat ? 0.021 : 0.025, 0.052, 4, 10));
  const pawGeo = tGeo(new THREE.SphereGeometry(isCat ? 0.023 : 0.027, 10, 8));

  const makeLeg = (lx: number, lz: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, isCat ? 0.112 : 0.118, lz);
    const legMesh = new THREE.Mesh(legGeo, coatMat);
    legMesh.position.y = -0.054;
    legMesh.castShadow = castShadows;
    const pawMesh = new THREE.Mesh(pawGeo, creamFurMat);
    pawMesh.scale.set(1.0, 0.72, 1.16);
    pawMesh.position.set(0, -0.096, 0.010);
    pawMesh.castShadow = castShadows;
    pivot.add(legMesh, pawMesh);
    bodyPivot.add(pivot);
    return pivot;
  };

  const legFL = makeLeg(-0.046, 0.078);
  const legFR = makeLeg(0.046, 0.078);
  const legBL = makeLeg(-0.046, -0.074);
  const legBR = makeLeg(0.046, -0.074);

  // Tail pivot (long graceful S-curve cat tail vs stubby cheerful dog tail)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, isCat ? 0.175 : 0.195, -0.115);
  if (isCat) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.055, -0.065),
      new THREE.Vector3(0, 0.145, -0.088),
      new THREE.Vector3(0, 0.215, -0.052),
    ]);
    const catTailGeo = tGeo(new THREE.TubeGeometry(curve, 12, 0.017, 8, false));
    const catTailMesh = new THREE.Mesh(catTailGeo, coatMat);
    catTailMesh.castShadow = castShadows;
    const tipMesh = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.019, 8, 8)), creamFurMat);
    tipMesh.position.set(0, 0.215, -0.052);
    tailPivot.add(catTailMesh, tipMesh);
  } else {
    const tailMesh = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.021, 0.075, 4, 10)), coatMat);
    tailMesh.position.set(0, 0.044, -0.022);
    tailMesh.rotation.x = -0.58;
    tailMesh.castShadow = castShadows;
    tailPivot.add(tailMesh);
  }
  bodyPivot.add(tailPivot);

  // Collar + golden bell
  const collar = new THREE.Mesh(
    tGeo(new THREE.TorusGeometry(isCat ? 0.066 : 0.076, 0.013, 8, 16)),
    collarMat
  );
  collar.rotation.x = Math.PI * 0.42;
  collar.position.set(0, isCat ? 0.198 : 0.212, 0.092);
  const bell = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.015, 10, 8)), bellMat);
  bell.position.set(0, isCat ? 0.160 : 0.172, isCat ? 0.138 : 0.148);
  bodyPivot.add(collar, bell);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, isCat ? 0.238 : 0.258, 0.116);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(
    tGeo(new THREE.SphereGeometry(isCat ? 0.092 : 0.098, 16, 14)),
    coatMat
  );
  head.scale.set(isCat ? 1.12 : 1.04, isCat ? 0.94 : 0.96, 0.98);
  head.position.set(0, 0.032, 0.012);
  head.castShadow = castShadows;
  head.receiveShadow = castShadows;
  headPivot.add(head);

  if (isCat) {
    // Cute cat muzzle puffs + pink triangular nose + whiskers!
    for (const side of [-1, 1]) {
      const puff = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.026, 10, 8)), creamFurMat);
      puff.scale.set(1.15, 0.88, 0.9);
      puff.position.set(side * 0.024, 0.008, 0.094);
      headPivot.add(puff);
    }
    const nose = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.012, 8, 6)), pinkNoseMat);
    nose.scale.set(1.25, 0.85, 0.85);
    nose.position.set(0, 0.022, 0.110);
    headPivot.add(nose);

    const whiskerGeo = tGeo(new THREE.CylinderGeometry(0.0022, 0.0022, 0.062, 4));
    for (const side of [-1, 1]) {
      for (const row of [-1, 1]) {
        const w = new THREE.Mesh(whiskerGeo, darkMat);
        w.position.set(side * 0.068, 0.014 + row * 0.010, 0.088);
        w.rotation.z = Math.PI / 2 + side * row * 0.12;
        w.rotation.y = -side * 0.25;
        headPivot.add(w);
      }
    }
  } else {
    // Dog snout + dark button nose + tongue
    const snout = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.046, 12, 10)), creamFurMat);
    snout.scale.set(1.12, 0.85, 1.05);
    snout.position.set(0, 0.008, 0.092);
    const nose = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.018, 10, 8)), darkMat);
    nose.scale.set(1.25, 0.86, 0.92);
    nose.position.set(0, 0.022, 0.136);
    const tongue = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.013, 8, 6)), pinkNoseMat);
    tongue.scale.set(0.85, 0.5, 1.15);
    tongue.position.set(0, -0.015, 0.122);
    headPivot.add(snout, nose, tongue);
  }

  // Glossy eyes with tiny catchlight
  const eyeGeo = tGeo(new THREE.SphereGeometry(isCat ? 0.017 : 0.0155, 10, 8));
  const shineMat = tMat(new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
  const shineGeo = tGeo(new THREE.SphereGeometry(0.006, 6, 6));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, darkMat);
    eye.position.set(side * 0.044, 0.046, 0.094);
    const shine = new THREE.Mesh(shineGeo, shineMat);
    shine.position.set(side * 0.040, 0.052, 0.108);
    headPivot.add(eye, shine);
  }

  // Pointed triangular Cat Ears vs Floppy Dog Ears
  const catEarGeo = tGeo(new THREE.ConeGeometry(0.036, 0.072, 4));
  const catInnerGeo = tGeo(new THREE.ConeGeometry(0.021, 0.046, 4));
  const dogEarGeo = tGeo(new THREE.CapsuleGeometry(0.028, 0.062, 4, 10));

  const makeEar = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    if (isCat) {
      pivot.position.set(side * 0.058, 0.096, 0.012);
      const outer = new THREE.Mesh(catEarGeo, coatMat);
      outer.rotation.y = Math.PI / 4;
      outer.rotation.z = -side * 0.24;
      outer.position.set(side * 0.008, 0.016, 0);
      outer.castShadow = castShadows;
      const inner = new THREE.Mesh(catInnerGeo, innerEarMat);
      inner.rotation.y = Math.PI / 4;
      inner.rotation.z = -side * 0.24;
      inner.position.set(side * 0.008, 0.014, 0.011);
      pivot.add(outer, inner);
    } else {
      pivot.position.set(side * 0.088, 0.064, 0.005);
      const earMesh = new THREE.Mesh(dogEarGeo, earMat);
      earMesh.scale.set(0.75, 1.0, 1.12);
      earMesh.position.set(side * 0.014, -0.042, 0);
      earMesh.rotation.z = side * -0.24;
      earMesh.castShadow = castShadows;
      pivot.add(earMesh);
    }
    headPivot.add(pivot);
    return pivot;
  };
  const leftEarPivot = makeEar(-1);
  const rightEarPivot = makeEar(1);

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return {
    group: root,
    bodyPivot,
    headPivot,
    tailPivot,
    leftEarPivot,
    rightEarPivot,
    legFL,
    legFR,
    legBL,
    legBR,
    isCat,
    dispose,
  };
}

export function animatePuppyRig(
  rig: PuppyRig3D,
  elapsed: number,
  state: PuppyAnimState
) {
  const wagSpeed = rig.isCat
    ? state === 'play'
      ? 10
      : state === 'sleep'
      ? 1.5
      : 4.5
    : state === 'play'
    ? 16
    : state === 'sit'
    ? 11
    : state === 'sleep'
    ? 2.2
    : 8.5;
  const wagAmp = rig.isCat
    ? state === 'play'
      ? 0.45
      : state === 'sleep'
      ? 0.06
      : 0.28
    : state === 'play'
    ? 0.65
    : state === 'sleep'
    ? 0.08
    : 0.42;
  rig.tailPivot.rotation.z = Math.sin(elapsed * wagSpeed) * wagAmp;

  if (state === 'walk') {
    const t = elapsed * (rig.isCat ? 9.5 : 10.5);
    const s = Math.sin(t);
    rig.bodyPivot.position.y = Math.abs(Math.cos(t)) * 0.020;
    rig.bodyPivot.rotation.set(0, 0, Math.sin(t) * 0.035);
    rig.headPivot.rotation.set(-0.04, Math.sin(elapsed * 2) * 0.08, 0);
    rig.legFL.rotation.x = s * 0.56;
    rig.legBR.rotation.x = s * 0.56;
    rig.legFR.rotation.x = -s * 0.56;
    rig.legBL.rotation.x = -s * 0.56;
    rig.leftEarPivot.rotation.z = rig.isCat ? Math.sin(elapsed * 3) * 0.04 : Math.abs(s) * 0.14;
    rig.rightEarPivot.rotation.z = rig.isCat ? -Math.sin(elapsed * 3) * 0.04 : -Math.abs(s) * 0.14;
  } else if (state === 'play') {
    const hop = Math.abs(Math.sin(elapsed * 7.5));
    rig.bodyPivot.position.y = hop * 0.09;
    rig.bodyPivot.rotation.set(-0.16 + hop * 0.12, 0, Math.sin(elapsed * 4) * 0.07);
    rig.headPivot.rotation.set(-0.10, Math.sin(elapsed * 5) * 0.20, 0.12);
    rig.legFL.rotation.x = -0.35 * hop;
    rig.legFR.rotation.x = -0.35 * hop;
    rig.legBL.rotation.x = 0.26 * hop;
    rig.legBR.rotation.x = 0.26 * hop;
    rig.leftEarPivot.rotation.z = rig.isCat ? 0.06 : 0.28 * hop;
    rig.rightEarPivot.rotation.z = rig.isCat ? -0.06 : -0.28 * hop;
  } else if (state === 'sit') {
    rig.bodyPivot.position.y = -0.024;
    rig.bodyPivot.rotation.set(-0.28, 0, 0);
    rig.headPivot.rotation.set(0.24, Math.sin(elapsed * 1.4) * 0.14, Math.sin(elapsed * 1.1) * 0.08);
    rig.legFL.rotation.x = 0.28;
    rig.legFR.rotation.x = 0.28;
    rig.legBL.rotation.x = -0.82;
    rig.legBR.rotation.x = -0.82;
    rig.leftEarPivot.rotation.z = rig.isCat ? Math.sin(elapsed * 2.5) * 0.04 : 0.06;
    rig.rightEarPivot.rotation.z = rig.isCat ? -Math.sin(elapsed * 2.5) * 0.04 : -0.06;
  } else if (state === 'sleep') {
    const breath = Math.sin(elapsed * 2.0);
    rig.bodyPivot.position.y = -0.062 + breath * 0.005;
    rig.bodyPivot.rotation.set(0.04, 0, 0.08);
    rig.headPivot.rotation.set(0.32, 0.22, 0.14);
    rig.legFL.rotation.x = -1.1;
    rig.legFR.rotation.x = -1.1;
    rig.legBL.rotation.x = 1.05;
    rig.legBR.rotation.x = 1.05;
    rig.leftEarPivot.rotation.z = 0.03;
    rig.rightEarPivot.rotation.z = -0.03;
  } else {
    const breath = Math.sin(elapsed * 2.6);
    rig.bodyPivot.position.y = breath * 0.005;
    rig.bodyPivot.rotation.set(0, 0, 0);
    rig.headPivot.rotation.set(
      Math.sin(elapsed * 1.6) * 0.05,
      Math.sin(elapsed * 1.1) * 0.14,
      Math.sin(elapsed * 1.3) * 0.06
    );
    rig.legFL.rotation.x = 0;
    rig.legFR.rotation.x = 0;
    rig.legBL.rotation.x = 0;
    rig.legBR.rotation.x = 0;
    rig.leftEarPivot.rotation.z = rig.isCat ? Math.sin(elapsed * 1.8) * 0.03 : 0.04 + Math.sin(elapsed * 2.1) * 0.04;
    rig.rightEarPivot.rotation.z = rig.isCat ? -Math.sin(elapsed * 1.8) * 0.03 : -0.04 - Math.sin(elapsed * 2.1) * 0.04;
  }
}
