import type { AST } from './AST';
import { Metatag } from './Metatag';
import { Post } from './Post';
import { QueryParser } from './QueryParser';

const asts = new Map<string, AST>();

Danbooru.Blacklist.Rule.prototype.match = function (this: BlacklistRule, post: BlacklistPost): boolean {
  let ast = asts.get(this.string);
  if (ast === undefined) {
    ast = QueryParser.parse(this.string, Metatag.NAMES);
    asts.set(this.string, ast);
  }
  return ast.match(new Post(post.post));
};
