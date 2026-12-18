import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Circle,
  CreditCard,
  Eye,
  FileText,
  GraduationCap,
  Landmark,
  LockKeyhole,
  Upload,
  XCircle,
} from 'lucide-react'
import { useScholar } from './session'
import { Validity } from './Expiry'
import { certificateGuide } from '../../certificates/scholarCertificates'
import { DocumentUpload } from './DocumentUpload'
import {
  checklist,
  linkedKinds,
  documentTitle,
  useCopy,
} from './documentChecklist'
import './documents.css'

const states = {
  confirmed: [CheckCircle2, 'Confirmed', 'ದೃಢೀಕರಿಸಲಾಗಿದೆ'],
  soon: [AlertTriangle, 'Expiring soon', 'ಶೀಘ್ರದಲ್ಲೇ ಅವಧಿ ಮುಗಿಯಲಿದೆ'],
  expired: [XCircle, 'Expired', 'ಅವಧಿ ಮುಗಿದಿದೆ'],
  replace: [XCircle, 'New copy needed', 'ಹೊಸ ಪ್ರತಿ ಅಗತ್ಯವಿದೆ'],
  review: [AlertTriangle, 'Needs review', 'ಪರಿಶೀಲನೆ ಅಗತ್ಯವಿದೆ'],
  missing: [Circle, 'Not uploaded', 'ಅಪ್‌ಲೋಡ್ ಮಾಡಿಲ್ಲ'],
}

