---
folder: src/components/layout/header
components:
  - Header.astro
  - title/SiteTitle.astro
  - navigation/TopNavigation.astro
  - navigation/Progress.astro
required_sections:
  - scope
  - vocabulary
  - invariants
  - behaviours
  - test-mapping
---

# Header behaviour specification

## Scope

This specification defines the expected behaviour of the site header system.

Covered components:

* `Header.astro`
* `title/SiteTitle.astro`
* `navigation/TopNavigation.astro`
* `navigation/Progress.astro`

The header system is responsible for:

* rendering site identity
* rendering primary navigation
* linking the site title placeholder and sticky navigation title
* mobile navigation toggling
* displaying reading progress

## Vocabulary

* "visible"
  * Present in the rendered page
  * Not intentionally hidden from the user

* "hidden"
  * Not intended to be perceivable by the user
  * Includes CSS-driven hidden states and off-screen states used for concealment

* "sticky header"
  * Header remains attached to the top of the viewport while scrolling

* "sticky brand"
  * The compact site title shown in the top navigation area after the main site title placeholder scrolls out of view

* "main navigation"
  * The primary navigation landmark rendered inside `TopNavigation.astro`

* "mobile navigation open"
  * The mobile navigation section is visible and interactive

* "mobile navigation closed"
  * The mobile navigation section is hidden on small viewports

* "desktop"
  * Header container width at or above 48rem at the current text size

* "mobile"
  * Header container width below 48rem at the current text size

## Invariants

* `Header.astro` renders both `title/SiteTitle` and `navigation/TopNavigation`
* `Header.astro` passes the same `siteTitleId` to both child components
* The site title is always rendered
* The site title links to `/`
* The top navigation is rendered on every page that includes the header
* A navigation landmark is present
* Navigation remains keyboard accessible
* The progress indicator is present in the top navigation

## Behaviours

### Header composition

* `Header.astro` creates a `siteTitleId`
* The generated `siteTitleId` begins with `sitetitle-`
* The same `siteTitleId` is passed to:
  * `title/SiteTitle.astro`
  * `navigation/TopNavigation.astro`

### Site title

* `title/SiteTitle.astro` renders a `<header>` element
* The site title header has `aria-label="Site title"`
* The site title header uses the provided `siteTitleId` as its `id`
* The site title contains a homepage link
* The homepage link text is the configured site title

### Top navigation structure

* `navigation/TopNavigation.astro` renders a sticky header
* `navigation/TopNavigation.astro` renders a `<nav>` landmark with `aria-label="Main navigation"`
* The progress component is included in the navigation header
* At least one navigation link is rendered
* Navigation links must be keyboard reachable

### Sticky brand behaviour

* A sticky brand element exists in the top navigation
* The sticky brand is associated with the site title placeholder via `siteTitleId`
* The sticky brand visibility changes when the site title placeholder enters or leaves view
* The sticky brand behaviour is driven by viewport visibility, not by arbitrary timeouts
* With motion allowed and scroll timelines supported, the sticky brand moves and scales from the site title logo to its navigation place, linked directly to the scroll position, and the site title logo fades out at the first scrolled pixels
* Under reduced motion or without scroll timelines, the sticky brand fades in when the site title placeholder leaves view

### Mobile navigation behaviour

* On mobile, navigation can be toggled open and closed
* On first mobile render, the mobile menu is closed
* Activating the mobile menu toggle changes the mobile-open state
* Opening the mobile menu makes the navigation section visible
* Closing the mobile menu hides the navigation section again and makes it inert
* The toggle reports the current expanded state
* Escape closes the menu and restores focus to its toggle
* Opening search closes the mobile menu
* Controls wrap below the brand only when the row does not fit
* The menu follows the measured header height, and search follows the controls row
* On desktop, the navigation is visible without requiring mobile toggle interaction

### Theme selector

* A theme toggle control is rendered in the top navigation
* The theme toggle is a button
* The theme toggle has `aria-label="Toggle theme"`

### Progress indicator

* `Progress.astro` renders a `<progress>` element
* The progress element has `aria-label="Reading progress"`
* The progress element starts at `value="0"`
* The progress value updates when page scroll position changes
* The progress element exposes scroll progress as a visual state

### Accessibility

* The top navigation exposes a navigation landmark
* All interactive controls in the header have an accessible name
* Header navigation can be used with keyboard-only interaction
* Focus order follows the rendered navigation order

## Test mapping

* `SiteHeader.test.ts`
  * verifies composition
  * verifies generated `siteTitleId` pattern
  * verifies the same `siteTitleId` is passed to both child components

* `SiteTitle.test.ts`
  * verifies site title header element
  * verifies `aria-label`
  * verifies provided `id`
  * verifies homepage link

* `TopNavigation.test.ts`
  * verifies sticky header structure
  * verifies main navigation landmark
  * verifies progress component inclusion
  * verifies presence of navigation links
  * verifies theme selector accessibility
  * verifies mobile menu markup hooks

* `brand-morph.pure.test.ts`
  * verifies the start translation, scale, and scroll range of the wordmark hand-over
  * verifies that unusable measurements disable the hand-over

* `Progress.test.ts`
  * verifies progress element markup
  * verifies `aria-label`
  * verifies initial value

Browser-level tests:

* sticky brand appears when the placeholder title leaves view
* sticky brand hides when the placeholder title returns into view
* mobile menu opens and closes correctly
* keyboard navigation works through the top navigation
* progress updates after scrolling

## Open questions

* What exact visual state marks the sticky brand as "visible" and "hidden"?
* Should the mobile menu close automatically after navigation selection?
* Should the theme selector itself have a dedicated browser-level interaction test in this folder, or only accessibility coverage here?
