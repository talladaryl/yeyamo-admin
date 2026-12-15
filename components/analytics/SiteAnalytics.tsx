'use client';

import { GoogleAnalytics } from '@next/third-parties/google';
import { usePathname } from 'next/navigation';

const GA_MEASUREMENT_ID = 'G-D6EHFFZBRJ';

interface SiteAnalyticsProps {
  nonce?: string;
}

export function SiteAnalytics({ nonce }: SiteAnalyticsProps) {
  const pathname = usePathname();
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');

  if (process.env.NODE_ENV !== 'production' || isAdmin) {
    return null;
  }

  return <GoogleAnalytics gaId={GA_MEASUREMENT_ID} nonce={nonce} />;
}
