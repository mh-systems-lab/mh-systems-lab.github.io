/**
 * Interactive Pixel-Aligned Optical Lens Comparator (Sub-Pixel 0.1% Precision)
 * ----------------------------------------------------------------------------
 * Built on a native accessible <input type="range" step="0.1"> with:
 *  - Smooth critically damped spring inertia on the optical divider
 *  - One-time subtle calibration sweep on first viewport entry (immediately
 *    cancelled on any user interaction, disabled on prefers-reduced-motion)
 *  - Dedicated darkroom top calibration header (zero overlap on imagery)
 */
import type { ComparatorSpec, Lang } from '../data/content';
import { attachSurfaceTension } from './SurfaceTension';

export function buildLensComparator(
  spec: ComparatorSpec,
  lang: Lang,
  hintText: string,
  initialPct = 52,
  enableAutoSweep = true,
): HTMLElement {
  const figure = document.createElement('figure');
  figure.className = 'lens-comparator';

  const formatPct = (val: number) => `${val.toFixed(1).padStart(4, '0')}%`;

  // Dedicated darkroom calibration header bar above the stage (zero overlap on imagery)
  const topbar = document.createElement('div');
  topbar.className = 'lens-comparator__topbar';
  topbar.innerHTML = `
    <span class="lens-comparator__label lens-comparator__label--left">
      <span class="lens-comparator__dot" aria-hidden="true"></span>
      ${spec.leftLabel[lang]}
    </span>
    <span class="lens-comparator__readout-top">${formatPct(initialPct)}</span>
    <span class="lens-comparator__label lens-comparator__label--right">
      ${spec.rightLabel[lang]}
      <span class="lens-comparator__dot lens-comparator__dot--accent" aria-hidden="true"></span>
    </span>
  `;

  const stage = document.createElement('div');
  stage.className = 'lens-comparator__stage';
  stage.style.setProperty('--split', `${initialPct}%`);
  if (spec.aspect) {
    stage.style.aspectRatio = spec.aspect;
  }

  const baseImg = document.createElement('img');
  baseImg.className = 'lens-comparator__img lens-comparator__img--right';
  baseImg.src = spec.rightImage;
  baseImg.alt = spec.rightLabel[lang];
  baseImg.loading = 'lazy';
  baseImg.decoding = 'async';

  const overlayWrap = document.createElement('div');
  overlayWrap.className = 'lens-comparator__overlay';

  const leftImg = document.createElement('img');
  leftImg.className = 'lens-comparator__img lens-comparator__img--left';
  leftImg.src = spec.leftImage;
  leftImg.alt = spec.leftLabel[lang];
  leftImg.loading = 'lazy';
  leftImg.decoding = 'async';
  overlayWrap.appendChild(leftImg);

  // Precision hairline divider + vernier grip
  const divider = document.createElement('div');
  divider.className = 'lens-comparator__divider';
  divider.setAttribute('aria-hidden', 'true');
  divider.innerHTML = `
    <span class="lens-comparator__handle">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="M5.5 4L2 8l3.5 4M10.5 4L14 8l-3.5 4"/>
      </svg>
    </span>
  `;

  const range = document.createElement('input');
  range.type = 'range';
  range.min = '4';
  range.max = '96';
  range.value = String(initialPct);
  range.step = '0.1';
  range.className = 'lens-comparator__range';
  range.setAttribute(
    'aria-label',
    `${spec.leftLabel[lang]} / ${spec.rightLabel[lang]} — ${hintText}`,
  );

  const readoutEl = topbar.querySelector('.lens-comparator__readout-top');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let targetSplit = initialPct;
  let displaySplit = initialPct;
  let rafId = 0;
  let lastTs = 0;
  let userTouched = false;
  let sweepActive = false;
  let sweepStart = 0;

  const paintSplit = (val: number) => {
    stage.style.setProperty('--split', `${val.toFixed(2)}%`);
    if (readoutEl) readoutEl.textContent = formatPct(val);
  };

  const startLoop = () => {
    if (rafId) return;
    lastTs = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      if (sweepActive) {
        const u = Math.min(1, (ts - sweepStart) / 1180);
        // Gentle damped calibration oscillation: 52% -> 62% -> 45% -> 52%
        const wave = Math.sin(u * Math.PI * 2) * Math.pow(1 - u, 1.35) * 11.5;
        targetSplit = initialPct + wave;
        if (u >= 1) {
          sweepActive = false;
          targetSplit = initialPct;
          range.value = String(initialPct);
        }
      }

      if (reducedMotion) {
        displaySplit = targetSplit;
      } else {
        const k = 1 - Math.exp(-22 * dt);
        displaySplit += (targetSplit - displaySplit) * k;
      }

      paintSplit(displaySplit);

      if (sweepActive || Math.abs(targetSplit - displaySplit) > 0.025) {
        rafId = requestAnimationFrame(tick);
      } else {
        displaySplit = targetSplit;
        paintSplit(displaySplit);
        rafId = 0;
      }
    };
    rafId = requestAnimationFrame(tick);
  };

  const cancelSweep = () => {
    userTouched = true;
    sweepActive = false;
  };

  range.addEventListener('pointerdown', cancelSweep);
  range.addEventListener('keydown', cancelSweep);
  range.addEventListener('input', () => {
    cancelSweep();
    targetSplit = Number(range.value);
    if (reducedMotion) {
      displaySplit = targetSplit;
      paintSplit(displaySplit);
    } else {
      startLoop();
    }
  });

  // One-time subtle calibration sweep when comparator enters viewport
  if (enableAutoSweep && !reducedMotion && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          io.disconnect();
          if (!userTouched) {
            sweepActive = true;
            sweepStart = performance.now();
            startLoop();
          }
        }
      },
      { threshold: 0.45 },
    );
    io.observe(stage);
  }

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'lens-comparator__media-wrap';
  mediaWrap.append(baseImg, overlayWrap);
  attachSurfaceTension(stage);

  stage.append(mediaWrap, divider, range);

  const caption = document.createElement('figcaption');
  caption.className = 'lens-comparator__caption';
  caption.innerHTML = `
    <span>${spec.caption[lang]}</span>
    <span class="lens-comparator__hint">${hintText}</span>
  `;

  figure.append(topbar, stage, caption);
  return figure;
}
