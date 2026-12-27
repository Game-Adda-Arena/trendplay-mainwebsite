import { Space_Grotesk, Inter } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import SiteHeader from '@/components/SiteHeader';
import SidebarNav from '@/components/SidebarNav';
import SiteFooter from '@/components/SiteFooter';
import MobileBottomNav from '@/components/MobileBottomNav';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import AnalyticsTracker from '@/components/AnalyticsTracker';
import { GameStatusProvider } from '@/components/GameStatusProvider';
import { getStorageAssetUrl } from '@/lib/assets';
import { GAME_COUNT } from '@/lib/games';
import { getCanonicalSiteUrl } from '@/lib/siteUrl';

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

const SITE_URL = getCanonicalSiteUrl();
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || '';
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || '';
const DEFAULT_DESC = `Play ${GAME_COUNT} free daily word, logic and movie games in Hindi and English — Shabd Guess, Lock Code, Film Link, Sudoku and more. No signup or download.`;

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'TRENDPLAY — Free Daily Word, Logic & Movie Games (Hindi & English)',
    template: '%s | TRENDPLAY'
  },
  description: DEFAULT_DESC,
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
    title: 'TRENDPLAY — Free Daily Word, Logic & Movie Games (Hindi & English)',
    description: DEFAULT_DESC,
    url: SITE_URL,
    type: 'website',
    siteName: 'TRENDPLAY',
    images: [{ url: getStorageAssetUrl('artwork/hero-banner.webp'), width: 1671, height: 941, alt: 'TRENDPLAY free daily word, logic and movie games' }]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TRENDPLAY — Free Daily Word, Logic & Movie Games (Hindi & English)',
    description: DEFAULT_DESC,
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
        <link rel="alternate" type="application/rss+xml" title="TRENDPLAY Blog" href="/blog/rss.xml" />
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
        {GTM_ID && (
          <Script id="google-tag-manager" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
          </Script>
        )}
        {GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
            </Script>
          </>
        )}
      </head>
      <body>
        <ServiceWorkerRegister />
        <div className="tp-bg-glows" aria-hidden="true">
          <span className="tp-glow tp-glow-magenta" />
          <span className="tp-glow tp-glow-purple" />
          <span className="tp-glow tp-glow-cyan" />
        </div>
        <div className="tp-app-frame">
          <GameStatusProvider>
            <SidebarNav />
            <div className="tp-main-col">
              <SiteHeader />
              <div className="tp-glass-shell">
                <main>{children}</main>
                <SiteFooter />
              </div>
            </div>
          </GameStatusProvider>
        </div>
        <MobileBottomNav />
        <CookieConsentBanner />
        <AnalyticsTracker />
      </body>
    </html>
  );
}
