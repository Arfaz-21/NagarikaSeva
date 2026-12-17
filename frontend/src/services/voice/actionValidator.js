/**
 * Independent frontend validation for structured voice assistant actions.
 * Mirrors backend allowlists so neither compromised responses nor tampered actions
 * can run arbitrary code, routes, or external URLs.
 */

export const APPROVED_ACTIONS = new Set([
  'NAVIGATE',
  'OPEN_SCHOLARSHIP',
  'OPEN_SERVICE',
  'SHOW_CHECKLIST',
  'SHOW_APPLICATION_STEPS',
  'OPEN_FORM',
  'HIGHLIGHT_FIELD',
  'EXPLAIN_FIELD',
  'SHOW_APPLICATION_STATUS',
  'SHOW_SERVICE_CENTRES',
  'OPEN_OFFICIAL_URL',
  'PREVIEW_AUTOFILL',
])

export const APPROVED_ROUTES = new Set([
  '/',
  '/scholarship',
  '/certificates',
  '/schemes',
  '/schemes/find',
  '/schemes/results',
  '/schemes/tracker',
  '/jobs',
  '/jobs/central',
  '/jobs/karnataka',
  '/jobs/eligibility',
  '/jobs/results',
  '/jobs/tracker',
  '__BACK__',
])

export const APPROVED_FORMS = new Set([
  'add-certificate',
  'scheme-assessment',
  'document-upload',
])

export const APPROVED_OFFICIAL_HOSTS = new Set([
  'nadakacheri.karnataka.gov.in',
  'sevasindhu.karnataka.gov.in',
  'ssp.postmatric.karnataka.gov.in',
  'scholarships.gov.in',
  'bbmp.gov.in',
  'www.sbiashascholarship.org',
  'pmkisan.gov.in',
  'kmfnandini.coop',
  'mudra.org.in',
  'standupmitra.in',
  'karnataka.gov.in',
])

function isAllowedOfficialUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    return (
      APPROVED_OFFICIAL_HOSTS.has(host) ||
      host.endsWith('.karnataka.gov.in') ||
      host === 'scholarships.gov.in'
    )
  } catch {
    return false
  }
}

export function validateFrontendAction(action) {
  if (!action || typeof action !== 'object' || Array.isArray(action)) {
    return { valid: false, reason: 'Invalid action object.' }
  }

  const type = typeof action.type === 'string' ? action.type.trim().toUpperCase() : ''
  if (!APPROVED_ACTIONS.has(type)) {
    return { valid: false, reason: `Action "${type}" is not approved.` }
  }

  const payload = action.payload && typeof action.payload === 'object' ? action.payload : {}

  switch (type) {
    case 'NAVIGATE':
      if (!APPROVED_ROUTES.has(payload.route)) {
        return { valid: false, reason: `Route "${payload.route}" is not allowed.` }
      }
      return { valid: true, action: { ...action, type, payload } }

    case 'OPEN_SCHOLARSHIP':
      return {
        valid: true,
        action: {
          ...action,
          type,
          payload: { ...payload, route: '/scholarship' },
        },
      }

    case 'OPEN_SERVICE':
      if (typeof payload.serviceId !== 'string' || !payload.serviceId.trim()) {
        return { valid: false, reason: 'Missing serviceId.' }
      }
      return {
        valid: true,
        action: {
          ...action,
          type,
          payload: { ...payload, route: '/certificates' },
        },
      }

    case 'SHOW_CHECKLIST':
      if (!Array.isArray(payload.items) || payload.items.length === 0) {
        return { valid: false, reason: 'Checklist has no items.' }
      }
      return { valid: true, action: { ...action, type, payload } }

    case 'SHOW_APPLICATION_STEPS': {
      const hasOnline = Array.isArray(payload.onlineSteps) && payload.onlineSteps.length > 0
      const hasOffline = Array.isArray(payload.offlineSteps) && payload.offlineSteps.length > 0
      if (!hasOnline && !hasOffline) {
        return { valid: false, reason: 'Application steps are empty.' }
      }
      if (payload.officialWebsite && !isAllowedOfficialUrl(payload.officialWebsite)) {
        return { valid: false, reason: 'Unapproved officialWebsite in steps.' }
      }
      return { valid: true, action: { ...action, type, payload } }
    }

    case 'OPEN_FORM':
      if (!APPROVED_FORMS.has(payload.formId)) {
        return { valid: false, reason: `Form "${payload.formId}" is not approved.` }
      }
      return { valid: true, action: { ...action, type, payload } }

    case 'HIGHLIGHT_FIELD':
    case 'EXPLAIN_FIELD':
      if (!payload.fieldId && !payload.fieldLabel) {
        return { valid: false, reason: 'Field identifier or label is required.' }
      }
      return { valid: true, action: { ...action, type, payload } }

    case 'SHOW_APPLICATION_STATUS':
      if (payload.portalUrl && !isAllowedOfficialUrl(payload.portalUrl)) {
        return { valid: false, reason: 'Status portal URL is not approved.' }
      }
      return { valid: true, action: { ...action, type, payload } }

    case 'SHOW_SERVICE_CENTRES':
      if (!Array.isArray(payload.centres) || payload.centres.length === 0) {
        return { valid: false, reason: 'Service centres list is empty.' }
      }
      return { valid: true, action: { ...action, type, payload } }

    case 'OPEN_OFFICIAL_URL':
      if (!isAllowedOfficialUrl(payload.url)) {
        return { valid: false, reason: 'External URL is not on the verified official allowlist.' }
      }
      return { valid: true, action: { ...action, type, payload } }

    case 'PREVIEW_AUTOFILL':
      if (!APPROVED_FORMS.has(payload.formId)) {
        return { valid: false, reason: `Autofill form "${payload.formId}" is not approved.` }
      }
      return { valid: true, action: { ...action, type, payload } }

    default:
      return { valid: false, reason: 'Unsupported action.' }
  }
}
