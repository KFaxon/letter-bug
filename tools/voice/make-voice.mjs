/* Records every line Letter Bug says and packs the recordings into ../../voice.

     npm install
     node make-voice.mjs

   The voice is Kokoro, an open-source voice that runs on this computer.
   ffmpeg must be on the PATH. Lines that already have a recording in
   ../../voice keep it, so a run only records what is new. FRESH=1 records
   everything again (after changing how something is pronounced, say).

   Every recording is played back to a speech recogniser (Whisper). A take
   only counts if the recogniser hears the right words. If it does not, the
   line is recorded another way and heard again; what is still not right
   after that is listed in .work/report.txt. Listening also gives the moment
   each word of a sentence is said, which is how words light up in Read and
   match.

     node make-voice.mjs sample "Cup." "I see a cat."    try a few lines, pack nothing
     node make-voice.mjs sample "=kˈʌp."                 the same, from sounds
     node make-voice.mjs sample "/m/" "/a/"              letter sounds
     SHARE=0/3 node make-voice.mjs                       record a third of the lines
                                                         (run 0/3, 1/3 and 2/3 side by
                                                         side, then once without) */
import { KokoroTTS } from 'kokoro-js';
import { pipeline } from '@huggingface/transformers';
import { phonemize as espeak } from 'phonemizer';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '../..');
const WORK = path.join(HERE, '.work');
const OUT = path.join(APP, 'voice');

const VOICE = 'af_heart';
const SPEED = 1;                               // Kokoro's own natural pace
// "Speak slowly" plays the same recordings stretched to this pace. (Asked to
// speak slowly itself, Kokoro adds a stray sound to the start of some words.)
const SLOW = 0.8;
const RATE = 24000;                            // what Kokoro produces
const BITRATE = '48k';
const PACK = 900 * 1024;                       // about this many bytes per file
const LEVEL = 0.1;                             // how loud every recording is made