export function UploadedDocuments({ actions = false }) {
  const { data, award, choose, go } = useScholar()
  const t = useCopy()
  const uploaded = checklist(data, null, []).cards
  const linked = linkedKinds(award)
  const heading = t('My uploaded documents', 'ನಾನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ದಾಖಲೆಗಳು')
  return (
    <section className="sd-card dc-vault print:hidden" aria-label={heading}>
      <h3>
        {heading} · {uploaded.length}
      </h3>
      <p>
        {uploaded.length
          ? t(
              'Only documents marked Linked are included in this application.',
              'ಲಿಂಕ್ ಮಾಡಿದ ದಾಖಲೆಗಳನ್ನು ಮಾತ್ರ ಈ ಅರ್ಜಿಯಲ್ಲಿ ಸೇರಿಸಲಾಗಿದೆ.',
            )
          : t('No documents uploaded yet.', 'ಇನ್ನೂ ದಾಖಲೆಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿಲ್ಲ.')}
      </p>
      <ul>
        {uploaded.map(({ kind, status }) => {
          const [Icon, en, kn] = states[status]
          return (
            <li key={kind} className={'dc-line dc-' + status}>
              <div>
                <strong>{documentTitle(kind, t)}</strong>
                <div className="dc-status">
                  <Icon size={14} />
                  {t(en, kn)}
                </div>
              </div>
              <span>
                {linked.has(kind)
                  ? t('Linked', 'ಲಿಂಕ್ ಮಾಡಲಾಗಿದೆ')
                  : t('Vault only', 'ಸಂಗ್ರಹದಲ್ಲಿ ಮಾತ್ರ')}
              </span>
              {actions && (
                <button
                  onClick={() => {
                    choose(kind)
                    go('Verify')
                  }}
                >
                  <Eye size={15} />
                  {status === 'review'
                    ? t('Review', 'ಪರಿಶೀಲಿಸಿ')
                    : t('View', 'ವೀಕ್ಷಿಸಿ')}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function DocumentCard({ item, open }) {
  const { choose, go, change } = useScholar()
  const t = useCopy()
  const { kind, status, doc, proofs, banks } = item
  const [Indicator, en, kn] = states[status]
  const Icon =
    kind === 'Identity'
      ? CreditCard
      : kind === 'Bank passbook'
        ? Landmark
        : ['SSLC', 'PUC or diploma', 'Previous year'].includes(kind)
          ? GraduationCap
          : FileText
  const renew = status === 'soon' || status === 'expired'
  const guide = renew && certificateGuide(kind)
  const review = () => {
    choose(kind)
    go('Verify')
  }
  function remove() {
    if (
      confirm(
        t(
          'Delete this document and profile values from it? Manual drafts remain.',
          'ಈ ದಾಖಲೆ ಮತ್ತು ಅದರಿಂದ ಪಡೆದ ಪ್ರೊಫೈಲ್ ವಿವರಗಳನ್ನು ಅಳಿಸಬೇಕೇ? ಕರಡುಗಳು ಉಳಿಯುತ್ತವೆ.',
        ),
      )
    ) {
      change('delete', '/documents?kind=' + encodeURIComponent(kind))
    }
  }
  const title = documentTitle(kind, t)
  return (
    <article aria-label={title} className={'dc-card dc-' + status}>
      <div className="dc-top">
        <span className="dc-icon">
          <Icon size={24} />
        </span>
        <div>
          <h3>{title}</h3>
          <span className="dc-status">
            <Indicator size={14} />
            {t(en, kn)}
          </span>
        </div>
      </div>
      {banks.length > 0 && <small>{banks.join(', ')}</small>}
      {kind === 'Previous year' && (
        <small>{t('Previous academic year', 'ಹಿಂದಿನ ಶೈಕ್ಷಣಿಕ ವರ್ಷ')}</small>
      )}
      {proofs.includes('Category') && kind === 'Income' && (
        <small>
          {t(
            'Caste proof uses the same certificate.',
            'ಜಾತಿ ದೃಢೀಕರಣಕ್ಕೂ ಇದೇ ಪ್ರಮಾಣಪತ್ರ ಬಳಕೆಯಾಗುತ್ತದೆ.',
          )}
        </small>
      )}
      <Validity doc={doc} proof={proofs.includes(kind) ? kind : proofs[0]} />
      <div className="dc-actions">
        {!doc ? (
          <button className="primary" onClick={() => open(kind)}>
            <Upload size={16} />
            {t('Upload', 'ಅಪ್‌ಲೋಡ್')}
          </button>
        ) : guide ? (
          <Link to={guide}>
            {t('Renew', 'ನವೀಕರಿಸಿ')} <ArrowUpRight size={16} />
          </Link>
        ) : status === 'replace' || renew ? (
          <button className="primary" onClick={() => open(kind)}>
            {t('Replace', 'ಬದಲಿಸಿ')}
          </button>
        ) : (
          <button onClick={review}>
            <Eye size={16} />
            {status === 'review' ? t('Review', 'ಪರಿಶೀಲಿಸಿ') : t('View', 'ನೋಡಿ')}
          </button>
        )}
        {doc && (
          <details>
            <summary>{t('Manage', 'ನಿರ್ವಹಿಸಿ')}</summary>
            <div className="dc-buttons">
              {(renew || status === 'replace') && (
                <button onClick={review}>{t('View', 'ನೋಡಿ')}</button>
              )}
              {(guide || (!renew && status !== 'replace')) && (
                <button onClick={() => open(kind)}>
                  {t('Replace', 'ಬದಲಿಸಿ')}
                </button>
              )}
              <button className="dc-delete" onClick={remove}>
                {t('Delete', 'ಅಳಿಸಿ')}
              </button>
            </div>
          </details>
        )}
      </div>
    </article>
  )
}

export function Documents({ embedded = false }) {
  const {
    data,
    award,
    go,
    change,
    choose,
    tell,
    uploadTarget,
    setUploadTarget,
  } = useScholar()
  const t = useCopy()
  const { cards, pending } = checklist(data, award)
  const extras = embedded
    ? []
    : checklist(data, null, Object.keys(data.kinds)).cards.filter(
        ({ kind }) =>
          !cards.some(
            (card) => card.kind === kind || card.proofs.includes(kind),
          ),
      )
  const [active, setActive] = useState(() =>
    [...cards, ...extras].some((c) => c.kind === uploadTarget)
      ? uploadTarget
      : '',
  )
  const [other, setOther] = useState('Auto')
  useEffect(() => {
    if (uploadTarget) setUploadTarget('')
  }, [uploadTarget, setUploadTarget])
  const requirements = award?.checklist.filter(
    (check) => check.applies !== false,
  )
  const total = requirements?.length ?? cards.length
  const done = requirements
    ? requirements.filter((check) => check.status === 'Available').length
    : cards.filter((c) => ['confirmed', 'soon'].includes(c.status)).length
  function open(kind) {
    choose(kind || 'Auto')
    tell('')
    setActive(kind)
    setUploadTarget?.('')
  }
  return (
    <div className="dc">
      {embedded && <UploadedDocuments actions />}
      <section className="dc-header">
        <h2>
          {embedded
            ? t(
                'Scholarship document requirements',
                'ವಿದ್ಯಾರ್ಥಿವೇತನಕ್ಕೆ ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳು',
              )
            : t('Upload Your Documents', 'ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ')}
        </h2>
        <p>
          {t(
            "Upload once. We'll extract your details automatically.",
            'ಒಮ್ಮೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪಡೆಯುತ್ತೇವೆ.',
          )}
        </p>
        {award && !embedded && <strong>{award.name}</strong>}
        {award && !award.demo && (
          <small>
            {t(
              'Sample checklist. Check the official guidelines for the full list.',
              'ಇದು ಮಾದರಿ ಪಟ್ಟಿ. ಸಂಪೂರ್ಣ ಪಟ್ಟಿಗೆ ಅಧಿಕೃತ ಮಾರ್ಗಸೂಚಿ ನೋಡಿ.',
            )}
          </small>
        )}
        {!!total && (
          <div className="dc-progress">
            <div className="dc-line">
              <strong>
                {t(
                  done + ' of ' + total + ' documents confirmed',
                  total + ' ದಾಖಲೆಗಳಲ್ಲಿ ' + done + ' ದೃಢೀಕರಿಸಲಾಗಿದೆ',
                )}
              </strong>
              <b>{Math.round((100 * done) / total)}%</b>
            </div>
            <div
              className="dc-meter"
              role="progressbar"
              aria-label={t('Confirmed documents', 'ದೃಢೀಕರಿಸಿದ ದಾಖಲೆಗಳು')}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={done}
            >
              {Array.from({ length: total }, (_, i) => (
                <span key={i} className={i < done ? 'filled' : ''} />
              ))}
            </div>
          </div>
        )}
      </section>
      {pending.map((req) => (
        <div className="dc-line dc-condition" key={req.kind}>
          <span>
            {t('Check whether you need', 'ಅಗತ್ಯವಿದೆಯೇ ಪರಿಶೀಲಿಸಿ')}{' '}
            {documentTitle(req.kind, t)}
          </span>
          <button onClick={() => go('AwardProfile')}>
            {t('Check profile', 'ಪ್ರೊಫೈಲ್ ಪರಿಶೀಲಿಸಿ')}
          </button>
        </div>
      ))}
      {!cards.length && !pending.length && (
        <p>{t('No documents listed.', 'ಯಾವುದೇ ದಾಖಲೆಗಳನ್ನು ಪಟ್ಟಿ ಮಾಡಿಲ್ಲ.')}</p>
      )}
      {active && (
        <DocumentUpload key={active} kind={active} close={() => open('')} />
      )}
      <div className="dc-grid">
        {cards.map((item) => (
          <DocumentCard item={item} key={item.kind} open={open} />
        ))}
      </div>
      {extras.length > 0 && (
        <section>
          <h3>
            {t('Additional documents (optional)', 'ಹೆಚ್ಚುವರಿ ದಾಖಲೆಗಳು (ಐಚ್ಛಿಕ)')}
          </h3>
          <div className="dc-grid">
            {extras.map((item) => (
              <DocumentCard item={item} key={item.kind} open={open} />
            ))}
          </div>
        </section>
      )}
      {!active && !award && (
        <details className="dc-extra">
          <summary>
            {t(
              'Other documents or automatic detection',
              'ಇತರ ದಾಖಲೆಗಳು ಅಥವಾ ಸ್ವಯಂ ಗುರುತಿಸುವಿಕೆ',
            )}
          </summary>
          <div className="dc-line">
            <label>
              {t('Document type', 'ದಾಖಲೆ ಪ್ರಕಾರ')}
              <select value={other} onChange={(e) => setOther(e.target.value)}>
                {['Auto', ...Object.keys(data.kinds)].map((k) => (
                  <option value={k} key={k}>
                    {documentTitle(k, t)}
                  </option>
                ))}
              </select>
            </label>
            <button onClick={() => open(other)}>
              {t('Choose document', 'ದಾಖಲೆ ಆಯ್ಕೆಮಾಡಿ')}
            </button>
          </div>
        </details>
      )}
      <p className="dc-privacy">
        <LockKeyhole size={16} />
        {t(
          'Practice workspace. Use synthetic files only. Files are encrypted.',
          'ಅಭ್ಯಾಸಕ್ಕಾಗಿ ಕೃತಕ ಕಡತಗಳನ್ನು ಮಾತ್ರ ಬಳಸಿ. ಕಡತಗಳನ್ನು ಗೂಢಲಿಪೀಕರಿಸಲಾಗುತ್ತದೆ.',
        )}
      </p>
      {!embedded && (
        <>
          <div className="dc-buttons">
            {data.renewals?.length > 0 && (
              <button onClick={() => go('Alerts')}>
                {t('View certificate reminders', 'ಪ್ರಮಾಣಪತ್ರ ಜ್ಞಾಪನೆಗಳು')} (
                {data.renewals.length})
              </button>
            )}
            {!data.onboard && !award && (
              <button onClick={() => change('put', '/profile', {}, 'Discover')}>
                {t('Skip remaining documents', 'ಉಳಿದ ದಾಖಲೆಗಳನ್ನು ಬಿಟ್ಟುಬಿಡಿ')}
              </button>
            )}
          </div>
          <details className="dc-extra">
            <summary>
              {t('File storage and account expiry', 'ಕಡತ ಸಂಗ್ರಹ ಮತ್ತು ಖಾತೆ ಅವಧಿ')}
            </summary>
            <p>
              {data.keep
                ? t(
                    'Automatic account expiry is off.',
                    'ಖಾತೆಯ ಸ್ವಯಂ ಮುಕ್ತಾಯ ನಿಷ್ಕ್ರಿಯವಾಗಿದೆ.',
                  )
                : t(
                    'Your account expires after 180 days without signing in.',
                    '180 ದಿನಗಳವರೆಗೆ ಸೈನ್ ಇನ್ ಮಾಡದಿದ್ದರೆ ಖಾತೆಯ ಅವಧಿ ಮುಗಿಯುತ್ತದೆ.',
                  )}{' '}
              {t(
                'Submitted simulations keep their field values until account deletion.',
                'ಖಾತೆ ಅಳಿಸುವವರೆಗೆ ಮಾದರಿ ಅರ್ಜಿಗಳ ವಿವರಗಳು ಉಳಿಯುತ್ತವೆ.',
              )}
            </p>
            <label className="dc-check">
              <input
                type="checkbox"
                checked={!!data.keep}
                onChange={(e) =>
                  change('put', '/retention', { keep: e.target.checked })
                }
              />
              {t(
                'Keep my account and saved data until I delete them',
                'ನಾನು ಅಳಿಸುವವರೆಗೆ ನನ್ನ ಖಾತೆ ಮತ್ತು ವಿವರಗಳನ್ನು ಉಳಿಸಿ',
              )}
            </label>
          </details>
        </>
      )}
    </div>
  )
}
