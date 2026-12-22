'use client'

import { type ComponentProps, useEffect, useRef } from 'react'

import './TextInput.scss'

export function TextInput(props: Omit<ComponentProps<'input'>, 'className' | 'ref'>) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // The on-screen keyboard shrinks the viewport after the focus, and could cover the field.
    const keepVisible = () => {
      const input = ref.current
      if (input && document.activeElement === input && !input.readOnly) {
        input.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }
    }
    window.visualViewport?.addEventListener('resize', keepVisible)
    return () => window.visualViewport?.removeEventListener('resize', keepVisible)
  }, [])

  return <input {...props} ref={ref} className="text-input" />
}
