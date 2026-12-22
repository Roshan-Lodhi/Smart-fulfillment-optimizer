import React, { useState } from 'react'
import { Wifi, WifiOff, RefreshCw } from 'lucide-react'
import { checkBackendHealth, useApiMode } from '../../services/api'

interface ApiModeBadgeProps {
  tone?: 'light' | 'dark'
  compact?: boolean
}

const ApiModeBadge: React.FC<ApiModeBadgeProps> = ({ tone = 'dark', compact = false }) => {
  const mode = useApiMode()
  const [checking, setChecking] = useState(false)

  const handleRecheck = async () => {
    if (checking) return
    setChecking(true)
    await checkBackendHealth()
    setChecking(false)
  }

  const isLive = mode === 'LIVE'

  if (tone === 'light') {
    return (
      <button
        type="button"
        onClick={handleRecheck}
        title={
          isLive
            ? 'Connected to Spring Boot API — click to re-check'
            : 'Backend offline (Demo Mode active) — click to retry'
        }
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
          isLive
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
        }`}
      >
        {checking ? (
          <RefreshCw className="w-3 h-3 animate-spin" />
        ) : isLive ? (
          <Wifi className="w-3 h-3" />
        ) : (
          <WifiOff className="w-3 h-3" />
        )}
        <span>{compact ? mode : isLive ? 'LIVE API' : 'DEMO MODE'}</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleRecheck}
      title={
        isLive
          ? 'Connected to Spring Boot API — click to re-check'
          : 'Backend offline (Demo Mode active) — click to retry'
      }
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
        isLive
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25'
          : 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25'
      }`}
    >
      {checking ? (
        <RefreshCw className="w-3 h-3 animate-spin" />
      ) : isLive ? (
        <Wifi className="w-3 h-3" />
      ) : (
        <WifiOff className="w-3 h-3" />
      )}
      <span>{compact ? mode : isLive ? 'LIVE API' : 'DEMO MODE'}</span>
    </button>
  )
}

export default ApiModeBadge
