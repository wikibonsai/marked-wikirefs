import assert from 'node:assert/strict';

import { defu } from 'defu';
import { Marked } from 'marked';
import markedFootnote from 'marked-footnote';

import * as twine from '@wikibonsai/twine-utils';
import * as wikirefs from '@wikibonsai/wikirefs';
import type { TestFileData } from '@wikibonsai/wikirefs-spec';
import { fileDataMap, makeMockOptsForRenderOnly } from '@wikibonsai/wikirefs-spec';

import wikirefsExtension from '../../src';
import type { WikiRefsOptions } from '../../src/lib/types';


// shared render-test setup. wikirefs stands alone here; caml is not co-registered
// (caml + wikirefs interop is tested from the caml side, in marked-caml). the embed
// resolver and the exact-html runner live here.

export type MdFn = ((src: string) => Promise<string>) & {
  parse: (src: string, opt?: unknown) => Promise<string>,
};

// build a marked pipeline. async (wikirefs' embed hook). the embed resolver recursively
// renders fixture content w/ cycle detection + header extraction. `extraOpts` layers a
// per-case opts override ON TOP of the render-only mock base (defu: extraOpts wins), so
// config cases can flip toggles / swap resolvers / rename css classes off one shared base.
export function buildMd(
  extraOpts: Partial<WikiRefsOptions> = {},
  ctxOpts?: { docTypes?: boolean },
): MdFn {
  let cycleStack: string[] = [];
  // eslint-disable-next-line prefer-const -- the embed resolver below forward-references `md`
  let md: MdFn;
  // doctype resolution is opt-in (wikiDocTypeCases) — the main suites run without it
  const { resolveDocType, ...sharedBase } = makeMockOptsForRenderOnly();
  const mockOpts: Partial<WikiRefsOptions> = {
    ...sharedBase,
    ...(ctxOpts?.docTypes ? { resolveDocType } : {}),
    // note: it ain't pretty, but it gets the job done...
    resolveEmbedContent: async function(
      filename: string,
      hText?: string | undefined,
    ): Promise<string | undefined> {
      // markdown-only
      if (wikirefs.isMedia(filename)) { return; }
      // cycle detection
      if (!cycleStack) {
        cycleStack = [];
      } else {
        if (cycleStack.includes(filename)) {
          cycleStack = [];
          return 'cycle detected';
        }
      }
      cycleStack.push(filename);
      // get content
      const fakeFile: TestFileData | undefined = fileDataMap.find(
        (fileData: TestFileData) => fileData.filename === filename,
      );
      let mkdnContent: string | undefined = fakeFile ? fakeFile.content : undefined;
      // section extraction via header
      if (mkdnContent && hText && hText.trim().length > 0) {
        const section: string | undefined = twine.getHeaderSection(hText, mkdnContent);
        if (section !== undefined) {
          mkdnContent = section;
        } else {
          cycleStack = [];
          return (mockOpts.embeds?.errorContent || 'Error: Content not found for ')
               + '\'' + filename + '\'';
        }
      }
      let htmlContent: string | undefined;
      if (mkdnContent === undefined) {
        htmlContent = undefined;
      } else if (mkdnContent.length === 0) {
        htmlContent = '';
      } else {
        htmlContent = await md.parse(mkdnContent);
      }
      cycleStack = [];
      return htmlContent;
    },
  };
  // a fresh Marked instance so hooks are not accumulated across builds (a marked
  // singleton would chain preprocess/postprocess on each rebuild).
  const instance: Marked = new Marked();
  instance.setOptions({ gfm: true, async: true });
  instance.use(markedFootnote());
  instance.use(wikirefsExtension(defu(extraOpts, mockOpts)));
  md = ((src: string, opt?: unknown) => instance.parse(src, opt as never)) as MdFn;
  md.parse = (src: string, opt?: unknown) => instance.parse(src, opt as never);
  return md;
}

export interface RenderCase {
  opts?: Partial<WikiRefsOptions>;   // plugin options layered over the mock base
  mkdn: string;                      // markdown input
  html: string;                      // expected html output, asserted in full
}

/**
 * the exact-html runner: a fresh pipeline per case, `opts` layered over the render-only mock base
 */
export const testRender = (params: RenderCase) => async (): Promise<void> => {
  const actlHtml: string = await buildMd(params.opts)(params.mkdn);
  assert.strictEqual(actlHtml, params.html);
};

export interface RejectCase {
  opts?: Partial<WikiRefsOptions>;   // plugin options layered over the mock base
  mkdn: string;                      // markdown input
  message: RegExp;                   // the rejection's message
  cause: string;                     // what it wraps: an Error's message, or the thrown value
}

/**
 * the rejection runner: a fresh pipeline per case, `opts` layered over the render-only mock base
 */
export const testRenderRejects = (params: RejectCase) => async (): Promise<void> => {
  await assert.rejects(
    async (): Promise<string> => buildMd(params.opts)(params.mkdn),
    (e: unknown): boolean => {
      assert.ok(e instanceof Error);
      assert.match(e.message, params.message);
      assert.strictEqual(e.cause instanceof Error ? e.cause.message : e.cause, params.cause);
      return true;
    },
  );
};
