import * as THREE from 'three';
import { MountSpec } from '../types/mounts';
import { MySimRig3D } from './mysimsBuilder';

export interface MountRig3D {
  kind: 'scooter' | 'carpet' | 'stag';
  group: THREE.Group;
  bodyGroup: THREE.Group;
  frontWheel?: THREE.Group;
  rearWheel?: THREE.Group;
  steeringGroup?: THREE.Group;
  exhaustOrigin?: THREE.Vector3;
  updateAnimation?: (elapsed: number, speedRatio: number, steerTilt: number) => void;
  dispose: () => void;
}

/**
 * Shared procedural ribbed leather texture for the Vespa saddle & grips.
 */
function createLeatherTexture(
  baseColor: string,
  stitchColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 151) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,215,0.06)' : 'rgba(25,10,4,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }

  for (let y = 16; y < 256; y += 32) {
    const grad = ctx.createLinearGradient(0, y - 14, 0, y + 14);
    grad.addColorStop(0, 'rgba(0,0,0,0.20)');
    grad.addColorStop(0.24, 'rgba(255,230,205,0.12)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0)');
    grad.addColorStop(0.90, 'rgba(0,0,0,0.18)');
    grad.addColorStop(1, 'rgba(0,0,0,0.24)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y - 14, 256, 28);

    ctx.strokeStyle = stitchColor;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(6, y);
    ctx.lineTo(250, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Retro cream analog speedometer face texture.
 */
function createSpeedometerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 92, 18, 128, 86, 122);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.75, '#F6ECD8');
  g.addColorStop(1, '#DCCBB0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 160);

  ctx.save();
  ctx.translate(128, 108);
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    const isMajor = i % 2 === 0;
    const rIn = isMajor ? 56 : 64;
    const rOut = 74;
    ctx.strokeStyle = i >= 8 ? '#D64550' : '#3C322A';
    ctx.lineWidth = isMajor ? 4 : 2.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
    ctx.stroke();
  }
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = '#3C322A';
  ctx.textAlign = 'center';
  ctx.fillText('km/h', 0, -28);
  ctx.fillStyle = '#6B7280';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('VESPA', 0, 24);

  ctx.rotate(-0.42);
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-54, 0);
  ctx.stroke();
  ctx.fillStyle = '#374151';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Vintage rear license plate texture.
 */
