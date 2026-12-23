import * as THREE from 'three';
import {
  HILL_PLATEAU_MAX_X,
  HILL_PLATEAU_MAX_Z,
  HILL_PLATEAU_MIN_X,
  HILL_PLATEAU_MIN_Z,
  HILL_PLATEAU_Y,
  HILL_STAIR_MAX_X,
  HILL_STAIR_MAX_Z,
  HILL_STAIR_MIN_X,
  HILL_STAIR_MIN_Z,
} from '../types/mysimsTown';
import {
  SharedTreeAssets,
  TreePlacement,
  populateOrganicTreeForest,
} from './mysimsTownScenic';

export interface JapaneseHillHandle {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  hillWalkDeckMeshes: THREE.Mesh[];
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  opts?: { repeatX?: number; repeatY?: number; anisotropy?: number }
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (opts?.repeatX || opts?.repeatY) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  }
  if (opts?.anisotropy) tex.anisotropy = Math.min(4, opts.anisotropy);
  return tex;
}

function createStarRosetteGeo(): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const petals = 5;
  for (let p = 0; p < petals; p++) {
    const a = (p / petals) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pa = -sa;
    const pb = ca;
    const base = positions.length / 3;
    const pts: Array<[number, number, number]> = [
      [ca * 0.015, 0, sa * 0.015],
      [ca * 0.056 + pa * 0.034, 0.012, sa * 0.056 + pb * 0.034],
      [ca * 0.09 + pa * 0.016, 0.022, sa * 0.09 + pb * 0.016],
      [ca * 0.09 - pa * 0.016, 0.022, sa * 0.09 - pb * 0.016],
      [ca * 0.056 - pa * 0.034, 0.012, sa * 0.056 - pb * 0.034],
    ];
    for (const [vx, vy, vz] of pts) positions.push(vx, vy, vz);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3, base, base + 3, base + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function createPointedLeafGeo(len = 0.14, width = 0.05): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(width, len * 0.38, 0, len);
  s.quadraticCurveTo(-width, len * 0.38, 0, 0);
  const g = new THREE.ShapeGeometry(s, 5);
  g.rotateX(-Math.PI * 0.42);
  return g;
}

function createCurvedToriiBeamGeo(
  halfSpan: number,
  height: number,
  archRise: number,
  depth: number
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const segs = 22;
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * 2 - 1;
    const x = t * halfSpan;
    const y = Math.pow(Math.abs(t), 2.35) * archRise;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const t = (i / segs) * 2 - 1;
    const x = t * (halfSpan + 0.14);
    const y = Math.pow(Math.abs(t), 2.35) * archRise + height;
    s.lineTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -depth * 0.5);
  return g;
}

function createSweptRoofGeo(
  width: number,
  halfDepth: number,
  ridgeHeight: number,
  thickness: number
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = -halfDepth + u * halfDepth;
    const y = Math.pow(u, 1.55) * ridgeHeight + thickness;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  for (let i = segs - 1; i >= 0; i--) {
    const u = i / segs;
    const x = halfDepth - u * halfDepth;
    const y = Math.pow(u, 1.55) * ridgeHeight + thickness;
    s.lineTo(x, y);
  }
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = halfDepth - u * halfDepth;
    const y = Math.pow(u, 1.55) * ridgeHeight;
    s.lineTo(x, y);
  }
  for (let i = segs - 1; i >= 0; i--) {
    const u = i / segs;
    const x = -halfDepth + u * halfDepth;
    const y = Math.pow(u, 1.55) * ridgeHeight;
    s.lineTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false });
  g.rotateY(Math.PI * 0.5);
  g.translate(-width * 0.5, 0, 0);
  const pos = g.attributes.position;
  const uvs: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    uvs.push(pos.getX(i) * 0.35, pos.getZ(i) * 0.42 + pos.getY(i) * 0.3);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

