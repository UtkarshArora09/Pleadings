import type { Metadata } from 'next';
import './globals.css';
import PublicShell from '../components/PublicShell';
import { getStaticSiteUrl } from '../lib/siteUrl';
import { safeJsonLd } from '../lib/caseValidation';

const siteUrl = getStaticSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: 'Take by Pleadings',
  title: {
    default: 'Take by Pleadings — Indian law, made clear.',
    template: '%s',
  },
  description:
    'Take by Pleadings (by parent company Pleadings, pleadings.in) turns real Indian Supreme Court and High Court judgments into clear, simple explanations in minutes.',
  keywords: [
    'Take by Pleadings',
    'Take',
    'Pleadings',
    'pleadings.in',
    'Take by Pleadings India',
    'Pleadings India',
    'Indian court judgments explained',
    'Supreme Court of India landmark judgments',
    'Indian law made clear',
  ],
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: 'Take by Pleadings',
    title: 'Take by Pleadings — Indian law, made clear.',
    description:
      'Take by Pleadings (by Pleadings, pleadings.in) turns real Indian Supreme Court and High Court judgments into clear, simple explanations in minutes.',
    images: [
      {
        url: `${siteUrl}/icon-512.png?v=3`,
        width: 512,
        height: 512,
        alt: 'Take by Pleadings',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Take by Pleadings — Indian law, made clear.',
    description:
      'Take by Pleadings (by Pleadings, pleadings.in) turns real Indian Supreme Court and High Court judgments into clear, simple explanations in minutes.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon-48.png?v=3', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-96.png?v=3', sizes: '96x96', type: 'image/png' },
      { url: '/icon-192.png?v=3', sizes: '192x192', type: 'image/png' },
      { url: '/icon.svg?v=3', type: 'image/svg+xml' },
      { url: '/favicon.ico?v=3', sizes: '48x48' },
    ],
    shortcut: '/favicon-48.png?v=3',
    apple: [{ url: '/apple-touch-icon.png?v=3', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#parent-organization`,
        name: 'Pleadings',
        alternateName: ['Pleadings India', 'pleadings.in'],
        url: siteUrl,
        subOrganization: {
          '@id': `${siteUrl}/#organization`,
        },
        logo: {
          '@type': 'ImageObject',
          url: `${siteUrl}/icon-192.png?v=3`,
          width: 192,
          height: 192,
        },
      },
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        name: 'Take by Pleadings',
        alternateName: ['Take', 'Take by Pleadings India', 'take by pleadings'],
        url: siteUrl,
        parentOrganization: {
          '@id': `${siteUrl}/#parent-organization`,
        },
        logo: {
          '@type': 'ImageObject',
          url: `${siteUrl}/icon-192.png?v=3`,
          width: 192,
          height: 192,
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: 'Take by Pleadings',
        alternateName: ['Take', 'Pleadings', 'pleadings.in', 'take by pleadings'],
        url: siteUrl,
        publisher: {
          '@id': `${siteUrl}/#organization`,
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteUrl}/explore?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(siteJsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <PublicShell>{children}</PublicShell>
      </body>
    </html>
  );
}
