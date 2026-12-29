import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './styles/main.css';

import {
  ARCHIVE_ITEMS,
  NEUTRAL_OPTICAL,
  SITE_IDENTITY,
  TIER1_PROJECTS,
  UI_STRINGS,
  type ArchiveCategory,
  type ArchiveItem,
  type Lang,
  type OpticalRegime,
  type Tier1Project,
} from './data/content';
import { buildLensComparator } from './components/LensComparator';
import { mountMechanicalShutter } from './components/OpticalShutter';
import { attachReactiveTypography } from './components/ReactiveTypography';
import { mountScrollDot } from './components/ScrollDot';
import { attachSurfaceTension } from './components/SurfaceTension';
import {
  closeDialogSmoothly,
  getResolvedDark,
  initColorSchemeController,
  wireDialogFallbacks,
  type ThemeToggleFn,
} from './components/ThemeAndDialog';
import { OpticalField, type OpticalDialParam } from './webgl/OpticalField';

// ---------------------------------------------------------------------------
// Application State
// ---------------------------------------------------------------------------
type DialogMode =
  | { kind: 'specimen'; id: string }
  | { kind: 'archive'; id: string }
  | null;

let currentLang: Lang = (() => {
  try {
    const saved = localStorage.getItem('mh-lang');
    if (saved === 'es' || saved === 'en') return saved;
  } catch {
    // ignore storage restriction
  }
  return 'es';
})();

let currentFilter: ArchiveCategory = 'all';
let activeRegime: OpticalRegime = NEUTRAL_OPTICAL;
let opticalField: OpticalField | null = null;
let toggleTheme: ThemeToggleFn = () => {};
let videoObserver: IntersectionObserver | null = null;
let sectionObserver: IntersectionObserver | null = null;
let activeDialog: DialogMode = null;
let renderCleanups: Array<() => void> = [];
let isInitialRender = true;

const specimenVideos = new Map<string, HTMLVideoElement>();
let activeModalVideo: { projectId: string; video: HTMLVideoElement } | null = null;

const appRoot = document.getElementById('app') as HTMLElement;
const dialogEl = document.getElementById('monograph-dialog') as HTMLDialogElement;
const dialogContent = document.getElementById('monograph-content') as HTMLElement;
const floatPreview = document.getElementById('archive-float-preview') as HTMLElement;
const floatCode = document.getElementById('archive-float-code') as HTMLElement;
const floatCat = document.getElementById('archive-float-cat') as HTMLElement;
const floatStage = document.getElementById('archive-float-stage') as HTMLElement;

// Minimalist right-margin scroll dot (desktop)
const scrollDot = mountScrollDot();

// Smooth desktop floating preview tracker with subtle velocity micro-tilt
const floatPos = {
  tx: 0,
  ty: 0,
  x: 0,
  y: 0,
  tilt: 0,
  raf: 0,
  visible: false,
};

function startFloatLoop(): void {
  if (floatPos.raf) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = () => {
    const dx = floatPos.tx - floatPos.x;
    const dy = floatPos.ty - floatPos.y;
    floatPos.x += dx * (reduced ? 1 : 0.22);
    floatPos.y += dy * (reduced ? 1 : 0.22);
    const targetTilt = reduced ? 0 : Math.max(-1.8, Math.min(1.8, dx * 0.045));
    floatPos.tilt += (targetTilt - floatPos.tilt) * 0.18;

    floatPreview.style.transform = `translate3d(${floatPos.x.toFixed(1)}px, ${floatPos.y.toFixed(
      1,
    )}px, 0) rotate(${floatPos.tilt.toFixed(2)}deg)`;

    if (
      floatPos.visible ||
      Math.hypot(dx, dy) > 0.5 ||
      Math.abs(floatPos.tilt) > 0.04
    ) {
      floatPos.raf = requestAnimationFrame(tick);
    } else {
      floatPos.raf = 0;
    }
  };
  floatPos.raf = requestAnimationFrame(tick);
}

function showFloatPreview(item: ArchiveItem, clientX: number, clientY: number): void {
  if (!window.matchMedia('(hover: hover)').matches) return;
  floatCode.textContent = item.code;
  floatCat.textContent = item.categoryLabel[currentLang];

  if (floatStage.dataset.itemId !== item.id) {
    floatStage.dataset.itemId = item.id;
    floatStage.replaceChildren();
    if (item.previewVideo) {
      const vid = document.createElement('video');
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.autoplay = true;
      vid.poster = item.previewImage;
      const sWebm = document.createElement('source');
      sWebm.src = item.previewVideo.webm;
      sWebm.type = 'video/webm';
      const sMp4 = document.createElement('source');
      sMp4.src = item.previewVideo.mp4;
      sMp4.type = 'video/mp4';
      vid.append(sWebm, sMp4);
      floatStage.appendChild(vid);
      void vid.play().catch(() => {});
    } else {
      const img = document.createElement('img');
      img.src = item.previewImage;
      img.alt = item.title[currentLang];
      floatStage.appendChild(img);
    }
  }

  const w = 360;
  const h = 236;
  const pad = 28;
  const x = Math.min(window.innerWidth - w - pad, Math.max(pad, clientX + 24));
  const y = Math.min(window.innerHeight - h - pad, Math.max(pad, clientY - h * 0.5));
  if (!floatPos.visible) {
    floatPos.x = x;
    floatPos.y = y;
    floatPos.tilt = 0;
  }
  floatPos.tx = x;
  floatPos.ty = y;
  floatPos.visible = true;
  floatPreview.setAttribute('data-visible', 'true');
  startFloatLoop();
}

function hideFloatPreview(): void {
  floatPos.visible = false;
  floatPreview.removeAttribute('data-visible');
  const vid = floatStage.querySelector('video');
  vid?.pause();
}

// ---------------------------------------------------------------------------
// Dynamic SVG Vernier Reticle + Live Phase Oscilloscope Hairline
// ---------------------------------------------------------------------------
function buildReticleSvg(): string {
  const ticks: string[] = [];
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const major = deg % 30 === 0;
    const rOuter = 47.4;
    const rInner = major ? 44.0 : 45.7;
    const x1 = (50 + Math.cos(rad) * rInner).toFixed(2);
    const y1 = (50 + Math.sin(rad) * rInner).toFixed(2);
    const x2 = (50 + Math.cos(rad) * rOuter).toFixed(2);
    const y2 = (50 + Math.sin(rad) * rOuter).toFixed(2);
    ticks.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${
        major ? 'rgba(236,234,228,0.44)' : 'rgba(236,234,228,0.16)'
      }" stroke-width="${major ? '0.32' : '0.18'}" />`,
    );
  }
  return `
    <svg class="optical-bench__reticle" viewBox="0 0 100 100" aria-hidden="true">
      <g id="reticle-ring" class="optical-bench__reticle-ring">
        <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(236,234,228,0.14)" stroke-width="0.22" />
        <circle cx="50" cy="50" r="24" fill="none" stroke="rgba(236,234,228,0.10)" stroke-width="0.18" stroke-dasharray="1.2 1.8" />
        ${ticks.join('')}
      </g>
      <g id="reticle-focus" class="optical-bench__reticle-focus">
        <circle cx="50" cy="50" r="4.8" fill="none" stroke="rgba(217,65,30,0.42)" stroke-width="0.22" />
        <line x1="46.2" y1="50" x2="53.8" y2="50" stroke="rgba(217,65,30,0.85)" stroke-width="0.28" />
        <line x1="50" y1="46.2" x2="50" y2="53.8" stroke="rgba(217,65,30,0.85)" stroke-width="0.28" />
      </g>
    </svg>
    <svg class="optical-bench__scope" viewBox="0 0 100 18" preserveAspectRatio="none" aria-hidden="true">
      <line x1="0" y1="9" x2="100" y2="9" stroke="rgba(236,234,228,0.12)" stroke-width="0.35" stroke-dasharray="1.5 2" />
      <polyline id="optical-wave" fill="none" stroke="rgba(236,234,228,0.68)" stroke-width="0.55" points="0,9 100,9" />
    </svg>
  `;
}

