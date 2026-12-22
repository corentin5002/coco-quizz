import Link from 'next/link'
import type { ComponentProps } from 'react'

import './Button.scss'

type Look = {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'md' | 'sm'
}

const classNames = ({ variant = 'primary', size = 'md' }: Look) =>
  ['button', variant !== 'primary' && `button--${variant}`, size === 'sm' && 'button--sm']
    .filter(Boolean)
    .join(' ')

/** Not a submit button by default, unlike a native one. */
export function Button({
  variant,
  size,
  type = 'button',
  ...props
}: Look & Omit<ComponentProps<'button'>, 'className'>) {
  return <button className={classNames({ variant, size })} type={type} {...props} />
}

export function ButtonLink({
  variant,
  size,
  ...props
}: Look & Omit<ComponentProps<typeof Link>, 'className'>) {
  return <Link className={classNames({ variant, size })} {...props} />
}
