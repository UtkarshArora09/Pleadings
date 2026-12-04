import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Take by Pleadings — Indian law, made clear.',
    short_name: 'Take by Pleadings',
    description:
      'Take by Pleadings (by parent company Pleadings) turns real Indian court judgments into plain-language explanations, so you can understand what the law says, and why, in minutes.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#111110',
    icons: [
      {
        src: '/favicon-48.png?v=3',
        sizes: '48x48',
        type: 'image/png',
      },
      {
        src: '/favicon-96.png?v=3',
        sizes: '96x96',
        type: 'image/png',
      },
      {
        src: '/icon-192.png?v=3',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png?v=3',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
