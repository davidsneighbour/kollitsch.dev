import state from './playground-state.json' with { type: 'json' };

try {
  const comparison = document.querySelector('#comparison');
  if (!comparison) throw new Error('The quotation comparison is missing.');
  if (typeof state.italic !== 'boolean' || typeof state.sample !== 'string') {
    throw new TypeError('Expected an italic boolean and sample text in the state file.');
  }
  comparison.dataset.italic = String(state.italic);
  for (const quotation of comparison.querySelectorAll('blockquote')) {
    quotation.textContent = state.sample;
  }
  const status = document.querySelector('#status');
  if (status && !CSS.supports('font-synthesis-style', 'none')) {
    status.textContent = 'This browser does not support font-synthesis-style. Compare the fallback rendering carefully.';
  }
} catch (error) {
  console.error('Could not initialise the emoji quotation example:', error);
  const status = document.querySelector('#status');
  if (status) status.textContent = error instanceof Error ? error.message : String(error);
}
