import index from 'virtual:site-index';
import { articles } from './content';
import type { WritingItem } from './writing-item';

export { linkAttrs } from './writing-item';

const base = import.meta.env.BASE_URL;

export const ownPosts: WritingItem[] = index.posts.map((p) => ({
  title: p.title, url: `${base}writing/${p.slug}/`, date: p.date, minutes: p.minutes, summary: p.summary, tags: p.tags, own: true,
}));

export const allWriting: WritingItem[] = [...ownPosts, ...articles.map((a) => ({ ...a, own: false }))].sort((a, b) =>
  b.date.localeCompare(a.date),
);

export const writingUrl = `${base}writing/`;
