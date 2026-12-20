import React, { useEffect } from 'react'
import { CheckCircle2, X } from 'lucide-react'

interface DeliverySuccessToastProps {
  customerName: string
  stopNumber: number
  onClose: () => void
}

const DeliverySuccessToast: React.FC<DeliverySuccessToastProps> = ({
  customerName,
  stopNumber,
  onClose,
}) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <div
      id="delivery-success-toast"
      className="fixed top-20 right-4 z-50 flex items-start gap-3 px-4 py-3.5 bg-dark-800/95 backdrop-blur-md border border-emerald-500/40 rounded-2xl shadow-2xl shadow-emerald-900/30 animate-slide-in max-w-xs"
      role="alert"
    >
      <div className="w-8 h-8 bg-emerald-500/20 border border-emerald-500/30 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-emerald-400">Stop #{stopNumber} Delivered!</p>
        <p className="text-xs text-slate-400 mt-0.5 truncate">{customerName}</p>
      </div>
      <button
        onClick={onClose}
        className="p-1 rounded-lg text-slate-500 hover:text-slate-300 transition-colors flex-shrink-0"
        aria-label="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

export default DeliverySuccessToast
