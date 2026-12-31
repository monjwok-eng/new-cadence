'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { CadenceLogo } from '@/components/ui/brand-loader';

interface NavDropdownItem {
  label: string;
  description: string;
  href: string;
}

const PRODUCT_ITEMS: NavDropdownItem[] = [
  {
    label: 'Agent Builder',
    description: 'Train voice & chat agents on your website URLs and documents.',
    href: '/create-chatbot',
  },
  {
    label: 'Voice Agents Guide',
    description: 'Learn how JWOKTA handles natural, low-latency conversational voice interactions.',
    href: '/docs/guides/voice-agents',
  },
  {
    label: 'Knowledge Base',
    description: 'Manage synced web pages, PDFs, DOCX files, and custom FAQs inside your workspace.',
    href: '/dashboard',
  },
  {
    label: 'Integrations & Embed',
    description: 'Deploy across websites, voice, Slack, and CRM tools.',
    href: '/docs/guides/embed-sdk',
  },
];

const SOLUTIONS_ITEMS: NavDropdownItem[] = [
  {
    label: 'Customer Support',
    description: 'Resolve complex support queries 24/7 across voice, chat, and email.',
    href: '/use-cases/customer-support-agent',
  },
  {
    label: 'Sales Agent',
    description: 'Engage prospects, qualify leads, and guide buyers toward revenue.',
    href: '/use-cases/sales-agent',
  },
  {
    label: 'Product Guidance',
    description: 'Help customers navigate features and onboarding with clarity.',
    href: '/use-cases/product-guidance-agent',
  },
];

const RESOURCES_ITEMS: NavDropdownItem[] = [
  {
    label: 'Quickstart Guide',
    description: 'Launch a trained voice and chat widget on your site in minutes.',
    href: '/docs/introduction/quickstart',
  },
  {
    label: 'Documentation',
    description: 'Guides, SDK references, and website embedding tutorials.',
    href: '/docs',
  },
  {
    label: 'Industries & Systems',
    description: 'See how JWOKTA adapts across retail, healthcare, finance, and SaaS.',
    href: '/#industries',
  },
  {
    label: 'Customer Stories',
    description: 'Explore how teams resolve millions of conversations with JWOKTA.',
    href: '/#trusted',
  },
];

const MOBILE_SECTIONS: {
  id: 'product' | 'solutions' | 'resources';
  label: string;
  items: NavDropdownItem[];
}[] = [
  { id: 'product', label: 'Product', items: PRODUCT_ITEMS },
  { id: 'solutions', label: 'Solutions', items: SOLUTIONS_ITEMS },
  { id: 'resources', label: 'Resources', items: RESOURCES_ITEMS },
];

