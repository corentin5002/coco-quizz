'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/Button/Button'
import { TextInput } from '@/components/ui/TextInput/TextInput'

import './ShareLink.scss'

export function ShareLink({ link }: { link: string }) {
  const [isCopied, setIsCopied] = useState(false)
  // The native share sheet lists WhatsApp, Snapchat… It only exists over HTTPS, mostly on phones.
  const canShare = 'share' in navigator

  async function share() {
    try {
      await navigator.share({ title: 'Quizz', text: 'Rejoins ma partie !', url: link })
    } catch {
      // The player closed the share sheet.
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      // navigator.clipboard does not exist over plain HTTP, e.g. on the local network.
      const field = document.getElementById('share-link') as HTMLInputElement
      field.select()
      if (!document.execCommand('copy')) return
    }
    setIsCopied(true)
    setTimeout(() => setIsCopied(false), 2000)
  }

  return (
    <section className="share-link">
      <label className="share-link__label" htmlFor="share-link">
        Envoie ce lien aux joueurs
      </label>
      <TextInput id="share-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
      <div className="share-link__actions">
        {canShare && <Button onClick={share}>Partager</Button>}
        <Button variant={canShare ? 'secondary' : 'primary'} onClick={copy}>
          {isCopied ? 'Lien copié' : 'Copier le lien'}
        </Button>
      </div>
      <span className="visually-hidden" role="status">
        {isCopied ? 'Lien copié' : ''}
      </span>
    </section>
  )
}
