import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  CloudUpload,
  FileCheck2,
  LockKeyhole,
  ScanLine,
  X,
} from 'lucide-react'
import { useScholar } from './session'
import { documentTitle, useCopy } from './documentChecklist'

export function DocumentUpload({ kind, close }) {
  const { data, tell, change, progress } = useScholar()
  const t = useCopy()
  const input = useRef(null)
  const panel = useRef(null)
  const [file, setFile] = useState(null)
  const [url, setUrl] = useState('')
  const [assist, enableAI] = useState(false)
  const [consent, agree] = useState(false)
  const [drag, setDrag] = useState(false)
  const [sending, setSending] = useState(false)
  const replacing = !!data.docs[kind]
  const pdf = /\.pdf$/i.test(file?.name || '')
  useEffect(() => {
    panel.current.focus({ preventScroll: true })
    panel.current.scrollIntoView?.({ block: 'nearest' })
  }, [])
  useEffect(() => {
    if (!file || !URL.createObjectURL) return
    const src = URL.createObjectURL(
      pdf ? file.slice(0, file.size, 'application/pdf') : file,
    )
    setUrl(src)
    return () => URL.revokeObjectURL(src)
  }, [file, pdf])

  function pick(next) {
    if (sending || !next) return
    agree(false)
    enableAI(false)
    setUrl('')
    if (
      !/\.(pdf|png|jpe?g)$/i.test(next.name) ||
      next.size > 5242880 ||
      !next.size
    ) {
      tell(
        t(
          'Choose a PDF, PNG or JPEG up to 5 MB.',
          '5 MB ವರೆಗಿನ PDF, PNG ಅಥವಾ JPEG ಆಯ್ಕೆಮಾಡಿ.',
        ),
      )
      setFile(null)
      return
    }
    tell('')
    setFile(next)
  }
  function browse(camera) {
    const el = input.current
    el.value = ''
    el.accept = camera ? 'image/jpeg,image/png' : '.png,.jpg,.jpeg,.pdf'
    if (camera) el.setAttribute('capture', 'environment')
    else el.removeAttribute('capture')
    el.click()
  }
  async function upload() {
    if (!file || !consent || sending) return
    if (
      replacing &&
      !confirm(
        t(
          'Replace this file and clear profile values sourced from it?',
          'ಈ ಕಡತವನ್ನು ಬದಲಿಸಿ ಅದರಿಂದ ಪಡೆದ ಪ್ರೊಫೈಲ್ ವಿವರಗಳನ್ನು ತೆರವುಗೊಳಿಸಬೇಕೇ?',
        ),
      )
    )
      return
    const body = new FormData()
    Object.entries({ kind, consent, assist, file, rev: data.rev }).forEach(
      ([k, v]) => body.append(k, v),
    )
    setSending(true)
    try {
      await change(
        'post',
        '/documents',
        body,
        'Verify',
        t(
          'Extraction complete. Review all fields.',
          'ವಿವರಗಳನ್ನು ಪಡೆಯಲಾಗಿದೆ. ಎಲ್ಲಾ ಮಾಹಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
        ),
      )
    } finally {
      setSending(false)
    }
  }
  const extracting = progress === 100
  return (
    <div className="dc-upload" ref={panel} tabIndex={-1}>
      <div className="dc-line">
        <strong>{documentTitle(kind, t)}</strong>
        <button onClick={close} aria-label={t('Close upload', 'ಮುಚ್ಚಿ')}>
          <X size={18} />
        </button>
      </div>
      {kind === 'Income' && (
        <p>
          {t(
            'One combined certificate can cover both income and caste. For income only, leave caste blank.',
            'ಆದಾಯ ಮತ್ತು ಜಾತಿಗೆ ಒಂದೇ ಸಂಯುಕ್ತ ಪ್ರಮಾಣಪತ್ರ ಸಾಕು. ಆದಾಯ ಮಾತ್ರ ಇದ್ದರೆ ಜಾತಿ ಖಾಲಿ ಬಿಡಿ.',
          )}
        </p>
      )}
      <div
        className={'dc-drop' + (drag ? ' is-over' : '')}
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDrag(false)
          pick(e.dataTransfer.files[0])
        }}
      >
        <input
          type="file"
          hidden
          ref={input}
          accept=".png,.jpg,.jpeg,.pdf"
          aria-label={t('Select document', 'ದಾಖಲೆ ಆಯ್ಕೆಮಾಡಿ')}
          onChange={(e) => pick(e.target.files[0])}
        />
        {file ? (
          <>
            {url &&
              (pdf ? (
                <object
                  type="application/pdf"
                  data={url}
                  aria-label={t('PDF preview', 'PDF ಮುನ್ನೋಟ')}
                >
                  <FileCheck2 />
                </object>
              ) : (
                <img src={url} alt={t('File preview', 'ಕಡತದ ಮುನ್ನೋಟ')} />
              ))}
            <strong>
              {file.name} · {Math.ceil(file.size / 1024)} KB
            </strong>
            {pdf && url && (
              <a href={url} target="_blank" rel="noopener noreferrer">
                {t('Open PDF preview', 'PDF ಮುನ್ನೋಟ ತೆರೆಯಿರಿ')}
              </a>
            )}
          </>
        ) : (
          <>
            <CloudUpload size={34} aria-hidden="true" />
            <strong>
              {t('Drag and drop your file here', 'ಕಡತವನ್ನು ಇಲ್ಲಿಗೆ ಎಳೆದು ಬಿಡಿ')}
            </strong>
            <small>PDF, JPG, PNG · {t('Up to 5 MB', 'ಗರಿಷ್ಠ 5 MB')}</small>
          </>
        )}
        <div className="dc-buttons">
          <button onClick={() => browse(false)}>
            {file
              ? t('Change file', 'ಕಡತ ಬದಲಿಸಿ')
              : t('Choose file', 'ಕಡತ ಆಯ್ಕೆಮಾಡಿ')}
          </button>
          <button className="dc-camera" onClick={() => browse(true)}>
            <Camera size={17} />
            {t('Use camera', 'ಕ್ಯಾಮೆರಾ ಬಳಸಿ')}
          </button>
        </div>
      </div>
      <label className="dc-check">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => agree(e.target.checked)}
        />
        {t(
          'I consent to encrypted storage and local text extraction for my scholarship application.',
          'ವಿದ್ಯಾರ್ಥಿವೇತನ ಅರ್ಜಿಗಾಗಿ ನನ್ನ ಕಡತವನ್ನು ಗೂಢಲಿಪೀಕರಿಸಿ ಸಂಗ್ರಹಿಸಲು ಮತ್ತು ಈ ಸಾಧನದಲ್ಲೇ ಪಠ್ಯವನ್ನು ಓದಲು ನಾನು ಒಪ್ಪುತ್ತೇನೆ.',
        )}
      </label>
      <details>
        <summary>{t('Advanced options', 'ಹೆಚ್ಚುವರಿ ಆಯ್ಕೆಗಳು')}</summary>
        <label className="dc-check">
          <input
            type="checkbox"
            checked={assist}
            onChange={(e) => enableAI(e.target.checked)}
          />
          {t(
            'Allow local AI (Ollama) to identify this document and suggest missing fields from its text. This may take a minute.',
            'ದಾಖಲೆಯನ್ನು ಗುರುತಿಸಿ ಖಾಲಿ ವಿವರಗಳನ್ನು ಸೂಚಿಸಲು ಸ್ಥಳೀಯ AI (Ollama) ಬಳಸಲು ಒಪ್ಪುತ್ತೇನೆ. ಒಂದು ನಿಮಿಷ ಬೇಕಾಗಬಹುದು.',
          )}
        </label>
      </details>
      {sending ? (
        <div role="status" className="dc-processing">
          <ScanLine size={20} />
          {extracting
            ? t('Reading your document…', 'ದಾಖಲೆಯನ್ನು ಓದಲಾಗುತ್ತಿದೆ…')
            : t('Uploading…', 'ಅಪ್‌ಲೋಡ್ ಆಗುತ್ತಿದೆ…')}
          <progress
            max="100"
            value={extracting ? undefined : (progress ?? 0)}
            aria-label={t('Upload progress', 'ಅಪ್‌ಲೋಡ್ ಪ್ರಗತಿ')}
          />
        </div>
      ) : (
        <button
          disabled={!file || !consent}
          className="primary"
          onClick={upload}
        >
          <LockKeyhole size={16} />
          {replacing
            ? t('Replace and review', 'ಬದಲಿಸಿ ಮತ್ತು ಪರಿಶೀಲಿಸಿ')
            : t('Upload and review', 'ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಮತ್ತು ಪರಿಶೀಲಿಸಿ')}
        </button>
      )}
    </div>
  )
}
