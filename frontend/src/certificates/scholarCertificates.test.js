import { expect, test } from 'vitest'
import { certificateGuide, scholarCertificates } from './scholarCertificates'
import { FALLBACK_CERTIFICATES, findMatchingCertificates } from './certificateApi'

test.each([['Income', 1], ['Category', 2], ['EWS', 18]])(
  '%s opens only the matching certificate guide',
  (kind, expected) => {
    const url = new URL(certificateGuide(kind), 'http://localhost')
    const matches = findMatchingCertificates(FALLBACK_CERTIFICATES, url.searchParams.get('doc'))
    expect(matches.map(item => item.id)).toEqual([expected])
  },
)

test('uses only confirmed expiry dates and the ScholarEase reminder list', () => {
  const expiry = { expires: '2027-02-28', status: 'Expiring soon', permanent_caste: true }
  const doc = { status: 'Available', expiry }
  const items = scholarCertificates({
    docs: {
      Income: doc,
      Category: { ...doc, expiry: { status: 'Caste valid until cancelled' } },
      Passport: { ...doc, status: 'Verification required' },
      Other: { ...doc, expiry: { status: 'Validity unconfirmed' } },
      EWS: { ...doc, expiry: { expires: '2027-03-31', status: 'Valid' } },
    },
    renewals: ['Income'],
  })
  expect(items.map(item => [item.kind, item.expires, item.alert])).toEqual([
    ['Income', '2027-02-28', true],
    ['EWS', '2027-03-31', false],
  ])
  expect(scholarCertificates({})).toEqual([])
})

test('a document without a guide links to its own ScholarEase review', () => {
  const kind = 'Non-creamy layer'
  const [item] = scholarCertificates({
    docs: { [kind]: { status: 'Available', expiry: { status: 'Expired', expires: '2025-01-01' } } },
    renewals: [kind],
  })
  expect(item.href).toBe('/scholarship/workspace?review=Non-creamy%20layer')
  expect(item.alert).toBe(true)
})
