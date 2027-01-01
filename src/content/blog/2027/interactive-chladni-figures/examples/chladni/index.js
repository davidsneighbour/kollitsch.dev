import state from './playground-state.json' with { type: 'json' };
import { amplitude, coordinateToPixel, pixelToCoordinate, validateState } from './field.js';

// The state file holds the settings of the controls: n, m, x, y, extent,
// thickness (numbers), invert, and signed (true or false).

const canvas = document.querySelector('#plate');
const readout = document.querySelector('#readout');
const notice = document.querySelector('#notice');

function draw(settings) {
  const { n, m, x, y, extent, thickness, invert, signed } = validateState(settings);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is unavailable.');

  const size = canvas.width;
  const image = context.createImageData(size, size);

  for (let row = 0; row < size; row += 1) {
    const b = pixelToCoordinate(row, size, extent, true);
    for (let column = 0; column < size; column += 1) {
      const a = pixelToCoordinate(column, size, extent);
      const value = amplitude(n, m, a, b);
      const line = Math.exp(-Math.pow(Math.abs(value) / thickness, 1.4));
      const background = signed
        ? (value >= 0 ? [34, 97, 63] : [84, 75, 112])
        : (invert ? [248, 248, 248] : [20, 22, 23]);
      const foreground = invert ? 18 : 245;
      const offset = (row * size + column) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        image.data[offset + channel] = background[channel] * (1 - line) + foreground * line;
      }
      image.data[offset + 3] = 255;
    }
  }

  context.putImageData(image, 0, 0);
  const probe = amplitude(n, m, x * Math.PI, y * Math.PI);
  readout.textContent = 'X: ' + x.toFixed(2) + ' pi | Y: ' + y.toFixed(2)
    + ' pi | Amplitude: ' + (Math.abs(probe) < 0.0005 ? 0 : probe).toFixed(3);
  const inside = Math.abs(x) <= extent && Math.abs(y) <= extent;

  const messages = [];
  if (n === m) messages.push('Equal modes cancel everywhere.');
  if (!inside) messages.push('The selected point is outside the displayed region.');
  if (signed) messages.push('Green: positive. Violet: negative.');
  notice.textContent = messages.join(' ');

  if (inside) {
    const px = coordinateToPixel(x, size, extent);
    const py = coordinateToPixel(y, size, extent, true);
    context.beginPath();
    context.arc(px, py, 10, 0, 2 * Math.PI);
    context.moveTo(px - 15, py);
    context.lineTo(px + 15, py);
    context.moveTo(px, py - 15);
    context.lineTo(px, py + 15);
    context.strokeStyle = '#171717';
    context.lineWidth = 4;
    context.stroke();
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2;
    context.stroke();
  }
}

function show(settings) {
  try {
    if (!(canvas instanceof HTMLCanvasElement) || !readout || !notice) {
      throw new Error('The required preview elements are missing.');
    }
    draw(settings);
  } catch (error) {
    if (notice) {
      notice.textContent = error instanceof Error ? error.message : String(error);
    }
    throw error;
  }
}

show(state);

// Inside the playground, changed settings arrive here. Elsewhere this never runs.
addEventListener('playgroundsettings', (event) => {
  event.preventDefault();
  show(event.detail);
});
