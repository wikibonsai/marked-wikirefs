import type { MarkedExtension } from 'marked';

import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';

import { WIKI } from './const';


export function wikilinks(opts: any = {}): MarkedExtension {
  return {
    extensions: [
      {
        name: WIKI.LINK,
        level: 'inline',
        start(src: string) {
          const match: RegExpExecArray | null = new RegExp(wikirefs.RGX.WIKI.LINK.source, 'gm').exec(src);
          return match ? 0 : -1;
        },
        tokenizer(src: string) {
          const match: RegExpExecArray | null = wikirefs.RGX.WIKI.LINK.exec(src);
          if (!match || match.length < 1 || match.index !== 0) {
            return undefined;
          }
          const token = {
            type: WIKI.LINK,
            raw: match[0],
            linktype: match[1] ? match[1].trim() : null,
            filename: match[2],
            header: match[3],
            label: match[4],
          };
          return token;
        },
        renderer(token: any) {
          // token fields (LINK regex: 1=linktype, 2=filename, 3=header, 4=label)
          const raw: string = token.raw;
          const filename: string = token.filename;
          const linktype: string | null = token.linktype;
          const header: string | undefined = token.header;
          const label: string | null = token.label;
          // opts (resolve using filename only; append #header fragment when present)
          const cssNames: any = opts.cssNames || {};
          let htmlHref: string | undefined = opts.resolveHtmlHref ? opts.resolveHtmlHref(filename) : '/' + filename;
          if (htmlHref && header && header.length > 0) {
            const headerSlug: string = twine.slugify(header);
            htmlHref = htmlHref + '#' + headerSlug;
          }
          const htmlText: string | undefined = opts.resolveHtmlText ? opts.resolveHtmlText(filename) : filename;
          const doctype: string | undefined = opts.resolveDocType ? opts.resolveDocType(filename) : '';
          // invalid
          if (!htmlHref) {
            return `<a class="${cssNames.wiki || 'wiki'} ${cssNames.link || 'link'} ${cssNames.invalid || 'invalid'}">${twine.escapeHTML(raw)}</a>`;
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
            // valid file, invalid header: the dead fragment materializes as an invalid
            // span (a label replaces a healthy link's display, but a dead fragment
            // still renders after it)
            let headerSpan: string = '';
            if (header && header.length > 0
              && opts.resolveMkdnHeader && (opts.resolveMkdnHeader(filename, header) === false)) {
              headerSpan = `<span class="${cssNames.wiki || 'wiki'} ${cssNames.header || 'header'} ${cssNames.invalid || 'invalid'}">#${twine.escapeHTML(header)}</span>`;
            }
            // create link
            // note-derived href + text -- escape at the render boundary (escapeHTML)
            const url: string = twine.escapeHTML((opts.baseUrl || '') + htmlHref);
            const html: string = `<a class="${css}" href="${url}" data-href="${url}">${twine.escapeHTML(displayText)}${headerSpan}</a>`;
            // add metadata
            if (opts.addLink) {
              opts.addLink(linktype || '', filename, header);
            }
            return html;
          }
        }
      }
    ]
  };
} 