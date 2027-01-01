import state from './playground-state.json' with { type: 'json' };

const root = document.documentElement;
const sample = document.querySelector('#sample');

function apply(settings) {
  // A dot must stay smaller than half of its cell, or neighbours merge.
  const radius = Math.min(settings.dotRadius, settings.dotSpacing / 2 - 0.5);

  root.style.setProperty('--dot-spacing', `${settings.dotSpacing}px`);
  root.style.setProperty('--dot-radius', `${radius}px`);
  root.style.setProperty('--sample-size', `${settings.typeSize}px`);
  root.style.setProperty('--ink', settings.ink);
  root.style.setProperty('--paper', settings.paper);

  if (sample) {
    // textContent keeps the sample text literal: markup stays text.
    sample.textContent = settings.text;
    sample.classList.toggle('is-solid', settings.solid);
    sample.classList.toggle('is-animated', settings.animate);
    sample.classList.toggle('is-paused', settings.paused);
  }
}

apply(state);

// Inside the playground, changed settings arrive here. Elsewhere this never runs.
addEventListener('playgroundsettings', (event) => {
  event.preventDefault();
  apply(event.detail);
});
