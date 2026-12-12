import type { WikiRefsOptions } from '../../src/lib/types';

import { testRender } from './setup';


// construct-toggle opts: exactly one of the three wiki constructs enabled. the same four
// inputs run against each — the point is granularity: an input is only transformed by its
// OWN construct; under any other toggle it falls through as plain text (or, for the attr
// line under links-on, is re-read as a typed link).
/* eslint-disable @stylistic/max-len */ // aligned toggle table: one construct on per row
const wikiattrOnly:  Partial<WikiRefsOptions> = { attrs: { enable: true },  links: { enable: false }, embeds: { enable: false } };
const wikilinkOnly:  Partial<WikiRefsOptions> = { attrs: { enable: false }, links: { enable: true },  embeds: { enable: false } };
const wikiembedOnly: Partial<WikiRefsOptions> = { attrs: { enable: false }, links: { enable: false }, embeds: { enable: true }  };
/* eslint-enable @stylistic/max-len */

describe('config; construct toggling', () => {

  // attrs ON, links/embeds OFF: only the attr line becomes an attrbox; link + embed
  // syntax has no active tokenizer, so it survives verbatim as paragraph text.
  context('wikiattrs only', () => {

    it('wikiattr; prefixed', testRender({
      opts: wikiattrOnly,
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<aside class="attrbox">\n'
          +   '<dl>\n'
          +     '<div class="attr-item">\n'
          +       '<dt class="reftype__attrtype">attrtype</dt>\n'
          +       '<dd><a class="attr wiki" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a></dd>\n'
          +     '</div>\n'
          +   '</dl>\n'
          + '</aside>\n',
    }));

    it('wikilink; typed', testRender({
      opts: wikiattrOnly,
      mkdn: ':linktype::[[fname-a]].',
      html: '<p>:linktype::[[fname-a]].</p>\n',
    }));

    it('wikilink; untyped', testRender({
      opts: wikiattrOnly,
      mkdn: '[[fname-a]].',
      html: '<p>[[fname-a]].</p>\n',
    }));

    it('wikiembed; mkdn', testRender({
      opts: wikiattrOnly,
      mkdn: '![[fname-a]].',
      html: '<p>![[fname-a]].</p>\n',
    }));

  });

  // links ON, attrs/embeds OFF: an attr line is re-read as a TYPED LINK (the `:type::`
  // prefix supplies the reftype); an embed's leading `!` is left as literal text with the
  // wikilink rendered after it.
  context('wikilinks only', () => {

    it('wikiattr; prefixed', testRender({
      opts: wikilinkOnly,
      mkdn: ':attrtype::[[fname-a]]\n',
      html:
        '<p><a class="wiki link type reftype__attrtype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a></p>\n',
    }));

    it('wikilink; typed', testRender({
      opts: wikilinkOnly,
      mkdn: ':linktype::[[fname-a]].',
      html:
        '<p><a class="wiki link type reftype__linktype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>.</p>\n',
    }));

    it('wikilink; untyped', testRender({
      opts: wikilinkOnly,
      mkdn: '[[fname-a]].',
      html:
        '<p><a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>.</p>\n',
    }));

    it('wikiembed; mkdn', testRender({
      opts: wikilinkOnly,
      mkdn: '![[fname-a]].',
      html:
        '<p>!<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a>.</p>\n',
    }));

  });

  // embeds ON, attrs/links OFF: only the embed transclusion renders (as a block article,
  // hoisting the trailing '.' into a sibling <p>); attr + link syntax stays as text.
  context('wikiembeds only', () => {

    it('wikiattr; prefixed', testRender({
      opts: wikiembedOnly,
      mkdn: ':attrtype::[[fname-a]]\n',
      html: '<p>:attrtype::[[fname-a]]</p>\n',
    }));

    it('wikilink; typed', testRender({
      opts: wikiembedOnly,
      mkdn: ':linktype::[[fname-a]].',
      html: '<p>:linktype::[[fname-a]].</p>\n',
    }));

    it('wikilink; untyped', testRender({
      opts: wikiembedOnly,
      mkdn: '[[fname-a]].',
      html: '<p>[[fname-a]].</p>\n',
    }));

    it('wikiembed; mkdn', testRender({
      opts: wikiembedOnly,
      mkdn: '![[fname-a]].',
      html: '<article class="embed-wrapper">\n'
          +   '<div class="embed-title">\n'
          +     '<a class="wiki embed" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">\n'
          +       'title a\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-link">\n'
          +     '<a class="embed-link-icon" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">\n'
          +       '<i class="link-icon"></i>\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-content">\n'
          +     'Error: Content not found for \'fname-a\'\n'
          +   '</div>\n'
          + '</article>\n'
          + '<p>.</p>\n',
    }));

  });

});
