import React from 'react';
import { FeatureIconKey, AddOnItem } from './pricing-data';

export function CreditsStackIcon({ className = 'shrink-0 text-zinc-700' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M3.5767 1.71402C4.88361 1.26163 6.62427 1 8.5 1C10.3757 1 12.1164 1.26163 13.4233 1.71402C14.072 1.93857 14.6685 2.22871 15.1225 2.60032C15.5692 2.9659 16 3.51776 16 4.25V6.00576C16 6.18564 16 6.27558 15.9642 6.34214C15.9359 6.39468 15.8947 6.43592 15.8421 6.46419C15.7756 6.5 15.6837 6.5 15.5 6.5C13.5031 6.5 11.5889 6.77632 10.086 7.29654C9.34635 7.55259 8.56918 7.91433 7.92746 8.43951C7.53926 8.75721 7.07625 9.24386 6.78513 9.90045C6.72098 10.0451 6.68891 10.1175 6.63388 10.15C6.57884 10.1826 6.50741 10.1766 6.36456 10.1645C4.6083 10.0157 3.12662 9.673 2.01286 9.13675C1.79088 9.02987 1.58514 8.91641 1.39569 8.79618C1.21436 8.68112 1.1237 8.62359 1.06185 8.51109C1 8.39858 1 8.27636 1 8.03192V4.25004C1 3.51781 1.43077 2.9659 1.87746 2.60032C2.33153 2.22871 2.928 1.93857 3.5767 1.71402ZM3.14414 4.14807C3.34791 3.98131 3.70334 3.78662 4.23092 3.604C5.27654 3.24205 6.78588 3 8.5 3C10.2141 3 11.7235 3.24205 12.7691 3.604C13.2967 3.78662 13.6521 3.98131 13.8559 4.14807C13.9217 4.20195 13.9217 4.29805 13.8559 4.35193C13.6521 4.51869 13.2967 4.71338 12.7691 4.896C11.7235 5.25795 10.2141 5.5 8.5 5.5C6.78588 5.5 5.27654 5.25795 4.23092 4.896C3.70334 4.71338 3.34791 4.51869 3.14414 4.35193C3.07831 4.29805 3.07831 4.20195 3.14414 4.14807Z"
        fill="currentColor"
        fillRule="evenodd"
      />
      <path
        d="M6.5 12.0516C6.5 11.8759 6.5 11.7881 6.44759 11.7308C6.39518 11.6735 6.30663 11.6656 6.12952 11.6497C4.29374 11.4854 2.66 11.1131 1.36214 10.4883C1.29931 10.458 1.2679 10.4429 1.24756 10.4379C1.13472 10.4103 1.0284 10.4771 1.00434 10.5907C1 10.6112 1 10.644 1 10.7095V13.8304C1 14.0954 1 14.2278 1.07203 14.347C1.14405 14.4663 1.24658 14.5202 1.45164 14.628C1.61214 14.7123 1.78497 14.7924 1.97047 14.8679C3.0317 15.3003 4.42548 15.5546 6.07777 15.6717C6.27437 15.6856 6.37267 15.6925 6.43633 15.6332C6.5 15.5739 6.5 15.4744 6.5 15.2754V12.0516Z"
        fill="currentColor"
      />
      <path
        d="M6.5 17.5801C6.5 17.401 6.5 17.3114 6.44597 17.2537C6.39195 17.196 6.3017 17.1901 6.1212 17.1783C4.30971 17.0595 2.69148 16.7814 1.40453 16.2571C1.29425 16.2121 1.23911 16.1897 1.19986 16.1897C1.11611 16.1898 1.04649 16.2366 1.01483 16.3141C1 16.3505 1 16.4073 1 16.521V19C1 19.7494 1.49085 20.2732 1.92253 20.5872C2.3761 20.9172 2.96813 21.1726 3.60972 21.37C4.39924 21.613 5.34972 21.7938 6.39416 21.898C6.75899 21.9344 6.9414 21.9526 7.00865 21.8574C7.07589 21.7623 6.98834 21.5762 6.81325 21.204C6.62477 20.8034 6.5 20.3357 6.5 19.8002V17.5801Z"
        fill="currentColor"
      />
      <path
        d="M15.5 8C13.6243 8 11.8836 8.26163 10.5767 8.71402C9.928 8.93857 9.33153 9.22871 8.87746 9.60032C8.43077 9.9659 8 10.5178 8 11.25V13.8808C8 14.3335 8 14.5599 8.12455 14.7855C8.24911 15.0111 8.40346 15.1083 8.71216 15.3027C10.2251 16.2552 12.5583 16.7498 15.5001 16.7498C18.4419 16.7498 20.7751 16.2552 22.288 15.3027C22.5966 15.1084 22.7509 15.0112 22.8754 14.7856C23 14.56 23 14.3336 23 13.8808V11.2502C23 10.518 22.5692 9.9659 22.1225 9.60032C21.6685 9.22871 21.072 8.93857 20.4233 8.71402C19.1164 8.26163 17.3757 8 15.5 8ZM11.2309 10.604C10.7033 10.7866 10.3479 10.9813 10.1441 11.1481C10.0783 11.202 10.0783 11.298 10.1441 11.3519C10.3479 11.5187 10.7033 11.7134 11.2309 11.896C12.2765 12.258 13.7859 12.5 15.5 12.5C17.2141 12.5 18.7235 12.258 19.7691 11.896C20.2967 11.7134 20.6521 11.5187 20.8559 11.3519C20.9217 11.298 20.9217 11.202 20.8559 11.1481C20.6521 10.9813 20.2967 10.7866 19.7691 10.604C18.7235 10.242 17.2141 10 15.5 10C13.7859 10 12.2765 10.242 11.2309 10.604Z"
        fill="currentColor"
        fillRule="evenodd"
      />
      <path
        d="M15.5001 18.2498C18.348 18.2498 20.8565 17.8116 22.6917 16.8045C22.8318 16.7276 22.9019 16.6892 22.9509 16.7182C23 16.7473 23 16.8257 23 16.9825V19.8002C23 20.5351 22.5585 21.0816 22.114 21.4374C21.6598 21.8008 21.0641 22.084 20.4168 22.3031C19.1121 22.7447 17.3738 23.0002 15.5 23.0002C13.6262 23.0002 11.8879 22.7447 10.5832 22.3031C9.93591 22.084 9.34016 21.8008 8.88601 21.4374C8.44147 21.0816 8 20.5351 8 19.8002V16.9824C8 16.8256 8 16.7472 8.04906 16.7181C8.09813 16.6891 8.16817 16.7275 8.30826 16.8044C10.1436 17.8115 12.6521 18.2498 15.5001 18.2498Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function PricingFeatureIcon({ name }: { name: FeatureIconKey }) {
  const cls = 'shrink-0 text-text-paragraph-4-v2';
  switch (name) {
    case 'sparkles':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M15 2L15.5387 4.39157C15.9957 6.42015 17.5798 8.00431 19.6084 8.46127L22 9L19.6084 9.53873C17.5798 9.99569 15.9957 11.5798 15.5387 13.6084L15 16L14.4613 13.6084C14.0043 11.5798 12.4202 9.99569 10.3916 9.53873L8 9L10.3916 8.46127C12.4201 8.00431 14.0043 6.42015 14.4613 4.39158L15 2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <path d="M7 12L7.38481 13.7083C7.71121 15.1572 8.84275 16.2888 10.2917 16.6152L12 17L10.2917 17.3848C8.84275 17.7112 7.71121 18.8427 7.38481 20.2917L7 22L6.61519 20.2917C6.28879 18.8427 5.15725 17.7112 3.70827 17.3848L2 17L3.70827 16.6152C5.15725 16.2888 6.28879 15.1573 6.61519 13.7083L7 12Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      );
    case 'member':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" strokeWidth="1.8" />
          <path d="M14.75 9.5C14.75 11.0188 13.5188 12.25 12 12.25C10.4812 12.25 9.25 11.0188 9.25 9.5C9.25 7.98122 10.4812 6.75 12 6.75C13.5188 6.75 14.75 7.98122 14.75 9.5Z" stroke="currentColor" strokeWidth="1.8" />
          <path d="M5.5 19L6.06 18.02C6.95 16.46 8.61 15.5 10.4 15.5H13.6C15.39 15.5 17.05 16.46 17.94 18.02L18.5 19" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      );
    case 'plug':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M15.5 2V6M8.5 6V2" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
          <path d="M18 6H6V12L9.5 17H14.5L18 12V6Z" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 17V22M11 9H13" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
      );
    case 'chart':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M7 18V16M12 18V15M17 18V13M21 3V21H3V3H21Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <path d="M6 12C9.7 12.26 14.83 9.83 16.71 7.21M13.46 6.92L16.93 6.88L16.98 10.38" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'clip':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M5.82 12L4.28 10.46C2.57 8.75 2.57 5.98 4.28 4.28C5.98 2.57 8.75 2.57 10.46 4.28L19.72 13.54C21.43 15.25 21.43 18.02 19.72 19.72C18.02 21.43 15.25 21.43 13.54 19.72L10.07 16.25C9 15.18 9 13.45 10.07 12.39C11.14 11.32 12.86 11.32 13.93 12.39L15.86 14.32" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      );
    case 'bolt':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M9 2V5M15 2V5M12 18V22" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <path d="M11.5 15L13.5 11.5H10.5L12.5 8" stroke="currentColor" strokeWidth="1.8" />
          <path d="M18.5 5H5.5V11.5C5.5 15.09 8.41 18 12 18C15.59 18 18.5 15.09 18.5 11.5V5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      );
    case 'actions':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M6 13L13.5 3V11H18L10.5 21V13H6Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      );
    case 'widgets':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M10.5 3H3V10.5H10.5V3ZM21 3H13.5V10.5H21V3ZM10.5 13.5H3V21H10.5V13.5ZM21 13.5H13.5V21H21V13.5Z" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'mcp':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M3.5 11.75L11.67 3.58C12.78 2.47 14.57 2.47 15.67 3.58C16.78 4.68 16.78 6.47 15.67 7.58L9.5 13.75M15.67 7.58C16.78 6.47 18.57 6.47 19.67 7.58C20.78 8.68 20.78 10.47 19.67 11.58L12.71 18.54C12.32 18.93 12.32 19.57 12.71 19.96L14 21.25" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
          <path d="M17.5 9.75L11.33 15.92C10.22 17.03 8.43 17.03 7.33 15.92C6.22 14.82 6.22 13.03 7.33 11.92L13.5 5.75" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
      );
    case 'headset':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M15 10V18H17C19.21 18 21 16.21 21 14C21 11.79 19.21 10 17 10H15ZM9 10V18H7C4.79 18 3 16.21 3 14C3 11.79 4.79 10 7 10H9Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <path d="M3 14V11C3 6.03 7.03 2 12 2C16.97 2 21 6.03 21 11V22H12" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      );
    case 'voice':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M9 11V14M12 8V17M15 10V15M6 12V13" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
          <path d="M12 3H2V22H21V12" stroke="currentColor" strokeLinecap="square" strokeWidth="1.8" />
          <path d="M18.5 2L19.3 4.6L22 5.4L19.3 6.2L18.5 9L17.7 6.2L15 5.4L17.7 4.6L18.5 2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.6" />
        </svg>
      );
    case 'rocket':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M10 10L12 8M14 14L16 12" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <path d="M19.08 4.99C19.6 5.48 20.02 6.12 20.25 6.94C21.04 9.79 19.69 11.52 18.94 12.18L17.6 13.48L10.52 6.41C12.76 4.17 13.22 3.69 15.5 3.49C16.37 3.49 17.95 3.89 19.08 4.99ZM19.08 4.99L21.53 2.51" stroke="currentColor" strokeWidth="1.8" />
          <path d="M5.01 19.07C5.51 19.59 6.14 20.02 6.95 20.25C9.8 21.05 11.53 19.7 12.2 18.95L13.5 17.61L6.45 10.51C4.21 12.74 3.73 13.21 3.52 15.48C3.52 16.35 3.92 17.93 5.01 19.07ZM5.01 19.07L2.53 21.51" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'gauge':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M13.5 13L17 9M14 15C14 16.1 13.1 17 12 17C10.9 17 10 16.1 10 15C10 13.9 10.9 13 12 13C13.1 13 14 13.9 14 15Z" stroke="currentColor" strokeWidth="1.8" />
          <path d="M6 12C6 8.69 8.69 6 12 6C13.09 6 14.12 6.29 15 6.8" stroke="currentColor" strokeWidth="1.8" />
          <path d="M21 3H3V21H21V3Z" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'sourceSparkle':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M3 12C7.97 12 12 7.97 12 3C12 7.97 16.03 12 21 12C16.03 12 12 16.03 12 21C12 16.03 7.97 12 3 12Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      );
    case 'ticket':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M9 4V20M3 4H21V9.5C19.6 9.5 18.5 10.6 18.5 12C18.5 13.4 19.6 14.5 21 14.5V20H3V14.5C4.4 14.5 5.5 13.4 5.5 12C5.5 10.6 4.4 9.5 3 9.5V4Z" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'enterpriseAgent':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M4 15.5V9C4 5.5 7 3 12 3C17 3 20 5.5 20 9V15.5" stroke="currentColor" strokeWidth="1.8" />
          <rect x="7" y="7" width="10" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 18V21M8.5 21H15.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
      );
    case 'backstage':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" stroke="currentColor" strokeWidth="1.8" />
          <path d="M13 3V21M3 12H13M13 15H21" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'sync':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M21 12C21 7.03 16.97 3 12 3C9.24 3 6.77 4.24 5.12 6.2M3 12C3 16.97 7.03 21 12 21C14.76 21 17.23 19.76 18.88 17.8" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
          <path d="M5 3V6.5H8.5M19 21V17.5H15.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      );
    case 'customSolutions':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M21 21L13 13M13 13L15.88 10.12C17.07 8.93 17.66 8.33 17.8 7.59C17.93 6.84 17.54 6.1 16.77 4.6L16.36 3.81C15.99 3.09 15.81 2.74 15.52 2.57C15.23 2.41 14.87 2.45 14.17 2.54C12.74 2.73 11.46 3.55 10.67 4.74C9.88 5.93 9.7 7.33 10.17 8.65L4.04 14.78C3.27 15.55 2.88 15.94 2.88 16.43C2.88 16.91 3.27 17.3 4.04 18.07L5.93 19.96C6.7 20.73 7.09 21.12 7.57 21.12C8.06 21.12 8.45 20.73 9.22 19.96L13 13Z" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'limit':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
          <path d="M16 11.5L12 7.5L8 11.5M12 8V16.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      );
    case 'key':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M15.5 14.5C18.81 14.5 21.5 11.81 21.5 8.5C21.5 5.19 18.81 2.5 15.5 2.5C12.19 2.5 9.5 5.19 9.5 8.5C9.5 9.38 9.69 10.22 10.03 10.97L2.5 18.5V21.5H5.5V19.5H7.5V17.5H9.5L13.03 13.97C13.78 14.31 14.62 14.5 15.5 14.5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <path d="M17.5 6.5L16.5 7.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
      );
    case 'shieldCheck':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M12 2L4 5V11C4 16.55 7.42 20.66 12 22C16.58 20.66 20 16.55 20 11V5L12 2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <path d="M9 12L11 14L15 10" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      );
    case 'audit':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M20 13V9L13 2H5V22H12" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <path d="M13 2V9H20" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <circle cx="15.5" cy="17.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M18 20L21 23" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
      );
    case 'shieldUser':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M12 2L4 5V11C4 16.55 7.42 20.66 12 22C16.58 20.66 20 16.55 20 11V5L12 2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <circle cx="12" cy="9.5" r="2" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8.5 15.5C9.2 13.9 10.5 13 12 13C13.5 13 14.8 13.9 15.5 15.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
      );
    case 'palette':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M22 12C22 6.48 17.52 2 12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C13.2 22 14 21.4 14 20.4C14 19.4 13.1 18.6 13.1 17.5C13.1 16.1 14.3 15.5 16.5 15.5H19.5C21.2 15.5 22 13.9 22 12Z" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="9" cy="8.5" r="1.2" fill="currentColor" />
          <circle cx="15.5" cy="9" r="1.2" fill="currentColor" />
          <circle cx="7" cy="14" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'sla':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M12 2H4V22H20V14" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
          <circle cx="17" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M15 7L16.3 8.3L19 5.7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          <path d="M7 13H11M7 17H15" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'csm':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <circle cx="10" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 20C3 16.13 6.13 13 10 13C11.3 13 12.5 13.35 13.5 13.95" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
          <path d="M18 14.5L19 16.5L21.2 16.8L19.6 18.4L20 20.6L18 19.5L16 20.6L16.4 18.4L14.8 16.8L17 16.5L18 14.5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.6" />
        </svg>
      );
    case 'headsetAlt':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M15 12C15 10.9 15.9 10 17 10C19.21 10 21 11.79 21 14C21 16.21 19.21 18 17 18C15.9 18 15 17.1 15 16V12ZM9 12C9 10.9 8.1 10 7 10C4.79 10 3 11.79 3 14C3 16.21 4.79 18 7 18C8.1 18 9 17.1 9 16V12Z" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 14V11C3 6.03 7.03 2 12 2C16.97 2 21 6.03 21 11V17C21 20 19 22 15 22H12" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
  }
}

