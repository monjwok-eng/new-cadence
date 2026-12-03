'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';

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
    label: 'Voice Playground',
    description: 'Test natural, low-latency conversational voice interactions live.',
    href: '/voice-test',
  },
  {
    label: 'Knowledge Base',
    description: 'Manage synced web pages, PDFs, DOCX files, and custom FAQs.',
    href: '/knowledge-base',
  },
  {
    label: 'Integrations & Embed',
    description: 'Deploy across websites, WhatsApp, Slack, and CRM tools.',
    href: '/integrations',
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
    description: 'See how Cadence adapts across retail, healthcare, finance, and SaaS.',
    href: '/#industries',
  },
  {
    label: 'Customer Stories',
    description: 'Explore how teams resolve millions of conversations with Cadence.',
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
  const [expandedMobileSection, setExpandedMobileSection] = useState<
    'product' | 'solutions' | 'resources' | null
  >('product');
  const navRef = useRef<HTMLElement | null>(null);

  const closeMobile = () => {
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
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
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
      <header
        data-static-navbar="true"
        className="sticky top-0 z-[45] border-[var(--nav-border)] border-b bg-[var(--nav-surface)] backdrop-blur-md transition-colors duration-300 ease-out"
        style={
          isScrolled
            ? ({ '--nav-surface': 'rgba(255, 255, 255, 0.98)' } as React.CSSProperties)
            : undefined
        }
      >
        <nav
          ref={navRef}
          aria-label="Main navigation"
          className="relative mx-auto flex min-h-[56px] w-full max-w-(--breakpoint-xl) items-center justify-between px-4 py-2 text-[var(--nav-text)] sm:px-6 lg:py-3"
        >
          <div className="flex items-center gap-4 xl:gap-8">
            {/* Cadence Brand Wordmark matching Dashboard */}
            <Link
              href="/"
              className="pointer-events-auto inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap text-[var(--nav-text)]"
            >
              <CadenceBrandMark className="h-6 w-7 text-blue-600" />
              <span className="font-display text-[19px] font-bold leading-none tracking-tight text-gray-950">
                Cadence
              </span>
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
                        className="group inline-flex h-9 w-max shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-2 py-2 text-desktop-body-s-regular transition-colors [color:var(--nav-item-text)] hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] disabled:pointer-events-none disabled:opacity-50 xl:px-3"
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
                        className="group inline-flex h-9 w-max shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-2 py-2 text-desktop-body-s-regular transition-colors [color:var(--nav-item-text)] hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] disabled:pointer-events-none disabled:opacity-50 xl:px-3"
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
                        className="group inline-flex h-9 w-max shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-2 py-2 text-desktop-body-s-regular transition-colors [color:var(--nav-item-text)] hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] disabled:pointer-events-none disabled:opacity-50 xl:px-3"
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
                        className="group inline-flex h-9 w-max shrink-0 items-center justify-center whitespace-nowrap rounded-md px-2 text-desktop-body-s-regular transition-colors [color:var(--nav-item-text)] hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] xl:px-3"
                      >
                        Customers
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/customers/arcadis"
                        className="group inline-flex h-9 w-max shrink-0 items-center justify-center whitespace-nowrap rounded-md px-2 text-desktop-body-s-regular transition-colors [color:var(--nav-item-text)] hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] xl:px-3"
                      >
                        Enterprise
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/pricing"
                        className="group inline-flex h-9 w-max shrink-0 items-center justify-center whitespace-nowrap rounded-md px-2 text-desktop-body-s-regular transition-colors [color:var(--nav-item-text)] hover:bg-[var(--nav-item-bg-active)] hover:text-[var(--nav-item-text-active)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 focus-visible:ring-0 data-[state=open]:bg-[var(--nav-item-bg-active)] data-[state=open]:text-[var(--nav-item-text-active)] data-[state=open]:hover:bg-[var(--nav-item-bg-active)] xl:px-3"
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
            <div className="flex items-center gap-2 whitespace-nowrap">
              <Link
                href="/login"
                className="shrink-0 whitespace-nowrap rounded-[calc(var(--cornerL)*1px)] py-2 pl-4 pr-2 text-desktop-body-s-medium text-[var(--nav-item-text)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2 hover:[@media(hover:hover)]:text-[var(--nav-item-text-active)]"
              >
                Login
              </Link>
              <Link
                href="/voice-test"
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[calc(var(--cornerL)*1px)] border border-[var(--nav-cta-border)] bg-[color:var(--nav-cta-bg)] bg-[image:var(--nav-cta-sheen)] px-4 py-2 text-desktop-body-s-medium text-[var(--nav-cta-text)] shadow-[var(--nav-cta-shadow)] transition-[background-color,color,border-color,box-shadow] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-2 active:!bg-[color:var(--nav-cta-bg)] disabled:pointer-events-none disabled:opacity-50 hover:[@media(hover:hover)]:bg-[color:var(--nav-cta-hover-bg)] hover:[@media(hover:hover)]:text-[var(--nav-cta-hover-text)]"
              >
                Get a demo
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[calc(var(--cornerL)*1px)] border border-[var(--nav-primary-border)] bg-[color:var(--nav-primary-bg)] bg-[image:var(--nav-primary-sheen)] px-4 py-2 text-desktop-body-s-medium text-[var(--nav-primary-text)] shadow-[var(--nav-primary-shadow)] transition-[background-color,color,border-color,box-shadow] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-2 active:!bg-[color:var(--nav-primary-bg)] disabled:pointer-events-none disabled:opacity-50 hover:[@media(hover:hover)]:bg-[color:var(--nav-primary-hover-bg)]"
              >
                Start free trial
              </Link>
            </div>
          </div>

          {/* Mobile Primary Action + Accessible 44x44px Hamburger Toggle */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              href="/signup"
              className="hidden min-[360px]:inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-[calc(var(--cornerL)*1px)] border border-[var(--nav-primary-border)] bg-[color:var(--nav-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--nav-primary-text)] shadow-[var(--nav-primary-shadow)] transition-colors hover:bg-[color:var(--nav-primary-hover-bg)]"
            >
              Start free trial
            </Link>
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={mobileMenuOpen ? closeMobile : onOpenMobileMenu}
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--nav-text)] transition-colors duration-150 hover:bg-gray-100 active:bg-gray-100 focus-visible:outline-2 focus-visible:outline-[var(--nav-outline)] focus-visible:outline-offset-2"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M2.5 7.5L21.5 7.5"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  style={{
                    transformOrigin: '12px 12px',
                    transform: mobileMenuOpen
                      ? 'translateY(4.5px) rotate(45deg)'
                      : 'translateY(0) rotate(0deg)',
                    transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
                <path
                  d="M2.5 16.5L21.5 16.5"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  style={{
                    transformOrigin: '12px 12px',
                    transform: mobileMenuOpen
                      ? 'translateY(-4.5px) rotate(-45deg)'
                      : 'translateY(0) rotate(0deg)',
                    transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </svg>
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
                    className="group/item flex flex-col gap-1 rounded-lg p-3 transition-colors hover:bg-blue-50/70"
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

      {/* Unified Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex flex-col bg-white text-gray-950 lg:hidden"
          >
            {/* Drawer Header aligned with sticky bar */}
            <div className="flex h-[57px] shrink-0 items-center justify-between border-b border-gray-200 px-4 sm:px-6">
              <Link
                href="/"
                onClick={closeMobile}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap text-gray-950"
              >
                <CadenceBrandMark className="h-6 w-7 text-blue-600" />
                <span className="font-display text-[19px] font-bold leading-none tracking-tight text-gray-950">
                  Cadence
                </span>
              </Link>

              <button
                type="button"
                onClick={closeMobile}
                aria-label="Close navigation menu"
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-900 transition-colors hover:bg-gray-100 active:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
              >
                <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Mobile Navigation Items */}
            <nav
              aria-label="Mobile menu"
              className="flex-1 overflow-y-auto overscroll-contain px-4 py-2 sm:px-6"
            >
              <div className="divide-y divide-gray-200/80 border-b border-gray-200/80">
                {MOBILE_SECTIONS.map((section) => {
                  const isExpanded = expandedMobileSection === section.id;
                  return (
                    <div key={section.id}>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedMobileSection((prev) =>
                            prev === section.id ? null : section.id
                          )
                        }
                        className="flex min-h-[52px] w-full cursor-pointer items-center justify-between py-3.5 text-left text-[16px] font-medium text-gray-950 transition-colors active:text-blue-600"
                      >
                        <span>{section.label}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-blue-600' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {isExpanded && (
                        <div className="space-y-1 pb-3.5">
                          {section.items.map((item) => (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={closeMobile}
                              className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-blue-50/70 active:bg-blue-50"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-gray-900">
                                  {item.label}
                                </p>
                                <p className="mt-0.5 text-xs leading-snug text-gray-500">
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
                      )}
                    </div>
                  );
                })}

                <Link
                  href="/#trusted"
                  onClick={closeMobile}
                  className="flex min-h-[52px] w-full items-center justify-between py-3.5 text-[16px] font-medium text-gray-950 transition-colors hover:text-blue-600"
                >
                  <span>Customers</span>
                  <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                </Link>

                <Link
                  href="/customers/arcadis"
                  onClick={closeMobile}
                  className="flex min-h-[52px] w-full items-center justify-between py-3.5 text-[16px] font-medium text-gray-950 transition-colors hover:text-blue-600"
                >
                  <span>Enterprise</span>
                  <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                </Link>

                <Link
                  href="/pricing"
                  onClick={closeMobile}
                  className="flex min-h-[52px] w-full items-center justify-between py-3.5 text-[16px] font-medium text-gray-950 transition-colors hover:text-blue-600"
                >
                  <span>Pricing</span>
                  <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                </Link>
              </div>
            </nav>

            {/* Thumb-Zone Bottom CTA Dock */}
            <div className="shrink-0 border-t border-gray-200 bg-gray-50/80 px-4 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
              <div className="flex flex-col gap-2.5">
                <Link
                  href="/signup"
                  onClick={closeMobile}
                  className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 active:bg-blue-700"
                >
                  Start free trial
                </Link>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/voice-test"
                    onClick={closeMobile}
                    className="flex min-h-[44px] items-center justify-center rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-50 active:bg-gray-100"
                  >
                    Get a demo
                  </Link>
                  <Link
                    href="/login"
                    onClick={closeMobile}
                    className="flex min-h-[44px] items-center justify-center rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-50 active:bg-gray-100"
                  >
                    Login
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

