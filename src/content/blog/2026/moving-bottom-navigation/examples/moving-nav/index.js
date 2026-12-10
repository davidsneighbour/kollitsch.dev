import state from './playground-state.json' with { type: 'json' };

// Every query and event listener belongs to one preview instance.
for (const demo of document.querySelectorAll('[data-moving-nav]')) {
  const navbar = demo.querySelector('.navbar');
  const status = demo.querySelector('[role="status"]');
  const buttons = [...demo.querySelectorAll('.nav-button')];
  if (!navbar || buttons.length === 0) continue;

  demo.style.setProperty('--move-duration', `${state.duration}ms`);
  demo.style.setProperty('--surface', state.surface);
  demo.style.setProperty('--icon-muted', state.iconMuted);
  demo.style.setProperty('--icon-active', state.iconActive);
  navbar.style.setProperty('--shape-width', `${state.shapeWidth}px`);
  navbar.style.setProperty('--shape-rise', `${state.shapeRise}px`);
  navbar.style.setProperty('--item-count', String(buttons.length));

  const colours = [
    state.home,
    state.explore,
    state.notifications,
    state.profile,
  ];
  buttons.forEach((button, index) => {
    button.dataset.colour = colours[index];
  });

  const activate = (index) => {
    const selected = buttons[index];
    if (!selected) return;
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button === selected));
    });
    navbar.style.setProperty('--active-index', String(index));
    demo.style.setProperty('--panel-color', selected.dataset.colour);
    if (status)
      status.textContent = `${selected.getAttribute('aria-label')} selected`;
  };

  buttons.forEach((button, index) => {
    // Native buttons already turn Enter and Space into click events.
    button.addEventListener('click', () => activate(index));
  });
  activate(state.activeItem);
}