export function AddOnIcon({ icon }: { icon: AddOnItem['icon'] }) {
  switch (icon) {
    case 'recharge':
      return (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="shrink-0 text-text-heading-v2" aria-hidden="true">
          <path d="M18.67 14.67L22.67 10.67M22.67 10.67L18.67 6.67M22.67 10.67H9.33M13.33 17.33L9.33 21.33M9.33 21.33L13.33 25.33M9.33 21.33H22.67" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      );
    case 'whiteLabel':
      return (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="shrink-0 text-text-heading-v2" aria-hidden="true">
          <path d="M29.33 16C29.33 8.64 23.36 2.67 16 2.67C8.64 2.67 2.67 8.64 2.67 16C2.67 23.36 8.64 29.33 16 29.33C17.12 29.33 18.67 29.49 18.67 28C18.67 27.19 18.24 26.56 17.82 25.94C17.21 25.03 16.6 24.13 17.33 22.67C18.22 20.89 19.7 20.89 21.98 20.89H26C28.8 20.89 29.33 18.54 29.33 16Z" stroke="currentColor" strokeWidth="2" />
          <circle cx="12.67" cy="11.33" r="2" stroke="currentColor" strokeWidth="2" />
          <circle cx="22" cy="12.67" r="2" stroke="currentColor" strokeWidth="2" />
          <circle cx="10" cy="19.33" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'extraAgents':
      return (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="shrink-0 text-text-heading-v2" aria-hidden="true">
          <path d="M8 22.67H24M14 10.67H12M20 10.67H18" stroke="currentColor" strokeWidth="2" />
          <path d="M21.33 26.67C24.28 26.67 26.67 24.28 26.67 21.33V10.67C26.67 7.72 24.28 5.33 21.33 5.33H10.67C7.72 5.33 5.33 7.72 5.33 10.67V21.33C5.33 24.28 7.72 26.67 10.67 26.67H21.33Z" stroke="currentColor" strokeWidth="2" />
          <path d="M10.67 15.33C11.4 16.15 12.46 16.67 13.65 16.67C14.84 16.67 15.9 16.15 16.63 15.33M17.33 16C18.07 16.44 18.92 16.67 19.83 16.67C20.53 16.67 21.2 16.52 21.8 16.25" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
        </svg>
      );
    case 'extraStorage':
      return (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="shrink-0 text-text-heading-v2" aria-hidden="true">
          <ellipse cx="16" cy="7.33" rx="10.67" ry="4" stroke="currentColor" strokeWidth="2" />
          <path d="M26.67 16C26.67 18.21 21.89 20 16 20C10.11 20 5.33 18.21 5.33 16" stroke="currentColor" strokeWidth="2" />
          <path d="M26.67 7.33V24.67C26.67 26.88 21.89 28.67 16 28.67C10.11 28.67 5.33 26.88 5.33 24.67V7.33" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
  }
}

export function MatrixIncludedCheck() {
  return (
    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600" aria-label="Included">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 13L9 17L19 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function SecurityBadgeArt({ type }: { type: 'gdpr' | 'soc2' | 'hipaa' }) {
  const stars = Array.from({ length: 12 }, (_, idx) => {
    const angle = (idx * 30 * Math.PI) / 180;
    return {
      cx: 150 + Math.cos(angle) * 52,
      cy: 100 + Math.sin(angle) * 52,
    };
  });

  if (type === 'gdpr') {
    return (
      <svg viewBox="0 0 300 200" className="h-[190px] w-full select-none" aria-hidden="true">
        <defs>
          <radialGradient id="gdpr-glow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
            <stop offset="65%" stopColor="#18181b" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="300" height="200" fill="#09090b" />
        <circle cx="150" cy="100" r="95" fill="url(#gdpr-glow)" />
        <circle cx="150" cy="100" r="78" stroke="#27272a" strokeDasharray="3 4" strokeWidth="1" />
        <circle cx="150" cy="100" r="64" fill="#111113" stroke="#3f3f46" strokeWidth="1.2" />
        {stars.map((s, i) => (
          <circle key={i} cx={s.cx} cy={s.cy} r="2" fill="#93c5fd" opacity="0.85" />
        ))}
        <text
          x="150"
          y="105"
          textAnchor="middle"
          fill="#f4f4f5"
          fontSize="17"
          fontWeight="600"
          letterSpacing="2.5"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          GDPR
        </text>
      </svg>
    );
  }

  if (type === 'soc2') {
    return (
      <svg viewBox="0 0 300 200" className="h-[190px] w-full select-none" aria-hidden="true">
        <defs>
          <radialGradient id="soc2-glow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
            <stop offset="65%" stopColor="#18181b" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="300" height="200" fill="#09090b" />
        <circle cx="150" cy="100" r="95" fill="url(#soc2-glow)" />
        <circle cx="150" cy="100" r="78" stroke="#27272a" strokeWidth="1" />
        <circle cx="150" cy="100" r="64" fill="#111113" stroke="#3f3f46" strokeWidth="1.2" />
        <circle cx="150" cy="100" r="54" stroke="#27272a" strokeDasharray="2 3" strokeWidth="1" />
        <text
          x="150"
          y="96"
          textAnchor="middle"
          fill="#f4f4f5"
          fontSize="16"
          fontWeight="600"
          letterSpacing="1.8"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          SOC 2
        </text>
        <text
          x="150"
          y="115"
          textAnchor="middle"
          fill="#6ee7b7"
          fontSize="10.5"
          fontWeight="600"
          letterSpacing="2.4"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          TYPE II
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 300 200" className="h-[190px] w-full select-none" aria-hidden="true">
      <defs>
        <radialGradient id="hipaa-glow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
          <stop offset="65%" stopColor="#18181b" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="200" fill="#09090b" />
      <circle cx="150" cy="100" r="95" fill="url(#hipaa-glow)" />
      <circle cx="150" cy="100" r="78" stroke="#27272a" strokeDasharray="4 4" strokeWidth="1" />
      <path
        d="M150 40L198 58V98C198 128 177.5 151.5 150 162C122.5 151.5 102 128 102 98V58L150 40Z"
        fill="#111113"
        stroke="#3f3f46"
        strokeWidth="1.4"
      />
      <path d="M150 68V84M142 76H158" stroke="#7dd3fc" strokeWidth="2.4" strokeLinecap="round" />
      <text
        x="150"
        y="114"
        textAnchor="middle"
        fill="#f4f4f5"
        fontSize="15.5"
        fontWeight="600"
        letterSpacing="2.2"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        HIPAA
      </text>
    </svg>
  );
}
