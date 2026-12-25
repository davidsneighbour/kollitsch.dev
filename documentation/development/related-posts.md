# Related posts

Each post page lists up to three posts on a similar topic. The matches are calculated before the commit and stored in `src/data/related-posts.json`, which is tracked in Git. Builds, deploys, and the dev server only read this file and do not need the model. The [RelatedPosts component](../components/content/navigation/related-posts.md) shows the list.

## Commands

```bash
npm run build:related             # update the file when something relevant changed
npm run build:related -- --force  # always calculate again
npm run check:related             # validate only; fails when the file is outdated
```

lint-staged runs `build:related` when a blog post is part of a commit, and adds the result to the commit. `npm run check` includes `check:related`.

The first run downloads the model (34 MB) from Hugging Face to `.cache/transformers/`. Later runs work offline. A full calculation takes about a second, so the embeddings themselves are not cached.

## How matches are found

1. The script reads all published posts. Drafts are ignored.
2. For each post, it joins the title, the description, the tags, and the headings, and cuts the text at 900 characters. Project tags such as `100-days-to-offload` are left out, because most posts have one.
3. The model `Xenova/gte-small` (8-bit, pinned revision) turns each text into a vector.
4. Posts are compared by cosine similarity. A match needs a score of 0.83 or more, so a post can have fewer than three related posts, or none.
5. A list has at most one post per series, for example one laboratory note. The series come from `src/data/tag-groups.ts`.

The body text is not used. In a test with the posts of December 2026, adding it gave fewer matches that share a topic tag.

## Outdated files

The file holds a fingerprint of all input texts and settings. A changed title, description, tag, heading, or draft status makes the file outdated. A changed paragraph does not.

After a change in the ranking code that alters the result, increase `RANKING_VERSION` in `src/scripts/build/build-related-posts.ts`.

## Tuning

`--limit` and `--min-score` change the number of matches and the lowest score for a trial run. Use `--out` to write to another file. To keep a new value, change the default in the script, because the fingerprint includes both settings.