export function buildJapaneseHillDistrict(
  sharedTrees: SharedTreeAssets,
  maxAnisotropy: number,
  enableShadows: boolean,
  lowEndMode: boolean,
  tagInteractable: (
    obj: THREE.Object3D,
    kind: 'lot' | 'bench' | 'picnic' | 'landmark' | 'portal',
    id: string,
    title: string,
    subtitle: string
  ) => void
): JapaneseHillHandle {
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const hillWalkDeckMeshes: THREE.Mesh[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { geos.push(g); return g; };
  const trackMat = <T extends THREE.Material>(m: T): T => { mats.push(m); return m; };
  const trackTex = (t: THREE.CanvasTexture): THREE.CanvasTexture => { texs.push(t); return t; };

  const rnd = seededRand(992027);
  const ts = lowEndMode ? 0.5 : 1;
  const hillMidX = (HILL_STAIR_MIN_X + HILL_STAIR_MAX_X) * 0.5; // -4.8
  const plateauW = HILL_PLATEAU_MAX_X - HILL_PLATEAU_MIN_X; // 32.0
  const plateauD = HILL_PLATEAU_MAX_Z - HILL_PLATEAU_MIN_Z; // 22.3
  const plateauCX = (HILL_PLATEAU_MIN_X + HILL_PLATEAU_MAX_X) * 0.5; // -4.8
  const plateauCZ = (HILL_PLATEAU_MIN_Z + HILL_PLATEAU_MAX_Z) * 0.5; // -41.35

  // =========================================================================
  // 1. PROCEDURAL TEXTURES
  // =========================================================================
  const grassTex = trackTex(
    makeCanvasTex(Math.round(256 * ts), Math.round(256 * ts), (ctx, w, h) => {
      ctx.fillStyle = '#6FA756'; ctx.fillRect(0, 0, w, h);
      const r = seededRand(101);
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(134,188,96,0.28)' : i % 3 === 1 ? 'rgba(80,132,64,0.22)' : 'rgba(182,212,134,0.16)';
        ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 4 + r() * 11, 3 + r() * 8, r() * Math.PI, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(225,240,180,0.24)';
      for (let i = 0; i < 180; i++) ctx.fillRect(r() * w, r() * h, 2, 2);
    }, { repeatX: 8, repeatY: 5.5, anisotropy: maxAnisotropy })
  );

  const ishigakiTex = trackTex(
    makeCanvasTex(Math.round(512 * ts), Math.round(128 * ts), (ctx, w, h) => {
      ctx.fillStyle = '#565249'; ctx.fillRect(0, 0, w, h);
      const r = seededRand(202);
      const rows = 5; const rh = h / rows;
      for (let row = 0; row < rows; row++) {
        let cx = (row % 2) * -18;
        while (cx < w) {
          const bw = 36 + r() * 34;
          const shade = Math.round(138 + r() * 44);
          const warm = Math.round(r() * 12);
          ctx.fillStyle = `rgb(${shade + warm}, ${shade + Math.round(warm * 0.5)}, ${shade - 8})`;
          ctx.beginPath(); ctx.roundRect(cx + 2, row * rh + 2, bw - 4, rh - 4, 4); ctx.fill();
          ctx.strokeStyle = 'rgba(54,50,44,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = 'rgba(255,250,235,0.16)'; ctx.fillRect(cx + 4, row * rh + 3, bw - 10, 3);
          cx += bw;
        }
      }
      const moss = ctx.createLinearGradient(0, h * 0.65, 0, h);
      moss.addColorStop(0, 'rgba(92,134,66,0)'); moss.addColorStop(1, 'rgba(84,128,58,0.55)');
      ctx.fillStyle = moss; ctx.fillRect(0, h * 0.65, w, h * 0.35);
    }, { repeatX: 6, repeatY: 1, anisotropy: maxAnisotropy })
  );

  const flagstoneTex = trackTex(
    makeCanvasTex(Math.round(256 * ts), Math.round(256 * ts), (ctx, w, h) => {
      ctx.fillStyle = '#B7B1A3'; ctx.fillRect(0, 0, w, h);
      const r = seededRand(303);
      for (let ry = 0; ry < 4; ry++) {
        for (let rx = 0; rx < 3; rx++) {
          const x = rx * (w / 3) + (ry % 2 === 0 ? 0 : 12);
          const y = ry * (h / 4);
          const shade = Math.round(204 + r() * 22);
          ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
          ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w / 3 - 6, h / 4 - 6, 6); ctx.fill();
        }
      }
    }, { repeatX: 1.5, repeatY: 5.5, anisotropy: maxAnisotropy })
  );

  const tatamiTex = trackTex(
    makeCanvasTex(Math.round(256 * ts), Math.round(256 * ts), (ctx, w, h) => {
      ctx.fillStyle = '#CCC991'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(150,148,92,0.28)'; ctx.lineWidth = 1;
      for (let y = 0; y < h; y += 3) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.fillStyle = '#243658';
      ctx.fillRect(0, 0, w, 10); ctx.fillRect(0, h - 10, w, 10);
      ctx.fillRect(0, h * 0.5 - 5, w, 10); ctx.fillRect(w * 0.5 - 5, 0, 10, h);
      ctx.fillRect(0, 0, 10, h); ctx.fillRect(w - 10, 0, 10, h);
    }, { anisotropy: maxAnisotropy })
  );

  const kawaraTex = trackTex(
    makeCanvasTex(Math.round(256 * ts), Math.round(128 * ts), (ctx, w, h) => {
      ctx.fillStyle = '#2B3340'; ctx.fillRect(0, 0, w, h);
      const cols = 8; const cw = w / cols;
      for (let c = 0; c < cols; c++) {
        const g = ctx.createLinearGradient(c * cw, 0, (c + 1) * cw, 0);
        g.addColorStop(0, '#1C222D'); g.addColorStop(0.5, '#434E61'); g.addColorStop(1, '#1C222D');
        ctx.fillStyle = g; ctx.fillRect(c * cw, 0, cw, h);
      }
      for (let y = 0; y < h; y += 22) { ctx.fillStyle = 'rgba(12,16,22,0.48)'; ctx.fillRect(0, y, w, 3); }
    }, { anisotropy: maxAnisotropy })
  );

  // Classic Chinese Blue-and-White Porcelain texture for flower urns!
  const chinesePorcelainTex = trackTex(
    makeCanvasTex(Math.round(256 * ts), Math.round(128 * ts), (ctx, w, h) => {
      ctx.fillStyle = '#FAF8F2'; ctx.fillRect(0, 0, w, h);
      // Cobalt key-fret upper rim band
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(0, 0, w, 10);
      ctx.fillRect(0, h - 12, w, 12);
      ctx.strokeStyle = '#1E40AF'; ctx.lineWidth = 3;
      for (let x = 0; x < w; x += 18) {
        ctx.strokeRect(x + 2, 14, 14, 10);
      }
      // Classic lotus cloud scroll motif around center belly!
      for (let x = 16; x < w; x += 48) {
        const cy = h * 0.56;
        ctx.fillStyle = '#1E40AF';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2 - Math.PI * 0.5;
          ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 11, cy + Math.sin(a) * 11, 7, 4.5, a, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#93C5FD';
        ctx.beginPath(); ctx.arc(x, cy, 5, 0, Math.PI * 2); ctx.fill();
        // Flowing cobalt vine connecting motifs
        ctx.strokeStyle = '#2563EB'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 12, cy + 6);
        ctx.bezierCurveTo(x + 22, cy - 14, x + 32, cy + 16, x + 38, cy);
        ctx.stroke();
      }
      // Lower cobalt lotus petal frieze
      ctx.strokeStyle = '#1D4ED8'; ctx.lineWidth = 2.5;
      for (let x = 0; x < w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, h - 12); ctx.quadraticCurveTo(x + 12, h - 32, x + 24, h - 12);
        ctx.stroke();
      }
    }, { repeatX: 2, repeatY: 1, anisotropy: maxAnisotropy })
  );

  // Natural light weathered Japanese limestone / riverstone texture (bright, layered, zero charcoal mud!)
  const riverStoneTex = trackTex(
    makeCanvasTex(Math.round(256 * ts), Math.round(256 * ts), (ctx, w, h) => {
      ctx.fillStyle = '#B8B2A4'; ctx.fillRect(0, 0, w, h);
      const r = seededRand(909);
      for (let i = 0; i < 18; i++) {
        const y = (i / 18) * h;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(235,230,218,0.34)' : i % 3 === 1 ? 'rgba(130,124,112,0.22)' : 'rgba(108,148,88,0.12)';
        ctx.fillRect(0, y, w, 6 + r() * 12);
      }
      for (let i = 0; i < 85; i++) {
        const x = r() * w; const y = r() * h; const rx = 3 + r() * 12; const ry = 2 + r() * 6;
        ctx.fillStyle = i % 4 === 0 ? 'rgba(244,240,232,0.38)' : i % 4 === 1 ? 'rgba(116,110,98,0.26)' : 'rgba(98,144,76,0.16)';
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, (r() - 0.5) * 0.4, 0, Math.PI * 2); ctx.fill();
      }
    }, { repeatX: 1, repeatY: 1, anisotropy: maxAnisotropy })
  );

  // Serene Jade-Mint Mineral Spring water (crystal clear with concentric ripples & sandy shallow glow!)
  const springWaterTex = trackTex(
    makeCanvasTex(Math.round(256 * ts), Math.round(256 * ts), (ctx, w, h) => {
      const g = ctx.createRadialGradient(w * 0.5, h * 0.46, 14, w * 0.5, h * 0.5, w * 0.52);
      g.addColorStop(0, '#BCFFF1');
      g.addColorStop(0.5, '#76E2CA');
      g.addColorStop(0.84, '#4AB6A3');
      g.addColorStop(1, '#6C9E93');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.48)'; ctx.lineWidth = 2.2;
      for (const [cx, cy, r] of [[w * 0.52, h * 0.25, 14], [w * 0.52, h * 0.25, 29], [w * 0.52, h * 0.25, 44], [w * 0.42, h * 0.62, 20], [w * 0.68, h * 0.56, 15]]) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
    }, { anisotropy: maxAnisotropy })
  );

  // Deep Teal Sacred Lotus Pond water (Image 7 style!)
  const lotusPondTex = trackTex(
    makeCanvasTex(Math.round(256 * ts), Math.round(256 * ts), (ctx, w, h) => {
      const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, w * 0.52);
      g.addColorStop(0, '#55B5B5');
      g.addColorStop(0.65, '#337E86');
      g.addColorStop(1, '#21535B');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(215,250,248,0.28)'; ctx.lineWidth = 2;
      for (const [cx, cy, r] of [[w * 0.35, h * 0.45, 28], [w * 0.68, h * 0.62, 34], [w * 0.5, h * 0.5, 52]]) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
    }, { anisotropy: maxAnisotropy })
  );

  // Gachapon machine side graphic texture (Image 4 style!)
  const gachaSideTex = trackTex(
    makeCanvasTex(Math.round(128 * ts), Math.round(256 * ts), (ctx, w, h) => {
      ctx.fillStyle = '#F8FAFC'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#2563EB';
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.36, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.36, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1D4ED8';
      ctx.font = `bold ${Math.round(22 * ts)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('GACHA', w * 0.5, h * 0.62);
      ctx.fillText('LUCKY', w * 0.5, h * 0.72);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(w * 0.16, h * 0.8, w * 0.68, 12);
    }, { anisotropy: maxAnisotropy })
  );

  // Standing Sushi Menu A-Frame Board texture!
  const sushiMenuTex = trackTex(
    makeCanvasTex(Math.round(160 * ts), Math.round(224 * ts), (ctx, w, h) => {
      ctx.fillStyle = '#29221C'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#D9A76A'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#FDE68A'; ctx.font = `bold ${Math.round(22 * ts)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.fillText('SUSHI MENU', w * 0.5, 36);
      const rows: Array<[number, string, string]> = [
        [72, '#FB923C', 'Cá Hồi'],
        [114, '#F43F5E', 'Cá Ngừ'],
        [156, '#FACC15', 'Trứng Cuộn'],
        [192, '#4ADE80', 'Matcha'],
      ];
      for (const [ry, col, label] of rows) {
        ctx.fillStyle = '#FFFDF9'; ctx.beginPath(); ctx.roundRect(22, ry - 10, 32, 16, 4); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(21, ry - 14, 34, 10, 4); ctx.fill();
        ctx.fillStyle = '#FAF5EB'; ctx.font = `${Math.round(15 * ts)}px system-ui, sans-serif`;
        ctx.textAlign = 'left'; ctx.fillText(label, 66, ry + 3);
      }
    }, { anisotropy: maxAnisotropy })
  );

  // Gilded Byōbu folding screen inside Maneki-Neko Shrine
  const byobuTex = trackTex(
    makeCanvasTex(Math.round(512 * ts), Math.round(256 * ts), (ctx, w, h) => {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.55, 18, w * 0.5, h * 0.55, w * 0.62);
      bg.addColorStop(0, '#FCE795'); bg.addColorStop(0.55, '#E4BA56'); bg.addColorStop(1, '#B38229');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.translate(w * 0.5, h * 0.56);
      for (let i = 0; i < 16; i++) {
        ctx.rotate(Math.PI / 8);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,205,0.34)' : 'rgba(218,148,48,0.14)';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-16, -w); ctx.lineTo(16, -w); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#C83B2E'; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.43, h * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FCE69B'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = '#4B3221'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(0, h * 0.72); ctx.quadraticCurveTo(w * 0.14, h * 0.5, w * 0.26, h * 0.56);
      ctx.moveTo(w, h * 0.72); ctx.quadraticCurveTo(w * 0.86, h * 0.5, w * 0.74, h * 0.56); ctx.stroke();
      const drawBlossom = (bx: number, by: number, rad: number) => {
        ctx.fillStyle = '#FFD3DF';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(bx + Math.cos(a) * rad * 0.65, by + Math.sin(a) * rad * 0.65, rad * 0.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#E08B3C'; ctx.beginPath(); ctx.arc(bx, by, rad * 0.26, 0, Math.PI * 2); ctx.fill();
      };
      for (const [bx, by, r] of [[w * 0.11, h * 0.42, 13], [w * 0.19, h * 0.34, 10], [w * 0.25, h * 0.48, 12], [w * 0.89, h * 0.42, 13], [w * 0.81, h * 0.34, 10], [w * 0.75, h * 0.48, 12]]) drawBlossom(bx, by, r);
      ctx.strokeStyle = 'rgba(92,58,18,0.45)'; ctx.lineWidth = 3;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo((w / 4) * i, 0); ctx.lineTo((w / 4) * i, h); ctx.stroke(); }
      ctx.strokeStyle = '#6E231C'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
    }, { anisotropy: maxAnisotropy })
  );

  // HIGH-DETAIL Boutique Window Interiors
  const gachaInteriorTex = trackTex(
    makeCanvasTex(Math.round(512 * ts), Math.round(448 * ts), (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#FFF6DA'); bg.addColorStop(0.55, '#F3D29C'); bg.addColorStop(1, '#BC8955');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#8C5B32'; ctx.fillRect(0, 0, w, h * 0.1);
      for (const [lx, lc] of [[0.2, '#FB7185'], [0.5, '#FDE047'], [0.8, '#38BDF8']] as Array<[number, string]>) {
        const cx = w * lx;
        const lg = ctx.createRadialGradient(cx, h * 0.21, 3, cx, h * 0.21, 34);
        lg.addColorStop(0, '#FFFFFF'); lg.addColorStop(0.45, lc); lg.addColorStop(1, 'rgba(255,220,130,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(cx, h * 0.21, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = lc; ctx.beginPath(); ctx.ellipse(cx, h * 0.21, 16, 20, 0, 0, Math.PI * 2); ctx.fill();
      }
      const capCols = ['#F472B6', '#38BDF8', '#FACC15', '#4ADE80', '#FB923C', '#A78BFA', '#F87171', '#2DD4BF'];
      for (let row = 0; row < 3; row++) {
        const sy = h * (0.37 + row * 0.14);
        ctx.fillStyle = '#7A4C28'; ctx.fillRect(w * 0.07, sy, w * 0.86, 13);
        for (let i = 0; i < 8; i++) {
          const cx = w * (0.14 + i * 0.102); const cy = sy - 16;
          if ((row === 1 && (i === 2 || i === 5)) || (row === 0 && i === 4)) {
            ctx.fillStyle = '#DC2626'; ctx.beginPath(); ctx.ellipse(cx, cy, 14, 17, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.ellipse(cx, cy - 2, 9, 10, 0, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.fillStyle = capCols[(row * 5 + i) % capCols.length]; ctx.beginPath(); ctx.arc(cx, cy, 14, Math.PI, 0); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI); ctx.fill();
            ctx.strokeStyle = 'rgba(60,40,20,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.stroke();
          }
        }
      }
      ctx.fillStyle = '#5E381D'; ctx.fillRect(0, h * 0.74, w, h * 0.26);
      ctx.fillStyle = '#B87D4B'; ctx.fillRect(0, h * 0.74, w, 18);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#E11D48' : '#2563EB';
        ctx.beginPath(); ctx.roundRect(w * (0.14 + i * 0.14), h * 0.79, 26, 38, 5); ctx.fill();
      }
      ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.roundRect(w * 0.68, h * 0.64, 72, 46, 6); ctx.fill();
      ctx.fillStyle = '#2563EB'; ctx.fillRect(w * 0.71, h * 0.66, 46, 16);
    }, { anisotropy: maxAnisotropy })
  );

  const sushiInteriorTex = trackTex(
    makeCanvasTex(Math.round(512 * ts), Math.round(448 * ts), (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#FFF4DA'); bg.addColorStop(0.55, '#E7C18E'); bg.addColorStop(1, '#AE7A48');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FFF8E8'; ctx.fillRect(w * 0.06, h * 0.14, w * 0.88, h * 0.5);
      ctx.strokeStyle = '#7C4F2B'; ctx.lineWidth = 4;
      for (let x = w * 0.06; x <= w * 0.94; x += w * 0.11) { ctx.beginPath(); ctx.moveTo(x, h * 0.14); ctx.lineTo(x, h * 0.64); ctx.stroke(); }
      for (let y = h * 0.14; y <= h * 0.64; y += h * 0.125) { ctx.beginPath(); ctx.moveTo(w * 0.06, y); ctx.lineTo(w * 0.94, y); ctx.stroke(); }
      // Cute framed Panda scroll
      ctx.fillStyle = '#FAF5EB'; ctx.fillRect(w * 0.36, h * 0.16, w * 0.28, h * 0.36);
      ctx.strokeStyle = '#4B2E1A'; ctx.lineWidth = 5; ctx.strokeRect(w * 0.36, h * 0.16, w * 0.28, h * 0.36);
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(w * 0.44, h * 0.26, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.56, h * 0.26, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.34, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(w * 0.44, h * 0.33, 7, 5.5, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(w * 0.56, h * 0.33, 7, 5.5, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FCA5A5'; ctx.beginPath(); ctx.arc(w * 0.41, h * 0.39, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.59, h * 0.39, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#D9A76A'; ctx.fillRect(0, h * 0.64, w, 24);
      ctx.fillStyle = '#6A3D1F'; ctx.fillRect(0, h * 0.695, w, h * 0.305);
      ctx.fillStyle = '#9D6435'; ctx.fillRect(w * 0.08, h * 0.615, w * 0.52, 11);
      const nigiri: Array<[number, string, string]> = [
        [0.14, '#FFFDF9', '#F43F5E'], [0.24, '#FFFDF9', '#FB923C'], [0.34, '#FFFDF9', '#FACC15'], [0.44, '#FFFDF9', '#FB923C'], [0.54, '#222', '#EF4444'],
      ];
      for (const [fx, bc, tc] of nigiri) {
        ctx.fillStyle = bc; ctx.beginPath(); ctx.roundRect(w * fx - 18, h * 0.555, 36, 18, 6); ctx.fill();
        ctx.fillStyle = tc; ctx.beginPath(); ctx.roundRect(w * fx - 19, h * 0.53, 38, 12, 5); ctx.fill();
      }
      ctx.fillStyle = '#3B6E47'; ctx.beginPath(); ctx.roundRect(w * 0.78, h * 0.54, 34, 28, 8); ctx.fill();
      ctx.fillStyle = '#A3E635'; ctx.fillRect(w * 0.81, h * 0.51, 22, 6);
    }, { anisotropy: maxAnisotropy })
  );

  const makeSignTex = (title: string, bg: string, fg: string, border: string) =>
    trackTex(
      makeCanvasTex(Math.round(384 * ts), Math.round(96 * ts), (ctx, w, h) => {
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = border; ctx.lineWidth = 7; ctx.strokeRect(5, 5, w - 10, h - 10);
        ctx.fillStyle = fg; ctx.font = `bold ${Math.round(34 * ts)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(title, w * 0.5, h * 0.52);
      }, { anisotropy: maxAnisotropy })
    );
  const gachaSignTex = makeSignTex('GACHA MAY MẮN', '#1E3A5F', '#FDE68A', '#F59E0B');
  const sushiSignTex = makeSignTex('SUSHI GẤU TRÚC', '#FFF8EA', '#27201C', '#C83B2E');
  const shrinePlaqueTex = makeSignTex('ĐỀN MÈO THẦN TÀI', '#2B1612', '#FDE68A', '#D4A037');
  const toriiPlaqueTex = trackTex(
    makeCanvasTex(Math.round(160 * ts), Math.round(224 * ts), (ctx, w, h) => {
      ctx.fillStyle = '#221814'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#D9A73E'; ctx.lineWidth = 10; ctx.strokeRect(7, 7, w - 14, h - 14);
      ctx.fillStyle = '#FCE07B'; ctx.font = `bold ${Math.round(40 * ts)}px serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('招', w * 0.5, h * 0.22); ctx.fillText('福', w * 0.5, h * 0.42);
      ctx.fillText('猫', w * 0.5, h * 0.62); ctx.fillText('社', w * 0.5, h * 0.82);
    }, { anisotropy: maxAnisotropy })
  );

  // Shared materials
  const grassMat = trackMat(new THREE.MeshLambertMaterial({ map: grassTex }));
  const cliffStoneMat = trackMat(new THREE.MeshLambertMaterial({ map: ishigakiTex }));
  const flagstoneMat = trackMat(new THREE.MeshLambertMaterial({ map: flagstoneTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const graniteMat = trackMat(new THREE.MeshLambertMaterial({ color: '#D3CFC4' }));
  const graniteDarkMat = trackMat(new THREE.MeshLambertMaterial({ color: '#8C887E' }));
  const riverStoneLightMat = trackMat(new THREE.MeshLambertMaterial({ color: '#CFC9BC', map: riverStoneTex }));
  const riverStoneMidMat = trackMat(new THREE.MeshLambertMaterial({ color: '#ACA699', map: riverStoneTex }));
  const riverStoneWarmMat = trackMat(new THREE.MeshLambertMaterial({ color: '#C1B59F', map: riverStoneTex }));
  const mossCapMat = trackMat(new THREE.MeshLambertMaterial({ color: '#68A84C' }));
  const mossDeepMat = trackMat(new THREE.MeshLambertMaterial({ color: '#4F8F3D' }));
  const cedarDarkMat = trackMat(new THREE.MeshLambertMaterial({ color: '#4A3120' }));
  const cedarWarmMat = trackMat(new THREE.MeshLambertMaterial({ color: '#A37042' }));
  const bambooChineseMat = trackMat(new THREE.MeshLambertMaterial({ color: '#9AB84E' }));
  const bambooNodeMat = trackMat(new THREE.MeshLambertMaterial({ color: '#6E8832' }));
  const bambooLeafBrightMat = trackMat(new THREE.MeshLambertMaterial({ color: '#87B83C', side: THREE.DoubleSide }));
  const bambooLeafDeepMat = trackMat(new THREE.MeshLambertMaterial({ color: '#4A7C2C', side: THREE.DoubleSide }));
  const bambooDryMat = trackMat(new THREE.MeshLambertMaterial({ color: '#C2A86C' }));
  const vermilionMat = trackMat(new THREE.MeshLambertMaterial({ color: '#C83B2E' }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F0BC42', metalness: 0.65, roughness: 0.28 }));
  const lacquerBlackMat = trackMat(new THREE.MeshLambertMaterial({ color: '#242124' }));
  const plasterCreamMat = trackMat(new THREE.MeshLambertMaterial({ color: '#F6EFE3' }));
  const kawaraMat = trackMat(new THREE.MeshLambertMaterial({ map: kawaraTex }));
  const hinokiMat = trackMat(new THREE.MeshLambertMaterial({ color: '#D1A46E' }));
  const shojiGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFF0C2' }));
  const lanternGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFE494' }));
  const lanternRedMat = trackMat(new THREE.MeshBasicMaterial({ color: '#E84A3C' }));
  const glassOverlayMat = trackMat(new THREE.MeshBasicMaterial({ color: '#DDF2FF', transparent: true, opacity: 0.22, depthWrite: false }));
  const whitePorcelainMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FCFBF7', roughness: 0.24, metalness: 0.05 }));
  const chinesePorcelainMat = trackMat(new THREE.MeshLambertMaterial({ map: chinesePorcelainTex }));
  const crimsonSilkMat = trackMat(new THREE.MeshLambertMaterial({ color: '#B91C1C' }));
  const blushPinkMat = trackMat(new THREE.MeshLambertMaterial({ color: '#F48FA5' }));
  const skyBlueMat = trackMat(new THREE.MeshLambertMaterial({ color: '#38BDF8' }));
  const invisibleWalkMat = trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));

  // Lush detailed veined lily pads + 3-tier sculpted blooming lotus flowers (matches Grand Lake!)
  const lilyPadTex = makeCanvasTex(
    128,
    128,
    (ctx) => {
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
    },
    { anisotropy: maxAnisotropy }
  );
  const lilyPadGeo = trackGeo(new THREE.CircleGeometry(1.0, 18, 0.24, Math.PI * 1.86));
  lilyPadGeo.rotateX(-Math.PI / 2);

  // Sculpted cupped pointed lotus petal geometry (natural curved tip!)
  const lotusPetalShape = new THREE.Shape();
  lotusPetalShape.moveTo(0, 0);
  lotusPetalShape.quadraticCurveTo(0.044, 0.045, 0.036, 0.098);
  lotusPetalShape.quadraticCurveTo(0.015, 0.132, 0, 0.145);
  lotusPetalShape.quadraticCurveTo(-0.015, 0.132, -0.036, 0.098);
  lotusPetalShape.quadraticCurveTo(-0.044, 0.045, 0, 0);
  const lotusPetalGeo = trackGeo(new THREE.ShapeGeometry(lotusPetalShape, 6));
  // Gentle concave scoop curve along petal spine
  {
    const pos = lotusPetalGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const t = py / 0.145;
      const scoop = -(px * px) * 3.8 + Math.sin(t * Math.PI) * 0.012;
      pos.setZ(i, scoop);
    }
    lotusPetalGeo.computeVertexNormals();
  }
  const lotusCoreGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.022, 0.032, 10));
  const lotusStamenGeo = trackGeo(new THREE.TorusGeometry(0.044, 0.008, 6, 14));
  lotusStamenGeo.rotateX(Math.PI / 2);

  const lilyPadMat = trackMat(new THREE.MeshLambertMaterial({ map: lilyPadTex, side: THREE.DoubleSide }));
  const lilyPadOliveMat = trackMat(new THREE.MeshLambertMaterial({ map: lilyPadTex, color: '#D4EB82', side: THREE.DoubleSide }));
  const lotusPinkOuterMat = trackMat(new THREE.MeshLambertMaterial({ color: '#F472B6', side: THREE.DoubleSide }));
  const lotusPinkMidMat = trackMat(new THREE.MeshLambertMaterial({ color: '#F9A8D4', side: THREE.DoubleSide }));
  const lotusPinkInnerMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FCE7F3', side: THREE.DoubleSide }));
  const lotusWhiteOuterMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FBCFE8', side: THREE.DoubleSide }));
  const lotusWhiteMidMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FFFBEB', side: THREE.DoubleSide }));
  const lotusWhiteInnerMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FFFFFF', side: THREE.DoubleSide }));
  const lotusGoldMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FACC15' }));
  const lotusPodMat = trackMat(new THREE.MeshLambertMaterial({ color: '#BEF264' }));

  const addCopiedWaterLilyCluster = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    seed: number,
    withFlower: boolean,
    pink = true
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const r = seededRand(seed);
    const padCount = 4 + Math.floor(r() * 3);
    for (let i = 0; i < padCount; i++) {
      const pr = 0.16 + r() * 0.15;
      const pad = new THREE.Mesh(lilyPadGeo, i % 3 === 1 ? lilyPadOliveMat : lilyPadMat);
      pad.scale.setScalar(pr);
      pad.rotation.y = r() * Math.PI * 2;
      const ang = i * 2.08 + seed * 0.4;
      const rad = i === 0 ? 0 : 0.24 + r() * 0.24;
      pad.position.set(Math.cos(ang) * rad, i * 0.003, Math.sin(ang) * rad);
      g.add(pad);
    }
    if (withFlower) {
      const flower = new THREE.Group();
      flower.position.set(0.05, 0.016, -0.02);
      const outerM = pink ? lotusPinkOuterMat : lotusWhiteOuterMat;
      const midM = pink ? lotusPinkMidMat : lotusWhiteMidMat;
      const innerM = pink ? lotusPinkInnerMat : lotusWhiteInnerMat;
      // Outer ring: 10 wide open drooping petals
      for (let p = 0; p < 10; p++) {
        const pa = (p / 10) * Math.PI * 2;
        const piv = new THREE.Group();
        piv.rotation.y = pa;
        const pet = new THREE.Mesh(lotusPetalGeo, outerM);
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
        const pet = new THREE.Mesh(lotusPetalGeo, midM);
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
        const pet = new THREE.Mesh(lotusPetalGeo, innerM);
        pet.position.set(0, 0.024, 0.012);
        pet.rotation.x = 0.36;
        pet.scale.set(0.76, 0.80, 1.0);
        piv.add(pet);
        flower.add(piv);
      }
      const core = new THREE.Mesh(lotusCoreGeo, lotusPodMat);
      core.position.y = 0.036;
      const stamens = new THREE.Mesh(lotusStamenGeo, lotusGoldMat);
      stamens.position.y = 0.044;
      flower.add(core, stamens);
      g.add(flower);
    }
    parent.add(g);
  };

  const registerWalkDeck = (mesh: THREE.Mesh) => {
    mesh.userData.noBatch = true;
    hillWalkDeckMeshes.push(mesh);
    group.add(mesh);
  };

  // Shared lush 5-petal blossom + emerald leaf builder (used by Chinese porcelain urns & Shrine vases!)
  const rosetteGeo = trackGeo(createStarRosetteGeo());
  const urnLeafGeo = trackGeo(createPointedLeafGeo(0.15, 0.055));
  const pinkBloomMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FF9EBA', side: THREE.DoubleSide }));
  const roseBloomMat = trackMat(new THREE.MeshLambertMaterial({ color: '#E85A82', side: THREE.DoubleSide }));
  const maiBloomMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FFD93B', side: THREE.DoubleSide }));
  const centerGoldMat = trackMat(new THREE.MeshLambertMaterial({ color: '#F59E0B' }));
  const branchBarkMat = trackMat(new THREE.MeshLambertMaterial({ color: '#5A3D2F' }));
  const foliageLeafMat = trackMat(new THREE.MeshLambertMaterial({ color: '#397F3A', side: THREE.DoubleSide }));

  const addLushBlossomCanopy = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    bloomMatA: THREE.Material,
    bloomMatB: THREE.Material,
    sc = 1
  ) => {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.scale.setScalar(sc);

    // Curved gnarled multi-branch bonsai scaffold
    const branches: Array<[number, number, number, number, number]> = [
      [0, 0.28, 0, 0.04, 0.08],
      [-0.18, 0.24, 0.06, 0.14, 0.62],
      [0.18, 0.26, -0.05, -0.14, -0.58],
      [0.02, 0.28, 0.16, 0.54, -0.1],
      [-0.04, 0.28, -0.16, -0.52, 0.12],
    ];
    for (const [bx, by, bz, rx, rz] of branches) {
      const tw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.024, 0.56, 6)), branchBarkMat);
      tw.position.set(bx, by, bz); tw.rotation.set(rx, 0, rz);
      sg.add(tw);
    }

    // 26 full layered 5-petal star blossoms!
    const r = seededRand(Math.round((x * 31 + z * 17 + 77) * 10));
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 * 2.4 + r() * 0.4;
      const rad = 0.08 + r() * 0.34;
      const py = 0.34 + r() * 0.42;
      const px = Math.cos(a) * rad;
      const pz = Math.sin(a) * rad;
      const fl = new THREE.Mesh(rosetteGeo, i % 3 === 0 ? bloomMatB : bloomMatA);
      fl.position.set(px, py, pz);
      fl.rotation.set(0.35 + r() * 0.7, r() * Math.PI * 2, (r() - 0.5) * 0.5);
      fl.scale.setScalar(0.95 + r() * 0.45);
      const st = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 5, 4)), centerGoldMat);
      st.position.set(px, py + 0.015, pz);
      sg.add(fl, st);
    }
    // 18 rich glossy pointed emerald leaves tucked throughout canopy!
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + r() * 0.5;
      const rad = 0.14 + r() * 0.28;
      const py = 0.28 + r() * 0.38;
      const lf = new THREE.Mesh(urnLeafGeo, foliageLeafMat);
      lf.position.set(Math.cos(a) * rad, py, Math.sin(a) * rad);
      lf.rotation.set((r() - 0.5) * 0.4, a, (r() - 0.5) * 0.4);
      lf.scale.setScalar(0.95 + r() * 0.45);
      sg.add(lf);
    }
    parent.add(sg);
  };

  // =========================================================================
  // 2. SINGLE UNIFIED ZERO-FLICKER EXPANDED PLATEAU (32.0m x 22.3m!)
  // =========================================================================
  const plateauBodyH = HILL_PLATEAU_Y - 0.26;
  const plateauBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(plateauW, plateauBodyH, plateauD)), cliffStoneMat);
  plateauBody.position.set(plateauCX, plateauBodyH * 0.5, plateauCZ);
  plateauBody.receiveShadow = enableShadows;
  group.add(plateauBody);

  const capH = 0.28;
  const plateauCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(plateauW + 0.36, capH, plateauD + 0.36)), grassMat);
  plateauCap.position.set(plateauCX, HILL_PLATEAU_Y - capH * 0.5, plateauCZ);
  plateauCap.receiveShadow = enableShadows;
  plateauCap.userData.noBatch = true;
  hillWalkDeckMeshes.push(plateauCap);
  group.add(plateauCap);

  const buttressGeo = trackGeo(new THREE.BoxGeometry(0.95, plateauBodyH, 0.38));
  for (const bx of [-19.0, -14.8, -10.8, -8.0, -1.6, 1.4, 5.4, 9.6]) {
    const bt = new THREE.Mesh(buttressGeo, graniteDarkMat);
    bt.position.set(bx, plateauBodyH * 0.5, HILL_PLATEAU_MAX_Z + 0.14);
    group.add(bt);
  }

  // =========================================================================
  // 3. GRAND GRANITE STAIRCASE (3.4m wide, 12 beveled steps + bronze giboshi!)
  // =========================================================================
  const stairW = HILL_STAIR_MAX_X - HILL_STAIR_MIN_X;
  const stairD = HILL_STAIR_MAX_Z - HILL_STAIR_MIN_Z;
  const stepCount = 12;
  const stepH = HILL_PLATEAU_Y / stepCount;
  const stepD = stairD / stepCount;

  const stairCoreShape = new THREE.Shape();
  stairCoreShape.moveTo(0, 0); stairCoreShape.lineTo(stairD, 0); stairCoreShape.lineTo(stairD, HILL_PLATEAU_Y);
  stairCoreShape.closePath();
  const stairCoreGeo = trackGeo(new THREE.ExtrudeGeometry(stairCoreShape, { depth: stairW, bevelEnabled: false }));
  stairCoreGeo.rotateY(Math.PI * 0.5);
  const stairCore = new THREE.Mesh(stairCoreGeo, graniteDarkMat);
  stairCore.position.set(HILL_STAIR_MIN_X, 0, HILL_STAIR_MAX_Z);
  group.add(stairCore);

  const treadAltMat = trackMat(new THREE.MeshLambertMaterial({ color: '#DFDCD2' }));
  for (let s = 0; s < stepCount; s++) {
    const yTop = (s + 1) * stepH;
    const zCenter = HILL_STAIR_MAX_Z - (s + 0.5) * stepD;
    const tread = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stairW - 0.04, 0.085, stepD + 0.05)), s % 2 === 0 ? graniteMat : treadAltMat);
    tread.position.set(hillMidX, yTop - 0.04, zCenter + 0.015);
    tread.receiveShadow = enableShadows;
    group.add(tread);
  }

  const slopeLen = Math.hypot(stairD, HILL_PLATEAU_Y) + 0.25;
  const slopeAng = Math.atan2(HILL_PLATEAU_Y, stairD);
  for (const side of [-1, 1]) {
    const cx = hillMidX + side * (stairW * 0.5 + 0.16);
    const cheek = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.42, slopeLen)), graniteDarkMat);
    cheek.position.set(cx, HILL_PLATEAU_Y * 0.5 + 0.18, (HILL_STAIR_MAX_Z + HILL_STAIR_MIN_Z) * 0.5);
    cheek.rotation.x = slopeAng;
    group.add(cheek);

    for (const [pz, py] of [[HILL_STAIR_MAX_Z + 0.12, 0.62], [HILL_STAIR_MIN_Z + 0.06, HILL_PLATEAU_Y + 0.56]] as Array<[number, number]>) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.72, 0.4)), graniteMat);
      post.position.set(cx, py - 0.3, pz);
      const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.1, 10)), lacquerBlackMat);
      collar.position.set(cx, py + 0.09, pz);
      const capOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.135, 10, 8)), goldMat);
      capOrb.position.set(cx, py + 0.2, pz);
      const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.14, 8)), goldMat);
      tip.position.set(cx, py + 0.34, pz);
      group.add(post, collar, capOrb, tip);
    }
  }

  const stairClickRamp = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(stairW + 0.1, slopeLen)), invisibleWalkMat);
  stairClickRamp.position.set(hillMidX, HILL_PLATEAU_Y * 0.5 + 0.06, (HILL_STAIR_MAX_Z + HILL_STAIR_MIN_Z) * 0.5);
  stairClickRamp.rotation.x = -Math.PI * 0.5 + slopeAng;
  registerWalkDeck(stairClickRamp);

  // =========================================================================
  // 4. FLAGSTONE SANDŌ & SUNKEN TOBI-ISHI STEPPING-STONE WALKWAYS
  // =========================================================================
  const lowerWalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.055, 10.4)), flagstoneMat);
  lowerWalk.position.set(hillMidX, 0.012, -20.3);
  lowerWalk.receiveShadow = enableShadows;
  registerWalkDeck(lowerWalk);
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.08, 10.2)), graniteDarkMat);
    curb.position.set(hillMidX + side * 2.24, 0.032, -20.3);
    group.add(curb);
  }

  const upperSando = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.1, 0.052, 11.4)), flagstoneMat);
  upperSando.position.set(hillMidX, HILL_PLATEAU_Y + 0.014, -35.9);
  upperSando.receiveShadow = enableShadows;
  registerWalkDeck(upperSando);

  const stepStoneMatA = trackMat(new THREE.MeshLambertMaterial({ color: '#CEC9BC', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const stepStoneMatB = trackMat(new THREE.MeshLambertMaterial({ color: '#B8B3A6', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const addSteppingStone = (x: number, z: number, rx = 0.58, rz = 0.44, rot = 0, alt = false) => {
    const st = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rx, rx * 1.06, 0.06, 9)), alt ? stepStoneMatB : stepStoneMatA);
    st.scale.set(1, 1, rz / rx); st.rotation.y = rot;
    st.position.set(x, HILL_PLATEAU_Y + 0.02, z);
    st.receiveShadow = enableShadows;
    group.add(st);
  };

  const leftStones: Array<[number, number, number, number]> = [
    [-7.55, -33.6, 0.62, 0.46], [-8.9, -33.8, 0.54, 0.42], [-10.2, -34.05, 0.64, 0.48],
    [-11.5, -34.35, 0.58, 0.44], [-12.45, -34.85, 0.68, 0.48], [-13.8, -34.85, 0.56, 0.42],
    [-15.3, -34.8, 0.55, 0.42], [-16.6, -35.3, 0.58, 0.44], [-17.2, -36.7, 0.54, 0.42],
    [-17.3, -38.3, 0.56, 0.44], [-17.1, -39.9, 0.58, 0.42], [-16.2, -41.3, 0.54, 0.44],
    [-14.8, -42.3, 0.6, 0.46], [-13.2, -42.6, 0.54, 0.42], [-11.5, -42.6, 0.58, 0.44],
    [-9.8, -42.4, 0.54, 0.42],
  ];
  leftStones.forEach(([x, z, rx, rz], i) => addSteppingStone(x, z, rx, rz, i * 0.65, i % 2 === 1));

  const rightStones: Array<[number, number, number, number]> = [
    [-2.05, -33.6, 0.62, 0.46], [-0.7, -33.8, 0.54, 0.42], [0.6, -34.05, 0.64, 0.48],
    [1.9, -34.35, 0.58, 0.44], [2.95, -34.85, 0.68, 0.48], [4.3, -34.85, 0.56, 0.42],
    [5.8, -34.8, 0.55, 0.42], [7.2, -35.3, 0.58, 0.44], [7.7, -36.7, 0.54, 0.42],
    [7.8, -38.3, 0.56, 0.44], [7.6, -39.9, 0.58, 0.42], [6.7, -41.3, 0.54, 0.44],
    [5.3, -42.3, 0.6, 0.46], [3.7, -42.6, 0.54, 0.42], [2.0, -42.5, 0.58, 0.44],
    [0.3, -42.3, 0.54, 0.42],
  ];
  rightStones.forEach(([x, z, rx, rz], i) => addSteppingStone(x, z, rx, rz, i * 0.72 + 0.3, i % 2 === 0));

  const addBambooFenceRun = (x0: number, x1: number, y: number, z: number) => {
    const len = Math.abs(x1 - x0);
    const mid = (x0 + x1) * 0.5;
    const postCount = Math.max(2, Math.floor(len / 2.2) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = x0 + (i / (postCount - 1)) * (x1 - x0);
      const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.88, 8)), cedarDarkMat);
      p.position.set(px, y + 0.44, z);
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.06, 0.16)), lacquerBlackMat);
      cap.position.set(px, y + 0.9, z);
      group.add(p, cap);
    }
    for (const ry of [0.28, 0.58, 0.8]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.065, 0.065)), ry === 0.8 ? cedarDarkMat : bambooDryMat);
      rail.position.set(mid, y + ry, z);
      group.add(rail);
    }
  };
  addBambooFenceRun(HILL_PLATEAU_MIN_X + 0.35, HILL_STAIR_MIN_X - 0.32, HILL_PLATEAU_Y, HILL_PLATEAU_MAX_Z - 0.08);
  addBambooFenceRun(HILL_STAIR_MAX_X + 0.32, HILL_PLATEAU_MAX_X - 0.35, HILL_PLATEAU_Y, HILL_PLATEAU_MAX_Z - 0.08);

  // =========================================================================
  // 5. SCULPTED KASUGA STONE TŌRŌ LANTERNS
  // =========================================================================
  const addKasugaStoneLantern = (x: number, y: number, z: number, sc = 1) => {
    const lg = new THREE.Group();
    lg.position.set(x, y, z); lg.scale.setScalar(sc);
    const kiso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 0.18, 6)), graniteDarkMat);
    kiso.position.y = 0.09;
    const sao = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.165, 0.72, 10)), graniteMat);
    sao.position.y = 0.54;
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.15, 0.024, 6, 12)), graniteDarkMat);
    band.rotation.x = Math.PI * 0.5; band.position.y = 0.54;
    const chudai = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.19, 0.14, 6)), graniteDarkMat);
    chudai.position.y = 0.96;
    const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.32, 8)), lanternGlowMat);
    core.position.y = 1.19;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const pil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.34, 0.068)), graniteMat);
      pil.position.set(Math.cos(a) * 0.18, 1.19, Math.sin(a) * 0.18);
      lg.add(pil);
    }
    const kasaBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.52, 0.1, 6)), graniteDarkMat);
    kasaBase.position.y = 1.4;
    const kasaTop = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.42, 0.22, 6)), graniteDarkMat);
    kasaTop.position.y = 1.56;
    const hoju = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 10, 8)), graniteMat);
    hoju.position.y = 1.7;
    const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.04, 0.09, 6)), graniteMat);
    tip.position.y = 1.78;
    lg.add(kiso, sao, band, chudai, core, kasaBase, kasaTop, hoju, tip);
    group.add(lg);
  };
  addKasugaStoneLantern(hillMidX - 2.65, 0, -23.8, 0.96);
  addKasugaStoneLantern(hillMidX + 2.65, 0, -23.8, 0.96);
  addKasugaStoneLantern(hillMidX - 2.75, HILL_PLATEAU_Y, -40.8, 1.05);
  addKasugaStoneLantern(hillMidX + 2.75, HILL_PLATEAU_Y, -40.8, 1.05);

  // =========================================================================
  // 6. ZERO-FLICKER SMOOTH CURVED MYŌJIN TORII GATE (Coaxial Plinths & Collars!)
  // =========================================================================
  const toriiZ = -31.2;
  const toriiSpan = 4.6;
  const toriiPillarH = 4.25;
  const tg = new THREE.Group();
  tg.position.set(hillMidX, HILL_PLATEAU_Y, toriiZ);

  for (const side of [-1, 1]) {
    const px = side * (toriiSpan * 0.5);
    // Single coaxial vertical pillar group — ZERO diagonal intersection / Z-fighting!
    const pg = new THREE.Group();
    pg.position.set(px, 0, 0);

    // Complete stepped octagonal granite kamebara stone plinth!
    const plinthLow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.52, 0.16, 8)), graniteDarkMat);
    plinthLow.position.y = 0.08;
    const plinthHigh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.44, 0.2, 12)), graniteMat);
    plinthHigh.position.y = 0.26;
    // Strictly wider black lacquered nemaki collar + gold rim band!
    const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.255, 0.295, 0.62, 16)), lacquerBlackMat);
    collar.position.y = 0.66;
    const collarBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.258, 0.025, 8, 16)), goldMat);
    collarBand.rotation.x = Math.PI * 0.5;
    collarBand.position.y = 0.96;
    // Cleanly inset vermilion pillar (radius 0.195 < 0.255 collar -> ZERO flicker!)
    const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.205, toriiPillarH, 16)), vermilionMat);
    pillar.position.y = 0.96 + (toriiPillarH - 0.96) * 0.5 + 0.42;
    pillar.castShadow = enableShadows;
    // Black Kusabi wedges framing Nuki beam
    const kusabi = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.24, 0.28)), lacquerBlackMat);
    kusabi.position.y = 3.44;
    pg.add(plinthLow, plinthHigh, collar, collarBand, pillar, kusabi);
    tg.add(pg);
  }

  const nuki = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(toriiSpan + 1.85, 0.22, 0.2)), vermilionMat);
  nuki.position.set(0, 3.44, 0);
  const shimaki = new THREE.Mesh(trackGeo(createCurvedToriiBeamGeo(toriiSpan * 0.5 + 1.15, 0.24, 0.58, 0.36)), vermilionMat);
  shimaki.position.set(0, 4.18, 0);
  const kasagiCap = new THREE.Mesh(trackGeo(createCurvedToriiBeamGeo(toriiSpan * 0.5 + 1.24, 0.16, 0.62, 0.48)), lacquerBlackMat);
  kasagiCap.position.set(0, 4.43, 0);
  const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.72, 0.24)), vermilionMat);
  strut.position.set(0, 3.84, 0);
  const toriiPlaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.86, 0.1)), trackMat(new THREE.MeshLambertMaterial({ map: toriiPlaqueTex })));
  toriiPlaque.position.set(0, 3.84, 0.16);
  tg.add(nuki, shimaki, kasagiCap, strut, toriiPlaque);
  group.add(tg);

  // =========================================================================
  // 7. TALL GRAND WALKABLE 3D MANEKI-NEKO SHRINE (Strict Zero-Flicker Floor Layers!)
  // =========================================================================
  const shrine = new THREE.Group();
  const sX = hillMidX; // -4.8
  const sZ = -45.8;
  const sW = 7.8;
  const sD = 6.2;
  const wallH = 4.35;
  shrine.position.set(sX, HILL_PLATEAU_Y, sZ);
  group.add(shrine);

  // Strictly separated solid layers (zero coplanar flicker at any camera distance!)
  // 1) kidan stone base: y = 0.00 -> 0.24
  const kidan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sW + 0.8, 0.24, sD + 0.8)), graniteDarkMat);
  kidan.position.set(0, 0.12, 0);
  kidan.receiveShadow = enableShadows;
  shrine.add(kidan);

  // 2) polished Hinoki engawa deck: y = 0.24 -> 0.30
  const hinokiDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sW + 0.5, 0.06, sD + 0.5)), hinokiMat);
  hinokiDeck.position.set(0, 0.27, 0);
  hinokiDeck.receiveShadow = enableShadows;
  hinokiDeck.userData.noBatch = true;
  hillWalkDeckMeshes.push(hinokiDeck);
  shrine.add(hinokiDeck);

  // 3) solid woven Tatami floor slab: y = 0.30 -> 0.34
  const tatamiSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(sW - 1.0, 0.04, sD - 1.2)),
    trackMat(new THREE.MeshLambertMaterial({ map: tatamiTex }))
  );
  tatamiSlab.position.set(0, 0.32, 0.1);
  tatamiSlab.userData.noBatch = true;
  hillWalkDeckMeshes.push(tatamiSlab);
  shrine.add(tatamiSlab);

  // 4) Crimson brocade carpet runner: y = 0.34 -> 0.368 + non-overlapping flanking gold trims!
  const runnerMat = trackMat(new THREE.MeshLambertMaterial({ color: '#B91C1C' }));
  const runner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 0.028, 3.6)), runnerMat);
  runner.position.set(0, 0.354, 0.72);
  shrine.add(runner);
  for (const side of [-1, 1]) {
    const rTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.028, 3.6)), goldMat);
    rTrim.position.set(side * 0.935, 0.354, 0.72);
    shrine.add(rTrim);
  }

  for (let i = 0; i < 3; i++) {
    const st = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.1, 0.38)), i === 2 ? hinokiMat : graniteMat);
    st.position.set(0, 0.05 + i * 0.095, sD * 0.5 + 0.95 - i * 0.34);
    st.userData.noBatch = true;
    hillWalkDeckMeshes.push(st);
    shrine.add(st);
  }

  const colPositions: Array<[number, number]> = [
    [-sW * 0.5 + 0.22, -sD * 0.5 + 0.22], [sW * 0.5 - 0.22, -sD * 0.5 + 0.22],
    [-sW * 0.5 + 0.22, sD * 0.5 - 0.22],  [sW * 0.5 - 0.22, sD * 0.5 - 0.22],
    [-1.95, sD * 0.5 - 0.22],             [1.95, sD * 0.5 - 0.22],
  ];
  for (const [cx, cz] of colPositions) {
    const colMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.22, wallH, 14)), vermilionMat);
    colMesh.position.set(cx, 0.3 + wallH * 0.5, cz);
    colMesh.castShadow = enableShadows;
    const baseBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.27, 0.24, 14)), lacquerBlackMat);
    baseBand.position.set(cx, 0.42, cz);
    const goldRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14)), goldMat);
    goldRing.position.set(cx, 0.3 + wallH - 0.32, cz);
    shrine.add(colMesh, baseBand, goldRing);
  }

  for (const side of [-1, 1]) {
    const wx = side * (sW * 0.5 - 0.22);
    const lowerWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 1.55, sD - 0.5)), plasterCreamMat);
    lowerWall.position.set(wx, 0.3 + 0.775, 0);
    const shojiBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.85, sD - 0.8)), shojiGlowMat);
    shojiBox.position.set(wx, 0.3 + 2.48, 0);
    const topBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.95, sD - 0.4)), plasterCreamMat);
    topBand.position.set(wx, 0.3 + wallH - 0.475, 0);
    shrine.add(lowerWall, shojiBox, topBand);
    for (let mz = -2; mz <= 2; mz++) {
      const munt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 1.85, 0.08)), cedarDarkMat);
      munt.position.set(wx, 0.3 + 2.48, mz * 0.96);
      shrine.add(munt);
    }
    for (const my of [1.85, 2.5, 3.15]) {
      const hBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.08, sD - 0.7)), cedarDarkMat);
      hBar.position.set(wx, 0.3 + my, 0);
      shrine.add(hBar);
    }
  }

  for (const side of [-1, 1]) {
    const fw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, wallH, 0.24)), plasterCreamMat);
    fw.position.set(side * 2.86, 0.3 + wallH * 0.5, sD * 0.5 - 0.22);
    const wain = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 1.15, 0.3)), cedarDarkMat);
    wain.position.set(side * 2.86, 0.3 + 0.575, sD * 0.5 - 0.22);
    const banner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 2.15, 0.05)), crimsonSilkMat);
    banner.position.set(side * 2.86, 0.3 + 2.55, sD * 0.5 - 0.04);
    const bTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.1, 0.08)), goldMat);
    bTrim.position.set(side * 2.86, 0.3 + 3.64, sD * 0.5 - 0.04);
    shrine.add(fw, wain, banner, bTrim);
  }

  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sW - 0.2, wallH, 0.28)), plasterCreamMat);
  backWall.position.set(0, 0.3 + wallH * 0.5, -sD * 0.5 + 0.22);
  shrine.add(backWall);

  const saisen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.58, 0.62)), cedarWarmMat);
  saisen.position.set(-2.6, 0.3 + 0.29, sD * 0.5 + 0.16);
  const saisenTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.06, 0.68)), cedarDarkMat);
  saisenTrim.position.set(-2.6, 0.3 + 0.58, sD * 0.5 + 0.16);
  shrine.add(saisen, saisenTrim);

  const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sW + 0.25, 0.38, 0.38)), vermilionMat);
  lintel.position.set(0, 0.3 + wallH - 0.12, sD * 0.5 - 0.22);
  const plaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 0.62, 0.12)), trackMat(new THREE.MeshLambertMaterial({ map: shrinePlaqueTex })));
  plaque.position.set(0, 0.3 + wallH + 0.08, sD * 0.5 + 0.08);
  shrine.add(lintel, plaque);

  const shimeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.85, 0.3 + wallH - 0.4, sD * 0.5 + 0.08),
    new THREE.Vector3(-0.9, 0.3 + wallH - 0.72, sD * 0.5 + 0.12),
    new THREE.Vector3(0, 0.3 + wallH - 0.78, sD * 0.5 + 0.14),
    new THREE.Vector3(0.9, 0.3 + wallH - 0.72, sD * 0.5 + 0.12),
    new THREE.Vector3(1.85, 0.3 + wallH - 0.4, sD * 0.5 + 0.08),
  ]);
  shrine.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(shimeCurve, 16, 0.105, 8, false)), bambooDryMat));
  for (const sx of [-1.15, -0.58, 0, 0.58, 1.15]) {
    const shide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.32, 0.03)), whitePorcelainMat);
    shide.position.set(sx, 0.3 + wallH - 0.94 - (Math.abs(sx) < 0.1 ? 0.08 : 0), sD * 0.5 + 0.16);
    shide.rotation.z = sx % 2 === 0 ? 0.1 : -0.1;
    shrine.add(shide);
  }
  const suzuBell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 14, 10)), goldMat);
  suzuBell.position.set(0, 0.3 + wallH - 1.12, sD * 0.5 - 0.16);
  shrine.add(suzuBell);

  const roofBaseY = 0.3 + wallH;
  const sweptRoof = new THREE.Mesh(trackGeo(createSweptRoofGeo(sW + 2.4, sD * 0.5 + 1.55, 2.35, 0.24)), kawaraMat);
  sweptRoof.position.set(0, roofBaseY, 0);
  sweptRoof.castShadow = enableShadows;
  shrine.add(sweptRoof);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-(sD * 0.5 + 0.1), 0); gableShape.lineTo(sD * 0.5 + 0.1, 0); gableShape.lineTo(0, 2.28);
  gableShape.closePath();
  const gableGeo = trackGeo(new THREE.ShapeGeometry(gableShape));
  gableGeo.rotateY(Math.PI * 0.5);
  const gableMat = trackMat(new THREE.MeshLambertMaterial({ color: '#F6EFE3', side: THREE.DoubleSide }));
  for (const side of [-1, 1]) {
    const gCap = new THREE.Mesh(gableGeo, gableMat);
    gCap.position.set(side * (sW * 0.5 - 0.15), roofBaseY + 0.08, 0);
    shrine.add(gCap);
  }
  const porchCanopy = new THREE.Mesh(trackGeo(createSweptRoofGeo(4.8, 1.35, 0.72, 0.14)), kawaraMat);
  porchCanopy.position.set(0, roofBaseY - 0.38, sD * 0.5 + 0.55);
  shrine.add(porchCanopy);

  const ridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sW + 2.55, 0.32, 0.38)), lacquerBlackMat);
  ridge.position.set(0, roofBaseY + 2.58, 0);
  const ridgeGold = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sW + 2.65, 0.1, 0.44)), goldMat);
  ridgeGold.position.set(0, roofBaseY + 2.78, 0);
  shrine.add(ridge, ridgeGold);

  for (const kx of [-2.4, -0.8, 0.8, 2.4]) {
    const katsu = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.125, 0.88, 10)), goldMat);
    katsu.rotation.x = Math.PI * 0.5; katsu.position.set(kx, roofBaseY + 2.94, 0);
    shrine.add(katsu);
  }
  for (const side of [-1, 1]) {
    for (const ang of [-0.55, 0.55]) {
      const chigi = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 1.48, 0.16)), goldMat);
      chigi.position.set(side * (sW * 0.5 + 0.3), roofBaseY + 2.95, 0); chigi.rotation.x = ang;
      shrine.add(chigi);
    }
  }

  for (const [lx, lz] of [[-3.15, 2.0], [3.15, 2.0], [-3.15, -1.1], [3.15, -1.1]] as Array<[number, number]>) {
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.1, 0.36)), cedarDarkMat);
    base.position.set(lx, 0.35, lz);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.56, 0.26)), lanternGlowMat);
    body.position.set(lx, 0.68, lz);
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.08, 0.38)), cedarDarkMat);
    cap.position.set(lx, 1.0, lz);
    shrine.add(base, body, cap);
  }

  // =========================================================================
  // 7B. GRACEFUL HANGING STRING CHŌCHIN LANTERNS FROM TORII GATE -> SHRINE ROOF!
  //     (Replaces clunky vertical lamp posts — uncluttered & magical!)
  // =========================================================================
  for (const side of [-1, 1]) {
    const startX = hillMidX + side * (toriiSpan * 0.5 + 0.72);
    const startZ = toriiZ - 0.1;
    const startY = HILL_PLATEAU_Y + 4.35;
    const endX = sX + side * (sW * 0.5 + 0.9);
    const endZ = sZ + sD * 0.5 + 1.25;
    const endY = HILL_PLATEAU_Y + roofBaseY - 0.02;
    const midX = (startX + endX) * 0.5;
    const midZ = (startZ + endZ) * 0.5;
    const midY = (startY + endY) * 0.5 - 0.85;

    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX, startY, startZ),
      new THREE.Vector3(midX, midY, midZ),
      new THREE.Vector3(endX, endY, endZ),
    ]);
    group.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(cordCurve, 18, 0.018, 6, false)), lacquerBlackMat));

    const lCount = 5;
    for (let i = 1; i <= lCount; i++) {
      const t = i / (lCount + 1);
      const pt = cordCurve.getPoint(t);
      const lGroup = new THREE.Group();
      lGroup.position.set(pt.x, pt.y - 0.08, pt.z);
      const capT = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.05, 8)), lacquerBlackMat);
      capT.position.y = -0.02;
      const body = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.165, 10, 8)),
        i % 2 === 1 ? lanternRedMat : lanternGlowMat
      );
      body.scale.set(0.92, 1.22, 0.92);
      body.position.y = -0.22;
      const capB = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.075, 0.05, 8)), lacquerBlackMat);
      capB.position.y = -0.42;
      lGroup.add(capT, body, capB);
      group.add(lGroup);
    }
  }

  // =========================================================================
  // 8. SHRINE ALTAR: MANEKI-NEKO + LUSH FULL 5-PETAL FLORAL VASES!
  // =========================================================================
  const byobu = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 2.75, 0.1)), trackMat(new THREE.MeshLambertMaterial({ map: byobuTex })));
  byobu.position.set(0, 0.3 + 1.68, -sD * 0.5 + 0.48);
  shrine.add(byobu);

  const dais1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 0.4, 1.55)), vermilionMat);
  dais1.position.set(0, 0.3 + 0.2, -2.02);
  const dais1Trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.08, 0.08, 1.62)), goldMat);
  dais1Trim.position.set(0, 0.3 + 0.42, -2.02);
  const dais2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 0.32, 1.15)), lacquerBlackMat);
  dais2.position.set(0, 0.3 + 0.6, -2.06);
  const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.14, 1.0)), crimsonSilkMat);
  cushion.position.set(0, 0.3 + 0.83, -2.06);
  for (const [tx, tz] of [[-0.88, -2.56], [0.88, -2.56], [-0.88, -1.56], [0.88, -1.56]] as Array<[number, number]>) {
    const tassel = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 8, 6)), goldMat);
    tassel.position.set(tx, 0.3 + 0.78, tz);
    shrine.add(tassel);
  }
  shrine.add(dais1, dais1Trim, dais2, cushion);

  const cat = new THREE.Group();
  cat.position.set(0, 0.3 + 0.9, -2.06);
  shrine.add(cat);
  const bodyPts = [
    new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.48, 0.0), new THREE.Vector2(0.58, 0.26),
    new THREE.Vector2(0.52, 0.58), new THREE.Vector2(0.42, 0.84), new THREE.Vector2(0.32, 0.98), new THREE.Vector2(0.0, 1.0),
  ];
  cat.add(new THREE.Mesh(trackGeo(new THREE.LatheGeometry(bodyPts, 20)), whitePorcelainMat));
  const catHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.44, 20, 16)), whitePorcelainMat);
  catHead.scale.set(1.12, 0.94, 0.96); catHead.position.set(0, 1.28, 0.04); cat.add(catHead);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.165, 0.38, 10)), whitePorcelainMat);
    ear.position.set(side * 0.3, 1.67, 0.02); ear.rotation.z = side * -0.28;
    const earIn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.095, 0.25, 8)), vermilionMat);
    earIn.position.set(side * 0.3, 1.65, 0.095); earIn.rotation.z = side * -0.28;
    const eyeArc = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI)), lacquerBlackMat);
    eyeArc.position.set(side * 0.17, 1.32, 0.44);
    const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 10, 8)), blushPinkMat);
    cheek.scale.set(1.2, 0.72, 0.45); cheek.position.set(side * 0.28, 1.19, 0.38);
    cat.add(ear, earIn, eyeArc, cheek);
    for (const wy of [0.025, -0.025]) {
      const wh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.012, 0.012)), lacquerBlackMat);
      wh.position.set(side * 0.41, 1.19 + wy, 0.33); wh.rotation.z = side * (wy > 0 ? 0.16 : -0.14);
      cat.add(wh);
    }
  }
  const catNose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 8, 6)), vermilionMat);
  catNose.scale.set(1.25, 0.85, 0.75); catNose.position.set(0, 1.22, 0.465);
  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.056, 10, 22)), crimsonSilkMat);
  collar.rotation.x = Math.PI * 0.5; collar.position.set(0, 0.92, 0.03);
  const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 14, 10)), goldMat);
  bell.position.set(0, 0.84, 0.43);
  const bellSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.026, 0.04)), lacquerBlackMat);
  bellSlot.position.set(0, 0.79, 0.545);
  const raisedArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.135, 0.46, 6, 12)), whitePorcelainMat);
  raisedArm.position.set(0.62, 1.06, 0.12); raisedArm.rotation.z = -0.22; raisedArm.rotation.x = 0.2;
  const pawPad = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 10, 8)), blushPinkMat);
  pawPad.scale.set(1.0, 0.9, 0.4); pawPad.position.set(0.68, 1.26, 0.27);
  const leftArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.125, 0.34, 6, 12)), whitePorcelainMat);
  leftArm.position.set(-0.5, 0.56, 0.28); leftArm.rotation.z = 0.46; leftArm.rotation.x = -0.35;
  const koban = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.055, 20)), goldMat);
  koban.scale.set(0.76, 1.0, 1.32); koban.rotation.x = Math.PI * 0.46; koban.position.set(-0.24, 0.52, 0.56);
  cat.add(catNose, collar, bell, bellSlot, raisedArm, pawPad, leftArm, koban);
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 10, 8)), whitePorcelainMat);
    foot.scale.set(0.95, 0.62, 1.35); foot.position.set(side * 0.34, 0.08, 0.34); cat.add(foot);
  }

  // Lush full Chinese porcelain vases with dense blossoms & leaves flanking the Lucky Cat!
  for (const side of [-1, 1]) {
    const vx = side * 1.72;
    const vase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.19, 0.52, 14)), goldMat);
    vase.position.set(vx, 0.3 + 0.68, -2.02);
    shrine.add(vase);
    addLushBlossomCanopy(
      shrine,
      vx,
      0.3 + 0.88,
      -2.02,
      side === -1 ? pinkBloomMat : maiBloomMat,
      side === -1 ? roseBloomMat : centerGoldMat,
      1.2
    );

    const stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.095, 0.52, 8)), goldMat);
    stand.position.set(side * 1.14, 0.3 + 0.68, -1.62);
    const candle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.24, 8)), whitePorcelainMat);
    candle.position.set(side * 1.14, 0.3 + 1.06, -1.62);
    const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.038, 0.12, 6)), lanternGlowMat);
    flame.position.set(side * 1.14, 0.3 + 1.24, -1.62);
    shrine.add(stand, candle, flame);
  }

  // =========================================================================
  // 9. PROPORTIONAL BOUTIQUE SHOPS (Proper Compact Windows + Detailed Sliding Doors!)
  // =========================================================================
  const addShopShowcaseWindow = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    width: number,
    rectHeight: number,
    frameColor: string,
    interiorMat: THREE.Material
  ) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const frameMat = trackMat(new THREE.MeshLambertMaterial({ color: frameColor }));
    const r = width * 0.5;
    const archBaseY = rectHeight * 0.5;

    const backing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.16, rectHeight + 0.1, 0.04)), frameMat);
    backing.position.set(0, 0, 0.02); wg.add(backing);
    const backLower = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width, rectHeight)), interiorMat);
    backLower.position.set(0, 0, 0.068);
    const archBack = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(r, 20, 0, Math.PI)), interiorMat);
    archBack.position.set(0, archBaseY, 0.068);
    wg.add(backLower, archBack);

    const lowerGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width - 0.02, rectHeight - 0.02)), glassOverlayMat);
    lowerGlass.position.set(0, 0, 0.105); lowerGlass.userData.noBatch = true;
    const archGlass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(r - 0.01, 20, 0, Math.PI)), glassOverlayMat);
    archGlass.position.set(0, archBaseY, 0.105); archGlass.userData.noBatch = true;
    wg.add(lowerGlass, archGlass);

    const archRim = new THREE.Mesh(trackGeo(new THREE.RingGeometry(r - 0.04, r + 0.068, 22, 1, 0, Math.PI)), frameMat);
    archRim.position.set(0, archBaseY, 0.145); wg.add(archRim);
    for (const ang of [Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75]) {
      const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, r - 0.03, 0.026)), frameMat);
      spoke.position.set(Math.cos(ang) * (r * 0.48), archBaseY + Math.sin(ang) * (r * 0.48), 0.138);
      spoke.rotation.z = ang - Math.PI * 0.5; wg.add(spoke);
    }
    for (const sx of [-r, r]) {
      const side = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, rectHeight + 0.04, 0.068)), frameMat);
      side.position.set(sx, 0, 0.118); wg.add(side);
    }
    const transBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.08, 0.045, 0.065)), frameMat);
    transBar.position.set(0, archBaseY, 0.14);
    const midV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, rectHeight, 0.03)), frameMat);
    midV.position.set(0, 0, 0.138);
    const sill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.22, 0.085, 0.22)), frameMat);
    sill.position.set(0, -rectHeight * 0.5 - 0.035, 0.11);
    wg.add(transBar, midV, sill);
    parent.add(wg);
  };

  // Detailed Japanese sliding Kōshi-do lattice entry door!
  const addKoshiSlidingDoor = (parent: THREE.Group, x: number, z: number, norenA: string, norenB: string) => {
    const dg = new THREE.Group();
    dg.position.set(x, 0.2, z);
    // Stone entry threshold step
    const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.14, 0.42)), graniteMat);
    step.position.set(0, -0.07, 0.18);
    // Outer cedar door frame
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.28, 1.94, 0.12)), cedarDarkMat);
    frame.position.set(0, 0.97, 0.04);
    // Lower solid wooden kick panel
    const kick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.46, 0.08)), cedarWarmMat);
    kick.position.set(0, 0.26, 0.1);
    // Warm backlit shōji paper panel
    const shoji = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.04, 1.32, 0.06)), shojiGlowMat);
    shoji.position.set(0, 1.15, 0.1);
    // Crisp wooden lattice grid slats (vertical + horizontal + center divider!)
    for (const vx of [-0.34, 0, 0.34]) {
      const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(vx === 0 ? 0.065 : 0.032, 1.36, 0.04)), cedarDarkMat);
      slat.position.set(vx, 1.15, 0.145);
      dg.add(slat);
    }
    for (const hy of [0.84, 1.15, 1.46]) {
      const hBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.08, 0.032, 0.04)), cedarDarkMat);
      hBar.position.set(0, hy, 0.145);
      dg.add(hBar);
    }
    // Recessed brass sliding pull handles
    for (const hx of [-0.14, 0.14]) {
      const pull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.14, 0.04)), goldMat);
      pull.position.set(hx, 0.88, 0.16);
      dg.add(pull);
    }
    // Pleated 3-flap Noren curtain suspended on bamboo rod!
    const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.42, 8)), bambooDryMat);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(0, 1.98, 0.26);
    const nA = trackMat(new THREE.MeshLambertMaterial({ color: norenA }));
    const nB = trackMat(new THREE.MeshLambertMaterial({ color: norenB }));
    for (let i = 0; i < 3; i++) {
      const flap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.44, 0.035)), i % 2 === 0 ? nA : nB);
      flap.position.set(-0.42 + i * 0.42, 1.74, 0.26);
      dg.add(flap);
    }
    dg.add(step, frame, kick, shoji, rod);
    parent.add(dg);
  };

  const buildJapaneseBoutique = (opts: {
    id: string;
    title: string;
    subtitle: string;
    x: number;
    z: number;
    accentColor: string;
    norenColorA: string;
    norenColorB: string;
    signTex: THREE.CanvasTexture;
    interiorTex: THREE.CanvasTexture;
    addExtra?: (sg: THREE.Group, w: number, d: number, h: number) => void;
  }) => {
    const sg = new THREE.Group();
    sg.position.set(opts.x, HILL_PLATEAU_Y, opts.z);
    const w = 4.6;
    const d = 3.8;
    const h = 3.15;

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.34, 0.2, d + 0.34)), graniteDarkMat);
    base.position.y = 0.1;
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), plasterCreamMat);
    body.position.y = 0.2 + h * 0.5; body.castShadow = enableShadows; body.receiveShadow = enableShadows;
    const wainscot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.08, 0.72, d + 0.08)), cedarDarkMat);
    wainscot.position.y = 0.2 + 0.36;
    sg.add(base, body, wainscot);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, h, 0.2)), cedarDarkMat);
        post.position.set(sx * (w * 0.5), 0.2 + h * 0.5, sz * (d * 0.5));
        sg.add(post);
      }
    }

    const shopRoof = new THREE.Mesh(trackGeo(createSweptRoofGeo(w + 0.9, d * 0.5 + 0.55, 1.38, 0.16)), kawaraMat);
    shopRoof.position.set(0, 0.2 + h - 0.04, 0);
    const ridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 1.0, 0.22, 0.28)), lacquerBlackMat);
    ridge.position.set(0, 0.2 + h + 1.48, 0);
    const accentTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.6, 0.16, 0.18)),
      trackMat(new THREE.MeshLambertMaterial({ color: opts.accentColor }))
    );
    accentTrim.position.set(0, 0.2 + h - 0.06, d * 0.5 + 0.14);
    sg.add(shopRoof, ridge, accentTrim);

    // Lower front tiled awning cleanly ABOVE the compact arched showcase window!
    const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.45, 0.1, 0.76)), kawaraMat);
    awning.position.set(0, 2.48, d * 0.5 + 0.34);
    awning.rotation.x = 0.22;
    sg.add(awning);

    // Properly proportioned arched Bakery-style window (top sits cleanly below awning!)
    const intMat = trackMat(new THREE.MeshLambertMaterial({ map: opts.interiorTex }));
    addShopShowcaseWindow(sg, -0.92, 1.18, d * 0.5 + 0.04, 1.44, 0.76, '#4A3120', intMat);

    // Detailed sliding Kōshi-do lattice entry door!
    addKoshiSlidingDoor(sg, 1.18, d * 0.5 + 0.04, opts.norenColorA, opts.norenColorB);

    // Horizontal signboard cleanly mounted above awning
    const sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.85, 0.6, 0.12)), trackMat(new THREE.MeshLambertMaterial({ map: opts.signTex })));
    sign.position.set(0, 2.9, d * 0.5 + 0.42);
    sg.add(sign);

    for (const lx of [-w * 0.5 + 0.26, w * 0.5 - 0.26]) {
      const bracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.38)), cedarDarkMat);
      bracket.position.set(lx, 2.26, d * 0.5 + 0.2);
      const lantern = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.14, 0.22, 6, 10)), lanternGlowMat);
      lantern.position.set(lx, 2.0, d * 0.5 + 0.36);
      const capTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 8)), lacquerBlackMat);
      capTop.position.set(lx, 2.22, d * 0.5 + 0.36);
      sg.add(bracket, lantern, capTop);
    }

    opts.addExtra?.(sg, w, d, h);
    tagInteractable(sg, 'landmark', opts.id, opts.title, opts.subtitle);
    group.add(sg);
    interactables.push(sg);
  };

  // LEFT BOUTIQUE: TIỆM GACHA MAY MẮN + SLEEK MODERN WHITE/SKY-BLUE GACHAPON MACHINE (Image 4 style!)
  buildJapaneseBoutique({
    id: 'hill-shop-gacha',
    title: 'Tiệm Gacha May Mắn',
    subtitle: 'Quay thử viên nang Gacha may mắn bên sườn Đền Mèo Thần Tài!',
    x: -13.6,
    z: -37.2,
    accentColor: '#2563EB',
    norenColorA: '#1E3A5F',
    norenColorB: '#F5EFE2',
    signTex: gachaSignTex,
    interiorTex: gachaInteriorTex,
    addExtra: (sg) => {
      const gm = new THREE.Group();
      gm.position.set(2.92, 0, 1.3);
      const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.28, metalness: 0.06 }));
      const metalMat = trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.25, metalness: 0.72 }));
      const sideMat = trackMat(new THREE.MeshLambertMaterial({ map: gachaSideTex }));

      // Stone display pad + 4 tiny caster wheels
      const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.08, 0.78)), graniteDarkMat);
      pad.position.y = 0.04; gm.add(pad);
      for (const [wx, wz] of [[-0.3, -0.24], [0.3, -0.24], [-0.3, 0.24], [0.3, 0.24]]) {
        const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8)), lacquerBlackMat);
        wheel.rotation.z = Math.PI * 0.5; wheel.position.set(wx, 0.12, wz); gm.add(wheel);
      }
      // Tall sleek pearl-white cabinet
      const lowerCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 1.05, 0.64)), [sideMat, sideMat, bodyMat, bodyMat, bodyMat, bodyMat]);
      lowerCab.position.y = 0.68; gm.add(lowerCab);
      const upperBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.78, 0.34)), [sideMat, sideMat, bodyMat, bodyMat, bodyMat, bodyMat]);
      upperBack.position.set(0, 1.59, -0.15); gm.add(upperBack);
      const topHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.12, 0.66)), bodyMat);
      topHood.position.set(0, 1.98, 0); gm.add(topHood);
      const skyTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.08, 0.06)), skyBlueMat);
      skyTrim.position.set(0, 1.96, 0.34); gm.add(skyTrim);

      // Bulging curved sky-blue framed acrylic glass dome on upper front!
      const domeFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.68, 0.06)), skyBlueMat);
      domeFrame.position.set(0, 1.56, 0.02); gm.add(domeFrame);
      const dome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.68, 16, 1, false, -Math.PI * 0.5, Math.PI)), glassOverlayMat);
      dome.rotation.z = Math.PI * 0.5; dome.scale.set(1, 1, 0.9);
      dome.position.set(0, 1.56, 0.06); dome.userData.noBatch = true; gm.add(dome);

      // 18 randomly jumbled vibrant pastel two-tone capsules piled cleanly inside the dome!
      const capCols = ['#F472B6', '#38BDF8', '#FACC15', '#4ADE80', '#FB923C', '#A78BFA', '#F87171'];
      for (let i = 0; i < 18; i++) {
        const cx = -0.26 + rnd() * 0.52;
        const cy = 1.26 + (i / 18) * 0.3 + (rnd() - 0.5) * 0.04;
        const cz = 0.09 + rnd() * 0.14;
        const orb = new THREE.Group();
        orb.position.set(cx, cy, cz); orb.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
        const hT = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)), trackMat(new THREE.MeshLambertMaterial({ color: capCols[Math.floor(rnd() * capCols.length)] })));
        const hB = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 8, 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)), whitePorcelainMat);
        orb.add(hT, hB); gm.add(orb);
      }

      // Iconic circular sky-blue turn-dial + white cross bar + metallic coin slot + pickup chute!
      const dialRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.06, 18)), skyBlueMat);
      dialRing.rotation.x = Math.PI * 0.5; dialRing.position.set(-0.08, 0.72, 0.34);
      const dialInner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 18)), whitePorcelainMat);
      dialInner.rotation.x = Math.PI * 0.5; dialInner.position.set(-0.08, 0.72, 0.35);
      const turnBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.05)), bodyMat);
      turnBar.position.set(-0.08, 0.72, 0.39);
      const coinPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.2, 0.04)), metalMat);
      coinPlate.position.set(0.22, 0.74, 0.34);
      const chuteRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.115, 0.026, 8, 18)), skyBlueMat);
      chuteRim.position.set(0.0, 0.36, 0.335);
      const chuteHole = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.105, 16)), lacquerBlackMat);
      chuteHole.position.set(0.0, 0.36, 0.33);
      gm.add(dialRing, dialInner, turnBar, coinPlate, chuteRim, chuteHole);

      sg.add(gm);
    },
  });

  // RIGHT BOUTIQUE: TIỆM SUSHI GẤU TRÚC
  buildJapaneseBoutique({
    id: 'hill-shop-sushi',
    title: 'Tiệm Sushi Gấu Trúc',
    subtitle: 'Sushi cá hồi tươi ngon & trà matcha ấm áp dưới bóng hoa anh đào!',
    x: 4.0,
    z: -37.2,
    accentColor: '#C83B2E',
    norenColorA: '#C83B2E',
    norenColorB: '#FFF8EA',
    signTex: sushiSignTex,
    interiorTex: sushiInteriorTex,
    addExtra: (sg, _w, d, h) => {
      const panda = new THREE.Group();
      panda.position.set(0, 0.2 + h + 0.92, d * 0.5 + 0.34);
      const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.12, 24)), vermilionMat);
      disc.rotation.x = Math.PI * 0.5; disc.position.z = -0.02;
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.54, 20, 16)), whitePorcelainMat);
      head.scale.set(1.06, 0.96, 0.55); head.position.set(0, -0.02, 0.16);
      panda.add(disc, head);
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 14, 12)), lacquerBlackMat);
        ear.scale.set(1.0, 1.0, 0.55); ear.position.set(side * 0.42, 0.42, 0.16);
        const patch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 12, 10)), lacquerBlackMat);
        patch.scale.set(1.05, 0.85, 0.45); patch.position.set(side * 0.21, 0.05, 0.42); patch.rotation.z = side * -0.22;
        const eyeSpark = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 8, 6)), whitePorcelainMat);
        eyeSpark.position.set(side * 0.19, 0.08, 0.495);
        const pupilDot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 6, 5)), whitePorcelainMat);
        pupilDot.position.set(side * 0.24, 0.02, 0.49);
        const blush = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), blushPinkMat);
        blush.scale.set(1.25, 0.72, 0.38); blush.position.set(side * 0.32, -0.13, 0.4);
        panda.add(ear, patch, eyeSpark, pupilDot, blush);
      }
      const pNose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 10, 8)), lacquerBlackMat);
      pNose.scale.set(1.2, 0.82, 0.65); pNose.position.set(0, -0.07, 0.5);
      const smile = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.09, 0.016, 6, 12, Math.PI)), lacquerBlackMat);
      smile.position.set(0, -0.13, 0.47); smile.rotation.z = Math.PI;
      const leafA = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.07, 0.32, 5)), bambooChineseMat);
      leafA.position.set(-0.56, 0.46, 0.26); leafA.rotation.z = 0.85;
      const leafB = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.26, 5)), bambooChineseMat);
      leafB.position.set(-0.52, 0.28, 0.28); leafB.rotation.z = 1.25;
      panda.add(pNose, smile, leafA, leafB);
      sg.add(panda);
    },
  });

  // =========================================================================
  // 9B. COZY JAPANESE OUTDOOR SUSHI DINING PATIO + MENU + SAKE BARREL!
  //     (Between stepping-stone path & front cliff fence in front of Sushi shop)
  // =========================================================================
  const patio = new THREE.Group();
  patio.position.set(4.0, HILL_PLATEAU_Y, -32.2);
  // Low stone terrace pad underneath dining set
  const patPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.06, 1.55)), stepStoneMatA);
  patPad.position.y = 0.03; patio.add(patPad);
  // Low dark-cedar Japanese table
  const tblTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.58, 0.08, 0.82)), cedarDarkMat);
  tblTop.position.y = 0.54; patio.add(tblTop);
  for (const lx of [-0.62, 0.62]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.48, 0.64)), cedarDarkMat);
    leg.position.set(lx, 0.28, 0); patio.add(leg);
  }
  // Wooden geta sushi boat platter with salmon/tuna/tamago + matcha teacups!
  const geta = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.04, 0.34)), cedarWarmMat);
  geta.position.set(0, 0.6, 0); patio.add(geta);
  const sCols = ['#FB923C', '#F43F5E', '#FACC15', '#FB923C'];
  for (let i = 0; i < 4; i++) {
    const rice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.04, 0.075)), whitePorcelainMat);
    rice.position.set(-0.21 + i * 0.14, 0.64, 0);
    const fish = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.125, 0.032, 0.082)), trackMat(new THREE.MeshLambertMaterial({ color: sCols[i] })));
    fish.position.set(-0.21 + i * 0.14, 0.672, 0);
    patio.add(rice, fish);
  }
  for (const cx of [-0.52, 0.52]) {
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.046, 0.1, 10)), whitePorcelainMat);
    cup.position.set(cx, 0.63, 0.12); patio.add(cup);
    const tea = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.048, 10)), bambooLeafBrightMat);
    tea.rotation.x = -Math.PI * 0.5; tea.position.set(cx, 0.682, 0.12); patio.add(tea);
  }
  // Flanking low cedar dining stools with crimson silk cushions!
  for (const sx of [-1.02, 1.02]) {
    const stool = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.28, 0.42)), cedarWarmMat);
    stool.position.set(sx, 0.18, 0);
    const cush = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.07, 0.38)), crimsonSilkMat);
    cush.position.set(sx, 0.35, 0);
    patio.add(stool, cush);
  }
  // Standing A-Frame Sushi Menu Board right beside dining table!
  const menuG = new THREE.Group();
  menuG.position.set(1.72, 0.04, 0.12); menuG.rotation.y = -0.32;
  const boardF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.96, 0.06)), trackMat(new THREE.MeshLambertMaterial({ map: sushiMenuTex })));
  boardF.position.set(0, 0.52, 0.09); boardF.rotation.x = -0.18;
  const boardB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.96, 0.06)), cedarDarkMat);
  boardB.position.set(0, 0.52, -0.09); boardB.rotation.x = 0.18;
  menuG.add(boardF, boardB);
  patio.add(menuG);
  group.add(patio);

  // Traditional woven Sake Barrel (komodaru) beside Sushi Shop porch
  const barrel = new THREE.Group();
  barrel.position.set(1.05, HILL_PLATEAU_Y, -35.8);
  const bBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.68, 14)), bambooDryMat);
  bBody.position.y = 0.34;
  const bBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.28, 14)), plasterCreamMat);
  bBand.position.y = 0.36;
  const bTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 14)), cedarWarmMat);
  bTop.position.y = 0.69;
  barrel.add(bBody, bBand, bTop);
  group.add(barrel);

  // =========================================================================
  // 10. CHINESE BLUE-AND-WHITE PORCELAIN URNS + LUSH FULL MAI/ĐÀO BLOSSOMS!
  // =========================================================================
  const addChinesePorcelainUrn = (x: number, y: number, z: number, bloomA: THREE.Material, bloomB: THREE.Material) => {
    const ug = new THREE.Group();
    ug.position.set(x, y, z);
    const mat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.08, 0.7)), graniteDarkMat);
    mat.position.y = 0.04;
    const pts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.18, 0), new THREE.Vector2(0.26, 0.2),
      new THREE.Vector2(0.29, 0.38), new THREE.Vector2(0.22, 0.5), new THREE.Vector2(0.265, 0.56),
      new THREE.Vector2(0.2, 0.56), new THREE.Vector2(0, 0.56),
    ];
    const urn = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(pts, 18)), chinesePorcelainMat);
    urn.position.y = 0.08;
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.25, 0.024, 6, 18)), goldMat);
    rim.rotation.x = Math.PI * 0.5; rim.position.y = 0.64;
    ug.add(mat, urn, rim);
    addLushBlossomCanopy(ug, 0, 0.62, 0, bloomA, bloomB, 1.05);
    group.add(ug);
  };
  addChinesePorcelainUrn(hillMidX - 2.6, HILL_PLATEAU_Y, -32.2, pinkBloomMat, roseBloomMat);
  addChinesePorcelainUrn(hillMidX + 2.6, HILL_PLATEAU_Y, -32.2, maiBloomMat, centerGoldMat);
  addChinesePorcelainUrn(-16.1, HILL_PLATEAU_Y, -34.7, maiBloomMat, centerGoldMat);
  addChinesePorcelainUrn(6.9, HILL_PLATEAU_Y, -34.7, pinkBloomMat, roseBloomMat);
  addChinesePorcelainUrn(hillMidX - 3.6, HILL_PLATEAU_Y, -41.9, pinkBloomMat, roseBloomMat);
  addChinesePorcelainUrn(hillMidX + 3.6, HILL_PLATEAU_Y, -41.9, maiBloomMat, centerGoldMat);

  // =========================================================================
  // 11. REAL ORGANIC TREES (Framing cleanly without obstructing!)
  // =========================================================================
  const hillSakuraTrees: TreePlacement[] = [
    { x: -9.2, y: 0, z: -21.2, scale: 0.96, rotY: 0.4, castShadow: enableShadows },
    { x: -0.4, y: 0, z: -21.2, scale: 0.96, rotY: 2.1, castShadow: enableShadows },
    { x: -9.2, y: HILL_PLATEAU_Y, z: -31.8, scale: 0.86, rotY: 1.2, castShadow: enableShadows },
    { x: -0.4, y: HILL_PLATEAU_Y, z: -31.8, scale: 0.86, rotY: 3.7, castShadow: enableShadows },
    { x: -10.8, y: HILL_PLATEAU_Y, z: -49.5, scale: 1.05, rotY: 0.9, castShadow: false },
    { x: 1.4, y: HILL_PLATEAU_Y, z: -49.2, scale: 0.95, rotY: 2.6, castShadow: false },
    { x: 9.4, y: HILL_PLATEAU_Y, z: -49.0, scale: 0.98, rotY: 4.1, castShadow: false },
  ];
  const hillParkTrees: TreePlacement[] = [
    { x: -18.8, y: HILL_PLATEAU_Y, z: -33.6, scale: 1.0, rotY: 0.8, castShadow: false },
    { x: 9.4, y: HILL_PLATEAU_Y, z: -33.6, scale: 1.0, rotY: 2.9, castShadow: false },
  ];
  populateOrganicTreeForest(group, hillSakuraTrees, sharedTrees, 'sakura', enableShadows);
  populateOrganicTreeForest(group, hillParkTrees, sharedTrees, 'park', enableShadows);

  // =========================================================================
  // 12. WEST HÒN NON BỘ ONSEN ROCK-SPRING POND (Light Weathered Limestone +
  //     Sculpted Tapered Plum Bonsai Tree + Foamy Waterfall + Lotus!)
  // =========================================================================
  const createTaperedBranchGeo = (
    points: THREE.Vector3[],
    rStart: number,
    rEnd: number,
    tubularSegs = 12,
    radialSegs = 7
  ) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const verts: number[] = [];
    const indices: number[] = [];
    const p = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, p);
      // Slight organic knobbiness along trunk so it looks like living bonsai bark, not plastic!
      const knob = 1 + Math.sin(t * Math.PI * 5) * 0.08;
      const rad = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85)) * knob;
      const N = frames.normals[i];
      const B = frames.binormals[i];
      for (let j = 0; j <= radialSegs; j++) {
        const th = (j / radialSegs) * Math.PI * 2;
        const c = Math.cos(th);
        const s = Math.sin(th);
        v.copy(p).addScaledVector(N, c * rad).addScaledVector(B, s * rad);
        verts.push(v.x, v.y, v.z);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return trackGeo(geo);
  };

  const springG = new THREE.Group();
  springG.position.set(-14.8, HILL_PLATEAU_Y, -46.0);

  // Soft pebble-sand apron grounding the rock garden cleanly into the grass
  const sandBedMat = trackMat(new THREE.MeshLambertMaterial({ color: '#DFD6C0', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const sandBed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.25, 3.45, 0.04, 24)), sandBedMat);
  sandBed.scale.set(1.16, 1, 0.88);
  sandBed.position.y = 0.02;
  springG.add(sandBed);

  // Crystal-clear jade-mint mineral spring pool (strictly raised above sandBed -> zero flicker)
  const springWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.42, 28)),
    trackMat(new THREE.MeshLambertMaterial({ map: springWaterTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  );
  springWater.rotation.x = -Math.PI * 0.5;
  springWater.scale.set(1.18, 0.9, 1);
  springWater.position.y = 0.095;
  springG.add(springWater);

  // Helper: natural layered flat-topped limestone garden rock (never dark chunky balls!)
  const addGardenBoulder = (
    bx: number,
    by: number,
    bz: number,
    sx: number,
    sy: number,
    sz: number,
    ry: number,
    mat: THREE.Material,
    withMoss = false
  ) => {
    const geo = trackGeo(new THREE.DodecahedronGeometry(0.55, 1));
    const b = new THREE.Mesh(geo, mat);
    b.scale.set(sx, sy, sz);
    b.position.set(bx, by, bz);
    b.rotation.set(0.08 * Math.sin(ry), ry, 0.06 * Math.cos(ry));
    b.castShadow = enableShadows;
    b.receiveShadow = enableShadows;
    springG.add(b);
    if (withMoss) {
      const m = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 9, 6)), ry > 1 ? mossDeepMat : mossCapMat);
      m.scale.set(sx * 0.82, Math.max(0.24, sy * 0.28), sz * 0.72);
      m.position.set(bx, by + sy * 0.42, bz + sz * 0.05);
      springG.add(m);
    }
  };

  // Sculpted natural front & side riverstone rim ledges (open at front-left for granite steps!)
  const rimStones: Array<[number, number, number, number, number, number, number, number, boolean]> = [
    [ 2.55, 0.22,  0.35, 1.35, 0.62, 0.95, 0.35, 0, true],
    [ 2.38, 0.18,  1.22, 1.15, 0.52, 0.82, 0.82, 1, false],
    [ 1.52, 0.16,  1.88, 1.28, 0.48, 0.78, 0.15, 2, true],
    [ 0.38, 0.15,  2.12, 1.42, 0.44, 0.74, -0.1, 0, false],
    [-0.68, 0.16,  1.98, 1.12, 0.46, 0.72, 0.45, 1, false],
    // Small river pebbles tucked around front rim edge for organic softness
    [ 0.96, 0.11,  2.22, 0.55, 0.30, 0.48, 0.4,  2, false],
    [-0.18, 0.11,  2.28, 0.48, 0.26, 0.42, 1.1,  0, false],
    [ 1.98, 0.12,  1.72, 0.52, 0.28, 0.46, 0.7,  1, false],
    // Left flank leading cleanly to cedar oke bucket terrace
    [-2.58, 0.26,  0.68, 1.26, 0.72, 0.98, 0.55, 0, true],
    [-2.62, 0.36, -0.35, 1.32, 0.88, 1.05, -0.4, 2, true],
    [-2.15, 0.56, -1.28, 1.45, 1.18, 1.12, 0.25, 1, true],
    // Right flank rising gracefully into the main waterfall cliff
    [ 2.28, 0.42, -0.78, 1.42, 0.96, 1.08, -0.6, 2, true],
    [ 1.85, 0.72, -1.56, 1.56, 1.42, 1.15, 0.42, 0, true],
  ];
  const rMats = [riverStoneLightMat, riverStoneMidMat, riverStoneWarmMat];
  for (const [bx, by, bz, sx, sy, sz, ry, mi, moss] of rimStones) {
    addGardenBoulder(bx, by, bz, sx, sy, sz, ry, rMats[mi], moss);
  }

  // Natural terraced weathered-limestone miniature mountain (Hòn Non Bộ) framing waterfall!
  addGardenBoulder(-0.62, 0.88, -1.85, 1.72, 1.65, 1.05, 0.18, riverStoneLightMat, true);
  addGardenBoulder( 0.88, 0.78, -1.82, 1.58, 1.48, 0.98, -0.32, riverStoneWarmMat, true);
  addGardenBoulder( 0.16, 1.28, -2.06, 1.62, 2.08, 1.08, 0.08, riverStoneLightMat, true);
  addGardenBoulder( 0.48, 1.82, -2.14, 1.18, 1.35, 0.88, 0.55, riverStoneMidMat, true);
  // Subtle lower ledge rock cradling waterfall lip
  addGardenBoulder( 0.14, 0.58, -1.42, 0.95, 0.42, 0.56, 0.02, riverStoneWarmMat, false);

  // Silky double-ribbon cascading waterfall + white aerated splash foam!
  const fallMain = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.42, 1.16)),
    trackMat(new THREE.MeshBasicMaterial({ color: '#D8FFF7', transparent: true, opacity: 0.86, side: THREE.DoubleSide }))
  );
  fallMain.position.set(0.14, 0.56, -1.16);
  fallMain.rotation.x = -0.36;
  const fallCore = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.22, 1.18)),
    trackMat(new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.65, side: THREE.DoubleSide }))
  );
  fallCore.position.set(0.14, 0.56, -1.13);
  fallCore.rotation.x = -0.36;
  const foamRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.12, 0.42, 18)),
    trackMat(new THREE.MeshBasicMaterial({ color: '#ECFFF9', transparent: true, opacity: 0.72, side: THREE.DoubleSide }))
  );
  foamRing.rotation.x = -Math.PI * 0.5;
  foamRing.position.set(0.14, 0.115, -0.94);
  const foamInner = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.18, 14)),
    trackMat(new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.78 }))
  );
  foamInner.rotation.x = -Math.PI * 0.5;
  foamInner.position.set(0.14, 0.122, -0.94);
  springG.add(fallMain, fallCore, foamRing, foamInner);

  // Two crisp light-granite bathing steps at front-left
  for (let i = 0; i < 2; i++) {
    const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.15, 0.46)), i === 0 ? graniteMat : riverStoneLightMat);
    step.position.set(-1.66, 0.11 + i * 0.11, 1.62 + i * 0.42);
    step.rotation.y = -0.56;
    springG.add(step);
  }

  // Refined cedar wooden bath bucket (oke) with twin brass hoops & crisp white folded towel!
  const oke = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.27, 0.23, 0.27, 14)), cedarWarmMat);
  oke.position.set(-2.36, 0.44, 0.96);
  const okeWater = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.24, 12)), trackMat(new THREE.MeshBasicMaterial({ color: '#9EF7E4' })));
  okeWater.rotation.x = -Math.PI * 0.5;
  okeWater.position.set(-2.36, 0.565, 0.96);
  for (const hy of [0.37, 0.50]) {
    const hoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(hy === 0.37 ? 0.245 : 0.262, 0.014, 6, 14)), goldMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.set(-2.36, hy, 0.96);
    springG.add(hoop);
  }
  const towel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.22, 0.06)), whitePorcelainMat);
  towel.position.set(-2.36, 0.46, 1.22);
  springG.add(oke, okeWater, towel);

  // Delicate wooden onsen lanterns with lattice frame & glowing paper panes
  const addSpringLantern = (lx: number, ly: number, lz: number, withPost: boolean) => {
    if (withPost) {
      const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.068, 0.92, 8)), cedarDarkMat);
      p.position.set(lx, ly - 0.38, lz);
      springG.add(p);
    }
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.07, 0.42)), cedarDarkMat);
    base.position.set(lx, ly + 0.07, lz);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.28)), lanternGlowMat);
    body.position.set(lx, ly + 0.28, lz);
    for (const cx of [-0.145, 0.145]) {
      for (const cz of [-0.145, 0.145]) {
        const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.38, 0.032)), cedarDarkMat);
        bar.position.set(lx + cx, ly + 0.28, lz + cz);
        springG.add(bar);
      }
    }
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.38, 0.2, 4)), cedarDarkMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.set(lx, ly + 0.54, lz);
    springG.add(base, body, roof);
  };
  addSpringLantern(-2.38, 0.98, -0.42, true);
  addSpringLantern(2.26, 0.52, 0.72, false);

  // TRUE SCULPTED JAPANESE PLUM BONSAI TREE (Tapered gnarled trunk + crooked spreading limbs + airy individual blossoms!)
  const bonsaiBarkMat = trackMat(new THREE.MeshLambertMaterial({ color: '#61463A' }));
  const plumBlushMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FFB8CE', side: THREE.DoubleSide }));
  const plumCoralMat = trackMat(new THREE.MeshLambertMaterial({ color: '#E04F76', side: THREE.DoubleSide }));
  const plumIvoryMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FFE5EE', side: THREE.DoubleSide }));
  const plumBudMat = trackMat(new THREE.MeshLambertMaterial({ color: '#C93A61' }));

  const bonsai = new THREE.Group();
  bonsai.position.set(0.68, 1.52, -2.02);

  // Graceful root-flared S-curved primary trunk leaning over the spring
  bonsai.add(new THREE.Mesh(createTaperedBranchGeo([
    new THREE.Vector3(0.08, -0.15, 0.0),
    new THREE.Vector3(0.18, 0.42, 0.14),
    new THREE.Vector3(-0.08, 0.96, 0.34),
    new THREE.Vector3(-0.56, 1.38, 0.56),
    new THREE.Vector3(-1.22, 1.62, 0.76),
    new THREE.Vector3(-1.82, 1.72, 0.88),
  ], 0.185, 0.042, 18, 8), bonsaiBarkMat));

  // Exposed gripping bonsai roots hugging the stone peak
  for (const rPts of [
    [new THREE.Vector3(0.05, 0.06, 0.05), new THREE.Vector3(-0.22, -0.12, 0.24), new THREE.Vector3(-0.46, -0.34, 0.36)],
    [new THREE.Vector3(0.12, 0.04, 0.0), new THREE.Vector3(0.36, -0.16, 0.16), new THREE.Vector3(0.56, -0.38, 0.22)],
    [new THREE.Vector3(0.08, 0.02, -0.06), new THREE.Vector3(0.02, -0.18, -0.28), new THREE.Vector3(-0.08, -0.36, -0.42)],
  ]) {
    bonsai.add(new THREE.Mesh(createTaperedBranchGeo(rPts, 0.078, 0.024, 6, 6), bonsaiBarkMat));
  }

  // Secondary asymmetrical crooked bonsai limbs + fine delicate twigs
  const limbs: Array<{ pts: THREE.Vector3[]; r0: number; r1: number; blooms: Array<[number, number, number, number]> }> = [
    {
      pts: [
        new THREE.Vector3(-0.08, 0.96, 0.34),
        new THREE.Vector3(0.46, 1.24, 0.48),
        new THREE.Vector3(1.08, 1.36, 0.56),
        new THREE.Vector3(1.52, 1.48, 0.62),
      ],
      r0: 0.086, r1: 0.022,
      blooms: [[0.52, 1.3, 0.5, 0.95], [0.98, 1.38, 0.55, 1.05], [1.46, 1.5, 0.62, 1.1]],
    },
    {
      pts: [
        new THREE.Vector3(-0.56, 1.38, 0.56),
        new THREE.Vector3(-0.42, 1.78, 0.42),
        new THREE.Vector3(-0.08, 2.08, 0.32),
        new THREE.Vector3(0.28, 2.18, 0.26),
      ],
      r0: 0.07, r1: 0.018,
      blooms: [[-0.4, 1.82, 0.42, 0.9], [-0.06, 2.1, 0.32, 1.05], [0.3, 2.2, 0.26, 0.9]],
    },
    {
      pts: [
        new THREE.Vector3(-1.22, 1.62, 0.76),
        new THREE.Vector3(-1.62, 1.98, 0.64),
        new THREE.Vector3(-2.06, 2.16, 0.54),
      ],
      r0: 0.052, r1: 0.015,
      blooms: [[-1.6, 2.0, 0.64, 0.95], [-2.08, 2.16, 0.54, 1.0]],
    },
    {
      pts: [
        new THREE.Vector3(-0.92, 1.5, 0.68),
        new THREE.Vector3(-1.08, 1.24, 1.06),
        new THREE.Vector3(-1.38, 1.1, 1.28),
      ],
      r0: 0.044, r1: 0.014,
      blooms: [[-1.12, 1.24, 1.06, 0.85], [-1.4, 1.12, 1.28, 0.92]],
    },
    {
      pts: [
        new THREE.Vector3(0.18, 0.56, 0.16),
        new THREE.Vector3(0.68, 0.78, 0.26),
        new THREE.Vector3(1.16, 0.84, 0.34),
      ],
      r0: 0.052, r1: 0.014,
      blooms: [[0.72, 0.82, 0.28, 0.85], [1.18, 0.88, 0.36, 0.95]],
    },
  ];

  // Helper: airy, delicate cluster of individual 5-petal plum blossoms + buds + leaves (NOT dense plastic balls!)
  const bRand = seededRand(4041);
  const scatterBonsaiTwigBlooms = (cx: number, cy: number, cz: number, sc: number) => {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + bRand() * 0.6;
      const dist = (0.04 + bRand() * 0.26) * sc;
      const px = cx + Math.cos(ang) * dist;
      const py = cy + (bRand() - 0.35) * 0.18 * sc;
      const pz = cz + Math.sin(ang) * dist;
      const m = i % 4 === 0 ? plumCoralMat : i % 4 === 1 ? plumIvoryMat : plumBlushMat;
      const fl = new THREE.Mesh(rosetteGeo, m);
      fl.position.set(px, py, pz);
      fl.rotation.set(0.35 + bRand() * 0.85, bRand() * Math.PI * 2, (bRand() - 0.5) * 0.55);
      fl.scale.setScalar((0.88 + bRand() * 0.42) * sc);
      const st = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.02, 5, 4)), centerGoldMat);
      st.position.set(px, py + 0.012, pz);
      bonsai.add(fl, st);
    }
    // Tight crimson flower buds
    for (let i = 0; i < 3; i++) {
      const ang = bRand() * Math.PI * 2;
      const dist = 0.08 + bRand() * 0.24 * sc;
      const bud = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 6, 5)), plumBudMat);
      bud.position.set(cx + Math.cos(ang) * dist, cy + 0.04 + bRand() * 0.12, cz + Math.sin(ang) * dist);
      bonsai.add(bud);
    }
    // 3 tiny delicate emerald leaf accents per cluster
    for (let i = 0; i < 3; i++) {
      const ang = bRand() * Math.PI * 2;
      const dist = 0.1 + bRand() * 0.22 * sc;
      const lf = new THREE.Mesh(urnLeafGeo, foliageLeafMat);
      lf.position.set(cx + Math.cos(ang) * dist, cy - 0.04 + bRand() * 0.08, cz + Math.sin(ang) * dist);
      lf.rotation.set((bRand() - 0.5) * 0.4, ang, (bRand() - 0.5) * 0.4);
      lf.scale.setScalar(0.62 + bRand() * 0.24);
      bonsai.add(lf);
    }
  };

  for (const limb of limbs) {
    bonsai.add(new THREE.Mesh(createTaperedBranchGeo(limb.pts, limb.r0, limb.r1, 10, 6), bonsaiBarkMat));
    for (const [bx, by, bz, bs] of limb.blooms) {
      scatterBonsaiTwigBlooms(bx, by, bz, bs);
    }
  }
  // Tip spray at apex of main sweeping trunk
  scatterBonsaiTwigBlooms(-1.82, 1.74, 0.88, 1.05);
  scatterBonsaiTwigBlooms(-1.26, 1.66, 0.78, 0.88);
  springG.add(bonsai);

  // Floating individual pink plum petals resting gently on the jade-mint mineral spring!
  const petalGeo = trackGeo(new THREE.CircleGeometry(0.055, 6));
  petalGeo.rotateX(-Math.PI * 0.5);
  const floatPetals: Array<[number, number, number]> = [
    [-0.18, 0.58, 0.2], [0.22, 0.96, 1.1], [0.85, 0.12, 2.0], [-0.45, -0.32, 0.7],
    [0.62, -0.42, 1.5], [-1.05, 0.52, 2.4], [0.05, 1.18, 0.4], [-0.62, 0.88, 1.8],
    [1.12, 0.68, 0.9], [0.35, 0.16, 2.7],
  ];
  for (const [px, pz, ry] of floatPetals) {
    const pt = new THREE.Mesh(petalGeo, ry > 1.2 ? plumIvoryMat : plumBlushMat);
    pt.scale.set(1.25, 1, 0.78);
    pt.rotation.y = ry;
    pt.position.set(px, 0.106, pz);
    springG.add(pt);
  }

  // Existing game-copied lotus blossoms floating on mineral spring!
  addCopiedWaterLilyCluster(springG, 0.48, 0.108, 0.42, 701, true, true);
  addCopiedWaterLilyCluster(springG, -0.78, 0.108, 0.12, 702, true, false);
  group.add(springG);

  // =========================================================================
  // 13. BACK-RIGHT CORNER: SACRED LOTUS POND BELL PAVILION (Image 7!)
  // =========================================================================
  const bellPond = new THREE.Group();
  bellPond.position.set(5.4, HILL_PLATEAU_Y, -46.8);
  // Circular stone rim wall + deep teal water
  const pondRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.95, 0.28, 8, 28)), graniteDarkMat);
  pondRim.rotation.x = Math.PI * 0.5; pondRim.position.y = 0.12;
  const pondWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.86, 28)),
    trackMat(new THREE.MeshLambertMaterial({ map: lotusPondTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))
  );
  pondWater.rotation.x = -Math.PI * 0.5; pondWater.position.y = 0.08;
  // Circular mossy flagstone center island
  const island = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.38, 1.56, 0.24, 20)), graniteMat);
  island.position.y = 0.12;
  const islandMoss = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.38, 0.12, 6, 20)), mossCapMat);
  islandMoss.rotation.x = Math.PI * 0.5; islandMoss.position.y = 0.14;
  bellPond.add(pondRim, pondWater, island, islandMoss);

  // Curved stone steps entering the circular island
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35 - i * 0.15, 0.1, 0.42)), graniteMat);
    step.position.set(0, 0.06 + i * 0.065, 2.55 - i * 0.42);
    bellPond.add(step);
  }
  // Abundant copied game Lotus clusters floating all around the bell pond!
  const lotusSpots: Array<[number, number, number, boolean]> = [
    [-1.85, 0.85, 801, true], [-1.95, -0.85, 802, true], [-0.95, -1.95, 803, false],
    [1.15, -1.9, 804, true],  [1.95, -0.55, 805, true],  [1.82, 1.05, 806, false],
  ];
  lotusSpots.forEach(([lx, lz, seed, pink]) => addCopiedWaterLilyCluster(bellPond, lx, 0.095, lz, seed, true, pink));

  // Vermilion-and-gold Bell Belfry Arch (Shōrō) holding giant gleaming Brass Bell!
  const belfry = new THREE.Group();
  belfry.position.y = 0.24;
  for (const side of [-1, 1]) {
    const px = side * 0.92;
    const pil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 3.25, 12)), vermilionMat);
    pil.position.set(px, 1.625, 0);
    const gTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.14, 12)), goldMat);
    gTop.position.set(px, 2.95, 0);
    const gBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.17, 0.16, 12)), lacquerBlackMat);
    gBase.position.set(px, 0.08, 0);
    // Low side guard rails with golden orb finials (Image 7!)
    const railPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.72, 8)), vermilionMat);
    railPost.position.set(px, 0.36, 0.56);
    const railOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 8, 6)), goldMat);
    railOrb.position.set(px, 0.76, 0.56);
    const railBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.62)), vermilionMat);
    railBar.position.set(px, 0.58, 0.28);
    belfry.add(pil, gTop, gBase, railPost, railOrb, railBar);
  }
  const bCross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 0.18, 0.18)), vermilionMat);
  bCross.position.y = 2.86;
  const bRoof = new THREE.Mesh(trackGeo(createSweptRoofGeo(2.8, 0.95, 0.72, 0.12)), kawaraMat);
  bRoof.position.y = 3.16;
  const bFinial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 10)), goldMat);
  bFinial.rotation.x = Math.PI * 0.5; bFinial.position.y = 4.0;
  // Large gleaming Brass Temple Bell (Bonshō) + braided cord & tassel!
  const bellCord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 8)), crimsonSilkMat);
  bellCord.position.y = 2.52;
  const bellPts = [
    new THREE.Vector2(0, 0), new THREE.Vector2(0.32, 0), new THREE.Vector2(0.3, 0.18),
    new THREE.Vector2(0.26, 0.58), new THREE.Vector2(0.21, 0.78), new THREE.Vector2(0, 0.84),
  ];
  const templeBell = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(bellPts, 18)), goldMat);
  templeBell.position.y = 1.42;
  const pullRope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 6)), crimsonSilkMat);
  pullRope.position.y = 0.98;
  const ropeEnd = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.18, 8)), goldMat);
  ropeEnd.position.y = 0.48;
  belfry.add(bCross, bRoof, bFinial, bellCord, templeBell, pullRope, ropeEnd);
  bellPond.add(belfry);
  group.add(bellPond);

  // =========================================================================
  // 14. TALL GRACEFUL CHINESE BAMBOO GROVE (Image 6 style — warm olive-green!)
  // =========================================================================
  const bLeafGeo = trackGeo(createPointedLeafGeo(0.56, 0.062));
  const addChineseBambooGrove = (bx: number, bz: number, withLantern = false) => {
    const count = lowEndMode ? 5 : 8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rnd() * 0.4;
      const r = 0.22 + rnd() * 0.95;
      const cx = bx + Math.cos(a) * r;
      const cz = bz + Math.sin(a) * r;
      const h = 4.9 + rnd() * 2.1; // Tall graceful stalks!
      const rad = 0.042 + rnd() * 0.026;
      const leanX = (rnd() - 0.5) * 0.35;
      const leanZ = (rnd() - 0.5) * 0.35;

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx, HILL_PLATEAU_Y, cz),
        new THREE.Vector3(cx + leanX * 0.4, HILL_PLATEAU_Y + h * 0.5, cz + leanZ * 0.4),
        new THREE.Vector3(cx + leanX, HILL_PLATEAU_Y + h, cz + leanZ),
      ]);
      group.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 10, rad, 7, false)), bambooChineseMat));

      // Double-ridge authentic bamboo nodes along full stalk
      for (let t = 0.14; t < 0.96; t += 0.14) {
        const pt = curve.getPoint(t);
        const node = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(rad * 1.18, 0.014, 5, 8)), bambooNodeMat);
        node.rotation.x = Math.PI * 0.5; node.position.copy(pt);
        group.add(node);
      }

      // Airy feathery Chinese bamboo leaf sprays fanning outward!
      for (const t of [0.58, 0.72, 0.85, 0.96]) {
        const pt = curve.getPoint(t);
        const sprays = 3;
        for (let sp = 0; sp < sprays; sp++) {
          const sa = (sp / sprays) * Math.PI * 2 + i * 0.9 + t * 5;
          const sg = new THREE.Group();
          sg.position.copy(pt); sg.rotation.y = sa;
          const twig = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.006, 0.01, 0.65, 4)), bambooNodeMat);
          twig.rotation.z = -1.1; twig.position.set(0.28, 0.12, 0);
          sg.add(twig);
          for (let lf = 0; lf < 4; lf++) {
            const blade = new THREE.Mesh(bLeafGeo, (lf + sp) % 2 === 0 ? bambooLeafBrightMat : bambooLeafDeepMat);
            blade.position.set(0.25 + lf * 0.14, 0.1 + lf * 0.04, (lf % 2 - 0.5) * 0.08);
            blade.rotation.set(0.2 + (lf % 2) * 0.25, -Math.PI * 0.4 + (lf % 2 - 0.5) * 0.7, 0.15);
            sg.add(blade);
          }
          group.add(sg);
        }
      }
    }
    if (withLantern) {
      addKasugaStoneLantern(bx + 0.65, HILL_PLATEAU_Y, bz + 0.85, 0.72);
    }
  };
  addChineseBambooGrove(8.8, -42.6, true);
  addChineseBambooGrove(-18.6, -42.8, true);

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return { group, interactables, hillWalkDeckMeshes, dispose };
}
