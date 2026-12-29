/**
 * Cursor-Reactive Editorial Typography (Zero-Reflow Spacer-Overlay Architecture)
 * ------------------------------------------------------------------------------
 * Each character cell renders:
 *  - `.rt-spacer`: invisible glyph kept permanently in original Instrument Serif,
 *    locking exact advance width, baseline, and line-height across all zooms/resizes.
 *  - `.rt-glyph`: absolutely positioned overlay that morphs smoothly among 5
 *    contrasting editorial cuts when the cursor approaches and settles back smoothly
 *    when the cursor leaves — mathematically impossible to shift or wrap lines.
 *
 * Accessibility:
 *  - Heading retains clean `aria-label` with the full sentence.
 *  - Decorative glyph tree is marked `aria-hidden="true"`.
 */

interface CharNode {
  cell: HTMLSpanElement;
  glyph: HTMLSpanElement;
  cx: number;
  cy: number;
  activeStyle: number;
  lastSwapTs: number;
  resetTimer: number;
}

const STYLE_COUNT = 5;

function splitTextNodeIntoChars(
  text: string,
  baseItalic: boolean,
  outChars: CharNode[],
): DocumentFragment {
  const frag = document.createDocumentFragment();
  const tokens = text.split(/(\s+)/);

  for (const token of tokens) {
    if (!token) continue;
    if (/^\s+$/.test(token)) {
      frag.appendChild(document.createTextNode(token));
      continue;
    }

    const wordSpan = document.createElement('span');
    wordSpan.className = 'rt-word';

    for (const ch of Array.from(token)) {
      const cell = document.createElement('span');
      cell.className = 'rt-char';

      const spacer = document.createElement('span');
      spacer.className = 'rt-spacer';
      spacer.textContent = ch;

      const glyph = document.createElement('span');
      glyph.className = 'rt-glyph';
      glyph.textContent = ch;
      if (baseItalic) {
        glyph.dataset.baseItalic = 'true';
      }

      cell.append(spacer, glyph);
      wordSpan.appendChild(cell);

      outChars.push({
        cell,
        glyph,
        cx: 0,
        cy: 0,
        activeStyle: 0,
        lastSwapTs: 0,
        resetTimer: 0,
      });
    }

    frag.appendChild(wordSpan);
  }
  return frag;
}

function transformElementTree(
  el: HTMLElement,
  inheritedItalic: boolean,
  outChars: CharNode[],
): void {
  const children = Array.from(el.childNodes);
  for (const node of children) {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = node.textContent ?? '';
      if (txt.length > 0) {
        const frag = splitTextNodeIntoChars(txt, inheritedItalic, outChars);
        el.replaceChild(frag, node);
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const childEl = node as HTMLElement;
      const isEm = childEl.tagName === 'EM' || childEl.tagName === 'I';
      transformElementTree(childEl, inheritedItalic || isEm, outChars);
    }
  }
}

export function attachReactiveTypography(headingEl: HTMLElement): () => void {
  const plainText = (headingEl.textContent ?? '').replace(/\s+/g, ' ').trim();
  headingEl.setAttribute('aria-label', plainText);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduced || !finePointer) {
    return () => {};
  }

  const chars: CharNode[] = [];

  const visualWrap = document.createElement('span');
  visualWrap.className = 'rt-visual';
  visualWrap.setAttribute('aria-hidden', 'true');
  while (headingEl.firstChild) {
    visualWrap.appendChild(headingEl.firstChild);
  }
  headingEl.appendChild(visualWrap);
  transformElementTree(visualWrap, false, chars);

  if (chars.length === 0) return () => {};

  const resetChar = (c: CharNode) => {
    window.clearTimeout(c.resetTimer);
    c.resetTimer = 0;
    if (c.activeStyle !== 0) {
      c.activeStyle = 0;
      delete c.glyph.dataset.rtStyle;
    }
  };

  const refreshCenters = () => {
    for (const c of chars) {
      const r = c.cell.getBoundingClientRect();
      c.cx = r.left + r.width * 0.5;
      c.cy = r.top + r.height * 0.5;
    }
  };

  const pickStyle = (prev: number): number => {
    let next = 1 + Math.floor(Math.random() * STYLE_COUNT);
    if (next === prev) {
      next = (next % STYLE_COUNT) + 1;
    }
    return next;
  };

  let lastCentersTs = 0;
  const RADIUS = 94;

  const onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - lastCentersTs > 130) {
      refreshCenters();
      lastCentersTs = now;
    }

    const px = e.clientX;
    const py = e.clientY;

    for (const c of chars) {
      const dist = Math.hypot(px - c.cx, py - c.cy);
      if (dist <= RADIUS) {
        window.clearTimeout(c.resetTimer);
        c.resetTimer = 0;
        const cooldown = dist < 38 ? 145 : 265;
        if (c.activeStyle === 0 || now - c.lastSwapTs > cooldown) {
          c.activeStyle = pickStyle(c.activeStyle);
          c.glyph.dataset.rtStyle = String(c.activeStyle);
          c.lastSwapTs = now;
        }
      } else if (c.activeStyle !== 0 && !c.resetTimer) {
        const delay = 150 + Math.round(Math.random() * 190);
        c.resetTimer = window.setTimeout(() => resetChar(c), delay);
      }
    }
  };

  const onPointerLeave = () => {
    for (const c of chars) {
      if (c.activeStyle !== 0) {
        window.clearTimeout(c.resetTimer);
        const delay = 110 + Math.round(Math.random() * 230);
        c.resetTimer = window.setTimeout(() => resetChar(c), delay);
      }
    }
  };

  const onScrollOrResize = () => {
    lastCentersTs = 0;
  };

  const hitZone = headingEl.parentElement ?? headingEl;
  hitZone.addEventListener('pointermove', onPointerMove, { passive: true });
  hitZone.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });

  return () => {
    hitZone.removeEventListener('pointermove', onPointerMove);
    hitZone.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('scroll', onScrollOrResize);
    window.removeEventListener('resize', onScrollOrResize);
    for (const c of chars) window.clearTimeout(c.resetTimer);
  };
}
