/**
 * Smart Form Explanation & Consent-Based Autofill metadata (Phase E).
 * Prevents the LLM from confusing "tracking an existing certificate" with "applying for a new one".
 */

const FORM_DEFINITIONS = {
  'add-certificate': {
    formId: 'add-certificate',
    title: 'Add Existing Certificate (Expiry Tracker)',
    purpose:
      'Used to log an ALREADY-ISSUED government certificate into SevaMitra so the student can track its validity and receive renewal reminders. This is NOT an application for a new certificate.',
    fields: {
      certificateNumber: {
        label: 'Certificate Number',
        required: true,
        meaning: 'The unique RD / certificate number printed on your already-issued certificate.',
        example: 'INC-2026-12345 or RD001234567890',
        validationHint: 'Must match the exact alphanumeric code on your issued certificate.',
      },
      issueDate: {
        label: 'Issue Date',
        required: true,
        meaning: 'The date your certificate was officially issued by the Revenue Department.',
        example: '2026-01-15',
        validationHint: 'Select a valid past or current date.',
      },
      expiryDate: {
        label: 'Expiry Date',
        required: false,
        meaning: 'The validity end date printed on your certificate (if applicable).',
        example: '2026-07-15',
        validationHint: 'Must be after the Issue Date.',
      },
    },
    autofillableFields: ['certificateNumber', 'issueDate', 'expiryDate'],
  },
  'scheme-assessment': {
    formId: 'scheme-assessment',
    title: 'Government Schemes Assessment',
    purpose: 'Collects occupation and activity details to match eligible Karnataka and Central schemes.',
    fields: {
      occupation: {
        label: 'Occupation / Category',
        required: true,
        meaning: 'Your primary category such as Student, Farmer, Business Owner, or Women.',
        example: 'Student',
      },
    },
    autofillableFields: ['occupation'],
  },
  'document-upload': {
    formId: 'document-upload',
    title: 'Scholarship Document Upload',
    purpose: 'Uploads supporting documents (Aadhaar, Income Certificate, Marks Card, Bank Passbook) for OCR and scholarship matching.',
    fields: {},
    autofillableFields: [],
  },
}

function getFormContextForLLM(activeFormId, currentFieldId) {
  if (!activeFormId || !FORM_DEFINITIONS[activeFormId]) return ''
  const form = FORM_DEFINITIONS[activeFormId]
  const lines = [`Active Form: ${form.title} — Purpose: ${form.purpose}`]

  if (currentFieldId && form.fields[currentFieldId]) {
    const f = form.fields[currentFieldId]
    lines.push(
      `Focused Field: ${f.label} (${f.required ? 'Required' : 'Optional'}) — ${f.meaning} Example: ${f.example}.`
    )
  }
  return lines.join('\n')
}

function getFieldExplanation(activeFormId, fieldId, fieldLabel) {
  const form = activeFormId ? FORM_DEFINITIONS[activeFormId] : null
  const field = form && fieldId ? form.fields[fieldId] : null
  if (field) {
    return `${field.label} (${field.required ? 'Required' : 'Optional'}): ${field.meaning} Example: ${field.example}.`
  }
  if (fieldLabel) {
    return `Enter your ${fieldLabel} exactly as printed on your official document.`
  }
  return 'Enter the exact detail as printed on your official ID or certificate.'
}

function buildConsentAutofillPreview(formId, authorizedProfile = {}) {
  const form = FORM_DEFINITIONS[formId]
  if (!form) {
    return {
      supported: false,
      formId,
      matchedFields: {},
      missingFields: [],
      requiresExplicitApproval: true,
    }
  }

  const matchedFields = {}
  const missingFields = []

  for (const fieldKey of form.autofillableFields) {
    const val = authorizedProfile?.[fieldKey]
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      matchedFields[fieldKey] = String(val).trim()
    } else {
      missingFields.push(form.fields[fieldKey]?.label || fieldKey)
    }
  }

  return {
    supported: true,
    formId: form.formId,
    title: form.title,
    matchedFields,
    missingFields,
    requiresExplicitApproval: true,
    disclaimer: 'Review and edit all values before applying. SevaMitra will never auto-submit without your explicit approval.',
  }
}

function extractFormFieldsFromText(text) {
  if (!text || typeof text !== 'string') return {}
  const extracted = {}

  const certMatch = text.match(/\b(?:certificate\s*(?:number|no|#)?|rd\s*(?:number|no)?)\s*(?:is|:|=)?\s*([A-Za-z0-9/-]{4,24})\b/i)
  if (certMatch?.[1]) {
    extracted.certificateNumber = certMatch[1].trim()
  }

  const issueMatch = text.match(/\bissue\s*date\s*(?:is|:|=)?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/i)
  if (issueMatch?.[1]) {
    extracted.issueDate = issueMatch[1].trim()
  }

  const expiryMatch = text.match(/\bexpiry\s*date\s*(?:is|:|=)?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/i)
  if (expiryMatch?.[1]) {
    extracted.expiryDate = expiryMatch[1].trim()
  }

  const nameMatch = text.match(/\b(?:my\s+name\s+is|name\s+is)\s+([A-Za-z][A-Za-z\s]{1,50}?)(?:[.,]|$)/i)
  if (nameMatch?.[1]) {
    extracted.fullName = nameMatch[1].trim()
  }

  const addrMatch = text.match(/\b(?:my\s+address\s+is|address\s+is|i\s+live\s+in)\s+([A-Za-z0-9,\s-]{2,60}?)(?:[.,]|$)/i)
  if (addrMatch?.[1]) {
    extracted.address = addrMatch[1].trim()
  }

  const dobMatch = text.match(/\b(?:date\s+of\s+birth|dob)\s*(?:is|:|=)?\s*([0-9]{1,2}\s+[A-Za-z]+\s+[0-9]{4}|\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/i)
  if (dobMatch?.[1]) {
    extracted.dateOfBirth = dobMatch[1].trim()
  }

  return extracted
}

module.exports = {
  FORM_DEFINITIONS,
  getFormContextForLLM,
  getFieldExplanation,
  buildConsentAutofillPreview,
  extractFormFieldsFromText,
}
