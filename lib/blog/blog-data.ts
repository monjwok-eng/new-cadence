import { BLOG_POSTS_PART_1 } from './posts-part-1';
import { BLOG_POSTS_PART_2 } from './posts-part-2';
import type { BlogCategory, BlogPost } from './types';

export type { BlogCategory, BlogContentBlock, BlogPost, BlogSection } from './types';
export { BLOG_CATEGORIES } from './types';

export const ALL_BLOG_POSTS: BlogPost[] = [
  ...BLOG_POSTS_PART_1,
  ...BLOG_POSTS_PART_2,
];

export const FEATURED_BLOG_POSTS: BlogPost[] = ALL_BLOG_POSTS.filter(
  (post) => post.featured
);

export const FOOTER_LATEST_POSTS: BlogPost[] = ALL_BLOG_POSTS.slice(0, 5);

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return ALL_BLOG_POSTS.find((post) => post.slug === slug);
}

export function getRelatedBlogPosts(current: BlogPost, limit = 4): BlogPost[] {
  const sameCategory = ALL_BLOG_POSTS.filter(
    (post) => post.slug !== current.slug && post.category === current.category
  );
  const others = ALL_BLOG_POSTS.filter(
    (post) => post.slug !== current.slug && post.category !== current.category
  );
  return [...sameCategory, ...others].slice(0, limit);
}

export function getActiveCategories(): BlogCategory[] {
  const present = new Set(ALL_BLOG_POSTS.map((p) => p.category));
  return Array.from(present);
}
