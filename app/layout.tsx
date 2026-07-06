import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { AudioController } from '@/lib/audio/AudioController';
import { Toaster } from '@/components/Toaster';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'Schale OS Music',
  description: 'Personal YouTube music player with Schale OS UI',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <AppShell>
            {children}
          </AppShell>
          <AudioController />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
