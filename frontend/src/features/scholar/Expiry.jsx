import { BellRing, CalendarClock, CircleAlert, ShieldCheck } from 'lucide-react'
import { displayDate } from './AwardHelp'
import { documentTitle, useCopy } from './documentChecklist'
import { Link } from 'react-router-dom'
import { certificateGuide } from '../../certificates/scholarCertificates'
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
  const t = useCopy()
  if (kind === 'Category' && permanentCaste(values.category)) return null
  const start = reminderDate(values.expires)
  if (!start) return null
  const invalid = values.issued && values.issued > values.expires
  return (
    <div className="sr-preview" role="status">
      <CalendarClock size={17} />
      {invalid
        ? t(
            'Expiry cannot be earlier than issue.',
            'ಮುಕ್ತಾಯ ದಿನಾಂಕ ನೀಡಿದ ದಿನಾಂಕಕ್ಕಿಂತ ಹಿಂದಿರಬಾರದು.',
          )
        : values.expires < today
          ? t(
              'This document has expired. Upload a current copy.',
              'ಅವಧಿ ಮುಗಿದಿದೆ. ಹೊಸ ಪ್ರತಿ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
            )
          : values.expires === today
            ? t('Today is the last valid day.', 'ಇಂದು ಕೊನೆಯ ಮಾನ್ಯ ದಿನ.')
            : start <= today
              ? t(
                  'The renewal window has started. Your alert will appear after confirmation.',
                  'ನವೀಕರಣ ಸಮಯ ಬಂದಿದೆ. ದೃಢೀಕರಿಸಿದ ನಂತರ ಜ್ಞಾಪನೆ ಕಾಣಿಸುತ್ತದೆ.',
                )
              : t(
                  'In-app reminders start ' +
                    displayDate(start) +
                    ' after you confirm this date.',
                  'ದೃಢೀಕರಿಸಿದ ನಂತರ ಜ್ಞಾಪನೆ ಪ್ರಾರಂಭ: ' + start,
                )}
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
  const t = useCopy()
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
          {t('Caste valid until cancelled', 'ರದ್ದಾಗುವವರೆಗೆ ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ ಮಾನ್ಯ')}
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
              {incomeOnly ? t('Income · ', 'ಆದಾಯ · ') : ''}
              {t(
                urgent ? countdown(info.days_left) : 'Valid',
                info.days_left < 0 ? 'ಅವಧಿ ಮುಗಿದಿದೆ' : 'ಮಾನ್ಯತೆಯ ಕೊನೆಯ ದಿನ',
              )}{' '}
              · {t(displayDate(info.expires), info.expires)}
            </span>
            {!urgent && (
              <small>
                {t(
                  'Reminder starts ' + displayDate(info.remind_on),
                  'ಜ್ಞಾಪನೆ ಪ್ರಾರಂಭ: ' + info.remind_on,
                )}
              </small>
            )}
          </>
        ) : (
          <span className="sr-badge neutral">
            {t(
              incomeOnly ? 'Income expiry unconfirmed' : 'Expiry unconfirmed',
              'ಮುಕ್ತಾಯ ದಿನಾಂಕ ದೃಢೀಕರಿಸಿಲ್ಲ',
            )}
          </span>
        ))}
    </div>
  )
}

export function Renewals() {
  const t = useCopy()
  const { data, choose, go, setUploadTarget } = useScholar()
  const kinds = data.renewals || []
  if (!kinds.length) return null
  return (
    <section
      className="panel sr-renewals"
      aria-label={t('Certificate reminders', 'ಪ್ರಮಾಣಪತ್ರ ಜ್ಞಾಪನೆಗಳು')}
    >
      <div className="sr-heading">
        <BellRing size={20} />
        <h2>{t('Certificate reminders', 'ಪ್ರಮಾಣಪತ್ರ ಜ್ಞಾಪನೆಗಳು')}</h2>
        <span>{kinds.length}</span>
      </div>
      <p>
        {t(
          'Reminders start one month before expiry and stay here until you update the document.',
          'ಅವಧಿ ಮುಗಿಯುವ ಒಂದು ತಿಂಗಳ ಮೊದಲು ಜ್ಞಾಪನೆ ಪ್ರಾರಂಭವಾಗುತ್ತದೆ. ದಾಖಲೆ ನವೀಕರಿಸುವವರೆಗೆ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',
        )}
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
                {info.permanent_caste
                  ? t('Income proof', 'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ')
                  : t(documentName(kind), documentTitle(kind, t))}{' '}
                ·{' '}
                {t(
                  countdown(info.days_left),
                  late
                    ? 'ಅವಧಿ ಮುಗಿದಿದೆ'
                    : info.days_left === 0
                      ? 'ಇಂದು ಅವಧಿ ಮುಗಿಯುತ್ತದೆ'
                      : info.days_left + ' ದಿನಗಳು ಬಾಕಿ',
                )}
              </strong>
              <p>
                {late
                  ? t('Expired on ', 'ಅವಧಿ ಮುಗಿದ ದಿನ ')
                  : t('Last valid day · ', 'ಕೊನೆಯ ಮಾನ್ಯ ದಿನ · ')}
                <time dateTime={info.expires}>
                  {t(displayDate(info.expires), info.expires)}
                </time>
                {info.permanent_caste &&
                  t(
                    ' · Caste proof remains valid until cancelled.',
                    ' · ರದ್ದಾಗುವವರೆಗೆ ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ ಮಾನ್ಯ.',
                  )}
              </p>
            </div>
            <div className="sr-actions">
              {certificateGuide(kind) && (
                <Link
                  className="font-semibold underline"
                  to={certificateGuide(kind)}
                >
                  {t('View certificate guide', 'ಪ್ರಮಾಣಪತ್ರದ ಮಾರ್ಗದರ್ಶಿ ನೋಡಿ')}
                </Link>
              )}
              <button
                onClick={() => {
                  choose(kind)
                  go('Verify')
                }}
              >
                {t('Review date', 'ದಿನಾಂಕ ಪರಿಶೀಲಿಸಿ')}
              </button>
              <button
                onClick={() => {
                  choose(kind)
                  setUploadTarget(kind)
                  go('Documents')
                }}
              >
                {t('Upload replacement', 'ಹೊಸ ಪ್ರತಿ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ')}
              </button>
            </div>
          </article>
        )
      })}
    </section>
  )
}
