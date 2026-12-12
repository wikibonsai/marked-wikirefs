import { testContract, testInstance } from './setup';


describe('contract; wikiattr', () => {

  context('success', () => {

    it('a wikiattr line at the top renders an attrbox before the body', testContract({
      mkdn: ':attrtype::[[my-note]]\n'
          + '\n'
          + 'body\n',
      html: '<aside class="attrbox">\n'
          +   '<dl>\n'
          +     '<div class="attr-item">\n'
          +       '<dt class="reftype__attrtype">attrtype</dt>\n'
          +       '<dd><a class="attr wiki" href="/my-note" data-href="/my-note">my note</a></dd>\n'
          +     '</div>\n'
          +   '</dl>\n'
          + '</aside>\n'
          + '<p>body</p>\n',
    }));

    it('several values and types group under their type', testContract({
      mkdn: ':tags::[[a]],[[b]]\n'
          + ':up::[[c]]\n',
      html: '<aside class="attrbox">\n'
          +   '<dl>\n'
          +     '<div class="attr-item">\n'
          +       '<dt class="reftype__tags">tags</dt>\n'
          +       '<dd><a class="attr wiki" href="/a" data-href="/a">a</a></dd>\n'
          +       '<dd><a class="attr wiki" href="/b" data-href="/b">b</a></dd>\n'
          +     '</div>\n'
          +     '<div class="attr-item">\n'
          +       '<dt class="reftype__up">up</dt>\n'
          +       '<dd><a class="attr wiki" href="/c" data-href="/c">c</a></dd>\n'
          +     '</div>\n'
          +   '</dl>\n'
          + '</aside>\n',
    }));

    it('attrs.render false consumes the wikiattr line and renders no attrbox', testContract({
      opts: { attrs: { render: false } },
      mkdn: ':attrtype::[[my-note]]\n'
          + '\n'
          + 'body\n',
      html: '<p>body</p>\n',
    }));

  });

  context('error', () => {

    it(
      'an unresolved wikiattr value renders an invalid item that keeps its brackets',
      testContract({
        opts: { resolveHtmlHref: (): string | undefined => undefined },
        mkdn: ':attrtype::[[my-note]]\n',
        html: '<aside class="attrbox">\n'
            +   '<dl>\n'
            +     '<div class="attr-item">\n'
            +       '<dt class="reftype__attrtype">attrtype</dt>\n'
            +       '<dd><a class="attr wiki invalid">[[my-note]]</a></dd>\n'
            +     '</div>\n'
            +   '</dl>\n'
            + '</aside>\n',
      }),
    );

  });

  context('edge', () => {

    it('crlf line endings still form the attrbox', testContract({
      mkdn: ':attrtype::[[my-note]]\r\n'
          + 'body\r\n',
      html: '<aside class="attrbox">\n'
          +   '<dl>\n'
          +     '<div class="attr-item">\n'
          +       '<dt class="reftype__attrtype">attrtype</dt>\n'
          +       '<dd><a class="attr wiki" href="/my-note" data-href="/my-note">my note</a></dd>\n'
          +     '</div>\n'
          +   '</dl>\n'
          + '</aside>\n'
          + '<p>body</p>\n',
    }));

    it('a wikiattr line in a list item renders as a typed wikilink', testContract({
      mkdn: '- :attrtype::[[my-note]]\n',
      html: '<ul>\n'
          +   '<li><a class="wiki link type reftype__attrtype" href="/my-note" data-href="/my-note">my note</a></li>\n'
          + '</ul>\n',
    }));

    it('a wikiattr line in a fenced code block stays code', testContract({
      mkdn: '```\n'
          + ':attrtype::[[my-note]]\n'
          + '```\n',
      html: '<pre><code>:attrtype::[[my-note]]\n'
          + '</code></pre>\n',
    }));

    it('one instance renders documents in sequence without carrying attrs over', testInstance({
      concurrent: false,
      mkdn: [':attrtype::[[my-note]]\n', 'plain\n'],
      html: [
        '<aside class="attrbox">\n'
      +   '<dl>\n'
      +     '<div class="attr-item">\n'
      +       '<dt class="reftype__attrtype">attrtype</dt>\n'
      +       '<dd><a class="attr wiki" href="/my-note" data-href="/my-note">my note</a></dd>\n'
      +     '</div>\n'
      +   '</dl>\n'
      + '</aside>\n',
        '<p>plain</p>\n',
      ],
    }));

    // bug: one Marked instance parsing ':attrtype::[[my-note]]\n\nfirst\n' and 'second\n' at once.
    // expected: the attrbox, then '<p>first</p>\n'.
    // actual: '<p>first</p>\n' with no attrbox.
    // the attr collection is shared per instance, and the second parse clears it.
    it.skip('one instance renders concurrent documents each with its own attrbox', testInstance({
      concurrent: true,
      mkdn: [
        ':attrtype::[[my-note]]\n'
      + '\n'
      + 'first\n',
        'second\n',
      ],
      html: [
        '<aside class="attrbox">\n'
      +   '<dl>\n'
      +     '<div class="attr-item">\n'
      +       '<dt class="reftype__attrtype">attrtype</dt>\n'
      +       '<dd><a class="attr wiki" href="/my-note" data-href="/my-note">my note</a></dd>\n'
      +     '</div>\n'
      +   '</dl>\n'
      + '</aside>\n'
      + '<p>first</p>\n',
        '<p>second</p>\n',
      ],
    }));

  });

});
