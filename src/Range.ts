// Ranges in metatag values, like `score:>5`, `score:1..10`, `score:1,2,5..` or `age:<1d`, following Danbooru's
// RangeParser (app/logical/range_parser.rb) for integers and ages. Ages are parsed into epoch milliseconds.

export type RangeType = 'integer' | 'age';

export type Range
  = | { op: 'eq' | 'not_eq'; value: number | null }
    | { op: 'lt' | 'lteq' | 'gt' | 'gteq'; value: number }
    | { op: 'between'; min: number; max: number; exclusive: boolean }
    | { op: 'in'; values: number[] }
    | { op: 'union'; ranges: Range[] };

export class RangeParseError extends Error {}

// The maximum number of items in a list (e.g. `1,2,3` or `>5,<3`).
const MAX_ITEMS = 1000;

export function parseRange(string: string, type: RangeType = 'integer'): Range {
  const range = parse(string, type);
  return type === 'age' ? reverse(range) : range;
}

// Reversed bounds are swapped, so `6..4` is `4..6`.
function between(a: number, b: number, exclusive: boolean): Range {
  return { op: 'between', min: Math.min(a, b), max: Math.max(a, b), exclusive };
}

// Split `A...B` or `A..B` at the first separator, if there's something on both sides.
function bounds(string: string, separator: string): [string, string] | null {
  const index = string.indexOf(separator);
  if (index <= 0 || index + separator.length >= string.length) {
    return null;
  }
  return [string.slice(0, index), string.slice(index + separator.length)];
}

// The other forms of a single range, tried in order, with what to make of their parsed values.
const FORMS: [RegExp, (values: number[]) => Range][] = [
  [/^(?:<=|\.\.)(.+)$/, ([value]) => ({ op: 'lteq', value: value! })],
  [/^<(.+)$/, ([value]) => ({ op: 'lt', value: value! })],
  [/^(?:>=(.+)|(.+)\.\.)$/, ([value]) => ({ op: 'gteq', value: value! })],
  [/^>(.+)$/, ([value]) => ({ op: 'gt', value: value! })],
];

function parse(string: string, type: RangeType): Range {
  if (/[, ]/.test(string)) {
    if (/<|>|\.\./.test(string) || type === 'age') {
      return { op: 'union', ranges: items(string).map(item => parseRange(item, type)) };
    }
    return { op: 'in', values: items(string).map(item => parseValue(item, type)) };
  }

  for (const [separator, exclusive] of [['...', true], ['..', false]] as const) {
    const pair = bounds(string, separator);
    if (pair !== null) {
      return between(parseValue(pair[0], type), parseValue(pair[1], type), exclusive);
    }
  }

  for (const [pattern, build] of FORMS) {
    const match = pattern.exec(string);
    if (match !== null) {
      return build(match.slice(1).filter(group => group !== undefined).map(group => parseValue(group, type)));
    }
  }

  if (string === 'any') {
    return { op: 'not_eq', value: null };
  }
  if (string === 'none') {
    return { op: 'eq', value: null };
  }
  if (type === 'age') {
    // The whole day that long ago.
    const start = new Date(parseValue(string, type));
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { op: 'between', min: start.getTime(), max: end.getTime(), exclusive: true };
  }
  return { op: 'eq', value: parseValue(string, type) };
}

function items(string: string): string[] {
  const items = string.split(/[, ]+/).filter(Boolean);
  if (items.length > MAX_ITEMS) {
    throw new RangeParseError(`too many items (max: ${MAX_ITEMS})`);
  }
  return items;
}

// Ages count backwards from now: `age:<1d` means created after one day ago.
function reverse(range: Range): Range {
  switch (range.op) {
    case 'lt':
      return { op: 'gt', value: range.value };
    case 'lteq':
      return { op: 'gteq', value: range.value };
    case 'gt':
      return { op: 'lt', value: range.value };
    case 'gteq':
      return { op: 'lteq', value: range.value };
    case 'eq':
    case 'not_eq':
    case 'between':
    case 'in':
    case 'union':
      return range;
  }
}

function parseValue(string: string, type: RangeType): number {
  if (type === 'age') {
    return Date.now() - parseDuration(string);
  }
  if (!/^[+-]?\d+$/.test(string.trim())) {
    throw new RangeParseError(`${string} is not a valid integer`);
  }
  return Number(string);
}

const DAY = 24 * 60 * 60 * 1000;

// Units from largest to smallest, with the abbreviations Danbooru accepts besides unambiguous prefixes.
const DURATION_UNITS: [name: string, ms: number, abbreviations: string[]][] = [
  ['years', 365.25 * DAY, ['yr']],
  ['months', (365.25 * DAY) / 12, []],
  ['weeks', 7 * DAY, ['wk']],
  ['days', DAY, []],
  ['hours', 60 * 60 * 1000, ['hr']],
  ['minutes', 60 * 1000, ['m']],
  ['seconds', 1000, []],
];

function durationUnit(abbreviation: string): number {
  const unit = abbreviation.toLowerCase();
  const exact = DURATION_UNITS.findIndex(([, , abbreviations]) => abbreviations.includes(unit));
  if (exact !== -1) {
    return exact;
  }
  const prefixed = DURATION_UNITS.flatMap(([name], index) => name.startsWith(unit) ? [index] : []);
  return prefixed.length === 1 ? prefixed[0]! : -1;
}

// Parse a duration like `1d`, `2 weeks` or `1y6mo` into milliseconds. Units go from largest to smallest; a number
// without a unit is seconds.
export function parseDuration(string: string): number {
  const part = /(\d*\.?\d+)\s*([a-z]*)\s*/iy;
  let pos = 0;
  let total = 0;
  let lastUnit = -1;

  while (pos < string.length || pos === 0) {
    part.lastIndex = pos;
    const match = part.exec(string);
    const unit = match === null ? -1 : durationUnit(match[2] === '' ? 'seconds' : match[2]!);
    if (match === null || unit <= lastUnit) {
      throw new RangeParseError(`${string} is not a valid duration`);
    }

    total += Number(match[1]) * DURATION_UNITS[unit]![1];
    lastUnit = unit;
    pos += match[0].length;
  }
  return total;
}

// Whether a range includes a value. `null` means the attribute is empty, which only `none` (and `any`'s negation)
// match.
export function rangeIncludes(range: Range, value: number | null): boolean {
  switch (range.op) {
    case 'eq':
      return value === range.value;
    case 'not_eq':
      return value !== range.value;
    case 'union':
      return range.ranges.some(inner => rangeIncludes(inner, value));
    case 'in':
      return value !== null && range.values.includes(value);
    case 'lt':
      return value !== null && value < range.value;
    case 'lteq':
      return value !== null && value <= range.value;
    case 'gt':
      return value !== null && value > range.value;
    case 'gteq':
      return value !== null && value >= range.value;
    case 'between':
      return value !== null && range.min <= value && (range.exclusive ? value < range.max : value <= range.max);
  }
}
