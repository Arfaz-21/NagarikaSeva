import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

const WebsiteContext = createContext(null)

const PAGE_SECTION_MAP = {
  '/': 'home',
  '/scholarship': 'scholarships',
  '/certificates': 'certificates',
  '/schemes': 'schemes',
}

export function useWebsiteContext() {
  const ctx = useContext(WebsiteContext)
  if (!ctx) {
    throw new Error('useWebsiteContext must be used within WebsiteProvider')
  }
  return ctx
}

export function WebsiteProvider({ children }) {
  const location = useLocation()
  const [contextState, setContextState] = useState({
    page: location.pathname || '/',
    section: PAGE_SECTION_MAP[location.pathname] || 'home',
    selectedScholarship: null,
    selectedCertificate: null,
    activeForm: null,
    currentField: null,
    currentFieldLabel: null,
    searchFilters: null,
    lastActionResult: null,
  })
  const [activeActionCard, setActiveActionCard] = useState(null)
  const latestRef = useRef(contextState)

  useEffect(() => {
    const nextPage = location.pathname || '/'
    const nextSection = PAGE_SECTION_MAP[nextPage] || 'home'
    setContextState((prev) => {
      const updated = {
        ...prev,
        page: nextPage,
        section: nextSection,
        // Clear transient form/field context when leaving a page
        activeForm: prev.page === nextPage ? prev.activeForm : null,
        currentField: prev.page === nextPage ? prev.currentField : null,
        currentFieldLabel: prev.page === nextPage ? prev.currentFieldLabel : null,
      }
      latestRef.current = updated
      return updated
    })
  }, [location.pathname])

  const syncContext = useCallback((partial) => {
    if (!partial || typeof partial !== 'object') return
    setContextState((prev) => {
      const updated = { ...prev, ...partial }
      latestRef.current = updated
      return updated
    })
  }, [])

  const getContextPayload = useCallback(() => {
    const snap = latestRef.current
    const payload = {
      page: snap.page,
      section: snap.section,
    }
    if (snap.selectedScholarship) payload.selectedScholarship = snap.selectedScholarship
    if (snap.selectedCertificate) payload.selectedCertificate = snap.selectedCertificate
    if (snap.activeForm) payload.activeForm = snap.activeForm
    if (snap.currentField) payload.currentField = snap.currentField
    if (snap.currentFieldLabel) payload.currentFieldLabel = snap.currentFieldLabel
    if (snap.searchFilters) payload.searchFilters = snap.searchFilters
    if (snap.lastActionResult) payload.lastActionResult = snap.lastActionResult
    return payload
  }, [])

  const dismissActionCard = useCallback(() => {
    setActiveActionCard(null)
  }, [])

  return (
    <WebsiteContext.Provider
      value={{
        contextState,
        syncContext,
        getContextPayload,
        activeActionCard,
        setActiveActionCard,
        dismissActionCard,
      }}
    >
      {children}
    </WebsiteContext.Provider>
  )
}
