/* ⛔ RETIRED 28 Dec 2026 — nothing imports this any more. The daily
   readings now come from reflections.js (Jesse: no multi-faith readings).
   Kept only because the web upload can't delete files; safe to remove. */
/* =====================================================================
   DAILY READINGS — INTERFAITH.  13 Dec 2026.

   Replaces the Bible-only rotation (Jesse, Dec 9: "What is your plan for
   interfaith engagement?"). Every passage is copied word for word from a
   public-domain translation, pulled from the Project Gutenberg plain-text
   file on 13 Dec 2026, and cited in `src`. The Bible passages are reused
   from texts.js (World English Bible, already checked on 26 Sept).

   ⚠️ DO NOT "MODERNISE" THE WORDING. These are quotations. Old spelling
   and "thee/thou" stay. The notes under each passage are ours and say so
   by sitting under "What nobody tells you".

   ⚠️ Language follows the Recovery Dialects chart: no "addict",
   "alcoholic" or "relapse" in our own words. "Return to use" if needed.
   ===================================================================== */
import { READINGS as BIBLE } from './texts';

const pick = (id, src) => ({ ...BIBLE.find((r) => r.id === id), src });
const WEB = 'Hebrew and Christian scripture · World English Bible · public domain';

export const READINGS = [
  {
    id: 'dh-thought',
    mark: '🛞',
    ref: 'Dhammapada 1–2',
    title: 'All that we are',
    who: 'The opening lines of a Buddhist collection of sayings',
    src: 'Buddhist · Dhammapada, tr. F. Max Müller (1881) · public domain',
    verses: [
      [1, 'All that we are is the result of what we have thought: it is founded on our thoughts, it is made up of our thoughts. If a man speaks or acts with an evil thought, pain follows him, as the wheel follows the foot of the ox that draws the carriage.'],
      [2, 'All that we are is the result of what we have thought: it is founded on our thoughts, it is made up of our thoughts. If a man speaks or acts with a pure thought, happiness follows him, like a shadow that never leaves him.'],
    ],
    nobody: 'The two verses are almost identical. Only one word changes, and it decides whether what follows you is a wheel or a shadow.',
    close: 'A wheel runs over you from behind. A shadow just keeps you company.',
    question: 'What thought has been following you around this week?',
  },
  {
    id: 'dh-hatred',
    mark: '🕊️',
    ref: 'Dhammapada 3–5',
    title: 'Hatred does not cease by hatred',
    who: 'On resentment',
    src: 'Buddhist · Dhammapada, tr. F. Max Müller (1881) · public domain',
    verses: [
      [3, '"He abused me, he beat me, he defeated me, he robbed me,"--in those who harbour such thoughts hatred will never cease.'],
      [4, '"He abused me, he beat me, he defeated me, he robbed me,"--in those who do not harbour such thoughts hatred will cease.'],
      [5, 'For hatred does not cease by hatred at any time: hatred ceases by love, this is an old rule.'],
    ],
    nobody: 'It never says the abuse did not happen. The list of harms is repeated, word for word. What changes is whether you keep carrying it.',
    close: 'Resentment is something a lot of people in recovery name as the heaviest thing they carry. This is a very old way of saying the same.',
    question: 'What would you be setting down, not excusing, if you let one of these go?',
  },
  {
    id: 'dh-island',
    mark: '🏝️',
    ref: 'Dhammapada 25',
    title: 'An island no flood can overwhelm',
    who: 'On building something that holds',
    src: 'Buddhist · Dhammapada, tr. F. Max Müller (1881) · public domain',
    verses: [
      [25, 'By rousing himself, by earnestness, by restraint and control, the wise man may make for himself an island which no flood can overwhelm.'],
    ],
    nobody: 'The island is made, not found. It is built one rousing at a time.',
    close: 'Floods still come. The island is the place to stand while they do.',
    question: 'What is one thing you did this week that added to your island?',
  },
  {
    id: 'dh-conquer',
    mark: '🛡️',
    ref: 'Dhammapada 103, 160',
    title: 'The greatest of conquerors',
    who: 'On the fight that counts',
    src: 'Buddhist · Dhammapada, tr. F. Max Müller (1881) · public domain',
    verses: [
      [103, 'If one man conquer in battle a thousand times thousand men, and if another conquer himself, he is the greatest of conquerors.'],
      [160, 'Self is the lord of self, who else could be the lord? With self well subdued, a man finds a lord such as few can find.'],
    ],
    nobody: 'A million soldiers on one side, one person on the other, and the single person wins the comparison.',
    close: 'Nobody else can do this part for you. That is also why nobody else gets to take it from you.',
    question: 'Where did you win a small one against yourself today?',
  },
  {
    id: 'tao-water',
    mark: '💧',
    ref: 'Tao Te Ching 8',
    title: 'Like water',
    who: 'A Taoist teaching on going low',
    src: 'Taoist · Tao Te Ching, tr. James Legge (1891) · public domain',
    verses: [
      [8, 'The highest excellence is like (that of) water.  The excellence of water appears in its benefiting all things, and in its occupying, without striving (to the contrary), the low place which all men dislike.  Hence (its way) is near to (that of) the Tao.'],
    ],
    nobody: 'Water goes to the low place everyone avoids, and that is the reason it is praised.',
    close: 'Hitting bottom is usually told as a failure. Here the low place is where water does its best work.',
    question: 'Where has a low place in your life turned out to be useful?',
  },
  {
    id: 'tao-knows',
    mark: '🪞',
    ref: 'Tao Te Ching 33',
    title: 'He who knows himself',
    who: 'On self-knowledge and enough',
    src: 'Taoist · Tao Te Ching, tr. James Legge (1891) · public domain',
    verses: [
      [33, 'He who knows other men is discerning; he who knows himself is intelligent.  He who overcomes others is strong; he who overcomes himself is mighty.  He who is satisfied with his lot is rich; he who goes on acting with energy has a (firm) will.'],
    ],
    nobody: 'Rich is defined as satisfied. Nothing about how much you have.',
    close: 'Four kinds of strength, and three of them point inward.',
    question: 'What do you have today that is enough?',
  },
  {
    id: 'tao-step',
    mark: '👣',
    ref: 'Tao Te Ching 64',
    title: 'A single step',
    who: 'The source of the famous line',
    src: 'Taoist · Tao Te Ching, tr. James Legge (1891) · public domain',
    verses: [
      [64, 'The tree which fills the arms grew from the tiniest sprout; the tower of nine storeys rose from a (small) heap of earth; the journey of a thousand li commenced with a single step.'],
    ],
    nobody: 'The step is the last of three pictures. The tree and the tower come first, and both are about something small that nobody noticed at the time.',
    close: 'One day at a time is a younger way of saying this.',
    question: 'What is the tiny sprout you are tending right now?',
  },
  {
    id: 'gita-self',
    mark: '🤝',
    ref: 'Bhagavad Gita 6',
    title: 'Soul is Self’s friend',
    who: 'Krishna to Arjuna, on being on your own side',
    src: 'Hindu · Bhagavad Gita (The Song Celestial), tr. Sir Edwin Arnold (1885) · public domain',
    verses: [
      [1, 'Let each man raise'],
      [2, 'The Self by Soul, not trample down his Self,'],
      [3, 'Since Soul that is Self’s friend may grow Self’s foe.'],
      [4, 'Soul is Self’s friend when Self doth rule o’er Self,'],
      [5, 'But Self turns enemy if Soul’s own self'],
      [6, 'Hates Self as not itself.'],
    ],
    nobody: 'The warning is not about weakness. It is about hating yourself, and it calls that the thing that turns a friend into an enemy.',
    close: 'Raise, not trample. Recovery that runs on self-hatred tends not to last.',
    question: 'How would you talk to yourself today if you were on your own side?',
  },
  {
    id: 'gita-bear',
    mark: '🌡️',
    ref: 'Bhagavad Gita 2',
    title: 'Brief and mutable',
    who: 'Krishna to a prince who has lost his nerve',
    src: 'Hindu · Bhagavad Gita (The Song Celestial), tr. Sir Edwin Arnold (1885) · public domain',
    verses: [
      [1, 'Thy sense-life, thrilling to the elements--'],
      [2, 'Bringing thee heat and cold, sorrows and joys,'],
      [3, '’Tis brief and mutable! Bear with it, Prince!'],
      [4, 'As the wise bear. The soul which is not moved,'],
      [5, 'The soul that with a strong and constant calm'],
      [6, 'Takes sorrow and takes joy indifferently,'],
      [7, 'Lives in the life undying!'],
    ],
    nobody: 'Arjuna has just collapsed in his chariot and refused to go on. This is said to someone at his lowest, not someone calm.',
    close: 'A craving is heat and cold too. Brief and changing. It rises and it passes.',
    question: 'What feeling are you sure will last forever that has passed before?',
  },
  {
    id: 'q-brightness',
    mark: '🌅',
    ref: 'Qur’an 93',
    title: 'The Brightness',
    who: 'Comfort in a season of despair',
    src: 'Muslim · The Koran, tr. J. M. Rodwell (1861) · public domain',
    verses: [
      [1, 'BY the noon-day BRIGHTNESS,'],
      [2, 'And by the night when it darkeneth!'],
      [3, 'Thy Lord hath not forsaken thee, neither hath he been displeased.'],
      [4, 'And surely the Future shall be better for thee than the Past,'],
      [5, 'And in the end shall thy Lord be bounteous to thee and thou be satisfied.'],
      [6, 'Did he not find thee an orphan and gave thee a home?'],
      [7, 'And found thee erring and guided thee,'],
      [8, 'And found thee needy and enriched thee.'],
    ],
    nobody: 'Rodwell’s own note says this group of suras comes from a time of deep anxiety and depression. It is reassurance spoken into a dark stretch.',
    close: 'It names both the noon and the night. Neither one is pretended away.',
    question: 'When were you found when you were lost?',
  },
  {
    id: 'q-ease',
    mark: '🎒',
    ref: 'Qur’an 94',
    title: 'Along with trouble cometh ease',
    who: 'Said twice on purpose',
    src: 'Muslim · The Koran, tr. J. M. Rodwell (1861) · public domain',
    verses: [
      [1, 'HAVE we not OPENED thine heart for thee?'],
      [2, 'And taken off from thee thy burden,'],
      [3, 'Which galled thy back?'],
      [4, 'And have we not raised thy name for thee?'],
      [5, 'Then verily along with trouble cometh ease.'],
      [6, 'Verily along with trouble cometh ease.'],
    ],
    nobody: 'Not after trouble. Along with it. Ease is described as arriving in the same hard season, not once it is over.',
    close: 'And it is said twice, the way you would say it to someone who did not believe it the first time.',
    question: 'What small ease is sitting inside a hard thing for you right now?',
  },
  {
    id: 'rumi-heart',
    mark: '🫀',
    ref: 'Rumi, Divan of Shams of Tabriz',
    title: 'I gazed into my own heart',
    who: 'A Sufi poet goes looking everywhere',
    src: 'Sufi · Jalalu’d-Din Rumi, tr. R. A. Nicholson, in F. Hadland Davis, The Persian Mystics (1920) · public domain',
    verses: [
      [1, 'Cross and Christians, from end to end,'],
      [2, 'I surveyed; He was not on the Cross.'],
      [3, 'I went to the idol-temple, to the ancient pagoda;'],
      [4, 'No trace was visible there.'],
      [5, 'I went to the mountains of Herāt and Candahār;'],
      [6, 'I looked; He was not in that hill-and-dale.'],
      [7, 'I gazed into my own heart;'],
      [8, 'There I saw Him; He was nowhere else.'],
    ],
    nobody: 'A Muslim mystic visits other faiths’ holy places, and the poem does not mock any of them. It just keeps travelling until it ends up inside.',
    close: 'Whatever you call it, a lot of people find their higher power closer than they were looking.',
    question: 'Where have you gone looking for something that turned out to be in you?',
  },
  {
    id: 'avot-now',
    mark: '⏳',
    ref: 'Pirke Avot 1:14',
    title: 'If not now, when?',
    who: 'Hillel, a Jewish teacher of the first century BCE',
    src: 'Jewish · Pirke Avot (Sayings of the Fathers), tr. Joseph I. Gorfinkle (1913) · public domain',
    verses: [
      [14, 'He used to say, "If I am not for myself, who will be for me?  But if I care for myself only, what am I?  And if not now, when?"'],
    ],
    nobody: 'Three questions, and they pull against each other on purpose: look after yourself, but not only yourself, and do not wait.',
    close: 'Self-care and service in one breath. Recovery needs both.',
    question: 'Which of the three questions is yours today?',
  },
  {
    id: 'avot-work',
    mark: '🧱',
    ref: 'Pirke Avot 2:21',
    title: 'Not thy duty to complete the work',
    who: 'Rabbi Tarfon',
    src: 'Jewish · Pirke Avot (Sayings of the Fathers), tr. Joseph I. Gorfinkle (1913) · public domain',
    verses: [
      [20, '"The day is short, the task is great, the laborers are sluggish, the reward is much, and the Master of the house is urgent."'],
      [21, 'He also used to say, "It is not thy duty to complete the work, but neither art thou free to desist from it."'],
    ],
    nobody: 'He admits the workers are sluggish. The saying is not for people with endless energy.',
    close: 'You do not have to finish recovery. You only have to not stop.',
    question: 'What part of the work is yours to do today, and what can you leave unfinished?',
  },
  {
    id: 'imit-trial',
    mark: '⛰️',
    ref: 'Imitation of Christ I.13',
    title: 'Of resisting temptation',
    who: 'A fifteenth-century monk on struggle',
    src: 'Christian · Thomas à Kempis, The Imitation of Christ, tr. William Benham · public domain',
    verses: [
      [1, 'So long as we live in the world, we cannot be without trouble and trial.'],
      [2, 'No man is so perfect in holiness that he hath never temptations, nor can we ever be wholly free from them.'],
      [3, 'Yet, notwithstanding, temptations turn greatly unto our profit, even though they be great and hard to bear; for through them we are humbled, purified, instructed.'],
    ],
    nobody: 'A monk who spent his life in a monastery says nobody gets free of temptation. Not even him.',
    close: 'A craving is not a sign you are failing. It is part of the road, and something can be learned from it.',
    question: 'What has a hard urge taught you about yourself?',
  },
  pick('micah', WEB),
  pick('seven', WEB),
  pick('pigs', WEB),
  pick('too-great', WEB),
  pick('young-faint', WEB),
];
