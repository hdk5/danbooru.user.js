# blacklist2

Advanced blacklist rule grammar for Danbooru.

## Supported syntax

- simple tags

  - `blonde_hair`

- `and` expressions

  - `blonde_hair blue_eyes`
  - `blonde_hair and blue_eyes`

- `or` expressions

  - `blonde_hair or blue_eyes`
  - `~blonde_hair ~blue_eyes`

- `not` expressions

  - `-blonde_hair`

- wildcard expressions

  - `*_(cosplay)`

- parentheses

  - `-(blonde_hair blue_eyes)`
  - `(blonde_hair blue_eyes) or (red_hair green_eyes)`

- `rating` metatag

  - `rating:g`
  - `rating:s`
  - `rating:q`
  - `rating:e`
  - `,` is also supported (i.e. `rating:q,e`)

- `score` metatag

  - `score:5`
  - `score:>5`
  - `score:>=5`
  - `score:<5`
  - `score:<=5`
  - `score:5..`
  - `score:..5`
  - `score:5..10`
  - `score:5...10`
  - `score:5,6,7`
  - `score:5,7..9`

- count metatags, all supporting ranges (see `score`)

  - `upvotes`, `downvotes`, `favcount`
  - `tagcount`: the number of tags
  - `arttags`, `copytags`, `chartags`, `gentags`, `metatags`: the number of artist, copyright, character, general and meta tags (e.g. `gentags:<10`)
  - `width`, `height`
  - `id`
  - `uploaderid` (e.g. `uploaderid:748553`)

- `age` metatag

  - `age:<1d`: posted less than a day ago
  - `age:>1w`: posted more than a week ago
  - `age:1d..1w`
  - units: `s`, `mi`/`m`, `h`, `d`, `w`, `mo`, `y` (and longer forms like `days`), combinable from largest to smallest (`1d12h`)
  - e.g. `age:<1d gentags:<10` hides new posts that aren't tagged much yet

- `user` metatag

  - `user:albert`: uploaded by albert

- `status` metatag

  - `status:pending`
  - `status:flagged`
  - `status:deleted`
  - `status:banned`
  - `status:active`

- `has` metatag

  - `has:parent`
  - `has:children`/`has:child`

- `parent` and `child` metatags

  - `parent:none`, `parent:any`, `parent:1234` (the post 1234 and its children)
  - `child:none`, `child:any`

- `is` metatag
  - `is:parent` (`has:children` alias)
  - `is:child` (`has:parent` alias)
  - `is:pending`, `is:flagged`, `is:deleted`, `is:banned`, `is:active` (`status:` aliases)
  - `is:general`, `is:sensitive`, `is:questionable`, `is:explicit` (`rating:` aliases)
  - `is:safe` (`rating:s` alias)
  - `is:nsfw` (`rating:q,e` alias)
  - `is:sfw` (`rating:g,s` alias)

- `upvote` and `downvote` metatags

  - `upvote:me`: posts you upvoted
  - `downvote:me`: posts you downvoted
  - the value doesn't matter: these only match your own votes, like the `upvote:`/`downvote:` tags in tag scripts

## Data that isn't on the page

Thumbnails only carry a post's tags, rating, status, score and uploader. When a rule needs anything else (like `gentags`, `age` or `upvote`, for posts whose vote buttons aren't shown), it's fetched from the API, in one batch per page, and the posts the rule might match stay hidden until it arrives.
