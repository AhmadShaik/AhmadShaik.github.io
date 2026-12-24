/** One list of everything written: articles on this site (own: true) and Medium pieces. Newest first. */
export interface WritingItem {
  title: string;
  url: string;
  date: string;
  minutes: number;
  summary: string;
  tags: string[];
  own: boolean;
}

/** Link attributes: same tab for pages on this site, new tab for Medium. */
export const linkAttrs = (w: WritingItem) => (w.own ? '' : ' target="_blank" rel="noopener"');
