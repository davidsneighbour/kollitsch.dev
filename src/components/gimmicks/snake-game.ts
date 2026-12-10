/**
 * Snake, the hidden game of the footer terminal.
 *
 * This module loads only when a visitor types `game` (or `snake`) into the
 * footer prompt (`src/components/layout/footer/footer-terminal.ts`). It
 * creates its modal `<dialog>` on demand, removes it again on close, and
 * runs a step timer only while a round is running and the tab is visible.
 * The snake never moves before the visitor starts a round.
 *
 * The game rules are pure functions (`createSnake()`, `steer()`,
 * `stepSnake()`), tested without a DOM in `SnakeGame.test.ts`.
 *
 * @see documentation/components/gimmicks/snake-game.md
 */

export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Point {
  x: number;
  y: number;
}

export interface SnakeState {
  cols: number;
  rows: number;
  /** Snake cells, head first. */
  snake: Point[];
  /** Direction of the last step. */
  direction: Direction;
  /** Direction for the next step; set by `steer()`. */
  next: Direction;
  /** `null` when the snake fills the whole board. */
  food: Point | null;
  score: number;
  over: boolean;
}

/** Board size in cells, in both directions. */
export const SNAKE_GRID = 16;

/** Step length at the start of a round, in milliseconds. */
export const SNAKE_STEP_MS = 140;

/** Shortest step length, reached as the score grows. */
export const SNAKE_MIN_STEP_MS = 70;

const DELTAS: Record<Direction, Point> = {
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
};

const OPPOSITE: Record<Direction, Direction> = {
  down: 'up',
  left: 'right',
  right: 'left',
  up: 'down',
};

const KEYS: Record<string, Direction> = {
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  a: 'left',
  d: 'right',
  s: 'down',
  w: 'up',
};

/** Place food on a random free cell, or `null` when no cell is free. */
export function placeFood(
  cols: number,
  rows: number,
  snake: Point[],
  random: () => number = Math.random,
): Point | null {
  const taken = new Set(snake.map((p) => p.y * cols + p.x));
  const free: number[] = [];
  for (let cell = 0; cell < cols * rows; cell++) {
    if (!taken.has(cell)) free.push(cell);
  }
  const cell = free[Math.floor(random() * free.length)];
  return cell === undefined
    ? null
    : { x: cell % cols, y: Math.floor(cell / cols) };
}

/** A new round: a three-cell snake in the middle, moving right. */
export function createSnake(
  cols: number = SNAKE_GRID,
  rows: number = SNAKE_GRID,
  random: () => number = Math.random,
): SnakeState {
  const y = Math.floor(rows / 2);
  const x = Math.floor(cols / 2);
  const snake = [
    { x, y },
    { x: x - 1, y },
    { x: x - 2, y },
  ];
  return {
    cols,
    direction: 'right',
    food: placeFood(cols, rows, snake, random),
    next: 'right',
    over: false,
    rows,
    score: 0,
    snake,
  };
}

/** Queue a turn. A reversal into the snake's own neck is ignored. */
export function steer(state: SnakeState, direction: Direction): SnakeState {
  if (state.over || direction === OPPOSITE[state.direction]) return state;
  return { ...state, next: direction };
}

/** Advance one step: move, eat, grow, or end the round on a collision. */
export function stepSnake(
  state: SnakeState,
  random: () => number = Math.random,
): SnakeState {
  if (state.over) return state;
  const [head] = state.snake;
  if (!head) return { ...state, over: true };
  const delta = DELTAS[state.next];
  const next = { x: head.x + delta.x, y: head.y + delta.y };
  const eats =
    state.food !== null && next.x === state.food.x && next.y === state.food.y;
  // The tail moves away in the same step, unless the snake grows.
  const body = eats ? state.snake : state.snake.slice(0, -1);
  const hitsWall =
    next.x < 0 || next.y < 0 || next.x >= state.cols || next.y >= state.rows;
  const hitsSelf = body.some((p) => p.x === next.x && p.y === next.y);
  if (hitsWall || hitsSelf) {
    return { ...state, direction: state.next, over: true };
  }
  const snake = [next, ...body];
  const food = eats
    ? placeFood(state.cols, state.rows, snake, random)
    : state.food;
  return {
    ...state,
    direction: state.next,
    food,
    over: food === null,
    score: state.score + (eats ? 1 : 0),
    snake,
  };
}

