import { useEffect, useRef } from 'react'
import { useScholarAccess } from './session'

// Only the window we just opened can request this in-memory session, once.
export function useApplicationTab(token) {
  const pending = useRef(new Map())
  useEffect(() => {
    const tabs = pending.current
    function ready(event) {
      if (event.origin !== location.origin || event.data !== 'scholar:ready')
        return
      const entry = tabs.get(event.source)
      if (!entry) return
      clearTimeout(entry.timer)
      tabs.delete(event.source)
      event.source.postMessage(
        { type: 'scholar:start', token, context: entry.context },
        location.origin,
      )
    }
    window.addEventListener('message', ready)
    return () => {
      window.removeEventListener('message', ready)
      tabs.forEach((entry) => clearTimeout(entry.timer))
      tabs.clear()
    }
  }, [token])
  return (path, context) => {
    const tab = window.open(path, '_blank')
    if (!tab) return false
    const timer = setTimeout(() => pending.current.delete(tab), 30000)
    pending.current.set(tab, { context, timer })
    return true
  }
}

export function useTabSession(receive) {
  const [, setToken] = useScholarAccess()
  useEffect(() => {
    const parent = window.opener
    if (!parent) return
    function start(event) {
      if (
        event.origin !== location.origin ||
        event.source !== parent ||
        event.data?.type !== 'scholar:start'
      )
        return
      window.removeEventListener('message', start)
      window.opener = null
      if (event.data.token) setToken(event.data.token)
      receive(event.data.context)
    }
    window.addEventListener('message', start)
    parent.postMessage('scholar:ready', location.origin)
    return () => window.removeEventListener('message', start)
  }, [])
}
