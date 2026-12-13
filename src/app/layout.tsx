import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/hooks';

// Fonts are loaded by the browser from Google Fonts (not fetched at build time),
// so builds on Vercel/CI never fail because of a font download.
const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap';

export const metadata: Metadata = {
  title: 'RestoManager — Restaurant Management',
  description: 'POS, kitchen display, bookings and profit reports for restaurants',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={FONTS_URL} />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
