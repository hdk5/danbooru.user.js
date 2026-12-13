/* eslint-disable test/prefer-lowercase-title */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parseDuration, parseRange, rangeIncludes, RangeParseError } from '../src/Range';

it.each(['1,2,', ',1,,2', '1, 2'])('RangeIn ignores empty items (%s)', (expr) => {
  const range = parseRange(expr);
  expect(rangeIncludes(range, 0)).toBeFalsy();
  expect(rangeIncludes(range, 1)).toBeTruthy();
  expect(rangeIncludes(range, 2)).toBeTruthy();
  expect(rangeIncludes(range, 3)).toBeFalsy();
});

it('RangeEq', () => {
  const range = parseRange('5');
  expect(rangeIncludes(range, 4)).toBeFalsy();
  expect(rangeIncludes(range, 5)).toBeTruthy();
  expect(rangeIncludes(range, 6)).toBeFalsy();
});

it('RangeGt (>)', () => {
  const range = parseRange('>5');
  expect(rangeIncludes(range, 4)).toBeFalsy();
  expect(rangeIncludes(range, 5)).toBeFalsy();
  expect(rangeIncludes(range, 6)).toBeTruthy();
});

it('RangeGtEq (>=)', () => {
  const range = parseRange('>=5');
  expect(rangeIncludes(range, 4)).toBeFalsy();
  expect(rangeIncludes(range, 5)).toBeTruthy();
  expect(rangeIncludes(range, 6)).toBeTruthy();
});

it('RangeLt (<)', () => {
  const range = parseRange('<5');
  expect(rangeIncludes(range, 4)).toBeTruthy();
  expect(rangeIncludes(range, 5)).toBeFalsy();
  expect(rangeIncludes(range, 6)).toBeFalsy();
});

it('RangeLtEq (<=)', () => {
  const range = parseRange('<=5');
  expect(rangeIncludes(range, 4)).toBeTruthy();
  expect(rangeIncludes(range, 5)).toBeTruthy();
  expect(rangeIncludes(range, 6)).toBeFalsy();
});

it('RangeLtEq (..)', () => {
  const range = parseRange('..5');
  expect(rangeIncludes(range, 4)).toBeTruthy();
  expect(rangeIncludes(range, 5)).toBeTruthy();
  expect(rangeIncludes(range, 6)).toBeFalsy();
});

it('RangeGtEq (..)', () => {
  const range = parseRange('5..');
  expect(rangeIncludes(range, 4)).toBeFalsy();
  expect(rangeIncludes(range, 5)).toBeTruthy();
  expect(rangeIncludes(range, 6)).toBeTruthy();
});

it('RangeInclusive (..)', () => {
  const range = parseRange('4..6');
  expect(rangeIncludes(range, 3)).toBeFalsy();
  expect(rangeIncludes(range, 4)).toBeTruthy();
  expect(rangeIncludes(range, 5)).toBeTruthy();
  expect(rangeIncludes(range, 6)).toBeTruthy();
  expect(rangeIncludes(range, 7)).toBeFalsy();
});

it('RangeInclusive (..) reversed', () => {
  const range = parseRange('6..4');
  expect(rangeIncludes(range, 3)).toBeFalsy();
  expect(rangeIncludes(range, 4)).toBeTruthy();
  expect(rangeIncludes(range, 5)).toBeTruthy();
  expect(rangeIncludes(range, 6)).toBeTruthy();
  expect(rangeIncludes(range, 7)).toBeFalsy();
});

it('RangeExclusive (...)', () => {
  const range = parseRange('4...6');
  expect(rangeIncludes(range, 3)).toBeFalsy();
  expect(rangeIncludes(range, 4)).toBeTruthy();
  expect(rangeIncludes(range, 5)).toBeTruthy();
  expect(rangeIncludes(range, 6)).toBeFalsy();
  expect(rangeIncludes(range, 7)).toBeFalsy();
});