/* ---------- what to record ---------- */
const box = {};
box.window = box.self = box;
vm.createContext(box);
for (const f of ['js/data.js', 'js/lines.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), box);
const { parts, sentences } = box.Lines.all();

// A letter on its own is its name.
const script = part => /^[A-Z]$/.test(part) ? part + '.' : part;
// "/m/" is the sound a letter makes, not a word.
const soundOf = part => (/^\/([a-z]+)\/$/.exec(part) || [])[1];
const single = part => !script(part).trim().includes(' ');

/* ---------- how each part is pronounced ---------- */
// Sounds for the words from a pronouncing dictionary (espeak), punctuation kept.
const PUNCT = /(\s*[;:,.!?¡¿—…"«»“”(){}[\]]+\s*)+/g;

// Places where the dictionary picks the wrong reading.
const FIXES = [
  [/^ɐ (?=ɪz fɔːɹ |sˈɛz$)/, 'ˈeɪ '],           // "A is for ...", "A says": the letter's name, not "uh"
  [/ˈɑːnvəlˌoʊp/g, 'ˈɛnvəlˌoʊp'],              // envelope with a short e, as in "E is for"
  [/ˌɪɡjuːˈɑːnə/g, 'ɪɡwˈɑːnə'],                // iguana
  [/ðˈ?ə(?=[.!?]$)/, 'ðˈʌ']                    // "the" as the word being taught: a clear "thuh"
];

// Kokoro was taught with its own spelling of sounds. The dictionary's spelling
// is close but not the same, and lines come out less cleanly in it. This is
// the conversion Kokoro's own text tool (misaki) uses.
const OWN = [
  ['ʔˌn̩', 'ʔn'], ['ʔn̩', 'ʔn'],
  ['aɪ', 'I'], ['aʊ', 'W'], ['eɪ', 'A'], ['ɔɪ', 'Y'], ['oʊ', 'O'], ['dʒ', 'ʤ'], ['tʃ', 'ʧ'],
  ['ɜːɹ', 'ɜɹ'], ['ɜː', 'ɜɹ'], ['ɪə', 'iə'], ['ɚ', 'əɹ'], ['ɐ', 'ə'], ['ː', ''],
  ['e', 'A'], ['o', 'ɔ'], ['ɾ', 'T'], ['ʔ', 't']
];
const own = ph => OWN.reduce((out, [from, to]) => out.replaceAll(from, to),
  ph.replace(/əl(?![aæɑɔəɛɪiʊuʌeoɜɚɐᵻˈˌ])/g, 'ᵊl')).replace(/(\S)̩/g, 'ᵊ$1');

async function sounds(text) {
  let out = '', at = 0;
  const say = async chunk => chunk.trim() ? (await espeak(chunk, 'en-us')).join(' ') : '';
  for (const m of text.matchAll(PUNCT)) {
    out += await say(text.slice(at, m.index)) + m[0];
    at = m.index + m[0].length;
  }
  out += await say(text.slice(at));
  out = out.replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l').trim();
  for (const [from, to] of FIXES) out = out.replace(from, to);
  return own(out);
}

/* ---------- sound ---------- */
const hash = s => createHash('sha1').update(s).digest('hex').slice(0, 16);
const dir = name => { const d = path.join(WORK, name); fs.mkdirSync(d, { recursive: true }); return d; };
const bytes = f32 => Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength);
const floats = b => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const WIN = RATE / 100;

// How loud each hundredth of a second is.
function loudness(x) {
  const loud = [];
  for (let i = 0; i + WIN <= x.length; i += WIN) {
    let s = 0;
    for (let j = i; j < i + WIN; j++) s += x[j] * x[j];
    loud.push(Math.sqrt(s / WIN));
  }
  return loud;
}

// Cut the silence off both ends and bring every recording to the same loudness.
function tidy(x) {
  const loud = loudness(x);
  const floor = Math.max(0.002, Math.max(...loud) * 0.012);
  const first = loud.findIndex(v => v > floor);
  let last = loud.length - 1;
  while (last > first && loud[last] <= floor) last--;
  const from = Math.max(0, first * WIN - RATE * 0.03);
  const to = Math.min(x.length, (last + 1) * WIN + RATE * 0.12);
  const out = Float32Array.from(x.subarray(from, to));

  const speech = loud.slice(first, last + 1).filter(v => v > floor * 4);
  const rms = Math.sqrt(speech.reduce((n, v) => n + v * v, 0) / Math.max(1, speech.length));
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const gain = Math.min(LEVEL / rms, 0.97 / peak);
  const fadeIn = RATE * 0.005, fadeOut = RATE * 0.03;
  for (let i = 0; i < out.length; i++) {
    out[i] *= gain * Math.min(1, i / fadeIn, (out.length - 1 - i) / fadeOut);
  }
  return out;
}

// From a recording of "Say: cup.", the word after the pause. Nothing if the
// two words ran together.
function afterPause(x) {
  const loud = loudness(x);
  const top = Math.max(...loud), quiet = top * 0.06;
  const begins = loud.findIndex(v => v > quiet);
  let run = 0;
  for (let i = begins + 15; i < loud.length; i++) {   // "say" lasts at least this long
    if (loud[i] < quiet) { run++; continue; }
    if (run >= 5) {                                    // the first real pause ends here
      if (Math.max(...loud.slice(i)) < top * 0.3) return null;
      // Keep the end of the pause: a soft first sound (f, h, th) hides in it.
      return Float32Array.from(x.subarray((i - Math.max(3, Math.ceil(run / 3))) * WIN));
    }
    run = 0;
  }
  return null;
}

function ffmpeg(args, input) {
  const r = spawnSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) throw new Error('ffmpeg failed: ' + (r.error ? r.error.message : r.stderr.toString()));
  return r.stdout;
}

const toMp3 = (pcm, filter) => ffmpeg(['-f', 'f32le', '-ar', RATE, '-ac', 1, '-i', 'pipe:0', ...(filter ? ['-af', filter] : []),
  '-c:a', 'libmp3lame', '-b:a', BITRATE, '-write_xing', 0, '-id3v2_version', 0, '-write_id3v1', 0, '-f', 'mp3', 'pipe:1'], pcm);
const at16k = (format, data) => floats(ffmpeg(['-f', format, ...(format === 'mp3' ? [] : ['-ar', RATE, '-ac', 1]), '-i', 'pipe:0',
  '-f', 'f32le', '-ar', 16000, '-ac', 1, 'pipe:1'], data));

/* ---------- speaking and listening ---------- */
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
const asr = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-base.en_timestamped',
  { dtype: { encoder_model: 'fp32', decoder_model_merged: 'q8' }, device: 'cpu' });

async function speak(ph, speed = SPEED) {
  const { input_ids } = tts.tokenizer(ph, { truncation: true });
  return (await tts.generate_from_ids(input_ids, { voice: VOICE, speed })).audio;
}

// A recogniser does badly with one word on its own, so a single word or letter
// is heard after a few words of lead-in, which are then taken off again.
const LEADS = { word: 'The next word is,', letter: 'The next letter is,' };
const leadIns = {};
async function leadIn(part) {
  const kind = /^[A-Z]$/.test(part) ? 'letter' : 'word';
  if (!leadIns[kind]) leadIns[kind] = at16k('f32le', bytes(tidy(await speak(await sounds(LEADS[kind])))));
  return leadIns[kind];
}

// What the recogniser hears: the finished mp3, as the app will play it, with
// half a second of quiet on each side.
async function listen(mp3, part) {
  const before = single(part) ? await leadIn(part) : null;
  const x = at16k('mp3', mp3);
  const head = before ? before.length + 2400 : 0;
  const audio = new Float32Array(8000 + head + x.length + 8000);
  if (before) audio.set(before, 8000);
  audio.set(x, 8000 + head);
  const r = await asr(audio, { return_timestamps: 'word' });
  return {
    text: (before ? r.text.replace(/^.*?\b(?:word|letter)\W+is\b\W*/i, '') : r.text).trim(),
    seconds: +(x.length / 16000).toFixed(2),
    words: before ? [] : (r.chunks || []).map(c => [c.text.trim(), +Math.max(0, c.timestamp[0] - 0.5).toFixed(2)])
  };
}

const plain = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const bare = async s => (await espeak(plain(s), 'en-us')).join(' ').replace(/[ˈˌː\s]/g, '');

function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}

