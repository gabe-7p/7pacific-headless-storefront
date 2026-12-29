import { createTrail, fadeTrail, stampStrength, stampTrail, type Trail } from './ditherTrail';
import type { FooterDitherSettings } from './FooterDitherBackground';

/**
 * The footer dither's engine: raw WebGL, one rectangle and one shader. It owns
 * the canvas and the video it adds to `stage`, and `destroy()` takes both away
 * with every listener and GPU resource. Loaded in the browser only
 * (FooterDitherBackground imports it when the footer is near).
 */
export type FooterDither = {
  /** Plays and draws while true; stops both while false (off screen, hidden tab). */
  setActive: (isActive: boolean) => void;
  destroy: () => void;
};

/** The 4x4 Bayer matrix: the order in which a block's 16 cells light up. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  void main() {
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 uResolution;   // canvas size, device pixels
  uniform float uDot;         // dot side, whole device pixels
  uniform vec2 uCover;        // share of the video visible on each axis
  uniform vec2 uFocus;        // where that window sits, 0-1
  uniform float uBrightness;
  uniform float uContrast;
  uniform float uVideoDensity;
  uniform float uTrailDensity;
  uniform vec3 uBackground;
  uniform vec3 uDotColor;
  uniform vec3 uTrailColor;
  uniform sampler2D uVideo;
  uniform sampler2D uTrail;
  uniform sampler2D uBayer;

  void main() {
    // Work in dots counted from the top left, so the grid stays put on resize.
    vec2 pixel = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
    vec2 cell = floor(pixel / uDot);

    // Every pixel of a dot reads the same spot: the dot's centre.
    vec2 uv = (cell + 0.5) * uDot / uResolution;

    // This cell's threshold: (rank + 0.5) / 16.
    float threshold = texture2D(uBayer, (mod(cell, 4.0) + 0.5) / 4.0).r * 255.0 / 256.0;

    // Video brightness decides how many of a block's cells pass.
    vec3 rgb = texture2D(uVideo, uv * uCover + (1.0 - uCover) * uFocus).rgb;
    float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722)) + uBrightness;
    float video = clamp((luma - 0.5) * uContrast + 0.5, 0.0, 1.0) * uVideoDensity;

    // The trail goes through the same thresholds, so it lands on the same grid.
    float trail = texture2D(uTrail, uv).r * uTrailDensity;

    vec3 color = uBackground;
    if (video > threshold) color = uDotColor;
    if (trail > threshold) color = uTrailColor;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const UNIFORMS = [
  'uResolution',
  'uDot',
  'uCover',
  'uFocus',
  'uBrightness',
  'uContrast',
  'uVideoDensity',
  'uTrailDensity',
  'uBackground',
  'uDotColor',
  'uTrailColor',
  'uVideo',
  'uTrail',
  'uBayer',
] as const;

type Rgb = [number, number, number];

/** A CSS variable's colour as 0–1 RGB, whatever notation it's written in. */
const readColor = (variable: string): Rgb => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d');
  if (!context) return [0, 0, 0];
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
  return [red / 255, green / 255, blue / 255];
};

const createTexture = (gl: WebGLRenderingContext, filter: number, wrap: number) => {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return texture;
};

const uploadGray = (
  gl: WebGLRenderingContext,
  width: number,
  height: number,
  bytes: Uint8Array
) => {
  // Rows are one byte per cell, so they aren't padded to WebGL's default 4.
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.LUMINANCE,
    width,
    height,
    0,
    gl.LUMINANCE,
    gl.UNSIGNED_BYTE,
    bytes
  );
};

