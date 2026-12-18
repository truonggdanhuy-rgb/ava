import * as THREE from 'three';

export interface RendererSetupResult {
  renderer: THREE.WebGLRenderer;
  isWebGL2: boolean;
  isSoftwareGl: boolean;
  modeLabel: string;
  afterDraw: (cb: () => void) => number;
}

export function detectSoftwareWebGL(): {
  isSoftwareGl: boolean;
  hasWebGL2: boolean;
  hasWebGL1: boolean;
  gpuName: string;
} {
  let hasWebGL2 = false;
  let hasWebGL1 = false;
  let gpuName = 'Unknown GPU';
  let isSoftwareGl = false;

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
      return { isSoftwareGl: true, hasWebGL2: false, hasWebGL1: false, gpuName: 'Unavailable' };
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

  return { isSoftwareGl, hasWebGL2, hasWebGL1, gpuName };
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
        antialias: !probe.isSoftwareGl,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false,
      },
      antialiasFlag: !probe.isSoftwareGl,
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
        antialias: !probe.isSoftwareGl,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      },
      antialiasFlag: !probe.isSoftwareGl,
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
    probe.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isWebGL2 ? 1.5 : 1.25)
  );
  renderer.setSize(containerWidth, containerHeight, false);

  // Enable real-time shadow maps on GPU WebGL2; WebGL1 devices rely on soft contact shadow discs for crisp 60fps
  renderer.shadowMap.enabled = isWebGL2 && !probe.isSoftwareGl;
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
    modeLabel,
    afterDraw,
  };
}
