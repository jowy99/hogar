import { type ReactNode } from 'react'
import { cx } from '../cx'
import './TextButton.css'

export function TextButton({ children, onClick, danger }: { children: ReactNode; onClick: () => void; danger?: boolean }) {
  return <button type="button" tabIndex={0} className={cx('tbtn', danger && 'danger')} onClick={onClick}>{children}</button>
}
