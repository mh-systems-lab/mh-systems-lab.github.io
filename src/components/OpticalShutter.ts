/**
 * Native WebGL2 3D Mechanical 9-Blade Optical Iris Diaphragm Shutter
 * ------------------------------------------------------------------
 * Zero external libraries. Built from first optical & mechanical principles:
 *  - 9 rigid 3D extruded metal blades pivoting around fixed outer hinge pins
 *    (Rp = 1.55) with real physical thickness, 45° CNC chamfer bevel normals,
 *    and mathematically verified non-intersecting helical Z-elevation so the
 *    hardware depth buffer resolves the cyclic 9-blade overlap cleanly.
 *  - 100% blade-local procedural surface coordinates (vLocalPos baked into the
 *    static VBO): bead-blasted matte black anodized steel micro-grain & subtle
 *    anisotropic micro-sheen rotate rigidly bolted to each blade — zero sliding.
 *  - Cook-Torrance anisotropic GGX PBR lighting (studio softbox key light +
 *    cool architectural rim light + warm Papel Baritado bounce) + exact analytic
 *    inter-blade soft contact shadows and aperture cast shadow onto the page.
 *  - 3-phase mechanical choreography (~1.16 s):
 *      0% -> ~27% partial open -> ~20% focus pullback -> 100% clear of corners.
 */

const BLADE_COUNT = 9;
const TOTAL_DURATION_MS = 1160;

// Mathematically verified hermetic rigid-body iris constants (0 outer leaks 0°..46°)
const PIVOT_R = 1.55;
const ARC_CX = -0.2;
const ARC_CY = 1.85;
const ARC_R = Math.hypot(-PIVOT_R - ARC_CX, -ARC_CY); // 2.2902
const PHI0 = Math.atan2(-ARC_CY, -PIVOT_R - ARC_CX); // -2.2012 rad (-126.12°)
const PHI_START = PHI0 - 0.66;
const PHI_END = PHI0 + 1.56;
const THETA_MAX = (46.5 * Math.PI) / 180; // clears all 4 screen corners completely

// Convert desired normalized aperture fraction f in [0..1.05] to exact mechanical pivot angle theta
function openFracToTheta(openFrac: number): number {
  const f = Math.max(0, Math.min(1.12, openFrac));
  // Tiny -0.012 rad closed pre-overlap eliminates any sub-pixel perspective pinhole at 0%
  if (f <= 0.0005) return -0.012;
  let lo = 0;
  let hi = 1.05;
  for (let k = 0; k < 14; k++) {
    const mid = (lo + hi) * 0.5;
    const cx = -PIVOT_R * Math.cos(mid);
    const cy = PIVOT_R * Math.sin(mid);
    const rOpen = ARC_R - Math.hypot(cx - ARC_CX, cy - ARC_CY);
    if (rOpen < f) lo = mid;
    else hi = mid;
  }
  // Smoothly blend out the tiny closed pre-overlap across f in [0..0.04]
  const rawTheta = Math.min(THETA_MAX * 1.08, (lo + hi) * 0.5);
  const preSeal = Math.max(0, 1 - f / 0.04) * -0.012;
  return rawTheta + preSeal;
}

/**
 * 3-phase Leica/Zeiss mechanical aperture curve (~1.16 s):
 *   0.00..0.32: 0.00 -> 0.275 (crisp partial mechanical open)
 *   0.32..0.49: 0.275 -> 0.20 (subtle focus-hunt tightening pullback)
 *   0.49..0.56: 0.20 -> 0.20  (mechanical focus-lock beat)
 *   0.56..0.95: 0.20 -> 1.10  (authoritative full swing off-screen)
 */
function shutterOpenCurve(u: number): number {
  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t));

  if (u <= 0) return 0;
  if (u < 0.32) return 0.275 * easeOutCubic(u / 0.32);
  if (u < 0.49) return 0.275 - 0.075 * easeInOutCubic((u - 0.32) / 0.17);
  if (u < 0.56) return 0.2;
  if (u < 0.95) return 0.2 + 0.9 * easeOutExpo((u - 0.56) / 0.39);
  return 1.1;
}

