/*
 * In-page layout audit (paste into DevTools or run via automation).
 * Reports: horizontal page overflow, elements extending past the viewport,
 * overlapping text blocks, and clipped (cut-off) text.
 * Returns a JSON-serialisable summary.
 */
(() => {
  const vw = document.documentElement.clientWidth;
  const visible = (el) => {
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const insideFixedOrScroller = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (/(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth) return true; // intentional horizontal scroller
      if (s.position === 'fixed' && s.transform !== 'none') return true;
    }
    return false;
  };
  const label = (el) =>
    `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}"${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;

  const pageOverflow = document.documentElement.scrollWidth - vw;

  const offscreen = [];
  for (const el of document.querySelectorAll('main *, nav *')) {
    if (!visible(el) || insideFixedOrScroller(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 || r.left < -1) offscreen.push(`${label(el)} [${Math.round(r.left)}→${Math.round(r.right)}]`);
    if (offscreen.length > 8) break;
  }

  // Leaf-ish text elements
  const texts = [...document.querySelectorAll('main h1, main h2, main h3, main h4, main p, main span, main label, main button, main a, main td, main th, main li')]
    .filter((el) => visible(el) && el.children.length === 0 && (el.textContent || '').trim().length > 1)
    .slice(0, 600);

  const clipped = [];
  for (const el of texts) {
    const s = getComputedStyle(el);
    const hidesX = s.overflow === 'hidden' || s.overflowX === 'hidden' || s.textOverflow === 'ellipsis';
    if (el.scrollWidth > el.clientWidth + 2 && hidesX && s.textOverflow !== 'ellipsis') clipped.push(label(el));
    if (el.scrollHeight > el.clientHeight + 4 && (s.overflow === 'hidden' || s.overflowY === 'hidden') && !/line-clamp/.test(el.className)) clipped.push(label(el) + ' (vertical)');
  }

  const overlaps = [];
  const rects = texts.map((el) => [el, el.getBoundingClientRect()]);
  for (let i = 0; i < rects.length && overlaps.length < 8; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const [a, ra] = rects[i];
      const [b, rb] = rects[j];
      if (a.contains(b) || b.contains(a)) continue;
      const ix = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const iy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ix > 4 && iy > 4) {
        const pa = getComputedStyle(a).position, pb = getComputedStyle(b).position;
        if (pa === 'absolute' || pb === 'absolute') continue; // deliberate overlays (badges, icons)
        overlaps.push(`${label(a)} × ${label(b)}`);
        if (overlaps.length >= 8) break;
      }
    }
  }

  return { path: location.pathname, vw, pageOverflow, offscreen, clipped: clipped.slice(0, 8), overlaps };
})();
