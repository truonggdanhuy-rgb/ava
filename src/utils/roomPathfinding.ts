import {
  getCatalogItem,
  PlacedItem,
  ROOM_HALF_SIZE,
} from '../types/mysimsHouse';

export interface NavWaypoint {
  x: number;
  z: number;
}

interface ObstacleBox {
  x: number;
  z: number;
  cos: number;
  sin: number;
  hw: number;
  hd: number;
}

const GRID_N = 35;

function clampFloor(val: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, val));
}

function collectObstacleBoxes(items: PlacedItem[], radius: number): ObstacleBox[] {
  const boxes: ObstacleBox[] = [];
  for (const item of items) {
    if (item.y > 0.25) continue;
    const cat = getCatalogItem(item.kind);
    if (cat.isRug || cat.isPaintBucket || cat.placementType === 'wall') continue;
    boxes.push({
      x: item.x,
      z: item.z,
      cos: Math.cos(item.rotY),
      sin: Math.sin(item.rotY),
      hw: cat.width * 0.5 + radius,
      hd: cat.depth * 0.5 + radius,
    });
  }
  return boxes;
}

function isBlockedByBoxes(wx: number, wz: number, boxes: ObstacleBox[]): boolean {
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const dx = wx - b.x;
    const dz = wz - b.z;
    const lx = dx * b.cos - dz * b.sin;
    const lz = dx * b.sin + dz * b.cos;
    if (Math.abs(lx) < b.hw && Math.abs(lz) < b.hd) {
      return true;
    }
  }
  return false;
}

function hasLineOfSight(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  boxes: ObstacleBox[],
  limit: number
): boolean {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.06) return true;
  const steps = Math.max(2, Math.ceil(dist / 0.085));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const wx = clampFloor(x0 + dx * t, limit);
    const wz = clampFloor(z0 + dz * t, limit);
    if (isBlockedByBoxes(wx, wz, boxes)) {
      return false;
    }
  }
  return true;
}

function findNearestWalkableCell(
  gx0: number,
  gz0: number,
  blocked: Uint8Array,
  gridSize: number
): number {
  const startIdx = gz0 * gridSize + gx0;
  if (!blocked[startIdx]) return startIdx;

  let bestIdx = -1;
  let bestDistSq = Infinity;
  for (let gz = 0; gz < gridSize; gz++) {
    for (let gx = 0; gx < gridSize; gx++) {
      const idx = gz * gridSize + gx;
      if (blocked[idx]) continue;
      const d2 = (gx - gx0) * (gx - gx0) + (gz - gz0) * (gz - gz0);
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = idx;
      }
    }
  }
  return bestIdx !== -1 ? bestIdx : startIdx;
}

