/**
 * Single Refined WebGL2 Interferometric Optical Field
 * ---------------------------------------------------
 * One continuous GLSL ES 3.00 optical bench shader whose physical uniforms
 * smoothly interpolate between the 6 specimens (no disconnected screensavers).
 * Features:
 *  - Smooth aperture iris bloom on initial load (zero LCP blocking)
 *  - Interactive 6-slot wavefront impulse ring buffer on aperture click
 *  - Draggable κ · σ · τ physical parameter calibration dials
 *  - Continuous live telemetry + 1D optical phase cross-section for SVG oscilloscope
 *  - Auto-pause via IntersectionObserver + manual pause control (WCAG 2.2.2)
 *  - Full prefers-reduced-motion support
 */
import type { OpticalRegime } from '../data/content';

const MAX_IMPULSES = 6;

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform vec2  uResolution;
uniform float uTime;
uniform float uApertureOpen;  // 0.06 -> 1.0 smooth entrance iris
uniform vec2  uPointer;       // normalized [-1, 1] inside aperture
uniform vec2  uPointerVel;    // smoothed pointer velocity
uniform float uCurvature;     // gravitational / lens bending
uniform float uFlowShear;     // fluid streamline shear & curl
uniform float uDispersion;    // chromatic micro-dispersion
uniform float uThermalMix;    // blackbody thermal continuum
uniform float uHarmonicOrder; // interferometric harmonic multiplicity
uniform float uThemeDark;     // 0 = daylight plate surround, 1 = darkroom
uniform vec4  uImpulses[6];   // xy = pos, z = startTime, w = active (0/1)

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

// Sum damped radial optical wavefront ripples triggered by pointer clicks
float impulseWave(vec2 p, float shift, out float rimGlow) {
  float sum = 0.0;
  rimGlow = 0.0;
  for (int i = 0; i < 6; i++) {
    vec4 imp = uImpulses[i];
    if (imp.w < 0.5) continue;
    float age = uTime - imp.z;
    if (age < 0.0 || age > 4.2) continue;
    vec2 dv = p - imp.xy;
    float d = length(dv);
    float frontR = age * (0.52 + 0.24 * uFlowShear);
    float delta = d - frontR;
    float env = exp(-delta * delta * 26.0) * exp(-age * 0.92);
    float carrier = cos((delta * (22.0 + 10.0 * uCurvature)) + shift * 1.35);
    sum += carrier * env * 0.72;
    rimGlow += exp(-abs(delta) * 28.0) * exp(-age * 1.15);
  }
  return sum;
}

// Evaluate unified scalar optical phase at position p with chromatic offset shift
float opticalPhase(vec2 p, float shift, out float impGlow) {
  vec2 d = p - uPointer;
  float r2 = dot(d, d) + 0.045;
  float r  = sqrt(r2);

  // 1) Smooth gravitational / optical lens deflection around cursor & center
  vec2 centerD = p;
  float cr = length(centerD) + 0.06;
  float lensK = (0.14 + 0.36 * uCurvature) * (1.0 + shift * 0.22);
  vec2 warped = p - (centerD / (cr * cr + 0.28)) * lensK * 0.27;
  warped -= (d / (r2 + 0.12)) * (0.06 + 0.13 * uCurvature) * (1.0 + shift * 0.35);

  // 2) Continuous curl-like streamline shear driven by flowShear + pointer velocity
  float t = uTime * (0.28 + 0.22 * uFlowShear);
  float nA = fbm(warped * (1.8 + 0.7 * uFlowShear) + vec2(t * 0.55, -t * 0.22));
  float nB = fbm(warped * 2.3 + vec2(-t * 0.31, t * 0.44) + nA * (0.45 + 0.9 * uFlowShear));
  vec2 shear = vec2(nA - 0.5, nB - 0.5) * (0.18 + 0.72 * uFlowShear);
  warped += shear * 0.42 + uPointerVel * exp(-r * 2.2) * 0.18;

  // 3) Interactive click wavefront impulse refracted through the warped field
  float waveTerm = impulseWave(warped, shift, impGlow);

  // 4) Interferometric phase & caustic wave crests
  float dist = length(warped);
  float ang  = atan(warped.y, warped.x);
  float harmonics = cos(ang * uHarmonicOrder - t * 0.65 + nA * 2.4) * (0.10 + 0.12 * uCurvature);
  float radial = dist * (9.5 + 3.4 * uCurvature) - t * 1.15 + harmonics * 3.0 + shift * 0.42 + waveTerm * 2.1;

  float fringe = cos(radial);
  float caustic = pow(abs(fringe), 4.0) * 0.62
    + exp(-abs(dist - (0.46 + 0.08 * sin(t * 0.7))) * (10.5 - 3.5 * uFlowShear)) * (0.55 + 0.65 * uCurvature);

  float stria = sin(warped.y * 22.0 + nB * 7.5 - t * 1.8) * 0.5 + 0.5;
  float streamTerm = pow(stria, 3.0) * 0.38 * uFlowShear;

  float fineMesh = pow(max(0.0, cos(warped.x * 16.0 + nA * 2.0) * cos(warped.y * 16.0 - nB * 2.0)), 6.0);
  float nodeTerm = fineMesh * 0.28 * smoothstep(3.0, 6.0, uHarmonicOrder);

  return caustic + streamTerm + nodeTerm + max(0.0, waveTerm) * 0.55;
}