/** Step length for a score: a little faster per food, never below the minimum. */
export function stepInterval(score: number, reducedMotion = false): number {
  if (reducedMotion) return SNAKE_STEP_MS;
  return Math.max(SNAKE_MIN_STEP_MS, SNAKE_STEP_MS - score * 3);
}

/** Map a key to a direction, or `null`. */
export function keyDirection(key: string): Direction | null {
  return KEYS[key] ?? KEYS[key.toLowerCase()] ?? null;
}

/** Map a swipe to a direction, or `null` when the swipe is too short. */
export function swipeDirection(
  dx: number,
  dy: number,
  threshold = 24,
): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

export interface SnakeGameOptions {
  /** Called once after the dialog closed and was removed. */
  onClose?: () => void;
}

type Phase = 'ready' | 'running' | 'paused' | 'over';

const DIALOG_HTML = `
  <div class="mb-3 flex items-center justify-between gap-4">
    <p id="snake-title" class="m-0"><span class="text-gray-600 dark:text-gray-400">patrick@dnb:~$</span> snake</p>
    <button type="button" data-snake-close class="-mr-2 min-h-11 cursor-pointer rounded-sm px-2 text-primary-700 underline underline-offset-4 hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 dark:text-primary-600 dark:hover:text-primary-400 dark:focus-visible:outline-primary-500">exit</button>
  </div>
  <canvas data-snake-canvas tabindex="0" role="img" aria-label="Snake playing field" class="block aspect-square w-[min(80vw,24rem)] touch-none rounded-md bg-black/5 text-primary-700 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-white/5 dark:text-primary-500"></canvas>
  <span data-snake-food hidden class="text-gray-900 dark:text-gray-100"></span>
  <p data-snake-status aria-live="polite" class="mt-3 mb-0 whitespace-pre-wrap"></p>
  <p class="mt-1 mb-0 max-w-[min(80vw,24rem)] text-gray-600 dark:text-gray-400">arrows or wasd to steer, or swipe. space to start or pause. esc to close.</p>
`;

const DIALOG_CLASS =
  'm-auto rounded-lg bg-popover p-4 font-jetbrainsmono text-sm text-popover-foreground ring-1 ring-gray-900/10 backdrop:bg-black/60 sm:p-6 dark:ring-gray-100/10';

/** Closes the open game; `null` while no game is open. */
let closeOpenGame: (() => void) | null = null;

/**
 * Open the game in a modal dialog. Returns a function that closes it.
 * Only one game is open at a time; a second call returns the open one.
 */
