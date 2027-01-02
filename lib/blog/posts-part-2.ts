import type { BlogPost } from './types';

export const BLOG_POSTS_PART_2: BlogPost[] = [
  {
    slug: 'agentic-customer-service',
    title: 'Agentic AI for Customer Service: What It Is and How It Works',
    description:
      'Agentic AI plans steps and takes actions inside your systems within guardrails you set. Learn how it works, which actions need human approval, and how to roll it out safely.',
    category: 'AI Chatbots',
    publishedAt: 'September 24, 2026',
    readTime: '8 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'beyond-faq',
        heading: 'Moving from answering questions to resolving workflows',
        blocks: [
          {
            type: 'paragraph',
            text: 'Traditional bots retrieve static answers. Agentic AI adds controlled action-taking—looking up details, creating leads, routing escalations, or scheduling calls—while staying inside strict permissions you define.',
          },
        ],
      },
      {
        id: 'approval-levels',
        heading: 'Which actions to automate vs. keep human-approved',
        blocks: [
          {
            type: 'table',
            headers: ['Action type', 'Recommended mode', 'Why'],
            rows: [
              ['FAQ & doc answers', 'Fully automated', 'Low risk when grounded in verified docs'],
              ['Lead capture & booking links', 'Fully automated', 'Reversible and high conversion impact'],
              ['Account changes & refunds', 'Human approval', 'Financial and policy sensitivity'],
              ['Custom enterprise quotes', 'Human handoff', 'Requires negotiation and context'],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'ai-chatbot-compliance-guide',
    title: 'AI Chatbot Compliance: EU AI Act and US Chatbot Laws (2026)',
    description:
      'What the EU AI Act, GDPR, HIPAA, and US transparency rules expect from a customer service chatbot, plus a practical five-step launch checklist.',
    category: 'Chatbots',
    publishedAt: 'September 19, 2026',
    readTime: '9 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'core-principles',
        heading: 'Core compliance expectations in 2026',
        blocks: [
          {
            type: 'paragraph',
            text: 'Across the EU and United States, regulations converge on three common-sense principles: disclose clearly that visitors are chatting with an AI, collect only the personal data you actually need, and keep a clear privacy policy plus data deletion workflow.',
          },
        ],
      },
      {
        id: 'five-step-checklist',
        heading: 'Five-step compliance checklist before launch',
        blocks: [
          {
            type: 'list',
            ordered: true,
            items: [
              'Identify the assistant clearly as an AI agent in your welcome message.',
              'Link your privacy policy inside the widget footer or pre-chat form.',
              'Avoid training the bot on internal credentials, customer PII, or unreleased contracts.',
              'Provide an obvious route to reach a human representative.',
              'Review data retention settings and vendor security documentation regularly.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'ai-chatbot-for-website',
    title: 'AI Chatbot for Website: How to Choose and Set Up One (2026)',
    description:
      'Website chatbots come in several flavors. See which type fits your site, what it costs at 500 conversations a month, and how to go live in six straightforward steps.',
    category: 'AI Chatbots',
    publishedAt: 'September 15, 2026',
    readTime: '7 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'six-steps-launch',
        heading: 'Launch a website chatbot in six steps',
        blocks: [
          {
            type: 'list',
            ordered: true,
            items: [
              'Pick one primary goal: support deflection, lead capture, or guided onboarding.',
              'Crawl your website pages and upload key policy documents.',
              'Customize widget colors, welcome greeting, and launcher position.',
              'Set up human escalation notifications so no visitor gets stuck.',
              'Paste the single `<script>` tag before `</body>` on your site.',
              'Monitor top visitor questions during week one and fill any doc gaps.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'chatbot-for-small-business',
    title: 'Chatbot for Small Business: How to Get an Affordable One (2026)',
    description:
      'Real monthly costs, setup trade-offs, and a practical decision matrix for small businesses adding 24/7 AI chat without hiring an extra shift.',
    category: 'Business Growth',
    publishedAt: 'September 11, 2026',
    readTime: '6 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'small-business-roi',
        heading: 'Fastest ROI wins for small teams',
        blocks: [
          {
            type: 'paragraph',
            text: 'For small teams, every missed after-hours message is a customer who moves on to a competitor tab. A lightweight AI agent answers hours, pricing, booking, and service-area questions immediately—letting owners wake up to qualified leads instead of repetitive inbox clutter.',
          },
        ],
      },
      {
        id: 'what-to-avoid',
        heading: 'What small businesses can safely skip',
        blocks: [
          {
            type: 'list',
            items: [
              'Overpaying for enterprise seat licenses you will never fill.',
              'Complex flowchart trees that break whenever customers ask normal questions.',
              'Unpredictable per-resolution surcharges that penalize growing website traffic.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'ai-customer-support',
    title: 'AI Customer Support: What It Handles Well, Where It Fails, and Why',
    description:
      'AI customer support excels on routine questions backed by fresh docs and fails when content is stale, handoffs are hidden, or stakes are high.',
    category: 'Customer Support',
    publishedAt: 'September 6, 2026',
    readTime: '8 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'handles-well',
        heading: 'Where AI consistently shines',
        blocks: [
          {
            type: 'list',
            items: [
              'Instant answers to "how do I", pricing, plan limit, and policy questions.',
              'After-hours coverage across multiple time zones and languages.',
              'Summarizing visitor context before routing complex tickets to specialists.',
            ],
          },
        ],
      },
      {
        id: 'common-failures',
        heading: 'The three failure modes to prevent on day one',
        blocks: [
          {
            type: 'list',
            ordered: true,
            items: [
              'Stale knowledge: Keep pages auto-synced so deprecated pricing never resurfaces.',
              'Trapped customers: Always make human escalation visible and frictionless.',
              'Guessing on edge cases: Ground replies strictly in verified sources and admit uncertainty.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'customer-service-automation',
    title: 'Customer Service Automation: How to Do It and What to Automate First',
    description:
      'A practical order of operations for automating customer service—plus how your AI answer layer, helpdesk, and human team split the workload cleanly.',
    category: 'Chatbots',
    publishedAt: 'September 1, 2026',
    readTime: '7 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'order-to-automate',
        heading: 'What to automate first (and last)',
        blocks: [
          {
            type: 'list',
            ordered: true,
            items: [
              'High-volume repetitive FAQs with documented answers.',
              'Pre-sale questions and lead routing before a human joins the thread.',
              'After-hours acknowledgment and structured ticket intake.',
              'Leave billing disputes, emotional escalations, and custom renewals to humans.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'multilingual-customer-support',
    title: 'Multilingual Customer Support: What It Is and How to Do It',
    description:
      'Help customers in their own language without hiring a team for every region. Compare four approaches and learn how to test AI answers across languages.',
    category: 'Business Growth',
    publishedAt: 'August 27, 2026',
    readTime: '6 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'one-knowledge-base',
        heading: 'One clean source of truth, many languages',
        blocks: [
          {
            type: 'paragraph',
            text: 'Modern LLM-backed support agents can read a single well-maintained English knowledge base and reply fluently in dozens of languages—dramatically cutting the operational drag of keeping translated help centers in lockstep.',
          },
        ],
      },
      {
        id: 'testing-languages',
        heading: 'How to QA multilingual responses before launch',
        blocks: [
          {
            type: 'list',
            items: [
              'Test your top 10 pricing and policy questions in each core target language.',
              'Verify currency formatting, brand names, and product terms stay untranslated where appropriate.',
              'Make sure human handoff notices set clear response-time expectations.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'knowledge-base-system',
    title: 'Knowledge Base Systems: What They Are, Types, and How to Choose',
    description:
      'A knowledge base system stores verified answers as searchable articles. Explore the four types, how teams organize them, and where an AI chatbot plugs in.',
    category: 'Knowledge Base',
    publishedAt: 'August 22, 2026',
    readTime: '7 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'four-types',
        heading: 'Four types of knowledge bases',
        blocks: [
          {
            type: 'list',
            items: [
              'Public customer help centers for self-service troubleshooting.',
              'Internal team wikis for SOPs, onboarding, and engineering runbooks.',
              'Sales enablement hubs holding FAQs, comparisons, and security docs.',
              'Conversational AI indexes that turn all of the above into instant chat replies.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'ecommerce-chatbot',
    title: 'Benefits of Chatbots in Ecommerce: 7 Gains, Costs and Limits',
    description:
      'Seven measurable benefits of ecommerce chatbots, the limits to plan around, and how to test whether an AI shopping assistant pays for itself.',
    category: 'ECommerce',
    publishedAt: 'August 17, 2026',
    readTime: '7 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'seven-gains',
        heading: 'Seven ecommerce gains worth measuring',
        blocks: [
          {
            type: 'list',
            ordered: true,
            items: [
              'Faster pre-sale product Q&A that stops cart abandonment.',
              '24/7 coverage during flash sales and peak holiday traffic.',
              'Instant shipping and return policy clarity before checkout.',
              'Multilingual support for international storefronts.',
              'Consistent tone across product lines and promo periods.',
              'Lower repetitive ticket volume for human store specialists.',
              'Direct voice-of-customer data revealing confusing product pages.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'chatbots-vs-live-chat',
    title: 'Chatbot vs Live Chat: Which Should Your Business Use?',
    description:
      'A chatbot answers repeat questions instantly at any hour. Live chat puts a person on nuanced judgment calls. See why most high-performing sites run both together.',
    category: 'Chatbots',
    publishedAt: 'August 12, 2026',
    readTime: '6 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'hybrid-wins',
        heading: 'Why the hybrid setup wins',
        blocks: [
          {
            type: 'table',
            headers: ['Factor', 'AI Chatbot', 'Live Chat', 'Hybrid (Recommended)'],
            rows: [
              ['Response speed', 'Instant (24/7)', 'Minutes to hours', 'Instant first reply + seamless human join'],
              ['Cost at scale', 'Predictable & low', 'Scales linearly with headcount', 'Optimal balance'],
              ['Nuanced exceptions', 'Escalates when unsure', 'Strong human judgment', 'Best customer satisfaction'],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'chatbots-vs-forms',
    title: 'Chatbots vs Forms: Which to Use, and When to Use Both',
    description:
      'Use a form when every required field is known upfront, a chatbot when visitors have questions first, and both together for higher-converting lead capture.',
    category: 'Chatbots',
    publishedAt: 'August 7, 2026',
    readTime: '5 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'decision-guide',
        heading: 'When to pick a form vs. a conversation',
        blocks: [
          {
            type: 'list',
            items: [
              'Static forms excel for structured tasks like billing updates, bug reports, or newsletter signups.',
              'AI chatbots win whenever visitors hesitate over pricing, compatibility, or timelines before sharing contact info.',
              'Combining both—answering questions in chat and surfacing a compact lead form inside the thread—typically beats either alone.',
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'how-to-make-a-chatbot',
    title: 'How to Make a Chatbot in 7 Steps (With a Worked Example)',
    description:
      'A step-by-step guide to making a chatbot: define the job, pick rule-based or AI, gather your content, train, test, embed, and iterate using real chat logs.',
    category: 'Chatbots',
    publishedAt: 'August 2, 2026',
    readTime: '9 min read',
    author: 'JWOKTA Editorial Team',
    sections: [
      {
        id: 'seven-steps',
        heading: 'Build and launch your first chatbot in 7 steps',
        blocks: [
          {
            type: 'list',
            ordered: true,
            items: [
              'Write down the single job the bot must do well on day one.',
              'Choose between scripted menus and a knowledge-trained AI agent.',
              'Gather clean URLs, help docs, FAQs, and product PDFs.',
              'Configure personality, boundaries, and human escalation rules.',
              'Test with 20 real customer questions—especially ambiguous ones.',
              'Embed on your website with a lightweight script snippet.',
              'Review unanswered chats weekly and update custom responses.',
            ],
          },
          {
            type: 'callout',
            title: 'Try it yourself in minutes',
            text: 'Create your first JWOKTA agent, point it at your website URL, and chat with a live preview before embedding a single line of code.',
          },
        ],
      },
    ],
  },
];
