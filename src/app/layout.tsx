import type { Metadata } from 'next';
import './globals.css';
import PublicShell from '../components/PublicShell';

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://pleadings.in').trim().replace(/\/+$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Pleadings — Indian law, made clear.',
    template: '%s',
  },
  description:
    'We turn real court judgments into plain-language explanations, so you can understand what the law says, and why, in minutes.',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: 'Pleadings',
    title: 'Pleadings — Indian law, made clear.',
    description:
      'We turn real court judgments into plain-language explanations, so you can understand what the law says, and why, in minutes.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pleadings — Indian law, made clear.',
    description:
      'We turn real court judgments into plain-language explanations, so you can understand what the law says, and why, in minutes.',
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
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <PublicShell>{children}</PublicShell>
      </body>
    </html>
  );
}
