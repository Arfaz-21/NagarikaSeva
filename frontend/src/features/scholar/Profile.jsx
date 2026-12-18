import { ReminderPreview } from './Expiry'
import { documentTitle, useCopy } from './documentChecklist'
import { certificateDates, permanentCaste, studyLevels } from './session'
import { useState, useEffect } from 'react'
import { useScholar, api, label, blank } from './session'

function EvidenceViewer({ kind, selection, analysis, retry }) {
  const t = useCopy()
  const { headers, run, tell, data } = useScholar()
  const [page, turn] = useState(0)
  const [count, pages] = useState(1)
  const [zoom, scale] = useState(1)
  const [image, show] = useState('')
  const [error, fail] = useState(false)
  const [ai, enable] = useState(false)
  const evidence = analysis?.evidence?.[selection]
  const token = headers.Authorization
  useEffect(() => {
    if (evidence) turn(evidence.page)
  }, [evidence])
  useEffect(() => {
    const controller = new AbortController()
    let url
    show('')
    fail(false)
    api
      .get('/preview', {
        params: { kind, page },
        headers: { Authorization: token },
        responseType: 'blob',
        signal: controller.signal,
      })
      .then((r) => {
        if (controller.signal.aborted) return
        pages(Number(r.headers['x-pages'] || 1))
        url = URL.createObjectURL(r.data)
        show(url)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [kind, page, token])
  function extractAgain() {
    if (
      !confirm(
        t(
          'Run local extraction again? Current edits stay until you choose individual suggestions.',
          'ಮತ್ತೆ ಓದಬೇಕೇ? ಸಲಹೆಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡುವವರೆಗೆ ನಿಮ್ಮ ತಿದ್ದುಪಡಿಗಳು ಉಳಿಯುತ್ತವೆ.',
        ),
      )
    )
      return
    run(async () => {
      const result = await api.post(
        '/reextract',
        { kind, consent: true, assist: ai },
        { headers, params: { rev: data.rev } },
      )
      retry(result.data)
      tell(
        t(
          'Review the new suggestions beside each field. Your saved values are unchanged.',
          'ಹೊಸ ಸಲಹೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ. ಉಳಿಸಿದ ವಿವರಗಳು ಬದಲಾಗಿಲ್ಲ.',
        ),
      )
    })
  }
  const box = evidence?.page === page ? evidence.box : null
  return (
    <aside className="panel xl:sticky xl:top-3 self-start">
      <h3>{t('Original document', 'ಮೂಲ ದಾಖಲೆ')}</h3>
      <div className="row">
        <button type="button" disabled={!page} onClick={() => turn(page - 1)}>
          {t('Previous', 'ಹಿಂದಿನದು')}
        </button>
        {page + 1} / {count}
        <button
          type="button"
          disabled={page + 1 >= count}
          onClick={() => turn(page + 1)}
        >
          {t('Next', 'ಮುಂದಿನದು')}
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom <= 1}
          onClick={() => scale(zoom - 0.5)}
        >
          -
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={zoom >= 3}
          onClick={() => scale(zoom + 0.5)}
        >
          +
        </button>
      </div>
      <div className="overflow-auto max-h-[52vh] mt-3 bg-slate-100">
        {image ? (
          <div className="relative" style={{ width: zoom * 100 + '%' }}>
            <img
              alt={kind + ' page ' + (page + 1)}
              src={image}
              className="w-full"
            />
            {box && (
              <span
                className="absolute ring-2 ring-amber-600 bg-yellow-300/30"
                style={{
                  left: box[0] * 100 + '%',
                  top: box[1] * 100 + '%',
                  width: box[2] * 100 + '%',
                  height: box[3] * 100 + '%',
                }}
              />
            )}
          </div>
        ) : error ? (
          t(
            'Preview unavailable. Reopen the document to retry.',
            'ಮುನ್ನೋಟ ಲಭ್ಯವಿಲ್ಲ. ದಾಖಲೆಯನ್ನು ಮತ್ತೆ ತೆರೆಯಿರಿ.',
          )
        ) : (
          t('Loading private preview...', 'ಮುನ್ನೋಟ ಲೋಡ್ ಆಗುತ್ತಿದೆ…')
        )}
      </div>
      <p className="my-3">
        {selection
          ? t(label(selection), kannadaFields[selection] || label(selection)) +
            (box
              ? t(' / source row highlighted', ' / ಮೂಲ ಸಾಲನ್ನು ಗುರುತಿಸಲಾಗಿದೆ')
              : t(' / source row unavailable', ' / ಮೂಲ ಸಾಲು ಲಭ್ಯವಿಲ್ಲ'))
          : t(
              'Select a field to locate its source.',
              'ಮೂಲವನ್ನು ನೋಡಲು ಒಂದು ವಿವರ ಆಯ್ಕೆಮಾಡಿ.',
            )}
      </p>
      <details>
        <summary>{t('Advanced options', 'ಹೆಚ್ಚುವರಿ ಆಯ್ಕೆಗಳು')}</summary>
        <label>
          <input
            type="checkbox"
            checked={ai}
            onChange={(e) => enable(e.target.checked)}
          />{' '}
          {t(
            'Allow local Ollama to review extracted text for this retry',
            'ಮತ್ತೊಮ್ಮೆ ಪರಿಶೀಲಿಸಲು ಸ್ಥಳೀಯ Ollama ಬಳಸಲು ಒಪ್ಪುತ್ತೇನೆ',
          )}
        </label>
        <button type="button" onClick={extractAgain}>
          {t('Extract again', 'ಮತ್ತೆ ಓದಿ')}
        </button>
      </details>
    </aside>
  )
}

const fieldNames = {
  sslc_institution: 'SSLC institution',
  puc_institution: 'PUC or diploma institution',
  level: 'Study level',
  identity: 'Aadhaar / ID (last four)',
  pin: 'PIN code',
  issued: 'Issue date',
  expires: 'Expiry date (only if applicable)',
  certificate: 'Certificate / RD number',
  dob: 'Date of birth',
  registration: 'Registration number / USN',
  total: 'Maximum marks',
  obtained: 'Marks obtained',
  account: 'Account (last four)',
  ifsc: 'IFSC',
  sgpa: 'SGPA',
  cgpa: 'CGPA',
  branch_name: 'Academic branch',
  amount_paid: 'Amount paid',
}

const kannadaFields = {
  name: 'ಹೆಸರು',
  dob: 'ಜನ್ಮ ದಿನಾಂಕ',
  gender: 'ಲಿಂಗ',
  address: 'ವಿಳಾಸ',
  state: 'ರಾಜ್ಯ',
  pin: 'ಪಿನ್ ಕೋಡ್',
  identity: 'ಆಧಾರ್ / ಗುರುತಿನ ಸಂಖ್ಯೆ (ಕೊನೆಯ ನಾಲ್ಕು ಅಂಕೆಗಳು)',
  parent: 'ಪೋಷಕರ ಹೆಸರು',
  income: 'ವಾರ್ಷಿಕ ಆದಾಯ',
  category: 'ವರ್ಗ',
  certificate: 'ಪ್ರಮಾಣಪತ್ರ / ಆರ್‌ಡಿ ಸಂಖ್ಯೆ',
  authority: 'ನೀಡಿದ ಪ್ರಾಧಿಕಾರ',
  issued: 'ನೀಡಿದ ದಿನಾಂಕ',
  expires: 'ಅವಧಿ ಮುಗಿಯುವ ದಿನಾಂಕ (ಅನ್ವಯಿಸಿದರೆ)',
  holder: 'ಖಾತೆದಾರರ ಹೆಸರು',
  bank: 'ಬ್ಯಾಂಕ್',
  branch: 'ಶಾಖೆ',
  account: 'ಖಾತೆ ಸಂಖ್ಯೆ (ಕೊನೆಯ ನಾಲ್ಕು ಅಂಕೆಗಳು)',
  registration: 'ನೋಂದಣಿ ಸಂಖ್ಯೆ / ಯುಎಸ್‌ಎನ್',
  institution: 'ಶಿಕ್ಷಣ ಸಂಸ್ಥೆ',
  board: 'ಮಂಡಳಿ',
  exam_year: 'ಪರೀಕ್ಷೆಯ ವರ್ಷ',
  total: 'ಒಟ್ಟು ಅಂಕಗಳು',
  obtained: 'ಪಡೆದ ಅಂಕಗಳು',
  percentage: 'ಶೇಕಡಾವಾರು',
  result: 'ಫಲಿತಾಂಶ',
  stream: 'ವಿಭಾಗ',
  qualification: 'ವಿದ್ಯಾರ್ಹತೆ',
  course: 'ಕೋರ್ಸ್',
  branch_name: 'ಶೈಕ್ಷಣಿಕ ವಿಭಾಗ',
  semester: 'ಸೆಮಿಸ್ಟರ್',
  year: 'ವರ್ಷ',
  academic_year: 'ಶೈಕ್ಷಣಿಕ ವರ್ಷ',
  amount_paid: 'ಪಾವತಿಸಿದ ಮೊತ್ತ',
  payment_date: 'ಪಾವತಿ ದಿನಾಂಕ',
  receipt: 'ರಸೀದಿ ಸಂಖ್ಯೆ',
  Validity: 'ಮಾನ್ಯತೆ',
  'Receipt details': 'ರಸೀದಿ ವಿವರಗಳು',
  'Certificate details': 'ಪ್ರಮಾಣಪತ್ರದ ವಿವರಗಳು',
}

export function Profile({ document, fromAward = false, fromDraft = false }) {
  const t = useCopy()
  const { data, kind, change, go, award } = useScholar()
  const doc = document && data.docs[kind]
  const [selection, focus] = useState('')
  const [candidate, retry] = useState(null)
  const analysis = candidate?.analysis || doc?.analysis
  const groups = doc ? { [kind]: data.kinds[kind] } : data.groups
  if (doc && data.meta[kind]) {
    const keys = data.meta[kind].split(' ')
    const details = keys.filter((k) => !['issued', 'expires'].includes(k))
    if (details.length)
      groups[
        kind.includes('receipt') ? 'Receipt details' : 'Certificate details'
      ] = details.join(' ')
    if (keys.includes('expires')) groups['Validity'] = 'issued expires'
  }
  const [values, set] = useState(doc ? doc.values : data.profile)
  const [autoExpiry, enableExpiry] = useState(() =>
    Boolean(
      doc &&
      kind === 'Income' &&
      (!doc.values.expires ||
        doc.analysis?.sources?.expires?.startsWith('Calculated')),
    ),
  )
  const dates = certificateDates(values)
  function editField(k, value) {
    const next = { ...values, [k]: value }
    if (k === 'expires') enableExpiry(false)
    if (autoExpiry && ['issued', 'category'].includes(k))
      next.expires = certificateDates(next).expires || null
    set(next)
  }
  const [choices, resolve] = useState({})
  const submit = (e) => {
    e.preventDefault()
    change(
      'put',
      '/profile',
      {
        values,
        choices,
        kind: doc ? kind : null,
        confirmed: true,
        auto_expiry: autoExpiry,
      },
      doc
        ? award
          ? 'Details'
          : 'Documents'
        : fromDraft
          ? 'Form'
          : fromAward
            ? 'Details'
            : 'Discover',
    )
  }
  return (
    <form className={doc ? 'dc-review-page' : ''} onSubmit={submit}>
      {fromAward && (
        <button
          type="button"
          onClick={() => go(fromDraft ? 'Form' : 'Details')}
        >
          {fromDraft ? 'Back to draft' : 'Back to scholarship'}
        </button>
      )}
      <h2>
        {doc
          ? t('Review details', 'ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ') +
            ' · ' +
            documentTitle(kind, t)
          : 'Student profile'}
      </h2>
      <p className="my-3">
        {doc
          ? t(
              'Correct any mistakes and leave unknown values blank.',
              'ತಪ್ಪುಗಳನ್ನು ಸರಿಪಡಿಸಿ. ತಿಳಿಯದ ವಿವರಗಳನ್ನು ಖಾಲಿ ಬಿಡಿ.',
            )
          : 'Only confirmed information is used. Leave optional fields empty.'}{' '}
        {t(
          'Enter only the last four digits for account and identity numbers.',
          'ಖಾತೆ ಮತ್ತು ಗುರುತಿನ ಸಂಖ್ಯೆಗಳ ಕೊನೆಯ ನಾಲ್ಕು ಅಂಕೆಗಳನ್ನು ಮಾತ್ರ ನಮೂದಿಸಿ.',
        )}
      </p>
      {doc && analysis && (
        <aside className="panel">
          <h3>{t('Extracted details', 'ದಾಖಲೆಯಿಂದ ಪಡೆದ ವಿವರಗಳು')}</h3>
          <p>
            {t('Suggested type', 'ಗುರುತಿಸಿದ ಪ್ರಕಾರ')}:{' '}
            {documentTitle(analysis.detected, t) || t('Uncertain', 'ಅಸ್ಪಷ್ಟ')} /
            {t('Selected', 'ಆಯ್ಕೆ')}: {documentTitle(kind, t)}
          </p>
          {analysis.detected && analysis.detected !== kind && (
            <p role="alert" className="text-amber-800">
              {t(
                'Possible type mismatch. Check the original. If the selected type is wrong, delete this upload and choose the correct type.',
                'ದಾಖಲೆಯ ಪ್ರಕಾರ ಹೊಂದಿಕೆಯಾಗದಿರಬಹುದು. ಮೂಲವನ್ನು ಪರಿಶೀಲಿಸಿ. ಪ್ರಕಾರ ತಪ್ಪಿದ್ದರೆ ಕಡತ ಅಳಿಸಿ ಸರಿಯಾದ ಪ್ರಕಾರ ಆಯ್ಕೆಮಾಡಿ.',
              )}
            </p>
          )}
          {analysis.method && (
            <p>
              {t('Read using', 'ಓದಿದ ವಿಧಾನ')} {analysis.method}
            </p>
          )}
          {analysis.engine && (
            <p>
              {t('Local AI', 'ಸ್ಥಳೀಯ AI')}: {analysis.engine}
            </p>
          )}
          <p>
            {Object.keys(analysis.sources).length}{' '}
            {t(
              'fields extracted. Check each value before confirming.',
              'ವಿವರಗಳನ್ನು ಪಡೆಯಲಾಗಿದೆ. ದೃಢೀಕರಿಸುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ.',
            )}
          </p>
        </aside>
      )}
      <div className={doc ? 'grid xl:grid-cols-2 gap-4 items-start' : ''}>
        {doc && (
          <EvidenceViewer
            kind={kind}
            selection={selection}
            analysis={analysis}
            retry={retry}
          />
        )}
        <div className="min-w-0">
          {Object.entries(groups).map(([group, keys]) => (
            <section key={group} className="panel">
              <h3>
                {doc
                  ? t(group, kannadaFields[group] || documentTitle(group, t))
                  : group}
              </h3>
              {group === 'Validity' && (
                <p className="mb-3">
                  {kind === 'Income' || kind === 'Category' ? (
                    <>
                      {permanentCaste(values.category)
                        ? kind === 'Income'
                          ? t(
                              'SC/ST caste proof remains valid until cancelled. The expiry date below applies to income only.',
                              'SC/ST ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ ರದ್ದಾಗುವವರೆಗೆ ಮಾನ್ಯ. ಕೆಳಗಿನ ದಿನಾಂಕ ಆದಾಯಕ್ಕೆ ಮಾತ್ರ ಅನ್ವಯಿಸುತ್ತದೆ.',
                            )
                          : t(
                              'SC/ST caste proof remains valid until cancelled. No expiry reminder is needed.',
                              'SC/ST ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ ರದ್ದಾಗುವವರೆಗೆ ಮಾನ್ಯ. ಜ್ಞಾಪನೆ ಅಗತ್ಯವಿಲ್ಲ.',
                            )
                        : kind === 'Income'
                          ? t(
                              'For Karnataka combined certificates, check the suggested five-year period. A printed date takes priority.',
                              'ಸೂಚಿಸಿದ ಐದು ವರ್ಷಗಳ ಅವಧಿ ಪರಿಶೀಲಿಸಿ. ಮುದ್ರಿತ ದಿನಾಂಕಕ್ಕೆ ಆದ್ಯತೆ ನೀಡಿ.',
                            )
                          : t(
                              'Check the dates printed on the caste certificate.',
                              'ಜಾತಿ ಪ್ರಮಾಣಪತ್ರದಲ್ಲಿನ ದಿನಾಂಕಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
                            )}
                      {autoExpiry && dates.renewal && (
                        <strong className="block">
                          {t('Last valid day', 'ಕೊನೆಯ ಮಾನ್ಯ ದಿನ')} {dates.expires}{' '}
                          · {t('Renew by', 'ನವೀಕರಣ ದಿನಾಂಕ')} {dates.renewal}
                        </strong>
                      )}
                      {kind === 'Income' && !autoExpiry && dates.renewal && (
                        <button
                          type="button"
                          onClick={() => {
                            enableExpiry(true)
                            set({ ...values, expires: dates.expires })
                          }}
                        >
                          {t('Use five-year suggestion', 'ಐದು ವರ್ಷಗಳ ಸಲಹೆ ಬಳಸಿ')}
                        </button>
                      )}
                    </>
                  ) : (
                    t(
                      'Use printed dates only. Leave expiry blank if unspecified.',
                      'ಮುದ್ರಿತ ದಿನಾಂಕಗಳನ್ನು ಮಾತ್ರ ಬಳಸಿ. ಅವಧಿ ನಮೂದಿಸದಿದ್ದರೆ ಖಾಲಿ ಬಿಡಿ.',
                    )
                  )}
                </p>
              )}
              <div
                className={
                  doc
                    ? 'grid sm:grid-cols-2 gap-4'
                    : 'grid sm:grid-cols-2 xl:grid-cols-3 gap-4'
                }
              >
                {keys.split(' ').map((k) => {
                  if (
                    k === 'expires' &&
                    kind === 'Category' &&
                    permanentCaste(values.category)
                  )
                    return null
                  const dest = doc ? data.mapping[kind]?.[k] || k : k
                  const suggestion = candidate?.values[k]
                  const source = doc?.analysis?.sources?.[k]
                  const manual =
                    doc &&
                    (values[k] !== doc.values[k] ||
                      source === 'Manual correction')
                  const strong =
                    doc?.analysis?.evidence?.[k]?.level === 'Strong evidence'
                  const type =
                    k in data.numbers
                      ? 'number'
                      : ['dob', 'issued', 'expires', 'payment_date'].includes(k)
                        ? 'date'
                        : k === 'email'
                          ? 'email'
                          : 'text'
                  const conflict =
                    doc &&
                    (!blank(values[k]) || data.sources[dest] === kind) &&
                    !blank(data.profile[dest]) &&
                    String(data.profile[dest]) !== String(values[k])
                  return (
                    <div key={k}>
                      <label>
                        {!doc && k === 'institution'
                          ? 'Current institution'
                          : (doc && t('', kannadaFields[k])) ||
                            fieldNames[k] ||
                            label(k.replace(/^(sslc|puc)_/, ''))}{' '}
                        {k === 'income' ? t('(annual ₹)', '(₹)') : ''}
                        {k === 'level' ? (
                          <select
                            value={values[k] ?? ''}
                            onChange={(e) => editField(k, e.target.value)}
                          >
                            <option value="">Choose level</option>
                            {studyLevels.map((level) => (
                              <option key={level}>{level}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={type}
                            onFocus={() => focus(k)}
                            min={type === 'number' ? 0 : undefined}
                            max={data.numbers[k]}
                            step="any"
                            placeholder={t('Unavailable', 'ಲಭ್ಯವಿಲ್ಲ')}
                            maxLength={
                              ['identity', 'account'].includes(k) ? 8 : 200
                            }
                            value={values[k] ?? ''}
                            onChange={(e) => {
                              editField(k, e.target.value)
                              resolve({ ...choices, [k]: '' })
                            }}
                          />
                        )}
                      </label>
                      {doc ? (
                        <div
                          className="text-xs mt-1"
                          style={{
                            color: blank(values[k])
                              ? '#64748b'
                              : manual
                                ? '#1d4ed8'
                                : strong
                                  ? '#047857'
                                  : '#92400e',
                          }}
                        >
                          {blank(values[k])
                            ? t('Unavailable', 'ಲಭ್ಯವಿಲ್ಲ')
                            : manual
                              ? t('Edited for review', 'ತಿದ್ದುಪಡಿ ಮಾಡಲಾಗಿದೆ')
                              : strong
                                ? t(
                                    'Strong evidence / verify',
                                    'ಮೂಲದೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ',
                                  )
                                : t(
                                    (source || 'Suggested') +
                                      ' / check original',
                                    'ಮೂಲದೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ',
                                  )}
                        </div>
                      ) : (
                        <small>{data.sources[dest]}</small>
                      )}
                      {!blank(suggestion) &&
                        String(suggestion) !== String(values[k] ?? '') && (
                          <button
                            className="mt-2"
                            type="button"
                            onClick={() => {
                              focus(k)
                              editField(k, suggestion)
                              resolve({ ...choices, [k]: '' })
                            }}
                          >
                            {t('Use suggestion', 'ಸಲಹೆ ಬಳಸಿ')}: {suggestion}
                          </button>
                        )}
                      {conflict && (
                        <label className="text-amber-800 block">
                          {t('Conflict with', 'ಹೊಂದಿಕೆಯಾಗದ ದಾಖಲೆ:')}{' '}
                          {data.sources[dest]}
                          <select
                            required
                            value={choices[k] || ''}
                            onChange={(e) =>
                              resolve({ ...choices, [k]: e.target.value })
                            }
                          >
                            <option value="">
                              {t('Resolve conflict', 'ಸರಿಯಾದ ವಿವರ ಆಯ್ಕೆಮಾಡಿ')}
                            </option>
                            <option value="keep">
                              {t('Keep', 'ಉಳಿಸಿ')} {data.profile[dest]}
                            </option>
                            {!blank(values[k]) && (
                              <option value="replace">
                                {t(
                                  'Replace with reviewed value',
                                  'ಪರಿಶೀಲಿಸಿದ ವಿವರ ಬಳಸಿ',
                                )}
                              </option>
                            )}
                          </select>
                        </label>
                      )}
                    </div>
                  )
                })}
              </div>
              {group === 'Validity' && (
                <ReminderPreview
                  kind={kind}
                  values={values}
                  today={data.today}
                />
              )}
            </section>
          ))}
        </div>
      </div>
      {doc && (
        <label className="block my-3">
          <input type="checkbox" required />{' '}
          {t(
            'I checked the document type, validity and values.',
            'ದಾಖಲೆಯ ಪ್ರಕಾರ, ಮಾನ್ಯತೆ ಮತ್ತು ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿದ್ದೇನೆ.',
          )}
        </label>
      )}
      <div className="row">
        <button className="primary">
          {doc ? t('Confirm & Save', 'ದೃಢೀಕರಿಸಿ ಮತ್ತು ಉಳಿಸಿ') : 'Confirm and save'}
        </button>
        <button type="button" onClick={() => go('Documents')}>
          {t('My documents', 'ನನ್ನ ದಾಖಲೆಗಳು')}
        </button>
        {!doc && (
          <button
            type="button"
            onClick={() =>
              confirm(
                'Permanently delete your account, uploads and applications?',
              ) && change('delete', '/account', null, null, 'Account deleted')
            }
          >
            Delete account
          </button>
        )}
      </div>
    </form>
  )
}
