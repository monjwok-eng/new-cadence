import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, MessageSquare, Sparkles, Zap, Shield, Headphones, TrendingUp, Compass } from 'lucide-react';

interface UseCaseData {
  title: string;
  tagline: string;
  description: string;
  badge: string;
  stats: { value: string; label: string }[];
  features: { title: string; desc: string }[];
  previewImage: string;
  exampleQueries: string[];
}

const USE_CASES: Record<string, UseCaseData> = {
  'customer-support-agent': {
    title: 'Customer Support Agent',
    tagline: 'Resolve complex support queries accurately across live chat, email, WhatsApp, and Slack.',
    description:
      'Empower your customers with instantaneous, 24/7 AI-powered voice and text answers derived directly from your knowledge base, documentation, and help articles with zero hallucination.',
    badge: 'Customer Service',
    stats: [
      { value: '50%', label: 'Inbound inquiries deflated' },
      { value: '< 2s', label: 'Average voice response time' },
      { value: '24/7', label: 'Uninterrupted global availability' },
    ],
    features: [
      {
        title: 'Omnichannel Resolution',
        desc: 'Deploy on your website widget, WhatsApp, Slack, and email with unified knowledge.',
      },
      {
        title: 'Human Handoff & Escalation',
        desc: 'Seamlessly capture customer contact details and route complex queries to your human team with full transcript history.',
      },
      {
        title: 'Document-Grounded Answers',
        desc: 'Strict knowledge extraction prevents hallucinations by sticking strictly to verified manuals and FAQs.',
      },
    ],
    previewImage: '/images/features/feature-ai-native.1h2_0tl4258qa.webp',
    exampleQueries: [
      '“What is your refund and return policy for international orders?”',
      '“Can you troubleshoot why my device won’t connect to Wi-Fi?”',
      '“How do I upgrade my team subscription before our next billing cycle?”',
    ],
  },
  'sales-agent': {
    title: 'Sales Agent',
    tagline: 'Engage prospects, answer product questions, and guide conversations toward revenue.',
    description:
      'Turn casual website visitors into qualified pipeline. Cadence greets high-intent prospects, qualifies budget and timeline, and captures contact information directly into your CRM.',
    badge: 'Sales & Revenue',
    stats: [
      { value: '+42%', label: 'Conversion rate improvement' },
      { value: '3.8x', label: 'More lead forms completed' },
      { value: '100%', label: 'Instant response rate on high-intent pages' },
    ],
    features: [
      {
        title: 'Proactive Lead Engagement',
        desc: 'Trigger contextual conversational prompts when visitors explore pricing, product tiers, or feature comparisons.',
      },
      {
        title: 'Qualification & Routing',
        desc: 'Collect company name, size, budget, and contact info, then sync immediately into your leads dashboard.',
      },
      {
        title: 'Voice-First Product Demos',
        desc: 'Prospects can talk aloud directly to your agent to hear pricing details and custom feature breakdowns in real time.',
      },
    ],
    previewImage: '/images/features/feature-omnichannel.3iux0vc4a2gvp.webp',
    exampleQueries: [
      '“Which plan is best for a team of 40 developers scaling to 100?”',
      '“Do you offer custom SLA agreements and HIPAA compliance?”',
      '“I’d like to schedule a live demo with an enterprise sales specialist tomorrow.”',
    ],
  },
  'product-guidance-agent': {
    title: 'Product Guidance Agent',
    tagline: 'Help customers find info and understand your products with a clear, on-brand voice.',
    description:
      'Accelerate product discovery, onboarding, and adoption. Guide users step-by-step through configuration, complex features, and catalog searches using natural conversational voice.',
    badge: 'Product & Onboarding',
    stats: [
      { value: '68%', label: 'Reduction in onboarding drop-off' },
      { value: '4.9/5', label: 'Customer satisfaction score' },
      { value: '100+', label: 'Languages supported out of the box' },
    ],
    features: [
      {
        title: 'Interactive Step-by-Step Guidance',
        desc: 'Walk users through multi-step workflows, API integrations, or hardware setup without forcing them to read 50-page manuals.',
      },
      {
        title: 'On-Brand Voice Persona',
        desc: 'Choose from distinct voices and tones matching your company brand identity, whether friendly, concise, or executive.',
      },
      {
        title: 'Continuous Sync & Auto-Update',
        desc: 'Whenever your product catalog or release notes change, Cadence updates its internal index automatically.',
      },
    ],
    previewImage: '/images/features/feature-smarter.1j0gv02lsnr5_.webp',
    exampleQueries: [
      '“Show me the step-by-step instructions to connect Google Drive.”',
      '“What are the differences between Version 2 and Version 3 features?”',
      '“Where do I find the webhook secret inside my account settings?”',
    ],
  },
};

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function UseCasePage({ params }: PageProps) {
  const { slug } = await params;
  const useCase = USE_CASES[slug];

  if (!useCase) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#18181b]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#e4e4e7] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4">
          <Link href="/" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-semibold tracking-tight text-[#18181b]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#18181b] text-white">
              <Compass className="h-4 w-4" />
            </span>
            <span>Cadence</span>
          </Link>
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <Link
              href="/"
              className="whitespace-nowrap text-sm font-medium text-[#71717a] transition-colors hover:text-[#18181b]"
            >
              Back to Home
            </Link>
            <Link
              href="/create-chatbot"
              className="whitespace-nowrap rounded-md bg-[#18181b] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-black sm:px-4"
            >
              Build an Agent
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Header */}
      <main className="mx-auto max-w-6xl px-6 py-12 sm:py-16 lg:py-20">
        <div className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#71717a]">
          <Link href="/" className="hover:text-[#18181b] transition-colors">Home</Link>
          <span>/</span>
          <span>Use Cases</span>
          <span>/</span>
          <span className="text-[#18181b]">{useCase.badge}</span>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#18181b] leading-[1.12]">
              {useCase.title}
            </h1>
            <p className="text-lg sm:text-xl text-[#71717a] leading-relaxed">
              {useCase.tagline}
            </p>
            <p className="text-sm sm:text-base text-[#52525b] leading-relaxed">
              {useCase.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/create-chatbot"
                className="inline-flex items-center gap-2 rounded-md bg-[#18181b] px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-black hover:gap-3"
              >
                <span>Get Started with {useCase.title}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-md border border-[#e4e4e7] bg-white px-5 py-2.5 text-sm font-medium text-[#18181b] transition-colors hover:bg-[#f4f4f5]"
              >
                View Dashboard
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-md border border-[#e4e4e7] bg-white shadow-sm">
              <Image
                src={useCase.previewImage}
                alt={useCase.title}
                width={694}
                height={594}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="mt-16 grid grid-cols-1 divide-y divide-[#e4e4e7] border-y border-[#e4e4e7] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {useCase.stats.map((stat) => (
            <div key={stat.label} className="p-6 sm:p-8 flex flex-col gap-1.5">
              <span className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#18181b]">
                {stat.value}
              </span>
              <span className="text-xs sm:text-sm text-[#71717a] font-normal">
                {stat.label}
              </span>
            </div>
          ))}
        </div>

        {/* Capabilities & Examples */}
        <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Core Capabilities */}
          <div className="lg:col-span-7 flex flex-col gap-8">
            <h2 className="text-2xl font-semibold tracking-tight text-[#18181b]">
              Engineered for Enterprise Reliability
            </h2>
            <div className="flex flex-col gap-6">
              {useCase.features.map((feature) => (
                <div key={feature.title} className="flex items-start gap-4 p-5 rounded-lg border border-[#e4e4e7] bg-white">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#f4f4f5] text-[#18181b]">
                    <CheckCircle2 className="h-4 w-4 text-[#18181b]" />
                  </span>
                  <div>
                    <h3 className="text-base font-medium text-[#18181b]">{feature.title}</h3>
                    <p className="mt-1 text-sm text-[#71717a] leading-relaxed">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sample Prompts */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <h2 className="text-2xl font-semibold tracking-tight text-[#18181b]">
              Real-World Conversations
            </h2>
            <div className="flex flex-col gap-3 rounded-lg border border-[#e4e4e7] bg-white p-6">
              <p className="text-xs font-medium text-[#71717a] uppercase tracking-wider">
                Common Customer Inquiries
              </p>
              {useCase.exampleQueries.map((query, idx) => (
                <div key={idx} className="flex items-start gap-3 rounded-md bg-[#fafafa] p-3 text-xs sm:text-sm text-[#3f3f46]">
                  <MessageSquare className="h-4 w-4 shrink-0 mt-0.5 text-[#a1a1aa]" />
                  <span>{query}</span>
                </div>
              ))}
              <div className="mt-4 pt-4 border-t border-[#e4e4e7] flex items-center justify-between text-xs text-[#71717a]">
                <span>Cadence Voice &amp; Chat Engine</span>
                <span className="font-mono text-[11px] text-[#18181b]">Zero hallucination</span>
              </div>
            </div>

            <div className="rounded-lg border border-[#e4e4e7] bg-[#18181b] p-6 text-white flex flex-col gap-4">
              <h3 className="text-lg font-medium">Ready to deploy this agent?</h3>
              <p className="text-xs text-[#a1a1aa] leading-relaxed">
                Connect your website URL, train on your documentation, and test voice interactions in under 3 minutes.
              </p>
              <Link
                href="/create-chatbot"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-medium text-[#18181b] transition-colors hover:bg-[#e4e4e7]"
              >
                Create Your {useCase.badge}
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Footer mirror */}
      <footer className="border-t border-[#e4e4e7] bg-white py-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 text-xs text-[#71717a]">
          <p>© {new Date().getFullYear()} Cadence. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-[#18181b] transition-colors">Home</Link>
            <Link href="/pricing" className="hover:text-[#18181b] transition-colors">Pricing</Link>
            <Link href="/privacy-policy" className="hover:text-[#18181b] transition-colors">Privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
