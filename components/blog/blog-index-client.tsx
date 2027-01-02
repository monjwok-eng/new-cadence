'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import type { BlogCategory, BlogPost } from '@/lib/blog/types';

function BlogPostCard({ post }: { post: BlogPost }) {
  return (
    <li>
      <Link
        href={`/blog/${post.slug}`}
        className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex w-fit items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-blue-700">
            {post.category}
          </span>
          <span className="text-xs font-medium text-gray-400">
            {post.readTime}
          </span>
        </div>
        <span className="mt-3 block text-lg font-bold leading-snug text-gray-900 transition-colors group-hover:text-blue-700">
          {post.title}
        </span>
        <span className="mt-2 block text-sm leading-6 text-gray-500">
          {post.description}
        </span>
        <span className="mt-auto pt-4 text-sm font-semibold text-blue-700">
          Read more →
        </span>
      </Link>
    </li>
  );
}

interface BlogIndexClientProps {
  featuredPosts: BlogPost[];
  allPosts: BlogPost[];
  categories: BlogCategory[];
}

export function BlogIndexClient({
  featuredPosts,
  allPosts,
  categories,
}: BlogIndexClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | BlogCategory>('All');
  const [query, setQuery] = useState('');

  const isFiltering = selectedCategory !== 'All' || query.trim().length > 0;

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allPosts.filter((post) => {
      if (selectedCategory !== 'All' && post.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.description.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q)
      );
    });
  }, [allPosts, selectedCategory, query]);

  return (
    <main className="mx-auto max-w-4xl px-6 pb-16 pt-16">
      <header className="mb-12 text-center">
        <h1 className="mx-auto mt-2 max-w-2xl break-words text-4xl font-extrabold leading-[1.1] tracking-tight text-gray-900 sm:text-5xl">
          JWOKTA Blog
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-gray-500 sm:text-lg sm:leading-8">
          Official Blog of JWOKTA. Become a chatbot expert — learn about everything from AI chatbots and customer service automation to ecommerce, lead capture, and knowledge-base training.
        </p>

        <div className="mx-auto mt-8 max-w-md">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles, guides, and comparisons..."
              aria-label="Search blog articles"
              className="w-full rounded-full border border-gray-200 bg-white py-2.5 pl-10 pr-9 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {!isFiltering && featuredPosts.length > 0 && (
        <section aria-labelledby="featured-heading" className="mb-12">
          <h2
            id="featured-heading"
            className="text-xs font-bold uppercase tracking-wider text-gray-500"
          >
            Featured
          </h2>
          <div className="mt-3">
            <ul className="grid gap-5 sm:grid-cols-2">
              {featuredPosts.map((post) => (
                <BlogPostCard key={`featured-${post.slug}`} post={post} />
              ))}
            </ul>
          </div>
        </section>
      )}

      <section aria-labelledby="all-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2
            id="all-heading"
            className="text-xs font-bold uppercase tracking-wider text-gray-500"
          >
            {isFiltering
              ? `Matching posts (${filteredPosts.length})`
              : `All posts (${allPosts.length})`}
          </h2>
          {isFiltering && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setQuery('');
              }}
              className="w-fit text-xs font-semibold text-blue-700 hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {(['All', ...categories] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-gray-200 bg-white text-gray-600 hover:border-blue-300 hover:text-blue-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
              <p className="text-base font-semibold text-gray-900">No articles found</p>
              <p className="mt-1 text-sm text-gray-500">
                Try a different search term or clear the active category filter.
              </p>
            </div>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2">
              {filteredPosts.map((post) => (
                <BlogPostCard key={post.slug} post={post} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