// ---------------------------------------------------------------------------
// Rigid 3D Helical Extruded Blade Mesh Generator (Top Face + 45° Bevel + Wall)
// ---------------------------------------------------------------------------
function bladeZTop(phi: number, depth: number): number {
  return 0.078 * (phi - PHI0) - 0.018 * Math.min(1.25, Math.max(0, depth));
}

function buildRigidBladeGeometry(): { vertices: Float32Array; indices: Uint16Array } {
  const SEG_PHI = 80;
  const RADIAL_DEPTHS = [0.0052, 0.024, 0.07, 0.16, 0.32, 0.56, 0.9, 1.35, 1.88, 2.55, 3.25];
  const BEVEL_W = 0.0052;
  const BEVEL_DROP = 0.0046;
  const WALL_DROP = 0.0155;

  // Vertex layout: pos(3), normal(3), tangent(3), localXY(2), zone(1) => 12 floats / vertex
  const verts: number[] = [];
  const inds: number[] = [];

  const pushVert = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    tx: number,
    ty: number,
    tz: number,
    zone: number,
  ): number => {
    const idx = verts.length / 12;
    verts.push(x, y, z, nx, ny, nz, tx, ty, tz, x, y, zone);
    return idx;
  };

  const pushQuad = (a: number, b: number, c: number, d: number) => {
    inds.push(a, b, c, a, c, d);
  };

  // Helper to evaluate exact analytic top-surface normal on the helical blade
  const topNormal = (phi: number, depth: number): [number, number, number] => {
    const r = ARC_R + depth;
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    // dP/dr = (c, s, dz/dr), dP/dphi = (-r*s, r*c, dz/dphi)
    const dzdr = depth < 1.25 ? -0.018 : 0.0;
    const dzdp = 0.078;
    // Cross(dP/dr, dP/dphi) points in +Z
    const nx = s * dzdp - r * c * dzdr;
    const ny = -r * s * dzdr - c * dzdp;
    const nz = r;
    const len = Math.hypot(nx, ny, nz) || 1;
    return [nx / len, ny / len, nz / len];
  };

  // 1) Top Metallic Face (zone = 0.0)
  const topGrid: number[][] = [];
  for (let i = 0; i <= SEG_PHI; i++) {
    const phi = PHI_START + (i / SEG_PHI) * (PHI_END - PHI_START);
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    const row: number[] = [];
    for (let j = 0; j < RADIAL_DEPTHS.length; j++) {
      const d = RADIAL_DEPTHS[j];
      const r = ARC_R + d;
      const lx = ARC_CX + c * r;
      const ly = ARC_CY + s * r;
      const lz = bladeZTop(phi, d);
      const [nx, ny, nz] = topNormal(phi, d);
      // Local tangent along blade curvature
      row.push(pushVert(lx, ly, lz, nx, ny, nz, -s, c, 0.03, 0.0));
    }
    topGrid.push(row);
  }
  for (let i = 0; i < SEG_PHI; i++) {
    for (let j = 0; j < RADIAL_DEPTHS.length - 1; j++) {
      pushQuad(topGrid[i][j], topGrid[i][j + 1], topGrid[i + 1][j + 1], topGrid[i + 1][j]);
    }
  }

  // 2) 45° Machined CNC Chamfer Bevel Strip along the curved leading edge (zone = 1.0)
  const bevInner: number[] = [];
  const bevOuter: number[] = [];
  for (let i = 0; i <= SEG_PHI; i++) {
    const phi = PHI_START + (i / SEG_PHI) * (PHI_END - PHI_START);
    const c = Math.cos(phi);
    const s = Math.sin(phi);

    // Inner lower lip of 45° chamfer (facing aperture center: normal points toward (-c, -s, +0.92))
    const ix = ARC_CX + c * ARC_R;
    const iy = ARC_CY + s * ARC_R;
    const iz = bladeZTop(phi, 0) - BEVEL_DROP;

    // Outer shoulder meeting top face
    const ox = ARC_CX + c * (ARC_R + BEVEL_W);
    const oy = ARC_CY + s * (ARC_R + BEVEL_W);
    const oz = bladeZTop(phi, BEVEL_W);

    // Exact 45° outward bevel normal
    const bLen = Math.hypot(-c * 0.72, -s * 0.72, 0.695);
    const bnx = (-c * 0.72) / bLen;
    const bny = (-s * 0.72) / bLen;
    const bnz = 0.695 / bLen;

    bevInner.push(pushVert(ix, iy, iz, bnx, bny, bnz, -s, c, 0.03, 1.0));
    bevOuter.push(pushVert(ox, oy, oz, bnx, bny, bnz, -s, c, 0.03, 1.0));
  }
  for (let i = 0; i < SEG_PHI; i++) {
    pushQuad(bevInner[i], bevOuter[i], bevOuter[i + 1], bevInner[i + 1]);
  }

  // 3) Vertical Physical Thickness Skirt Wall (zone = 2.0) — visible under 3D perspective!
  const wallBot: number[] = [];
  const wallTop: number[] = [];
  for (let i = 0; i <= SEG_PHI; i++) {
    const phi = PHI_START + (i / SEG_PHI) * (PHI_END - PHI_START);
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    const ix = ARC_CX + c * ARC_R;
    const iy = ARC_CY + s * ARC_R;
    const zUpper = bladeZTop(phi, 0) - BEVEL_DROP;
    const zLower = bladeZTop(phi, 0) - WALL_DROP;

    // Pure horizontal inward-aperture normal
    wallBot.push(pushVert(ix, iy, zLower, -c, -s, -0.05, -s, c, 0.0, 2.0));
    wallTop.push(pushVert(ix, iy, zUpper, -c, -s, 0.05, -s, c, 0.0, 2.0));
  }
  for (let i = 0; i < SEG_PHI; i++) {
    pushQuad(wallBot[i], wallTop[i], wallTop[i + 1], wallBot[i + 1]);
  }

  return {
    vertices: new Float32Array(verts),
    indices: new Uint16Array(inds),
  };
}

