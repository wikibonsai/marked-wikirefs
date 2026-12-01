# marked-wikirefs

[![A WikiBonsai Project](https://img.shields.io/badge/%F0%9F%8E%8B-A%20WikiBonsai%20Project-brightgreen)](https://github.com/wikibonsai/wikibonsai)
[![underhood: no magic](https://underhood-badge.netlify.app/badges/code-only.svg)](https://underhood-badge.netlify.app)
[![NPM package](https://img.shields.io/npm/v/marked-wikirefs)](https://npmjs.org/package/marked-wikirefs)

A marked plugin to process [[[wikirefs]]](https://github.com/wikibonsai/wikirefs)

Note that this plugin only parses the input -- it is up to you to assign appropriate linking information and/or index relationships (between files).

🕸 Weave a semantic web in your [🎋 WikiBonsai](https://github.com/wikibonsai/wikibonsai) digital garden.

## Install

Install with [npm](https://docs.npmjs.com/cli/v9/commands/npm-install):

```
$ npm install @wikibonsai/marked-wikirefs
```

## Use

```js
import { marked } from 'marked';
import * as wikirefs from '@wikibonsai/wikirefs';
import wikirefsExtension from '@wikibonsai/marked-wikirefs';

const options = {
  resolveHtmlHref: (fname) => {
    const extname = wikirefs.isMedia(fname) ? fname.slice(fname.lastIndexOf('.')) : '';
    fname = fname.replace(extname, '');
    return '/' + fname.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '') + extname;
  },
  resolveHtmlText: (fname) => fname.replace(/-/g, ' '),
  resolveEmbedContent: async (fname, hText) => {
    // Can be async; hText is optional (for ![[file#section]])
    const content = await fetchContent(fname, hText);
    return content;
  },
};

// Add the wikirefs extension to marked
marked.use(wikirefsExtension(options));

// Now parse markdown with wikirefs
const html = await marked.parse('[[wikilink]]');
```

Require style imports work as well:

```js
const wikirefs = require('@wikibonsai/marked-wikirefs');

// if you encounter issues, try:
const wikirefs = require('@wikibonsai/marked-wikirefs').default;
```

## Syntax

For syntax specifications, see the [wikirefs-spec](https://github.com/wikibonsai/wikirefs/tree/main/spec) repo.

### Header / fragment support

Wikilinks and wikiembeds support an optional **header** (fragment) so you can link or embed a specific section:

- **Wikilinks:** `[[file#section]]` or `[[file#Section Title]]` — the link href gets a `#section-slug` fragment appended; display text is the label (if any), else the resolved title.
- **Wikiembeds:** `![[file#section]]` — the embed title/link use the same href with fragment; `resolveEmbedContent(fname, hText)` is called so you can return only that section’s content.

## System

The extension builds one marked extension per construct and merges them into a single `MarkedExtension` with chained preprocess and postprocess hooks. The option resolvers answer where a file lives and what to call it; the metadata hooks report each wikiref found. Wikiref syntax comes from [wikirefs](https://github.com/wikibonsai/wikirefs), slugs and escaping from [twine-utils](https://github.com/wikibonsai/twine-utils).

```mermaid
%% wb:diagram system
%% wb:unbound consumers
%% wb:pkg wikirefs = wikirefs
%% wb:pkg twine = twine-utils
%% wb:role blue = stateless compute
%% wb:role purple = owns state
flowchart BT
    consumers["<b>consumers</b><br/>own the marked instance"]

    extension["<b>extension</b><br/>merges the rules the options enable and chains their hooks<br/>owns: the option defaults and the html, text, and paragraph renderer seam<hr/><i>src/index.ts, src/lib/types.ts, src/lib/const.ts</i>"]

    subgraph rules[" "]
        wikiattr["<b>wikiattr</b><br/>preprocess hook collects attr lines, postprocess hook renders the attrbox<br/>owns: the per-render attr collection<hr/><i>src/lib/wikiattr.ts</i>"]
        wikilink["<b>wikilink</b><br/>inline tokenizer and anchor renderer<br/>owns: nothing<hr/><i>src/lib/wikilink.ts</i>"]
        wikiembed["<b>wikiembed</b><br/>inline tokenizer, paragraph hoist, and async postprocess content fill<br/>owns: the per-render embed placeholders<hr/><i>src/lib/wikiembed.ts</i>"]
    end

    wikirefs["<b>wikirefs</b><br/>the wikiref grammar"]
    twine["<b>twine-utils</b><br/>slugs and html escaping"]

    consumers -->|"options"| extension
    extension -->|"options"| wikiattr
    extension -->|"options"| wikilink
    extension -->|"options"| wikiembed
    consumers -->|"markdown"| rules
    rules -->|"html, metadata calls"| consumers

    wikiattr -.-> wikirefs
    wikilink -.-> wikirefs
    wikiembed -.-> wikirefs
    extension -.-> wikirefs
    wikiattr -.-> twine
    wikilink -.-> twine
    wikiembed -.-> twine
    extension -.-> twine

    style rules stroke:#5a8fd6,stroke-width:2px,fill:none
    style wikiattr stroke:#9b7fc7,stroke-width:2px,fill:none
    style wikiembed stroke:#9b7fc7,stroke-width:2px,fill:none
    style consumers stroke-dasharray:6 4,fill:none
    style wikirefs stroke-dasharray:6 4,fill:none
    style twine stroke-dasharray:6 4,fill:none
```

## Option recommendations

For render output:
- `resolveHtmlText`
- `resolveHtmlHref`
- `resolveEmbedContent`

For `wikiembeds` -- note:
- The file extension is used to identify how the embed should be formatted (audio, image, video, or markdown).
- Embeds are rendered in two phases: the initial pass injects placeholder divs; the async `postprocess` hook then calls `resolveEmbedContent` and replaces each placeholder with the resolved content. Handle self-references and cycles when re-using the same marked instance to render that content.
- For section embeds (`![[file#section]]`), `resolveEmbedContent(fname, hText)` receives the optional `hText` so you can return only that section’s HTML.

For metadata population:
- `addAttr`
- `addLink`
- `addEmbed`
- `prepFile` (useful for clearing a cache for the current markdown file per render)

## Options

### `addAttr: (attrtype: string, fname: string) => void`

Called when a wikiattr references a file; use for metadata or indexing.

### `addLink: (linktype: string, fname: string) => void`

Called when a wikilink is rendered; use for metadata or indexing.

### `addEmbed: (fname: string) => void`

Called when a wikiembed is rendered; use for metadata or indexing.

### `attrs`

These are options wikiattrs-specific options.

If `marked-wikirefs` is being used in conjunction with [`marked-caml`](https://github.com/wikibonsai/marked-caml), `attrs` options may be set in `marked-caml` and will apply to `marked-wikirefs` as well.

#### `attrs.enable`

A boolean property that toggles parsing and rendering wikiattrs on/off.

#### `attrs.render`

A boolean property that toggles rendering wikiattrs on/off. This is useful in the scenario where wikiattrs are used for metadata and not for display purposes; like a yaml-stand-in.

#### `attrs.title`

A string to be rendered in the wikiattrs' attrbox.

### `baseUrl`

A base url that is applied to all urls internally.

### `cssNames`

CSS classnames may be overridden here.

#### `cssNames.attr`

Classname for wikiattrs. Default is `attr`.

#### `cssNames.link`

Classname for wikilinks. Default is `link`.

#### `cssNames.type`

Classname for typed wikilinks. Default is `type`.

#### `cssNames.wiki`

Classname for valid wikirefs. Default is `wiki`.

#### `cssNames.invalid`

Classname for invalid wikirefs. Default is `invalid`.

#### `cssNames.reftype`

Classname for wikiref type. Default is `reftype__` and combined with the slugified form of the user-defined reftype.

#### `cssNames.doctype`

Classname for document type. Default is `doctype__` and combined with the slugified form of the user-defined doctype.

#### `cssNames.attrbox`

Classname for the wikiattr attrbox. Default is `attrbox`.

### `links`

These are wikilinks-specific options.

#### `links.enable`

A boolean property that toggles parsing/rendering wikilinks on/off.

### `prepFile: () => void`

### `resolveDocType: (fname: string) => string | undefined`

Returns the document type for a file (used for CSS classes). Receives the filename; return `undefined` if there is no type.

### `resolveEmbedContent?: (fname: string, hText?: string | undefined) => Promise<string | undefined>`

Invoked for each wikiembed (`![[fname]]` or `![[fname#section]]`) during the async postprocess hook. Returns the HTML to replace the embed placeholder with.

- **`fname`** — the embed target filename (no fragment).
- **`hText`** — optional section/fragment when the user wrote `![[fname#section]]`; you can return only that section’s content. Omit or ignore to return the full document.

Be sure to handle self-references and cycles when re-using the same marked instance to render embedded content.

Return `undefined` when the target has no content: the embed then renders `embeds.errorContent` plus the quoted filename. A resolver that throws or rejects fails the parse: the parse rejects with an `Error` naming the embed as written (`resolveEmbedContent failed for ![[fname#section]]: <the resolver's message>`), with the resolver's error as its `cause`.

### `resolveHtmlHref: (fname: string) => string | undefined`

Returns the URL for a wikilink or wikiembed target. Receives only the **filename** (no `#fragment`); the extension appends the fragment when the user wrote `[[fname#section]]` or `![[fname#section]]`. Return `undefined` if the file doesn’t exist (the ref will render as invalid).

Default: `'/' + fname.trim().toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '')`.

### `resolveMkdnHeader?: (fname: string, header: string) => boolean | undefined`

Answers whether the target file actually contains the markdown heading a `[[fname#header]]` ref points at (match by slug, so `#header-text` and `#Header Text` both resolve). Return `false` for a **valid file, invalid header**: the ref renders as two anchors — a fragment-less valid file anchor plus an `<a class="wiki header invalid">` carrying the full `file#fragment` href (a consumer may intercept it for click-to-create). Return `true` or `undefined` (or omit the option) to render the single valid anchor unchanged — `undefined` means "no index to ask"; never guess invalid.

Default: unset (header existence is never checked).

### `resolveHtmlText: (fname: string) => string | undefined`

Returns the display text for a wikilink or wikiembed (e.g. the document title). Receives the **filename** only. If the user provided a label (`[[fname|label]]`), the label is used instead of this. Return `undefined` to fall back to the filename.

Default: `fname.replace(/-/g, ' ')`.