// ---------------------------------------------------------------------------
// Projection Chamber Video (Clean Inline / Interactive Controls ONLY in Dialog)
// ---------------------------------------------------------------------------
interface ChamberOptions {
  mp4: string;
  webm?: string;
  poster: string;
  aspect: string;
  alt: string;
  barLabel: string;
  lang: Lang;
  showControls: boolean;
  priority?: boolean;
  hudTight?: boolean;
  initialTime?: number;
  managedId?: string;
}

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00.0s';
  return `${sec.toFixed(1).padStart(4, '0')}s`;
}

function buildProjectionChamber(opts: ChamberOptions): {
  element: HTMLElement;
  video: HTMLVideoElement;
} {
  const { lang, showControls } = opts;
  const frame = document.createElement('div');
  frame.className = 'chamber-frame';

  const vp = document.createElement('div');
  vp.className = 'chamber-frame__viewport';
  vp.style.aspectRatio = opts.aspect;
  if (opts.hudTight) {
    vp.dataset.hudTight = 'true';
  }

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'chamber-frame__media-wrap';

  const video = document.createElement('video');
  video.className = 'chamber-frame__video';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = opts.priority ? 'metadata' : 'none';
  video.poster = opts.poster;
  video.setAttribute('aria-label', opts.alt);
  if (opts.managedId) {
    video.dataset.managedVideo = 'true';
    video.dataset.userPaused = 'false';
  }

  if (opts.webm) {
    const srcWebm = document.createElement('source');
    srcWebm.src = opts.webm;
    srcWebm.type = 'video/webm';
    video.appendChild(srcWebm);
  }
  const srcMp4 = document.createElement('source');
  srcMp4.src = opts.mp4;
  srcMp4.type = 'video/mp4';
  video.appendChild(srcMp4);

  if (typeof opts.initialTime === 'number' && opts.initialTime > 0.05) {
    const applyTime = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        video.currentTime = Math.min(opts.initialTime!, Math.max(0, video.duration - 0.05));
      }
    };
    if (video.readyState >= 1) {
      applyTime();
    } else {
      video.addEventListener('loadedmetadata', applyTime, { once: true });
    }
  }

  mediaWrap.appendChild(video);
  vp.appendChild(mediaWrap);
  attachSurfaceTension(vp);

  const bar = document.createElement('div');
  bar.className = 'chamber-frame__bar';
  const lbl = document.createElement('span');
  lbl.className = 'chamber-frame__label';
  lbl.textContent = opts.barLabel;
  bar.appendChild(lbl);

  // Playback scrubber + pause button live EXCLUSIVELY inside Monograph / Archive <dialog>
  if (showControls) {
    const scrubber = document.createElement('div');
    scrubber.className = 'chamber-scrubber';
    scrubber.setAttribute('role', 'slider');
    scrubber.setAttribute('tabindex', '0');
    scrubber.setAttribute('aria-label', UI_STRINGS.specimens.scrubAria[lang]);
    scrubber.setAttribute('aria-valuemin', '0');
    scrubber.setAttribute('aria-valuemax', '100');
    scrubber.setAttribute('aria-valuenow', '0');
    scrubber.innerHTML = `
      <span class="chamber-scrubber__track">
        <span class="chamber-scrubber__fill"></span>
      </span>
    `;
    const fillEl = scrubber.querySelector('.chamber-scrubber__fill') as HTMLElement;

    const rightGroup = document.createElement('div');
    rightGroup.className = 'chamber-frame__controls';

    const timeEl = document.createElement('span');
    timeEl.className = 'chamber-frame__time';
    timeEl.textContent = '00.0s';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'chamber-frame__toggle';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    toggleBtn.textContent = reduced
      ? UI_STRINGS.specimens.playVideo[lang]
      : UI_STRINGS.specimens.pauseVideo[lang];
    if (reduced) {
      video.dataset.userPaused = 'true';
    }

    const syncPlayLabel = () => {
      toggleBtn.textContent = video.paused
        ? UI_STRINGS.specimens.playVideo[lang]
        : UI_STRINGS.specimens.pauseVideo[lang];
    };

    const syncProgress = () => {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      const pct = dur > 0 ? (video.currentTime / dur) * 100 : 0;
      fillEl.style.transform = `scaleX(${(pct / 100).toFixed(4)})`;
      scrubber.setAttribute('aria-valuenow', String(Math.round(pct)));
      timeEl.textContent =
        dur > 0 ? `${formatSec(video.currentTime)} / ${formatSec(dur)}` : formatSec(video.currentTime);
    };

    video.addEventListener('timeupdate', syncProgress);
    video.addEventListener('loadedmetadata', syncProgress);
    video.addEventListener('play', syncPlayLabel);
    video.addEventListener('pause', syncPlayLabel);

    let scrubbing = false;
    let wasPlayingBeforeScrub = false;

    const seekAtClientX = (clientX: number) => {
      const rect = scrubber.getBoundingClientRect();
      if (rect.width <= 0 || !Number.isFinite(video.duration) || video.duration <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      video.currentTime = ratio * video.duration;
      syncProgress();
    };

    scrubber.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      scrubbing = true;
      wasPlayingBeforeScrub = !video.paused;
      video.pause();
      try {
        scrubber.setPointerCapture(e.pointerId);
      } catch {
        // allow synthetic events
      }
      seekAtClientX(e.clientX);
    });

    scrubber.addEventListener('pointermove', (e) => {
      if (!scrubbing) return;
      seekAtClientX(e.clientX);
    });

    const endScrub = (e: PointerEvent) => {
      if (!scrubbing) return;
      scrubbing = false;
      if (scrubber.hasPointerCapture(e.pointerId)) {
        scrubber.releasePointerCapture(e.pointerId);
      }
      if (wasPlayingBeforeScrub && video.dataset.userPaused !== 'true') {
        void video.play().catch(() => {});
      }
    };
    scrubber.addEventListener('pointerup', endScrub);
    scrubber.addEventListener('pointercancel', endScrub);

    scrubber.addEventListener('keydown', (e) => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      const step = e.shiftKey ? 1.0 : 0.25;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        video.currentTime = Math.min(video.duration, video.currentTime + step);
        syncProgress();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        video.currentTime = Math.max(0, video.currentTime - step);
        syncProgress();
      }
    });

    toggleBtn.addEventListener('click', () => {
      if (video.paused) {
        video.dataset.userPaused = 'false';
        void video.play().catch(() => {});
      } else {
        video.dataset.userPaused = 'true';
        video.pause();
      }
      syncPlayLabel();
    });

    rightGroup.append(timeEl, toggleBtn);
    bar.appendChild(rightGroup);
    frame.append(vp, scrubber, bar);
  } else {
    frame.append(vp, bar);
  }

  return { element: frame, video };
}

// ---------------------------------------------------------------------------
// Native Top-Layer Dialog: Specimen Monograph & Archive Plate (with ← / →)
// ---------------------------------------------------------------------------
function syncModalVideoBack(): void {
  if (!activeModalVideo) return;
  const { projectId, video } = activeModalVideo;
  const inlineVid = specimenVideos.get(projectId);
  if (inlineVid && Number.isFinite(video.currentTime) && video.currentTime > 0) {
    try {
      inlineVid.currentTime = video.currentTime;
    } catch {
      // ignore if inline metadata not ready
    }
  }
  video.pause();
  activeModalVideo = null;
}

