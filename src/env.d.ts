declare const __MP_VERSION__: string;

declare module 'virtual:site-index' {
  const index: {
    posts: { slug: string; title: string; date: string; summary: string; tags: string[]; minutes: number; draft: boolean }[];
    galleryCount: number;
  };
  export default index;
}
