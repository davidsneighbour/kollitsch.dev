import { formatDateRange } from './datetime.ts';

/** Plain text, or a subject that links to its tag page */
export type IntroPart = string | { href: string; text: string };

const BLOG_DESCRIPTION =
  'Part notebook, part technical blog, part reference library: what I learn while building websites, written down before I forget it.';
// Too long for a meta description, so only the page shows the subjects.
const BLOG_INTRO: IntroPart[] = [
  `${BLOG_DESCRIPTION} Mostly `,
  { href: '/tags/git/', text: 'Git' },
  ', ',
  { href: '/tags/linux/', text: 'Linux' },
  ', ',
  { href: '/tags/bash/', text: 'Bash' },
  ', and ',
  { href: '/tags/gohugo/', text: 'Hugo' },
  ', with some ',
  { href: '/tags/movies/', text: 'films' },
  ' and ',
  { href: '/tags/programming-music/', text: 'music' },
  ' in between.',
];

export interface BlogListingInput {
  currentPage: number;
  totalPages: number;
  /** Publishing dates of the posts on this page */
  dates: Date[];
  /** Set on the year pages */
  year?: string;
}

export interface BlogListingText {
  basePath: string;
  description: string;
  heading: string;
  intro?: IntroPart[];
  title: string;
}

/**
 * Texts of one page of the blog listing. Every page gets its own title and
 * description, so that tabs, bookmarks, and search results can tell them apart.
 *
 * @example
 * describeBlogListing({ currentPage: 2, dates, totalPages: 4, year: '2024' }).title
 * // → 'Posts from 2024, page 2'
 */
export function describeBlogListing({
  currentPage,
  dates,
  totalPages,
  year,
}: BlogListingInput): BlogListingText {
  const heading = year ? `Posts from ${year}` : 'Blog';
  const isFirst = currentPage === 1;
  const subject = year
    ? `Posts from ${year} on the blog of Patrick Kollitsch`
    : 'The blog of Patrick Kollitsch';

  return {
    basePath: year ? `/blog/${year}` : '/blog',
    description:
      isFirst && !year
        ? BLOG_DESCRIPTION
        : `${subject}, page ${currentPage} of ${totalPages}, published ${formatDateRange(dates)}.`,
    heading,
    ...(!year && { intro: BLOG_INTRO }),
    title: isFirst ? heading : `${heading}, page ${currentPage}`,
  };
}
