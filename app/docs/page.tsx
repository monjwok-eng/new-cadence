import type { Metadata } from 'next';
import { DocsShell } from '@/components/docs/docs-shell';

export const metadata: Metadata = {
  title: 'Changelog - JWOKTA Docs',
  description: 'Find what changed in JWOKTA each month since March 2023.',
};

export default function DocsPage() {
  return <DocsShell slug="changelog/overview" />;
}
