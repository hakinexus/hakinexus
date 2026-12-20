import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/components/shell/AppProvider';
import { Navbar } from '@/components/shell/Navbar';
import { Footer } from '@/components/shell/Footer';
import { getGitHubArchive } from '@/lib/github/client';

const geistSans = Geist({
  subsets: ['latin'],
  variable: '--font-geist-sans',
  display: 'swap',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ecece7' },
    { media: '(prefers-color-scheme: dark)', color: '#070709' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? 'https://hakinexus.dev'),
  title: {
    default: 'hakinexus — Engineering Archive & Systems Showcase',
    template: '%s · hakinexus',
  },
  description:
    'Systems, interfaces, and engineering work—documented commit by commit. Explore live GitHub contribution history, repositories, and case studies.',
  openGraph: {
    title: 'hakinexus — Engineering Archive & Systems Showcase',
    description:
      'Systems, interfaces, and engineering work—documented commit by commit.',
    type: 'website',
    siteName: 'hakinexus',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'hakinexus — Engineering Archive & Systems Showcase',
    description:
      'Systems, interfaces, and engineering work—documented commit by commit.',
  },
  icons: {
    icon: '/icon.svg',
  },
};

const themeInitScript = `
(function() {
  var prefersDark = false;
  try {
    prefersDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  } catch (e) {}
  try {
    var saved = localStorage.getItem('hakinexus-theme');
    var isDark = saved === 'dark' ? true : saved === 'light' ? false : prefersDark;
    document.documentElement.classList.toggle('dark', isDark);
  } catch (e) {
    document.documentElement.classList.toggle('dark', prefersDark);
  }
})();
`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const archive = await getGitHubArchive();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'hakinexus',
    email: `mailto:${archive.profile.email}`,
    url: process.env.APP_URL ?? 'https://hakinexus.dev',
    description: archive.profile.statement,
    sameAs: [archive.profile.links.github, archive.profile.links.instagram],
  };

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans antialiased">
        <div className="film-grain" aria-hidden="true" />
        <AppProvider>
          <Navbar
            email={archive.profile.email}
            instagramHandle={archive.profile.instagramHandle}
            links={archive.profile.links}
          />
          <main className="pt-[76px] sm:pt-[84px] min-h-[calc(100vh-140px)]">{children}</main>
          <Footer
            email={archive.profile.email}
            instagramHandle={archive.profile.instagramHandle}
            links={archive.profile.links}
          />
        </AppProvider>
      </body>
    </html>
  );
}