function createPlateTexture(plateText: string, accentColor: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 112);

  ctx.fillStyle = accentColor;
  ctx.fillRect(14, 14, 228, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★  VESPA A  ★', 128, 27);

  ctx.fillStyle = '#1E293B';
  ctx.font = '900 46px sans-serif';
  ctx.fillText(plateText, 128, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Rich royal Persian Carpet 512x512 procedural woven silk texture!
 * Crimson field, deep sapphire/lapis ornate border, antique gold arabesques & central 16-point Shamsa medallion.
 */
function createPersianCarpetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 512;
  const H = 680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Base royal crimson velvet
  ctx.fillStyle = '#7A1124';
  ctx.fillRect(0, 0, W, H);

  // Outer antique-gold guard border
  ctx.strokeStyle = '#E6B84C';
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  // Deep lapis sapphire wide ornate main border
  ctx.fillStyle = '#142F5E';
  ctx.fillRect(22, 22, W - 44, H - 44);

  // Gold & ivory diamond-lotus frieze repeating all around the sapphire border
  const drawBorderFlower = (cx: number, cy: number, r: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#E6B84C';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.65, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFF5DC';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8C152B';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  for (let x = 52; x <= W - 52; x += 34) {
    drawBorderFlower(x, 42, 11);
    drawBorderFlower(x, H - 42, 11);
  }
  for (let y = 76; y <= H - 76; y += 34) {
    drawBorderFlower(42, y, 11);
    drawBorderFlower(W - 42, y, 11);
  }

  // Thin ivory & gold inner guard frame
  ctx.strokeStyle = '#FFF3D1';
  ctx.lineWidth = 4;
  ctx.strokeRect(64, 64, W - 128, H - 128);
  ctx.strokeStyle = '#E6B84C';
  ctx.lineWidth = 5;
  ctx.strokeRect(72, 72, W - 144, H - 144);

  // Rich crimson-ruby center field with radial silk glow
  const fGrad = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, 310);
  fGrad.addColorStop(0, '#A51D37');
  fGrad.addColorStop(0.65, '#821327');
  fGrad.addColorStop(1, '#5F0D1D');
  ctx.fillStyle = fGrad;
  ctx.fillRect(76, 76, W - 152, H - 152);

  // Ornate turquoise/sapphire corner spandrels
  const drawSpandrel = (sx: number, sy: number, flipX: number, flipY: number) => {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(flipX, flipY);
    ctx.fillStyle = '#1B436E';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(106, 0);
    ctx.quadraticCurveTo(56, 48, 0, 106);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#E6B84C';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#E6B84C';
    ctx.beginPath();
    ctx.arc(28, 28, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF6DF';
    ctx.beginPath();
    ctx.arc(28, 28, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawSpandrel(76, 76, 1, 1);
  drawSpandrel(W - 76, 76, -1, 1);
  drawSpandrel(76, H - 76, 1, -1);
  drawSpandrel(W - 76, H - 76, -1, -1);

  // Delicate gold botanical diamond lattice across field
  ctx.strokeStyle = 'rgba(230,184,76,0.30)';
  ctx.lineWidth = 1.6;
  for (let i = -H; i < W + H; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 76);
    ctx.lineTo(i + H * 0.65, H - 76);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 76);
    ctx.lineTo(i - H * 0.65, H - 76);
    ctx.stroke();
  }

  // Grand Central 16-Point Royal Shamsa Medallion!
  const cx = W / 2;
  const cy = H / 2;
  ctx.save();
  ctx.translate(cx, cy);

  // Outer gold star aura
  ctx.fillStyle = '#E6B84C';
  ctx.beginPath();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const r = i % 2 === 0 ? 132 : 108;
    const px = Math.cos(a) * r * 0.90;
    const py = Math.sin(a) * r * 1.18;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Inner lapis sapphire medallion
  ctx.fillStyle = '#142F5E';
  ctx.beginPath();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const r = i % 2 === 0 ? 114 : 92;
    const px = Math.cos(a) * r * 0.88;
    const py = Math.sin(a) * r * 1.14;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Ivory scalloped lotus center
  ctx.fillStyle = '#FFF5DD';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 74 : 54;
    const px = Math.cos(a) * r * 0.92;
    const py = Math.sin(a) * r * 1.08;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Ruby & gold center rosette jewel
  ctx.fillStyle = '#9E1B32';
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E6B84C';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#F7CF68';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 18 : 9;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Top & bottom jewel pendants pointing toward fringe hems
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#E6B84C';
    ctx.beginPath();
    ctx.moveTo(0, dir * 150);
    ctx.lineTo(22, dir * 178);
    ctx.lineTo(0, dir * 212);
    ctx.lineTo(-22, dir * 178);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1B436E';
    ctx.beginPath();
    ctx.arc(0, dir * 180, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle tactile woven textile grain
  ctx.fillStyle = 'rgba(255,245,220,0.03)';
  for (let y = 0; y < H; y += 3) {
    ctx.fillRect(0, y, W, 1);
  }
  ctx.fillStyle = 'rgba(20,8,4,0.045)';
  for (let x = 0; x < W; x += 4) {
    ctx.fillRect(x, 0, 1, H);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Helper to extrude a 2D side-profile drawn in (u = +Z forward, v = +Y up)
 * into scooter space (+Z forward, +Y up, X width).
 */
function makeSideExtrude(
  shape: THREE.Shape,
  width: number,
  bevelThickness = 0.022,
  bevelSize = 0.016,
  bevelSegments = 5,
  curveSegments = 22
): THREE.ExtrudeGeometry {
  const innerDepth = Math.max(0.01, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Upgraded 10/10 authentic Italian Vespa Primavera scooter!
 * Fixes saddle nose clipping, integrates curved side cowls cleanly, adds center floorboard tunnel,
 * chrome fender crest tube, connected curved flyscreen with mounting arms, and refined exhaust shield.
 */
export function buildVespaScooter3D(
  spec: MountSpec,
  maxAnisotropy = 4,
  enableShadows = true
): MountRig3D {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: spec.bodyColor,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 0.90,
    })
  );
  const accentPaintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: spec.accentColor,
      roughness: 0.22,
      metalness: 0.14,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    })
  );
  const creamInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: spec.creamColor,
      roughness: 0.42,
      metalness: 0.02,
      envMapIntensity: 0.45,
    })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F1F5F9',
      metalness: 0.95,
      roughness: 0.11,
      envMapIntensity: 1.3,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#262E38',
      metalness: 0.72,
      roughness: 0.36,
    })
  );
  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1A2027',
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const whitewallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F9F4E8',
      roughness: 0.54,
      metalness: 0.0,
    })
  );
  const leatherTex = trackTex(createLeatherTexture(spec.seatColor, spec.seatStitchColor, maxAnisotropy));
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: leatherTex,
      roughness: 0.62,
      metalness: 0.03,
      envMapIntensity: 0.28,
    })
  );
  const pipingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FAF3E4', roughness: 0.54 })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: '#FFE8A3',
      emissiveIntensity: 1.15,
      roughness: 0.06,
    })
  );
  const drlRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: '#FFF5CC',
      emissiveIntensity: 0.95,
      roughness: 0.1,
    })
  );
  const tailLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FDA4AF',
      emissive: '#E11D48',
      emissiveIntensity: 0.92,
      roughness: 0.12,
    })
  );
  const blinkerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FDE68A',
      emissive: '#F59E0B',
      emissiveIntensity: 0.55,
      roughness: 0.18,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#E0F2FE',
      transparent: true,
      opacity: 0.30,
      roughness: 0.06,
      metalness: 0.06,
      clearcoat: 1.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const redCoilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.30, metalness: 0.45 })
  );
  const oakRackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#A16238', roughness: 0.56 })
  );
  const speedoMat = trackMat(
    new THREE.MeshBasicMaterial({ map: trackTex(createSpeedometerTexture(maxAnisotropy)) })
  );
  const plateMat = trackMat(
    new THREE.MeshBasicMaterial({ map: trackTex(createPlateTexture(spec.plateText, spec.accentColor, maxAnisotropy)) })
  );

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const wheelRadius = 0.158;
  const rearWheelZ = -0.36;
  const frontWheelZ = 0.36;

  // --- Classic Whitewall 5-Spoke Alloy Wheel ---
  const createWheel = (isFront: boolean): THREE.Group => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.114, 0.044, 16, 32)),
      rubberMat
    );
    tire.rotation.y = Math.PI * 0.5;
    tire.castShadow = enableShadows;
    tire.receiveShadow = enableShadows;
    wg.add(tire);

    for (const sx of [-1, 1]) {
      const ww = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.104, 0.016, 10, 28)),
        whitewallMat
      );
      ww.rotation.y = Math.PI * 0.5;
      ww.position.x = sx * 0.036;
      wg.add(ww);

      const rimLip = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.084, 0.0085, 10, 24)),
        chromeMat
      );
      rimLip.rotation.y = Math.PI * 0.5;
      rimLip.position.x = sx * 0.034;
      wg.add(rimLip);
    }

    const rimDrum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.082, 0.082, 0.064, 24)),
      chromeMat
    );
    rimDrum.rotation.z = Math.PI * 0.5;
    wg.add(rimDrum);

    const recess = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.068, 20)),
      darkMetalMat
    );
    recess.rotation.z = Math.PI * 0.5;
    wg.add(recess);

    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.078, 0.014, 0.068)),
        chromeMat
      );
      spoke.position.set(0, Math.sin(ang) * 0.044, Math.cos(ang) * 0.044);
      spoke.rotation.x = -ang;
      wg.add(spoke);
    }

    const hub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.088, 16)),
      chromeMat
    );
    hub.rotation.z = Math.PI * 0.5;
    wg.add(hub);

    if (isFront) {
      const rotor = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.008, 20)),
        chromeMat
      );
      rotor.rotation.z = Math.PI * 0.5;
      rotor.position.x = 0.048;
      wg.add(rotor);
    }
    return wg;
  };

  const rearWheel = createWheel(false);
  rearWheel.position.set(0, wheelRadius, rearWheelZ);
  bodyGroup.add(rearWheel);

  // --- Sculpted Vespa Monocoque Chassis (seamless waist curving into rear cowl!) ---
  const chassisShape = new THREE.Shape();
  chassisShape.moveTo(-0.20, 0.145);
  chassisShape.lineTo(0.21, 0.132);
  chassisShape.quadraticCurveTo(0.28, 0.145, 0.30, 0.25);
  chassisShape.bezierCurveTo(0.35, 0.38, 0.35, 0.51, 0.285, 0.60);
  chassisShape.quadraticCurveTo(0.235, 0.63, 0.185, 0.59);
  chassisShape.bezierCurveTo(0.235, 0.46, 0.23, 0.30, 0.18, 0.195);
  chassisShape.lineTo(-0.075, 0.19);
  // Crisp upward curved seat pedestal starting cleanly BEHIND rider's knees
  chassisShape.bezierCurveTo(-0.105, 0.24, -0.10, 0.33, -0.13, 0.365);
  chassisShape.lineTo(-0.40, 0.358);
  // Authentic rounded Vespa Primavera wasp tail dropping smoothly behind rear tire!
  chassisShape.bezierCurveTo(-0.50, 0.348, -0.545, 0.285, -0.525, 0.210);
  chassisShape.quadraticCurveTo(-0.495, 0.175, -0.44, 0.188);
  chassisShape.quadraticCurveTo(-0.37, 0.305, -0.24, 0.248);
  chassisShape.quadraticCurveTo(-0.205, 0.19, -0.20, 0.145);

  const chassis = new THREE.Mesh(
    trackGeo(makeSideExtrude(chassisShape, 0.248, 0.024, 0.018, 5, 24)),
    paintMat
  );
  chassis.castShadow = enableShadows;
  chassis.receiveShadow = enableShadows;
  bodyGroup.add(chassis);

  // Classic curved wide leg-shield apron flare
  const apronShape = new THREE.Shape();
  apronShape.moveTo(0.21, 0.155);
  apronShape.bezierCurveTo(0.32, 0.29, 0.345, 0.46, 0.275, 0.595);
  apronShape.lineTo(0.215, 0.585);
  apronShape.bezierCurveTo(0.27, 0.45, 0.25, 0.29, 0.165, 0.182);
  apronShape.closePath();

  const apronFlare = new THREE.Mesh(
    trackGeo(makeSideExtrude(apronShape, 0.365, 0.024, 0.018, 5, 22)),
    paintMat
  );
  apronFlare.castShadow = enableShadows;
  bodyGroup.add(apronFlare);

  const innerApron = new THREE.Mesh(
    trackGeo(makeSideExtrude(apronShape, 0.344, 0.015, 0.010, 4, 20)),
    creamInnerMat
  );
  innerApron.position.z = -0.022;
  bodyGroup.add(innerApron);

  // Chrome leg-shield edge beading wrapping cleanly around outer rim
  const rimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.180, 0.165, 0.205),
    new THREE.Vector3(0.186, 0.295, 0.292),
    new THREE.Vector3(0.182, 0.445, 0.330),
    new THREE.Vector3(0.142, 0.57, 0.295),
    new THREE.Vector3(0.0, 0.614, 0.258),
    new THREE.Vector3(-0.142, 0.57, 0.295),
    new THREE.Vector3(-0.182, 0.445, 0.330),
    new THREE.Vector3(-0.186, 0.295, 0.292),
    new THREE.Vector3(-0.180, 0.165, 0.205),
  ]);
  bodyGroup.add(
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(rimCurve, 36, 0.0085, 8, false)), chromeMat)
  );

  // Authentic sculpted Vespa center front "Tie" (cravatta) horn-cast + dark louver slots + badge
  const tie = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.062, 0.28, 0.036)),
    paintMat
  );
  tie.position.set(0, 0.435, 0.338);
  tie.rotation.x = -0.22;
  bodyGroup.add(tie);
  const tieAccent = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.044, 0.25, 0.012)),
    creamInnerMat
  );
  tieAccent.position.set(0, 0.432, 0.354);
  tieAccent.rotation.x = -0.22;
  bodyGroup.add(tieAccent);
  for (let i = 0; i < 3; i++) {
    const slot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.034, 0.008, 0.012)),
      darkMetalMat
    );
    slot.position.set(0, 0.365 + i * 0.025, 0.362 + i * 0.005);
    slot.rotation.x = -0.22;
    bodyGroup.add(slot);
  }
  const badge = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 18)),
    chromeMat
  );
  badge.rotation.x = Math.PI * 0.5 - 0.22;
  badge.position.set(0, 0.532, 0.334);
  bodyGroup.add(badge);
  const badgeInner = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.015, 18)),
    accentPaintMat
  );
  badgeInner.rotation.x = Math.PI * 0.5 - 0.22;
  badgeInner.position.set(0, 0.532, 0.335);
  bodyGroup.add(badgeInner);

  // Cream inner utility glovebox with sleek chrome latch
  const glovebox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.044)),
    creamInnerMat
  );
  glovebox.position.set(0, 0.435, 0.218);
  glovebox.rotation.x = -0.18;
  bodyGroup.add(glovebox);
  const gloveLatch = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.034, 0.014, 0.012)),
    chromeMat
  );
  gloveLatch.position.set(0, 0.482, 0.196);
  bodyGroup.add(gloveLatch);

  // Front shield integrated amber turn-signals
  for (const sx of [-1, 1]) {
    const sigFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.050, 0.024, 0.020)),
      chromeMat
    );
    sigFrame.position.set(sx * 0.118, 0.452, 0.340);
    sigFrame.rotation.x = -0.22;
    sigFrame.rotation.y = sx * 0.26;
    const sigLens = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.038, 0.015, 0.015)),
      blinkerMat
    );
    sigLens.position.set(sx * 0.118, 0.452, 0.348);
    sigLens.rotation.x = -0.22;
    sigLens.rotation.y = sx * 0.26;
    bodyGroup.add(sigFrame, sigLens);
  }

  // --- Wide Floorboard + Authentic Center Backbone Tunnel Ridge! ---
  const board = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.328, 0.042, 0.285)),
    paintMat
  );
  board.position.set(0, 0.160, 0.065);
  board.castShadow = enableShadows;
  board.receiveShadow = enableShadows;
  bodyGroup.add(board);

  // Authentic raised center backbone tunnel (classic Vespa signature!)
  const tunnel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.056, 0.27, 16)),
    creamInnerMat
  );
  tunnel.rotation.x = Math.PI * 0.5;
  tunnel.scale.set(1.0, 1.0, 0.65);
  tunnel.position.set(0, 0.192, 0.062);
  bodyGroup.add(tunnel);

  const rubberMatDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.288, 0.010, 0.245)),
    rubberMat
  );
  rubberMatDeck.position.set(0, 0.184, 0.062);
  bodyGroup.add(rubberMatDeck);

  // 4 chrome tread rails flanking the center tunnel
  for (const ix of [-0.115, -0.070, 0.070, 0.115]) {
    const strip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.012, 0.008, 0.225)),
      chromeMat
    );
    strip.position.set(ix, 0.191, 0.062);
    bodyGroup.add(strip);
  }
  for (const sx of [-1, 1]) {
    const edgeRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.028, 0.27)),
      chromeMat
    );
    edgeRail.position.set(sx * 0.164, 0.164, 0.065);
    bodyGroup.add(edgeRail);
  }

  // --- Sleek Integrated Vespa Side Cowls ("Cheeks") with Smooth Chrome Guard Trim (ZERO z-fighting!) ---
  for (const sx of [-1, 1]) {
    const cheekGeo = trackGeo(new THREE.SphereGeometry(0.132, 26, 20));
    cheekGeo.scale(0.52, 0.86, 1.62);
    const cheek = new THREE.Mesh(cheekGeo, paintMat);
    cheek.position.set(sx * 0.116, 0.292, -0.31);
    cheek.rotation.y = sx * -0.04;
    cheek.rotation.x = 0.06;
    cheek.castShadow = enableShadows;
    cheek.receiveShadow = enableShadows;
    bodyGroup.add(cheek);

    // Sleek raised chrome side contour molding wrapping smoothly outside cheek (ZERO clipping!)
    const cowlTrimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.148, 0.265, -0.15),
      new THREE.Vector3(sx * 0.184, 0.305, -0.26),
      new THREE.Vector3(sx * 0.182, 0.318, -0.38),
      new THREE.Vector3(sx * 0.142, 0.290, -0.49),
    ]);
    const cowlTrim = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(cowlTrimCurve, 20, 0.008, 8, false)),
      chromeMat
    );
    bodyGroup.add(cowlTrim);

    // Crisp recessed dark louver gills cleanly proud of lower rear cheek
    for (let li = 0; li < 3; li++) {
      const vent = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.006, 0.006, 0.062)),
        chromeMat
      );
      vent.position.set(sx * 0.184, 0.278 - li * 0.015, -0.285);
      vent.rotation.x = 0.07;
      bodyGroup.add(vent);
    }

    // Rear side amber turn-signal lens
    const rearSig = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.020, 0.020, 0.042)),
      blinkerMat
    );
    rearSig.position.set(sx * 0.122, 0.315, -0.478);
    rearSig.rotation.y = sx * 0.42;
    bodyGroup.add(rearSig);
  }

  // --- REFINED SADDLE SEAT (Shortened & tucked cleanly BEHIND rider's waist — ZERO poking out front!) ---
  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.40, 0.358);
  seatShape.lineTo(-0.085, 0.362);
  // Smooth tucked rounded nose sloping softly down so it stays under the pelvis!
  seatShape.quadraticCurveTo(-0.055, 0.376, -0.072, 0.405);
  seatShape.quadraticCurveTo(-0.115, 0.415, -0.19, 0.410);
  // Gentle classic two-up pillion rise
  seatShape.bezierCurveTo(-0.245, 0.412, -0.265, 0.432, -0.32, 0.432);
  seatShape.quadraticCurveTo(-0.398, 0.432, -0.422, 0.394);
  seatShape.quadraticCurveTo(-0.425, 0.368, -0.40, 0.358);

  const seat = new THREE.Mesh(
    trackGeo(makeSideExtrude(seatShape, 0.228, 0.022, 0.018, 5, 22)),
    leatherMat
  );
  seat.castShadow = enableShadows;
  seat.receiveShadow = enableShadows;
  bodyGroup.add(seat);

  // Cream leather piping trim along the saddle seam
  const pipingCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.406, -0.072),
    new THREE.Vector3(-0.106, 0.412, -0.115),
    new THREE.Vector3(-0.112, 0.416, -0.245),
    new THREE.Vector3(-0.106, 0.432, -0.365),
    new THREE.Vector3(0.0, 0.430, -0.418),
    new THREE.Vector3(0.106, 0.432, -0.365),
    new THREE.Vector3(0.112, 0.416, -0.245),
    new THREE.Vector3(0.106, 0.412, -0.115),
    new THREE.Vector3(0.0, 0.406, -0.072),
  ]);
  bodyGroup.add(
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(pipingCurve, 34, 0.006, 8, false)), pipingMat)
  );

  // Chrome Rear Grab Rail & Wooden Slatted Folding Luggage Rack
  const grabCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.122, 0.362, -0.32),
    new THREE.Vector3(-0.136, 0.418, -0.41),
    new THREE.Vector3(-0.112, 0.448, -0.472),
    new THREE.Vector3(0.0, 0.456, -0.494),
    new THREE.Vector3(0.112, 0.448, -0.472),
    new THREE.Vector3(0.136, 0.418, -0.41),
    new THREE.Vector3(0.122, 0.362, -0.32),
  ]);
  const grabRail = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(grabCurve, 30, 0.011, 10, false)),
    chromeMat
  );
  grabRail.castShadow = enableShadows;
  bodyGroup.add(grabRail);

  const rackFrameCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.102, 0.416, -0.445),
    new THREE.Vector3(-0.102, 0.414, -0.568),
    new THREE.Vector3(0.102, 0.414, -0.568),
    new THREE.Vector3(0.102, 0.416, -0.445),
  ]);
  bodyGroup.add(
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(rackFrameCurve, 18, 0.007, 8, false)), chromeMat)
  );
  for (const rz of [-0.478, -0.514, -0.550]) {
    const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.188, 0.009, 0.020)), oakRackMat);
    slat.position.set(0, 0.420, rz);
    bodyGroup.add(slat);
  }

  // Taillight, License Plate & Refined Chrome Exhaust with Heat Shield
  const tailHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.106, 0.052, 0.042)),
    chromeMat
  );
  tailHousing.position.set(0, 0.312, -0.520);
  tailHousing.rotation.x = 0.24;
  bodyGroup.add(tailHousing);

  const tailLens = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.086, 0.036, 0.026)),
    tailLightMat
  );
  tailLens.position.set(0, 0.312, -0.538);
  tailLens.rotation.x = 0.24;
  bodyGroup.add(tailLens);

  const plateBracket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.124, 0.064, 0.012)),
    darkMetalMat
  );
  plateBracket.position.set(0, 0.236, -0.532);
  plateBracket.rotation.x = 0.28;
  bodyGroup.add(plateBracket);
  const plateFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.114, 0.055)), plateMat);
  plateFace.position.set(0, 0.236, -0.539);
  plateFace.rotation.y = Math.PI;
  plateFace.rotation.x = -0.28;
  bodyGroup.add(plateFace);

  const muffler = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.030, 0.26, 16)),
    darkMetalMat
  );
  muffler.rotation.x = Math.PI * 0.5 - 0.14;
  muffler.position.set(0.152, 0.160, -0.34);
  bodyGroup.add(muffler);
  // Gleaming chrome outer heat-shield sleeve along exhaust
  const heatShield = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.034, 0.20, 14, 1, true, -Math.PI * 0.6, Math.PI * 1.2)),
    chromeMat
  );
  heatShield.rotation.x = Math.PI * 0.5 - 0.14;
  heatShield.rotation.y = Math.PI * 0.5;
  heatShield.position.set(0.158, 0.164, -0.345);
  bodyGroup.add(heatShield);
  const exhaustTip = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.015, 0.019, 0.038, 12)),
    chromeMat
  );
  exhaustTip.rotation.x = Math.PI * 0.5 - 0.14;
  exhaustTip.position.set(0.152, 0.178, -0.472);
  bodyGroup.add(exhaustTip);

  // Folded chrome center stand
  const standBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.23, 8)),
    chromeMat
  );
  standBar.rotation.z = Math.PI * 0.5;
  standBar.position.set(0, 0.102, -0.055);
  bodyGroup.add(standBar);

  // --- STEERING ASSEMBLY (Front Wheel, Fender with Smooth Chrome Crest, Fork, Headset, Connected Flyscreen!) ---
  const steeringGroup = new THREE.Group();
  bodyGroup.add(steeringGroup);

  const frontWheel = createWheel(true);
  frontWheel.position.set(0, wheelRadius, frontWheelZ);
  steeringGroup.add(frontWheel);

  // Curved painted front mudguard hugging front tire tightly
  const fenderGeo = trackGeo(
    new THREE.SphereGeometry(0.194, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44)
  );
  fenderGeo.scale(0.60, 0.96, 1.08);
  const fender = new THREE.Mesh(fenderGeo, paintMat);
  fender.position.set(0, wheelRadius + 0.004, frontWheelZ);
  fender.rotation.x = 0.08;
  fender.castShadow = enableShadows;
  steeringGroup.add(fender);

  // Smooth curved chrome crest tube seated FLUSH onto the front fender arc!
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, wheelRadius + 0.168, frontWheelZ + 0.115),
    new THREE.Vector3(0, wheelRadius + 0.195, frontWheelZ + 0.045),
    new THREE.Vector3(0, wheelRadius + 0.190, frontWheelZ - 0.032),
  ]);
  steeringGroup.add(
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(crestCurve, 14, 0.0085, 8, false)), chromeMat)
  );

  // Single-sided trailing-link front suspension + red shock spring
  const forkLeg = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.017, 0.021, 0.27, 12)),
    chromeMat
  );
  forkLeg.position.set(-0.068, 0.275, frontWheelZ - 0.06);
  forkLeg.rotation.x = -0.34;
  steeringGroup.add(forkLeg);
  const shockSpring = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.021, 0.021, 0.115, 12)),
    redCoilMat
  );
  shockSpring.position.set(-0.072, 0.235, frontWheelZ - 0.032);
  shockSpring.rotation.x = -0.22;
  steeringGroup.add(shockSpring);
  const forkLink = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.024, 0.026, 0.105)),
    chromeMat
  );
  forkLink.position.set(-0.068, wheelRadius, frontWheelZ - 0.038);
  steeringGroup.add(forkLink);

  // Steering neck column + chrome collar ring
  const neckCol = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.046, 0.056, 0.165, 16)),
    paintMat
  );
  neckCol.position.set(0, 0.625, 0.215);
  neckCol.rotation.x = -0.24;
  neckCol.castShadow = enableShadows;
  steeringGroup.add(neckCol);

  const neckRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.056, 0.008, 8, 22)),
    chromeMat
  );
  neckRing.rotation.x = Math.PI * 0.5 - 0.24;
  neckRing.position.set(0, 0.588, 0.226);
  steeringGroup.add(neckRing);

  // Sculpted teardrop Primavera handlebar shroud cowling
  const headsetGeo = trackGeo(new THREE.SphereGeometry(0.088, 24, 18));
  headsetGeo.scale(1.52, 0.80, 1.06);
  const headset = new THREE.Mesh(headsetGeo, paintMat);
  headset.position.set(0, 0.688, 0.205);
  headset.rotation.x = -0.14;
  headset.castShadow = enableShadows;
  steeringGroup.add(headset);

  // Round chrome headlight bezel + glowing daytime halo + warm glass lens
  const hlBezel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.063, 0.0115, 12, 28)),
    chromeMat
  );
  hlBezel.position.set(0, 0.692, 0.285);
  hlBezel.rotation.x = -0.10;
  steeringGroup.add(hlBezel);

  const hlHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.051, 0.0045, 8, 24)),
    drlRingMat
  );
  hlHalo.position.set(0, 0.692, 0.286);
  hlHalo.rotation.x = -0.10;
  steeringGroup.add(hlHalo);

  const hlDish = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.042, 0.042, 22)),
    chromeMat
  );
  hlDish.rotation.x = Math.PI * 0.5 - 0.10;
  hlDish.position.set(0, 0.692, 0.268);
  steeringGroup.add(hlDish);

  const hlLens = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.055, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    headlightMat
  );
  hlLens.rotation.x = Math.PI * 0.5 - 0.10;
  hlLens.scale.set(1, 0.45, 1);
  hlLens.position.set(0, 0.692, 0.282);
  steeringGroup.add(hlLens);

  // Retro oval speedometer recessed toward rider
  const speedoRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.048, 0.050, 0.018, 22)),
    chromeMat
  );
  speedoRing.scale.set(1.22, 1, 0.80);
  speedoRing.position.set(0, 0.728, 0.172);
  speedoRing.rotation.x = -0.68;
  steeringGroup.add(speedoRing);
  const speedoFace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.043, 22)), speedoMat);
  speedoFace.scale.set(1.22, 0.80, 1);
  speedoFace.position.set(0, 0.735, 0.165);
  speedoFace.rotation.y = Math.PI;
  speedoFace.rotation.x = 0.89;
  steeringGroup.add(speedoFace);

  // Curved connected café flyscreen with chrome rim & twin brackets firmly attached to headset!
  const visorGeo = trackGeo(
    new THREE.CylinderGeometry(0.132, 0.148, 0.125, 22, 1, true, -0.82, 1.64)
  );
  const visor = new THREE.Mesh(visorGeo, glassMat);
  visor.position.set(0, 0.785, 0.155);
  visor.rotation.x = -0.34;
  steeringGroup.add(visor);
  for (const sx of [-1, 1]) {
    const bracketCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.088, 0.706, 0.212),
      new THREE.Vector3(sx * 0.095, 0.742, 0.250),
      new THREE.Vector3(sx * 0.098, 0.782, 0.242),
    ]);
    steeringGroup.add(
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(bracketCurve, 10, 0.0055, 8, false)), chromeMat)
    );
  }

  // Swept-back chrome handlebars, cognac leather grips, brake levers & curved wing mirrors!
  for (const sx of [-1, 1]) {
    const barCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.075, 0.684, 0.194),
      new THREE.Vector3(sx * 0.135, 0.676, 0.172),
      new THREE.Vector3(sx * 0.215, 0.662, 0.128),
    ]);
    steeringGroup.add(
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(barCurve, 14, 0.014, 10, false)), chromeMat)
    );

    const grip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.019, 0.019, 0.095, 12)),
      leatherMat
    );
    grip.position.set(sx * 0.182, 0.668, 0.138);
    grip.rotation.z = Math.PI * 0.5 + sx * 0.18;
    grip.rotation.y = sx * 0.42;
    steeringGroup.add(grip);

    const endCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.019, 10, 8)), chromeMat);
    endCap.position.set(sx * 0.225, 0.660, 0.118);
    steeringGroup.add(endCap);

    const lever = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.088, 0.008, 0.012)), chromeMat);
    lever.position.set(sx * 0.165, 0.666, 0.178);
    lever.rotation.y = sx * 0.42;
    steeringGroup.add(lever);

    const stalkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.115, 0.692, 0.188),
      new THREE.Vector3(sx * 0.172, 0.775, 0.184),
      new THREE.Vector3(sx * 0.215, 0.855, 0.176),
    ]);
    steeringGroup.add(
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(stalkCurve, 12, 0.0055, 8, false)), chromeMat)
    );

    const mirrorHousing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.044, 0.040, 0.016, 20)),
      chromeMat
    );
    mirrorHousing.rotation.x = Math.PI * 0.5;
    mirrorHousing.rotation.z = sx * -0.18;
    mirrorHousing.position.set(sx * 0.222, 0.865, 0.174);
    steeringGroup.add(mirrorHousing);

    const mirrorGlass = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.038, 18)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#E0F2FE', metalness: 0.96, roughness: 0.04 }))
    );
    mirrorGlass.rotation.y = Math.PI + sx * 0.18;
    mirrorGlass.position.set(sx * 0.222, 0.865, 0.165);
    steeringGroup.add(mirrorGlass);
  }

  return {
    kind: 'scooter',
    group: root,
    bodyGroup,
    frontWheel,
    rearWheel,
    steeringGroup,
    exhaustOrigin: new THREE.Vector3(0.152, 0.18, -0.49),
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

/**
 * Delicate alpha-cutout silk fringe ribbon (`tua rua mềm mại`) with dozens of individual
 * hand-knotted ivory-gold & ruby/sapphire silk warp threads fading into wispy feathered tips.
 */
function createSilkFringeTexture(
  primaryHex: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);

  // Delicate woven heading band sewn cleanly into carpet edge
  const headGrad = ctx.createLinearGradient(0, 0, 0, 14);
  headGrad.addColorStop(0, '#C99B3B');
  headGrad.addColorStop(0.55, '#E8C56A');
  headGrad.addColorStop(1, '#9A6F22');
  ctx.fillStyle = headGrad;
  ctx.fillRect(0, 0, W, 11);

  // Tiny braided cross-stitch diamonds along top edge
  ctx.fillStyle = primaryHex;
  for (let x = 4; x < W; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, 2);
    ctx.lineTo(x + 4, 6);
    ctx.lineTo(x, 10);
    ctx.lineTo(x - 4, 6);
    ctx.closePath();
    ctx.fill();
  }

  // Individual soft knotted silk warp strands with organic curve & feathered tips
  const strandCount = 44;
  const step = W / strandCount;
  for (let i = 0; i < strandCount; i++) {
    const cx = (i + 0.5) * step;
    const isAccent = i % 3 === 1;
    const isGold = i % 4 === 0;
    const baseColor = isAccent ? primaryHex : isGold ? '#E5BC5E' : '#FBF2DC';
    const shadeColor = isAccent ? '#5A0D1C' : isGold ? '#A97A22' : '#D9C39A';
    const edgeColor = i % 5 === 2 ? accentHex : baseColor;

    // Tiny silk macramé knot at base
    ctx.fillStyle = isAccent ? '#E6B84C' : '#F2DEC0';
    ctx.beginPath();
    ctx.ellipse(cx, 15, 3.2, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft multi-fiber fan per knot (3 delicate sub-threads for ultra-smooth silk look)
    const lenVar = 92 + Math.sin(i * 1.9) * 12 + Math.cos(i * 3.1) * 7;
    for (let s = -1; s <= 1; s++) {
      const sway = Math.sin(i * 0.8 + s * 1.3) * 3.8 + s * 2.1;
      const tipX = cx + sway;
      const tipY = Math.min(H - 3, 18 + lenVar + (s === 0 ? 5 : -4));
      const grad = ctx.createLinearGradient(cx, 14, tipX, tipY);
      grad.addColorStop(0, shadeColor);
      grad.addColorStop(0.22, edgeColor);
      grad.addColorStop(0.76, baseColor);
      grad.addColorStop(1, 'rgba(255, 245, 220, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = s === 0 ? 2.5 : 1.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + s * 1.1, 15);
      ctx.quadraticCurveTo(cx + sway * 0.45, 18 + lenVar * 0.48, tipX, tipY);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Silky pleated thread texture for the 4 soft drooping corner tassels.
 */
function createTasselSkirtTexture(
  bodyHex: string,
  highlightHex: string,
  goldHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);

  const strands = 48;
  for (let i = 0; i < strands; i++) {
    const x = (i / strands) * W;
    const isGold = i % 6 === 0;
    const w = W / strands;
    const bottomY = H - 8 - Math.abs(Math.sin(i * 2.1)) * 14;
    const grad = ctx.createLinearGradient(x, 0, x, bottomY);
    grad.addColorStop(0, goldHex);
    grad.addColorStop(0.14, isGold ? '#F2CE6E' : highlightHex);
    grad.addColorStop(0.75, isGold ? '#D6A43E' : bodyHex);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x + 0.4, 0);
    ctx.lineTo(x + w - 0.4, 0);
    ctx.lineTo(x + w * 0.72, bottomY);
    ctx.lineTo(x + w * 0.28, bottomY);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Soft glowing golden Persian stardust halo beneath the flying carpet.
 */
function createMagicAuraTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const c = S / 2;

  const rad = ctx.createRadialGradient(c, c, 12, c, c, c);
  rad.addColorStop(0, 'rgba(255, 224, 130, 0.42)');
  rad.addColorStop(0.45, 'rgba(245, 192, 76, 0.20)');
  rad.addColorStop(0.78, 'rgba(235, 168, 52, 0.06)');
  rad.addColorStop(1, 'rgba(235, 168, 52, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, S, S);

  // Delicate double golden mystic rings
  ctx.strokeStyle = 'rgba(255, 228, 148, 0.42)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(c, c, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 212, 108, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(c, c, 94, 0, Math.PI * 2);
  ctx.stroke();

  // 8 subtle glowing star motes around the aura
  ctx.fillStyle = 'rgba(255, 240, 185, 0.65)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = c + Math.cos(a) * 88;
    const sy = c + Math.sin(a) * 88;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 6);
    ctx.lineTo(sx + 2, sy - 2);
    ctx.lineTo(sx + 6, sy);
    ctx.lineTo(sx + 2, sy + 2);
    ctx.lineTo(sx, sy + 6);
    ctx.lineTo(sx - 2, sy + 2);
    ctx.lineTo(sx - 6, sy);
    ctx.lineTo(sx - 2, sy - 2);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Silky painted cream-champagne Persian fur texture with delicate brush strands.
 */
function createPersianFurTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, '#FFFDF9');
  g.addColorStop(0.55, '#FAF2E3');
  g.addColorStop(1, '#EFE0C9');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // Subtle silky fur stroke layers
  for (let i = 0; i < 360; i++) {
    const x = (i * 47) % S;
    const y = (i * 73) % S;
    const len = 10 + (i % 14);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(218,195,164,0.22)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(i) * 2.5, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Expressive painted jewel emerald eye texture (iris gradient, pupil, velvet lash line, catchlights).
 */
function createCatEyeTexture(maxAnisotropy: number, isLeft: boolean): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const c = S / 2;

  // Soft warm ivory sclera rim
  ctx.fillStyle = '#FCF9F2';
  ctx.fillRect(0, 0, S, S);

  // Deep dark outer iris ring
  ctx.fillStyle = '#0D4433';
  ctx.beginPath();
  ctx.arc(c, c, 94, 0, Math.PI * 2);
  ctx.fill();

  // Luminous emerald-jade radial iris gradient
  const ig = ctx.createRadialGradient(c, c + 12, 16, c, c, 88);
  ig.addColorStop(0, '#A8F0B4');
  ig.addColorStop(0.32, '#34B878');
  ig.addColorStop(0.72, '#147A54');
  ig.addColorStop(1, '#093828');
  ctx.fillStyle = ig;
  ctx.beginPath();
  ctx.arc(c, c, 86, 0, Math.PI * 2);
  ctx.fill();

  // Fine radial iris jewel fibers
  ctx.strokeStyle = 'rgba(205,255,215,0.22)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 34, c + Math.sin(a) * 34);
    ctx.lineTo(c + Math.cos(a) * 80, c + Math.sin(a) * 80);
    ctx.stroke();
  }

  // Soft golden inner amber ring around pupil
  ctx.strokeStyle = 'rgba(246, 210, 108, 0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, 44, 0, Math.PI * 2);
  ctx.stroke();

  // Cute large kitten pupil (rounded vertical oval)
  ctx.fillStyle = '#0B1310';
  ctx.beginPath();
  ctx.ellipse(c, c, 34, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top shaded eyelid velvet lash curve
  const lidGrad = ctx.createLinearGradient(0, c - 94, 0, c - 18);
  lidGrad.addColorStop(0, 'rgba(38, 22, 16, 0.85)');
  lidGrad.addColorStop(1, 'rgba(38, 22, 16, 0)');
  ctx.fillStyle = lidGrad;
  ctx.beginPath();
  ctx.arc(c, c, 94, Math.PI, Math.PI * 2);
  ctx.fill();

  // Soft curved dark espresso upper eyeliner wing
  ctx.strokeStyle = '#332018';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isLeft) {
    ctx.arc(c, c + 8, 92, Math.PI * 1.12, Math.PI * 1.88);
  } else {
    ctx.arc(c, c + 8, 92, Math.PI * 1.12, Math.PI * 1.88);
  }
  ctx.stroke();

  // Large crisp primary specular catchlight + tiny secondary sparkle!
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.beginPath();
  ctx.ellipse(c - 28, c - 30, 20, 16, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.arc(c + 24, c + 28, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(c - 10, c - 50, 5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Ornate octagonal Persian walnut & mother-of-pearl inlay tea table top texture (`sofra`).
 */
function createPersianTableTopTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const c = S / 2;

  // Deep polished walnut wood base
  const wood = ctx.createRadialGradient(c, c, 20, c, c, c);
  wood.addColorStop(0, '#5E381E');
  wood.addColorStop(0.75, '#462714');
  wood.addColorStop(1, '#2D170A');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, S, S);

  // Subtle wood grain rings
  ctx.strokeStyle = 'rgba(28, 12, 4, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 13);
    ctx.bezierCurveTo(S * 0.3, i * 13 + 8, S * 0.7, i * 13 - 8, S, i * 13);
    ctx.stroke();
  }

  // Mother-of-pearl & antique gold outer inlay border
  ctx.strokeStyle = '#E8BE5E';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(c, c, 224, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#F7EED7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, 206, 0, Math.PI * 2);
  ctx.stroke();

  // Turquoise & gold beaded ring
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const bx = c + Math.cos(a) * 190;
    const by = c + Math.sin(a) * 190;
    ctx.fillStyle = i % 2 === 0 ? '#1F9AA3' : '#E8BE5E';
    ctx.beginPath();
    ctx.arc(bx, by, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central 8-point Moorish star marquetry!
  ctx.save();
  ctx.translate(c, c);
  for (let rot = 0; rot < 2; rot++) {
    ctx.save();
    ctx.rotate((rot * Math.PI) / 4);
    ctx.fillStyle = rot === 0 ? '#E8BE5E' : '#F4E7C8';
    ctx.fillRect(-98, -98, 196, 196);
    ctx.strokeStyle = '#2D170A';
    ctx.lineWidth = 4;
    ctx.strokeRect(-98, -98, 196, 196);
    ctx.restore();
  }
  // Inner sapphire/turquoise rosette
  ctx.fillStyle = '#14446B';
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E8BE5E';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#F7EED7';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 58 : 34;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#9E1B32';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Helper: Tapered variable-radius curved plume tube (for fluffy Persian cat tail tapering to silk tip!).
 */
function buildTaperedTailGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  radiusAt: (t: number) => number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, pt);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = radiusAt(t);
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      n.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z
      ).normalize();
      positions.push(pt.x + r * n.x, pt.y + r * n.y, pt.z + r * n.z);
      uvs.push(j / radialSegments, t);
    }
  }
  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper: Adorable Chibi Royal Persian Kitten curled on a plush ruby-and-gold velvet cushion!
 * Cozy compact oval loaf body, big sweet round doll-face head, smooth curved ears (NO flat paddles!),
 * glossy recessed emerald jewel eyes, rosy blush, ruby silk bow collar + gold bell,
 * dainty tucked paws (gentle cheek-grooming animation!), and a SLEEK feline tail
 * wrapping gracefully around its side on the cushion (NO upright banana tail!).
 */
function buildPersianCat(
  maxAnisotropy: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  enableShadows: boolean
): { group: THREE.Group; update: (elapsed: number) => void } {
  const g = new THREE.Group();

  const furTex = trackTex(createPersianFurTexture(maxAnisotropy));
  const eyeTexL = trackTex(createCatEyeTexture(maxAnisotropy, true));
  const eyeTexR = trackTex(createCatEyeTexture(maxAnisotropy, false));

  const furMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: furTex,
      color: '#FFF9F0',
      roughness: 0.85,
      metalness: 0.0,
      envMapIntensity: 0.22,
    })
  );
  const pureFluffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFCF8',
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.26,
    })
  );
  const creamTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F2E2CC',
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.18,
    })
  );
  const cushionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8D1830',
      roughness: 0.78,
      metalness: 0.04,
      envMapIntensity: 0.2,
    })
  );
  const goldThreadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E6B84C',
      roughness: 0.42,
      metalness: 0.58,
      envMapIntensity: 0.7,
    })
  );
  const blushMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#F8A2B2',
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    })
  );
  const earInnerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F4B4C0', roughness: 0.74 })
  );
  const noseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#E88DA2', roughness: 0.32 })
  );
  const mouthMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#4A2B24', roughness: 0.65 })
  );
  const ribbonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#A51E37', roughness: 0.48, metalness: 0.05 })
  );
  const whiskerMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#EFE5D6', transparent: true, opacity: 0.75 })
  );
  const eyeMatL = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: eyeTexL,
      roughness: 0.08,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  );
  const eyeMatR = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: eyeTexR,
      roughness: 0.08,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  );

  // 1. Plush Round Royal Velvet Cushion (`đệm nhung Ba Tư`) seated flush on carpet (y = 0)
  const cushionPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.172, 0.016),
    new THREE.Vector2(0.176, 0.036),
    new THREE.Vector2(0.158, 0.054),
    new THREE.Vector2(0.095, 0.060),
    new THREE.Vector2(0.001, 0.054),
  ];
  const cushion = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(cushionPts, 28)), cushionMat);
  cushion.castShadow = enableShadows;
  cushion.receiveShadow = enableShadows;
  g.add(cushion);

  // Delicate gold braided seam piping encircling cushion belly
  const piping = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.174, 0.0055, 8, 32)),
    goldThreadMat
  );
  piping.rotation.x = Math.PI * 0.5;
  piping.position.y = 0.031;
  g.add(piping);

  // 4 dainty gold corner silk mini-tassel knots around cushion edge
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.013, 8, 6)), goldThreadMat);
    knot.scale.set(1.0, 0.85, 1.0);
    knot.position.set(Math.cos(a) * 0.178, 0.026, Math.sin(a) * 0.178);
    g.add(knot);
  }

  const seatY = 0.052;
  const kitten = new THREE.Group();
  kitten.position.y = seatY;
  g.add(kitten);

  // 2. Cozy Plump Oval Curled Kitten Body (smooth seamless loaf — zero lumpy eggs!)
  const bodyGeo = trackGeo(new THREE.SphereGeometry(0.096, 22, 16));
  bodyGeo.scale(1.04, 0.72, 1.24);
  const body = new THREE.Mesh(bodyGeo, furMat);
  body.position.set(0, 0.058, -0.014);
  body.castShadow = enableShadows;
  body.receiveShadow = enableShadows;
  kitten.add(body);

  // Soft fluffy chest bib puff blended subtly under chin
  const chestPuffGeo = trackGeo(new THREE.SphereGeometry(0.058, 16, 12));
  chestPuffGeo.scale(1.12, 0.78, 0.72);
  const chestPuff = new THREE.Mesh(chestPuffGeo, pureFluffMat);
  chestPuff.position.set(0, 0.058, 0.072);
  kitten.add(chestPuff);

  // Dainty Ruby Silk Bow Collar + Tiny Gold Bell right under the chin!
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.100, 0.076);
  bowGroup.rotation.x = -0.20;
  for (const sx of [-1, 1]) {
    const loop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 10, 8)), ribbonMat);
    loop.scale.set(1.25, 0.68, 0.55);
    loop.position.set(sx * 0.017, 0.002, 0);
    loop.rotation.z = sx * -0.24;
    bowGroup.add(loop);
  }
  const bowCenter = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.010, 8, 6)), ribbonMat);
  const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0105, 10, 8)), goldThreadMat);
  bell.position.set(0, -0.012, 0.006);
  bowGroup.add(bowCenter, bell);
  kitten.add(bowGroup);

  // 3. Big Adorable Chibi Doll-Face Head Pivot!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.108, 0.044);
  kitten.add(headPivot);

  const headGeo = trackGeo(new THREE.SphereGeometry(0.098, 26, 20));
  headGeo.scale(1.16, 0.96, 1.02);
  const head = new THREE.Mesh(headGeo, furMat);
  head.position.set(0, 0.076, 0.012);
  head.castShadow = enableShadows;
  headPivot.add(head);

  // Soft tiny fluffy forehead curl tuft (gives instant sweet kitten charm!)
  const tuftGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
  const topTuft1 = new THREE.Mesh(tuftGeo, pureFluffMat);
  topTuft1.scale.set(0.024, 0.018, 0.022);
  topTuft1.position.set(-0.008, 0.166, 0.036);
  topTuft1.rotation.z = 0.25;
  const topTuft2 = new THREE.Mesh(tuftGeo, pureFluffMat);
  topTuft2.scale.set(0.018, 0.014, 0.018);
  topTuft2.position.set(0.012, 0.163, 0.042);
  topTuft2.rotation.z = -0.35;
  headPivot.add(topTuft1, topTuft2);

  // Smooth rounded petal ears (LatheGeometry — zero flat extruded paddles!)
  const earOuterPts = [
    new THREE.Vector2(0.001, 0.056),
    new THREE.Vector2(0.012, 0.052),
    new THREE.Vector2(0.026, 0.034),
    new THREE.Vector2(0.034, 0.010),
    new THREE.Vector2(0.036, -0.008),
    new THREE.Vector2(0.001, -0.008),
  ];
  const earOuterGeo = trackGeo(new THREE.LatheGeometry(earOuterPts, 16));
  earOuterGeo.scale(1.0, 1.0, 0.56);
  const earInGeo = trackGeo(new THREE.SphereGeometry(0.018, 12, 10));
  earInGeo.scale(0.88, 1.15, 0.26);

  for (const sx of [-1, 1]) {
    const earGrp = new THREE.Group();
    earGrp.position.set(sx * 0.068, 0.145, 0.004);
    earGrp.rotation.set(0.16, sx * 0.24, sx * -0.48);
    const outer = new THREE.Mesh(earOuterGeo, creamTipMat);
    const inner = new THREE.Mesh(earInGeo, earInnerMat);
    inner.position.set(0, 0.022, 0.013);
    earGrp.add(outer, inner);
    headPivot.add(earGrp);
  }

  // Soft blended peach blush ovals under eyes
  for (const sx of [-1, 1]) {
    const blush = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.021, 14)), blushMat);
    blush.scale.set(1.25, 0.72, 1.0);
    blush.position.set(sx * 0.064, 0.048, 0.095);
    blush.rotation.y = sx * 0.52;
    headPivot.add(blush);
  }

  // Large Expressive Glossy Emerald Eyes (rotated UV to face +Z forward, nestled flush!)
  const eyeDiscGeo = trackGeo(new THREE.SphereGeometry(0.027, 22, 16));
  eyeDiscGeo.rotateY(-Math.PI / 2);
  eyeDiscGeo.scale(1.0, 1.06, 0.34);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(eyeDiscGeo, sx < 0 ? eyeMatL : eyeMatR);
    eye.position.set(sx * 0.043, 0.072, 0.099);
    eye.rotation.set(-0.04, sx * 0.32, sx * -0.04);
    headPivot.add(eye);
  }

  // Tiny sweet heart-pink nose
  const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0095, 10, 8)), noseMat);
  nose.scale.set(1.28, 0.85, 0.65);
  nose.position.set(0, 0.056, 0.114);
  headPivot.add(nose);

  // Cute tiny `:3` smile
  for (const sx of [-1, 1]) {
    const mouthCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.049, 0.115),
      new THREE.Vector3(sx * 0.008, 0.040, 0.114),
      new THREE.Vector3(sx * 0.017, 0.045, 0.111),
    ]);
    headPivot.add(
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(mouthCurve, 8, 0.0020, 6, false)), mouthMat)
    );
  }

  // Delicate curved kitten whiskers (2 fine strands each side)
  for (const sx of [-1, 1]) {
    for (let wi = 0; wi < 2; wi++) {
      const wy = 0.051 - wi * 0.008;
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.042, wy, 0.104),
        new THREE.Vector3(sx * 0.088, wy - wi * 0.003, 0.094),
        new THREE.Vector3(sx * 0.122, wy - 0.007 - wi * 0.005, 0.075),
      ]);
      headPivot.add(
        new THREE.Mesh(trackGeo(new THREE.TubeGeometry(wCurve, 6, 0.0011, 4, false)), whiskerMat)
      );
    }
  }

  // 4. Two Dainty Plump Front Paws resting neatly over cushion edge!
  const pawGeo = trackGeo(new THREE.SphereGeometry(0.025, 14, 10));
  pawGeo.scale(1.0, 0.72, 1.38);
  const leftPaw = new THREE.Mesh(pawGeo, pureFluffMat);
  leftPaw.position.set(-0.042, 0.020, 0.110);
  leftPaw.castShadow = enableShadows;
  kitten.add(leftPaw);

  const rightPawPivot = new THREE.Group();
  rightPawPivot.position.set(0.042, 0.024, 0.105);
  const rightPaw = new THREE.Mesh(pawGeo, pureFluffMat);
  rightPaw.position.set(0, -0.004, 0.005);
  rightPaw.castShadow = enableShadows;
  rightPawPivot.add(rightPaw);
  kitten.add(rightPawPivot);

  // 5. Sleek Graceful Wrapped Feline Tail (NO banana! Curled low along cushion haunch!)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0.028, 0.028, -0.102);
  kitten.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.004, 0.0),
    new THREE.Vector3(0.082, 0.004, 0.022),
    new THREE.Vector3(0.118, 0.010, 0.098),
    new THREE.Vector3(0.092, 0.014, 0.172),
    new THREE.Vector3(0.040, 0.024, 0.212),
  ]);
  // Slender elegant feline taper (NOT swollen in the middle like a banana!)
  const tailGeo = trackGeo(
    buildTaperedTailGeometry(tailCurve, 24, 10, (t) => 0.020 * (1.0 - t * 0.38))
  );
  const tailMesh = new THREE.Mesh(tailGeo, pureFluffMat);
  tailMesh.castShadow = enableShadows;
  tailPivot.add(tailMesh);

  // Soft slender curled cream tail-tip flick
  const tipGeo = trackGeo(new THREE.SphereGeometry(0.013, 10, 8));
  tipGeo.scale(1.0, 0.9, 1.35);
  const tailTip = new THREE.Mesh(tipGeo, creamTipMat);
  tailTip.position.set(0.036, 0.025, 0.215);
  tailTip.rotation.y = 0.72;
  tailPivot.add(tailTip);

  const update = (elapsed: number) => {
    const breath = Math.sin(elapsed * 2.1);
    body.scale.set(1.04 + breath * 0.016, 0.72 - breath * 0.014, 1.24);

    // Gentle sleepy-happy head tilt & adorable occasional paw-grooming ("liếm tay")!
    const cyc = (elapsed * 0.48) % 1.0;
    const lift = cyc < 0.62 ? Math.pow(Math.sin((cyc / 0.62) * Math.PI), 0.8) : 0;
    const lickWave = cyc < 0.62 ? Math.sin(elapsed * 6.8) * 0.08 * lift : 0;

    rightPawPivot.position.set(
      0.042 - 0.008 * lift,
      0.024 + 0.112 * lift,
      0.105 + 0.012 * lift
    );
    rightPawPivot.rotation.set(-1.12 * lift + lickWave, 0.14 * lift, -0.22 * lift);

    headPivot.rotation.set(
      0.10 * lift + lickWave * 0.3 + Math.sin(elapsed * 1.1) * 0.025,
      -0.14 * lift + Math.sin(elapsed * 0.75) * 0.08,
      0.06 + Math.sin(elapsed * 0.9) * 0.04
    );

    // Delicate happy tail-tip sway gliding neatly across the cushion edge
    tailPivot.rotation.y = Math.sin(elapsed * 2.0) * 0.09;
    tailTip.position.x = 0.036 + Math.sin(elapsed * 2.8) * 0.010;
    tailTip.position.y = 0.025 + Math.cos(elapsed * 2.8) * 0.006;
  };

  return { group: g, update };
}

