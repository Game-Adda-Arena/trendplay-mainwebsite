import { Space_Grotesk, Inter } from 'next/font/google';
import './globals.css';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';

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

export const metadata = {
  title: {
    default: 'GAMEADDA ARENA — Enter the Arena. Own the Game.',
    template: '%s | GAMEADDA ARENA'
  },
  description: 'Play 16 cinematic daily, logic, movie, world, and multiplayer mini-games instantly as a guest.',
  manifest: '/manifest.json',
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
  openGraph: {
    title: 'GAMEADDA ARENA',
    description: 'ENTER THE ARENA. OWN THE GAME.',
    type: 'website'
  }
};

export const viewport = {
  themeColor: '#080909',
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable}`}>
      <body>
        <ServiceWorkerRegister />
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
