import { expect, it } from 'vitest';
import { all, and, metatag, none, not, or, tag, wildcard } from '../src/AST';
import { parseQuery } from '../src/QueryParser';

it.each([
  {
    query: String.raw``,
    ast: all(),
  },
  {
    query: String.raw` `,
    ast: all(),
  },
  {
    query: String.raw`a`,
    ast: tag('a'),
  },
  {
    query: String.raw`A`,
    ast: tag('a'),
  },
  {
    query: String.raw`;)`,
    ast: tag(';)'),
  },
  {
    query: String.raw`(9)`,
    ast: tag('9'),
  },
  {
    query: String.raw`foo_(bar)`,
    ast: tag('foo_(bar)'),
  },
  {
    query: String.raw`(foo_(bar))`,
    ast: tag('foo_(bar)'),
  },
  {
    query: String.raw`((foo_(bar)))`,
    ast: tag('foo_(bar)'),
  },
  {
    query: String.raw`foo_(bar_(baz))`,
    ast: tag('foo_(bar_(baz))'),
  },
  {
    query: String.raw`(foo_(bar_(baz)))`,
    ast: tag('foo_(bar_(baz))'),
  },
  {
    query: String.raw`(foo_(bar_baz))`,
    ast: tag('foo_(bar_baz)'),
  },
  {
    query: String.raw`abc_(def) ghi`,
    ast: and(
      tag('abc_(def)'),
      tag('ghi'),
    ),
  },
  {
    query: String.raw`(abc_(def) ghi)`,
    ast: and(
      tag('abc_(def)'),
      tag('ghi'),
    ),
  },
  {
    query: String.raw`((abc_(def)) ghi)`,
    ast: and(
      tag('abc_(def)'),
      tag('ghi'),
    ),
  },
  {
    query: String.raw`abc def_(ghi)`,
    ast: and(
      tag('abc'),
      tag('def_(ghi)'),
    ),
  },
  {
    query: String.raw`(abc def_(ghi))`,
    ast: and(
      tag('abc'),
      tag('def_(ghi)'),
    ),
  },
  {
    query: String.raw`(abc (def_(ghi)))`,
    ast: and(
      tag('abc'),
      tag('def_(ghi)'),
    ),
  },
  {
    query: String.raw`abc_(def) ghi_(jkl)`,
    ast: and(
      tag('abc_(def)'),
      tag('ghi_(jkl)'),
    ),
  },
  {
    query: String.raw`(abc_(def) ghi_(jkl))`,
    ast: and(
      tag('abc_(def)'),
      tag('ghi_(jkl)'),
    ),
  },
  {
    query: String.raw`:)`,
    ast: tag(':)'),
  },
  {
    query: String.raw`(:))`,
    ast: tag(':)'),
  },
  {
    query: String.raw`(:)`,
    ast: none(),
  },
  {
    query: String.raw`(:) >:))`,
    ast: and(
      tag(':)'),
      tag('>:)'),
    ),
  },
  {
    query: String.raw`(:) >:)`,
    ast: none(),
  },
  {
    query: String.raw`*)`,
    ast: wildcard('*)'),
  },
  {
    query: String.raw`(*)`,
    ast: wildcard('*'),
  },
  {
    query: String.raw`(foo*)`,
    ast: wildcard('foo*'),
  },
  {
    query: String.raw`foo*)`,
    ast: wildcard('foo*)'),
  },
  {
    query: String.raw`foo*) bar`,
    ast: and(
      wildcard('foo*)'),
      tag('bar'),
    ),
  },
  {
    query: String.raw`(foo*) bar`,
    ast: and(
      wildcard('foo*'),
      tag('bar'),
    ),
  },
  {
    query: String.raw`(foo*) bar)`,
    ast: and(
      wildcard('foo*'),
      tag('bar)'),
    ),
  },
  {
    query: String.raw`*_(foo)`,
    ast: wildcard('*_(foo)'),
  },
  {
    query: String.raw`(*_(foo))`,
    ast: wildcard('*_(foo)'),
  },
  {
    query: String.raw`(*_(foo) bar)`,
    ast: and(
      wildcard('*_(foo)'),
      tag('bar'),
    ),
  },
  {
    query: String.raw`((*_(foo)) bar)`,
    ast: and(
      wildcard('*_(foo)'),
      tag('bar'),
    ),
  },
  {
    query: String.raw`(bar *_(foo))`,
    ast: and(
      tag('bar'),
      wildcard('*_(foo)'),
    ),
  },
  {
    query: String.raw`(bar (*_(foo)))`,
    ast: and(
      tag('bar'),
      wildcard('*_(foo)'),
    ),
  },
  {
    query: String.raw`(meta:a)`,
    ast: metatag('meta', 'a'),
  },
  {
    query: String.raw`(meta:(a)`,
    ast: metatag('meta', '(a'),
  },
  {
    query: String.raw`(meta:(a))`,
    ast: metatag('meta', '(a)'),
  },
  {
    query: String.raw`(meta:a meta:b)`,
    ast: and(
      metatag('meta', 'a'),
      metatag('meta', 'b'),
    ),
  },
  {
    query: String.raw`(meta:a) meta:b)`,
    ast: and(
      metatag('meta', 'a'),
      metatag('meta', 'b)'),
    ),
  },
  {
    query: String.raw`(meta:"a)" meta:b)`,
    ast: and(
      metatag('meta', 'a)'),
      metatag('meta', 'b'),
    ),
  },
  {
    query: String.raw`a b`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`a or b`,
    ast: or(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`~a ~b`,
    ast: or(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`-a`,
    ast: not(tag('a')),
  },
  {
    query: String.raw`a -b`,
    ast: and(
      tag('a'),
      not(tag('b')),
    ),
  },
  {
    query: String.raw`meta:a`,
    ast: metatag('meta', 'a'),
  },
  {
    query: String.raw`-meta:a`,
    ast: not(metatag('meta', 'a')),
  },
  {
    query: String.raw`meta:a meta:b`,
    ast: and(
      metatag('meta', 'a'),
      metatag('meta', 'b'),
    ),
  },
  {
    query: String.raw`meta:a`,
    ast: metatag('meta', 'a'),
  },
  {
    query: String.raw`META:a`,
    ast: metatag('meta', 'a'),
  },
  {
    query: String.raw`meta:A`,
    ast: metatag('meta', 'A'),
  },
  {
    query: String.raw`~meta:a`,
    ast: metatag('meta', 'a'),
  },
  {
    query: String.raw`-meta:a`,
    ast: not(metatag('meta', 'a')),
  },
  {
    query: String.raw`meta:a meta:b`,
    ast: and(
      metatag('meta', 'a'),
      metatag('meta', 'b'),
    ),
  },
  {
    query: String.raw`~meta:a ~meta:b`,
    ast: or(
      metatag('meta', 'a'),
      metatag('meta', 'b'),
    ),
  },
  {
    query: String.raw`meta:a or meta:b`,
    ast: or(
      metatag('meta', 'a'),
      metatag('meta', 'b'),
    ),
  },
  {
    query: String.raw`(meta:a)`,
    ast: metatag('meta', 'a'),
  },
  {
    query: String.raw`meta:(a)`,
    ast: metatag('meta', '(a)'),
  },
  {
    query: String.raw`(meta:(a)`,
    ast: metatag('meta', '(a'),
  },
  {
    query: String.raw`meta:"foo bar"`,
    ast: metatag('meta', 'foo bar'),
  },
  {
    query: String.raw`meta:foobar"(`,
    ast: metatag('meta', 'foobar"('),
  },
  {
    query: String.raw`meta:`,
    ast: metatag('meta', ''),
  },
  {
    query: String.raw`meta:""`,
    ast: metatag('meta', ''),
  },
  {
    query: String.raw`meta:"\""`,
    ast: metatag('meta', '"'),
  },
  {
    query: String.raw`meta:"don't say \"lazy\" okay"`,
    ast: metatag('meta', 'don\'t say "lazy" okay'),
  },
  {
    query: String.raw`(a (meta:"foo)bar"))`,
    ast: and(
      tag('a'),
      metatag('meta', 'foo)bar'),
    ),
  },
  {
    query: String.raw`meta:'foo bar'`,
    ast: metatag('meta', 'foo bar'),
  },
  {
    query: String.raw`meta:foobar'(`,
    ast: metatag('meta', 'foobar\'('),
  },
  {
    query: String.raw`meta:''`,
    ast: metatag('meta', ''),
  },
  {
    query: String.raw`meta:'\''`,
    ast: metatag('meta', '\''),
  },
  {
    query: String.raw`meta:'don\'t say "lazy" okay'`,
    ast: metatag('meta', 'don\'t say "lazy" okay'),
  },
  {
    query: String.raw`(a (source:'foo)bar'))`,
    ast: and(
      tag('a'),
      tag('source:\'foo)bar\''),
    ),
  },
  {
    query: String.raw`*`,
    ast: wildcard('*'),
  },
  {
    query: String.raw`*a`,
    ast: wildcard('*a'),
  },
  {
    query: String.raw`a*`,
    ast: wildcard('a*'),
  },
  {
    query: String.raw`*a*`,
    ast: wildcard('*a*'),
  },
  {
    query: String.raw`a*b`,
    ast: wildcard('a*b'),
  },
  {
    query: String.raw`* b`,
    ast: and(
      wildcard('*'),
      tag('b'),
    ),
  },
  {
    query: String.raw`*a b`,
    ast: and(
      wildcard('*a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`a* b`,
    ast: and(
      wildcard('a*'),
      tag('b'),
    ),
  },
  {
    query: String.raw`*a* b`,
    ast: and(
      wildcard('*a*'),
      tag('b'),
    ),
  },
  {
    query: String.raw`a *`,
    ast: and(
      tag('a'),
      wildcard('*'),
    ),
  },
  {
    query: String.raw`a *b`,
    ast: and(
      tag('a'),
      wildcard('*b'),
    ),
  },
  {
    query: String.raw`a b*`,
    ast: and(
      tag('a'),
      wildcard('b*'),
    ),
  },
  {
    query: String.raw`a *b*`,
    ast: and(
      tag('a'),
      wildcard('*b*'),
    ),
  },
  {
    query: String.raw`a -*`,
    ast: and(
      tag('a'),
      not(wildcard('*')),
    ),
  },
  {
    query: String.raw`a -b*`,
    ast: and(
      tag('a'),
      not(wildcard('b*')),
    ),
  },
  {
    query: String.raw`a -*b`,
    ast: and(
      tag('a'),
      not(wildcard('*b')),
    ),
  },
  {
    query: String.raw`a -*b*`,
    ast: and(
      tag('a'),
      not(wildcard('*b*')),
    ),
  },
  {
    query: String.raw`~a ~*`,
    ast: or(
      tag('a'),
      wildcard('*'),
    ),
  },
  {
    query: String.raw`~* ~a`,
    ast: or(
      wildcard('*'),
      tag('a'),
    ),
  },
  {
    query: String.raw`~a ~*a`,
    ast: or(
      tag('a'),
      wildcard('*a'),
    ),
  },
  {
    query: String.raw`~*a ~a`,
    ast: or(
      wildcard('*a'),
      tag('a'),
    ),
  },
  {
    query: String.raw`a or a*`,
    ast: or(
      tag('a'),
      wildcard('a*'),
    ),
  },
  {
    query: String.raw`a and a*`,
    ast: and(
      tag('a'),
      wildcard('a*'),
    ),
  },
  {
    query: String.raw`a* b*`,
    ast: and(
      wildcard('a*'),
      wildcard('b*'),
    ),
  },
  {
    query: String.raw`a* or b*`,
    ast: or(
      wildcard('a*'),
      wildcard('b*'),
    ),
  },
  {
    query: String.raw`a b* c`,
    ast: and(
      tag('a'),
      wildcard('b*'),
      tag('c'),
    ),
  },
  {
    query: String.raw`a -* c`,
    ast: and(
      tag('a'),
      not(wildcard('*')),
      tag('c'),
    ),
  },
  {
    query: String.raw`a`,
    ast: tag('a'),
  },
  {
    query: String.raw`a `,
    ast: tag('a'),
  },
  {
    query: String.raw` a`,
    ast: tag('a'),
  },
  {
    query: String.raw` a `,
    ast: tag('a'),
  },
  {
    query: String.raw`(a)`,
    ast: tag('a'),
  },
  {
    query: String.raw`( a)`,
    ast: tag('a'),
  },
  {
    query: String.raw`(a )`,
    ast: tag('a'),
  },
  {
    query: String.raw` ( a ) `,
    ast: tag('a'),
  },
  {
    query: String.raw`((a))`,
    ast: tag('a'),
  },
  {
    query: String.raw`( ( a ) )`,
    ast: tag('a'),
  },
  {
    query: String.raw` ( ( a ) ) `,
    ast: tag('a'),
  },
  {
    query: String.raw`a b`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`(a b)`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`a (b)`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`(a) b`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`(a) (b)`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`((a) (b))`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`a b c`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`(a b) c`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`((a) b) c`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`(((a) b) c)`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`((a b) c)`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`((a) (b) (c))`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`a (b c)`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`a (b (c))`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`(a (b (c)))`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`(a (b c))`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`(a b c)`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`a and b`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`a AND b`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`(a and b)`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`a and b and c`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`(a and b) and c`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`a and (b and c)`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`(a and b and c)`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`a or b`,
    ast: or(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`a OR b`,
    ast: or(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`(a or b)`,
    ast: or(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`(a) or (b)`,
    ast: or(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`a or b or c`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`(a or b) or c`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`a or (b or c)`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`(a or b or c)`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`a or (b or (c or d))`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw`((a or b) or c) or d`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw`(a or b) or (c or d)`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw`~a ~b`,
    ast: or(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`~a ~b ~c`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`~a ~b ~c ~d`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw`~a`,
    ast: tag('a'),
  },
  {
    query: String.raw`(~a)`,
    ast: tag('a'),
  },
  {
    query: String.raw`~(a)`,
    ast: tag('a'),
  },
  {
    query: String.raw`~(~a)`,
    ast: tag('a'),
  },
  {
    query: String.raw`~(~(~a))`,
    ast: tag('a'),
  },
  {
    query: String.raw`~(-a)`,
    ast: not(tag('a')),
  },
  {
    query: String.raw`-(~a)`,
    ast: not(tag('a')),
  },
  {
    query: String.raw`-(~(-(~a)))`,
    ast: tag('a'),
  },
  {
    query: String.raw`~(-(~(-a)))`,
    ast: tag('a'),
  },
  {
    query: String.raw`a ~b`,
    ast: and(
      tag('b'),
      tag('a'),
    ),
  },
  {
    query: String.raw`~a b`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`((a) ~b)`,
    ast: and(
      tag('b'),
      tag('a'),
    ),
  },
  {
    query: String.raw`~(a b)`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`~a and ~b`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`~a or ~b`,
    ast: or(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`~(-a) or ~(-b)`,
    ast: or(
      not(tag('a')),
      not(tag('b')),
    ),
  },
  {
    query: String.raw`~(a) ~(b)`,
    ast: or(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`(~a) (~b)`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`(~a) ~b ~c`,
    ast: and(
      or(
        tag('b'),
        tag('c'),
      ),
      tag('a'),
    ),
  },
  {
    query: String.raw`~a (~b ~c)`,
    ast: and(
      tag('a'),
      or(
        tag('b'),
        tag('c'),
      ),
    ),
  },
  {
    query: String.raw`~a ~b or ~c ~d`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw`~a ~b and ~c ~d`,
    ast: and(
      or(
        tag('a'),
        tag('b'),
      ),
      or(
        tag('c'),
        tag('d'),
      ),
    ),
  },
  {
    query: String.raw`(~a ~b) (~c ~d)`,
    ast: and(
      or(
        tag('a'),
        tag('b'),
      ),
      or(
        tag('c'),
        tag('d'),
      ),
    ),
  },
  {
    query: String.raw`~(a b) ~(c d)`,
    ast: or(
      and(
        tag('a'),
        tag('b'),
      ),
      and(
        tag('c'),
        tag('d'),
      ),
    ),
  },
  {
    query: String.raw`(a b) or (c d)`,
    ast: or(
      and(
        tag('a'),
        tag('b'),
      ),
      and(
        tag('c'),
        tag('d'),
      ),
    ),
  },
  {
    query: String.raw` a  b  c  d`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw` a  b  c ~d`,
    ast: and(
      tag('d'),
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw` a  b ~c  d`,
    ast: and(
      tag('c'),
      tag('a'),
      tag('b'),
      tag('d'),
    ),
  },
  {
    query: String.raw` a  b ~c ~d`,
    ast: and(
      or(
        tag('c'),
        tag('d'),
      ),
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw` a ~b  c  d`,
    ast: and(
      tag('b'),
      tag('a'),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw` a ~b  c ~d`,
    ast: and(
      or(
        tag('b'),
        tag('d'),
      ),
      tag('a'),
      tag('c'),
    ),
  },
  {
    query: String.raw` a ~b ~c  d`,
    ast: and(
      or(
        tag('b'),
        tag('c'),
      ),
      tag('a'),
      tag('d'),
    ),
  },
  {
    query: String.raw` a ~b ~c ~d`,
    ast: and(
      or(
        tag('b'),
        tag('c'),
        tag('d'),
      ),
      tag('a'),
    ),
  },
  {
    query: String.raw`~a  b  c  d`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw`~a  b  c ~d`,
    ast: and(
      or(
        tag('a'),
        tag('d'),
      ),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`~a  b ~c  d`,
    ast: and(
      or(
        tag('a'),
        tag('c'),
      ),
      tag('b'),
      tag('d'),
    ),
  },
  {
    query: String.raw`~a  b ~c ~d`,
    ast: and(
      or(
        tag('a'),
        tag('c'),
        tag('d'),
      ),
      tag('b'),
    ),
  },
  {
    query: String.raw`~a ~b  c  d`,
    ast: and(
      or(
        tag('a'),
        tag('b'),
      ),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw`~a ~b  c ~d`,
    ast: and(
      or(
        tag('a'),
        tag('b'),
        tag('d'),
      ),
      tag('c'),
    ),
  },
  {
    query: String.raw`~a ~b ~c  d`,
    ast: and(
      or(
        tag('a'),
        tag('b'),
        tag('c'),
      ),
      tag('d'),
    ),
  },
  {
    query: String.raw`~a ~b ~c ~d`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw`-a`,
    ast: not(tag('a')),
  },
  {
    query: String.raw`(a -b)`,
    ast: and(
      tag('a'),
      not(tag('b')),
    ),
  },
  {
    query: String.raw`a (-b)`,
    ast: and(
      tag('a'),
      not(tag('b')),
    ),
  },
  {
    query: String.raw`((a) -b)`,
    ast: and(
      tag('a'),
      not(tag('b')),
    ),
  },
  {
    query: String.raw`-a`,
    ast: not(tag('a')),
  },
  {
    query: String.raw`-(-(-a))`,
    ast: not(tag('a')),
  },
  {
    query: String.raw`-(-a)`,
    ast: tag('a'),
  },
  {
    query: String.raw`-(-(-(-a)))`,
    ast: tag('a'),
  },
  {
    query: String.raw`a -(-(b)) c`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`a -(-(b -(-c))) d`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
      tag('d'),
    ),
  },
  {
    query: String.raw`(`,
    ast: none(),
  },
  {
    query: String.raw`)`,
    ast: none(),
  },
  {
    query: String.raw`-`,
    ast: none(),
  },
  {
    query: String.raw`~`,
    ast: none(),
  },
  {
    query: String.raw`(a`,
    ast: none(),
  },
  {
    query: String.raw`)a`,
    ast: none(),
  },
  {
    query: String.raw`-~a`,
    ast: none(),
  },
  {
    query: String.raw`~-a`,
    ast: none(),
  },
  {
    query: String.raw`~~a`,
    ast: none(),
  },
  {
    query: String.raw`--a`,
    ast: none(),
  },
  {
    query: String.raw`and`,
    ast: none(),
  },
  {
    query: String.raw`-and`,
    ast: none(),
  },
  {
    query: String.raw`~and`,
    ast: none(),
  },
  {
    query: String.raw`or`,
    ast: none(),
  },
  {
    query: String.raw`-or`,
    ast: none(),
  },
  {
    query: String.raw`~or`,
    ast: none(),
  },
  {
    query: String.raw`a and`,
    ast: none(),
  },
  {
    query: String.raw`a or`,
    ast: none(),
  },
  {
    query: String.raw`and a`,
    ast: none(),
  },
  {
    query: String.raw`or a`,
    ast: none(),
  },
  {
    query: String.raw`a -`,
    ast: none(),
  },
  {
    query: String.raw`a ~`,
    ast: none(),
  },
  {
    query: String.raw`(a b`,
    ast: none(),
  },
  {
    query: String.raw`(a (b)`,
    ast: none(),
  },
  {
    query: String.raw`meta:"foo`,
    ast: none(),
  },
  {
    query: String.raw`meta:"foo bar`,
    ast: none(),
  },
  {
    query: String.raw`(foo_(bar_baz)))`,
    ast: tag('foo_(bar_baz))'),
  },
  {
    query: String.raw`(a (meta:'foo)bar'))`,
    ast: and(
      tag('a'),
      metatag('meta', 'foo)bar'),
    ),
  },
  {
    query: String.raw`meta:foo\ bar baz`,
    ast: and(
      metatag('meta', 'foo bar'),
      tag('baz'),
    ),
  },
  {
    query: String.raw`meta:don't\ say\ "lazy" blah`,
    ast: and(
      metatag('meta', 'don\'t say "lazy"'),
      tag('blah'),
    ),
  },
  {
    query: String.raw`meta:\*a\*`,
    ast: metatag('meta', String.raw`\*a\*`),
  },
  {
    query: String.raw`meta:\*\ \*`,
    ast: metatag('meta', String.raw`\* \*`),
  },
  {
    query: String.raw`meta:"\*a\*"`,
    ast: metatag('meta', String.raw`\*a\*`),
  },
  {
    query: String.raw`meta:"\* \*"`,
    ast: metatag('meta', String.raw`\* \*`),
  },
  {
    query: String.raw`meta:'\*a\*'`,
    ast: metatag('meta', String.raw`\*a\*`),
  },
  {
    query: String.raw`meta:'\* \*'`,
    ast: metatag('meta', String.raw`\* \*`),
  },
  {
    query: String.raw`meta:a\ \b`,
    ast: metatag('meta', String.raw`a \b`),
  },
  {
    query: String.raw`meta:"a \b"`,
    ast: metatag('meta', String.raw`a \b`),
  },
  {
    query: String.raw`meta:'a \b'`,
    ast: metatag('meta', String.raw`a \b`),
  },
  {
    query: String.raw`meta:"a \\b"`,
    ast: metatag('meta', String.raw`a \\b`),
  },
  {
    query: String.raw`meta:'a \\b'`,
    ast: metatag('meta', String.raw`a \\b`),
  },
  {
    query: 'a\tb\nc\u0085d\u3000e',
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
      tag('d'),
      tag('e'),
    ),
  },
  {
    query: 'a*\tb*\nc*\u0085d*\u3000e*',
    ast: and(
      wildcard('a*'),
      wildcard('b*'),
      wildcard('c*'),
      wildcard('d*'),
      wildcard('e*'),
    ),
  },
  {
    query: 'a\tand\nb\u0085and\u3000c',
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: 'a\tor\nb\u0085or\u3000c',
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: 'meta:a\u3000b',
    ast: and(
      metatag('meta', 'a'),
      tag('b'),
    ),
  },
  ...[
    '\u0009',
    '\u000A',
    '\u000B',
    '\u000C',
    '\u000D',
    ' ',
    '\u0085',
    '\u00A0',
    '\u1680',
    '\u2000',
    '\u2001',
    '\u2002',
    '\u2003',
    '\u2004',
    '\u2005',
    '\u2006',
    '\u2007',
    '\u2008',
    '\u2009',
    '\u200A',
    '\u2028',
    '\u2029',
    '\u202F',
    '\u205F',
    '\u3000',
  ].map(space => ({
    query: `skirt${space}tail`,
    ast: and(
      tag('skirt'),
      tag('tail'),
    ),
  })),
  {
    query: String.raw`-(-(a b))`,
    ast: and(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`-(-(a or b))`,
    ast: or(
      tag('a'),
      tag('b'),
    ),
  },
  {
    query: String.raw`-(-(a -b))`,
    ast: and(
      tag('a'),
      not(tag('b')),
    ),
  },
  {
    query: String.raw`-(-(-(a b)))`,
    ast: or(
      not(tag('a')),
      not(tag('b')),
    ),
  },
  {
    query: String.raw`-(-((a b) or (c d)))`,
    ast: or(
      and(
        tag('a'),
        tag('b'),
      ),
      and(
        tag('c'),
        tag('d'),
      ),
    ),
  },
  {
    query: String.raw`-(a b)`,
    ast: or(
      not(tag('a')),
      not(tag('b')),
    ),
  },
  {
    query: String.raw`-(a or b)`,
    ast: and(
      not(tag('a')),
      not(tag('b')),
    ),
  },
  {
    query: String.raw`-(a* meta:s)`,
    ast: or(
      not(wildcard('a*')),
      not(metatag('meta', 's')),
    ),
  },
  {
    query: String.raw`-(~a ~b)`,
    ast: and(
      not(tag('a')),
      not(tag('b')),
    ),
  },
  {
    query: String.raw`-((a b) or (c d))`,
    ast: and(
      or(
        not(tag('a')),
        not(tag('b')),
      ),
      or(
        not(tag('c')),
        not(tag('d')),
      ),
    ),
  },
  {
    query: String.raw`-((a or b) (c or d))`,
    ast: or(
      and(
        not(tag('a')),
        not(tag('b')),
      ),
      and(
        not(tag('c')),
        not(tag('d')),
      ),
    ),
  },
  {
    query: String.raw`-(a b c)`,
    ast: or(
      not(tag('a')),
      not(tag('b')),
      not(tag('c')),
    ),
  },
  {
    query: String.raw`-(a or b or c)`,
    ast: and(
      not(tag('a')),
      not(tag('b')),
      not(tag('c')),
    ),
  },
  {
    query: String.raw`-(-a -b -c)`,
    ast: or(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`-(-a or -b or -c)`,
    ast: and(
      tag('a'),
      tag('b'),
      tag('c'),
    ),
  },
  {
    query: String.raw`-(a -(b -(c d)))`,
    ast: or(
      not(tag('a')),
      and(
        tag('b'),
        or(
          not(tag('c')),
          not(tag('d')),
        ),
      ),
    ),
  },
  {
    query: String.raw`a or (b c)`,
    ast: or(
      tag('a'),
      and(
        tag('b'),
        tag('c'),
      ),
    ),
  },
  {
    query: String.raw`(b c) or a`,
    ast: or(
      and(
        tag('b'),
        tag('c'),
      ),
      tag('a'),
    ),
  },
  {
    query: String.raw`(a b) or (c d) or (e f)`,
    ast: or(
      and(
        tag('a'),
        tag('b'),
      ),
      and(
        tag('c'),
        tag('d'),
      ),
      and(
        tag('e'),
        tag('f'),
      ),
    ),
  },
  {
    query: [...'abcdefghijklmnopqrstuvwxyz'].join(' or '),
    ast: or(...[...'abcdefghijklmnopqrstuvwxyz'].map(name => tag(name))),
  },
  {
    query: [...'abcdefghijklmnopqrstuvwxyz'].join(' and '),
    ast: and(...[...'abcdefghijklmnopqrstuvwxyz'].map(name => tag(name))),
  },
  {
    query: Array.from({ length: 100 }, (_, i) => `(a${i} b${i})`).join(' or '),
    ast: or(...Array.from({ length: 100 }, (_, i) => and(tag(`a${i}`), tag(`b${i}`)))),
  },
])('.parse(`$query`)', ({ query, ast }) => {
  const parsed = parseQuery(query, ['meta']);
  expect(parsed).toStrictEqual(ast);
});
