import data from './workspace.fixture.json'
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { api, Session } from './session'
import { Admin } from './Admin'
import { Documents } from './Documents'
import { Profile } from './Profile'
import { Discover, Details, Application } from './Awards'
import ScholarEase from '../../pages/ScholarEase'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
function mount(component, more = {}) {
  const context = {
    data,
    award: data.awards[0],
    go: vi.fn(),
    work: vi.fn(),
    details: vi.fn(),
    kind: 'Auto',
    choose: vi.fn(),
    run: (fn) => fn(),
    tell: vi.fn(),
    ...more,
  }
  render(<Session.Provider value={context}>{component}</Session.Provider>)
  return context
}
test('catalogue rejects malformed edits before publication', () => {
  const { tell } = mount(<Admin />)
  fireEvent.click(screen.getByText('New scholarship from example'))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '{bad' } })
  fireEvent.click(screen.getByText('Validate and review'))
  expect(tell).toHaveBeenCalledWith('Fix JSON syntax before review.')
})
test('applications separate drafts and reports from bookmarks', () => {
  const awards = [{saved:true},{draft:{}},{report:'Applied externally'}].map((work,i)=>({...data.awards[i], work}))
  mount(<Discover />, {page:'Tracker',data:{...data,awards}})
  expect(screen.queryByText(awards[0].name)).toBeNull()
  expect(screen.getByText('In progress')).toBeTruthy()
  expect(screen.getByText('Applied')).toBeTruthy()
  expect(screen.getAllByRole('article')).toHaveLength(2)
})
test('search and sort cover the entire catalogue', () => {
  mount(<Discover />, {page:'Discover'})
  fireEvent.change(screen.getByLabelText('Sort'), {target:{value:'Highest amount'}})
  expect(screen.getAllByRole('article')[0].textContent).toContain([...data.awards].sort((a,b)=>b.amount-a.amount)[0].name)
  fireEvent.change(screen.getByRole('searchbox'), {target:{value:'zzzzzz'}})
  expect(screen.queryByRole('article')).toBeNull()
})
test('invalid file is rejected and consent is mandatory', () => {
  const { tell } = mount(<Documents />, { award: null })
  fireEvent.click(screen.getAllByText('Upload')[0])
  const input = document.querySelector('input[type=file]')
  fireEvent.change(input, {
    target: { files: [new File(['fake'], 'demo.exe')] },
  })
  expect(tell).toHaveBeenCalled()
  expect(screen.getByText('Upload and review').disabled).toBe(true)
})
test('profile renders editable fields', () => {
  mount(<Profile />)
  expect(screen.getByText('Confirm and save')).toBeTruthy()
  expect(screen.getAllByRole('textbox').length).toBeGreaterThan(1)
})
test('discovery passes selected award to save and details actions', () => {
  const { work, details } = mount(<Discover />, { page: 'Discover' })
  fireEvent.click(screen.getAllByText('Save')[0])
  fireEvent.click(screen.getAllByText('View details')[0])
  expect(work).toHaveBeenCalledWith(details.mock.calls[0][0], { saved: true })
})
test.each(['Saved', 'Tracker'])('%s hides unsaved examples', (page) => {
  mount(<Discover />, { page })
  expect(screen.queryByText('View details')).toBeNull()
})
test('Tracker preserves receipts when demos are hidden', () => {
  const receipt = {
    id: 'SIM-123',
    name: 'Campus award',
    cycle: '2026',
    submitted: '2026-12-17T12:00:00Z',
    fields: { applicant_name: 'Mira' },
    attachments: { Identity: 'fingerprint' },
  }
  mount(<Discover />, {
    page: 'Tracker',
    data: { ...data, awards: [], submissions: { demo: receipt } },
  })
  expect(screen.getByText(/SIM-123/)).toBeTruthy()
  expect(screen.queryByText(/No scholarships here/)).toBeNull()
  fireEvent.click(screen.getByText('View submitted details'))
  expect(screen.getByText(/Mira/)).toBeTruthy()
})
test('award details support manual status reporting', () => {
  const { work, award } = mount(<Details />)
  fireEvent.change(screen.getByLabelText(/External progress/), {
    target: { value: 'Approved' },
  })
  expect(work).toHaveBeenCalledWith(award, { report: 'Approved' })
})
test('application displays editable controls', () => {
  mount(<Application />)
  expect(screen.getAllByRole('button').length).toBeGreaterThan(0)
})
test('login opens student workspace and navigates to discovery', async () => {
  vi.spyOn(api, 'post').mockResolvedValue({ data: { token: 'test' } })
  vi.spyOn(api, 'get').mockResolvedValue({ data })
  render(<ScholarEase />)
  fireEvent.submit(document.querySelector('form'))
  await screen.findByRole('button', { name: 'Scholarships' })
  expect(screen.queryByText('Dashboard')).toBeNull()
  expect(screen.queryByText('Real scholarships')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Include demos' })).toBeNull()
  expect(screen.getAllByText('View details').length).toBe(data.awards.length)
})

test('valid upload carries explicit consent and defaults to no AI', () => {
  const change = vi.fn()
  mount(<Documents />, { change, award: null })
  fireEvent.click(screen.getAllByText('Upload')[0])
  fireEvent.change(document.querySelector('input[type=file]'), {
    target: { files: [new File(['fake'], 'demo.png')] },
  })
  fireEvent.click(screen.getByLabelText(/I consent to encrypted/))
  fireEvent.click(screen.getByText('Upload and review'))
  const form = change.mock.calls[0][2]
  expect(form.get('consent')).toBe('true')
  expect(form.get('assist')).toBe('false')
})
test('review opens private preview and lets student correct the name', async () => {
  const kind = 'Identity'
  const values = { name: 'Mira Sample' }
  const doc = {
    values,
    status: 'Verification required',
    analysis: { sources: { name: 'Document text' }, evidence: {} },
  }
  const spy = vi.spyOn(api, 'get').mockRejectedValue(new Error('offline'))
  const change = vi.fn()
  mount(<Profile document />, {
    headers: { Authorization: 'Bearer test' },
    kind,
    data: { ...data, docs: { Identity: doc } },
    change,
  })
  expect(spy).toHaveBeenCalledWith(
    '/preview',
    expect.objectContaining({ params: { kind, page: 0 } }),
  )
  const name = await screen.findByDisplayValue('Mira Sample')
  fireEvent.focus(name)
  fireEvent.change(name, { target: { value: 'Mira Example' } })
  fireEvent.click(screen.getByLabelText(/I checked the document/))
  fireEvent.click(screen.getByText('Confirm & Save'))
  expect(change.mock.calls[0][2].values.name).toBe('Mira Example')
})

test('profile-backed questions stay out of the manual answer list', () => {
  const award = {
    ...data.awards[0],
    rules: [],
    checks: [true, null],
    questions: {
      girl: 'Are you applying as a girl student?',
      entry: 'Do you meet entry conditions?',
    },
    answer_fields: { girl: 'gender' },
    responses: { girl: true, entry: null },
  }
  const { work } = mount(<Details />, {
    award,
    detailStep: 1,
    data: { ...data, profile: { gender: 'Female' } },
  })
  expect(screen.getByText('Female')).toBeTruthy()
  expect(screen.getAllByRole('group').length).toBe(1)
  fireEvent.click(screen.getByRole('button', { name: 'Unsure' }))
  expect(work).toHaveBeenCalledWith(award, { answer: 'entry', value: null })
})
test('a closed application cannot report a potentially eligible result', () => {
  const award = {
    ...data.awards[0],
    checks: [true],
    rules: [data.awards[0].rules[0]],
    deadline: '2020-01-01',
  }
  mount(<Details />, { award, detailStep: 1 })
  expect(screen.queryByText('Potentially eligible')).toBeNull()
  expect(screen.getByText(/deadline has passed/)).toBeTruthy()
})