/**
 * Helper: Super Detailed Miniature Persian Royal Tea Table (`bàn trà Ba Tư`).
 * Carved octagonal walnut & mother-of-pearl inlay `sofra` table, arched Moorish legs,
 * hammered brass `sini` tray, turquoise-enamel Aladdin teapot (`ghori`),
 * 2 glowing amber tulip tea glasses (`estekan`) with saucers & tiny spoons,
 * scalloped baklava/dates sweet plate, and a tiny glowing Moroccan lantern (`fanous`)!
 */
function buildPersianTeaTable(
  maxAnisotropy: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  enableShadows: boolean
): { group: THREE.Group; update: (elapsed: number) => void } {
  const g = new THREE.Group();

  const topTex = trackTex(createPersianTableTopTexture(maxAnisotropy));
  const walnutMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#4A2B16', roughness: 0.48, metalness: 0.05 })
  );
  const topInlayMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: topTex,
      roughness: 0.30,
      metalness: 0.14,
      envMapIntensity: 0.5,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E5B852',
      metalness: 0.88,
      roughness: 0.22,
      envMapIntensity: 0.95,
    })
  );
  const darkBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#B88B2E',
      metalness: 0.84,
      roughness: 0.32,
      envMapIntensity: 0.8,
    })
  );
  const enamelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#19959E',
      roughness: 0.18,
      metalness: 0.22,
      envMapIntensity: 0.75,
    })
  );
  const porcelainMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFFBF2', roughness: 0.22, metalness: 0.05 })
  );
  const crystalGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.42,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  const teaLiquidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#B8340E',
      emissive: '#7E1E04',
      emissiveIntensity: 0.28,
      roughness: 0.10,
      transparent: true,
      opacity: 0.88,
    })
  );
  const baklavaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#D89B3C', roughness: 0.58 })
  );
  const pistachioMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#6AA242', roughness: 0.72 })
  );
  const dateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#5A2116', roughness: 0.32 })
  );
  const roseDelightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#E88DA2', roughness: 0.62 })
  );
  const lanternGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#FFCB5A' })
  );

  const tableH = 0.145;
  const topR = 0.172;

  // 1. Carved Octagonal Walnut & Mother-of-Pearl Inlay Tabletop
  const topSlab = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(topR, topR * 0.96, 0.022, 8)),
    [walnutMat, topInlayMat, walnutMat]
  );
  topSlab.position.y = tableH;
  topSlab.castShadow = enableShadows;
  topSlab.receiveShadow = enableShadows;
  g.add(topSlab);

  // Scalloped hammered brass rim framing the octagonal edge
  const rimTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(topR * 0.985, 0.0065, 8, 8)),
    brassMat
  );
  rimTrim.rotation.x = Math.PI * 0.5;
  rimTrim.rotation.z = Math.PI / 8;
  rimTrim.position.y = tableH + 0.009;
  g.add(rimTrim);

  // Carved recessed apron underneath tabletop
  const apron = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(topR * 0.80, topR * 0.74, 0.026, 8)),
    walnutMat
  );
  apron.position.y = tableH - 0.020;
  g.add(apron);

  // 2. Four Arched Carved Moorish Legs + Brass Ankle Ferrules + Cross-Stretcher!
  const legPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.011, 0.006),
    new THREE.Vector2(0.009, 0.022),
    new THREE.Vector2(0.014, 0.048),
    new THREE.Vector2(0.010, 0.078),
    new THREE.Vector2(0.015, 0.112),
    new THREE.Vector2(0.014, tableH - 0.014),
    new THREE.Vector2(0.001, tableH - 0.012),
  ];
  const legGeo = trackGeo(new THREE.LatheGeometry(legPts, 10));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const lx = Math.cos(a) * (topR * 0.66);
    const lz = Math.sin(a) * (topR * 0.66);
    const leg = new THREE.Mesh(legGeo, walnutMat);
    leg.position.set(lx, 0, lz);
    leg.castShadow = enableShadows;
    const ferrule = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0115, 0.012, 0.020, 8)),
      brassMat
    );
    ferrule.position.set(lx, 0.010, lz);
    g.add(leg, ferrule);

    // Delicate arched Moorish brace curving to center ring
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.044, lz),
      new THREE.Vector3(lx * 0.52, 0.068, lz * 0.52),
      new THREE.Vector3(0, 0.052, 0),
    ]);
    g.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(archCurve, 8, 0.0045, 6, false)), darkBrassMat));
  }
  const centerBoss = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 10, 8)), brassMat);
  centerBoss.position.set(0, 0.052, 0);
  g.add(centerBoss);

  const surfaceY = tableH + 0.011;

  // 3. Hammered Brass Tray (`Sini`) resting cleanly on tabletop
  const trayFloor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.118, 0.116, 0.005, 24)),
    brassMat
  );
  trayFloor.position.set(-0.012, surfaceY + 0.0025, 0.010);
  trayFloor.receiveShadow = enableShadows;
  const trayRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.119, 0.0055, 8, 28)),
    darkBrassMat
  );
  trayRim.rotation.x = Math.PI * 0.5;
  trayRim.position.set(-0.012, surfaceY + 0.0085, 0.010);
  g.add(trayFloor, trayRim);

  const trayY = surfaceY + 0.005;

  // 4. Ornate Aladdin-Style Persian Teapot (`Ghori`) — Brass & Turquoise Enamel!
  const teapotGrp = new THREE.Group();
  teapotGrp.position.set(-0.042, trayY, -0.022);
  teapotGrp.rotation.y = 0.58;
  g.add(teapotGrp);

  const potPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.020, 0.010),
    new THREE.Vector2(0.018, 0.016),
    new THREE.Vector2(0.040, 0.036),
    new THREE.Vector2(0.044, 0.054),
    new THREE.Vector2(0.036, 0.072),
    new THREE.Vector2(0.018, 0.084),
    new THREE.Vector2(0.022, 0.095),
    new THREE.Vector2(0.001, 0.096),
  ];
  const potBody = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(potPts, 20)), brassMat);
  potBody.castShadow = enableShadows;
  // Painted turquoise enamel royal waist band
  const enamelBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.0432, 0.0425, 0.018, 20, 1, true)),
    enamelMat
  );
  enamelBand.position.y = 0.052;
  // Domed lid + tiny spire finial
  const lidPts = [
    new THREE.Vector2(0.021, 0.094),
    new THREE.Vector2(0.017, 0.106),
    new THREE.Vector2(0.007, 0.114),
    new THREE.Vector2(0.006, 0.124),
    new THREE.Vector2(0.001, 0.132),
  ];
  const lid = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(lidPts, 16)), brassMat);
  // Graceful S-curved gooseneck spout
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.036, 0.038, 0),
    new THREE.Vector3(0.064, 0.046, 0),
    new THREE.Vector3(0.068, 0.086, 0),
    new THREE.Vector3(0.082, 0.098, 0),
  ]);
  const spout = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(spoutCurve, 14, 0.0065, 8, false)),
    brassMat
  );
  // Sweeping ornate C-handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.022, 0.084, 0),
    new THREE.Vector3(-0.058, 0.090, 0),
    new THREE.Vector3(-0.062, 0.052, 0),
    new THREE.Vector3(-0.038, 0.036, 0),
  ]);
  const handle = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(handleCurve, 12, 0.0045, 8, false)),
    darkBrassMat
  );
  teapotGrp.add(potBody, enamelBand, lid, spout, handle);

  // 5. Two Delicate Tulip-Shaped Persian Tea Glasses (`Estekan`) on Gold-Rimmed Saucers!
  const estekanOuterPts = [
    new THREE.Vector2(0.001, 0.004),
    new THREE.Vector2(0.015, 0.004),
    new THREE.Vector2(0.018, 0.016),
    new THREE.Vector2(0.013, 0.028),
    new THREE.Vector2(0.019, 0.048),
  ];
  const estekanGeo = trackGeo(new THREE.LatheGeometry(estekanOuterPts, 14));
  const teaFillPts = [
    new THREE.Vector2(0.001, 0.007),
    new THREE.Vector2(0.013, 0.007),
    new THREE.Vector2(0.0155, 0.016),
    new THREE.Vector2(0.0115, 0.028),
    new THREE.Vector2(0.0155, 0.038),
    new THREE.Vector2(0.001, 0.038),
  ];
  const teaFillGeo = trackGeo(new THREE.LatheGeometry(teaFillPts, 12));

  const glassCoords = [
    { x: 0.048, z: 0.022, spoonRot: 0.5 },
    { x: 0.012, z: 0.068, spoonRot: -0.9 },
  ];
  for (const gc of glassCoords) {
    const cg = new THREE.Group();
    cg.position.set(gc.x, trayY, gc.z);
    const saucer = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.029, 0.021, 0.0045, 16)),
      porcelainMat
    );
    saucer.position.y = 0.0022;
    const sRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.0285, 0.0016, 6, 16)),
      brassMat
    );
    sRim.rotation.x = Math.PI * 0.5;
    sRim.position.y = 0.0045;
    const tea = new THREE.Mesh(teaFillGeo, teaLiquidMat);
    const glass = new THREE.Mesh(estekanGeo, crystalGlassMat);
    glass.renderOrder = 2;
    // Tiny golden spoon resting on the saucer edge
    const spoon = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0012, 0.0010, 0.032, 6)),
      brassMat
    );
    spoon.rotation.set(Math.PI * 0.5, 0, gc.spoonRot);
    spoon.position.set(0.016, 0.006, 0.012);
    cg.add(saucer, sRim, tea, glass, spoon);
    g.add(cg);
  }

  // 6. Miniature Scalloped Brass Sweet Plate with Baklava, Pistachio & Rose Turkish Delight!
  const plateGrp = new THREE.Group();
  plateGrp.position.set(-0.048, trayY, 0.056);
  const sweetPlate = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.038, 0.028, 0.006, 16)),
    brassMat
  );
  sweetPlate.position.y = 0.003;
  plateGrp.add(sweetPlate);

  // Tiny honey-pistachio baklava diamond pastries
  const bakGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.009, 0.016));
  const pistGeo = trackGeo(new THREE.BoxGeometry(0.009, 0.003, 0.009));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const bx = Math.cos(a) * 0.015;
    const bz = Math.sin(a) * 0.015;
    const bak = new THREE.Mesh(bakGeo, baklavaMat);
    bak.rotation.y = Math.PI * 0.25 + a;
    bak.position.set(bx, 0.010, bz);
    const pist = new THREE.Mesh(pistGeo, pistachioMat);
    pist.rotation.y = Math.PI * 0.25 + a;
    pist.position.set(bx, 0.0155, bz);
    plateGrp.add(bak, pist);
  }
  // Glossy date & rose lokum cube stacked in center!
  const lokum = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.013, 0.011, 0.013)), roseDelightMat);
  lokum.position.set(0, 0.012, 0);
  lokum.rotation.y = 0.4;
  const datePiece = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.007, 8, 6)), dateMat);
  datePiece.scale.set(0.85, 0.72, 1.45);
  datePiece.position.set(0.002, 0.021, -0.001);
  plateGrp.add(lokum, datePiece);
  g.add(plateGrp);

  // 7. Tiny Glowing Moroccan Lantern (`Fanous`) on back-right edge of table!
  const lanternGrp = new THREE.Group();
  lanternGrp.position.set(0.095, surfaceY, -0.072);
  g.add(lanternGrp);
  const lanBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.010, 6)), darkBrassMat);
  lanBase.position.y = 0.005;
  const lanCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.044, 6)), lanternGlowMat);
  lanCore.position.y = 0.032;
  const lanCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.025, 0.024, 6)), brassMat);
  lanCap.position.y = 0.066;
  const lanRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.006, 0.0016, 6, 12)), brassMat);
  lanRing.position.y = 0.082;
  lanternGrp.add(lanBase, lanCore, lanCap, lanRing);
  // 6 fine brass corner ribs
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0015, 0.0015, 0.048, 4)),
      darkBrassMat
    );
    rib.position.set(Math.cos(a) * 0.019, 0.034, Math.sin(a) * 0.019);
    lanternGrp.add(rib);
  }

  const update = (elapsed: number) => {
    // Cozy warm flicker inside the Moroccan lantern
    const flick = 0.90 + Math.sin(elapsed * 9.5) * 0.06 + Math.cos(elapsed * 14.2) * 0.04;
    lanternGlowMat.color.setRGB(1.0 * flick, 0.80 * flick, 0.36 * flick);
  };

  return { group: g, update };
}

