import assert from 'node:assert/strict';

import type { MarkedExtension } from 'marked';
import { Marked } from 'marked';

import { wikiembeds } from '../../src/lib/wikiembed';
import { wikilinks } from '../../src/lib/wikilink';


interface FallbackCase {
  ext: MarkedExtension;   // one construct's extension, registered alone
  mkdn: string;           // markdown input
  html: string;           // expected html output, asserted in full
}

const testFallback = (params: FallbackCase) => async (): Promise<void> => {
  const marked: Marked = new Marked();
  marked.use(params.ext);
  const actlHtml: string = await marked.parse(params.mkdn);
  assert.strictEqual(actlHtml, params.html);
};

describe('unit; construct extensions with no options', () => {

  it('wikilinks links the filename as both href and text', testFallback({
    ext: wikilinks(),
    mkdn: '[[my-note]]\n',
    html: '<p><a class="wiki link" href="/my-note" data-href="/my-note">my-note</a></p>\n',
  }));

  it('wikilinks slugs a header into the fragment', testFallback({
    ext: wikilinks(),
    mkdn: '[[my-note#Some Header]]\n',
    html:
      '<p><a class="wiki link" href="/my-note#some-header" data-href="/my-note#some-header">my-note</a></p>\n',
  }));

  it('wikiembeds embeds media from the filename as src', testFallback({
    ext: wikiembeds(),
    mkdn: '![[pic.png]]\n',
    html: '<figure class="embed-media" src="pic.png" alt="pic.png">\n'
        +   '<img class="embed-image" src="/pic.png" alt="pic.png">\n'
        + '</figure>\n',
  }));

});
