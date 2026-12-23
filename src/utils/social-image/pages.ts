/**
 * Standalone pages with their own social image. All other pages use the
 * default image. The title comes from the frontmatter of the page.
 */
export interface SocialImagePage {
  /** Text below the title. A line break starts a new line. */
  readonly byline: string;
  /** Repo-relative Markdown file of the page. */
  readonly file: string;
  /** Route without slashes, for example 'about'. */
  readonly page: string;
  /** Square image key, shown in a circle beside the title. */
  readonly portrait: string;
}

export const socialImagePages: readonly SocialImagePage[] = [
  {
    byline: 'Web developer on Koh Samui, Thailand\nOnline since 6 October 1994',
    file: 'src/pages/about.md',
    page: 'about',
    portrait: '/src/assets/images/patrick-kollitsch.png',
  },
];
