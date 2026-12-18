import { createContext, useContext, useState, useEffect } from 'react'

const AppContext = createContext()

export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within AppProvider')
  }
  return context
}

export const useLanguage = () => {
  const context = useContext(AppContext)
  return context?.language === 'kn' ? 'kn' : 'en'
}

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [language, setLanguage] = useState('en') // 'en' or 'kn'
  const [theme, setTheme] = useState('light')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Load user from localStorage on mount
    const savedUser = localStorage.getItem('user')
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }

    const savedLanguage = localStorage.getItem('language')
    if (savedLanguage === 'en' || savedLanguage === 'kn') {
      setLanguage(savedLanguage)
    }
  }, [])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language
    }
  }, [language])

  const login = (userData) => {
    setUser(userData)
    localStorage.setItem('user', JSON.stringify(userData))
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('user')
    localStorage.removeItem('token')
  }

  const toggleLanguage = () => {
    const newLang = language === 'en' ? 'kn' : 'en'
    setLanguage(newLang)
    localStorage.setItem('language', newLang)
  }

  const value = {
    user,
    setUser,
    login,
    logout,
    language,
    setLanguage,
    toggleLanguage,
    theme,
    setTheme,
    loading,
    setLoading
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export default AppContext