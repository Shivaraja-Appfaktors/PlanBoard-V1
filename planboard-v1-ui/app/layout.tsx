import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/src/auth/auth-context';

export const metadata: Metadata = {
  title: 'PlanBoard',
  description: 'Organize business plans, tasks and project milestones',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
