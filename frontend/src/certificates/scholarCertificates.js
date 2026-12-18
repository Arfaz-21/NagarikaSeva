import { useEffect, useState } from 'react'
import { api, useScholarAccess } from '../features/scholar/session'

const guides = new Map([
  ['Income', 'Income Certificate'],
  ['Category', 'Caste Certificate'],
  ['EWS', 'EWS Certificate'],
])

export function certificateGuide(kind) {
  const name = guides.get(kind)
  return name ? '/certificates?doc=' + encodeURIComponent(name) : null
}

export function scholarCertificates(snapshot) {
  const alerts = new Set(snapshot.renewals || [])
  return Object.entries(snapshot.docs || {}).flatMap(([kind, doc]) => {
    const info = doc.expiry
    if (doc.status !== 'Available' || !info?.expires ||
        (kind === 'Category' && info.permanent_caste)) return []
    const guide = certificateGuide(kind)
    return [{
      kind,
      name: guides.get(kind) || kind,
      href: guide || '/scholarship/workspace?review=' + encodeURIComponent(kind),
      expires: info.expires,
      status: info.status,
      alert: alerts.has(kind) && ['Expired', 'Expiring soon'].includes(info.status),
    }]
  }).sort((a, b) => a.expires.localeCompare(b.expires))
}

export function useScholarCertificates() {
  const [token, setToken] = useScholarAccess()
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (!token) {
      setResult(null)
      return
    }
    let controller, timer
    async function load() {
      clearTimeout(timer)
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      try {
        const { data } = await api.get('/snapshot', {
          headers: { Authorization: 'Bearer ' + token },
          params: { include_demo: false },
          signal,
          timeout: 12000,
        })
        if (signal.aborted) return
        setResult({ token, items: scholarCertificates(data), state: 'ready' })
        const midnight = Date.parse(data.today + 'T00:00:00+05:30') + 86400000
        if (Number.isFinite(midnight)) timer = setTimeout(load, Math.max(60000, midnight - Date.now() + 1000))
      } catch (error) {
        if (signal.aborted) return
        if (error.response?.status === 401) setToken('')
        setResult({ token, items: [], state: 'unavailable' })
      }
    }
    load()
    window.addEventListener('focus', load)
    return () => {
      clearTimeout(timer)
      controller.abort()
      window.removeEventListener('focus', load)
    }
  }, [token, setToken])
  if (!token) return { items: [], state: 'guest' }
  if (result?.token !== token) return { items: [], state: 'loading' }
  return { items: result.items, state: result.state }
}
