import React, { useState } from 'react'
import {
  Bell, Shield, Database, Palette, Globe, Save, ChevronRight,
  Building2, Mail, Phone, MapPin,
} from 'lucide-react'

const SettingsPage: React.FC = () => {
  const [notifications, setNotifications] = useState({
    orderUpdates: true,
    vehicleAlerts: true,
    capacityWarnings: true,
    dailySummary: false,
  })
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const sections = [
    {
      icon: Building2,
      title: 'Warehouse Profile',
      desc: 'Your depot and organization details',
      color: 'text-blue-600 bg-blue-50',
      content: (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          {[
            { label: 'Warehouse Name', value: 'Mumbai Central Depot', icon: Building2 },
            { label: 'Manager Email',  value: 'manager@sfo.com',       icon: Mail },
            { label: 'Contact Phone',  value: '+91 98765 43210',        icon: Phone },
            { label: 'Location',       value: 'Bandra Kurla Complex, Mumbai', icon: MapPin },
          ].map(field => (
            <div key={field.label}>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                {field.label}
              </label>
              <div className="flex items-center gap-2.5 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700">
                <field.icon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                {field.value}
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: Bell,
      title: 'Notifications',
      desc: 'Configure alert preferences',
      color: 'text-amber-600 bg-amber-50',
      content: (
        <div className="mt-4 space-y-3">
          {[
            { key: 'orderUpdates',     label: 'Order Status Updates',    desc: 'Get notified on delivery status changes' },
            { key: 'vehicleAlerts',    label: 'Vehicle Alerts',           desc: 'Maintenance due and breakdown alerts' },
            { key: 'capacityWarnings', label: 'Capacity Warnings',        desc: 'Alert when trucks exceed 85% capacity' },
            { key: 'dailySummary',     label: 'Daily Summary Digest',     desc: 'End-of-day performance email report' },
          ].map(item => (
            <div key={item.key} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100">
              <div>
                <p className="text-sm font-semibold text-slate-700">{item.label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
              </div>
              <button
                onClick={() => setNotifications(prev => ({ ...prev, [item.key]: !prev[item.key as keyof typeof prev] }))}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ${
                  notifications[item.key as keyof typeof notifications] ? 'bg-blue-600' : 'bg-slate-200'
                }`}
              >
                <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  notifications[item.key as keyof typeof notifications] ? 'translate-x-4.5 ml-4' : 'translate-x-0.5 ml-0.5'
                }`} />
              </button>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: Shield,
      title: 'Security & Access',
      desc: 'Password and authentication settings',
      color: 'text-violet-600 bg-violet-50',
      content: (
        <div className="mt-4 space-y-3">
          {['Change Password', 'Enable Two-Factor Authentication', 'View Active Sessions', 'API Key Management'].map(item => (
            <button key={item} className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 rounded-xl text-sm font-medium text-slate-700 transition-all group">
              {item}
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
            </button>
          ))}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage your warehouse portal preferences</p>
        </div>
        <button
          onClick={handleSave}
          className={`inline-flex items-center gap-2 px-5 py-2.5 font-semibold text-sm rounded-xl transition-all duration-300 shadow-lg ${
            saved
              ? 'bg-emerald-500 text-white shadow-emerald-500/30'
              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/25'
          }`}
        >
          <Save className="w-4 h-4" />
          {saved ? 'Saved!' : 'Save Changes'}
        </button>
      </div>

      {/* Sections */}
      {sections.map(({ icon: Icon, title, desc, color, content }) => (
        <div key={title} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
              <Icon className="w-4.5 h-4.5" style={{ width: '18px', height: '18px' }} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">{title}</h3>
              <p className="text-xs text-slate-400">{desc}</p>
            </div>
          </div>
          {content}
        </div>
      ))}
    </div>
  )
}

export default SettingsPage
