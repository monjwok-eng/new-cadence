'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, ChevronDown } from 'lucide-react';
import { useApp } from '@/components/providers/app-provider';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { LandingFooter } from '@/components/landing/landing-footer';
import { CookieConsentBanner } from '@/components/ui/cookie-consent-banner';

interface LogoItem {
  name: string;
  href?: string;
  ariaLabel?: string;
  monoSrc: string;
  colorSrc: string;
  width: number;
  height: number;
  imgClassName: string;
}

const ENTERPRISE_ROW_1_LOGOS: LogoItem[] = [
  {
    name: 'Citizen',
    href: '/customers/citizen-watch',
    ariaLabel: 'Read the Citizen customer story',
    monoSrc: '/images/logos/citizen-mono.3opf-81mj9syr.svg',
    colorSrc: '/images/logos/citizen.2tjvfitlx6btn.svg',
    width: 108,
    height: 20,
    imgClassName: 'h-5 w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Dolby',
    monoSrc: '/images/logos/dolby-mono.0oghom3_1ap9l.svg',
    colorSrc: '/images/logos/dolby.07u0y3thqr9ha.svg',
    width: 107,
    height: 27,
    imgClassName: 'h-[27px] w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Opal',
    href: '/customers/opal',
    ariaLabel: 'Read the Opal customer story',
    monoSrc: '/images/logos/opal-mono.0bjcu4a63qfwd.svg',
    colorSrc: '/images/logos/opal.0gla976v21ueh.svg',
    width: 60,
    height: 27,
    imgClassName: 'h-[26px] w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Brevo',
    monoSrc: '/images/logos/brevo-mono.0y5r73kw9bi3d.svg',
    colorSrc: '/images/logos/brevo.06eaqjs2vtzv2.svg',
    width: 81,
    height: 24,
    imgClassName: 'h-6 w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Firecrawl',
    href: '/customers/firecrawl',
    ariaLabel: 'Read the Firecrawl customer story',
    monoSrc: '/images/logos/firecrawl-mono.3vypa3p812f5r.svg',
    colorSrc: '/images/logos/firecrawl.1tgh2848qt_cc.svg',
    width: 110,
    height: 26,
    imgClassName: 'h-8 w-auto max-w-[120px] object-contain',
  },
];

const ENTERPRISE_ROW_2_LOGOS: LogoItem[] = [
  {
    name: 'Sage',
    monoSrc: '/images/logos/sage-mono.1gw5yo4kmvvik.svg',
    colorSrc: '/images/logos/sage.127tkp_uokj61.svg',
    width: 74,
    height: 41,
    imgClassName: 'h-[41px] w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Thotis',
    href: '/customers/thotis-media',
    ariaLabel: 'Read the Thotis customer story',
    monoSrc: '/images/logos/thotis-mono.2y6jb62ig22qa.svg',
    colorSrc: '/images/logos/thotis.3ilejram4-ywj.svg',
    width: 93,
    height: 19,
    imgClassName: 'h-[42px] w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Bridgestone',
    monoSrc: '/images/logos/bridgestone-mono.1d--hqw981bu9.svg',
    colorSrc: '/images/logos/bridgestone.2xfl9t2ekfci2.svg',
    width: 121,
    height: 15,
    imgClassName: 'h-[15px] w-auto max-w-[121px] object-contain',
  },
  {
    name: 'Republic of Slovenia',
    href: '/customers/furs',
    ariaLabel: 'Read the FURS customer story',
    monoSrc: '/images/logos/republic-of-slovenia-mono.25s0tyug7rex6.svg',
    colorSrc: '/images/logos/republic-of-slovenia.3zjj0a1gafe39.svg',
    width: 122,
    height: 34,
    imgClassName: 'h-[34px] w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Siae',
    monoSrc: '/images/logos/siae-mono.15_g86ayadqr7.svg',
    colorSrc: '/images/logos/siae.3u1ofaub6ifyb.svg',
    width: 72,
    height: 39,
    imgClassName: 'h-[38px] w-auto max-w-[120px] object-contain',
  },
];