it('RangeIn (,)', () => {
  const range = parseRange('3,5,7');
  expect(rangeIncludes(range, 2)).toBeFalsy();
  expect(rangeIncludes(range, 3)).toBeTruthy();
  expect(rangeIncludes(range, 4)).toBeFalsy();
  expect(rangeIncludes(range, 5)).toBeTruthy();
  expect(rangeIncludes(range, 6)).toBeFalsy();
  expect(rangeIncludes(range, 7)).toBeTruthy();
  expect(rangeIncludes(range, 8)).toBeFalsy();
});

it('RangeUnion (,)', () => {
  const range = parseRange('3,5..7');
  expect(rangeIncludes(range, 2)).toBeFalsy();
  expect(rangeIncludes(range, 3)).toBeTruthy();
  expect(rangeIncludes(range, 4)).toBeFalsy();
  expect(rangeIncludes(range, 5)).toBeTruthy();
  expect(rangeIncludes(range, 6)).toBeTruthy();
  expect(rangeIncludes(range, 7)).toBeTruthy();
  expect(rangeIncludes(range, 8)).toBeFalsy();
});

it('RangeAny and RangeNone', () => {
  expect(rangeIncludes(parseRange('any'), 0)).toBeTruthy();
  expect(rangeIncludes(parseRange('any'), null)).toBeFalsy();
  expect(rangeIncludes(parseRange('none'), 0)).toBeFalsy();
  expect(rangeIncludes(parseRange('none'), null)).toBeTruthy();
  expect(rangeIncludes(parseRange('>5'), null)).toBeFalsy();
});

it.each(['abc', '5abc', '1.5', '>', '1..x'])('rejects invalid integers (%s)', (expr) => {
  expect(() => parseRange(expr)).toThrow(RangeParseError);
});

it.each([
  ['1d', 24 * 60 * 60 * 1000],
  ['2 weeks', 14 * 24 * 60 * 60 * 1000],
  ['90m', 90 * 60 * 1000],
  ['1h30min', 90 * 60 * 1000],
  ['45', 45 * 1000],
  ['1mo', (365.25 / 12) * 24 * 60 * 60 * 1000],
  ['1yr6mo', 1.5 * 365.25 * 24 * 60 * 60 * 1000],
])('parseDuration(%s)', (expr, ms) => {
  expect(parseDuration(expr)).toBeCloseTo(ms);
});

it.each(['', 'd', '1x', '1m1h'])('parseDuration rejects %j', (expr) => {
  expect(() => parseDuration(expr)).toThrow(RangeParseError);
});

const NOW = new Date(2026, 11, 13, 12, 0).getTime();
const HOUR = 60 * 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

it('RangeAge (<)', () => {
  // newer than one day
  const range = parseRange('<1d', 'age');
  expect(rangeIncludes(range, NOW - HOUR)).toBeTruthy();
  expect(rangeIncludes(range, NOW - 25 * HOUR)).toBeFalsy();
});

it('RangeAge (>)', () => {
  // older than one week
  const range = parseRange('>1w', 'age');
  expect(rangeIncludes(range, NOW - 6 * 24 * HOUR)).toBeFalsy();
  expect(rangeIncludes(range, NOW - 8 * 24 * HOUR)).toBeTruthy();
});

it('RangeAge (..)', () => {
  const range = parseRange('2d..1d', 'age');
  expect(rangeIncludes(range, NOW - 12 * HOUR)).toBeFalsy();
  expect(rangeIncludes(range, NOW - 36 * HOUR)).toBeTruthy();
  expect(rangeIncludes(range, NOW - 60 * HOUR)).toBeFalsy();
});

it('RangeAge (single day)', () => {
  // any time on the day two days ago
  const range = parseRange('2d', 'age');
  expect(rangeIncludes(range, new Date(2026, 11, 11, 0, 30).getTime())).toBeTruthy();
  expect(rangeIncludes(range, new Date(2026, 11, 11, 23, 30).getTime())).toBeTruthy();
  expect(rangeIncludes(range, new Date(2026, 11, 12, 0, 30).getTime())).toBeFalsy();
});
