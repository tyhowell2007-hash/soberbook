/* =====================================================================
   DAILY READINGS — SPIRITUAL, NOT RELIGIOUS.  28 Dec 2026.

   Replaces the multi-faith library (faiths.js) and the Bible library
   (texts.js). Jesse's decision, 27 Dec: take the multi-faith readings
   out of everything. Kenny, 28 Dec: "spiritual and motivational
   reflections and reading. no one religion or any religion specifically
   in them … pull open source quotes and literature that fits the
   recovery and mental health vibe."

   ⭐ EVERY PASSAGE IS PUBLIC DOMAIN AND COPIED WORD FOR WORD from the
   Project Gutenberg plain-text file on 28 Dec 2026 (ebook numbers in
   `src`). Philosophers, essayists and poets — no scripture.

   ⚠️ DO NOT "MODERNISE" THE WORDING. These are quotations; "thee" and
   "thou" stay. The only change: Dickinson's "I 've" (a typesetting gap
   in the 1891 edition) is printed "I've".

   ⚠️ The note, the closing line and the question under each passage are
   ours, and they follow the Recovery Dialects chart: no "addict",
   "alcoholic" or "relapse" in our own words.

   ⚠️ `plain: true` tells Passage.jsx not to print verse numbers — these
   are paragraphs and stanzas, not chapter-and-verse.
   ===================================================================== */

const MA = 'Marcus Aurelius · Thoughts, tr. George Long (1862) · public domain';
const EP = 'Epictetus · The Enchiridion, tr. T. W. Higginson (1865) · public domain';
const EM = 'Ralph Waldo Emerson · Self-Reliance, Essays: First Series (1841) · public domain';
const TH = 'Henry David Thoreau · Walden (1854) · public domain';
const WH = 'Walt Whitman · Leaves of Grass (1892) · public domain';
const DK = 'Emily Dickinson · Poems (1890–91) · public domain';
const AL = 'James Allen · As a Man Thinketh (1903) · public domain';
const GB = 'Kahlil Gibran · The Prophet (1923) · public domain';
const HK = 'Helen Keller · The Story of My Life (1903) · public domain';

const P = (o) => ({ plain: true, ...o });

