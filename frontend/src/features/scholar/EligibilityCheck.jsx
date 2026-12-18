import { useEffect, useRef, useState } from 'react'
import { BadgeCheck, X } from 'lucide-react'
import { api, blank, studyLevels, useScholar } from './session'
import { useCopy } from './documentChecklist'
import { Wizard, categories } from './finder/Wizard'

export function profileAnswers(profile) {
  const level = studyLevels.includes(profile.level) ? profile.level : undefined
  const category = categories.find(
    (c) =>
      c.replaceAll('-', '').toLowerCase() ===
      profile.category?.replaceAll('-', '').trim().toLowerCase(),
  )
  const band = blank(profile.income)
    ? undefined
    : [100000, 250000, 450000, 800000, 1000000, Infinity].findIndex(
        (max) => Number(profile.income) <= max,
      )
  const course =
    level === 'UG' && profile.course
      ? ['B.Tech / BE', 'BSc', 'BA', 'BCom', 'BCA', 'MBBS'].find(
          (c) => c.toLowerCase() === profile.course.toLowerCase(),
        ) || 'Other'
      : undefined
  const year =
    ['UG', 'PG', 'Diploma'].includes(level) &&
    profile.year >= 1 &&
    profile.year <= 6
      ? Number(profile.year)
      : undefined
  return { level, course, year, band, category }
}

export function eligibilityGroup(result) {
  if (!result) return 'Not screened'
  if (result.window === 'Closed') return 'Closed'
  if (result.status === 'Excluded') return 'Not eligible'
  return 'Matching scholarships'
}

export function Reasons({ result }) {
  if (!result) return <p>Check this listing individually.</p>
  const failed = result.reasons.filter((r) => r.met === false)
  if (!failed.length)
    return <p>Review the remaining requirements under Check eligibility.</p>
  return (
    <details className="mb-3">
      <summary>Why am I not eligible?</summary>
      <ul className="list-disc pl-5 mt-2">
        {failed.map((r) => (
          <li key={r.key}>{r.label}</li>
        ))}
      </ul>
    </details>
  )
}

function Questionnaire({ close }) {
  const { data, eligibilityFilter, setEligibilityFilter } = useScholar()
  const t = useCopy()
  const dialog = useRef(null)
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState(
    () => eligibilityFilter?.answers ?? profileAnswers(data.profile),
  )
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  useEffect(() => {
    dialog.current.scrollTop = 0
  }, [step])
  function update(key, value) {
    setAnswers((old) => ({
      ...old,
      ...(key === 'level' && old.level !== value
        ? { course: undefined, year: undefined }
        : {}),
      [key]: value,
    }))
  }
  async function finish(selection) {
    setBusy(true)
    setFailed(false)
    try {
      const { data: items } = await api.post('/finder/matches', selection, {
        timeout: 12000,
      })
      setEligibilityFilter({
        answers: selection,
        group: 'Matching scholarships',
        results: Object.fromEntries(items.map((item) => [item.id, item])),
      })
      close()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }
  return (
    <dialog
      ref={dialog}
      className="eligibility-dialog"
      aria-label={t('Check my eligibility', 'ನನ್ನ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ')}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <strong>{t('Check my eligibility', 'ನನ್ನ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ')}</strong>
        <button
          disabled={busy}
          onClick={close}
          aria-label="Close eligibility check"
        >
          <X size={17} />
        </button>
      </div>
      <fieldset disabled={busy} className="sf sf-wizard">
        <Wizard {...{ step, setStep, answers, update, finish }} />
      </fieldset>
      <small>
        {t(
          'These choices filter scholarships without changing your profile.',
          'ಈ ಆಯ್ಕೆಗಳು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಬದಲಾಯಿಸದೆ ಪಟ್ಟಿಯನ್ನು ಫಿಲ್ಟರ್ ಮಾಡುತ್ತವೆ.',
        )}
      </small>
      {busy && <p role="status">Checking scholarships…</p>}
      {failed && (
        <p role="alert">Could not check scholarships. Please try again.</p>
      )}
    </dialog>
  )
}
export function EligibilityButton() {
  const { eligibilityFilter } = useScholar()
  const [open, setOpen] = useState(false)
  const t = useCopy()
  return (
    <>
      <button className="eligibility-trigger" onClick={() => setOpen(true)}>
        <BadgeCheck size={17} />
        {eligibilityFilter
          ? t('Edit eligibility', 'ಅರ್ಹತೆ ತಿದ್ದುಪಡಿ')
          : t('Check my eligibility', 'ನನ್ನ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ')}
      </button>
      {open && <Questionnaire close={() => setOpen(false)} />}
    </>
  )
}

export function EligibilityFilters({ awards, active }) {
  const { eligibilityFilter, setEligibilityFilter } = useScholar()
  const groupOf = (a) => eligibilityGroup(eligibilityFilter.results[a.id])
  const groups = [
    'Matching scholarships',
    'All',
    'Not eligible',
    'Closed',
    'Not screened',
  ]
  return (
    <section aria-label="Eligibility results" className="mb-5">
      <div className="flex items-center gap-2 flex-wrap">
        {groups.map((group) => {
          const count =
            group === 'All'
              ? awards.length
              : awards.filter((a) => groupOf(a) === group).length
          if (group === 'Not screened' && !count && active !== group)
            return null
          return (
            <button
              key={group}
              aria-pressed={active === group}
              onClick={() =>
                setEligibilityFilter({ ...eligibilityFilter, group })
              }
            >
              {group} ({count})
            </button>
          )
        })}
        <button onClick={() => setEligibilityFilter(null)}>Clear filter</button>
      </div>
      <p className="mt-2 text-slate-600" role="status">
        Preliminary matches use your selected answers. Check each scholarship
        for full eligibility.
      </p>
    </section>
  )
}
