/**
 * Modern Web Guidance compliant:
 *  - Two-state <meta name="color-scheme"> override with OS-divergence storage,
 *    cross-tab sync, and Optical Iris View Transition from toggle button center
 *  - Native <dialog> top-layer exit animation fallback (canTransitionDisplay + closedBy pointer check)
 */

const STORAGE_KEY = 'color-scheme';

export function getSystemDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function getResolvedDark(): boolean {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const content = meta?.content?.trim();
  if (content === 'dark') return true;
  if (content === 'light') return false;
  return getSystemDark();
}

export type ThemeToggleFn = (originEl?: HTMLElement | null) => void;

export function initColorSchemeController(onChange: (isDark: boolean) => void): ThemeToggleFn {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const mq = window.matchMedia('(prefers-color-scheme: dark)');

  const applyFromStorage = () => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      stored = null;
    }
    if (meta) {
      meta.content = stored === 'light' || stored === 'dark' ? stored : 'light dark';
    }
    onChange(getResolvedDark());
  };

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) applyFromStorage();
  });
  mq.addEventListener('change', () => onChange(getResolvedDark()));

  onChange(getResolvedDark());

  return (originEl?: HTMLElement | null) => {
    const currentlyDark = getResolvedDark();
    const target: 'light' | 'dark' = currentlyDark ? 'light' : 'dark';
    const systemPref: 'light' | 'dark' = getSystemDark() ? 'dark' : 'light';

    let nextMeta = 'light dark';
    try {
      if (target !== systemPref) {
        localStorage.setItem(STORAGE_KEY, target);
        nextMeta = target;
      } else {
        localStorage.removeItem(STORAGE_KEY);
        nextMeta = 'light dark';
      }
    } catch {
      nextMeta = target;
    }

    const commitTheme = () => {
      if (meta) meta.content = nextMeta;
      onChange(getResolvedDark());
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };

    if (!docWithVT.startViewTransition || reduced) {
      commitTheme();
      return;
    }

    // Compute exact optical iris center from the toggle button
    let cx = window.innerWidth - 64;
    let cy = 32;
    if (originEl) {
      const rect = originEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        cx = rect.left + rect.width * 0.5;
        cy = rect.top + rect.height * 0.5;
      }
    }
    const maxR = Math.hypot(
      Math.max(cx, window.innerWidth - cx),
      Math.max(cy, window.innerHeight - cy),
    );

    const root = document.documentElement;
    root.style.setProperty('--iris-x', `${cx.toFixed(1)}px`);
    root.style.setProperty('--iris-y', `${cy.toFixed(1)}px`);
    root.style.setProperty('--iris-r', `${Math.ceil(maxR)}px`);
    root.classList.add('theme-iris-transition');

    const transition = docWithVT.startViewTransition(commitTheme);
    transition.finished.finally(() => {
      root.classList.remove('theme-iris-transition');
    });
  };
}

let cachedCanTransitionDisplay: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedCanTransitionDisplay !== undefined) return cachedCanTransitionDisplay;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedCanTransitionDisplay = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedCanTransitionDisplay;
}

function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

export async function closeDialogSmoothly(dialog: HTMLDialogElement): Promise<void> {
  if (!dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 420)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

export function wireDialogFallbacks(dialog: HTMLDialogElement, onClosed?: () => void): void {
  dialog.addEventListener('cancel', (event) => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      void closeDialogSmoothly(dialog);
    }
  });

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
    onClosed?.();
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e)) {
        void closeDialogSmoothly(dialog);
      }
      pressedOutside = false;
    });
  }
}
