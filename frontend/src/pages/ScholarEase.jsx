import { Renewals } from '../features/scholar/Expiry'
import { useState, useEffect, useRef } from 'react'
import { GraduationCap } from 'lucide-react'
import { Session, api } from '../features/scholar/session'
import { WorkspaceNav } from '../features/scholar/WorkspaceNav'
import { Overview } from '../features/scholar/Overview'
import { Documents } from '../features/scholar/Documents'
import { Profile } from '../features/scholar/Profile'
import { Discover, Details } from '../features/scholar/Awards'
import { Admin } from '../features/scholar/Admin'
import Spinner from '../components/common/Spinner'
import { Conflicts } from '../features/scholar/Conflicts'
import './scholar.css'
import '../features/scholar/expiry.css'
import '../features/scholar/details.css'
import '../features/scholar/autofill.css'
import '../features/scholar/navigation.css'

export default function ScholarEase({
  intent,
  guest,
  forget,
  back,
  vault,
  onResults,
  renderFinder,
} = {}) {
  const draftDirty = useRef(false)
  function canLeaveDraft() {
    return (
      !draftDirty.current ||
      window.confirm('Leave this draft without saving your changes?')
    )
  }
  const [detailStep, setDetailStep] = useState(0)
  const [returnPage, setReturnPage] = useState('Discover')
  const [offer, setOffer] = useState(false)
  const reviewed = useRef(new Set())
  useEffect(() => {
    reviewed.current.clear()
  }, [guest])
  function finishImportReview() {
    reviewed.current.add(intent)
    setOffer(false)
  }
  const [examples, showExamples] = useState(false)
  const [token, setToken] = useState('')
  const [data, setData] = useState()
  const [page, go] = useState('Overview')
  const [notice, tell] = useState('')
  const [busy, setBusy] = useState(false)
  const [kind, choose] = useState('Auto')
  const [id, select] = useState('')
  const [register, setRegister] = useState(false)
  const [progress, setProgress] = useState(null)
  const auth = (t) => ({ Authorization: 'Bearer ' + t })
  function clear() {
    setOffer(false)
    if (token) forget?.()
    showExamples(false)
    setRegister(false)
    setData(null)
    setToken('')
    select('')
    choose('Auto')
    go('Overview')
  }
  async function run(job) {
    setBusy(true)
    tell('')
    try {
      return await job()
    } catch (e) {
      if (e.response?.status === 401) clear()
      tell(
        e.response?.data?.detail ||
          'Could not reach ScholarEase. Check the API connection and retry.',
      )
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }
  async function refresh(t = token, demo = examples) {
    const { data: s } = await api.get('/snapshot', {
      headers: auth(t),
      params: { include_demo: demo },
    })
    setData(s)
    return s
  }
  function beginApplication(s) {
    const target = s.awards.find((a) => a.id === intent && !a.demo)
    if (
      target &&
      (target.guidance ||
        (target.opens <= s.today && s.today <= target.deadline))
    ) {
      setDetailStep(0)
      setReturnPage('Discover')
      select(intent)
      setOffer(!reviewed.current.has(intent))
      go('Details')
      return
    }
    tell(
      'This listing is unavailable or its window changed. Browse current opportunities.',
    )
    go('Discover')
  }
  const browsing = !!renderFinder
  useEffect(() => {
    // A student can open another listing without a second sign-in.
    if (browsing || !data || data.admin) return
    tell('')
    if (intent) beginApplication(data)
    else if (vault) {
      select('')
      choose('Auto')
      go('Documents')
    }
  }, [browsing, intent, vault])
  useEffect(() => {
    if (!browsing && window.scrollY) window.scrollTo(0, 0)
  }, [browsing, page, intent])
  function sign(e) {
    e.preventDefault()
    const credentials = Object.fromEntries(new FormData(e.target))
    run(async () => {
      const { data: r } = await api.post(
        register ? '/register' : '/login',
        credentials,
      )
      const s = await refresh(r.token)
      setToken(r.token)
      if (s.admin) forget?.()
      if (intent && !s.admin) return beginApplication(s)
      go(s.admin ? 'Catalogue' : s.onboard && !vault ? 'Overview' : 'Documents')
    })
  }
  function change(method, url, body, next, message = 'Changes saved') {
    return run(async () => {
      const response = await api.request({
        method,
        url,
        data: body,
        headers: auth(token),
        params: { rev: data.rev },
        onUploadProgress:
          url === '/documents'
            ? (e) =>
                setProgress(
                  Math.floor((e.loaded * 100) / (e.total || e.loaded)),
                )
            : undefined,
      })
      if (['/logout', '/account'].includes(url)) {
        clear()
        tell(message)
        return
      }
      await refresh()
      if (url.startsWith('/finder/resume/')) {
        finishImportReview()
      }
      if (url === '/documents' && method === 'post') choose(response.data.kind)
      if (next) go(next)
      tell(message)
      return true
    })
  }
  useEffect(() => {
    if (!token) return
    const timer = setTimeout(() => {
      clear()
      tell('Session expired. Sign in again.')
    }, 3600000)
    return () => clearTimeout(timer)
  }, [token])
  // Keep an open workspace current across midnight in India. Do not overwrite
  // a student's unsaved review with another tab's revision.
  useEffect(() => {
    if (!token || !data?.today) return
    const controller = new AbortController()
    const update = async () => {
      try {
        const result = await api.get('/snapshot', {
          headers: auth(token),
          params: { include_demo: examples },
          signal: controller.signal,
        })
        if (!controller.signal.aborted && result.data.rev === data.rev)
          setData((current) => (current === data ? result.data : current))
      } catch {
        if (!controller.signal.aborted)
          tell('Could not update reminders. Refresh to check today’s dates.')
      }
    }
    const midnight = Date.parse(data.today + 'T00:00:00+05:30') + 86400000
    const timer = setTimeout(
      update,
      Math.max(midnight - Date.now() + 1000, 60000),
    )
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [token, data, examples])
  const award = data?.awards.find((a) => a.id === id)
  const alertCount = (data?.alerts?.length || 0) + (data?.renewals?.length || 0)
  const inDetails = !!award && ['Details', 'Form', 'Preview'].includes(page)
  const importing =
    offer && page === 'Details' && detailStep === 0 && award?.id === intent
  function details(a, apply = false) {
    setDetailStep(apply && a.missing ? 2 : 0)
    setReturnPage(
      ['Overview', 'Discover', 'Saved', 'Tracker'].includes(page)
        ? page
        : 'Discover',
    )
    select(a.id)
    go(apply && !a.missing ? 'Form' : 'Details')
  }
  function work(a, body, next) {
    return change('put', '/work/' + a.id, body, next)
  }
  const value = {
    draftDirty,
    detailStep,
    setDetailStep,
    returnPage,
    hasResults: !!onResults,
    data,
    page,
    go,
    kind,
    choose,
    award,
    change,
    work,
    details,
    run,
    tell,
    headers: auth(token),
    progress,
  }
  if (renderFinder) return renderFinder(!!data)
  function navigateWorkspace(next) {
    if (!canLeaveDraft()) return
    tell('')
    if (['Overview', 'Discover', 'Saved', 'Tracker'].includes(next)) select('')
    go(next)
  }
  function signOut() {
    if (canLeaveDraft()) change('post', '/logout', null, null, 'Signed out')
  }
  return (
    <Session.Provider value={value}>
      <div
        className={
          inDetails
            ? 'ease sd-workspace mx-auto max-w-6xl'
            : 'ease mx-auto max-w-6xl'
        }
      >
        {data && !data.admin ? (
          <WorkspaceNav
            alerts={alertCount}
            busy={busy}
            navigate={navigateWorkspace}
            returnToFinder={
              back && (() => canLeaveDraft() && (onResults || back)())
            }
            refresh={() => run(() => refresh())}
            signOut={signOut}
          />
        ) : (
          <header className="flex items-center gap-3 flex-wrap mb-5">
            <GraduationCap size={30} className="text-teal-700" />
            <h1 className="text-xl font-bold mr-auto">ScholarEase</h1>
            {data && (
              <>
                <button disabled={busy} onClick={() => run(() => refresh())}>
                  Refresh
                </button>
                <button disabled={busy} onClick={signOut}>
                  Sign out
                </button>
              </>
            )}
          </header>
        )}
        {notice && (
          <div
            role="status"
            className="sticky top-16 z-10 p-3 bg-amber-50 text-amber-950 border rounded-lg mb-4"
          >
            {notice} <button onClick={() => tell('')}>Dismiss</button>
          </div>
        )}
        {busy && (
          <div role="status" className="flex gap-3 mb-3">
            <Spinner size="sm" />
            {progress === null
              ? 'Loading…'
              : progress < 100
                ? 'Uploading ' + progress + '%'
                : 'Processing locally…'}
          </div>
        )}
        {!data && back && (
          <button disabled={busy} onClick={back}>
            Back to finder
          </button>
        )}
        <fieldset disabled={busy} className="min-w-0">
          {!data ? (
            <form
              onSubmit={sign}
              className="panel max-w-md mx-auto mt-10 grid gap-4"
            >
              <h2>{register ? 'Create a student account' : 'Welcome back'}</h2>
              {intent && (
                <p>
                  Sign in to continue with the selected scholarship. You can
                  review your answers before saving them.
                </p>
              )}
              <p>
                Use fictional information and synthetic documents only. Your
                session lasts one hour. Sign in again after refreshing the
                browser.
              </p>
              <label>
                Username
                <input
                  name="username"
                  minLength={3}
                  maxLength={48}
                  pattern="[a-zA-Z0-9_.\-]+"
                  required
                  autoComplete="username"
                />
              </label>
              <label>
                Password · 12 or more characters
                <input
                  type="password"
                  minLength={12}
                  maxLength={128}
                  required
                  name="password"
                  autoComplete={register ? 'new-password' : 'current-password'}
                />
              </label>
              <button className="primary">
                {register ? 'Register' : 'Sign in'}
              </button>
              <button type="button" onClick={() => setRegister(!register)}>
                {register ? 'Use existing account' : 'Create account'}
              </button>
            </form>
          ) : data.admin ? (
            <Admin />
          ) : (
            <>
              {['Overview', 'Discover', 'Saved', 'Tracker'].includes(page) && (
                <div className="row mb-4">
                  <strong>
                    {examples
                      ? 'Includes fictional examples'
                      : 'Real scholarships'}
                  </strong>
                  <button
                    onClick={() =>
                      run(async () => {
                        await refresh(token, !examples)
                        showExamples(!examples)
                        select('')
                      })
                    }
                  >
                    {examples ? 'Hide demos' : 'Include demos'}
                  </button>
                </div>
              )}
              {['Overview', 'Documents', 'Verify'].includes(page) && (
                <Conflicts conflicts={data.conflicts} />
              )}
              {page === 'Overview' && <Overview />}
              {page === 'Documents' && <Documents />}
              {page === 'Verify' && <Profile key={kind + data.rev} document />}
              {['Profile', 'AwardProfile', 'DraftProfile'].includes(page) && (
                <Profile
                  key={data.rev}
                  fromAward={page !== 'Profile' && !!award}
                  fromDraft={page === 'DraftProfile' && !!award}
                />
              )}
              {['Saved', 'Discover', 'Tracker'].includes(page) && (
                <Discover key={page} />
              )}
              {inDetails && (
                <Details
                  key={award.id}
                  offer={
                    importing && (
                      <section className="panel mb-4">
                        <h2>Continue with {award.name}</h2>
                        <p>
                          Save this listing and fill only empty profile fields.
                          Existing answers stay unchanged. Your income range is
                          never saved as an exact income.
                        </p>
                        <ul className="my-3">
                          {[
                            'level',
                            'year',
                            'course',
                            'category',
                            'gender',
                            'income',
                          ]
                            .filter(
                              (k) => guest?.[k] != null && guest[k] !== 'Other',
                            )
                            .map((k) => (
                              <li key={k}>
                                {k} · {guest[k]}{' '}
                                {data.profile[k] != null &&
                                  ' (keeping ' + data.profile[k] + ')'}
                              </li>
                            ))}
                          {Object.entries(award.questions).map(([key, q]) => {
                            if (
                              award.answer_fields?.[key] ||
                              (key === 'degree' &&
                                guest?.level &&
                                guest.level !== 'Other') ||
                              (key === 'girl' && guest?.gender)
                            )
                              return null
                            const answer =
                              key === 'domicile'
                                ? guest?.domicile
                                : guest?.responses?.[intent + '/' + key]
                            return answer === undefined ? null : (
                              <li key={key}>
                                {q} · {answer ? 'Yes' : 'No'}
                              </li>
                            )
                          })}
                        </ul>
                        <div className="row">
                          <button
                            className="primary"
                            onClick={() =>
                              change(
                                'post',
                                '/finder/resume/' + intent,
                                guest || {},
                                'Details',
                                'Saved. Check your updated eligibility and documents.',
                              )
                            }
                          >
                            Confirm and save
                          </button>
                          <button onClick={finishImportReview}>
                            Continue without importing
                          </button>
                        </div>
                      </section>
                    )
                  }
                />
              )}
              {page === 'Alerts' && (
                <>
                  <Renewals />
                  {(!alertCount || data.alerts.length > 0) && (
                    <section className="panel">
                      <h2>Notifications</h2>
                      {data.alerts.length
                        ? data.alerts.map((s, i) => (
                            <p className="py-3 border-b" key={i}>
                              {s}
                            </p>
                          ))
                        : 'You’re all caught up.'}
                    </section>
                  )}
                </>
              )}
            </>
          )}
        </fieldset>
      </div>
    </Session.Provider>
  )
}
