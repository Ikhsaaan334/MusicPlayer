import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Schale OS Music',
  description: 'Personal YouTube music player with Schale OS UI',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