vec3 thermalPalette(float x) {
  vec3 c0 = vec3(0.04, 0.05, 0.09);
  vec3 c1 = vec3(0.32, 0.10, 0.08);
  vec3 c2 = vec3(0.85, 0.25, 0.12);
  vec3 c3 = vec3(0.97, 0.84, 0.68);
  vec3 col = mix(c0, c1, smoothstep(0.0, 0.35, x));
  col = mix(col, c2, smoothstep(0.30, 0.72, x));
  col = mix(col, c3, smoothstep(0.68, 1.12, x));
  return col;
}

void main() {
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  vec2 p = (vUv * 2.0 - 1.0) * aspect;

  float disp = 0.08 + 0.55 * uDispersion;
  float gR, gG, gB;
  float fR = opticalPhase(p,  disp, gR);
  float fG = opticalPhase(p,  0.0,  gG);
  float fB = opticalPhase(p, -disp, gB);

  vec3 baseObsidian = vec3(0.027, 0.031, 0.043);
  vec3 silverLight  = vec3(0.925, 0.918, 0.894);
  vec3 coolRefract  = vec3(0.66, 0.76, 0.86);
  vec3 vermilion    = vec3(0.851, 0.255, 0.118);

  vec3 opticalCol = baseObsidian;
  opticalCol += vec3(fR, fG, fB) * silverLight * 0.54;

  float chromaEdge = clamp((fR - fB) * 1.4, -1.0, 1.0);
  opticalCol += max(0.0, chromaEdge) * vermilion * (0.36 + 0.32 * uDispersion);
  opticalCol += max(0.0, -chromaEdge) * coolRefract * (0.28 + 0.28 * uDispersion);

  // Subtle incandescent crest on click-induced wavefronts
  float impRim = clamp((gR + gG + gB) * 0.33, 0.0, 1.2);
  opticalCol += mix(silverLight, vermilion, 0.55 + 0.35 * uThermalMix) * impRim * 0.34;

  float energy = clamp((fR + fG + fB) * 0.36 + impRim * 0.22, 0.0, 1.3);
  vec3 thermalCol = thermalPalette(energy);
  vec3 col = mix(opticalCol, thermalCol, uThermalMix * 0.74);

  // Calibrated pointer focus glow
  float curDist = length(p - uPointer);
  col += vermilion * exp(-curDist * 6.5) * 0.19;

  // Precision circular optical iris bloom + calibrated lens ring
  float rad = length(p);
  float irisR = mix(0.06, 0.86, uApertureOpen);
  float lensMask = 1.0 - smoothstep(irisR - 0.04, irisR + 0.30, rad);
  float innerRing = exp(-abs(rad - irisR) * 85.0) * (0.18 + 0.22 * (1.0 - uApertureOpen));
  col = mix(baseObsidian * (0.85 + 0.15 * uThemeDark), col, lensMask)
    + mix(silverLight, vermilion, (1.0 - uApertureOpen) * 0.7) * innerRing;

  // Filmic tone curve + ultra-fine darkroom grain
  col = col / (col + vec3(0.88)) * 1.38;
  float grain = (hash21(gl_FragCoord.xy + fract(uTime * 17.0) * 100.0) - 0.5) * 0.024;
  col = clamp(col + grain, 0.0, 1.0);

  outColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error('Unable to create WebGL2 shader');
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Shader compile error: ${log ?? 'unknown'}`);
  }
  return sh;
}

export type OpticalDialParam = 'curvature' | 'flowShear' | 'thermalMix';

export interface OpticalTelemetry {
  x: number;
  y: number;
  vel: number;
  curvature: number;
  flowShear: number;
  thermalMix: number;
  harmonicOrder: number;
  reticleDeg: number;
  wavePoints: string;
  isManual: boolean;
  regime: OpticalRegime;
}

export class OpticalField {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext | null;
  private readonly program: WebGLProgram | null = null;
  private readonly uniforms: Record<string, WebGLUniformLocation | null> = {};

  private rafId = 0;
  private lastTs = 0;
  private lastTelemetryTs = 0;
  private elapsed = 0;
  private apertureOpen = 0.06;
  private inViewport = true;
  private userPaused = false;
  private reducedMotion = false;
  private isDarkTheme = false;

  private targetPointer = { x: 0.08, y: -0.05 };
  private pointer = { x: 0.08, y: -0.05 };
  private pointerVel = { x: 0, y: 0 };

  private targetRegime: OpticalRegime;
  private manualOverrides: Partial<Record<OpticalDialParam, number>> = {};

  private current = {
    curvature: 0.28,
    flowShear: 0.22,
    dispersion: 0.18,
    thermalMix: 0.0,
    harmonicOrder: 2.0,
  };

  // Ring buffer of 6 click wavefront impulses (xy, startTime, active)
  private readonly impulses = new Float32Array(MAX_IMPULSES * 4);
  private impulseCursor = 0;

  private readonly onTelemetry?: (t: OpticalTelemetry) => void;
  private readonly observer: IntersectionObserver;
  private readonly resizeObserver: ResizeObserver;
  private readonly mqReduced: MediaQueryList;
  private readonly cleanups: Array<() => void> = [];

  constructor(
    canvas: HTMLCanvasElement,
    initialRegime: OpticalRegime,
    onTelemetry?: (t: OpticalTelemetry) => void,
  ) {
    this.canvas = canvas;
    this.targetRegime = initialRegime;
    this.current = {
      curvature: initialRegime.curvature,
      flowShear: initialRegime.flowShear,
      dispersion: initialRegime.dispersion,
      thermalMix: initialRegime.thermalMix,
      harmonicOrder: initialRegime.harmonicOrder,
    };
    this.onTelemetry = onTelemetry;

    this.mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = this.mqReduced.matches;
    this.apertureOpen = this.reducedMotion ? 1.0 : 0.06;

    const onReducedChange = (e: MediaQueryListEvent) => {
      this.reducedMotion = e.matches;
      if (this.reducedMotion) this.apertureOpen = 1.0;
      this.renderSingleFrame();
      this.emitTelemetry();
    };
    this.mqReduced.addEventListener('change', onReducedChange);
    this.cleanups.push(() => this.mqReduced.removeEventListener('change', onReducedChange));

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.gl = gl;

    if (gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      const prog = gl.createProgram();
      if (prog) {
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          this.program = prog;
          for (const name of [
            'uResolution',
            'uTime',
            'uApertureOpen',
            'uPointer',
            'uPointerVel',
            'uCurvature',
            'uFlowShear',
            'uDispersion',
            'uThermalMix',
            'uHarmonicOrder',
            'uThemeDark',
            'uImpulses',
          ]) {
            this.uniforms[name] = gl.getUniformLocation(prog, name);
          }
        }
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      }
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        this.inViewport = entries[0]?.isIntersecting ?? true;
        this.syncLoop();
      },
      { threshold: 0.04 },
    );
    this.observer.observe(canvas);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
    this.bindPointer();
    this.renderSingleFrame();
    this.emitTelemetry();
    this.syncLoop();
  }

  public setRegime(regime: OpticalRegime): void {
    this.targetRegime = regime;
    this.manualOverrides = {};
    if (this.reducedMotion || this.userPaused) {
      this.current = {
        curvature: regime.curvature,
        flowShear: regime.flowShear,
        dispersion: regime.dispersion,
        thermalMix: regime.thermalMix,
        harmonicOrder: regime.harmonicOrder,
      };
      this.renderSingleFrame();
    }
    this.emitTelemetry();
  }

  public setManualParam(param: OpticalDialParam, value: number): void {
    const clamped =
      param === 'curvature'
        ? Math.max(0.05, Math.min(1.0, value))
        : Math.max(0.0, Math.min(1.0, value));
    this.manualOverrides[param] = clamped;
    if (this.reducedMotion || this.userPaused) {
      this.current[param] = clamped;
      this.renderSingleFrame();
    }
    this.emitTelemetry();
  }

  public clearManualOverrides(): void {
    this.manualOverrides = {};
    if (this.reducedMotion || this.userPaused) {
      this.current.curvature = this.targetRegime.curvature;
      this.current.flowShear = this.targetRegime.flowShear;
      this.current.thermalMix = this.targetRegime.thermalMix;
      this.renderSingleFrame();
    }
    this.emitTelemetry();
  }

  public isManualOverride(): boolean {
    return Object.keys(this.manualOverrides).length > 0;
  }

  public emitImpulse(nx: number, ny: number): void {
    const base = this.impulseCursor * 4;
    this.impulses[base] = nx;
    this.impulses[base + 1] = ny;
    this.impulses[base + 2] = this.elapsed;
    this.impulses[base + 3] = 1.0;
    this.impulseCursor = (this.impulseCursor + 1) % MAX_IMPULSES;
    if (this.reducedMotion || this.userPaused) {
      this.renderSingleFrame();
    }
    this.emitTelemetry();
  }

  public setThemeDark(dark: boolean): void {
    this.isDarkTheme = dark;
    if (this.reducedMotion || this.userPaused) {
      this.renderSingleFrame();
    }
  }

  public setPaused(paused: boolean): void {
    this.userPaused = paused;
    this.syncLoop();
  }

  public isPaused(): boolean {
    return this.userPaused;
  }

  private getTargetParam(param: OpticalDialParam): number {
    return this.manualOverrides[param] ?? this.targetRegime[param];
  }

  private bindPointer(): void {
    const parent = this.canvas.parentElement ?? this.canvas;
    const toNorm = (clientX: number, clientY: number) => {
      const r = this.canvas.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return null;
      const nx = ((clientX - r.left) / r.width) * 2 - 1;
      const ny = -(((clientY - r.top) / r.height) * 2 - 1);
      return {
        x: Math.max(-0.85, Math.min(0.85, nx)),
        y: Math.max(-0.85, Math.min(0.85, ny)),
      };
    };

    const onMove = (e: PointerEvent) => {
      const pt = toNorm(e.clientX, e.clientY);
      if (!pt) return;
      this.targetPointer.x = pt.x;
      this.targetPointer.y = pt.y;
      if (this.reducedMotion || this.userPaused) {
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.renderSingleFrame();
        this.emitTelemetry();
      }
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const pt = toNorm(e.clientX, e.clientY);
      if (!pt) return;
      this.targetPointer.x = pt.x;
      this.targetPointer.y = pt.y;
      this.emitImpulse(pt.x, pt.y);
    };

    const onLeave = () => {
      this.targetPointer.x = 0.08;
      this.targetPointer.y = -0.05;
    };

    parent.addEventListener('pointermove', onMove);
    parent.addEventListener('pointerdown', onDown);
    parent.addEventListener('pointerleave', onLeave);
    this.cleanups.push(() => {
      parent.removeEventListener('pointermove', onMove);
      parent.removeEventListener('pointerdown', onDown);
      parent.removeEventListener('pointerleave', onLeave);
    });
  }

  private buildWavePoints(): string {
    const samples = 44;
    const w = 100;
    const midY = 9;
    const amp = 6.2;
    const t = this.elapsed * (0.85 + this.current.flowShear * 0.9);
    const freq = 3.2 + this.current.curvature * 5.4;
    const harm = this.current.harmonicOrder;
    const px = this.pointer.x;
    const parts: string[] = [];

    for (let i = 0; i < samples; i++) {
      const u = i / (samples - 1); // 0..1
      const sx = u * 2 - 1; // -1..1
      const dx = sx - px;
      const env = Math.exp(-sx * sx * 1.65);
      let wave =
        Math.cos(sx * freq - t * 1.2 + Math.sin(sx * harm + t * 0.6) * (0.35 + 0.55 * this.current.flowShear)) *
        (0.58 + 0.35 * this.current.curvature);
      wave += Math.exp(-dx * dx * 18) * 0.48;

      // Include live impulse wavefronts in the oscilloscope trace
      for (let k = 0; k < MAX_IMPULSES; k++) {
        const b = k * 4;
        if (this.impulses[b + 3] < 0.5) continue;
        const age = this.elapsed - this.impulses[b + 2];
        if (age < 0 || age > 3.6) continue;
        const dist = Math.hypot(sx - this.impulses[b], this.pointer.y - this.impulses[b + 1]);
        const delta = dist - age * (0.52 + 0.24 * this.current.flowShear);
        wave += Math.cos(delta * 18) * Math.exp(-delta * delta * 24) * Math.exp(-age * 0.95) * 0.85;
      }

      const x = (u * w).toFixed(1);
      const y = (midY - Math.max(-1, Math.min(1, wave * env)) * amp).toFixed(2);
      parts.push(`${x},${y}`);
    }
    return parts.join(' ');
  }

  private emitTelemetry(): void {
    if (!this.onTelemetry) return;
    const speed = Math.hypot(this.pointerVel.x, this.pointerVel.y);
    const reticleDeg =
      this.current.harmonicOrder * 18 + this.pointer.x * 16 - this.pointer.y * 10 + this.elapsed * 2.4;

    this.onTelemetry({
      x: this.pointer.x,
      y: this.pointer.y,
      vel: speed,
      curvature: this.current.curvature,
      flowShear: this.current.flowShear,
      thermalMix: this.current.thermalMix,
      harmonicOrder: this.current.harmonicOrder,
      reticleDeg,
      wavePoints: this.buildWavePoints(),
      isManual: this.isManualOverride(),
      regime: this.targetRegime,
    });
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(2, Math.round(rect.width * dpr));
    const h = Math.max(2, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.gl?.viewport(0, 0, w, h);
      this.renderSingleFrame();
    }
  }

  private syncLoop(): void {
    const shouldRun =
      Boolean(this.gl && this.program) && this.inViewport && !this.userPaused && !this.reducedMotion;
    if (shouldRun && !this.rafId) {
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    } else if (!shouldRun && this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private tick = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.elapsed += dt;

    // Smooth initial aperture iris bloom (~680 ms, zero LCP block)
    if (this.apertureOpen < 0.999) {
      this.apertureOpen += (1.0 - this.apertureOpen) * (1 - Math.exp(-5.4 * dt));
      if (this.apertureOpen > 0.998) this.apertureOpen = 1.0;
    }

    // Critically damped smooth exponential morphing between optical regimes / manual dials
    const kRegime = 1 - Math.exp(-4.4 * dt);
    this.current.curvature += (this.getTargetParam('curvature') - this.current.curvature) * kRegime;
    this.current.flowShear += (this.getTargetParam('flowShear') - this.current.flowShear) * kRegime;
    this.current.dispersion += (this.targetRegime.dispersion - this.current.dispersion) * kRegime;
    this.current.thermalMix += (this.getTargetParam('thermalMix') - this.current.thermalMix) * kRegime;
    this.current.harmonicOrder += (this.targetRegime.harmonicOrder - this.current.harmonicOrder) * kRegime;

    // Smooth pointer inertia + velocity damping
    const prevX = this.pointer.x;
    const prevY = this.pointer.y;
    const kPtr = 1 - Math.exp(-7.5 * dt);
    this.pointer.x += (this.targetPointer.x - this.pointer.x) * kPtr;
    this.pointer.y += (this.targetPointer.y - this.pointer.y) * kPtr;
    const vx = (this.pointer.x - prevX) / dt;
    const vy = (this.pointer.y - prevY) / dt;
    const kVel = 1 - Math.exp(-6.0 * dt);
    this.pointerVel.x += (Math.max(-2.5, Math.min(2.5, vx)) - this.pointerVel.x) * kVel;
    this.pointerVel.y += (Math.max(-2.5, Math.min(2.5, vy)) - this.pointerVel.y) * kVel;

    this.draw();

    // Continuous telemetry at ~30 Hz so ΔX/ΔY, crosshair, Vernier & oscilloscope stay alive during braking
    if (ts - this.lastTelemetryTs >= 32) {
      this.lastTelemetryTs = ts;
      this.emitTelemetry();
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderSingleFrame(): void {
    this.draw();
  }

  private draw(): void {
    const gl = this.gl;
    if (!gl || !this.program) return;
    gl.useProgram(this.program);
    gl.uniform2f(this.uniforms.uResolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.uTime, this.elapsed);
    gl.uniform1f(this.uniforms.uApertureOpen, this.apertureOpen);
    gl.uniform2f(this.uniforms.uPointer, this.pointer.x, this.pointer.y);
    gl.uniform2f(this.uniforms.uPointerVel, this.pointerVel.x, this.pointerVel.y);
    gl.uniform1f(this.uniforms.uCurvature, this.current.curvature);
    gl.uniform1f(this.uniforms.uFlowShear, this.current.flowShear);
    gl.uniform1f(this.uniforms.uDispersion, this.current.dispersion);
    gl.uniform1f(this.uniforms.uThermalMix, this.current.thermalMix);
    gl.uniform1f(this.uniforms.uHarmonicOrder, this.current.harmonicOrder);
    gl.uniform1f(this.uniforms.uThemeDark, this.isDarkTheme ? 1.0 : 0.0);
    gl.uniform4fv(this.uniforms.uImpulses, this.impulses);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  public destroy(): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.observer.disconnect();
    this.resizeObserver.disconnect();
    for (const fn of this.cleanups) fn();
  }
}
