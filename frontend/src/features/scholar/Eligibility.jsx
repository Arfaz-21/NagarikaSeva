import { useState } from 'react'
import {
  CircleCheck,
  CircleHelp,
  CircleX,
  UserRoundCheck,
  ListChecks,
} from 'lucide-react'
import {
  useScholar,
  label,
  money,
  documentName,
  studyLevels,
  blank,
} from './session'

const names = {
  income: 'Annual family income',
  year: 'Current study year',
  level: 'Study level',
  category: 'Category',
  age: 'Age',
  percentage: 'Previous exam percentage',
}
export const fieldName = (field) => names[field] || label(field)
function format(field, value) {
  if (field === 'income') return money(Number(value))
  if (field === 'year') return 'Year ' + value
  if (field.endsWith('percentage')) return value + '%'
  return value
}
export function requirement(rule, a) {
  const { field, op, values } = rule
  if (field === 'income' && a.pending_category) {
    const groups = new Map()
    for (const [category, limit] of Object.entries(a.category_income_limits)) {
      if (!groups.has(limit)) groups.set(limit, [])
      groups.get(limit).push(category)
    }
    return Array.from(
      groups,
      ([limit, categories]) =>
        categories.join(' / ') + ' up to ' + money(limit),
    ).join(' · ')
  }
  const terms = { max: 'Up to ', min: 'At least ', in: 'Required · ' }
  return terms[op] + values.map((v) => format(field, v)).join(' or ')
}

function Result({ met, unsure }) {
  const Icon = met === true ? CircleCheck : met === false ? CircleX : CircleHelp
  return (
    <span
      className={
        'se-result ' +
        (met === true ? 'met' : met === false ? 'failed' : 'pending')
      }
    >
      <Icon size={15} aria-hidden="true" />
      {met === true
        ? 'Met'
        : met === false
          ? 'Not met'
          : unsure
            ? 'Unsure'
            : 'To confirm'}
    </span>
  )
}

