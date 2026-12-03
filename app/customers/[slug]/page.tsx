import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, Building2, Users2, ShieldCheck, Zap } from 'lucide-react';

interface CaseStudyDetails {
  customerName: string;
  tagline: string;
  headline: string;
  summary: string;
  metrics: { value: string; label: string }[];
  challenges: string[];
  results: string[];
  coverImage: string;
  logoSvg: string;
  logoAlt: string;
  industry: string;
  location: string;
}

const CASE_STUDIES: Record<string, CaseStudyDetails> = {
  arcadis: {
    customerName: 'Arcadis',
    tagline: 'Public Infrastructure & Global Design Engineering',
    headline: 'How Arcadis built a repeatable AI communication model for public infrastructure projects',
    summary:
      'Arcadis leveraged Cadence to transform thousands of pages of municipal engineering blueprints, environmental assessments, and traffic detour plans into an instant, multi-lingual conversational AI agent for civic stakeholders.',
    metrics: [
      { value: '100%', label: 'Officially sourced answers' },
      { value: '24/7', label: 'Citizen access to project info' },
      { value: '85%', label: 'Fewer repetitive hotline calls' },
    ],
    challenges: [
      'Complex, high-density public documentation that overwhelmed citizens seeking simple schedule or detour information.',
      'City hotlines swamped with identical queries during project kickoff phases.',
      'Strict legal requirement that every AI answer must be grounded 100% in verified municipal records without speculation.',
    ],
    results: [
      'Deployed an omnichannel voice and web chat agent within 48 hours trained on project PDFs and public notices.',
      'Citizen engagement doubled while municipality support burdens dropped by 85%.',
      'Zero hallucination incidents recorded across over 250,000 constituent inquiries.',
    ],
    coverImage: '/images/features/cover.3knzl34yc7vsh.webp',
    logoSvg: '/images/features/arcadis-white.3p9n_48s6x_sh.svg',
    logoAlt: 'Arcadis logo',
    industry: 'Engineering & Public Infrastructure',
    location: 'Amsterdam, Netherlands (Global)',
  },
  'sandbox-vr': {
    customerName: 'Sandbox VR',
    tagline: 'Immersive Social Virtual Reality Experiences',
    headline: 'How Sandbox VR gives 1,000+ employees instant operational answers across 90 locations',
    summary:
      'Operating holodeck-style VR arenas across North America, Europe, and Asia requires precise hardware troubleshooting and customer safety procedures. Sandbox VR uses Cadence as an internal AI co-pilot for arena staff.',
    metrics: [
      { value: '93%', label: 'Resolution accuracy' },
      { value: '1000+', label: 'Questions resolved per week' },
      { value: '< 30s', label: 'Time to resolve arena gear issues' },
    ],
    challenges: [
      'High turnover of seasonal arena operators who need immediate recall of haptic vest calibration and motion sensor fixes.',
      'Guest delays during peak weekend hours when VR headsets lost tracking.',
      'Fragmented operational manuals spread across Notion, Google Docs, and training videos.',
    ],
    results: [
      'Unified all gear maintenance guides, safety protocols, and SOPs into a single voice-enabled Cadence agent.',
      'Arena managers and floor staff ask spoken questions from floor tablets and get instant fix steps.',
      'Weekend guest downtime decreased by 60%, resulting in higher arena throughput and guest NPS.',
    ],
    coverImage: '/images/features/cover.2gv-792-veblj.webp',
    logoSvg: '/images/features/sandbox-vr-white.2xbrorl-gjydq.svg',
    logoAlt: 'Sandbox VR logo',
    industry: 'Entertainment & Immersive Tech',
    location: 'San Francisco, CA (90+ Arenas)',
  },
  'thotis-media': {
    customerName: 'Thotis Media',
    tagline: 'Higher Education Guidance & Media Platform',
    headline: 'How Thotis Media guides 7 million French students with a constellation of 18 AI agents',
    summary:
      'Thotis Media deployed an ecosystem of 18 specialized Cadence agents across university admission programs, trade schools, and financial aid guides to advise millions of prospective college students.',
    metrics: [
      { value: '7M', label: 'Students guided per year' },
      { value: '18', label: 'Specialized AI agents deployed' },
      { value: '4.9/5', label: 'Student satisfaction rating' },
    ],
    challenges: [
      'Complex French university admission rules (Parcoursup) causing immense anxiety and millions of frantic questions every spring.',
      'Massive traffic spikes that crashed live human counseling chats during deadline weeks.',
      'Need for distinct specialized counselors for medical, engineering, business, and arts tracks.',
    ],
    results: [
      'Created 18 customized agents, each trained on specific academic tracks, curriculum guidelines, and entry requirements.',
      'Students can converse via conversational voice or chat on mobile 24/7.',
      'Handled over 7 million queries during the admission season with instantaneous resolution.',
    ],
    coverImage: '/images/features/cover.3_eczdemn4gn9.webp',
    logoSvg: '/images/features/thotis-white.3cjv2e5nmxism.svg',
    logoAlt: 'Thotis Media logo',
    industry: 'Higher Education & Media',
    location: 'Paris, France',
  },
  'citizen-watch': {
    customerName: 'Citizen Watch',
    tagline: 'Precision Timepieces & Global Consumer Retail',
    headline: 'How Citizen delivers instant watch care, warranty, and Eco-Drive guidance worldwide',
    summary:
      'Citizen Watch uses Cadence across global e-commerce storefronts to help shoppers compare Eco-Drive calibers, register warranties, and troubleshoot timepiece settings instantaneously.',
    metrics: [
      { value: '64%', label: 'Support ticket deflection' },
      { value: '< 1.5s', label: 'Average response latency' },
      { value: '12', label: 'Languages supported seamlessly' },
    ],
    challenges: [
      'Hundreds of technical watch caliber manuals with specific crown settings and timezone calibration rules.',
      'Seasonal holiday support surges causing multi-day email response backlogs.',
      'Shoppers leaving product pages when unsure about water resistance or strap sizing.',
    ],
    results: [
      'Indexed every Citizen caliber PDF manual into a single conversational agent embedded on product pages.',
      'Shoppers get exact model-specific instructions and warranty registration links in seconds.',
      'Conversion rates on high-tier chronograph models climbed noticeably during peak retail seasons.',
    ],
    coverImage: '/images/features/cover.3knzl34yc7vsh.webp',
    logoSvg: '/images/logos/citizen.2tjvfitlx6btn.svg',
    logoAlt: 'Citizen logo',
    industry: 'Consumer Goods & Luxury Retail',
    location: 'Tokyo, Japan (Global)',
  },
  opal: {
    customerName: 'Opal',
    tagline: 'Studio-Quality Hardware & Desktop Software',
    headline: 'How Opal supports hardware creators with real-time camera setup and firmware help',
    summary:
      'Opal pairs precision desktop webcam hardware with intelligent conversational support, guiding creators through USB-C bandwidth, lighting profiles, and macOS/Windows permissions.',
    metrics: [
      { value: '72%', label: 'Setup queries resolved automatically' },
      { value: '4.9/5', label: 'Creator satisfaction score' },
      { value: '24/7', label: 'Global hardware troubleshooting' },
    ],
    challenges: [
      'OS-specific permissions and firmware updates generating repetitive setup tickets.',
      'Small customer experience team handling spikes after every software release.',
      'Creators wanting interactive step-by-step guidance while adjusting live studio gear.',
    ],
    results: [
      'Deployed Cadence directly inside Opal’s help portal and onboarding flow.',
      'Resolved 72% of pre-purchase compatibility and post-purchase setup questions automatically.',
      'Freed engineering and CX specialists to focus on complex studio integrations.',
    ],
    coverImage: '/images/features/cover.2gv-792-veblj.webp',
    logoSvg: '/images/logos/opal.0gla976v21ueh.svg',
    logoAlt: 'Opal logo',
    industry: 'Consumer Hardware & Software',
    location: 'San Francisco, CA',
  },
  firecrawl: {
    customerName: 'Firecrawl',
    tagline: 'Developer Web Data & Crawling Infrastructure',
    headline: 'How Firecrawl turns API docs and SDK specs into instant developer answers',
    summary:
      'Firecrawl embedded a documentation-trained Cadence agent inside its developer portal so engineers can generate scraping schemas, debug rate limits, and copy working code snippets immediately.',
    metrics: [
      { value: '81%', label: 'Developer docs queries resolved' },
      { value: '3.2x', label: 'Faster time to first API call' },
      { value: '24/7', label: 'Live SDK & endpoint assistance' },
    ],
    challenges: [
      'Rapidly evolving REST endpoints, Python/Node SDK methods, and webhook payloads.',
      'Developers needing tailored code examples rather than generic documentation links.',
      'High Discord and support inbox volume around crawling parameters and markdown extraction.',
    ],
    results: [
      'Connected Cadence directly to Firecrawl’s docs, OpenAPI schema, and changelog.',
      'Developers receive copy-ready code snippets calibrated to the latest SDK release.',
      'Significantly reduced repetitive developer support tickets while accelerating API adoption.',
    ],
    coverImage: '/images/features/cover.3knzl34yc7vsh.webp',
    logoSvg: '/images/logos/firecrawl.1tgh2848qt_cc.svg',
    logoAlt: 'Firecrawl logo',
    industry: 'Developer Tools & AI Infrastructure',
    location: 'San Francisco, CA',
  },
  furs: {
    customerName: 'Republic of Slovenia (FURS)',
    tagline: 'Public Tax & Customs Administration',
    headline: 'How the Financial Administration of Slovenia modernizes citizen tax guidance',
    summary:
      'The Financial Administration of the Republic of Slovenia uses AI-driven conversational assistance to guide taxpayers and businesses through filing deadlines, forms, and regulatory updates.',
    metrics: [
      { value: '100%', label: 'Verified regulatory sourcing' },
      { value: '24/7', label: 'Public citizen guidance' },
      { value: '60%', label: 'Faster inquiry resolution' },
    ],
    challenges: [
      'Massive seasonal peaks around annual income tax declarations and VAT deadlines.',
      'Strict requirement for zero hallucinations and exact adherence to official tax legislation.',
      'Long phone queues at regional tax offices during legislative changes.',
    ],
    results: [
      'Trained a strictly grounded Cadence assistant exclusively on official public tax regulations.',
      'Citizens receive immediate clarity on required forms and filing timelines at any hour.',
      'Dramatically reduced strain on regional call centers during peak filing months.',
    ],
    coverImage: '/images/features/cover.3_eczdemn4gn9.webp',
    logoSvg: '/images/logos/republic-of-slovenia.3zjj0a1gafe39.svg',
    logoAlt: 'Republic of Slovenia logo',
    industry: 'Public Sector & Government',
    location: 'Ljubljana, Slovenia',
  },
  dosm: {
    customerName: 'Department of Statistics Malaysia',
    tagline: 'National Statistical Agency',
    headline: 'How DOSM opens national census and economic datasets through conversational AI',
    summary:
      'The Department of Statistics Malaysia empowers researchers, journalists, and citizens to query official national statistics, demographic reports, and economic indicators conversationally.',
    metrics: [
      { value: '24/7', label: 'Instant access to public statistics' },
      { value: '95%', label: 'Citation accuracy across reports' },
      { value: '2', label: 'Languages supported natively' },
    ],
    challenges: [
      'Thousands of dense statistical bulletins and census tables difficult for citizens to navigate manually.',
      'High volume of email requests asking where to locate specific GDP, CPI, and labor reports.',
      'Need to maintain authoritative accuracy when citing official national figures.',
    ],
    results: [
      'Indexed official DOSM publications and portal guides for instant natural-language lookup.',
      'Visitors discover exact datasets and statistical summaries without hunting through PDF archives.',
      'Elevated public data accessibility across academia, media, and enterprise analysts.',
    ],
    coverImage: '/images/features/cover.3knzl34yc7vsh.webp',
    logoSvg: '/images/logos/department-of-statistics-malaysia.1f34rai0yvc3q.svg',
    logoAlt: 'Department of Statistics Malaysia logo',
    industry: 'Public Sector & National Data',
    location: 'Putrajaya, Malaysia',
  },
  jumia: {
    customerName: 'Jumia',
    tagline: 'Pan-African E-Commerce Marketplace',
    headline: 'How Jumia scales instant WhatsApp and web support across 8 African markets',
    summary:
      'Jumia automated 50% of inbound seller and agent inquiries across 8 African countries, eliminating queues and delivering instant answers on WhatsApp without adding headcount.',
    metrics: [
      { value: '50%', label: 'Support volume handled automatically' },
      { value: '8', label: 'African markets supported' },
      { value: 'Instant', label: 'WhatsApp & web response time' },
    ],
    challenges: [
      'J Force sales agents waiting in long human queues for commission, order, and logistics updates.',
      'Operating across 8 diverse regional markets with localized operational rules and languages.',
      'Scaling support coverage sustainably without proportional headcount growth.',
    ],
    results: [
      'Deployed Cadence across WhatsApp and portal channels tailored to each market’s policies.',
      'Half of all inbound J Force inquiries are resolved instantly without reaching human agents.',
      'Agents receive real-time answers on order status and procedures on the go.',
    ],
    coverImage: '/images/features/testimonial-jumia-photo.3gkm7l6jl13mg.webp',
    logoSvg: '/images/logos/jumia.14vdyr43u4s1h.svg',
    logoAlt: 'Jumia logo',
    industry: 'E-Commerce & Logistics',
    location: 'Lagos / Pan-Africa (8 Markets)',
  },
  aplazo: {
    customerName: 'Aplazo',
    tagline: 'Buy Now, Pay Later FinTech Platform',
    headline: 'How Aplazo streamlines shopper installment support and merchant onboarding',
    summary:
      'Aplazo delivers instant, accurate bilingual answers for shoppers managing installment plans and merchants integrating Aplazo checkout across Mexico.',
    metrics: [
      { value: '68%', label: 'Automated ticket resolution' },
      { value: '< 2s', label: 'Instant shopper support' },
      { value: '24/7', label: 'Payment & merchant assistance' },
    ],
    challenges: [
      'High volumes of routine shopper inquiries about payment schedules, virtual cards, and due dates.',
      'Merchants needing quick answers on e-commerce plugin setup and settlement timings.',
      'Ensuring compliant, clear financial explanations in natural conversational Spanish.',
    ],
    results: [
      'Embedded Cadence as the first-line assistant across Aplazo’s web and help center experiences.',
      'Automated 68% of recurring payment and onboarding questions with accurate policy grounding.',
      'Reduced wait times while allowing support specialists to focus on complex account cases.',
    ],
    coverImage: '/images/features/cover.2gv-792-veblj.webp',
    logoSvg: '/images/logos/aplazo.0v5hbwqiyxe9o.svg',
    logoAlt: 'Aplazo logo',
    industry: 'FinTech & Payments',
    location: 'Mexico City, Mexico',
  },
};

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function CustomerCaseStudyPage({ params }: PageProps) {
  const { slug } = await params;
  const study = CASE_STUDIES[slug];

  if (!study) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#18181b]">
      {/* Top Header */}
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

      {/* Main Container */}
      <main className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
        {/* Breadcrumb */}
        <div className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#71717a]">
          <Link href="/" className="hover:text-[#18181b] transition-colors">Home</Link>
          <span>/</span>
          <span>Customers</span>
          <span>/</span>
          <span className="text-[#18181b]">{study.customerName}</span>
        </div>

        {/* Hero Banner */}
        <div className="relative overflow-hidden rounded-lg bg-[#141416] p-8 sm:p-12 text-white">
          <div className="relative z-10 max-w-2xl flex flex-col gap-4">
            <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-white/60">
              <Building2 className="h-3.5 w-3.5" />
              <span>{study.industry} · {study.location}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight leading-tight">
              {study.headline}
            </h1>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed pt-2">
              {study.summary}
            </p>
          </div>

          {/* Background image preview with dark gradient */}
          <div className="absolute inset-0 pointer-events-none opacity-25">
            <Image
              src={study.coverImage}
              alt={study.customerName}
              fill
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          </div>
        </div>

        {/* Key Metrics */}
        <div className="mt-10 grid grid-cols-1 divide-y divide-[#e4e4e7] border-y border-[#e4e4e7] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0 rounded-md">
          {study.metrics.map((metric, i) => (
            <div key={i} className="p-6 sm:p-8 flex flex-col gap-1.5">
              <span className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#18181b]">
                {metric.value}
              </span>
              <span className="text-xs sm:text-sm text-[#71717a] font-normal">
                {metric.label}
              </span>
            </div>
          ))}
        </div>

        {/* Challenge vs Solution Breakdown */}
        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
          {/* Challenges */}
          <div className="rounded-lg border border-[#e4e4e7] bg-white p-6 sm:p-8 flex flex-col gap-4">
            <h2 className="text-lg font-semibold text-[#18181b] flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#f4f4f5] text-[#18181b]">
                1
              </span>
              <span>The Operational Challenge</span>
            </h2>
            <ul className="flex flex-col gap-3 text-sm text-[#52525b] leading-relaxed">
              {study.challenges.map((c, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#71717a] mt-2 shrink-0" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Results */}
          <div className="rounded-lg border border-[#e4e4e7] bg-white p-6 sm:p-8 flex flex-col gap-4">
            <h2 className="text-lg font-semibold text-[#18181b] flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#18181b] text-white">
                <CheckCircle2 className="h-3.5 w-3.5 text-white" />
              </span>
              <span>The Cadence Outcome</span>
            </h2>
            <ul className="flex flex-col gap-3 text-sm text-[#52525b] leading-relaxed">
              {study.results.map((r, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#18181b] mt-0.5 shrink-0" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* CTA Card */}
        <div className="mt-12 rounded-lg border border-[#e4e4e7] bg-[#18181b] p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-lg">
            <h3 className="text-xl font-medium">Ready to scale customer resolution with Cadence?</h3>
            <p className="mt-1 text-xs text-[#a1a1aa] leading-relaxed">
              Train your first agent on your website or support knowledge base in minutes.
            </p>
          </div>
          <Link
            href="/create-chatbot"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-5 py-2.5 text-xs sm:text-sm font-medium text-[#18181b] transition-colors hover:bg-[#e4e4e7] shrink-0"
          >
            <span>Create Your Agent</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#e4e4e7] bg-white py-8 mt-16">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 text-xs text-[#71717a]">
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
