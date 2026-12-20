import React, { useState } from 'react'
import {
  Cpu,
  GitBranch,
  MapPinned,
  Wrench,
  Save,
  RotateCcw,
} from 'lucide-react'
import { INITIAL_SYSTEM_SETTINGS, SystemSettingsState } from '../adminData'

interface SettingsTabProps {
  onShowToast: (title: string, description: string, variant?: 'success' | 'info' | 'warning') => void
}

interface SettingRowMeta {
  key: keyof SystemSettingsState
  title: string
  description: string
  icon: React.ElementType
  badge?: string
  danger?: boolean
}

const SETTING_ROWS: SettingRowMeta[] = [
  {
    key: 'heldKarpTspEnabled',
    title: 'Enable Held-Karp TSP DP (≤ 15 drops)',
    description:
      'Use exact Bitmask Dynamic Programming for small/medium clusters to guarantee mathematically optimal stop sequences.',
    icon: Cpu,
    badge: 'Recommended',
  },
  {
    key: 'nearestNeighborFallback',
    title: 'Auto-Fallback to Nearest Neighbor Heuristic',
    description:
      'Automatically switch to polynomial-time Nearest Neighbor + 2-opt refinement whenever a route exceeds 15 drops.',
    icon: GitBranch,
    badge: 'Auto-Scale',
  },
  {
    key: 'realTimeGeocoding',
    title: 'Real-Time Geocoding',
    description:
      'Resolve incoming delivery addresses to live latitude/longitude coordinates before batch dispatch.',
    icon: MapPinned,
  },
  {
    key: 'maintenanceMode',
    title: 'Maintenance Mode',
    description:
      'Temporarily pause new route optimizations and display a scheduled maintenance banner across non-admin portals.',
    icon: Wrench,
    badge: 'Caution',
    danger: true,
  },
]

const SettingsTab: React.FC<SettingsTabProps> = ({ onShowToast }) => {
  const [settings, setSettings] = useState<SystemSettingsState>(INITIAL_SYSTEM_SETTINGS)

  const handleToggle = (key: keyof SystemSettingsState) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSaveSettings = () => {
    onShowToast(
      'System Settings Saved',
      settings.maintenanceMode
        ? 'Configuration updated. Maintenance Mode is currently ACTIVE.'
        : 'Global solver & platform configurations are now active.',
      settings.maintenanceMode ? 'warning' : 'success'
    )
  }

  const handleResetDefaults = () => {
    setSettings(INITIAL_SYSTEM_SETTINGS)
    onShowToast(
      'Defaults Restored',
      'Solver toggles reset to recommended production defaults. Click Save Settings to apply.',
      'info'
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-white">System Settings</h2>
        <p className="text-sm text-slate-300 mt-0.5">
          Configure global route optimization algorithms, geocoding pipelines, and maintenance controls.
        </p>
      </div>

      {/* Settings Toggles Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl divide-y divide-slate-800 shadow-lg overflow-hidden">
        {SETTING_ROWS.map(({ key, title, description, icon: Icon, badge, danger }) => {
          const enabled = settings[key]

          return (
            <div
              key={key}
              className="p-5 sm:p-6 flex items-start sm:items-center justify-between gap-4 hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-start gap-4 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                    danger
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                      : 'bg-violet-500/15 border-violet-500/30 text-violet-300'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-white">{title}</h3>
                    {badge && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          danger
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            : 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>

              {/* Accessible Toggle Switch */}
              <button
                id={`setting-toggle-${key}`}
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-label={title}
                onClick={() => handleToggle(key)}
                className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 focus:ring-offset-slate-900 ${
                  enabled
                    ? danger
                      ? 'bg-amber-500'
                      : 'bg-violet-600'
                    : 'bg-slate-700'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )
        })}
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:px-6">
        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Defaults
        </button>

        <button
          id="save-settings-btn"
          type="button"
          onClick={handleSaveSettings}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 transition-all active:scale-95"
        >
          <Save className="w-4 h-4" />
          Save Settings
        </button>
      </div>
    </div>
  )
}

export default SettingsTab
