export type FeatureIconKey =
  | 'sparkles'
  | 'member'
  | 'plug'
  | 'chart'
  | 'clip'
  | 'bolt'
  | 'actions'
  | 'widgets'
  | 'mcp'
  | 'headset'
  | 'voice'
  | 'rocket'
  | 'gauge'
  | 'sourceSparkle'
  | 'ticket'
  | 'enterpriseAgent'
  | 'backstage'
  | 'sync'
  | 'customSolutions'
  | 'limit'
  | 'key'
  | 'shieldCheck'
  | 'audit'
  | 'shieldUser'
  | 'palette'
  | 'sla'
  | 'csm'
  | 'headsetAlt';

export interface PricingFeatureItem {
  label: string;
  icon: FeatureIconKey;
  tooltip?: string;
}

export interface PublicPlanCard {
  id: 'Hobby' | 'Basic' | 'Business' | 'Enterprise';
  signupTier: 'Starter' | 'Basic' | 'Business' | 'Enterprise';
  name: string;
  barColorClass: string;
  popular?: boolean;
  monthlyPrice: string;
  yearlyPrice: string;
  yearlySavingsLabel?: string;
  isCustom?: boolean;
  description: string;
  creditsLabel: string;
  ctaLabel: string;
  ctaVariant: 'secondary' | 'primary';
  featuresHeading?: string;
  features: PricingFeatureItem[];
}

export const PUBLIC_PLAN_CARDS: PublicPlanCard[] = [
  {
    id: 'Hobby',
    signupTier: 'Starter',
    name: 'Hobby',
    barColorClass: 'bg-[#60a5fa]',
    monthlyPrice: '$40',
    yearlyPrice: '$32',
    yearlySavingsLabel: 'Save $96 yearly',
    description: 'The ideal entry point to Cadence.',
    creditsLabel: '700 message credits/month',
    ctaLabel: 'Start 7-day trial',
    ctaVariant: 'secondary',
    features: [
      {
        label: 'Access to advanced models',
        icon: 'sparkles',
        tooltip: 'Fast, accurate models tuned for everyday customer questions.',
      },
      { label: '2 members', icon: 'member' },
      {
        label: 'Basic Integrations',
        icon: 'plug',
        tooltip: 'Connect website chat embeds, Slack, WhatsApp, Calendly, and Shopify.',
      },
      { label: 'Basic analytics', icon: 'chart' },
      { label: 'Allow file attachments in chat', icon: 'clip' },
    ],
  },
  {
    id: 'Basic',
    signupTier: 'Basic',
    name: 'Basic',
    barColorClass: 'bg-[#f472b6]',
    popular: true,
    monthlyPrice: '$150',
    yearlyPrice: '$120',
    yearlySavingsLabel: 'Save $360 yearly',
    description: 'For small teams launching their first agent.',
    creditsLabel: '4,000 message credits/month',
    ctaLabel: 'Start 7-day trial',
    ctaVariant: 'primary',
    featuresHeading: 'Everything in Hobby, plus',
    features: [
      {
        label: 'Access to frontier models',
        icon: 'sparkles',
        tooltip: 'Access frontier reasoning models across OpenAI, Anthropic, and Gemini.',
      },
      {
        label: 'Unlimited members, no seat fees',
        icon: 'member',
        tooltip: 'Invite your entire support and operations team with zero per-seat fees.',
      },
      {
        label: 'Advanced integrations',
        icon: 'bolt',
        tooltip: 'Connect Stripe, Zendesk, Salesforce, Intercom, HubSpot, Zapier, and more.',
      },
      {
        label: 'Actions & Procedures',
        icon: 'actions',
        tooltip: 'Trigger API calls, bookings, and multi-step automated procedures.',
      },
      {
        label: 'Widgets',
        icon: 'widgets',
        tooltip: 'Render interactive structured cards and forms inside visitor chats.',
      },
      {
        label: 'MCP',
        icon: 'mcp',
        tooltip: 'Connect external Model Context Protocol tools and servers securely.',
      },
      {
        label: 'Cadence Helpdesk inbox',
        icon: 'headset',
        tooltip: 'Shared inbox, ticketing, routing, shifts, triggers, macros, and human handoff.',
      },
      {
        label: 'Voice',
        icon: 'voice',
        tooltip: 'Low-latency conversational voice agent and telephony support.',
      },
      { label: 'API access', icon: 'rocket' },
    ],
  },
  {
    id: 'Business',
    signupTier: 'Business',
    name: 'Business',
    barColorClass: 'bg-[#eab308]',
    monthlyPrice: '$500',
    yearlyPrice: '$400',
    yearlySavingsLabel: 'Save $1,200 yearly',
    description: 'For teams with a growing customer base.',
    creditsLabel: '15,000 message credits/month',
    ctaLabel: 'Start 7-day trial',
    ctaVariant: 'secondary',
    featuresHeading: 'Everything in Basic, plus',
    features: [
      { label: 'Unlimited members, no seat fees', icon: 'member' },
      {
        label: 'Advanced analytics',
        icon: 'gauge',
        tooltip: 'Deep insights into resolution rates, deflection, and visitor topics.',
      },
      {
        label: 'Sources suggestions',
        icon: 'sourceSparkle',
        tooltip: 'Automatic recommendations to fill knowledge base gaps from real chats.',
      },
      {
        label: 'Tickets and Zendesk macros as sources',
        icon: 'ticket',
        tooltip: 'Train your AI agent directly from past support tickets and macros.',
      },
    ],
  },
  {
    id: 'Enterprise',
    signupTier: 'Enterprise',
    name: 'Enterprise',
    barColorClass: 'bg-[#0284c7]',
    monthlyPrice: 'Custom',
    yearlyPrice: 'Custom',
    isCustom: true,
    description: 'For companies deploying AI agents at scale.',
    creditsLabel: 'Custom usage with flexible billing',
    ctaLabel: 'Book a demo',
    ctaVariant: 'secondary',
    features: [
      {
        label: 'Cadence Enterprise agent',
        icon: 'enterpriseAgent',
        tooltip: 'Dedicated high-throughput agent architecture built for enterprise scale.',
      },
      {
        label: 'Enterprise Backstage and reporting',
        icon: 'backstage',
        tooltip: 'Multi-workspace governance, executive reporting, and usage controls.',
      },
      {
        label: 'Flexible billing options',
        icon: 'sync',
        tooltip: 'Annual invoicing, purchase orders, and custom volume commitments.',
      },
      { label: 'Unlimited members, no seat fees', icon: 'member' },
      {
        label: 'Custom solutions',
        icon: 'customSolutions',
        tooltip: 'Hands-on solutions engineering for bespoke integrations and workflows.',
      },
      { label: 'Higher limits', icon: 'limit' },
      { label: 'SSO', icon: 'key' },
      { label: 'HIPAA-eligible', icon: 'shieldCheck' },
      { label: 'Audit logs', icon: 'audit' },
      { label: 'Custom roles & permissions', icon: 'shieldUser' },
      { label: 'White-labeling', icon: 'palette' },
      { label: 'SLAs', icon: 'sla' },
      { label: 'Success manager (CSM)', icon: 'csm' },
      { label: 'Priority support', icon: 'headsetAlt' },
    ],
  },
];

