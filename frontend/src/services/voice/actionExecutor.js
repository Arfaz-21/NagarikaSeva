/**
 * Safely executes validated SevaMitra website actions and reports
 * explicit success/failure status back to WebsiteContext.
 */

import { validateFrontendAction } from './actionValidator.js'

function highlightDomField({ fieldId, fieldLabel }) {
  if (typeof document === 'undefined') return false

  let target = null
  if (fieldId) {
    target =
      document.querySelector(`[data-voice-field="${fieldId}"]`) ||
      document.getElementById(fieldId) ||
      document.querySelector(`[name="${fieldId}"]`)
  }

  if (!target && fieldLabel) {
    const normalized = fieldLabel.toLowerCase()
    const labels = Array.from(document.querySelectorAll('label'))
    const matchLabel = labels.find((lbl) => (lbl.textContent || '').toLowerCase().includes(normalized))
    if (matchLabel) {
      target =
        (matchLabel.htmlFor && document.getElementById(matchLabel.htmlFor)) ||
        matchLabel.parentElement?.querySelector('input, select, textarea')
    }
  }

  if (!target) return false

  target.scrollIntoView({ behavior: 'smooth', block: 'center' })
  target.focus?.()
  target.classList.add('ring-4', 'ring-amber-400', 'border-amber-500')
  setTimeout(() => {
    target.classList.remove('ring-4', 'ring-amber-400', 'border-amber-500')
  }, 3500)
  return true
}

export function executeVoiceAction(rawAction, { navigate, syncContext, setActiveActionCard } = {}) {
  const check = validateFrontendAction(rawAction)
  if (!check.valid) {
    const failedResult = {
      ok: false,
      actionType: rawAction?.type || 'UNKNOWN',
      message: `Blocked unsafe or invalid action: ${check.reason}`,
    }
    syncContext?.({ lastActionResult: failedResult })
    return failedResult
  }

  const { type, label, payload } = check.action
  let result = { ok: true, actionType: type, message: `${label || type} completed.` }

  try {
    switch (type) {
      case 'NAVIGATE':
        if (payload.route === '__BACK__') {
          navigate?.(-1)
          result.message = 'Navigated back to the previous page.'
        } else {
          navigate?.(payload.route)
          result.message = `Navigated to ${payload.route}.`
        }
        break

      case 'OPEN_SCHOLARSHIP':
        navigate?.('/scholarship')
        if (payload.name || payload.scholarshipId) {
          syncContext?.({
            selectedScholarship: {
              id: payload.scholarshipId || payload.name,
              name: payload.name || payload.scholarshipId,
            },
          })
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('jansetu:open-scholarship', { detail: payload }))
          }
        }
        result.message = `Opened Scholarships dashboard${payload.name ? ` (${payload.name})` : ''}.`
        break

      case 'OPEN_SERVICE':
        navigate?.('/certificates')
        syncContext?.({
          selectedCertificate: {
            id: payload.serviceId,
            name: payload.serviceName,
          },
          searchFilters: { query: payload.searchQuery },
        })
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('jansetu:open-service', { detail: payload }))
        }
        result.message = `Opened ${payload.serviceName} on Certificates dashboard.`
        break

      case 'SHOW_CHECKLIST':
      case 'SHOW_APPLICATION_STEPS':
      case 'SHOW_APPLICATION_STATUS':
      case 'SHOW_SERVICE_CENTRES':
      case 'EXPLAIN_FIELD':
      case 'PREVIEW_AUTOFILL':
        setActiveActionCard?.({ type, label, payload })
        result.message = `Displayed ${label || type}.`
        break

      case 'OPEN_FORM':
        navigate?.(payload.route)
        syncContext?.({ activeForm: payload.formId })
        if (typeof window !== 'undefined') {
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('jansetu:open-form', { detail: payload }))
          }, 80)
        }
        result.message = `Opened ${payload.formId} form.`
        break

      case 'HIGHLIGHT_FIELD': {
        const found = highlightDomField(payload)
        if (!found) {
          result = {
            ok: false,
            actionType: type,
            message: `Could not locate field "${payload.fieldLabel || payload.fieldId}" on the current page.`,
          }
        } else {
          result.message = `Highlighted field "${payload.fieldLabel || payload.fieldId}".`
        }
        break
      }

      case 'OPEN_OFFICIAL_URL': {
        if (typeof window === 'undefined') {
          result = { ok: false, actionType: type, message: 'Browser window unavailable.' }
          break
        }
        const opened = window.open(payload.url, '_blank', 'noopener,noreferrer')
        if (!opened) {
          // Popup blocked; still provide a clickable card so the student can open it directly
          setActiveActionCard?.({
            type: 'OPEN_OFFICIAL_URL',
            label: 'Official Government Portal',
            payload,
          })
          result = {
            ok: false,
            actionType: type,
            message: 'Browser blocked automatic popup; added a direct portal button in the assistant panel.',
          }
        } else {
          result.message = `Opened official portal (${payload.url}) in a new tab.`
        }
        break
      }

      default:
        result = { ok: false, actionType: type, message: 'Unsupported action.' }
    }
  } catch (err) {
    result = {
      ok: false,
      actionType: type,
      message: err?.message || 'Action execution failed.',
    }
  }

  syncContext?.({ lastActionResult: result })
  return result
}