function CadenceBrandMark({ className = 'h-6 w-7' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M5 12.5C5 6.5 11 3.5 19.5 3.5C24.5 3.5 27.5 6 27.5 9.2C27.5 12.1 24.2 13.8 19.5 13.8C14.2 13.8 10.2 12.2 6.2 14.2C5.4 14.6 5 13.8 5 12.5Z"
        fill="currentColor"
      />
      <path
        d="M27 15.5C27 21.5 21 24.5 12.5 24.5C7.5 24.5 4.5 22 4.5 18.8C4.5 15.9 7.8 14.2 12.5 14.2C17.8 14.2 21.8 15.8 25.8 13.8C26.6 13.4 27 14.2 27 15.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

interface LandingNavbarProps {
  isScrolled: boolean;
  mobileMenuOpen: boolean;
  onOpenMobileMenu: () => void;
  onCloseMobileMenu?: () => void;
}

export function LandingNavbar({
  isScrolled,
  mobileMenuOpen,
  onOpenMobileMenu,
  onCloseMobileMenu,
}: LandingNavbarProps) {
  const [openMenu, setOpenMenu] = useState<'product' | 'solutions' | 'resources' | null>(null);
  const [bannerVisible, setBannerVisible] = useState(true);
  const [expandedMobileSection, setExpandedMobileSection] = useState<
    'product' | 'solutions' | 'resources' | null
  >(null);
  const navRef = useRef<HTMLElement | null>(null);
  const bannerStorageKey = 'top-bar-dismissed:jwokta-sales-report';

  useEffect(() => {
    try {
      if (window.localStorage.getItem(bannerStorageKey) === 'true') {
        setBannerVisible(false);
      }
    } catch {
      // Ignore storage access errors (e.g., restricted privacy modes)
    }
  }, []);

  const dismissBanner = () => {
    setBannerVisible(false);
    try {
      window.localStorage.setItem(bannerStorageKey, 'true');
    } catch {
      // Ignore storage access errors
    }
  };

  const closeMobile = () => {
    setExpandedMobileSection(null);
    if (onCloseMobileMenu) {
      onCloseMobileMenu();
    } else if (mobileMenuOpen) {
      onOpenMobileMenu();
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        if (mobileMenuOpen) {
          if (onCloseMobileMenu) {
            onCloseMobileMenu();
          } else {
            onOpenMobileMenu();
          }
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen, onCloseMobileMenu, onOpenMobileMenu]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
    };
  }, [mobileMenuOpen]);

  const toggleMenu = (menu: 'product' | 'solutions' | 'resources') => {
    setOpenMenu((prev) => (prev === menu ? null : menu));
  };

  const activeItems =
    openMenu === 'product'
      ? PRODUCT_ITEMS
      : openMenu === 'solutions'
        ? SOLUTIONS_ITEMS
        : openMenu === 'resources'
          ? RESOURCES_ITEMS
          : null;

  return (
    <>
      {bannerVisible && (
        <aside
          aria-label="Sales opportunity report"
          className="group/banner relative w-full overflow-hidden bg-[#f0f99e] text-[#18181b]"
        >
          <div className="mx-auto flex max-w-(--breakpoint-xl) items-center justify-center px-12 py-2.5 sm:min-h-[54px] sm:py-1.5 lg:min-h-[64px] lg:px-14 lg:py-1.5">
            <p className="mb-0 flex flex-col items-center justify-center gap-1.5 text-center text-[14px] leading-[1.4] text-[#18181b] sm:flex-row sm:flex-wrap sm:gap-x-3 sm:gap-y-1 sm:text-[14.5px] lg:flex-nowrap lg:gap-x-3.5 lg:text-[15.5px]">
              <span
                className="pointer-events-none hidden shrink-0 items-center justify-center overflow-hidden sm:inline-flex sm:-my-1.5 sm:py-1.5 sm:-mr-3 sm:max-w-0 sm:-translate-x-2 sm:scale-90 sm:opacity-0 sm:transition-all sm:duration-300 sm:ease-[cubic-bezier(0.22,1,0.36,1)] sm:group-hover/banner:mr-0 sm:group-hover/banner:max-w-[68px] sm:group-hover/banner:px-1.5 sm:group-hover/banner:translate-x-0 sm:group-hover/banner:scale-100 sm:group-hover/banner:opacity-100 sm:group-focus-within/banner:mr-0 sm:group-focus-within/banner:max-w-[68px] sm:group-focus-within/banner:px-1.5 sm:group-focus-within/banner:translate-x-0 sm:group-focus-within/banner:scale-100 sm:group-focus-within/banner:opacity-100 lg:-mr-3.5 lg:group-hover/banner:mr-0 lg:group-hover/banner:max-w-[80px] lg:group-focus-within/banner:mr-0 lg:group-focus-within/banner:max-w-[80px]"
                aria-hidden="true"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/banner/sales-report-cover.webp"
                  alt=""
                  width={160}
                  height={138}
                  loading="eager"
                  decoding="async"
                  className="block h-[42px] w-auto max-w-none object-contain drop-shadow-[0_3px_8px_rgba(24,24,27,0.18)] lg:h-[52px]"
                />
              </span>
              <span>
                57% of support chats involve potential buyers. How many sales are you missing?
              </span>
              <Link
                href="/use-cases/sales-agent"
                className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap font-medium text-[#18181b] underline decoration-[1.5px] underline-offset-4 transition-opacity hover:opacity-75"
              >
                <span>Read now</span>
                <svg
                  className="h-[18px] w-[18px] shrink-0 lg:h-[20px] lg:w-[20px]"
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M17 7l-10 10" />
                  <path d="M8 7l9 0l0 9" />
                </svg>
              </Link>
            </p>
          </div>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#18181b]/80 transition-colors hover:bg-black/5 hover:text-[#18181b] sm:top-1/2 sm:-translate-y-1/2 lg:right-5"
          >
            <span className="flex" aria-hidden="true">
              <svg
                className="h-5 w-5 lg:h-6 lg:w-6"
                width="24"
                height="24"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </span>
          </button>
        </aside>
      )}
      <header
        data-static-navbar="true"
        className="sticky top-0 z-[60] border-b border-gray-200/80 bg-white transition-shadow duration-200 ease-out"
        style={
          !mobileMenuOpen && isScrolled
            ? ({ boxShadow: '0 1px 0 rgba(0,0,0,0.03), 0 4px 12px rgba(0,0,0,0.03)' } as React.CSSProperties)
            : undefined
        }
      >
        <nav
          ref={navRef}
          aria-label="Main navigation"
          className="relative mx-auto flex h-[64px] w-full max-w-(--breakpoint-xl) items-center justify-between px-5 text-[var(--nav-text)] sm:px-6 lg:h-auto lg:min-h-[60px] lg:py-3"
        >
          <div className="flex items-center gap-4 xl:gap-8">
            <Link
              href="/"
              className="pointer-events-auto inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-black"
            >
              <CadenceLogo className="h-8 w-auto lg:h-10" />
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden items-center lg:flex">
              <nav
                aria-label="Main"
                data-orientation="horizontal"
                dir="ltr"
                className="z-10 flex max-w-max flex-1 items-center justify-center"
              >
                <div className="relative">
                  <ul
                    data-orientation="horizontal"
                    className="group flex flex-1 list-none items-center justify-center"
                    dir="ltr"
                  >
                    <li>
                      <button
                        type="button"
                        data-state={openMenu === 'product' ? 'open' : 'closed'}
                        aria-expanded={openMenu === 'product'}
                        onClick={() => toggleMenu('product')}
                        className="group inline-flex h-9 w-max shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-2 py-2 text-[15px] font-semibold text-black transition-colors hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] disabled:pointer-events-none disabled:opacity-50 xl:px-3 xl:text-[16px]"
                      >
                        Product{' '}
                        <ChevronDown
                          className="lucide lucide-chevron-down relative top-[1px] ml-1 h-3 w-3 transition duration-300 group-data-[state=open]:rotate-180"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        data-state={openMenu === 'solutions' ? 'open' : 'closed'}
                        aria-expanded={openMenu === 'solutions'}
                        onClick={() => toggleMenu('solutions')}
                        className="group inline-flex h-9 w-max shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-2 py-2 text-[15px] font-semibold text-black transition-colors hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] disabled:pointer-events-none disabled:opacity-50 xl:px-3 xl:text-[16px]"
                      >
                        Solutions{' '}
                        <ChevronDown
                          className="lucide lucide-chevron-down relative top-[1px] ml-1 h-3 w-3 transition duration-300 group-data-[state=open]:rotate-180"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        data-state={openMenu === 'resources' ? 'open' : 'closed'}
                        aria-expanded={openMenu === 'resources'}
                        onClick={() => toggleMenu('resources')}
                        className="group inline-flex h-9 w-max shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-2 py-2 text-[15px] font-semibold text-black transition-colors hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] disabled:pointer-events-none disabled:opacity-50 xl:px-3 xl:text-[16px]"
                      >
                        Resources{' '}
                        <ChevronDown
                          className="lucide lucide-chevron-down relative top-[1px] ml-1 h-3 w-3 transition duration-300 group-data-[state=open]:rotate-180"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                    <li>
                      <Link
                        href="/#trusted"
                        className="group inline-flex h-9 w-max shrink-0 items-center justify-center whitespace-nowrap rounded-md px-2 text-[15px] font-semibold text-black transition-colors hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] xl:px-3 xl:text-[16px]"
                      >
                        Customers
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/chat-bubble"
                        className="group inline-flex h-9 w-max shrink-0 items-center justify-center whitespace-nowrap rounded-md px-2 text-[15px] font-semibold text-black transition-colors hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] xl:px-3 xl:text-[16px]"
                      >
                        Chat Bubbles
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/pricing"
                        className="group inline-flex h-9 w-max shrink-0 items-center justify-center whitespace-nowrap rounded-md px-2 text-[15px] font-semibold text-black transition-colors hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] xl:px-3 xl:text-[16px]"
                      >
                        Pricing
                      </Link>
                    </li>
                  </ul>
                </div>
                <div className="absolute inset-x-0 top-full flex justify-center" />
              </nav>
            </div>
          </div>

          {/* Desktop Right CTAs */}
          <div className="hidden shrink-0 items-center lg:flex">
            <div className="flex items-center gap-2.5 whitespace-nowrap">
              <Link
                href="/login"
                className="shrink-0 whitespace-nowrap rounded-[10px] py-2 pl-4 pr-2 text-[14.5px] font-medium text-black transition-colors focus-visible:outline-2 focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 hover:[@media(hover:hover)]:text-[var(--nav-item-text-active)] xl:text-[15px]"
              >
                Login
              </Link>
              <Link
                href="/enterprise"
                className="inline-flex h-[42px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] border-[1.5px] border-[#1b1b1b] bg-white px-5 text-[14.5px] font-semibold tracking-[-0.01em] text-[#1b1b1b] transition-colors duration-150 ease-out hover:bg-[#f4f4f5] active:bg-[#e4e4e7] focus-visible:outline-2 focus-visible:outline-[#1b1b1b] focus-visible:outline-offset-2"
              >
                Get a demo
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-[42px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] border-[1.5px] border-[#ef0006] bg-[#ef0006] px-5 text-[14.5px] font-semibold tracking-[-0.01em] text-white transition-colors duration-150 ease-out hover:border-[#d40005] hover:bg-[#d40005] active:border-[#b80004] active:bg-[#b80004] focus-visible:outline-2 focus-visible:outline-[#ef0006] focus-visible:outline-offset-2"
              >
                Start free trial
              </Link>
            </div>
          </div>

          {/* Mobile Hamburger / Close × Toggle (keeps navbar 100% static) */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={mobileMenuOpen ? closeMobile : onOpenMobileMenu}
              className="-mr-2 inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-lg px-2 text-[#1b1b20] transition-colors duration-150 hover:bg-gray-100 active:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
            >
              {mobileMenuOpen ? (
                <span className="inline-flex items-center gap-2">
                  <span className="text-[15px] font-medium tracking-[-0.01em] text-[#1b1b20]">
                    Close
                  </span>
                  <X className="h-5 w-5 stroke-[2.2] text-[#1b1b20]" aria-hidden="true" />
                </span>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M3.5 6.5H20.5"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M3.5 12H20.5"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M3.5 17.5H20.5"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </button>
          </div>

          {/* Desktop Dropdown Panel */}
          {activeItems && (
            <div className="absolute left-6 top-[calc(100%+4px)] z-50 hidden w-[520px] rounded-xl border border-gray-200 bg-white p-3 shadow-[0_14px_40px_rgba(15,23,42,0.08)] lg:block">
              <div className="grid grid-cols-2 gap-2">
                {activeItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpenMenu(null)}
                    className="group/item flex flex-col gap-1 rounded-lg p-3 transition-colors hover:bg-gray-100"
                  >
                    <span className="text-sm font-medium text-gray-900 group-hover/item:text-blue-600">
                      {item.label}
                    </span>
                    <span className="text-xs leading-relaxed text-gray-500">
                      {item.description}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </nav>
      </header>

      {/* Mobile Navigation Overlay (opens full-height from top: 0 even when announcement banner is visible) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed inset-0 z-[70] flex flex-col bg-white text-[#1b1b20] lg:hidden"
          >
            {/* Top Bar inside overlay so logo and Close align cleanly at the very top */}
            <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-gray-200/80 px-5 sm:px-6">
              <Link
                href="/"
                onClick={closeMobile}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-black"
              >
                <CadenceLogo className="h-8 w-auto" />
              </Link>
              <button
                type="button"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-menu"
                aria-label="Close navigation menu"
                onClick={closeMobile}
                className="-mr-2 inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-lg px-2 text-[#1b1b20] transition-colors duration-150 hover:bg-gray-100 active:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
              >
                <span className="inline-flex items-center gap-2">
                  <span className="text-[15px] font-medium tracking-[-0.01em] text-[#1b1b20]">
                    Close
                  </span>
                  <X className="h-5 w-5 stroke-[2.2] text-[#1b1b20]" aria-hidden="true" />
                </span>
              </button>
            </div>

            {/* Scrollable Mobile Navigation Items */}
            <nav
              aria-label="Mobile menu"
              className="flex-1 overflow-y-auto overscroll-contain"
            >
              <div className="divide-y divide-gray-200/80 border-b border-gray-200/80">
                {/* Product */}
                <div>
                  <button
                    type="button"
                    aria-expanded={expandedMobileSection === 'product'}
                    aria-controls="mobile-section-product"
                    onClick={() =>
                      setExpandedMobileSection((prev) =>
                        prev === 'product' ? null : 'product'
                      )
                    }
                    className="flex min-h-[68px] w-full cursor-pointer items-center justify-between px-5 py-4 text-left text-[19px] font-semibold tracking-[-0.015em] text-[#1b1b20] transition-colors hover:text-[#ef0006] sm:px-6"
                  >
                    <span>Product</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#1b1b20] transition-transform duration-200 ${
                        expandedMobileSection === 'product' ? 'rotate-180 text-[#ef0006]' : ''
                      }`}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {expandedMobileSection === 'product' && (
                      <motion.div
                        id="mobile-section-product"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-2 px-5 pb-4 pt-1 sm:px-6">
                          {PRODUCT_ITEMS.map((item) => (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={closeMobile}
                              className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/75 px-4 py-3 transition-colors hover:border-gray-200 hover:bg-gray-100 active:bg-gray-200"
                            >
                              <div className="min-w-0 space-y-1">
                                <p className="text-[15px] font-semibold leading-snug text-gray-900">
                                  {item.label}
                                </p>
                                <p className="text-[13px] leading-[1.45] text-gray-600">
                                  {item.description}
                                </p>
                              </div>
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-gray-400"
                                aria-hidden="true"
                              />
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Pricing */}
                <Link
                  href="/pricing"
                  onClick={closeMobile}
                  className="flex min-h-[68px] w-full items-center justify-between px-5 py-4 text-[19px] font-semibold tracking-[-0.015em] text-[#1b1b20] transition-colors hover:text-[#ef0006] sm:px-6"
                >
                  <span>Pricing</span>
                </Link>

                {/* Solutions & Resources */}
                {MOBILE_SECTIONS.filter((s) => s.id !== 'product').map((section) => {
                  const isExpanded = expandedMobileSection === section.id;
                  return (
                    <div key={section.id}>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={`mobile-section-${section.id}`}
                        onClick={() =>
                          setExpandedMobileSection((prev) =>
                            prev === section.id ? null : section.id
                          )
                        }
                        className="flex min-h-[68px] w-full cursor-pointer items-center justify-between px-5 py-4 text-left text-[19px] font-semibold tracking-[-0.015em] text-[#1b1b20] transition-colors hover:text-[#ef0006] sm:px-6"
                      >
                        <span>{section.label}</span>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 text-[#1b1b20] transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-[#ef0006]' : ''
                          }`}
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            id={`mobile-section-${section.id}`}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-2 px-5 pb-4 pt-1 sm:px-6">
                              {section.items.map((item) => (
                                <Link
                                  key={item.href}
                                  href={item.href}
                                  onClick={closeMobile}
                                  className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/75 px-4 py-3 transition-colors hover:border-gray-200 hover:bg-gray-100 active:bg-gray-200"
                                >
                                  <div className="min-w-0 space-y-1">
                                    <p className="text-[15px] font-semibold leading-snug text-gray-900">
                                      {item.label}
                                    </p>
                                    <p className="text-[13px] leading-[1.45] text-gray-600">
                                      {item.description}
                                    </p>
                                  </div>
                                  <ChevronRight
                                    className="h-4 w-4 shrink-0 text-gray-400"
                                    aria-hidden="true"
                                  />
                                </Link>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}

                <Link
                  href="/#trusted"
                  onClick={closeMobile}
                  className="flex min-h-[68px] w-full items-center justify-between px-5 py-4 text-[19px] font-semibold tracking-[-0.015em] text-[#1b1b20] transition-colors hover:text-[#ef0006] sm:px-6"
                >
                  <span>Customers</span>
                </Link>

                <Link
                  href="/chat-bubble"
                  onClick={closeMobile}
                  className="flex min-h-[68px] w-full items-center justify-between px-5 py-4 text-[19px] font-semibold tracking-[-0.015em] text-[#1b1b20] transition-colors hover:text-[#ef0006] sm:px-6"
                >
                  <span>Chat Bubbles</span>
                </Link>
              </div>
            </nav>

            {/* Bottom CTA Dock matching reference */}
            <div className="shrink-0 bg-white px-5 pt-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:px-6">
              <Link
                href="/signup"
                onClick={closeMobile}
                className="flex h-[54px] w-full items-center justify-center rounded-[10px] bg-[#ef0006] px-5 text-[17px] font-semibold tracking-[-0.01em] text-white shadow-[0_4px_12px_rgba(239,0,6,0.22)] transition-colors hover:bg-[#d40005] active:bg-[#b80004]"
              >
                Start free trial
              </Link>
              <p className="mt-5 text-center text-[16px] font-normal text-[#1b1b20]">
                Already a customer?{' '}
                <Link
                  href="/login"
                  onClick={closeMobile}
                  className="font-normal text-[#0066ff] hover:underline"
                >
                  Log in
                </Link>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