function openMonograph(project: Tier1Project): void {
  syncModalVideoBack();
  activeDialog = { kind: 'specimen', id: project.id };

  const inlineVid = specimenVideos.get(project.id);
  const startTime = inlineVid && Number.isFinite(inlineVid.currentTime) ? inlineVid.currentTime : 0;
  inlineVid?.pause();

  renderMonographContent(project, startTime);
  if (!dialogEl.open) {
    dialogEl.showModal();
  }
  dialogEl.scrollTop = 0;
  const titleEl = dialogContent.querySelector<HTMLElement>('#monograph-title');
  titleEl?.focus({ preventScroll: true });
}

function openArchivePlate(item: ArchiveItem): void {
  syncModalVideoBack();
  activeDialog = { kind: 'archive', id: item.id };
  hideFloatPreview();
  renderArchivePlateContent(item);
  if (!dialogEl.open) {
    dialogEl.showModal();
  }
  dialogEl.scrollTop = 0;
  const titleEl = dialogContent.querySelector<HTMLElement>('#monograph-title');
  titleEl?.focus({ preventScroll: true });
}

function stepDialog(delta: -1 | 1): void {
  if (!dialogEl.open || !activeDialog) return;
  if (activeDialog.kind === 'specimen') {
    const idx = TIER1_PROJECTS.findIndex((p) => p.id === activeDialog!.id);
    if (idx < 0) return;
    const nextIdx = (idx + delta + TIER1_PROJECTS.length) % TIER1_PROJECTS.length;
    openMonograph(TIER1_PROJECTS[nextIdx]);
  } else {
    const idx = ARCHIVE_ITEMS.findIndex((a) => a.id === activeDialog!.id);
    if (idx < 0) return;
    const nextIdx = (idx + delta + ARCHIVE_ITEMS.length) % ARCHIVE_ITEMS.length;
    openArchivePlate(ARCHIVE_ITEMS[nextIdx]);
  }
}

function renderMonographContent(project: Tier1Project, initialTime = 0): void {
  const l = currentLang;
  dialogContent.replaceChildren();

  const idx = TIER1_PROJECTS.findIndex((p) => p.id === project.id);
  const prevProj = TIER1_PROJECTS[(idx - 1 + TIER1_PROJECTS.length) % TIER1_PROJECTS.length];
  const nextProj = TIER1_PROJECTS[(idx + 1) % TIER1_PROJECTS.length];

  const head = document.createElement('header');
  head.className = 'monograph-head';
  head.innerHTML = `
    <div>
      <span class="mono-tag" style="color: var(--accent)">${project.code} · ${project.category[l]} · ${project.loc}</span>
      <h1 id="monograph-title" tabindex="-1">${project.title[l]}</h1>
    </div>
  `;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'instrument-btn';
  closeBtn.textContent = `${UI_STRINGS.dialog.close[l]} [ESC]`;
  closeBtn.addEventListener('click', () => void closeDialogSmoothly(dialogEl));
  head.appendChild(closeBtn);
  dialogContent.appendChild(head);

  // Primary Hero Chamber with scrubber + pause + seamless currentTime handoff
  const heroChamber = buildProjectionChamber({
    mp4: project.heroVideo.mp4,
    webm: project.heroVideo.webm,
    poster: project.heroVideo.poster,
    aspect: project.heroVideo.aspect,
    alt: project.heroVideo.alt[l],
    barLabel: `${project.code} // ${project.optical.formula}`,
    lang: l,
    showControls: true,
    priority: true,
    hudTight: project.id === 'corona-de-ceniza',
    initialTime,
  });
  dialogContent.appendChild(heroChamber.element);
  activeModalVideo = { projectId: project.id, video: heroChamber.video };
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    void heroChamber.video.play().catch(() => {});
  }

  // Metrics strip
  const metrics = document.createElement('div');
  metrics.className = 'stats-rail';
  metrics.style.marginBlock = '1.5rem 0';
  for (const m of project.metrics) {
    const cell = document.createElement('div');
    cell.className = 'stat-cell';
    cell.innerHTML = `
      <span class="stat-cell__val">${m.value}</span>
      <span class="stat-cell__lbl">${m.label[l]}</span>
    `;
    metrics.appendChild(cell);
  }
  dialogContent.appendChild(metrics);

  // Challenge + Architecture
  const grid = document.createElement('div');
  grid.className = 'monograph-grid';

  const chBlock = document.createElement('section');
  chBlock.className = 'monograph-block';
  chBlock.innerHTML = `
    <h2>${UI_STRINGS.dialog.challenge[l]}</h2>
    <p>${project.challenge[l]}</p>
    <h2 style="margin-top: 1.5rem">${UI_STRINGS.dialog.stack[l]}</h2>
    <div class="stack-line">${project.stack.map((s) => `<span class="stack-chip">${s}</span>`).join('')}</div>
  `;
  if (project.repoUrl) {
    const repoLink = document.createElement('a');
    repoLink.href = project.repoUrl;
    repoLink.target = '_blank';
    repoLink.rel = 'noopener noreferrer';
    repoLink.className = 'editorial-link';
    repoLink.textContent = `${UI_STRINGS.specimens.viewRepo[l]} ↗`;
    chBlock.appendChild(repoLink);
  }

  const archBlock = document.createElement('section');
  archBlock.className = 'monograph-block';
  archBlock.innerHTML = `
    <h2>${UI_STRINGS.dialog.architecture[l]}</h2>
    <ul class="monograph-list">
      ${project.architecture.map((line) => `<li>${line[l]}</li>`).join('')}
    </ul>
  `;
  grid.append(chBlock, archBlock);
  dialogContent.appendChild(grid);

  if (project.comparator) {
    const cmpSec = document.createElement('section');
    cmpSec.className = 'monograph-block';
    cmpSec.style.marginBlock = '2rem';
    const cmpTitle = document.createElement('h2');
    cmpTitle.textContent = UI_STRINGS.dialog.lensComparator[l];
    cmpSec.append(
      cmpTitle,
      buildLensComparator(project.comparator, l, UI_STRINGS.specimens.comparatorHint[l], 50, false),
    );
    dialogContent.appendChild(cmpSec);
  }

  if (project.gallery.length > 0) {
    const galSec = document.createElement('section');
    galSec.className = 'monograph-block';
    galSec.style.marginBlockStart = '2rem';
    const galTitle = document.createElement('h2');
    galTitle.textContent = UI_STRINGS.dialog.evidence[l];
    const galGrid = document.createElement('div');
    galGrid.className = 'monograph-gallery';

    for (const plate of project.gallery) {
      const fig = document.createElement('figure');
      fig.className = 'monograph-plate';

      const plateVp = document.createElement('div');
      plateVp.className = 'monograph-plate__viewport';
      if (plate.aspect) plateVp.style.aspectRatio = plate.aspect;

      const plateWrap = document.createElement('div');
      plateWrap.className = 'monograph-plate__media-wrap';

      if (plate.type === 'video') {
        const vid = document.createElement('video');
        vid.muted = true;
        vid.loop = true;
        vid.playsInline = true;
        vid.controls = true;
        vid.preload = 'metadata';
        if (plate.poster) vid.poster = plate.poster;
        if (plate.webm) {
          const sw = document.createElement('source');
          sw.src = plate.webm;
          sw.type = 'video/webm';
          vid.appendChild(sw);
        }
        const sm = document.createElement('source');
        sm.src = plate.src;
        sm.type = 'video/mp4';
        vid.appendChild(sm);
        plateWrap.appendChild(vid);
      } else {
        const img = document.createElement('img');
        img.src = plate.src;
        img.alt = plate.caption[l];
        img.loading = 'lazy';
        img.decoding = 'async';
        plateWrap.appendChild(img);
      }

      plateVp.appendChild(plateWrap);
      attachSurfaceTension(plateVp);
      fig.appendChild(plateVp);

      const cap = document.createElement('figcaption');
      cap.textContent = plate.caption[l];
      fig.appendChild(cap);
      galGrid.appendChild(fig);
    }

    galSec.append(galTitle, galGrid);
    dialogContent.appendChild(galSec);
  }

  const nav = document.createElement('nav');
  nav.className = 'monograph-nav';
  nav.setAttribute('aria-label', 'Monograph navigation');

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'monograph-nav__btn';
  prevBtn.innerHTML = `
    <span class="mono-tag">← ${UI_STRINGS.dialog.prevSpecimen[l]}</span>
    <strong>${prevProj.code} · ${prevProj.title[l]}</strong>
  `;
  prevBtn.addEventListener('click', () => openMonograph(prevProj));

  const counter = document.createElement('span');
  counter.className = 'mono-tag monograph-nav__count';
  counter.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(TIER1_PROJECTS.length).padStart(2, '0')}`;

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'monograph-nav__btn monograph-nav__btn--next';
  nextBtn.innerHTML = `
    <span class="mono-tag">${UI_STRINGS.dialog.nextSpecimen[l]} →</span>
    <strong>${nextProj.code} · ${nextProj.title[l]}</strong>
  `;
  nextBtn.addEventListener('click', () => openMonograph(nextProj));

  nav.append(prevBtn, counter, nextBtn);
  dialogContent.appendChild(nav);
}

function renderArchivePlateContent(item: ArchiveItem): void {
  const l = currentLang;
  dialogContent.replaceChildren();

  const idx = ARCHIVE_ITEMS.findIndex((a) => a.id === item.id);
  const prevItem = ARCHIVE_ITEMS[(idx - 1 + ARCHIVE_ITEMS.length) % ARCHIVE_ITEMS.length];
  const nextItem = ARCHIVE_ITEMS[(idx + 1) % ARCHIVE_ITEMS.length];

  const head = document.createElement('header');
  head.className = 'monograph-head';
  head.innerHTML = `
    <div>
      <span class="mono-tag" style="color: var(--accent)">${UI_STRINGS.dialog.archivePlateKicker[l]} · ${item.code} · ${item.categoryLabel[l]}</span>
      <h1 id="monograph-title" tabindex="-1">${item.title[l]}</h1>
    </div>
  `;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'instrument-btn';
  closeBtn.textContent = `${UI_STRINGS.dialog.close[l]} [ESC]`;
  closeBtn.addEventListener('click', () => void closeDialogSmoothly(dialogEl));
  head.appendChild(closeBtn);
  dialogContent.appendChild(head);

  if (item.previewVideo) {
    const ch = buildProjectionChamber({
      mp4: item.previewVideo.mp4,
      webm: item.previewVideo.webm,
      poster: item.previewImage,
      aspect: '16 / 9',
      alt: item.title[l],
      barLabel: `${item.code} // ${item.categoryLabel[l]}`,
      lang: l,
      showControls: true,
      priority: true,
    });
    dialogContent.appendChild(ch.element);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void ch.video.play().catch(() => {});
    }
  } else {
    const fig = document.createElement('figure');
    fig.className = 'monograph-plate monograph-plate--hero';

    const vp = document.createElement('div');
    vp.className = 'monograph-plate__viewport';
    const wrap = document.createElement('div');
    wrap.className = 'monograph-plate__media-wrap';
    const img = document.createElement('img');
    img.src = item.previewImage;
    img.alt = item.title[l];
    wrap.appendChild(img);
    vp.appendChild(wrap);
    attachSurfaceTension(vp);

    const cap = document.createElement('figcaption');
    cap.className = 'mono-tag';
    cap.textContent = `${item.code} // ${item.categoryLabel[l]}`;

    fig.append(vp, cap);
    dialogContent.appendChild(fig);
  }

  const grid = document.createElement('div');
  grid.className = 'monograph-grid';
  grid.innerHTML = `
    <section class="monograph-block">
      <h2>${UI_STRINGS.dialog.archiveNotes[l]}</h2>
      <p>${item.summary[l]}</p>
    </section>
    <section class="monograph-block">
      <h2>${UI_STRINGS.dialog.stack[l]}</h2>
      <div class="stack-line">${item.stack.map((s) => `<span class="stack-chip">${s}</span>`).join('')}</div>
      <p class="mono-tag" style="color: var(--ink-faint)">${UI_STRINGS.dialog.archiveVolume[l]}: ${item.loc}</p>
    </section>
  `;
  dialogContent.appendChild(grid);

  const nav = document.createElement('nav');
  nav.className = 'monograph-nav';
  nav.setAttribute('aria-label', 'Archive plate navigation');

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'monograph-nav__btn';
  prevBtn.innerHTML = `
    <span class="mono-tag">← ${UI_STRINGS.dialog.prevSpecimen[l]}</span>
    <strong>${prevItem.code} · ${prevItem.title[l]}</strong>
  `;
  prevBtn.addEventListener('click', () => openArchivePlate(prevItem));

  const counter = document.createElement('span');
  counter.className = 'mono-tag monograph-nav__count';
  counter.textContent = `${item.code} · ${String(idx + 1).padStart(2, '0')} / ${ARCHIVE_ITEMS.length}`;

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'monograph-nav__btn monograph-nav__btn--next';
  nextBtn.innerHTML = `
    <span class="mono-tag">${UI_STRINGS.dialog.nextSpecimen[l]} →</span>
    <strong>${nextItem.code} · ${nextItem.title[l]}</strong>
  `;
  nextBtn.addEventListener('click', () => openArchivePlate(nextItem));

  nav.append(prevBtn, counter, nextBtn);
  dialogContent.appendChild(nav);
}

