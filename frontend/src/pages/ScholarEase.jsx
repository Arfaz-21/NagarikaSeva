import { Renewals } from '../features/scholar/Expiry'
import { useState, useEffect, useRef } from 'react'
import { GraduationCap } from 'lucide-react'
import { Session, api, useScholarAccess } from '../features/scholar/session'
import { WorkspaceNav } from '../features/scholar/WorkspaceNav'
import { useApplicationTab } from '../features/scholar/applicationTab'
import { Documents } from '../features/scholar/Documents'
import { useCopy } from '../features/scholar/documentChecklist'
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
  portal,
  intent,
  guest,
  forget,
  back,
  vault,
  review,
  onResults,
  renderFinder,
} = {}) {
  const draftDirty = useRef(false)
  const t = useCopy()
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
  const examples = !!portal?.demo
  const [token, setToken] = useScholarAccess()
  const [data, setData] = useState()
  const [eligibilityFilter, setEligibilityFilter] = useState(null)
  const [page, go] = useState('Discover')
  const [notice, tell] = useState('')
  const [busy, setBusy] = useState(false)
  const [kind, choose] = useState('Auto')
  const [uploadTarget, setUploadTarget] = useState('')
  const [id, select] = useState('')
  const [register, setRegister] = useState(false)
  const [progress, setProgress] = useState(null)
  const auth = (t) => ({ Authorization: 'Bearer ' + t })
  function clear() {
    setOffer(false)
    if (token) forget?.()
    setEligibilityFilter(null)
    setRegister(false)
    setData(null)
    setToken('')
    select('')
    choose('Auto')
    setUploadTarget('')
    go('Discover')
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
  function snapshot(t, demo = false, signal) {
    return api.get('/snapshot', {
      headers: auth(t),
      params: { include_demo: demo },
      signal,
      timeout: 12000,
    })
  }
  async function refresh() {
    const { data: current } = await snapshot(token, examples)
    setData(current)
    return current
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
  function enterWorkspace(s) {
    if (portal && !s.admin) {
      const target = s.awards.find((a) => a.id === portal.id)
      if (target && !s.submissions?.[target.id]) {
        select(target.id)
        go(target.fields.length ? 'Form' : 'Details')
        return
      }
      tell('This scholarship is unavailable or already submitted.')
    }
    if (s.admin) forget?.()
    if (!s.admin && review && s.docs?.[review]?.status === 'Available') {
      choose(review)
      go('Verify')
      return
    }
    if (intent && !s.admin) return beginApplication(s)
    go(s.admin ? 'Catalogue' : vault ? 'Documents' : 'Discover')
  }
  function sign(e) {
    e.preventDefault()
    const credentials = Object.fromEntries(new FormData(e.target))
    run(async () => {
      const { data: r } = await api.post(
        register ? '/register' : '/login',
        credentials,
      )
      const { data: s } = await snapshot(r.token, examples)
      setToken(r.token)
      setData(s)
      enterWorkspace(s)
    })
  }
  function change(
    method,
    url,
    body,
    next,
    message = t('Changes saved', 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ'),
  ) {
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
      if (typeof BroadcastChannel !== 'undefined') {
        const updates = new BroadcastChannel('scholar-workspace')
        updates.postMessage('refresh')
        updates.close()
      }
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
    if (!token) {
      if (data) {
        clear()
        forget?.()
        tell('Session expired. Sign in again.')
      }
      return
    }
    if (data) return
    // Returning from a certificate guide loads the current account, never cached files.
    const controller = new AbortController()
    snapshot(token, examples, controller.signal)
      .then(({ data: snapshot }) => {
        if (controller.signal.aborted) return
        setData(snapshot)
        enterWorkspace(snapshot)
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        clear()
        tell(
          err.response?.status === 401
            ? 'Session expired. Sign in again.'
            : 'Could not reach ScholarEase. Please sign in again.',
        )
      })
    return () => controller.abort()
  }, [token, !!data, intent, vault, review])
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
  const openTab = useApplicationTab(token)
  useEffect(() => {
    if (
      !token ||
      !data ||
      busy ||
      ![
        'Discover',
        'Saved',
        'Tracker',
        'Documents',
        'Details',
        'Form',
        'Preview',
      ].includes(page) ||
      browsing
    )
      return
    const request = new AbortController()
    function sync() {
      snapshot(token, examples, request.signal)
        .then(({ data: latest }) => {
          if (request.signal.aborted || latest.rev === data.rev) return
          const updated = latest.awards.find((a) => a.id === id)
          if (inDetails && !updated) {
            tell(
              'This scholarship is no longer available. Return to Scholarships.',
            )
            return
          }
          if (
            page === 'Form' &&
            draftDirty.current &&
            JSON.stringify(updated.work.draft) !==
              JSON.stringify(award.work.draft)
          ) {
            tell(
              'The saved draft changed in another tab. Review the saved version before continuing.',
            )
            return
          }
          if (
            page === 'Preview' &&
            (!updated.work.draft ||
              updated.fields.some((f) => !f.valid || f.conflict))
          ) {
            go('Form')
            tell(
              'Your documents or profile changed. Review the application before previewing again.',
            )
          }
          setData(latest)
        })
        .catch((error) => {
          if (request.signal.aborted) return
          if (error.response?.status === 401) clear()
          tell('Could not refresh your scholarships. Refresh to try again.')
        })
    }
    const updates =
      typeof BroadcastChannel === 'undefined'
        ? null
        : new BroadcastChannel('scholar-workspace')
    updates?.addEventListener('message', sync)
    window.addEventListener('focus', sync)
    return () => {
      updates?.close()
      request.abort()
      window.removeEventListener('focus', sync)
    }
  }, [token, data, busy, page, examples, browsing, id])
  function details(a, apply = false, step = 0) {
    if (apply) {
      if (
        !openTab('/scholarship/portal/' + encodeURIComponent(a.id), {
          demo: a.demo,
        })
      )
        tell('Allow new tabs for ScholarEase and try again.')
      return
    }
    setDetailStep(step)
    setReturnPage(
      ['Discover', 'Saved', 'Tracker'].includes(page) ? page : 'Discover',
    )
    select(a.id)
    go('Details')
  }
  function work(a, body, next) {
    return change('put', '/work/' + a.id, body, next)
  }
  const value = {
    eligibilityFilter,
    setEligibilityFilter,
    busy,
    notice,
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
    uploadTarget,
    setUploadTarget,
    award,
    change,
    work,
    details,
    run,
    tell,
    headers: auth(token),
    progress,
  }
  if (token && !data) return <Spinner />
  if (renderFinder && data && !data.admin) return renderFinder(true, openTab)
  function navigateWorkspace(next) {
    if (!canLeaveDraft()) return
    tell('')
    if (['Discover', 'Saved', 'Tracker', 'Alerts'].includes(next)) select('')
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
        {portal && inDetails ? (
          <header className="flex items-center gap-2 text-teal-800 font-bold py-4">
            <GraduationCap /> ScholarEase · Application portal
          </header>
        ) : data && !data.admin ? (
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
        ) : data || portal ? (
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
        ) : null}
        {notice && (
          <div
            role="status"
            className="sticky top-16 z-10 p-3 bg-amber-50 text-amber-950 border rounded-lg mb-4"
          >
            {notice}{' '}
            <button onClick={() => tell('')}>{t('Dismiss', 'ಮುಚ್ಚಿ')}</button>
          </div>
        )}
        {busy && progress === null && (
          <div role="status" className="flex gap-3 mb-3">
            <Spinner size="sm" />
            {t('Loading…', 'ಲೋಡ್ ಆಗುತ್ತಿದೆ…')}
          </div>
        )}

        <fieldset disabled={busy} className="min-w-0">
          {!data ? (
            <div className={portal ? '' : 'ns-login-layout'}>
              {!portal && (
                <section className="ns-login-art">
                  <div className="px-6 sm:px-10">
                    <GraduationCap className="text-teal-700 mb-3" size={36} />
                    <h1>ScholarEase</h1>
                    <p>
                      {t(
                        'Find scholarships, check your eligibility and keep your documents ready for each application.',
                        'ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಹುಡುಕಿ, ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅರ್ಜಿಗೆ ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳನ್ನು ಸಿದ್ಧವಾಗಿಡಿ.',
                      )}
                    </p>
                  </div>
                  <img src="/bengaluru.svg" alt="" />
                </section>
              )}
              <form
                onSubmit={sign}
                className={
                  portal
                    ? 'panel max-w-md mx-auto mt-10 grid gap-4'
                    : 'panel ns-login grid gap-4'
                }
              >
                <h2>
                  {register
                    ? t('Create a student account', 'ವಿದ್ಯಾರ್ಥಿ ಖಾತೆ ತೆರೆಯಿರಿ')
                    : t('Welcome back', 'ಸ್ವಾಗತ')}
                </h2>
                {intent && (
                  <p>
                    Sign in to continue with the selected scholarship. You can
                    review your answers before saving them.
                  </p>
                )}
                <p>
                  {t(
                    'Use fictional details and sample documents only. Sign in again after an hour or a page refresh.',
                    'ಕಾಲ್ಪನಿಕ ವಿವರಗಳು ಮತ್ತು ಮಾದರಿ ದಾಖಲೆಗಳನ್ನು ಮಾತ್ರ ಬಳಸಿ. ಒಂದು ಗಂಟೆಯ ನಂತರ ಅಥವಾ ಪುಟವನ್ನು ಮರುಲೋಡ್ ಮಾಡಿದಾಗ ಮತ್ತೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
                  )}
                </p>
                <label>
                  {t('Username', 'ಬಳಕೆದಾರ ಹೆಸರು')}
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
                  {t(
                    'Password · 12 or more characters',
                    'ಪಾಸ್‌ವರ್ಡ್ · ಕನಿಷ್ಠ 12 ಅಕ್ಷರಗಳು',
                  )}
                  <input
                    type="password"
                    minLength={12}
                    maxLength={128}
                    required
                    name="password"
                    autoComplete={
                      register ? 'new-password' : 'current-password'
                    }
                  />
                </label>
                <button className="primary">
                  {register ? t('Register', 'ನೋಂದಾಯಿಸಿ') : t('Sign in', 'ಸೈನ್ ಇನ್')}
                </button>
                <button type="button" onClick={() => setRegister(!register)}>
                  {register
                    ? t('Use existing account', 'ಅಸ್ತಿತ್ವದಲ್ಲಿರುವ ಖಾತೆ ಬಳಸಿ')
                    : t('Create account', 'ಖಾತೆ ತೆರೆಯಿರಿ')}
                </button>
              </form>
            </div>
          ) : data.admin ? (
            <Admin />
          ) : (
            <>
              {['Discover', 'Documents', 'Verify'].includes(page) && (
                <Conflicts conflicts={data.conflicts} />
              )}
              {page === 'Discover' && <Renewals />}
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
