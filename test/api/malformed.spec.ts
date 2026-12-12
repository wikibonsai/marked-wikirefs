import assert from 'node:assert/strict';

import type { MdFn } from './setup';
import { buildMd } from './setup';


// malformed-input (failure-tier) suite: on malformed wikiref syntax the render path never throws,
// never hangs, and always returns a string.
// where a no-match passthrough exists, the raw source text (or its recognizable core) is also
// asserted to survive into the output. html escaping is not asserted here.
// mocha's default timeout is the hang guard for the absurdly-long-input case.

interface MalformedCase {
  mkdn: string;
  survives: string[];   // raw text that must pass through into the output
}

const LONG_TARGET: string = 'a'.repeat(10000);

let md: MdFn;

const testMalformed = (params: MalformedCase) => async (): Promise<void> => {
  let actl: string = '';
  await assert.doesNotReject(async () => { actl = await md(params.mkdn); });
  assert.strictEqual(typeof actl, 'string');
  for (const text of params.survives) {
    assert.ok(actl.includes(text), `'${text.slice(0, 20)}' should pass through`);
  }
};

describe('marked-wikirefs: malformed', () => {

  beforeEach(() => {
    md = buildMd();
  });

  // an unclosed wiki open marker never matches; the raw text passes through unchanged.
  it('wikilink; unclosed; no crash; passthrough', testMalformed({
    mkdn: 'left open [[wikilink\n',
    survives: ['[[wikilink'],
  }));

  it('wikilink; empty; no crash', testMalformed({
    mkdn: 'an empty [[]] link\n',
    survives: ['[[]]'],
  }));

  it('wikilink; nested; no crash', testMalformed({
    mkdn: 'nested [[a[[b]]]] link\n',
    survives: [],
  }));

  // mild ReDoS smoke test: mocha's default timeout guards against a hang on the long target.
  it('wikilink; absurdly long target; no crash; completes', testMalformed({
    mkdn: '[[' + LONG_TARGET + ']]\n',
    survives: [LONG_TARGET],
  }));

  // a wikiattr type with no value never matches; the raw text passes through.
  it('wikiattr; type no value; no crash', testMalformed({
    mkdn: ':attrtype::\n',
    survives: [':attrtype::'],
  }));

  it('wikiattr; unclosed list; no crash', testMalformed({
    mkdn: ':attrtype::[[\n',
    survives: [':attrtype::[['],
  }));

  // html-significant chars in the target or label:
  // only no-crash and core-text survival are asserted.
  it('target; html-significant chars; no crash; the text inside survives', testMalformed({
    mkdn: '[[<script>alert(1)</script>]]\n',
    survives: ['alert(1)'],
  }));

  it('label; html-significant chars; no crash; the text inside survives', testMalformed({
    mkdn: '[[fname|"quoted"<label>]]\n',
    survives: ['label'],
  }));

  // a document mixing a valid line, an unclosed marker, a malformed attr line, and prose:
  // the valid ref resolves, the malformed fragments pass through, nothing crashes.
  it('mixed; interrupted syntax mid-document; no crash', testMalformed({
    mkdn: 'valid [[fname-a]] line\n'
        + 'left open [[\n'
        + ':badattr::\n'
        + 'trailing prose\n',
    survives: ['trailing prose', ':badattr::'],
  }));

});