export const READINGS = [
  P({
    id: 'ma-within', mark: '⛲', ref: 'Marcus Aurelius', title: 'Within is the fountain',
    who: 'A Roman emperor’s private notebook, never meant to be read',
    src: MA,
    verses: [[1, 'Look within. Within is the fountain of good, and it will ever bubble up, if thou wilt ever dig.']],
    nobody: 'It doesn’t say the good is sitting on top, ready. It says you have to dig, and keep digging.',
    close: 'Some days the digging is the whole job. That still counts.',
    question: 'What did you find in yourself this year that you didn’t know was there?',
  }),
  P({
    id: 'ma-opinion', mark: '🪶', ref: 'Marcus Aurelius', title: 'Take away the complaint',
    who: 'On the story we tell about what happened',
    src: MA,
    verses: [[1, 'Take away thy opinion, and then there is taken away the complaint, "I have been harmed." Take away the complaint, "I have been harmed," and the harm is taken away.']],
    nobody: 'This is not about real harm done to you. It’s about the replay — the version of it that keeps running long after it’s over.',
    close: 'Real harm deserves care. The replay just deserves to be noticed.',
    question: 'Is there an old story you keep telling yourself that you could set down today?',
  }),
  P({
    id: 'ma-dyed', mark: '🎨', ref: 'Marcus Aurelius', title: 'The soul is dyed by the thoughts',
    who: 'On habits of mind',
    src: MA,
    verses: [[1, 'Such as are thy habitual thoughts, such also will be the character of thy mind; for the soul is dyed by the thoughts.']],
    nobody: 'Dye doesn’t take in one dip. It takes the same color, over and over.',
    close: 'So does recovery. One thought, then the same one again tomorrow.',
    question: 'What thought do you want to dip into again and again this week?',
  }),
  P({
    id: 'ma-morning', mark: '🌅', ref: 'Marcus Aurelius', title: 'Begin the morning',
    who: 'How a very powerful man got ready for a hard day',
    src: MA,
    verses: [[1, 'Begin the morning by saying to thyself, I shall meet with the busybody, the ungrateful, arrogant, deceitful, envious, unsocial. All these things happen to them by reason of their ignorance of what is good and evil.']],
    nobody: 'He wasn’t being cynical. He was bracing — so that difficult people wouldn’t catch him off guard and knock him off his center.',
    close: 'Expecting a hard day is not the same as giving up on it.',
    question: 'Who or what might test you today, and how do you want to meet it?',
  }),
  P({
    id: 'ep-disturbed', mark: '🌫️', ref: 'Epictetus', title: 'Not by things',
    who: 'A teacher who was born enslaved',
    src: EP,
    verses: [[1, 'Men are disturbed not by things, but by the views which they take of things.']],
    nobody: 'Epictetus was enslaved and lame. He was not speaking from comfort when he said this.',
    close: 'You can’t always change the thing. You can sometimes change where you stand to look at it.',
    question: 'What’s weighing on you right now, and is there another way to see it?',
  }),
  P({
    id: 'ep-power', mark: '🎛️', ref: 'Epictetus', title: 'Within our power',
    who: 'The first lines of his handbook',
    src: EP,
    verses: [[1, 'There are things which are within our power, and there are things which are beyond our power. Within our power are opinion, aim, desire, aversion, and, in one word, whatever affairs are our own. Beyond our power are body, property, reputation, office, and, in one word, whatever are not properly our own affairs.']],
    nobody: 'Two thousand years before anyone wrote it on a coffee mug, this was the whole sorting exercise: mine, not mine.',
    close: 'A lot of peace starts with an honest sort.',
    question: 'Make two lists in your head: what’s yours to carry today, and what isn’t?',
  }),
  P({
    id: 'em-trust', mark: '🪕', ref: 'Ralph Waldo Emerson', title: 'Trust thyself',
    who: 'From his essay on standing on your own feet',
    src: EM,
    verses: [[1, 'Trust thyself: every heart vibrates to that iron string.']],
    nobody: 'An iron string is the strong one. It holds the tune when everything else goes slack.',
    close: 'Trusting yourself again is a skill. It comes back a little at a time.',
    question: 'Where have you started trusting yourself again, even a little?',
  }),
  P({
    id: 'em-peace', mark: '🕊️', ref: 'Ralph Waldo Emerson', title: 'Nothing can bring you peace but yourself',
    who: 'The last lines of Self-Reliance',
    src: EM,
    verses: [[1, 'Nothing can bring you peace but yourself. Nothing can bring you peace but the triumph of principles.']],
    nobody: 'He says it twice, and the second time he adds something: not just yourself, but yourself living by what you believe.',
    close: 'Peace isn’t found somewhere. It gets built, one decision you can live with at a time.',
    question: 'What principle do you want to live by this week?',
  }),
  P({
    id: 'th-desperation', mark: '🌲', ref: 'Henry David Thoreau', title: 'Quiet desperation',
    who: 'Why he went to live in a cabin by a pond',
    src: TH,
    verses: [[1, 'The mass of men lead lives of quiet desperation. What is called resignation is confirmed desperation.']],
    nobody: 'He wasn’t judging people. He was naming something most of us have felt and never said out loud.',
    close: 'Saying it out loud is where it starts to lose its grip. That’s part of what this community is for.',
    question: 'Is there something you’ve been quietly carrying that you could say out loud to someone?',
  }),
  P({
    id: 'th-deliberately', mark: '🛶', ref: 'Henry David Thoreau', title: 'To live deliberately',
    who: 'The most famous sentence in Walden',
    src: TH,
    verses: [[1, 'I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived.']],
    nobody: '"Deliberately" is the whole thing. Not perfectly. On purpose.',
    close: 'Recovery is a lot like that: fewer things, chosen on purpose.',
    question: 'What is one essential thing you want to give your attention to today?',
  }),
  P({
    id: 'th-drummer', mark: '🥁', ref: 'Henry David Thoreau', title: 'A different drummer',
    who: 'On not keeping pace',
    src: TH,
    verses: [[1, 'If a man does not keep pace with his companions, perhaps it is because he hears a different drummer. Let him step to the music which he hears, however measured or far away.']],
    nobody: 'Everybody quotes the first sentence. The second one is the gift: permission to go at your own pace.',
    close: 'Your path doesn’t have to look like anyone else’s to be the right one.',
    question: 'Where are you comparing your pace to someone else’s?',
  }),
  P({
    id: 'wh-multitudes', mark: '🌌', ref: 'Walt Whitman', title: 'I contain multitudes',
    who: 'From Song of Myself',
    src: WH,
    verses: [[1, 'Do I contradict myself?\nVery well then I contradict myself,\n(I am large, I contain multitudes.)']],
    nobody: 'He doesn’t apologize. He shrugs. Being more than one thing isn’t a flaw to fix.',
    close: 'You can be struggling and growing on the same day.',
    question: 'What two things are true about you at the same time right now?',
  }),
  P({
    id: 'wh-road', mark: '🛣️', ref: 'Walt Whitman', title: 'The open road',
    who: 'The opening of Song of the Open Road',
    src: WH,
    verses: [
      [1, 'Afoot and light-hearted I take to the open road,\nHealthy, free, the world before me,\nThe long brown path before me leading wherever I choose.'],
      [2, 'Henceforth I ask not good-fortune, I myself am good-fortune,'],
    ],
    nobody: '"Afoot" — on foot. No shortcut, no ride. Just walking, and choosing the direction.',
    close: 'Every day you stay on your path, you’re walking it on foot.',
    question: 'Where does your road lead next — what are you walking toward?',
  }),
  P({
    id: 'dk-hope', mark: '🐦', ref: 'Emily Dickinson', title: 'The thing with feathers',
    who: 'A poem she never published while she was alive',
    src: DK,
    verses: [
      [1, 'Hope is the thing with feathers\nThat perches in the soul,\nAnd sings the tune without the words,\nAnd never stops at all,'],
      [2, 'And sweetest in the gale is heard;\nAnd sore must be the storm\nThat could abash the little bird\nThat kept so many warm.'],
      [3, 'I\'ve heard it in the chillest land,\nAnd on the strangest sea;\nYet, never, in extremity,\nIt asked a crumb of me.'],
    ],
    nobody: 'The last line is the one people skip: hope never asked anything of her. It just stayed.',
    close: 'You don’t have to earn hope. You only have to let it perch.',
    question: 'Where did you hear that little bird singing, even quietly, this week?',
  }),
  P({
    id: 'dk-heart', mark: '❤️‍🩹', ref: 'Emily Dickinson', title: 'If I can stop one heart',
    who: 'A short poem about why any of it matters',
    src: DK,
    verses: [[1, 'If I can stop one heart from breaking,\nI shall not live in vain;\nIf I can ease one life the aching,\nOr cool one pain,\nOr help one fainting robin\nUnto his nest again,\nI shall not live in vain.']],
    nobody: 'It’s a very small ask: one heart, one robin. Not the world.',
    close: 'Showing up for one person is enough. In this community, it’s everything.',
    question: 'Whose day could you make a little easier today?',
  }),
  P({
    id: 'al-circumstance', mark: '🪞', ref: 'James Allen', title: 'It reveals him to himself',
    who: 'From a small book on the power of thought',
    src: AL,
    verses: [[1, 'Circumstance does not make the man; it reveals him to himself.']],
    nobody: 'Hard seasons don’t only take from us. They show us what we’re made of.',
    close: 'You’ve already been revealed as someone who keeps going.',
    question: 'What has a hard season shown you about yourself?',
  }),
  P({
    id: 'al-corn', mark: '🌽', ref: 'James Allen', title: 'Nothing but corn from corn',
    who: 'On what we plant',
    src: AL,
    verses: [[1, 'Good thoughts and actions can never produce bad results; bad thoughts and actions can never produce good results. This is but saying that nothing can come from corn but corn, nothing from nettles but nettles.']],
    nobody: 'Gardeners don’t expect the harvest the day they plant. They just keep planting what they want to grow.',
    close: 'Today is a planting day.',
    question: 'What do you want to plant today that you’ll be glad to harvest later?',
  }),
  P({
    id: 'gb-pain', mark: '🍑', ref: 'Kahlil Gibran', title: 'The breaking of the shell',
    who: 'From The Prophet, on pain',
    src: GB,
    verses: [
      [1, 'Your pain is the breaking of the shell that encloses your understanding.'],
      [2, 'Even as the stone of the fruit must break, that its heart may stand in the sun, so must you know pain.'],
      [3, 'And could you keep your heart in wonder at the daily miracles of your life, your pain would not seem less wondrous than your joy;'],
      [4, 'And you would accept the seasons of your heart, even as you have always accepted the seasons that pass over your fields.'],
      [5, 'And you would watch with serenity through the winters of your grief.'],
    ],
    nobody: 'It doesn’t promise the pain will stop. It says the pain is opening something.',
    close: 'Winters end. Fields come back.',
    question: 'What season is your heart in right now?',
  }),
  P({
    id: 'gb-joy', mark: '🏺', ref: 'Kahlil Gibran', title: 'Joy and sorrow',
    who: 'From The Prophet',
    src: GB,
    verses: [
      [1, 'Your joy is your sorrow unmasked.'],
      [2, 'And the selfsame well from which your laughter rises was oftentimes filled with your tears.'],
      [3, 'And how else can it be?'],
      [4, 'The deeper that sorrow carves into your being, the more joy you can contain.'],
      [5, 'Is not the cup that holds your wine the very cup that was burned in the potter’s oven?'],
    ],
    nobody: 'The hard years aren’t wasted space. They carved room for something.',
    close: 'A lot of people in recovery say their joy got deeper, not smaller.',
    question: 'What can you feel now that you couldn’t feel before?',
  }),
  P({
    id: 'hk-water', mark: '💧', ref: 'Helen Keller', title: 'That living word',
    who: 'The day she first understood a word',
    src: HK,
    verses: [
      [1, 'We walked down the path to the well-house, attracted by the fragrance of the honeysuckle with which it was covered. Some one was drawing water and my teacher placed my hand under the spout. As the cool stream gushed over one hand she spelled into the other the word water, first slowly, then rapidly. I stood still, my whole attention fixed upon the motions of her fingers. Suddenly I felt a misty consciousness as of something forgotten--a thrill of returning thought; and somehow the mystery of language was revealed to me. I knew then that "w-a-t-e-r" meant the wonderful cool something that was flowing over my hand. That living word awakened my soul, gave it light, hope, joy, set it free! There were barriers still, it is true, but barriers that could in time be swept away.'],
    ],
    nobody: 'Her teacher had spelled words into her hand for weeks before this. Nothing seemed to land — until it all did, at once.',
    close: 'Keep showing up. Things can click all at once after a long time of nothing.',
    question: 'Who kept spelling into your hand until something clicked?',
  }),
];
