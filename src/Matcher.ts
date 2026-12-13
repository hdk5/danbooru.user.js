// Compile a parsed blacklist rule into a matcher over `PostData`. Matching is three-valued: `undefined` means the
// result depends on data that isn't known yet. `and` is false as soon as one side is false, and `or` is true as soon
// as one side is true, so a rule like `tag upvote:x` needs no vote when the post doesn't have `tag`.

import type { AST } from './AST';
import type { Tri } from './Metatag';
import type { Field, PostData } from './Post';
import { METATAGS, wildcardRegExp } from './Metatag';

export interface Matcher {
  match: (post: PostData) => Tri;
  // The unknown fields that an undecided `match` waits on. Only parts that are still undecided count: in
  // `(chartags:>5 tag) or age:<1d` on a post without `tag`, only the age is missing.
  missing: (post: PostData) => Field[];
}

export function compile(ast: AST): Matcher {
  switch (ast.type) {
    case 'all':
      return { match: () => true, missing: () => [] };
    case 'none':
      return { match: () => false, missing: () => [] };
    case 'tag': {
      const { name } = ast;
      return { match: post => post.tags.has(name), missing: () => [] };
    }
    case 'wildcard': {
      const regex = wildcardRegExp(ast.name);
      return { match: post => [...post.tags].some(tag => regex.test(tag)), missing: () => [] };
    }
    case 'metatag': {
      const compiler = METATAGS[ast.name];
      if (compiler === undefined) {
        return { match: () => false, missing: () => [] };
      }
      const { fields, match } = compiler(ast.value);
      return { match, missing: post => fields.filter(field => post[field] === undefined) };
    }
    case 'not':
    case 'opt': {
      // `~` only appears in an unnormalized AST, where on its own it means the same as its child.
      const child = compile(ast.child);
      if (ast.type === 'opt') {
        return child;
      }
      return { match: post => negate(child.match(post)), missing: child.missing };
    }
    case 'and':
    case 'or': {
      const children = ast.children.map(compile);
      const decisive = ast.type === 'or';

      return {
        match: (post) => {
          let result: Tri = !decisive;
          for (const child of children) {
            const value = child.match(post);
            if (value === decisive) {
              return decisive;
            }
            if (value === undefined) {
              result = undefined;
            }
          }
          return result;
        },
        missing: post => [...new Set(children.filter(child => child.match(post) === undefined).flatMap(child => child.missing(post)))],
      };
    }
  }
}

function negate(value: Tri): Tri {
  return value === undefined ? undefined : !value;
}