/** Compiles the shaders and builds every GPU resource; null if the browser can't. */
const createProgram = (gl: WebGLRenderingContext, settings: FooterDitherSettings) => {
  const program = gl.createProgram();
  const shaders = (
    [
      [gl.VERTEX_SHADER, VERTEX_SHADER],
      [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
    ] as const
  ).map(([type, source]) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  // Flagged for deletion now; freed together with the program.
  shaders.forEach((shader) => gl.deleteShader(shader));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  const uniforms = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])
  ) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

  // One triangle that covers the canvas.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'aPosition');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  gl.activeTexture(gl.TEXTURE2);
  const bayer = createTexture(gl, gl.NEAREST, gl.CLAMP_TO_EDGE);
  uploadGray(gl, 4, 4, new Uint8Array(BAYER.map((rank) => rank * 16 + 8)));
  gl.activeTexture(gl.TEXTURE1);
  const trail = createTexture(gl, gl.LINEAR, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  const video = createTexture(gl, gl.LINEAR, gl.CLAMP_TO_EDGE);

  gl.uniform1i(uniforms.uVideo, 0);
  gl.uniform1i(uniforms.uTrail, 1);
  gl.uniform1i(uniforms.uBayer, 2);
  gl.uniform2f(uniforms.uFocus, settings.videoFocus.x, settings.videoFocus.y);
  gl.uniform1f(uniforms.uBrightness, settings.videoBrightness);
  gl.uniform1f(uniforms.uContrast, settings.videoContrast);
  gl.uniform1f(uniforms.uVideoDensity, settings.videoDensity);
  gl.uniform1f(uniforms.uTrailDensity, settings.trailDensity);
  gl.uniform3fv(uniforms.uBackground, readColor(settings.backgroundColor));
  gl.uniform3fv(uniforms.uDotColor, readColor(settings.dotColor));
  gl.uniform3fv(uniforms.uTrailColor, readColor(settings.trailColor));

  const dispose = () => {
    [bayer, trail, video].forEach((texture) => gl.deleteTexture(texture));
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };
  return { uniforms, dispose };
};

/** What the trail quiets down over, so copy stays readable under the pointer. */
const TEXT_SELECTOR = 'a, button, input, label, p';

