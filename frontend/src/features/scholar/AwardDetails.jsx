import { useEffect, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Bookmark,
  CircleCheck,
  ExternalLink,
  FileText,
  Info,
  Landmark,
  IndianRupee,
  ListChecks,
  PenLine,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { useScholar, money, pageLabels } from './session'
import { AwardHelp, displayDate } from './AwardHelp'
import { useCopy } from './documentChecklist'

const steps = [
  'Overview',
  'Eligibility',
  'Documents',
  'Application Form',
  'Preview',
]

function Header({ a, today, save }) {
  const closed = a.deadline && today > a.deadline
  const upcoming = a.opens && today < a.opens
  const windowText = a.guidance
    ? 'Check notice'
    : closed
      ? 'Applications closed'
      : upcoming
        ? 'Opening soon'
        : 'Applications open'
  return (
    <header className="sd-hero">
      <div className="sd-top">
        <div className="sd-provider">
          <Landmark size={17} />
          {a.provider}
          {a.cycle && <span>{a.cycle}</span>}
        </div>
        <button
          className="sd-bookmark"
          aria-pressed={!!a.work.saved}
          aria-label={a.work.saved ? 'Remove from saved' : 'Save scholarship'}
          onClick={save}
        >
          <Bookmark size={16} fill={a.work.saved ? 'currentColor' : 'none'} />
          {a.work.saved ? 'Saved' : 'Save'}
        </button>
      </div>
      <h2>{a.name}</h2>
      <div className="sd-facts">
        <div>
          <span>
            <IndianRupee size={15} />
            Benefit
          </span>
          <strong>{a.amount ? money(a.amount) : 'Variable'}</strong>{' '}
          {(!a.demo || a.amount_note !== 'per year') && (
            <em>{a.amount_note}</em>
          )}
        </div>
        <div>
          <span>
            <CalendarDays size={16} />
            {upcoming ? 'Opens' : 'Student deadline'}
          </span>
          <strong>
            {displayDate(upcoming ? a.opens : a.deadline) || 'Unconfirmed'}
          </strong>
        </div>
        <div
          className={
            'sd-window ' +
            (closed || a.guidance || upcoming ? 'sd-neutral' : '')
          }
        >
          {a.demo ? 'Fictional · ' : ''}
          {windowText}
        </div>
      </div>
    </header>
  )
}

function SourceLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <ExternalLink size={14} aria-hidden="true" />
    </a>
  )
}

