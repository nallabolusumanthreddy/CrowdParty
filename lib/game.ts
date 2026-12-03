export const DIGITS = ['4', '7', '2', '9'];
export const CODE = DIGITS.join('');
export const TITLES = ['Baby Emoji Decoder', 'Baby Word Scramble', 'Baby Object Riddles', 'Picture Memory', 'Secret Number Puzzle'];

export const QUESTION_SETS = [
  [
    { prompt: '👶 🍼', answers: ['baby bottle', 'bottle', 'feeding bottle'], hint: 'It holds milk for the baby.' },
    { prompt: '🦆 🛁', answers: ['rubber duck', 'rubber ducky', 'bath duck', 'duck', 'ducky'], hint: 'A squeaky bath-time friend.' },
    { prompt: '🧸 ❤️', answers: ['teddy bear', 'teddy', 'stuffed bear'], hint: 'This cuddly bear is often a first toy.' },
    { prompt: '👶 🚗 💺', answers: ['car seat', 'baby car seat', 'infant car seat'], hint: 'A special seat for traveling safely.' },
  ],
  [
    { prompt: 'P R A D I E', answers: ['diaper'], hint: 'You change this several times a day.' },
    { prompt: 'R B C I', answers: ['crib'], hint: 'A little bed with rails.' },
    { prompt: 'E S I O N E', answers: ['onesie'], hint: 'A one-piece outfit.' },
    { prompt: 'T A L R E T', answers: ['rattle'], hint: 'Shake it to make a sound.' },
    { prompt: 'L E R T S L O R', answers: ['stroller'], hint: 'Push it on a walk.' },
  ],
  [
    { prompt: 'I take the spills so the outfit stays clean. I come off when the spoon goes away. What am I?', answers: ['bib', 'baby bib'], hint: 'It fastens around the baby’s neck before feeding.' },
    { prompt: 'I have no words, but I help soothe a baby who wants to suck. What am I?', answers: ['pacifier', 'dummy', 'soother', 'binky'], hint: 'Some families call it a binky.' },
    { prompt: 'I start out flat, but a few folds turn me into a cozy little bundle. What am I?', answers: ['blanket', 'baby blanket', 'swaddle', 'swaddle blanket'], hint: 'Think of a soft wrap for a sleepy baby.' },
  ],
];

export const PICTURES = [
  { icon: '🧸', label: 'Teddy bear' }, { icon: '🍼', label: 'Bottle' }, { icon: '🦆', label: 'Duck' },
  { icon: '🌙', label: 'Moon' }, { icon: '🧦', label: 'Socks' }, { icon: '⭐', label: 'Star' },
];
export const MEMORY_QUESTIONS = [
  { prompt: 'Which picture was in the top middle?', answer: 'Bottle' },
  { prompt: 'Which picture was in the bottom left?', answer: 'Moon' },
  { prompt: 'Which picture was in the bottom right?', answer: 'Star' },
];
function normalize(value: string) {
  return value.toLowerCase().replace(/^(?:\s*)(?:a |an |the )/, '').replace(/[^a-z0-9]/g, '');
}

export function matchesAnswer(stage: number, question: number, answer: string, studied: boolean) {
  if (stage === 4) return answer.trim() === CODE;
  const answers = stage === 3 ? (studied ? [MEMORY_QUESTIONS[question].answer] : [])
    : QUESTION_SETS[stage][question].answers;
  return answers.some(value => normalize(value) === normalize(answer));
}
