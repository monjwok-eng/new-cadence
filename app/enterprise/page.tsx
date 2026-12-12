import type { Metadata } from 'next';
import { EnterpriseDemoView } from '@/components/enterprise/enterprise-demo-view';

export const metadata: Metadata = {
  title: 'Enterprise Demo | Cadence',
  description:
    'AI support built for enterprise scale. Security, compliance, SSO, SLAs, and dedicated onboarding built in from day one.',
};

export default function EnterprisePage() {
  return <EnterpriseDemoView />;
}
