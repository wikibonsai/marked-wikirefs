import { testRender, testRenderRejects } from './setup';


describe('wikiembed; content and fallbacks', () => {

  context('content resolver', () => {

    it('a rejecting content resolver rejects the parse, naming the embed', testRenderRejects({
      opts: {
        resolveEmbedContent: (): Promise<string | undefined> =>
          Promise.reject(new Error('unreadable')),
      },
      mkdn: '![[fname-a]]\n',
      message: /^resolveEmbedContent failed for !\[\[fname-a\]\]: unreadable$/m,
      cause: 'unreadable',
    }));

    it('a throwing resolver rejects the parse, naming the header too', testRenderRejects({
      opts: {
        resolveEmbedContent: (): Promise<string | undefined> => { throw new Error('unreadable'); },
      },
      mkdn: '![[fname-a#Header]]\n',
      message: /^resolveEmbedContent failed for !\[\[fname-a#Header\]\]: unreadable$/m,
      cause: 'unreadable',
    }));

    it('a resolver rejection that is not an Error keeps its text', testRenderRejects({
      opts: { resolveEmbedContent: (): Promise<string | undefined> => Promise.reject('offline') },
      mkdn: '![[fname-a]]\n',
      message: /^resolveEmbedContent failed for !\[\[fname-a\]\]: offline$/m,
      cause: 'offline',
    }));

    it('trailing newlines in the resolved content collapse to one', testRender({
      opts: {
        resolveEmbedContent: async (): Promise<string | undefined> =>
          '<p>body</p>' + '\n'.repeat(3),
      },
      mkdn: '![[fname-a]]\n',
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
          +     '<p>body</p>\n'
          +   '</div>\n'
          + '</article>\n',
    }));

  });

  context('unresolved', () => {

    it('an unresolved note embed renders invalid title and icon anchors', testRender({
      opts: { resolveHtmlHref: (): string | undefined => undefined },
      mkdn: '![[fname-a]]\n',
      html: '<article class="embed-wrapper">\n'
          +   '<div class="embed-title">\n'
          +     '<a class="wiki embed invalid">\n'
          +       'title a\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-link">\n'
          +     '<a class="embed-link-icon invalid">\n'
          +       '<i class="link-icon"></i>\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-content">\n'
          +     'Error: Content not found for \'fname-a\'\n'
          +   '</div>\n'
          + '</article>\n',
    }));

    it('an unresolved pdf embed renders an object with an empty data url', testRender({
      opts: { resolveHtmlHref: (): string | undefined => undefined },
      mkdn: '![[doc.pdf]]\n',
      html: '<figure class="embed-media" src="doc.pdf" alt="doc.pdf">\n'
          +   '<object class="embed-pdf" data="" type="application/pdf">\n'
          +     '<a href="">doc.pdf</a>\n'
          +   '</object>\n'
          + '</figure>\n',
    }));

  });

  context('outside a paragraph', () => {

    it('an embed in a list item renders the article inside the item', testRender({
      mkdn: '- ![[fname-a]]\n',
      html: '<ul>\n'
          +   '<li><article class="embed-wrapper">\n'
          +       '<div class="embed-title">\n'
          +         '<a class="wiki embed" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">\n'
          +           'title a\n'
          +         '</a>\n'
          +       '</div>\n'
          +       '<div class="embed-link">\n'
          +         '<a class="embed-link-icon" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">\n'
          +           '<i class="link-icon"></i>\n'
          +         '</a>\n'
          +       '</div>\n'
          +       '<div class="embed-content">\n'
          +         'Error: Content not found for \'fname-a\'\n'
          +       '</div>\n'
          +     '</article>\n'
          +   '</li>\n'
          + '</ul>\n',
    }));

  });

});
