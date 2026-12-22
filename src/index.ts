/** the marked extension: parses wikiattrs, wikilinks, and wikiembeds into wiki html */

import type { MarkedExtension } from 'marked';
import { defu } from 'defu';

import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';

import type { WikiRefsOptions, WikiRefsOptionOverrides } from './lib/types';
import { wikiattrs } from './lib/wikiattr';
import { wikilinks } from './lib/wikilink';
import { wikiembeds } from './lib/wikiembed';


/** the extension with `opts` layered over the defaults: an option left out takes its default */
export default function wikirefsExtension(opts: WikiRefsOptionOverrides = {}): MarkedExtension {
  // defaults
  const defaults: WikiRefsOptions = {
    resolveHtmlText: (fname: string) => fname.replace(/-/g, ' '),
    resolveHtmlHref: (fname: string) => {
      const extname: string = wikirefs.isMedia(fname) ? fname.slice(fname.lastIndexOf('.')) : '';
      fname = fname.replace(extname, '');
      return '/' + twine.slugify(fname) + extname;
    },
    resolveEmbedContent: (fname: string, hText?: string | undefined) =>
      Promise.resolve(hText ? fname + ' content at ' + hText : fname + ' content'),
    baseUrl: '',
    cssNames: {
      // wiki
      wiki: 'wiki',
      invalid: 'invalid',
      // kinds
      attr: 'attr',
      link: 'link',
      type: 'type',
      embed: 'embed',
      // types
      reftype: 'reftype__',
      doctype: 'doctype__',
      // attr
      attrbox: 'attrbox',
      attrItem: 'attr-item',
      // embed
      embedWrapper: 'embed-wrapper',
      embedTitle: 'embed-title',
      embedLink: 'embed-link',
      embedContent: 'embed-content',
      embedLinkIcon: 'embed-link-icon',
      linkIcon: 'link-icon',
      embedMedia: 'embed-media',
      embedAudio: 'embed-audio',
      embedImage: 'embed-image',
      embedPDF: 'embed-pdf',
      embedVideo: 'embed-video',
    },
    attrs: {
      enable: true,
      render: true,
      title: 'Attributes',
    },
    links: {
      enable: true,
    },
    embeds: {
      enable: true,
      title: 'Embed Content',
      errorContent: 'Error: Content not found for ',
    },
  };
  // defu: user opts win, defaults fill the gaps
  // (non-mutating; __proto__ and constructor keys are dropped)
  const fullOpts: WikiRefsOptions = defu(opts, defaults) as WikiRefsOptions;
  // merge extensions
  const extension: MarkedExtension = {
    extensions: [],
    async: true,
  };
  const preprocessHooks: Array<(text: string) => string | Promise<string>> = [];
  const postprocessHooks: Array<(html: string) => string | Promise<string>> = [];
  // wikiattrs
  if (fullOpts.attrs && fullOpts.attrs.enable) {
    const attrsExt: MarkedExtension = wikiattrs(fullOpts);
    if (extension.extensions && attrsExt.extensions) {
      extension.extensions = extension.extensions.concat(attrsExt.extensions);
    }
    // Add hooks - only if the extension is enabled
    if (attrsExt.hooks) {
      if (attrsExt.hooks.preprocess) preprocessHooks.push(attrsExt.hooks.preprocess);
      if (attrsExt.hooks.postprocess) postprocessHooks.push(attrsExt.hooks.postprocess);
    }
  }
  // wikilinks
  if (fullOpts.links && fullOpts.links.enable) {
    const linksExt: MarkedExtension = wikilinks(fullOpts);
    if (extension.extensions && linksExt.extensions) {
      extension.extensions = extension.extensions.concat(linksExt.extensions);
    }
    // Add hooks - only if the extension is enabled
    if (linksExt.hooks) {
      if (linksExt.hooks.preprocess) preprocessHooks.push(linksExt.hooks.preprocess);
      if (linksExt.hooks.postprocess) postprocessHooks.push(linksExt.hooks.postprocess);
    }
  }
  // wikiembeds
  if (fullOpts.embeds && fullOpts.embeds.enable) {
    const embedsExt: MarkedExtension = wikiembeds(fullOpts);
    if (extension.extensions && embedsExt.extensions) {
      extension.extensions = extension.extensions.concat(embedsExt.extensions);
    }
    // Add hooks - only if the extension is enabled
    if (embedsExt.hooks) {
      if (embedsExt.hooks.preprocess) preprocessHooks.push(embedsExt.hooks.preprocess);
      if (embedsExt.hooks.postprocess) postprocessHooks.push(embedsExt.hooks.postprocess);
    }
    // Add renderer overrides (e.g. wikiembeds' paragraph hoist)
    if (embedsExt.renderer) {
      extension.renderer = { ...(extension.renderer || {}), ...embedsExt.renderer };
    }
  }
  // the renderer seam conforms marked's output to the CommonMark passthrough wikirefs-spec pins
  type ParagraphRenderer = (this: unknown, token: unknown) => string | false;
  const embedParagraph: ParagraphRenderer | undefined =
    extension.renderer?.paragraph as ParagraphRenderer | undefined;
  extension.renderer = {
    ...(extension.renderer || {}),
    // raw html passes through escaped as text
    html(token: any): string {
      return twine.escapeHTML(token.text);
    },
    // plain text takes the wikirefs escape, with `'` left unescaped
    text(token: any): string | false {
      if (('tokens' in token && token.tokens) || token.escaped) { return false; } // default path
      return twine.escapeHTML(token.text).replace(/&#39;/g, '\'');
    },
    // a paragraph's trailing spaces and tabs are stripped
    paragraph(this: any, token: any): string | false {
      const html: string | false = embedParagraph
                                 ? embedParagraph.call(this, token)
                                 : '<p>'
                                 +   this.parser.parseInline(token.tokens)
                                 + '</p>\n';
      if (html === false) { return false; }
      return html.replace(/[ \t]+<\/p>\n$/, '</p>\n');
    },
  };
  // raw html is text: no html or tag token forms, so a tag line falls through to a paragraph and
  // a tag's characters to text, where the refs parse and the text renderer escapes the tags
  // (an override returning undefined skips marked's tokenizer; false would fall back to it)
  extension.tokenizer = {
    html(): undefined { return undefined; },
    tag(): undefined { return undefined; },
  };
  extension.hooks = {
    async preprocess(markdown: string): Promise<string> {
      let result: string = markdown;
      for (const hook of preprocessHooks) {
        const output: string | Promise<string> = hook(result);
        if (output instanceof Promise) {
          result = await output;
        } else {
          result = output;
        }
      }
      return result;
    },
    async postprocess(html: string): Promise<string> {
      let result: string = html;
      for (const hook of postprocessHooks) {
        const output: string | Promise<string> = hook(result);
        if (output instanceof Promise) {
          result = await output;
        } else {
          result = output;
        }
      }
      return result;
    },
  };
  return extension;
}
