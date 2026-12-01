import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODE, DIGITS, MEMORY_QUESTIONS, matchesAnswer, QUESTION_SETS } from '../lib/game.ts';
import { clock, remainingTime } from '../lib/party.ts';

test('the display uses the shared running deadline and frozen paused time', () => {
  assert.equal(clock(1500000), '25:00');
  assert.equal(clock(-1), '00:00');
  assert.equal(remainingTime({ deadline: new Date(2000).toISOString(), remaining_ms: 1500000 }, 1000), 1000);
  assert.equal(remainingTime({ deadline: new Date(2000).toISOString(), remaining_ms: 1500000 }, 2001), 0);
  assert.equal(remainingTime({ deadline: null, remaining_ms: 800 }, 9000), 800);
});

test('text validation accepts aliases only for the current clue', () => {
  assert.equal(matchesAnswer(0, 0, ' The BABY-bottle ', false), true);
  assert.equal(matchesAnswer(0, 0, 'rubber duck', false), false);
  assert.equal(matchesAnswer(0, 1, 'rubber duck', false), true);
  assert.equal(matchesAnswer(0, 0, CODE, false), false);
});

test('memory answers require study and the chest code must have four exact digits', () => {
  assert.equal(matchesAnswer(3, 0, 'Bottle', false), false);
  for (const [index, question] of MEMORY_QUESTIONS.entries()) {
    assert.equal(matchesAnswer(3, index, question.answer, true), true);
  }
  assert.equal(CODE, DIGITS.join(''));
  assert.equal(matchesAnswer(4, 0, '0000', true), false);
  assert.equal(matchesAnswer(4, 0, CODE.split('').join('-'), true), false);
  assert.equal(matchesAnswer(4, 0, CODE, true), true);
});

test('each scramble contains exactly the letters of its answer', () => {
  const sort = value => value.replaceAll(' ', '').toLowerCase().split('').sort().join('');
  assert.equal(QUESTION_SETS[1].length, 5);
  for (const puzzle of QUESTION_SETS[1]) assert.equal(sort(puzzle.prompt), sort(puzzle.answers[0]));
});
