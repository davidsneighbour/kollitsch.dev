/**
 * Minimal types for the part of jsdom that node-environment unit tests use
 * to build a document (for example `FooterTerminal.test.ts`). jsdom ships
 * without declarations, and `@types/jsdom` lags behind the installed major
 * version.
 */
declare module 'jsdom' {
  export interface ConstructorOptions {
    /** Report the document as visible and enable `requestAnimationFrame`. */
    pretendToBeVisual?: boolean;
    url?: string;
  }

  export class JSDOM {
    public constructor(html?: string, options?: ConstructorOptions);
    public readonly window: Window & typeof globalThis;
  }
}
