import React, { useEffect } from 'react'
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react'

export interface ToastMessage {
  id: number
  title: string
  description?: string
  variant?: 'success' | 'info' | 'warning'
}

interface AdminToastProps {
  toast: ToastMessage | null
  onDismiss: () => void
}

const AdminToast: React.FC<AdminToastProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(onDismiss, 3500)
    return () => clearTimeout(timer)
  }, [toast, onDismiss])

  if (!toast) return null

  const variant = toast.variant ?? 'success'
  const iconMap = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />,
    info: <Info className="w-5 h-5 text-sky-400 flex-shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />,
  }

  const borderMap = {
    success: 'border-emerald-500/40',
    info: 'border-sky-500/40',
    warning: 'border-amber-500/40',
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-[6000] max-w-sm w-full sm:w-auto animate-fade-in"
    >
      <div
        className={`flex items-start gap-3 bg-slate-900/95 backdrop-blur-xl text-white px-4 py-3.5 rounded-2xl shadow-2xl shadow-black/50 border ${borderMap[variant]}`}
      >
        <div className="mt-0.5">{iconMap[variant]}</div>
        <div className="flex-1 min-w-0 pr-2">
          <p className="text-sm font-semibold text-white">{toast.title}</p>
          {toast.description && (
            <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.description}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

export default AdminToast
