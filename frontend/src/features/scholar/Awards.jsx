import {
  EligibilityButton,
  EligibilityFilters,
  eligibilityGroup,
  Reasons,
} from './EligibilityCheck'
import { Application } from './Autofill'
export { Application } from './Autofill'
import { Documents } from './Documents'
import { Eligibility } from './Eligibility'
import { AwardDetails } from './AwardDetails'
import { compareMatch, displayDate } from './AwardHelp'
import { useRef, useState } from 'react'
import { Bookmark } from 'lucide-react'
import { useScholar, label, money, documentName, pageLabels } from './session'

export function status(a) {
  if (a.work.report) return a.work.report + ' · student reported'
  if (a.ready) return 'Application Ready'
  if (
    a.eligibility === 'Applications Closed' ||
    a.eligibility === 'Not Eligible'
  )
    return a.eligibility
  if (!a.demo) return a.eligibility
  if (a.missing) return 'Documents Pending'
  if (
    a.eligibility === 'Eligibility Uncertain' ||
    a.fields.some((f) => f.conflict || f.unresolved || (f.source && !f.valid))
  )
    return 'Profile Verification Pending'
  if (a.work.draft) return 'Form Preparation In Progress'
  return a.opens > a.today ? 'Opening soon' : 'Saved'
}

