import React, { useState } from 'react'
import { Bell, Moon, Wifi, Shield, ChevronRight } from 'lucide-react'
import clsx from 'clsx'

interface ToggleRowProps {
  id: string
  label: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}

const ToggleRow: React.FC<ToggleRowProps> = ({ id, label, description, checked, onChange }) => (
  <div className="flex items-center justify-between py-3.5 border-b border-dark-700/40 last:border-0">
    <div className="min-w-0 mr-4">
      <p className="text-sm font-semibold text-slate-200">{label}</p>
      <p className="text-xs text-slate-500 mt-0.5">{description}</p>
    </div>
    <button
      id={id}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative inline-flex w-11 h-6 rounded-full transition-colors duration-300 flex-shrink-0',
        checked ? 'bg-sky-600' : 'bg-dark-600'
      )}
    >
      <span className={clsx(
        'absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-300',
        checked && 'translate-x-5'
      )} />
    </button>
  </div>
)

const DriverSettingsPage: React.FC = () => {
  const [notifications, setNotifications] = useState(true)
  const [darkMode, setDarkMode] = useState(true)
  const [offlineMode, setOfflineMode] = useState(false)
  const [locationShare, setLocationShare] = useState(true)

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-2xl">
      <div>
        <h2 className="text-lg font-bold text-slate-100">Settings</h2>
        <p className="text-sm text-slate-400 mt-0.5">Manage your Driver Portal preferences</p>
      </div>

      {/* Preferences */}
      <div className="bg-dark-800/60 backdrop-blur-md border border-dark-700/50 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-dark-700/50 flex items-center gap-2">
          <Bell className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-200">Preferences</h3>
        </div>
        <div className="px-5">
          <ToggleRow id="setting-notifications" label="Push Notifications" description="Receive alerts for new routes & updates" checked={notifications} onChange={setNotifications} />
          <ToggleRow id="setting-dark-mode" label="Dark Mode" description="Always use the dark interface" checked={darkMode} onChange={setDarkMode} />
          <ToggleRow id="setting-offline-mode" label="Offline Map Cache" description="Download route maps for offline use" checked={offlineMode} onChange={setOfflineMode} />
          <ToggleRow id="setting-location-share" label="Live Location Sharing" description="Share real-time location with warehouse" checked={locationShare} onChange={setLocationShare} />
        </div>
      </div>

      {/* Security */}
      <div className="bg-dark-800/60 backdrop-blur-md border border-dark-700/50 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-dark-700/50 flex items-center gap-2">
          <Shield className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-200">Security</h3>
        </div>
        <div className="px-5 divide-y divide-dark-700/40">
          {[
            { label: 'Change Password', sub: 'Update your login password' },
            { label: 'Two-Factor Authentication', sub: 'Add extra account security' },
            { label: 'Active Sessions', sub: 'View devices using your account' },
          ].map(item => (
            <button
              key={item.label}
              className="w-full flex items-center justify-between py-3.5 hover:bg-dark-700/30 transition-colors -mx-5 px-5 group"
            >
              <div className="text-left">
                <p className="text-sm font-semibold text-slate-200">{item.label}</p>
                <p className="text-xs text-slate-500">{item.sub}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-colors" />
            </button>
          ))}
        </div>
      </div>

      {/* App info */}
      <div className="bg-dark-800/60 backdrop-blur-md border border-dark-700/50 rounded-2xl px-5 py-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">SFO Driver Portal</p>
          <p className="text-xs text-slate-600 font-mono">v3.0.0-phase3</p>
        </div>
      </div>
    </div>
  )
}

export default DriverSettingsPage