// ---------------------------------------------------------------------------
// GLSL ES 3.00 Shaders — Pass 1: Cast Aperture Shadow | Pass 2: 3D PBR Blades
// ---------------------------------------------------------------------------
const SHADOW_VERT = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
out vec2 vNdc;
void main() {
  vNdc = POS[gl_VertexID];
  gl_Position = vec4(vNdc, 0.99, 1.0);
}
`;

const SHADOW_FRAG = `#version 300 es
precision highp float;
in vec2 vNdc;
out vec4 outColor;

uniform vec2  uViewScale; // converts NDC -> world XY on z=0 plane
uniform float uTheta;
uniform float uOpenFrac;
uniform float uFade;

const float PI = 3.14159265359;
const float RP = 1.55;
const vec2  ARC_C = vec2(-0.20, 1.85);
const float ARC_R = 2.2901965;

void main() {
  // Tight, realistic millimeter-close directional shadow cast by the 9 steel blades onto the page
  vec2 w = vNdc * uViewScale;
  vec2 pShadow = w + vec2(-0.016, 0.018);

  // High-k smooth-min preserves exact 9-sided iris silhouette while softening sharp vertices
  float sminSum = 0.0;
  float kSmooth = 36.0;
  for (int i = 0; i < 9; i++) {
    float al = float(i) * (2.0 * PI / 9.0);
    vec2 piv = vec2(cos(al), sin(al)) * RP;
    float ang = -(al + uTheta);
    float c = cos(ang);
    float s = sin(ang);
    vec2 d = pShadow - piv;
    vec2 loc = vec2(c * d.x - s * d.y, s * d.x + c * d.y);
    float distIn = max(0.0, ARC_R - length(loc - ARC_C));
    sminSum += exp(-kSmooth * distIn);
  }

  float dSoft = max(0.0, -log(max(sminSum, 1e-6)) / kSmooth);
  float openMask = smoothstep(0.02, 0.16, uOpenFrac) * (1.0 - smoothstep(0.84, 1.05, uOpenFrac));
  float penumbra = exp(-dSoft * 28.0) * 0.28 + exp(-dSoft * 12.0) * 0.08;
  float alpha = clamp(penumbra * openMask * uFade, 0.0, 0.38);
  outColor = vec4(0.015, 0.018, 0.024, alpha);
}
`;

const BLADE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3  aPos;
layout(location = 1) in vec3  aNormal;
layout(location = 2) in vec3  aTangent;
layout(location = 3) in vec2  aLocalXY;
layout(location = 4) in float aZone;

uniform float uAlpha;     // blade mount angle around outer ring (2*pi*i/9)
uniform float uTheta;     // rigid mechanical pivot rotation angle
uniform vec2  uProjScale; // perspective projection X/Y scale covering viewport corners
uniform float uCamZ;

out vec3  vWorldPos;
out vec3  vWorldN;
out vec3  vWorldT;
out vec2  vLocalXY;
out float vZone;

const float RP = 1.55;

void main() {
  // Exact 3D rigid-body pivot around fixed outer hinge pin P_i = (Rp*cos(alpha), Rp*sin(alpha))
  float rot = uAlpha + uTheta;
  float c = cos(rot);
  float s = sin(rot);
  mat2 R = mat2(c, s, -s, c);

  vec2 piv = vec2(cos(uAlpha), sin(uAlpha)) * RP;
  vec3 worldPos = vec3(piv + R * aPos.xy, aPos.z);

  vec3 worldN = normalize(vec3(R * aNormal.xy, aNormal.z));
  vec3 worldT = normalize(vec3(R * aTangent.xy, aTangent.z));

  vWorldPos = worldPos;
  vWorldN = worldN;
  vWorldT = worldT;
  vLocalXY = aLocalXY;
  vZone = aZone;

  // Subtle 3D perspective camera at (0, 0, uCamZ) looking down -Z
  float zDist = uCamZ - worldPos.z;
  float persp = uCamZ / zDist;
  vec2 ndc = (worldPos.xy * persp) / uProjScale;

  // Linearized high-precision depth in [-1, 1] for crisp hardware DEPTH_TEST
  float nearZ = 1.2;
  float farZ = 6.0;
  float ndcZ = ((zDist - nearZ) / (farZ - nearZ)) * 2.0 - 1.0;

  gl_Position = vec4(ndc, ndcZ, 1.0);
}
`;

