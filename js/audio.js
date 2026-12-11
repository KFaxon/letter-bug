/* Letter Bug voice and sound effects.

   The voice is a set of recordings that ships with the app (voice/), so it
   sounds the same on every device and works with no internet. Only her own
   name, which cannot be recorded ahead of time, is spoken by the device's
   built-in voice. The sound effects are made on the spot. */
(function () {
  'use strict';

  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- sound output, shared by the voice and the effects ---------- */
  let ctx = null;

  // Play even when the iPad is set to silent, the way a video would.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ }

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state !== 'running') { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not yet allowed */ } }
    return ctx;
  }

  /* ---------- the recorded voice ---------- */
  const V = window.VoiceLines || null;     // written by tools/voice
  const packs = new Map();                 // file -> its bytes, once asked for
  const clips = new Map();                 // the most recently played recordings
  let slow = false;
  let now = null;                          // what is being said right now

  const lines = () => V ? (slow && V.slow ? V.slow : V.normal) : null;
  const recorded = part => { const s = lines(); return !!(s && s.lines[part]); };

  function pack(file) {
    if (!packs.has(file)) {
      const p = fetch(file).then(r => { if (!r.ok) throw new Error(file + ' ' + r.status); return r.arrayBuffer(); });
      p.catch(() => packs.delete(file));   // ask again next time
      packs.set(file, p);
    }
    return packs.get(file);
  }

  const decode = (c, bytes) => new Promise((ok, no) => {
    const p = c.decodeAudioData(bytes, ok, no);        // old Safari only takes the callbacks
    if (p && p.catch) p.catch(no);
  });

  async function clip(c, part) {
    const s = lines(), at = s.lines[part], id = (s === V.slow ? 's ' : 'n ') + part;
    if (clips.has(id)) return clips.get(id);
    const bytes = await pack(s.packs[at[0]]);
    const sound = await decode(c, bytes.slice(at[1], at[1] + at[2]));
    clips.set(id, sound);
    if (clips.size > 90) clips.delete(clips.keys().next().value);
    return sound;
  }

  // Tell the screen which word is being said, so it can light it up.
  function follow(job, part, sound, onword) {
    const words = part.split(' ');
    let times = lines().lines[part][3];
    if (!times || times.length !== words.length) {     // no timings saved: share the time out by length
      const total = words.reduce((n, w) => n + w.length + 2, 0);
      let run = 0;
      times = words.map(w => { const t = run / total * sound.duration; run += w.length + 2; return t; });
    }
    let pos = 0;
    words.forEach((w, i) => {
      const start = pos;
      pos += w.length + 1;
      job.timers.push(setTimeout(() => { if (now === job) onword(start); }, times[i] * 1000));
    });
  }

  function playRecorded(c, parts, o) {
    return new Promise(done => {
      const job = { timers: [], src: null, skip: null, over: false };
      const end = () => {
        if (job.over) return;
        job.over = true;
        job.timers.forEach(clearTimeout);
        if (now === job) now = null;
        done();
      };
      job.stop = () => {
        try { if (job.src) { job.src.onended = null; job.src.stop(); } } catch (e) { /* never started */ }
        if (job.skip) job.skip();
        end();
      };
      now = job;

      (async () => {
        for (let i = 0; i < parts.length; i++) {
          let sound;
          try { sound = await clip(c, parts[i]); }
          catch (e) {                                  // recordings out of reach: use the device's voice
            if (!job.over) { await device(parts.slice(i).join(' '), o); end(); }
            return;
          }
          if (job.over) return;
          // Sound is only allowed after a first touch. Until then, say nothing.
          if (c.state !== 'running') await Promise.race([Promise.resolve(c.resume()).catch(() => {}), wait(350)]);
          if (job.over) return;
          if (c.state !== 'running') break;

          await new Promise(next => {
            job.skip = next;
            const src = job.src = c.createBufferSource();
            src.buffer = sound;
            src.connect(c.destination);
            src.onended = next;
            src.start();
            if (o.onword) follow(job, parts[i], sound, o.onword);
            job.timers.push(setTimeout(next, sound.duration * 1000 + 500));   // in case "ended" never comes
          });
          if (job.over) return;
          if (i < parts.length - 1) await wait(parts[i].length < 2 ? 40 : 130);   // a breath between parts
          if (job.over) return;
        }
        end();
      })();
    });
  }

  /* ---------- the device's own voice (her name, or no recordings) ---------- */
  const synth = window.speechSynthesis || null;
  const live = new Set();          // keeps utterances alive until they end
  let voice = null, wanted = '', unlocked = false;

  const list = () => synth ? synth.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang)) : [];

  // The most natural voice the device has. Better ones can be added in the
  // iPad's Settings under Accessibility, Spoken Content, Voices.
  function grade(v) {
    const id = v.name + ' ' + v.voiceURI;
    let n = 0;
    if (/premium/i.test(id)) n += 60;
    else if (/enhanced|natural|neural/i.test(id)) n += 50;
    else if (/siri/i.test(id)) n += 40;
    if (/^(Ava|Zoe|Samantha|Allison|Joelle|Noelle|Susan|Evan|Nathan)\b/i.test(v.name)) n += 10;
    else if (/Google US English|Microsoft (Aria|Jenny|Ana|Zira)/i.test(v.name)) n += 6;
    if (/en[-_]US/i.test(v.lang)) n += 4;
    if (/eloquence|synthesis\.voice\./i.test(v.voiceURI)) n -= 30;            // the joke voices
    return n;
  }

  function choose() {
    const vs = list();
    if (!vs.length) return;
    voice = vs.find(v => v.voiceURI === wanted) || vs.slice().sort((a, b) => grade(b) - grade(a))[0];
  }

  if (synth) {
    choose();
    synth.onvoiceschanged = choose;
    // Safari fills the voice list late and does not always say so.
    let tries = 0;
    const poll = setInterval(() => { choose(); if (voice || ++tries > 12) clearInterval(poll); }, 300);
  }

  function device(text, o) {
    o = o || {};
    return new Promise(done => {
      if (!synth || !text) return done();
      if (!voice) choose();
      if (synth.speaking || synth.pending) synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
      u.rate = slow ? 0.72 : 0.92;
      let over = false;
      const end = () => { if (over) return; over = true; clearTimeout(guard); live.delete(u); done(); };
      // If the device never reports the end, carry on anyway.
      const guard = setTimeout(end, 2500 + text.length * 140);
      u.onend = u.onerror = end;
      if (o.onword) u.onboundary = e => { if (!e.name || e.name === 'word') o.onword(e.charIndex); };
      live.add(u);
      synth.speak(u);
    });
  }

  /* ---------- what the app calls ---------- */
  function stop() {
    if (now) now.stop();
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
  }

  // line: one part or a list of parts. o.onword(charIndex) follows along.
  function say(line, o) {
    o = o || {};
    const parts = [].concat(line).filter(Boolean);
    stop();
    if (!parts.length) return Promise.resolve();
    const c = V ? audio() : null;
    if (c && parts.every(recorded)) return playRecorded(c, parts, o);
    return device(parts.join(' '), o);
  }

  // Fetch every recording now, so nothing has to load later or without internet.
  async function warm() {
    const s = lines();
    if (!s) return;
    for (const file of s.packs) {
      try { await pack(file); } catch (e) { return; }
    }
  }

  window.Voice = {
    say,
    stop,
    warm,
    device(text) { stop(); return device(text); },
    list,
    current: () => voice ? voice.voiceURI : '',
    use(uri) { wanted = uri || ''; voice = null; choose(); },
    setSlow(v) { if (slow !== !!v) { slow = !!v; clips.clear(); } },
    // iPhone and iPad only allow sound once a first touch has ended.
    unlock(touchEnded) {
      audio();
      if (!touchEnded || unlocked || !synth) return;
      unlocked = true;
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      synth.speak(u);
    },
    recorded: !!V,
    supported: !!V || !!synth
  };

  /* ---------- sound effects ---------- */
  let on = true;

  function tone(freq, at, dur, type, vol, slideTo) {
    const c = audio();
    if (!c || !on) return;
    const t = c.currentTime + at;
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  window.Sfx = {
    unlock: audio,
    set(v) { on = !!v; },
    pop() { tone(520, 0, 0.1, 'sine', 0.2, 900); },
    good() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.24, 'triangle', 0.2)); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.32, 'triangle', 0.2)); },
    oops() { tone(250, 0, 0.2, 'sine', 0.16, 170); }
  };
})();
