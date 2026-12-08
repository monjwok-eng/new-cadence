import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, Compass, MessageSquare } from 'lucide-react';

interface IndustryDetails {
  name: string;
  badge: string;
  headline: string;
  summary: string;
  accentColor: string;
  userPrompt: string;
  agentReply: string;
  metrics: { value: string; label: string }[];
  workflows: { title: string; description: string }[];
}

const INDUSTRY_PAGES: Record<string, IndustryDetails> = {
  tech: {
    name: 'Technology & SaaS',
    badge: 'Technology',
    headline: 'Resolve developer, billing, and API configuration inquiries in seconds',
    summary:
      'Cadence indexes SDK guides, release notes, and API schemas so technical users get accurate code examples and account actions without waiting on support queues.',
    accentColor: '#155dfc',
    userPrompt: 'How do I rotate my API key?',
    agentReply: 'Rotated and copied to your clipboard. The old key stays valid for 24 hours.',
    metrics: [
      { value: '74%', label: 'Developer tickets resolved automatically' },
      { value: '< 1.5s', label: 'Median answer latency' },
      { value: '95+', label: 'Documentation languages supported' },
    ],
    workflows: [
      {
        title: 'API Key & Workspace Self-Service',
        description: 'Guide developers through OAuth setup, webhook verification, and safe credential rotation.',
      },
      {
        title: 'SDK & Changelog Grounding',
        description: 'Sync directly with docs portals so answers always match your latest endpoint parameters.',
      },
      {
        title: 'Smart Engineering Escalation',
        description: 'Capture reproduction payloads and trace IDs before routing edge cases to tier-2 engineers.',
      },
    ],
  },
  healthcare: {
    name: 'Healthcare',
    badge: 'Healthcare',
    headline: 'Deliver HIPAA-ready patient scheduling, intake, and care guidance 24/7',
    summary:
      'Support patients across voice and web chat for prescription refill requests, clinic hours, pre-visit prep, and insurance eligibility checks.',
    accentColor: '#b0067e',
    userPrompt: 'I need a refill on my prescription.',
    agentReply: 'Refill request sent to your physician. Ready for pickup within 24 hours.',
    metrics: [
      { value: '62%', label: 'Drop in front-desk call volume' },
      { value: '24/7', label: 'Patient intake & triage coverage' },
      { value: '100%', label: 'Grounded in approved clinic policies' },
    ],
    workflows: [
      {
        title: 'Prescription & Appointment Workflows',
        description: 'Collect verified patient details and route refill or rescheduling requests cleanly.',
      },
      {
        title: 'Clinic Preparation Guidance',
        description: 'Answer fasting, lab prep, and parking questions accurately before appointments.',
      },
      {
        title: 'Strict Policy Boundaries',
        description: 'Follow clinical escalation protocols immediately whenever urgent symptoms are mentioned.',
      },
    ],
  },
  travel: {
    name: 'Travel & Hospitality',
    badge: 'Travel & hospitality',
    headline: 'Instant booking updates, check-in help, and local concierge support',
    summary:
      'Eliminate front-desk and reservation queues with multilingual voice and chat agents that manage itinerary changes, room requests, and loyalty perks.',
    accentColor: '#224f2e',
    userPrompt: 'Can I check in early on Friday?',
    agentReply: 'Early check-in confirmed for 1pm Friday. Your room key is in the app.',
    metrics: [
      { value: '95+', label: 'Guest languages supported' },
      { value: '3.4x', label: 'Faster booking resolution' },
      { value: '24/7', label: 'Multi-timezone concierge availability' },
    ],
    workflows: [
      {
        title: 'Reservation & Check-In Automation',
        description: 'Confirm arrival windows, digital keys, and upgrade availability instantaneously.',
      },
      {
        title: 'Loyalty & Amenity Guidance',
        description: 'Explain spa bookings, shuttle schedules, and cancellation terms in guests’ preferred language.',
      },
      {
        title: 'Disruption Handling',
        description: 'Rebook itineraries cleanly during weather delays or peak holiday travel spikes.',
      },
    ],
  },
  retail: {
    name: 'Retail & E-Commerce',
    badge: 'Retail & e-commerce',
    headline: 'Turn sizing questions and order tracking into higher checkout conversion',
    summary:
      'Help shoppers compare products, track deliveries, and initiate self-serve returns across web chat and voice without waiting for seasonal support staff.',
    accentColor: '#59A7DE',
    userPrompt: "Where is my order? It's late.",
    agentReply: 'Your order is out for delivery today. Tracking link sent to your email.',
    metrics: [
      { value: '50%', label: 'Support volume deflected automatically' },
      { value: '+38%', label: 'Faster pre-purchase product answers' },
      { value: '24/7', label: 'Peak holiday traffic resilience' },
    ],
    workflows: [
      {
        title: 'WISMO & Delivery Tracking',
        description: 'Provide real-time shipment status and delivery windows in seconds.',
      },
      {
        title: 'Guided Product Discovery',
        description: 'Recommend sizes, compatible accessories, and care instructions right on product pages.',
      },
      {
        title: 'Returns & Exchanges',
        description: 'Verify eligibility and generate return labels inside the conversation.',
      },
    ],
  },
  'financial-services': {
    name: 'Financial Services',
    badge: 'Financial services',
    headline: 'Secure, compliant customer resolution for cards, accounts, and disputes',
    summary:
      'Deliver accurate, auditable answers on card freezes, wire cutoffs, loan applications, and account verification while adhering to enterprise security standards.',
    accentColor: '#155dfc',
    userPrompt: 'I lost my card this morning.',
    agentReply: 'Card frozen and a replacement is on its way. It should arrive in 3 days.',
    metrics: [
      { value: 'SOC 2', label: 'Enterprise security posture' },
      { value: '68%', label: 'Tier-1 inquiry automation' },
      { value: '< 2s', label: 'Time to freeze lost cards' },
    ],
    workflows: [
      {
        title: 'Immediate Card Controls',
        description: 'Handle lost card freezes, replacement shipping, and travel notices instantly.',
      },
      {
        title: 'Fee & Statement Clarity',
        description: 'Explain FX rates, statement cycles, and transfer timings clearly without jargon.',
      },
      {
        title: 'Verified Specialist Handoff',
        description: 'Escalate fraud or complex advisory requests with complete context attached.',
      },
    ],
  },
  education: {
    name: 'Education',
    badge: 'Education',
    headline: 'Guide prospective students and families across admissions in 95+ languages',
    summary:
      'Scale academic advising, financial aid guidance, and enrollment deadlines during peak admissions windows without overloading campus staff.',
    accentColor: '#224f2e',
    userPrompt: 'Can you help me in Spanish?',
    agentReply: 'Yes, I answer in 95+ languages. ¿En qué puedo ayudarte?',
    metrics: [
      { value: '95+', label: 'Languages supported seamlessly' },
      { value: '82%', label: 'Enrollment questions answered instantly' },
      { value: '24/7', label: 'Global student accessibility' },
    ],
    workflows: [
      {
        title: 'Admissions & Deadline Counseling',
        description: 'Walk applicants through prerequisites, transcript uploads, and portal steps.',
      },
      {
        title: 'Multilingual Family Support',
        description: 'Answer tuition, scholarship, and housing questions in the family’s native language.',
      },
      {
        title: 'Campus Systems Navigation',
        description: 'Help enrolled students reset passwords, register for courses, and locate advisors.',
      },
    ],
  },
  government: {
    name: 'Government & Public Sector',
    badge: 'Government',
    headline: 'Accessible civic services, permits, and constituent reporting around the clock',
    summary:
      'Empower citizens to report municipal issues, look up tax deadlines, and check permit requirements with verified, strictly sourced answers.',
    accentColor: '#59A7DE',
    userPrompt: 'A streetlight is out on my road.',
    agentReply: "Logged as SL-4821 with the highways team. I'll text you once the repair is booked.",
    metrics: [
      { value: '100%', label: 'Sourced from official municipal docs' },
      { value: '85%', label: 'Reduction in repetitive hotline calls' },
      { value: '24/7', label: 'Citizen access across web & voice' },
    ],
    workflows: [
      {
        title: '311 & Public Works Intake',
        description: 'Log infrastructure reports with exact locations and automated reference numbers.',
      },
      {
        title: 'Permits & Regulatory Clarity',
        description: 'Guide residents and local businesses through licensing forms and statutory rules.',
      },
      {
        title: 'Zero-Hallucination Guardrails',
        description: 'Restrict responses strictly to published municipal codes and verified notices.',
      },
    ],
  },
  telecommunications: {
    name: 'Telecommunications',
    badge: 'Telecommunications',
    headline: 'Explain billing changes, troubleshoot routers, and manage plans effortlessly',
    summary:
      'Deflect high-volume billing and connectivity calls with AI agents that inspect plan details, explain roaming charges, and guide hardware resets.',
    accentColor: '#b0067e',
    userPrompt: 'Why is my bill up this month?',
    agentReply: 'Your plan is unchanged. The difference is a one-off out-of-bundle charge on the 6th.',
    metrics: [
      { value: '58%', label: 'Call center queue deflection' },
      { value: '< 2s', label: 'Voice & chat response speed' },
      { value: '24/7', label: 'Outage & troubleshooting coverage' },
    ],
    workflows: [
      {
        title: 'Transparent Billing Breakdowns',
        description: 'Clarify prorated charges, roaming add-ons, and upgrade credits instantly.',
      },
      {
        title: 'Step-by-Step Hardware Diagnostics',
        description: 'Walk subscribers through fiber modem checks before scheduling field technicians.',
      },
      {
        title: 'Plan & SIM Activation',
        description: 'Activate eSIM profiles and compare data tiers conversationally.',
      },
    ],
  },
  'fitness-wellness': {
    name: 'Fitness & Wellness',
    badge: 'Fitness & wellness',
    headline: 'Automate membership freezes, class bookings, and studio onboarding',
    summary:
      'Keep front-desk teams focused on members in the studio while Cadence handles schedule questions, membership pauses, and guest passes automatically.',
    accentColor: '#155dfc',
    userPrompt: 'Can I freeze my membership?',
    agentReply: 'Frozen for August at no charge. Billing restarts 1 September on your usual date.',
    metrics: [
      { value: '71%', label: 'Member requests resolved instantly' },
      { value: '3.1x', label: 'More trial class bookings captured' },
      { value: '24/7', label: 'Studio schedule & billing support' },
    ],
    workflows: [
      {
        title: 'Membership Pause & Billing Controls',
        description: 'Process seasonal freezes, tier switches, and payment updates in one turn.',
      },
      {
        title: 'Class & Trainer Recommendations',
        description: 'Match new members with class times, equipment orientations, and studio locations.',
      },
      {
        title: 'Lead Capture for Trial Passes',
        description: 'Convert website visitors into booked intro sessions directly inside the widget.',
      },
    ],
  },
};

