/* Letter Bug stroke font.

   Each letter is stored as the strokes a child makes to write it, in the
   order she makes them. The same data draws every letter on screen and
   checks her tracing, so the letters she reads are the letters she writes.

   Units: top line y=10, middle line y=40, base line y=70, tails reach y=100.
   Angles are degrees: 0 = right, 90 = down, so clockwise is positive. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const rad = d => d * Math.PI / 180;
  const r1 = n => Math.round(n * 10) / 10;

  // A point on an ellipse.
  const P = (cx, cy, rx, ry, a) =>
    r1(cx + rx * Math.cos(rad(a))) + ' ' + r1(cy + ry * Math.sin(rad(a)));

  // An arc from angle a0 to a1 that carries on from the current point.
  function arc(cx, cy, rx, ry, a0, a1) {
    const sweep = a1 > a0 ? 1 : 0;
    const n = Math.ceil(Math.abs(a1 - a0) / 120);
    let out = '';
    for (let k = 1; k <= n; k++) {
      out += `A${rx} ${ry} 0 0 ${sweep} ${P(cx, cy, rx, ry, a0 + (a1 - a0) * k / n)} `;
    }
    return out.trim();
  }

  // The same arc as a stroke of its own.
  const Arc = (cx, cy, rx, ry, a0, a1) =>
    'M' + P(cx, cy, rx, ry, a0) + ' ' + arc(cx, cy, rx, ry, a0, a1);

  const ball = Arc(15, 55, 15, 15, -30, -390);   // round part of a d g q
  const bowl = Arc(15, 55, 15, 15, 180, 540);    // round part of b p
  const hump = (x, r) => `M${x} ${40 + r} ` + arc(x + r, 40 + r, r, r, 180, 360) + ` L${x + 2 * r} 70`;

  const G = {
    // ---------- capitals ----------
    A: { w: 44, s: ['M22 10 L0 70', 'M22 10 L44 70', 'M7.3 50 L36.7 50'] },
    B: { w: 28, s: ['M0 10 L0 70', 'M0 10 C32 10 32 40 0 40 C37 40 37 70 0 70'] },
    C: { w: 47, s: [Arc(27, 40, 27, 30, -45, -315)] },
    D: { w: 40, s: ['M0 10 L0 70', 'M0 10 L12 10 ' + arc(12, 40, 28, 30, -90, 90) + ' L0 70'] },
    E: { w: 30, s: ['M0 10 L0 70', 'M0 10 L30 10', 'M0 40 L24 40', 'M0 70 L30 70'] },
    F: { w: 30, s: ['M0 10 L0 70', 'M0 10 L30 10', 'M0 40 L22 40'] },
    G: { w: 54, s: [Arc(27, 40, 27, 30, -45, -360) + ' L30 40'] },
    H: { w: 36, s: ['M0 10 L0 70', 'M36 10 L36 70', 'M0 40 L36 40'] },
    I: { w: 24, s: ['M12 10 L12 70', 'M0 10 L24 10', 'M0 70 L24 70'] },
    J: { w: 26, s: ['M26 10 L26 52 ' + arc(13, 52, 13, 18, 0, 160)] },
    K: { w: 32, s: ['M0 10 L0 70', 'M30 10 L0 42 L32 70'] },
    L: { w: 28, s: ['M0 10 L0 70 L28 70'] },
    M: { w: 46, s: ['M0 10 L0 70', 'M0 10 L23 70 L46 10 L46 70'] },
    N: { w: 36, s: ['M0 10 L0 70', 'M0 10 L36 70 L36 10'] },
    O: { w: 54, s: [Arc(27, 40, 27, 30, -90, -450)] },
    P: { w: 29, s: ['M0 10 L0 70', 'M0 10 L14 10 ' + arc(14, 25, 15, 15, -90, 90) + ' L0 40'] },
    Q: { w: 54, s: [Arc(27, 40, 27, 30, -90, -450), 'M34 52 L54 74'] },
    R: { w: 30, s: ['M0 10 L0 70', 'M0 10 L14 10 ' + arc(14, 25, 15, 15, -90, 90) + ' L5 40 L30 70'] },
    S: { w: 30, s: [Arc(15, 25, 14, 15, -30, -270) + ' ' + arc(15, 55, 15, 15, -90, 150)] },
    T: { w: 32, s: ['M16 10 L16 70', 'M0 10 L32 10'] },
    U: { w: 36, s: ['M0 10 L0 52 ' + arc(18, 52, 18, 18, 180, 0) + ' L36 10'] },
    V: { w: 40, s: ['M0 10 L20 70 L40 10'] },
    W: { w: 56, s: ['M0 10 L14 70 L28 10 L42 70 L56 10'] },
    X: { w: 36, s: ['M0 10 L36 70', 'M36 10 L0 70'] },
    Y: { w: 36, s: ['M0 10 L18 40', 'M36 10 L18 40 L18 70'] },
    Z: { w: 34, s: ['M0 10 L34 10 L0 70 L34 70'] },

    // ---------- small letters ----------
    a: { w: 30, s: [ball, 'M30 40 L30 70'] },
    b: { w: 30, s: ['M0 10 L0 70', bowl] },
    c: { w: 27, s: [Arc(15, 55, 15, 15, -40, -320)] },
    d: { w: 30, s: [ball, 'M30 10 L30 70'] },
    e: { w: 30, s: ['M0 55 L30 55 ' + arc(15, 55, 15, 15, 0, -320)] },
    f: { w: 26, s: [Arc(19, 21, 10, 11, -40, -180) + ' L9 70', 'M0 40 L22 40'] },
    g: { w: 30, s: [ball, 'M30 40 L30 86 ' + arc(16, 86, 14, 14, 0, 150)] },
    h: { w: 26, s: ['M0 10 L0 70', hump(0, 13)] },
    i: { w: 8, s: ['M4 40 L4 70', 'M4 25 L4 25.1'] },
    j: { w: 22, s: ['M20 40 L20 87 ' + arc(8, 87, 12, 13, 0, 140), 'M20 25 L20 25.1'] },
    k: { w: 24, s: ['M0 10 L0 70', 'M22 40 L1 56 L24 70'] },
    l: { w: 8, s: ['M4 10 L4 70'] },
    m: { w: 44, s: ['M0 40 L0 70', hump(0, 11), hump(22, 11)] },
    n: { w: 26, s: ['M0 40 L0 70', hump(0, 13)] },
    o: { w: 30, s: [Arc(15, 55, 15, 15, -90, -450)] },
    p: { w: 30, s: ['M0 40 L0 100', bowl] },
    q: { w: 37, s: [ball, 'M30 40 L30 100 L37 92'] },
    r: { w: 22, s: ['M0 40 L0 70', 'M0 53 ' + arc(13, 53, 13, 13, 180, 315)] },
    s: { w: 20, s: [Arc(10, 47.5, 9, 7.5, -30, -270) + ' ' + arc(10, 62.5, 9.5, 7.5, -90, 150)] },
    t: { w: 22, s: ['M10 16 L10 70', 'M0 40 L22 40'] },
    u: { w: 26, s: ['M0 40 L0 57 ' + arc(13, 57, 13, 13, 180, 0) + ' L26 40', 'M26 40 L26 70'] },
    v: { w: 24, s: ['M0 40 L12 70 L24 40'] },
    w: { w: 36, s: ['M0 40 L9 70 L18 40 L27 70 L36 40'] },
    x: { w: 22, s: ['M0 40 L22 70', 'M22 40 L0 70'] },
    y: { w: 24, s: ['M0 40 L12 70', 'M24 40 L0 100'] },
    z: { w: 22, s: ['M0 40 L22 40 L0 70 L22 70'] },

    // ---------- numbers ----------
    0: { w: 36, s: [Arc(18, 40, 18, 30, -90, -450)] },
    1: { w: 14, s: ['M0 22 L14 10 L14 70'] },
    2: { w: 36, s: [Arc(17, 27, 17, 17, -160, 45) + ' L0 70 L36 70'] },
    3: { w: 31, s: [Arc(15, 25, 14, 15, -150, 90) + ' ' + arc(15, 55, 16, 15, -90, 150)] },
    4: { w: 34, s: ['M0 10 L0 46 L34 46', 'M26 10 L26 70'] },
    5: { w: 36, s: ['M6 10 L6 35.5 ' + arc(17, 51, 19, 19, -125.4, 150), 'M6 10 L32 10'] },
    6: { w: 34, s: ['M26 10 C10 16 0 34 0 53 ' + arc(17, 53, 17, 17, 180, -180)] },
    7: { w: 34, s: ['M0 10 L34 10 L12 70'] },
    8: { w: 32, s: ['M16 10 ' + arc(16, 25, 13, 15, -90, -270) + ' ' + arc(16, 55, 16, 15, -90, 270) + ' ' + arc(16, 25, 13, 15, 90, -90)] },
    9: { w: 30, s: ['M30 27 ' + arc(15, 27, 15, 17, 0, -360) + ' L30 70'] },

    // ---------- marks (shown in sentences, never traced) ----------
    '.': { w: 2, s: ['M1 69 L1 69.1'] },
    ',': { w: 4, s: ['M4 68 L0 79'] },
    '!': { w: 2, s: ['M1 10 L1 52', 'M1 69 L1 69.1'] },
    '?': { w: 22, s: [Arc(11, 22, 11, 12, -170, 70) + ' Q11 40 11 52', 'M11 69 L11 69.1'] },
    '-': { w: 14, s: ['M0 48 L14 48'] }
  };

  const svgEl = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  // Where each letter of a word sits along the line.
  function layout(text, gap) {
    if (gap == null) gap = 16;
    const items = [];
    let x = 0;
    for (const ch of String(text)) {
      if (ch === ' ') { x += 24; continue; }
      const g = G[ch];
      if (!g) continue;
      items.push({ ch, g, x });
      x += g.w + gap;
    }
    return { items, width: Math.max(0, x - gap) };
  }

  /* Draw text as an inline SVG.
     o.w    fixed box width, letter centred (tiles that must all match)
     o.box  [top, height] of the box; default shows tails
     o.pad  side padding; o.gap letter spacing; o.cls extra class */
  function ink(text, o) {
    o = o || {};
    const pad = o.pad == null ? 8 : o.pad;
    const box = o.box || [0, 110];
    const L = layout(text, o.gap);
    const w = o.w || L.width + pad * 2;
    const x0 = o.w ? (L.width - o.w) / 2 : -pad;
    const svg = svgEl('svg', {
      viewBox: `${r1(x0)} ${box[0]} ${r1(w)} ${box[1]}`,
      width: r1(w), height: box[1],
      class: 'ink' + (o.cls ? ' ' + o.cls : ''),
      role: 'img', 'aria-label': String(text)
    });
    for (const it of L.items) {
      const g = svgEl('g', { transform: `translate(${it.x} 0)` }, svg);
      for (const d of it.g.s) svgEl('path', { d }, g);
    }
    return svg;
  }

  window.Glyphs = { G, layout, ink, svgEl };
})();
