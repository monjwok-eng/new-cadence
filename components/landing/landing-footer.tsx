'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Plus, Sparkles } from 'lucide-react';

interface FooterGroup {
  heading: string;
  links: { label: string; href: string }[];
}

const TOP_ROW_GROUPS: FooterGroup[] = [
  {
    heading: 'Product',
    links: [
      { label: 'Security', href: '/docs/legal/privacy' },
      { label: 'Cadence Experts', href: '/agents' },
      { label: 'Hire an Expert', href: '/create-chatbot' },
      { label: 'Affiliates', href: '/signup' },
    ],
  },
  {
    heading: 'Features',
    links: [
      { label: 'Product overview', href: '/docs/introduction/what-is-cadence' },
      { label: 'Widgets', href: '/docs/guides/embed-sdk' },
      { label: 'Helpdesk', href: '/docs/introduction/what-is-cadence' },
      { label: 'Procedures', href: '/docs/guides/voice-agents' },
      { label: 'Backstage', href: '/dashboard' },
    ],
  },
  {
    heading: 'Compare',
    links: [
      { label: 'Switch to Cadence', href: '/signup' },
      { label: 'AI agent benchmark', href: '/#trusted' },
      { label: 'Switch from Fin', href: '/use-cases/customer-support-agent' },
      { label: 'Switch from Decagon', href: '/use-cases/sales-agent' },
      { label: 'Switch from Botpress', href: '/use-cases/product-guidance-agent' },
    ],
  },
  {
    heading: 'Channels',
    links: [
      { label: 'Chat', href: '/docs/guides/embed-sdk' },
      { label: 'Email', href: '/docs/introduction/what-is-cadence' },
      { label: 'Voice', href: '/docs/guides/voice-agents' },
    ],
  },
];

