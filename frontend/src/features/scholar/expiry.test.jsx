import { test, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { Validity, Renewals, ReminderPreview, reminderDate } from './Expiry'
import { Session } from './session'
import { MemoryRouter } from 'react-router-dom'

afterEach(cleanup)
test.each([
  ['2027-01-17', '2026-12-17'],
  ['2028-03-31', '2028-02-29'],
  ['2027-03-31', '2027-02-28'],
  ['2027-05-31', '2027-04-30'],
])('review previews one calendar month before %s', (end, start) => {
  expect(reminderDate(end)).toBe(start)
})
test('no renewal preview for a permanent caste certificate', () => {
  render(
    <ReminderPreview
      kind="Category"
      values={{ category: 'SC', expires: '2027-01-17' }}
      today="2026-12-18"
    />,
  )
  expect(screen.queryByRole('status')).toBeNull()
})
test('expired income and permanent caste share a file without sharing expiry', () => {
  const doc = {
    status: 'Available',
    expiry: {
      permanent_caste: true,
      expires: '2026-12-16',
      days_left: -1,
      status: 'Expired',
    },
  }
  const { rerender } = render(<Validity doc={doc} proof="Category" />)
  expect(screen.getByText('Caste valid until cancelled')).toBeTruthy()
  expect(screen.queryByText(/Expired/)).toBeNull()
  rerender(<Validity doc={doc} proof="Income" />)
  expect(screen.getByText(/Income · Expired/)).toBeTruthy()
})
test('unconfirmed dates stay out of confirmed document badges', () => {
  render(
    <Validity
      doc={{
        status: 'Verification required',
        expiry: { expires: '2027-01-07', status: 'Expiring soon' },
      }}
      proof="Passport"
    />,
  )
  expect(screen.queryByText(/Expires/)).toBeNull()
})
test.each([
  [0, 'Expires today'],
  [1, 'Expires tomorrow'],
  [25, 'Expires in 25 days'],
  [-1, 'Expired'],
])('review links open the right document for %i days left', (days, text) => {
  const value = {
    go: vi.fn(),
    choose: vi.fn(),
    data: {
      renewals: ['EWS'],
      docs: { EWS: { expiry: { expires: '2027-01-12', days_left: days } } },
    },
  }
  render(
    <Session.Provider value={value}>
      <MemoryRouter><Renewals /></MemoryRouter>
    </Session.Provider>,
  )
  expect(screen.getByText('EWS · ' + text)).toBeTruthy()
  fireEvent.click(screen.getByText('Review date'))
  expect(value.choose).toHaveBeenCalledWith('EWS')
  expect(value.go).toHaveBeenCalledWith('Verify')
})
