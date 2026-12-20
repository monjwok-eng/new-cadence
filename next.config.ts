import type {NextConfig} from 'next';
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants';

export default function nextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    reactStrictMode: true,
    eslint: {
      ignoreDuringBuilds: true,
    },
    typescript: {
      ignoreBuildErrors: false,
    },
    // Allow access to remote image placeholder.
    images: {
      dangerouslyAllowSVG: true,
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'picsum.photos',
          port: '',
          pathname: '/**', // This allows any path under the hostname
        },
        {
          protocol: 'https',
          hostname: 'www.chatbase.co',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'chatbase.co',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'a.storyblok.com',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'b-cdn.sitegpt.ai',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'sitegpt.ai',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'lh3.googleusercontent.com',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'firebasestorage.googleapis.com',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'assets-v2.lottiefiles.com',
          port: '',
          pathname: '/a/e88e947e-117e-11ee-b32b-1f49352a17f5/s1A5Yx3U5y.gif',
        },
        {
          protocol: 'https',
          hostname: 'assets-v2.lottiefiles.com',
          port: '',
          pathname: '/a/1ae6a4ce-ab48-4d73-bf3c-1822291d84c4/42bTBdDSoc.gif',
        },
      ],
    },
    output: 'standalone',
    experimental: {
      devtoolSegmentExplorer: false,
      // Avoid multiple build workers exhausting the app container's memory.
      cpus: 1,
      webpackMemoryOptimizations: true,
      optimizePackageImports: ['lucide-react', 'motion', 'react-icons', 'firebase'],
    },
    async rewrites() {
      return [
        {
          source: '/use-cases/:slug*',
          destination: '/signup',
        },
        {
          source: '/dashboard/agents',
          destination: '/agents',
        },
        {
          source: '/:agentId([0-9a-fA-F-]{36})/auto-sync-jobs',
          destination: '/agents/:agentId?tab=auto-sync',
        },
        {
          source: '/:agentId([0-9a-fA-F-]{36})/leads/human-support',
          destination: '/agents/:agentId?tab=human-support',
        },
        {
          source: '/:agentId([0-9a-fA-F-]{36})/leads/settings',
          destination: '/agents/:agentId?tab=leads',
        },
        {
          source: '/:agentId([0-9a-fA-F-]{36})/leads',
          destination: '/agents/:agentId?tab=leads',
        },
        {
          source: '/:agentId([0-9a-fA-F-]{36})/integrations',
          destination: '/agents/:agentId?tab=integrations',
        },
        {
          source: '/:agentId([0-9a-fA-F-]{36})',
          destination: '/agents/:agentId',
        },
      ];
    },
    webpack: (config, {dev}) => {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      if (dev && process.env.DISABLE_HMR === 'true') {
        config.watchOptions = {
          ignored: /.*/,
        };
      }
      return config;
    },
  };
}

