export function amplitude(n, m, x, y) {
  return Math.cos(n * x) * Math.cos(m * y)
    - Math.cos(m * x) * Math.cos(n * y);
}

export function validateState(state) {
  if (!state || typeof state !== 'object') {
    throw new TypeError('Expected a Chladni settings object.');
  }

  for (const name of ['n', 'm']) {
    if (!Number.isInteger(state[name]) || state[name] < 1 || state[name] > 20) {
      throw new RangeError(name + ' must be an integer between 1 and 20.');
    }
  }

  for (const [name, min, max] of [
    ['x', -1, 1],
    ['y', -1, 1],
    ['extent', 0.25, 2],
    ['thickness', 0.01, 0.15],
  ]) {
    const value = state[name];
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new RangeError(name + ' must be between ' + min + ' and ' + max + '.');
    }
  }

  for (const name of ['invert', 'signed']) {
    if (typeof state[name] !== 'boolean') {
      throw new TypeError(name + ' must be a boolean.');
    }
  }

  return state;
}

export function pixelToCoordinate(pixel, size, extent, reverse = false) {
  return (reverse ? 1 - 2 * pixel / (size - 1) : 2 * pixel / (size - 1) - 1)
    * extent * Math.PI;
}

export function coordinateToPixel(coordinate, size, extent, reverse = false) {
  const fraction = coordinate / extent;
  return (reverse ? 1 - fraction : 1 + fraction) * (size - 1) / 2;
}
