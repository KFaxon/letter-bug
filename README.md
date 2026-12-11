# Letter Bug

A reading and writing app for a young child, made for iPad with Apple Pencil
(a finger works too, and it runs on iPhone). No ads, no accounts, no tracking,
nothing to buy. It keeps working with no internet once it is on the Home Screen.

## What is in it

| Activity | What she does |
| --- | --- |
| Trace letters | Writes each capital, small letter and number three times with less help each time: full guide, then dots, then from memory. |
| Letter sounds | Hears the sound a letter makes ("mmm", not "em") and picks the letter, or a picture that starts with it. |
| First sounds | Sees a picture, hears the word, picks the letter it starts with. |
| Build words | Spells a pictured word from letter tiles. Short words such as "cat" are sounded out letter by letter. |
| Sight words | Hears a common word and finds it. |
| Write words | Traces whole words, including her own name. |
| Read and match | Reads a short sentence and taps the matching picture. |
| Stories | Reads a four-page book made of words from the other games, then answers one question about it. |

Every game remembers what she gets right and wrong. Something she misses comes
back sooner and more often until she has it, and letters she needed help
tracing wait at the top of Trace letters. The grown-ups page shows how she is
doing: what she knows, what needs more practice, and each letter at a glance.

When a try at tracing goes wrong (started in the wrong place, went the wrong
way, wandered off the letter, or stopped part of the way), the stray line is
rubbed out, the green dot moves to where the Pencil should go, and the ladybug
walks the way from there. After two wrong tries at the same stroke its shape
comes back, even at the "from memory" level, and the paper gets more forgiving.

The stars at the top right of each game set the level, easy to hard.
The sliders button on the home screen opens settings for grown-ups: her name,
slower speech, and Apple Pencil only.

## Put it on the iPad

Open the app's web address in Safari on the iPad, tap Share, then Add to Home
Screen. Open it once from the Home Screen while online; after that it works
with no internet.

## The voice

Everything the app says is a recording that ships with the app (the `voice`
folder), so it sounds the same on every device. The recordings were made with
[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open-source voice
(Apache 2.0 license). Each recording was played back to a speech recogniser
and recorded again until it heard the right words.

Her own name cannot be recorded ahead of time, so the name itself is spoken
by the iPad's built-in voice. To make that one sound better, download
an Enhanced or Premium English voice in the iPad Settings under Accessibility,
Spoken Content, Voices, then choose it in the app's grown-ups settings.

## Try it on a computer

```
node serve.js
```

Then open http://localhost:8123.

## Changing things

- Word lists, sight words and sentences: `js/data.js`
- What the app says: `js/lines.js`
- Letter shapes and stroke order: `js/glyphs.js`

After adding words or sentences, record them (needs [ffmpeg](https://ffmpeg.org);
the first run downloads about 500 MB of voice models). Only the new lines are
recorded; `FRESH=1 node make-voice.mjs` records everything again:

```
cd tools/voice
npm install
node make-voice.mjs
```

The sound of a letter cannot be recorded on its own: asked for just "m", the
voice says something else. So each letter sound is cut out of a word the voice
says well (the m of "mud", the a of "at"). Which word each comes from is the
`CUTS` table in `tools/voice/make-voice.mjs`.

A word with no recording still works: the device's built-in voice says it.

After changing any file, bump `CACHE` in `sw.js` (for example to
`letterbug-v2`) so installed copies pick up the new version.

Her name, stars and settings are stored only on the device, in the browser's
local storage.
