import { Application } from './Autofill'
export { Application } from './Autofill'
import { Validity } from './Expiry'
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
  const { data, page, details, work } = useScholar()
  const [filters, set] = useState({})
  function control(k, options, type = 'text') {
    const props = {
      value: filters[k] || '',
      onChange: (e) => set({ ...filters, [k]: e.target.value }),
    }
    return (
      <label key={k}>
        {label(k)}
        {options ? (
          <select {...props}>
            <option value="">All</option>
            {[...new Set(options)].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : (
          <input {...props} type={type} />
        )}
      </label>
    )
  }
  const receipts =
    page === 'Tracker' ? Object.values(data.submissions || {}).reverse() : []
  const f = filters
  const list = data.awards
    .filter((a) => {
      if (
        (page === 'Saved' && !a.work.saved) ||
        (page === 'Tracker' &&
          (data.submissions?.[a.id] ||
            (!Object.keys(a.work).length && !a.ready)))
      )
        return false
      if (
        ![a.name, a.provider, a.description]
          .join(' ')
          .toLowerCase()
          .includes((f.search || '').toLowerCase())
      )
        return false
      if (
        ['provider', 'sector', 'eligibility'].some((k) => f[k] && a[k] !== f[k])
      )
        return false
      if (
        a.amount < Number(f.minimum_amount || 0) ||
        a.readiness < Number(f.minimum_readiness || 0) ||
        (f.closing_by && (!a.deadline || a.deadline > f.closing_by))
      )
        return false
      return ['state', 'course'].every(
        (k) =>
          !f[k] ||
          a.rules
            .filter((r) => r.field === k)
            .every((r) =>
              r.values.some((v) =>
                v.toLowerCase().includes(f[k].toLowerCase()),
              ),
            ),
      )
    })
    .sort((a, b) =>
      f.sort === 'Best match'
        ? compareMatch(a, b, data.today)
        : f.sort === 'Highest amount'
          ? b.amount - a.amount
          : f.sort === 'Readiness'
            ? b.readiness - a.readiness
            : Number(a.deadline < data.today) -
                Number(b.deadline < data.today) ||
              (a.deadline || '9999').localeCompare(b.deadline || '9999'),
    )
  return (
    <>
      <h2>
        {pageLabels[page]} · {list.length + receipts.length}
      </h2>
      {receipts.map((r) => (
        <section key={r.id} className="panel my-3 grid gap-2">
          <strong>
            Simulation submitted &middot; {r.name} &middot; {r.cycle}
          </strong>
          <p>
            {r.id} &middot; {new Date(r.submitted).toLocaleString()}
          </p>
          <p>No application was sent to the provider.</p>
          <details>
            <summary>View submitted details</summary>
            <p>
              Document references &middot;{' '}
              {Object.keys(r.attachments).map(documentName).join(', ') ||
                'None'}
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
      <details className="panel mt-3">
        <summary>Search, filter and sort</summary>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mt-4">
          {control('search')}
          {['provider', 'sector', 'eligibility'].map((k) =>
            control(
              k,
              data.awards.map((a) => a[k]),
            ),
          )}
          {control('state')}
          {control('course')}
          {control('minimum_amount', null, 'number')}
          {control('minimum_readiness', null, 'number')}
          {control('closing_by', null, 'date')}
          {control('sort', [
            'Deadline',
            'Best match',
            'Highest amount',
            'Readiness',
          ])}
          <button onClick={() => set({})}>Clear filters</button>
        </div>
      </details>
      {f.sort === 'Best match' && (
        <p className="my-3">
          Potential matches come first, then open applications, document
          readiness, earlier deadlines and higher amounts.
        </p>
      )}
      {!list.length && !receipts.length && (
        <p>
          No scholarships here yet. Open All scholarships or clear your filters.
        </p>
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
      <div className="grid xl:grid-cols-2 gap-4">
        {list.map((a) => (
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
            <p className="font-semibold my-2">{a.eligibility}</p>
            {!a.demo ? (
              <Summary a={a} />
            ) : (
              <>
                <progress
                  aria-label="Document readiness"
                  value={a.readiness}
                  max="100"
                />
                <p>
                  {a.readiness}% documents ready · {a.missing} outstanding
                </p>
              </>
            )}
            {page === 'Tracker' && (
              <p className="my-3 font-bold">
                {status({ ...a, today: data.today })}
              </p>
            )}
            <div className="row">
              {a.eligibility === 'Potentially Eligible' &&
                a.opens <= data.today &&
                a.deadline >= data.today &&
                a.fields.length > 0 &&
                !data.submissions?.[a.id] && (
                  <button className="primary" onClick={() => details(a, true)}>
                    Apply now
                  </button>
                )}
              <button onClick={() => details(a)}>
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
    </>
  )
}

function Checklist() {
  const { award: a, data, choose, go } = useScholar()
  return (
    <section className="panel">
      <h3>Documents to prepare</h3>
      {!a.demo && (
        <p>
          This is a sample checklist. Check the official guidelines for the full
          list.
        </p>
      )}
      {!a.documents.length && 'No documents listed.'}
      {a.documents.map((d, i) => {
        const c = a.checklist[i]
        const source = c.source_kind || d.kind
        const doc = data.docs[source]
        const ready = c.status === 'Available'
        const expired = c.status === 'Expired'
        const combined = d.kind === 'Category' && source === 'Income'
        return (
          <article key={i} className="sr-check">
            <div className="sr-check-main">
              <div>
                <strong>
                  {d.kind === 'Category' ? 'Caste proof' : documentName(d.kind)}{' '}
                  {d.bank}
                </strong>
                {combined && (
                  <small>From your combined income and caste certificate</small>
                )}
                {d.when && (
                  <small>
                    Required if {label(d.when.field)}{' '}
                    {
                      { in: 'is', min: 'is at least', max: 'is at most' }[
                        d.when.op
                      ]
                    }{' '}
                    {d.when.values.join(' or ')}
                  </small>
                )}
                <div
                  className={
                    'sr-state ' + (expired ? 'late' : ready ? 'good' : '')
                  }
                >
                  {c.status}
                </div>
                {c.applies === true && <Validity doc={doc} proof={d.kind} />}
              </div>
              {c.applies === null ? (
                <button onClick={() => go('AwardProfile')}>
                  Confirm {d.when.field}
                </button>
              ) : (
                c.applies && (
                  <button
                    onClick={() => {
                      choose(source)
                      go(
                        doc &&
                          !expired &&
                          c.status !== 'Updated certificate required'
                          ? 'Verify'
                          : 'Documents',
                      )
                    }}
                  >
                    {expired || c.status === 'Updated certificate required'
                      ? 'Upload replacement'
                      : doc
                        ? 'Review file'
                        : 'Upload or review'}
                  </button>
                )
              )}
            </div>
          </article>
        )
      })}
    </section>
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
  const fallback = useRef(false)
  const dirty = draftDirty || fallback
  return (
    <AwardDetails offer={offer} dirty={dirty}>
      {page === 'Form' || page === 'Preview' ? (
        <Application key={a.id + page} dirty={dirty} />
      ) : detailStep === 1 ? (
        <Eligibility />
      ) : (
        <Checklist />
      )}
    </AwardDetails>
  )
}