// ---------------------------------------------------------------------------
// Draggable Calibrated Dials Helper (κ · σ · τ)
// ---------------------------------------------------------------------------
function bindCalibrationDial(
  el: HTMLElement,
  param: OpticalDialParam,
  minVal: number,
  maxVal: number,
  getField: () => OpticalField | null,
): void {
  let dragging = false;
  let startX = 0;
  let startVal = 0;

  const getCurrentValue = () => Number(el.dataset.val ?? minVal);

  const commit = (next: number) => {
    const clamped = Math.max(minVal, Math.min(maxVal, next));
    el.dataset.val = clamped.toFixed(2);
    el.setAttribute('aria-valuenow', clamped.toFixed(2));
    getField()?.setManualParam(param, clamped);
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragging = true;
    startX = e.clientX;
    startVal = getCurrentValue();
    el.dataset.dragging = 'true';
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // allow synthetic events
    }
  });

  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const delta = (e.clientX - startX) / 140;
    commit(startVal + delta);
  });

  const endDrag = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    delete el.dataset.dragging;
    if (el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
  };
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);

  el.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      commit(getCurrentValue() + step);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      commit(getCurrentValue() - step);
    }
  });
}

// ---------------------------------------------------------------------------
// Full Page Render
// ---------------------------------------------------------------------------
function renderApp(): void {
  const l = currentLang;
  document.documentElement.lang = l;
  document.title =
    l === 'es'
      ? 'mh-systems — Observatorio de Instrumentos Vivos'
      : 'mh-systems — Observatory of Living Instruments';

  opticalField?.destroy();
  opticalField = null;
  videoObserver?.disconnect();
  videoObserver = null;
  sectionObserver?.disconnect();
  sectionObserver = null;
  for (const fn of renderCleanups) fn();
  renderCleanups = [];
  specimenVideos.clear();
  document.getElementById('surface-tension-defs')?.replaceChildren();
  hideFloatPreview();

  appRoot.replaceChildren();

  const skip = document.createElement('a');
  skip.href = '#main-content';
  skip.className = 'skip-link';
  skip.textContent = UI_STRINGS.nav.skipLink[l];
  appRoot.appendChild(skip);

  // ── Header ───────────────────────────────────────────────────────────────
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
    <div class="container site-header__inner">
      <div class="site-header__brand-group">
        <a href="#top" class="brand-mark">
          <span class="brand-mark__dot" aria-hidden="true"></span>
          <span>${SITE_IDENTITY.alias}</span>
        </a>
        <span class="header-telemetry mono-tag" id="header-active-specimen" aria-hidden="true">${UI_STRINGS.nav.benchShort[l]}</span>
      </div>
      <nav class="site-nav" aria-label="Primary">
        <a href="#specimens">${UI_STRINGS.nav.specimens[l]}</a>
        <a href="#archive">${UI_STRINGS.nav.archive[l]}</a>
        <a href="#colophon">${UI_STRINGS.nav.colophon[l]}</a>
      </nav>
      <div class="header-controls">
        <button type="button" class="instrument-btn" id="btn-lang" aria-label="${UI_STRINGS.nav.langAria[l]}">
          ${l === 'es' ? 'ES / EN' : 'EN / ES'}
        </button>
        <button type="button" class="instrument-btn" id="btn-theme" aria-label="${UI_STRINGS.nav.themeAria[l]}">
          <span class="theme-opt-dark">◐ ${UI_STRINGS.nav.themeToDark[l]}</span>
          <span class="theme-opt-light">☀ ${UI_STRINGS.nav.themeToLight[l]}</span>
        </button>
      </div>
    </div>
  `;
  appRoot.appendChild(header);

  header.querySelector('#btn-lang')?.addEventListener('click', () => {
    const next: Lang = currentLang === 'es' ? 'en' : 'es';
    currentLang = next;
    try {
      localStorage.setItem('mh-lang', next);
    } catch {
      // ignore
    }
    const update = () => {
      renderApp();
      if (dialogEl.open && activeDialog) {
        if (activeDialog.kind === 'specimen') {
          const proj = TIER1_PROJECTS.find((p) => p.id === activeDialog!.id);
          if (proj) renderMonographContent(proj);
        } else {
          const item = ARCHIVE_ITEMS.find((a) => a.id === activeDialog!.id);
          if (item) renderArchivePlateContent(item);
        }
      }
    };
    if ('startViewTransition' in document && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(update);
    } else {
      update();
    }
  });

  const btnTheme = header.querySelector('#btn-theme') as HTMLButtonElement | null;
  btnTheme?.addEventListener('click', () => toggleTheme(btnTheme));

  // ── Main Content ─────────────────────────────────────────────────────────
  const main = document.createElement('main');
  main.id = 'main-content';
  appRoot.appendChild(main);

  // ACT I · Hero + Clean WebGL2 Optical Field (no pause button, no hint text)
  const hero = document.createElement('section');
  hero.className = isInitialRender ? 'hero hero--intro' : 'hero';
  isInitialRender = false;
  hero.id = 'top';
  hero.dataset.spyLabel = UI_STRINGS.nav.benchShort[l];
  hero.innerHTML = `
    <div class="container">
      <div class="hero__grid">
        <div>
          <span class="mono-tag hero__kicker">${UI_STRINGS.hero.kicker[l]}</span>
          <h1 class="hero__title" id="hero-title">
            <span class="hero__line"><span class="hero__line-inner">${UI_STRINGS.hero.headlineBefore[l]}<em>${UI_STRINGS.hero.headlineItalicA[l]}</em></span></span>
            <span class="hero__line"><span class="hero__line-inner hero__line-inner--d2">${UI_STRINGS.hero.headlineMid[l]}<em>${UI_STRINGS.hero.headlineItalicB[l]}</em></span></span>
          </h1>
          <p class="hero__sub">${UI_STRINGS.hero.subcopy[l]}</p>
          <div class="hero__actions">
            <a href="#specimens" class="editorial-link">${UI_STRINGS.hero.ctaPrimary[l]} ↓</a>
            <a href="${SITE_IDENTITY.githubUrl}" target="_blank" rel="noopener noreferrer" class="editorial-link editorial-link--ghost">${UI_STRINGS.hero.ctaGithub[l]} ↗</a>
          </div>
        </div>

        <div class="optical-bench" aria-label="${UI_STRINGS.hero.apertureTag[l]}">
          <div class="optical-bench__head">
            <span class="mono-tag">${UI_STRINGS.hero.apertureTag[l]}</span>
            <span class="mono-tag optical-bench__idx" id="optical-idx">00</span>
          </div>
          <div class="optical-bench__viewport">
            <canvas class="optical-bench__canvas" id="optical-canvas" aria-hidden="true"></canvas>
            ${buildReticleSvg()}
            <div class="optical-bench__formula">
              <span class="optical-bench__regime" id="optical-regime-name">${activeRegime.label[l]}</span>
              <span id="optical-formula">${activeRegime.formula}</span>
            </div>
          </div>
          <div class="optical-bench__foot">
            <span class="mono-tag" id="optical-coords">ΔX +0.08 · ΔY −0.05</span>
            <div class="optical-dials" aria-label="${UI_STRINGS.hero.dialsAria[l]}">
              <button type="button" class="optical-dial" id="dial-curvature" role="slider" aria-label="Curvature κ" aria-valuemin="0.05" aria-valuemax="1.00" aria-valuenow="${activeRegime.curvature.toFixed(2)}" data-val="${activeRegime.curvature.toFixed(2)}">κ ${activeRegime.curvature.toFixed(2)}</button>
              <span class="optical-dials__sep" aria-hidden="true">·</span>
              <button type="button" class="optical-dial" id="dial-shear" role="slider" aria-label="Flow shear σ" aria-valuemin="0.00" aria-valuemax="1.00" aria-valuenow="${activeRegime.flowShear.toFixed(2)}" data-val="${activeRegime.flowShear.toFixed(2)}">σ ${activeRegime.flowShear.toFixed(2)}</button>
              <span class="optical-dials__sep" aria-hidden="true">·</span>
              <button type="button" class="optical-dial" id="dial-thermal" role="slider" aria-label="Thermal mix τ" aria-valuemin="0.00" aria-valuemax="1.00" aria-valuenow="${activeRegime.thermalMix.toFixed(2)}" data-val="${activeRegime.thermalMix.toFixed(2)}">τ ${activeRegime.thermalMix.toFixed(2)}</button>
              <button type="button" class="optical-dial__reset" id="dial-reset" title="${UI_STRINGS.hero.resetDial[l]}" aria-label="${UI_STRINGS.hero.resetDial[l]}" hidden>↺</button>
            </div>
          </div>
        </div>
      </div>

      <div class="regime-strip">
        <p class="regime-strip__hint">${UI_STRINGS.hero.selectorHint[l]}</p>
        <div class="regime-strip__list" id="regime-strip-list"></div>
      </div>
    </div>
  `;
  main.appendChild(hero);

  // Cursor-reactive typography with strict metric-width locking on Hero title
  const heroTitleEl = hero.querySelector('#hero-title') as HTMLElement | null;
  if (heroTitleEl) {
    renderCleanups.push(attachReactiveTypography(heroTitleEl));
  }

  // Mount WebGL2 Single Optical Field + Live Reticle / Oscilloscope / Dials
  const canvas = hero.querySelector('#optical-canvas') as HTMLCanvasElement;
  const regimeNameEl = hero.querySelector('#optical-regime-name') as HTMLElement;
  const opticalIdxEl = hero.querySelector('#optical-idx') as HTMLElement;
  const formulaEl = hero.querySelector('#optical-formula') as HTMLElement;
  const coordsEl = hero.querySelector('#optical-coords') as HTMLElement;
  const dialCurv = hero.querySelector('#dial-curvature') as HTMLElement;
  const dialShear = hero.querySelector('#dial-shear') as HTMLElement;
  const dialTherm = hero.querySelector('#dial-thermal') as HTMLElement;
  const dialReset = hero.querySelector('#dial-reset') as HTMLButtonElement;
  const reticleRing = hero.querySelector('#reticle-ring') as SVGGElement | null;
  const reticleFocus = hero.querySelector('#reticle-focus') as SVGGElement | null;
  const wavePolyline = hero.querySelector('#optical-wave') as SVGPolylineElement | null;

  const getRegimeIndexCode = (regime: OpticalRegime): string => {
    const idx = TIER1_PROJECTS.findIndex((p) => p.optical.id === regime.id);
    return idx >= 0 ? String(idx + 1).padStart(2, '0') : '00';
  };

  const updateOpticalReadout = (
    regime: OpticalRegime,
    px = 0.08,
    py = -0.05,
    curv = regime.curvature,
    shear = regime.flowShear,
    therm = regime.thermalMix,
    reticleDeg = 0,
    wavePoints?: string,
    isManual = false,
  ) => {
    regimeNameEl.textContent = regime.label[currentLang];
    opticalIdxEl.textContent = getRegimeIndexCode(regime);
    formulaEl.textContent = regime.formula;
    const sx = `${px >= 0 ? '+' : '−'}${Math.abs(px).toFixed(2)}`;
    const sy = `${py >= 0 ? '+' : '−'}${Math.abs(py).toFixed(2)}`;
    coordsEl.textContent = `ΔX ${sx} · ΔY ${sy}`;

    dialCurv.textContent = `κ ${curv.toFixed(2)}`;
    dialCurv.dataset.val = curv.toFixed(2);
    dialCurv.setAttribute('aria-valuenow', curv.toFixed(2));
    dialCurv.dataset.manual = isManual ? 'true' : 'false';

    dialShear.textContent = `σ ${shear.toFixed(2)}`;
    dialShear.dataset.val = shear.toFixed(2);
    dialShear.setAttribute('aria-valuenow', shear.toFixed(2));
    dialShear.dataset.manual = isManual ? 'true' : 'false';

    dialTherm.textContent = `τ ${therm.toFixed(2)}`;
    dialTherm.dataset.val = therm.toFixed(2);
    dialTherm.setAttribute('aria-valuenow', therm.toFixed(2));
    dialTherm.dataset.manual = isManual ? 'true' : 'false';

    dialReset.hidden = !isManual;

    if (reticleRing) {
      reticleRing.style.transform = `rotate(${reticleDeg.toFixed(1)}deg)`;
    }
    if (reticleFocus) {
      const fx = (px * 38).toFixed(2);
      const fy = (-py * 38).toFixed(2);
      reticleFocus.style.transform = `translate(${fx}px, ${fy}px)`;
    }
    if (wavePolyline && wavePoints) {
      wavePolyline.setAttribute('points', wavePoints);
    }
  };

  opticalField = new OpticalField(canvas, activeRegime, (t) => {
    updateOpticalReadout(
      t.regime,
      t.x,
      t.y,
      t.curvature,
      t.flowShear,
      t.thermalMix,
      t.reticleDeg,
      t.wavePoints,
      t.isManual,
    );
  });
  opticalField.setThemeDark(getResolvedDark());

  bindCalibrationDial(dialCurv, 'curvature', 0.05, 1.0, () => opticalField);
  bindCalibrationDial(dialShear, 'flowShear', 0.0, 1.0, () => opticalField);
  bindCalibrationDial(dialTherm, 'thermalMix', 0.0, 1.0, () => opticalField);
  dialReset.addEventListener('click', () => opticalField?.clearManualOverrides());

  // Populate 6 interactive regime chips that morph the SINGLE field
  const stripList = hero.querySelector('#regime-strip-list') as HTMLElement;
  const setActiveChip = (regime: OpticalRegime) => {
    activeRegime = regime;
    opticalField?.setRegime(regime);
    stripList.querySelectorAll<HTMLButtonElement>('.regime-chip').forEach((btn) => {
      btn.dataset.active = btn.dataset.regimeId === regime.id ? 'true' : 'false';
    });
  };

  for (const proj of TIER1_PROJECTS) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'regime-chip';
    chip.dataset.regimeId = proj.optical.id;
    chip.dataset.active = activeRegime.id === proj.optical.id ? 'true' : 'false';
    chip.innerHTML = `
      <span class="regime-chip__code">${proj.code}</span>
      <span class="regime-chip__name">${proj.title[l]}</span>
    `;
    chip.addEventListener('pointerenter', () => setActiveChip(proj.optical));
    chip.addEventListener('focus', () => setActiveChip(proj.optical));
    chip.addEventListener('click', () => {
      setActiveChip(proj.optical);
      document.getElementById(`specimen-${proj.id}`)?.scrollIntoView({ behavior: 'smooth' });
    });
    stripList.appendChild(chip);
  }

  // ACT II · Manifesto & Verified Stats
  const manifesto = document.createElement('section');
  manifesto.className = 'manifesto';
  manifesto.innerHTML = `
    <div class="container">
      <div class="manifesto__grid">
        <span class="mono-tag" style="color: var(--accent)">${UI_STRINGS.manifesto.label[l]}</span>
        <div>
          <p class="manifesto__lead scroll-reveal">${UI_STRINGS.manifesto.lead[l]}</p>
          <p class="manifesto__body">${UI_STRINGS.manifesto.body[l]}</p>
        </div>
      </div>
      <div class="stats-rail">
        ${UI_STRINGS.manifesto.stats
          .map(
            (st) => `
          <div class="stat-cell scroll-reveal">
            <span class="stat-cell__val">${st.value}</span>
            <span class="stat-cell__lbl">${st.label[l]}</span>
          </div>`,
          )
          .join('')}
      </div>
    </div>
  `;
  main.appendChild(manifesto);

  // ACT III · Selected Specimens 01—06 (Clean Inline Projection Chambers)
  const specimensSec = document.createElement('section');
  specimensSec.className = 'specimens';
  specimensSec.id = 'specimens';
  specimensSec.innerHTML = `
    <div class="container">
      <div class="section-header scroll-reveal">
        <div>
          <span class="mono-tag section-header__kicker">${UI_STRINGS.specimens.sectionKicker[l]}</span>
          <h2 class="section-header__title">${UI_STRINGS.specimens.sectionTitle[l]}</h2>
        </div>
        <span class="mono-tag" style="color: var(--ink-faint)">TIER 1 · 01—06</span>
      </div>
      <div class="specimens-stack" id="specimens-stack"></div>
    </div>
  `;
  main.appendChild(specimensSec);

  const stackEl = specimensSec.querySelector('#specimens-stack') as HTMLElement;
  let splitCount = 0;

  for (let i = 0; i < TIER1_PROJECTS.length; i++) {
    const proj = TIER1_PROJECTS[i];
    const art = document.createElement('article');
    const isSplit = proj.layout === 'split';
    const flip = isSplit && splitCount % 2 === 1;
    if (isSplit) splitCount++;

    art.className = `specimen specimen--${proj.layout}${flip ? ' specimen--flip' : ''}`;
    art.id = `specimen-${proj.id}`;
    art.dataset.spyLabel = proj.optical.label[l];

    const topbar = document.createElement('header');
    topbar.className = 'specimen__topbar scroll-reveal';
    topbar.innerHTML = `
      <div class="specimen__id-group">
        <span class="mono-tag specimen__code">${proj.code}</span>
        <h3 class="specimen__title">${proj.title[l]}</h3>
      </div>
      <div class="specimen__meta-right mono-tag">
        <span>${proj.category[l]}</span>
        <span>·</span>
        <span>${proj.loc}</span>
      </div>
    `;
    art.appendChild(topbar);

    const body = document.createElement('div');
    body.className = 'specimen__body';

    const chamberCol = document.createElement('div');
    chamberCol.className = 'specimen__chamber-col';
    const builtChamber = buildProjectionChamber({
      mp4: proj.heroVideo.mp4,
      webm: proj.heroVideo.webm,
      poster: proj.heroVideo.poster,
      aspect: proj.heroVideo.aspect,
      alt: proj.heroVideo.alt[l],
      barLabel: `${proj.code} // ${proj.optical.formula}`,
      lang: l,
      showControls: false,
      priority: i === 0,
      hudTight: proj.id === 'corona-de-ceniza',
      managedId: proj.id,
    });
    specimenVideos.set(proj.id, builtChamber.video);
    chamberCol.appendChild(builtChamber.element);

    const infoCol = document.createElement('div');
    infoCol.className = 'specimen__editorial';

    const leadBlock = document.createElement('div');
    leadBlock.innerHTML = `
      <p class="specimen__subtitle">${proj.subtitle[l]}</p>
      <p class="specimen__summary">${proj.summary[l]}</p>
      <div class="stack-line">${proj.stack.map((s) => `<span class="stack-chip">${s}</span>`).join('')}</div>
    `;

    const actions = document.createElement('div');
    actions.className = 'specimen__actions';
    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'editorial-link';
    openBtn.textContent = `${UI_STRINGS.specimens.openMonograph[l]} →`;
    openBtn.addEventListener('click', () => openMonograph(proj));
    actions.appendChild(openBtn);

    if (proj.repoUrl) {
      const repoBtn = document.createElement('a');
      repoBtn.href = proj.repoUrl;
      repoBtn.target = '_blank';
      repoBtn.rel = 'noopener noreferrer';
      repoBtn.className = 'editorial-link editorial-link--ghost';
      repoBtn.textContent = `${UI_STRINGS.specimens.viewRepo[l]} ↗`;
      actions.appendChild(repoBtn);
    }
    leadBlock.appendChild(actions);

    const metricsCol = document.createElement('div');
    metricsCol.className = 'metrics-grid';
    for (const m of proj.metrics) {
      const box = document.createElement('div');
      box.className = 'metric-box';
      box.innerHTML = `
        <span class="metric-box__val">${m.value}</span>
        <span class="metric-box__lbl">${m.label[l]}</span>
      `;
      metricsCol.appendChild(box);
    }

    if (proj.layout === 'wide') {
      infoCol.append(leadBlock, metricsCol);
      body.append(chamberCol, infoCol);
    } else {
      const sideCol = document.createElement('div');
      sideCol.append(leadBlock, metricsCol);
      body.append(chamberCol, sideCol);
    }

    art.appendChild(body);

    if (proj.comparator) {
      const cmpWrap = document.createElement('div');
      cmpWrap.className = 'specimen__comparator-wrap';
      cmpWrap.appendChild(
        buildLensComparator(proj.comparator, l, UI_STRINGS.specimens.comparatorHint[l], 52, true),
      );
      art.appendChild(cmpWrap);
    }

    stackEl.appendChild(art);
  }

  // ACT IV · Laboratory Archive (12 Pruned Projects)
  const archiveSec = document.createElement('section');
  archiveSec.className = 'archive';
  archiveSec.id = 'archive';
  archiveSec.dataset.spyLabel = UI_STRINGS.nav.archiveShort[l];
  archiveSec.innerHTML = `
    <div class="container">
      <div class="section-header scroll-reveal">
        <div>
          <span class="mono-tag section-header__kicker">${UI_STRINGS.archive.kicker[l]}</span>
          <h2 class="section-header__title" id="archive-heading">${UI_STRINGS.archive.title[l]}</h2>
        </div>
        <span class="mono-tag" style="color: var(--ink-faint)">${UI_STRINGS.archive.recordsBadge[l]}</span>
      </div>
      <p class="archive__intro">${UI_STRINGS.archive.subtitle[l]}</p>
      <div class="filter-bar" id="archive-filters" role="group" aria-label="${UI_STRINGS.archive.title[l]}"></div>
      <div class="archive-table-wrap" tabindex="0" role="region" aria-labelledby="archive-heading">
        <table class="archive-table">
          <caption class="sr-only">${UI_STRINGS.archive.title[l]}</caption>
          <thead>
            <tr>
              <th scope="col">${UI_STRINGS.archive.columns.code[l]}</th>
              <th scope="col">${UI_STRINGS.archive.columns.project[l]}</th>
              <th scope="col">${UI_STRINGS.archive.columns.discipline[l]}</th>
              <th scope="col">${UI_STRINGS.archive.columns.stack[l]}</th>
              <th scope="col">${UI_STRINGS.archive.columns.notes[l]}</th>
            </tr>
          </thead>
          <tbody id="archive-tbody"></tbody>
        </table>
      </div>
    </div>
  `;
  main.appendChild(archiveSec);

  const filtersEl = archiveSec.querySelector('#archive-filters') as HTMLElement;
  const tbodyEl = archiveSec.querySelector('#archive-tbody') as HTMLElement;

  const renderArchiveRows = () => {
    tbodyEl.replaceChildren();
    hideFloatPreview();
    const list =
      currentFilter === 'all'
        ? ARCHIVE_ITEMS
        : ARCHIVE_ITEMS.filter((it) => it.category === currentFilter);

    for (const item of list) {
      const tr = document.createElement('tr');
      tr.className = 'archive-row';
      tr.tabIndex = 0;
      tr.setAttribute('aria-label', `${item.code} ${item.title[l]} — ${UI_STRINGS.archive.tapPreview[l]}`);
      tr.innerHTML = `
        <td class="archive-row__code">${item.code}</td>
        <th scope="row" class="archive-row__title">${item.title[l]}</th>
        <td class="archive-row__cat" data-label="${UI_STRINGS.archive.columns.discipline[l]}">${item.categoryLabel[l]}</td>
        <td class="archive-row__stack" data-label="${UI_STRINGS.archive.columns.stack[l]}">${item.stack.join(' · ')}</td>
        <td class="archive-row__summary" data-label="${UI_STRINGS.archive.columns.notes[l]}">
          <span>${item.summary[l]}</span>
        </td>
      `;

      const lastCell = tr.lastElementChild as HTMLElement;
      const mobBtn = document.createElement('button');
      mobBtn.type = 'button';
      mobBtn.className = 'instrument-btn archive-row__mobile-btn';
      mobBtn.textContent = UI_STRINGS.archive.tapPreview[l];

      const inlinePrev = document.createElement('div');
      inlinePrev.className = 'archive-row__inline-preview';
      inlinePrev.dataset.open = 'false';

      mobBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = inlinePrev.dataset.open !== 'true';
        inlinePrev.dataset.open = willOpen ? 'true' : 'false';
        mobBtn.textContent = willOpen ? UI_STRINGS.archive.hidePreview[l] : UI_STRINGS.archive.tapPreview[l];
        if (willOpen && inlinePrev.childElementCount === 0) {
          if (item.previewVideo) {
            const vid = document.createElement('video');
            vid.muted = true;
            vid.loop = true;
            vid.playsInline = true;
            vid.autoplay = true;
            vid.poster = item.previewImage;
            const sw = document.createElement('source');
            sw.src = item.previewVideo.webm;
            sw.type = 'video/webm';
            const sm = document.createElement('source');
            sm.src = item.previewVideo.mp4;
            sm.type = 'video/mp4';
            vid.append(sw, sm);
            inlinePrev.appendChild(vid);
            void vid.play().catch(() => {});
          } else {
            const img = document.createElement('img');
            img.src = item.previewImage;
            img.alt = item.title[l];
            img.loading = 'lazy';
            inlinePrev.appendChild(img);
          }
        }
      });

      lastCell.append(mobBtn, inlinePrev);

      tr.addEventListener('pointerenter', (e) => showFloatPreview(item, e.clientX, e.clientY));
      tr.addEventListener('pointermove', (e) => {
        if (floatPos.visible) showFloatPreview(item, e.clientX, e.clientY);
      });
      tr.addEventListener('pointerleave', () => hideFloatPreview());
      tr.addEventListener('focus', () => {
        if (!window.matchMedia('(hover: hover)').matches) return;
        const r = tr.getBoundingClientRect();
        showFloatPreview(item, Math.min(window.innerWidth - 400, r.right - 380), r.top + r.height * 0.5);
      });
      tr.addEventListener('blur', () => hideFloatPreview());
      tr.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('button, a')) return;
        if (window.matchMedia('(min-width: 740px)').matches) {
          openArchivePlate(item);
        }
      });
      tr.addEventListener('keydown', (e) => {
        if (e.target !== tr) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openArchivePlate(item);
        }
      });

      tbodyEl.appendChild(tr);
    }
    scrollDot.refresh();
  };

  for (const f of UI_STRINGS.archive.filters) {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'filter-pill';
    pill.setAttribute('aria-pressed', currentFilter === f.id ? 'true' : 'false');
    pill.textContent = f.label[l];
    pill.addEventListener('click', () => {
      currentFilter = f.id;
      filtersEl.querySelectorAll('.filter-pill').forEach((p, idx) => {
        p.setAttribute('aria-pressed', UI_STRINGS.archive.filters[idx].id === currentFilter ? 'true' : 'false');
      });
      renderArchiveRows();
    });
    filtersEl.appendChild(pill);
  }
  renderArchiveRows();

  // ACT V · Colophon & Contact (with Cursor-Reactive Typography + Dynamic Year)
  const displayYear = Math.max(2026, new Date().getFullYear());
  const footer = document.createElement('footer');
  footer.className = 'colophon';
  footer.id = 'colophon';
  footer.dataset.spyLabel = UI_STRINGS.nav.colophonShort[l];
  footer.innerHTML = `
    <div class="container">
      <div class="colophon__grid">
        <div>
          <span class="mono-tag" style="color: var(--accent)">${UI_STRINGS.colophon.kicker[l]}</span>
          <h2 class="colophon__headline scroll-reveal" id="colophon-headline">${UI_STRINGS.colophon.headline[l]}</h2>
        </div>
        <div class="colophon__actions">
          <button type="button" class="copy-email-btn" id="btn-copy-email">
            <span class="copy-email-btn__addr">${SITE_IDENTITY.email}</span>
            <span class="copy-email-btn__state" id="copy-email-state">${UI_STRINGS.colophon.copyEmail[l]}</span>
          </button>
          <a href="${SITE_IDENTITY.githubUrl}" target="_blank" rel="noopener noreferrer" class="colophon__github-link">
            <span>github.com/mh-systems-lab</span>
            <span>${UI_STRINGS.colophon.githubLabel[l]} ↗</span>
          </a>
          <span class="sr-only" aria-live="polite" id="copy-live-region"></span>
        </div>
      </div>
      <div class="colophon__bar">
        <span>${SITE_IDENTITY.alias} · ${displayYear}</span>
        <span>${UI_STRINGS.colophon.builtWith[l]}</span>
      </div>
    </div>
  `;
  appRoot.appendChild(footer);

  // Cursor-reactive typography with strict metric-width locking on Colophon headline
  const colophonHeadEl = footer.querySelector('#colophon-headline') as HTMLElement | null;
  if (colophonHeadEl) {
    renderCleanups.push(attachReactiveTypography(colophonHeadEl));
  }

  const copyBtn = footer.querySelector('#btn-copy-email') as HTMLButtonElement;
  const copyState = footer.querySelector('#copy-email-state') as HTMLElement;
  const copyLive = footer.querySelector('#copy-live-region') as HTMLElement;
  let copyTimer = 0;

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(SITE_IDENTITY.email);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = SITE_IDENTITY.email;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    copyState.textContent = `${UI_STRINGS.colophon.copied[l]} ✓`;
    copyLive.textContent = `${UI_STRINGS.colophon.copied[l]}: ${SITE_IDENTITY.email}`;
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copyState.textContent = UI_STRINGS.colophon.copyEmail[l];
    }, 2400);
  });

  // Smart Viewport Video Autoplay/Pause Observer
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  videoObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const vid = entry.target as HTMLVideoElement;
        if (entry.isIntersecting && !dialogEl.open) {
          if (!prefersReduced && vid.dataset.userPaused !== 'true') {
            void vid.play().catch(() => {});
          }
        } else if (!vid.paused) {
          vid.pause();
        }
      }
    },
    { threshold: 0.22 },
  );

  appRoot.querySelectorAll<HTMLVideoElement>('video[data-managed-video="true"]').forEach((vid) => {
    videoObserver?.observe(vid);
  });

  // Active Section / Specimen Scroll-Spy Indicator in Header
  const telemetryEl = header.querySelector('#header-active-specimen') as HTMLElement | null;
  const spyTargets = Array.from(appRoot.querySelectorAll<HTMLElement>('[data-spy-label]'));
  if (telemetryEl && spyTargets.length > 0) {
    sectionObserver = new IntersectionObserver(
      (entries) => {
        let best: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!best || entry.intersectionRatio > best.intersectionRatio) {
              best = entry;
            }
          }
        }
        if (best) {
          const lbl = (best.target as HTMLElement).dataset.spyLabel;
          if (lbl && telemetryEl.textContent !== lbl) {
            telemetryEl.textContent = lbl;
          }
        }
      },
      { rootMargin: '-28% 0px -52% 0px', threshold: [0, 0.2, 0.5] },
    );
    spyTargets.forEach((el) => sectionObserver?.observe(el));
  }

  scrollDot.refresh();
}