const DIRS: Array<[number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

export interface AabbObstacle {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function aabbsToBoxes(aabbs: AabbObstacle[], radius: number): ObstacleBox[] {
  return aabbs.map((b) => ({
    x: (b.minX + b.maxX) * 0.5,
    z: (b.minZ + b.maxZ) * 0.5,
    cos: 1,
    sin: 0,
    hw: (b.maxX - b.minX) * 0.5 + radius,
    hd: (b.maxZ - b.minZ) * 0.5 + radius,
  }));
}

export interface TownPathOptions {
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
  isWalkable?: (x: number, z: number) => boolean;
}

function clampRange(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function hasLineOfSightRect(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  boxes: ObstacleBox[],
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  isWalkable?: (x: number, z: number) => boolean
): boolean {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.06) return true;
  const stepSize = isWalkable ? 0.16 : 0.12;
  const steps = Math.max(2, Math.ceil(dist / stepSize));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const wx = clampRange(x0 + dx * t, minX, maxX);
    const wz = clampRange(z0 + dz * t, minZ, maxZ);
    if (isWalkable && !isWalkable(wx, wz)) {
      return false;
    }
    if (isBlockedByBoxes(wx, wz, boxes)) {
      return false;
    }
  }
  return true;
}

export function findSmartTownPath(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  aabbs: AabbObstacle[],
  limit = 11.2,
  radius = 0.28,
  gridSize = 41,
  options?: TownPathOptions
): NavWaypoint[] {
  const primary = solveTownGridPath(startX, startZ, goalX, goalZ, aabbs, limit, radius, gridSize, options);
  if (primary.reached) return primary.path;
  if (radius > 0.1) {
    const tight = solveTownGridPath(
      startX,
      startZ,
      goalX,
      goalZ,
      aabbs,
      limit,
      Math.max(0.05, radius * 0.45),
      gridSize,
      options
    );
    if (tight.reached || tight.bestDist < primary.bestDist - 0.15) {
      return tight.path;
    }
  }
  return primary.path;
}

function solveTownGridPath(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  aabbs: AabbObstacle[],
  limit: number,
  radius: number,
  gridSize: number,
  options?: TownPathOptions
): { path: NavWaypoint[]; reached: boolean; bestDist: number } {
  const boxes = aabbsToBoxes(aabbs, radius);
  const isWalkable = options?.isWalkable;
  const minX = options?.bounds ? options.bounds.minX : -limit;
  const maxX = options?.bounds ? options.bounds.maxX : limit;
  const minZ = options?.bounds ? options.bounds.minZ : -limit;
  const maxZ = options?.bounds ? options.bounds.maxZ : limit;

  const sx = clampRange(startX, minX, maxX);
  const sz = clampRange(startZ, minZ, maxZ);
  const gxWorld = clampRange(goalX, minX, maxX);
  const gzWorld = clampRange(goalZ, minZ, maxZ);

  const cellBlockedWorld = (wx: number, wz: number) =>
    (isWalkable ? !isWalkable(wx, wz) : false) || isBlockedByBoxes(wx, wz, boxes);

  const goalBlocked = cellBlockedWorld(gxWorld, gzWorld);

  if (
    !goalBlocked &&
    hasLineOfSightRect(sx, sz, gxWorld, gzWorld, boxes, minX, maxX, minZ, maxZ, isWalkable)
  ) {
    return { path: [{ x: gxWorld, z: gzWorld }], reached: true, bestDist: 0 };
  }

  const spanX = Math.max(0.5, maxX - minX);
  const spanZ = Math.max(0.5, maxZ - minZ);
  const cellX = spanX / (gridSize - 1);
  const cellZ = spanZ / (gridSize - 1);
  const toGridX = (v: number) => Math.max(0, Math.min(gridSize - 1, Math.round((v - minX) / cellX)));
  const toGridZ = (v: number) => Math.max(0, Math.min(gridSize - 1, Math.round((v - minZ) / cellZ)));
  const toWorldX = (gx: number) => minX + gx * cellX;
  const toWorldZ = (gz: number) => minZ + gz * cellZ;

  const total = gridSize * gridSize;
  const blocked = new Uint8Array(total);
  for (let gz = 0; gz < gridSize; gz++) {
    const wz = toWorldZ(gz);
    for (let gx = 0; gx < gridSize; gx++) {
      const wx = toWorldX(gx);
      if (cellBlockedWorld(wx, wz)) {
        blocked[gz * gridSize + gx] = 1;
      }
    }
  }

  const startIdx = findNearestWalkableCell(toGridX(sx), toGridZ(sz), blocked, gridSize);
  const goalIdx = findNearestWalkableCell(toGridX(gxWorld), toGridZ(gzWorld), blocked, gridSize);

  if (startIdx === goalIdx) {
    return {
      path: [
        goalBlocked
          ? { x: toWorldX(goalIdx % gridSize), z: toWorldZ(Math.floor(goalIdx / gridSize)) }
          : { x: gxWorld, z: gzWorld },
      ],
      reached: !goalBlocked,
      bestDist: 0,
    };
  }

  const gScore = new Float32Array(total);
  gScore.fill(1e9);
  const fScore = new Float32Array(total);
  fScore.fill(1e9);
  const parent = new Int32Array(total);
  parent.fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);

  const goalCx = goalIdx % gridSize;
  const goalCz = Math.floor(goalIdx / gridSize);
  const heuristic = (idx: number) => {
    const cx = idx % gridSize;
    const cz = Math.floor(idx / gridSize);
    const dx = Math.abs(cx - goalCx) * cellX;
    const dz = Math.abs(cz - goalCz) * cellZ;
    return Math.hypot(dx, dz);
  };

  gScore[startIdx] = 0;
  fScore[startIdx] = heuristic(startIdx);
  const open: number[] = [startIdx];
  inOpen[startIdx] = 1;

  let reached = false;
  let closestIdx = startIdx;
  let closestH = heuristic(startIdx);

  while (open.length > 0) {
    let bestPos = 0;
    let bestF = fScore[open[0]];
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }
    const curr = open[bestPos];
    open[bestPos] = open[open.length - 1];
    open.pop();
    inOpen[curr] = 0;

    const currH = heuristic(curr);
    if (currH < closestH) {
      closestH = currH;
      closestIdx = curr;
    }

    if (curr === goalIdx) {
      reached = true;
      break;
    }

    closed[curr] = 1;
    const cx = curr % gridSize;
    const cz = Math.floor(curr / gridSize);

    for (let d = 0; d < DIRS.length; d++) {
      const [ox, oz] = DIRS[d];
      const nx = cx + ox;
      const nz = cz + oz;
      if (nx < 0 || nx >= gridSize || nz < 0 || nz >= gridSize) continue;
      const nIdx = nz * gridSize + nx;
      if (closed[nIdx] || blocked[nIdx]) continue;
      if (ox !== 0 && oz !== 0) {
        if (blocked[cz * gridSize + nx] || blocked[nz * gridSize + cx]) continue;
      }
      const stepCost = Math.hypot(ox * cellX, oz * cellZ);
      const tentativeG = gScore[curr] + stepCost;
      if (tentativeG < gScore[nIdx]) {
        parent[nIdx] = curr;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + heuristic(nIdx);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  const endIdx = reached ? goalIdx : closestIdx;
  if (!reached && endIdx === startIdx) {
    return {
      path: [{ x: toWorldX(endIdx % gridSize), z: toWorldZ(Math.floor(endIdx / gridSize)) }],
      reached: false,
      bestDist: closestH,
    };
  }

  const raw: NavWaypoint[] = [];
  let trace = endIdx;
  while (trace !== -1 && trace !== startIdx) {
    raw.push({
      x: toWorldX(trace % gridSize),
      z: toWorldZ(Math.floor(trace / gridSize)),
    });
    trace = parent[trace];
  }
  raw.reverse();
  if (reached && !goalBlocked) {
    raw.push({ x: gxWorld, z: gzWorld });
  }

  if (raw.length <= 1) {
    return {
      path: raw.length === 1 ? raw : [{ x: gxWorld, z: gzWorld }],
      reached,
      bestDist: reached ? 0 : closestH,
    };
  }

  const smoothed: NavWaypoint[] = [];
  let anchorX = sx;
  let anchorZ = sz;
  let cursor = 0;

  while (cursor < raw.length) {
    let farthest = cursor;
    for (let probe = raw.length - 1; probe > cursor; probe--) {
      if (
        hasLineOfSightRect(
          anchorX,
          anchorZ,
          raw[probe].x,
          raw[probe].z,
          boxes,
          minX,
          maxX,
          minZ,
          maxZ,
          isWalkable
        )
      ) {
        farthest = probe;
        break;
      }
    }
    const wp = raw[farthest];
    smoothed.push(wp);
    anchorX = wp.x;
    anchorZ = wp.z;
    cursor = farthest + 1;
  }

  return {
    path: smoothed.length > 0 ? smoothed : [{ x: gxWorld, z: gzWorld }],
    reached,
    bestDist: reached ? 0 : closestH,
  };
}

/**
 * Fast 2D Grid A* + String-Pulling shortest-path navigation around furniture obstacles.
 * Runs in < 0.2ms so 2017 2GB RAM devices stay 60fps smooth.
 */
export function findSmartPath(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  items: PlacedItem[],
  radius = 0.145,
  halfSize = ROOM_HALF_SIZE
): NavWaypoint[] {
  const limit = halfSize - 0.19;
  const primary = solveGridPathWithStatus(
    startX,
    startZ,
    goalX,
    goalZ,
    collectObstacleBoxes(items, radius),
    limit,
    GRID_N
  );
  if (primary.reached) return primary.path;

  const tightRadius = Math.min(radius, 0.09);
  if (tightRadius < radius - 0.01) {
    const retry = solveGridPathWithStatus(
      startX,
      startZ,
      goalX,
      goalZ,
      collectObstacleBoxes(items, tightRadius),
      limit,
      GRID_N
    );
    if (retry.reached) return retry.path;
    if (retry.path.length > primary.path.length) return retry.path;
  }
  return primary.path;
}

function solveGridPath(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  boxes: ObstacleBox[],
  limit: number,
  gridSize: number
): NavWaypoint[] {
  return solveGridPathWithStatus(startX, startZ, goalX, goalZ, boxes, limit, gridSize).path;
}

function solveGridPathWithStatus(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  boxes: ObstacleBox[],
  limit: number,
  gridSize: number
): { path: NavWaypoint[]; reached: boolean } {
  const sx = clampFloor(startX, limit);
  const sz = clampFloor(startZ, limit);
  const gxWorld = clampFloor(goalX, limit);
  const gzWorld = clampFloor(goalZ, limit);

  const goalBlocked = isBlockedByBoxes(gxWorld, gzWorld, boxes);

  // Fast path: unobstructed straight line
  if (!goalBlocked && hasLineOfSight(sx, sz, gxWorld, gzWorld, boxes, limit)) {
    return { path: [{ x: gxWorld, z: gzWorld }], reached: true };
  }

  const span = limit * 2;
  const cellSize = span / (gridSize - 1);
  const toGrid = (v: number) =>
    Math.max(0, Math.min(gridSize - 1, Math.round((v + limit) / cellSize)));
  const toWorldX = (gx: number) => -limit + gx * cellSize;
  const toWorldZ = (gz: number) => -limit + gz * cellSize;

  const total = gridSize * gridSize;
  const blocked = new Uint8Array(total);
  for (let gz = 0; gz < gridSize; gz++) {
    const wz = toWorldZ(gz);
    for (let gx = 0; gx < gridSize; gx++) {
      const wx = toWorldX(gx);
      if (isBlockedByBoxes(wx, wz, boxes)) {
        blocked[gz * gridSize + gx] = 1;
      }
    }
  }

  const startIdx = findNearestWalkableCell(toGrid(sx), toGrid(sz), blocked, gridSize);
  const goalIdx = findNearestWalkableCell(toGrid(gxWorld), toGrid(gzWorld), blocked, gridSize);

  if (startIdx === goalIdx) {
    return {
      path: [
        goalBlocked
          ? { x: toWorldX(goalIdx % gridSize), z: toWorldZ(Math.floor(goalIdx / gridSize)) }
          : { x: gxWorld, z: gzWorld },
      ],
      reached: true,
    };
  }

  const gScore = new Float32Array(total);
  gScore.fill(1e9);
  const fScore = new Float32Array(total);
  fScore.fill(1e9);
  const parent = new Int16Array(total);
  parent.fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);

  const goalCx = goalIdx % gridSize;
  const goalCz = Math.floor(goalIdx / gridSize);
  const heuristic = (idx: number) => {
    const cx = idx % gridSize;
    const cz = Math.floor(idx / gridSize);
    const dx = Math.abs(cx - goalCx);
    const dz = Math.abs(cz - goalCz);
    return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
  };

  gScore[startIdx] = 0;
  fScore[startIdx] = heuristic(startIdx);
  const open: number[] = [startIdx];
  inOpen[startIdx] = 1;

  let reached = false;
  let closestIdx = startIdx;
  let closestH = heuristic(startIdx);

  while (open.length > 0) {
    let bestPos = 0;
    let bestF = fScore[open[0]];
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }
    const curr = open[bestPos];
    open[bestPos] = open[open.length - 1];
    open.pop();
    inOpen[curr] = 0;

    const currH = heuristic(curr);
    if (currH < closestH) {
      closestH = currH;
      closestIdx = curr;
    }

    if (curr === goalIdx) {
      reached = true;
      break;
    }

    closed[curr] = 1;
    const cx = curr % gridSize;
    const cz = Math.floor(curr / gridSize);

    for (let d = 0; d < DIRS.length; d++) {
      const [ox, oz, cost] = DIRS[d];
      const nx = cx + ox;
      const nz = cz + oz;
      if (nx < 0 || nx >= gridSize || nz < 0 || nz >= gridSize) continue;
      const nIdx = nz * gridSize + nx;
      if (closed[nIdx] || blocked[nIdx]) continue;

      // Prevent diagonal corner cutting across blocked cells
      if (ox !== 0 && oz !== 0) {
        if (blocked[cz * gridSize + nx] || blocked[nz * gridSize + cx]) continue;
      }

      const tentativeG = gScore[curr] + cost;
      if (tentativeG < gScore[nIdx]) {
        parent[nIdx] = curr;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + heuristic(nIdx);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  const endIdx = reached ? goalIdx : closestIdx;
  if (!reached && endIdx === startIdx) {
    return {
      path: [{ x: toWorldX(endIdx % gridSize), z: toWorldZ(Math.floor(endIdx / gridSize)) }],
      reached: false,
    };
  }

  // Reconstruct raw cell centers from start to goal (or closest reachable point)
  const raw: NavWaypoint[] = [];
  let trace = endIdx;
  while (trace !== -1 && trace !== startIdx) {
    raw.push({
      x: toWorldX(trace % gridSize),
      z: toWorldZ(Math.floor(trace / gridSize)),
    });
    trace = parent[trace];
  }
  raw.reverse();
  if (reached && !goalBlocked) {
    raw.push({ x: gxWorld, z: gzWorld });
  }

  if (raw.length <= 1) {
    return {
      path: raw.length === 1 ? raw : [{ x: gxWorld, z: gzWorld }],
      reached,
    };
  }

  // String-pulling path smoothing for natural straight diagonals around obstacles
  const smoothed: NavWaypoint[] = [];
  let anchorX = sx;
  let anchorZ = sz;
  let cursor = 0;

  while (cursor < raw.length) {
    let farthest = cursor;
    for (let probe = raw.length - 1; probe > cursor; probe--) {
      if (hasLineOfSight(anchorX, anchorZ, raw[probe].x, raw[probe].z, boxes, limit)) {
        farthest = probe;
        break;
      }
    }
    const wp = raw[farthest];
    smoothed.push(wp);
    anchorX = wp.x;
    anchorZ = wp.z;
    cursor = farthest + 1;
  }

  return {
    path: smoothed.length > 0 ? smoothed : [{ x: gxWorld, z: gzWorld }],
    reached,
  };
}
