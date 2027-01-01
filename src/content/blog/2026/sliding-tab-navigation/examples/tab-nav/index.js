import state from './playground-state.json' with { type: 'json' };

// The state file holds the settings of the controls: duration (ms), tabWidth
// and tabRise (px), and the hex colours surface, iconMuted, iconActive, home,
// explore, notifications, and profile.

const updates = [];

// Every query and event listener belongs to one preview instance.
for (const demo of document.querySelectorAll('[data-tab-nav]')) {
  const navbar = demo.querySelector('.navbar');
  const status = demo.querySelector('[role="status"]');
  const buttons = [...demo.querySelectorAll('.nav-button')];
  if (!navbar || buttons.length === 0) continue;

  let active = 0;
  navbar.style.setProperty('--item-count', String(buttons.length));

  const activate = (index) => {
    const selected = buttons[index];
    if (!selected) return;
    active = index;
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

  // Keeps the selected item, so the change is visible where the reader is.
  const update = (settings) => {
    demo.style.setProperty('--move-duration', `${settings.duration}ms`);
    demo.style.setProperty('--surface', settings.surface);
    demo.style.setProperty('--icon-muted', settings.iconMuted);
    demo.style.setProperty('--icon-active', settings.iconActive);
    navbar.style.setProperty('--tab-width', `${settings.tabWidth}px`);
    navbar.style.setProperty('--tab-rise', `${settings.tabRise}px`);
    const colours = [
      settings.home,
      settings.explore,
      settings.notifications,
      settings.profile,
    ];
    buttons.forEach((button, index) => {
      button.dataset.colour = colours[index];
    });
    activate(active);
  };
  update(state);
  updates.push(update);
}

// Inside the playground, changed settings arrive here. Elsewhere this never runs.
addEventListener('playgroundsettings', (event) => {
  event.preventDefault();
  for (const update of updates) update(event.detail);
});