export default async function IndustryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const industry = INDUSTRY_PAGES[slug];

  if (!industry) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#18181b]">
      <header className="sticky top-0 z-40 border-b border-[#e4e4e7] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-semibold tracking-tight text-[#18181b]"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#18181b] text-white">
              <Compass className="h-4 w-4" />
            </span>
            <span>Cadence</span>
          </Link>
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <Link
              href="/#industries"
              className="whitespace-nowrap text-sm font-medium text-[#71717a] transition-colors hover:text-[#18181b]"
            >
              All Industries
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

      <main className="mx-auto max-w-6xl px-6 py-12 sm:py-16 lg:py-20">
        <div className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#71717a]">
          <Link href="/" className="transition-colors hover:text-[#18181b]">
            Home
          </Link>
          <span>/</span>
          <span>Industries</span>
          <span>/</span>
          <span className="text-[#18181b]">{industry.badge}</span>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <h1 className="text-3xl font-semibold leading-[1.12] tracking-tight text-[#18181b] sm:text-4xl lg:text-5xl">
              {industry.name}
            </h1>
            <p className="text-lg leading-relaxed text-[#52525b] sm:text-xl">
              {industry.headline}
            </p>
            <p className="text-sm leading-relaxed text-[#71717a] sm:text-base">
              {industry.summary}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/create-chatbot"
                className="inline-flex items-center gap-2 rounded-md bg-[#18181b] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-black"
              >
                <span>Create {industry.badge} Agent</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/docs/guides/voice-agents"
                className="inline-flex items-center gap-2 rounded-md border border-[#e4e4e7] bg-white px-5 py-2.5 text-sm font-medium text-[#18181b] transition-colors hover:bg-[#f4f4f5]"
              >
                Explore Voice Guide
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div
              className="flex flex-col justify-center gap-4 rounded-lg border border-[#e4e4e7] p-7 shadow-sm"
              style={{ backgroundColor: industry.accentColor }}
            >
              <div className="max-w-[85%] self-end rounded-[18px] bg-white/20 px-4 py-3 text-sm font-medium text-white backdrop-blur-md">
                {industry.userPrompt}
              </div>
              <div className="max-w-[90%] self-start rounded-[18px] bg-white px-4 py-3.5 text-sm font-medium text-[#18181b] shadow-sm">
                <p>{industry.agentReply}</p>
                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[#71717a]">
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Cadence AI Agent</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 divide-y divide-[#e4e4e7] border-y border-[#e4e4e7] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {industry.metrics.map((metric) => (
            <div key={metric.label} className="flex flex-col gap-1.5 p-6 sm:p-8">
              <span className="text-3xl font-semibold tracking-tight text-[#18181b] sm:text-4xl">
                {metric.value}
              </span>
              <span className="text-xs font-normal text-[#71717a] sm:text-sm">
                {metric.label}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-3">
          {industry.workflows.map((flow) => (
            <div
              key={flow.title}
              className="flex flex-col gap-3 rounded-lg border border-[#e4e4e7] bg-white p-6"
            >
              <CheckCircle2 className="h-5 w-5 text-[#18181b]" />
              <h2 className="text-base font-medium text-[#18181b]">{flow.title}</h2>
              <p className="text-sm leading-relaxed text-[#71717a]">
                {flow.description}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
