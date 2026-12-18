/**
 * Strict backend schema and allowlist validator for SevaMitra website actions.
 * Prevents arbitrary JavaScript, unapproved routes, or unverified external URLs.
 */

const APPROVED_ACTION_TYPES = new Set([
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

const APPROVED_APP_ROUTES = new Set([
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

const APPROVED_FORM_IDS = new Set([
  'add-certificate',
  'scheme-assessment',
  'document-upload',
])

const APPROVED_OFFICIAL_HOSTS = new Set([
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

const ROUTE_ALIASES = {
  home: '/',
  '/': '/',
  scholarship: '/scholarship',
  scholarships: '/scholarship',
  '/scholarship': '/scholarship',
  certificate: '/certificates',
  certificates: '/certificates',
  '/certificates': '/certificates',
  scheme: '/schemes',
  schemes: '/schemes',
  '/schemes': '/schemes',
  '/schemes/find': '/schemes/find',
  '/schemes/results': '/schemes/results',
  '/schemes/tracker': '/schemes/tracker',
  jobs: '/jobs',
  '/jobs': '/jobs',
  '/jobs/central': '/jobs/central',
  '/jobs/karnataka': '/jobs/karnataka',
  '/jobs/eligibility': '/jobs/eligibility',
  '/jobs/results': '/jobs/results',
  '/jobs/tracker': '/jobs/tracker',
  back: '__BACK__',
  '__back__': '__BACK__',
}

function cleanPlainString(val, maxLen = 160) {
  if (typeof val !== 'string') return ''
  return val
    .replace(/[\u0000-\u001F\u007F<>`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

function cleanStringArray(arr, maxItems = 10, maxItemLen = 160) {
  if (!Array.isArray(arr)) return []
  return arr
    .map((item) => cleanPlainString(item, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems)
}

function validateOfficialUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, reason: 'Missing URL.' }
  }
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:') {
      return { valid: false, reason: 'Only HTTPS official URLs are permitted.' }
    }
    const host = parsed.hostname.toLowerCase()
    const isAllowed =
      APPROVED_OFFICIAL_HOSTS.has(host) ||
      host.endsWith('.karnataka.gov.in') ||
      host === 'scholarships.gov.in'
    if (!isAllowed) {
      return { valid: false, reason: `Domain "${host}" is not on the verified official portal allowlist.` }
    }
    return { valid: true, url: parsed.toString() }
  } catch {
    return { valid: false, reason: 'Invalid URL format.' }
  }
}

function validateSuggestedAction(rawAction, { serviceKnowledge = null, scholarshipAdapter = null } = {}) {
  if (!rawAction || typeof rawAction !== 'object' || Array.isArray(rawAction)) {
    return { valid: false, reason: 'Action must be an object.' }
  }

  const type = cleanPlainString(rawAction.type, 40).toUpperCase()
  if (!APPROVED_ACTION_TYPES.has(type)) {
    return { valid: false, reason: `Unsupported action type: ${type || 'empty'}` }
  }

  const rawPayload =
    rawAction.payload && typeof rawAction.payload === 'object' && !Array.isArray(rawAction.payload)
      ? rawAction.payload
      : {}

  const label = cleanPlainString(rawAction.label || rawPayload.label, 80)

  switch (type) {
    case 'NAVIGATE': {
      const candidate = cleanPlainString(rawPayload.route || rawAction.target, 60).toLowerCase()
      const route = ROUTE_ALIASES[candidate]
      if (!route || !APPROVED_APP_ROUTES.has(route)) {
        return { valid: false, reason: `Unapproved navigation route: ${candidate}` }
      }
      return {
        valid: true,
        action: {
          type,
          label: label || (route === '__BACK__' ? 'Go Back' : `Go to ${route === '/' ? 'Home' : route.slice(1)}`),
          payload: { route },
        },
      }
    }

    case 'OPEN_SCHOLARSHIP': {
      const scholarshipId = cleanPlainString(rawPayload.scholarshipId || rawAction.target, 80)
      const matched = scholarshipAdapter?.getScholarshipById?.(scholarshipId) || null
      return {
        valid: true,
        action: {
          type,
          label: label || (matched ? `Open ${matched.name}` : 'Open Scholarships Dashboard'),
          payload: {
            route: '/scholarship',
            scholarshipId: matched?.id || scholarshipId || null,
            name: matched?.name || cleanPlainString(rawPayload.name, 100) || null,
          },
        },
      }
    }

    case 'OPEN_SERVICE': {
      const serviceId = cleanPlainString(rawPayload.serviceId || rawAction.target, 80).toLowerCase()
      const service = serviceKnowledge?.getServiceById?.(serviceId) || null
      if (!service) {
        return { valid: false, reason: `Unknown government service ID: ${serviceId}` }
      }
      return {
        valid: true,
        action: {
          type,
          label: label || `Open ${service.serviceName}`,
          payload: {
            route: '/certificates',
            serviceId: service.id,
            serviceName: service.serviceName,
            searchQuery: service.serviceName,
          },
        },
      }
    }

    case 'SHOW_CHECKLIST': {
      const serviceId = cleanPlainString(rawPayload.serviceId || rawAction.target, 80).toLowerCase()
      const service = serviceKnowledge?.getServiceById?.(serviceId) || null
      const items = service
        ? service.requiredDocuments
        : cleanStringArray(rawPayload.items, 10, 180)
      if (items.length === 0) {
        return { valid: false, reason: 'Checklist requires a known serviceId or non-empty items.' }
      }
      return {
        valid: true,
        action: {
          type,
          label: label || `${service ? service.serviceName : 'Document'} Checklist`,
          payload: {
            serviceId: service?.id || null,
            title: service ? `${service.serviceName} — Required Documents` : cleanPlainString(rawPayload.title, 100) || 'Required Documents',
            items,
          },
        },
      }
    }

    case 'SHOW_APPLICATION_STEPS': {
      const serviceId = cleanPlainString(rawPayload.serviceId || rawAction.target, 80).toLowerCase()
      const service = serviceKnowledge?.getServiceById?.(serviceId) || null
      const modeRaw = cleanPlainString(rawPayload.mode, 20).toLowerCase()
      const mode = modeRaw === 'offline' || modeRaw === 'online' ? modeRaw : 'both'

      if (!service && !Array.isArray(rawPayload.steps)) {
        return { valid: false, reason: 'Application steps require a known serviceId or steps array.' }
      }

      return {
        valid: true,
        action: {
          type,
          label: label || `${service ? service.serviceName : 'Application'} Steps`,
          payload: {
            serviceId: service?.id || null,
            title: service ? `${service.serviceName} — Application Steps` : cleanPlainString(rawPayload.title, 100) || 'Application Steps',
            mode,
            onlineSteps: service ? service.onlineProcedure : cleanStringArray(rawPayload.steps, 8, 220),
            offlineSteps: service ? service.offlineProcedure : [],
            officialWebsite: service?.officialWebsite || null,
          },
        },
      }
    }

    case 'OPEN_FORM': {
      const formId = cleanPlainString(rawPayload.formId || rawAction.target, 60).toLowerCase()
      if (!APPROVED_FORM_IDS.has(formId)) {
        return { valid: false, reason: `Unapproved formId: ${formId}` }
      }
      const route =
        formId === 'add-certificate'
          ? '/certificates'
          : formId === 'scheme-assessment'
            ? '/schemes'
            : '/scholarship'
      return {
        valid: true,
        action: {
          type,
          label: label || `Open ${formId.replace(/-/g, ' ')}`,
          payload: { formId, route },
        },
      }
    }

    case 'HIGHLIGHT_FIELD': {
      const fieldId = cleanPlainString(rawPayload.fieldId || rawAction.target, 60).replace(/[^a-zA-Z0-9_-]/g, '')
      const fieldLabel = cleanPlainString(rawPayload.fieldLabel || rawPayload.label, 80)
      if (!fieldId && !fieldLabel) {
        return { valid: false, reason: 'HIGHLIGHT_FIELD requires a valid fieldId or fieldLabel.' }
      }
      return {
        valid: true,
        action: {
          type,
          label: label || `Highlight ${fieldLabel || fieldId}`,
          payload: { fieldId: fieldId || null, fieldLabel: fieldLabel || null },
        },
      }
    }

    case 'EXPLAIN_FIELD': {
      const fieldId = cleanPlainString(rawPayload.fieldId || rawAction.target, 60).replace(/[^a-zA-Z0-9_-]/g, '')
      const fieldLabel = cleanPlainString(rawPayload.fieldLabel || rawAction.target, 80)
      const explanation = cleanPlainString(rawPayload.explanation, 320)
      if (!fieldLabel && !fieldId) {
        return { valid: false, reason: 'EXPLAIN_FIELD requires a field name or ID.' }
      }
      return {
        valid: true,
        action: {
          type,
          label: label || `Explain ${fieldLabel || fieldId}`,
          payload: {
            fieldId: fieldId || null,
            fieldLabel: fieldLabel || fieldId,
            explanation: explanation || 'Enter the exact detail as printed on your official ID or school record.',
          },
        },
      }
    }

    case 'SHOW_APPLICATION_STATUS': {
      const urlCheck = rawPayload.portalUrl ? validateOfficialUrl(rawPayload.portalUrl) : null
      return {
        valid: true,
        action: {
          type,
          label: label || 'Check Application Status',
          payload: {
            serviceId: cleanPlainString(rawPayload.serviceId, 60) || null,
            portalUrl: urlCheck?.valid ? urlCheck.url : 'https://nadakacheri.karnataka.gov.in',
            note:
              cleanPlainString(rawPayload.note, 220) ||
              'Live government application tracking requires your RD/acknowledgement number on the official portal.',
          },
        },
      }
    }

    case 'SHOW_SERVICE_CENTRES': {
      const serviceId = cleanPlainString(rawPayload.serviceId || rawAction.target, 80).toLowerCase()
      const service = serviceKnowledge?.getServiceById?.(serviceId) || null
      return {
        valid: true,
        action: {
          type,
          label: label || 'Karnataka Service Centres',
          payload: {
            serviceId: service?.id || null,
            centres: [
              'Nadakacheri (Atalji Janasnehi Kendra — Taluk / Hobli level)',
              'Grama One (Rural citizen service centres)',
              'Karnataka One / Bangalore One (Urban citizen centres)',
              'Bapuji Seva Kendra (Gram Panchayat level)',
            ],
            note: 'Exact centre address and working hours depend on your district/taluk; verify locally before visiting.',
          },
        },
      }
    }

    case 'OPEN_OFFICIAL_URL': {
      const candidateUrl = cleanPlainString(rawPayload.url || rawAction.target, 240)
      const urlCheck = validateOfficialUrl(candidateUrl)
      if (!urlCheck.valid) {
        return { valid: false, reason: urlCheck.reason }
      }
      return {
        valid: true,
        action: {
          type,
          label: label || 'Open Official Portal',
          payload: {
            url: urlCheck.url,
          },
        },
      }
    }

    case 'PREVIEW_AUTOFILL': {
      const formId = cleanPlainString(rawPayload.formId || rawAction.target, 60).toLowerCase()
      if (!APPROVED_FORM_IDS.has(formId)) {
        return { valid: false, reason: `Unapproved autofill formId: ${formId}` }
      }
      const matchedFields =
        rawPayload.matchedFields && typeof rawPayload.matchedFields === 'object' && !Array.isArray(rawPayload.matchedFields)
          ? rawPayload.matchedFields
          : {}
      const missingFields = cleanStringArray(rawPayload.missingFields, 10, 80)
      return {
        valid: true,
        action: {
          type,
          label: label || 'Review Autofill Preview',
          payload: {
            formId,
            title: cleanPlainString(rawPayload.title, 100) || 'Autofill Preview',
            matchedFields,
            missingFields,
            source: cleanPlainString(rawPayload.source, 80) || 'User-provided session context',
            requiresExplicitApproval: true,
          },
        },
      }
    }

    default:
      return { valid: false, reason: 'Unhandled action type.' }
  }
}

module.exports = {
  APPROVED_ACTION_TYPES,
  APPROVED_APP_ROUTES,
  APPROVED_FORM_IDS,
  APPROVED_OFFICIAL_HOSTS,
  validateSuggestedAction,
  validateOfficialUrl,
  cleanPlainString,
}