// 0 = heard as written, 1 = sounds the same or nearly, 2 = something else.
async function verdict(wanted, heard) {
  if (plain(wanted) === plain(heard)) return 0;
  const a = await bare(wanted), b = await bare(heard);
  if (a === b) return 0;
  return distance(a, b) <= Math.max(1, Math.round(a.length * 0.15)) ? 1 : 2;
}

// The ways to record a part, best first.
// One word on its own is where Kokoro is least sure of itself: the last sound
// can come out too strongly ("cup" turns into "cuppy"). Inside a sentence the
// same word is clean, so a single word is first recorded as "Say: cup." and
// cut out at the pause.
function takes(part, ph) {
  if (!single(part)) return [
    ['as written', () => speak(ph)],
    ['a little slower', () => speak(ph, SPEED * 0.94)],
    ['a little faster', () => speak(ph, SPEED * 1.06)]
  ];
  const word = ph.replace(/[.!?]+$/, '');
  return [
    ['cut from "Say: ..."', async () => afterPause(await speak('sˈA: ' + ph))],
    ['on its own', () => speak(ph)],
    ['on its own, no full stop', () => speak(word)],
    ['on its own, called out', () => speak(word + '!')]
  ].filter((t, i) => !(i === 3 && ph.endsWith('!')));
}

