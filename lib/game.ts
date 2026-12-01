export type Side = 'pink' | 'blue';
export type Game = {
  name: string;
  side: Side;
  deadline: number;
  stage: number;
  question: number;
  memoryUntil: number;
  solvedAt: number;
};

export const SAVE_KEY = 'baby-mystery-game-v1';
export const ROUND_MS = 25 * 60_000;
export const MEMORY_MS = 15_000;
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
    { prompt: 'B I R C', answers: ['crib'], hint: 'A little bed with rails.' },
    { prompt: 'E S I O N E', answers: ['onesie'], hint: 'A one-piece outfit.' },
    { prompt: 'T L E T A R', answers: ['rattle'], hint: 'Shake it to make a sound.' },
    { prompt: 'L E R T S L O R', answers: ['stroller'], hint: 'Push it on a walk.' },
  ],
  [
    { prompt: 'I catch every drip, and I hang around a little neck. What am I?', answers: ['bib', 'baby bib'], hint: 'You put it on before feeding time.' },
    { prompt: 'I have no words, but I help soothe a baby who wants to suck. What am I?', answers: ['pacifier', 'dummy', 'soother', 'binky'], hint: 'Some families call it a binky.' },
    { prompt: 'I am soft and warm and wrap a sleepy baby up snug. What am I?', answers: ['blanket', 'baby blanket', 'swaddle', 'swaddle blanket'], hint: 'Think of a soft cover or wrap.' },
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
const QUESTION_COUNTS = [...QUESTION_SETS.map(set => set.length), MEMORY_QUESTIONS.length, 1];

export function newGame(name: string, side: Side, now: number): Game {
  return { name: name.trim().slice(0, 40), side, deadline: now + ROUND_MS, stage: 0, question: 0, memoryUntil: 0, solvedAt: 0 };
}

export function readGame(raw: string | null): Game | null {
  if (!raw) return null;
  try {
    const game = JSON.parse(raw) as Game | null;
    if (!game || typeof game.name !== 'string' || !game.name.trim() || game.name.length > 40 ||
      (game.side !== 'pink' && game.side !== 'blue') || !Number.isSafeInteger(game.deadline) ||
      !Number.isSafeInteger(game.stage) || game.stage < 0 || game.stage > TITLES.length ||
      !Number.isSafeInteger(game.question) || game.question < 0 ||
      game.question >= (QUESTION_COUNTS[game.stage] ?? 1) ||
      !Number.isSafeInteger(game.memoryUntil) || game.memoryUntil < 0 ||
      !Number.isSafeInteger(game.solvedAt) || game.solvedAt < 0 ||
      Boolean(game.solvedAt) !== (game.stage === TITLES.length)) return null;
    return game;
  } catch {
    return null;
  }
}

export function normalize(value: string) {
  return value.toLowerCase().replace(/^(?:\s*)(?:a |an |the )/, '').replace(/[^a-z0-9]/g, '');
}

export function advance(game: Game, answer: string, now: number): Game {
  if (game.solvedAt || now >= game.deadline) return game;
  const answers = game.stage === 4 ? [CODE] : game.stage === 3
    ? (game.memoryUntil && now >= game.memoryUntil ? [MEMORY_QUESTIONS[game.question].answer] : [])
    : QUESTION_SETS[game.stage][game.question].answers;
  const correct = game.stage === 4 ? answer.trim() === CODE : answers.some(value => normalize(value) === normalize(answer));
  if (!correct) return game;
  if (game.question + 1 < QUESTION_COUNTS[game.stage]) return { ...game, question: game.question + 1 };
  const stage = game.stage + 1;
  return { ...game, stage, question: 0, solvedAt: stage === TITLES.length ? now : 0 };
}

export function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
}
