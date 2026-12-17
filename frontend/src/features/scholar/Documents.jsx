import { DocumentList } from './Expiry'
import { documentName } from './session'
import { useState, useEffect, useRef } from 'react'
import { useScholar, api } from './session'

export function Documents() {
  const {
    data,
    go,
    kind,
    choose,
    change,
    headers,
    run,
    tell,
    progress,
  } = useScholar()
  const input = useRef(null)
  const [file, setFile] = useState()
  const [url, setUrl] = useState('')
  const [assist, enableAI] = useState(false)
  const [consent, agree] = useState(false)
  const [preview, show] = useState(null)
  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])
  function pick(f) {
    if (!f) return
    if (!/\.(pdf|png|jpe?g)$/i.test(f.name) || f.size > 5242880 || !f.size) {
      tell('Choose a PDF, PNG or JPEG up to 5 MB.')
      setFile(null)
      return
    }
    setFile(f)
    enableAI(false)
    agree(false)
  }
  function replace(k) {
    choose(k)
    setFile(null)
    enableAI(false)
    agree(false)
    input.current.value = ''
    input.current.focus()
    input.current.scrollIntoView({ block: 'center' })
  }
  function remove(k) {
    if (
      confirm(
        'Delete this document and profile values from it? Manual drafts remain.',
      )
    ) {
      setUrl('')
      change('delete', '/documents?kind=' + encodeURIComponent(k))
    }
  }
  function upload() {
    if (
      data.docs[kind] &&
      !confirm('Replace this file and clear profile values sourced from it?')
    )
      return
    const b = new FormData()
    Object.entries({ kind, consent, assist, file, rev: data.rev }).forEach(
      ([k, v]) => b.append(k, v),
    )
    change(
      'post',
      '/documents',
      b,
      'Verify',
      'Extraction complete. Review all fields.',
    )
  }
  function view(k, page = 0) {
    run(async () => {
      const r = await api.get('/preview', {
        params: { kind: k, page },
        headers,
        responseType: 'blob',
      })
      setUrl(URL.createObjectURL(r.data))
      show({ k, page, total: Number(r.headers['x-pages']) })
    })
  }
  return (
    <>
      <section className="panel grid gap-4">
        <h2>My document vault</h2>
        <p>
          Upload a synthetic file, check the extracted details, then confirm
          them to reuse them across applications.
        </p>
        {data.renewals?.length > 0 && (
          <button className="justify-self-start" onClick={() => go('Alerts')}>
            View certificate reminders ({data.renewals.length})
          </button>
        )}
        <label>
          Document type
          <select
            value={kind}
            onChange={(e) => {
              choose(e.target.value)
              agree(false)
            }}
          >
            <option value="Auto">Detect document type</option>
            {Object.keys(data.kinds).map((k) => (
              <option key={k} value={k}>
                {documentName(k)}
              </option>
            ))}
          </select>
          {['Auto', 'Income', 'Category'].includes(kind) && (
            <small>
              Upload a combined income and caste certificate once under Income
              and caste. For income only, leave category blank.
            </small>
          )}
        </label>
        {data.docs[kind] && (
          <div className="rounded-xl bg-amber-50 p-3 text-amber-950">
            Replacing {documentName(kind)}. Upload a renewed copy and confirm
            its dates to update reminders.
          </div>
        )}
        <label
          className="p-6 bg-slate-50 rounded-xl border-2 border-dashed"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            pick(e.dataTransfer.files[0])
          }}
        >
          Drop here or choose a file · PDF, PNG, JPG or JPEG · 5 MB
          <input
            ref={input}
            type="file"
            accept=".png,.jpg,.jpeg,.pdf"
            onChange={(e) => pick(e.target.files[0])}
          />
          {file?.name}
        </label>
        <label>
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => agree(e.target.checked)}
          />{' '}
          I consent to encrypted storage and local OCR of this file for
          scholarship preparation.
        </label>
        <label className="p-3 rounded-xl bg-teal-50">
          <input
            type="checkbox"
            checked={assist}
            onChange={(e) => enableAI(e.target.checked)}
          />{' '}
          Use local Ollama to identify this document and suggest missing fields.
          I consent to processing extracted text on this computer. This may take
          a minute.
        </label>
        {progress !== null && (
          <progress aria-label="Upload progress" max="100" value={progress} />
        )}
        <button
          disabled={!file || !consent}
          className="primary"
          onClick={upload}
        >
          {data.docs[kind] ? 'Replace' : 'Upload'} and review
        </button>
        {!data.onboard && (
          <button onClick={() => change('put', '/profile', {}, 'Overview')}>
            Skip remaining documents
          </button>
        )}
      </section>
      <section className="panel">
        <h2>My files</h2>
        <DocumentList view={view} remove={remove} replace={replace} />
        {url && (
          <>
            <div className="row">
              <button
                disabled={!preview.page}
                onClick={() => view(preview.k, preview.page - 1)}
              >
                Previous
              </button>
              {preview.page + 1} / {preview.total}
              <button
                disabled={preview.page + 1 >= preview.total}
                onClick={() => view(preview.k, preview.page + 1)}
              >
                Next
              </button>
              <button onClick={() => setUrl('')}>Close</button>
            </div>
            <img src={url} alt={preview.k + ' private preview'} />
          </>
        )}
      </section>
      <details className="panel">
        <summary>File storage and account expiry</summary>
        <p className="my-3">
          Files are encrypted and can be replaced or deleted.{' '}
          {data.keep
            ? 'Automatic account expiry is off.'
            : 'Your account expires after 180 days without signing in.'}{' '}
          Submitted simulations keep their field values until account deletion.
        </p>
        <label>
          <input
            type="checkbox"
            checked={!!data.keep}
            onChange={(e) =>
              change('put', '/retention', { keep: e.target.checked })
            }
          />{' '}
          Keep my account and saved data until I delete them
        </label>
      </details>
    </>
  )
}
