import state from './playground-state.json' with { type: 'json' };

// A visual illustration in encoded sRGB, not a physical lighting model.
const channel = (value) => Math.round(Math.max(0, Math.min(255, value)));
const scale = state.brightness / 100;
const rgb = [
  channel((133 + state.warmth) * scale),
  channel(206 * scale),
  channel((209 - state.warmth) * scale),
];
const colour = `rgb(${rgb.join(' ')})`;
document.querySelector('#simulation').style.backgroundColor = colour;
document.querySelector('#result').textContent = colour;
