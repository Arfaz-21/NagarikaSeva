import { afterEach, expect, test, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Session } from './session'
import { Documents } from './Documents'
import { checklist } from './documentChecklist'
import AppContext from '../../context/AppContext'
import fixture from './workspace.fixture.json'

afterEach(cleanup)
const available = { status: 'Available', values: {} }
const income = {
  ...available,
  expiry: { status: 'Expiring soon', expires: '2027-01-15', days_left: 10 },
}
function mount(language = 'en') {
  const data = { ...fixture, docs: { Identity: available, Income: income } }
  const value = {
    data,
    tell: vi.fn(),
    choose: vi.fn(),
    change: vi.fn(),
    go: vi.fn(),
  }
  render(
    <MemoryRouter>
      <AppContext.Provider value={{ language }}>
        <Session.Provider value={value}>
          <Documents />
        </Session.Provider>
      </AppContext.Provider>
    </MemoryRouter>,
  )
  return value
}

test('a confirmed certificate remains counted during its reminder window', () => {
  mount()
  expect(screen.getByText('2 of 4 documents confirmed')).toBeTruthy()
  expect(screen.getAllByRole('article')).toHaveLength(
    Object.keys(fixture.kinds).length,
  )
  expect(screen.getByRole('link', { name: 'Renew' }).getAttribute('href')).toBe(
    '/certificates?doc=Income%20Certificate',
  )
  expect(screen.getByText('Expiring soon')).toBeTruthy()
})

test('the selected award skips unrelated files and reuses combined proof', () => {
  const data = { docs: { Identity: available, Income: income } }
  const award = {
    documents: ['Income', 'Category', 'Passport', 'EWS', 'SSLC'].map(
      (kind) => ({ kind }),
    ),
    checklist: [
      { applies: true, status: 'Available', source_kind: 'Income' },
      { applies: true, status: 'Available', source_kind: 'Income' },
      { applies: false },
      { applies: null },
      { applies: true, status: 'Missing' },
    ],
  }
  const { cards, pending } = checklist(data, award)
  expect(cards.map((c) => c.kind)).toEqual(['Income', 'SSLC'])
  expect(cards[0].proofs).toEqual(['Income', 'Category'])
  expect(pending).toEqual([{ kind: 'EWS' }])
})

test('expired and unverified documents do not count as confirmed', () => {
  const docs = {
    Income: { ...available, expiry: { status: 'Expired' } },
    Identity: { status: 'Verification required' },
  }
  expect(checklist({ ...fixture, docs }).cards.map((c) => c.status)).toEqual([
    'review',
    'expired',
    'missing',
    'missing',
  ])
})

test('dropping a different file resets both consent choices before upload', () => {
  const { change } = mount()
  fireEvent.click(
    within(screen.getByRole('article', { name: 'Bank Passbook' })).getByText(
      'Upload',
    ),
  )
  expect(screen.getByRole('article', { name: 'Aadhaar Card' })).toBeTruthy()
  expect(screen.getByRole('article', { name: 'Passport' })).toBeTruthy()
  const drop = screen.getByText(/Drag and drop/)
  const pick = (name) =>
    fireEvent.drop(drop, {
      dataTransfer: { files: [new File(['sample'], name)] },
    })
  pick('first.jpg')
  const consent = screen.getByLabelText(/I consent/)
  fireEvent.click(consent)
  fireEvent.click(screen.getByText('Advanced options'))
  const ai = screen.getByLabelText(/Allow local AI/)
  fireEvent.click(ai)
  pick('another.pdf')
  expect(ai.checked).toBe(false)
  expect(consent.checked).toBe(false)
  expect(screen.getByText('Upload and review').disabled).toBe(true)
  expect(change).not.toHaveBeenCalled()
})

test('Kannada has localized card actions, privacy consent and upload controls', () => {
  mount('kn')
  expect(screen.getByText('4 ದಾಖಲೆಗಳಲ್ಲಿ 2 ದೃಢೀಕರಿಸಲಾಗಿದೆ')).toBeTruthy()
  fireEvent.click(
    within(screen.getByRole('article', { name: 'ಅಂಕಪಟ್ಟಿ' })).getByText('ಅಪ್‌ಲೋಡ್'),
  )
  expect(screen.getByText('ಕಡತ ಆಯ್ಕೆಮಾಡಿ')).toBeTruthy()
  expect(screen.getByLabelText(/ವಿದ್ಯಾರ್ಥಿವೇತನ ಅರ್ಜಿಗಾಗಿ/).checked).toBe(false)
})

test('the application shows the entire vault but counts only scholarship requirements', () => {
  const docs = {
    Identity: available,
    Income: income,
    SSLC: available,
    Passport: { status: 'Pending', values: {} },
  }
  const award = {
    documents: [
      { kind: 'Income' },
      { kind: 'Category' },
      { kind: 'Bank passbook' },
    ],
    checklist: [
      { applies: true, status: 'Available', source_kind: 'Income' },
      { applies: true, status: 'Available', source_kind: 'Income' },
      { applies: true, status: 'Missing', source_kind: 'Bank passbook' },
    ],
  }
  const choose = vi.fn(),
    go = vi.fn()
  render(
    <MemoryRouter>
      <Session.Provider
        value={{ data: { ...fixture, docs }, award, choose, go }}
      >
        <Documents embedded />
      </Session.Provider>
    </MemoryRouter>,
  )
  const vault = within(
    screen.getByRole('region', { name: 'My uploaded documents' }),
  )
  expect(vault.getAllByRole('listitem')).toHaveLength(4)
  expect(vault.getAllByText('Vault only')).toHaveLength(3)
  expect(vault.getAllByText('Linked')).toHaveLength(1)
  expect(vault.getByText('Needs review')).toBeTruthy()
  expect(screen.getByText('2 of 3 documents confirmed')).toBeTruthy()
  expect(screen.getAllByRole('article')).toHaveLength(2)
  fireEvent.click(vault.getByRole('button', { name: 'Review' }))
  expect(choose).toHaveBeenCalledWith('Passport')
  expect(go).toHaveBeenCalledWith('Verify')
})
