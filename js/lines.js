/* Everything Letter Bug says out loud, in one place.

   A line is a list of parts, and each part is one recording. The voice tool
   in tools/voice records every part that all() lists, so any line built here
   has its recording. Her own name is the one thing that cannot be recorded
   ahead of time; the device's own voice says it. */
(function (root) {
  'use strict';

  const D = root.Data;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const isNum = ch => /\d/.test(ch);

  const L = {
    // "big A", "little A", "the number three"
    kind: ch => isNum(ch) ? 'the number ' + D.numbers[+ch]
      : (ch === ch.toUpperCase() ? 'big ' : 'little ') + ch.toUpperCase(),
    letter: ch => ch.toUpperCase(),                    // the letter's name
    word: w => cap(w) + '.',                           // one word on its own
    bare: w => w.replace(/[^A-Za-z-]/g, ''),           // a word without its punctuation
    isFor: (ch, word) => `${ch.toUpperCase()} is for ${word}.`,
    startsWith: word => `${cap(word)} starts with ${word[0].toUpperCase()}.`,

    sound: ch => `/${D.sound[ch.toLowerCase()]}/`,     // the letter's sound, not its name
    says: ch => `${ch.toUpperCase()} says`,
    saysSound: ch => [L.says(ch), L.sound(ch)],

    traceStart: ch => [`Trace ${L.kind(ch)}.`, 'Start at the green dot.'],
    traceHear: ch => isNum(ch) ? [cap(L.kind(ch)) + '.']
      : [cap(L.kind(ch)) + '.', L.isFor(ch, D.keys[ch.toLowerCase()][0][0])].concat(L.saysSound(ch)),
    traceNext: rep => [rep === 1 ? 'Great! Now follow the dots.' : 'Yes! Now try it all by yourself.'],
    // When a try at tracing goes wrong.
    helpStart: ['Start at the green dot.'],
    helpResume: ['Keep going from the green dot.'],
    helpWatch: ['Watch the ladybug. Then you try.'],
    helpDot: ['Tap the green dot.'],

    soundAsk: word => [L.word(word), 'What letter does it start with?'],
    soundYes: (ch, word) => ['Yes!', L.isFor(ch, word)],
    soundNo: ch => [`That is ${ch.toUpperCase()}.`],
    whichAsk: ch => [`Which one starts with ${ch.toUpperCase()}?`],
    whichYes: word => ['Yes!', L.startsWith(word)],
    whichNo: word => [L.startsWith(word)],

    phonAsk: ch => ['Which letter makes this sound?', L.sound(ch)],
    phonYes: ch => ['Yes!'].concat(L.saysSound(ch)),
    phonNo: ch => L.soundNo(ch).concat(L.saysSound(ch)),
    phonPicAsk: ch => ['Which one starts with this sound?', L.sound(ch)],

    // The word is its own recording, said clearly: inside a sentence the voice
    // mumbles small words such as am, the and to.
    sightAsk: w => ['Find the word:', L.word(w)],
    sightYes: (w, cheer) => [L.word(w), cheer],
    sightNo: w => ['That word is:', L.word(w)],

    readIntro: ['Read the words. Then tap the picture.'],
    readAgain: ['Read it again.'],

    buildAsk: word => [L.word(word), 'Can you spell it?'],
    buildDone: word => word.split('').map(L.letter).concat(L.word(word)),

    // A word whose letters make their usual sounds: sound it out, then say it.
    soundOut: word => word.split('').map(L.sound).concat(L.word(word)),

    bookIntro: ['Tap a word to hear it.'],
    bookTitle: b => [b.title + '.'],

    writeStart: w => [`Let's write ${w}.`],
    writeDone: w => [L.word(w), `You wrote ${w}.`],
    // Her own name has no recording, so the lines around it do not say it.
    nameStart: ["Let's write your name."],
    nameDone: ['You wrote your name!'],

    slowTest: ['This is how I sound now.'],

    // Every part to record, and which of them are sentences she reads along with.
    all() {
      const parts = new Set();
      const add = line => [].concat(line).forEach(p => parts.add(p));

      (D.UP + D.LOW + D.NUM).split('').forEach(ch => { add(L.traceStart(ch)); add(L.traceHear(ch)); });
      add(L.traceNext(1));
      add(L.traceNext(2));

      D.LOW.split('').forEach(ch => {
        add(L.letter(ch));
        add(L.soundNo(ch));
        add(L.whichAsk(ch));
        add(L.saysSound(ch));
        D.keys[ch].forEach(k => {
          add(L.soundAsk(k[0]));
          add(L.soundYes(ch, k[0]));
          if (!k[2]) add(L.whichYes(k[0]));
        });
      });

      D.sight[1].concat(D.sight[2]).forEach(w => { add(L.sightAsk(w)); add(L.sightNo(w)); add(L.word(w)); });
      D.cheers.forEach(add);

      add(L.phonAsk('a'));
      add(L.phonPicAsk('a'));
      add(L.bookIntro);
      const texts = [];
      D.books.forEach(b => {
        add(L.bookTitle(b));
        b.pages.map(p => p.t).concat(b.q.t).forEach(t => {
          texts.push(t);
          add(t);
          t.split(' ').forEach(w => add(L.word(L.bare(w))));
        });
      });

      add(L.readIntro);
      add(L.readAgain);
      D.read.forEach(s => { add(s.t); s.t.split(' ').forEach(w => add(L.word(L.bare(w)))); });

      [1, 2, 3].forEach(n => D.build[n].forEach(e => { add(L.buildAsk(e[0])); add(L.buildDone(e[0])); }));
      D.write.forEach(e => { add(L.writeStart(e[0])); add(L.writeDone(e[0])); });
      add(L.nameStart);
      add(L.nameDone);
      add(L.slowTest);
      [L.helpStart, L.helpResume, L.helpWatch, L.helpDot].forEach(add);

      return { parts: Array.from(parts), sentences: D.read.map(s => s.t).concat(texts) };
    }
  };

  root.Lines = L;
})(typeof self !== 'undefined' ? self : this);
