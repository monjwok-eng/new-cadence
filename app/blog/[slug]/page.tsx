import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, Clock } from 'lucide-react';
import { BlogShell } from '@/components/blog/blog-shell';
import {
  ALL_BLOG_POSTS,
  getBlogPostBySlug,
  getRelatedBlogPosts,
  type BlogContentBlock,
} from '@/lib/blog/blog-data';

export function generateStaticParams() {
  return ALL_BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) {
    return {
      title: 'Article Not Found — JWOKTA Blog',
    };
  }
  return {
    title: `${post.title} — JWOKTA Blog`,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      type: 'article',
    },
  };
}

function renderBlock(block: BlogContentBlock, key: number) {
  switch (block.type) {
    case 'paragraph':
      return (
        <p key={key} className="text-base leading-7 text-gray-700">
          {block.text}
        </p>
      );
    case 'list':
      if (block.ordered) {
        return (
          <ol key={key} className="list-decimal space-y-2.5 pl-6 text-base leading-7 text-gray-700">
            {block.items.map((item, idx) => (
              <li key={idx} className="pl-1">
                {item}
              </li>
            ))}
          </ol>
        );
      }
      return (
        <ul key={key} className="list-disc space-y-2.5 pl-6 text-base leading-7 text-gray-700">
          {block.items.map((item, idx) => (
            <li key={idx} className="pl-1">
              {item}
            </li>
          ))}
        </ul>
      );
    case 'callout':
      return (
        <div
          key={key}
          className="rounded-2xl border border-blue-200/80 bg-blue-50/70 p-5"
        >
          <p className="text-sm font-bold text-blue-900">{block.title}</p>
          <p className="mt-1.5 text-sm leading-6 text-blue-900/85">{block.text}</p>
        </div>
      );
    case 'table':
      return (
        <div
          key={key}
          className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm"
        >
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {block.headers.map((header, idx) => (
                  <th
                    key={idx}
                    className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-gray-600"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {block.rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-gray-50/60">
                  {row.map((cell, cellIdx) => (
                    <td
                      key={cellIdx}
                      className={`px-4 py-3 leading-6 ${
                        cellIdx === 0 ? 'font-semibold text-gray-900' : 'text-gray-600'
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) {
    notFound();
  }

  const related = getRelatedBlogPosts(post, 4);

  return (
    <BlogShell>
      <main className="mx-auto max-w-3xl px-6 pb-16 pt-12">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 transition hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to all posts
        </Link>

        <article className="mt-6">
          <header className="border-b border-gray-200 pb-8">
            <span className="inline-flex w-fit items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-blue-700">
              {post.category}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-[1.18] tracking-tight text-gray-900 sm:text-4xl">
              {post.title}
            </h1>
            <p className="mt-4 text-lg leading-7 text-gray-500">
              {post.description}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-gray-500">
              <span className="font-medium text-gray-700">{post.author}</span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-gray-400" aria-hidden="true" />
                {post.publishedAt}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-gray-400" aria-hidden="true" />
                {post.readTime}
              </span>
            </div>
          </header>

          {post.sections.length > 1 && (
            <nav
              aria-label="On this page"
              className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                On this page
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {post.sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="font-medium text-gray-600 transition hover:text-blue-700"
                    >
                      {section.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="mt-10 space-y-10">
            {post.sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-24 space-y-4">
                <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                  {section.heading}
                </h2>
                {section.blocks.map((block, idx) => renderBlock(block, idx))}
              </section>
            ))}
          </div>

          {/* CTA Banner */}
          <div className="mt-14 rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-600 to-blue-700 p-8 text-center text-white shadow-md">
            <h2 className="text-2xl font-bold tracking-tight">
              Launch your AI chatbot with JWOKTA
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-blue-100">
              Train an AI agent on your website URLs, docs, and FAQs in minutes—complete with lead capture, analytics, and seamless human handoff.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
              >
                <span>Start free trial</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                View pricing
              </Link>
            </div>
          </div>
        </article>

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="mt-16">
            <h2
              id="related-heading"
              className="text-xs font-bold uppercase tracking-wider text-gray-500"
            >
              Keep reading
            </h2>
            <ul className="mt-3 grid gap-5 sm:grid-cols-2">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/blog/${item.slug}`}
                    className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md"
                  >
                    <span className="inline-flex w-fit items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-blue-700">
                      {item.category}
                    </span>
                    <span className="mt-3 block text-base font-bold leading-snug text-gray-900 transition-colors group-hover:text-blue-700">
                      {item.title}
                    </span>
                    <span className="mt-auto pt-3 text-sm font-semibold text-blue-700">
                      Read more →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </BlogShell>
  );
}
