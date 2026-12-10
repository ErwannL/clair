import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

type Notify = (message: string) => void

interface ToastItem {
  id: number
  message: string
}

const ToastContext = createContext<Notify>(() => undefined)

/** Envoie un message de statut (copié, téléchargé, supprimé…) dans la zone aria-live. */
export function useToast(): Notify {
  return useContext(ToastContext)
}

const DURATION_MS = 5000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const next = useRef(0)
  const timers = useRef<number[]>([])

  const notify = useCallback<Notify>((message) => {
    const id = (next.current += 1)
    setItems((list) => [...list.slice(-2), { id, message }])
    timers.current.push(window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), DURATION_MS))
  }, [])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((t) => window.clearTimeout(t))
  }, [])

  const value = useMemo(() => notify, [notify])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite" aria-atomic="false">
        {items.map((t) => (
          <p key={t.id} className="toast glass">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
              <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M6 10.4l2.8 2.8L14.2 7.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{t.message}</span>
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
