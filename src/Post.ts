// The post data that blacklist rules match against. Every field but `id` and `tags` is optional: `undefined` means
// it isn't known yet (it isn't on the page, and hasn't been fetched from the API).

export interface PostData {
  id: number;
  tags: ReadonlySet<string>;
  rating?: string;
  isPending?: boolean;
  isFlagged?: boolean;
  isDeleted?: boolean;
  isBanned?: boolean;
  score?: number;
  upScore?: number;
  downScore?: number;
  favCount?: number;
  uploaderId?: number;
  uploaderName?: string;
  hasParent?: boolean;
  parentId?: number | null;
  hasChildren?: boolean;
  tagCountArtist?: number;
  tagCountCopyright?: number;
  tagCountCharacter?: number;
  tagCountGeneral?: number;
  tagCountMeta?: number;
  width?: number;
  height?: number;
  createdAt?: number;
  // The current user's vote: 1, -1, or 0 for none.
  vote?: number;
}

export type Field = Exclude<keyof PostData, 'id' | 'tags'>;

// Post fields that may be undefined while they're being collected.
export type PartialPostData = { -readonly [K in Field]?: PostData[K] | undefined };

function int(value: string | undefined): number | undefined {
  if (value === undefined || value === '') {
    return undefined;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function nullableInt(value: string | undefined): number | null | undefined {
  return value === 'null' ? null : int(value);
}

function bool(value: string | undefined): boolean | undefined {
  return value === 'true' ? true : value === 'false' ? false : undefined;
}

function time(value: string | undefined): number | undefined {
  const time = value === undefined ? Number.NaN : Date.parse(value);
  return Number.isNaN(time) ? undefined : time;
}

// The vote and score in the post's vote buttons (`span.post-votes`), if they're on the page: on thumbnails when
// scores are shown, and in the sidebar of the post page.
function readVotes(id: number): PartialPostData {
  const votes = document.querySelector(`span.post-votes[data-id="${id}"]`);
  if (votes === null) {
    return {};
  }

  const vote = votes.querySelector('.post-upvote-link.post-unvote-link')
    ? 1
    : votes.querySelector('.post-downvote-link.post-unvote-link') ? -1 : 0;
  return { vote, score: int(votes.querySelector('.post-score')?.textContent?.trim()) };
}

function attr(element: Element, name: string): string | undefined {
  return element.getAttribute(name) ?? undefined;
}

// On a post's own page, the <body> has the post's numeric, boolean and date attributes as `data-post-*`, with
// `"null"` for empty ones.
function readBody(id: number): PartialPostData {
  const body = document.body;
  if (int(attr(body, 'data-post-id')) !== id) {
    return {};
  }

  const parentId = attr(body, 'data-post-parent-id');
  return {
    upScore: int(attr(body, 'data-post-up-score')),
    downScore: int(attr(body, 'data-post-down-score')),
    favCount: int(attr(body, 'data-post-fav-count')),
    parentId: nullableInt(parentId),
    hasParent: parentId === undefined ? undefined : parentId !== 'null',
    hasChildren: bool(attr(body, 'data-post-has-children')),
    tagCountArtist: int(attr(body, 'data-post-tag-count-artist')),
    tagCountCopyright: int(attr(body, 'data-post-tag-count-copyright')),
    tagCountCharacter: int(attr(body, 'data-post-tag-count-character')),
    tagCountGeneral: int(attr(body, 'data-post-tag-count-general')),
    tagCountMeta: int(attr(body, 'data-post-tag-count-meta')),
    width: int(attr(body, 'data-post-image-width')),
    height: int(attr(body, 'data-post-image-height')),
    createdAt: time(attr(body, 'data-post-created-at')),
  };
}

// Drop the fields that aren't known.
export function defined(data: PartialPostData): Partial<Omit<PostData, 'id' | 'tags'>> {
  return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
}

// Read what the page says about a post from its element (a thumbnail, the post page's image container, or a post on
// the comments page) and the rest of the page.
export function readPost(element: HTMLElement): PostData | null {
  const id = int(attr(element, 'data-id'));
  if (id === undefined) {
    return null;
  }

  const flags = (attr(element, 'data-flags') ?? '').split(' ');
  const post: PartialPostData = {
    rating: attr(element, 'data-rating'),
    isPending: flags.includes('pending'),
    isFlagged: flags.includes('flagged'),
    isDeleted: flags.includes('deleted'),
    isBanned: flags.includes('banned'),
    score: int(attr(element, 'data-score')),
    uploaderId: int(attr(element, 'data-uploader-id')),
    width: int(attr(element, 'data-width')),
    height: int(attr(element, 'data-height')),
  };

  // Thumbnails mark relationships with classes, so a missing class means there's no parent or children.
  if (element.classList.contains('post-preview')) {
    post.hasParent = element.classList.contains('post-status-has-parent');
    post.hasChildren = element.classList.contains('post-status-has-children');
  }

  return {
    ...defined(post),
    ...defined(readBody(id)),
    ...defined(readVotes(id)),
    id,
    tags: new Set((attr(element, 'data-tags') ?? '').toLowerCase().split(' ').filter(Boolean)),
  };
}