export function Discover() {
  const { data, page, details, work, eligibilityFilter } = useScholar()

  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('Best match')
  const tracking = page === 'Tracker'
  const receipts = tracking
    ? Object.values(data.submissions || {}).reverse()
    : []
  const query = search.trim().toLowerCase()
  const matches = data.awards.filter((a) => {
    if (tracking)
      return !data.submissions?.[a.id] && (a.work.report || a.work.draft)
    if (page === 'Saved' && !a.work.saved) return false
    return [a.name, a.provider, a.description]
      .join(' ')
      .toLowerCase()
      .includes(query)
  })
  const active = page === 'Discover' && eligibilityFilter?.group
  const list = matches
    .filter(
      (a) =>
        !active ||
        active === 'All' ||
        eligibilityGroup(eligibilityFilter.results[a.id]) === active,
    )
    .sort((a, b) => {
      switch (sort) {
        case 'Closing date — earliest first':
        case 'Closing date — latest first':
          if (!a.deadline || !b.deadline)
            return Number(!a.deadline) - Number(!b.deadline)
          return (
            a.deadline.localeCompare(b.deadline) *
            (sort.includes('latest') ? -1 : 1)
          )
        case 'Highest amount':
          return b.amount - a.amount
        case 'Lowest amount':
          return a.amount - b.amount
        case 'Provider (A–Z)':
          return a.provider.localeCompare(b.provider)
        case 'Scholarship name (A–Z)':
          return a.name.localeCompare(b.name)
        default:
          return compareMatch(a, b, data.today)
      }
    })
  const groups = tracking
    ? [
        ['In progress', list.filter((a) => !a.work.report)],
        ['Applied', list.filter((a) => a.work.report)],
      ]
    : [['', list]]
  return (
    <>
      <h2>
        {pageLabels[page]} · {list.length + receipts.length}
      </h2>
      {!tracking && (
        <div className="mb-5 flex gap-3 items-end flex-wrap">
          <label className="flex-auto">
            Search
            <input
              type="search"
              placeholder="Search by scholarship or provider"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {page === 'Discover' && <EligibilityButton />}
          <label className="w-full sm:w-64">
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {[
                'Best match',
                'Closing date — earliest first',
                'Closing date — latest first',
                'Highest amount',
                'Lowest amount',
                'Provider (A–Z)',
                'Scholarship name (A–Z)',
              ].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      {active && <EligibilityFilters awards={matches} active={active} />}
      {!list.length && !receipts.length && (
        <p className="panel">
          {active && matches.length
            ? 'No scholarships in this group. Select All to see other results.'
            : query
              ? 'No scholarships match your search.'
              : tracking
                ? 'Your drafts and applied scholarships will appear here.'
                : page === 'Saved'
                  ? 'Save a scholarship to see it here.'
                  : 'No scholarships available.'}
        </p>
      )}
      {groups.map(
        ([title, awards]) =>
          (awards.length > 0 ||
            (title === 'Applied' && receipts.length > 0)) && (
            <section key={title}>
              {title && <h3>{title}</h3>}
              {title === 'Applied' && (
                <>
                  {' '}
                  {receipts.map((r) => (
                    <section key={r.id} className="panel my-3 grid gap-2">
                      <strong>
                        Simulation submitted &middot; {r.name} &middot;{' '}
                        {r.cycle}
                      </strong>
                      <p>
                        {r.id} &middot; {new Date(r.submitted).toLocaleString()}
                      </p>
                      <p>No application was sent to the provider.</p>
                      <details>
                        <summary>View submitted details</summary>
                        <p>
                          Document references &middot;{' '}
                          {Object.keys(r.attachments)
                            .map(documentName)
                            .join(', ') || 'None'}
                        </p>
                        {Object.entries(r.fields)
                          .filter(([, v]) => v !== null && v !== '')
                          .map(([k, v]) => (
                            <p key={k} className="break-words">
                              {label(k)} &middot; {String(v)}
                            </p>
                          ))}
                      </details>
                    </section>
                  ))}
                </>
              )}
              <div className="grid xl:grid-cols-2 gap-4">
                {awards.map((a) => (
                  <article className="panel" key={a.id}>
                    <small>
                      {a.demo ? 'DEMO · ' : ''}
                      {a.provider} · {a.sector}
                    </small>
                    <h3>{a.name}</h3>
                    <div className="row">
                      <strong className="text-teal-800 text-xl">
                        {a.amount ? money(a.amount) : 'Variable'}{' '}
                        {!a.demo && <small>{a.amount_note}</small>}
                      </strong>
                      {a.guidance
                        ? 'Check current notice'
                        : a.deadline < data.today
                          ? 'Closed'
                          : 'Closes'}{' '}
                      {displayDate(a.deadline)}
                    </div>
                    <p className="font-semibold my-2">
                      {active
                        ? eligibilityGroup(eligibilityFilter.results[a.id]) ===
                          'Matching scholarships'
                          ? 'Potential match'
                          : eligibilityGroup(eligibilityFilter.results[a.id])
                        : a.eligibility}
                    </p>
                    {active ? (
                      <Reasons result={eligibilityFilter.results[a.id]} />
                    ) : !a.demo ? (
                      <Summary a={a} />
                    ) : (
                      <>
                        <progress
                          aria-label="Document readiness"
                          value={a.readiness}
                          max="100"
                        />
                        <p>
                          {a.readiness}% documents ready · {a.missing}{' '}
                          outstanding
                        </p>
                      </>
                    )}
                    {tracking && (
                      <ApplicationProgress a={a} today={data.today} />
                    )}
                    <div className="row">
                      {a.fields.length > 0 &&
                        !a.work.report &&
                        !data.submissions?.[a.id] &&
                        (tracking ||
                          a.work.draft ||
                          a.guidance ||
                          (a.opens <= data.today &&
                            a.deadline >= data.today)) && (
                          <button
                            className="primary"
                            onClick={() => details(a, true)}
                          >
                            {tracking || a.work.draft
                              ? 'Continue application'
                              : 'Apply now'}
                            <span aria-hidden="true">↗</span>
                          </button>
                        )}
                      <button
                        onClick={() =>
                          active && !a.demo ? details(a, false, 1) : details(a)
                        }
                      >
                        {a.demo ? 'View details' : 'Check eligibility'}
                      </button>
                      <button onClick={() => work(a, { saved: !a.work.saved })}>
                        <Bookmark size={15} />
                        {a.work.saved ? 'Unsave' : 'Save'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ),
      )}
      {page === 'Discover' && (
        <aside className="panel">
          <h3>Karnataka state schemes</h3>
          <p>
            Sanchi Honnamma, Sir C.V. Raman and fee reimbursements require
            confirmation from the department. Current state rules and dates have
            not been verified here.
          </p>
          <a
            href="https://dce.karnataka.gov.in/info-2/Student+Scholarships/en"
            target="_blank"
            rel="noreferrer"
          >
            Check Karnataka Collegiate Education
          </a>
        </aside>
      )}
    </>
  )
}

function ApplicationProgress({ a, today }) {
  if (a.work.report)
    return <p className="my-3 font-bold">{status({ ...a, today })}</p>
  const required = a.fields.filter((field) => field.required)
  const complete = required.filter(
    (field) => field.valid && !field.conflict,
  ).length
  const pending = a.documents.filter((_, i) => {
    const check = a.checklist[i]
    return check?.applies === true && check.status !== 'Available'
  })
  return (
    <div className="my-3">
      {required.length > 0 && (
        <>
          <strong>
            {Math.round((100 * complete) / required.length)}% of required fields
            complete
          </strong>
          <progress
            aria-label="Required fields complete"
            max={required.length}
            value={complete}
          />
        </>
      )}
      {!a.demo && <p>{a.readiness}% documents ready</p>}
      {pending.length > 0 && (
        <p>
          Pending documents ·{' '}
          {pending.map((doc) => documentName(doc.kind)).join(', ')}
        </p>
      )}
    </div>
  )
}

function Summary({ a }) {
  const unknown = a.checks.filter((c) => c === null).length
  const failed = a.checks.filter((c) => c === false).length
  return (
    <div className="my-3">
      <small>
        {a.cycle} / {a.checks.filter(Boolean).length} of {a.checks.length}{' '}
        conditions met
      </small>
      <p
        className={
          failed ? 'text-red-700' : unknown ? 'text-amber-800' : 'text-teal-800'
        }
      >
        {a.eligibility === 'Applications Closed'
          ? 'Student deadline passed.'
          : failed
            ? failed +
              (failed === 1 ? ' condition is' : ' conditions are') +
              ' not met. Review eligibility.'
            : unknown
              ? unknown +
                (unknown === 1 ? ' condition needs' : ' conditions need') +
                ' confirmation.'
              : a.guidance
                ? 'Confirm current requirements with the department.'
                : 'All screened conditions met. The provider decides selection.'}
      </p>
    </div>
  )
}

export function Details({ offer }) {
  const { award: a, page, detailStep, draftDirty } = useScholar()
  const [editing, setEditing] = useState(false)
  const fallback = useRef(false)
  const dirty = draftDirty || fallback
  return (
    <AwardDetails
      offer={offer}
      dirty={dirty}
      editing={page === 'Form' && editing}
    >
      {page === 'Form' || page === 'Preview' ? (
        <Application key={a.id + page} dirty={dirty} onDirty={setEditing} />
      ) : detailStep === 1 ? (
        <Eligibility />
      ) : (
        <Documents embedded />
      )}
    </AwardDetails>
  )
}
