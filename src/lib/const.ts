/**
 * marked-wikirefs' own vocab consts: marked extension names / token types (marked
 * dispatches renderers on `token.type`, which must equal the extension `name`). Kept
 * local so the package needs no runtime dep on kernel-contract; test/kernel-conform.spec.ts
 * asserts they align with it.
 */
export const WIKI: { readonly LINK: 'wikilink'; readonly EMBED: 'wikiembed'; } = {
  LINK  : 'wikilink',
  EMBED : 'wikiembed',
} as const;
