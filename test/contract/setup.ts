import assert from 'node:assert/strict';

import { Marked } from 'marked';

import wikirefsExtension from '../../src';


export type ExtensionOptions = Parameters<typeof wikirefsExtension>[0];

export interface ContractCase {
  opts?: ExtensionOptions;   // extension options; the defaults fill the rest
  mkdn: string;              // markdown input
  html: string;              // expected html output, asserted in full
}

// a fresh Marked instance per case with only the extension registered
export const testContract = (params: ContractCase) => async (): Promise<void> => {
  const marked: Marked = new Marked();
  marked.use(wikirefsExtension(params.opts));
  const actlHtml: string = await marked.parse(params.mkdn);
  assert.strictEqual(actlHtml, params.html);
};

export interface InstanceCase {
  opts?: ExtensionOptions;   // extension options; the defaults fill the rest
  concurrent: boolean;       // parse every document at once, or one after another
  mkdn: string[];            // markdown documents, parsed by one Marked instance
  html: string[];            // expected html per document, asserted in full
}

// one Marked instance shared by every document of the case
export const testInstance = (params: InstanceCase) => async (): Promise<void> => {
  const marked: Marked = new Marked();
  marked.use(wikirefsExtension(params.opts));
  const actlHtml: string[] = [];
  if (params.concurrent) {
    const parses: Promise<string>[] = params.mkdn.map((mkdn: string): Promise<string> => marked.parse(mkdn) as Promise<string>);
    actlHtml.push(...await Promise.all(parses));
  } else {
    for (const mkdn of params.mkdn) {
      actlHtml.push(await marked.parse(mkdn));
    }
  }
  assert.deepStrictEqual(actlHtml, params.html);
};
