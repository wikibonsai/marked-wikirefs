import assert from 'node:assert/strict';

import type { WikiRefsOptions } from '../../src/lib/types';
import { buildMd } from './setup';


// metadata suite: the addAttr / addLink / addEmbed option functions. these hooks assert on
// CAPTURED CALLBACK ARGUMENTS (not rendered html), so each case names the hook to wire, the
// mkdn to render, and the expected recorded call args. the header passed to addLink/addEmbed
// is the RAW header text (unslugified) — the slug is applied only when building the href
// fragment — and both are always called with a (possibly undefined) trailing header slot.

interface MetaCase {
  hook: 'addAttr' | 'addLink' | 'addEmbed';    // metadata option function under test
  mkdn: string;                                // markdown input
  calls: unknown[][];                          // expected captured call arg-tuples
}

const testMeta = (params: MetaCase) => async (): Promise<void> => {
  const calls: unknown[][] = [];
  const capture = (...args: unknown[]): void => { calls.push(args); };
  await buildMd({ [params.hook]: capture } as Partial<WikiRefsOptions>)(params.mkdn);
  assert.deepStrictEqual(calls, params.calls);
};

describe('config; metadata', () => {

  it('addAttr', testMeta({
    hook: 'addAttr',
    mkdn: ':attrtype::[[fname-a]]\n',
    calls: [['attrtype', 'fname-a']],
  }));

  it('addLink', testMeta({
    hook: 'addLink',
    mkdn: ':linktype1::[[fname-a]].',
    calls: [['linktype1', 'fname-a', undefined]],
  }));

  it('addLink; w/ header', testMeta({
    hook: 'addLink',
    mkdn: ':linktype1::[[fname-a#header-text]].',
    calls: [['linktype1', 'fname-a', 'header-text']],
  }));

  it('addEmbed', testMeta({
    hook: 'addEmbed',
    mkdn: '![[fname-a]]\n',
    calls: [['fname-a', undefined]],
  }));

  it('addEmbed; w/ header', testMeta({
    hook: 'addEmbed',
    mkdn: '![[fname-a#header-text]]\n',
    calls: [['fname-a', 'header-text']],
  }));

});
