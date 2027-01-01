import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/components/providers/app-provider';
import { AppShell } from '@/components/layout/app-shell';
import { ToastContainer } from '@/components/ui/toast-container';
import { TopLoader } from '@/components/ui/top-loader';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'JWOKTA — AI Agent Platform',
  description:
    'Create, train, and manage AI agents for automated website customer conversations.',
  openGraph: {
    title: 'JWOKTA — AI Agent Platform',
    description:
      'Create, train, and manage AI agents for automated website customer conversations.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'JWOKTA — AI Agent Platform',
    description:
      'Create, train, and manage AI agents for automated website customer conversations.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body
        className="min-h-screen bg-white font-sans text-neutral-900 antialiased"
        suppressHydrationWarning
      >
        <Suspense fallback={null}>
          <TopLoader />
        </Suspense>
        <AppProvider>
          <AppShell>{children}</AppShell>
          <ToastContainer />
        </AppProvider>
      <Analytics /></body>
    </html>
  );
}
