import { Space_Grotesk, Inter } from 'next/font/google';
import './globals.css';
import SiteHeader from '@/components/SiteHeader';
import SidebarNav from '@/components/SidebarNav';
import SiteFooter from '@/components/SiteFooter';
import MobileBottomNav from '@/components/MobileBottomNav';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import { getStorageAssetUrl } from '@/lib/assets';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap'
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap'
});

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://trendplay.online').replace(/\/$/, '');

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'TRENDPLAY — Think Fast. Play Smart. Own the Game.',
    template: '%s | TRENDPLAY'
  },
  description: 'Play 16 viral Instagram-trending reel games & daily browser puzzles: Shabd Guess, Lock Code, Film Link, Emoji Film, Connections, Sudoku Mini, Higher or Lower & Multiplayer.',
  keywords: [
    'TRENDPLAY',
    'Instagram trending games',
    'viral reel games online',
    'Shabd Guess',
    'Hindi English Wordle',
    'Lock Code 4 digit game',
    'Film Link movie game',
    'Emoji Film quiz',
    'Higher or Lower game',
    'Sudoku Mini 4x4',
    'Connections word game',
    'daily puzzle games India'
  ],
  alternates: {
    canonical: '/'
  },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icons/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' }
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }]
  },
  openGraph: {
    title: 'TRENDPLAY',
    description: 'THINK FAST. PLAY SMART. OWN THE GAME.',
    type: 'website',
    siteName: 'TRENDPLAY',
    images: [{ url: getStorageAssetUrl('artwork/hero-banner.webp'), width: 1671, height: 941, alt: 'TRENDPLAY' }]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TRENDPLAY — Think Fast. Play Smart. Own the Game.',
    description: 'Play 16 daily, logic, movie, world, and multiplayer mini-games instantly on TRENDPLAY.',
    images: [getStorageAssetUrl('artwork/hero-banner.webp')]
  }
};

export const viewport = {
  themeColor: '#07060B',
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable}`}>
      <head>
        <link rel="preload" as="image" href={getStorageAssetUrl('artwork/hero-banner-mobile.webp')} media="(max-width: 768px)" fetchPriority="high" />
        <link rel="preload" as="image" href={getStorageAssetUrl('artwork/hero-banner.webp')} media="(min-width: 769px)" fetchPriority="high" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                '@context': 'https://schema.org',
                '@type': 'Organization',
                name: 'TRENDPLAY',
                url: SITE_URL,
                logo: getStorageAssetUrl('brand/trendplay-logo.png')
              },
              {
                '@context': 'https://schema.org',
                '@type': 'WebSite',
                name: 'TRENDPLAY',
                url: SITE_URL,
                potentialAction: {
                  '@type': 'SearchAction',
                  target: `${SITE_URL}/games?q={search_term_string}`,
                  'query-input': 'required name=search_term_string'
                }
              }
            ])
          }}
        />
      </head>
      <body>
        <ServiceWorkerRegister />
        <SiteHeader />
        <div className="tp-app-frame">
          <SidebarNav />
          <div className="tp-main-col">
            <main>{children}</main>
            <SiteFooter />
          </div>
        </div>
        <MobileBottomNav />
      </body>
    </html>
  );
}