// ---------------------------------------------------------------------------
// Sober Calibration Plaque Console Signature
// ---------------------------------------------------------------------------
function printConsoleSignature(): void {
  console.log(
    '%c mh-systems %c OBSERVATORY OF LIVING INSTRUMENTS \n%cStack:%c Vite · TypeScript · WebGL2 · Modern CSS\n%cTelemetry:%c Zero trackers · Self-hosted fonts · Native GPU pipelines\n%cSource:%c https://github.com/mh-systems-lab',
    'background:#07080B;color:#ECEAE4;padding:3px 7px;font-family:monospace;font-weight:600;border:1px solid #D9411E;',
    'background:#ECEAE4;color:#121316;padding:3px 7px;font-family:monospace;letter-spacing:0.08em;',
    'color:#D9411E;font-family:monospace;font-weight:600;',
    'color:inherit;font-family:monospace;',
    'color:#D9411E;font-family:monospace;font-weight:600;',
    'color:inherit;font-family:monospace;',
    'color:#D9411E;font-family:monospace;font-weight:600;',
    'color:inherit;font-family:monospace;',
  );
}

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------
mountMechanicalShutter();
printConsoleSignature();

wireDialogFallbacks(dialogEl, () => {
  syncModalVideoBack();
  activeDialog = null;
  dialogContent.querySelectorAll('video').forEach((v) => v.pause());
});

dialogEl.addEventListener('keydown', (e) => {
  if (!dialogEl.open) return;
  const target = e.target as HTMLElement | null;
  if (target && (target.matches('input, textarea, select') || target.getAttribute('role') === 'slider')) {
    return;
  }
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    stepDialog(-1);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    stepDialog(1);
  }
});

toggleTheme = initColorSchemeController((isDark) => {
  opticalField?.setThemeDark(isDark);
});

renderApp();
