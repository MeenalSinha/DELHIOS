import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'react-hot-toast'

export const metadata: Metadata = {
  title: 'DELHIOS — AI Governance Operating System',
  description: 'Chief Minister\'s Office of Delhi — AI-Powered Self-Healing Governance Platform',
  icons: {
    icon: '/favicon.ico',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1A1A1A',
              color: '#F2F0EB',
              border: '1px solid #2E2E2E',
              borderRadius: '4px',
              fontSize: '13px',
            },
            success: {
              iconTheme: { primary: '#CCFF00', secondary: '#0A0A0A' },
            },
            error: {
              iconTheme: { primary: '#EF4444', secondary: '#0A0A0A' },
            },
          }}
        />
      </body>
    </html>
  )
}