const BLADE_FRAG = `#version 300 es
precision highp float;

in vec3  vWorldPos;
in vec3  vWorldN;
in vec3  vWorldT;
in vec2  vLocalXY;
in float vZone;

out vec4 outColor;

uniform int   uBladeIdx;
uniform float uTheta;
uniform float uOpenFrac;
uniform float uCamZ;
uniform float uFade;

const float PI = 3.14159265359;
const float RP = 1.55;
const vec2  ARC_C = vec2(-0.20, 1.85);
const float ARC_R = 2.2901965;
const float PHI0  = -2.2011977;

// High-frequency hash strictly evaluated in blade-local coordinates (100% rigid with metal!)
float hash21(vec2 p) {
  p = fract(p * vec2(127.31, 311.73));
  p += dot(p, p + 37.41);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

// Compute signed distance to blade idx's leading arc in local space + local Z height
vec2 evalBladeDistZ(vec2 worldXY, int idx) {
  float al = float(idx) * (2.0 * PI / 9.0);
  vec2 piv = vec2(cos(al), sin(al)) * RP;
  float ang = -(al + uTheta);
  float c = cos(ang);
  float s = sin(ang);
  vec2 d = worldXY - piv;
  vec2 loc = vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  vec2 rel = loc - ARC_C;
  float r = length(rel);
  float phi = atan(rel.y, rel.x);
  if (phi > PHI0 + 2.6) phi -= 2.0 * PI;
  float depth = r - ARC_R;
  float z = 0.078 * (phi - PHI0) - 0.018 * clamp(depth, 0.0, 1.25);
  return vec2(depth, z);
}

// Anisotropic GGX Microfacet Specular BRDF (Burley / Heitz formulation)
float D_GGX_Aniso(float NoH, float ToH, float BoH, float at, float ab) {
  float a2 = at * ab;
  vec3 v = vec3(ab * ToH, at * BoH, a2 * NoH);
  float v2 = dot(v, v);
  float w2 = a2 / max(v2, 1e-6);
  return a2 * w2 * w2 / PI;
}

float G_SmithGGX(float NoV, float NoL, float a) {
  float a2 = a * a;
  float gv = NoL * sqrt(NoV * NoV * (1.0 - a2) + a2);
  float gl = NoV * sqrt(NoL * NoL * (1.0 - a2) + a2);
  return 0.5 / max(gv + gl, 1e-5);
}

vec3 F_Schlick(float VoH, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - VoH, 0.0, 1.0), 5.0);
}

vec3 evalAnisoLight(
  vec3 N, vec3 T, vec3 B, vec3 V, vec3 L,
  vec3 lightCol, vec3 diffuseAlb, vec3 F0, float at, float ab
) {
  float NoL = max(dot(N, L), 0.0);
  if (NoL <= 0.0001) return vec3(0.0);
  vec3 H = normalize(V + L);
  float NoV = max(dot(N, V), 0.001);
  float NoH = max(dot(N, H), 0.0);
  float VoH = max(dot(V, H), 0.0);
  float ToH = dot(T, H);
  float BoH = dot(B, H);

  float D = D_GGX_Aniso(NoH, ToH, BoH, at, ab);
  float G = G_SmithGGX(NoV, NoL, 0.5 * (at + ab));
  vec3  F = F_Schlick(VoH, F0);
  vec3  spec = D * G * F;
  vec3  kD = (vec3(1.0) - F);
  return (kD * diffuseAlb / PI + spec) * lightCol * NoL;
}

void main() {
  // ── 1) Strict Blade-Local Micro-Bead Anodized Black Steel (ZERO sliding, ZERO thick stripes!) ──
  vec2 relLoc = vLocalXY - ARC_C;
  float locR = length(relLoc);
  float locPhi = atan(relLoc.y, relLoc.x);
  float bSeed = float(uBladeIdx) * 19.37;

  // Multi-octave isotropic bead-blasted optical anodizing (pure rigid blade-local coords)
  float g1 = vnoise(vLocalXY * 145.0 + bSeed);
  float g2 = vnoise(vLocalXY * 310.0 - bSeed * 0.73);
  float g3 = vnoise(vLocalXY * 620.0 + bSeed * 1.41);
  float microBead = (g1 * 0.48 + g2 * 0.34 + g3 * 0.18) - 0.5;

  // Ultra-fine sub-millimeter concentric lathe micro-finish (only subtly modulates roughness/glint)
  float microSpin = vnoise(vec2(locR * 460.0 + bSeed, locPhi * 42.0)) - 0.5;

  // Micro-normal perturbation in rigid blade-local tangent frame
  vec3 N = normalize(vWorldN);
  vec3 T = normalize(vWorldT - N * dot(vWorldT, N));
  vec3 B = normalize(cross(N, T));

  float nxPert = (vnoise(vLocalXY * 260.0 + vec2(4.1, bSeed)) - 0.5) * 0.068;
  float nyPert = (vnoise(vLocalXY * 260.0 + vec2(bSeed, 9.7)) - 0.5) * 0.068 + microSpin * 0.018;
  float grainScale = mix(1.0, 0.35, clamp(vZone, 0.0, 1.0));
  N = normalize(N + (T * nxPert + B * nyPert) * grainScale);

  // ── 2) Material Parameters: Rich Matte Black Anodized Optical Steel ──
  float isBevel = 1.0 - abs(vZone - 1.0);
  float isWall  = clamp(vZone - 1.0, 0.0, 1.0);
  float bladeVar = (hash21(vec2(float(uBladeIdx), 3.1)) - 0.5) * 0.0025;

  // Deep velvety matte black anodized aluminum / blued optical steel
  vec3 baseDiff = vec3(0.0042, 0.0047, 0.0058) + bladeVar + microBead * 0.0018;
  vec3 bevDiff  = vec3(0.012, 0.013, 0.016) + microBead * 0.002;
  vec3 wallDiff = vec3(0.006, 0.0068, 0.0085);

  vec3 diffuseAlb = mix(baseDiff, bevDiff, isBevel);
  diffuseAlb = mix(diffuseAlb, wallDiff, isWall);

  // Physical metallic Fresnel F0: muted dark anodizing on faces, crisp machined steel glint on 45° chamfer
  vec3 F0_face = vec3(0.044, 0.047, 0.055) + bladeVar * 2.5 + microBead * 0.011;
  vec3 F0_bev  = vec3(0.32, 0.33, 0.37);
  vec3 F0_wall = vec3(0.11, 0.118, 0.138);
  vec3 F0 = mix(mix(F0_face, F0_bev, isBevel), F0_wall, isWall);

  // Tight anisotropic roughness on chamfer produces sharp sweeping glints instead of flat white ribbons
  float roughVar = microBead * 0.055 + microSpin * 0.025;
  float at = clamp(mix(0.30, 0.10, isBevel) + roughVar, 0.07, 0.68);
  float ab = clamp(mix(0.46, 0.19, isBevel) + roughVar, 0.12, 0.80);
  at = mix(at, 0.26, isWall);
  ab = mix(ab, 0.34, isWall);

  // Subtle recessed CNC light-baffle micro-groove inset behind the bevel shoulder
  float leadDist = locR - ARC_R;
  float groove = exp(-pow((leadDist - 0.042) / 0.0024, 2.0)) * (1.0 - clamp(vZone, 0.0, 1.0));
  diffuseAlb *= (1.0 - groove * 0.55);
  F0 *= (1.0 - groove * 0.42);

  // ── 3) Exact Analytic Soft Contact Shadows & Deep Crevice AO from Upper Overlapping Blade ──
  vec3 L_key = normalize(vec3(-0.62, 0.58, 0.53));
  vec3 L_rim = normalize(vec3(0.78, -0.50, 0.37));
  vec3 L_fill = normalize(vec3(-0.12, 0.84, 0.52));

  int prev1 = (uBladeIdx + 8) % 9;
  int prev2 = (uBladeIdx + 7) % 9;

  vec2 dz1_ao = evalBladeDistZ(vWorldPos.xy, prev1);
  vec2 dz1_sh = evalBladeDistZ(vWorldPos.xy + L_key.xy * 0.046, prev1);
  vec2 dz2_ao = evalBladeDistZ(vWorldPos.xy, prev2);
  vec2 dz2_sh = evalBladeDistZ(vWorldPos.xy + L_key.xy * 0.062, prev2);

  float above1 = smoothstep(0.0005, 0.008, dz1_ao.y - vWorldPos.z);
  float above2 = smoothstep(0.002, 0.015, dz2_ao.y - vWorldPos.z);

  float sh1 = 1.0 - above1 * (1.0 - smoothstep(-0.006, 0.095, -dz1_sh.x));
  float sh2 = 1.0 - above2 * (1.0 - smoothstep(-0.006, 0.115, -dz2_sh.x));
  float keyShadow = min(sh1, sh2);

  // Deep velvety contact occlusion right underneath the overlying steel leaf
  float ao1 = 1.0 - above1 * 0.88 * (1.0 - smoothstep(-0.003, 0.078, -dz1_ao.x));
  float ao2 = 1.0 - above2 * 0.55 * (1.0 - smoothstep(-0.003, 0.095, -dz2_ao.x));
  float contactAO = clamp(min(ao1, ao2), 0.07, 1.0);

  // ── 4) PBR Studio Optical Macro Lighting ──
  vec3 V = normalize(vec3(0.0, 0.0, uCamZ) - vWorldPos);

  vec3 col = vec3(0.0);
  // Sculpting raking studio softbox key light
  col += evalAnisoLight(N, T, B, V, L_key, vec3(2.85, 2.78, 2.68), diffuseAlb, F0, at, ab) * (0.06 + 0.94 * keyShadow);
  // Crisp cool architectural contour rim light (catches opposing chamfer glints & walls)
  col += evalAnisoLight(N, T, B, V, L_rim, vec3(1.55, 1.72, 2.02), diffuseAlb, F0, at, ab) * (0.35 + 0.65 * contactAO);
  // Subtle overhead velvet fill so dark anodized blades separate cleanly without ever turning grey
  col += evalAnisoLight(N, T, B, V, L_fill, vec3(0.55, 0.58, 0.65), diffuseAlb, F0, at * 1.25, ab * 1.25) * contactAO;

  // Deep darkroom studio ambient dome
  float NoV = max(dot(N, V), 0.0);
  vec3 fresAmb = F_Schlick(NoV, F0);
  vec3 studioAmb = mix(vec3(0.004, 0.005, 0.007), vec3(0.022, 0.025, 0.032), 0.5 + 0.5 * N.y);
  col += (diffuseAlb * studioAmb * 1.3 + fresAmb * studioAmb * 0.85) * contactAO;

  // Subtle warm Papel Baritado ivory bounce kissing inner 45° chamfer & thickness wall as iris opens
  float edgeProx = exp(-max(0.0, leadDist) * 34.0);
  float pageBounce = smoothstep(0.05, 0.48, uOpenFrac) * edgeProx * (0.18 + 0.82 * clamp(vZone, 0.0, 1.0));
  col += vec3(0.92, 0.89, 0.82) * (diffuseAlb * 1.6 + F0 * 0.32) * pageBounce * 0.36;

  // Gentle lens-barrel peripheral falloff
  float rWorld = length(vWorldPos.xy);
  float barrelVig = 1.0 - smoothstep(0.52, 1.22, rWorld) * 0.42;
  col *= barrelVig;

  // Subtle calibrated vermilion alignment center pip only when hermetically closed (0..4.5%)
  if (uOpenFrac < 0.045) {
    float pipMask = 1.0 - smoothstep(0.0038, 0.007, rWorld);
    float pipFade = 1.0 - uOpenFrac / 0.045;
    col = mix(col, vec3(0.851, 0.255, 0.118), pipMask * pipFade * 0.90);
  }

  // Filmic ACES tone mapping + sRGB gamma + 8-bit dithering
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  float dither = (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
  outColor = vec4(clamp(col + dither, 0.0, 1.0), uFade);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error('Unable to create shutter shader');
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Shutter shader error: ${log ?? 'unknown'}`);
  }
  return sh;
}

function linkProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export function mountMechanicalShutter(): void {
  const host = document.getElementById('optical-shutter');
  if (!host) return;

  // Optional deterministic QA hook (?shutter=0.00 / 0.25 / 0.27 / 0.50 / 0.80)
  const params = new URLSearchParams(window.location.search);
  const forcedParam = params.get('shutter');
  const forcedOpen = forcedParam !== null ? Number(forcedParam) : NaN;
  const isForced = Number.isFinite(forcedOpen);

  if (!isForced && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    host.remove();
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'optical-shutter__canvas';
  host.replaceChildren(canvas);

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    depth: true,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: isForced,
  });

  if (!gl) {
    host.remove();
    return;
  }

  let shadowProg: WebGLProgram | null = null;
  let bladeProg: WebGLProgram | null = null;
  try {
    shadowProg = linkProgram(gl, SHADOW_VERT, SHADOW_FRAG);
    bladeProg = linkProgram(gl, BLADE_VERT, BLADE_FRAG);
  } catch {
    host.remove();
    return;
  }
  if (!shadowProg || !bladeProg) {
    host.remove();
    return;
  }

  // Upload rigid 3D blade mesh ONCE (never modified on GPU!)
  const mesh = buildRigidBladeGeometry();
  const bladeVao = gl.createVertexArray();
  const vbo = gl.createBuffer();
  const ibo = gl.createBuffer();
  const emptyVao = gl.createVertexArray();

  gl.bindVertexArray(bladeVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

  const STRIDE = 12 * 4;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, STRIDE, 3 * 4);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, STRIDE, 6 * 4);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 2, gl.FLOAT, false, STRIDE, 9 * 4);
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4, 1, gl.FLOAT, false, STRIDE, 11 * 4);
  gl.bindVertexArray(null);

  // Cache uniform locations
  const uSh = {
    viewScale: gl.getUniformLocation(shadowProg, 'uViewScale'),
    theta: gl.getUniformLocation(shadowProg, 'uTheta'),
    openFrac: gl.getUniformLocation(shadowProg, 'uOpenFrac'),
    fade: gl.getUniformLocation(shadowProg, 'uFade'),
  };
  const uBl = {
    alpha: gl.getUniformLocation(bladeProg, 'uAlpha'),
    theta: gl.getUniformLocation(bladeProg, 'uTheta'),
    projScale: gl.getUniformLocation(bladeProg, 'uProjScale'),
    camZ: gl.getUniformLocation(bladeProg, 'uCamZ'),
    bladeIdx: gl.getUniformLocation(bladeProg, 'uBladeIdx'),
    openFrac: gl.getUniformLocation(bladeProg, 'uOpenFrac'),
    fade: gl.getUniformLocation(bladeProg, 'uFade'),
  };

  let viewScaleX = 1;
  let viewScaleY = 1;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, window.innerWidth);
    const h = Math.max(2, window.innerHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    // Map viewport diagonal half-length cleanly onto world radius r = 1.0
    const diagHalf = Math.hypot(w * 0.5, h * 0.5);
    viewScaleX = (w * 0.5) / diagHalf;
    viewScaleY = (h * 0.5) / diagHalf;
  };
  resize();

  const CAM_Z = 3.4;

  const renderFrame = (openFrac: number, fadeAlpha = 1) => {
    const theta = openFracToTheta(openFrac);

    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Pass 1: Soft directional cast shadow onto the revealed central aperture page
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(shadowProg);
    gl.bindVertexArray(emptyVao);
    gl.uniform2f(uSh.viewScale, viewScaleX, viewScaleY);
    gl.uniform1f(uSh.theta, theta);
    gl.uniform1f(uSh.openFrac, openFrac);
    gl.uniform1f(uSh.fade, fadeAlpha);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Pass 2: 9 Rigid 3D Helical Extruded Blades with hardware DEPTH_TEST & PBR GGX shading
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(bladeProg);
    gl.bindVertexArray(bladeVao);
    gl.uniform1f(uBl.theta, theta);
    gl.uniform2f(uBl.projScale, viewScaleX, viewScaleY);
    gl.uniform1f(uBl.camZ, CAM_Z);
    gl.uniform1f(uBl.openFrac, openFrac);
    gl.uniform1f(uBl.fade, fadeAlpha);

    for (let i = 0; i < BLADE_COUNT; i++) {
      const alpha = (i / BLADE_COUNT) * Math.PI * 2;
      gl.uniform1f(uBl.alpha, alpha);
      gl.uniform1i(uBl.bladeIdx, i);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
    }

    gl.bindVertexArray(null);
  };

  if (isForced) {
    renderFrame(Math.max(0, Math.min(1.12, forcedOpen)), 1);
    return;
  }

  let rafId = 0;
  const startTs = performance.now();

  const onResize = () => resize();
  window.addEventListener('resize', onResize, { passive: true });

  const cleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    gl.deleteBuffer(vbo);
    gl.deleteBuffer(ibo);
    gl.deleteVertexArray(bladeVao);
    gl.deleteVertexArray(emptyVao);
    gl.deleteProgram(shadowProg);
    gl.deleteProgram(bladeProg);
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    if (host.isConnected) host.remove();
  };

  const tick = (ts: number) => {
    const u = Math.min(1, (ts - startTs) / TOTAL_DURATION_MS);
    const openFrac = shutterOpenCurve(u);
    const fadeAlpha = u > 0.89 ? Math.max(0, 1 - (u - 0.89) / 0.11) : 1;
    renderFrame(openFrac, fadeAlpha);

    if (u < 1) {
      rafId = requestAnimationFrame(tick);
    } else {
      cleanup();
    }
  };

  // Synchronous frame 0 paint so initial load starts hermetically sealed with zero flash
  renderFrame(0, 1);
  rafId = requestAnimationFrame(tick);
}