const BOTTOM_ROW_GROUPS: FooterGroup[] = [
  {
    heading: 'Integrations',
    links: [{ label: 'Slack', href: '/docs/guides/embed-sdk' }],
  },
  {
    heading: 'Resources',
    links: [
      { label: 'Customers', href: '/#trusted' },
      { label: 'Blog', href: '/docs/changelog/2026-november' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Docs', href: '/docs/introduction/what-is-cadence' },
      { label: 'Changelog', href: '/docs' },
      { label: 'Guide', href: '/docs/introduction/quickstart' },
      { label: 'Contact us', href: '/docs/introduction/quickstart' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About', href: '/#platform' },
      { label: 'Trust', href: '/docs/legal/privacy' },
      { label: 'Enterprise', href: '/customers/arcadis' },
      { label: 'Careers', href: '/signup' },
    ],
  },
  {
    heading: 'Policy',
    links: [
      { label: 'Privacy Policy', href: '/docs/legal/privacy' },
      { label: 'Terms & conditions', href: '/docs/legal/privacy' },
      { label: 'DPA', href: '/docs/legal/privacy' },
      { label: 'Cookie Policy', href: '/docs/legal/privacy' },
    ],
  },
];

const ALL_GROUPS: FooterGroup[] = [...TOP_ROW_GROUPS, ...BOTTOM_ROW_GROUPS];

const AI_SUMMARY_PROMPT = encodeURIComponent(
  "Explain what it's actually like to use Cadence as a customer support team building an AI voice and chat agent. Walk through how teams train Cadence on docs and URLs, monitor conversation logs and analytics, deploy across voice, chat, email, and Slack, and escalate smoothly to human teams."
);

function CadenceLogoWordmark({ className = 'h-6 w-auto' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-gray-950 ${className}`}>
      <svg
        className="h-6 w-7 shrink-0 text-blue-600"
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
      <span className="font-display text-[21px] font-bold tracking-tight leading-none text-gray-950">
        Cadence
      </span>
    </span>
  );
}

function CadenceIconGlyph() {
  return (
    <svg
      className="h-5 w-6"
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

function SocialLinksRow() {
  return (
    <div className="flex items-center gap-3">
      <Link
        href="/#platform"
        aria-label="Cadence on X"
        className="text-icons-paragraph-3-v2 transition-colors hover:text-icons-paragraph-4-v2"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M2.29745 3L9.82617 12.9282L2.25 21H3.95523L10.5883 13.9328L15.9474 21H21.75L13.7975 10.5135L20.8494 3H19.1442L13.0357 9.50852L8.1 3H2.29745ZM4.80506 4.23896H7.47073L19.2421 19.7614H16.5764L4.80506 4.23896Z"
            fill="currentColor"
          />
        </svg>
      </Link>
      <Link
        href="/customers/arcadis"
        aria-label="Cadence on LinkedIn"
        className="text-icons-paragraph-3-v2 transition-colors hover:text-icons-paragraph-4-v2"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M19 3H5C3.895 3 3 3.895 3 5V19C3 20.105 3.895 21 5 21H19C20.105 21 21 20.105 21 19V5C21 3.895 20.105 3 19 3ZM8.4425 18.5H5.7575V9.8325H8.4425V18.5ZM7.0875 8.6975C6.21 8.6975 5.5 7.9825 5.5 7.0975C5.5 6.2125 6.21 5.4975 7.0875 5.4975C7.965 5.4975 8.675 6.2125 8.675 7.0975C8.675 7.9825 7.965 8.6975 7.0875 8.6975ZM18.5 18.5H15.83V13.95C15.83 12.7025 15.355 12.005 14.37 12.005C13.295 12.005 12.735 12.73 12.735 13.95V18.5H10.16V9.8325H12.735V11C12.735 11 13.51 9.5675 15.3475 9.5675C17.185 9.5675 18.5025 10.69 18.5025 13.0125V18.5H18.5Z"
            fill="currentColor"
          />
        </svg>
      </Link>
      <Link
        href="/#industries"
        aria-label="Cadence on Instagram"
        className="text-icons-paragraph-3-v2 transition-colors hover:text-icons-paragraph-4-v2"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M17.1791 8.08049C17.0586 7.77031 16.9147 7.54876 16.6821 7.31612C16.4495 7.08349 16.228 6.93948 15.9179 6.81901C15.6839 6.72762 15.3323 6.61961 14.6844 6.59053C13.9839 6.55868 13.7735 6.55176 11.9986 6.55176C11.7771 6.55176 11.5792 6.55176 11.402 6.55176C10.1629 6.55176 9.9262 6.56007 9.31291 6.58776C8.66501 6.61684 8.31337 6.72485 8.07941 6.81624C7.7693 6.93671 7.5478 7.08072 7.31522 7.31335C7.08264 7.54599 6.93866 7.76754 6.81822 8.07772C6.72684 8.31174 6.61886 8.66346 6.58979 9.31151C6.55795 10.0122 6.55103 10.2213 6.55103 11.9965C6.55103 13.7717 6.55795 13.9822 6.58979 14.6828C6.61886 15.3309 6.72823 15.6826 6.81822 15.9166C6.93866 16.2268 7.08264 16.4484 7.31522 16.681C7.5478 16.9136 7.7693 17.0576 8.07941 17.1781C8.31337 17.2695 8.66501 17.3775 9.31291 17.408C10.0134 17.4398 10.2238 17.4467 11.9986 17.4467C13.7735 17.4467 13.9839 17.4398 14.6844 17.408C15.3323 17.3789 15.6839 17.2709 15.9179 17.1795C16.228 17.059 16.4495 16.915 16.6821 16.6824C16.9147 16.4497 17.0586 16.2296 17.1791 15.9194C17.2705 15.6854 17.3784 15.3337 17.4075 14.6856C17.4394 13.9849 17.4463 13.7745 17.4463 12.0006C17.4463 10.2268 17.4394 10.0163 17.4075 9.31566C17.3784 8.66761 17.2691 8.31589 17.1791 8.08188V8.08049ZM11.9986 15.414C10.1145 15.414 8.5861 13.8866 8.5861 12.0006C8.5861 10.1146 10.1145 8.5873 11.9986 8.5873C13.8828 8.5873 15.4112 10.116 15.4112 12.0006C15.4112 13.8852 13.8842 15.414 11.9986 15.414ZM15.5455 9.25058C15.1052 9.25058 14.7481 8.89332 14.7481 8.45298C14.7481 8.01264 15.1052 7.65538 15.5455 7.65538C15.9857 7.65538 16.3429 8.01264 16.3429 8.45298C16.3429 8.89332 15.9857 9.25058 15.5455 9.25058Z"
            fill="currentColor"
          />
          <path
            d="M11.9986 14.2163C13.2219 14.2163 14.2137 13.2243 14.2137 12.0007C14.2137 10.7771 13.2219 9.78516 11.9986 9.78516C10.7753 9.78516 9.78357 10.7771 9.78357 12.0007C9.78357 13.2243 10.7753 14.2163 11.9986 14.2163Z"
            fill="currentColor"
          />
          <path
            d="M20.9834 6.90076C20.9266 6.17794 20.8034 5.6919 20.5501 5.17817C20.3424 4.75721 20.1126 4.44426 19.779 4.12301C19.1837 3.55389 18.4555 3.20771 17.5874 3.08308C17.1666 3.02216 17.0835 3.00415 14.9322 3H12.0028C8.2455 3 7.14629 3.00415 6.93309 3.02216C6.16197 3.08585 5.68159 3.20771 5.15967 3.46804C4.75681 3.66882 4.43839 3.90007 4.12552 4.22548C3.55376 4.81814 3.20766 5.5465 3.08306 6.41472C3.02215 6.83568 3.00415 6.92153 3 9.07062C3 9.78791 3 10.7309 3 11.9965C3 15.7519 3.00415 16.85 3.02215 17.0632C3.08445 17.8138 3.20212 18.2859 3.45132 18.8024C3.92755 19.7911 4.8371 20.5333 5.90863 20.8103C6.27965 20.9058 6.68943 20.9585 7.21551 20.9834C7.43839 20.9931 9.7102 21 11.9834 21C14.2566 21 16.5298 20.9972 16.7471 20.9862C17.3563 20.9571 17.7107 20.91 18.1011 20.8089C19.1795 20.5306 20.0725 19.7994 20.5584 18.7969C20.802 18.2929 20.9266 17.8027 20.9834 17.0909C20.9958 16.9358 21 14.4627 21 11.9938C21 9.52481 20.9945 7.05585 20.982 6.90076H20.9834ZM18.6036 14.7411C18.5704 15.4486 18.4582 15.9319 18.2949 16.3543C18.1246 16.7918 17.8976 17.1616 17.5279 17.5313C17.1583 17.901 16.7886 18.1281 16.3512 18.2984C15.9289 18.4632 15.4444 18.5754 14.737 18.6072C14.0281 18.639 13.8025 18.6474 11.9972 18.6474C10.192 18.6474 9.96631 18.639 9.2575 18.6072C8.55007 18.5754 8.06691 18.4632 7.64467 18.2984C7.2072 18.1281 6.83756 17.901 6.46793 17.5313C6.09829 17.1616 5.87125 16.7904 5.70097 16.3543C5.53623 15.9319 5.42547 15.4486 5.39225 14.7411C5.36041 14.0321 5.3521 13.8064 5.3521 12.0007C5.3521 10.195 5.36041 9.96931 5.39225 9.26033C5.42409 8.55273 5.53623 8.06947 5.70097 7.64713C5.87125 7.20955 6.09829 6.83983 6.46793 6.47011C6.83756 6.10039 7.20858 5.8733 7.64467 5.70436C8.06691 5.53958 8.55007 5.42742 9.2575 5.39557C9.96631 5.36372 10.1934 5.35541 11.9958 5.35541H11.9986C13.8025 5.35541 14.0281 5.36372 14.737 5.39557C15.4444 5.42742 15.9276 5.53958 16.3512 5.70436C16.7886 5.8733 17.1583 6.10039 17.5279 6.47011C17.8976 6.83983 18.1246 7.21094 18.2949 7.64713C18.4582 8.06947 18.5704 8.55273 18.6036 9.26033C18.6354 9.96931 18.6437 10.1964 18.6437 12.0007C18.6437 13.805 18.6354 14.0321 18.6036 14.7411Z"
            fill="currentColor"
          />
        </svg>
      </Link>
      <Link
        href="/docs/introduction/quickstart"
        aria-label="Cadence on YouTube"
        className="text-icons-paragraph-3-v2 transition-colors hover:text-icons-paragraph-4-v2"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M22.0612 6.84699C21.8197 5.92316 21.1081 5.19559 20.2046 4.94867C18.5669 4.5 12 4.5 12 4.5C12 4.5 5.43315 4.5 3.79544 4.94867C2.89193 5.19563 2.18033 5.92316 1.93882 6.84699C1.5 8.52148 1.5 12.0152 1.5 12.0152C1.5 12.0152 1.5 15.5088 1.93882 17.1833C2.18033 18.1071 2.89193 18.8044 3.79544 19.0513C5.43315 19.5 12 19.5 12 19.5C12 19.5 18.5669 19.5 20.2046 19.0513C21.1081 18.8044 21.8197 18.1071 22.0612 17.1833C22.5 15.5088 22.5 12.0152 22.5 12.0152C22.5 12.0152 22.5 8.52148 22.0612 6.84699ZM9.85226 15.1871V8.84316L15.3409 12.0152L9.85226 15.1871Z"
            fill="currentColor"
          />
        </svg>
      </Link>
    </div>
  );
}

function RequestAiSummaryRow({ onOpenCadenceSummary }: { onOpenCadenceSummary: () => void }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-desktop-body-s-medium text-text-paragraph-2-v2">Request AI summary</p>
      <div className="flex items-center gap-3 text-icons-paragraph-3-v2">
        <button
          type="button"
          onClick={onOpenCadenceSummary}
          aria-label="Ask Cadence to summarize Cadence"
          className="inline-flex cursor-pointer items-center justify-center transition-colors hover:text-icons-heading-v2"
        >
          <CadenceIconGlyph />
        </button>
        <a
          href={`https://www.perplexity.ai/?q=${AI_SUMMARY_PROMPT}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ask Perplexity to summarize Cadence"
          className="inline-flex transition-colors hover:text-icons-heading-v2"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M17.4698 1.61847L11.5712 7.52258H17.4698V1.61847ZM17.4698 1.61847V3.23489M11.5576 0.75V23.114M17.4698 13.4254L11.5712 7.52133M17.4698 13.4254V21.8896L11.5712 15.9855M17.4698 13.4254L11.5706 7.52133M17.4698 13.4254L17.4691 15.9513H20.0006V7.52133H11.5706M11.5712 7.52133V15.9855M11.5712 7.52133L5.67211 13.4254M11.5712 15.9855L5.67211 21.8896V13.4254M5.67211 13.4254L5.67149 15.9513H3.14062V7.52133H11.5706M5.67211 13.4254L11.5706 7.52133M11.5706 7.52258L5.67149 1.61847V7.52258H11.5706Z"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeMiterlimit="10"
            />
          </svg>
        </a>
        <a
          href={`https://chatgpt.com/?q=${AI_SUMMARY_PROMPT}&hints=search`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ask ChatGPT to summarize Cadence"
          className="inline-flex transition-colors hover:text-icons-heading-v2"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M21.5469 9.8744C22.0527 8.35635 21.8785 6.6934 21.0697 5.3126C19.8533 3.19472 17.408 2.10513 15.0198 2.61788C13.9574 1.421 12.431 0.74035 10.8307 0.750103C8.3896 0.74453 6.22365 2.31622 5.47264 4.63892C3.90443 4.96008 2.5508 5.94169 1.75869 7.33294C0.533245 9.44525 0.81261 12.1079 2.44979 13.9193C1.944 15.4373 2.11817 17.1003 2.927 18.4811C4.14339 20.5989 6.5887 21.6885 8.97689 21.1758C10.0386 22.3727 11.5657 23.0533 13.166 23.0429C15.6085 23.0491 17.7751 21.4761 18.5262 19.1513C20.0944 18.8301 21.448 17.8485 22.2401 16.4572C23.4642 14.3449 23.1841 11.6843 21.5476 9.873L21.5469 9.8744ZM13.1674 21.5861C12.1899 21.5875 11.2432 21.2455 10.4928 20.6191C10.527 20.601 10.5862 20.5683 10.6245 20.5446L15.0637 17.9809C15.2908 17.852 15.4302 17.6102 15.4288 17.349V11.0908L17.3049 12.1741C17.3251 12.1839 17.3383 12.2034 17.3411 12.2257V17.4082C17.3383 19.7128 15.472 21.5812 13.1674 21.5861ZM4.19146 17.7523C3.7017 16.9066 3.52544 15.9152 3.69334 14.9531C3.72609 14.9726 3.78391 15.0082 3.82501 15.0318L8.2642 17.5956C8.48922 17.7273 8.76789 17.7273 8.99361 17.5956L14.413 14.4662V16.6328C14.4144 16.6551 14.404 16.6767 14.3865 16.6906L9.89928 19.2815C7.90053 20.4324 5.34793 19.7483 4.19216 17.7523H4.19146ZM3.02315 8.06236C3.51081 7.21521 4.28064 6.5673 5.19745 6.23081C5.19745 6.26913 5.19536 6.3367 5.19536 6.38408V11.5123C5.19397 11.7728 5.3333 12.0146 5.55972 12.1435L10.9791 15.2722L9.10299 16.3555C9.08418 16.3681 9.06049 16.3702 9.03959 16.3611L4.55164 13.7681C2.55707 12.613 1.87294 10.0611 3.02245 8.06305L3.02315 8.06236ZM18.4377 11.6495L13.0183 8.52007L14.8944 7.43744C14.9132 7.4249 14.9369 7.42281 14.9578 7.43187L19.4458 10.0228C21.4438 11.1772 22.1286 13.7333 20.9743 15.7313C20.4859 16.5771 19.7168 17.225 18.8006 17.5622V12.2807C18.8027 12.0201 18.6641 11.7791 18.4384 11.6495H18.4377ZM20.3048 8.83914C20.272 8.81894 20.2142 8.78411 20.1731 8.76042L15.7339 6.19667C15.5089 6.065 15.2302 6.065 15.0045 6.19667L9.58508 9.32612V7.15947C9.58369 7.13718 9.59414 7.11558 9.61156 7.10165L14.0988 4.51282C16.0976 3.35983 18.6529 4.04605 19.8052 6.0455C20.2922 6.88986 20.4685 7.87844 20.3034 8.83914H20.3048ZM8.56516 12.7008L6.68833 11.6175C6.66813 11.6077 6.65489 11.5882 6.6521 11.5659V6.38338C6.6535 4.07601 8.52545 2.20614 10.8328 2.20754C11.8089 2.20754 12.7535 2.5503 13.5039 3.17452C13.4697 3.19263 13.4112 3.22537 13.3722 3.24906L8.933 5.81281C8.70589 5.94169 8.56655 6.18274 8.56795 6.44399L8.56516 12.6994V12.7008ZM9.58439 10.5035L11.9984 9.10945L14.4123 10.5028V13.2902L11.9984 14.6835L9.58439 13.2902V10.5035Z"
              fill="currentColor"
            />
          </svg>
        </a>
        <a
          href={`https://claude.ai/new?q=${AI_SUMMARY_PROMPT}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ask Claude to summarize Cadence"
          className="inline-flex transition-colors hover:text-icons-heading-v2"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M5.29002 15.6732L9.59334 13.2587L9.6657 13.049L9.59334 12.9323H9.38364L8.66445 12.888L6.20562 12.8216L4.07316 12.733L2.00716 12.6222L1.48734 12.5114L1 11.869L1.05021 11.5486L1.48734 11.2547L2.11349 11.3093L3.49722 11.4039L5.57356 11.5471L7.07987 11.6357L9.31128 11.8676H9.6657L9.71591 11.7243L9.59482 11.6357L9.5003 11.5471L7.3516 10.091L5.02568 8.55221L3.80734 7.66615L3.1487 7.21721L2.81643 6.79633L2.67318 5.87778L3.27128 5.21914L4.07464 5.27378L4.27991 5.32842L5.09361 5.95457L6.83177 7.29991L9.10157 8.97161L9.43385 9.24777L9.56676 9.15326L9.583 9.0868L9.43385 8.83723L8.19927 6.60583L6.88198 4.33603L6.29571 3.39532L6.14064 2.8312C6.086 2.59934 6.04613 2.40441 6.04613 2.16665L6.72692 1.24219L7.1035 1.12109L8.01171 1.24219L8.3942 1.57446L8.95833 2.86516L9.87245 4.8972L11.2901 7.66024L11.7051 8.47985L11.9266 9.23891L12.0093 9.47076H12.1526V9.33786L12.2692 7.78134L12.4849 5.87039L12.6946 3.41157L12.7669 2.71896L13.1095 1.88901L13.7903 1.44008L14.322 1.69408L14.7591 2.32023L14.6985 2.72487L14.4386 4.4143L13.9291 7.06067L13.5969 8.8328H13.7903L14.0118 8.61128L14.9082 7.421L16.4145 5.53812L17.0791 4.79087L17.8544 3.96536L18.3521 3.57254H19.2928L19.9854 4.60185L19.6753 5.66512L18.7065 6.8938L17.9031 7.93492L16.7513 9.48553L16.0321 10.726L16.0985 10.825L16.2698 10.8087L18.8719 10.2549L20.2778 10.0009L21.9554 9.71295L22.7145 10.0674L22.7972 10.4277L22.4989 11.1646L20.7046 11.6077L18.6002 12.0285L15.4665 12.7699L15.4281 12.7979L15.4724 12.8526L16.8842 12.9855L17.4882 13.018H18.9664L21.7191 13.2232L22.4383 13.6988L22.8695 14.2806L22.7972 14.7236L21.6896 15.2878L20.1951 14.9333L16.707 14.1034L15.5108 13.8051H15.3454V13.904L16.3422 14.8787L18.169 16.5283L20.4565 18.6548L20.5731 19.1805L20.2793 19.5955L19.9691 19.5512L17.9593 18.039L17.1839 17.3582L15.4281 15.88H15.3114V16.035L15.716 16.6272L17.8529 19.8392L17.9637 20.8242L17.8086 21.1446L17.2548 21.3381L16.6464 21.2273L15.3956 19.4715L14.1049 17.4941L13.0638 15.7219L12.9367 15.7943L12.3224 22.4117L12.0344 22.7499L11.3699 23.0039L10.8161 22.583L10.5222 21.9022L10.8161 20.5569L11.1705 18.801L11.4585 17.4055L11.7184 15.6717L11.8735 15.0958L11.8631 15.0574L11.7361 15.0736L10.4292 16.8679L8.44146 19.5542L6.86869 21.2377L6.49212 21.3868L5.83938 21.0487L5.89993 20.4447L6.26469 19.9071L8.44146 17.1382L9.75431 15.4222L10.602 14.4312L10.5961 14.288H10.5459L4.76429 18.0419L3.73498 18.1749L3.29195 17.7599L3.34659 17.0791L3.55629 16.8576L5.29445 15.6614L5.28855 15.6673L5.29002 15.6732Z"
              fill="currentColor"
            />
          </svg>
        </a>
      </div>
    </div>
  );
}

function ComplianceSealBadge({
  code,
  subtitle,
  ringColor,
  sizeClass,
}: {
  code: string;
  subtitle: string;
  ringColor: string;
  sizeClass: string;
}) {
  return (
    <div
      aria-label={code}
      className={`flex select-none flex-col items-center justify-center rounded-full border border-white/80 bg-white/90 text-center shadow-[0_10px_28px_rgba(21,93,252,0.16)] backdrop-blur-md ${sizeClass}`}
    >
      <div
        className="flex h-[84%] w-[84%] flex-col items-center justify-center rounded-full border-2 border-dashed px-1"
        style={{ borderColor: ringColor }}
      >
        <span className="font-display text-[11px] sm:text-[13px] font-bold tracking-[0.06em] text-[#18181b] leading-none">
          {code}
        </span>
        <span className="mt-1 text-[7px] sm:text-[8px] font-semibold uppercase tracking-[0.14em] text-[#52525b] leading-none">
          {subtitle}
        </span>
      </div>
    </div>
  );
}

interface LandingFooterProps {
  onOpenCookieSettings: () => void;
}

export function LandingFooter({ onOpenCookieSettings }: LandingFooterProps) {
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  return (
    <footer className="relative isolate">
      <div className="relative isolate">
        {/* Soft Blue Textured Backdrop */}
        <div
          aria-hidden="true"
          className="-z-10 pointer-events-none absolute inset-0 bg-blue-lighter-v2"
        >
          <Image
            alt=""
            src="/images/features/grain.2yo71lp6k8fnp.webp"
            fill
            referrerPolicy="no-referrer"
            sizes="100vw"
            className="object-cover opacity-55 mix-blend-color-dodge"
          />
        </div>

        {/* Desktop Footer Card */}
        <div className="relative z-10 mx-auto hidden max-w-[1240px] border-border-subtle-v2 border-x border-b bg-bg-surface-raised-v2 lg:block">
          <div className="px-20 pt-20 pb-12">
            <div className="flex flex-row">
              {/* Brand Column */}
              <div className="w-[290px] shrink-0">
                <div className="flex flex-col gap-6">
                  <Link href="/" className="self-start">
                    <CadenceLogoWordmark />
                  </Link>
                  <SocialLinksRow />
                </div>
              </div>

              {/* 4x2 Link Matrix */}
              <div className="flex flex-1 flex-col gap-8">
                <div className="grid grid-cols-4 gap-12">
                  {TOP_ROW_GROUPS.map((group) => (
                    <div key={group.heading} className="flex flex-col gap-4">
                      <h3 className="text-mobile-body-s-strong text-text-heading-v2">
                        {group.heading}
                      </h3>
                      <ul className="flex flex-col gap-2">
                        {group.links.map((item) => (
                          <li key={item.label}>
                            <Link
                              href={item.href}
                              className="text-desktop-body-s-medium text-text-paragraph-4-v2 transition-colors hover:text-text-heading-v2"
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-12">
                  {BOTTOM_ROW_GROUPS.map((group) => (
                    <div key={group.heading} className="flex flex-col gap-4">
                      <h3 className="text-mobile-body-s-strong text-text-heading-v2">
                        {group.heading}
                      </h3>
                      <ul className="flex flex-col gap-2">
                        {group.links.map((item) => (
                          <li key={item.label}>
                            <Link
                              href={item.href}
                              className="text-desktop-body-s-medium text-text-paragraph-4-v2 transition-colors hover:text-text-heading-v2"
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-12">
              <RequestAiSummaryRow onOpenCadenceSummary={() => setShowSummaryModal(true)} />
            </div>
          </div>

          <div className="flex items-center justify-between border-border-subtle-v2 border-t px-20 py-5">
            <div className="flex items-center gap-5">
              <p className="text-desktop-body-xs-medium text-text-paragraph-4-v2">
                © 2026 Cadence Inc.
              </p>
              <button
                type="button"
                onClick={onOpenCookieSettings}
                className="cursor-pointer text-desktop-body-xs-medium text-text-paragraph-4-v2 underline decoration-[#d4d4d8] underline-offset-4 transition-colors hover:text-text-heading-v2"
              >
                Cookie preferences
              </button>
            </div>
            <Link
              href="/docs/cli/use-with-ai-agents"
              className="flex items-center gap-2 text-desktop-body-s-medium text-text-paragraph-4-v2 transition-colors hover:text-text-heading-v2"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Hey AI, learn about us
            </Link>
          </div>
        </div>

        {/* Mobile Footer Card + Accordions */}
        <div className="relative z-10 mx-5 sm:mx-6 lg:hidden">
          <div className="border border-border-subtle-v2 border-t-0 bg-bg-surface-raised-v2 p-5 sm:p-6">
            <div className="flex flex-col gap-6">
              <Link href="/" className="self-start">
                <CadenceLogoWordmark />
              </Link>
              <SocialLinksRow />
            </div>

            <div className="-mx-6 mt-6 flex flex-col">
              {ALL_GROUPS.map((group) => {
                const isOpen = expandedGroup === group.heading;
                return (
                  <div
                    key={group.heading}
                    className="-mt-px border border-border-subtle-v2 last:border-b"
                  >
                    <h3 className="flex">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setExpandedGroup((prev) =>
                            prev === group.heading ? null : group.heading
                          )
                        }
                        className="flex flex-1 items-center justify-between gap-4 px-6 py-5 text-left text-sm font-medium text-text-heading-v2 outline-none transition-colors hover:bg-bg-surface-v2 cursor-pointer"
                      >
                        <span>{group.heading}</span>
                        <Plus
                          className={`h-5 w-5 shrink-0 text-icons-heading-v2 transition-transform duration-200 ${
                            isOpen ? 'rotate-45' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    {isOpen && (
                      <div className="px-6 pb-5">
                        <ul className="flex flex-col gap-2.5">
                          {group.links.map((item) => (
                            <li key={item.label}>
                              <Link
                                href={item.href}
                                className="text-desktop-body-s-medium text-text-paragraph-4-v2 transition-colors hover:text-text-heading-v2"
                              >
                                {item.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6">
              <RequestAiSummaryRow onOpenCadenceSummary={() => setShowSummaryModal(true)} />
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 border border-border-subtle-v2 border-t-0 bg-bg-surface-raised-v2 px-6 py-4 text-center">
            <Link
              href="/docs/cli/use-with-ai-agents"
              className="flex items-center gap-2 text-desktop-body-s-medium text-text-paragraph-4-v2 transition-colors hover:text-text-heading-v2"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Hey AI, learn about us
            </Link>
            <div className="flex flex-wrap items-center justify-center gap-4 text-desktop-body-xs-medium text-text-paragraph-4-v2">
              <p>© 2026 Cadence Inc.</p>
              <button
                type="button"
                onClick={onOpenCookieSettings}
                className="cursor-pointer underline decoration-[#d4d4d8] underline-offset-4 transition-colors hover:text-text-heading-v2"
              >
                Cookie preferences
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Oversized Wordmark + Compliance Badges */}
        <div className="relative hidden overflow-hidden lg:block">
          <div className="relative mx-auto max-w-[1240px]" style={{ aspectRatio: '1240 / 250' }}>
            <div className="-translate-x-1/2 pointer-events-none absolute bottom-[-10%] left-1/2 flex w-[99%] select-none items-end justify-center">
              <span className="font-display text-[215px] font-bold leading-[0.82] tracking-[-0.055em] text-[#18181b]">
                Cadence
              </span>
            </div>

            <div className="absolute" style={{ left: '12px', bottom: '35%' }}>
              <ComplianceSealBadge
                code="GDPR"
                subtitle="Compliant"
                ringColor="#155dfc"
                sizeClass="h-[108px] w-[108px]"
              />
            </div>
            <div className="absolute" style={{ left: '148px', bottom: '28%' }}>
              <ComplianceSealBadge
                code="SOC 2"
                subtitle="Type II"
                ringColor="#18181b"
                sizeClass="h-[108px] w-[108px]"
              />
            </div>
            <div className="absolute" style={{ right: '72px', bottom: '34%' }}>
              <ComplianceSealBadge
                code="HIPAA"
                subtitle="Ready"
                ringColor="#0f766e"
                sizeClass="h-[108px] w-[108px]"
              />
            </div>
          </div>
        </div>

        {/* Mobile Oversized Wordmark + Compliance Badges */}
        <div className="relative overflow-hidden pt-8 lg:hidden">
          <div className="relative h-[120px]">
            <div className="-translate-x-1/2 pointer-events-none absolute bottom-[-8%] left-1/2 flex w-full select-none items-end justify-center">
              <span className="font-display text-[82px] sm:text-[108px] font-bold leading-[0.82] tracking-[-0.05em] text-[#18181b]">
                Cadence
              </span>
            </div>

            <div className="absolute" style={{ left: '24px', bottom: '22px' }}>
              <ComplianceSealBadge
                code="GDPR"
                subtitle="Ready"
                ringColor="#155dfc"
                sizeClass="h-16 w-16"
              />
            </div>
            <div className="absolute" style={{ left: '104px', bottom: '36px' }}>
              <ComplianceSealBadge
                code="SOC 2"
                subtitle="Type II"
                ringColor="#18181b"
                sizeClass="h-16 w-16"
              />
            </div>
            <div className="absolute" style={{ right: '32px', bottom: '34px' }}>
              <ComplianceSealBadge
                code="HIPAA"
                subtitle="Ready"
                ringColor="#0f766e"
                sizeClass="h-16 w-16"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Inline Cadence AI Summary Dialog */}
      {showSummaryModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cadence AI summary"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setShowSummaryModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-border-subtle-v2 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-border-subtle-v2 pb-4">
              <CadenceLogoWordmark />
              <button
                type="button"
                onClick={() => setShowSummaryModal(false)}
                className="cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium text-text-paragraph-4-v2 hover:bg-bg-brand-subtler-v2 hover:text-text-heading-v2"
              >
                Close
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-text-paragraph-2-v2">
              <p className="font-medium text-text-heading-v2">
                Cadence Platform Summary
              </p>
              <p>
                Cadence is an enterprise AI voice and chat agent platform built for customer support, sales qualification, and product guidance. Teams train agents directly from website URLs, PDFs, DOCX files, and help centers in minutes.
              </p>
              <p>
                Every deployment supports low-latency browser voice conversations, embeddable website widgets, lead capture workflows, conversation analytics, and strict domain security controls.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-end gap-3">
              <Link
                href="/docs/introduction/what-is-cadence"
                onClick={() => setShowSummaryModal(false)}
                className="rounded-lg border border-border-subtle-v2 px-4 py-2 text-xs font-medium text-text-heading-v2 hover:bg-bg-brand-subtler-v2"
              >
                Read Documentation
              </Link>
              <Link
                href="/create-chatbot"
                onClick={() => setShowSummaryModal(false)}
                className="rounded-lg bg-bg-inverse-v2 px-4 py-2 text-xs font-medium text-white hover:bg-bg-brand-hover-v2"
              >
                Create Agent
              </Link>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
