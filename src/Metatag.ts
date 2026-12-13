// The metatags blacklist rules support. Each one compiles its value once into a check over `PostData` that answers
// true, false, or `undefined` while a field it needs isn't known yet. They follow Danbooru's search metatags, except
// `uploaderid` (from Danbooru's old blacklists) and `upvote`/`downvote` (see below).

import type { Field, PostData } from './Post';
import type { RangeType } from './Range';
import { parseRange, rangeIncludes } from './Range';

export type Tri = boolean | undefined;

export interface Check {
  // The fields `match` reads; the unknown ones are fetched when it returns undefined.
  fields: readonly Field[];
  match: (post: PostData) => Tri;
}

type Compiler = (value: string) => Check;

// Apply `fn` to a known value; an unknown one stays unknown.
function known<T>(value: T | undefined, fn: (value: T) => boolean): Tri {
  return value === undefined ? undefined : fn(value);
}

function constant(result: boolean): Check {
  return { fields: [], match: () => result };
}

function flag(field: 'hasParent' | 'hasChildren' | 'isPending' | 'isFlagged' | 'isDeleted' | 'isBanned'): Check {
  return { fields: [field], match: post => post[field] };
}

function negate(check: Check): Check {
  return { fields: check.fields, match: post => known(check.match(post), result => !result) };
}

// A number from the post, checked against a range like `>5` or `1..10`.
function range(type: RangeType, fields: readonly Field[], get: (post: PostData) => number | null | undefined): Compiler {
  return (value) => {
    const parsed = parseRange(value, type);
    return { fields, match: post => known(get(post), actual => rangeIncludes(parsed, actual)) };
  };
}

type NumberField = { [K in Field]-?: NonNullable<PostData[K]> extends number ? K : never }[Field];

function count(field: NumberField): Compiler {
  return range('integer', [field], post => post[field]);
}

const RATINGS: Record<string, string[]> = {
  general: ['g'],
  sensitive: ['s'],
  questionable: ['q'],
  explicit: ['e'],
  safe: ['s'],
  nsfw: ['q', 'e'],
  sfw: ['g', 's'],
};

function rating(ratings: string[]): Check {
  return { fields: ['rating'], match: post => known(post.rating, rating => ratings.includes(rating)) };
}

function status(value: string): Check | undefined {
  switch (value) {
    case 'pending':
      return flag('isPending');
    case 'flagged':
      return flag('isFlagged');
    case 'deleted':
      return flag('isDeleted');
    case 'banned':
      return flag('isBanned');
    case 'active':
      return negate({
        fields: ['isPending', 'isFlagged', 'isDeleted'],
        match: post => or([post.isPending, post.isFlagged, post.isDeleted]),
      });
    default:
      return undefined;
  }
}

function or(values: Tri[]): Tri {
  if (values.includes(true)) {
    return true;
  }
  return values.includes(undefined) ? undefined : false;
}

function userName(name: string): string {
  return name.trim().toLowerCase().replaceAll(' ', '_');
}

export const METATAGS: Record<string, Compiler> = {
  id: range('integer', [], post => post.id),
  score: count('score'),
  upvotes: count('upScore'),
  downvotes: range('integer', ['downScore'], post => post.downScore === undefined ? undefined : Math.abs(post.downScore)),
  favcount: count('favCount'),
  tagcount: range('integer', [], post => post.tags.size),
  arttags: count('tagCountArtist'),
  copytags: count('tagCountCopyright'),
  chartags: count('tagCountCharacter'),
  gentags: count('tagCountGeneral'),
  metatags: count('tagCountMeta'),
  width: count('width'),
  height: count('height'),
  uploaderid: count('uploaderId'),
  age: range('age', ['createdAt'], post => post.createdAt),

  rating: value => rating(value.toLowerCase().split(',').map(s => s.charAt(0))),

  // `status:appealed`, `status:modqueue` and `status:unmoderated` need data that isn't in the post API.
  status: (value) => {
    const name = value.toLowerCase();
    return status(name) ?? constant(name === 'any' || name === 'all');
  },

  is: (value) => {
    const name = value.toLowerCase();
    if (name === 'parent') {
      return flag('hasChildren');
    }
    if (name === 'child') {
      return flag('hasParent');
    }
    if (name in RATINGS) {
      return rating(RATINGS[name]!);
    }
    return status(name) ?? constant(false);
  },

  has: (value) => {
    switch (value.toLowerCase()) {
      case 'parent':
        return flag('hasParent');
      case 'child':
      case 'children':
        return flag('hasChildren');
      default:
        return constant(false);
    }
  },

  parent: (value) => {
    const name = value.toLowerCase();
    if (name === 'none') {
      return negate(flag('hasParent'));
    }
    if (name === 'any') {
      return flag('hasParent');
    }
    if (/^\d+$/.test(name)) {
      // The parent itself matches too.
      const id = Number(name);
      return { fields: ['parentId'], match: post => post.id === id || known(post.parentId, parentId => parentId === id) };
    }
    return constant(false);
  },

  child: (value) => {
    switch (value.toLowerCase()) {
      case 'none':
        return negate(flag('hasChildren'));
      case 'any':
        return flag('hasChildren');
      default:
        return constant(false);
    }
  },

  user: (value) => {
    const name = userName(value);
    return { fields: ['uploaderName'], match: post => known(post.uploaderName, uploader => userName(uploader) === name) };
  },

  // Only the current user's votes, whatever the value is, like the post edit metatags `upvote:x` and `downvote:x`.
  upvote: () => ({ fields: ['vote'], match: post => known(post.vote, vote => vote === 1) }),
  downvote: () => ({ fields: ['vote'], match: post => known(post.vote, vote => vote === -1) }),
};

export const METATAG_NAMES: readonly string[] = Object.keys(METATAGS);

// `*` matches anything and `\*` a literal `*`; case-insensitive.
export function wildcardRegExp(pattern: string): RegExp {
  const source = pattern
    .split(/(\\\*|\*)/)
    .map(part => part === '*' ? '[\\s\\S]*' : part === '\\*' ? '\\*' : part.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&'))
    .join('');
  return new RegExp(`^${source}$`, 'i');
}
