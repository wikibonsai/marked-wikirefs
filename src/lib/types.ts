/** option types for the marked-wikirefs extension */

export interface WikiRefsOptions {
  // render functions    // function declaration expectations below...
  resolveHtmlText: (fname: string) => string | undefined;
  resolveHtmlHref: (fname: string) => string | undefined;
  resolveDocType?: (fname: string) => string | undefined;
  /** false = valid file, invalid header; true or undefined = render the link unchanged */
  resolveMkdnHeader?: (fname: string, header: string) => boolean | undefined;
  resolveEmbedContent?: (fname: string, hText?: string | undefined) => Promise<string | undefined>;
  // metadata functions
  addAttr?: (attrType: string, fname: string) => void;
  addLink?: (linkType: string, fname: string, header?: string) => void;
  addEmbed?: (fname: string, header?: string) => void;
  // render opts
  prepFile?: boolean;
  baseUrl?: string;
  cssNames?: {
    // wiki
    wiki?: string;
    invalid?: string;
    // kinds
    attr?: string;
    link?: string;
    type?: string;
    embed?: string;
    header?: string;
    // types
    reftype?: string;
    doctype?: string;
    // attr
    attrbox?: string;
    attrItem?: string;
    // embed
    embedWrapper?: string;
    embedTitle?: string;
    embedLink?: string;
    embedContent?: string;
    embedLinkIcon?: string;
    linkIcon?: string;
    embedMedia?: string;
    embedAudio?: string;
    embedImage?: string;
    embedPDF?: string;
    embedVideo?: string;
  };
  attrs?: {
    enable?: boolean;
    render?: boolean;
    title?: string;
  };
  links?: {
    enable?: boolean;
  };
  embeds?: {
    enable?: boolean;
    title?: string;
    errorContent?: string;
  };
}

/** the options a caller passes the extension: any WikiRefsOptions field, each optional */
export interface WikiRefsOptionOverrides {
  // render functions
  resolveHtmlText?: (fname: string) => string | undefined;
  resolveHtmlHref?: (fname: string) => string | undefined;
  resolveDocType?: (fname: string) => string | undefined;
  resolveMkdnHeader?: (fname: string, header: string) => boolean | undefined;
  resolveEmbedContent?: (fname: string, hText?: string | undefined) => Promise<string | undefined>;
  // metadata functions
  addAttr?: (attrType: string, fname: string) => void;
  addLink?: (linkType: string, fname: string, header?: string) => void;
  addEmbed?: (fname: string, header?: string) => void;
  // render opts
  prepFile?: boolean;
  baseUrl?: string;
  cssNames?: {
    // wiki
    wiki?: string;
    invalid?: string;
    // kinds
    attr?: string;
    link?: string;
    type?: string;
    embed?: string;
    header?: string;
    // types
    reftype?: string;
    doctype?: string;
    // attr
    attrbox?: string;
    attrItem?: string;
    // embed
    embedWrapper?: string;
    embedTitle?: string;
    embedLink?: string;
    embedContent?: string;
    embedLinkIcon?: string;
    linkIcon?: string;
    embedMedia?: string;
    embedAudio?: string;
    embedImage?: string;
    embedPDF?: string;
    embedVideo?: string;
  };
  attrs?: {
    enable?: boolean;
    render?: boolean;
    title?: string;
  };
  links?: {
    enable?: boolean;
  };
  embeds?: {
    enable?: boolean;
    title?: string;
    errorContent?: string;
  };
}

// Add this interface to extend Marked's types
declare module 'marked' {
  interface Lexer {
    nested: boolean;
  }
}
