import React, { useMemo, useState } from 'react'
import {
  Search,
  UserPlus,
  Shield,
  Truck,
  Package,
  User,
  CheckCircle2,
  Ban,
  X,
  Filter,
} from 'lucide-react'
import {
  HUB_OPTIONS,
  ManagedUser,
  ManagedUserRole,
  ManagedUserStatus,
} from '../adminData'

interface UsersTabProps {
  users: ManagedUser[]
  onToggleStatus: (userId: string) => void
  onAddUser: (newUser: Omit<ManagedUser, 'id' | 'joinedAt'>) => void
}

const ROLE_STYLES: Record<ManagedUserRole, { label: string; badge: string; icon: React.ElementType }> = {
  SUPER_ADMIN: {
    label: 'Super Admin',
    badge: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
    icon: Shield,
  },
  WAREHOUSE_MANAGER: {
    label: 'Manager',
    badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    icon: Package,
  },
  DRIVER: {
    label: 'Driver',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    icon: Truck,
  },
  CUSTOMER: {
    label: 'Customer',
    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
    icon: User,
  },
}

const UsersTab: React.FC<UsersTabProps> = ({ users, onToggleStatus, onAddUser }) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | ManagedUserRole>('ALL')
  const [modalOpen, setModalOpen] = useState(false)

  // Add User Modal Form State
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<ManagedUserRole>('WAREHOUSE_MANAGER')
  const [assignedHub, setAssignedHub] = useState(HUB_OPTIONS[0])
  const [status, setStatus] = useState<ManagedUserStatus>('Active')
  const [formError, setFormError] = useState('')

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return users.filter(u => {
      const matchesSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.assignedHub.toLowerCase().includes(q)
      const matchesRole = roleFilter === 'ALL' || u.role === roleFilter
      return matchesSearch && matchesRole
    })
  }, [users, searchQuery, roleFilter])

  const resetForm = () => {
    setName('')
    setEmail('')
    setRole('WAREHOUSE_MANAGER')
    setAssignedHub(HUB_OPTIONS[0])
    setStatus('Active')
    setFormError('')
  }

  const handleSubmitNewUser = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim()) {
      setFormError('Please provide both full name and email address.')
      return
    }
    if (!email.includes('@')) {
      setFormError('Please enter a valid email address.')
      return
    }
    onAddUser({
      name: name.trim(),
      email: email.trim(),
      role,
      assignedHub,
      status,
    })
    resetForm()
    setModalOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">User & Role Management</h2>
          <p className="text-sm text-slate-300 mt-0.5">
            Search accounts, assign regional hubs, and control active access across SFO roles.
          </p>
        </div>

        <button
          id="open-add-user-modal-btn"
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 transition-all active:scale-95"
        >
          <UserPlus className="w-4 h-4" />
          Add User
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="admin-user-search"
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, or hub…"
            className="w-full pl-10 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
          <select
            id="admin-role-filter"
            aria-label="Filter by role"
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value as 'ALL' | ManagedUserRole)}
            className="px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
          >
            <option value="ALL">All Roles ({users.length})</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="WAREHOUSE_MANAGER">Warehouse Manager</option>
            <option value="DRIVER">Driver</option>
            <option value="CUSTOMER">Customer</option>
          </select>
        </div>
      </div>

      {/* Mobile Card List (< md) */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filteredUsers.length === 0 ? (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-300">
            No matching users found for your current search or role filter.
          </div>
        ) : (
          filteredUsers.map(u => {
            const roleMeta = ROLE_STYLES[u.role]
            const RoleIcon = roleMeta.icon
            const isActive = u.status === 'Active'

            return (
              <div
                key={u.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{u.name}</p>
                      <p className="text-xs text-slate-300 truncate">{u.email}</p>
                    </div>
                  </div>
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex-shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-500/20 text-red-300 border border-red-500/40 flex-shrink-0">
                      <Ban className="w-3 h-3" />
                      Suspended
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${roleMeta.badge}`}
                    >
                      <RoleIcon className="w-3 h-3" />
                      {roleMeta.label}
                    </span>
                    <span className="text-xs text-slate-300">{u.assignedHub}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleStatus(u.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all active:scale-95 ${
                      isActive
                        ? 'bg-red-500/15 hover:bg-red-500/25 text-red-300 border-red-500/30'
                        : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    {isActive ? 'Suspend' : 'Activate'}
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Desktop / Tablet Data Table (>= md) */}
      <div className="hidden md:block bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/60">
                <th className="py-3.5 px-3 xl:px-4 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Name
                </th>
                <th className="py-3.5 px-3 xl:px-4 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Email
                </th>
                <th className="py-3.5 px-3 xl:px-4 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Role
                </th>
                <th className="py-3.5 px-3 xl:px-4 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Assigned Hub
                </th>
                <th className="py-3.5 px-3 xl:px-4 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Status
                </th>
                <th className="py-3.5 px-3 xl:px-4 text-xs font-semibold uppercase tracking-wider text-slate-300 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-300">
                    No matching users found for your current search or role filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(u => {
                  const roleMeta = ROLE_STYLES[u.role]
                  const RoleIcon = roleMeta.icon
                  const isActive = u.status === 'Active'

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3 xl:px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 xl:w-8 xl:h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs xl:text-sm font-semibold text-white whitespace-nowrap">{u.name}</p>
                            <p className="text-[11px] text-slate-400 whitespace-nowrap">Joined {u.joinedAt}</p>
                          </div>
                        </div>
                      </td>

                      <td
                        className="py-3 px-3 xl:px-4 text-xs xl:text-sm text-slate-200 max-w-[140px] xl:max-w-[200px] truncate"
                        title={u.email}
                      >
                        {u.email}
                      </td>

                      <td className="py-3 px-3 xl:px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 xl:px-2.5 xl:py-1 rounded-full text-[11px] xl:text-xs font-semibold border ${roleMeta.badge}`}
                        >
                          <RoleIcon className="w-3 h-3 xl:w-3.5 xl:h-3.5" />
                          {roleMeta.label}
                        </span>
                      </td>

                      <td
                        className="py-3 px-3 xl:px-4 text-xs xl:text-sm text-slate-200 max-w-[125px] xl:max-w-none truncate whitespace-nowrap"
                        title={u.assignedHub}
                      >
                        {u.assignedHub}
                      </td>

                      <td className="py-3 px-3 xl:px-4 whitespace-nowrap">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 xl:px-2.5 xl:py-1 rounded-full text-[11px] xl:text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            <CheckCircle2 className="w-3 h-3 xl:w-3.5 xl:h-3.5" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 xl:px-2.5 xl:py-1 rounded-full text-[11px] xl:text-xs font-semibold bg-red-500/20 text-red-300 border border-red-500/40">
                            <Ban className="w-3 h-3 xl:w-3.5 xl:h-3.5" />
                            Suspended
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 xl:px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleStatus(u.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 xl:px-3 xl:py-1.5 rounded-lg text-xs font-semibold border transition-all active:scale-95 ${
                            isActive
                              ? 'bg-red-500/15 hover:bg-red-500/25 text-red-300 border-red-500/30'
                              : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
                          }`}
                        >
                          {isActive ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-user-modal-title"
          onClick={() => {
            resetForm()
            setModalOpen(false)
          }}
        >
          <div
            className="relative z-[10000] w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden animate-fade-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-violet-600 to-indigo-600">
              <div className="flex items-center gap-2.5">
                <UserPlus className="w-5 h-5 text-white" />
                <h3 id="add-user-modal-title" className="text-base font-bold text-white">
                  Add New User
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  resetForm()
                  setModalOpen(false)
                }}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitNewUser} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-xs font-medium text-red-300">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="new-user-name" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Full Name
                </label>
                <input
                  id="new-user-name"
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g., Neha Kapoor"
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label htmlFor="new-user-email" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Email Address
                </label>
                <input
                  id="new-user-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="e.g., neha.kapoor@sfo.com"
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 outline-none focus:border-violet-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-user-role" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Role
                  </label>
                  <select
                    id="new-user-role"
                    value={role}
                    onChange={e => setRole(e.target.value as ManagedUserRole)}
                    className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white outline-none focus:border-violet-500"
                  >
                    <option value="WAREHOUSE_MANAGER">Warehouse Manager</option>
                    <option value="DRIVER">Driver</option>
                    <option value="CUSTOMER">Customer</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="new-user-status" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Initial Status
                  </label>
                  <select
                    id="new-user-status"
                    value={status}
                    onChange={e => setStatus(e.target.value as ManagedUserStatus)}
                    className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white outline-none focus:border-violet-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="new-user-hub" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Assigned Hub
                </label>
                <select
                  id="new-user-hub"
                  value={assignedHub}
                  onChange={e => setAssignedHub(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white outline-none focus:border-violet-500"
                >
                  {HUB_OPTIONS.map(hub => (
                    <option key={hub} value={hub}>
                      {hub}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetForm()
                    setModalOpen(false)
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  id="submit-add-user-btn"
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 transition-all"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default UsersTab
