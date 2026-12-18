import { Outlet, NavLink, Link, useLocation } from 'react-router-dom'
import {
  Home,
  GraduationCap,
  FileText,
  Building2,
  BriefcaseBusiness,
  Menu,
  X,
  Globe,
} from 'lucide-react'
import './shell.css'
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../../context/AppContext'
import VoiceChat from '../voice/VoiceChat'

const navItems = [
  { path: '/', labelEn: 'Home', labelKn: 'ಮುಖಪುಟ', icon: Home },
  {
    path: '/scholarship',
    labelEn: 'Scholarships',
    labelKn: 'ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು',
    icon: GraduationCap,
  },
  {
    path: '/certificates',
    labelEn: 'Certificates',
    labelKn: 'ಪ್ರಮಾಣಪತ್ರಗಳು',
    icon: FileText,
  },
  {
    path: '/schemes',
    labelEn: 'Schemes',
    labelKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    icon: Building2,
  },
  {
    path: '/jobs',
    labelEn: 'Government Jobs',
    labelKn: 'ಸರ್ಕಾರಿ ಉದ್ಯೋಗಗಳು',
    icon: BriefcaseBusiness,
  },
]

function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { language, toggleLanguage } = useApp()

  const kn = language === 'kn'
  const menu = useRef(null)
  const { pathname } = useLocation()
  useEffect(() => {
    setSidebarOpen(false)
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    if (!sidebarOpen) return
    function escape(e) {
      if (e.key === 'Escape') {
        setSidebarOpen(false)
        menu.current?.focus()
      }
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [sidebarOpen])
  return (
    <div className="ns-app" lang={kn ? 'kn' : 'en'}>
      <a className="sr-only focus:not-sr-only" href="#main-content">
        {kn ? 'ವಿಷಯಕ್ಕೆ ಹೋಗಿ' : 'Skip to content'}
      </a>
      <header className="ns-header">
        <div className="ns-bar">
          <Link
            to="/"
            className="ns-brand"
            onClick={() => setSidebarOpen(false)}
          >
            <img src="/seva.svg" width="39" height="39" alt="" />
            <span>
              Nagarika<b>Seva</b>
            </span>
          </Link>
          <nav
            id="services-nav"
            aria-label={kn ? 'ಮುಖ್ಯ ಮೆನು' : 'Main navigation'}
            className={sidebarOpen ? 'ns-links expanded' : 'ns-links'}
          >
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon size={18} />
                {kn ? item.labelKn : item.labelEn}
              </NavLink>
            ))}
          </nav>
          <button
            className="ns-language"
            onClick={toggleLanguage}
            title={kn ? 'Switch to English' : 'Switch to Kannada (ಕನ್ನಡ)'}
          >
            <Globe size={17} />
            {kn ? 'English' : 'ಕನ್ನಡ'}
          </button>
          <button
            className="ns-menu"
            ref={menu}
            aria-label={kn ? 'ಮೆನು' : 'Menu'}
            aria-expanded={sidebarOpen}
            aria-controls="services-nav"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {sidebarOpen && (
        <div className="ns-shade" onClick={() => setSidebarOpen(false)} />
      )}
      <main id="main-content" className="ns-main">
        <Outlet />
      </main>
      <VoiceChat floating />
    </div>
  )
}

export default Layout
