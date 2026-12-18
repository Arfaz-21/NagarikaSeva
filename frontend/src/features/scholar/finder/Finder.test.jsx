import { afterEach, expect, test, vi } from 'vitest'
import {
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { api, ScholarAccess } from '../session'
import Finder from './Finder'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
async function mount() {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: { awards: [], docs: {}, profile: {} },
  })
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  render(
    <MemoryRouter initialEntries={['/scholarship/compare']}>
      <ScholarAccess.Provider value={['test', vi.fn()]}>
        <Finder />
      </ScholarAccess.Provider>
    </MemoryRouter>,
  )
  await screen.findByText('Browse all schemes')
}
function click(name) {
  fireEvent.click(screen.getByRole('button', { name }))
}
test('skip does not turn missing income into zero', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: [] })
  await mount()
  click(/PUC Classes/)
  click('Continue')
  click('Skip')
  click('SC')
  click('Find scholarships')
  await screen.findByText(/No matches/)
  const final = post.mock.calls.at(-1)[1]
  expect(final.level).toBe('PUC')
  expect(final.category).toBe('SC')
  expect(final.band).toBeUndefined()
  expect(final.income).toBeUndefined()
  click('Start over')
  expect(screen.getByRole('button', { name: 'Continue' }).disabled).toBe(true)
})
test('changing education clears course and year', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: [] })
  await mount()
  click(/UG Undergraduate/)
  fireEvent.change(screen.getByRole('combobox', { name: 'Study year' }), {
    target: { value: '2' },
  })
  click('Continue')
  click('Back')
  click(/Diploma Technical/)
  click('Continue')
  click('Up to ₹1 lakh')
  click('Continue')
  click('Skip')
  await waitFor(() => expect(post).toHaveBeenCalled())
  expect(post.mock.calls.at(-1)[1].year).toBeUndefined()
  expect(post.mock.calls.at(-1)[1].band).toBe(0)
})
test('preview refines partial answers and reuses the last result', async () => {
  const award = {
    id: 'open',
    name: 'Study award',
    window: 'Open',
    status: 'Needs details',
    reasons: [{ label: 'Income', met: null }],
    documents: ['Income'],
  }
  const post = vi
    .spyOn(api, 'post')
    .mockResolvedValueOnce({
      data: [
        award,
        { ...award, id: 'pending', guidance: true, window: 'Check notice' },
        { ...award, id: 'closed', window: 'Closed' },
        { ...award, id: 'excluded', status: 'Excluded' },
        { ...award, id: 'ka-arya-vysya' },
      ],
    })
    .mockResolvedValue({ data: [award] })
  await mount()
  expect(post).not.toHaveBeenCalled()
  click(/PUC Classes/)
  await screen.findByText('1 open scholarship · 1 awaiting dates')
  expect(screen.getAllByText('Study award')).toHaveLength(1)
  click('Continue')
  click('Up to ₹1 lakh')
  await screen.findByText('1 open scholarship')
  click('View matches now')
  expect(screen.getByText('Needs details')).toBeTruthy()
  expect(post).toHaveBeenCalledTimes(2)
  expect(post.mock.calls.at(-1)[1].category).toBeUndefined()
})
test('student can retry a failed catalogue request', async () => {
  vi.spyOn(api, 'post')
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ data: [] })
  await mount()
  click('Browse all schemes')
  await screen.findByRole('alert')
  click('Try again')
  await screen.findByText(/No matches/)
})
