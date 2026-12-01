import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, clock, CODE, DIGITS, MEMORY_MS, MEMORY_QUESTIONS, newGame, QUESTION_SETS, readGame, ROUND_MS } from '../lib/game.ts';

test('a round starts at 25 minutes and can resume from browser storage', () => {
  const game = newGame('  Tiny Detectives  ', 'blue', 1000);
  assert.equal(game.name, 'Tiny Detectives');
  assert.equal(game.deadline, 1000 + ROUND_MS);
  assert.equal(clock(game.deadline - 1000), '25:00');
  assert.deepEqual(readGame(JSON.stringify(game)), game);
  assert.equal(readGame('{'), null);
  assert.equal(readGame(JSON.stringify({ ...game, question: -1 })), null);
  assert.equal(readGame(JSON.stringify({ ...game, stage: 9 })), null);
});

test('progress requires a correct answer before the deadline', () => {
  const game = newGame('Team', 'pink', 1000);
  assert.equal(advance(game, 'wrong', 2000), game);
  assert.equal(advance(game, 'baby bottle', game.deadline), game);
  assert.equal(advance(game, ' The BABY-bottle ', 2000).question, 1);
  assert.equal(clock(-1), '00:00');
});

test('all five puzzles can be solved and the chest requires the exact code', () => {
  let game = newGame('Team', 'pink', 1000);
  for (const [stage, questions] of QUESTION_SETS.entries()) {
    for (const question of questions) game = advance(game, question.answers[0], 2000);
    assert.equal(game.stage, stage + 1);
    assert.equal(game.question, 0);
  }
  assert.equal(advance(game, 'Bottle', 2000), game);
  game = { ...game, memoryUntil: 2000 + MEMORY_MS };
  assert.equal(advance(game, 'Bottle', game.memoryUntil - 1), game);
  for (const question of MEMORY_QUESTIONS) game = advance(game, question.answer, 2000 + MEMORY_MS);
  assert.equal(game.stage, 4);
  assert.equal(CODE, DIGITS.join(''));
  assert.equal(advance(game, '0000', 20000), game);
  assert.equal(advance(game, CODE.split('').join('-'), 20000), game);
  game = advance(game, CODE, 20000);
  assert.equal(game.stage, 5);
  assert.equal(game.solvedAt, 20000);
  assert.equal(advance(game, CODE, 25000), game);
});

test('each scramble contains exactly the letters of its answer', () => {
  const sort = value => value.replaceAll(' ', '').toLowerCase().split('').sort().join('');
  assert.equal(QUESTION_SETS[1].length, 5);
  for (const puzzle of QUESTION_SETS[1]) assert.equal(sort(puzzle.prompt), sort(puzzle.answers[0]));
});
