import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Package,
  Route,
  Shield,
  Truck,
  BarChart3,
  Menu,
  X,
  ArrowRight,
  Play,
  ChevronRight,
  Zap,
  Globe,
  Clock,
  CheckCircle2,
  Github,
  Twitter,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Search,
  Loader2,
} from 'lucide-react'
import { BackendOrder, extractApiErrorMessage, isNetworkError, ordersApi } from '../../services/api'

// ─── Navbar ───────────────────────────────────────────────────────────────────

const PublicNavbar: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200/60 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:shadow-blue-500/50 transition-all duration-300">
              <Package className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-800 tracking-tight">
              SFO
              <span className="text-blue-600">.</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            {['Home', 'Features', 'About Us', 'Contact'].map(item => (
              <a
                key={item}
                href={`#${item.toLowerCase().replace(' ', '-')}`}
                className="text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors duration-200"
              >
                {item}
              </a>
            ))}
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/login"
              className="px-5 py-2 text-sm font-semibold text-blue-600 border border-blue-200 hover:border-blue-400 hover:bg-blue-50 rounded-xl transition-all duration-200"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/25"
            >
              Get Started
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-slate-100 py-4 space-y-2 animate-fade-in">
            {['Home', 'Features', 'About Us', 'Contact'].map(item => (
              <a
                key={item}
                href={`#${item.toLowerCase().replace(' ', '-')}`}
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
              >
                {item}
              </a>
            ))}
            <div className="pt-2 flex flex-col gap-2 px-4">
              <Link
                to="/login"
                className="w-full py-2.5 text-sm font-semibold text-center text-blue-600 border border-blue-200 hover:bg-blue-50 rounded-xl transition-all"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="w-full py-2.5 text-sm font-semibold text-center text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all"
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

