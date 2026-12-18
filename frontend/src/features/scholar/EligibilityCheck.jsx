import { useEffect, useRef, useState } from 'react'
import { BadgeCheck, X } from 'lucide-react'
import { blank, studyLevels, useScholar } from './session'
import { fieldName, requirement } from './Eligibility'
import { useCopy } from './documentChecklist'

const categories = [
  'SC',
  'ST',
  'I',
  'II-A',
  'II-B',
  'III-A',
  'III-B',
  'General',
  'OBC',
  'Other',
]
const fields = [
  'level',
  'course',
  'year',
  'income',
  'category',
  'gender',
  'percentage',
]
const groups = [
  'Potentially eligible',
  'More details needed',
  'Not eligible',
  'Closed',
]

export function eligibilityGroup(a) {
  if (a.eligibility === 'Applications Closed') return 'Closed'
  if (a.checks.includes(false)) return 'Not eligible'
  if (a.checks.includes(null)) return 'More details needed'
  return 'Potentially eligible'
}

export function activeGroup(awards, filter) {
  if (filter !== 'best') return filter
  return (
    groups
      .slice(0, 2)
      .find((group) => awards.some((a) => eligibilityGroup(a) === group)) ||
    'All'
  )
}

export function Reasons({ award }) {
  const failed = award.rules.flatMap((rule, i) =>
    award.checks[i] === false
      ? [fieldName(rule.field) + ' · ' + requirement(rule, award)]
      : [],
  )
  for (const [key, prompt] of Object.entries(award.questions))
    if (award.responses[key] === false) failed.push(prompt + ' — No')
  if (!failed.length) return null
  return (
    <details className="mb-3">
      <summary>Why am I not eligible?</summary>
      <ul className="list-disc pl-5 mt-2">
        {failed.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </details>
  )
}

function Questionnaire({ close }) {
  const { data, change, notice, busy, setEligibilityFilter } = useScholar()
  const dialog = useRef(null)
  const [edits, setEdits] = useState({})
  const values = { ...data.profile, ...edits }
  const [answers, setAnswers] = useState({})
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  const shared = data.awards.filter(
    (a) => a.questions.domicile && a.jurisdiction === 'Karnataka',
  )
  const domicile =
    shared.length &&
    shared.every((a) => a.responses.domicile === shared[0].responses.domicile)
      ? shared[0].responses.domicile
      : null
  function question(awards, key, prompt, current) {
    const first = awards[0]
    const value = Object.hasOwn(answers[first.id] || {}, key)
      ? answers[first.id][key]
      : current
    return (
      <label key={key} className="block my-3">
        {prompt}
        <select
          value={value ?? ''}
          onChange={(event) => {
            const raw = event.target.value
            const next = { ...answers }
            for (const a of awards)
              next[a.id] = {
                ...next[a.id],
                [key]: raw === '' ? null : raw === 'true',
              }
            setAnswers(next)
          }}
        >
          <option value="">Unsure</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      </label>
    )
  }
  function input(field) {
    const numeric = data.numbers[field] != null
    const props = {
      value: values[field] ?? '',
      onChange: (e) => setEdits({ ...edits, [field]: e.target.value }),
    }
    return (
      <label key={field}>
        {fieldName(field)}
        {field === 'level' ? (
          <select {...props}>
            <option value="">Choose level</option>
            {studyLevels.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : (
          <input
            {...props}
            type={numeric ? 'number' : 'text'}
            min={field === 'year' ? 1 : 0}
            max={data.numbers[field]}
            step={field === 'year' ? 1 : '0.01'}
            maxLength={200}
            list={'eligibility-' + field}
          />
        )}
      </label>
    )
  }
  async function submit(e) {
    e.preventDefault()
    const changes = {}
    for (const field of fields) {
      const value = String(values[field] ?? '').trim()
      if (value !== String(data.profile[field] ?? ''))
        changes[field] = value || null
    }
    if (Object.keys(changes).length || Object.keys(answers).length) {
      const ok = await change(
        'put',
        '/profile',
        { values: changes, eligibility_answers: answers },
        null,
        'Eligibility updated',
      )
      if (!ok) {
        setFailed(true)
        return
      }
    }
    setEligibilityFilter('best')
    close()
  }
  const saved = fields.filter((field) => !blank(data.profile[field]))
  const missing = fields.filter((field) => blank(data.profile[field]))
  return (
    <dialog
      ref={dialog}
      className="eligibility-dialog"
      aria-labelledby="eligibility-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
    >
      <form onSubmit={submit}>
        <header className="flex items-center justify-between gap-2">
          <h2 id="eligibility-title">Check my eligibility</h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close eligibility check"
          >
            <X size={17} />
          </button>
        </header>
        <p>
          We use your profile and confirmed documents. Leave unknown details
          blank. Changes are saved to your profile and scholarship answers.
        </p>
        <datalist id="eligibility-category">
          {categories.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
        <datalist id="eligibility-gender">
          <option value="Female" />
          <option value="Male" />
        </datalist>
        <datalist id="eligibility-course">
          {['B.Tech / BE', 'BSc', 'BA', 'BCom', 'BCA', 'MBBS'].map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
        <div className="grid sm:grid-cols-2 gap-3 my-4">
          {missing.map(input)}
        </div>
        {saved.length > 0 && (
          <details className="rounded-xl bg-teal-50 p-3 mb-3">
            <summary>Review or edit saved details ({saved.length})</summary>
            <div className="grid sm:grid-cols-2 gap-3 mt-3">
              {saved.map(input)}
            </div>
          </details>
        )}
        {shared.length > 0 &&
          question(
            shared,
            'domicile',
            'Are you domiciled in Karnataka?',
            domicile,
          )}
        <details className="border rounded-xl p-3">
          <summary>Scholarship-specific questions (optional)</summary>
          {data.awards.map((a) => {
            const entries = Object.entries(a.questions).filter(
              ([key]) =>
                !a.answer_fields?.[key] &&
                !(key === 'domicile' && shared.includes(a)) &&
                !(key === 'degree' && values.level) &&
                !(
                  key === 'girl' &&
                  /^(female|male|girl|boy|woman|man|m|f)$/i.test(
                    values.gender || '',
                  )
                ),
            )
            return (
              entries.length > 0 && (
                <details key={a.id} className="border-t mt-3 pt-3">
                  <summary>{a.name}</summary>
                  {entries.map(([key, prompt]) =>
                    question([a], key, prompt, a.responses[key]),
                  )}
                </details>
              )
            )
          })}
        </details>
        <footer className="sticky bottom-0 bg-white pt-3 mt-3">
          {failed && (
            <p role="alert" className="text-red-700">
              {notice || 'Check your answers and try again.'}
            </p>
          )}
          <button className="primary w-full" disabled={busy}>
            {busy ? 'Checking…' : 'Save and show results'}
          </button>
        </footer>
      </form>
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
  const { setEligibilityFilter } = useScholar()
  return (
    <section aria-label="Eligibility results" className="mb-5">
      <div className="flex items-center gap-2 flex-wrap">
        {['All', ...groups].map((group) => (
          <button
            key={group}
            aria-pressed={active === group}
            onClick={() => setEligibilityFilter(group)}
          >
            {group} (
            {group === 'All'
              ? awards.length
              : awards.filter((a) => eligibilityGroup(a) === group).length}
            )
          </button>
        ))}
        <button onClick={() => setEligibilityFilter(null)}>Clear filter</button>
      </div>
      <p className="mt-2 text-slate-600" role="status">
        {active === 'More details needed'
          ? 'Complete the remaining scholarship questions to check these matches.'
          : 'Eligibility is indicative. Confirm the current requirements with the provider.'}
      </p>
    </section>
  )
}