const ENTERPRISE_ROW_3_LOGOS: LogoItem[] = [
  {
    name: 'Department of Statistics Malaysia',
    href: '/customers/dosm',
    ariaLabel: 'Read the Department of Statistics Malaysia customer story',
    monoSrc: '/images/logos/department-of-statistics-malaysia-mono.36j-n_m-gofvt.svg',
    colorSrc: '/images/logos/department-of-statistics-malaysia.1f34rai0yvc3q.svg',
    width: 110,
    height: 40,
    imgClassName: 'h-12 w-auto max-w-[132px] object-contain',
  },
  {
    name: 'Chuck E. Cheese',
    monoSrc: '/images/logos/chuck-e-cheese-mono.2-zep4fpkw79n.svg',
    colorSrc: '/images/logos/chuck-e-cheese.2y0weoipyn18m.svg',
    width: 85,
    height: 32,
    imgClassName: 'h-8 w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Jumia',
    href: '/customers/jumia',
    ariaLabel: 'Read the Jumia customer story',
    monoSrc: '/images/logos/jumia-mono.3rsdiyd45qp3o.svg',
    colorSrc: '/images/logos/jumia.14vdyr43u4s1h.svg',
    width: 121,
    height: 22,
    imgClassName: 'h-[21px] w-auto max-w-[121px] object-contain',
  },
  {
    name: 'DMK Group',
    monoSrc: '/images/logos/dmk-group-mono.3mthdoy82bh8d.svg',
    colorSrc: '/images/logos/dmk-group.35wqwrdiyrm-5.svg',
    width: 496,
    height: 244,
    imgClassName: 'h-9 w-auto max-w-[120px] object-contain',
  },
  {
    name: 'Aplazo',
    href: '/customers/aplazo',
    ariaLabel: 'Read the Aplazo customer story',
    monoSrc: '/images/logos/aplazo-mono.0e5lfsmuvnfms.svg',
    colorSrc: '/images/logos/aplazo.0v5hbwqiyxe9o.svg',
    width: 122,
    height: 28,
    imgClassName: 'h-7 w-auto max-w-[122px] object-contain',
  },
];

const TABLET_LOGOS = [...ENTERPRISE_ROW_1_LOGOS, ...ENTERPRISE_ROW_2_LOGOS.slice(0, 4)];
const MOBILE_LOGOS = [...ENTERPRISE_ROW_1_LOGOS, ENTERPRISE_ROW_2_LOGOS[0]];

const COMPANY_SIZE_OPTIONS = [
  { value: '1-10', label: '1-10 employees' },
  { value: '11-20', label: '11-20 employees' },
  { value: '21-99', label: '21-99 employees' },
  { value: '100-500', label: '100-500 employees' },
  { value: '500+', label: '500+ employees' },
] as const;

type CompanySizeValue = '' | (typeof COMPANY_SIZE_OPTIONS)[number]['value'];

interface FieldErrors {
  name?: string;
  email?: string;
  phone?: string;
  companySize?: string;
}

function PlusCornerIcon() {
  return (
    <svg
      className="absolute top-1 right-1 text-zinc-400"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7.9974 2.66669V13.3334M13.3307 8.00002H2.66406"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DesktopLogoCell({
  item,
  borderClasses,
}: {
  item: LogoItem;
  borderClasses: string;
}) {
  const inner = (
    <>
      {item.href && <PlusCornerIcon />}
      <span className="relative flex items-center justify-center">
        <Image
          alt={item.name}
          width={item.width}
          height={item.height}
          src={item.monoSrc}
          referrerPolicy="no-referrer"
          className={`${item.imgClassName} transition-opacity duration-200 ease-out group-hover/cell:opacity-0`}
        />
        <Image
          alt=""
          aria-hidden="true"
          width={item.width}
          height={item.height}
          src={item.colorSrc}
          referrerPolicy="no-referrer"
          className={`${item.imgClassName} absolute inset-0 m-auto opacity-0 transition-opacity duration-200 ease-out group-hover/cell:opacity-100`}
        />
      </span>
    </>
  );

  const cellClasses = `group/cell relative flex h-20 flex-1 items-center justify-center border-border-subtle-v2 transition-colors duration-200 ease-out hover:bg-white ${borderClasses}`;

  if (item.href) {
    return (
      <Link
        href={item.href}
        aria-label={item.ariaLabel || item.name}
        className={`${cellClasses} focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-text-heading-v2`}
      >
        {inner}
      </Link>
    );
  }

  return <div className={cellClasses}>{inner}</div>;
}

