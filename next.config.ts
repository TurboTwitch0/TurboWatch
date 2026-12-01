import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants';
import { getPublicSupabaseConfig, isPrivilegedSupabaseKey, supabaseSettings } from './lib/supabase-config';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  allowedDevOrigins: ['127.0.0.1'],
  // Use the TypeScript API: this cloud runtime drops detached CLI stdout.
  experimental: { useTypeScriptCli: false },
  async headers() {
    return [{ source: '/(.*)', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' }
    ] }];
  }
};
export default function configForPhase(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_BUILD) {
    const settings = supabaseSettings();
    if (Object.values(settings).some(isPrivilegedSupabaseKey)) {
      throw new Error('TurboWatch requires a public Supabase key in NEXT_PUBLIC_ settings. Remove any secret or service-role key before building.');
    }
    if (phase === PHASE_PRODUCTION_BUILD && process.env.VERCEL_ENV === 'production' && !getPublicSupabaseConfig(settings)) {
      console.warn('TurboWatch sign-in is unavailable in this build. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) for Vercel Production, then redeploy.');
    }
  }
  return nextConfig;
}
