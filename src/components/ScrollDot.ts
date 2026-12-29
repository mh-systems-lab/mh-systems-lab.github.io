/**
 * Minimalist Right-Margin Scroll Indicator Dot (Desktop)
 * ------------------------------------------------------
 * Replaces the native Windows scrollbar on fine-pointer desktop screens
 * with a single minimalist calibrated dot along the right viewport edge.
 * Supports:
 *  - Live 60 fps vertical progress tracking via compositor translate3d
 *  - Click anywhere along the right margin to smoothly jump to that position
 *  - Direct 1:1 pointer drag with pointer capture (zero smooth-scroll lag)
 *  - Keyboard accessible scrollbar role (ArrowUp / ArrowDown / Home / End)
 */

export interface ScrollDotController {
  refresh: () => void;
  destroy: () => void;
}

export function mountScrollDot(): ScrollDotController {
  const rail = document.createElement('div');
  rail.className = 'scroll-dot-rail';
  rail.setAttribute('role', 'scrollbar');
  rail.setAttribute('aria-orientation', 'vertical');
  rail.setAttribute('aria-label', 'Page scroll progress');
  rail.setAttribute('aria-valuemin', '0');
  rail.setAttribute('aria-valuemax', '100');
  rail.setAttribute('aria-valuenow', '0');
  rail.tabIndex = 0;

  const hairline = document.createElement('span');
  hairline.className = 'scroll-dot-rail__hairline';
  hairline.setAttribute('aria-hidden', 'true');

  const dot = document.createElement('span');
  dot.className = 'scroll-dot-rail__dot';
  dot.setAttribute('aria-hidden', 'true');

  rail.append(hairline, dot);
  document.body.appendChild(rail);

  let dragging = false;
  let rafPending = false;

  const getMaxScroll = () =>
    Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  const syncPosition = () => {
    rafPending = false;
    const max = getMaxScroll();
    const ratio = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
    const railRect = rail.getBoundingClientRect();
    const dotSize = dot.offsetHeight || 8;
    const travel = Math.max(0, railRect.height - dotSize);
    const y = ratio * travel;

    dot.style.transform = `translate3d(-50%, ${y.toFixed(1)}px, 0)`;
    rail.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    rail.dataset.scrollable = max > 8 ? 'true' : 'false';
  };

  const scheduleSync = () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(syncPosition);
  };

  const scrollToClientY = (clientY: number, smooth: boolean) => {
    const rect = rail.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const targetY = ratio * getMaxScroll();
    window.scrollTo({
      top: targetY,
      behavior: smooth ? 'smooth' : 'instant',
    });
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragging = true;
    rail.dataset.dragging = 'true';
    try {
      rail.setPointerCapture(e.pointerId);
    } catch {
      // allow synthetic or touch events without active pointerId
    }
    const dotRect = dot.getBoundingClientRect();
    const nearDot = Math.abs(e.clientY - (dotRect.top + dotRect.height * 0.5)) <= 16;
    scrollToClientY(e.clientY, !nearDot);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    scrollToClientY(e.clientY, false);
  };

  const endDrag = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    delete rail.dataset.dragging;
    if (rail.hasPointerCapture(e.pointerId)) {
      rail.releasePointerCapture(e.pointerId);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const max = getMaxScroll();
    if (max <= 0) return;
    const step = window.innerHeight * 0.35;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      window.scrollBy({ top: step, behavior: 'smooth' });
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      window.scrollBy({ top: -step, behavior: 'smooth' });
    } else if (e.key === 'Home') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (e.key === 'End') {
      e.preventDefault();
      window.scrollTo({ top: max, behavior: 'smooth' });
    }
  };

  rail.addEventListener('pointerdown', onPointerDown);
  rail.addEventListener('pointermove', onPointerMove);
  rail.addEventListener('pointerup', endDrag);
  rail.addEventListener('pointercancel', endDrag);
  rail.addEventListener('keydown', onKeyDown);

  window.addEventListener('scroll', scheduleSync, { passive: true });
  window.addEventListener('resize', scheduleSync, { passive: true });

  const ro = new ResizeObserver(scheduleSync);
  ro.observe(document.documentElement);

  syncPosition();

  return {
    refresh: syncPosition,
    destroy: () => {
      rail.removeEventListener('pointerdown', onPointerDown);
      rail.removeEventListener('pointermove', onPointerMove);
      rail.removeEventListener('pointerup', endDrag);
      rail.removeEventListener('pointercancel', endDrag);
      rail.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      ro.disconnect();
      rail.remove();
    },
  };
}
