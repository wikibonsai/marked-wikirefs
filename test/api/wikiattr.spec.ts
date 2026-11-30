import { testRender } from './setup';


describe('wikiattr; placement', () => {

  it('a wikiattr line in a numbered list item renders as a typed wikilink', testRender({
    mkdn: '1. :attrtype::[[fname-a]]\n',
    html: '<ol>\n'
        +   '<li><a class="wiki link type reftype__attrtype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a></li>\n'
        + '</ol>\n',
  }));

  it('a wikiattr line in a blockquote renders as a typed wikilink', testRender({
    mkdn: '> :attrtype::[[fname-a]]\n',
    html: '<blockquote>\n'
        +   '<p><a class="wiki link type reftype__attrtype" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a></p>\n'
        + '</blockquote>\n',
  }));

  it('a wikiattr line in an indented code block stays code', testRender({
    mkdn: '    :attrtype::[[fname-a]]\n',
    html: '<pre><code>:attrtype::[[fname-a]]\n'
        + '</code></pre>\n',
  }));

  it('a wikiattr line in a fenced code block stays code', testRender({
    mkdn: '```\n'
        + ':attrtype::[[fname-a]]\n'
        + '```\n',
    html: '<pre><code>:attrtype::[[fname-a]]\n'
        + '</code></pre>\n',
  }));

  it('a wikiattr line inside a multi-line code span stays code', testRender({
    mkdn: '`a\n'
        + ':attrtype::[[fname-a]]\n'
        + 'b`\n',
    html: '<p><code>a :attrtype::[[fname-a]] b</code></p>\n',
  }));

  it('a wikiattr line after a closed fenced code block forms the attrbox', testRender({
    mkdn: '```\n'
        + 'code\n'
        + '```\n'
        + ':attrtype::[[fname-a]]\n',
    html: '<aside class="attrbox">\n'
        +   '<dl>\n'
        +     '<div class="attr-item">\n'
        +       '<dt class="reftype__attrtype">attrtype</dt>\n'
        +       '<dd><a class="attr wiki" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a></dd>\n'
        +     '</div>\n'
        +   '</dl>\n'
        + '</aside>\n'
        + '<pre><code>code\n'
        + '</code></pre>\n',
  }));

});