function MissingField({ field }) {
  const { change, data } = useScholar()
  const [value, set] = useState('')
  const props = {
    value,
    required: true,
    'aria-label': fieldName(field),
    onChange: (e) => set(e.target.value),
  }
  return (
    <form
      className="se-add"
      onSubmit={(e) => {
        e.preventDefault()
        if (!value.trim() || !blank(data.profile[field])) return
        change(
          'put',
          '/profile',
          { values: { [field]: value } },
          null,
          'Profile saved and eligibility updated.',
        )
      }}
    >
      {field === 'level' ? (
        <select {...props}>
          <option value="">Choose level</option>
          {studyLevels.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      ) : (
        <input
          {...props}
          type={field in data.numbers ? 'number' : 'text'}
          min={field === 'year' ? 1 : 0}
          max={data.numbers[field]}
          step={field === 'income' ? '0.01' : 1}
          maxLength={200}
          placeholder={
            field === 'income'
              ? 'Amount in ₹'
              : field === 'category'
                ? 'e.g. II-A'
                : 'Year number'
          }
        />
      )}
      <button
        type="submit"
        disabled={!value.trim()}
        aria-label={'Save ' + fieldName(field).toLowerCase() + ' to profile'}
      >
        Save to profile
      </button>
    </form>
  )
}

function ProfileCheck({ field, requirement, met, limit }) {
  const { data, award: a } = useScholar()
  const value = field === 'age' ? a.age : data.profile[field]
  const source = data.sources[field === 'age' ? 'dob' : field]
  const editable =
    blank(value) && ['income', 'year', 'category', 'level'].includes(field)
  return (
    <div className="se-check">
      <div className="se-line">
        <strong>{fieldName(field)}</strong>
        <Result met={met} />
      </div>
      <p>{requirement}</p>
      {editable ? (
        <MissingField field={field} />
      ) : (
        <div className="se-value">
          {blank(value) ? (
            'Add ' +
            (field === 'age'
              ? 'date of birth'
              : fieldName(field).toLowerCase()) +
            ' in your profile'
          ) : (
            <>
              Your profile · <b>{format(field, value)}</b>
              {source && source !== 'Manual' && (
                <span> · {documentName(source)}</span>
              )}
            </>
          )}
        </div>
      )}
      {field === 'income' && met === false && limit != null && (
        <p className="se-explanation">
          Your annual income is {money(value - limit)} above{' '}
          {a.pending_category ? 'the highest listed limit' : 'this limit'}.
        </p>
      )}
      {field === 'income' && a.pending_category && met == null && (
        <small>Confirm an eligible category to check your income limit.</small>
      )}
    </div>
  )
}

function Question({ id, prompt }) {
  const { award: a, work } = useScholar()
  const answer = a.responses[id]
  const answered = answer != null || Object.hasOwn(a.work.answers || {}, prompt)
  return (
    <div className="se-check">
      <div className="se-line">
        <strong id={'question-' + id}>{prompt}</strong>
        <Result met={answer} unsure={answered} />
      </div>
      <div
        role="group"
        aria-labelledby={'question-' + id}
        className="se-choices"
      >
        {[
          [true, 'Yes'],
          [false, 'No'],
          [null, 'Unsure'],
        ].map(([value, title]) => {
          const selected = answered && answer === value
          return (
            <button
              type="button"
              key={title}
              aria-pressed={selected}
              className={'se-' + title.toLowerCase()}
              onClick={() => {
                if (!selected) work(a, { answer: id, value })
              }}
            >
              {title}
            </button>
          )
        })}
      </div>
      {answer === false && (
        <p className="se-explanation">
          This answer falls outside the listed requirements.
        </p>
      )}
      {answered && answer === null && (
        <p>
          Check the{' '}
          <a href={a.source} target="_blank" rel="noopener noreferrer">
            provider guidelines
          </a>{' '}
          and return to confirm.
        </p>
      )}
    </div>
  )
}

export function Eligibility() {
  const { award: a, go } = useScholar()
  const [focus, setFocus] = useState(false)
  const checks = a.rules.map((rule, i) => ({
    field: rule.field,
    id: 'rule-' + i,
    limit: rule.op === 'max' ? Number(rule.values[0]) : null,
    requirement: requirement(rule, a),
    met: a.checks[i],
  }))
  const questions = []
  for (const [id, prompt] of Object.entries(a.questions)) {
    const field = a.answer_fields?.[id]
    if (field)
      checks.push({
        field,
        id: 'answer-' + id,
        requirement: prompt,
        met: a.responses[id],
      })
    else questions.push({ id, prompt })
  }
  const pending = a.checks.filter((c) => c == null).length
  const failed = a.checks.filter((c) => c === false).length
  const met = a.checks.length - pending - failed
  const filtered = focus && pending + failed > 0
  const visibleChecks = checks.filter((c) => !filtered || c.met !== true)
  const visibleQuestions = questions.filter(
    (q) => !filtered || a.responses[q.id] !== true,
  )
  return (
    <div className="sd-eligibility">
      <section className="sd-card se-summary">
        <div className="se-line">
          <h3>Eligibility requirements</h3>
          {met > 0 && pending + failed > 0 && (
            <button aria-pressed={filtered} onClick={() => setFocus(!filtered)}>
              {filtered
                ? 'Show all conditions'
                : 'Needs attention (' + (pending + failed) + ')'}
            </button>
          )}
        </div>
        {a.checks.length === 0 ? (
          <p>No additional conditions listed.</p>
        ) : (
          <>
            <div className="se-track" aria-hidden="true">
              {a.checks.map((c, i) => (
                <i
                  key={i}
                  className={c === true ? 'met' : c === false ? 'failed' : ''}
                />
              ))}
            </div>
            <div className="se-counts" aria-live="polite">
              <span>
                <CircleCheck size={16} />
                {met} met
              </span>
              <span>
                <CircleHelp size={16} />
                {pending} to confirm
              </span>
              <span>
                <CircleX size={16} />
                {failed} not met
              </span>
            </div>
          </>
        )}
        {a.guidance && (
          <p>
            These checks are preliminary. Verify the current department notice
            for this scheme.
          </p>
        )}
      </section>
      {visibleChecks.length > 0 && (
        <section className="sd-card">
          <div className="se-line">
            <h3>
              <UserRoundCheck size={19} />
              Profile checks
            </h3>
            <button onClick={() => go('AwardProfile')}>Review profile</button>
          </div>
          {visibleChecks.map((rule) => (
            <ProfileCheck key={rule.id} {...rule} />
          ))}
        </section>
      )}
      {visibleQuestions.length > 0 && (
        <section className="sd-card">
          <h3>
            <ListChecks size={20} />
            Your answers
          </h3>
          <p>Answers save automatically. Choose Unsure if you need to check.</p>
          {visibleQuestions.map((q) => (
            <Question key={q.id} {...q} />
          ))}
        </section>
      )}
    </div>
  )
}