function Overview({ a, work }) {
  const milestones = [
    ['Applications open', a.opens],
    ['Student deadline', a.deadline],
    ['Corrections close', a.correction_deadline],
    ['Institute verification', a.institute_deadline],
  ].filter(([, d]) => d)
  return (
    <>
      <section className="sd-card">
        <h3>About this {a.guidance ? 'listing' : 'scholarship'}</h3>
        <p>{a.description}</p>
        {a.overlap && (
          <div className="sd-warning">
            <TriangleAlert size={18} />
            <div>
              <strong>Before accepting another award</strong>
              <p>{a.overlap}</p>
            </div>
          </div>
        )}
        {milestones.length > 0 && (
          <>
            <h4>Important dates</h4>
            <dl className="sd-dates">
              {milestones.map(([name, d]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>
                    <time dateTime={d}>{displayDate(d)}</time>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}
        <h4>How to apply</h4>
        <p>{a.instructions}</p>
        <p>
          {a.demo
            ? 'This is a fictional example. Use the portal for reference only.'
            : 'ScholarEase helps you prepare. Submit your application on the provider’s portal.'}
        </p>
        <SourceLink href={a.portal}>
          {a.id === 'ka-arya-vysya'
            ? 'View programme reference'
            : 'Visit official portal'}
        </SourceLink>
      </section>
      <section className="sd-card">
        <h3>Guidelines and help</h3>
        <div className="sd-links">
          <SourceLink href={a.source}>
            {a.demo ? 'Reference' : 'Official guidelines'}
          </SourceLink>
          {a.faq && <SourceLink href={a.faq}>Official FAQ</SourceLink>}
          {a.verified && <span>Reviewed {displayDate(a.verified)}</span>}
        </div>
        <AwardHelp key={a.id} award={a} />
      </section>
      <section className="sd-card sd-report">
        <h3>Already applied?</h3>
        <p>
          Update your tracker here. This status is entered by you and does not
          change the official application.
        </p>
        <label>
          External progress
          <select
            value={a.work.report || ''}
            onChange={(e) => work(a, { report: e.target.value })}
          >
            <option value="">No update yet</option>
            {['Applied externally', 'Approved', 'Rejected'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </section>
    </>
  )
}

function Progress({ a, index, jump, today, importing }) {
  const met = a.checks.filter((v) => v === true).length
  const failed = a.checks.filter((v) => v === false).length
  const unknown = a.checks.length - met - failed
  const listed = a.checklist.filter((c) => c.applies !== false)
  const available = listed.filter((c) => c.status === 'Available').length
  const closed = a.deadline && a.deadline < today
  const saved = !!a.work.draft
  const draft = a.fields.length
    ? saved
      ? 'Draft saved'
      : index === 3
        ? 'Editing'
        : 'Not started'
    : 'No form listed'
  const status = closed
    ? 'Applications closed'
    : failed
      ? 'Criteria not met'
      : unknown
        ? 'More details needed'
        : a.guidance
          ? 'Check current notice'
          : 'Potentially eligible'
  const advice = failed
    ? failed +
      (failed === 1 ? ' condition is' : ' conditions are') +
      ' not met. Check the highlighted requirements.'
    : unknown
      ? unknown +
        (unknown === 1 ? ' condition needs' : ' conditions need') +
        ' confirmation.'
      : a.guidance
        ? 'Confirm the latest conditions with the department.'
        : 'The provider makes the final decision.'
  const next =
    failed || unknown
      ? 1
      : available < listed.length
        ? 2
        : a.fields.length
          ? 3
          : 2
  const target = index === 0 ? next : index + 1
  const prompt =
    target === 1
      ? failed
        ? 'Review eligibility'
        : 'Check eligibility'
      : target === 2
        ? 'Review documents'
        : saved
          ? 'Continue draft'
          : 'Open application form'
  return (
    <aside className="sd-card sd-progress" aria-label="Your progress">
      <h3>Your progress</h3>
      <div
        aria-live="polite"
        className={
          'sd-status ' +
          (failed ? 'bad' : closed || unknown || a.guidance ? 'pending' : '')
        }
      >
        {closed || failed || unknown || a.guidance ? (
          <Info size={18} />
        ) : (
          <CircleCheck size={18} />
        )}
        <strong>{status}</strong>
      </div>
      <div className="sd-metrics">
        <div>
          <ListChecks />
          <span>Conditions met</span>
          <b>
            {met} of {a.checks.length}
          </b>
        </div>
        <div>
          <FileText />
          <span>{a.demo ? 'Documents ready' : 'Sample documents'}</span>
          <b>
            {listed.length ? available + ' of ' + listed.length : 'None listed'}
          </b>
        </div>
        <div>
          <PenLine />
          <span>Application Form</span>
          <b>{draft}</b>
        </div>
      </div>
      <p>
        {closed
          ? 'The student deadline has passed. You can still review your records.'
          : advice}
      </p>
      {index === 1 && (failed > 0 || a.guidance) && !a.demo && (
        <a
          className="mb-3"
          href={a.source}
          target="_blank"
          rel="noopener noreferrer"
        >
          Check provider guidelines <ExternalLink size={14} />
        </a>
      )}
      {!importing && index < 3 && (target !== 3 || a.fields.length > 0) && (
        <button className="sd-action" onClick={() => jump(target)}>
          {closed ? 'Review ' + steps[target].toLowerCase() : prompt}
          <ArrowRight size={17} />
        </button>
      )}
      {!a.demo && (
        <small>
          <ShieldCheck size={16} />
          Confirm the full document list with the provider.
        </small>
      )}
    </aside>
  )
}

export function AwardDetails({ children, offer, dirty, editing }) {
  const t = useCopy()
  const titles = t(steps, ['ಅವಲೋಕನ', 'ಅರ್ಹತೆ', 'ದಾಖಲೆಗಳು', 'ಅರ್ಜಿ ನಮೂನೆ', 'ಮುನ್ನೋಟ'])
  const {
    award: a,
    work,
    data,
    go,
    page,
    detailStep = 0,
    setDetailStep,
    returnPage = 'Discover',
    hasResults,
  } = useScholar()
  const index = page === 'Preview' ? 4 : page === 'Form' ? 3 : detailStep
  const previewReady =
    !editing && !!a.work.draft && a.fields.every((f) => f.valid && !f.conflict)
  const top = useRef(null)
  useEffect(() => {
    if (
      top.current?.scrollIntoView &&
      top.current.getBoundingClientRect().top < 65
    )
      top.current.scrollIntoView({ block: 'start' })
  }, [index, a.id, page])
  function jump(i) {
    if (index === i) return
    if (
      dirty.current &&
      !window.confirm('Leave this draft without saving your changes?')
    )
      return
    dirty.current = false
    setDetailStep?.(i >= 3 ? 0 : i)
    go(i === 4 ? 'Preview' : i === 3 ? 'Form' : 'Details')
  }
  function back() {
    if (
      !dirty.current ||
      window.confirm('Leave this draft without saving your changes?')
    )
      go(returnPage)
  }
  return (
    <div className="sd" ref={top}>
      <div className="sd-back">
        {(!hasResults || returnPage !== 'Discover') && (
          <button onClick={back}>
            <ArrowLeft size={16} />
            Back to{' '}
            {returnPage === 'Discover'
              ? 'scholarships'
              : pageLabels[returnPage].toLowerCase()}
          </button>
        )}
        <span>Practice workspace · Use synthetic files only</span>
      </div>
      <Header
        a={a}
        today={data.today}
        save={() => work(a, { saved: !a.work.saved })}
      />
      <nav className="sd-steps" aria-label="Scholarship preparation">
        {titles.map((title, i) => (
          <button
            key={title}
            aria-label={t('Step ', 'ಹಂತ ') + (i + 1) + ' ' + title}
            aria-current={index === i ? 'step' : undefined}
            disabled={
              (i === 3 && !a.fields.length) || (i === 4 && !previewReady)
            }
            onClick={() => jump(i)}
          >
            <span>{i + 1}</span>
            {title}
          </button>
        ))}
      </nav>
      <div
        className={index === 0 && !offer ? 'sd-layout first-step' : 'sd-layout'}
      >
        <div className="sd-content">
          {offer}
          {index === 0 ? <Overview a={a} work={work} /> : children}
        </div>
        <Progress
          a={a}
          index={index}
          today={data.today}
          jump={jump}
          importing={!!offer}
        />
      </div>
    </div>
  )
}
