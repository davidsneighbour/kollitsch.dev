// @vitest-environment node
/**
 * Tests for the snake gimmick (`snake-game.ts`): the pure game rules and
 * the dialog lifecycle. The lifecycle tests check that nothing runs before
 * the visitor starts a round, that a hidden tab pauses the step timer, and
 * that closing removes the dialog and every timer. They do not check
 * canvas output. Refs #2277.
 */
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSnake,
  keyDirection,
  openSnakeGame,
  placeFood,
  SNAKE_MIN_STEP_MS,
  SNAKE_STEP_MS,
  type SnakeState,
  steer,
  stepInterval,
  stepSnake,
  swipeDirection,
} from './snake-game';

/** A state with a fixed snake and food, moving right. */
const board = (
  snake: SnakeState['snake'],
  food: SnakeState['food'] = { x: 0, y: 0 },
): SnakeState => ({
  cols: 5,
  direction: 'right',
  food,
  next: 'right',
  over: false,
  rows: 5,
  score: 0,
  snake,
});

describe('snake rules', () => {
  it('starts with three cells and food off the snake', () => {
    const state = createSnake(8, 8, () => 0.5);
    expect(state.snake).toHaveLength(3);
    expect(state.food).not.toBeNull();
    expect(
      state.snake.some((p) => p.x === state.food?.x && p.y === state.food?.y),
    ).toBe(false);
  });

  it('moves one cell per step and keeps its length', () => {
    const state = stepSnake(
      board([
        { x: 2, y: 2 },
        { x: 1, y: 2 },
      ]),
    );
    expect(state.snake).toEqual([
      { x: 3, y: 2 },
      { x: 2, y: 2 },
    ]);
  });

  it('grows and scores when it eats', () => {
    const state = stepSnake(
      board(
        [
          { x: 2, y: 2 },
          { x: 1, y: 2 },
        ],
        { x: 3, y: 2 },
      ),
      () => 0,
    );
    expect(state.snake).toHaveLength(3);
    expect(state.score).toBe(1);
    expect(state.food).not.toEqual({ x: 3, y: 2 });
  });

  it('ends the round at a wall', () => {
    expect(stepSnake(board([{ x: 4, y: 2 }])).over).toBe(true);
  });

  it('ends the round when the head hits the body', () => {
    const state = steer(
      board([
        { x: 2, y: 2 },
        { x: 2, y: 3 },
        { x: 3, y: 3 },
        { x: 3, y: 2 },
        { x: 3, y: 1 },
      ]),
      'down',
    );
    expect(stepSnake(state).over).toBe(true);
  });

  it('may move into the cell its tail leaves', () => {
    const state = steer(
      board([
        { x: 2, y: 2 },
        { x: 2, y: 3 },
        { x: 3, y: 3 },
        { x: 3, y: 2 },
      ]),
      'right',
    );
    expect(stepSnake(state).over).toBe(false);
  });

  it('ignores a reversal into its own neck', () => {
    const state = board([
      { x: 2, y: 2 },
      { x: 1, y: 2 },
    ]);
    expect(steer(state, 'left').next).toBe('right');
    expect(steer(state, 'up').next).toBe('up');
  });

  it('has no food cell left when the snake fills the board', () => {
    const snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];
    expect(placeFood(2, 1, snake)).toBeNull();
  });

  it('speeds up with the score, down to a minimum', () => {
    expect(stepInterval(0)).toBe(SNAKE_STEP_MS);
    expect(stepInterval(5)).toBeLessThan(SNAKE_STEP_MS);
    expect(stepInterval(1000)).toBe(SNAKE_MIN_STEP_MS);
    expect(stepInterval(1000, true)).toBe(SNAKE_STEP_MS);
  });

  it('maps keys and swipes to directions', () => {
    expect(keyDirection('ArrowUp')).toBe('up');
    expect(keyDirection('D')).toBe('right');
    expect(keyDirection('x')).toBeNull();
    expect(swipeDirection(40, 5)).toBe('right');
    expect(swipeDirection(-3, -60)).toBe('up');
    expect(swipeDirection(5, 5)).toBeNull();
  });
});

describe('openSnakeGame lifecycle', () => {
  let dom: JSDOM;

  const dialog = (): HTMLDialogElement | null =>
    dom.window.document.querySelector('dialog');
  const press = (key: string): void => {
    dialog()?.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        key,
      }),
    );
    flush();
  };
  /**
   * Run the one-shot timers jsdom starts on its own. A game step timer
   * reschedules itself, so any timer left afterwards belongs to the game.
   */
  const flush = (): void => {
    vi.runOnlyPendingTimers();
  };

  let closeGame: () => void = () => {
    /* No game is open. */
  };
  const open = (...args: Parameters<typeof openSnakeGame>): (() => void) => {
    closeGame = openSnakeGame(...args);
    return closeGame;
  };

  beforeEach(() => {
    dom = new JSDOM('<!doctype html><body></body>', {
      pretendToBeVisual: true,
    });
    // jsdom starts its own timers; fake only the game's.
    vi.useFakeTimers();
    const { window } = dom;
    const proto = window.HTMLDialogElement.prototype;
    proto.showModal = function showModal(this: HTMLDialogElement): void {
      this.open = true;
    };
    proto.close = function close(this: HTMLDialogElement): void {
      this.open = false;
      this.dispatchEvent(new window.Event('close'));
    };
    const context = new Proxy(
      {},
      {
        get: () => () => {
          /* Canvas calls are not checked. */
        },
        set: () => true,
      },
    );
    window.HTMLCanvasElement.prototype.getContext = (() =>
      context) as unknown as HTMLCanvasElement['getContext'];
    vi.stubGlobal('window', window);
    vi.stubGlobal('document', window.document);
    vi.stubGlobal('AbortController', window.AbortController);
    vi.stubGlobal('getComputedStyle', window.getComputedStyle.bind(window));
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal(
      'ResizeObserver',
      class {
        public observe(): void {
          /* Size changes are not tested. */
        }
        public disconnect(): void {
          /* Nothing to release. */
        }
      },
    );
  });

  afterEach(() => {
    closeGame();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const openAndMeasure = (
    ...args: Parameters<typeof openSnakeGame>
  ): (() => void) => {
    const close = open(...args);
    flush();
    return close;
  };
  const gameTimers = (): number => vi.getTimerCount();

  it('waits for the visitor before the snake moves', () => {
    openAndMeasure();
    expect(dialog()?.open).toBe(true);
    expect(gameTimers()).toBe(0);
    press(' ');
    expect(gameTimers()).toBe(1);
  });

  it('pauses while the tab is hidden', () => {
    openAndMeasure();
    press('ArrowDown');
    expect(gameTimers()).toBe(1);
    Object.defineProperty(dom.window.document, 'hidden', {
      configurable: true,
      value: true,
    });
    dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));
    flush();
    expect(gameTimers()).toBe(0);
  });

  it('keeps one game open and removes everything on close', () => {
    const onClose = vi.fn();
    const close = openAndMeasure({ onClose });
    expect(openSnakeGame()).toBe(close);
    press(' ');
    expect(gameTimers()).toBe(1);
    close();
    flush();
    expect(dialog()).toBeNull();
    expect(gameTimers()).toBe(0);
    expect(onClose).toHaveBeenCalledOnce();
    // A new game can open after the old one closed.
    open()();
    expect(dialog()).toBeNull();
  });
});
