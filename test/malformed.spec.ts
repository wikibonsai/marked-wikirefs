import type { MdFn } from './setup';

import assert from 'node:assert/strict';
import { buildMd } from './setup';


// malformed-input (failure-tier) suite. proves the render path DEGRADES GRACEFULLY on
// malformed wikiref syntax: it never throws, never hangs, and always returns a string.
// where an established no-match / passthrough behavior exists, the raw source text (or its
// recognizable core) is additionally asserted to survive into the output.
//
// NOTE: html-escaping of dangerous characters is intentionally NOT asserted here (that fix
// is pending) — these cases only assert the render path does not crash. mocha's default
// timeout is the hang guard for the absurdly-long-input case (no timeout is raised).

let md: MdFn;

describe('marked-wikirefs: malformed', () => {

  beforeEach(() => {
    md = buildMd();
  });

  // an unclosed wiki open marker never matches — the raw text passes through unchanged.
  it('wikilink; unclosed; no crash; passthrough', async () => {
    const mkdn: string = 'left open [[wikilink\n';
    let actl: string = '';
    await assert.doesNotReject(async () => { actl = await md(mkdn); });
    assert.strictEqual(typeof actl, 'string');
    assert.ok(actl.includes('[[wikilink'), 'unclosed marker text should pass through');
  });

  it('wikilink; empty; no crash', async () => {
    const mkdn: string = 'an empty [[]] link\n';
    let actl: string = '';
    await assert.doesNotReject(async () => { actl = await md(mkdn); });
    assert.strictEqual(typeof actl, 'string');
    assert.ok(actl.includes('[[]]'), 'empty marker text should pass through');
  });

  it('wikilink; nested; no crash', async () => {
    const mkdn: string = 'nested [[a[[b]]]] link\n';
    let actl: string = '';
    await assert.doesNotReject(async () => { actl = await md(mkdn); });
    assert.strictEqual(typeof actl, 'string');
  });

  // mild ReDoS smoke test: mocha's default timeout guards against a hang on the long target.
  it('wikilink; absurdly long target; no crash; completes', async () => {
    const mkdn: string = '[[' + 'a'.repeat(10000) + ']]\n';
    let actl: string = '';
    await assert.doesNotReject(async () => { actl = await md(mkdn); });
    assert.strictEqual(typeof actl, 'string');
    assert.ok(actl.includes('a'.repeat(10000)), 'long target should survive into output');
  });

  // a wikiattr type with no value never matches — the raw text passes through.
  it('wikiattr; type no value; no crash', async () => {
    const mkdn: string = ':attrtype::\n';
    let actl: string = '';
    await assert.doesNotReject(async () => { actl = await md(mkdn); });
    assert.strictEqual(typeof actl, 'string');
    assert.ok(actl.includes(':attrtype::'), 'unmatched attr text should pass through');
  });

  it('wikiattr; unclosed list; no crash', async () => {
    const mkdn: string = ':attrtype::[[\n';
    let actl: string = '';
    await assert.doesNotReject(async () => { actl = await md(mkdn); });
    assert.strictEqual(typeof actl, 'string');
    assert.ok(actl.includes(':attrtype::[['), 'unclosed attr-list text should pass through');
  });

  // html-significant chars in the target: escaping is NOT asserted (pending fix) — only
  // that the render path does not crash and the core text survives.
  it('target; html-significant chars; no crash; escaping not asserted', async () => {
    const mkdn: string = '[[<script>alert(1)</script>]]\n';
    let actl: string = '';
    await assert.doesNotReject(async () => { actl = await md(mkdn); });
    assert.strictEqual(typeof actl, 'string');
    assert.ok(actl.includes('alert(1)'), 'target core text should survive into output');
  });

  // html-significant chars in the label: escaping is NOT asserted (pending fix).
  it('label; html-significant chars; no crash; escaping not asserted', async () => {
    const mkdn: string = '[[fname|"quoted"<label>]]\n';
    let actl: string = '';
    await assert.doesNotReject(async () => { actl = await md(mkdn); });
    assert.strictEqual(typeof actl, 'string');
    assert.ok(actl.includes('label'), 'label core text should survive into output');
  });

  // a document mixing a valid line, an unclosed marker, a malformed attr line, and prose:
  // the valid ref resolves, the malformed fragments pass through, nothing crashes.
  it('mixed; interrupted syntax mid-document; no crash', async () => {
    const mkdn: string =
      'valid [[fname-a]] line\n' +
      'left open [[\n' +
      ':badattr::\n' +
      'trailing prose\n';
    let actl: string = '';
    await assert.doesNotReject(async () => { actl = await md(mkdn); });
    assert.strictEqual(typeof actl, 'string');
    assert.ok(actl.includes('trailing prose'), 'trailing prose should survive into output');
    assert.ok(actl.includes(':badattr::'), 'malformed attr line should pass through');
  });

});