function SimpleLogoCell({
  item,
  borderClasses,
}: {
  item: LogoItem;
  borderClasses: string;
}) {
  const inner = (
    <>
      {item.href && <PlusCornerIcon />}
      <span className="flex items-center justify-center">
        <Image
          alt={item.name}
          width={item.width}
          height={item.height}
          src={item.monoSrc}
          referrerPolicy="no-referrer"
          className={item.imgClassName}
        />
      </span>
    </>
  );

  const cellClasses = `relative flex h-20 flex-1 items-center justify-center overflow-hidden border-border-subtle-v2 ${borderClasses}`;

  if (item.href) {
    return (
      <Link
        href={item.href}
        aria-label={item.ariaLabel || item.name}
        className={`${cellClasses} focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-text-heading-v2`}
      >
        {inner}
      </Link>
    );
  }

  return <div className={cellClasses}>{inner}</div>;
}

export function EnterpriseDemoView() {
  const { openCookieSettings } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const nameId = useId();
  const emailId = useId();
  const phoneId = useId();
  const companySizeId = useId();
  const companySizeListboxId = useId();
  const messageId = useId();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [companySize, setCompanySize] = useState<CompanySizeValue>('');
  const [message, setMessage] = useState('');
  const [isAgency, setIsAgency] = useState(false);

  const [sizeMenuOpen, setSizeMenuOpen] = useState(false);
  const sizeDropdownRef = useRef<HTMLDivElement>(null);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (!sizeMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        sizeDropdownRef.current &&
        !sizeDropdownRef.current.contains(event.target as Node)
      ) {
        setSizeMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSizeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [sizeMenuOpen]);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (name.trim().length < 2) {
      next.name = 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid work email address.';
    }
    if (phone.trim()) {
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 18) {
        next.phone = 'Please enter a valid phone number.';
      }
    }
    if (!companySize) {
      next.companySize = 'Please select your company size.';
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/enterprise/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          companySize,
          message: message.trim(),
          isAgency,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        referenceId?: string;
        error?: string;
      };
      if (!res.ok || !data.success) {
        setSubmitError(data.error || 'Could not submit demo request. Please try again.');
        return;
      }
      setSubmittedRef(data.referenceId || 'BOOKED');
    } catch {
      setSubmitError('Network error while submitting your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedRef(null);
    setSubmitError(null);
    setErrors({});
    setName('');
    setEmail('');
    setPhone('');
    setCompanySize('');
    setMessage('');
    setIsAgency(false);
  };

  const selectedSizeLabel =
    COMPANY_SIZE_OPTIONS.find((opt) => opt.value === companySize)?.label ||
    'Select company size';

  return (
    <div className="min-h-screen bg-bg-surface-v2 text-gray-950 antialiased">
      <LandingNavbar
        isScrolled={false}
        mobileMenuOpen={mobileMenuOpen}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
      />

      <main className="isolate flex min-h-screen flex-col">
        <div className="w-full bg-bg-surface-v2">
          <div className="mx-auto max-w-[1240px] lg:border border-border-subtle-v2">
            {/* Two-Column Split Hero + Enterprise Demo Form */}
            <div className="flex flex-col lg:flex-row lg:items-stretch">
              {/* Left Column: Value Proposition */}
              <div className="flex flex-1 flex-col justify-between gap-6 px-6 py-11 lg:min-h-[788px] lg:gap-5 lg:p-20">
                <div className="flex flex-col gap-4 lg:gap-5">
                  <h1 className="text-balance text-mobile-h1-medium text-text-heading-v2 lg:text-desktop-h1-medium">
                    <span className="block md:inline">AI support built </span>for{' '}
                    <span className="md:block">
                      enterprise <span className="block md:inline">scale</span>
                    </span>
                  </h1>
                  <p className="text-mobile-body-l-medium text-text-heading-description-v2 lg:max-w-[566px] lg:text-desktop-h7-medium">
                    Security, compliance, and support built in from day one. Deploy AI agents
                    with the control your team expects.
                  </p>
                </div>

                <ul className="flex flex-col gap-2">
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 shrink-0 items-center lg:h-[27px]">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="shrink-0 text-pink-500"
                        strokeWidth="1.5"
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          d="M13 7C13 9.20914 11.2091 11 9 11C6.79086 11 5 9.20914 5 7C5 4.79086 6.79086 3 9 3C11.2091 3 13 4.79086 13 7Z"
                          stroke="currentColor"
                          strokeLinecap="square"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M15 11C17.2091 11 19 9.20914 19 7C19 4.79086 17.2091 3 15 3"
                          stroke="currentColor"
                          strokeLinecap="square"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M16 19C16 16.2386 13.7614 14 11 14H7C4.23858 14 2 16.2386 2 19V21H16V19Z"
                          stroke="currentColor"
                          strokeLinecap="square"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M19 21H22V19C22 16.2386 19.7614 14 17 14"
                          stroke="currentColor"
                          strokeLinecap="square"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </span>
                    <span className="text-desktop-body-m-medium text-text-paragraph-4-v2 lg:text-desktop-body-l-medium">
                      Get a dedicated team, onboarding and an uptime SLA
                    </span>
                  </li>

                  <li className="flex items-start gap-3">
                    <span className="flex h-6 shrink-0 items-center lg:h-[27px]">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="shrink-0 text-pink-500"
                        strokeWidth="1.5"
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          d="M22 4H2V20H22V4Z"
                          stroke="currentColor"
                          strokeLinecap="square"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M9 12.5C7.61929 12.5 6.5 11.3807 6.5 10C6.5 8.61929 7.61929 7.5 9 7.5C10.3807 7.5 11.5 8.61929 11.5 10C11.5 11.3807 10.3807 12.5 9 12.5ZM9 12.5C11.2091 12.5 13 14.2909 13 16.5M9 12.5C6.79086 12.5 5 14.2909 5 16.5"
                          stroke="currentColor"
                          strokeLinecap="square"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M15 9H19"
                          stroke="currentColor"
                          strokeLinecap="square"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M15 12H19"
                          stroke="currentColor"
                          strokeLinecap="square"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </span>
                    <span className="text-desktop-body-m-medium text-text-paragraph-4-v2 lg:text-desktop-body-l-medium">
                      Control access with SSO, SAML and custom roles
                    </span>
                  </li>

                  <li className="flex items-start gap-3">
                    <span className="flex h-6 shrink-0 items-center lg:h-[27px]">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="shrink-0 text-pink-500"
                        strokeWidth="1.5"
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          d="M20.9976 5C18.8762 3.17002 15.6326 2 11.9976 2C8.3625 2 5.11893 3.17002 2.99756 5V11C2.99756 19 11.9975 22 11.9975 22C11.9975 22 20.9975 19 20.9975 11L20.9976 5Z"
                          stroke="currentColor"
                          strokeLinecap="square"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M8.99756 11.5L10.9976 13.5L14.9976 9.5"
                          stroke="currentColor"
                          strokeLinecap="square"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </span>
                    <span className="text-desktop-body-m-medium text-text-paragraph-4-v2 lg:text-desktop-body-l-medium">
                      Meet SOC 2, GDPR and HIPAA requirements out of the box
                    </span>
                  </li>

                  <li className="flex items-start gap-3">
                    <span className="flex h-6 shrink-0 items-center lg:h-[27px]">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        className="shrink-0 text-pink-500"
                        strokeWidth="1.5"
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M12 17V14" stroke="currentColor" strokeWidth="1.5" />
                        <path
                          d="M16.5096 9.00695V6.53096C16.5096 3.96521 14.5644 1.99915 12.1305 1.99915C9.69662 1.99915 7.55999 3.96521 7.55999 6.53096L7.44034 9.00695M4.00195 9.00695H19.9971V22.0008H4.00315L4.00195 9.00695Z"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </span>
                    <span className="text-desktop-body-m-medium text-text-paragraph-4-v2 lg:text-desktop-body-l-medium">
                      Keep your data private, never used to train models
                    </span>
                  </li>
                </ul>
              </div>

              {/* Right Column: Enterprise Demo Form */}
              <div
                id="contact"
                className="flex w-full scroll-mt-24 border-t border-border-subtle-v2 lg:w-[525px] lg:shrink-0 lg:border-t-0 lg:border-l"
              >
                <div className="flex w-full items-center justify-center bg-bg-surface-raised-v2">
                  {submittedRef ? (
                    <div className="flex w-full flex-col justify-center gap-5 p-6 lg:p-12">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                        <Check className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-2">
                        <h2 className="text-desktop-h5-medium text-text-heading-v2">
                          Your enterprise demo is requested
                        </h2>
                        <p className="text-desktop-body-m-medium text-text-heading-description-v2">
                          Thanks, {name}. Our enterprise solutions team will reach out to{' '}
                          <span className="font-medium text-text-heading-v2">{email}</span>{' '}
                          within one business day.
                        </p>
                      </div>

                      <div className="rounded-[8px] border border-border-subtle-v2 bg-bg-surface-v2 p-4 text-desktop-body-s-medium">
                        <dl className="space-y-2">
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-text-paragraph-4-v2">Reference</dt>
                            <dd className="font-mono text-xs font-medium text-text-heading-v2 tabular-nums">
                              {submittedRef}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-text-paragraph-4-v2">Company size</dt>
                            <dd className="font-medium text-text-heading-v2">
                              {selectedSizeLabel}
                            </dd>
                          </div>
                          {isAgency && (
                            <div className="flex items-center justify-between gap-4">
                              <dt className="text-text-paragraph-4-v2">Partner type</dt>
                              <dd className="font-medium text-text-heading-v2">Agency</dd>
                            </div>
                          )}
                        </dl>
                      </div>

                      <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                        <Link
                          href="/signup?plan=Enterprise"
                          className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[calc(var(--cornerL)*1px)] border border-[#b80004]/20 bg-[#ef0006] px-4 text-desktop-body-s-medium font-semibold text-white shadow-[0_2px_8px_rgba(239,0,6,0.2)] transition-colors hover:bg-[#d40005] active:bg-[#b80004] whitespace-nowrap"
                        >
                          Start free trial
                        </Link>
                        <button
                          type="button"
                          onClick={handleReset}
                          className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[calc(var(--cornerL)*1px)] border border-border-subtle-v2 bg-white px-4 text-desktop-body-s-medium font-medium text-text-heading-v2 shadow-xs transition-colors hover:bg-bg-brand-subtler-v2 whitespace-nowrap"
                        >
                          Submit another request
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSubmit}
                      className="flex w-full flex-col justify-center gap-4 p-6 lg:p-12"
                      aria-label="Enterprise demo request form"
                      noValidate
                    >
                      {submitError && (
                        <p
                          role="alert"
                          className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
                        >
                          {submitError}
                        </p>
                      )}

                      <div className="flex flex-col gap-2">
                        <label
                          htmlFor={nameId}
                          className="text-desktop-body-m-medium text-text-heading-v2"
                        >
                          Full name
                        </label>
                        <input
                          id={nameId}
                          name="name"
                          type="text"
                          autoComplete="name"
                          placeholder="Mark Robert"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                          }}
                          aria-invalid={Boolean(errors.name)}
                          className="h-10 w-full rounded-[8px] border border-border-subtle-v2 bg-bg-surface-raised-v2 px-3 text-desktop-body-s-medium text-text-heading-v2 shadow-xs outline-none placeholder:text-[#a1a1aa] focus-visible:border-zinc-900 aria-[invalid=true]:border-red-500"
                        />
                        {errors.name && (
                          <p className="text-xs text-red-600">{errors.name}</p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        <label
                          htmlFor={emailId}
                          className="text-desktop-body-m-medium text-text-heading-v2"
                        >
                          Work email
                        </label>
                        <input
                          id={emailId}
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="mark@acme.co"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                          }}
                          aria-invalid={Boolean(errors.email)}
                          className="h-10 w-full rounded-[8px] border border-border-subtle-v2 bg-bg-surface-raised-v2 px-3 text-desktop-body-s-medium text-text-heading-v2 shadow-xs outline-none placeholder:text-[#a1a1aa] focus-visible:border-zinc-900 aria-[invalid=true]:border-red-500"
                        />
                        {errors.email && (
                          <p className="text-xs text-red-600">{errors.email}</p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        <label
                          htmlFor={phoneId}
                          className="text-desktop-body-m-medium text-text-heading-v2"
                        >
                          Phone number
                        </label>
                        <input
                          id={phoneId}
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="+1 (555) 123-4567"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                          }}
                          aria-invalid={Boolean(errors.phone)}
                          className="h-10 w-full rounded-[8px] border border-border-subtle-v2 bg-bg-surface-raised-v2 px-3 text-desktop-body-s-medium text-text-heading-v2 shadow-xs outline-none placeholder:text-[#a1a1aa] focus-visible:border-zinc-900 aria-[invalid=true]:border-red-500"
                        />
                        {errors.phone && (
                          <p className="text-xs text-red-600">{errors.phone}</p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2" ref={sizeDropdownRef}>
                        <label
                          htmlFor={companySizeId}
                          className="text-desktop-body-m-medium text-text-heading-v2"
                        >
                          Company size
                        </label>
                        <div className="relative">
                          <button
                            id={companySizeId}
                            type="button"
                            role="combobox"
                            aria-controls={companySizeListboxId}
                            aria-expanded={sizeMenuOpen}
                            aria-invalid={Boolean(errors.companySize)}
                            onClick={() => setSizeMenuOpen((prev) => !prev)}
                            className={`flex h-10 w-full cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-[8px] border border-border-subtle-v2 bg-bg-surface-raised-v2 px-3 py-2 text-desktop-body-s-medium shadow-xs outline-none transition-colors focus-visible:border-zinc-900 aria-[invalid=true]:border-red-500 ${
                              companySize ? 'text-text-heading-v2' : 'text-[#a1a1aa]'
                            }`}
                          >
                            <span className="truncate">{selectedSizeLabel}</span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150 ${
                                sizeMenuOpen ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>

                          {sizeMenuOpen && (
                            <ul
                              id={companySizeListboxId}
                              role="listbox"
                              aria-labelledby={companySizeId}
                              className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-[8px] border border-border-subtle-v2 bg-white py-1 shadow-lg"
                            >
                              {COMPANY_SIZE_OPTIONS.map((option) => {
                                const isSelected = companySize === option.value;
                                return (
                                  <li
                                    key={option.value}
                                    role="option"
                                    aria-selected={isSelected}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCompanySize(option.value);
                                        setSizeMenuOpen(false);
                                        if (errors.companySize) {
                                          setErrors((prev) => ({
                                            ...prev,
                                            companySize: undefined,
                                          }));
                                        }
                                      }}
                                      className={`flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-desktop-body-s-medium transition-colors hover:bg-zinc-50 ${
                                        isSelected
                                          ? 'font-medium text-text-heading-v2 bg-zinc-50'
                                          : 'text-text-paragraph-2-v2'
                                      }`}
                                    >
                                      <span>{option.label}</span>
                                      {isSelected && (
                                        <Check
                                          className="h-3.5 w-3.5 text-blue-600"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                        {errors.companySize && (
                          <p className="text-xs text-red-600">{errors.companySize}</p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        <label
                          htmlFor={messageId}
                          className="text-desktop-body-m-medium text-text-heading-v2"
                        >
                          How can we help you?
                        </label>
                        <textarea
                          id={messageId}
                          name="message"
                          placeholder="We want to deploy JWOKTA across 12 different products."
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          className="h-[104px] w-full resize-none rounded-[8px] border border-border-subtle-v2 bg-bg-surface-raised-v2 px-3 py-3 text-desktop-body-s-medium text-text-heading-v2 shadow-xs outline-none placeholder:text-[#a1a1aa] focus-visible:border-zinc-900"
                        />
                      </div>

                      <div>
                        <label className="flex w-fit cursor-pointer items-center gap-2 select-none">
                          <span className="relative inline-flex size-5 shrink-0">
                            <input
                              type="checkbox"
                              name="isAgency"
                              checked={isAgency}
                              onChange={(e) => setIsAgency(e.target.checked)}
                              className="peer size-5 cursor-pointer appearance-none rounded-[4px] border border-[#d4d4d8] bg-bg-surface-raised-v2 shadow-[inset_0_-2px_0_0_rgba(0,0,0,0.04)] transition-colors checked:border-blue-600 checked:bg-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
                            />
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              className="pointer-events-none absolute inset-0 m-auto text-white opacity-0 peer-checked:opacity-100"
                              strokeWidth="2"
                              stroke="currentColor"
                              aria-hidden="true"
                            >
                              <path
                                d="M5 13.9998L8.5 17.4998L19 6.49982"
                                stroke="currentColor"
                                strokeLinecap="square"
                                strokeWidth="2"
                              />
                            </svg>
                          </span>
                          <span className="text-desktop-body-s-medium text-text-heading-v2">
                            We’re an agency
                          </span>
                        </label>
                      </div>

                      <div className="flex flex-col gap-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[calc(var(--cornerL)*1px)] border border-white/[0.24] bg-bg-inverse-v2 bg-[image:linear-gradient(180deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.048)_100%)] text-desktop-body-m-medium text-text-inverse-v2 shadow-[0_1px_2px_rgba(0,0,0,0.1),0_1px_3px_rgba(0,0,0,0.1)] transition-[background-color,color,border-color,box-shadow] duration-150 ease-out hover:bg-bg-brand-hover-v2 focus-visible:outline-2 focus-visible:outline-text-heading-v2 focus-visible:outline-offset-2 active:!bg-bg-inverse-v2 disabled:pointer-events-none disabled:opacity-50"
                        >
                          {submitting ? 'Booking demo...' : 'Book demo'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>

            {/* Enterprise Customer Logo Wall */}
            <section
              aria-label="Enterprise customers"
              className="-mt-px relative z-[1] w-full border-t border-border-subtle-v2 bg-bg-surface-v2"
            >
              <div className="w-full">
                {/* Desktop 5x3 Grid */}
                <div className="relative hidden overflow-hidden lg:block">
                  <div className="flex w-full">
                    {ENTERPRISE_ROW_1_LOGOS.map((item, idx) => (
                      <DesktopLogoCell
                        key={item.name}
                        item={item}
                        borderClasses={
                          idx < ENTERPRISE_ROW_1_LOGOS.length - 1 ? 'border-r border-b' : 'border-b'
                        }
                      />
                    ))}
                  </div>
                  <div className="flex w-full">
                    {ENTERPRISE_ROW_2_LOGOS.map((item, idx) => (
                      <DesktopLogoCell
                        key={item.name}
                        item={item}
                        borderClasses={
                          idx < ENTERPRISE_ROW_2_LOGOS.length - 1 ? 'border-r border-b' : 'border-b'
                        }
                      />
                    ))}
                  </div>
                  <div className="flex w-full">
                    {ENTERPRISE_ROW_3_LOGOS.map((item, idx) => (
                      <DesktopLogoCell
                        key={item.name}
                        item={item}
                        borderClasses={idx < ENTERPRISE_ROW_3_LOGOS.length - 1 ? 'border-r' : ''}
                      />
                    ))}
                  </div>
                </div>

                {/* Mobile 2x3 Grid */}
                <div className="md:hidden lg:hidden">
                  {[0, 2, 4].map((startIdx) => (
                    <div key={startIdx} className="flex w-full">
                      {MOBILE_LOGOS.slice(startIdx, startIdx + 2).map((item, idx) => (
                        <SimpleLogoCell
                          key={item.name}
                          item={item}
                          borderClasses={idx === 0 ? 'border-r border-b' : 'border-b'}
                        />
                      ))}
                    </div>
                  ))}
                </div>

                {/* Tablet 3x3 Grid */}
                <div className="hidden md:block lg:hidden">
                  {[0, 3, 6].map((startIdx) => (
                    <div key={startIdx} className="flex w-full">
                      {TABLET_LOGOS.slice(startIdx, startIdx + 3).map((item, idx) => (
                        <SimpleLogoCell
                          key={item.name}
                          item={item}
                          borderClasses={idx < 2 ? 'border-r border-b' : 'border-b'}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <LandingFooter onOpenCookieSettings={openCookieSettings} />
      <CookieConsentBanner />
    </div>
  );
}
