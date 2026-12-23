---
title: SnakeGame
tags: []
created: 2026-12-10T19:00:00+07:00
updated: 2026-12-10T19:00:00+07:00
---

Runs a small snake game in a modal dialogue: the hidden reward of the footer terminal's `game` command.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/gimmicks/snake-game.ts` (no Astro component; the module creates its own dialogue) |
| Data | none |
| Tests | [`src/components/gimmicks/SnakeGame.test.ts`](../../../src/components/gimmicks/SnakeGame.test.ts) |

## Props

This component accepts no props. `openSnakeGame()` takes one optional options object:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onClose` | `() => void` | none | Called once after the dialogue closed and was removed |

## Usage

The footer terminal loads the module on demand. Do not import it statically.

```astro
<script>
  const { openSnakeGame } = await import('@components/gimmicks/snake-game');
  const close = openSnakeGame({ onClose: () => console.log('closed') });
</script>
```

## Behaviour

- `openSnakeGame()` creates a `<dialog>`, appends it to `<body>`, and opens it with `showModal()`. Only one game is open at a time; a second call returns the close function of the open game. Closing (the `exit` button, Escape, or the returned function) stops the timer, removes every listener and the resize observer, removes the dialogue, and calls `onClose`.
- The board has 16 by 16 cells. A round starts with a three-cell snake in the middle, moving right. Nothing moves until the visitor presses Space or Enter, presses a direction key, or taps the board.
- Arrow keys or WASD steer; on touch screens a swipe of at least 24px steers and a tap starts or pauses. Space, Enter, and P pause and continue. A reversal into the snake's own neck is ignored.
- Each food scores one point and grows the snake by one cell. A wall or the snake's own body ends the round; Space starts a new round. The best score is kept while the dialogue is open.
- One `setTimeout` step timer runs only while a round runs. The step starts at 140 ms and gets 3 ms shorter per point, down to 70 ms. Under `prefers-reduced-motion: reduce` it stays at 140 ms. Hiding the tab pauses the round.
- The canvas follows its CSS size and the device pixel ratio (`ResizeObserver`). It reads the snake and food colours from the computed text colour of the canvas and of a hidden swatch, on every frame, so a theme change applies at the next step.
- The score line is an `aria-live="polite"` region that announces each score change and the round state.
- The rules are pure functions (`createSnake()`, `steer()`, `stepSnake()`, `placeFood()`, `stepInterval()`, `keyDirection()`, `swipeDirection()`). The tests cover the rules and the lifecycle: no timer before a round starts, pause on a hidden tab, and full cleanup on close.
