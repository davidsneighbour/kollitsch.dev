# Established feature contracts

This file records deliberate interaction and layout behaviours that can look unusual in a narrow audit, but are established parts of the site. Before changing an existing feature, layout, animation, or accessibility exception, check this file, `DESIGN.md`, and the matching component documentation. If a decision changes, update this file in the same change.

## Header theme switcher hover field

Date: 2026-09-12

Decision: The fixed theme switcher keeps a full 8rem top-right corner shell for its hover and focus radial field. The resting visible and clickable area remains a small clipped circle at the icon, but the underlying `.theme-toggle` button deliberately fills the shell so the radial transparency effect can widen into the header on hover or focus.

Reason: The effect is a designed part of the top-of-page header interaction, not an accidental obstruction. The switcher is only visible before the page has scrolled; at that point the animated title is already visible before any interaction with the switcher can cover it. Because of that timing, do not treat the widening radial fade as an accessibility defect or automatically constrain it to a small square.

Change rule: Do not shrink `.theme-corner .theme-toggle` to a 4rem square or centre its clip geometry on the smaller button. Preserve the full-shell button with a small resting `clip-path` unless the site owner explicitly revises this decision.

## Theme switch curtain

Date: 2026-12-10

Decision: Selecting the theme toggle drops the new theme over the page as a wavy curtain that starts at the toggle and falls from the top to the bottom over about one second (issue #2276). The lower edge is different on each switch. This is a deliberate whimsy effect, approved by the site owner.

Reason: The theme switch is a rare, user-started action, so a short expressive transition adds personality without slowing down reading or navigation.

Change rule: Keep the curtain behind `prefers-reduced-motion: no-preference`, view transition support, and a visible tab, with an instant switch in all other cases. Do not move the geometry into a per-frame script loop; keep it as precomputed `clip-path` keyframes.

## Dark-mode heading links

Date: 2026-09-12

Decision: Dark-mode headings across article pages, post cards, taxonomy pages, and non-blog content pages use the `primary-500` heading colour. When a heading is also a link, the heading text stays `primary-500` at rest and the link affordance is a straight `primary-700` underline with skip-ink enabled. On hover, both text and underline brighten to `primary-300`.

Reason: Plain headings and linked headings must look like the same typographic family, while linked headings still need a non-colour affordance. A straight underline keeps the selected prototype's clarity without the stronger visual personality of the wavy version.

Change rule: Do not make linked headings use the body-link colour at rest in dark mode, and do not remove the underline cue from linked headings. Keep ordinary inline links on the `link-dark`/`link-dark-hover` pair so body links remain distinct from heading links.

## Blog-first homepage

Date: 2026-09-16

Decision: The homepage is intentionally blog-first. It must always show the latest post or a featured post in full before the secondary homepage modules.

Reason: The site is a blog and digital garden, not a marketing website with a blog attached. A long featured post can make the homepage tall, and that is acceptable when it reflects the current or selected post.

Change rule: Optimise loading cost, image priority, below-the-fold media, script behaviour, and interaction reliability around the full post. Do not hide, truncate, paginate, remove, or structurally demote the full post as a performance fix unless the site owner explicitly revises this decision.

## Terminal-style footer

Date: 2026-11-13

Decision: The site footer reads as a terminal session. Each section starts with a JetBrains Mono prompt line (`patrick@dnb:~$ whoami`, `cat about.md`, `uname -r && uptime`, `ls ~/`, `ls ~/elsewhere`) that is an `h3` with a screen-reader-only plain name, followed by the site-wide animated heading rule. The `whoami` block is neofetch-style: the author avatar beside a key-value table that includes the live Koh Samui time from `setup.timezone`, a live `online` counter since the first published post, and the post and tag counts. The right column starts with `uname -r && uptime`: the author's age as a kernel version, the boot time (birth date and time), and a live day count with the next round thousand days (updated 2026-11-13, issue #2208). The introduction stays in Exo 2, as two paragraphs, ragged right. Social networks that also show on `/connect/` (`show.connect`) are featured with their handles; the other footer networks are one row of icon-only links. The terminal sections sit in a separate terminal window (transparent background, `rounded-lg`, no outer border or ring, and no decorative title bar), so the footer reads as its own item. The outer ring and decorative title bar were removed at the site owner's request on 13 November 2026 to simplify the panel boundary (issues #2213 and #2214). The background fill was removed at the site owner's request on 13 November 2026 (issue #2216). Keep the content, spacing, and marker animation. The final copyright and links strip spans the full page width, while the terminal section and marker keep their existing content width (13 November 2026, issue #2217). Above it, a decorative `Hey look, we have a footer!!!!111One` sticker note points down at the window (updated 2026-11-13, issue #2212). The marker has an expressive, finite word-pop, arrow-kick, and spark-burst entrance, with five lines of space above it, approved on 13 November 2026 (issue #2219). It settles within 1.2 seconds and replays only after scrolling away and returning, as approved on 13 November 2026 (issue #2220); it never continuously loops. A blinking bar cursor on the last prompt, the rolling digits of the two counters, the scroll-triggered entrance of the sticker note, and pointer-following portrait pupils are the approved footer animations (updated 2026-11-13, issue #2215).

Reason: The previous three-column footer (About, Navigation, Connect) read as a generic list, gave all 19 social networks the same weight, and repeated the header navigation without a visual reason. The terminal session gives the footer an identity that fits a developer's site and creates a clear hierarchy.

Change rule: Keep the introduction in the reading face, not in mono. Keep the featured/more split driven by `show.connect` rather than a hard-coded list. Keep the cursor, digit, and sticker-note animations behind `prefers-reduced-motion: no-preference`, keep the sticker note `aria-hidden` and visible without JavaScript, and keep both counters `aria-hidden` with static text for screen readers (`since <date>` and `<n> days`). Keep the author's uptime as a day count, not years and months: it follows the author's decimal birthdays. Do not return to equal-weight social link lists unless the site owner explicitly revises this decision.

## Footer terminal Easter egg

Date: 10 December 2026

Decision: The last footer prompt (`patrick@dnb:~$` with the blinking bar cursor) is a hidden terminal input (issue #2277). Its idle look stays exactly as before. It accepts focus and typing, keeps a short command history (arrow keys), and runs `help`, `game` (alias `snake`), `clear` (also Ctrl+L), and `exit`. Unknown commands print `<command>: command not found`. `game` opens a snake game in a modal dialogue.

Reason: A hidden reward for curious visitors that fits the terminal footer, without changing how the footer looks.

Change rule: Keep the idle line identical to the static prompt. Without JavaScript the input stays `hidden`, so the line is the plain decorative prompt. The input keeps its accessible name. It deliberately has no focus marker, as decided by the site owner on 10 December 2026, so the line never reveals itself; design reviews and audits, including Impeccable, must not flag or add one. Do not extend this exception to other controls. The game code loads only with a dynamic `import()` when the command runs; no game markup, canvas, timer, or listener exists before that. The snake never moves before the visitor starts a round, pauses while the tab is hidden, and uses a constant speed under reduced motion. Closing the dialogue removes it and returns focus to the terminal input.

## Pointer-following footer portrait

Date: 2026-11-13 (gaze geometry and pointer memory updated 2027-01-02, issue #2373)

The footer portrait retains its existing size, radius, link, and layout. Eye geometry is calibrated to the 400px source: the gaze starts at the centres of the eye whites, (138, 158) and (222, 158), with 18px pupil sprites and elliptical travel bounded by 8px horizontally and 7px vertically, so that the pupils reach the edge of the white. Without a known pointer, the pupils rest at their original positions, (144, 154) and (220, 155). These are image coordinates, scaled with the portrait, rather than theme spacing values. Pupils use the original portrait pixels and colours. Movement follows pointer events directly without easing or an idle animation loop, only while the portrait is visible and motion is allowed. The last pointer position is remembered while the portrait is off screen and across page swaps, so the eyes look at the cursor as soon as the portrait appears. Touch does not prevent scrolling and resets on release or cancellation. Reduced motion and the no-script path show the original static portrait. Preserve these boundaries and fallbacks when changing the portrait.

## Footer GitHub calendar

Date: 14 November 2026. Decision: Show a full-width contribution calendar below both terminal footer columns (issue #2224). Fetch data lazily from the local Worker endpoint and retain valid browser data for at least 24 hours. Reason: Show recent activity without exposing credentials or adding a network request to initial page rendering. Change rule: Preserve the full-width placement, server-only token, accessible annual summary, and minimum cache lifetime unless the owner changes these requirements.

On 14 November 2026, an 8px inline calendar gutter was added to avoid a desktop scrollbar (issue #2226). Preserve contained scrolling when the calendar is wider than its container.

On 14 November 2026, the calendar adopted the footer prompt pattern with `gh api graphql`, a plain accessible name, and monospace output (issue #2227). Keep its typography and muted output aligned with the other terminal sections.

## Footer accessibility exceptions

Date: 14 November 2026. Decision: Copyright-strip paragraph links have permanent underlines with the existing prose-link hover motion, disabled under reduced motion. The non-interactive footer sticker and its effects use the decorative low-contrast exception (issue #2222). Reason: Keep functional links identifiable without colour while preserving the approved decorative entrance. Change rule: Keep the sticker free of controls and essential information; do not extend the exception to blog cards or other functional content.

## Instance-aware social sharing

Date: 14 November 2026. Decision: Configured `{instance}` share links ask for a server on each activation and pre-fill the saved local-storage preference (issue #2205). Reason: Mastodon visitors need to share through their own server without loading optional code or accessing their preference before they choose to share. Change rule: Load instance-handling code only after a selection, keep normal links for static networks and the default-instance no-script fallback, allow changing or cancelling the choice, and keep shared URL construction in the common social helper. Do not add page-load, hover, or viewport-triggered instance loading or requests.

## Footer efficiency and decorative calendar

Date: 14 November 2026. Decision: Keep the GitHub annual contribution total accessible, and treat the coloured day grid as a static decorative illustration without controls or tooltips, as approved by the owner (issue #2234). Reason: The calendar is a secondary activity illustration; hundreds of daily tab stops add navigation cost without serving a footer task. Change rule: Preserve the accessible total and inert, hidden-from-assistive-technology grid.

Clock and counter work pauses outside a 256px vertical pre-entry margin and while the tab is hidden. Returning values catch up without animation before normal ticking resumes. Separate mobile footer links have 44px minimum targets below 48rem; desktop and inline prose spacing remain unchanged. Preserve those boundaries when refining the footer.

## Calendar loading space

Date: 14 November 2026. Decision: Reserve the calendar rows and the wrapped summary error-message height in server-rendered markup and CSS across loading, success, and error (issue #2235). Reason: The lazy calendar previously moved the copyright strip by about 129px when data arrived. Change rule: Preserve that reserved geometry without introducing a loading animation or requiring JavaScript for sizing.

## Footer sticker text enlargement

Date: 14 November 2026. Decision: Let the sticker text flex item shrink, and allow its word spans to wrap when enlarged text would exceed the available width (issue #2236). Reason: The decorative final word and arrow must not widen the page at enlarged text sizes. Change rule: Preserve the wording, decorative accessibility exception, normal-size lettering, tilt, and finite entrance animation.

The same adaptation allows terminal columns and fact values to shrink, caps the square portrait at the available width, and permits an uptime unit to wrap internally only when it cannot fit on its own line. These constraints keep the footer usable with enlarged text.

The terminal column gap is capped at the existing 64px spacing value, and feed links may wrap as a group. Preserve these layout constraints at enlarged text sizes.

## Footer sticker arrow attachment

Date: 14 November 2026. Decision: Put the arrow in the final word's inline text flow, with its last letter and the arrow kept together (issue #2238). Reason: An outer flex item detached the arrow from the final line when the text wrapped. Change rule: Keep the arrow beside the final word, while preserving wrapping, its apparent size, decoration, and finite animation.

## Mobile footer end order

Date: 14 November 2026. Decision: Show the web ring, feeds, then policy links below 48rem, with the pledge badge following (issue #2239). Reason: The owner requested that mobile reading order. Change rule: Preserve the existing desktop arrangement and link destinations.

## Footer day-count grouping

Date: 14 November 2026. Decision: Use dots as thousands separators in author uptime and milestone day counts, and remove spaces before online-counter and garden commas (issue #2240). Reason: The owner requested dot grouping and standard comma spacing. Change rule: Keep dates in British English and leave unrelated number formatting unchanged.

## Footer activity fallback and author wording

Date: 14 November 2026. Decision: Failed GitHub activity requests reveal a direct link to the canonical GitHub profile inside the reserved area, outside the decorative grid (issue #2241). Reason: A secondary activity failure should offer a useful destination without moving the links below it. Change rule: Keep the fallback accessible and preserve the reserved geometry.

The phrase `White Lotus'ses third season` is deliberate Patrick-style wording: an exaggerated genitive of the television show title. The owner confirmed it on 14 November 2026. Preserve it rather than treating it as a typo.

## Adaptive header controls

Date: 14 November 2026. Decision: Use compact navigation below a 48rem header container width at the current text size, and let its controls wrap below the brand when they cannot share a row (issue #2237). The menu follows the measured header height, and search follows the controls row. Reason: Enlarged text must not push navigation actions off screen. Change rule: Preserve the full brand, control targets, and wide-layout theme corner field. The compact theme control remains separate from the large site title on first paint, resolving the original concern in issue #1867.

The menu reports its expanded state, makes closed content inert, supports Escape with focus restoration, and closes when search opens. Preserve these interaction and accessibility states during future layout work.

Date: 23 December 2026. Decision: On phones, the header search always shows the link `All results for "..."` while there is text in the field (issue #2311). Reason: The site owner relies on it as the way from the quick results to `/find/`. Change rule: Do not hide, move, or replace the link. Keep it outside the scrolling list, at least 44px high, and above an open phone keyboard. `src/components/layout/header/search/PageFind.test.ts` and `src/test/layout/header/HeaderSearch.spec.ts` check this.

## Small scrolled mobile brand

Date: 14 November 2026, updated 26 November 2026. Decision: Compact navigation shows the brand combination mark at 1.75rem high, shown only after the large title leaves view (issue #2244). Since 26 November 2026 the brand is the combination mark from `src/brand/kollitsch-brand/` instead of Changa One text, in both the compact and the wide layout, at the site owner's request (issue #2256). Since 11 December 2026 the brand appears through the wordmark hand-over while the large title scrolls away (see "Brand logo header title", issue #2278). Reason: The normal mobile sticky header should remain one row, with the logo left and the three controls right. Change rule: Preserve the initial large-title view, the full combination mark, and minimum control targets. At enlarged text sizes the logo scales down to the available width.

## Brand logo header title

Date: 26 November 2026. Decision: The large header title is the brand combination mark (inline SVG from `src/brand/kollitsch-brand/logo.master.svg`) in the theme's `--logo-*` colours. The site owner approved removing the photo-filled text and the per-letter shatter on scroll exit, because the brand guide forbids fills and effects on the logo (issue #2256). The whole-header scroll-exit fade and the pointer-hover photo reveal behind the logo stay. Reason: One consistent, accessible logo in every theme. Change rule: Do not apply image fills, tints, gradients, or per-glyph animation to the logo. Size it proportionally from one dimension.

Date: 10 December 2026. Decision: On pointer hover the header logo first turns `primary-600` in all colour roles for 0.35 seconds, then fades out, as the photo-filled title did before the brand change. The site owner approved this as the only exception to brand guide section 12.2 (issue #2272). The `.site-title-layer` wrapper keeps the logo above the hover photo, because the `wide` container is its own stacking context. Reason: Without the green step, the logo seemed to disappear at once on hover. Change rule: Keep the green step, its timing, and the logo above the photo. Do not extend the monochrome green logo to other places.

Date: 11 December 2026. Decision: On scroll, the large header logo hands over to the sticky navigation brand: the navigation brand travels from the large logo's place and size to its own, linked directly to the scroll position, instead of the large logo fading with the header and the navigation brand fading in afterwards (issue #2278). The header and its hover photo still fade and lift on scroll exit. Reason: The site owner asked for the wordmark to move from the header into the navigation. The site owner decided that the colour does not change during the hand-over: both logos keep their `--logo-*` colours, and the hover green of the large logo is not carried into the navigation brand. Change rule: Keep the motion linear and scroll-linked (no easing, no lag), the scaling proportional, the logo colours on the `--logo-*` tokens, and the plain fade under reduced motion and in browsers without scroll timelines. In the compact layout the brand region stays laid out but out of the flow before the title leaves view, so the controls row does not change.

Date: 10 December 2026. Decision: After the green step the header logo no longer fades out. It drops to 15% opacity with `mix-blend-mode: screen` and stays as a faint green imprint in the photo while hovered (issue #2274). The site owner compared a plain faint greenish grey, an `overlay` blend, and other blend modes, and chose a blend mode with the least rendering work and the widest browser support: `screen`, without any filter. The blend applies only while hovered, and the header uses `isolation: isolate` so the logo never blends with the page. Reason: The logo should stay barely readable, as a filter on the photo, instead of disappearing. Change rule: Keep `screen` without filters unless the site owner decides otherwise; prefer cheap, widely supported effects in this header.

## Logarithmic contribution calendar levels

Date: 14 November 2026. Decision: The footer contribution calendar derives its five levels from each day's count on a logarithmic scale relative to the busiest day shown, not from GitHub's linear `contributionLevel`. Dark mode keeps `primary-800` for the busiest days, although it has low contrast against the dark background. Reason: With linear levels, one busy day put almost all other days into the first level. The day grid is a decorative, `aria-hidden` illustration of the accessible text summary, so the non-text contrast requirement (WCAG 1.4.11) does not apply to it. A continuous colour scale was tried and rejected because it looked washed out. Change rule: Keep the logarithmic levels, the five-step palette, and the dark-mode order unless Patrick decides otherwise. Do not raise the dark-mode contrast of the day cells as an accessibility fix.

## Colophon hover spectrum

Date: 14 November 2026. Decision: On hover, the footer colophon watermark floods with a red-to-violet spectrum from the side where the pointer enters (900 ms, the site's link curve), sways gently while the pointer stays (position drift and angle tilt), and drains over 450 ms to the side where it leaves. Patrick confirmed separate exceptions for this hover only: non-primary hues, orange, red, full-strength contrast on hover, and a hover timing other than the 300 ms `ease-in-out` colour transition. Reason: A hidden reward for curious pointers on a purely decorative, `aria-hidden` element. Change rule: Keep the faint olive rest state without colour at the glyph edges (the spectrum is a masked `::after` copy, not a second layer under an olive cover), the decorative exception marker, the reduced-motion path without sweep or sway, and the olive fallback without `background-clip: text`. Do not reuse these hues or this timing anywhere else.

## Tag overview groups

Date: 23 December 2026. Decision: The tag overview at `/tags/` shows one row with the most used topics, then all topics, formats, and series and projects, instead of one cloud (issues #2302 and #2305). Tag sizes stay in a narrow range within each group. Reason: Sorted by post count alone, formats such as `how-to` and `notes` were the largest words on the page, while visitors look for topics. Change rule: Keep topics first, keep the size range narrow, calculate the most used topics from the post counts, and assign new formats and series in `src/data/tag-groups.ts`.

## Post cards with one link

Date: 23 December 2026. Decision: A post card (`Preview.astro`) has one link. The title link covers the whole card, and the card shows its date and one label (its series, otherwise its most used topic). Captions and photo credits show only on the post page, and a video cover shows its poster with a `Video` badge (issue #2312). Reason: Invisible credit links on the covers caught taps and opened another website, and some covers played a video instead of opening the post. Change rule: Do not add a second link, a button, a caption, or a player to the card. A caption link must never take clicks or taps while its caption is invisible. `src/test/content/article/Preview.spec.ts` checks this.

## Shared cover photos for one theme

Date: 23 December 2026. Decision: Posts about one theme deliberately share one cover photo, for example the GitHub mascot on posts about Git and GitHub, and one photo for each series (issue #2313). Reason: The photo works as a sign for the theme. Change rule: Do not report a repeated cover as a defect, and do not replace a shared cover to make neighbouring cards look different, unless the site owner asks for it.

## Years above the blog listing

Date: 23 December 2026. Decision: Every page of the blog listing starts with a row of links to all years, the tags, and the search. The first page of `/blog/` also says briefly what the blog is about (issue #2312). Reason: Without the row, the oldest posts were 15 taps away on a phone. Change rule: Keep the row above the cards, and keep the page number visible on phones.
