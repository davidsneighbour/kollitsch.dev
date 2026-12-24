---
applyTo: ".posthaste.toml,.posthaste/**"
---

# Images for Posthaste posts

Read this before you choose the image for a social media post about a page of this site, for example with the `posthaste` or `prepare-link` skill. The project already has an image for every network. Do not take a screenshot, and do not crop or pad an image with `prepare-image.ts`, when the image in this table exists.

| Post about | Networks | Public address below `https://kollitsch.dev` |
| --- | --- | --- |
| Blog post `/blog/<year>/<slug>/` | Instagram | `/images/social/blog/<year>/<slug>_insta.jpg` (1080 × 1350, 4:5) |
| Blog post `/blog/<year>/<slug>/` | all other networks that take images | `/images/social/blog/<year>/<slug>.jpg` (1200 × 630, the `og:image`) |
| Page in `src/utils/social-image/pages.ts` | all networks that take images, including Instagram | `/images/social/pages/<page>.jpg` (1200 × 630) |
| Any other page | all networks that take images, including Instagram | `/images/social/default.jpg` (1200 × 630) |

- The Instagram image is not in the meta tags, so `fetch-link-metadata.ts` does not return it. Make its address from `ogImage`: put `_insta` before `.jpg`. Do this only for addresses below `/images/social/blog/`.
- The local copy of each file is the same path below `public/`.
- For a run that includes Instagram, keep `--image-url "<ogImage>"` for the other networks and add both Instagram options. The helper checks that the public file and the local file have the same bytes:

  ```bash
  --instagram-image-url "https://kollitsch.dev/images/social/blog/<year>/<slug>_insta.jpg" \
  --image-for instagram=public/images/social/blog/<year>/<slug>_insta.jpg
  ```

- Before the review table, make sure that each public address returns status `200` and `image/jpeg`. A `404` means that the image is not deployed: tell the user, and do not use a different image without asking. If the local file is missing or old, run `npm run build:ogimages`.
- Show the Instagram image as its own row in the review table. It is a different crop, so look at it before you write the alternative text, and make sure that the text fits both images.

`documentation/development/build-cache.md` describes how the images are generated.
