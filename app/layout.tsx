import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Drishti AI Video Agent',
  description: 'Upload an image and prompt to generate a stylized motion video.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