export interface AddOnItem {
  id: string;
  title: string;
  description: string;
  price: string;
  unit: string;
  icon: 'recharge' | 'whiteLabel' | 'extraAgents' | 'extraStorage';
}

export const PLAN_ADDONS: AddOnItem[] = [
  {
    id: 'auto-recharge',
    title: 'Auto-recharge credits',
    description:
      "When your credits fall below the threshold you set, we'll automatically add credits that don't expire to your account, ensuring uninterrupted service.",
    price: '$40',
    unit: 'per 1000 message credits',
    icon: 'recharge',
  },
  {
    id: 'remove-branding',
    title: "Remove 'Powered By Cadence'",
    description: 'Remove the Cadence branding from your deployed agents.',
    price: '$99',
    unit: '/month',
    icon: 'whiteLabel',
  },
  {
    id: 'extra-agents',
    title: 'Extra agents',
    description: 'Add extra agents to your workspace.',
    price: '$25',
    unit: 'per AI agent /month',
    icon: 'extraAgents',
  },
  {
    id: 'extra-storage',
    title: 'Extra storage',
    description: 'Add extra storage to your agents',
    price: '$25',
    unit: 'per 10 MB /month',
    icon: 'extraStorage',
  },
];

export type MatrixCellValue = boolean | string;

export interface ComparisonRowData {
  label: string;
  tooltip?: string;
  isBeta?: boolean;
  values: {
    Hobby: MatrixCellValue;
    Basic: MatrixCellValue;
    Business: MatrixCellValue;
    Enterprise: MatrixCellValue;
  };
}

export interface ComparisonCategory {
  id: string;
  title: string;
  rows: ComparisonRowData[];
}

