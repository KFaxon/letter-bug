/* Letter Bug screens and games. */
(function () {
  'use strict';

  const { G, ink, svgEl } = Glyphs;
  const D = Data;
  const L = Lines;

  /* ---------- small helpers ---------- */
  const $ = (s, root) => (root || document).querySelector(s);
  const rand = n => Math.floor(Math.random() * n);
  const pick = a => a[rand(a.length)];
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // h('button.btn.round', {onclick}, child, ...) builds an element.
  function h(spec, props, ...kids) {
    const parts = spec.split('.');
    const node = document.createElement(parts[0] || 'div');
    if (parts.length > 1) node.className = parts.slice(1).join(' ');
    if (props != null && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) {
      kids.unshift(props);
      props = null;
    }
    for (const k in props || {}) {
      const v = props[k];
      if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), v);
      else if (k === 'style') {
        for (const p in v) {
          if (p.slice(0, 2) === '--') node.style.setProperty(p, v[p]); else node.style[p] = v[p];
        }
      }
      else if (v === true) node.setAttribute(k, '');
      else if (v !== false && v != null) node.setAttribute(k, v);
    }
    const add = c => {
      if (c == null || c === false || c === '') return;
      if (Array.isArray(c)) c.forEach(add);
      else node.append(c.nodeType ? c : document.createTextNode(String(c)));
    };
    kids.forEach(add);
    return node;
  }

  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    again: '<path d="M19.5 12a7.5 7.5 0 1 1-2.8-5.8"/><path d="M17.6 2.4v4.6H13"/>',
    say: '<path class="fill" d="M4 9.5v5h3.2l4.8 4V5.5l-4.8 4z"/><path d="M15.5 9.2q1.8 2.8 0 5.6"/><path d="M18.3 6.6q3.8 5.4 0 10.8"/>',
    home: '<path d="M4 11.5l8-7 8 7"/><path d="M6.5 10.5v9h11v-9"/>',
    star: '<path class="fill" d="M12 2.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4-4.7-4.5 6.4-.8z"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    grown: '<path d="M4 7h8M19 7h1M4 12h2M13 12h7M4 17h7M18 17h2"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="9.5" cy="12" r="2.3"/><circle cx="14.5" cy="17" r="2.3"/>'
  };

  function icon(name, cls) {
    const s = svgEl('svg', { viewBox: '0 0 24 24', class: 'ic' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' });
    s.innerHTML = ICONS[name];
    return s;
  }

  function bugArt() {
    const s = svgEl('svg', { viewBox: '-9 -8 20 16', class: 'bugart', 'aria-hidden': 'true' });
    s.innerHTML = '<circle cx="6.2" r="3.1" class="bug-head"/><ellipse cx="-0.6" rx="6.6" ry="5.8" class="bug-shell"/>' +
      '<line x1="-7" x2="5.6" class="bug-seam"/><circle cx="-3.6" cy="-2.7" r="1.2" class="bug-spot"/>' +
      '<circle cx="-3.6" cy="2.7" r="1.2" class="bug-spot"/><circle cx="1.2" cy="-3" r="1" class="bug-spot"/>' +
      '<circle cx="1.2" cy="3" r="1" class="bug-spot"/>';
    return s;
  }

  /* ---------- saved progress (stays on this device) ---------- */
  const KEY = 'letterbug.v1';
  const fresh = () => ({ name: '', voice: '', slow: false, sfx: true, pencil: false, stars: 0, trace: {}, wrote: {}, streak: {}, lvl: {},
    seen: {}, miss: {}, hard: {}, books: {} });
  let st = fresh();
  try { st = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* private mode */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage blocked */ } };
  const applySettings = () => { Voice.use(st.voice); Voice.setSlow(st.slow); Sfx.set(st.sfx); Tracer.pencilOnly = !!st.pencil; };
  applySettings();

  // Pick the item she knows least, skipping ones she just had. One she got
  // wrong today comes back soon, and more often until she gets it right.
  const again = {};
  function pickWeak(items, keyOf, recent) {
    const pool = items.filter(x => !recent.includes(keyOf(x)));
    const list = pool.length ? pool : items;
    const weights = list.map(x => {
      const k = keyOf(x);
      return (again[k] ? 5 : st.miss[k] && !st.streak[k] ? 2 : 1) / Math.pow(1 + (st.streak[k] || 0), 1.3);
    });
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) {
      r -= weights[i];
      if (r <= 0) return list[i];
    }
    return list[list.length - 1];
  }
  const mark = (key, firstTry) => {
    st.streak[key] = firstTry ? Math.min(6, (st.streak[key] || 0) + 1) : 0;
    st.seen[key] = (st.seen[key] || 0) + 1;
    if (firstTry) delete again[key];
    else { st.miss[key] = (st.miss[key] || 0) + 1; again[key] = true; }
  };
  const knows = key => (st.streak[key] || 0) >= 3;

  /* ---------- screens: shared pieces ---------- */
  let cleanup = null;

  function go(path) {
    if (location.hash === '#' + path) render(); else location.hash = path;
  }

  function render() {
    if (cleanup) { try { cleanup(); } catch (e) { /* screen already gone */ } cleanup = null; }
    Voice.stop();
    const parts = location.hash.slice(1).split('/');
    const screen = routes[parts[0]] || home;
    const root = $('#app');
    root.replaceChildren();
    root.className = 's-' + (routes[parts[0]] ? parts[0] : 'home');
    cleanup = screen(root, parts.length > 1 ? decodeURIComponent(parts.slice(1).join('/')) : undefined) || null;
  }

  function bar(o) {
    return h('header.bar',
      h('button.btn.round', { onclick: () => go(o.back || 'home'), 'aria-label': o.back ? 'Back' : 'Home' }, icon(o.back ? 'back' : 'home')),
      h('div.bar-title', o.title || ''),
      h('div.bar-right', o.right || ''));
  }

  const pips = (n, cls) => h('div.pips' + (cls ? '.' + cls : ''), [1, 2, 3].map(i => icon('star', i <= n ? 'on' : '')));

  // One button that shows the level as stars and steps to the next level.
  function levelButton(id, count) {
    const cur = Math.min(count, st.lvl[id] || 1);
    return h('button.levelbtn', {
      'aria-label': `Level ${cur} of ${count}. Tap to change.`,
      onclick: () => { st.lvl[id] = cur % count + 1; save(); render(); }
    }, Array.from({ length: count }, (_, i) => icon('star', i < cur ? 'on' : '')));
  }

  function confetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#E5483A', '#4C9FE0', '#2FA36B', '#8C63D9', '#F58A32', '#F58AA0', '#FFFEF7'];
    const fx = $('#fx');
    for (let i = 0; i < 40; i++) {
      const bit = h('i.conf');
      bit.style.cssText = `left:${rand(100)}%;background:${pick(colors)};width:${8 + rand(8)}px;height:${10 + rand(10)}px;` +
        `border-radius:${rand(2) ? '50%' : '3px'};--dx:${rand(240) - 120}px;--spin:${rand(900) - 450}deg;` +
        `animation-duration:${1.5 + Math.random() * 1.3}s;animation-delay:${Math.random() * 0.35}s`;
      fx.append(bit);
      setTimeout(() => bit.remove(), 3400);
    }
  }

  // The "you did it" card. actions: [{icon, text, go, primary}]
  function party(root, o) {
    Sfx.win();
    confetti();
    const card = h('div.party',
      h('div.party-card',
        h('div.party-stars', [1, 2, 3].map(i =>
          h('span.pstar' + (i <= o.stars ? '.on' : ''), { style: { animationDelay: i * 0.13 + 's' } }, icon('star')))),
        h('div.party-actions', o.actions.map(a =>
          h('button.btn.big' + (a.primary ? '.primary' : ''), { onclick: () => { card.remove(); a.go(); } },
            icon(a.icon), h('span', a.text))))));
    root.append(card);
  }

  function roundEnd(root, score, total) {
    const stars = score >= total - 1 ? 3 : score >= total / 2 ? 2 : 1;
    st.stars += stars;
    save();
    Voice.say(pick(D.cheers));
    party(root, { stars, actions: [
      { icon: 'home', text: 'Home', go: () => go('home') },
      { icon: 'again', text: 'Play again', primary: true, go: render }
    ] });
  }

  const speak = v => typeof v === 'function' ? v() : Voice.say(v);

  /* A round of pick-the-right-one questions.
     cfg.question(level, recent, n) returns:
       key      what is being practised (for remembering what she knows)
       prompt   element shown at the top
       say      what the speaker button says (text, or a function)
       auto     said when the question appears (defaults to say)
       yes      said after the right answer
       choices  [{node, ok, say}]  (say = said after a wrong pick)
       kind     class for the choices row; solo = prompt is its own speaker
       reveal   optional, called with the prompt box after the right answer */
  function quiz(root, cfg) {
    const level = Math.min(cfg.levels, st.lvl[cfg.id] || 1);
    const recent = [];
    let n = 0, score = 0, dead = false, q = null;

    const dots = h('div.dots', Array.from({ length: cfg.total }, () => h('i')));
    const promptBox = h('div.prompt');
    const sayBtn = h('button.btn.round.saybtn', { 'aria-label': 'Hear it', onclick: e => { e.stopPropagation(); if (q) speak(q.say); } }, icon('say'));
    const promptWrap = h('div.prompt-wrap', { onclick: () => { if (q && q.solo) speak(q.say); } }, promptBox, sayBtn);
    const choiceBox = h('div.choices');
    root.append(bar({ title: dots, right: levelButton(cfg.id, cfg.levels) }), h('main.quiz', promptWrap, choiceBox));

    function next() {
      if (dead) return;
      if (n === cfg.total) return roundEnd(root, score, cfg.total);
      q = cfg.question(level, recent, n);
      recent.push(q.key);
      if (recent.length > 4) recent.shift();
      let first = true, locked = false;

      promptBox.replaceChildren(q.prompt);
      promptWrap.classList.toggle('solo', !!q.solo);
      choiceBox.className = 'choices ' + (q.kind || '');
      choiceBox.style.setProperty('--n', q.choices.length);
      choiceBox.dataset.n = q.choices.length;
      choiceBox.replaceChildren(...q.choices.map(c => {
        const b = h('button.choice', c.node);
        b.onclick = async () => {
          if (locked || b.disabled) return;
          if (!c.ok) {
            first = false;
            b.disabled = true;
            b.classList.add('no');
            Sfx.oops();
            Voice.say(c.say);
            return;
          }
          locked = true;
          b.classList.add('yes');
          Sfx.good();
          if (first) score++;
          mark(q.key, first);
          dots.children[n].className = first ? 'good' : 'ok';
          n++;
          save();
          if (q.reveal) q.reveal(promptBox);
          await speak(q.yes);
          await wait(400);
          next();
        };
        return b;
      }));
      speak(q.auto == null ? q.say : q.auto);
    }

    next();
    return () => { dead = true; };
  }

  /* ---------- home ---------- */
  function home(root) {
    const card = (to, tint, label, art) =>
      h('button.card', { style: { '--tint': tint }, onclick: () => go(to) },
        h('span.card-art', art), h('span.card-label', label));

    root.append(
      h('header.home-head',
        h('div.brand', bugArt(), ink('Letter Bug', { cls: 'wordmark', gap: 13 })),
        h('div.home-tools',
          h('div.starcount', { 'aria-label': st.stars + ' stars' }, icon('star', 'on'), h('span', String(st.stars))),
          h('button.btn.round', { onclick: () => go('grownups'), 'aria-label': 'For grown-ups' }, icon('grown')))),
      h('main.cards',
        card('letters', 'var(--pink)', 'Trace letters', ink('Aa')),
        card('phonics', 'var(--teal)', 'Letter sounds', [h('span.sayart', icon('say')), ink('m')]),
        card('sounds', 'var(--green)', 'First sounds', [h('span.emo', '🍎'), ink('a')]),
        card('build', 'var(--blue)', 'Build words', h('span.minitiles', 'cat'.split('').map(c => h('i', ink(c, { w: 46 }))))),
        card('sight', 'var(--grape)', 'Sight words', h('span.flash', ink('the'))),
        card('write', 'var(--tang)', 'Write words', [h('span.emo', '🐶'), ink('dog')]),
        card('read', 'var(--red)', 'Read and match', [h('span.flash', ink('I see', { gap: 13 })), h('span.emo', '🐱')]),
        card('books', 'var(--moss)', 'Stories', h('span.emo', '📖'))));
  }

  /* ---------- trace letters ---------- */
  let tab = 'UP';

  // What to say when a try at tracing goes wrong. The same words twice in a row would nag.
  function coach() {
    let said = null, at = -1e9;
    return help => {
      const line = help.kind === 'dot' ? L.helpDot
        : help.kind === 'resume' ? L.helpResume             // she got part of the way: carry on from there
        : help.kind === 'start' && help.misses < 2 ? L.helpStart
        : L.helpWatch;
      const now = performance.now();
      if (line === said && now - at < 6000) return;
      said = line;
      at = now;
      Voice.say(line);
    };
  }

  function letters(root) {
    const tabs = h('div.tabs', [['UP', 'ABC'], ['LOW', 'abc'], ['NUM', '123']].map(([k, label]) =>
      h('button.tab' + (k === tab ? '.on' : ''), { onclick: () => { tab = k; render(); }, 'aria-label': label }, ink(label, { gap: 12, box: [0, 80] }))));
    const grid = h('div.lettergrid', D[tab].split('').map(ch =>
      h('button.ltile', { onclick: () => go('trace/' + ch), 'aria-label': L.kind(ch) },
        ink(ch, { w: 64 }), pips(st.trace[ch] || 0))));
    // Letters she needed help with last time, hardest first.
    const hard = (D.UP + D.LOW + D.NUM).split('').filter(ch => (st.hard[ch] || 0) >= 1)
      .sort((a, b) => st.hard[b] - st.hard[a]).slice(0, 4);
    const strip = hard.length ? h('div.practice', { 'aria-label': 'Letters to practise' }, bugArt(), hard.map(ch =>
      h('button.ltile', { onclick: () => go('trace/' + ch), 'aria-label': L.kind(ch) }, ink(ch, { w: 64 }), pips(st.trace[ch] || 0)))) : '';
    root.append(bar({ title: tabs }), h('main.scroll', strip, grid));
  }

  function trace(root, ch) {
    if (!ch || !G[ch] || !/[A-Za-z0-9]/.test(ch)) return go('letters');
    tab = D.UP.includes(ch) ? 'UP' : D.LOW.includes(ch) ? 'LOW' : 'NUM';
    const set = D[tab], at = set.indexOf(ch);
    const key = tab === 'NUM' ? null : D.keys[ch.toLowerCase()][0];
    const step = d => go('trace/' + set[(at + d + set.length) % set.length]);
    let rep = 0, tracer = null, dead = false, helps = 0;

    const repPips = h('div.bar-pips');
    const showReps = () => repPips.replaceChildren(pips(rep, 'big'));
    const stage = h('div.stage');
    const hear = () => Voice.say(L.traceHear(ch));

    function start() {
      if (tracer) tracer.destroy();
      const say = coach();
      helps = 0;
      tracer = new Tracer(stage, ch, { level: rep + 1, tint: at, onStroke: () => Sfx.pop(), onHelp: x => { helps++; say(x); }, onDone: done });
    }

    function done() {
      if (dead) return;
      rep++;
      // How much help this letter takes: recent tries count most.
      st.hard[ch] = +((st.hard[ch] || 0) * 0.5 + helps).toFixed(2);
      st.trace[ch] = Math.max(st.trace[ch] || 0, rep);
      st.stars++;
      save();
      showReps();
      if (rep < 3) {
        Sfx.good();
        Voice.say(L.traceNext(rep));
        setTimeout(() => { if (!dead) start(); }, 1500);
        return;
      }
      hear();
      party(root, { stars: 3, actions: [
        { icon: 'grid', text: 'All letters', go: () => go('letters') },
        { icon: 'again', text: 'Again', go: () => { rep = 0; showReps(); start(); } },
        { icon: 'next', text: 'Next', primary: true, go: () => step(1) }
      ] });
    }

    root.append(
      bar({ back: 'letters', title: [ink(ch, { cls: 'bar-ink', w: 60 }), key ? h('span.emo.bar-emo', key[1]) : ''], right: repPips }),
      stage,
      h('footer.foot',
        h('button.btn.round', { onclick: () => step(-1), 'aria-label': 'Letter before' }, icon('back')),
        h('button.btn.round.pinkbtn', { onclick: hear, 'aria-label': 'Hear it' }, icon('say')),
        h('button.btn.round', { onclick: () => { rep = 0; showReps(); start(); }, 'aria-label': 'Start over' }, icon('again')),
        h('button.btn.round', { onclick: () => step(1), 'aria-label': 'Next letter' }, icon('next'))));
    showReps();
    start();
    Voice.say(L.traceStart(ch));
    return () => { dead = true; if (tracer) tracer.destroy(); };
  }

  /* ---------- letter sounds ---------- */
  function phonQ(level, recent) {
    const all = D.LOW.split('');
    const pictures = l => D.keys[l].filter(k => !k[2] && !D.oddStart.includes(k[0]));
    const target = pickWeak(level === 3 ? all.filter(l => pictures(l).length) : all, l => 'ph:' + l, recent);
    const off = target + (D.confuse[target] || '');
    const others = all.filter(l => !off.includes(l) && D.sound[l] !== D.sound[target]);
    const q = { key: 'ph:' + target, solo: true, prompt: h('div.hearme', icon('say')) };

    if (level === 3) {                                     // hear the sound: which picture starts with it?
      const right = pick(pictures(target));
      const wrong = shuffle(others.filter(l => pictures(l).length)).slice(0, 2).map(l => pick(pictures(l)));
      return Object.assign(q, {
        kind: 'pics', say: L.phonPicAsk(target), yes: L.whichYes(right[0]),
        choices: shuffle([right].concat(wrong)).map(k => ({ node: h('span.emo', k[1]), ok: k === right, say: L.whichNo(k[0]) }))
      });
    }

    let wrong = shuffle(others);                           // hear the sound: which letter makes it?
    if (level === 2) {
      const near = shuffle((D.alike[target] || '').split('').filter(l => others.includes(l)));
      wrong = near.concat(wrong.filter(l => !near.includes(l)));
    }
    wrong = wrong.slice(0, level === 1 ? 2 : 3);
    const face = l => level === 1 ? l.toUpperCase() + l : l;
    return Object.assign(q, {
      kind: 'letters', say: L.phonAsk(target), yes: L.phonYes(target),
      choices: shuffle([target].concat(wrong)).map(l => ({ node: ink(face(l), { gap: 12 }), ok: l === target, say: L.phonNo(l) }))
    });
  }
  const phonics = root => quiz(root, { id: 'phonics', levels: 3, total: 6, question: phonQ });

  /* ---------- first sounds ---------- */
  function soundsQ(level, recent) {
    const all = D.LOW.split('');
    const target = pickWeak(all, l => 'snd:' + l, recent);
        const off = target + (D.confuse[target] || '');
    const others = all.filter(l => !off.includes(l));
    const pictures = l => D.keys[l].filter(k => !k[2]);

    if (level === 3 && Math.random() < 0.5) {            // letter first: which picture?
      const right = pick(pictures(target));
      const wrong = shuffle(others).slice(0, 2).map(l => pick(pictures(l)));
      return {
        key: 'snd:' + target, kind: 'pics',
        prompt: ink(target.toUpperCase() + target, { cls: 'big', gap: 12 }),
        say: L.whichAsk(target),
        yes: L.whichYes(right[0]),
        choices: shuffle([right].concat(wrong)).map(k => ({
          node: h('span.emo', k[1]), ok: k === right, say: L.whichNo(k[0])
        }))
      };
    }

    const [word, emo] = pick(D.keys[target]);              // picture first: which letter?
    let wrong = shuffle(others);
    if (level > 1) {
      const near = shuffle((D.alike[target] || '').split('').filter(l => others.includes(l)));
      wrong = near.concat(wrong.filter(l => !near.includes(l)));
    }
    wrong = wrong.slice(0, level === 1 ? 2 : 3);
    const face = l => level === 1 ? l.toUpperCase() + l : l;
    return {
      key: 'snd:' + target, kind: 'letters',
      prompt: h('div.pic.emo', emo),
      say: L.soundAsk(word),
      yes: L.soundYes(target, word),
      reveal: box => box.append(h('div.reveal', ink(word, { gap: 13 }))),
      choices: shuffle([target].concat(wrong)).map(l => ({
        node: ink(face(l), { gap: 12 }), ok: l === target, say: L.soundNo(l)
      }))
    };
  }
  const sounds = root => quiz(root, { id: 'sounds', levels: 3, total: 6, question: soundsQ });

  /* ---------- sight words ---------- */
  function sightQ(level, recent) {
    const pool = level === 1 ? D.sight[1] : level === 2 ? D.sight[1].concat(D.sight[2]) : D.sight[2];
    const target = pickWeak(pool, w => 'sw:' + w, recent);
    const same = D.homophones.find(g => g.includes(target)) || [];
    let wrong = shuffle(pool.filter(w => w !== target && !same.includes(w)));
    if (level === 3) {                                     // look-alikes first
      const near = wrong.filter(w => w[0] === target[0] || w.length === target.length);
      wrong = near.concat(wrong.filter(w => !near.includes(w)));
    }
    wrong = wrong.slice(0, level === 1 ? 2 : 3);
    return {
      key: 'sw:' + target, kind: 'words', solo: true,
      prompt: h('div.hearme', icon('say')),
      say: L.sightAsk(target),
      yes: L.sightYes(target, pick(D.cheers)),
      choices: shuffle([target].concat(wrong)).map(w => ({ node: ink(w, { gap: 13 }), ok: w === target, say: L.sightNo(w) }))
    };
  }
  const sight = root => quiz(root, { id: 'sight', levels: 3, total: 6, question: sightQ });

  /* ---------- read and match ---------- */
  // A sentence whose words can each be tapped to hear them, and which lights
  // each word as the whole of it is read out.
  function sentence(text) {
    const words = text.split(' ');
    const row = h('div.sentence', words.map(w => {
      const b = h('button.word', ink(w, { pad: 5, gap: 13 }));
      b.onclick = e => { e.stopPropagation(); Voice.say(L.word(L.bare(w))); };
      return b;
    }));
    const light = i => Array.from(row.children).forEach((c, j) => c.classList.toggle('lit', j === i));
    const starts = [];
    words.reduce((pos, w) => { starts.push(pos); return pos + w.length + 1; }, 0);
    const aloud = () => Voice.say(text, {
      onword: at => light(starts.findIndex((p, k) => at >= p && at <= p + words[k].length))
    }).then(() => light(-1));
    return { row, aloud };
  }

  function readQ(level, recent, n) {
    const s = pickWeak(D.read.filter(x => x.l === level), x => 'rd:' + x.t, recent);
    const { row, aloud: readAloud } = sentence(s.t);
    return {
      key: 'rd:' + s.t, kind: 'pics',
      prompt: row,
      auto: n === 0 ? L.readIntro : '',
      say: readAloud,
      yes: readAloud,
      choices: shuffle([s.a].concat(s.x)).map(e => ({ node: h('span.emo', e), ok: e === s.a, say: L.readAgain }))
    };
  }
  const read = root => quiz(root, { id: 'read', levels: 2, total: 5, question: readQ });

  /* ---------- stories ---------- */
  function books(root) {
    root.append(
      bar({ title: h('span.heading', 'Stories') }),
      h('main.scroll', h('div.bookgrid', D.books.map((b, i) =>
        h('button.bookcard', { onclick: () => go('book/' + i), 'aria-label': b.title },
          h('span.emo', b.e), ink(b.title, { gap: 13 }), st.books[b.title] ? icon('star', 'on done') : '')))));
  }

  function book(root, id) {
    const b = D.books[+id];
    if (!b) return go('books');
    let page = 0, dead = false, cur = null;

    const dots = h('div.dots', b.pages.map(() => h('i')));
    const main = h('main.book');
    const prev = h('button.btn.round', { onclick: () => turn(-1), 'aria-label': 'Page before' }, icon('back'));
    const next = h('button.btn.round.primary', { onclick: () => turn(1), 'aria-label': 'Next page' }, icon('next'));
    const hear = h('button.btn.round.pinkbtn', { onclick: () => cur && cur.aloud(), 'aria-label': 'Hear it' }, icon('say'));

    function turn(d) {
      page = Math.max(0, Math.min(b.pages.length, page + d));
      show();
    }

    function show() {
      if (dead) return;
      Voice.stop();
      Array.from(dots.children).forEach((d, i) => { d.className = i < page ? 'good' : i === page ? 'ok' : ''; });
      prev.style.visibility = page ? '' : 'hidden';
      next.style.visibility = page < b.pages.length ? '' : 'hidden';
      if (page === b.pages.length) return ask();
      cur = sentence(b.pages[page].t);
      main.replaceChildren(h('div.pic.emo', b.pages[page].e), cur.row);
    }

    // After the last page: one question about the story.
    function ask() {
      let first = true, locked = false;
      cur = sentence(b.q.t);
      const choices = h('div.choices.pics', { style: { '--n': 3 } }, shuffle([b.q.a].concat(b.q.x)).map(e => {
        const c = h('button.choice', h('span.emo', e));
        c.onclick = () => {
          if (locked || c.disabled) return;
          if (e !== b.q.a) {
            first = false;
            c.disabled = true;
            c.classList.add('no');
            Sfx.oops();
            return;
          }
          locked = true;
          c.classList.add('yes');
          st.books[b.title] = (st.books[b.title] || 0) + 1;
          st.stars += 3;
          mark('bk:' + b.title, first);
          save();
          Voice.say(pick(D.cheers));
          party(root, { stars: first ? 3 : 2, actions: [
            { icon: 'grid', text: 'All stories', go: () => go('books') },
            { icon: 'again', text: 'Again', go: () => { page = 0; show(); } },
            { icon: 'next', text: 'Next', primary: true, go: () => go('book/' + (+id + 1) % D.books.length) }
          ] });
        };
        return c;
      }));
      main.replaceChildren(cur.row, choices);
      cur.aloud();
    }

    root.append(bar({ back: 'books', title: dots }), main, h('footer.foot', prev, hear, next));
    show();
    Voice.say(L.bookTitle(b).concat(L.bookIntro));
    return () => { dead = true; };
  }

  /* ---------- build words ---------- */
  function build(root) {
    const level = Math.min(3, st.lvl.build || 1);
    const pool = level === 1 ? D.build[1] : level === 2 ? D.build[1].concat(D.build[2]) : D.build[2].concat(D.build[3]);
    const total = 5, recent = [];
    let n = 0, score = 0, dead = false, word = '';

    const dots = h('div.dots', Array.from({ length: total }, () => h('i')));
    const pic = h('div.pic.emo');
    const slots = h('div.slots');
    const tray = h('div.tray');
    const ask = () => Voice.say(L.buildAsk(word));
    root.append(
      bar({ title: dots, right: levelButton('build', 3) }),
      h('main.build',
        h('div.prompt-wrap', pic, h('button.btn.round.saybtn', { onclick: ask, 'aria-label': 'Hear the word' }, icon('say'))),
        slots, tray));

    function next() {
      if (dead) return;
      if (n === total) return roundEnd(root, score, total);
      const entry = pickWeak(pool, x => 'bw:' + x[0], recent);
      word = entry[0];
      recent.push('bw:' + word);
      if (recent.length > 4) recent.shift();
      let pos = 0, misses = 0, clean = true, locked = false;
      const sounded = D.soundOut.includes(word);          // each letter makes its usual sound

      pic.textContent = entry[1];
      slots.className = 'slots';
      slots.replaceChildren(...word.split('').map(ch => h('div.slot', level === 1 ? ink(ch, { w: 64, cls: 'faint' }) : '')));

      let tiles = word.split('');
      if (level === 3) tiles = tiles.concat(shuffle(D.LOW.split('').filter(l => !word.includes(l))).slice(0, 2));
      let order = shuffle(tiles);
      for (let i = 0; i < 5 && order.join('').startsWith(word); i++) order = shuffle(tiles);

      tray.replaceChildren(...order.map(ch => {
        const t = h('button.tile', { 'aria-label': ch }, ink(ch, { w: 64 }));
        t.onclick = () => tap(t, ch);
        return t;
      }));

      async function tap(t, ch) {
        if (locked || t.classList.contains('used')) return;
        if (ch !== word[pos]) {
          clean = false;
          misses++;
          Sfx.oops();
          t.classList.remove('shake');
          void t.offsetWidth;                              // restart the wobble
          t.classList.add('shake');
          if (misses >= 2) {                               // point out the right tile
            const hint = Array.from(tray.children).find(x => !x.classList.contains('used') && x.getAttribute('aria-label') === word[pos]);
            if (hint) { hint.classList.remove('nudge'); void hint.offsetWidth; hint.classList.add('nudge'); }
          }
          return;
        }
        t.classList.add('used');
        const slot = slots.children[pos];
        slot.replaceChildren(ink(ch, { w: 64 }));
        slot.classList.add('full');
        pos++;
        misses = 0;
        Sfx.pop();
        if (pos < word.length) { Voice.say(sounded ? L.sound(ch) : L.letter(ch)); return; }

        locked = true;
        slots.classList.add('win');
        Sfx.good();
        if (clean) score++;
        mark('bw:' + word, clean);
        dots.children[n].className = clean ? 'good' : 'ok';
        n++;
        save();
        await Voice.say(sounded ? L.soundOut(word) : L.buildDone(word));
        await wait(400);
        next();
      }
      ask();
    }

    next();
    return () => { dead = true; };
  }

  /* ---------- write words ---------- */
  const writeList = () => (st.name ? [[st.name, '⭐']] : []).concat(D.write);

  function write(root) {
    root.append(
      bar({ title: h('span.heading', 'Write words') }),
      h('main.scroll', h('div.wordgrid', writeList().map(([w, emo]) =>
        h('button.wordcard', { onclick: () => go('word/' + w), 'aria-label': w },
          h('span.emo', emo), ink(w, { gap: 13 }), st.wrote[w] ? icon('star', 'on done') : '')))));
  }

  function word(root, raw) {
    const w = Array.from(raw || '').filter(c => /[A-Za-z]/.test(c) && G[c]).join('');
    if (!w) return go('write');
    const list = writeList();
    const at = list.findIndex(x => x[0] === w);
    let tracer = null, dead = false;
    const stage = h('div.stage');
    const mine = !!st.name && w === st.name;
    const hear = () => Voice.say(L.word(w));

    function start() {
      if (tracer) tracer.destroy();
      tracer = new Tracer(stage, w, {
        level: (st.wrote[w] || 0) >= 2 ? 2 : 1,
        onStroke: () => Sfx.pop(),
        onGlyph: ch => Voice.say(L.letter(ch)),
        onHelp: coach(),
        onDone: done
      });
    }

    function done() {
      if (dead) return;
      st.wrote[w] = (st.wrote[w] || 0) + 1;
      st.stars += 3;
      save();
      Voice.say(mine ? L.nameDone : L.writeDone(w));
      party(root, { stars: 3, actions: [
        { icon: 'grid', text: 'All words', go: () => go('write') },
        { icon: 'again', text: 'Again', go: start },
        { icon: 'next', text: 'Next', primary: true, go: () => go('word/' + list[(at + 1) % list.length][0]) }
      ] });
    }

    root.append(
      bar({ back: 'write', title: at >= 0 ? h('span.emo.bar-emo', list[at][1]) : '' }),
      stage,
      h('footer.foot',
        h('button.btn.round.pinkbtn', { onclick: hear, 'aria-label': 'Hear the word' }, icon('say')),
        h('button.btn.round', { onclick: start, 'aria-label': 'Start over' }, icon('again'))));
    start();
    Voice.say(mine ? L.nameStart : L.writeStart(w));
    return () => { dead = true; if (tracer) tracer.destroy(); };
  }

  /* ---------- for grown-ups ---------- */
  function grownups(root) {
    const body = h('main.scroll.grown');
    root.append(bar({ title: h('span.heading', 'For grown-ups') }), body);
    let timer = null;

    // A press-and-hold keeps little fingers out of the settings.
    const holdBtn = h('button.btn.hold', h('i'), h('span', 'Press and hold to open'));
    const release = () => { holdBtn.classList.remove('holding'); clearTimeout(timer); };
    holdBtn.addEventListener('pointerdown', () => {
      holdBtn.classList.add('holding');
      timer = setTimeout(settings, 1500);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => holdBtn.addEventListener(ev, release));
    body.append(h('div.gate', bugArt(), h('p', 'Settings for parents and teachers.'), holdBtn));

    const row = (label, note, control) =>
      h('label.row', h('span.row-text', h('b', label), note ? h('small', note) : ''), control);
    const toggle = (key, after) => {
      const box = h('input', { type: 'checkbox', checked: !!st[key] });
      box.addEventListener('change', () => { st[key] = box.checked; save(); applySettings(); if (after) after(); });
      return box;
    };

    // How she is doing, from what the games have seen.
    function progress() {
      const low = D.LOW.split(''), glyphs = (D.UP + D.LOW + D.NUM).split('');
      const sightWords = D.sight[1].concat(D.sight[2]);
      const buildWords = Array.from(new Set([1, 2, 3].flatMap(n => D.build[n].map(e => e[0]))));
      const stat = (label, n, of) => h('div.stat',
        h('span', label), h('b', `${n} of ${of}`), h('i.meter', { style: { '--p': of ? n / of : 0 } }));
      // Missed, and not yet got right twice in a row since.
      const tricky = (prefix, items) => items.filter(x => st.miss[prefix + x] && (st.streak[prefix + x] || 0) < 2)
        .sort((a, b) => st.miss[prefix + b] - st.miss[prefix + a]).slice(0, 8);
      const hard = glyphs.filter(ch => (st.hard[ch] || 0) >= 1).sort((a, b) => st.hard[b] - st.hard[a]).slice(0, 8);
      const groups = [
        ['Tracing', hard.map(ch => /\d/.test(ch) ? ch : (ch === ch.toUpperCase() ? 'big ' : 'little ') + ch)],
        ['Letter sounds', tricky('ph:', low)],
        ['First sounds', tricky('snd:', low)],
        ['Sight words', tricky('sw:', sightWords)],
        ['Spelling', tricky('bw:', buildWords)]
      ].filter(g => g[1].length);
      const played = Object.keys(st.seen).length || Object.keys(st.trace).length;

      return h('section.panel',
        h('h2', 'How she is doing'),
        stat('Letters and numbers traced', glyphs.filter(ch => (st.trace[ch] || 0) >= 3).length, glyphs.length),
        stat('Letter sounds she knows', low.filter(l => knows('ph:' + l)).length, 26),
        stat('First sounds she knows', low.filter(l => knows('snd:' + l)).length, 26),
        stat('Sight words she knows', sightWords.filter(w => knows('sw:' + w)).length, sightWords.length),
        stat('Words she can spell', buildWords.filter(w => knows('bw:' + w)).length, buildWords.length),
        stat('Stories read', D.books.filter(b => st.books[b.title]).length, D.books.length),
        h('p.fine', 'She knows something once she has got it right first time, three times in a row.'),
        h('h2', 'Needs more practice'),
        groups.length ? groups.map(([label, items]) => h('p.tricky', h('b', label + ': '), items.map(x => h('span.chip', x))))
          : h('p', played ? 'Nothing right now.' : 'This fills in as she plays.'),
        groups.length ? h('p.fine', 'The games bring these back more often on their own. Letters she needed help tracing are also shown at the top of Trace letters.') : '',
        h('h2', 'Letter by letter'),
        h('div.pgrid', low.map(l => {
          const state = knows('ph:' + l) ? '.got' : st.seen['ph:' + l] ? '.some' : '';
          const stars = (st.trace[l.toUpperCase()] || 0) + (st.trace[l] || 0);
          return h('button.pcell' + state, { onclick: () => Voice.say(L.saysSound(l)), 'aria-label': `Hear the sound of ${l.toUpperCase()}` },
            h('span', l.toUpperCase() + l), h('small', stars + '/6'));
        })),
        h('p.fine', 'Green: she knows the letter\'s sound. Yellow: she is practising it. The small number is how many of the six tracing stars she has for the big and little letter. Tap a letter to hear its sound.'));
    }

    function settings() {
      const preview = h('div.name-preview', st.name ? ink(st.name, { gap: 13 }) : '');
      const name = h('input', { type: 'text', value: st.name, maxlength: '12', placeholder: 'First name', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false' });
      name.addEventListener('input', () => {
        st.name = name.value.replace(/[^A-Za-z]/g, '').slice(0, 12);
        save();
        preview.replaceChildren(st.name ? ink(st.name, { gap: 13 }) : '');
      });

      const voices = Voice.list();
      const voice = h('select', voices.map(v => h('option', { value: v.voiceURI, selected: v.voiceURI === Voice.current() }, v.name)));
      voice.addEventListener('change', () => { st.voice = voice.value; save(); applySettings(); Voice.device(st.name ? `Hello, ${st.name}!` : 'Hello! This voice says her name.'); });

      const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;

      body.replaceChildren(
        progress(),
        h('section.panel',
          row('Her name', 'She can trace it in Write words. It is saved on this device only.', name),
          preview),
        h('section.panel',
          row('Voice for her name', voices.length ? 'Letter Bug has its own recorded voice. Only her name is said by a voice built into this device.' : 'Letter Bug has its own recorded voice. This device has no English voice to say her name.', voices.length ? voice : ''),
          row('Speak slowly', '', toggle('slow', () => { Voice.warm(); Voice.say(L.slowTest); })),
          row('Sound effects', '', toggle('sfx', () => Sfx.good()))),
        h('section.panel',
          row('Apple Pencil only', 'While she traces, fingers and a resting hand do nothing. Leave this off to trace with a finger too.', toggle('pencil'))),
        h('section.panel',
          h('h2', 'The three stars'),
          h('p', 'In the games, the stars at the top right set the level. Tap them to move from easy to hard. In Trace letters, each letter is written three times with less help each time.'),
          h('h2', 'Sounds, not just names'),
          h('p', 'Letter sounds teaches the sound each letter usually makes: "mmm", not "em". In Build words, short words such as cat are sounded out letter by letter. Stories are short books made of words from the other games, with one question at the end.'),
          h('h2', 'Writing with Apple Pencil'),
          h('p', 'Her own pencil line shows on the paper and gets thicker when she presses harder. The letter fills with color as she stays on it. Once the Pencil touches the paper, a resting hand is ignored.'),
          h('h2', 'When a letter goes wrong'),
          h('p', 'If her line starts in the wrong place, goes the wrong way or wanders off, that part is rubbed out, the green dot shows where the Pencil goes, and the ladybug walks the way. After two tries at the same stroke, its shape comes back and the paper gets more forgiving.'),
          h('h2', 'No sound?'),
          h('p', 'Turn the volume up. On an older iPad or iPhone, also switch off silent mode.'),
          h('h2', 'A nicer voice for her name'),
          h('p', 'In the iPad Settings, open Accessibility, Spoken Content, Voices, English, and download a voice marked Enhanced or Premium. Then choose it above.'),
          standalone ? '' : [
            h('h2', 'Put Letter Bug on the Home Screen'),
            h('p', 'In Safari, tap Share, then Add to Home Screen. It opens full screen and works without the internet.')]),
        h('section.panel',
          row('Stars earned', '', h('b.count', String(st.stars))),
          h('button.btn.danger', { onclick: () => {
            if (!confirm('Erase all stars and progress on this device?')) return;
            st = Object.assign(fresh(), { name: st.name, voice: st.voice, slow: st.slow, sfx: st.sfx, pencil: st.pencil });
            save();
            render();
          } }, 'Erase progress')));
    }
    return release;
  }

  /* ---------- start ---------- */
  const routes = { home, letters, trace, phonics, sounds, sight, read, books, book, build, write, word, grownups };

  window.addEventListener('hashchange', render);
  /* A hand resting on the screen while she writes with the Pencil must not
     press buttons. A touch counts as a resting hand if the Pencil was busy
     just before it landed or while it was down. */
  let penBusyAt = -1e9, lastDown = '', handResting = false;
  const penBusy = () => performance.now() - penBusyAt < 1000;
  window.addEventListener('pointerdown', e => {
    lastDown = e.pointerType;
    if (e.pointerType === 'pen') { penBusyAt = performance.now(); handResting = true; }
    else if (e.pointerType === 'touch') handResting = penBusy();
  }, true);
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'pen' && e.pressure > 0) { penBusyAt = performance.now(); handResting = true; }
  }, true);
  window.addEventListener('pointerup', e => { if (e.pointerType === 'pen') penBusyAt = performance.now(); }, true);
  window.addEventListener('click', e => {
    if (lastDown === 'touch' && handResting) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  // An iPad lets a page make sound only once a touch has ended, so that is
  // where the sound is switched on (and back on, after another app took it).
  const soundOn = e => { Sfx.unlock(); Voice.unlock(e.type !== 'pointerdown'); };
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, soundOn, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) Voice.stop(); });
  document.addEventListener('gesturestart', e => e.preventDefault());           // no pinch zoom
  document.addEventListener('contextmenu', e => { if (!e.target.closest('input, select')) e.preventDefault(); });
  document.addEventListener('touchstart', () => {}, { passive: true });         // lets :active work on iOS

  // Fetch the recordings in the background. On the web that waits for the
  // offline copy to be in charge, so they are saved as they arrive.
  const sw = navigator.serviceWorker;
  if (sw && location.protocol === 'https:') {
    sw.register('sw.js').catch(() => { /* offline use just won't be available */ });
    if (sw.controller) Voice.warm(); else sw.addEventListener('controllerchange', () => Voice.warm(), { once: true });
    setTimeout(() => Voice.warm(), 20000);                                       // or after a while, whatever happens
  } else {
    window.addEventListener('load', () => Voice.warm());
  }

  render();
})();