export const createFooterDither = ({
  stage,
  pointerTarget,
  videoSrc,
  settings,
}: {
  stage: HTMLElement;
  pointerTarget: HTMLElement;
  videoSrc: string;
  settings: FooterDitherSettings;
}): FooterDither | null => {
  // Made here rather than in JSX: a canvas whose context was released can't be
  // reused, and React's strict-mode remount would hand the same one back.
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  let program = createProgram(gl, settings);
  if (!program) return null;

  const show = (isShown: boolean) => canvas.classList.toggle('opacity-0', !isShown);
  canvas.className =
    'absolute inset-0 size-full opacity-0 transition-opacity duration-500 ease-(--ease-brand)';

  // In the document (Safari may not decode a detached video), under the canvas.
  const video = document.createElement('video');
  video.className = 'absolute size-px opacity-0';
  // Before `src`: without it the CDN's frames can't be read into WebGL.
  video.crossOrigin = 'anonymous';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = videoSrc;
  stage.append(video, canvas);

  let trail: Trail = createTrail(1, 1);
  let trailBytes = new Uint8Array(1);
  let isTrailAlive = false;
  let isActive = false;
  let isDestroyed = false;
  let hasVideoFrame = false;
  let frameId = 0;
  let lastFrameAt = 0;
  let lastVideoTime = -1;
  let lastPointer: { x: number; y: number; at: number } | null = null;

  const uploadTrail = () => {
    for (let i = 0; i < trailBytes.length; i++) trailBytes[i] = (trail.values[i] ?? 0) * 255;
    gl.activeTexture(gl.TEXTURE1);
    uploadGray(gl, trail.cols, trail.rows, trailBytes);
  };

  const uploadVideo = () => {
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    lastVideoTime = video.currentTime;
    hasVideoFrame = true;
  };

  const draw = () => {
    if (!program || !hasVideoFrame) return;
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /** The uniforms that depend on the canvas's or the video's size. */
  const updateGeometry = () => {
    if (!program || !canvas.width || !canvas.clientWidth) return;
    const { uniforms } = program;
    const pixelRatio = canvas.width / canvas.clientWidth;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
    // Whole device pixels, or dots would come out uneven on a 1.25x screen.
    gl.uniform1f(uniforms.uDot, Math.max(1, Math.round(settings.dotSize * pixelRatio)));
    // object-fit: cover, as the share of the video each axis shows.
    const stageRatio = canvas.width / canvas.height;
    const videoRatio = video.videoWidth ? video.videoWidth / video.videoHeight : stageRatio;
    gl.uniform2f(
      uniforms.uCover,
      Math.min(1, stageRatio / videoRatio),
      Math.min(1, videoRatio / stageRatio)
    );
  };

  const resize = (width: number, height: number) => {
    if (!width || !height) return;
    canvas.width = width;
    canvas.height = height;
    trail = createTrail(canvas.clientWidth, canvas.clientHeight);
    trailBytes = new Uint8Array(trail.values.length);
    isTrailAlive = false;
    lastPointer = null;
    uploadTrail();
    updateGeometry();
    // Resizing clears the canvas; redraw now so it doesn't blink.
    draw();
  };

  const renderFrame = (now: number) => {
    frameId = requestAnimationFrame(renderFrame);
    const elapsed = (now - lastFrameAt) / 1000;
    lastFrameAt = now;

    const hasNewVideo =
      video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.currentTime !== lastVideoTime;
    const wasTrailAlive = isTrailAlive;
    // Nothing moved since the last draw: leave the canvas as it is.
    if (!hasNewVideo && !wasTrailAlive) return;

    if (hasNewVideo) {
      const isFirst = !hasVideoFrame;
      uploadVideo();
      if (isFirst) {
        updateGeometry();
        show(true);
      }
    }
    if (wasTrailAlive) {
      isTrailAlive = fadeTrail(trail, elapsed, settings.fadeSeconds);
      uploadTrail();
    }
    draw();
  };

  const stop = () => {
    cancelAnimationFrame(frameId);
    frameId = 0;
    video.pause();
  };

  const start = () => {
    if (frameId || !program) return;
    lastFrameAt = performance.now();
    frameId = requestAnimationFrame(renderFrame);
    video.play().catch((error: unknown) => {
      // Autoplay is blocked (iOS Low Power Mode): back to the still. A pause()
      // landing before playback began rejects too, as AbortError; that's fine.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      destroy();
    });
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || !isActive) return;
    const bounds = canvas.getBoundingClientRect();
    const point = {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
      at: event.timeStamp,
    };
    const from = lastPointer;
    lastPointer = point;
    if (!from) return;
    const distance = Math.hypot(point.x - from.x, point.y - from.y);
    const isOverText = event.target instanceof Element && event.target.closest(TEXT_SELECTOR);
    stampTrail(trail, {
      from,
      to: point,
      radius: settings.trailRadius,
      strength:
        stampStrength(distance, (point.at - from.at) / 1000) *
        (isOverText ? settings.trailOverText : 1),
    });
    isTrailAlive = true;
  };
  const handlePointerLeave = () => {
    lastPointer = null;
  };

  const handleContextLost = (event: Event) => {
    // Tells the browser we'll take the context back; the still shows meanwhile.
    event.preventDefault();
    show(false);
    stop();
    program = null;
    hasVideoFrame = false;
    lastVideoTime = -1;
  };
  const handleContextRestored = () => {
    program = createProgram(gl, settings);
    if (!program) return destroy();
    resize(canvas.width, canvas.height);
    if (isActive) start();
  };

  const observer = new ResizeObserver(([entry]) => {
    if (!entry) return;
    // Exact device pixels where the browser reports them (not Safari).
    const exact = entry.devicePixelContentBoxSize?.[0];
    const { width, height } = entry.contentRect;
    resize(
      exact?.inlineSize ?? Math.round(width * devicePixelRatio),
      exact?.blockSize ?? Math.round(height * devicePixelRatio)
    );
  });
  try {
    observer.observe(canvas, { box: 'device-pixel-content-box' });
  } catch {
    observer.observe(canvas);
  }

  const destroy = () => {
    if (isDestroyed) return;
    isDestroyed = true;
    stop();
    observer.disconnect();
    pointerTarget.removeEventListener('pointermove', handlePointerMove);
    pointerTarget.removeEventListener('pointerleave', handlePointerLeave);
    canvas.removeEventListener('webglcontextlost', handleContextLost);
    canvas.removeEventListener('webglcontextrestored', handleContextRestored);
    video.removeEventListener('error', destroy);
    // Dropping the source is what stops the download.
    video.removeAttribute('src');
    video.load();
    program?.dispose();
    program = null;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    video.remove();
    canvas.remove();
  };

  pointerTarget.addEventListener('pointermove', handlePointerMove, { passive: true });
  pointerTarget.addEventListener('pointerleave', handlePointerLeave);
  canvas.addEventListener('webglcontextlost', handleContextLost);
  canvas.addEventListener('webglcontextrestored', handleContextRestored);
  video.addEventListener('error', destroy);

  return {
    setActive: (next) => {
      if (isDestroyed) return;
      isActive = next;
      if (next) start();
      else stop();
    },
    destroy,
  };
};
