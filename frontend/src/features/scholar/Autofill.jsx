import { UploadedDocuments } from './Documents'
import { linkedKinds, documentTitle } from './documentChecklist'
import { useEffect, useState } from 'react'
import {
  CircleAlert,
  CircleCheck,
  FileCheck2,
  Printer,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { displayDate } from './AwardHelp'
import { useScholar, blank, label, money, documentName } from './session'

const names = {
  dob: 'Date of birth',
  parent: 'Parent or guardian',
  pin: 'PIN code',
  identity: 'Aadhaar / ID (last four)',
  year: 'Current study year',
  level: 'Study level',
  branch_name: 'Branch',
  registration: 'Registration number',
  percentage: 'Previous year percentage',
  total: 'Maximum marks',
  obtained: 'Marks obtained',
  cgpa: 'CGPA',
  sslc_total: 'SSLC maximum marks',
  sslc_obtained: 'SSLC marks obtained',
  puc_total: 'PUC / diploma maximum marks',
  puc_obtained: 'PUC / diploma marks obtained',
  sslc_percentage: 'SSLC percentage',
  sslc_registration: 'SSLC registration number',
  puc_percentage: 'PUC / diploma percentage',
  puc_exam_year: 'PUC / diploma exam year',
  puc_board: 'PUC / diploma board',
  puc_registration: 'PUC / diploma registration number',
  holder: 'Account holder',
  account: 'Account (last four)',
  ifsc: 'IFSC',
  reviewed: 'I have reviewed this practice draft',
}
function title(field) {
  return names[field.source] || names[field.key] || label(field.key)
}
function group(field) {
  const key = field.source
  if (!key)
    return field.type === 'checkbox' ? 'Declaration' : 'Additional questions'
  if (
    [
      'institution',
      'level',
      'course',
      'year',
      'academic_year',
      'branch_name',
      'registration',
    ].includes(key)
  )
    return 'Academic records'
  if (
    key.startsWith('sslc_') ||
    key.startsWith('puc_') ||
    ['percentage', 'obtained', 'total', 'cgpa', 'result'].includes(key)
  )
    return 'Academic records'
  if (['parent', 'income', 'category'].includes(key)) return 'Family and income'
  if (['holder', 'bank', 'account', 'ifsc'].includes(key)) return 'Bank details'
  return 'Personal details'
}
function show(field, value) {
  if (blank(value)) return '—'
  if (field.type === 'checkbox') return value ? 'Yes' : 'No'
  if (field.type === 'date') return displayDate(value)
  if (field.source === 'income') return money(Number(value))
  if (field.source?.endsWith('percentage')) return value + '%'
  return String(value)
}
function provenance(f) {
  if (f.manual) return 'Manual entry'
  if (blank(f.value)) return f.required || f.issue ? '' : 'Optional'
  if (!f.origin || f.origin === 'Manual') return 'Profile'
  return documentName(f.origin)
}

function fieldState(f, draft, confirm) {
  const manual = Object.hasOwn(draft, f.key)
  const value = manual ? draft[f.key] : f.suggested
  const missing = blank(value) || (f.type === 'checkbox' && !value)
  const changed = manual !== f.manual || value !== f.value
  const conflict =
    manual &&
    !blank(f.suggested) &&
    (f.type === 'number'
      ? missing || Number(value) !== Number(f.suggested)
      : value !== f.suggested)
  const canAdd =
    manual &&
    !missing &&
    f.source &&
    !f.when &&
    !f.blocked &&
    blank(f.suggested) &&
    f.type !== 'checkbox'
  let issue = ''
  if (f.unresolved)
    issue = 'Confirm ' + label(f.when.field) + ' in your profile first.'
  else if (f.blocked) issue = f.blocked
  else if (conflict)
    issue =
      'Profile value · ' +
      show(f, f.suggested) +
      '. Restore it or correct your profile.'
  else if (f.required && missing) issue = 'Required for this draft.'
  else if (!changed && !f.valid && !(canAdd && f.required))
    issue = 'Check this value and save again.'
  else if (canAdd && f.required && !confirm.includes(f.key))
    issue = 'Confirm this value in your profile to validate it.'
  return { ...f, value, manual, canAdd, issue, changed }
}

function Control({ f, update }) {
  const name = title(f)
  if (f.unresolved) return null
  if (f.type === 'checkbox')
    return (
      <input
        type="checkbox"
        aria-label={name}
        checked={f.value === true}
        onChange={(e) => update(e.target.checked)}
      />
    )
  if (f.type === 'radio')
    return (
      <div role="radiogroup" aria-label={name}>
        {f.options.map((o) => (
          <label key={o} className="mr-4">
            <input
              type="radio"
              checked={f.value === o}
              name={f.key}
              onChange={() => update(o)}
            />{' '}
            {o}
          </label>
        ))}
      </div>
    )
  const masked = ['account', 'identity'].includes(f.source)
  const props = {
    'aria-label': name,
    value: f.value ?? '',
    onChange: (e) => update(e.target.value),
    id: 'draft-' + f.key,
  }
  if (f.type === 'select')
    return (
      <select {...props}>
        <option value="">Choose</option>
        {f.options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    )
  return (
    <input
      {...props}
      type={f.type}
      step="any"
      maxLength={masked ? 4 : 200}
      autoComplete="off"
      onFocus={(e) => {
        if (masked) e.target.select()
      }}
      placeholder={
        masked
          ? 'Last four digits'
          : f.type === 'number'
            ? 'Enter number'
            : 'Enter value'
      }
    />
  )
}

function References({ award, docs }) {
  const refs = [...linkedKinds(award)]
  const outstanding = award.checklist.flatMap((check, i) =>
    check.applies !== false && check.status !== 'Available'
      ? [
          documentTitle(award.documents[i].kind, (en) => en) +
            ' · ' +
            check.status,
        ]
      : [],
  )
  return (
    <section className="sd-card af-references">
      <h3>Supporting documents</h3>
      <p>
        {refs.length
          ? 'Linked from your Document Vault'
          : 'No documents linked yet.'}
      </p>
      {outstanding.map((item) => (
        <p key={item} className="sd-warning">
          {item}
        </p>
      ))}
      {refs.map((k) => {
        const { certificate, issued, expires } = docs[k].values
        return (
          <div className="af-reference" key={k}>
            <FileCheck2 size={19} />
            <div>
              <strong>
                {certificate
                  ? documentName(k) + ' · ' + certificate
                  : documentTitle(k, (en) => en)}
              </strong>
              <div>
                {[
                  issued && 'Issued ' + displayDate(issued),
                  expires &&
                    !docs[k].expiry?.permanent_caste &&
                    'Valid through ' + displayDate(expires),
                  docs[k].expiry?.permanent_caste &&
                    'Caste valid until cancelled',
                  expires &&
                    docs[k].expiry?.permanent_caste &&
                    k === 'Income' &&
                    'Income valid through ' + displayDate(expires),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}

function Submission() {
  const { award: a, data, change, go, setDetailStep } = useScholar()
  const [consent, setConsent] = useState(false)
  const receipt = data.submissions?.[a.id]
  if (receipt)
    return (
      <section className="sd-card">
        <h3>Simulation submitted</h3>
        <p>{receipt.id} &middot; Later edits do not change this submission.</p>
        <button onClick={() => go('Tracker')}>
          View receipt in Applications
        </button>
      </section>
    )
  return (
    <section className="sd-card grid gap-3 print:hidden">
      <h3>Submit a simulation</h3>
      {a.submission_issue ? (
        <>
          <p className="sd-warning">{a.submission_issue}</p>
          <button
            onClick={() => {
              setDetailStep(a.missing ? 2 : 1)
              go('Details')
            }}
          >
            Review requirements
          </button>
        </>
      ) : (
        <>
          <label>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />{' '}
            I reviewed the form and agree to save its values and document
            references until account deletion. Nothing will be sent to the
            provider.
          </label>
          <button
            className="primary"
            disabled={!consent}
            onClick={() =>
              change(
                'post',
                '/submit/' + a.id,
                { consent },
                'Tracker',
                'Simulation submitted. Your receipt is in Applications.',
              )
            }
          >
            Submit simulation
          </button>
        </>
      )}
    </section>
  )
}

export function Application({ dirty, onDirty } = {}) {
  const { award: a, page, go, work, data, setDetailStep } = useScholar()
  const [local, setLocal] = useState(null)
  const [confirm, setConfirm] = useState([])
  const [filter, setFilter] = useState('summary')
  const [saved, setSaved] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const draft = local ?? a.work.draft ?? {}
  const changed =
    JSON.stringify(draft) !== JSON.stringify(a.work.draft || {}) ||
    confirm.length > 0
  useEffect(() => {
    onDirty?.(changed)
    if (dirty) dirty.current = changed
    const warn = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    if (changed) window.addEventListener('beforeunload', warn)
    return () => {
      if (dirty) dirty.current = false
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty, changed, onDirty])
  const validated = a.fields.every((f) => f.valid && !f.conflict)
  const preview = page === 'Preview' && validated && !!a.work.draft
  const fields = a.fields.map((f) => fieldState(f, draft, confirm))
  const auto = fields.filter((f) => !f.manual && !blank(f.value)).length
  const manual = fields.filter((f) => f.manual && !blank(f.value)).length
  const issues = fields.filter((f) => f.issue).length
  const optional = fields.filter(
    (f) => !f.required && !f.manual && blank(f.value) && !f.issue,
  ).length
  const groups = Object.fromEntries(
    [
      'Personal details',
      'Academic records',
      'Family and income',
      'Bank details',
      'Additional questions',
      'Declaration',
    ].map((name) => [name, []]),
  )
  for (const f of fields) {
    if (
      preview
        ? blank(f.value)
        : filter === 'issues'
          ? !f.issue && !f.changed
          : filter === 'summary' &&
            !f.required &&
            !f.manual &&
            blank(f.value) &&
            !f.issue
    )
      continue
    const key = group(f)
    groups[key].push(f)
  }
  function update(f, value) {
    const next = { ...draft }
    if (value === undefined) delete next[f.key]
    else next[f.key] = value
    setLocal(next)
    setConfirm(confirm.filter((k) => k !== f.key))
    setSaved(false)
  }
  async function save(next) {
    setSaveFailed(false)
    const ok = await work(a, { draft, confirm_missing: confirm }, next)
    if (!ok) setSaveFailed(true)
    if (ok) {
      setLocal(null)
      setConfirm([])
      setSaved(true)
      setFilter('summary')
    }
  }
  function editProfile() {
    if (changed) save('DraftProfile')
    else go('DraftProfile')
  }
  function back() {
    if (
      changed &&
      !window.confirm('Leave this draft without saving your changes?')
    )
      return
    setDetailStep?.(0)
    go('Details')
  }
  const canPreview = !changed && validated && !!a.work.draft
  return (
    <div className={preview ? 'af af-preview' : 'af'}>
      <section className="sd-card af-top">
        <div className="af-line">
          <h3>
            <Sparkles size={20} />
            {preview ? 'Application preview' : 'Application Form'}
          </h3>
          <span className="af-status">
            {changed
              ? 'Unsaved changes'
              : a.work.draft
                ? 'Draft saved'
                : 'New draft'}
          </span>
        </div>
        <strong className="af-print-title">
          {a.name} · {a.cycle}
        </strong>
        <p>
          Private practice form. Nothing is sent to the provider.{' '}
          {preview
            ? 'Check the official portal before applying.'
            : 'Review the filled values. Changes stay in this draft unless you choose to update your profile.'}
        </p>
        {!preview && (
          <>
            <div className="af-stats" aria-live="polite">
              <div>
                <b>{auto}</b>Autofilled
              </div>
              <div>
                <b>{manual}</b>Manual
              </div>
              <div>
                <b>{issues}</b>To review
              </div>
            </div>
            <div className="af-switch">
              <button
                aria-pressed={filter === 'summary'}
                onClick={() => setFilter('summary')}
              >
                Draft
              </button>
              <button
                aria-pressed={filter === 'issues'}
                onClick={() => setFilter('issues')}
              >
                Needs review ({issues})
              </button>
              {(optional > 0 || filter === 'all') && (
                <button
                  aria-pressed={filter === 'all'}
                  onClick={() => setFilter('all')}
                >
                  All fields
                </button>
              )}
            </div>
            {filter === 'summary' && optional > 0 && (
              <small>
                Empty optional fields are hidden. Select All fields to add more.
              </small>
            )}
            {filter === 'issues' && issues === 0 && (
              <p>No fields need review.</p>
            )}
          </>
        )}
      </section>
      {data.conflicts?.length > 0 && (
        <div className="sd-warning">
          <CircleAlert size={18} />
          <div>
            Documents disagree on{' '}
            {data.conflicts.map((c) => c.label.toLowerCase()).join(', ')}. Check
            the profile values before using this draft.
          </div>
        </div>
      )}
      {Object.entries(groups)
        .filter(([, rows]) => rows.length)
        .map(([heading, rows]) => (
          <section className="sd-card" key={heading}>
            <h3>{heading}</h3>
            <div className="af-grid">
              {rows.map((f) => (
                <div
                  className={'af-field ' + (f.issue ? 'af-issue' : '')}
                  key={f.key}
                >
                  <div className="af-label">
                    {title(f)}
                    {f.required && !preview ? ' *' : ''}
                  </div>
                  {preview ? (
                    <strong>{show(f, f.value)}</strong>
                  ) : (
                    <Control f={f} update={(value) => update(f, value)} />
                  )}
                  <div className="af-line af-source">
                    <span>
                      {!f.manual && !blank(f.value) && (
                        <CircleCheck size={13} />
                      )}
                      {provenance(f)}
                    </span>
                    {!preview && f.manual && (
                      <button
                        onClick={() => update(f, undefined)}
                        aria-label={'Restore ' + title(f)}
                      >
                        <RotateCcw size={12} />
                        {blank(f.suggested) ? 'Clear' : 'Restore'}
                      </button>
                    )}
                  </div>
                  {!preview && f.issue && (
                    <div className="af-reason">{f.issue}</div>
                  )}
                  {!preview && f.canAdd && (
                    <label className="af-confirm">
                      <input
                        type="checkbox"
                        checked={confirm.includes(f.key)}
                        onChange={(e) =>
                          setConfirm(
                            e.target.checked
                              ? [...confirm, f.key]
                              : confirm.filter((k) => k !== f.key),
                          )
                        }
                      />{' '}
                      Also save {title(f).toLowerCase()} to my profile
                    </label>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      {!preview && <UploadedDocuments />}
      <References award={a} docs={data.docs} />
      {preview && <Submission key={a.id + ':' + data.rev} />}
      <section className="sd-card af-footer">
        <h3>{preview ? 'Ready for your review' : 'Review and save'}</h3>
        {preview ? (
          <>
            <p>
              {a.demo
                ? 'Fictional example. The portal link is for reference only.'
                : 'Check eligibility, deadlines and documents with the provider. This preview is not a submission receipt.'}
            </p>
            <div className="af-line">
              <button onClick={() => go('Form')}>Edit draft</button>
              <button className="primary" onClick={() => window.print()}>
                <Printer size={16} />
                Print or save PDF
              </button>
              <a href={a.portal} target="_blank" rel="noopener noreferrer">
                Visit official portal ↗
              </a>
            </div>
          </>
        ) : (
          <>
            {saveFailed && (
              <p role="alert">
                Could not validate the draft. Check the message at the top and
                retry.
              </p>
            )}
            <p role="status">
              {changed
                ? 'Save to check your changes.'
                : canPreview
                  ? 'Saved and validated. Preview your practice form.'
                  : saved || a.work.draft
                    ? 'Draft saved. Resolve the required fields and conflicts to preview.'
                    : 'Save even if you have details left to fill in.'}
            </p>
            <div className="af-line">
              <button className="primary" onClick={() => save()}>
                Save and validate
              </button>
              <button disabled={!canPreview} onClick={() => go('Preview')}>
                Preview saved form
              </button>
            </div>
            <div className="af-line af-bottom">
              <button onClick={editProfile}>
                {changed ? 'Save and edit profile' : 'Edit profile'}
              </button>
              <button onClick={back}>Return to details</button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
