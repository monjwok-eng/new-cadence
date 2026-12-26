import React from 'react';

export function ChatBubblesIcon({
  className = 'h-5 w-5',
  'aria-hidden': ariaHidden = true,
}: {
  className?: string;
  'aria-hidden'?: boolean;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden={ariaHidden}
    >
      {/* Back solid speech bubble peeking from bottom-right */}
      <path
        d="M20.8 11.4c.1.4.2.8.2 1.2 0 1.9-.9 3.6-2.4 4.8l1 2.9-3.1-1.3c-.9.3-1.9.5-3 .5-1.9 0-3.7-.6-5-1.6 1 .2 2 .3 3.1.2 4.8-.3 8.8-3 9.2-6.7Z"
        fill="currentColor"
      />
      {/* Front outlined speech bubble with bottom-left tail */}
      <path
        d="M10.4 3.4C5.7 3.4 2 6.5 2 10.3c0 1.9.9 3.7 2.5 4.9L3.1 19l4.1-1.7c1 .3 2.1.5 3.2.5 4.6 0 8.4-3.1 8.4-7.2 0-4-3.8-7.2-8.4-7.2Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Two horizontal lines inside front bubble (top longer, bottom shorter) */}
      <path
        d="M6.8 8.9h7.2M6.8 12.1h4.6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}
