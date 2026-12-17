import { afterEach, test, expect, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { Application } from './Autofill'
import { Session } from './session'

afterEach(cleanup)
function setup(fields, work = {}, page = 'Form') {
  const context = {
    change: vi.fn(),
    data: { docs: {}, profile: {} },
    award: {
      id: 'example',
      name: 'Example',
      cycle: '2026',
      fields,
      work,
      checklist: [],
    },
    go: vi.fn(),
    work: vi.fn().mockResolvedValue(true),
    page,
  }
  render(
    <Session.Provider value={context}>
      <Application />
    </Session.Provider>,
  )
  return context
}
test('submission requires explicit consent and routes to Tracker', () => {
  const ctx = setup([applicant], { draft: {} }, 'Preview')
  const submit = screen.getByText('Submit simulation')
  expect(submit.disabled).toBe(true)
  fireEvent.click(screen.getByLabelText(/I reviewed the form/))
  fireEvent.click(submit)
  expect(ctx.change).toHaveBeenCalledWith(
    'post',
    '/submit/example',
    { consent: true },
    'Tracker',
    expect.any(String),
  )
})

const applicant = {
  key: 'applicant_name',
  source: 'name',
  type: 'text',
  required: true,
  manual: false,
  valid: true,
  value: 'Student',
  suggested: 'Student',
  origin: 'Identity',
}
test('preview needs a saved draft even when all fields are confirmed', () => {
  setup([applicant])
  expect(screen.getByText('Preview saved form').disabled).toBe(true)
  expect(screen.getByText('Identity')).toBeTruthy()
})
test('restoring a single manual field does not reset other edits', () => {
  const { work, award } = setup(
    [
      { ...applicant, value: 'Draft', manual: true, conflict: true },
      {
        key: 'extra',
        type: 'text',
        required: false,
        manual: true,
        value: 'Example',
        valid: true,
      },
    ],
    { draft: { applicant_name: 'Draft', extra: 'Example' } },
  )
  fireEvent.click(
    screen.getByRole('button', { name: 'Restore Applicant name' }),
  )
  expect(screen.getByRole('textbox', { name: 'Applicant name' }).value).toBe(
    'Student',
  )
  work.mockImplementation(() => new Promise(() => {}))
  fireEvent.click(screen.getByText('Save and validate'))
  expect(work).toHaveBeenCalledWith(
    award,
    { draft: { extra: 'Example' }, confirm_missing: [] },
    undefined,
  )
})
test('expired source stays empty and blocks a required field', () => {
  setup(
    [
      {
        ...applicant,
        valid: false,
        blocked: 'The source document has expired.',
        value: null,
        suggested: null,
      },
    ],
    { draft: {} },
  )
  expect(screen.getByRole('textbox', { name: 'Applicant name' }).value).toBe('')
  expect(screen.getByText(/source document has expired/)).toBeTruthy()
  expect(screen.getByText('Preview saved form').disabled).toBe(true)
})
test('unknown conditions cannot be edited until resolved', () => {
  setup([
    {
      ...applicant,
      valid: false,
      unresolved: true,
      when: { field: 'category' },
      suggested: null,
      value: null,
    },
  ])
  expect(screen.getByText(/Confirm Category in your profile/)).toBeTruthy()
  expect(screen.queryByRole('textbox')).toBeNull()
})
