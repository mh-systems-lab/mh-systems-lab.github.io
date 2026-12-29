/**
 * Localized Viscous Meniscus / Fluid Surface-Tension Crossing Engine
 * ------------------------------------------------------------------
 * Replaces whole-image translation and overlay rings with a true localized
 * capillary deformation right at the exact edge crossing point (cx, cy):
 *  - The rest of the image/video frame stays 100.0% rock-still.
 *  - On pointerenter, the crossed boundary softly depresses inward like
 *    piercing liquid surface tension and rebounds cleanly.
 *  - On pointerleave, the exact border zone viscously lifts/stretches outward
 *    toward the departing cursor like a cohesive fluid meniscus detaching,
 *    then snaps elastically back to a razor-straight edge.
 *  - Powered by a dynamically generated localized 2D vector displacement map
 *    (144x84 offscreen canvas -> SVG <feImage> + <feDisplacementMap>) whose
 *    filter attribute is stripped completely (`filter = ''`) upon settling so
 *    resting images/videos remain at 100% native sharpness with 0 GPU cost.
 */

const ptrState = { x: 0, y: 0, vx: 0, vy: 0, ts: 0, wired: false };

function ensurePointerTracker(): void {
  if (ptrState.wired) return;
  ptrState.wired = true;
  window.addEventListener(
    'pointermove',
    (e) => {
      const now = performance.now();
      const dt = Math.max(8, now - ptrState.ts);
      if (ptrState.ts > 0 && dt < 160) {
        const ivx = (e.clientX - ptrState.x) / dt;
        const ivy = (e.clientY - ptrState.y) / dt;
        ptrState.vx = ptrState.vx * 0.45 + ivx * 0.55;
        ptrState.vy = ptrState.vy * 0.45 + ivy * 0.55;
      }
      ptrState.x = e.clientX;
      ptrState.y = e.clientY;
      ptrState.ts = now;
    },
    { passive: true },
  );
}

// Shared reusable offscreen canvas for baking localized capillary vector fields
const MAP_W = 192;
const MAP_H = 108;
const BLEED = 0.11; // 11% expanded filter region accommodates a smooth ~28-34px outward meniscus lift
let sharedCanvas: HTMLCanvasElement | null = null;
let sharedCtx: CanvasRenderingContext2D | null = null;
let sharedImgData: ImageData | null = null;

