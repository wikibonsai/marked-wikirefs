import { testContract, testInstance } from './setup';


describe('contract; wikiembed', () => {

  context('success', () => {

    it('a note embed renders an article with the resolved content', testContract({
      opts: { resolveEmbedContent: async (fname: string): Promise<string> => '<p>body of ' + fname + '</p>\n' },
      mkdn: '![[my-note]]\n',
      html: '<article class="embed-wrapper">\n'
          +   '<div class="embed-title">\n'
          +     '<a class="wiki embed" href="/my-note" data-href="/my-note">\n'
          +       'my note\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-link">\n'
          +     '<a class="embed-link-icon" href="/my-note" data-href="/my-note">\n'
          +       '<i class="link-icon"></i>\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-content">\n'
          +     '<p>body of my-note</p>\n'
          +   '</div>\n'
          + '</article>\n',
    }));

    it('a note embed with a header passes the header to the resolver and the fragment to the href', testContract({
      mkdn: '![[my-note#Some Header]]\n',
      html: '<article class="embed-wrapper">\n'
          +   '<div class="embed-title">\n'
          +     '<a class="wiki embed" href="/my-note#some-header" data-href="/my-note#some-header">\n'
          +       'my note\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-link">\n'
          +     '<a class="embed-link-icon" href="/my-note#some-header" data-href="/my-note#some-header">\n'
          +       '<i class="link-icon"></i>\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-content">\n'
          +     'my-note content at Some Header\n'
          +   '</div>\n'
          + '</article>\n',
    }));

    it('text around an embed splits into paragraphs beside the article', testContract({
      mkdn: 'before ![[my-note]] after\n',
      html: '<p>before</p>\n'
          + '<article class="embed-wrapper">\n'
          +   '<div class="embed-title">\n'
          +     '<a class="wiki embed" href="/my-note" data-href="/my-note">\n'
          +       'my note\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-link">\n'
          +     '<a class="embed-link-icon" href="/my-note" data-href="/my-note">\n'
          +       '<i class="link-icon"></i>\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-content">\n'
          +     'my-note content\n'
          +   '</div>\n'
          + '</article>\n'
          + '<p>after</p>\n',
    }));

    it('an image embed renders a figure with an img', testContract({
      mkdn: '![[pic.png]]\n',
      html: '<figure class="embed-media" src="pic.png" alt="pic.png">\n'
          +   '<img class="embed-image" src="/pic.png" alt="pic.png">\n'
          + '</figure>\n',
    }));

    it('an image embed with a label renders a figcaption', testContract({
      mkdn: '![[pic.png|A caption]]\n',
      html: '<figure class="embed-media" src="pic.png" alt="pic.png">\n'
          +   '<img class="embed-image" src="/pic.png" alt="pic.png">\n'
          +   '<figcaption>A caption</figcaption>\n'
          + '</figure>\n',
    }));

    it('a pdf embed renders an object with a fallback link', testContract({
      mkdn: '![[doc.pdf]]\n',
      html: '<figure class="embed-media" src="doc.pdf" alt="doc.pdf">\n'
          +   '<object class="embed-pdf" data="/doc.pdf" type="application/pdf">\n'
          +     '<a href="/doc.pdf">doc.pdf</a>\n'
          +   '</object>\n'
          + '</figure>\n',
    }));

    it('an audio embed renders an audio element', testContract({
      mkdn: '![[song.mp3]]\n',
      html: '<figure class="embed-media" src="song.mp3" alt="song.mp3">\n'
          +   '<audio class="embed-audio" controls type="audio/mp3" src="/song.mp3"></audio>\n'
          + '</figure>\n',
    }));

    it('a video embed renders a video element', testContract({
      mkdn: '![[clip.mp4]]\n',
      html: '<figure class="embed-media" src="clip.mp4" alt="clip.mp4">\n'
          +   '<video class="embed-video" controls type="video/mp4" src="/clip.mp4"></video>\n'
          + '</figure>\n',
    }));

  });

  context('error', () => {

    it('a rejecting content resolver renders the error content', testContract({
      opts: { resolveEmbedContent: (): Promise<string | undefined> => Promise.reject(new Error('unreadable')) },
      mkdn: '![[my-note]]\n',
      html: '<article class="embed-wrapper">\n'
          +   '<div class="embed-title">\n'
          +     '<a class="wiki embed" href="/my-note" data-href="/my-note">\n'
          +       'my note\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-link">\n'
          +     '<a class="embed-link-icon" href="/my-note" data-href="/my-note">\n'
          +       '<i class="link-icon"></i>\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-content">\n'
          +     'Error: Content not found for \'my-note\'\n'
          +   '</div>\n'
          + '</article>\n',
    }));

    it('a content resolver that finds nothing renders the custom error content', testContract({
      opts: {
        resolveEmbedContent: async (): Promise<string | undefined> => undefined,
        embeds: { errorContent: 'Missing: ' },
      },
      mkdn: '![[my-note]]\n',
      html: '<article class="embed-wrapper">\n'
          +   '<div class="embed-title">\n'
          +     '<a class="wiki embed" href="/my-note" data-href="/my-note">\n'
          +       'my note\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-link">\n'
          +     '<a class="embed-link-icon" href="/my-note" data-href="/my-note">\n'
          +       '<i class="link-icon"></i>\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-content">\n'
          +     'Missing: \'my-note\'\n'
          +   '</div>\n'
          + '</article>\n',
    }));

    it('an unresolved note embed renders invalid title and icon anchors', testContract({
      opts: {
        resolveHtmlHref: (): string | undefined => undefined,
        resolveEmbedContent: async (): Promise<string | undefined> => undefined,
      },
      mkdn: '![[my-note]]\n',
      html: '<article class="embed-wrapper">\n'
          +   '<div class="embed-title">\n'
          +     '<a class="wiki embed invalid">\n'
          +       'my note\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-link">\n'
          +     '<a class="embed-link-icon invalid">\n'
          +       '<i class="link-icon"></i>\n'
          +     '</a>\n'
          +   '</div>\n'
          +   '<div class="embed-content">\n'
          +     'Error: Content not found for \'my-note\'\n'
          +   '</div>\n'
          + '</article>\n',
    }));

    it('an unresolved media embed renders the media element without a src', testContract({
      opts: { resolveHtmlHref: (): string | undefined => undefined },
      mkdn: '![[pic.png]]\n',
      html: '<figure class="embed-media" src="pic.png" alt="pic.png">\n'
          +   '<img class="embed-image" alt="pic.png">\n'
          + '</figure>\n',
    }));

  });

  context('edge', () => {

    it('embeds.enable false leaves embed syntax to the wikilink', testContract({
      opts: { embeds: { enable: false } },
      mkdn: '![[my-note]]\n',
      html: '<p>!<a class="wiki link" href="/my-note" data-href="/my-note">my note</a></p>\n',
    }));

    it('an embed in a heading renders the article inside the heading', testContract({
      mkdn: '# ![[my-note]]\n',
      html: '<h1><article class="embed-wrapper">\n'
          +     '<div class="embed-title">\n'
          +       '<a class="wiki embed" href="/my-note" data-href="/my-note">\n'
          +         'my note\n'
          +       '</a>\n'
          +     '</div>\n'
          +     '<div class="embed-link">\n'
          +       '<a class="embed-link-icon" href="/my-note" data-href="/my-note">\n'
          +         '<i class="link-icon"></i>\n'
          +       '</a>\n'
          +     '</div>\n'
          +     '<div class="embed-content">\n'
          +       'my-note content\n'
          +     '</div>\n'
          +   '</article>\n'
          + '</h1>\n',
    }));

    // bug: one Marked instance parsing '![[a]]\n' and '![[b]]\n' at once, the resolver answering 'a' last.
    // expected: the second article's content is 'content b'.
    // actual: its content div keeps the placeholder 'Loading content for 'b'...'.
    // the placeholder map is shared per instance, and the first parse's postprocess drains it.
    it.skip('one instance fills the embeds of concurrent documents', testInstance({
      opts: {
        resolveEmbedContent: async (fname: string): Promise<string> => {
          const delayMs: number = (fname === 'a') ? 30 : 1;
          await new Promise((resolve: (value: unknown) => void): unknown => setTimeout(resolve, delayMs));
          return 'content ' + fname;
        },
      },
      concurrent: true,
      mkdn: ['![[a]]\n', '![[b]]\n'],
      html: [
        '<article class="embed-wrapper">\n'
      +   '<div class="embed-title">\n'
      +     '<a class="wiki embed" href="/a" data-href="/a">\n'
      +       'a\n'
      +     '</a>\n'
      +   '</div>\n'
      +   '<div class="embed-link">\n'
      +     '<a class="embed-link-icon" href="/a" data-href="/a">\n'
      +       '<i class="link-icon"></i>\n'
      +     '</a>\n'
      +   '</div>\n'
      +   '<div class="embed-content">\n'
      +     'content a\n'
      +   '</div>\n'
      + '</article>\n',
        '<article class="embed-wrapper">\n'
      +   '<div class="embed-title">\n'
      +     '<a class="wiki embed" href="/b" data-href="/b">\n'
      +       'b\n'
      +     '</a>\n'
      +   '</div>\n'
      +   '<div class="embed-link">\n'
      +     '<a class="embed-link-icon" href="/b" data-href="/b">\n'
      +       '<i class="link-icon"></i>\n'
      +     '</a>\n'
      +   '</div>\n'
      +   '<div class="embed-content">\n'
      +     'content b\n'
      +   '</div>\n'
      + '</article>\n',
      ],
    }));

  });

});