/* ---------- letter sounds ---------- */
// Asked for one sound on its own, Kokoro says something else. So each sound is
// cut out of a word it says well: the m from "mud", the a from "at".
//   hold   a sound that can be held (mmm, sss): the word up to its vowel, stretched
//   start  a sound that cannot (b, t, w): the first moment of the word
//   vowel  the vowel of a word that ends in a stop
//   end    what follows the vowel (the ks of "box")
const CUTS = {
  a: ['ˈæt', 'vowel'], e: ['ˈɛt', 'vowel'], i: ['ˈɪt', 'vowel'], o: ['ˈɑt', 'vowel'], u: ['ˈʌp', 'vowel'],
  m: ['mˈʌd', 'hold'], n: ['nˈʌt', 'hold'], s: ['sˈʌn', 'hold'], f: ['fˈʌn', 'hold'], z: ['zˈɪp', 'hold'],
  v: ['vˈæn', 'hold'], l: ['lˈʌk', 'hold'],
  r: ['ɹˈʌɡ', 'start', 0.16], w: ['wˈʌn', 'start', 0.15], y: ['jˈʌm', 'start', 0.15], h: ['hˈʌt', 'start', 0.14],
  b: ['bˈʌɡ', 'start', 0.11], d: ['dˈʌk', 'start', 0.11], g: ['ɡˈʌm', 'start', 0.12], p: ['pˈʌp', 'start', 0.12],
  t: ['tˈʌb', 'start', 0.12], k: ['kˈʌp', 'start', 0.13], j: ['ʤˈʌɡ', 'start', 0.15], kw: ['kwˈɪt', 'start', 0.18],
  ks: ['bˈɑks', 'end']
};
const FRAME = RATE / 200;                         // 5 ms
function frames(x) {
  const out = [];
  for (let i = 0; i + FRAME <= x.length; i += FRAME) {
    let n = 0;
    for (let j = i; j < i + FRAME; j++) n += x[j] * x[j];
    out.push(Math.sqrt(n / FRAME));
  }
  return out;
}
const filtered = (x, filter) => floats(ffmpeg(['-f', 'f32le', '-ar', RATE, '-ac', 1, '-i', 'pipe:0', '-af', filter, '-f', 'f32le', 'pipe:1'], bytes(x)));

async function letterSound(key) {
  const [word, kind, secs] = CUTS[key];
  // The word is said first, with a few more words after it so that it comes
  // out as it would in a sentence. (For the end of a word, it is said last.)
  const said = await speak(kind === 'end' ? 'sˈA: ' + word + '.' : word + ', sˈA ɪt.');
  const all = frames(said), top = Math.max(...all);
  const begin = all.findIndex(v => v > top * 0.012);
  // Vowels are where the middle of the spectrum is loud.
  const mid = frames(filtered(said, 'highpass=f=500,lowpass=f=2500'));
  const midTop = Math.max(...mid);
  const vowel = mid.findIndex((v, i) => i >= begin && v > midTop * 0.35 && mid[i + 1] > midTop * 0.35 && mid[i + 2] > midTop * 0.35);
  let after = vowel;
  while (after < mid.length && mid[after] > midTop * 0.15) after++;      // where the first vowel is over
  let last = all.length - 1;
  while (last > 0 && all[last] < top * 0.03) last--;
  let lastVowel = last;                                                  // where the last vowel is over
  while (lastVowel > 0 && mid[lastVowel] < midTop * 0.3) lastVowel--;

  let from = begin, to, stretch = 1;
  if (kind === 'hold') { to = vowel - 2; stretch = Math.min(4, Math.max(1, 0.3 * 200 / (to - from))); }
  else if (kind === 'start') to = begin + Math.round(secs * 200);
  else if (kind === 'vowel') to = after;
  else { from = lastVowel + 1; to = last + 1; }
  if (process.env.DEBUG) console.log(key, word, { begin, vowel, after, lastVowel, last, from, to },
    '\n  all', all.map(v => Math.round(v / top * 9)).join(''), '\n  mid', mid.map(v => Math.round(v / midTop * 9)).join(''));
  if (to - from < 6) throw new Error(`the cut for /${key}/ is too short`);

  let cut = Float32Array.from(said.subarray(Math.max(0, from * FRAME - RATE * 0.01), to * FRAME));
  const edge = (x, fadeIn, fadeOut) => { for (let i = 0; i < x.length; i++) x[i] *= Math.min(1, i / fadeIn, (x.length - 1 - i) / fadeOut); return x; };
  edge(cut, RATE * 0.008, RATE * (kind === 'start' ? 0.05 : 0.025));
  for (let left = stretch; left > 1.01; left /= 2) cut = filtered(cut, 'atempo=' + (1 / Math.min(2, left)).toFixed(3));
  if (stretch > 1) edge(cut, RATE * 0.01, RATE * 0.06);

  // As loud as it was in the word, raised a little if it is a quiet sound.
  const rms = x => Math.sqrt(x.reduce((n, v) => n + v * v, 0) / x.length);
  const speech = all.filter(v => v > top * 0.1);
  const wordRms = Math.sqrt(speech.reduce((n, v) => n + v * v, 0) / speech.length);
  let peak = 0;
  for (const v of cut) peak = Math.max(peak, Math.abs(v));
  const gain = Math.min(LEVEL / rms(cut), 2.2 * LEVEL / wordRms, 0.97 / peak);
  const out = new Float32Array(cut.length + RATE * 0.06);
  for (let i = 0; i < cut.length; i++) out[i] = cut[i] * gain;
  return { sound: out, note: `${kind} of "${word}", ${Math.round((to - from) * 5)} ms${stretch > 1 ? ' held ' + stretch.toFixed(1) + ' times as long' : ''}`, said };
}

