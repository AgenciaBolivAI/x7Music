import type { Metadata } from 'next';
import './globals.css';
import Providers from '@/components/Providers';

// Absolute base for link-preview URLs: Vercel's production domain, else the configured site URL.
function resolveSiteUrl(): URL {
  const candidates = [
    process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
    process.env.NEXT_PUBLIC_SITE_URL,
  ];
  for (const c of candidates) {
    try {
      if (c) return new URL(c);
    } catch {
      /* not a valid URL — try the next one */
    }
  }
  return new URL('http://localhost:3000');
}

const description =
  'X7 Music Group — Christian music label, consulting, publishing, and distribution services. Book a session with Steven Pantojas today.';

export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(),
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
      <body className="hub">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
