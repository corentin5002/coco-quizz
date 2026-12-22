import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import '@/styleguide/main.scss'

export const metadata: Metadata = {
  title: 'Quizz',
  description: "Crée une partie, envoie le lien, et c'est parti.",
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // The page shrinks when the on-screen keyboard opens, instead of being covered.
  interactiveWidget: 'resizes-content',
}

export default function FrontendLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  )
}
