import React, { useState, useRef } from 'react'
import { X, Camera, CheckCircle2, Loader2, Shield } from 'lucide-react'
import { DeliveryStop } from '../driverData'
import clsx from 'clsx'

interface ProofOfDeliveryModalProps {
  stop: DeliveryStop
  onClose: () => void
  onConfirm: (otp: string, hasPhoto: boolean) => Promise<void> | void
}

const ProofOfDeliveryModal: React.FC<ProofOfDeliveryModalProps> = ({
  stop,
  onClose,
  onConfirm,
}) => {
  const [otp, setOtp] = useState(['', '', '', ''])
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<{ otp?: string }>({})
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ─── OTP input logic ──────────────────────────────────────────────────────

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return
    const next = [...otp]
    next[index] = value
    setOtp(next)
    setErrors({})

    if (value && index < 3) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
    if (e.key === 'ArrowLeft' && index > 0) inputsRef.current[index - 1]?.focus()
    if (e.key === 'ArrowRight' && index < 3) inputsRef.current[index + 1]?.focus()
  }

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4)
    if (text.length > 0) {
      e.preventDefault()
      const next = [...otp]
      text.split('').forEach((ch, i) => { if (i < 4) next[i] = ch })
      setOtp(next)
      inputsRef.current[Math.min(text.length, 3)]?.focus()
    }
  }

  // ─── Photo upload ──────────────────────────────────────────────────────────

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = ev => setPhotoPreview(ev.target?.result as string)
      reader.readAsDataURL(file)
    }
  }

  // ─── Submit ────────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    const otpValue = otp.join('')
    if (otpValue.length < 4) {
      setErrors({ otp: 'Please enter the 4-digit OTP provided by the customer.' })
      inputsRef.current[otp.findIndex(v => !v)]?.focus()
      return
    }

    setIsSubmitting(true)
    setErrors({})
    try {
      await onConfirm(otpValue, !!photoPreview)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid delivery OTP. Please try again.'
      setErrors({ otp: msg })
    } finally {
      setIsSubmitting(false)
    }
  }

  const otpComplete = otp.every(v => v !== '')

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pod-modal-title"
    >
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-dark-950/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet / Modal */}
      <div className="relative w-full sm:max-w-md bg-dark-800 border border-dark-700/80 rounded-t-3xl sm:rounded-2xl shadow-2xl animate-slide-up overflow-hidden">

        {/* Gradient accent top bar */}
        <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-cyan-500 to-sky-600" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-700/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-sky-600/20 border border-sky-500/30 rounded-xl flex items-center justify-center">
              <Shield className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <h2 id="pod-modal-title" className="text-base font-bold text-slate-100">Proof of Delivery</h2>
              <p className="text-xs text-slate-400">Stop #{stop.stopNumber} — {stop.customerName}</p>
            </div>
          </div>
          <button
            id="pod-modal-close-btn"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-dark-700 hover:text-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">

          {/* OTP Section */}
          <div>
            <label className="block text-sm font-semibold text-slate-200 mb-1.5">
              Customer OTP
              <span className="ml-1 text-xs text-slate-500 font-normal">(4-digit code)</span>
            </label>
            <p className="text-xs text-slate-400 mb-3">Ask the customer for the 4-digit code sent to their phone.</p>

            <div className="flex items-center gap-3 justify-center">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  id={`otp-input-${i}`}
                  ref={el => { inputsRef.current[i] = el }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={e => handleOtpChange(i, e.target.value)}
                  onKeyDown={e => handleOtpKeyDown(i, e)}
                  onPaste={handleOtpPaste}
                  className={clsx(
                    'w-14 h-14 text-center text-2xl font-bold rounded-xl border-2 bg-dark-900 text-slate-100 outline-none transition-all duration-200 caret-sky-400',
                    digit
                      ? 'border-sky-500 shadow-md shadow-sky-500/20'
                      : 'border-dark-600 focus:border-sky-500 focus:shadow-md focus:shadow-sky-500/20',
                    errors.otp ? 'border-red-500' : ''
                  )}
                  autoComplete="off"
                />
              ))}
            </div>

            {errors.otp && (
              <p className="text-xs text-red-400 mt-2 text-center font-medium">{errors.otp}</p>
            )}
          </div>

          {/* Photo Upload Section */}
          <div>
            <label className="block text-sm font-semibold text-slate-200 mb-1.5">
              Photo Proof
              <span className="ml-1 text-xs text-slate-500 font-normal">(optional)</span>
            </label>

            <input
              id="pod-photo-input"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />

            {photoPreview ? (
              /* Preview */
              <div className="relative rounded-xl overflow-hidden border border-dark-600">
                <img
                  src={photoPreview}
                  alt="Delivery proof"
                  className="w-full h-40 object-cover"
                />
                <button
                  onClick={() => setPhotoPreview(null)}
                  className="absolute top-2 right-2 p-1.5 bg-dark-900/80 backdrop-blur-sm rounded-lg text-slate-300 hover:text-red-400 transition-colors"
                  aria-label="Remove photo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <div className="absolute bottom-0 left-0 right-0 px-3 py-2 bg-gradient-to-t from-dark-900/90 via-dark-900/60 to-transparent">
                  <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Photo captured
                  </p>
                </div>
              </div>
            ) : (
              /* Upload placeholder */
              <button
                id="pod-photo-btn"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-36 rounded-xl border-2 border-dashed border-dark-600 hover:border-sky-500/50 flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-sky-400 transition-all duration-200 bg-dark-900/40 hover:bg-sky-500/5 group"
                aria-label="Upload delivery photo"
              >
                <div className="w-10 h-10 bg-dark-700 group-hover:bg-sky-600/20 rounded-xl flex items-center justify-center transition-colors duration-200 border border-dark-600 group-hover:border-sky-500/30">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold">Tap to capture photo</p>
                  <p className="text-xs text-slate-500 mt-0.5">JPG, PNG accepted</p>
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 pt-0">
          <button
            id="pod-confirm-btn"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className={clsx(
              'w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold text-base text-white transition-all duration-200 active:scale-[0.98] shadow-lg',
              otpComplete
                ? 'bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 shadow-sky-900/40 cursor-pointer'
                : 'bg-dark-700 text-slate-500 cursor-not-allowed shadow-none',
              isSubmitting && 'opacity-80 cursor-wait'
            )}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Confirming…
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                Mark as Delivered
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProofOfDeliveryModal
