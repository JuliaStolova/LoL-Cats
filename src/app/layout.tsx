import type { Metadata, Viewport } from 'next';
import { Fredoka, Nunito } from 'next/font/google';
import { Footer, OfflineBanner } from '@/components/layout/Footer';
import { Mascot } from '@/components/layout/Mascot';
import { Nav } from '@/components/layout/Nav';
import { themeScript } from '@/components/layout/ThemeToggle';
import { GameDataProvider } from '@/components/providers/GameDataProvider';
import { MainChampProvider } from '@/components/providers/MainChampProvider';
import './globals.css';

const fredoka = Fredoka({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-fredoka' });
const nunito = Nunito({ subsets: ['latin'], weight: ['400', '600', '700', '800', '900'], variable: '--font-nunito' });

export const metadata: Metadata = {
  title: { default: 'LoL Cats', template: '%s · LoL Cats' },
  description:
    'League of Legends champions as cats: draft lab with win chance and suggestions, champion builds by rank and role, match history analysis and a rude magic 8-ball kitty.',
  icons: { icon: '/favicon.svg' },
};

export const viewport: Viewport = { themeColor: '#6d28d9', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: themeScript adds the "dark" class before React loads
    <html lang="en" suppressHydrationWarning className={`${fredoka.variable} ${nunito.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans text-[#2a1336] antialiased dark:text-violet-50">
        <Nav />
        <GameDataProvider>
          <MainChampProvider>
            <OfflineBanner />
            <main className="page-enter mx-auto max-w-7xl px-3 pb-28 pt-5 sm:px-6">{children}</main>
            <Footer />
            <Mascot />
          </MainChampProvider>
        </GameDataProvider>
      </body>
    </html>
  );
}
