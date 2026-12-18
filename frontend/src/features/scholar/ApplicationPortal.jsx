import { useState } from 'react'
import { useParams } from 'react-router-dom'
import ScholarEase from '../../pages/ScholarEase'
import { useTabSession } from './applicationTab'

export function ApplicationPortal() {
  const { id } = useParams()
  const [context, setContext] = useState({})
  useTabSession(setContext)
  return (
    <main className="min-h-screen bg-slate-50 px-3 py-4 sm:px-8">
      <ScholarEase
        key={String(context.demo)}
        portal={{ id, demo: context.demo }}
      />
    </main>
  )
}
