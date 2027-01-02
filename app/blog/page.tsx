import React from 'react';
import type { Metadata } from 'next';
import { BlogShell } from '@/components/blog/blog-shell';
import { BlogIndexClient } from '@/components/blog/blog-index-client';
import {
  ALL_BLOG_POSTS,
  FEATURED_BLOG_POSTS,
  getActiveCategories,
} from '@/lib/blog/blog-data';

export const metadata: Metadata = {
  title: 'JWOKTA Blog — AI Chatbots, Support Automation & Guides',
  description:
    'Official Blog of JWOKTA. Become a chatbot expert — learn about AI chatbots, customer service automation, ecommerce, lead capture, and knowledge-base training.',
  openGraph: {
    title: 'JWOKTA Blog',
    description:
      'Official Blog of JWOKTA. Guides, comparisons, and tutorials on AI chatbots for customer service.',
    type: 'website',
  },
};

export default function BlogIndexPage() {
  const categories = getActiveCategories();

  return (
    <BlogShell>
      <BlogIndexClient
        featuredPosts={FEATURED_BLOG_POSTS}
        allPosts={ALL_BLOG_POSTS}
        categories={categories}
      />
    </BlogShell>
  );
}
