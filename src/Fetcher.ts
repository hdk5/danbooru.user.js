// Fetches post data that isn't on the page, in batches: one `posts.json` search per 200 posts, asking `only=` for the
// fields some rule needs, and one `post_votes.json` search per 200 posts for the current user's votes.
//
// The post search contains only `id:...`: `id` doesn't count against the tag limit, so it works for every user.
// Each field of each post is requested at most once per page (until `invalidate`); a failed request leaves the
// fields unknown.

import type { Field, PartialPostData, PostData } from './Post';
import { defined } from './Post';

type Fetched = Partial<Omit<PostData, 'id' | 'tags'>>;

// The post API fields this asks for with `only=`.
interface ApiPost {
  id: number;
  rating?: string;
  is_pending?: boolean;
  is_flagged?: boolean;
  is_deleted?: boolean;
  is_banned?: boolean;
  score?: number;
  up_score?: number;
  down_score?: number;
  fav_count?: number;
  uploader_id?: number;
  uploader?: { name?: string };
  parent_id?: number | null;
  has_children?: boolean;
  tag_count_artist?: number;
  tag_count_copyright?: number;
  tag_count_character?: number;
  tag_count_general?: number;
  tag_count_meta?: number;
  image_width?: number;
  image_height?: number;
  created_at?: string;
}

// How to ask the post API for each field, and how to read it from the response.
const POST_FIELDS: Partial<Record<Field, { only: string; read: (post: ApiPost) => PartialPostData }>> = {
  rating: { only: 'rating', read: post => ({ rating: post.rating }) },
  isPending: { only: 'is_pending', read: post => ({ isPending: post.is_pending }) },
  isFlagged: { only: 'is_flagged', read: post => ({ isFlagged: post.is_flagged }) },
  isDeleted: { only: 'is_deleted', read: post => ({ isDeleted: post.is_deleted }) },
  isBanned: { only: 'is_banned', read: post => ({ isBanned: post.is_banned }) },
  score: { only: 'score', read: post => ({ score: post.score }) },
  upScore: { only: 'up_score', read: post => ({ upScore: post.up_score }) },
  downScore: { only: 'down_score', read: post => ({ downScore: post.down_score }) },
  favCount: { only: 'fav_count', read: post => ({ favCount: post.fav_count }) },
  uploaderId: { only: 'uploader_id', read: post => ({ uploaderId: post.uploader_id }) },
  uploaderName: {
    only: 'uploader[name]',
    read: post => ({ uploaderName: post.uploader?.name }),
  },
  parentId: { only: 'parent_id', read: post => ({ parentId: post.parent_id }) },
  hasParent: { only: 'parent_id', read: post => ({ hasParent: post.parent_id === undefined ? undefined : post.parent_id !== null }) },
  hasChildren: { only: 'has_children', read: post => ({ hasChildren: post.has_children }) },
  tagCountArtist: { only: 'tag_count_artist', read: post => ({ tagCountArtist: post.tag_count_artist }) },
  tagCountCopyright: {
    only: 'tag_count_copyright',
    read: post => ({ tagCountCopyright: post.tag_count_copyright }),
  },
  tagCountCharacter: {
    only: 'tag_count_character',
    read: post => ({ tagCountCharacter: post.tag_count_character }),
  },
  tagCountGeneral: { only: 'tag_count_general', read: post => ({ tagCountGeneral: post.tag_count_general }) },
  tagCountMeta: { only: 'tag_count_meta', read: post => ({ tagCountMeta: post.tag_count_meta }) },
  width: { only: 'image_width', read: post => ({ width: post.image_width }) },
  height: { only: 'image_height', read: post => ({ height: post.image_height }) },
  createdAt: { only: 'created_at', read: post => ({ createdAt: post.created_at === undefined ? undefined : Date.parse(post.created_at) }) },
};

// The most posts in one request: the API's page size limit.
const BATCH_SIZE = 200;

export class Fetcher {
  private readonly fetched = new Map<number, Fetched>();
  private readonly requested = new Map<number, Set<Field>>();
  private queued = new Map<number, Set<Field>>();
  private flushing: Promise<void> = Promise.resolve();

