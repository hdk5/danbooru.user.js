declare class BlacklistRule {
  constructor(blacklist: Blacklist, string: string);
  string: string;
  match(post: BlacklistPost): boolean;
}

declare class BlacklistPost {
  post: PostHTMLElement;
}

declare class Blacklist {
  static Rule: typeof BlacklistRule;
  static Post: typeof BlacklistPost;

  rules: BlacklistRule[];
  posts: BlacklistPost[];
  apply(): void;
}

declare let Danbooru: {
  Blacklist: typeof Blacklist;
  RelatedTag: {
    current_tags: () => string[];
    update_selected: () => void;
  };
  Utility: {
    splitWords: (string: string | null | undefined) => string[];
  };
};

interface PostHTMLDataset extends DOMStringMap {
  tags: string;
  score: string;
  rating: string;
  uploaderId: string;
  flags: string;
}

interface PostHTMLElement extends HTMLElement {
  readonly dataset: PostHTMLDataset;
}
