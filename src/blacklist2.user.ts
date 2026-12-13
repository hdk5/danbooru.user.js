import type { Matcher } from './Matcher';
import type { PostData } from './Post';
import { none } from './AST';
import { Fetcher } from './Fetcher';
import { compile } from './Matcher';
import { METATAG_NAMES } from './Metatag';
import { readPost } from './Post';
import { parseQuery } from './QueryParser';
import { RangeParseError } from './Range';

const userId = Number(document.body.getAttribute('data-current-user-id')) || undefined;
const fetcher = new Fetcher(userId, reapply);

const checks = new Map<string, Matcher>();

function check(rule: string): Matcher {
  let result = checks.get(rule);
  if (result === undefined) {
    try {
      result = compile(parseQuery(rule, METATAG_NAMES));
    }
    catch (error) {
      if (!(error instanceof RangeParseError)) {
        throw error;
      }
      // An invalid metatag value makes the whole rule invalid, like an invalid search.
      result = compile(none());
    }
    checks.set(rule, result);
  }
  return result;
}

// The data of each post element, read once per `applyRules`.
const posts = new WeakMap<HTMLElement, PostData | null>();

function postData(element: HTMLElement): PostData | null {
  if (!posts.has(element)) {
    const page = readPost(element);
    posts.set(element, page && {
      ...(userId === undefined ? { vote: 0 } : {}),
      ...fetcher.get(page.id),
      ...page,
    });
  }
  return posts.get(element)!;
}

// Re-apply the rules to every element of these posts.
function reapply(ids: Iterable<number>): void {
  for (const id of new Set(ids)) {
    document.querySelectorAll<BlacklistPostElement>(`.blacklist-initialized[data-id="${id}"]`).forEach((element) => {
      element.post?.applyRules();
    });
  }
}

const { applyRules } = Danbooru.Blacklist.Post.prototype;
Danbooru.Blacklist.Post.prototype.applyRules = function (this: BlacklistPost): void {
  posts.delete(this.post);
  applyRules.call(this);
};

Danbooru.Blacklist.Rule.prototype.match = function (this: BlacklistRule, post: BlacklistPost): boolean {
  const data = postData(post.post);
  if (data === null) {
    return false;
  }

  const rule = check(this.string);
  const result = rule.match(data);
  if (result === undefined) {
    // Keep the post hidden until the data the rule needs arrives.
    fetcher.request(data.id, rule.missing(data));
    return true;
  }
  return result;
};

// Voting replaces the post's vote buttons; re-apply the rules to read the new vote and score.
new MutationObserver((mutations) => {
  const ids: number[] = [];
  for (const mutation of mutations) {
    for (const node of mutation.addedNodes) {
      if (!(node instanceof Element)) {
        continue;
      }
      const votes = node.matches('span.post-votes[data-id]') ? [node] : node.querySelectorAll('span.post-votes[data-id]');
      votes.forEach(element => ids.push(Number(element.getAttribute('data-id'))));
    }
  }
  reapply(ids);
}).observe(document.body, { childList: true, subtree: true });

// Tag scripts and quick edits re-render the post (and can vote or favorite): refetch what's not on the page.
$(document).on('danbooru:post-preview-updated', (_event, post: { id: number }) => {
  fetcher.invalidate(post.id);
  reapply([post.id]);
});
