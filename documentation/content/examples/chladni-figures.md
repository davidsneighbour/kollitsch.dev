# Chladni figure example

The Chladni explorer uses the existing `CodePlayground` component with an example directory under `src/content/blog/2027/interactive-chladni-figures`.

The state file controls the two mode numbers, coordinate probe, visible extent, line thickness, inversion and signed wave view. The example renders the mathematical field with Canvas 2D. It is not a simulation of a physical plate.

The preview is as high as its content, so the full figure shows without scrolling. The plate keeps its own colours; the readout uses the page colours of the site theme. The notice line keeps its space while it is empty, so the controls do not move.

The post shows the wave expression as a [formula](../formulas.md) and as JavaScript. Keep both in step with `amplitude()` in `field.js`.

The cover image shows modes 5 and 12 for X and Y from -pi to pi. It is a computed image: `amplitude()` from `field.js` decides where the grains of sand lie.

`field.js` contains the pure amplitude, coordinate mapping and state validation functions. The co-located tests check equal modes, swapped modes, diagonal nodes, coordinate mapping and state validation. `index.js` draws the field and reports the amplitude at the selected point. The preview requires no network access.
