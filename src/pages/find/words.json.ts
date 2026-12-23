import { getCollection } from 'astro:content';
import { getPostsSortedByDraft } from '@utils/content.ts';
import { listKnownWords } from '@utils/site-search.pure.ts';
import { getTags } from '@utils/tags.ts';
import type { APIRoute } from 'astro';

/** Words from titles and tags. The site search corrects typing errors with them. */
export const GET: APIRoute = async () => {
  const posts = getPostsSortedByDraft(await getCollection('blog'));
  const tags = await getTags({ order: 'count-desc', threshold: 1 });
  return Response.json(
    listKnownWords([
      ...posts.map(({ data }) => data.title),
      ...tags.flatMap(({ aliases, label }) => [label, ...(aliases ?? [])]),
    ]),
  );
};
