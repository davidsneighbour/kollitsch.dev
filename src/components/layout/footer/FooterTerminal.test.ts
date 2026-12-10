// @vitest-environment node
/**
 * Tests for the footer terminal easter egg (`footer-terminal.ts`): command
 * parsing, history, and the DOM lifecycle. The game module is faked, so
 * these tests also prove that it loads only when the `game` command runs.
 * Refs #2277.
 */
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  initFooterTerminal,
  pushHistory,
  runTerminalCommand,
  stepHistory,
  TERMINAL_COMMANDS,
  TERMINAL_MAX_HISTORY,
  TERMINAL_MAX_LINES,
} from './footer-terminal';

type Loader = NonNullable<Parameters<typeof initFooterTerminal>[0]>;

const MARKUP = `
  <div data-footer-shell data-prompt-user="patrick@dnb">
    <div data-footer-shell-output></div>
    <label>
      <span data-footer-shell-before></span><span class="footer-cursor"></span><span data-footer-shell-after></span>
      <input type="text" hidden data-footer-shell-input>
    </label>
  </div>`;

describe('runTerminalCommand', () => {
  it('lists every command for help', () => {
    const result = runTerminalCommand('help');
    expect(result.kind).toBe('output');
    if (result.kind !== 'output') return;
    for (const { name } of TERMINAL_COMMANDS) {
      expect(result.lines.some((line) => line.trim().startsWith(name))).toBe(
        true,
      );
    }
  });

  it('starts the game for game and snake, ignoring case and spaces', () => {
    expect(runTerminalCommand('game')).toEqual({ kind: 'game' });
    expect(runTerminalCommand('  SNAKE  ')).toEqual({ kind: 'game' });
  });

  it('handles clear, exit, and an empty line', () => {
    expect(runTerminalCommand('clear')).toEqual({ kind: 'clear' });
    expect(runTerminalCommand('exit')).toEqual({ kind: 'exit' });
    expect(runTerminalCommand('   ')).toEqual({ kind: 'none' });
  });

  it('reports unknown commands with the typed name', () => {
    expect(runTerminalCommand('rm -rf /')).toEqual({
      kind: 'output',
      lines: ['rm: command not found'],
    });
  });
});

describe('command history', () => {
  it('stays inside the history and the fresh line', () => {
    expect(stepHistory(3, 0, -1)).toBe(0);
    expect(stepHistory(3, 3, -1)).toBe(2);
    expect(stepHistory(3, 3, 1)).toBe(3);
  });

  it('skips empty lines and direct repeats, and keeps a bounded list', () => {
    expect(pushHistory(['help'], ' help ')).toEqual(['help']);
    expect(pushHistory(['help'], '  ')).toEqual(['help']);
    let history: string[] = [];
    for (let i = 0; i < TERMINAL_MAX_HISTORY + 5; i++) {
      history = pushHistory(history, `c${i}`);
    }
    expect(history).toHaveLength(TERMINAL_MAX_HISTORY);
    expect(history.at(-1)).toBe(`c${TERMINAL_MAX_HISTORY + 4}`);
  });
});

describe('initFooterTerminal', () => {
  let dom: JSDOM;
  let input: HTMLInputElement;
  let output: HTMLElement;

  const type = (value: string): void => {
    input.value = value;
    input.setSelectionRange(value.length, value.length);
    input.dispatchEvent(new dom.window.Event('input'));
  };
  const press = (key: string, init: KeyboardEventInit = {}): void => {
    input.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', {
        cancelable: true,
        key,
        ...init,
      }),
    );
  };
  const run = (command: string): void => {
    type(command);
    press('Enter');
  };
  const lines = (): string[] =>
    [...output.children].map((line) => line.textContent ?? '');

  beforeEach(() => {
    dom = new JSDOM(`<!doctype html><body>${MARKUP}</body>`);
    vi.stubGlobal('document', dom.window.document);
    vi.stubGlobal('AbortController', dom.window.AbortController);
    const found = dom.window.document.querySelector<HTMLInputElement>(
      '[data-footer-shell-input]',
    );
    const log = dom.window.document.querySelector<HTMLElement>(
      '[data-footer-shell-output]',
    );
    if (!found || !log) throw new Error('Test markup is incomplete.');
    input = found;
    output = log;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('does nothing on a page without the terminal', () => {
    dom.window.document.body.replaceChildren();
    expect(() => initFooterTerminal()()).not.toThrow();
  });

  it('shows the input only once the script runs', () => {
    expect(input.hidden).toBe(true);
    initFooterTerminal();
    expect(input.hidden).toBe(false);
  });

  it('mirrors the typed text around the caret', () => {
    initFooterTerminal();
    input.value = 'snake';
    input.setSelectionRange(2, 2);
    input.dispatchEvent(new dom.window.Event('input'));
    const doc = dom.window.document;
    expect(doc.querySelector('[data-footer-shell-before]')?.textContent).toBe(
      'sn',
    );
    expect(doc.querySelector('[data-footer-shell-after]')?.textContent).toBe(
      'ake',
    );
  });

  it('echoes the command and prints its output', () => {
    initFooterTerminal();
    run('help');
    expect(lines()[0]).toBe('patrick@dnb:~$ help');
    expect(lines()[1]).toBe('available commands:');
    expect(input.value).toBe('');
    run('nope');
    expect(lines().at(-1)).toBe('nope: command not found');
  });

  it('clears the screen with clear and with Ctrl+L', () => {
    initFooterTerminal();
    run('help');
    run('clear');
    expect(lines()).toEqual([]);
    run('help');
    press('l', { ctrlKey: true });
    expect(lines()).toEqual([]);
  });

  it('keeps only the newest output lines', () => {
    initFooterTerminal();
    for (let i = 0; i < TERMINAL_MAX_LINES; i++) run(`x${i}`);
    expect(output.childElementCount).toBe(TERMINAL_MAX_LINES);
    expect(lines().at(-1)).toBe(
      `x${TERMINAL_MAX_LINES - 1}: command not found`,
    );
  });

  it('recalls earlier commands with the arrow keys', () => {
    initFooterTerminal();
    run('help');
    run('nope');
    press('ArrowUp');
    expect(input.value).toBe('nope');
    press('ArrowUp');
    expect(input.value).toBe('help');
    press('ArrowDown');
    press('ArrowDown');
    expect(input.value).toBe('');
  });

  it('loads the game only when the game command runs', async () => {
    const close = vi.fn();
    const openSnakeGame = vi.fn(() => close);
    const load = vi.fn(async () => ({ openSnakeGame })) as unknown as Loader;
    const cleanup = initFooterTerminal(load);
    run('help');
    expect(load).not.toHaveBeenCalled();
    run('game');
    await vi.waitFor(() => expect(openSnakeGame).toHaveBeenCalledOnce());
    expect(load).toHaveBeenCalledOnce();
    cleanup();
    expect(close).toHaveBeenCalledOnce();
  });

  it('reports a failed game load without throwing', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {
      /* Expected failure. */
    });
    const load = vi.fn(async () => {
      throw new Error('offline');
    }) as unknown as Loader;
    initFooterTerminal(load);
    run('snake');
    await vi.waitFor(() =>
      expect(lines().at(-1)).toBe('game: failed to load, try again later'),
    );
    expect(error).toHaveBeenCalledOnce();
  });

  it('releases its listeners on cleanup', () => {
    const cleanup = initFooterTerminal();
    cleanup();
    run('help');
    expect(lines()).toEqual([]);
  });
});
