// A parser for blacklist rules, following Danbooru's PostQuery::Parser (app/logical/post_query/parser.rb), without
// the limits that protect the server and the parts only searches need.
//
// root          = or_clause [root]
// or_clause     = and_clause ("or" and_clause)*
// and_clause    = factor_list ("and" factor_list)*
// factor_list   = factor [factor_list]
// factor        = "-" expr | "~" expr | expr
// expr          = "(" or_clause ")" | term
// term          = tag | metatag | wildcard

import type { AST } from './AST';
import * as A from './AST';

const PERMITTED_UNBALANCED_TAGS: readonly string[] = [':)', ':(', ';)', ';(', '>:)', '>:('];

// Ruby's [[:space:]]: Unicode White_Space. JS's \s lacks U+0085 and has U+FEFF.
const S = '\\t\\n\\v\\f\\r \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';

function re(source: string, flags = ''): RegExp {
  return new RegExp(source, `${flags}uy`);
}

const SPACE = re(`[${S}]*`);
const OR = re(`or[${S}]+`, 'i');
const AND = re(`and[${S}]+`, 'i');
// ASCII only: with /i, characters that case-fold to ASCII letters would match too (e.g. 'ſ' and 's').
const METATAG_NAME = re('([a-zA-Z0-9_]+):');
const DOUBLE_QUOTED = re('(?:[^"\\\\]|\\\\[^\\n])*');
const SINGLE_QUOTED = re('(?:[^\'\\\\]|\\\\[^\\n])*');
const UNQUOTED = re(`(?:\\\\[${S}]|[^${S}])*`);
const ESCAPED_SPACE = new RegExp(`\\\\[${S}]`, 'gu');
const WILDCARD = re(`(?=[^${S}]*\\*)[^${S})~-][^${S}]*`);
const TAG = re(`[^${S})~-][^${S}]*`);

class ParseError extends Error {}

const FAILURE = Symbol('failure');

class Parser {
  private pos = 0;
  private unclosedParens = 0;

  constructor(
    private readonly input: string,
    private readonly metatags: readonly string[],
  ) {}

  parse(): AST {
    const ast = this.root();
    if (!this.eos()) {
      throw new ParseError(`Unexpected EOS (rest: '${this.input.slice(this.pos)}')`);
    }
    if (this.unclosedParens !== 0) {
      throw new ParseError(`Unclosed parentheses (${this.unclosedParens})`);
    }
    return ast;
  }

  // root = or_clause [root]
  private root(): AST {
    const a = this.zeroOrMore(() => this.orClause());
    this.space();

    if (a.length === 0) {
      return A.all();
    }
    return a.length === 1 ? a[0]! : A.and(...a);
  }

  // or_clause = and_clause ("or" and_clause)*
  private orClause(): AST {
    const terms = [this.andClause()];
    for (;;) {
      this.space();
      if (this.accept(OR) === null) {
        break;
      }
      terms.push(this.andClause());
    }
    return terms.length === 1 ? terms[0]! : A.or(...terms);
  }

  // and_clause = factor_list ("and" factor_list)*
  private andClause(): AST {
    const terms = [this.factorList()];
    for (;;) {
      this.space();
      if (this.accept(AND) === null) {
        break;
      }
      terms.push(this.factorList());
    }
    return terms.length === 1 ? terms[0]! : A.and(...terms);
  }

  // factor_list = factor [factor_list]
  private factorList(): AST {
    const first = this.factor();
    return A.and(first, ...this.zeroOrMore(() => this.factor()));
  }

  // factor = "-" expr | "~" expr | expr
  private factor(): AST {
    this.space();
    if (this.accept('-') !== null) {
      return A.not(this.expr());
    }
    if (this.accept('~') !== null) {
      return A.opt(this.expr());
    }
    return this.expr();
  }

  // expr = "(" or_clause ")" | term
  private expr(): AST {
    this.space();
    if (this.accept('(') === null) {
      return this.term();
    }

    this.unclosedParens++;
    const a = this.orClause();
    this.expect(')');
    this.unclosedParens--;
    return a;
  }

  // term = tag | metatag | wildcard
  private term(): AST {
    return this.oneOf([() => this.tag(), () => this.metatag(), () => this.wildcard()]);
  }

  // metatag = metatag_name ":" quoted_string
  private metatag(): AST {
    const name = this.expect(METATAG_NAME).slice(0, -1);
    if (!this.isMetatag(name)) {
      throw new ParseError(`Unknown metatag: ${name}`);
    }
    return A.metatag(name, this.quotedString());
  }

