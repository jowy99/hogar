const PATHS = {
  cal: <><rect x="3.5" y="5" width="17" height="15.5" rx="3.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  /* Barra: `f` se rellena en la pestaña activa y `k` queda calado. */
  home: <><path className="f" d="M3.8 10.9 11 4.6a1.5 1.5 0 0 1 2 0l7.2 6.3V19a1.7 1.7 0 0 1-1.7 1.7h-13A1.7 1.7 0 0 1 3.8 19z" /><path className="k" d="M9.7 20.4v-4.9a1 1 0 0 1 1-1h2.6a1 1 0 0 1 1 1v4.9" /></>,
  tasks: <><path className="f" d="M8.6 4.9h-1a3.4 3.4 0 0 0-3.4 3.4v9.2a3.4 3.4 0 0 0 3.4 3.4h8.8a3.4 3.4 0 0 0 3.4-3.4V8.3a3.4 3.4 0 0 0-3.4-3.4h-1" /><path className="k" d="m8.3 13.3 2.6 2.6 4.9-5.3" /><rect className="f t" x="8.6" y="2.9" width="6.8" height="4" rx="1.6" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  list: <><circle cx="5.5" cy="7" r="1.3" /><circle cx="5.5" cy="12" r="1.3" /><circle cx="5.5" cy="17" r="1.3" /><path d="M10 7h10M10 12h10M10 17h10" /></>,
  fork: <><path d="M5 3.4v4.8a3.1 3.1 0 0 0 6.2 0V3.4M8.1 3.4v17.2" /><path className="f" d="M18.6 20.6V3.6c-2.7 1-4.2 4-4.2 7.9v1.4c0 .8.6 1.4 1.4 1.4h2.8" /></>,
  cart: <><path d="M2.6 4h1.7a1.3 1.3 0 0 1 1.3 1l.4 2" /><path className="f" d="M6 7h13.6a1.2 1.2 0 0 1 1.2 1.5l-1.4 5.6a1.9 1.9 0 0 1-1.8 1.4H9.1a1.9 1.9 0 0 1-1.8-1.5z" /><circle className="w" cx="9.6" cy="19.7" r="1.1" /><circle className="w" cx="16.9" cy="19.7" r="1.1" /></>,
  book: <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v14H6.5A1.5 1.5 0 0 0 5 18.5v-14zM5 18.5A1.5 1.5 0 0 0 6.5 20H19" />,
  plus: <path d="M12 5v14M5 12h14" />,
  chev: <path d="M9 5l7 7-7 7" />,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  cloud: <><path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.6 4.2 4.2 0 0 0 7 18z" /><path d="M4 4l16 16" /></>,
  pencil: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  person: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
  trash: <path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13" />,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5L21 21" /></>,
  minus: <path d="M5 12h14" />,
  grip: <><circle cx="9" cy="6" r="1.4" /><circle cx="15" cy="6" r="1.4" /><circle cx="9" cy="12" r="1.4" /><circle cx="15" cy="12" r="1.4" /><circle cx="9" cy="18" r="1.4" /><circle cx="15" cy="18" r="1.4" /></>,
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      {PATHS[name]}
    </svg>
  )
}
