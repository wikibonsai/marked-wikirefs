import type { MarkedExtension, Tokens } from 'marked';

import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';

import { WIKI } from './const';


/** the wikilink extension: an inline tokenizer and renderer for `[[wikilinks]]` */
export function wikilinks(opts: any = {}): MarkedExtension {
  return {
    extensions: [
      {
        name: WIKI.LINK,
        level: 'inline',
        start(src: string): number {
          const match: RegExpExecArray | null =
            new RegExp(wikirefs.RGX.WIKI.LINK.source, 'gm').exec(src);
          return match ? 0 : -1;
        },
        tokenizer(src: string): Tokens.Generic | undefined {
          const match: RegExpExecArray | null = wikirefs.RGX.WIKI.LINK.exec(src);
          if (!match || match.length < 1 || match.index !== 0) {
            return undefined;
          }
          const token: Tokens.Generic = {
            type: WIKI.LINK,
            raw: match[0],
            linktype: match[1] ? match[1].trim() : null,
            filename: match[2],
            header: match[3],
            label: match[4],
          };
          return token;
        },
        renderer(token: Tokens.Generic): string {
          // token fields (LINK regex: 1=linktype, 2=filename, 3=header, 4=label)
          const raw: string = token.raw;
          const filename: string = token.filename;
          const linktype: string | null = token.linktype;
          const header: string | undefined = token.header;
          const label: string | null = token.label;
          // opts (resolve using filename only; append #header fragment when present)
          const cssNames: any = opts.cssNames || {};
          let htmlHref: string | undefined = opts.resolveHtmlHref
                                           ? opts.resolveHtmlHref(filename)
                                           : '/' + filename;
          if (htmlHref && header && header.length > 0) {
            const headerSlug: string = twine.slugify(header);
            htmlHref = htmlHref + '#' + headerSlug;
          }
          const htmlText: string | undefined = opts.resolveHtmlText
                                             ? opts.resolveHtmlText(filename)
                                             : filename;
          const doctype: string | undefined = opts.resolveDocType
                                            ? opts.resolveDocType(filename)
                                            : '';
          // invalid
          if (!htmlHref) {
            const css: string = `${cssNames.wiki || 'wiki'} `
                              + `${cssNames.link || 'link'} `
                              + `${cssNames.invalid || 'invalid'}`;
            return `<a class="${css}">`
                 +   twine.escapeHTML(raw)
                 + '</a>';
          // valid
          } else {
            const cssClassArray: string[] = [];
            cssClassArray.push(cssNames.wiki || 'wiki');
            cssClassArray.push(cssNames.link || 'link');
            // linktype
            if (linktype) {
              cssClassArray.push(cssNames.type || 'type');
              const linkTypeSlug: string = twine.slugify(linktype);
              cssClassArray.push((cssNames.reftype || 'reftype__') + linkTypeSlug);
            }
            // doctype
            if (doctype) {
              const docTypeSlug: string = twine.slugify(doctype);
              cssClassArray.push((cssNames.doctype || 'doctype__') + docTypeSlug);
            }
            const css: string = cssClassArray.join(' ');
            // display text
            let displayText: string = filename;
            for (const content of [label, htmlText, filename]) {
              if (typeof content === 'string' && content.length > 0) {
                displayText = content;
                break;
              }
            }
            // valid file, invalid header: two anchors.
            // the file anchor drops the fragment and carries the label;
            // the invalid header anchor carries the full file#fragment href
            // (the consumer's creation trigger)
            let invalidHeader: boolean = false;
            if (header && header.length > 0
              && opts.resolveMkdnHeader && (opts.resolveMkdnHeader(filename, header) === false)) {
              invalidHeader = true;
            }
            // create link
            // note-derived href and text: escape at the render boundary (escapeHTML)
            const fullUrl: string = twine.escapeHTML((opts.baseUrl || '') + htmlHref);
            const fileUrl: string = invalidHeader
                                  ? twine.escapeHTML((opts.baseUrl || '') + htmlHref.replace(/#.*$/, ''))
                                  : fullUrl;
            let html: string = `<a class="${css}" href="${fileUrl}" data-href="${fileUrl}">`
                             +   twine.escapeHTML(displayText)
                             + '</a>';
            if (invalidHeader) {
              const headerCss: string = `${cssNames.wiki || 'wiki'} `
                                      + `${cssNames.header || 'header'} `
                                      + `${cssNames.invalid || 'invalid'}`;
              html += `<a class="${headerCss}" href="${fullUrl}" data-href="${fullUrl}">`
                    +   '#' + twine.escapeHTML(header as string)
                    + '</a>';
            }
            // add metadata
            if (opts.addLink) {
              opts.addLink(linktype || '', filename, header);
            }
            return html;
          }
        },
      },
    ],
  };
}
