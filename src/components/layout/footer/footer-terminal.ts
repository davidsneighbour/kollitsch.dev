/**
 * Footer terminal easter egg.
 *
 * The last footer prompt (`patrick@dnb:~$` with the blinking bar cursor) is
 * an input line. A native `<input>` lies invisibly over the line and holds
 * the text and caret; an `aria-hidden` echo mirrors the value so the bar
 * cursor stays at the caret position and the line keeps its look.
 *
 * Commands are parsed by the pure `runTerminalCommand()`. The `game`
 * command loads the snake gimmick with a dynamic `import()` only when it
 * runs, so the footer never loads game code on page load.
 *
 * @see documentation/components/layout/footer/footer.md
 */

/** What a command does after it is parsed. */
export type TerminalResult =
  | { kind: 'output'; lines: string[] }
  | { kind: 'clear' }
  | { kind: 'exit' }
  | { kind: 'game' }
  | { kind: 'none' };

/** Commands listed by `help`, in display order. */
export const TERMINAL_COMMANDS: ReadonlyArray<{
  name: string;
  description: string;
}> = [
  { description: 'show this list', name: 'help' },
  { description: 'play snake (alias: snake)', name: 'game' },
  { description: 'clear the screen', name: 'clear' },
  { description: 'leave the terminal', name: 'exit' },
];

/** The most output lines the terminal keeps; older lines scroll away. */
export const TERMINAL_MAX_LINES = 24;

/** The most commands the history keeps. */
export const TERMINAL_MAX_HISTORY = 20;

/** Parse one input line and decide what the terminal does with it. */
export function runTerminalCommand(raw: string): TerminalResult {
  const [command = ''] = raw.trim().split(/\s+/);
  const name = command.toLowerCase();
  switch (name) {
    case '':
      return { kind: 'none' };
    case 'help': {
      const width = Math.max(...TERMINAL_COMMANDS.map((c) => c.name.length));
      return {
        kind: 'output',
        lines: [
          'available commands:',
          ...TERMINAL_COMMANDS.map(
            (c) => `  ${c.name.padEnd(width)}  ${c.description}`,
          ),
        ],
      };
    }
    case 'game':
    case 'snake':
      return { kind: 'game' };
    case 'clear':
      return { kind: 'clear' };
    case 'exit':
    case 'logout':
      return { kind: 'exit' };
    default:
      return { kind: 'output', lines: [`${command}: command not found`] };
  }
}

/**
 * Move through the command history. `index` is the current position;
 * `history.length` means "the fresh, unsent line". Returns the new index.
 */
export function stepHistory(
  length: number,
  index: number,
  direction: -1 | 1,
): number {
  return Math.min(length, Math.max(0, index + direction));
}

/** Add a command to the history without repeats or unbounded growth. */
export function pushHistory(history: string[], command: string): string[] {
  const value = command.trim();
  if (!value || history.at(-1) === value) return history;
  return [...history, value].slice(-TERMINAL_MAX_HISTORY);
}

/** The game module, loaded on demand. */
type SnakeModule = typeof import('@components/gimmicks/snake-game');

const loadSnake = (): Promise<SnakeModule> =>
  import('@components/gimmicks/snake-game');

/**
 * Bind the footer terminal. Returns a cleanup function that removes every
 * listener and closes an open game, for `astro:before-swap`.
 */
export function initFooterTerminal(
  load: () => Promise<SnakeModule> = loadSnake,
): () => void {
  const root = document.querySelector<HTMLElement>('[data-footer-shell]');
  const input = root?.querySelector<HTMLInputElement>(
    '[data-footer-shell-input]',
  );
  const output = root?.querySelector<HTMLElement>('[data-footer-shell-output]');
  const before = root?.querySelector<HTMLElement>('[data-footer-shell-before]');
  const after = root?.querySelector<HTMLElement>('[data-footer-shell-after]');
  const cursor = root?.querySelector<HTMLElement>('.footer-cursor');
  if (!root || !input || !output || !before || !after || !cursor) {
    return () => {
      /* No terminal on this page. */
    };
  }

  const controller = new AbortController();
  const { signal } = controller;
  const promptUser = root.dataset['promptUser'] ?? '';
  let history: string[] = [];
  let historyIndex = 0;
  let closeGame: (() => void) | null = null;

  input.hidden = false;

  /** Mirror the value around the caret, and keep the cursor solid while typing. */
  const render = (): void => {
    const caret = input.selectionStart ?? input.value.length;
    before.textContent = input.value.slice(0, caret);
    after.textContent = input.value.slice(caret);
    for (const animation of cursor.getAnimations?.() ?? []) {
      animation.currentTime = 0;
    }
  };

  const print = (lines: string[], className = ''): void => {
    for (const text of lines) {
      const line = document.createElement('p');
      line.className = `footer-shell-line ${className}`.trim();
      line.textContent = text;
      output.append(line);
    }
    while (output.childElementCount > TERMINAL_MAX_LINES) {
      output.firstElementChild?.remove();
    }
  };

  const echo = (command: string): void => {
    const line = document.createElement('p');
    line.className = 'footer-shell-line';
    const user = document.createElement('span');
    user.className = 'footer-prompt-user';
    user.textContent = `${promptUser}:~$`;
    line.append(user, ` ${command}`);
    output.append(line);
  };

  const startGame = async (): Promise<void> => {
    try {
      const snake = await load();
      if (signal.aborted) return;
      closeGame = snake.openSnakeGame({
        onClose: () => {
          closeGame = null;
          input.focus();
        },
      });
    } catch (error) {
      console.error('Footer terminal: the game failed to load.', error);
      print(['game: failed to load, try again later'], 'footer-shell-output');
    }
  };

  const submit = (): void => {
    const command = input.value;
    input.value = '';
    render();
    const result = runTerminalCommand(command);
    if (result.kind === 'clear') {
      output.replaceChildren();
    } else {
      echo(command.trim());
    }
    history = pushHistory(history, command);
    historyIndex = history.length;
    switch (result.kind) {
      case 'output':
        print(result.lines, 'footer-shell-output');
        break;
      case 'exit':
        print(['logout'], 'footer-shell-output');
        input.blur();
        break;
      case 'game':
        print(['starting snake ...'], 'footer-shell-output');
        void startGame();
        break;
      default:
        break;
    }
  };

  input.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        if (!history.length) return;
        event.preventDefault();
        historyIndex = stepHistory(
          history.length,
          historyIndex,
          event.key === 'ArrowUp' ? -1 : 1,
        );
        input.value = history[historyIndex] ?? '';
        input.setSelectionRange(input.value.length, input.value.length);
        render();
      } else if (event.key === 'l' && event.ctrlKey) {
        event.preventDefault();
        output.replaceChildren();
      } else if (
        // Ctrl+C cancels the line, but still copies a selection.
        event.key === 'c' &&
        event.ctrlKey &&
        input.value &&
        input.selectionStart === input.selectionEnd
      ) {
        event.preventDefault();
        echo(`${input.value}^C`);
        input.value = '';
        render();
      }
    },
    { signal },
  );
  input.addEventListener('input', render, { signal });
  // Caret moves without an input event (arrow keys, clicks, selection).
  document.addEventListener(
    'selectionchange',
    () => {
      if (document.activeElement === input) render();
    },
    { signal },
  );

  return () => {
    controller.abort();
    closeGame?.();
    closeGame = null;
  };
}
