/* Letter Bug word lists. Pictures are emoji, so there is nothing to download. */
window.Data = {
  UP: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  LOW: 'abcdefghijklmnopqrstuvwxyz',
  NUM: '0123456789',
  numbers: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],

  // Key words for each letter: [word, picture, true if the picture only
  // makes sense once the word is said out loud].
  keys: {
    a: [['apple', '🍎'], ['ant', '🐜'], ['alligator', '🐊'], ['airplane', '✈️']],
    b: [['ball', '⚽'], ['bear', '🐻'], ['banana', '🍌'], ['bus', '🚌'], ['bee', '🐝'], ['book', '📕']],
    c: [['cat', '🐱'], ['car', '🚗'], ['cake', '🎂'], ['cow', '🐮'], ['carrot', '🥕'], ['cookie', '🍪']],
    d: [['dog', '🐶'], ['duck', '🦆'], ['drum', '🥁'], ['door', '🚪'], ['dinosaur', '🦕'], ['donut', '🍩']],
    e: [['egg', '🥚'], ['elephant', '🐘'], ['envelope', '✉️']],
    f: [['fish', '🐟'], ['frog', '🐸'], ['fox', '🦊'], ['fire', '🔥'], ['flower', '🌸'], ['foot', '🦶']],
    g: [['goat', '🐐'], ['grapes', '🍇'], ['guitar', '🎸'], ['gift', '🎁'], ['gorilla', '🦍'], ['ghost', '👻']],
    h: [['hat', '🎩'], ['horse', '🐴'], ['house', '🏠'], ['heart', '❤️'], ['hand', '✋'], ['hamburger', '🍔']],
    i: [['ice cream', '🍦'], ['island', '🏝️'], ['iguana', '🦎']],
    j: [['juice', '🧃'], ['jeans', '👖'], ['jacket', '🧥']],
    k: [['key', '🔑'], ['kite', '🪁'], ['koala', '🐨'], ['kangaroo', '🦘'], ['kiwi', '🥝']],
    l: [['lion', '🦁'], ['leaf', '🍁'], ['lemon', '🍋'], ['ladybug', '🐞'], ['lollipop', '🍭']],
    m: [['moon', '🌙'], ['mouse', '🐭'], ['monkey', '🐵'], ['milk', '🥛'], ['mushroom', '🍄'], ['mountain', '⛰️']],
    n: [['nose', '👃'], ['nut', '🌰'], ['notebook', '📓'], ['net', '🥅'], ['nine', '9️⃣', true]],
    o: [['octopus', '🐙'], ['orange', '🍊'], ['owl', '🦉'], ['onion', '🧅'], ['ox', '🐂']],
    p: [['pig', '🐷'], ['pizza', '🍕'], ['penguin', '🐧'], ['panda', '🐼'], ['pear', '🍐'], ['pencil', '✏️']],
    q: [['queen', '👸'], ['question', '❓', true], ['quiet', '🤫', true]],
    r: [['rabbit', '🐰'], ['rainbow', '🌈'], ['rocket', '🚀'], ['robot', '🤖'], ['ring', '💍'], ['rose', '🌹']],
    s: [['sun', '☀️'], ['snake', '🐍'], ['star', '⭐'], ['sock', '🧦'], ['spider', '🕷️'], ['strawberry', '🍓']],
    t: [['tiger', '🐯'], ['tree', '🌳'], ['train', '🚂'], ['turtle', '🐢'], ['tomato', '🍅'], ['taco', '🌮']],
    u: [['umbrella', '☂️'], ['unicorn', '🦄'], ['up', '⬆️', true]],
    v: [['van', '🚐'], ['violin', '🎻'], ['volcano', '🌋']],
    w: [['whale', '🐳'], ['watermelon', '🍉'], ['wolf', '🐺'], ['watch', '⌚'], ['waffle', '🧇']],
    x: [['x-ray', '🩻']],
    y: [['yarn', '🧶'], ['yo-yo', '🪀'], ['yellow', '💛', true]],
    z: [['zebra', '🦓'], ['zero', '0️⃣', true]]
  },

  // Letters that start with the same sound, so they never appear as the
  // wrong answer for each other.
  confuse: { c: 'kqs', k: 'cq', q: 'ck', s: 'c', u: 'y', y: 'u', x: 'ez', e: 'x', z: 'x', g: 'j', j: 'g' },

  // Letters that look alike, used to make the harder levels harder.
  alike: {
    b: 'dpq', d: 'bpq', p: 'bdq', q: 'pbd', m: 'nw', n: 'mu', u: 'nv', v: 'uw', w: 'mv',
    i: 'lj', l: 'it', j: 'ig', g: 'qy', y: 'gv', t: 'lf', f: 't', a: 'oe', o: 'ac',
    e: 'ac', c: 'oe', h: 'nk', k: 'hx', s: 'z', z: 's', x: 'k', r: 'n'
  },

  // Words to build, by length.
  build: {
    1: [['cat', '🐱'], ['dog', '🐶'], ['sun', '☀️'], ['pig', '🐷'], ['bug', '🐛'], ['hat', '🎩'], ['bed', '🛏️'],
        ['cup', '🥤'], ['fox', '🦊'], ['hen', '🐔'], ['bat', '🦇'], ['bus', '🚌'], ['map', '🗺️'], ['pan', '🍳'],
        ['pen', '🖊️'], ['van', '🚐'], ['web', '🕸️'], ['leg', '🦵'], ['nut', '🌰'], ['rat', '🐀'], ['box', '📦'],
        ['cow', '🐮'], ['bee', '🐝'], ['ant', '🐜'], ['owl', '🦉'], ['egg', '🥚'], ['pie', '🥧'], ['key', '🔑'],
        ['car', '🚗'], ['bow', '🎀'], ['ear', '👂'], ['eye', '👁️'], ['ice', '🧊'], ['gem', '💎'], ['bag', '👜'],
        ['mug', '☕'], ['net', '🥅'], ['ram', '🐏'], ['cab', '🚕'], ['hug', '🤗']],
    2: [['frog', '🐸'], ['fish', '🐟'], ['duck', '🦆'], ['bird', '🐦'], ['bear', '🐻'], ['lion', '🦁'], ['cake', '🎂'],
        ['milk', '🥛'], ['moon', '🌙'], ['star', '⭐'], ['tree', '🌳'], ['book', '📕'], ['ball', '⚽'], ['boat', '⛵'],
        ['door', '🚪'], ['hand', '✋'], ['foot', '🦶'], ['nose', '👃'], ['rain', '🌧️'], ['kite', '🪁'], ['drum', '🥁'],
        ['bell', '🔔'], ['corn', '🌽'], ['pear', '🍐'], ['goat', '🐐'], ['crab', '🦀'], ['shoe', '👟'], ['sock', '🧦'],
        ['ring', '💍'], ['leaf', '🍁'], ['rose', '🌹'], ['ship', '🚢'], ['bike', '🚲'], ['bone', '🦴'], ['fire', '🔥'],
        ['gift', '🎁'], ['wolf', '🐺'], ['deer', '🦌'], ['swan', '🦢'], ['taco', '🌮'], ['kiwi', '🥝'], ['lock', '🔒']],
    3: [['apple', '🍎'], ['horse', '🐴'], ['mouse', '🐭'], ['tiger', '🐯'], ['zebra', '🦓'], ['snake', '🐍'],
        ['whale', '🐳'], ['sheep', '🐑'], ['heart', '❤️'], ['house', '🏠'], ['train', '🚂'], ['truck', '🚚'],
        ['plane', '✈️'], ['clock', '⏰'], ['chair', '🪑'], ['bread', '🍞'], ['pizza', '🍕'], ['lemon', '🍋'],
        ['peach', '🍑'], ['cloud', '☁️'], ['robot', '🤖'], ['queen', '👸'], ['candy', '🍬'], ['snail', '🐌'],
        ['panda', '🐼'], ['koala', '🐨'], ['camel', '🐫'], ['shark', '🦈'], ['bunny', '🐰'], ['donut', '🍩'],
        ['flower', '🌸'], ['monkey', '🐵'], ['banana', '🍌'], ['rocket', '🚀'], ['cookie', '🍪'], ['carrot', '🥕'],
        ['turtle', '🐢'], ['spider', '🕷️'], ['pencil', '✏️'], ['guitar', '🎸'], ['cherry', '🍒']]
  },

  // Words to trace whole.
  write: [['mom', '👩'], ['dad', '👨'], ['cat', '🐱'], ['dog', '🐶'], ['sun', '☀️'], ['hat', '🎩'], ['bed', '🛏️'],
          ['bug', '🐛'], ['pig', '🐷'], ['fox', '🦊'], ['bus', '🚌'], ['cup', '🥤'], ['bee', '🐝'], ['egg', '🥚'],
          ['yes', '👍'], ['no', '👎'], ['love', '❤️'], ['moon', '🌙'], ['star', '⭐'], ['fish', '🐟'], ['frog', '🐸'],
          ['tree', '🌳'], ['book', '📕'], ['cake', '🎂']],

  // Sight words, first and second sets.
  sight: {
    1: ['a', 'and', 'away', 'big', 'blue', 'can', 'come', 'down', 'find', 'for', 'funny', 'go', 'help', 'here', 'I',
        'in', 'is', 'it', 'jump', 'little', 'look', 'make', 'me', 'my', 'not', 'one', 'play', 'red', 'run', 'said',
        'see', 'the', 'three', 'to', 'two', 'up', 'we', 'where', 'yellow', 'you'],
    2: ['all', 'am', 'are', 'at', 'ate', 'be', 'black', 'brown', 'but', 'came', 'did', 'do', 'eat', 'four', 'get',
        'good', 'have', 'he', 'into', 'like', 'must', 'new', 'no', 'now', 'on', 'our', 'out', 'please', 'pretty',
        'ran', 'ride', 'saw', 'say', 'she', 'so', 'soon', 'that', 'there', 'they', 'this', 'too', 'under', 'want',
        'was', 'well', 'went', 'what', 'white', 'who', 'will', 'with', 'yes']
  },
  // Words that sound the same are never offered against each other.
  homophones: [['to', 'two', 'too'], ['for', 'four']],

  // Sentences to read: t = text, a = the matching picture, x = wrong pictures.
  read: [
    { l: 1, t: 'I see a cat.', a: '🐱', x: ['🐶', '🐸'] },
    { l: 1, t: 'I see a dog.', a: '🐶', x: ['🐱', '🐷'] },
    { l: 1, t: 'The sun is up.', a: '☀️', x: ['🌙', '🌧️'] },
    { l: 1, t: 'A pig is pink.', a: '🐷', x: ['🐸', '🐮'] },
    { l: 1, t: 'The frog is green.', a: '🐸', x: ['🐷', '🐥'] },
    { l: 1, t: 'A bird can fly.', a: '🐦', x: ['🐟', '🐢'] },
    { l: 1, t: 'The fish can swim.', a: '🐟', x: ['🐦', '🐴'] },
    { l: 1, t: 'The apple is red.', a: '🍎', x: ['🍌', '🍇'] },
    { l: 1, t: 'I see the moon.', a: '🌙', x: ['☀️', '☁️'] },
    { l: 1, t: 'I like cake.', a: '🎂', x: ['🍎', '🥕'] },
    { l: 1, t: 'It is a ball.', a: '⚽', x: ['🎁', '📕'] },
    { l: 1, t: 'I see a hat.', a: '🎩', x: ['👟', '🧦'] },
    { l: 1, t: 'Look at the tree.', a: '🌳', x: ['🌸', '🍄'] },
    { l: 1, t: 'The cow says moo.', a: '🐮', x: ['🐷', '🐔'] },
    { l: 1, t: 'I see two eyes.', a: '👀', x: ['👃', '👂'] },
    { l: 1, t: 'A bee can buzz.', a: '🐝', x: ['🐌', '🐢'] },
    { l: 1, t: 'I read a book.', a: '📖', x: ['✏️', '🎈'] },
    { l: 1, t: 'I want a banana.', a: '🍌', x: ['🍎', '🍓'] },
    { l: 2, t: 'I have a blue heart.', a: '💙', x: ['❤️', '💛'] },
    { l: 2, t: 'It is a yellow star.', a: '⭐', x: ['❤️', '🌳'] },
    { l: 2, t: 'We play with a ball.', a: '⚽', x: ['📕', '🔑'] },
    { l: 2, t: 'I ride in the car.', a: '🚗', x: ['🚲', '✈️'] },
    { l: 2, t: 'Here is my red balloon.', a: '🎈', x: ['⚽', '🎁'] },
    { l: 2, t: 'The turtle is very slow.', a: '🐢', x: ['🐰', '🐴'] },
    { l: 2, t: 'A rabbit can jump.', a: '🐰', x: ['🐢', '🐌'] },
    { l: 2, t: 'The train is long.', a: '🚂', x: ['🚗', '🚲'] },
    { l: 2, t: 'It is cold. I see snow.', a: '⛄', x: ['☀️', '🌈'] },
    { l: 2, t: 'I have a little key.', a: '🔑', x: ['🏠', '🚗'] },
    { l: 2, t: 'Look at the big elephant.', a: '🐘', x: ['🐭', '🐜'] },
    { l: 2, t: 'The little mouse likes cheese.', a: '🐭', x: ['🐘', '🦁'] },
    { l: 2, t: 'It is raining. Get the umbrella.', a: '☂️', x: ['🕶️', '🎩'] },
    { l: 2, t: 'The monkey eats a banana.', a: '🐵', x: ['🐶', '🐱'] },
    { l: 2, t: 'The rocket goes up, up, up!', a: '🚀', x: ['🚗', '⛵'] },
    { l: 2, t: 'The duck swims in the pond.', a: '🦆', x: ['🐔', '🦉'] }
  ],

  // The sound each letter usually makes. Letters with the same sound share a recording.
  sound: { a: 'a', b: 'b', c: 'k', d: 'd', e: 'e', f: 'f', g: 'g', h: 'h', i: 'i', j: 'j', k: 'k', l: 'l', m: 'm',
           n: 'n', o: 'o', p: 'p', q: 'kw', r: 'r', s: 's', t: 't', u: 'u', v: 'v', w: 'w', x: 'ks', y: 'y', z: 'z' },
  // Key words that do not begin with their letter's usual sound.
  oddStart: ['airplane', 'ice cream', 'island', 'orange', 'owl', 'onion', 'unicorn', 'x-ray'],
  // Words to build in which every letter makes its usual sound, so they are sounded out.
  soundOut: ['cat', 'dog', 'sun', 'pig', 'bug', 'hat', 'bed', 'cup', 'fox', 'hen', 'bat', 'bus', 'map', 'pan', 'pen',
             'van', 'web', 'leg', 'nut', 'rat', 'box', 'ant', 'bag', 'mug', 'net', 'ram', 'cab', 'hug',
             'frog', 'drum', 'crab', 'gift', 'hand', 'milk'],

  // Little books: e = cover, pages of t = words and e = picture, then q = a question with
  // a = the right picture and x = wrong ones.
  books: [
    { title: 'The Red Hat', e: '🎩',
      pages: [{ t: 'I see a hat.', e: '🎩' }, { t: 'The hat is red.', e: '🔴🎩' },
              { t: 'A cat sat on the hat.', e: '🐱🎩' }, { t: 'Oh no! The hat is flat.', e: '🙀' }],
      q: { t: 'Who sat on the hat?', a: '🐱', x: ['🐶', '🐸'] } },
    { title: 'My Dog', e: '🐶',
      pages: [{ t: 'I have a dog.', e: '🐶' }, { t: 'My dog is brown.', e: '🐕' },
              { t: 'My dog can run and jump.', e: '🐕💨' }, { t: 'I love my dog.', e: '🐶❤️' }],
      q: { t: 'What pet do I have?', a: '🐶', x: ['🐱', '🐰'] } },
    { title: 'The Little Bug', e: '🐞',
      pages: [{ t: 'A bug is on a leaf.', e: '🐞🍁' }, { t: 'The bug is red and black.', e: '🐞' },
              { t: 'The bug can go up.', e: '🐞⬆️' }, { t: 'Up, up, up to the sun!', e: '☀️' }],
      q: { t: 'Where did the bug go?', a: '☀️', x: ['🌙', '🏠'] } },
    { title: 'Jump, Frog, Jump', e: '🐸',
      pages: [{ t: 'The frog sat on a log.', e: '🐸🪵' }, { t: 'The frog can see a pond.', e: '🐸👀' },
              { t: 'Jump, frog, jump!', e: '🐸⬆️' }, { t: 'Now the frog is in the pond.', e: '🐸💦' }],
      q: { t: 'Who can jump?', a: '🐸', x: ['🐢', '🐌'] } },
    { title: 'The Big Bus', e: '🚌',
      pages: [{ t: 'Here is the bus.', e: '🚌' }, { t: 'The bus is big and yellow.', e: '🚌💛' },
              { t: 'We ride on the bus.', e: '👧🚌👦' }, { t: 'We go to school.', e: '🏫' }],
      q: { t: 'What did we ride on?', a: '🚌', x: ['🚗', '🚲'] } },
    { title: 'Good Night', e: '🌙',
      pages: [{ t: 'The sun is down.', e: '🌇' }, { t: 'I see the moon.', e: '🌙' },
              { t: 'I see a little star.', e: '⭐' }, { t: 'Good night, moon.', e: '😴🌙' }],
      q: { t: 'What did I see?', a: '🌙', x: ['🌈', '☂️'] } }
  ],

  cheers: ['Great job!', 'You did it!', 'Wow!', 'Super!', 'Way to go!', 'Nice work!']
};
