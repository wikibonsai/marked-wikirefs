import { testRender } from './setup';


describe('wikilink; options', () => {

  it('cssNames.header renames the invalid header anchor class', testRender({
    opts: { cssNames: { header: 'custom-header' }, resolveMkdnHeader: (): boolean => false },
    mkdn: '[[fname-a#missing]]\n',
    html: '<p>'
        +   '<a class="wiki link" href="/tests/fixtures/fname-a" data-href="/tests/fixtures/fname-a">'
        +     'title a'
        +   '</a>'
        +   '<a class="wiki custom-header invalid" href="/tests/fixtures/fname-a#missing" data-href="/tests/fixtures/fname-a#missing">'
        +     '#missing'
        +   '</a>'
        + '</p>\n',
  }));

  it('a header that resolves renders one anchor with the fragment', testRender({
    opts: { resolveMkdnHeader: (): boolean => true },
    mkdn: '[[fname-a#found]]\n',
    html:
      '<p><a class="wiki link" href="/tests/fixtures/fname-a#found" data-href="/tests/fixtures/fname-a#found">title a</a></p>\n',
  }));

  it('baseUrl prefixes the invalid header anchor href', testRender({
    opts: { baseUrl: 'https://garden.io', resolveMkdnHeader: (): boolean => false },
    mkdn: '[[fname-a#missing]]\n',
    html: '<p>'
        +   '<a class="wiki link" href="https://garden.io/tests/fixtures/fname-a" data-href="https://garden.io/tests/fixtures/fname-a">'
        +     'title a'
        +   '</a>'
        +   '<a class="wiki header invalid"'
        +     ' href="https://garden.io/tests/fixtures/fname-a#missing"'
        +     ' data-href="https://garden.io/tests/fixtures/fname-a#missing">'
        +       '#missing'
        +   '</a>'
        + '</p>\n',
  }));

});
