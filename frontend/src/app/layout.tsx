import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/lib/providers';
import ToastContainer from '@/components/ui/ToastContainer';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'GrowEasy — AI CSV Importer',
  description:
    'Intelligently import CRM leads from any CSV format using AI-powered field mapping. Built for GrowEasy CRM.',
  openGraph: {
    title: 'GrowEasy — AI CSV Importer',
    description: 'AI-powered CSV lead importer for GrowEasy CRM',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={inter.variable}>
        <Providers>
          {children}
          <ToastContainer />
        </Providers>
      </body>
    </html>
  );
}
