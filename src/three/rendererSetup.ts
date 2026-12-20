import * as THREE from 'three';
import { getTownQualityPreference } from './townOptimizer';

export interface RendererSetupResult {
  renderer: THREE.WebGLRenderer;
  isWebGL2: boolean;
  isSoftwareGl: boolean;
  isLowEnd: boolean;
  isMobile: boolean;
  modeLabel: string;
  afterDraw: (cb: () => void) => number;
}

export function detectSoftwareWebGL(): {
  isSoftwareGl: boolean;
  isLowEnd: boolean;
  isMobile: boolean;
  hasWebGL2: boolean;
  hasWebGL1: boolean;
  gpuName: string;
} {
  let hasWebGL2 = false;
  let hasWebGL1 = false;
  let gpuName = 'Unknown GPU';
  let isSoftwareGl = false;
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : null;
  const devMem = nav?.deviceMemory;
  const cores = nav?.hardwareConcurrency;
  const isMobileUa = nav ? /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent) : false;

  const probeCanvas = document.createElement('canvas');
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;

  try {
    gl = probeCanvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: false,
    }) as WebGL2RenderingContext | null;
    if (gl) {
      hasWebGL2 = true;
    } else {
      gl = (probeCanvas.getContext('webgl', {
        failIfMajorPerformanceCaveat: false,
      }) ||
        probeCanvas.getContext('experimental-webgl', {
          failIfMajorPerformanceCaveat: false,
        })) as WebGLRenderingContext | null;
      if (gl) {
        hasWebGL1 = true;
      }
    }

    if (!gl) {
      return {
        isSoftwareGl: true,
        isLowEnd: true,
        isMobile: isMobileUa,
        hasWebGL2: false,
        hasWebGL1: false,
        gpuName: 'Unavailable',
      };
    }

    // Also check WebGL1 availability separately when WebGL2 exists
    if (hasWebGL2) hasWebGL1 = true;

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    gpuName = String(gl.getParameter(param) || 'WebGL GPU');
    isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuName);

    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    isSoftwareGl = true;
  }

  const pref = getTownQualityPreference();
  const isWeakGpu = /Adreno\s*\(TM\)\s*[1-6]|Mali-(4|T[4-7]|G31|G51|G52|G57|G68)|PowerVR|IMG|VideoCore|Intel\s*\(R\)\s*(HD|UHD)\s*Graphics\s*(2|3|4|5|600|605|610|615|620)?/i.test(gpuName);
  const autoLowEnd =
    isSoftwareGl ||
    isWeakGpu ||
    (typeof devMem === 'number' && devMem <= 4) ||
    (isMobileUa && (typeof devMem === 'number' ? devMem <= 6 : (cores ?? 4) <= 8)) ||
    (typeof cores === 'number' && cores <= 4);

  const isLowEnd = pref === 'low' ? true : pref === 'high' ? false : autoLowEnd;

  return { isSoftwareGl, isLowEnd, isMobile: isMobileUa, hasWebGL2, hasWebGL1, gpuName };
}

export function createSafeWebGLRenderer(containerWidth: number, containerHeight: number): RendererSetupResult {
  const probe = detectSoftwareWebGL();
  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';

  const attempts: Array<{
    type: 'webgl2' | 'webgl' | 'experimental-webgl';
    attrs: WebGLContextAttributes;
    antialiasFlag: boolean;
  }> = [
    {
      type: 'webgl2',
      attrs: {
        alpha: false,
        antialias: !probe.isLowEnd && !probe.isMobile,
        powerPreference: probe.isLowEnd || probe.isMobile ? 'low-power' : 'high-performance',
        failIfMajorPerformanceCaveat: false,
      },
      antialiasFlag: !probe.isLowEnd && !probe.isMobile,
    },
    {
      type: 'webgl2',
      attrs: {
        alpha: false,
        antialias: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      },
      antialiasFlag: false,
    },
    {
      type: 'webgl',
      attrs: {
        alpha: false,
        antialias: !probe.isLowEnd,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      },
      antialiasFlag: !probe.isLowEnd,
    },
    {
      type: 'webgl',
      attrs: {
        alpha: false,
        antialias: false,
        failIfMajorPerformanceCaveat: false,
      },
      antialiasFlag: false,
    },
    {
      type: 'experimental-webgl',
      attrs: {
        alpha: false,
        antialias: false,
        failIfMajorPerformanceCaveat: false,
      },
      antialiasFlag: false,
    },
  ];

  let chosenContext: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  let usedAntialias = false;

  for (const attempt of attempts) {
    try {
      const ctx = canvas.getContext(attempt.type, attempt.attrs) as
        | WebGLRenderingContext
        | WebGL2RenderingContext
        | null;
      if (ctx) {
        chosenContext = ctx;
        usedAntialias = attempt.antialiasFlag;
        break;
      }
    } catch {
      // Try next fallback
    }
  }

  if (!chosenContext) {
    throw new Error(
      `Thiết bị chưa bật WebGL (WebGL2: ${probe.hasWebGL2 ? 'có' : 'KHÔNG'} | WebGL1: ${probe.hasWebGL1 ? 'có' : 'KHÔNG'}).`
    );
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: chosenContext,
    antialias: usedAntialias,
    powerPreference: 'default',
    failIfMajorPerformanceCaveat: false,
  });

  const isWebGL2 = renderer.capabilities.isWebGL2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(
    probe.isLowEnd
      ? 0.85
      : probe.isMobile
        ? 1
        : Math.min(window.devicePixelRatio || 1, isWebGL2 ? 1.5 : 1.25)
  );
  renderer.setSize(containerWidth, containerHeight, false);

  // Enable real-time shadow maps only on mid/high-end desktop WebGL2; mobile & low-RAM use crisp ground contact shadows
  renderer.shadowMap.enabled = isWebGL2 && !probe.isLowEnd && !probe.isMobile;
  if (renderer.shadowMap.enabled) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const afterDraw = (cb: () => void): number => {
    const gl = renderer.getContext();
    if (isWebGL2 && typeof (gl as WebGL2RenderingContext).fenceSync === 'function') {
      const gl2 = gl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      const poll = (): number => {
        const state = sync && gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
        if (state === gl2.UNSIGNALED) {
          return window.setTimeout(poll, 5);
        }
        if (sync) gl2.deleteSync(sync);
        return window.setTimeout(cb, 80);
      };
      return window.setTimeout(poll, 5);
    }
    gl.finish();
    return window.setTimeout(cb, 80);
  };

  const modeLabel = probe.isSoftwareGl
    ? isWebGL2
      ? 'WebGL2 · Chế độ tiết kiệm'
      : 'WebGL1 · Chế độ tiết kiệm'
    : isWebGL2
      ? 'WebGL2 · Sẵn sàng'
      : 'WebGL1 · Tương thích máy cũ';

  return {
    renderer,
    isWebGL2,
    isSoftwareGl: probe.isSoftwareGl,
    isLowEnd: probe.isLowEnd,
    isMobile: probe.isMobile,
    modeLabel,
    afterDraw,
  };
}
