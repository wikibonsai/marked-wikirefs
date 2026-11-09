// marked-wikirefs' OWN vocab consts (marked extension names / token types; marked
// dispatches renderers on `token.type`, which must equal the extension `name`). Kept
// local so this package needs no runtime dep on kernel-contract — test/kernel-alignment
// (kernel-contract = devDep only) asserts these align with the kernel spec.

export const WIKI: { readonly LINK: 'wikilink'; readonly EMBED: 'wikiembed'; } = {
  LINK  : 'wikilink',
  EMBED : 'wikiembed',
} as const;