function bakeLocalizedMeniscusMap(
  rectW: number,
  rectH: number,
  cu: number,
  cv: number,
  nx: number,
  ny: number,
  tangBias: number,
): string {
  if (!sharedCanvas) {
    sharedCanvas = document.createElement('canvas');
    sharedCanvas.width = MAP_W;
    sharedCanvas.height = MAP_H;
    sharedCtx = sharedCanvas.getContext('2d');
    if (sharedCtx) sharedImgData = sharedCtx.createImageData(MAP_W, MAP_H);
  }
  if (!sharedCtx || !sharedImgData) return '';

  const data = sharedImgData.data;
  const fw = 1 + BLEED * 2;
  const fh = 1 + BLEED * 2;

  // Tangent unit vector perpendicular to outward edge normal (nx, ny)
  const tx = -ny;
  const ty = nx;

  // Sculpted Laplace capillary meniscus lobe dimensions (localized near crossing point only)
  const sigmaT = Math.max(82, Math.min(148, Math.min(rectW, rectH) * 0.25));
  const sigmaIn = Math.max(88, Math.min(142, Math.min(rectW, rectH) * 0.26));
  const sigmaOut = 64;

  let idx = 0;
  for (let iy = 0; iy < MAP_H; iy++) {
    const v = -BLEED + ((iy + 0.5) / MAP_H) * fh;
    const dy = (v - cv) * rectH;

    for (let ix = 0; ix < MAP_W; ix++) {
      const u = -BLEED + ((ix + 0.5) / MAP_W) * fw;
      const dx = (u - cu) * rectW;

      // Signed outward normal distance (dn < 0 inside image, dn = 0 on edge, dn > 0 outside edge)
      const dn = dx * nx + dy * ny;
      const dt = dx * tx + dy * ty;

      // Strict neutral #808080 outside the localized lobe -> rest of image stays 100.0% motionless
      if (Math.abs(dt) > sigmaT * 2.5 || dn < -sigmaIn * 2.5 || dn > sigmaOut * 2.4) {
        data[idx++] = 128;
        data[idx++] = 128;
        data[idx++] = 128;
        data[idx++] = 255;
        continue;
      }

      // Infinitely smooth C-infinity Gaussian capillary bell curve (silky liquid meniscus peak, zero corner)
      const nt = dt / sigmaT;
      const wt = Math.exp(-(nt * nt));

      let wn: number;
      if (dn <= 0) {
        const dIn = -dn / sigmaIn;
        wn = Math.exp(-Math.pow(dIn, 1.55));
      } else {
        const dOut = dn / sigmaOut;
        wn = Math.exp(-(dOut * dOut));
      }

      const env = wt * wn;

      // Inverse-sampling displacement:
      // Pulling pixels OUTWARD toward the cursor (+nx, +ny) requires sampling INWARD (-nx, -ny) when scale > 0.
      // Lateral capillary necking pinch pulls fluid gently inward toward the crossing axis as the mound lifts.
      const pinch = (dt / sigmaT) * 0.34 * wt * wn;
      const slant = tangBias * 0.30 * env;

      const dispX = (-nx * env + tx * (pinch - slant)) * 0.98;
      const dispY = (-ny * env + ty * (pinch - slant)) * 0.98;

      // Encode [-1, +1] into [0, 255] centered at 128
      data[idx++] = Math.max(0, Math.min(255, Math.round(128 + dispX * 127)));
      data[idx++] = Math.max(0, Math.min(255, Math.round(128 + dispY * 127)));
      data[idx++] = 128;
      data[idx++] = 255;
    }
  }

  sharedCtx.putImageData(sharedImgData, 0, 0);
  return sharedCanvas.toDataURL('image/png');
}

let filterSeq = 0;

function createLocalizedMeniscusFilter(): {
  id: string;
  feImg: SVGFEImageElement;
  disp: SVGFEDisplacementMapElement;
} | null {
  const defs = document.getElementById('surface-tension-defs');
  if (!defs) return null;

  const ns = 'http://www.w3.org/2000/svg';
  const id = `st-meniscus-${++filterSeq}`;

  const flt = document.createElementNS(ns, 'filter');
  flt.setAttribute('id', id);
  flt.setAttribute('filterUnits', 'objectBoundingBox');
  flt.setAttribute('primitiveUnits', 'userSpaceOnUse');
  flt.setAttribute('x', `${-BLEED * 100}%`);
  flt.setAttribute('y', `${-BLEED * 100}%`);
  flt.setAttribute('width', `${(1 + BLEED * 2) * 100}%`);
  flt.setAttribute('height', `${(1 + BLEED * 2) * 100}%`);
  flt.setAttribute('color-interpolation-filters', 'sRGB');

  const feImg = document.createElementNS(ns, 'feImage');
  feImg.setAttribute('preserveAspectRatio', 'none');
  feImg.setAttribute('result', 'meniscusMap');

  const disp = document.createElementNS(ns, 'feDisplacementMap');
  disp.setAttribute('in', 'SourceGraphic');
  disp.setAttribute('in2', 'meniscusMap');
  disp.setAttribute('scale', '0');
  disp.setAttribute('xChannelSelector', 'R');
  disp.setAttribute('yChannelSelector', 'G');

  flt.append(feImg, disp);
  defs.appendChild(flt);
  return { id, feImg, disp };
}

/**
 * Attach true localized viscous meniscus surface tension to a media viewport.
 * Unlike whole-card transforms, only the exact edge neighborhood where the pointer
 * enters or exits deforms; the rest of the frame remains completely still and crisp.
 */
