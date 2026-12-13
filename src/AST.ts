// The syntax tree of a blacklist rule, as plain objects: n-ary `and`/`or`, unary `not`/`opt`, and tag, wildcard and
// metatag leaves. Modeled on Danbooru's PostQuery::AST.

export type AST
  = | { type: 'all' }
    | { type: 'none' }
    | { type: 'tag'; name: string }
    | { type: 'wildcard'; name: string }
    | { type: 'metatag'; name: string; value: string }
    | { type: 'not'; child: AST }
    | { type: 'opt'; child: AST }
    | { type: 'and'; children: AST[] }
    | { type: 'or'; children: AST[] };

export function all(): AST {
  return { type: 'all' };
}

export function none(): AST {
  return { type: 'none' };
}

export function tag(name: string): AST {
  return { type: 'tag', name: name.toLowerCase() };
}

export function wildcard(name: string): AST {
  return { type: 'wildcard', name: name.toLowerCase() };
}

export function metatag(name: string, value: string): AST {
  return { type: 'metatag', name: name.toLowerCase(), value };
}

export function not(child: AST): AST {
  return { type: 'not', child };
}

export function opt(child: AST): AST {
  return { type: 'opt', child };
}

export function and(...children: AST[]): AST {
  return { type: 'and', children };
}

export function or(...children: AST[]): AST {
  return { type: 'or', children };
}

// Apply `fn` to a node, then to the children of the result, top-down.
function rewrite(ast: AST, fn: (ast: AST) => AST): AST {
  const node = fn(ast);
  switch (node.type) {
    case 'and':
    case 'or':
      return { type: node.type, children: node.children.map(child => rewrite(child, fn)) };
    case 'not':
    case 'opt':
      return { type: node.type, child: rewrite(node.child, fn) };
    case 'all':
    case 'none':
    case 'tag':
    case 'wildcard':
    case 'metatag':
      return node;
  }
}

// `... ~A ~B ...` = `... (or A B) ...`
function rewriteOpts(node: AST): AST {
  if (node.type !== 'and' && node.type !== 'or') {
    return node;
  }

  const opts = node.children.filter(child => child.type === 'opt');
  if (opts.length === 0) {
    return node;
  }

  const nonOpts = node.children.filter(child => child.type !== 'opt');
  return { type: node.type, children: [or(...opts.map(child => child.child)), ...nonOpts] };
}

// Remove single-child `and`/`or` nodes, flatten nested ones, remove double negations, and push negations down to the
// leaves (De Morgan's laws). Children are simplified before their parent flattens them, so one pass is enough.
function simplify(node: AST): AST {
  switch (node.type) {
    case 'and':
    case 'or': {
      const children = node.children.map(simplify).flatMap(child => child.type === node.type ? child.children : [child]);
      return children.length === 1 ? children[0]! : { type: node.type, children };
    }
    case 'not':
      return simplifyNot(node.child);
    case 'opt':
      return opt(simplify(node.child));
    case 'all':
    case 'none':
    case 'tag':
    case 'wildcard':
    case 'metatag':
      return node;
  }
}

// Simplify `-child`.
function simplifyNot(child: AST): AST {
  switch (child.type) {
    case 'not':
      return simplify(child.child);
    case 'and':
      return simplify(or(...child.children.map(not)));
    case 'or':
      return simplify(and(...child.children.map(not)));
    case 'opt':
    case 'all':
    case 'none':
    case 'tag':
    case 'wildcard':
    case 'metatag':
      return not(simplify(child));
  }
}

// Convert to negation normal form: replace `~` with `or`, remove redundant `and`/`or` nodes and double negations,
// and push negations down to the leaves.
export function normalize(ast: AST): AST {
  return simplify(rewrite(ast, rewriteOpts));
}
