import type { AST } from './AST';
import { Metatag } from './Metatag';
import { Post } from './Post';
import { QueryParser } from './QueryParser';

class Blacklist extends Danbooru.Blacklist {
  override apply() {
    this.rules = this.rules.map(rule => rule instanceof Rule ? rule : new Rule(this, rule.string));
    super.apply();
  }
}

class Rule extends Danbooru.Blacklist.Rule {
  ast: AST;

  constructor(blacklist: Blacklist, string: string) {
    super(blacklist, string);
    this.ast = QueryParser.parse(string, Metatag.NAMES);
  }

  override match(post: BlacklistPost) {
    return this.ast.match(new Post(post.post));
  }
}

Danbooru.Blacklist = Blacklist;