export function attachSurfaceTension(surfaceEl: HTMLElement): void {
  if (
    !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  ensurePointerTracker();
  surfaceEl.classList.add('tension-surface');

  const filterHandle = createLocalizedMeniscusFilter();
  if (!filterHandle) return;

  // Under-damped scalar viscous meniscus spring (unit: SVG displacement pixels)
  // Positive amp => outward viscous lift toward cursor; Negative amp => inward depression
  const state = {
    amp: 0,
    vel: 0,
    raf: 0,
    lastTs: 0,
    filterActive: false,
  };

  const clearFilter = () => {
    filterHandle.disp.setAttribute('scale', '0');
    surfaceEl.style.filter = '';
    delete surfaceEl.dataset.tensionActive;
    state.filterActive = false;
  };

  const step = (ts: number) => {
    const dt = Math.min(0.04, Math.max(0.001, (ts - state.lastTs) / 1000));
    state.lastTs = ts;

    // Viscous cohesive spring: organic syrupy lift then crisp elastic snap-back with gentle rebound
    const stiffness = 178;
    const damping = 11.4;
    const acc = -stiffness * state.amp - damping * state.vel;
    state.vel += acc * dt;
    state.amp += state.vel * dt;

    if (Math.abs(state.amp) > 0.25 || Math.abs(state.vel) > 4.0) {
      if (!state.filterActive) {
        surfaceEl.style.filter = `url(#${filterHandle.id})`;
        surfaceEl.dataset.tensionActive = 'true';
        state.filterActive = true;
      }
      filterHandle.disp.setAttribute('scale', state.amp.toFixed(2));
      state.raf = requestAnimationFrame(step);
    } else {
      state.amp = 0;
      state.vel = 0;
      clearFilter();
      state.raf = 0;
    }
  };

  const triggerCrossing = (e: PointerEvent, isExit: boolean) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = surfaceEl.getBoundingClientRect();
    if (r.width < 20 || r.height < 20) return;

    const localX = Math.max(0, Math.min(r.width, e.clientX - r.left));
    const localY = Math.max(0, Math.min(r.height, e.clientY - r.top));

    // Determine exact crossed edge & outward unit normal (nx, ny)
    const dLeft = localX;
    const dRight = r.width - localX;
    const dTop = localY;
    const dBottom = r.height - localY;
    const minD = Math.min(dLeft, dRight, dTop, dBottom);

    let nx = 0;
    let ny = 0;
    let cu = localX / r.width;
    let cv = localY / r.height;

    if (minD === dLeft) {
      nx = -1;
      cu = 0;
    } else if (minD === dRight) {
      nx = 1;
      cu = 1;
    } else if (minD === dTop) {
      ny = -1;
      cv = 0;
    } else {
      ny = 1;
      cv = 1;
    }

    // Compute pointer velocity component along edge tangent for realistic viscous drag slant
    const tx = -ny;
    const ty = nx;
    const tangVel = ptrState.vx * tx + ptrState.vy * ty;
    const tangBias = Math.max(-1, Math.min(1, tangVel * 0.65));

    const speed = Math.min(2.2, Math.hypot(ptrState.vx, ptrState.vy));
    const velGain = 0.85 + speed * 0.32;

    // Bake localized displacement field centered on exact (cu, cv) border point
    const dataUrl = bakeLocalizedMeniscusMap(r.width, r.height, cu, cv, nx, ny, tangBias);
    if (!dataUrl) return;
    filterHandle.feImg.setAttribute('href', dataUrl);

    // Exit: strong cohesive viscous lift outward toward leaving cursor (peak scale ~54-68 => ~27-34px edge bulge)
    // Entry: localized concave surface dimple inward as pointer pierces edge (peak scale ~-34..-42 => ~-17..-21px)
    if (isExit) {
      state.amp = Math.max(state.amp, 24 * velGain);
      state.vel = 680 * velGain;
    } else {
      state.amp = Math.min(state.amp, -14 * velGain);
      state.vel = -420 * velGain;
    }

    if (!state.filterActive) {
      surfaceEl.style.filter = `url(#${filterHandle.id})`;
      surfaceEl.dataset.tensionActive = 'true';
      state.filterActive = true;
    }
    filterHandle.disp.setAttribute('scale', state.amp.toFixed(2));

    if (!state.raf) {
      state.lastTs = performance.now();
      state.raf = requestAnimationFrame(step);
    }
  };

  surfaceEl.addEventListener('pointerenter', (e) => triggerCrossing(e, false));
  surfaceEl.addEventListener('pointerleave', (e) => triggerCrossing(e, true));
}