export function openSnakeGame(options: SnakeGameOptions = {}): () => void {
  if (closeOpenGame) return closeOpenGame;

  const dialog = document.createElement('dialog');
  dialog.className = DIALOG_CLASS;
  dialog.setAttribute('aria-labelledby', 'snake-title');
  dialog.innerHTML = DIALOG_HTML;
  document.body.append(dialog);

  const canvas = dialog.querySelector<HTMLCanvasElement>('[data-snake-canvas]');
  const food = dialog.querySelector<HTMLElement>('[data-snake-food]');
  const status = dialog.querySelector<HTMLElement>('[data-snake-status]');
  const closeButton =
    dialog.querySelector<HTMLButtonElement>('[data-snake-close]');
  const context = canvas?.getContext('2d');
  if (!canvas || !food || !status || !closeButton || !context) {
    dialog.remove();
    throw new Error('Snake: the game dialog could not be created.');
  }

  const controller = new AbortController();
  const { signal } = controller;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let state = createSnake();
  let phase: Phase = 'ready';
  let best = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let swipeStart: Point | null = null;

  const message = (): string => {
    switch (phase) {
      case 'ready':
        return 'space or tap to start';
      case 'paused':
        return 'paused';
      case 'over':
        return state.food === null ? 'you win' : 'game over';
      default:
        return '';
    }
  };

  const draw = (): void => {
    const size = canvas.width;
    const cell = size / state.cols;
    const gap = Math.max(1, cell * 0.08);
    context.clearRect(0, 0, size, size);
    context.fillStyle = getComputedStyle(food).color;
    if (state.food) {
      context.beginPath();
      context.arc(
        (state.food.x + 0.5) * cell,
        (state.food.y + 0.5) * cell,
        cell * 0.3,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
    context.fillStyle = getComputedStyle(canvas).color;
    for (const part of state.snake) {
      context.fillRect(
        part.x * cell + gap / 2,
        part.y * cell + gap / 2,
        cell - gap,
        cell - gap,
      );
    }
    const text = message();
    if (text) {
      context.fillStyle = getComputedStyle(dialog).color;
      context.font = `${Math.round(cell * 0.9)}px "JetBrains Mono Variable", monospace`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(text, size / 2, size / 3);
    }
  };

  const announce = (): void => {
    const text = message();
    status.textContent = `score ${state.score}  best ${best}${text ? `  ${text}` : ''}`;
  };

  const stop = (): void => {
    clearTimeout(timer);
    timer = undefined;
  };

  const schedule = (): void => {
    stop();
    if (phase !== 'running' || document.hidden) return;
    timer = setTimeout(tick, stepInterval(state.score, motion.matches));
  };

  function tick(): void {
    const score = state.score;
    state = stepSnake(state);
    best = Math.max(best, state.score);
    if (state.over) phase = 'over';
    if (state.over || state.score !== score) announce();
    draw();
    schedule();
  }

  const setPhase = (value: Phase): void => {
    phase = value;
    announce();
    draw();
    schedule();
  };

  const toggle = (): void => {
    if (phase === 'running') return setPhase('paused');
    if (phase === 'over') state = createSnake();
    setPhase('running');
  };

  const turn = (direction: Direction): void => {
    if (phase === 'over') return;
    state = steer(state, direction);
    if (phase !== 'running') setPhase('running');
  };

  const resize = (): void => {
    const box = canvas.getBoundingClientRect();
    const size = Math.round(box.width * window.devicePixelRatio);
    if (size && canvas.width !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    draw();
  };

  dialog.addEventListener(
    'keydown',
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const direction = keyDirection(event.key);
      if (direction) {
        event.preventDefault();
        turn(direction);
      } else if (
        (event.key === ' ' || event.key === 'Enter') &&
        event.target !== closeButton
      ) {
        event.preventDefault();
        toggle();
      } else if (event.key === 'p' || event.key === 'P') {
        if (phase === 'running' || phase === 'paused') toggle();
      }
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      swipeStart = { x: event.clientX, y: event.clientY };
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerup',
    (event) => {
      if (!swipeStart) return;
      const direction = swipeDirection(
        event.clientX - swipeStart.x,
        event.clientY - swipeStart.y,
      );
      swipeStart = null;
      if (direction) turn(direction);
      else toggle();
    },
    { signal },
  );
  canvas.addEventListener(
    'pointercancel',
    () => {
      swipeStart = null;
    },
    { signal },
  );
  closeButton.addEventListener('click', () => dialog.close(), { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && phase === 'running') setPhase('paused');
    },
    { signal },
  );
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  dialog.addEventListener(
    'close',
    () => {
      stop();
      controller.abort();
      observer.disconnect();
      dialog.remove();
      closeOpenGame = null;
      options.onClose?.();
    },
    { signal },
  );

  dialog.showModal();
  canvas.focus();
  announce();
  resize();

  closeOpenGame = () => {
    if (dialog.open) dialog.close();
  };
  return closeOpenGame;
}