/* ---------- run ---------- */
const only = process.argv[2] === 'sample' ? process.argv.slice(3) : null;

// The recordings the app has now.
const old = { packs: {} };
if (!only && !process.env.FRESH && fs.existsSync(path.join(OUT, 'index.js'))) {
  const was = { self: {} };
  vm.runInNewContext(fs.readFileSync(path.join(OUT, 'index.js'), 'utf8'), was);
  const lines = was.self.VoiceLines;
  if (lines && lines.voice === VOICE && lines.normal && lines.slow) old.lines = lines;
}
function oldClip(set, part) {
  const at = old.lines && old.lines[set].lines[part];
  if (!at) return null;
  const name = old.lines[set].packs[at[0]];
  if (!(name in old.packs)) old.packs[name] = fs.existsSync(path.join(APP, name)) ? fs.readFileSync(path.join(APP, name)) : null;
  const pack = old.packs[name];
  return pack && pack.length >= at[1] + at[2] ? { mp3: pack.subarray(at[1], at[1] + at[2]), times: at[3] } : null;
}
const share = (process.env.SHARE || '').split('/').map(Number);
const todo = only || parts;
console.log(`${todo.length} parts to say, ${todo.join('').length} letters`);

const pcmDir = dir('pcm'), mp3Dir = dir('mp3'), heardDir = dir('heard');
const jobs = [];                                 // { part, ph, id, heard }
let made = 0, kept = 0;
const started = Date.now();

for (const [n, part] of todo.entries()) {
  // With 'sample', a part that starts with = is sounds, not words.
  const given = only && part.startsWith('=');
  const cutKey = soundOf(part);
  const ph = given ? part.slice(1) : cutKey ? 'cut 2|' + CUTS[cutKey].join('|') : await sounds(script(part));
  const id = hash([VOICE, SPEED, single(part), ph].join('|'));
  const file = { pcm: path.join(pcmDir, id + '.f32'), mp3: path.join(mp3Dir, id + '.mp3'),
    slow: path.join(mp3Dir, id + '-slow.mp3'), heard: path.join(heardDir, id + '.json') };
  if (share[1] && n % share[1] !== share[0]) continue;

  const was = fs.existsSync(file.heard) ? null : oldClip('normal', part), wasSlow = was && oldClip('slow', part);
  if (wasSlow) {
    fs.writeFileSync(file.mp3, was.mp3);
    fs.writeFileSync(file.slow, wasSlow.mp3);
    fs.writeFileSync(file.heard, JSON.stringify({
      text: part, seconds: +(was.mp3.length * 8 / 48000).toFixed(2), how: 'kept from the last recording', verdict: 0,
      words: was.times ? part.split(' ').map((w, i) => [w, was.times[i]]) : []
    }));
    kept++;
  } else if (cutKey && !fs.existsSync(file.heard)) {
    const { sound, note } = await letterSound(cutKey);
    const pcm = bytes(sound), mp3 = toMp3(pcm);
    fs.writeFileSync(file.pcm, pcm);
    fs.writeFileSync(file.mp3, mp3);
    fs.writeFileSync(file.slow, toMp3(pcm, 'atempo=0.9'));
    fs.writeFileSync(file.heard, JSON.stringify({ text: part, seconds: +(sound.length / RATE).toFixed(2), how: 'cut from a word', note, verdict: 0, words: [] }));
    made++;
  } else if (!fs.existsSync(file.heard)) {
    let best = null;
    for (const [how, make] of given ? [['as given', () => speak(ph)]] : takes(part, ph)) {
      const sound = await make();
      if (!sound) continue;
      const pcm = bytes(tidy(sound));
      const mp3 = toMp3(pcm);
      const heard = await listen(mp3, part);
      const v = given ? 0 : await verdict(script(part), heard.text);
      if (!best || v < best.v) best = { v, pcm, mp3, heard: { ...heard, how, verdict: v } };
      if (v === 0) break;
    }
    fs.writeFileSync(file.pcm, best.pcm);
    fs.writeFileSync(file.mp3, best.mp3);
    fs.writeFileSync(file.slow, toMp3(best.pcm, 'atempo=' + SLOW));
    fs.writeFileSync(file.heard, JSON.stringify(best.heard));
    if (++made % 50 === 0) console.log(`  recorded ${made} (${Math.round((Date.now() - started) / 1000)} s)`);
  }
  jobs.push({ part, ph, id, file, heard: JSON.parse(fs.readFileSync(file.heard, 'utf8')) });
}
console.log(`recorded ${made} new, kept ${kept} from the app and ${jobs.length - made - kept} from .work`);
if (share[1]) process.exit(0);

