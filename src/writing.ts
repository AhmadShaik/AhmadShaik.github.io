import index from 'virtual:site-index';
import { articles } from './content';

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

const base = import.meta.env.BASE_URL;

export const ownPosts: WritingItem[] = index.posts.map((p) => ({
  title: p.title, url: `${base}writing/${p.slug}/`, date: p.date, minutes: p.minutes, summary: p.summary, tags: p.tags, own: true,
}));

export const allWriting: WritingItem[] = [...ownPosts, ...articles.map((a) => ({ ...a, own: false }))].sort((a, b) =>
  b.date.localeCompare(a.date),
);

export const writingUrl = `${base}writing/`;
export const galleryUrl = `${base}gallery/`;
export const galleryCount = index.galleryCount;

/** Link attributes: same tab for pages on this site, new tab for Medium. */
export const linkAttrs = (w: WritingItem) => (w.own ? '' : ' target="_blank" rel="noopener"');
