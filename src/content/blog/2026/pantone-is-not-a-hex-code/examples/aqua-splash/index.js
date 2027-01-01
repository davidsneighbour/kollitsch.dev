import state from './playground-state.json' with { type: 'json' };

// The state file holds the settings of the controls, for example
// { "brightness": 100, "warmth": 0 }.

// A visual illustration in encoded sRGB, not a physical lighting model.
const channel = (value) => Math.round(Math.max(0, Math.min(255, value)));

function simulate({ brightness, warmth }) {
  const scale = brightness / 100;
  const rgb = [
    channel((133 + warmth) * scale),
    channel(206 * scale),
    channel((209 - warmth) * scale),
  ];
  const colour = `rgb(${rgb.join(' ')})`;
  document.querySelector('#simulation').style.backgroundColor = colour;
  document.querySelector('#result').textContent = colour;
}

simulate(state);

// Inside the playground, changed settings arrive here. Elsewhere this never runs.
addEventListener('playgroundsettings', (event) => {
  event.preventDefault();
  simulate(event.detail);
});
