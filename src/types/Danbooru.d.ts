declare class BlacklistRule {
  constructor(blacklist: Blacklist, string: string);
  string: string;
  match(post: BlacklistPost): boolean;
}

declare class BlacklistPost {
  post: HTMLElement;
  applyRules: () => void;
}

// A post element: upstream attaches its blacklist post to it once the blacklist is applied.
interface BlacklistPostElement extends HTMLElement {
  post?: BlacklistPost;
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
