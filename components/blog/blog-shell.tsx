import React from 'react';
import Link from 'next/link';
import { CadenceLogo } from '@/components/ui/brand-loader';
import { FOOTER_LATEST_POSTS } from '@/lib/blog/blog-data';

export function BlogShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-blue-50/50 via-white to-white text-gray-900">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6">
          <div className="flex shrink-0 items-center gap-2.5">
            <Link href="/" aria-label="JWOKTA home" className="inline-flex shrink-0 items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logos/jwokta-icon.png"
                alt="JWOKTA"
                width={32}
                height={32}
                className="h-7 w-7 object-contain sm:hidden"
              />
              <CadenceLogo className="hidden h-7 w-auto sm:block" />
            </Link>
            <Link
              href="/blog"
              aria-label="JWOKTA Blog home"
              className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              Blog
            </Link>
          </div>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-sm font-medium text-gray-600 lg:flex"
          >
            <Link href="/blog" className="transition hover:text-blue-700">
              All posts
            </Link>
            <Link href="/#platform" className="transition hover:text-blue-700">
              Features
            </Link>
            <Link href="/#integrations" className="transition hover:text-blue-700">
              Integrations
            </Link>
            <Link href="/pricing" className="transition hover:text-blue-700">
              Pricing
            </Link>
            <Link href="/docs" className="transition hover:text-blue-700">
              Docs
            </Link>
          </nav>

          <Link
            href="/signup"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:px-4"
          >
            <span>Start free trial</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="mt-24 border-t border-gray-200 bg-white/60">
        <div className="mx-auto max-w-5xl px-6 py-14">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <Link href="/" className="inline-flex items-center gap-2" aria-label="JWOKTA home">
                <CadenceLogo className="h-7 w-auto" />
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-6 text-gray-500">
                Articles on AI chatbots for customer service: how they work, what they cost, and how to set one up.
              </p>
              <Link
                href="/signup"
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <span>Start free trial</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-900">
                Latest posts
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link href="/blog" className="font-semibold text-blue-700 hover:underline">
                    Browse all posts →
                  </Link>
                </li>
                {FOOTER_LATEST_POSTS.map((post) => (
                  <li key={post.slug}>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="text-gray-500 transition hover:text-blue-700"
                    >
                      {post.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-8 md:col-span-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-900">
                  Product
                </p>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li>
                    <Link href="/#platform" className="text-gray-500 transition hover:text-blue-700">
                      Features
                    </Link>
                  </li>
                  <li>
                    <Link href="/#integrations" className="text-gray-500 transition hover:text-blue-700">
                      Integrations
                    </Link>
                  </li>
                  <li>
                    <Link href="/pricing" className="text-gray-500 transition hover:text-blue-700">
                      Pricing
                    </Link>
                  </li>
                  <li>
                    <Link href="/docs" className="text-gray-500 transition hover:text-blue-700">
                      Docs
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-900">
                  Company
                </p>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li>
                    <Link href="/" className="text-gray-500 transition hover:text-blue-700">
                      JWOKTA home
                    </Link>
                  </li>
                  <li>
                    <Link href="/chat-bubble" className="text-gray-500 transition hover:text-blue-700">
                      Chat Bubbles
                    </Link>
                  </li>
                  <li>
                    <Link href="/enterprise" className="text-gray-500 transition hover:text-blue-700">
                      Enterprise
                    </Link>
                  </li>
                  <li>
                    <Link href="/docs/introduction/quickstart" className="text-gray-500 transition hover:text-blue-700">
                      Quickstart
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-gray-200 pt-6 text-sm text-gray-400 sm:flex-row sm:items-center sm:justify-between">
            <p>© JWOKTA · Blog</p>
            <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Legal">
              <Link href="/privacy-policy" className="transition hover:text-blue-700">
                Privacy
              </Link>
              <Link href="/docs/legal/privacy" className="transition hover:text-blue-700">
                Terms
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