  private quotedString(): string {
    if (this.accept('"') !== null) {
      // Unescape quotes, but leave other backslash escapes (e.g. \*) alone.
      const a = this.accept(DOUBLE_QUOTED)!.replaceAll('\\"', '"');
      this.expect('"');
      return a;
    }
    if (this.accept('\'') !== null) {
      const a = this.accept(SINGLE_QUOTED)!.replaceAll('\\\'', '\'');
      this.expect('\'');
      return a;
    }
    // Unescape escaped spaces.
    return this.string(UNQUOTED).replace(ESCAPED_SPACE, ' ');
  }

  // A wildcard contains a '*' and begins with a character other than a space, ')', '~' or '-'.
  private wildcard(): AST {
    const t = this.string(WILDCARD, true);
    if (this.startsWithMetatag(t)) {
      throw new ParseError(`Invalid tag name: ${t}`);
    }
    this.space();
    return A.wildcard(t);
  }

  // A tag begins with a character other than a space, ')', '~' or '-'.
  private tag(): AST {
    const t = this.string(TAG, true);
    if (['and', 'or'].includes(t.toLowerCase()) || t.includes('*') || this.startsWithMetatag(t)) {
      throw new ParseError(`Invalid tag name: ${t}`);
    }
    this.space();
    return A.tag(t);
  }

  private string(pattern: RegExp, skipBalancedParens = false): string {
    let str = this.expect(pattern);

    // Put back any trailing right parens that close a group instead of being part of the string.
    let n = this.unclosedParens;
    while (n > 0 && str.endsWith(')')) {
      if (skipBalancedParens && (hasBalancedParens(str) || PERMITTED_UNBALANCED_TAGS.includes(str))) {
        break;
      }
      str = str.slice(0, -1);
      this.pos--;
      n--;
    }
    return str;
  }

  private space(): void {
    this.expect(SPACE);
  }

  private isMetatag(name: string): boolean {
    return this.metatags.includes(name.toLowerCase());
  }

  private startsWithMetatag(str: string): boolean {
    METATAG_NAME.lastIndex = 0;
    const match = METATAG_NAME.exec(str);
    return match !== null && this.isMetatag(match[1]!);
  }

  private eos(): boolean {
    return this.pos >= this.input.length;
  }

  private accept(pattern: RegExp | string): string | null {
    if (typeof pattern === 'string') {
      if (!this.input.startsWith(pattern, this.pos)) {
        return null;
      }
      this.pos += pattern.length;
      return pattern;
    }

    pattern.lastIndex = this.pos;
    const match = pattern.exec(this.input);
    if (match === null) {
      return null;
    }
    this.pos += match[0].length;
    return match[0];
  }

  private expect(pattern: RegExp | string): string {
    const str = this.accept(pattern);
    if (str === null) {
      throw new ParseError(`Expected '${String(pattern)}'`);
    }
    return str;
  }

  // Run `parser`, or restore the position and fail if it throws a ParseError (or if the input is used up).
  private backtrack<T>(parser: () => T): T | typeof FAILURE {
    const savedPos = this.pos;
    const savedParens = this.unclosedParens;

    if (this.eos()) {
      return FAILURE;
    }

    try {
      return parser();
    }
    catch (error) {
      if (!(error instanceof ParseError)) {
        throw error;
      }
      this.pos = savedPos;
      this.unclosedParens = savedParens;
      return FAILURE;
    }
  }

  private zeroOrMore<T>(parser: () => T): T[] {
    const results: T[] = [];
    for (;;) {
      const result = this.backtrack(parser);
      if (result === FAILURE) {
        return results;
      }
      results.push(result);
    }
  }

  private oneOf<T>(parsers: (() => T)[]): T {
    for (const parser of parsers) {
      const result = this.backtrack(parser);
      if (result !== FAILURE) {
        return result;
      }
    }
    throw new ParseError('Expected one of the alternatives');
  }
}

function hasBalancedParens(str: string): boolean {
  let parens = 0;
  for (const char of str) {
    if (char === '(') {
      parens++;
    }
    else if (char === ')' && --parens < 0) {
      return false;
    }
  }
  return parens === 0;
}

// Parse a search into an AST, without normalizing it. Returns `none` if the search is invalid.
export function parseRaw(input: string, metatags: readonly string[] = []): AST {
  try {
    return new Parser(input, metatags).parse();
  }
  catch (error) {
    if (error instanceof ParseError) {
      return A.none();
    }
    throw error;
  }
}

// Parse a search into a normalized AST (see `normalize`). Returns `none` if the search is invalid.
export function parseQuery(input: string, metatags: readonly string[] = []): AST {
  return A.normalize(parseRaw(input, metatags));
}
