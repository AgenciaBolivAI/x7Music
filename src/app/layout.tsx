import type { Metadata } from 'next';
import './globals.css';
import Providers from '@/components/Providers';

// Absolute base for link-preview URLs: Vercel's production domain, else the configured site URL.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

const description =
  'X7 Music Group — Christian music label, consulting, publishing, and distribution services. Book a session with Steven Pantojas today.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'X7 Music Group',
  description,
  icons: { icon: '/favicon.svg' },
  openGraph: {
    type: 'website',
    siteName: 'X7 Music Group',
    title: 'X7 Music Group',
    description,
    url: '/',
    locale: 'es_PR',
    alternateLocale: ['en_US'],
  },
  twitter: { card: 'summary_large_image', title: 'X7 Music Group', description },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
