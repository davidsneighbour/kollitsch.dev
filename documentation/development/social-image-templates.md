# Social image templates

The design of the social images is in SVG files in `src/templates/social-images/`. Open them in Inkscape or in a text editor. `npm run build:ogimages` puts the title, the date, and the cover of each page into the template and writes the JPEG files. See [Build cache](build-cache.md) for all commands and output paths.

| Template | Size | Used for |
| --- | --- | --- |
| `post.svg` | 1200 × 630 | Open Graph image of every blog post |
| `post-instagram.svg` | 1080 × 1350 | Instagram image of every blog post |
| `portrait.svg` | 1200 × 630 | pages in `src/utils/social-image/pages.ts`, for example `/about/` |
| `default.svg` | 1200 × 630 | all other pages |

## Change a template

1. Install the fonts from `src/templates/social-images/fonts/` on your system, so that Inkscape shows the correct letters.
2. Edit and save the template. Keep the page size.
3. Generate one post to see the result: `npm run build:ogimages -- --file="src/content/blog/2026/example/index.md"`. Use a post with a short title and one with a long title.
4. Run `npm run build:ogimages` to generate all images that use the changed template, and commit them together with the template. This is also the way to see a change in `portrait.svg` or `default.svg`.

`npm run check` and the deployment fail until step 4 is complete.

## Placeholders

A placeholder in a text element is replaced with the value of the page. You can put other text around it, for example `by {author}`. An element is removed when all of its placeholders are empty.

| Placeholder | Value |
| --- | --- |
| `{title}` | title of the post or page |
| `{author}` | author name from `src/data/setup.json` |
| `{site-title}` | site title from `src/data/setup.json` |
| `{date}` | last change or publication date, only for posts |
| `{byline}` | text from `src/utils/social-image/pages.ts`, only in `portrait.svg` |

## Element ids

These ids connect the drawing to the script. In Inkscape, you find them in the object properties. All other elements are free to add, change, or delete.

| Id | Function |
| --- | --- |
| `title` | Text element for the title. Any other text can have an id too, for example `byline`. |
| `title-box` | Rectangle that limits the text with the id `title`. Text without a box stays on one line. |
| `title-below` | Group that moves down when the title has more than one line. |
| `cover` | Image that is replaced with the cover of the post. The linked file is only a sample. |
| `portrait` | Image that is replaced with the portrait of the page. |
| `guides` | Layer for the boxes and other guides. It is not in the generated image. |

Only the width and height of a box count, not its position. The first line of the text always starts where you put the text element. Longer text goes to more lines of nearly equal length. If the lines are higher than the box, the font size decreases. The distance between lines is the `line-height` of the text.

You can move and scale a text that has a box, but you cannot rotate it.

## Fonts and images

The script uses only the font files in `src/templates/social-images/fonts/`, not the fonts of the system. To use a different font, add its `.ttf` or `.otf` file and its licence there. The script stops with an error when the first `font-family` of a text is not in the folder. The font files contain the Latin character set only. Changa One and Exo 2 Light are conversions of the Fontsource files.

Other linked images, such as a logo, are embedded when the image is generated. A change in a linked file does not make the images stale, so run `npm run build:ogimages -- --force` afterwards.

lint-staged does not optimise the templates, because this would remove the ids and layers.