  // @param userId The current user's id, or undefined if logged out.
  // @param onFetched Called with the ids of posts whose data arrived.
  constructor(
    private readonly userId: number | undefined,
    private readonly onFetched: (ids: number[]) => void,
  ) {}

  get(id: number): Fetched {
    return this.fetched.get(id) ?? {};
  }

  // Ask for the fields of a post, unless they were requested already. Requests are batched until the page is idle.
  request(id: number, fields: readonly Field[]): void {
    const requested = this.requested.get(id) ?? new Set();
    const missing = fields.filter(field => !requested.has(field) && (field === 'vote' || field in POST_FIELDS));
    if (missing.length === 0) {
      return;
    }

    missing.forEach(field => requested.add(field));
    this.requested.set(id, requested);

    const wasEmpty = this.queued.size === 0;
    const queued = this.queued.get(id) ?? new Set();
    missing.forEach(field => queued.add(field));
    this.queued.set(id, queued);

    if (wasEmpty) {
      setTimeout(() => {
        this.flushing = this.flushing.then(async () => this.flush());
      });
    }
  }

  // Forget what was fetched for a post, e.g. after it was edited.
  invalidate(id: number): void {
    this.fetched.delete(id);
    this.requested.delete(id);
  }

  private async flush(): Promise<void> {
    const queued = this.queued;
    this.queued = new Map();

    const voteIds = [...queued].filter(([, fields]) => fields.has('vote')).map(([id]) => id);
    const postIds = [...queued].filter(([, fields]) => [...fields].some(field => field !== 'vote')).map(([id]) => id);

    for (const ids of chunks(postIds, BATCH_SIZE)) {
      const only = new Set(['id']);
      ids.forEach(id => queued.get(id)!.forEach((field) => {
        const api = POST_FIELDS[field];
        if (api !== undefined) {
          only.add(api.only);
        }
      }));
      await this.fetchPosts(ids, queued, [...only]);
    }

    for (const ids of chunks(voteIds, BATCH_SIZE)) {
      await this.fetchVotes(ids);
    }
  }

  private async fetchPosts(ids: number[], queued: Map<number, Set<Field>>, only: string[]): Promise<void> {
    const params = new URLSearchParams({ tags: `id:${ids.join(',')}`, limit: String(BATCH_SIZE), only: only.join(',') });
    const posts = await this.fetchJson<ApiPost[]>(`/posts.json?${params}`);
    if (posts === null) {
      return;
    }

    for (const post of posts) {
      const fields = queued.get(post.id);
      if (fields === undefined) {
        continue;
      }
      const data: PartialPostData = {};
      fields.forEach(field => Object.assign(data, POST_FIELDS[field]?.read(post)));
      this.merge(post.id, defined(data));
    }
    this.onFetched(posts.map(post => post.id));
  }

  private async fetchVotes(ids: number[]): Promise<void> {
    if (this.userId === undefined) {
      ids.forEach(id => this.merge(id, { vote: 0 }));
      this.onFetched(ids);
      return;
    }

    const params = new URLSearchParams({
      'search[user_id]': String(this.userId),
      'search[post_id]': ids.join(','),
      'search[is_deleted]': 'false',
      'limit': String(BATCH_SIZE),
      'only': 'post_id,score',
    });
    const votes = await this.fetchJson<{ post_id: number; score: number }[]>(`/post_votes.json?${params}`);
    if (votes === null) {
      return;
    }

    // Posts without an active vote from the user aren't in the results.
    ids.forEach(id => this.merge(id, { vote: 0 }));
    votes.forEach(vote => this.merge(vote.post_id, { vote: Math.sign(vote.score) }));
    this.onFetched(ids);
  }

  private merge(id: number, data: Fetched): void {
    this.fetched.set(id, { ...this.fetched.get(id), ...data });
  }

  private async fetchJson<T>(url: string): Promise<T | null> {
    try {
      const response = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.json() as T;
    }
    catch (error) {
      console.warn(`Blacklist2: couldn't fetch ${url}:`, error);
      return null;
    }
  }
}

function chunks<T>(array: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}
