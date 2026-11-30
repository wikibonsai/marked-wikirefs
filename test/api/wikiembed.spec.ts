import { testRender } from './setup';


describe('wikiembed; content and fallbacks', () => {

  context('content resolver', () => {

    it('a rejecting content resolver renders the error content', testRender({
      opts: { resolveEmbedContent: (): Promise<string | undefined> => Promise.reject(new Error('unreadable')) },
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
          +     'Error: Content not found for \'fname-a\'\n'
          +   '</div>\n'
          + '</article>\n',
    }));

    it('a content resolver that throws renders the custom error content', testRender({
      opts: {
        embeds: { errorContent: 'Custom Error Content' },
        resolveEmbedContent: (): Promise<string | undefined> => { throw new Error('unreadable'); },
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
          +     'Custom Error Content\'fname-a\'\n'
          +   '</div>\n'
          + '</article>\n',
    }));

    it('trailing newlines in the resolved content collapse to one', testRender({
      opts: { resolveEmbedContent: async (): Promise<string | undefined> => '<p>body</p>' + '\n'.repeat(3) },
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
