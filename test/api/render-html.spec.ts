import { testRender } from './setup';


// raw html is text: the extension turns off marked's block html and inline tag tokenizers, so a
// tag line falls through to a paragraph and a tag's characters to text. the wikirefs beside or
// inside the tags parse as in any paragraph, and the text renderer escapes the tags.

describe('render; raw html as text', () => {

  // a tag alone on a line (CommonMark html block type 7) opens no block
  it('a tag line above a wikiembed is escaped text and the embed hoists below it', testRender({
    mkdn: '<img-automatic-association>\n'
        + '![[image.png]]\n',
    html: '<p>&lt;img-automatic-association&gt;</p>\n'
        + '<figure class="embed-media" src="image.png" alt="image.png">\n'
        +   '<img class="embed-image" src="/tests/fixtures/image.png" alt="image.png">\n'
        + '</figure>\n',
  }));

  // a block tag (CommonMark html block type 6) opens no block;
  // the close tag still splits the paragraph
  it('a wikilink between div tags renders and the tags are escaped text', testRender({
    mkdn: '<div>\n'
        + '[[fname-a]]\n'
        + '</div>\n',
    html: '<p>&lt;div&gt;\n'
        +   '<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">title a</a></p>\n'
        + '<p>&lt;/div&gt;</p>\n',
  }));

  // an inline tag forms no token, so a wikilink in its attribute value renders
  it('a wikilink inside an inline tag attribute renders and the tag is escaped text', testRender({
    mkdn: 'a <span title="[[fname-a]]">b</span> c\n',
    html: '<p>'
        +   'a &lt;span title=&quot;'
        +   '<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
        +     'title a'
        +   '</a>'
        +   '&quot;&gt;b&lt;/span&gt; c'
        + '</p>\n',
  }));

});
