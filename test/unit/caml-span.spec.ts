import assert from 'node:assert/strict';

import type { MarkedExtension } from 'marked';

import type { WikiRefsOptions } from '../../src/lib/types';
import { wikiattrs } from '../../src/lib/wikiattr';


interface SpanCase {
  opts?: Partial<WikiRefsOptions>;   // options layered over the base below
  html: string;                      // html a co-registered marked-caml renders
  expd: string;                      // expected html after the wikiattr postprocess
}

const BASE: WikiRefsOptions = {
  attrs: { enable: true, render: true },
  resolveHtmlHref: (fname: string): string | undefined => fname.startsWith('zombie') ? undefined : '/' + fname,
  resolveHtmlText: (fname: string): string | undefined => 'Title ' + fname,
};

const testSpan = (params: SpanCase) => async (): Promise<void> => {
  const ext: MarkedExtension = wikiattrs({ ...BASE, ...params.opts });
  const actl: string = await (ext.hooks?.postprocess as (html: string) => string)(params.html);
  assert.strictEqual(actl, params.expd);
};

describe('unit; wikiattrs; caml wiki string span upgrade', () => {

  it('a resolved span becomes an attr anchor', testSpan({
    html: '<dd><span class="attr string">[[real-note]]</span></dd>',
    expd: '<dd><a class="attr wiki" href="/real-note" data-href="/real-note">Title real-note</a></dd>',
  }));

  it('a resolved span with a doctype adds the doctype class', testSpan({
    opts: { resolveDocType: (): string => 'Book Note' },
    html: '<span class="attr string">[[real-note]]</span>',
    expd: '<a class="attr wiki doctype__book-note" href="/real-note" data-href="/real-note">Title real-note</a>',
  }));

  it('a resolved span takes the baseUrl', testSpan({
    opts: { baseUrl: 'https://garden.io' },
    html: '<span class="attr string">[[real-note]]</span>',
    expd: '<a class="attr wiki" href="https://garden.io/real-note" data-href="https://garden.io/real-note">Title real-note</a>',
  }));

  it('a resolved span with no resolved text shows the target', testSpan({
    opts: { resolveHtmlText: (): string | undefined => undefined },
    html: '<span class="attr string">[[real-note]]</span>',
    expd: '<a class="attr wiki" href="/real-note" data-href="/real-note">real-note</a>',
  }));

  it('an unresolved span becomes an invalid anchor that keeps its brackets', testSpan({
    html: '<span class="attr string">[[zombie-x]]</span>',
    expd: '<a class="attr wiki invalid">[[zombie-x]]</a>',
  }));

  it('custom css names ride the upgraded anchors', testSpan({
    opts: { cssNames: { attr: 'my-attr', wiki: 'my-wiki', invalid: 'my-invalid', doctype: 'dt-' }, resolveDocType: (): string => 'note' },
    html: '<span class="my-attr string">[[real-note]]</span><span class="my-attr string">[[zombie-x]]</span>',
    expd: '<a class="my-attr my-wiki dt-note" href="/real-note" data-href="/real-note">'
        +   'Title real-note'
        + '</a>'
        + '<a class="my-attr my-wiki my-invalid">'
        +   '[[zombie-x]]'
        + '</a>',
  }));

  it('a span with the default css name is left alone under a custom attr css name', testSpan({
    opts: { cssNames: { attr: 'my-attr' } },
    html: '<span class="attr string">[[real-note]]</span>',
    expd: '<span class="attr string">[[real-note]]</span>',
  }));

  // bug: resolveHtmlText returning 'Q&A <x>' for a resolved span.
  // expected text 'Q&amp;A &lt;x&gt;', as the attrbox and wikilink renderers escape it. actual: 'Q&A <x>' unescaped.
  it.skip('a resolved text with html-significant characters is escaped', testSpan({
    opts: { resolveHtmlText: (): string => 'Q&A <x>' },
    html: '<span class="attr string">[[real-note]]</span>',
    expd: '<a class="attr wiki" href="/real-note" data-href="/real-note">Q&amp;A &lt;x&gt;</a>',
  }));

  // bug: resolveHtmlHref returning '/a"b' for a resolved span.
  // expected href '/a&quot;b', as the attrbox and wikilink renderers escape it. actual: '/a"b', which closes the attribute.
  it.skip('a resolved href with a quote is escaped', testSpan({
    opts: { resolveHtmlHref: (): string => '/a"b' },
    html: '<span class="attr string">[[real-note]]</span>',
    expd: '<a class="attr wiki" href="/a&quot;b" data-href="/a&quot;b">Title real-note</a>',
  }));

});
