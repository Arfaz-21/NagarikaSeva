import { Outlet, NavLink } from 'react-router-dom'
import {
  Home,
  GraduationCap,
  FileText,
  Building2,
  BriefcaseBusiness,
  Menu,
  X,
  Globe
} from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import VoiceChat from '../voice/VoiceChat'

const navItems = [
  { path: '/', labelEn: 'Home', labelKn: 'ಮುಖಪುಟ', icon: Home },
  { path: '/scholarship', labelEn: 'Scholarships', labelKn: 'ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು', icon: GraduationCap },
  { path: '/certificates', labelEn: 'Certificates', labelKn: 'ಪ್ರಮಾಣಪತ್ರಗಳು', icon: FileText },
  { path: '/schemes', labelEn: 'Gov Schemes', labelKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು', icon: Building2 },
  { path: '/jobs', labelEn: 'Government Job', labelKn: 'ಸರ್ಕಾರಿ ಉದ್ಯೋಗಗಳು', icon: BriefcaseBusiness },
]

function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { language, toggleLanguage } = useApp()

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">NS</span>
            </div>
            <span className="font-semibold text-lg text-gray-800">NagarikaSeva</span>
          </div>
          <button
            className="lg:hidden text-gray-500 hover:text-gray-700"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 border-l-4 border-primary-600'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              {language === 'kn' ? item.labelKn : item.labelEn}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <div className="text-xs text-gray-500 text-center">
            <p>ನಾಗರಿಕ ಸೇವೆ</p>
            <p className="mt-1">
              {language === 'kn' ? 'ನಾಗರಿಕ ಸೇವಾ ವೇದಿಕೆ' : 'Citizen Services Platform'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="min-w-0 flex-1 lg:ml-64">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
          <button
            className="lg:hidden text-gray-500 hover:text-gray-700"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="flex-1 lg:flex-none">
            <h1 className="text-lg font-semibold text-gray-800 hidden lg:block">
              {language === 'kn' ? 'ನಾಗರಿಕ ಸೇವೆ ವೇದಿಕೆ' : 'NagarikaSeva Platform'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {/* Language Toggle */}
            <button
              type="button"
              onClick={toggleLanguage}
              title={language === 'en' ? 'Switch to Kannada (ಕನ್ನಡ)' : 'Switch to English'}
              className="flex items-center gap-2 px-3.5 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Globe className="w-4 h-4 text-primary-600" />
              <span>{language === 'en' ? 'English' : 'ಕನ್ನಡ'}</span>
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6">
          <Outlet />
        </main>
      </div>

      {/* Floating SevaMitra Voice Assistant */}
      <VoiceChat floating />
    </div>
  )
}

export default Layout