/**
 * Tier S Royal Persian Flying Carpet (`Thảm bay Ba Tư` — 9,000 xu)!
 * Soft woven crimson/lapis/gold silk cloth (NO stiff iron edge bars!),
 * delicate alpha-cutout hand-knotted silk fringe ribbons flowing seamlessly with every wave,
 * 4 lush layered soft-silk corner tassels, glowing radial stardust aura beneath,
 * 1 museum-grade sculpted Royal Persian Cat (grooming/licking its paw!),
 * and 1 super detailed miniature Persian Tea Table with Aladdin teapot, glowing tea glasses,
 * baklava sweet plate & flickering Moroccan lantern!
 */
export function buildPersianCarpet3D(
  spec: MountSpec,
  maxAnisotropy = 4,
  enableShadows = true
): MountRig3D {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const carpetTex = trackTex(createPersianCarpetTexture(maxAnisotropy));
  const carpetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: carpetTex,
      roughness: 0.84,
      metalness: 0.04,
      envMapIntensity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  // Warm woven silk selvedge edge material (NO shiny metallic iron look!)
  const silkEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6E1424',
      roughness: 0.90,
      metalness: 0.04,
      envMapIntensity: 0.16,
    })
  );
  const wovenGoldThreadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C99B3B',
      roughness: 0.80,
      metalness: 0.16,
      envMapIntensity: 0.35,
    })
  );
  const fringeMainTex = trackTex(createSilkFringeTexture('#9E1B32', '#1B436E', maxAnisotropy));
  const fringeMainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: fringeMainTex,
      alphaTest: 0.12,
      transparent: true,
      roughness: 0.88,
      metalness: 0.05,
      side: THREE.DoubleSide,
      envMapIntensity: 0.2,
    })
  );
  const fringeLayerTex = trackTex(createSilkFringeTexture('#D8A844', '#8C152B', maxAnisotropy));
  const fringeLayerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: fringeLayerTex,
      alphaTest: 0.14,
      transparent: true,
      roughness: 0.86,
      metalness: 0.08,
      side: THREE.DoubleSide,
      envMapIntensity: 0.25,
    })
  );
  const crimsonTasselTex = trackTex(createTasselSkirtTexture('#8A162A', '#C93A52', '#D8A844', maxAnisotropy));
  const sapphireTasselTex = trackTex(createTasselSkirtTexture('#16346B', '#2E62A8', '#D8A844', maxAnisotropy));
  const crimsonSkirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: crimsonTasselTex,
      alphaTest: 0.12,
      transparent: true,
      roughness: 0.86,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const sapphireSkirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: sapphireTasselTex,
      alphaTest: 0.12,
      transparent: true,
      roughness: 0.86,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const auraTex = trackTex(createMagicAuraTexture(maxAnisotropy));
  const auraMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: auraTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = spec.hoverHeight;
  root.add(bodyGroup);

  // Soft woven plush silk rug slab (`16 × 1 × 20` subdivided segments, NO rigid bars!)
  const rugW = 1.28;
  const rugL = 1.66;
  const rugH = 0.024;
  const rugGeo = trackGeo(new THREE.BoxGeometry(rugW, rugH, rugL, 16, 1, 20));
  const posAttr = rugGeo.attributes.position as THREE.BufferAttribute;
  // Slightly soften/pinch outer edge thickness so borders look hand-bound and plush like fabric!
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const edge = Math.max(Math.abs(x) / (rugW * 0.5), Math.abs(z) / (rugL * 0.5));
    if (edge > 0.86) {
      const pinch = 1.0 - ((edge - 0.86) / 0.14) * 0.42;
      posAttr.setY(i, y * pinch);
    }
  }
  const basePos = rugGeo.attributes.position.array.slice() as Float32Array;

  const rugMesh = new THREE.Mesh(rugGeo, [
    silkEdgeMat, // +X soft woven selvedge
    silkEdgeMat, // -X soft woven selvedge
    carpetMat, // TOP royal Persian weave
    carpetMat, // BOTTOM royal Persian weave
    silkEdgeMat, // +Z soft woven hem
    silkEdgeMat, // -Z soft woven hem
  ]);
  rugMesh.castShadow = enableShadows;
  rugMesh.receiveShadow = enableShadows;
  bodyGroup.add(rugMesh);

  // Shared wave function so carpet, fringes, tassels, cat & tea table stay 100% seamlessly sewn together!
  const getWaveY = (bx: number, bz: number, elapsed: number, speedRatio: number) => {
    const amp = 0.020 + speedRatio * 0.032;
    const freq = 3.0 + speedRatio * 4.5;
    const nx = Math.abs(bx) / (rugW * 0.5);
    const nz = Math.abs(bz) / (rugL * 0.5);
    const edgeFactor = Math.min(1, Math.max(nx, nz));
    return Math.sin(bz * 3.4 + elapsed * freq) * amp * Math.pow(edgeFactor, 1.5);
  };

  // Delicate Flowing Alpha-Cutout Silk Fringe Ribbons (`tua rua` mềm rủ mượt mà ở 2 đầu trước & sau!)
  interface FringeRibbon {
    sz: number;
    length: number;
    droop: number;
    geo: THREE.PlaneGeometry;
    base: Float32Array;
    phase: number;
  }
  const fringeRibbons: FringeRibbon[] = [];
  const createRibbon = (sz: number, length: number, droop: number, mat: THREE.Material, phase: number) => {
    const geo = trackGeo(new THREE.PlaneGeometry(rugW * 0.985, length, 20, 4));
    // Shift so row v=0 (top edge) sits strictly at local Y=0 attached directly to carpet hem!
    geo.translate(0, -length * 0.5, 0);
    const base = geo.attributes.position.array.slice() as Float32Array;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0, sz * (rugL * 0.5));
    bodyGroup.add(mesh);
    fringeRibbons.push({ sz, length, droop, geo, base, phase });
  };
  for (const sz of [-1, 1]) {
    createRibbon(sz, 0.165, 0.088, fringeMainMat, 0);
    createRibbon(sz, 0.115, 0.068, fringeLayerMat, 1.2);
  }

  // 4 Lush Soft Multi-Tier Silk Corner Tassels (sewn dynamically into corners — zero brass balls!)
  const cornerTassels: { grp: THREE.Group; sx: number; sz: number }[] = [];
  const outerSkirtGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.056, 0.165, 16, 4, true));
  outerSkirtGeo.translate(0, -0.0825, 0);
  const innerSkirtGeo = trackGeo(new THREE.CylinderGeometry(0.010, 0.036, 0.135, 12, 2, true));
  innerSkirtGeo.translate(0, -0.0675, 0);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tGrp = new THREE.Group();
      tGrp.position.set(sx * (rugW * 0.495), 0, sz * (rugL * 0.495));

      // Small soft braided silk knot loop (woven thread sheen, NOT metal!)
      const loopKnot = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.022, 10, 8)),
        wovenGoldThreadMat
      );
      loopKnot.scale.set(1.0, 0.9, 1.0);

      const swingPivot = new THREE.Group();
      swingPivot.position.set(sx * 0.012, -0.014, sz * 0.014);
      const waistWrap = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.017, 0.006, 6, 14)),
        wovenGoldThreadMat
      );
      waistWrap.rotation.x = Math.PI * 0.5;
      waistWrap.position.y = -0.016;

      const skirtMat = sx * sz > 0 ? crimsonSkirtMat : sapphireSkirtMat;
      const outerSkirt = new THREE.Mesh(outerSkirtGeo, skirtMat);
      const innerSkirt = new THREE.Mesh(innerSkirtGeo, skirtMat);

      swingPivot.add(waistWrap, outerSkirt, innerSkirt);
      tGrp.add(loopKnot, swingPivot);
      tGrp.userData.swing = swingPivot;
      bodyGroup.add(tGrp);
      cornerTassels.push({ grp: tGrp, sx, sz });
    }
  }

  // Soft Glowing Radial Persian Stardust Aura floating underneath the carpet
  const magicAura = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.52, 1.52)), auraMat);
  magicAura.rotation.x = -Math.PI * 0.5;
  magicAura.position.set(0, -0.155, 0);
  bodyGroup.add(magicAura);

  // ONE Museum-Grade Sculpted Royal Persian Cat (Right side, facing slightly inward/forward!)
  const royalCat = buildPersianCat(maxAnisotropy, trackGeo, trackMat, trackTex, enableShadows);
  royalCat.group.position.set(0.39, rugH * 0.5, 0.22);
  royalCat.group.rotation.y = -0.42;
  bodyGroup.add(royalCat.group);

  // Super Detailed Miniature Persian Tea Table (Left side, balanced with rider & cat!)
  const teaTable = buildPersianTeaTable(maxAnisotropy, trackGeo, trackMat, trackTex, enableShadows);
  teaTable.group.position.set(-0.39, rugH * 0.5, 0.20);
  teaTable.group.rotation.y = 0.30;
  bodyGroup.add(teaTable.group);

  const updateAnimation = (elapsed: number, speedRatio: number, steerTilt: number) => {
    const motion = evalCarpetMotion(elapsed, spec.hoverHeight, speedRatio, steerTilt);

    bodyGroup.position.set(motion.x, motion.y, 0);
    bodyGroup.rotation.set(motion.pitch, 0, motion.roll);

    // 1. Soft rippling silk carpet vertices
    for (let i = 0; i < posAttr.count; i++) {
      const ix = i * 3;
      const bx = basePos[ix];
      const by = basePos[ix + 1];
      const bz = basePos[ix + 2];
      posAttr.setY(i, by + getWaveY(bx, bz, elapsed, speedRatio));
    }
    posAttr.needsUpdate = true;

    // 2. Flowing silk fringe ribbons attached SEAMLESSLY to the exact waved carpet edge!
    for (const r of fringeRibbons) {
      const fAttr = r.geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fAttr.count; i++) {
        const ix = i * 3;
        const bx = r.base[ix];
        const by = r.base[ix + 1]; // 0 at hem, -length at feathery tip
        const t = Math.min(1, Math.max(0, -by / r.length));
        const attachY = getWaveY(bx, r.sz * (rugL * 0.5), elapsed, speedRatio);
        // Gentle billowing backward wind curve + fine silky strand ripple!
        const windOut = r.sz * (t * (r.droop + speedRatio * 0.085) + t * t * 0.045);
        const ripple =
          Math.sin(bx * 9.5 + elapsed * (4.2 + speedRatio * 5.0) + r.phase) *
          (0.014 + speedRatio * 0.022) *
          t *
          t;
        fAttr.setY(i, attachY + by * 0.90 + ripple * 0.5);
        fAttr.setZ(i, windOut + ripple * 0.8);
      }
      fAttr.needsUpdate = true;
    }

    // 3. Soft corner silk tassels track exact waved corner position & sway smoothly under gravity!
    const sway = 0.14 + speedRatio * 0.42;
    for (let i = 0; i < cornerTassels.length; i++) {
      const ct = cornerTassels[i];
      ct.grp.position.y = getWaveY(ct.sx * (rugW * 0.5), ct.sz * (rugL * 0.5), elapsed, speedRatio);
      const sw = ct.grp.userData.swing as THREE.Group;
      sw.rotation.x = -sway * (0.6 + ct.sz * 0.35) + Math.sin(elapsed * 3.8 + i * 1.4) * 0.11;
      sw.rotation.z = ct.sx * 0.14 + Math.cos(elapsed * 3.1 + i * 1.1) * 0.08;
    }

    // 4. Gently seat cat & tea table right onto their local silk wave height!
    royalCat.group.position.y = rugH * 0.5 + getWaveY(0.39, 0.22, elapsed, speedRatio) * 0.82;
    teaTable.group.position.y = rugH * 0.5 + getWaveY(-0.39, 0.20, elapsed, speedRatio) * 0.82;

    // 5. Rotating golden stardust halo + live cat grooming + flickering Moroccan lantern
    magicAura.rotation.z = elapsed * 0.24;
    const auraScale = 0.96 + Math.sin(elapsed * 2.4) * 0.05;
    magicAura.scale.setScalar(auraScale);
    auraMat.opacity = 0.62 + Math.sin(elapsed * 2.4) * 0.12 + speedRatio * 0.14;

    royalCat.update(elapsed);
    teaTable.update(elapsed);
  };

  return {
    kind: 'carpet',
    group: root,
    bodyGroup,
    updateAnimation,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

/**
 * Soft glowing radial ice-crystal mandala aura beneath the Winter Stag's hooves.
 */
function createFrostAuraTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const c = S / 2;

  const rad = ctx.createRadialGradient(c, c, 8, c, c, c);
  rad.addColorStop(0, 'rgba(210, 246, 255, 0.50)');
  rad.addColorStop(0.42, 'rgba(130, 210, 255, 0.22)');
  rad.addColorStop(0.76, 'rgba(80, 165, 240, 0.06)');
  rad.addColorStop(1, 'rgba(80, 165, 240, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = 'rgba(225, 248, 255, 0.52)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(c, c, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(160, 225, 255, 0.32)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(c, c, 94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(240, 252, 255, 0.40)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 30, c + Math.sin(a) * 30);
    ctx.lineTo(c + Math.cos(a) * 88, c + Math.sin(a) * 88);
    ctx.stroke();
    const bx = c + Math.cos(a) * 64;
    const by = c + Math.sin(a) * 64;
    for (const sd of [-0.65, 0.65]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a + sd) * 16, by + Math.sin(a + sd) * 16);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Soft glowing 6-point snowflake sprite texture (replaces blocky square octahedra!).
 */
function createSnowflakeSpriteTexture(): THREE.CanvasTexture {
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const c = S / 2;

  const glow = ctx.createRadialGradient(c, c, 2, c, c, c * 0.92);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  glow.addColorStop(0.28, 'rgba(215, 242, 255, 0.55)');
  glow.addColorStop(0.65, 'rgba(155, 220, 255, 0.14)');
  glow.addColorStop(1, 'rgba(155, 220, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, S, S);

  ctx.save();
  ctx.translate(c, c);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -38);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(sd * 11, -30);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(sd * 7, -37);
      ctx.stroke();
    }
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Helper to create a smooth tapered TubeGeometry along a CatmullRomCurve3 with custom radius callback.
 */
function createTaperedTube(
  pts: THREE.Vector3[],
  tubSegs: number,
  radSegs: number,
  radiusAt: (t: number) => number,
  scaleX = 1,
  scaleY = 1,
  scaleZ = 1
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, tubSegs, 0.05, radSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ringVerts = radSegs + 1;
  const center = new THREE.Vector3();
  for (let i = 0; i <= tubSegs; i++) {
    const t = i / tubSegs;
    curve.getPointAt(t, center);
    const r = Math.max(0.002, radiusAt(t));
    const s = r / 0.05;
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      const dx = (pos.getX(idx) - center.x) * s * scaleX;
      const dy = (pos.getY(idx) - center.y) * s * scaleY;
      const dz = (pos.getZ(idx) - center.z) * s * scaleZ;
      pos.setXYZ(idx, center.x + dx, center.y + dy, center.z + dz);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Character-for-character matching vertex transform used by BOTH the invisible
 * depth prepass AND the translucent frosted-crystal surface shader.
 * Using identical `projectionMatrix * modelViewMatrix * vec4(position, 1.0)`
 * guarantees 100.000% ZERO z-fighting / ZERO black flickering patches on every GPU!
 */
const STAG_ICE_VERT = `
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vWorldY;
  varying vec3 vWorldPos;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldY = worldPos.y;
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

function createStagDepthPrepassMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: `
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      void main() {
        gl_FragColor = vec4(0.0);
      }
    `,
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
    depthFunc: THREE.LessEqualDepth,
    side: THREE.FrontSide,
  });
}

/**
 * Luminous pearlescent frosted-crystal ice shader!
 * Paired with the matching-vertex-shader depth prepass + polygonOffset:
 * - ZERO black z-fighting speckles or flickering when rotating!
 * - ZERO exposed X-ray internal joint rings or ghost double-outlines!
 * - Soft luminous moonstone-ice blue fading seamlessly to glowing snow-white rims & hooves!
 */
function createUnifiedFrostedIceMaterial(
  coreHex: string,
  midHex: string,
  rimHex: string,
  frostTipHex: string,
  minOpacity: number,
  maxOpacity: number,
  fresnelPower: number,
  frostFadeHeight: number,
  useModelYForTip = true,
  facetStrength = 0.12
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreHex) },
      uMidColor: { value: new THREE.Color(midHex) },
      uRimColor: { value: new THREE.Color(rimHex) },
      uFrostTipColor: { value: new THREE.Color(frostTipHex) },
      uMinOpacity: { value: minOpacity },
      uMaxOpacity: { value: maxOpacity },
      uFresnelPower: { value: fresnelPower },
      uFrostFadeHeight: { value: frostFadeHeight },
      uBaseY: { value: 0 },
      uUseTipGradient: { value: useModelYForTip ? 1.0 : 0.0 },
      uFacetStrength: { value: facetStrength },
    },
    vertexShader: STAG_ICE_VERT,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uMidColor;
      uniform vec3 uRimColor;
      uniform vec3 uFrostTipColor;
      uniform float uMinOpacity;
      uniform float uMaxOpacity;
      uniform float uFresnelPower;
      uniform float uFrostFadeHeight;
      uniform float uBaseY;
      uniform float uUseTipGradient;
      uniform float uFacetStrength;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying float vWorldY;
      varying vec3 vWorldPos;
      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, uFresnelPower);

        // Sculptural studio wrap light so shoulders, chest keel & haunches read crisply!
        vec3 L1 = normalize(vec3(0.45, 0.78, 0.42));
        vec3 L2 = normalize(vec3(-0.6, 0.25, -0.5));
        float key = max(dot(N, L1), 0.0);
        float backFill = max(dot(N, L2), 0.0);
        float softLit = 0.68 + key * 0.34 + backFill * 0.16;

        // Subtle crystalline aurora shimmer & carved ice micro-sparkle
        float aurora = 0.5 + 0.5 * sin(vWorldPos.y * 5.6 + vWorldPos.z * 2.8 - uTime * 1.4);
        float facetA = abs(sin((vWorldPos.x * 16.0 + vWorldPos.y * 12.0 + vWorldPos.z * 14.0)));
        float facetB = abs(cos((vWorldPos.z * 18.0 - vWorldPos.y * 15.0 + vWorldPos.x * 9.0)));
        float sparkle = pow(facetA * facetB, 6.0) * (0.65 + 0.35 * sin(uTime * 2.8 + vWorldPos.z * 10.0));

        vec3 irisTint = vec3(0.84, 0.90, 1.00);
        vec3 col = mix(uCoreColor * softLit, uMidColor, smoothstep(0.0, 0.60, fresnel) * 0.85 + aurora * 0.16);
        col = mix(col, irisTint, aurora * 0.12 * (1.0 - fresnel * 0.5));
        col += vec3(0.95, 0.99, 1.0) * sparkle * uFacetStrength;
        col = mix(col, uRimColor, smoothstep(0.28, 0.92, fresnel));

        // Crisp specular ice highlight dot
        vec3 H = normalize(L1 + V);
        float spec = pow(max(dot(N, H), 0.0), 42.0) * 0.38;
        col += vec3(1.0) * spec;

        // Seamless snowy frost glow blending smoothly down toward hooves (ZERO sharp seam!)
        float footGlow = uUseTipGradient * (1.0 - smoothstep(0.0, uFrostFadeHeight, vWorldY - uBaseY));
        col = mix(col, uFrostTipColor, footGlow * 0.55);

        // Rich frosted-crystal opacity so harsh ground/road lines NEVER slice awkwardly through torso!
        float alpha = mix(uMinOpacity, uMaxOpacity, clamp(fresnel * 1.15 + footGlow * 0.16, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    depthFunc: THREE.LessEqualDepth,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
  });
}

// Anatomical station profile of a proud royal stag barrel (single seamless loft — ZERO balloon caps!)
interface StagBodyStation {
  z: number;
  yTop: number;
  yBot: number;
  halfW: number;
}

const STAG_TORSO_STATIONS: StagBodyStation[] = [
  { z: -0.460, yTop: 0.600, yBot: 0.562, halfW: 0.006 }, // smooth closed rump pole
  { z: -0.425, yTop: 0.654, yBot: 0.502, halfW: 0.094 }, // full rounded sloped croup
  { z: -0.350, yTop: 0.684, yBot: 0.462, halfW: 0.134 }, // healthy rounded hip
  { z: -0.250, yTop: 0.692, yBot: 0.448, halfW: 0.144 }, // full strong haunch
  { z: -0.135, yTop: 0.682, yBot: 0.448, halfW: 0.134 }, // healthy sleek waist (NOT starving!)
  { z: -0.015, yTop: 0.680, yBot: 0.426, halfW: 0.136 }, // well-fed graceful barrel
  { z: 0.125, yTop: 0.698, yBot: 0.405, halfW: 0.146 }, // deep proud ribcage
  { z: 0.250, yTop: 0.716, yBot: 0.406, halfW: 0.142 }, // noble withers & full chest
  { z: 0.345, yTop: 0.694, yBot: 0.448, halfW: 0.112 }, // smooth rounded breast
  { z: 0.402, yTop: 0.652, yBot: 0.514, halfW: 0.068 }, // sleek chest front
  { z: 0.428, yTop: 0.614, yBot: 0.568, halfW: 0.006 }, // smooth closed sternum pole
];

function sampleStagStation(t: number): StagBodyStation {
  const n = STAG_TORSO_STATIONS.length - 1;
  const f = THREE.MathUtils.clamp(t, 0, 1) * n;
  const i0 = Math.min(n - 1, Math.floor(f));
  const i1 = i0 + 1;
  const u = f - i0;
  // Smoothstep blend for silky organic curvature
  const s = u * u * (3 - 2 * u);
  const a = STAG_TORSO_STATIONS[i0];
  const b = STAG_TORSO_STATIONS[i1];
  return {
    z: THREE.MathUtils.lerp(a.z, b.z, u),
    yTop: THREE.MathUtils.lerp(a.yTop, b.yTop, s),
    yBot: THREE.MathUtils.lerp(a.yBot, b.yBot, s),
    halfW: THREE.MathUtils.lerp(a.halfW, b.halfW, s),
  };
}

function evalStagBodyPoint(t: number, angle: number, inflate = 0): THREE.Vector3 {
  const st = sampleStagStation(t);
  const cy = (st.yTop + st.yBot) * 0.5;
  const halfH = (st.yTop - st.yBot) * 0.5 + inflate;
  const hw = st.halfW + inflate;
  const sx = Math.cos(angle); // -1..+1 side
  const sy = Math.sin(angle); // +1 top spine, -1 bottom belly
  // Athletic deer cross-section: slight tapered chest/belly keel underneath, gently flat-rounded back on top
  const keelPinch = sy < 0 ? 0.80 + 0.20 * (1 + sy) : 1.0 - 0.06 * sy;
  const backSoft = sy > 0 ? Math.pow(sy, 0.90) : -Math.pow(-sy, 1.06);
  return new THREE.Vector3(sx * hw * keelPinch, cy + backSoft * halfH, st.z);
}

function createSculptedStagTorsoGeo(): THREE.BufferGeometry {
  const zSegs = 46;
  const rSegs = 30;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= zSegs; i++) {
    const t = i / zSegs;
    for (let j = 0; j <= rSegs; j++) {
      const ang = (j / rSegs) * Math.PI * 2;
      const p = evalStagBodyPoint(t, ang, 0);
      positions.push(p.x, p.y, p.z);
    }
  }
  const stride = rSegs + 1;
  for (let i = 0; i < zSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      // Right-handed outward normals (+Z forward, CCW around +Z)
      indices.push(a, d, b);
      indices.push(d, c, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Draped royal winter saddle blanket contoured mathematically to hug the exact sculpted stag back & flanks!
 */
function createSaddleBlanketGeo(
  tStart: number,
  tEnd: number,
  angleSpanHalf: number,
  inflate: number,
  thickness: number
): THREE.BufferGeometry {
  const zSegs = 18;
  const aSegs = 22;
  const topVerts: number[] = [];
  const botVerts: number[] = [];
  const centerIdxOffset = (zSegs + 1) * (aSegs + 1);

  for (let i = 0; i <= zSegs; i++) {
    const u = i / zSegs;
    const t = THREE.MathUtils.lerp(tStart, tEnd, u);
    // Subtle graceful scalloped side drape longer in middle, gently rounded at corners
    const edgeRound = Math.sin(u * Math.PI);
    const localSpan = angleSpanHalf * (0.72 + 0.28 * edgeRound);
    for (let j = 0; j <= aSegs; j++) {
      const v = j / aSegs;
      const ang = Math.PI * 0.5 + (v - 0.5) * 2.0 * localSpan;
      const pOut = evalStagBodyPoint(t, ang, inflate + thickness);
      const pIn = evalStagBodyPoint(t, ang, inflate);
      topVerts.push(pOut.x, pOut.y, pOut.z);
      botVerts.push(pIn.x, pIn.y, pIn.z);
    }
  }

  const positions = [...topVerts, ...botVerts];
  const indices: number[] = [];
  const stride = aSegs + 1;
  for (let i = 0; i < zSegs; i++) {
    for (let j = 0; j < aSegs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      // Outer surface
      indices.push(a, d, b);
      indices.push(d, c, b);
      // Inner surface (reversed)
      const ai = a + centerIdxOffset;
      const bi = b + centerIdxOffset;
      const ci = c + centerIdxOffset;
      const di = d + centerIdxOffset;
      indices.push(ai, bi, di);
      indices.push(di, bi, ci);
    }
  }
  // Stitch front, back, left & right perimeter rims for solid 3D blanket thickness!
  for (let j = 0; j < aSegs; j++) {
    const t0 = j;
    const t1 = j + 1;
    indices.push(t0, t0 + centerIdxOffset, t1);
    indices.push(t1, t0 + centerIdxOffset, t1 + centerIdxOffset);
    const b0 = zSegs * stride + j;
    const b1 = b0 + 1;
    indices.push(b0, b1, b0 + centerIdxOffset);
    indices.push(b1, b1 + centerIdxOffset, b0 + centerIdxOffset);
  }
  for (let i = 0; i < zSegs; i++) {
    const l0 = i * stride;
    const l1 = (i + 1) * stride;
    indices.push(l0, l1, l0 + centerIdxOffset);
    indices.push(l1, l1 + centerIdxOffset, l0 + centerIdxOffset);
    const r0 = i * stride + aSegs;
    const r1 = (i + 1) * stride + aSegs;
    indices.push(r0, r0 + centerIdxOffset, r1);
    indices.push(r1, r0 + centerIdxOffset, r1 + centerIdxOffset);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Grand majestic proportions (1.32x larger for heroic chibi-rider silhouette!)
const STAG_SCALE = 1.32;

/**
 * Tier S Translucent Frosted-Crystal Mount: Tuần Lộc Mùa Đông (12,000 xu)!
 * Artisan sculpted edition:
 * - ONE single seamless sculpted athletic stag torso loft (ZERO balloon caps, ZERO seam rings!)
 * - High proud chest sloping smoothly into a lean tucked deer loin & curved athletic haunches
 * - Broad-to-slender sculpted upper forelegs & muscular thighs (NO thin straws stuck into a balloon!)
 * - Draped royal winter saddle blanket contoured directly onto the back + silver piping & front star crest
 * - Noble sculpted deer head, almond glowing eyes, delicate leaf ears & 5-tine royal ice crown antlers
 * - Rich frosted-crystal shader (higher core opacity + faceted aurora sparkle) & zero z-fighting flicker!
 */
export function buildWinterStag3D(
  _spec: MountSpec,
  maxAnisotropy = 4,
  _enableShadows = true
): MountRig3D {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  // Matching-shader depth prepass eliminates X-ray bones AND guarantees ZERO z-fighting!
  const depthPrepassMat = trackMat(createStagDepthPrepassMaterial());

  // Carved frosted glacier-ice shader (0.91..0.99 lush crystal look — zero raw fences cutting through belly!)
  const iceBodyMat = trackMat(
    createUnifiedFrostedIceMaterial(
      '#84CAFA', // bright luminous frosted glacier sky-blue core
      '#CAECFF', // soft crystal aqua midtone
      '#FFFFFF', // crisp glowing snow-white Fresnel rim
      '#F4FBFF', // seamless frosty snow glow fading to hooves
      0.91, // lush carved frosted-ice translucency without jarring background bleed
      0.99, // crisp glowing crystal edges
      1.60,
      0.46 * STAG_SCALE,
      true,
      0.18
    )
  ) as THREE.ShaderMaterial;

  // Brighter pearl-crystal accent for royal crown antlers, inner ears, hooves & delicate tail
  const iceCrownMat = trackMat(
    createUnifiedFrostedIceMaterial(
      '#BEE8FF',
      '#E8F8FF',
      '#FFFFFF',
      '#FFFFFF',
      0.93,
      0.99,
      1.35,
      0.0,
      false,
      0.22
    )
  ) as THREE.ShaderMaterial;

  // Royal sapphire-frost draped saddle blanket (luxury contrast against pale crystal body!)
  const saddleMat = trackMat(
    createUnifiedFrostedIceMaterial(
      '#2B62B8',
      '#5FA8F0',
      '#E8F7FF',
      '#E8F7FF',
      0.94,
      0.99,
      1.55,
      0.0,
      false,
      0.10
    )
  ) as THREE.ShaderMaterial;

  const eyeGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.96,
    })
  );
  const eyeIrisMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#2F79C8',
      transparent: true,
      opacity: 0.94,
    })
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F4FAFF',
      emissive: '#A8DEFF',
      emissiveIntensity: 0.62,
      roughness: 0.18,
      metalness: 0.68,
    })
  );
  const frostAuraMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: trackTex(createFrostAuraTexture(maxAnisotropy)),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );

  // Clean zero-flicker ice mesh helper: depth prepass (renderOrder 1) -> crystal surface (renderOrder 2)
  const addIceMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    surfaceMat: THREE.Material,
    pos?: [number, number, number],
    rot?: [number, number, number],
    scl?: [number, number, number]
  ): THREE.Group => {
    const g = new THREE.Group();
    if (pos) g.position.set(pos[0], pos[1], pos[2]);
    if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
    if (scl) g.scale.set(scl[0], scl[1], scl[2]);
    const depthMesh = new THREE.Mesh(geo, depthPrepassMat);
    depthMesh.renderOrder = 1;
    const visMesh = new THREE.Mesh(geo, surfaceMat);
    visMesh.renderOrder = 2;
    g.add(depthMesh, visMesh);
    parent.add(g);
    return g;
  };

  const root = new THREE.Group();
  const scaleGroup = new THREE.Group();
  scaleGroup.scale.setScalar(STAG_SCALE);
  root.add(scaleGroup);

  const bodyGroup = new THREE.Group();
  scaleGroup.add(bodyGroup);

  // --- 1. Ground Frost Mandala Halo ---
  const frostAura = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.86, 1.86)),
    frostAuraMat
  );
  frostAura.rotation.x = -Math.PI * 0.5;
  frostAura.position.set(0, 0.012, 0.02);
  frostAura.renderOrder = 1;
  scaleGroup.add(frostAura);

  // --- 2. SINGLE Seamless Sculpted Athletic Stag Torso (ZERO seam rings, ZERO balloon caps!) ---
  const torsoGeo = trackGeo(createSculptedStagTorsoGeo());
  addIceMesh(bodyGroup, torsoGeo, iceBodyMat);

  // Graceful short diamond-tapered snowy deer tail tucked smoothly at the sloped croup
  const tailGeo = trackGeo(
    createTaperedTube(
      [
        new THREE.Vector3(0, 0.605, -0.410),
        new THREE.Vector3(0, 0.562, -0.458),
        new THREE.Vector3(0, 0.510, -0.482),
      ],
      12,
      10,
      (t) => Math.sin(Math.pow(t, 0.55) * Math.PI) * 0.038 + 0.005,
      0.76,
      1.0
    )
  );
  addIceMesh(bodyGroup, tailGeo, iceCrownMat);

  // --- 3. Draped Contoured Royal Winter Saddle Blanket + Silver Trim Piping & Corner Tassels ---
  const blanketGeo = trackGeo(createSaddleBlanketGeo(0.35, 0.68, Math.PI * 0.30, 0.003, 0.011));
  addIceMesh(bodyGroup, blanketGeo, saddleMat);

  // Crisp silver-frost trim piping hugging the blanket's front, back & side scalloped borders
  const buildBlanketEdgeTrim = (pts: THREE.Vector3[], radius = 0.0055) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const m = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 22, radius, 8, false)), trimMat);
    m.renderOrder = 3;
    bodyGroup.add(m);
  };
  const backRimPts: THREE.Vector3[] = [];
  const frontRimPts: THREE.Vector3[] = [];
  for (let j = 0; j <= 16; j++) {
    const v = j / 16;
    const ang = Math.PI * 0.5 + (v - 0.5) * 2.0 * (Math.PI * 0.30 * 0.72);
    backRimPts.push(evalStagBodyPoint(0.35, ang, 0.012));
    frontRimPts.push(evalStagBodyPoint(0.68, ang, 0.012));
  }
  buildBlanketEdgeTrim(backRimPts, 0.0058);
  buildBlanketEdgeTrim(frontRimPts, 0.0058);

  for (const sideSign of [-1, 1] as const) {
    const sideRimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const t = THREE.MathUtils.lerp(0.35, 0.68, u);
      const localSpan = Math.PI * 0.30 * (0.72 + 0.28 * Math.sin(u * Math.PI));
      const ang = Math.PI * 0.5 + sideSign * localSpan;
      sideRimPts.push(evalStagBodyPoint(t, ang, 0.012));
    }
    buildBlanketEdgeTrim(sideRimPts, 0.0058);

    // Subtle gleaming crystal diamond charm at the midpoint of each draped flank!
    const charmPt = evalStagBodyPoint(0.515, Math.PI * 0.5 + sideSign * Math.PI * 0.30, 0.016);
    const charm = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.018, 0)), eyeGlowMat);
    charm.position.copy(charmPt);
    charm.scale.set(0.45, 1.25, 0.85);
    charm.renderOrder = 4;
    bodyGroup.add(charm);
  }

  // Ornate V-shaped royal breast collar (peytral) hugging the proud fuller chest!
  for (const sx of [-1, 1] as const) {
    const chestCurve = new THREE.CatmullRomCurve3([
      evalStagBodyPoint(0.68, Math.PI * 0.5 + sx * Math.PI * 0.22, 0.012),
      evalStagBodyPoint(0.84, Math.PI * 0.5 + sx * Math.PI * 0.32, 0.011),
      new THREE.Vector3(sx * 0.024, 0.562, 0.415),
    ]);
    const strap = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(chestCurve, 16, 0.0065, 8, false)), trimMat);
    strap.renderOrder = 3;
    bodyGroup.add(strap);
  }
  // Faceted gleaming ice-star emblem right on the front breastbone!
  const chestStarGrp = new THREE.Group();
  chestStarGrp.position.set(0, 0.562, 0.422);
  const starCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.028, 0)), eyeGlowMat);
  starCore.scale.set(0.82, 1.28, 0.44);
  starCore.renderOrder = 4;
  chestStarGrp.add(starCore);
  bodyGroup.add(chestStarGrp);

  // --- 4. Sleek Graceful Arched Neck ---
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.625, 0.255);
  bodyGroup.add(neckPivot);

  const neckGeo = trackGeo(
    createTaperedTube(
      [
        new THREE.Vector3(0, -0.105, -0.035),
        new THREE.Vector3(0, 0.085, 0.048),
        new THREE.Vector3(0, 0.295, 0.106),
        new THREE.Vector3(0, 0.475, 0.118),
      ],
      28,
      22,
      (t) => THREE.MathUtils.lerp(0.136, 0.058, Math.pow(t, 0.72)),
      0.80,
      1.08
    )
  );
  addIceMesh(neckPivot, neckGeo, iceBodyMat);

  // Subtle glowing royal choker near base of neck
  const collarRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.088, 0.0055, 8, 26)),
    trimMat
  );
  collarRing.position.set(0, 0.165, 0.070);
  collarRing.rotation.x = Math.PI * 0.5 + 0.35;
  collarRing.scale.set(0.84, 1.12, 1.0);
  collarRing.renderOrder = 3;
  neckPivot.add(collarRing);

  const pendant = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.018, 0)),
    eyeGlowMat
  );
  pendant.position.set(0, 0.120, 0.162);
  pendant.scale.set(0.78, 1.32, 0.50);
  pendant.renderOrder = 4;
  neckPivot.add(pendant);

  // --- 5. Noble Sculpted Deer Head (rounded cranium, gentle muzzle, almond eyes, forehead gem!) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.485, 0.120);
  neckPivot.add(headPivot);

  // Tiny luminous forehead star-gem crowning the brow between antlers!
  const browGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.016, 0)), eyeGlowMat);
  browGem.position.set(0, 0.068, 0.062);
  browGem.scale.set(0.72, 1.25, 0.48);
  browGem.renderOrder = 4;
  headPivot.add(browGem);

  // Smooth noble rounded cranium blending cleanly from top of neck
  const craniumGeo = trackGeo(new THREE.SphereGeometry(0.082, 22, 18));
  addIceMesh(headPivot, craniumGeo, iceBodyMat, [0, 0.022, 0.012], [0.16, 0, 0], [0.84, 0.90, 1.12]);

  // Soft sculpted cheeks tapering smoothly into a gentle deer muzzle (NOT a pointy beak!)
  const muzzleGeo = trackGeo(
    createTaperedTube(
      [
        new THREE.Vector3(0, 0.020, 0.005),
        new THREE.Vector3(0, 0.008, 0.082),
        new THREE.Vector3(0, -0.012, 0.150),
        new THREE.Vector3(0, -0.020, 0.188),
      ],
      20,
      18,
      (t) => {
        if (t < 0.35) return THREE.MathUtils.lerp(0.068, 0.052, t / 0.35);
        if (t < 0.80) return THREE.MathUtils.lerp(0.052, 0.036, (t - 0.35) / 0.45);
        return THREE.MathUtils.lerp(0.036, 0.027, (t - 0.80) / 0.20);
      },
      0.86,
      0.92
    )
  );
  addIceMesh(headPivot, muzzleGeo, iceBodyMat);

  // Soft rounded nose tip (delicate pearl-frost deer nose!)
  const noseGeo = trackGeo(new THREE.SphereGeometry(0.027, 14, 12));
  addIceMesh(headPivot, noseGeo, iceCrownMat, [0, -0.019, 0.194], [0, 0, 0], [0.95, 0.78, 0.88]);

  // Gentle lower jaw/chin curve for unmistakable natural deer profile
  const jawGeo = trackGeo(new THREE.SphereGeometry(0.044, 14, 12));
  addIceMesh(headPivot, jawGeo, iceBodyMat, [0, -0.018, 0.038], [0.22, 0, 0], [0.96, 0.68, 1.32]);

  // Expressive noble almond eyes (soft blue iris + bright ice catchlight!)
  const eyeOuterGeo = trackGeo(new THREE.SphereGeometry(0.0155, 12, 10));
  const eyeCatchGeo = trackGeo(new THREE.SphereGeometry(0.0085, 8, 8));
  for (const sx of [-1, 1] as const) {
    const eye = new THREE.Mesh(eyeOuterGeo, eyeIrisMat);
    eye.position.set(sx * 0.056, 0.030, 0.046);
    eye.scale.set(0.55, 0.82, 1.15);
    eye.rotation.y = sx * 0.26;
    eye.renderOrder = 3;
    headPivot.add(eye);

    const catchlight = new THREE.Mesh(eyeCatchGeo, eyeGlowMat);
    catchlight.position.set(sx * 0.062, 0.034, 0.054);
    catchlight.renderOrder = 4;
    headPivot.add(catchlight);
  }

  // Graceful leaf-shaped deer ears sweeping cleanly outward & back (NO fat ball bases!)
  const earGeo = trackGeo(
    createTaperedTube(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.058, 0.052, -0.025),
        new THREE.Vector3(0.112, 0.102, -0.050),
      ],
      14,
      12,
      (t) => Math.sin(Math.pow(t, 0.58) * Math.PI) * 0.028 + 0.003,
      0.56,
      1.05
    )
  );
  for (const sx of [-1, 1] as const) {
    const eGrp = new THREE.Group();
    eGrp.position.set(sx * 0.048, 0.068, -0.036);
    if (sx === -1) eGrp.scale.x = -1;
    addIceMesh(eGrp, earGeo, iceCrownMat);
    headPivot.add(eGrp);
  }

  // --- Towering Royal 5-Tine Symmetric Crown Antlers (clean sweeping silhouette!) ---
  const buildSpectralAntler = (side: -1 | 1): THREE.Group => {
    const ag = new THREE.Group();
    const addIceBranch = (
      pts: Array<[number, number, number]>,
      r0: number,
      r1: number,
      segs = 20
    ) => {
      const vecs = pts.map(([x, y, z]) => new THREE.Vector3(x * side, y, z));
      const bGeo = trackGeo(
        createTaperedTube(vecs, segs, 10, (t) => THREE.MathUtils.lerp(r0, r1, Math.pow(t, 0.82)))
      );
      addIceMesh(ag, bGeo, iceCrownMat);
    };

    // Main sweeping royal beam rising outward, back, and high
    addIceBranch(
      [
        [0.0, -0.015, 0.0],
        [0.055, 0.12, -0.03],
        [0.165, 0.25, -0.10],
        [0.275, 0.39, -0.19],
        [0.325, 0.54, -0.26],
        [0.275, 0.68, -0.30],
      ],
      0.020,
      0.004,
      26
    );
    // Forward curving brow tine
    addIceBranch(
      [
        [0.028, 0.065, -0.01],
        [0.058, 0.145, 0.085],
        [0.052, 0.235, 0.135],
      ],
      0.013,
      0.0035,
      14
    );
    // Rising inner mid tine
    addIceBranch(
      [
        [0.135, 0.215, -0.08],
        [0.185, 0.335, -0.02],
        [0.175, 0.455, 0.00],
      ],
      0.013,
      0.0035,
      14
    );
    // Tall soaring royal crown tine
    addIceBranch(
      [
        [0.225, 0.325, -0.145],
        [0.225, 0.475, -0.115],
        [0.185, 0.625, -0.125],
      ],
      0.013,
      0.0035,
      16
    );
    // Outer sweeping fork tine
    addIceBranch(
      [
        [0.288, 0.44, -0.215],
        [0.385, 0.525, -0.245],
        [0.425, 0.625, -0.285],
      ],
      0.011,
      0.0032,
      14
    );
    return ag;
  };
  for (const sx of [-1, 1] as const) {
    const antler = buildSpectralAntler(sx);
    // Nested smoothly INSIDE the top of the cranium (zero floating ball sockets!)
    antler.position.set(sx * 0.036, 0.072, -0.006);
    antler.rotation.x = 0.06;
    antler.rotation.z = -sx * 0.05;
    headPivot.add(antler);
  }

  // --- 6. Smooth Rounded Organic Stag Legs (NO flat razor wedges, flush grounded at y = 0.000!) ---
  interface StagLegRig {
    hip: THREE.Group;
    knee: THREE.Group;
    isFront: boolean;
    side: -1 | 1;
  }
  const legs: StagLegRig[] = [];
  const jointCapGeo = trackGeo(new THREE.SphereGeometry(0.030, 14, 12));

  const createLeg = (isFront: boolean, side: -1 | 1): StagLegRig => {
    const hip = new THREE.Group();
    hip.position.set(
      side * (isFront ? 0.088 : 0.092),
      isFront ? 0.505 : 0.540,
      isFront ? 0.220 : -0.265
    );
    bodyGroup.add(hip);

    if (isFront) {
      // Smooth domed shoulder/upper foreleg tapering gently inside chest (ZERO flat cut edge!)
      const upperGeo = trackGeo(
        createTaperedTube(
          [
            new THREE.Vector3(-0.012 * side, 0.105, -0.015),
            new THREE.Vector3(0.0, 0.020, -0.004),
            new THREE.Vector3(0.004 * side, -0.100, 0.004),
            new THREE.Vector3(0.004 * side, -0.220, 0.010),
          ],
          20,
          16,
          (t) => {
            // Rounded top dome swells smoothly out of torso, tapers cleanly to knee
            if (t < 0.22) return THREE.MathUtils.lerp(0.016, 0.068, Math.sin((t / 0.22) * Math.PI * 0.5));
            return THREE.MathUtils.lerp(0.068, 0.028, Math.pow((t - 0.22) / 0.78, 0.85));
          },
          0.86,
          1.0,
          1.12
        )
      );
      addIceMesh(hip, upperGeo, iceBodyMat);

      const knee = new THREE.Group();
      knee.position.set(0.004 * side, -0.220, 0.010);
      hip.add(knee);

      addIceMesh(knee, jointCapGeo, iceBodyMat, [0, 0, 0], [0, 0, 0], [0.92, 0.96, 1.02]);

      const lowerGeo = trackGeo(
        createTaperedTube(
          [
            new THREE.Vector3(0, 0.0, 0),
            new THREE.Vector3(0, -0.125, -0.005),
            new THREE.Vector3(0, -0.228, 0.006),
            new THREE.Vector3(0, -0.268, 0.018),
          ],
          16,
          14,
          (t) => {
            if (t < 0.78) return THREE.MathUtils.lerp(0.027, 0.022, t / 0.78);
            return THREE.MathUtils.lerp(0.022, 0.032, (t - 0.78) / 0.22);
          },
          0.92,
          1.0,
          1.06
        )
      );
      addIceMesh(knee, lowerGeo, iceBodyMat);

      // Flush sculpted front hoof: 0.505 - 0.220 - (0.267 + 0.018) = 0.000
      const hoofGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.033, 0.036, 14));
      addIceMesh(knee, hoofGeo, iceCrownMat, [0, -0.267, 0.020]);

      return { hip, knee, isFront, side };
    } else {
      // Smooth rounded muscular haunch/thigh dome blending naturally into hip (ZERO flat wedge!)
      const thighGeo = trackGeo(
        createTaperedTube(
          [
            new THREE.Vector3(-0.014 * side, 0.088, 0.020),
            new THREE.Vector3(0.0, -0.006, -0.006),
            new THREE.Vector3(0.004 * side, -0.125, -0.044),
            new THREE.Vector3(0.004 * side, -0.255, -0.078),
          ],
          20,
          16,
          (t) => {
            if (t < 0.24) return THREE.MathUtils.lerp(0.018, 0.084, Math.sin((t / 0.24) * Math.PI * 0.5));
            return THREE.MathUtils.lerp(0.084, 0.030, Math.pow((t - 0.24) / 0.76, 0.82));
          },
          0.86,
          1.0,
          1.16
        )
      );
      addIceMesh(hip, thighGeo, iceBodyMat);

      const knee = new THREE.Group();
      knee.position.set(0.004 * side, -0.255, -0.078);
      hip.add(knee);

      addIceMesh(knee, jointCapGeo, iceBodyMat, [0, 0, 0], [0, 0, 0], [0.92, 0.98, 1.06]);

      const hockGeo = trackGeo(
        createTaperedTube(
          [
            new THREE.Vector3(0, 0.0, 0),
            new THREE.Vector3(0, -0.128, 0.022),
            new THREE.Vector3(0, -0.228, 0.038),
            new THREE.Vector3(0, -0.268, 0.052),
          ],
          16,
          14,
          (t) => {
            if (t < 0.78) return THREE.MathUtils.lerp(0.029, 0.022, t / 0.78);
            return THREE.MathUtils.lerp(0.022, 0.033, (t - 0.78) / 0.22);
          },
          0.92,
          1.0,
          1.06
        )
      );
      addIceMesh(knee, hockGeo, iceBodyMat);

      // Flush sculpted rear hoof: 0.540 - 0.255 - (0.267 + 0.018) = 0.000
      const hoofGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.033, 0.036, 14));
      addIceMesh(knee, hoofGeo, iceCrownMat, [0, -0.267, 0.054]);

      return { hip, knee, isFront, side };
    }
  };

  legs.push(
    createLeg(true, -1),
    createLeg(true, 1),
    createLeg(false, -1),
    createLeg(false, 1)
  );

  // --- 7. Soft Twinkling 6-Point Snowflake Sprites ---
  const flakeCount = 34;
  const flakeTex = trackTex(createSnowflakeSpriteTexture());
  const flakePositions = new Float32Array(flakeCount * 3);
  const flakeGeo = trackGeo(new THREE.BufferGeometry());
  flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePositions, 3));
  const flakeMat = trackMat(
    new THREE.PointsMaterial({
      map: flakeTex,
      size: 0.13,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.90,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const flakesPoints = new THREE.Points(flakeGeo, flakeMat);
  flakesPoints.frustumCulled = false;
  flakesPoints.renderOrder = 4;
  scaleGroup.add(flakesPoints);

  const flakeSeeds = Array.from({ length: flakeCount }, (_, i) => ({
    angle: (i / flakeCount) * Math.PI * 2 + (i % 5) * 0.41,
    radius: 0.44 + (i % 7) * 0.14,
    height: 0.14 + ((i * 0.31) % 2.05),
    speed: 0.28 + (i % 4) * 0.10,
    fallSpeed: 0.17 + (i % 5) * 0.045,
  }));

  const updateAnimation = (elapsed: number, speedRatio: number, steerTilt: number) => {
    iceBodyMat.uniforms.uTime.value = elapsed;
    iceBodyMat.uniforms.uBaseY.value = root.position.y;
    iceCrownMat.uniforms.uTime.value = elapsed;
    saddleMat.uniforms.uTime.value = elapsed;

    const motion = evalStagMotion(elapsed, speedRatio, steerTilt);
    bodyGroup.position.set(0, motion.y / STAG_SCALE, 0);
    bodyGroup.rotation.set(motion.pitch, 0, motion.roll);

    const amp = THREE.MathUtils.clamp(speedRatio, 0, 1);
    const stride = elapsed * 7.2;

    neckPivot.rotation.x =
      amp < 0.05
        ? Math.sin(elapsed * 1.7) * 0.018
        : 0.05 + Math.sin(stride - 0.7) * 0.052 * amp;
    headPivot.rotation.set(
      amp < 0.05
        ? -0.02 + Math.sin(elapsed * 1.5 + 0.4) * 0.016
        : -0.04 + Math.cos(stride - 0.4) * 0.032 * amp,
      steerTilt * 0.32 + (amp < 0.05 ? Math.sin(elapsed * 0.65) * 0.05 : 0),
      0
    );

    // Anatomically accurate natural diagonal deer trot!
    for (const l of legs) {
      if (amp < 0.05) {
        l.hip.rotation.x = 0;
        l.knee.rotation.x = 0;
      } else {
        const isDiagA = (l.isFront && l.side === -1) || (!l.isFront && l.side === 1);
        const phase = stride + (isDiagA ? 0 : Math.PI);
        const swing = Math.sin(phase);
        const lift = Math.max(0, Math.cos(phase));
        if (l.isFront) {
          l.hip.rotation.x = -swing * 0.36 * amp;
          l.knee.rotation.x = lift * 0.58 * amp;
        } else {
          l.hip.rotation.x = -swing * 0.32 * amp;
          l.knee.rotation.x = -lift * 0.44 * amp;
        }
      }
    }

    frostAura.rotation.z = -elapsed * 0.26;
    const auraPulse = 0.96 + Math.sin(elapsed * 2.2) * 0.04 + amp * 0.10;
    frostAura.scale.setScalar(auraPulse);
    frostAuraMat.opacity = 0.58 + Math.sin(elapsed * 2.2) * 0.08 + amp * 0.14;

    const posArr = flakeGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < flakeCount; i++) {
      const f = flakeSeeds[i];
      const ang = f.angle + elapsed * f.speed;
      const yCycle = ((f.height - elapsed * f.fallSpeed) % 2.1 + 2.1) % 2.1 + 0.12;
      const driftBack = -amp * 0.36 * (0.4 + (i % 3) * 0.3);
      const ix = i * 3;
      posArr[ix] = Math.cos(ang) * f.radius;
      posArr[ix + 1] = yCycle;
      posArr[ix + 2] = Math.sin(ang) * f.radius * 1.15 + driftBack;
    }
    flakeGeo.attributes.position.needsUpdate = true;
  };

  updateAnimation(0, 0, 0);

  return {
    kind: 'stag',
    group: root,
    bodyGroup,
    updateAnimation,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

/**
 * Unified factory building a Vespa Scooter, Persian Flying Carpet, or Winter Stag.
 */
export function buildMount3D(
  spec: MountSpec,
  maxAnisotropy = 4,
  enableShadows = true
): MountRig3D {
  if (spec.kind === 'carpet') {
    return buildPersianCarpet3D(spec, maxAnisotropy, enableShadows);
  }
  if (spec.kind === 'stag') {
    return buildWinterStag3D(spec, maxAnisotropy, enableShadows);
  }
  return buildVespaScooter3D(spec, maxAnisotropy, enableShadows);
}

/**
 * Exact forward-leaning Vespa riding pose mathematically aligned with the refined saddle!
 *  - Pelvis sits squarely ON TOP of the shortened saddle (no brown saddle poking out the front!)
 *  - Torso leans forward toward the handlebars
 *  - Hands grip the cognac leather grips directly
 *  - Feet sit flat on the rubber footboard behind the cream apron
 */
export function applyVespaRiderPose(
  rig: MySimRig3D,
  elapsed: number,
  speedRatio = 0,
  steerTilt = 0
): void {
  const breath = Math.sin(elapsed * 2.6);
  const roadBob = speedRatio > 0.05 ? Math.sin(elapsed * 16.0) * 0.004 * speedRatio : breath * 0.002;
  const leanExtra = 0.05 * speedRatio;

  // Pelvis seated cleanly over saddle top (y = 0.415, z = -0.16) — zero saddle nose poking through hips!
  rig.hipPivot.position.set(0, 0.145 + roadBob, -0.245);
  rig.hipPivot.rotation.set(0.26 + leanExtra, 0, -steerTilt * 0.22);

  // Level head looking ahead confidently down the road
  rig.headPivot.rotation.set(
    -0.23 - leanExtra * 0.7 + breath * 0.015,
    steerTilt * 0.28 + Math.sin(elapsed * 0.9) * 0.04,
    steerTilt * 0.08
  );

  // Knees tucked cleanly behind cream apron, sneakers planted flat on footboard
  rig.leftLegPivot.rotation.set(-0.88 - leanExtra, 0.04, -0.055);
  rig.rightLegPivot.rotation.set(-0.88 - leanExtra, -0.04, 0.055);

  // Hands gripping the leather handlebar grips directly!
  const armReach = -1.52 - leanExtra * 0.45;
  const microSteer = steerTilt * 0.12;
  rig.leftArmPivot.rotation.set(armReach + microSteer, 0, -0.35);
  rig.rightArmPivot.rotation.set(armReach - microSteer, 0, 0.35);

  const flutter = speedRatio > 0.1 ? 0.18 * speedRatio + Math.sin(elapsed * 12) * 0.05 : Math.sin(elapsed * 2.4) * 0.03;
  if (rig.pigtailLeft) rig.pigtailLeft.rotation.set(flutter * 1.4, 0, flutter * 0.5);
  if (rig.pigtailRight) rig.pigtailRight.rotation.set(flutter * 1.4, 0, -flutter * 0.5);
}

// Shared scratch math helpers (zero per-frame GC allocations)
const _carpetEuler = new THREE.Euler(0, 0, 0, 'XYZ');
const _carpetAnchorVec = new THREE.Vector3();
const _carpetSeatVec = new THREE.Vector3();

/**
 * Single source of truth for the flying carpet's bob, drift, pitch & roll so the rider's
 * pelvis stays mathematically welded onto the silk medallion (identical to the tea table!).
 */
function evalCarpetMotion(
  elapsed: number,
  hoverHeight: number,
  speedRatio: number,
  steerTilt: number
): { x: number; y: number; pitch: number; roll: number } {
  const bob = Math.sin(elapsed * 2.2) * 0.052;
  const x = Math.sin(elapsed * 1.1) * 0.022 * (1 - speedRatio * 0.5);
  const pitch = Math.sin(elapsed * 1.8) * 0.028 + speedRatio * 0.058;
  const roll = Math.cos(elapsed * 1.35) * 0.022 + steerTilt * 0.62;
  return { x, y: hoverHeight + bob, pitch, roll };
}

/**
 * Regal cross-legged seated pose (`ngồi bệt`) mathematically locked onto the exact center
 * medallion surface of the Flying Persian Carpet at all bob, pitch & bank angles!
 */
export function applyCarpetRiderPose(
  rig: MySimRig3D,
  elapsed: number,
  hoverHeight: number,
  speedRatio = 0,
  steerTilt = 0
): void {
  const motion = evalCarpetMotion(elapsed, hoverHeight, speedRatio, steerTilt);
  const breath = Math.sin(elapsed * 2.1);

  // Exact rigid-body weld: keep local (0, seatLocalY, 0) in hipPivot glued to carpet medallion (0, rugTopY, -0.04)
  const seatLocalY = 0.282; // pelvis bottom ≈ 0.277, thigh bottom ≈ 0.284 inside hipPivot
  const rugTopY = 0.012; // rugH * 0.5
  _carpetEuler.set(motion.pitch, 0, motion.roll, 'XYZ');
  _carpetAnchorVec.set(0, rugTopY, -0.04).applyEuler(_carpetEuler);
  _carpetSeatVec.set(0, seatLocalY, 0).applyEuler(_carpetEuler);

  rig.hipPivot.position.set(
    motion.x + _carpetAnchorVec.x - _carpetSeatVec.x,
    motion.y + _carpetAnchorVec.y - _carpetSeatVec.y,
    _carpetAnchorVec.z - _carpetSeatVec.z
  );
  rig.hipPivot.rotation.set(motion.pitch, 0, motion.roll);

  rig.headPivot.rotation.set(-0.04 + breath * 0.02, steerTilt * 0.25 + Math.sin(elapsed * 0.9) * 0.08, 0);

  // Relaxed cross-legged pose (`ngồi bệt`) tucked flat right onto the silk medallion!
  rig.leftLegPivot.rotation.set(-Math.PI * 0.495, 0.34, -0.30);
  rig.rightLegPivot.rotation.set(-Math.PI * 0.495, -0.34, 0.30);

  // Relaxed royal hands resting lightly toward knees
  rig.leftArmPivot.rotation.set(-0.46 + breath * 0.03, 0, -0.26);
  rig.rightArmPivot.rotation.set(-0.46 + breath * 0.03, 0, 0.26);

  const flutter = speedRatio > 0.1 ? 0.24 * speedRatio + Math.sin(elapsed * 10) * 0.06 : Math.sin(elapsed * 2.2) * 0.04;
  if (rig.pigtailLeft) rig.pigtailLeft.rotation.set(flutter * 1.5, 0, flutter * 0.4);
  if (rig.pigtailRight) rig.pigtailRight.rotation.set(flutter * 1.5, 0, -flutter * 0.4);
}

/**
 * Single source of truth for the Winter Stag's graceful breathing / bounding motion
 * so the seated rider's pelvis stays seamlessly welded onto the frost saddle crest!
 */
function evalStagMotion(
  elapsed: number,
  speedRatio: number,
  steerTilt: number
): { y: number; pitch: number; roll: number } {
  const amp = THREE.MathUtils.clamp(speedRatio, 0, 1);
  if (amp < 0.05) {
    // Keep hooves firmly planted on ground while standing; gentle breathing pitch only
    return {
      y: 0,
      pitch: Math.sin(elapsed * 1.6) * 0.008,
      roll: 0,
    };
  }
  // Synchronized double-beat suspension bounce matching the diagonal trot (elapsed * 7.2)
  const stride = elapsed * 7.2;
  return {
    y: Math.abs(Math.sin(stride)) * 0.036 * amp,
    pitch: Math.cos(stride * 2.0) * 0.022 * amp,
    roll: steerTilt * 0.65,
  };
}

/**
 * Regal astride riding pose (`ngồi cưỡi trên lưng tuần lộc`) mathematically locked onto
 * the translucent frost saddle crest of Tuần Lộc Mùa Đông (scaled by STAG_SCALE = 1.36)!
 */
export function applyStagRiderPose(
  rig: MySimRig3D,
  elapsed: number,
  speedRatio = 0,
  steerTilt = 0
): void {
  const motion = evalStagMotion(elapsed, speedRatio, steerTilt);
  const amp = THREE.MathUtils.clamp(speedRatio, 0, 1);
  const breath = Math.sin(elapsed * 2.2);

  // Weld rider pelvis cleanly atop curved royal frost saddle blanket (local y = 0.694, z = -0.02)
  const seatLocalY = 0.285;
  const saddleTopY = 0.694 * STAG_SCALE;
  const saddleZ = -0.02 * STAG_SCALE;
  _carpetEuler.set(motion.pitch, 0, motion.roll, 'XYZ');
  _carpetAnchorVec.set(0, saddleTopY, saddleZ).applyEuler(_carpetEuler);
  _carpetSeatVec.set(0, seatLocalY, 0).applyEuler(_carpetEuler);

  rig.hipPivot.position.set(
    _carpetAnchorVec.x - _carpetSeatVec.x,
    motion.y + _carpetAnchorVec.y - _carpetSeatVec.y,
    _carpetAnchorVec.z - _carpetSeatVec.z
  );
  rig.hipPivot.rotation.set(motion.pitch + 0.06 + amp * 0.07, 0, motion.roll * 0.85);

  rig.headPivot.rotation.set(
    -0.05 - amp * 0.05 + breath * 0.015,
    steerTilt * 0.28 + Math.sin(elapsed * 0.85) * 0.05,
    steerTilt * 0.06
  );

  // Legs hugging the healthy well-proportioned royal saddle flanks cleanly!
  rig.leftLegPivot.rotation.set(-0.46 - amp * 0.06, 0.14, -0.46);
  rig.rightLegPivot.rotation.set(-0.46 - amp * 0.06, -0.14, 0.46);

  // Arms resting gracefully forward toward the arched neck base
  const poise = -0.66 - amp * 0.12 + breath * 0.02;
  rig.leftArmPivot.rotation.set(poise + steerTilt * 0.10, 0.08, -0.24);
  rig.rightArmPivot.rotation.set(poise - steerTilt * 0.10, -0.08, 0.24);

  const flutter = amp > 0.1 ? 0.22 * amp + Math.sin(elapsed * 11) * 0.05 : Math.sin(elapsed * 2.2) * 0.03;
  if (rig.pigtailLeft) rig.pigtailLeft.rotation.set(flutter * 1.4, 0, flutter * 0.4);
  if (rig.pigtailRight) rig.pigtailRight.rotation.set(flutter * 1.4, 0, -flutter * 0.4);
}
