/** Pupil travel from the centre of the eye white, in 400-pixel coordinates. */
const TRAVEL_X = 8;
const TRAVEL_Y = 7;

/** Start before the portrait scrolls into view, so its first frame is right. */
const ACTIVATION_MARGIN = '200px';

/**
 * Last known pointer position in the viewport. It outlives a single portrait,
 * because the pointer can rest while Astro swaps the page.
 */
let point: { x: number; y: number } | null = null;

/** Bound pupil travel to an ellipse, in the portrait's 400-pixel coordinates. */
export function pupilOffset(dx: number, dy: number): { x: number; y: number } {
  const divisor = Math.max(1, Math.hypot(dx / TRAVEL_X, dy / TRAVEL_Y));
  return { x: dx / divisor, y: dy / divisor };
}

/** Enhance the existing link without changing its keyboard or touch behaviour. */
export function initFooterEyes(): () => void {
  const portrait = document.querySelector<HTMLElement>('[data-footer-eyes]');
  if (!portrait)
    return () => {
      /* No portrait to clean up. */
    };
  const pupils = [
    ...portrait.querySelectorAll<HTMLElement>('[data-footer-pupil]'),
  ];
  const controller = new AbortController();
  const { signal } = controller;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let frame = 0;
  const render = (): void => {
    frame = 0;
    const active = visible && !motion.matches && !document.hidden;
    portrait.toggleAttribute('data-eyes-active', active);
    const box = portrait.getBoundingClientRect();
    if (!box.width) return;
    const scale = box.width / 400;
    for (const pupil of pupils) {
      const x = Number(pupil.dataset['x']);
      const y = Number(pupil.dataset['y']);
      const offset =
        active && point
          ? pupilOffset(
              (point.x - box.left) / scale - x,
              (point.y - box.top) / scale - y,
            )
          : {
              x: Number(pupil.dataset['restX']) - x,
              y: Number(pupil.dataset['restY']) - y,
            };
      pupil.style.transform = `translate(-50%, -50%) translate(${offset.x * scale}px, ${offset.y * scale}px)`;
    }
  };
  const schedule = (): void => {
    if (visible && !frame) frame = requestAnimationFrame(render);
  };
  const reset = (): void => {
    point = null;
    schedule();
  };
  const lookAt = (event: MouseEvent): void => {
    point = { x: event.clientX, y: event.clientY };
    schedule();
  };
  // Track even while the portrait is off screen: it must know where the
  // pointer is when it scrolls into view.
  const track = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' && !event.buttons) return;
    lookAt(event);
  };
  const passive = { capture: true, passive: true, signal };
  document.addEventListener('pointermove', track, passive);
  document.addEventListener('pointerdown', track, passive);
  // These two reveal a pointer that has not moved since the page loaded.
  document.addEventListener('pointerover', track, passive);
  document.addEventListener('wheel', lookAt, passive);
  document.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerType !== 'mouse') reset();
    },
    { signal },
  );
  document.addEventListener('pointercancel', reset, { signal });
  document.documentElement.addEventListener('pointerleave', reset, { signal });
  window.addEventListener('scroll', schedule, passive);
  window.addEventListener('resize', schedule, passive);
  document.addEventListener('visibilitychange', schedule, { signal });
  motion.addEventListener('change', schedule, { signal });
  const resize = new ResizeObserver(schedule);
  resize.observe(portrait);
  // Content that loads above the footer moves the portrait without a scroll.
  resize.observe(document.body);
  const intersection = new IntersectionObserver(
    (entries) => {
      visible = entries.at(-1)?.isIntersecting ?? false;
      if (visible) schedule();
      else portrait.removeAttribute('data-eyes-active');
    },
    { rootMargin: ACTIVATION_MARGIN },
  );
  intersection.observe(portrait);
  return () => {
    controller.abort();
    resize.disconnect();
    intersection.disconnect();
    cancelAnimationFrame(frame);
    portrait.removeAttribute('data-eyes-active');
  };
}