if (only) {
  const tried = dir('sample');
  jobs.forEach((j, n) => fs.copyFileSync(j.file.mp3, path.join(tried, String(n).padStart(2, '0') + '-' + j.part.replace(/[^A-Za-z]+/g, '') + '.mp3')));
  for (const j of jobs) console.log(JSON.stringify(j.part).padEnd(30), j.ph.padEnd(26), '->', JSON.stringify(j.heard.text).padEnd(24), j.heard.seconds + ' s,', j.heard.note || j.heard.how);
  process.exit(0);
}

const report = jobs.filter(j => j.heard.verdict).map(j =>
  `${j.heard.verdict === 2 ? 'DIFFERENT' : 'close    '} ${JSON.stringify(j.part)} heard as ${JSON.stringify(j.heard.text)}   [${j.ph}]`);
const ways = {};
for (const j of jobs) ways[j.heard.how] = (ways[j.heard.how] || 0) + 1;
fs.writeFileSync(path.join(WORK, 'report.txt'), report.join('\n') + '\n\n' +
  Object.entries(ways).map(([how, n]) => `${n} ${how}`).join('\n') + '\n');
console.log(`${jobs.length - report.length} heard as written, ${report.filter(r => r.startsWith('close')).length} close, ` +
  `${report.filter(r => r.startsWith('DIFFERENT')).length} heard differently (see .work/report.txt)`);

// When each word of a sentence starts, if the recogniser heard the same words.
function wordTimes(sentence, h) {
  const want = sentence.split(' ').map(plain);
  const got = h.words.filter(w => plain(w[0]));
  if (got.length !== want.length) return null;
  return got.map(w => w[1]);
}

/* ---------- pack ---------- */
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/\.bin$/.test(f)) fs.unlinkSync(path.join(OUT, f));

const index = { voice: VOICE };
let total = 0, seconds = 0, timed = 0;
for (const [set, pace] of [['normal', 1], ['slow', SLOW]]) {
  const files = [], lines = {};
  let chunks = [], size = 0;
  const flush = () => {
    if (!chunks.length) return;
    const data = Buffer.concat(chunks);
    const name = `${set[0]}${files.length}-${hash(data).slice(0, 8)}.bin`;
    fs.writeFileSync(path.join(OUT, name), data);
    files.push('voice/' + name);
    total += data.length;
    chunks = [];
    size = 0;
  };
  for (const job of jobs) {
    const mp3 = fs.readFileSync(pace === 1 ? job.file.mp3 : job.file.slow);
    if (size && size + mp3.length > PACK) flush();
    const entry = [files.length, size, mp3.length];
    if (sentences.includes(job.part)) {
      const t = wordTimes(job.part, job.heard);
      if (t) { entry.push(t.map(s => +(s / pace).toFixed(2))); timed++; }
    }
    lines[job.part] = entry;
    chunks.push(mp3);
    size += mp3.length;
    seconds += job.heard.seconds / pace;
  }
  flush();
  index[set] = { packs: files, lines };
}

fs.writeFileSync(path.join(OUT, 'index.js'),
  '/* Where each recording is. Written by tools/voice/make-voice.mjs: do not edit. */\n' +
  'self.VoiceLines = ' + JSON.stringify(index) + ';\n');
console.log(`packed ${jobs.length * 2} recordings, ${Math.round(seconds / 60)} minutes, ${(total / 1048576).toFixed(1)} MB; ` +
  `${timed} of ${sentences.length * 2} sentences have word timings`);
