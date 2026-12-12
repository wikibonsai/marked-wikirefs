/** the wikiembed extension: inline detection, block hoisting, and async content fill */

import type { MarkedExtension, Tokens } from 'marked';

import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';

import { WIKI } from './const';

interface EmbedPlaceholder {
  filename: string;
  hText?: string | undefined;
}

export function wikiembeds(opts: any = {}): MarkedExtension {
  // track note-embed content placeholders to fill in postprocess (async content resolution)
  const embedPlaceholders: Map<string, EmbedPlaceholder> = new Map();
  const cssNames: any = opts.cssNames || {};

  // one embed's block html (note: <article>; media: <figure>). block content cannot sit in a <p>,
  // so the paragraph renderer below hoists it out of its paragraph.
  function renderEmbedBlock(
    filename: string,
    hText: string | undefined,
    label: string | undefined,
  ): string {
    let htmlHref: string | undefined = opts.resolveHtmlHref
                                     ? opts.resolveHtmlHref(filename)
                                     : '/' + filename;
    if (htmlHref && hText) { htmlHref = htmlHref + '#' + twine.slugify(hText); }
    const htmlText: string = (opts.resolveHtmlText && opts.resolveHtmlText(filename)) || filename;
    const doctype: string | undefined = opts.resolveDocType ? opts.resolveDocType(filename) : '';
    const baseUrl: string = opts.baseUrl || '';
    // metadata
    if (opts.addEmbed) { opts.addEmbed(filename, hText); }

    // media embed -> <figure class="embed-media"> (+ optional <figcaption> from |label)
    if (wikirefs.isMedia(filename)) {
      // note-derived strings land in attributes and text: escape at the render boundary
      const filenameSlug: string = twine.escapeHTML(filename.trim().toLowerCase().replace(/ /g, '-'));
      const mediaExt: string = twine.extname(filename).toLowerCase();
      const mime: string = twine.extname(filename).replace('.', '').toLowerCase();
      const url: string = htmlHref ? twine.escapeHTML(baseUrl + htmlHref) : '';
      const src: string = htmlHref ? ` src="${url}"` : '';
      let media: string;
      if (mediaExt === twine.PDF_EXT) {
        const data: string = url;
        media = `<object class="${cssNames.embedPDF || 'embed-pdf'}"`
              +   ` data="${data}" type="application/pdf">\n`
              +     `<a href="${data}">`
              +       filenameSlug
              +     '</a>\n'
              + '</object>';
      } else if (twine.AUDIO_EXTS.has(mediaExt)) {
        media = `<audio class="${cssNames.embedAudio || 'embed-audio'}"`
              +   ` controls type="audio/${mime}"${src}>`
              + '</audio>';
      } else if (twine.IMAGE_EXTS.has(mediaExt)) {
        media = `<img class="${cssNames.embedImage || 'embed-image'}"${src} alt="${filenameSlug}">`;
      } else if (twine.VIDEO_EXTS.has(mediaExt)) {
        media = `<video class="${cssNames.embedVideo || 'embed-video'}"`
              +   ` controls type="video/${mime}"${src}>`
              + '</video>';
      } else {
        media = 'media error';
      }
      const caption: string = (label !== undefined && label.length > 0)
                            ? '<figcaption>'
                            +   twine.escapeHTML(label)
                            + '</figcaption>\n'
                            : '';
      return `<figure class="${cssNames.embedMedia || 'embed-media'}"`
           +   ` src="${filenameSlug}" alt="${filenameSlug}">\n`
           +     media + '\n'
           +     caption
           + '</figure>\n';
    }

    // note (markdown) embed -> <article class="embed-wrapper">
    const placeholderId: string = `embed-${Math.random().toString(36).substring(2, 15)}`;
    let html: string = `<article class="${cssNames.embedWrapper || 'embed-wrapper'}">\n`;
    // title
    html += `<div class="${cssNames.embedTitle || 'embed-title'}">\n`;
    // note-derived href and text: escape at the render boundary
    const url: string = htmlHref ? twine.escapeHTML(baseUrl + htmlHref) : '';
    const text: string = twine.escapeHTML(htmlText);
    if (htmlHref) {
      const css: string[] = [ cssNames.wiki || 'wiki', cssNames.embed || 'embed' ];
      if (doctype) { css.push((cssNames.doctype || 'doctype__') + twine.slugify(doctype)); }
      html += `<a class="${css.join(' ')}" href="${url}" data-href="${url}">\n`
            +   text + '\n'
            + '</a>\n';
    } else {
      const css: string = `${cssNames.wiki || 'wiki'} `
                        + `${cssNames.embed || 'embed'} `
                        + `${cssNames.invalid || 'invalid'}`;
      html += `<a class="${css}">\n`
            +   text + '\n'
            + '</a>\n';
    }
    html += '</div>\n';
    // link
    html += `<div class="${cssNames.embedLink || 'embed-link'}">\n`;
    if (htmlHref) {
      html += `<a class="${cssNames.embedLinkIcon || 'embed-link-icon'}"`
            +   ` href="${url}" data-href="${url}">\n`;
    } else {
      const css: string = `${cssNames.embedLinkIcon || 'embed-link-icon'} `
                        + `${cssNames.invalid || 'invalid'}`;
      html += `<a class="${css}">\n`;
    }
    html += `<i class="${cssNames.linkIcon || 'link-icon'}">`
          + '</i>\n'
          + '</a>\n'
          + '</div>\n';
    // content (filled in postprocess)
    html += `<div class="${cssNames.embedContent || 'embed-content'}">\n`;
    // no trailing \n after the placeholder:
    // postprocess fills it with content ending in exactly one \n
    html += `<div id="${placeholderId}" class="embed-placeholder"`
          +   ` data-filename="${twine.escapeHTML(filename)}"`
          +   (hText !== undefined ? ` data-header="${twine.escapeHTML(hText)}"` : '') + '>'
          +     'Loading content for \'' + twine.escapeHTML(filename) + '\'...'
          + '</div>';
    html += '</div>\n';
    html += '</article>\n';
    embedPlaceholders.set(placeholderId, { filename, hText });
    return html;
  }

  return {
    async: true,
    // a single inline extension detects every embed;
    // the paragraph renderer hoists it to block level.
    // (safe inside code spans: the codespan tokenizer consumes `![[x]]` first;
    // this matches only at index 0)
    extensions: [
      {
        name: WIKI.EMBED,
        level: 'inline',
        start(src: string): number {
          return src.indexOf('![[');
        },
        tokenizer(src: string): Tokens.Generic | undefined {
          const match: RegExpExecArray | null = wikirefs.RGX.WIKI.EMBED.exec(src);
          if (!match || match.length < 1 || match.index !== 0) {
            return undefined;
          }
          return {
            type: WIKI.EMBED,
            raw: match[0],
            filename: match[1],
            header: match[2],
            label: match[3],
          };
        },
        // fallback for an embed outside a paragraph (heading, list): render the block in place
        renderer(token: Tokens.Generic): string {
          return renderEmbedBlock(token.filename, token.header, token.label);
        },
      },
    ],
    renderer: {
      // hoist: a paragraph with embed tokens splits into sibling <p>s around each block embed.
      // text runs are trimmed; an empty run emits no <p>, so a standalone embed is just the block.
      paragraph(this: any, token: any): string {
        const toks: any[] = token.tokens || [];
        if (!toks.some((t: any) => t.type === WIKI.EMBED)) {
          return '<p>'
               +   this.parser.parseInline(toks)
               + '</p>\n';
        }
        let out: string = '';
        let run: any[] = [];
        const flush = (): void => {
          if (run.length > 0) {
            const inner: string = this.parser.parseInline(run).trim();
            if (inner.length > 0) {
              out += '<p>'
                   +   inner
                   + '</p>\n';
            }
            run = [];
          }
        };
        for (const t of toks) {
          if (t.type === WIKI.EMBED) {
            flush();
            out += renderEmbedBlock(t.filename, t.header, t.label);
          } else {
            run.push(t);
          }
        }
        flush();
        return out;
      },
    },
    hooks: {
      async postprocess(html: string): Promise<string> {
        if (!opts.resolveEmbedContent || embedPlaceholders.size === 0) {
          return html;
        }
        const placeholdersToProcess: Map<string, EmbedPlaceholder> = new Map(embedPlaceholders);
        let processedHtml: string = html;
        embedPlaceholders.clear();
        for (const [placeholderId, { filename, hText }] of placeholdersToProcess.entries()) {
          const placeholderRegex: RegExp = new RegExp(
            `<div id="${placeholderId}" class="embed-placeholder"[^>]*>[^<]*</div>`,
            'g',
          );
          const errorString: string = (opts.embeds?.errorContent || 'Error: Content not found for ')
                                    + '\'' + filename + '\'';
          if (!placeholderRegex.test(processedHtml)) {
            continue;
          }
          let embedContent: string | undefined;
          try {
            embedContent = await opts.resolveEmbedContent(filename, hText);
          } catch (e) {
            const embed: string = '![[' + filename + (hText ? '#' + hText : '') + ']]';
            const message: string = `resolveEmbedContent failed for ${embed}: ${twine.errMsg(e)}`;
            throw new Error(message, { cause: e });
          }
          const filled: string = (embedContent ? embedContent : errorString).replace(/\n+$/, '')
                               + '\n';
          processedHtml = processedHtml.replace(placeholderRegex, () => filled);
        }
        return processedHtml;
      },
    },
  };
}
