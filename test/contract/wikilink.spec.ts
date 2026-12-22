import { testContract } from './setup';


describe('contract; wikilink', () => {

  context('success', () => {

    it('an untyped wikilink renders an anchor with the default href and text', testContract({
      mkdn: '[[my-note]]\n',
      html: '<p><a class="wiki link" href="/my-note" data-href="/my-note">my note</a></p>\n',
    }));

    it('a typed wikilink mid-line adds the type and reftype classes', testContract({
      mkdn: 'see :linktype::[[my-note]].\n',
      html:
        '<p>see <a class="wiki link type reftype__linktype" href="/my-note" data-href="/my-note">my note</a>.</p>\n',
    }));

    it('a header adds a slugged fragment to the href', testContract({
      mkdn: '[[my-note#Some Header]]\n',
      html:
        '<p><a class="wiki link" href="/my-note#some-header" data-href="/my-note#some-header">my note</a></p>\n',
    }));

    it('a label replaces the display text', testContract({
      mkdn: '[[my-note|My Label]]\n',
      html: '<p><a class="wiki link" href="/my-note" data-href="/my-note">My Label</a></p>\n',
    }));

    it('baseUrl prefixes the href', testContract({
      opts: { baseUrl: 'https://garden.io' },
      mkdn: '[[my-note]]\n',
      html: '<p><a class="wiki link" href="https://garden.io/my-note" data-href="https://garden.io/my-note">my note</a></p>\n',
    }));

    it('custom resolvers set the href and the text', testContract({
      opts: {
        resolveHtmlHref: (fname: string): string => '/notes/' + fname + '.html',
        resolveHtmlText: (fname: string): string => fname.toUpperCase(),
      },
      mkdn: '[[my-note]]\n',
      html:
        '<p><a class="wiki link" href="/notes/my-note.html" data-href="/notes/my-note.html">MY-NOTE</a></p>\n',
    }));

  });

  context('error', () => {

    it('an unresolved wikilink renders an invalid anchor with the raw text', testContract({
      opts: { resolveHtmlHref: (): string | undefined => undefined },
      mkdn: '[[my-note]]\n',
      html: '<p><a class="wiki link invalid">[[my-note]]</a></p>\n',
    }));

    it(
      'a resolved file with an unresolved header renders a second invalid header anchor',
      testContract({
        opts: { resolveMkdnHeader: (): boolean => false },
        mkdn: '[[my-note#Missing]]\n',
        html: '<p>'
            +   '<a class="wiki link" href="/my-note" data-href="/my-note">'
            +     'my note'
            +   '</a>'
            +   '<a class="wiki header invalid" href="/my-note#missing" data-href="/my-note#missing">'
            +     '#Missing'
            +   '</a>'
            + '</p>\n',
      }),
    );

  });

  context('edge', () => {

    it('a label with html-significant characters is escaped', testContract({
      mkdn: '[[my-note|a & <b>]]\n',
      html:
        '<p><a class="wiki link" href="/my-note" data-href="/my-note">a &amp; &lt;b&gt;</a></p>\n',
    }));

    it('a resolved text with html-significant characters is escaped', testContract({
      opts: { resolveHtmlText: (): string => 'Q&A <x>' },
      mkdn: '[[my-note]]\n',
      html:
        '<p><a class="wiki link" href="/my-note" data-href="/my-note">Q&amp;A &lt;x&gt;</a></p>\n',
    }));

    it('a wikilink inside a code span stays code', testContract({
      mkdn: '`[[my-note]]`\n',
      html: '<p><code>[[my-note]]</code></p>\n',
    }));

    it('raw html in the document passes through escaped as text', testContract({
      mkdn: '<div>hi</div>\n',
      html: '<p>&lt;div&gt;hi&lt;/div&gt;</p>\n',
    }));

    it('links.enable false leaves wikilink syntax as text', testContract({
      opts: { links: { enable: false } },
      mkdn: 'see [[my-note]].\n',
      html: '<p>see [[my-note]].</p>\n',
    }));

  });

});
