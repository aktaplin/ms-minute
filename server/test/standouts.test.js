'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { pickStandouts } = require('../lib/standouts');

const line = (name, o = {}) => ({ name, atBats: 4, hits: 0, homeRuns: 0, rbi: 0, runs: 0, ...o });

test('a quiet night marks nobody', () => {
  assert.deepEqual(pickStandouts([line('A', { hits: 1 }), line('B', { hits: 2 }), line('C', { runs: 1 })]), []);
});

test('each qualifying trigger on its own marks a hitter', () => {
  assert.deepEqual(pickStandouts([line('HR', { homeRuns: 1, hits: 1 })]), ['HR']);
  assert.deepEqual(pickStandouts([line('RBI2', { rbi: 2, hits: 1 })]), ['RBI2']);
  assert.deepEqual(pickStandouts([line('H3', { hits: 3 })]), ['H3']);
  assert.deepEqual(pickStandouts([line('RunRbi', { runs: 1, rbi: 1, hits: 1 })]), ['RunRbi']);
});

test('a run or an RBI alone is not enough', () => {
  assert.deepEqual(pickStandouts([line('Run', { runs: 1, hits: 1 }), line('Rbi', { rbi: 1, hits: 1 })]), []);
});

test('caps at three, ranked by hits + 2·HR + RBI + runs', () => {
  const lineup = [
    line('Low', { hits: 3 }),                                   // 3
    line('Mid', { hits: 2, rbi: 2, runs: 1 }),                  // 5
    line('Top', { hits: 3, homeRuns: 1, rbi: 3, runs: 2 }),     // 10
    line('Hr', { hits: 1, homeRuns: 1, rbi: 2, runs: 1 }),      // 6
  ];
  assert.deepEqual(pickStandouts(lineup), ['Top', 'Hr', 'Mid']);
});

test('ties go to the earlier batting-order spot', () => {
  const lineup = [line('First', { homeRuns: 1, hits: 1 }), line('Second', { homeRuns: 1, hits: 1 })];
  assert.deepEqual(pickStandouts(lineup), ['First', 'Second']);
  assert.deepEqual(pickStandouts([lineup[1], lineup[0]]), ['Second', 'First']);
});

test('tolerates a missing lineup', () => {
  assert.deepEqual(pickStandouts(undefined), []);
  assert.deepEqual(pickStandouts([]), []);
});