const HeroSection: React.FC = () => {
  const [trackCode, setTrackCode] = useState('')
  const [tracking, setTracking] = useState(false)
  const [trackedOrder, setTrackedOrder] = useState<BackendOrder | null>(null)
  const [trackError, setTrackError] = useState<string | null>(null)

  const handlePublicTrack = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = trackCode.trim()
    if (!code) return
    setTracking(true)
    setTrackError(null)
    setTrackedOrder(null)
    try {
      const order = await ordersApi.track(code)
      setTrackedOrder(order)
    } catch (err) {
      if (isNetworkError(err)) {
        if (code.toUpperCase().includes('1001') || code.toUpperCase().includes('8842')) {
          setTrackedOrder({
            id: 'demo-track-1',
            trackingCode: code.toUpperCase(),
            customerName: 'Priya Mehta',
            customerEmail: '',
            address: '14 Marine Drive, Colaba, Mumbai',
            latitude: 18.9067,
            longitude: 72.8147,
            weight: 18.5,
            volume: 0.24,
            value: 10500,
            penalty: 2200,
            dueBy: '12:30 PM',
            status: 'OUT_FOR_DELIVERY',
          })
        } else {
          setTrackError(`Demo Mode: try tracking code "SFO-TRK-1001".`)
        }
      } else {
        setTrackError(extractApiErrorMessage(err, `Order "${code}" not found.`))
      }
    } finally {
      setTracking(false)
    }
  }

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/60 pt-16"
    >
      {/* Animated grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:40px_40px] opacity-60" />
      
      {/* Gradient blobs */}
      <div className="absolute top-20 left-1/4 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-1/4 w-80 h-80 bg-indigo-400/15 rounded-full blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center py-20">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-200 rounded-full text-blue-700 text-sm font-medium mb-8 shadow-sm">
          <Zap className="w-3.5 h-3.5" />
          Enterprise Logistics Platform v2.0
          <ChevronRight className="w-3.5 h-3.5" />
        </div>

        {/* Headline */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-slate-900 tracking-tight mb-6 text-balance leading-tight">
          Optimize Your{' '}
          <span className="bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 bg-clip-text text-transparent">
            Logistics Engine
          </span>
        </h1>

        {/* Subtitle */}
        <p className="max-w-2xl mx-auto text-lg sm:text-xl text-slate-500 mb-10 leading-relaxed">
          Harness the power of{' '}
          <span className="text-slate-700 font-medium">dynamic route planning</span> and{' '}
          <span className="text-slate-700 font-medium">knapsack optimization</span> to maximize
          fleet utilization, cut delivery costs, and meet SLAs with precision.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/register"
            className="group flex items-center gap-2.5 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-2xl transition-all duration-300 shadow-xl shadow-blue-500/30 hover:shadow-blue-500/50 hover:-translate-y-0.5 text-base"
          >
            Get Started Free
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
          <button className="group flex items-center gap-2.5 px-8 py-4 bg-white hover:bg-slate-50 text-slate-700 font-semibold rounded-2xl transition-all duration-300 shadow-lg border border-slate-200 hover:border-slate-300 text-base">
            <div className="w-8 h-8 bg-blue-50 group-hover:bg-blue-100 rounded-xl flex items-center justify-center transition-colors">
              <Play className="w-3.5 h-3.5 text-blue-600 fill-blue-600" />
            </div>
            Watch Demo
          </button>
        </div>

        {/* Public Shipment Tracker */}
        <div className="mt-8 max-w-xl mx-auto">
          <form
            onSubmit={handlePublicTrack}
            className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-2xl shadow-lg shadow-slate-200/60"
          >
            <Search className="w-4 h-4 text-slate-400 ml-3 flex-shrink-0" />
            <input
              id="public-track-input"
              type="text"
              value={trackCode}
              onChange={e => setTrackCode(e.target.value)}
              placeholder="Track shipment (e.g., SFO-TRK-1001)…"
              className="flex-1 bg-transparent px-2 py-2 text-sm text-slate-800 placeholder-slate-400 outline-none"
            />
            <button
              id="public-track-btn"
              type="submit"
              disabled={tracking}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              {tracking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Track'}
            </button>
          </form>

          {trackError && (
            <p className="mt-2 text-xs font-medium text-red-600">{trackError}</p>
          )}
          {trackedOrder && (
            <div className="mt-3 p-3.5 bg-white border border-blue-200 rounded-2xl shadow-md text-left flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono font-bold text-blue-700">{trackedOrder.trackingCode}</p>
                <p className="text-sm font-semibold text-slate-800">{trackedOrder.address}</p>
                <p className="text-xs text-slate-500">ETA / Due: {trackedOrder.dueBy}</p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {trackedOrder.status.replace(/_/g, ' ')}
              </span>
            </div>
          )}
        </div>

        {/* Social Proof */}
        <div className="mt-16 flex flex-col sm:flex-row items-center justify-center gap-8 text-sm text-slate-500">
          {[
            { label: 'Orders Optimized Daily', value: '50,000+' },
            { label: 'Fleet Utilization', value: '94.2%' },
            { label: 'Delivery Success Rate', value: '99.1%' },
          ].map(stat => (
            <div key={stat.label} className="flex flex-col items-center gap-1">
              <span className="text-2xl font-bold text-slate-800">{stat.value}</span>
              <span className="text-slate-500">{stat.label}</span>
            </div>
          ))}
        </div>

        {/* Trusted by badge */}
        <p className="mt-10 text-xs font-semibold text-slate-400 uppercase tracking-widest">
          Trusted by logistics teams across industries
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-8 opacity-40">
          {['Delhivery', 'DTDC', 'BlueDart', 'Ecom Express', 'XpressBees'].map(brand => (
            <span key={brand} className="text-lg font-bold text-slate-500">
              {brand}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Features ─────────────────────────────────────────────────────────────────

const features = [
  {
    icon: Route,
    title: 'Dynamic Route Planning',
    desc: 'AI-powered route optimization using real-time traffic data and delivery windows. Reduce fuel costs by up to 30%.',
    color: 'blue',
    points: ['Multi-stop optimization', 'Real-time re-routing', 'Time window constraints'],
  },
  {
    icon: Shield,
    title: 'Role-Based Portals',
    desc: 'Secure, purpose-built dashboards for every stakeholder — from warehouse managers to drivers and customers.',
    color: 'indigo',
    points: ['RBAC with JWT tokens', 'Granular permissions', '4 role-specific UIs'],
  },
  {
    icon: Truck,
    title: 'Fleet Management',
    desc: 'Full visibility into your vehicle fleet with capacity planning powered by knapsack algorithm optimization.',
    color: 'sky',
    points: ['Capacity utilization', 'Driver assignment', 'Maintenance scheduling'],
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics',
    desc: 'Live KPI dashboards with Recharts visualizations. Track delivery performance, SLA breaches, and cost metrics.',
    color: 'violet',
    points: ['Live KPI tracking', 'Historical trends', 'Export to CSV/PDF'],
  },
]

const colorMap: Record<string, { bg: string; icon: string; border: string; badge: string }> = {
  blue: {
    bg: 'bg-blue-50',
    icon: 'text-blue-600',
    border: 'border-blue-100 hover:border-blue-300',
    badge: 'bg-blue-100 text-blue-700',
  },
  indigo: {
    bg: 'bg-indigo-50',
    icon: 'text-indigo-600',
    border: 'border-indigo-100 hover:border-indigo-300',
    badge: 'bg-indigo-100 text-indigo-700',
  },
  sky: {
    bg: 'bg-sky-50',
    icon: 'text-sky-600',
    border: 'border-sky-100 hover:border-sky-300',
    badge: 'bg-sky-100 text-sky-700',
  },
  violet: {
    bg: 'bg-violet-50',
    icon: 'text-violet-600',
    border: 'border-violet-100 hover:border-violet-300',
    badge: 'bg-violet-100 text-violet-700',
  },
}

const FeaturesSection: React.FC = () => {
  return (
    <section id="features" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-full text-blue-700 text-xs font-semibold mb-4 uppercase tracking-wider">
            Platform Features
          </div>
          <h2 className="text-4xl font-bold text-slate-900 mb-4">
            Everything you need to run{' '}
            <span className="text-blue-600">smart logistics</span>
          </h2>
          <p className="max-w-xl mx-auto text-lg text-slate-500">
            A complete fulfillment intelligence platform built for modern supply chains.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map(({ icon: Icon, title, desc, color, points }) => {
            const c = colorMap[color]
            return (
              <div
                key={title}
                className={`group relative p-6 bg-white border-2 ${c.border} rounded-2xl transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-default`}
              >
                <div className={`w-12 h-12 ${c.bg} rounded-xl flex items-center justify-center mb-5`}>
                  <Icon className={`w-6 h-6 ${c.icon}`} />
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">{title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed mb-5">{desc}</p>
                <ul className="space-y-1.5">
                  {points.map(pt => (
                    <li key={pt} className="flex items-center gap-2 text-xs text-slate-600">
                      <CheckCircle2 className={`w-3.5 h-3.5 ${c.icon} flex-shrink-0`} />
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ─── About / How It Works ─────────────────────────────────────────────────────

const AboutSection: React.FC = () => {
  const steps = [
    { icon: Globe, title: 'Connect', desc: 'Integrate your ERP, WMS, or upload orders via CSV.' },
    { icon: Zap, title: 'Optimize', desc: 'Our knapsack engine packs trucks and plans routes automatically.' },
    { icon: Truck, title: 'Dispatch', desc: 'Drivers receive optimal route cards on their mobile portal.' },
    { icon: Clock, title: 'Track', desc: 'Monitor deliveries live with real-time status updates.' },
  ]

  return (
    <section id="about-us" className="py-24 bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-full text-slate-600 text-xs font-semibold mb-4 uppercase tracking-wider">
            How It Works
          </div>
          <h2 className="text-4xl font-bold text-slate-900 mb-4">
            From order to doorstep in{' '}
            <span className="text-blue-600">4 simple steps</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map(({ icon: Icon, title, desc }, idx) => (
            <div key={title} className="text-center group">
              <div className="relative inline-flex">
                <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/30 group-hover:shadow-blue-500/50 group-hover:-translate-y-1 transition-all duration-300">
                  <Icon className="w-8 h-8 text-white" />
                </div>
                <span className="absolute -top-2 -right-2 w-6 h-6 bg-white border-2 border-blue-100 rounded-full text-xs font-bold text-blue-600 flex items-center justify-center shadow-sm">
                  {idx + 1}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">{title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Contact / CTA Banner ─────────────────────────────────────────────────────

const ContactSection: React.FC = () => {
  return (
    <section id="contact" className="py-24 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px]" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl" />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-4xl font-bold text-white mb-4">
          Ready to transform your supply chain?
        </h2>
        <p className="text-lg text-blue-100 mb-10 max-w-xl mx-auto">
          Join hundreds of logistics teams already using SFO to cut costs and boost delivery performance.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14">
          <Link
            to="/register"
            className="px-8 py-4 bg-white hover:bg-blue-50 text-blue-700 font-bold rounded-2xl transition-all duration-300 shadow-xl hover:shadow-2xl hover:-translate-y-0.5 text-base"
          >
            Start for Free Today
          </Link>
          <Link
            to="/login"
            className="px-8 py-4 bg-transparent hover:bg-white/10 text-white font-semibold border-2 border-white/30 hover:border-white/60 rounded-2xl transition-all duration-300 text-base"
          >
            Sign In to Dashboard
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 text-blue-100 text-sm">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4" />
            hello@smartfulfillment.io
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4" />
            +91 98765 43210
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            Bangalore, India
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Footer ───────────────────────────────────────────────────────────────────

const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-400 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                <Package className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold text-white">
                SFO<span className="text-blue-500">.</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed max-w-xs">
              Smart Fulfillment Optimizer — the enterprise-grade logistics intelligence platform
              for modern supply chains.
            </p>
            <div className="flex items-center gap-3 mt-5">
              {[Github, Twitter, Linkedin].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="w-8 h-8 bg-slate-800 hover:bg-blue-600 border border-slate-700 hover:border-blue-500 rounded-lg flex items-center justify-center transition-all duration-200"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              {['Dashboard', 'Route Planning', 'Fleet Management', 'Analytics', 'Integrations'].map(l => (
                <li key={l}>
                  <a href="#" className="hover:text-white transition-colors duration-200">{l}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Company</h4>
            <ul className="space-y-2.5 text-sm">
              {['About Us', 'Careers', 'Blog', 'Privacy Policy', 'Terms of Service'].map(l => (
                <li key={l}>
                  <a href="#" className="hover:text-white transition-colors duration-200">{l}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} Smart Fulfillment Optimizer. All rights reserved.
          </p>
          <p className="text-xs text-slate-500">
            Built with ♥ for enterprise logistics
          </p>
        </div>
      </div>
    </footer>
  )
}

// ─── Page Assembly ────────────────────────────────────────────────────────────

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white">
      <PublicNavbar />
      <HeroSection />
      <FeaturesSection />
      <AboutSection />
      <ContactSection />
      <Footer />
    </div>
  )
}

export default LandingPage
