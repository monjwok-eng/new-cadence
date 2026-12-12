'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MotionConfig } from 'motion/react';
import { useApp } from '@/components/providers/app-provider';
import { CookieConsentBanner } from '@/components/ui/cookie-consent-banner';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { HeroSection } from '@/components/landing/hero-section';
import { CustomerInteractionSection } from '@/components/landing/customer-interaction-section';
import { TrustedCaseStudiesSection } from '@/components/landing/trusted-case-studies-section';
import { IndustryCarouselSection } from '@/components/landing/industry-carousel-section';
import { DirectIntegrationsSection } from '@/components/landing/direct-integrations-section';
import { AgentLoopSection } from '@/components/landing/agent-loop-section';
import { BottomCtaSection } from '@/components/landing/bottom-cta-section';
import { LandingFooter } from '@/components/landing/landing-footer';
import { FloatingChatbotLauncher } from '@/components/embed/floating-chatbot-launcher';

export function LandingPage() {
  const router = useRouter();
  const { authReady, firebaseUser, openCookieSettings, agents } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const landingAgent = useMemo(
    () =>
      agents.find((a) => a.status === 'Active') ||
      agents[0] || {
        id: 'landing-demo-agent',
        name: 'Cadence Support',
        businessName: 'Cadence AI',
        accentColor: '#000000',
        welcomeMessage: 'Hi there! Welcome to Cadence. Ask me anything about our AI agents!',
        widgetConfig: {
          tooltip: 'Chat with Cadence AI assistant',
          brandColor: '#000000',
          iconShape: 'CIRCLE',
          iconSize: 'SMALL',
        },
      },
    [agents]
  );

  useEffect(() => {
    if (authReady && firebaseUser) {
      router.replace('/dashboard');
    }
  }, [authReady, firebaseUser, router]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!(window as any).$cadence) {
      (window as any).$cadence = [];
    }
    const scriptId = 'cadence-widget-script';
    if (!document.getElementById(scriptId)) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.type = 'text/javascript';
      s.src = 'https://new-cadence-gamma.vercel.app/widget/agent_1797118684405_ajab85qq.js';
      s.async = true;
      document.head.appendChild(s);
    }
  }, []);

  useEffect(() => {
    let rafId = 0;

    const updateScrolledState = () => {
      rafId = 0;
      const currentY = Math.max(0, window.scrollY);
      setIsScrolled((prev) => {
        if (currentY > 56) return true;
        if (currentY < 24) return false;
        return prev;
      });
    };

    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateScrolledState);
    };

    updateScrolledState();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-bg-surface-v2 text-gray-950 antialiased">
        {/* Header — Static/Sticky top navbar matching Cadence Dashboard branding */}
        <LandingNavbar
          isScrolled={isScrolled}
          mobileMenuOpen={mobileMenuOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onCloseMobileMenu={() => setMobileMenuOpen(false)}
        />

        {/* Hero, Interactive Mini-Studio & Enterprise Logos Grid */}
        <HeroSection />

        {/* One agent for every customer interaction — use-case cards and Jumia proof */}
        <CustomerInteractionSection />

        {/* Trusted by 10,000+ brands — case study carousel and awards */}
        <TrustedCaseStudiesSection />

        {/* Built for your industry and the systems it already runs on */}
        <IndustryCarouselSection />

        {/* Direct integrations with your favorite tools */}
        <DirectIntegrationsSection />

        {/* Agent that answers questions, acts in your tools, and hands off cleanly */}
        <AgentLoopSection />

        {/* Bottom CTA — The world's best customer experiences run on Cadence */}
        <BottomCtaSection />

        {/* Structured Footer with AI Summary, Directory Matrix & Compliance Seals */}
        <LandingFooter onOpenCookieSettings={openCookieSettings} />

        <CookieConsentBanner />

        {landingAgent && <FloatingChatbotLauncher agent={landingAgent} />}
      </div>
    </MotionConfig>
  );
}
