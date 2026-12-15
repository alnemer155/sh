import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'شِعري — للكلمات التي تشبهك',
  description: 'قصيدة عربية تُكتب على مقاس شعورك.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
