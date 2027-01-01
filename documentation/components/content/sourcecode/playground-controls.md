---
title: PlaygroundControls
tags: []
created: 2026-11-06T10:00:00+07:00
updated: 2027-01-01T22:45:00+07:00
---

Renders the typed controls of a code playground from its `controls.json`, so readers can change an example without editing code.

## File locations

| Field | Value |
| --- | --- |
| Component | `src/components/content/sourcecode/PlaygroundControls.tsx` |
| Data | `controls.json` of the example, via `PlaygroundDescriptor.controls` |
| Tests | [`code-playground.pure.test.ts`](../../../../src/utils/code-playground.pure.test.ts) (value rules) |

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `idPrefix` | `string` | required | Prefix for element ids, unique per playground |
| `controls` | `readonly PlaygroundControl[]` | required | Control declarations |
| `state` | `PlaygroundState` | required | Last valid state; the controls always show these values |
| `disabled` | `boolean` | required | Disables the whole `<fieldset>` |
| `onChange` | `(id: string, value: PlaygroundValue) => void` | required | Called with the control id and its new value |
| `onFocus` | `FocusEventHandler<HTMLFieldSetElement>` | none | Called when a control gets focus |
| `className` | `string` | none | Extra classes for the outer `<fieldset>` |

## Usage

```astro
---
import { PlaygroundControls } from './PlaygroundControls.tsx';
---

<PlaygroundControls
  idPrefix="playground-demo"
  controls={descriptor.controls}
  state={state}
  disabled={false}
  onChange={(id, value) => dispatch({ id, type: 'control', value })}
/>
```

## Behaviour

- Neighbouring controls with the same `group` share a `<fieldset>` with a visible legend (`groupControls()`). Groups that contain only colour fields use narrower columns. Without controls the component renders nothing.
- Fields are 32 px high, and 44 px on touch screens.
- `text`: a labelled text field with `maxLength`.
- `range`: a slider (named after the control label, with `aria-valuetext` including the unit) plus a number field labelled with the unit, for example "Dot spacing in px". Controls with an empty `unit` show and announce no unit. The number field keeps an editable draft and commits only valid values. An invalid value shows the allowed range below the field, linked with `aria-describedby`. On blur, a number outside the range is clamped, and an empty field returns to the last value. With `below`, the maximum follows the related control.
- `colour`: a native colour input plus a labelled hex text field that accepts three or six digits, with or without `#` (`parseHexColour()`). Three digits are applied on blur, because they can be the start of six. Other text shows a hint and returns to the last value on blur.
- `switch`: a `button` with `role="switch"` and `aria-checked`.
- `toggle`: a `button` with `aria-pressed`.
- A control with `when` is shown only while that switch is on. Help texts are linked with `aria-describedby`.
- Sliders, switches, and fields show the solid 3px `ring-ring` focus ring.
- Field styling copies the canonical `Input` recipe from `src/components/forms/input.tsx`; selected states use `primary-700` (light) and `primary-500` (dark).
