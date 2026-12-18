import {
  BellRing,
  CalendarClock,
  CircleAlert,
  ShieldCheck,
  FileCheck2,
} from 'lucide-react'
import { displayDate } from './AwardHelp'
import { useScholar, documentName, permanentCaste } from './session'

export function reminderDate(expires) {
  if (!expires) return ''
  const date = new Date(expires + 'T00:00:00Z')
  if (!Number.isFinite(date.getTime())) return ''
  const day = date.getUTCDate()
  date.setUTCDate(0)
  date.setUTCDate(Math.min(day, date.getUTCDate()))
  return date.toISOString().slice(0, 10)
}

export function ReminderPreview({ kind, values, today }) {
  if (kind === 'Category' && permanentCaste(values.category)) return null
  const start = reminderDate(values.expires)
  if (!start) return null
  const invalid = values.issued && values.issued > values.expires
  return (
    <div className="sr-preview" role="status">
      <CalendarClock size={17} />
      {invalid
        ? 'Expiry cannot be earlier than issue.'
        : values.expires < today
          ? 'This document has expired. Upload a current copy.'
          : values.expires === today
            ? 'Today is the last valid day.'
            : start <= today
              ? 'The renewal window has started. Your alert will appear after confirmation.'
              : 'In-app reminders start ' +
                displayDate(start) +
                ' after you confirm this date.'}
    </div>
  )
}

function countdown(days) {
  if (days < 0) return 'Expired'
  if (days === 0) return 'Expires today'
  if (days === 1) return 'Expires tomorrow'
  return 'Expires in ' + days + ' days'
}

export function Validity({ doc, proof }) {
  if (!doc || doc.status !== 'Available') return null
  const info = doc.expiry
  if (!info || info.status === 'No expiry applicable') return null
  const caste = info.permanent_caste && proof === 'Category'
  const urgent = info.status === 'Expired' || info.status === 'Expiring soon'
  const incomeOnly = info.permanent_caste && !caste
  return (
    <div className="sr-validity">
      {info.permanent_caste && (
        <span className="sr-badge good">
          <ShieldCheck size={15} />
          Caste valid until cancelled
        </span>
      )}
      {!caste &&
        (info.expires ? (
          <>
            <span
              className={
                'sr-badge ' +
                (urgent ? (info.days_left < 0 ? 'late' : 'soon') : 'good')
              }
            >
              <CalendarClock size={15} />
              {incomeOnly ? 'Income · ' : ''}
              {urgent ? countdown(info.days_left) : 'Valid'} ·{' '}
              {displayDate(info.expires)}
            </span>
            {!urgent && (
              <small>Reminder starts {displayDate(info.remind_on)}</small>
            )}
          </>
        ) : (
          <span className="sr-badge neutral">
            {incomeOnly ? 'Income expiry unconfirmed' : 'Expiry unconfirmed'}
          </span>
        ))}
    </div>
  )
}

export function Renewals() {
  const { data, choose, go } = useScholar()
  const kinds = data.renewals || []
  if (!kinds.length) return null
  return (
    <section className="panel sr-renewals" aria-label="Certificate reminders">
      <div className="sr-heading">
        <BellRing size={20} />
        <h2>Certificate reminders</h2>
        <span>{kinds.length}</span>
      </div>
      <p>
        Reminders start one month before expiry and stay here until you update
        the document.
      </p>
      {kinds.map((kind) => {
        const doc = data.docs[kind]
        const info = doc.expiry
        const late = info.days_left < 0
        const Icon = late ? CircleAlert : CalendarClock
        return (
          <article
            key={kind}
            className={'sr-reminder ' + (late ? 'late' : 'soon')}
          >
            <Icon size={21} />
            <div>
              <strong>
                {info.permanent_caste ? 'Income proof' : documentName(kind)} ·{' '}
                {countdown(info.days_left)}
              </strong>
              <p>
                {late ? 'Expired on ' : 'Last valid day · '}
                <time dateTime={info.expires}>{displayDate(info.expires)}</time>
                {info.permanent_caste &&
                  ' · Caste proof remains valid until cancelled.'}
              </p>
            </div>
            <div className="sr-actions">
              <button
                onClick={() => {
                  choose(kind)
                  go('Verify')
                }}
              >
                Review date
              </button>
              <button
                onClick={() => {
                  choose(kind)
                  go('Documents')
                }}
              >
                Upload replacement
              </button>
            </div>
          </article>
        )
      })}
    </section>
  )
}

export function DocumentList({ view, remove, replace }) {
  const { data, go, choose } = useScholar()
  const files = Object.entries(data.docs)
  if (!files.length) return <p>No uploads yet.</p>
  return (
    <>
      <p className="sr-note">
        Confirm the dates on each file. ScholarEase shows reminders here and in
        Alerts one month before expiry.
      </p>
      {files.map(([kind, doc]) => (
        <article className="sr-file" key={kind}>
          <div className="sr-file-info">
            <div className="sr-heading">
              <FileCheck2 size={18} />
              <strong>{documentName(kind)}</strong>
            </div>
            <p>
              {doc.status === 'Available'
                ? 'Details confirmed'
                : 'Review extracted details'}
              {doc.values.issued &&
                doc.status === 'Available' &&
                ' · Issued ' + displayDate(doc.values.issued)}
            </p>
            <Validity doc={doc} proof={kind} />
          </div>
          <div className="sr-actions">
            <button onClick={() => view(kind)}>Preview</button>
            <button
              onClick={() => {
                choose(kind)
                go('Verify')
              }}
            >
              Review
            </button>
            <button onClick={() => replace(kind)}>Replace</button>
            <button className="sr-delete" onClick={() => remove(kind)}>
              Delete
            </button>
          </div>
        </article>
      ))}
    </>
  )
}
