/* Letter Bug tracing sheet. Draws a letter or word on ruled paper and
   follows an Apple Pencil (or a finger) along each stroke, in order.

   Her own line is drawn wherever she puts it, like pencil on paper, and the
   letter fills with color underneath as she stays on course.

   Help fades over three levels:
     1  the whole letter shows and a ladybug walks each stroke first
     2  the letter shows as dots
     3  the letter flashes once, then she writes it from memory          */
(function () {
  'use strict';

  const { layout, svgEl: el } = Glyphs;
  const CRAYONS = ['#E5483A', '#4C9FE0', '#2FA36B', '#8C63D9', '#F58A32', '#E85D9E'];
  const STEP = 2;        // gap between checkpoints along a stroke
  const WINDOW = 14;     // how many checkpoints ahead the pencil may reach
  const SPEED = 0.055;   // walking ladybug, units per millisecond
  const PALM_MS = 8000;  // after the Pencil is used, ignore touches this long
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const r1 = n => Math.round(n * 10) / 10;

  let penAt = -1e9;      // when an Apple Pencil last touched a sheet

  function makeBug(parent, cls) {
    const g = el('g', { class: 'bug ' + cls }, parent);
    el('circle', { cx: 6.2, cy: 0, r: 3.1, class: 'bug-head' }, g);
    el('ellipse', { cx: -0.6, cy: 0, rx: 6.6, ry: 5.8, class: 'bug-shell' }, g);
    el('line', { x1: -7, y1: 0, x2: 5.6, y2: 0, class: 'bug-seam' }, g);
    for (const [x, y, r] of [[-3.6, -2.7, 1.2], [-3.6, 2.7, 1.2], [1.2, -3, 1], [1.2, 3, 1]]) {
      el('circle', { cx: x, cy: y, r, class: 'bug-spot' }, g);
    }
    g.style.display = 'none';
    return g;
  }

  class Tracer {
    /* o.level 1-3, o.tint crayon number for a single letter,
       o.onStroke(stroke), o.onGlyph(ch, index), o.onDone() */
    constructor(host, text, o) {
      this.o = o || {};
      this.level = this.o.level || 1;
      this.tol = this.level === 3 ? 17 : 14;
      this.cur = 0;
      this.pointer = null;   // id of the pencil or finger now writing
      this.kind = '';        // 'pen', 'touch' or 'mouse'
      this.line = null;      // the pencil line being drawn
      this.lines = [];       // every piece of line since the pencil last came down
      this.finished = false;
      this.dead = false;
      this.walked = 0;
      this.idleAt = performance.now();

      const L = layout(text, 18);
      const padX = Math.max(24, (150 - L.width) / 2);
      const vx = -padX, vw = L.width + padX * 2;
      const svg = this.svg = el('svg', {
        viewBox: `${vx} -6 ${vw} 118`, class: 'tracer lvl' + this.level,
        preserveAspectRatio: 'xMidYMid meet'
      });
      host.appendChild(svg);

      // Ruled lines run past the edges so they fill the sheet at any size.
      for (const [y, name] of [[10, 'sky'], [40, 'mid'], [70, 'grass']]) {
        el('line', { x1: vx - 600, x2: vx + vw + 600, y1: y, y2: y, class: 'rule ' + name }, svg);
      }

      const gGuide = el('g', { class: 'guide' }, svg);
      const gDone = el('g', { class: 'done' }, svg);
      this.gRaw = el('g', { class: 'raw' }, svg);
      const gMarks = el('g', { class: 'marks' }, svg);
      this.strokes = [];
      this.glyphs = [];

      L.items.forEach((it, gi) => {
        const at = { transform: `translate(${it.x} 0)` };
        const guides = el('g', at, gGuide);
        const glyph = el('g', { class: 'glyph' }, el('g', at, gDone));
        const tint = this.o.tint == null ? gi : this.o.tint;
        glyph.setAttribute('stroke', CRAYONS[tint % CRAYONS.length]);
        this.glyphs.push(glyph);

        it.g.s.forEach((d, si) => {
          const guide = el('path', { d }, guides);
          const done = el('path', { d }, glyph);
          const len = guide.getTotalLength();
          const n = Math.max(1, Math.ceil(len / STEP));
          const pts = [];
          for (let k = 0; k <= n; k++) {
            const p = guide.getPointAtLength(len * k / n);
            pts.push({ x: p.x + it.x, y: p.y });
          }
          done.style.strokeDasharray = `0 ${len + 30}`;
          done.style.visibility = 'hidden';
          const mark = el('g', { class: 'mark', transform: `translate(${pts[0].x} ${pts[0].y})` }, gMarks);
          el('circle', { r: 6.2 }, mark);
          el('text', { y: 0.5 }, mark).textContent = si + 1;
          this.strokes.push({
            gi, ch: it.ch, last: si === it.g.s.length - 1,
            guide, done, mark, len, pts, isDot: len < 2, i: 0
          });
        });
      });

      this.ghost = makeBug(svg, 'ghost');
      this.bug = makeBug(svg, 'lead');

      this.setCurrent(0);
      this.bind();
      if (this.level === 3) this.peek(1800);
      this.tick = this.tick.bind(this);
      this.raf = requestAnimationFrame(this.tick);
    }

    bind() {
      const svg = this.svg;
      const at = e => {
        const p = svg.createSVGPoint();
        p.x = e.clientX; p.y = e.clientY;
        return p.matrixTransform(svg.getScreenCTM().inverse());
      };

      svg.addEventListener('pointerdown', e => {
        const pen = e.pointerType === 'pen';
        if (pen) penAt = performance.now();
        // A hand resting on the glass while she writes is not writing.
        else if (e.pointerType === 'touch' && (Tracer.pencilOnly || performance.now() - penAt < PALM_MS)) return;
        // One writer at a time, but the Pencil always takes over from a touch.
        if (this.pointer !== null && !(pen && this.kind !== 'pen')) return;
        if (this.pointer !== null) this.lines.forEach(l => l.remove());   // rub out the mark her hand made
        e.preventDefault();
        this.pointer = e.pointerId;
        this.kind = e.pointerType;
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* older Safari */ }
        const p = at(e);
        this.line = null;
        this.lines = [];
        this.inkTo(p, e);
        this.handle(p);
      });

      svg.addEventListener('pointermove', e => {
        if (e.pointerId !== this.pointer) return;
        if (this.kind === 'pen') penAt = performance.now();
        const many = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
        for (const ev of (many.length ? many : [e])) {
          const p = at(ev);
          this.inkTo(p, ev);
          this.handle(p);
        }
      });

      const up = e => {
        if (e.pointerId !== this.pointer) return;
        if (this.kind === 'pen') penAt = performance.now();
        this.pointer = null;
        this.bug.style.display = 'none';
      };
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);
    }

    // Her own line, wherever she draws it. A Pencil pressed harder draws thicker.
    inkTo(p, e) {
      if (this.finished) return;
      const w = e.pointerType === 'pen' ? Math.round((1 + 2.4 * (e.pressure || 0.35)) * 4) / 4 : 2.4;
      if (!this.line || this.lineW !== w) {
        const from = this.line ? this.lastPt : p;
        this.line = el('polyline', { 'stroke-width': w, points: `${r1(from.x)},${r1(from.y)}` }, this.gRaw);
        this.lines.push(this.line);
        this.lineW = w;
      }
      const pt = this.svg.createSVGPoint();
      pt.x = p.x; pt.y = p.y;
      this.line.points.appendItem(pt);
      this.lastPt = p;
    }

    setCurrent(k) {
      this.cur = k;
      this.walked = 0;
      this.idleAt = performance.now();
      this.strokes.forEach((s, j) => {
        s.mark.classList.toggle('on', j === k);
        s.guide.classList.toggle('now', j === k);
      });
      this.bug.style.display = 'none';
    }

    // Put a ladybug on a stroke, facing the way the stroke goes.
    place(sprite, s, i) {
      const n = s.pts.length - 1;
      i = Math.max(0, Math.min(n, Math.round(i)));
      const a = s.pts[Math.max(0, i - 1)], b = s.pts[Math.min(n, i + 1)], p = s.pts[i];
      const deg = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      sprite.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${deg})`);
      sprite.style.display = '';
    }

    handle(p) {
      if (this.finished) return;
      const s = this.strokes[this.cur];
      // A pencil tip can stay closer to the line than a fingertip can.
      const tol = this.tol * (this.kind === 'pen' ? 0.75 : 1);

      if (s.isDot) {                                   // the dot on i and j is a tap
        if (dist(p, s.pts[0]) < tol * 1.4) this.completeStroke();
        return;
      }
      if (s.i === 0 && dist(p, s.pts[0]) > tol * 1.3) return;   // begin at the green dot

      // Move the color to the checkpoint nearest the pencil, forwards only.
      const to = Math.min(s.pts.length - 1, s.i + WINDOW);
      let best = -1, bd = Math.min(tol, dist(p, s.pts[s.i]));
      for (let k = s.i + 1; k <= to; k++) {
        const d = dist(p, s.pts[k]);
        if (d < bd) { bd = d; best = k; }
      }
      if (best < 0) return;

      s.i = best;
      this.idleAt = performance.now();
      s.mark.classList.remove('on');                   // the start dot has done its job
      s.done.style.visibility = 'visible';
      s.done.style.strokeDasharray = `${s.len * s.i / (s.pts.length - 1)} ${s.len + 30}`;
      if (this.kind !== 'pen') this.place(this.bug, s, s.i);   // a pencil tip needs no pointer
      if (s.i >= s.pts.length - 2) this.completeStroke();
    }

    completeStroke() {
      const s = this.strokes[this.cur];
      s.i = s.pts.length - 1;
      s.done.style.visibility = 'visible';
      s.done.style.strokeDasharray = 'none';
      if (this.o.onStroke) this.o.onStroke(s);
      if (s.last) {
        this.glyphs[s.gi].classList.add('pop');
        if (this.o.onGlyph) this.o.onGlyph(s.ch, s.gi);
      }
      if (this.cur + 1 < this.strokes.length) this.setCurrent(this.cur + 1);
      else this.finish();
    }

    finish() {
      this.finished = true;
      this.bug.style.display = this.ghost.style.display = 'none';
      this.strokes.forEach(s => s.mark.classList.remove('on'));
      this.svg.classList.add('finished');
      setTimeout(() => { if (!this.dead && this.o.onDone) this.o.onDone(); }, 500);
    }

    // Show the whole letter for a moment (level 3).
    peek(ms) {
      this.svg.classList.add('peek');
      setTimeout(() => this.svg.classList.remove('peek'), ms);
    }

    tick(ts) {
      if (this.dead) return;
      const dt = Math.min(50, ts - (this.lastTs || ts));
      this.lastTs = ts;
      const s = this.strokes[this.cur];
      const idle = ts - this.idleAt;
      const wait = this.level === 1 ? 500 : 4000;
      const show = !this.finished && s && !s.isDot && s.i === 0 && this.pointer === null && idle > wait;
      if (show) {
        this.walked += dt * SPEED;
        const along = this.walked % (s.len + 28);        // short rest at the end
        if (along <= s.len) this.place(this.ghost, s, along / s.len * (s.pts.length - 1));
        else this.ghost.style.display = 'none';
      } else {
        this.ghost.style.display = 'none';
      }
      if (this.level === 3 && !this.finished && idle > 6000) {
        this.peek(1500);
        this.idleAt = ts;
      }
      this.raf = requestAnimationFrame(this.tick);
    }

    destroy() {
      this.dead = true;
      cancelAnimationFrame(this.raf);
      this.svg.remove();
    }
  }

  Tracer.pencilOnly = false;   // set from the grown-ups page
  window.Tracer = Tracer;
})();
