import type { MarkedExtension } from 'marked';

import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';

import type { WikiRefsOptions } from './types';


interface AttributeCollection {
  [attrtype: string]: string[];
}

/**
 * the wikiattr extension: collects attr lines in preprocess and renders the attrbox in postprocess
 */
export function wikiattrs(opts: WikiRefsOptions): MarkedExtension {

  const attributeCollection: AttributeCollection = {};
  // helpers

  function addToCollection(attrtype: string, filename: string): void {
    if (!attributeCollection[attrtype]) {
      attributeCollection[attrtype] = [];
    }
    attributeCollection[attrtype].push(filename);
    // add metadata
    if (opts.addAttr) {
      opts.addAttr(attrtype, filename);
    }
  }

  // note: not the actual renderer -- wikiattrs are rendered in postprocessing
  function renderAttributeBox(): string {
    if (Object.keys(attributeCollection).length === 0) {
      return '';
    }

    const cssNames: any = opts.cssNames || {};
    let attrboxHtml: string = `<aside class="${cssNames.attrbox || 'attrbox'}">\n`;
    attrboxHtml += '<dl>\n';

    // Render each attribute type and its values
    for (const attrType in attributeCollection) {
      attrboxHtml += '<div class="' + (cssNames.attrItem || 'attr-item') + '">\n';
      // the attrtype's class rides the dt (see wikirefs-spec)
      attrboxHtml += `<dt class="${(cssNames.reftype || 'reftype__') + twine.slugify(attrType)}">`
                   +   twine.escapeHTML(attrType)
                   + '</dt>\n';

      for (const filename of attributeCollection[attrType]) {
        const htmlHref: string | undefined = opts.resolveHtmlHref(filename);
        const htmlText: string | undefined = opts.resolveHtmlText(filename) || filename;
        const doctype: string | undefined = opts.resolveDocType
                                          ? opts.resolveDocType(filename)
                                          : '';
        // invalid
        if (htmlHref === undefined) {
          const wikitext: string = filename || 'error';
          const css: string = `${cssNames.attr || 'attr'} `
                            + `${cssNames.wiki || 'wiki'} `
                            + `${cssNames.invalid || 'invalid'}`;
          const bracketed: string = wikirefs.CONST.MARKER.OPEN
                                  + wikitext
                                  + wikirefs.CONST.MARKER.CLOSE;
          attrboxHtml += '<dd>'
                       +   `<a class="${css}">`
                       +     twine.escapeHTML(bracketed)
                       +   '</a>'
                       + '</dd>\n';

        // valid
        } else {
          const cssClassArray: string[] = [];
          if (attrType) {
            cssClassArray.push(cssNames.attr || 'attr');
          }
          cssClassArray.push(cssNames.wiki || 'wiki');
          // no reftype__ here: the attrtype's class lives on the dt above
          if (doctype) {
            const docTypeSlug: string = twine.slugify(doctype);
            cssClassArray.push((cssNames.doctype || 'doctype__') + docTypeSlug);
          }
          const css: string = cssClassArray.join(' ');
          // note-derived href and text: escape at the render boundary
          const url: string = twine.escapeHTML((opts.baseUrl || '') + htmlHref);
          attrboxHtml += '<dd>'
                       +   `<a class="${css}" href="${url}" data-href="${url}">`
                       +     twine.escapeHTML(htmlText ?? filename)
                       +   '</a>'
                       + '</dd>\n';
        }
      }
      attrboxHtml += '</div>\n';
    }

    attrboxHtml += '</dl>\n'
                 + '</aside>\n';
    return attrboxHtml;
  }

  /**
   * Checks if a matched text is in a valid context for wiki attributes
   * (top of the document: not inside a list item, blockquote, code block, etc.)
   */
  function isTop(content: string, position: number, matchedText: string): boolean {
    // If position is invalid, return false
    if (position < 0 || position >= content.length) {
      return false;
    }

    // Get the first line of the matched text (this is what we check for context patterns)
    const firstLine: string = matchedText.split('\n')[0];

    // Check for invalid contexts in the first line

    // Bullet list item (- * +)
    if (/^ *[-*+]\s/.test(firstLine)) {
      return false;
    }

    // Numbered list item (1. 2. etc)
    if (/^ *\d+[.)]\s/.test(firstLine)) {
      return false;
    }

    // Blockquote
    if (/^ *>\s/.test(firstLine)) {
      return false;
    }

    // Indented code block (4+ spaces or tab)
    if (/^ {4,}|\t/.test(firstLine)) {
      return false;
    }

    // Fenced code block (```)
    if (content.includes('```')) {
      const codeFenceStr: string = '```'; // Simplify for reliability
      const beforeMatch: number = content.substring(0, position).lastIndexOf(codeFenceStr);
      if (beforeMatch >= 0) {
        const afterMatch: number = content.indexOf(codeFenceStr, position);
        // If we found an opening ``` before and a closing ``` after
        if (afterMatch > position) {
          // Simple check: odd number of ``` before position means we're in a code block
          const blockMarkers: number = (content.substring(0, position).match(/```/g) || []).length;
          if (blockMarkers % 2 !== 0) {
            return false;
          }
        }
      }
    }

    // Code span (inline code with backticks)
    if (content.includes('`')) {
      const charsBeforePosition: string = content.substring(0, position);
      const backticksBefore: number = (charsBeforePosition.match(/`/g) || []).length;
      const charsAfterPosition: string = content.substring(position);
      const backticksAfter: number = (charsAfterPosition.match(/`/g) || []).length;

      // If we have an odd number before and at least one after, we're in a code span
      if (backticksBefore % 2 !== 0 && backticksAfter > 0) {
        return false;
      }
    }

    return true;
  }

  return {
    extensions: [], // no tokenizers
    hooks: {
      preprocess(markdown: string): string {
        // Clear the attribute collection
        Object.keys(attributeCollection).forEach(key => {
          delete attributeCollection[key];
        });

        // normalize CRLF to LF: marked does not normalize line endings before this hook
        markdown = markdown.replace(/\r\n/g, '\n');

        // Find all wikiattrs
        const attrMatches: wikirefs.MatchAttr[] = wikirefs.RGX.WIKI.ATTR(markdown);
        let modified: string = markdown;
        const replacements: any[] = [];

        // Collect attributes and identify invalid contexts
        for (const am of attrMatches) {
          if (isTop(markdown, am.start, am.text)) {
            // valid context - process for attribute collection
            const attrtype: string = am.type[0].trim();
            for (const [filename] of am.filenames) {
              addToCollection(attrtype, filename);
            }

            // We don't want this to render in the document, so we'll replace it
            const matchText: string = am.text;
            const start: number = am.start;
            replacements.push({
              start: start,
              end: start + matchText.length,
              original: matchText,
              replacement: '', // Replace with empty string
            });
          }
          // For invalid contexts, we won't modify the content at all
          // This lets it be processed normally (e.g., as code, blockquote, etc.)
          // No escaping needed - just leave it as is
        }
        // Apply replacements in reverse order to not mess up positions
        replacements.sort((a, b) => b.start - a.start);

        for (const r of replacements) {
          modified =
            modified.substring(0, r.start) +
            r.replacement +
            modified.substring(r.end);
        }

        return modified;
      },

      postprocess(html: string): string {
        // a co-registered marked-caml renders wiki attr values as
        // <span class="attr string">[[target]]</span>:
        // upgrade each to a resolved or an invalid anchor.
        // no reftype__ on it: the key rides caml's dt.
        const attr: string = opts.cssNames?.attr || 'attr';
        const wiki: string = opts.cssNames?.wiki || 'wiki';
        html = html.replace(
          new RegExp('<span class="' + attr + ' string">\\[\\[([^\\]]+)\\]\\]</span>', 'g'),
          (_m: string, target: string): string => {
            const href: string | undefined = opts.resolveHtmlHref(target);
            if (href === undefined) {
              // zombie -> invalid, keep the [[brackets]]
              return `<a class="${attr} ${wiki} ${opts.cssNames?.invalid || 'invalid'}">`
                   +   wikirefs.CONST.MARKER.OPEN + target + wikirefs.CONST.MARKER.CLOSE
                   + '</a>';
            }
            // resolver output is note-derived: escape it at the render boundary. the target
            // fallback is already escaped text from marked-caml's span
            const resolved: string | undefined = opts.resolveHtmlText(target);
            const text: string = resolved ? twine.escapeHTML(resolved) : target;
            const doctype: string | undefined = opts.resolveDocType
                                              ? opts.resolveDocType(target)
                                              : '';
            let css: string = `${attr} ${wiki}`;
            if (doctype) {
              css += ` ${opts.cssNames?.doctype || 'doctype__'}${twine.slugify(doctype)}`;
            }
            const url: string = twine.escapeHTML((opts.baseUrl || '') + href);
            return `<a class="${css}" href="${url}" data-href="${url}">`
                 +   text
                 + '</a>';
          },
        );
        // Render attribute box
        const attrboxHtml: string = renderAttributeBox();
        const hasAttrbox: boolean = html.includes(`class="${opts.cssNames?.attrbox || 'attrbox'}"`);
        const doRender: boolean = !!(opts.attrs && opts.attrs.render !== false);

        const result: string = (doRender && attrboxHtml && !hasAttrbox)
                             ? attrboxHtml + html
                             : html;

        // Clear collection after use so state does not leak between parses/tests
        Object.keys(attributeCollection).forEach((key) => {
          delete attributeCollection[key];
        });

        return result;
      },
    },
  };
}

