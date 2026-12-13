import type { PostData } from '../src/Post';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { compile } from '../src/Matcher';
import { METATAG_NAMES } from '../src/Metatag';
import { parseQuery } from '../src/QueryParser';
import { RangeParseError } from '../src/Range';

function rule(string: string) {
  return compile(parseQuery(string, METATAG_NAMES));
}

type PostInput = Omit<Partial<PostData>, 'tags'> & { tags?: string[] };

function post(data: PostInput = {}): PostData {
  const { tags = [], ...rest } = data;
  return { id: 1, ...rest, tags: new Set(tags) };
}

describe('tags', () => {
  it.each([
    ['a', ['a'], true],
    ['a', ['b'], false],
    ['a b', ['a'], false],
    ['a b', ['a', 'b'], true],
    ['a or b', ['b'], true],
    ['~a ~b c', ['a', 'c'], true],
    ['~a ~b c', ['c'], false],
    ['-a', ['b'], true],
    ['-(a b)', ['a'], true],
    ['*_(cosplay)', ['hatsune_miku_(cosplay)'], true],
    ['*_(cosplay)', ['cosplay'], false],
    ['A', ['a'], true],
    ['', ['a'], true],
    ['(a', ['a'], false],
  ])('%j on %j is %j', (string, tags, expected) => {
    expect(rule(string).match(post({ tags }))).toBe(expected);
  });
});

describe('unknown data', () => {
  it('is unknown only when the result depends on it', () => {
    const check = rule('a upvote:x');
    expect(check.match(post({ tags: ['b'] }))).toBe(false);
    expect(check.match(post({ tags: ['a'] }))).toBeUndefined();
    expect(check.missing(post({ tags: ['a'] }))).toEqual(['vote']);
    expect(check.match(post({ tags: ['a'], vote: 1 }))).toBe(true);
    expect(check.match(post({ tags: ['a'], vote: 0 }))).toBe(false);
  });

  it('stays unknown under negation', () => {
    const check = rule('-upvote:x');
    expect(check.match(post())).toBeUndefined();
    expect(check.match(post({ vote: 1 }))).toBe(false);
    expect(check.match(post({ vote: -1 }))).toBe(true);
  });

  it('is decided by a true branch of an or', () => {
    const check = rule('a or arttags:>2');
    expect(check.match(post({ tags: ['a'] }))).toBe(true);
    expect(check.match(post({ tags: ['b'] }))).toBeUndefined();
    expect(check.match(post({ tags: ['b'], tagCountArtist: 3 }))).toBe(true);
  });

  it('is missing the unknown fields of every undecided branch', () => {
    const check = rule('(gentags:<5 or chartags:0) -is:child');
    expect(check.missing(post())).toEqual(['tagCountGeneral', 'tagCountCharacter', 'hasParent']);
    expect(check.missing(post({ tagCountGeneral: 10 }))).toEqual(['tagCountCharacter', 'hasParent']);
    expect(check.missing(post({ hasParent: false }))).toEqual(['tagCountGeneral', 'tagCountCharacter']);
  });

  it('is not missing the fields of decided branches', () => {
    const check = rule('(chartags:>5 a) or age:<1d');
    expect(check.match(post({ tags: ['b'] }))).toBeUndefined();
    expect(check.missing(post({ tags: ['b'] }))).toEqual(['createdAt']);
    expect(check.missing(post({ tags: ['a'] }))).toEqual(['tagCountCharacter', 'createdAt']);
  });

  it('is missing only the unknown fields of a metatag', () => {
    expect(rule('status:active').missing(post({ isFlagged: false }))).toEqual(['isPending', 'isDeleted']);
  });
});

describe('metatags', () => {
  it.each<[string, PostInput, boolean | undefined]>([
    ['rating:e', { rating: 'e' }, true],
    ['rating:q,e', { rating: 's' }, false],
    ['rating:explicit', { rating: 'e' }, true],
    ['rating:e', {}, undefined],
    ['is:nsfw', { rating: 'q' }, true],
    ['is:sfw', { rating: 'q' }, false],
    ['score:<0', { score: -3 }, true],
    ['score:<0', { score: 0 }, false],
    ['downvotes:>2', { downScore: -3 }, true],
    ['upvotes:5..', { upScore: 4 }, false],
    ['favcount:0', { favCount: 0 }, true],
    ['arttags:0', { tagCountArtist: 0 }, true],
    ['copytags:>1', { tagCountCopyright: 2 }, true],
    ['chartags:>3', { tagCountCharacter: 2 }, false],
    ['gentags:<10', { tagCountGeneral: 9 }, true],
    ['metatags:0', { tagCountMeta: 1 }, false],
    ['width:<500', { width: 400 }, true],
    ['height:>=1000', { height: 999 }, false],
    ['uploaderid:5', { uploaderId: 5 }, true],
    ['user:Some_User', { uploaderName: 'some_user' }, true],
    ['user:other', { uploaderName: 'some_user' }, false],
    ['user:any', {}, undefined],
    ['status:pending', { isPending: true }, true],
    ['status:active', { isPending: false, isFlagged: false, isDeleted: false }, true],
    ['status:active', { isPending: false, isFlagged: true, isDeleted: false }, false],
    ['status:active', { isFlagged: true }, false],
    ['status:active', { isFlagged: false }, undefined],
    ['status:any', {}, true],
    ['status:modqueue', { isPending: true }, false],
    ['is:deleted', { isDeleted: true }, true],
    ['is:parent', { hasChildren: true }, true],
    ['is:child', { hasParent: false }, false],
    ['has:children', { hasChildren: false }, false],
    ['parent:none', { hasParent: false }, true],
    ['parent:any', { hasParent: true }, true],
    ['parent:1', {}, true],
    ['parent:2', { parentId: 2 }, true],
    ['parent:2', { parentId: null }, false],
    ['parent:2', {}, undefined],
    ['child:none', { hasChildren: true }, false],
    ['upvote:me', { vote: 1 }, true],
    ['upvote:anyone', { vote: -1 }, false],
    ['downvote:x', { vote: -1 }, true],
    ['tagcount:2', { tags: ['a', 'b'] }, true],
    ['id:1,3', {}, true],
  ])('%s on %j is %j', (string, data, expected) => {
    expect(rule(string).match(post(data))).toBe(expected);
  });

  it('rejects invalid ranges', () => {
    expect(() => rule('score:abc')).toThrow(RangeParseError);
  });

  it('treats unsupported metatags as tags', () => {
    expect(rule('pool:123').match(post({ tags: ['pool:123'] }))).toBe(true);
  });
});

describe('age', () => {
  const NOW = new Date(2026, 11, 13, 12, 0).getTime();
  const HOUR = 60 * 60 * 1000;

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('matches posts newer than a day', () => {
    const check = rule('age:<1d');
    expect(check.missing(post())).toEqual(['createdAt']);
    expect(check.match(post({ createdAt: NOW - 2 * HOUR }))).toBe(true);
    expect(check.match(post({ createdAt: NOW - 30 * HOUR }))).toBe(false);
    expect(check.match(post())).toBeUndefined();
  });

  it('combines with tag counts', () => {
    const check = rule('age:<1d gentags:<10');
    expect(check.match(post({ createdAt: NOW - 30 * HOUR }))).toBe(false);
    expect(check.match(post({ createdAt: NOW - 2 * HOUR, tagCountGeneral: 25 }))).toBe(false);
    expect(check.match(post({ createdAt: NOW - 2 * HOUR, tagCountGeneral: 5 }))).toBe(true);
  });
});