export const COMPARISON_CATEGORIES: ComparisonCategory[] = [
  {
    id: 'configuration',
    title: 'Configuration',
    rows: [
      {
        label: 'Message credits (monthly)',
        tooltip: 'Credits consumed by live customer conversations and autonomous actions.',
        values: { Hobby: '700', Basic: '4,000', Business: '15,000', Enterprise: 'Custom' },
      },
      {
        label: 'Test credits (monthly)',
        tooltip: 'Dedicated monthly credits for testing your agent in Playground before publishing.',
        values: { Hobby: '200', Basic: '500', Business: '1,000', Enterprise: 'Custom' },
      },
      {
        label: 'Agents',
        values: { Hobby: '1', Basic: '1', Business: '1', Enterprise: 'Custom' },
      },
      {
        label: 'AI Actions per agent',
        tooltip: 'Custom API actions, calendar bookings, or CRM lookups per agent.',
        values: { Hobby: '5', Basic: '8', Business: '12', Enterprise: 'Custom' },
      },
      {
        label: 'Procedures per agent',
        tooltip: 'Deterministic multi-step workflows that guide how your agent handles complex tasks.',
        values: { Hobby: '2', Basic: '4', Business: '6', Enterprise: 'Custom' },
      },
      {
        label: 'Training content size',
        tooltip: 'Extracted text capacity across crawled pages, documents, and Q&A pairs.',
        values: { Hobby: '40 MB', Basic: '40 MB', Business: '40 MB', Enterprise: 'Custom' },
      },
      {
        label: 'Workspace seats',
        values: {
          Hobby: '2 members',
          Basic: 'Unlimited members, no seat fees',
          Business: 'Unlimited members, no seat fees',
          Enterprise: 'Unlimited members, no seat fees',
        },
      },
      {
        label: 'Personalization',
        tooltip: 'Customize system instructions, brand voice, theme colors, and welcome prompts.',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Attachments',
        values: { Hobby: true, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Outbound campaigns',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Voice',
        isBeta: true,
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Telephony',
        tooltip: 'Connect phone numbers so visitors can speak directly with your AI voice agent.',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Concurrent Calls',
        values: { Hobby: false, Basic: '10', Business: '20', Enterprise: 'Custom' },
      },
    ],
  },
  {
    id: 'helpdesk',
    title: 'Cadence Helpdesk',
    rows: [
      {
        label: 'Shared inbox & ticketing',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Team routing & round-robin assignment',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Human agent shifts & availability',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Triggers & automations',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Macros',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'AI draft replies & translation',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Custom ticket statuses',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Ticket merging',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Internal notes & mentions',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'CSAT surveys',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Helpdesk analytics',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
    ],
  },
  {
    id: 'training',
    title: 'Training',
    rows: [
      {
        label: 'Auto-resync agents',
        tooltip: 'Automatically re-crawl connected URLs to keep your agent up to date.',
        values: { Hobby: false, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Sources suggestions',
        tooltip: 'Identify unanswered visitor questions and generate suggested knowledge articles.',
        values: { Hobby: false, Basic: false, Business: true, Enterprise: true },
      },
      {
        label: 'Tickets and Zendesk macros as sources',
        tooltip: 'Import resolved tickets and macros directly into your agent knowledge base.',
        values: { Hobby: false, Basic: false, Business: true, Enterprise: true },
      },
    ],
  },
  {
    id: 'activity',
    title: 'Activity',
    rows: [
      {
        label: 'Basic analytics',
        values: { Hobby: true, Basic: true, Business: true, Enterprise: true },
      },
      {
        label: 'Advanced analytics',
        tooltip: 'Granular topic clustering, sentiment breakdown, and escalation reporting.',
        values: { Hobby: false, Basic: false, Business: true, Enterprise: true },
      },
    ],
  },
  {
    id: 'integrations',
    title: 'Integrations & API',
    rows: [
      { label: 'API access', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'MCP', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Stripe', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Zendesk', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Zendesk Messaging', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Salesforce', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Intercom', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'HubSpot', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Zoho Desk', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Freshdesk', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Freshchat', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Helpscout', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Gorgias', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Odoo', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Sunshine', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Zapier', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Twilio', values: { Hobby: false, Basic: true, Business: true, Enterprise: true } },
      { label: 'Shopify', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Slack', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'WhatsApp', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Messenger', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Instagram', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Calendly', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Wordpress', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
    ],
  },
  {
    id: 'model',
    title: 'Model',
    rows: [
      { label: 'Limited models', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Advanced OpenAI models', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Advanced Anthropic models', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Advanced Gemini models', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Advanced DeepSeek models', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Advanced MoonshotAI models', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Advanced Mistral models', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
      { label: 'Advanced Z.ai models', values: { Hobby: true, Basic: true, Business: true, Enterprise: true } },
    ],
  },
];

export interface FaqItem {
  question: string;
  paragraphs: string[];
}

export const PRICING_FAQS: FaqItem[] = [
  {
    question: 'Which plan is right for my company?',
    paragraphs: [
      "Basic works for small teams launching their first agent, and Business for teams with a growing customer base. If you need higher volume or more powerful agents, have a security or procurement process, run multiple teams or brands, or need SLAs and a dedicated success manager, you'll need Enterprise.",
    ],
  },
  {
    question: 'How do message credits work?',
    paragraphs: [
      'Each request made to the AI model costs a certain number of message credits depending on your chosen model. If you have any Actions enabled, the agent might make multiple requests to the AI model to generate the response. For example, if you have a calendar Action to get available slots for booking, and the user asks to book a meeting, on the first request to the AI model it will decide to run the calendar Action to get the available slots, and the second request will be to generate the response to the user. That means a total of 2 requests and 2x the number of credits for the model you are using.',
      'Automated procedures are priced by the step: each step a procedure takes, such as sending an email or making a call, uses 2 credits.',
    ],
  },
  {
    question: 'When are my message credits renewed?',
    paragraphs: [
      'Your message credits are renewed at the start of every calendar month regardless of when you subscribed. So if you subscribe on the 15th of March, your credits will be renewed on the 1st of April.',
    ],
  },
  {
    question: 'How do auto-recharge message credits work?',
    paragraphs: [
      "When your credits fall below the threshold you set, we'll automatically add non-expiring credits to your account, ensuring that your service remains uninterrupted.",
    ],
  },
  {
    question: 'What is the difference between subscription credits and auto-recharge credits?',
    paragraphs: [
      'Subscription credits renew at the beginning of each calendar month, and any unused credits do not carry over. Auto-recharge credits are added when your available credits fall below the threshold you set. These auto-recharge credits do not expire and are always available.',
    ],
  },
  {
    question: 'How many users can use my agent?',
    paragraphs: [
      'If your agent is private, only you have access to it. If you decide to make it public, anyone with the link will be able to interact with it.',
    ],
  },
  {
    question: 'How do I know the final size of my document?',
    paragraphs: [
      'Once you attach your document(s) for upload, Cadence will show you the extracted data size of all the attached documents.',
    ],
  },
  {
    question: 'How much data can I give one agent?',
    paragraphs: [
      'Hobby, Basic and Business include 40 MB per AI agent. You can add up to 40 MB more with the Extra storage add-on, in 10 MB increments. For more than that, contact us about Enterprise.',
      'Note: This is the total size of extracted text content, not file sizes.',
    ],
  },
  {
    question: 'How does Enterprise pricing work?',
    paragraphs: [
      'Enterprise pricing is based on a commitment to message credits, conversations, or resolutions. We work with you to choose the model and commitment that fit your expected volume.',
    ],
  },
  {
    question: 'Does Cadence support custom integrations?',
    paragraphs: [
      "Yes. On Enterprise, Cadence's team works directly with you to build custom integrations and Actions for internal systems beyond the standard integration library.",
    ],
  },
  {
    question: 'What does working with Cadence look like for enterprises?',
    paragraphs: [
      'A named team helps scope, build, test, and launch your agent, then stays involved after go-live, including custom integrations, SSO, SLAs, a HIPAA Business Associate Agreement with zero data retention, and pricing modeled on your actual volumes.',
    ],
  },
  {
    question: 'Does Cadence train AI models on customer data?',
    paragraphs: [
      'No. Cadence does not use customer data to train, retrain, fine-tune, or otherwise improve any AI model, and this applies to all accounts regardless of plan. Customer data is used solely to deliver the service to that customer. In addition, HIPAA-enabled accounts are covered by our zero data retention policy.',
    ],
  },
  {
    question: 'How does Cadence pricing compare with Fin, Zendesk and Gorgias?',
    paragraphs: [
      'Cadence has no seat fees on Basic and Business, and the Helpdesk is included. Fin, Zendesk and Gorgias charge per outcome, resolution or AI interaction on top of seats or ticket volume, whereas Cadence keeps pricing predictable as your team scales.',
    ],
  },
];
