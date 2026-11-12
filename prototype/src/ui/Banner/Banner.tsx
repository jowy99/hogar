import { type ReactNode } from 'react'
import { cx } from '../cx'
import './Banner.css'

export function Banner({ tone = 'info', children, actions }: { tone?: 'info' | 'warn'; children: ReactNode; actions?: ReactNode }) {
  return <div className={cx('banner', tone)} role="status"><div>{children}</div>{actions && <div className="banner-actions">{actions}</div>}</div>
}
