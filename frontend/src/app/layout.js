import './globals.css';

export const metadata = {
  title: 'NexusHR — Next-Generation HR Management Platform',
  description: 'Enterprise AI-powered Human Resource Management System. Modern recruitment, automated payroll compliance, smart leave workflows, and predictive attrition insights.',
  keywords: 'HRMS, AI-HRMS, Payroll Engine, ATS, Resume screening, India compliance, PF, PT, Gratuity, Next.js, ShadCN',
  authors: [{ name: 'Antigravity AI Engineering' }],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <script src="https://accounts.google.com/gsi/client" async defer></script>
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
