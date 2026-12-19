import { useState, useEffect } from 'react'
import { ArrowRight, CheckCircle, Menu, X, ChevronRight, Github, Linkedin } from 'lucide-react'

const NAV = [
  { label: 'Features',     href: '#features'    },
  { label: 'How It Works', href: '#how-it-works' },
]

export default function HomePage({ onGetStarted }) {
  const [scrolled,   setScrolled]   = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50)
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">

      {/* ══════════════════════════════════════
          NAV
      ══════════════════════════════════════ */}
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 relative ${
        scrolled ? 'bg-white border-b border-gray-200 shadow-sm' : 'bg-white/80 backdrop-blur-lg'
      }`}>
        <div className="max-w-6xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">

          {/* Logo */}
          <a href="#" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center shrink-0">
              <span className="text-white font-display font-extrabold text-sm leading-none">BR</span>
            </div>
            <span className="font-display font-extrabold text-gray-900 text-lg tracking-tight">
              Blanket<span className="text-primary-600">Run</span>
            </span>
          </a>

          {/* Desktop nav — absolutely centred */}
          <nav className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
            {NAV.map(({ label, href }) => (
              <a key={label} href={href}
                className="font-sans text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors whitespace-nowrap">
                {label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onGetStarted}
              className="hidden sm:flex items-center gap-1.5 bg-primary-600 hover:bg-primary-700 text-white font-sans text-sm font-semibold px-5 py-2 rounded-lg transition-colors whitespace-nowrap"
            >
              Login <ArrowRight size={14} />
            </button>
            <button
              onClick={() => setMobileOpen(v => !v)}
              className="md:hidden text-gray-600 hover:text-gray-900 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-6 py-4 space-y-1 shadow-lg">
            {NAV.map(({ label, href }) => (
              <a key={label} href={href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between px-3 py-3 font-sans text-sm font-medium text-gray-700 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                {label} <ChevronRight size={15} className="text-gray-400" />
              </a>
            ))}
            <div className="pt-2 pb-1">
              <button
                onClick={onGetStarted}
                className="w-full bg-primary-600 hover:bg-primary-700 text-white font-sans font-semibold text-sm py-3 rounded-lg transition-colors">
                Login →
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ══════════════════════════════════════
          HERO
      ══════════════════════════════════════ */}
      <section className="pt-16 min-h-screen flex items-center bg-white">
        <div className="max-w-6xl mx-auto px-6 sm:px-10 py-20 w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

          {/* Text */}
          <div>
            <div className="inline-flex items-center gap-2 bg-primary-50 border border-primary-200 rounded-full px-4 py-1.5 mb-8">
              <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
              <span className="font-sans text-xs font-semibold text-primary-700">
                Hackathon MVP · Live Demo Ready
              </span>
            </div>

            <h1 className="font-display text-5xl sm:text-6xl font-extrabold text-gray-900 leading-[1.05] tracking-tight mb-6">
              Warm Homes.<br />
              <span className="text-primary-600">Zero Waste.</span><br />
              One Platform.
            </h1>

            <p className="font-sans text-lg text-gray-500 leading-relaxed mb-8 max-w-lg">
              Blanket Run connects donation centres, shelters and volunteers so every blanket and jacket reaches someone who needs it — tracked from collection to delivery.
            </p>

            <div className="flex flex-wrap gap-3 mb-10">
              <button
                onClick={onGetStarted}
                className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-sans font-bold text-sm px-7 py-3.5 rounded-xl transition-colors shadow-md shadow-primary-200"
              >
                Get Started Free <ArrowRight size={16} />
              </button>
              <a href="#how-it-works"
                className="flex items-center gap-2 border border-gray-300 hover:border-gray-400 text-gray-700 font-sans font-semibold text-sm px-7 py-3.5 rounded-xl transition-colors">
                See How It Works
              </a>
            </div>

            <div className="flex flex-wrap gap-5">
              {['No signup needed', 'Free for NGOs', 'Real-time tracking'].map(t => (
                <span key={t} className="flex items-center gap-1.5 font-sans text-xs text-gray-400 font-medium">
                  <CheckCircle size={14} className="text-primary-500" /> {t}
                </span>
              ))}
            </div>
          </div>

          {/* Dashboard mockup */}
          <div className="hidden lg:flex flex-col gap-4">
            <div className="bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden">
              <div className="bg-primary-600 px-5 py-3 flex items-center justify-between">
                <span className="font-display text-sm font-bold text-white">🧣 Blanket Run — Dashboard</span>
                <span className="flex items-center gap-1.5 font-sans text-xs text-primary-100">
                  <span className="w-1.5 h-1.5 bg-green-300 rounded-full animate-pulse" /> Live
                </span>
              </div>
              <div className="grid grid-cols-4 divide-x divide-gray-100 border-b border-gray-100">
                {[
                  { n: '365', l: 'Available', c: 'text-primary-600' },
                  { n: '12',  l: 'Shelters',  c: 'text-blue-600'   },
                  { n: '8',   l: 'Pickups',   c: 'text-violet-600' },
                  { n: '47',  l: 'Delivered', c: 'text-emerald-600'},
                ].map(s => (
                  <div key={s.l} className="px-4 py-4 text-center">
                    <p className={`font-display text-2xl font-extrabold ${s.c}`}>{s.n}</p>
                    <p className="font-sans text-xs text-gray-400 mt-0.5">{s.l}</p>
                  </div>
                ))}
              </div>
              <div className="px-5 py-4 space-y-3">
                <p className="font-sans text-[11px] font-bold text-gray-400 uppercase tracking-widest">Recent Activity</p>
                {[
                  { color: 'bg-primary-500', text: 'Vadodara Centre added 100 blankets',  time: '2m ago'  },
                  { color: 'bg-blue-500',    text: 'Hope Shelter — 20 items reserved',    time: '9m ago'  },
                  { color: 'bg-emerald-500', text: 'DEL003 marked as delivered',           time: '14m ago' },
                  { color: 'bg-yellow-500',  text: 'New allocation: 40 blankets → Surat', time: '21m ago' },
                ].map((a, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${a.color}`} />
                      <span className="font-sans text-xs text-gray-600">{a.text}</span>
                    </div>
                    <span className="font-sans text-[11px] text-gray-400 shrink-0 ml-4">{a.time}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-primary-50 border border-primary-100 rounded-xl p-4">
                <p className="font-sans text-xs font-semibold text-primary-600 uppercase tracking-wide mb-1">Top Shelter Need</p>
                <p className="font-display text-sm font-bold text-gray-900">New Dawn Centre</p>
                <p className="font-sans text-xs text-gray-500 mt-0.5">60 blankets outstanding · High</p>
              </div>
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                <p className="font-sans text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-1">Latest Delivery</p>
                <p className="font-display text-sm font-bold text-gray-900">DEL003 Complete</p>
                <p className="font-sans text-xs text-gray-500 mt-0.5">20 jackets · Hope Shelter</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════
          CTA
      ══════════════════════════════════════ */}
      <section className="py-24 px-6 sm:px-10 bg-gray-50 border-t border-gray-100">
        <div className="max-w-3xl mx-auto text-center">
          <p className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-primary-600 mb-4">
            Get Involved
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight mb-5">
            Ready to make<br className="hidden sm:block" /> an impact?
          </h2>
          <p className="font-sans text-lg text-gray-500 leading-relaxed mb-10 max-w-xl mx-auto">
            Join as an administrator to manage the platform, or as a volunteer to start delivering warmth today.
          </p>

          <button
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-sans font-bold text-base px-10 py-4 rounded-xl transition-colors shadow-lg shadow-primary-200 mb-12"
          >
            Get Started Now <ArrowRight size={18} />
          </button>


        </div>
      </section>

      {/* ══════════════════════════════════════
          FOOTER
      ══════════════════════════════════════ */}
      <footer className="bg-gray-900 px-6 sm:px-10 py-12">
        <div className="max-w-5xl mx-auto">

          {/* Top row — logo + nav + copyright */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 pb-8 border-b border-gray-800">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center">
                <span className="text-white font-display font-extrabold text-xs">BR</span>
              </div>
              <span className="font-display font-bold text-white text-sm">BlanketRun</span>
            </div>
            <div className="flex gap-7">
              {NAV.map(({ label, href }) => (
                <a key={label} href={href}
                  className="font-sans text-xs text-gray-400 hover:text-white transition-colors">
                  {label}
                </a>
              ))}
            </div>
            <p className="font-sans text-xs text-gray-500">
              Hackathon MVP · {new Date().getFullYear()}
            </p>
          </div>

          {/* Team row */}
          <div className="pt-8">
            <p className="font-sans text-xs font-bold uppercase tracking-[0.15em] text-gray-500 text-center mb-6">Built by</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {[
                { name: 'Shankar Soni',    role: 'Frontend',        github: 'https://github.com/Shankar-soni-2006/',          linkedin: 'https://www.linkedin.com/in/shankar-soni-82b246337/' },
                { name: 'Nishiraj Singh',  role: 'AWS & Backend',   github: 'https://github.com/Win-CLI-Winter-Hacks/blanket-run', linkedin: 'https://www.linkedin.com/in/nishiraj-singh-panwar/' },
                { name: 'Kunal Solanki',   role: 'Integration',     github: 'https://github.com/Win-CLI-Winter-Hacks/blanket-run', linkedin: 'https://www.linkedin.com/in/kunal-solanki-642220321/' },
              ].map(({ name, role, github, linkedin }) => (
                <div key={name} className="flex items-center justify-between bg-gray-800 rounded-xl px-4 py-3">
                  <div>
                    <p className="font-sans text-sm font-semibold text-white">{name}</p>
                    <p className="font-sans text-xs text-gray-400 mt-0.5">{role}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a href={github} target="_blank" rel="noopener noreferrer"
                      className="text-gray-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-gray-700">
                      <Github size={16} />
                    </a>
                    <a href={linkedin} target="_blank" rel="noopener noreferrer"
                      className="text-gray-400 hover:text-blue-400 transition-colors p-1.5 rounded-lg hover:bg-gray-700">
                      <Linkedin size={16} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </footer>

    </div>
  )
}
