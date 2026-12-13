# danbooru.user.js

A collection of userscripts and userstyles for Danbooru.

## Installation

### For userscripts:

- Install [Violentmonkey](https://violentmonkey.github.io) _or_ [Tampermonkey](https://tampermonkey.net/) browser extension.
- Download the script.
- An installation prompt will appear. Accept the installation.

_All userscripts are confirmed to work only on latest Firefox + latest Violentmonkey. Other browsers and userscript managers are not tested._

### For userstyles:

Either:

- Use [Stylus](https://add0n.com/stylus.html) browser extension
- Copy style contents (between `@-moz-document domain("donmai.us") {` and the final `}`) to your **Custom CSS style** in [settings](https://danbooru.donmai.us/settings)

## Scripts

### Upload to Danbooru

Adds button for uploading to Danbooru onto various websites.

[Details](readme/upload-to-danbooru.md) | [Install](/dist/upload-to-danbooru.user.js?raw=1) | [Install BetterDiscord plugin](/dist/upload-to-danbooru.bd.plugin.js?raw=1)

_The BetterDiscord plugin is no longer maintained and may not work with the current Discord._

### Blacklist2

Extended blacklist rule syntax, with logical operators, metatags, and other stuff.

[Details](readme/blacklist2.md) | [Install](/dist/blacklist2.user.js?raw=1)

### Plus-Minus

Adds back the "+ -" links next to tags in tag lists.

[Install](/dist/plus-minus.user.js?raw=1)

### Expand Search Box

Replaces the tag search box with a text area that grows to fit long searches.<br>
Enter submits the search, Shift+Enter adds a line break.

[Install](/dist/expand-search-box.user.js?raw=1)

## Abandoned scripts

_These scripts are no longer maintained, for obvious reasons, and may not work with the current Danbooru.
Only their last released builds are kept in `dist/`; their sources were removed, and can be found in the git history._

### Mediaasset Panzoom

Pan & zoom for media assets and uploads.

[Install](/dist/mediaasset-panzoom.user.js?raw=1)

### Editform Dock

Replaces floating post edit window (shift+e) with the docked sidebar, similar to one on the new post page.<br>
Works well with Mediaasset Panzoom.

[Install](/dist/editform-dock.user.js?raw=1)

### Tag Preview

Adds preview pane near related tags to the post create/edit form, showing tags as a tree, with each tag's category, aliases, implications and deprecation status.<br>
Adds buttons to compact/expand the tag string by removing/adding all aliased or implicated tags.<br>
Shows a checkbox near each tag to allow a quick implication tree removal.<br>
Works well with Editform Dock.<br>

[Install](/dist/tag-preview.user.js?raw=1)

### Input Tag Highlight

Adds highlighting to the post create/edit tag input field.

<details>
   <summary>Preview</summary>
   <img src="readme/input-tag-highlight.png" alt="Input Tag Highlight preview">
</details>

[Install](/dist/input-tag-highlight.user.js?raw=1)

### Sticky Search

Makes the search bar whole-page wide and sticked to the top of the page.<br>
When used with [PostModeMenu+](https://danbooru.donmai.us/forum_topics/21812), also makes the post mode menu wide and sticky as well.

[Install](/dist/sticky-search.user.js?raw=1)

### Estimate JPEG Quality

Shows JPEG quantization info on upload/media asset page:

- quantization matrix digest;
- chroma subsampling;
- estimated quality (0-100).

[Install](/dist/estimate-jpeg-quality.user.js?raw=1)

### Estimate WEBP Quality

Shows webp compression info on upload/media asset page:

- lossless or lossy;
- frames count per type for animations;
- estimated quality (0-100) for lossy.

[Install](/dist/estimate-webp-quality.user.js?raw=1)

### Frontpage

Transforms the frontpage (`/`) into the imitation of the old `static-index` page with catgirls counter.

[Install](/dist/frontpage.user.js?raw=1)

### Copy Commentary

Adds tools to copy commentary and apply tag scripts to related posts on the Add Commentary dialog.

<details>
   <summary>Preview</summary>
   <img src="readme/copy-commentary.png" alt="Copy Commentary preview">
</details>

[Install](/dist/copy-commentary.user.js?raw=1)

### Patch Fetch Commentary

Adds a "Fetch (alt.)" button to the Add Commentary dialog that fetches the commentary through another Danbooru instance, set by the `booru` value in the userscript manager's settings (`https://danbooru.donmai.us` by default).

[Install](/dist/patch-fetch-commentary.user.js?raw=1)

### Fix Pixiv Source

Adds a button on the upload page to quickly fix stale pixiv source urls in case of md5-match revisions.

[Install](/dist/fix-pixiv-source.user.js?raw=1)

### Is First Upload?

Shows on the upload and media asset pages whether you were the first to upload the media asset, and how long ago it was created.

[Install](/dist/is-first-upload.user.js?raw=1)

### Fix Twitter Logo

Replaces the Twitter logo on Danbooru with the old one.

[Install](/dist/fix-twitter-logo.user.js?raw=1)

### XHS - Copy DText

Adds a "Copy DText" button on Xiaohongshu note pages to convert note text into DText and copy it.

[Install](/dist/xhs-copy-dtext.user.js?raw=1)

### Old scripts

These scripts were not moved into this repository yet

- [Upload to Gelbooru](https://github.com/hdk5/danbooru.user.js/raw/master/dist/upload-to-gelbooru.user.js)
- [Tag Preview (archived version)](https://gist.github.com/hdk5/be69f7e9e57c643fec130a3f3a46f0a0/raw/danbooru_tag_preview.user.js)
- [Frontpage](https://github.com/hdk5/danbooru-frontpage.user.js/raw/master/danbooru-frontpage.user.js)

## Styles

### AMOLED

Black color scheme + more saturated other colors

[Install](/dist/amoled.user.css?raw=1)
