'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'how-it-trains',
    question: 'How quickly can I train an AI agent on my website?',
    answer:
      'Enter your website URL and JWOKTA automatically crawls your pages, help articles, and product catalog in minutes. You can also upload PDFs, DOCX files, or custom FAQs and test responses in the playground right away.',
  },
  {
    id: 'voice-and-chat',
    question: 'Does JWOKTA support both voice and chat conversations?',
    answer:
      'Yes. Every agent can handle natural, low-latency browser voice calls as well as text chat, email, and Slack—all powered by the same unified knowledge base and brand tone.',
  },
  {
    id: 'free-trial',
    question: 'What is included in the 14-day free trial?',
    answer:
      'You get full access to the agent builder, website crawling, embeddable chat & voice widget, and conversation analytics for 14 days—with no credit card required to start.',
  },
  {
    id: 'human-handover',
    question: 'Can the AI agent hand over conversations to my human team?',
    answer:
      'Yes. When a customer asks for a specialist, requests a custom quote, or needs account-level help, JWOKTA seamlessly transfers the full conversation transcript and context to your team in Zendesk, Intercom, Crisp, Freshdesk, or Slack.',
  },
  {
    id: 'embed-install',
    question: 'How do I add the widget to my website?',
    answer:
      'Copy a single lightweight script snippet into your site header or install it through your tag manager. It works with Next.js, React, Shopify, WordPress, Webflow, and any custom HTML site without slowing down page loads.',
  },
  {
    id: 'security-compliance',
    question: 'How does JWOKTA keep my business and customer data secure?',
    answer:
      'JWOKTA is built with strict domain allowlisting, encrypted data storage, and enterprise compliance readiness (GDPR, SOC 2 Type II, and HIPAA-ready controls). Your knowledge base data is never used to train public models.',
  },
];

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section
      id="faq"
      className="w-full overflow-visible border-y border-border-subtle-v2 bg-[#f5f6f8] lg:border-y-0"
    >
      <div className="mx-auto max-w-[1240px] bg-[#f5f6f8] px-5 py-14 sm:px-6 lg:border-x lg:border-b lg:border-border-subtle-v2 lg:px-20 lg:py-20">
        <div className="mx-auto max-w-[760px]">
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="text-left font-display text-[26px] font-bold tracking-[-0.02em] text-[#1b1b20] sm:text-center sm:text-[34px]"
          >
            Frequently Asked Questions
          </motion.h2>

          <div className="mt-7 space-y-3.5 sm:mt-10 sm:space-y-4">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)] ring-1 ring-black/[0.03] transition-shadow duration-200 hover:shadow-[0_6px_20px_rgba(15,23,42,0.06)]"
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${item.id}`}
                      onClick={() => setOpenId((prev) => (prev === item.id ? null : item.id))}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2 sm:px-7 sm:py-6"
                    >
                      <span className="text-[17px] font-normal leading-[1.45] text-[#1b1b20] sm:text-[18px]">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-blue-600 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        strokeWidth={2.25}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-panel-${item.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-6 pb-6 pr-12 text-[15.5px] leading-[1.6] text-gray-600 sm:px-7 sm:pb-6 sm:text-[16px]">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
