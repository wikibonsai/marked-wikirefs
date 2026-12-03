import assert from 'node:assert/strict';

import * as kernel from '@wikibonsai/kernel-contract';

import { WIKI } from '../../src/lib/const';


// conformance guard: marked-wikirefs keeps its own vocab consts + asserts they align
// with kernel-contract (a devDep only, never imported from src). don't weaken these.

describe('kernel-contract conformation', () => {

  describe('WIKI (construct kinds: marked extension names / token types)', () => {

    it('WIKI.LINK', () => {
      assert.strictEqual(WIKI.LINK, kernel.TERM.CONCRETE.WIKI.LINK);
    });

    it('WIKI.EMBED', () => {
      assert.strictEqual(WIKI.EMBED, kernel.TERM.CONCRETE.WIKI.EMBED);
    });

  });

});
