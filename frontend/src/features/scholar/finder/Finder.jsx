import { useTabSession } from '../applicationTab'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  GraduationCap,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  School,
  University,
  Microscope,
  Layers,
  Library,
  ShieldCheck,
  Check,
  SlidersHorizontal,
  Scale,
  ExternalLink,
  FileText,
} from 'lucide-react'
import { api, money } from '../session'
import ScholarEase from '../../../pages/ScholarEase'
import './finder.css'

const levels = [
  ['School', 'Up to class 10', BookOpen],
  ['PUC', 'Classes 11 and 12', School],
  ['Diploma', 'Technical and vocational', Layers],
  ['UG', 'Undergraduate degree', GraduationCap],
  ['PG', 'Postgraduate degree', University],
  ['Research', 'PhD and research', Microscope],
  ['Other', 'Explore all levels', Library],
]
const bands = [
  'Up to ₹1 lakh',
  'Over ₹1 lakh to ₹2.5 lakh',
  'Over ₹2.5 lakh to ₹4.5 lakh',
  'Over ₹4.5 lakh to ₹8 lakh',
  'Over ₹8 lakh to ₹10 lakh',
  'Above ₹10 lakh',
]
const categories = [
  'SC',
  'ST',
  'I',
  'II-A',
  'II-B',
  'III-A',
  'III-B',
  'General',
  'Other',
]
const titles = [
  'What are you studying?',
  'What is your annual family income?',
  'Which category applies to you?',
]
const hints = [
  'Choose your current level of education.',
  'Use the total from all sources before deductions.',
  'Use the category on your certificate. EWS and minority status are separate.',
]
const date = (d) =>
  d
    ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Check the current notice'
const benefit = (a) =>
  a.amount ? money(a.amount) + ' ' + a.amount_note : a.amount_note
const loan = (a) => a.id === 'ka-arya-vysya'
const title = (a) =>
  loan(a) ? 'Education loan' : a.guidance ? 'State guidance' : a.window
function Options({ choices, value, onChoose }) {
  return (
    <div className="sf-options">
      {choices.map(([key, text, Icon]) => (
        <button
          key={key}
          aria-pressed={value === key}
          onClick={() => onChoose(key)}
        >
          {Icon && <Icon size={22} />}
          <span>
            {Icon ? (
              <>
                <b>{key}</b>
                <small>{text}</small>
              </>
            ) : (
              text
            )}
          </span>
          {value === key && <Check size={17} />}
        </button>
      ))}
    </div>
  )
}
import { useLanguage } from '../../../context/AppContext'

const KN_TITLES = [
  'ನಿಮ್ಮ ಶಿಕ್ಷಣ ಹಂತ ಯಾವುದು?',
  'ವಾರ್ಷಿಕ ಕುಟುಂಬದ ಆದಾಯ ಎಷ್ಟು?',
  'ನಿಮ್ಮ ವರ್ಗ ಯಾವುದು?',
]
const KN_HINTS = [
  'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಅಥವಾ ನೀವು ಸೇರಲು ಬಯಸುವ ಕೋರ್ಸ್ ಆಯ್ಕೆಮಾಡಿ.',
  'ವಿದ್ಯಾರ್ಥಿವೇತನದ ಆದಾಯ ಮಿತಿಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ಇದು ಸಹಾಯ ಮಾಡುತ್ತದೆ.',
  'ನಿಮ್ಮ ಜಾತಿ ಅಥವಾ ಸಾಮಾಜಿಕ ವರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
]
const KN_LEVEL_TEXT = {
  '10th': '10ನೇ ತರಗತಿ',
  '12th': '12ನೇ ತರಗತಿ / ಪಿಯುಸಿ',
  Diploma: 'ಡಿಪ್ಲೊಮಾ / ಐಟಿಐ',
  UG: 'ಪದವಿ (UG)',
  PG: 'ಸ್ನಾತಕೋತ್ತರ ಪದವಿ (PG)',
  PhD: 'ಪಿಎಚ್‌ಡಿ / ಸಂಶೋಧನೆ',
  Other: 'ಇತರೆ / ವೃತ್ತಿಪರ',
}
const knBand = (b) =>
  String(b)
    .replace(/\bUp to\b/gi, 'ವರೆಗೆ:')
    .replace(/\bBelow\b/gi, 'ಕಡಿಮೆ:')
    .replace(/\bAbove\b/gi, 'ಮೇಲ್ಪಟ್ಟು:')
    .replace(/\blakhs?\b/gi, 'ಲಕ್ಷ')
const knStatus = (s) =>
  s === 'Potential match'
    ? 'ಸಂಭಾವ್ಯ ಹೊಂದಾಣಿಕೆ'
    : s === 'Check eligibility'
      ? 'ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ'
      : s === 'Excluded'
        ? 'ಹೊರತುಪಡಿಸಲಾಗಿದೆ'
        : s

function Select({ title, values, value, change, optionLabels }) {
  const isKn = useLanguage() === 'kn'
  return (
    <label>
      {title}
      <select
        value={value ?? ''}
        onChange={(e) => change(e.target.value || undefined)}
      >
        <option value="">{isKn ? 'ಖಚಿತವಿಲ್ಲ / ಬಿಟ್ಟುಬಿಡಿ' : 'Not sure / skip'}</option>
        {values.map((v) => (
          <option key={v} value={v}>
            {optionLabels?.[v] || v}
          </option>
        ))}
      </select>
    </label>
  )
}
function Wizard({ step, setStep, answers, update, children, browse }) {
  const isKn = useLanguage() === 'kn'
  const key = ['level', 'band', 'category'][step]
  const choices = [
    isKn ? levels.map(([k, txt]) => [k, KN_LEVEL_TEXT[k] || txt]) : levels,
    bands.map((b, i) => [i, isKn ? knBand(b) : b]),
    categories.map((c) => [c, c.startsWith('I') ? (isKn ? 'ವರ್ಗ ' : 'Category ') + c : c]),
  ][step]
  return (
    <div className="sf-questions">
      <section className="sf-panel">
        <div className="sf-between">
          <strong className="sf-kicker">
            {isKn ? `ಹಂತ ${step + 1} / 3` : `Step ${step + 1} of 3`}
          </strong>
          <button className="sf-link" onClick={browse}>
            {isKn ? 'ಎಲ್ಲಾ ಯೋಜನೆಗಳನ್ನು ನೋಡಿ' : 'Browse all schemes'}
          </button>
        </div>
        <div className="sf-progress" aria-hidden="true">
          {titles.map((t, i) => (
            <span key={t} className={i <= step ? 'filled' : ''}>
              {(isKn ? ['ಶಿಕ್ಷಣ', 'ಆದಾಯ', 'ವರ್ಗ'] : ['Education', 'Income', 'Category'])[i]}
            </span>
          ))}
        </div>
        <h1>{isKn ? KN_TITLES[step] : titles[step]}</h1>
        <p>{isKn ? KN_HINTS[step] : hints[step]}</p>
        <Options
          choices={choices}
          value={answers[key]}
          onChoose={(v) => update(key, v)}
        />
        {step === 0 && ['UG', 'Diploma', 'PG'].includes(answers.level) && (
          <div className="sf-row">
            {answers.level === 'UG' && (
              <Select
                title={isKn ? 'ಕೋರ್ಸ್' : 'Course'}
                values={[
                  'B.Tech / BE',
                  'BSc',
                  'BA',
                  'BCom',
                  'BCA',
                  'MBBS',
                  'Other',
                ]}
                optionLabels={isKn ? { Other: 'ಇತರೆ' } : undefined}
                value={answers.course}
                change={(v) => update('course', v)}
              />
            )}
            <Select
              title={isKn ? 'ಅಧ್ಯಯನ ವರ್ಷ' : 'Study year'}
              values={[1, 2, 3, 4, 5, 6]}
              value={answers.year}
              change={(v) => update('year', v ? Number(v) : undefined)}
            />
          </div>
        )}
        <div className="sf-between sf-actions">
          {step > 0 ? (
            <button onClick={() => setStep(step - 1)}>
              <ArrowLeft size={16} />
              {isKn ? 'ಹಿಂದಕ್ಕೆ' : 'Back'}
            </button>
          ) : (
            <span />
          )}
          <div className="sf-row">
            <button
              className="sf-link"
              onClick={() => {
                update(key, undefined)
                setStep(step + 1)
              }}
            >
              {isKn ? 'ಬಿಟ್ಟುಬಿಡಿ' : 'Skip'}
            </button>
            <button
              className="sf-main"
              disabled={answers[key] === undefined}
              onClick={() => setStep(step + 1)}
            >
              {step === 2
                ? (isKn ? 'ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಹುಡುಕಿ' : 'Find scholarships')
                : (isKn ? 'ಮುಂದುವರಿಸಿ' : 'Continue')}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>
      {children || (
        <aside className="sf-preview sf-intro">
          <GraduationCap size={30} />
          <h2>{isKn ? 'ನಿಮ್ಮ ಪಟ್ಟಿ' : 'Your shortlist'}</h2>
          <p>
            {isKn
              ? 'ಇಲ್ಲಿ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ನೋಡಲು ಉತ್ತರವನ್ನು ಆಯ್ಕೆಮಾಡಿ. ಪ್ರತಿ ಪ್ರಶ್ನೆಯೂ ಪಟ್ಟಿಯನ್ನು ನಿಖರಗೊಳಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.'
              : 'Choose an answer to see scholarships here. Each question helps narrow the list.'}
          </p>
          <small>
            {isKn
              ? 'ನೀವು ಪ್ರಶ್ನೆಗಳನ್ನು ಬಿಟ್ಟುಬಿಡಬಹುದು.'
              : 'Skip any question to explore with partial answers.'}
          </small>
        </aside>
      )}
    </div>
  )
}
function Compare({ items, open }) {
  const isKn = useLanguage() === 'kn'
  return (
    <section className="sf-panel">
      <h2>{isKn ? 'ನಿಮ್ಮ ಪಟ್ಟಿಯನ್ನು ಹೋಲಿಸಿ' : 'Compare your shortlist'}</h2>
      {items.some((a) => a.overlap) && (
        <div className="sf-info">
          {isKn
            ? 'ಸಂಭಾವ್ಯ ಅತಿಕ್ರಮಣ · ಕನಿಷ್ಠ ಒಂದು ಯೋಜನೆಯು ಇತರ ಧನಸಹಾಯವನ್ನು ನಿರ್ಬಂಧಿಸುತ್ತದೆ. ಸಹಾಯವನ್ನು ಸ್ವೀಕರಿಸುವ ಮೊದಲು ಎರಡೂ ಸಂಸ್ಥೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
            : 'Potential overlap · At least one scheme restricts other funding. Check both providers before accepting support.'}
        </div>
      )}
      <p>
        {isKn
          ? 'ಒಂದೇ ಅವಧಿಯ ಬೆಂಬಲವನ್ನು ಹೋಲಿಸಿ. ಎರಡು ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಸ್ವೀಕರಿಸುವ ಮೊದಲು ನಿಯಮಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
          : 'Compare support for the same period. Check restrictions before accepting two awards.'}
      </p>
      <div className="sf-grid">
        {items.map((a) => (
          <article key={a.id}>
            <h3>{a.name}</h3>
            <p>
              {(isKn ? knStatus(a.status) : a.status)} · {a.documents.join(' / ') || (isKn ? 'ಸೂಚನೆ ನೋಡಿ' : 'See notice')}
            </p>
            <strong>{benefit(a)}</strong>
            <p>{date(a.deadline)}</p>
            <p>{a.overlap || (isKn ? 'ಸಂಸ್ಥೆಯೊಂದಿಗೆ ಸಂಯೋಜನೆ ನಿಯಮಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.' : 'Check combination rules with the provider.')}</p>
            <button onClick={() => open(a.id)}>{isKn ? 'ವಿವರಗಳನ್ನು ನೋಡಿ' : 'View details'}</button>
          </article>
        ))}
      </div>
    </section>
  )
}
function Details({ a, answers, update, back, apply, loading, signedIn }) {
  const isKn = useLanguage() === 'kn'
  const questions = a.reasons.filter(
    (r) =>
      r.question &&
      !(r.question === 'girl' && answers.gender) &&
      !(r.question === 'degree' && answers.level && answers.level !== 'Other'),
  )
  return (
    <section className="sf-panel">
      <button className="sf-link" onClick={back}>
        <ArrowLeft size={16} />
        {isKn ? 'ಎಲ್ಲಾ ಫಲಿತಾಂಶಗಳು' : 'All results'}
      </button>
      <h1>{a.name}</h1>
      <strong>{benefit(a)}</strong>
      <p>{a.description}</p>
      <p>{a.instructions}</p>
      <div className="sf-info">
        {a.guidance ? (
          isKn
            ? 'ಅರ್ಜಿ ದಿನಾಂಕಗಳು ದೃಢೀಕರಿಸಲ್ಪಟ್ಟಿಲ್ಲ. ಯೋಜನೆಗಾಗಿ ಮಾತ್ರ ಈ ಪಟ್ಟಿಯನ್ನು ಬಳಸಿ.'
            : 'Application dates are unconfirmed. Use this listing for planning only.'
        ) : (
          <>
            {isKn ? 'ವಿದ್ಯಾರ್ಥಿ ಅವಧಿ' : 'Student window'} · {date(a.opens)} – {date(a.deadline)}
            <br />
            {a.institute_deadline && (
              <>
                {isKn ? 'ಸಂಸ್ಥೆಯ ಪರಿಶೀಲನೆ' : 'Institute verification by'} {date(a.institute_deadline)} ·
                {isKn ? ' ತಿದ್ದುಪಡಿಗಳು' : ' Corrections by'} {date(a.correction_deadline)}
              </>
            )}
          </>
        )}
      </div>
      <h2>{isKn ? knStatus(a.status) : a.status}</h2>
      {a.reasons.map((r) => (
        <div className="sf-condition" key={r.key}>
          <span>{r.label}</span>
          <b>
            {isKn
              ? (r.met === true ? 'ಪೂರೈಸಿದೆ' : r.met === false ? 'ಪೂರೈಸಿಲ್ಲ' : 'ತಿಳಿದಿಲ್ಲ')
              : (r.met === true ? 'Met' : r.met === false ? 'Unmet' : 'Unknown')}
          </b>
        </div>
      ))}
      {questions.length > 0 && (
        <>
          <h2>{isKn ? 'ಈ ಹೊಂದಾಣಿಕೆಯನ್ನು ಪರಿಷ್ಕರಿಸಿ' : 'Refine this match'}</h2>
          <p>
            {isKn
              ? 'ಐಚ್ಛಿಕ ಉತ್ತರಗಳು ಈ ಪಟ್ಟಿಗೆ ಮಾತ್ರ ಅನ್ವಯಿಸುತ್ತವೆ. ಹೇಳಿಕೆಯು ನಿಮಗೆ ಅನ್ವಯಿಸಿದರೆ ಹೌದು ಆಯ್ಕೆಮಾಡಿ.'
              : 'Optional answers only affect this listing. Choose Yes if the statement applies to you.'}
          </p>
          {questions.map((r) => (
            <Select
              key={r.key}
              title={r.label}
              values={['Yes', 'No']}
              optionLabels={isKn ? { Yes: 'ಹೌದು', No: 'ಇಲ್ಲ' } : undefined}
              value={
                answers.responses?.[r.key] === undefined
                  ? ''
                  : answers.responses[r.key]
                    ? 'Yes'
                    : 'No'
              }
              change={(v) =>
                update('responses', {
                  ...answers.responses,
                  [r.key]: v === undefined ? undefined : v === 'Yes',
                })
              }
            />
          ))}
        </>
      )}
      <h2>{isKn ? 'ಸಿದ್ಧಪಡಿಸಬೇಕಾದ ದಾಖಲೆಗಳು' : 'Documents to prepare'}</h2>
      <p>
        {a.documents.join(' · ') || (isKn ? 'ಸೂಚನೆಯನ್ನು ಪರಿಶೀಲಿಸಿ' : 'Check the notice')} ·{' '}
        {isKn ? 'ಸಂಸ್ಥೆಯೊಂದಿಗೆ ಪೂರ್ಣ ಪಟ್ಟಿಯನ್ನು ದೃಢೀಕರಿಸಿ.' : 'Confirm the full list with the provider.'}
      </p>
      {a.overlap && <div className="sf-info">{a.overlap}</div>}
      <div className="sf-row">
        <a href={a.source} target="_blank" rel="noreferrer">
          {isKn ? 'ಮೂಲ ಪರಿಶೀಲನೆ' : 'Source reviewed'} {date(a.verified)} <ExternalLink size={14} />
        </a>
        <a href={a.portal} target="_blank" rel="noreferrer">
          {isKn ? 'ಸಂಸ್ಥೆಯ ಪೋರ್ಟಲ್' : 'Provider portal'} <ExternalLink size={14} />
        </a>
      </div>
      <div className="sf-actions sf-between">
        <p>
          {isKn
            ? (signedIn ? 'ನಿಮ್ಮ ಕಾರ್ಯಕ್ಷೇತ್ರದಲ್ಲಿ ಸಿದ್ಧಪಡಿಸಿ.' : 'ಸಿದ್ಧಪಡಿಸಲು ಸೈನ್ ಇನ್ ಮಾಡಿ.') + ' ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಸಲ್ಲಿಸಿ.'
            : (signedIn ? 'Prepare in your workspace.' : 'Sign in to prepare.') + ' Submit on the official portal.'}
        </p>
        {a.status !== 'Excluded' &&
          ['Open', 'Check notice'].includes(a.window) && (
            <button
              className="sf-main"
              disabled={loading}
              onClick={() => apply(a.id)}
            >
              {isKn
                ? (a.guidance ? 'ದಾಖಲೆಗಳನ್ನು ಸಿದ್ಧಪಡಿಸಿ' : 'ಈಗಲೇ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ')
                : (a.guidance ? 'Prepare documents' : 'Apply now')}
              <ArrowRight size={16} />
            </button>
          )}
      </div>
    </section>
  )
}
function recommended(a) {
  return (
    a.status !== 'Excluded' &&
    !['Closed', 'Upcoming'].includes(a.window) &&
    !loan(a)
  )
}

function MatchPreview({ items, loading, error, retry, show, inspect }) {
  const isKn = useLanguage() === 'kn'
  const matches = items.filter(recommended)
  const available = matches.filter((a) => a.window === 'Open' && !a.guidance)
  const pending = matches.length - available.length
  const picks = available.length ? available : matches
  return (
    <aside className="sf-preview" aria-label="Preliminary matches">
      {error ? (
        <div className="sf-between" role="alert">
          {isKn
            ? 'ಹೊಂದಾಣಿಕೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನೀವು ಪ್ರಶ್ನೆಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಬಹುದು.'
            : 'Could not check matches. You can still finish the questions.'}
          <button onClick={retry}>{isKn ? 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ' : 'Try again'}</button>
        </div>
      ) : loading ? (
        <strong role="status">{isKn ? 'ನಿಮ್ಮ ಉತ್ತರಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…' : 'Checking your answers…'}</strong>
      ) : (
        <>
          <div className="sf-between">
            <strong role="status">
              {isKn
                ? `${available.length} ತೆರೆದ ವಿದ್ಯಾರ್ಥಿವೇತನ${pending > 0 ? ` · ${pending} ದಿನಾಂಕಕ್ಕಾಗಿ ಕಾಯಲಾಗುತ್ತಿದೆ` : ''}`
                : `${available.length} open ${available.length === 1 ? 'scholarship' : 'scholarships'}${pending > 0 ? ' · ' + pending + ' awaiting dates' : ''}`}
            </strong>
            <button className="sf-link" onClick={show}>
              {isKn
                ? (matches.length ? 'ಹೊಂದಾಣಿಕೆಗಳನ್ನು ಈಗಲೇ ನೋಡಿ' : 'ಎಲ್ಲಾ ಪಟ್ಟಿಗಳನ್ನು ನೋಡಿ')
                : (matches.length ? 'View matches now' : 'View all listings')}{' '}
              <ArrowRight size={15} />
            </button>
          </div>
          <small>
            {isKn
              ? (matches.length
                  ? 'ಇದುವರೆಗಿನ ನಿಮ್ಮ ಉತ್ತರಗಳ ಆಧಾರದ ಮೇಲೆ. ಉಳಿದ ಅವಶ್ಯಕತೆಗಳಿಗಾಗಿ ಪ್ರತಿ ಪಟ್ಟಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.'
                  : 'ಪ್ರಸ್ತುತ ಯಾವುದೇ ಹೊಂದಾಣಿಕೆಗಳಿಲ್ಲ. ನಿಮ್ಮ ಉತ್ತರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಪೂರ್ಣ ಪಟ್ಟಿಯನ್ನು ನೋಡಿ.')
              : (matches.length
                  ? 'Based on your answers so far. Check each listing for remaining requirements.'
                  : 'No current matches. Check your answers or explore the full catalogue.')}
          </small>
          {picks.slice(0, 2).map((a) => (
            <button
              className="sf-pick"
              key={a.id}
              onClick={() => inspect(a.id)}
            >
              <span>{a.name}</span>
              <small>{a.guidance ? (isKn ? 'ಸೂಚನೆ ಪರಿಶೀಲಿಸಿ' : 'Check notice') : benefit(a)}</small>
              <ArrowRight size={15} />
            </button>
          ))}
        </>
      )}
    </aside>
  )
}

function Results({
  step,
  setStep,
  signedIn,
  view,
  setView,
  answers,
  update,
  edit,
  apply,
  reset,
  selected,
  open,
}) {
  const isKn = useLanguage() === 'kn'
  const [items, setItems] = useState([])
  const { sort = 'Priority', list = [], compare = false } = view
  const answered = Object.entries(answers).some(([key, v]) =>
    key === 'responses'
      ? Object.values(v || {}).some((x) => x != null)
      : v != null,
  )
  const enabled = answered || step === 3
  const filter = view.filter ?? (answered ? 'Recommended' : 'All')
  const filterBy = (filter) => setView({ ...view, filter })
  const sortBy = (sort) => setView({ ...view, sort })
  const choose = (list) =>
    setView({ ...view, list, compare: compare && list.length >= 2 })
  const [error, fail] = useState(false)
  const [loading, wait] = useState(true)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    wait(true)
    fail(false)
    api
      .post('/finder/matches', answers, {
        signal: controller.signal,
        timeout: 15000,
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) setItems(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) wait(false)
      })
    return () => controller.abort()
  }, [answers, attempt, enabled])
  if (step < 3) {
    function show(filter) {
      filterBy(filter)
      setStep(3)
    }
    return (
      <Wizard
        {...{ step, setStep, answers, update }}
        browse={() => show('All')}
      >
        {answered && (
          <MatchPreview
            {...{ items, loading, error }}
            retry={() => retry(attempt + 1)}
            show={() => show(items.some(recommended) ? 'Recommended' : 'All')}
            inspect={(id) => {
              open(id)
              show('Recommended')
            }}
          />
        )}
      </Wizard>
    )
  }
  const detail = items.find((a) => a.id === selected)
  const remaining = ['level', 'band', 'category'].findIndex(
    (key) => answers[key] == null,
  )
  const shown = items.filter(
    (a) =>
      filter === 'All' ||
      (filter === 'Recommended' ? recommended(a) : filter === a.jurisdiction),
  )
  if (sort === 'Deadline')
    shown.sort((a, b) =>
      (a.deadline || '9999').localeCompare(b.deadline || '9999'),
    )
  if (sort === 'Annual support') shown.sort((a, b) => b.amount - a.amount)
  if (error)
    return (
      <div role="alert" className="sf-panel">
        {isKn ? 'ಪ್ರಸ್ತುತ ಪಟ್ಟಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.' : 'Could not load current listings.'}{' '}
        <button onClick={() => retry(attempt + 1)}>{isKn ? 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ' : 'Try again'}</button>
        <button onClick={reset}>{isKn ? 'ಮೊದಲಿನಿಂದ ಪ್ರಾರಂಭಿಸಿ' : 'Start over'}</button>
      </div>
    )
  if (detail)
    return (
      <div aria-busy={loading}>
        <Details
          a={detail}
          signedIn={signedIn}
          loading={loading}
          answers={answers}
          update={update}
          back={() => open(null)}
          apply={(id) => {
            if (!loading) apply(id)
          }}
        />
      </div>
    )
  return (
    <>
      <section className="sf-panel sf-summary">
        <div className="sf-between">
          <h1>
            {filter === 'Recommended'
              ? (isKn ? 'ನಿಮಗೆ ಹೊಂದುವ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು' : 'Your matches')
              : (isKn ? 'ವಿದ್ಯಾರ್ಥಿವೇತನ ಪಟ್ಟಿ' : 'Scholarship catalogue')}
          </h1>
          <button className="sf-link" onClick={reset}>
            {isKn ? 'ಮೊದಲಿನಿಂದ ಪ್ರಾರಂಭಿಸಿ' : 'Start over'}
          </button>
        </div>
        <div className="sf-row">
          {[
            answers.level ? (isKn ? (KN_LEVEL_TEXT[answers.level] || answers.level) : answers.level) : (isKn ? 'ಶಿಕ್ಷಣ ಸೇರಿಸಿ' : 'Add education'),
            bands[answers.band] ? (isKn ? knBand(bands[answers.band]) : bands[answers.band]) : (isKn ? 'ಆದಾಯ ಮಿತಿ ಸೇರಿಸಿ' : 'Add income range'),
            answers.category || (isKn ? 'ವರ್ಗ ಸೇರಿಸಿ' : 'Add category'),
          ].map((v, i) => (
            <button key={i} onClick={() => edit(i)}>
              {v} · {isKn ? 'ತಿದ್ದುಪಡಿ' : 'Edit'}
            </button>
          ))}
        </div>
        {answered && remaining >= 0 && (
          <button className="sf-link" onClick={() => edit(remaining)}>
            {isKn ? 'ಪ್ರಶ್ನೆಗಳನ್ನು ಮುಂದುವರಿಸಿ' : 'Continue questions'} <ArrowRight size={16} />
          </button>
        )}
        <details>
          <summary>
            <SlidersHorizontal size={16} /> {isKn ? 'ಹೊಂದಾಣಿಕೆಗಳನ್ನು ಪರಿಷ್ಕರಿಸಿ' : 'Refine matches'}
          </summary>
          <div className="sf-row">
            <Select
              title={isKn ? 'ಕರ್ನಾಟಕ ನಿವಾಸಿ (Domicile)' : 'Karnataka domicile'}
              values={['Yes', 'No']}
              optionLabels={isKn ? { Yes: 'ಹೌದು', No: 'ಇಲ್ಲ' } : undefined}
              value={
                answers.domicile === undefined
                  ? ''
                  : answers.domicile
                    ? 'Yes'
                    : 'No'
              }
              change={(v) =>
                update('domicile', v === undefined ? undefined : v === 'Yes')
              }
            />
            <Select
              title={isKn ? 'ಅರ್ಹತೆಗಾಗಿ ಲಿಂಗ' : 'Gender for eligibility'}
              values={['Female', 'Male']}
              optionLabels={isKn ? { Female: 'ಮಹಿಳೆ', Male: 'ಪುರುಷ' } : undefined}
              value={answers.gender}
              change={(v) => update('gender', v)}
            />
          </div>
        </details>
        <p>
          {filter === 'Recommended'
            ? (isKn
                ? 'ಹೆಚ್ಚಿನ ವಿವರಗಳ ಅಗತ್ಯವಿರುವ ಪಟ್ಟಿಗಳೂ ಇದರಲ್ಲಿ ಸೇರಿವೆ. ಸಂಸ್ಥೆಗಳು ಮಾತ್ರ ಅರ್ಹತೆಯನ್ನು ದೃಢೀಕರಿಸಬಲ್ಲವು.'
                : 'Matches include listings that need more details. Only the provider can confirm eligibility.')
            : (isKn
                ? 'ಈ ಪಟ್ಟಿಯಲ್ಲಿ ಮುಚ್ಚಿದ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು ಮತ್ತು ನಿಮ್ಮ ಮಾನದಂಡದ ಹೊರಗಿನ ಯೋಜನೆಗಳೂ ಸೇರಿವೆ.'
                : 'This list includes closed scholarships and listings outside your criteria.')}
        </p>
      </section>
      <div className="sf-between sf-tools">
        <div className="sf-row">
          {['Recommended', 'Karnataka', 'National', 'All'].map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => filterBy(f)}
            >
              {isKn
                ? ({ Recommended: 'ಶಿಫಾರಸು', Karnataka: 'ಕರ್ನಾಟಕ', National: 'ರಾಷ್ಟ್ರೀಯ', All: 'ಎಲ್ಲಾ' }[f] || f)
                : f}
            </button>
          ))}
        </div>
        <select
          aria-label="Sort results"
          value={sort}
          onChange={(e) => sortBy(e.target.value)}
        >
          {['Priority', 'Deadline', 'Annual support'].map((v) => (
            <option key={v} value={v}>
              {isKn
                ? ({ Priority: 'ಆದ್ಯತೆ', Deadline: 'ಕೊನೆಯ ದಿನಾಂಕ', 'Annual support': 'ವಾರ್ಷಿಕ ಸಹಾಯ' }[v] || v)
                : v}
            </option>
          ))}
        </select>
      </div>
      <div className="sf-between sf-count">
        <strong role="status">
          {loading
            ? (isKn ? 'ಷರತ್ತುಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…' : 'Checking conditions…')
            : shown.length + (isKn ? ' ಪಟ್ಟಿಗಳು' : ' listings')}
        </strong>
        <button
          disabled={list.length < 2}
          onClick={() => setView({ ...view, compare: !compare })}
        >
          <Scale size={17} />
          {isKn
            ? `${compare ? 'ಹೋಲಿಕೆ ಮರೆಮಾಡಿ' : 'ಹೋಲಿಸಿ'} (${list.length}/3)`
            : `${compare ? 'Hide comparison' : 'Compare'} (${list.length}/3)`}
        </button>
      </div>
      {compare && list.length >= 2 && (
        <Compare items={items.filter((a) => list.includes(a.id))} open={open} />
      )}
      {!shown.length && !loading && (
        <section className="sf-panel">
          <h2>{isKn ? 'ಈ ಪಟ್ಟಿಯಲ್ಲಿ ಯಾವುದೇ ಹೊಂದಾಣಿಕೆಗಳಿಲ್ಲ' : 'No matches in this catalogue yet'}</h2>
          <p>
            {isKn
              ? 'ಇತರ ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಹೊರತುಪಡಿಸಿದ ಯೋಜನೆಗಳ ಷರತ್ತುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
              : 'Try other filters or review the conditions for excluded schemes.'}
          </p>
          <button onClick={() => filterBy('All')}>{isKn ? 'ಎಲ್ಲಾ ಪಟ್ಟಿಗಳನ್ನು ನೋಡಿ' : 'See all listings'}</button>
        </section>
      )}
      <div className="sf-grid">
        {shown.map((a) => {
          const reason =
            a.reasons.find((r) => r.met === false) ||
            a.reasons.find((r) => r.met === null)
          const picked = list.includes(a.id)
          return (
            <article key={a.id}>
              <div className="sf-between">
                <span className="sf-kicker">
                  {a.jurisdiction} · {title(a)}
                </span>
                <input
                  type="checkbox"
                  aria-label={'Compare ' + a.name}
                  checked={picked}
                  disabled={!picked && list.length === 3}
                  onChange={() =>
                    choose(
                      picked
                        ? list.filter((id) => id !== a.id)
                        : [...list, a.id],
                    )
                  }
                />
              </div>
              <h2>{a.name}</h2>
              {a.window === 'Open' && a.status === 'Potential match' && (
                <b className="sf-priority">
                  {isKn
                    ? 'ಹೆಚ್ಚಿನ ಆದ್ಯತೆ · ಪಟ್ಟಿ ಮಾಡಲಾದ ಎಲ್ಲಾ ಮಾನದಂಡಗಳು ಹೊಂದಾಣಿಕೆಯಾಗಿವೆ'
                    : 'High priority · All listed criteria matched'}
                </b>
              )}
              {a.id.startsWith('ka-ssp') &&
                a.status !== 'Excluded' &&
                answers.category &&
                answers.category !== 'Other' && (
                  <b className="sf-priority">
                    {isKn ? 'ನಿಮ್ಮ ವರ್ಗಕ್ಕೆ SSP ಮಾರ್ಗ' : 'SSP route for your category'}
                  </b>
                )}
              <div className="sf-benefit">{benefit(a)}</div>
              <p>
                {a.deadline
                  ? (isKn ? 'ವಿದ್ಯಾರ್ಥಿ ಕೊನೆಯ ದಿನಾಂಕ · ' : 'Student deadline · ') + date(a.deadline)
                  : (isKn ? 'ದಿನಾಂಕಗಳು ದೃಢೀಕರಣಕ್ಕೆ ಬಾಕಿ ಇವೆ' : 'Dates pending confirmation')}
              </p>
              <div className="sf-score">
                <b>{isKn ? knStatus(a.status) : a.status}</b> ·{' '}
                {isKn
                  ? `${a.reasons.length} ರಲ್ಲಿ ${a.reasons.filter((r) => r.met === true).length} ಷರತ್ತುಗಳು ಪೂರೈಸಿವೆ`
                  : `${a.reasons.filter((r) => r.met === true).length} of ${a.reasons.length} conditions met`}
              </div>
              <p>
                {reason
                  ? (reason.met === false
                      ? (isKn ? 'ಪೂರೈಸಿಲ್ಲ · ' : 'Unmet · ')
                      : (isKn ? 'ಪರಿಶೀಲಿಸಿ · ' : 'Check · ')) + reason.label
                  : (isKn ? 'ಪಟ್ಟಿ ಮಾಡಲಾದ ಎಲ್ಲಾ ಷರತ್ತುಗಳು ನಿಮ್ಮ ಉತ್ತರಗಳಿಗೆ ಹೊಂದುತ್ತವೆ.' : 'All listed conditions match your answers.')}
              </p>
              <div className="sf-docs">
                <FileText size={16} aria-hidden="true" />
                <div>
                  <strong>{isKn ? 'ಸಿದ್ಧಪಡಿಸಬೇಕಾದ ದಾಖಲೆಗಳು' : 'Documents to prepare'}</strong>
                  {a.documents?.join(' · ') || (isKn ? 'ಸಂಸ್ಥೆಯ ಸೂಚನೆಯನ್ನು ಪರಿಶೀಲಿಸಿ' : 'Check the provider’s notice')}
                </div>
              </div>
              <div className="sf-row sf-bottom">
                <button onClick={() => open(a.id)}>{isKn ? 'ವಿವರಗಳನ್ನು ನೋಡಿ' : 'View details'}</button>
                {a.window === 'Open' && a.status !== 'Excluded' && (
                  <button
                    disabled={loading}
                    className="sf-main"
                    onClick={() => apply(a.id)}
                  >
                    {isKn ? 'ಈಗಲೇ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' : 'Apply now'}
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

export default function Finder() {
  const isKn = useLanguage() === 'kn'
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [step, setStep] = useState(0)
  const [answers, set] = useState({})
  const [view, setView] = useState({})
  const [selected, open] = useState(null)
  const start = useRef(null)
  const workspace = pathname !== '/scholarship/compare'
  const aid = pathname.match(
    /^\/scholarship\/apply\/([a-z][a-z0-9_-]{0,40})$/,
  )?.[1]
  useTabSession(context => {
    if (!aid || !context.answers) return
    open(context.selected)
    set(context.answers)
    setView(context.view)
    setStep(context.step)
  })
  function reset() {
    set({})
    setView({})
    open(null)
    setStep(0)
  }
  function update(key, value) {
    if (answers[key] === value) return
    set((old) => ({
      ...old,
      ...(key === 'level'
        ? { course: undefined, year: undefined, responses: {} }
        : {}),
      ...(['category', 'year', 'course'].includes(key)
        ? { responses: {} }
        : {}),
      [key]: value,
    }))
  }
  useEffect(() => {
    let timer
    const restart = () => {
      clearTimeout(timer)
      timer = setTimeout(reset, 15 * 60 * 1000)
    }
    restart()
    const events = ['pointerdown', 'keydown', 'input']
    events.forEach((e) => window.addEventListener(e, restart))
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, restart))
    }
  }, [])
  useEffect(() => {
    if (!workspace) {
      start.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  }, [step, selected, workspace])
  const back = () => navigate('/scholarship/compare')
  function results() {
    open(null)
    back()
  }
  function renderFinder(signedIn, openTab) {
    return (
      <div
        ref={start}
        tabIndex={-1}
        className={'sf ' + (step < 3 ? 'sf-wizard' : '')}
      >
        <div className="sf-between sf-brand">
          <span>
            <GraduationCap /> {isKn ? 'ಸ್ಕಾಲರ್‌ಈಸ್ (ScholarEase)' : 'ScholarEase'}
          </span>
          <div className="sf-row">
            {step === 3 && (
              <button
                className="sf-link"
                onClick={() => navigate('/scholarship/workspace?vault')}
              >
                <FileText size={16} /> {isKn ? 'ದಾಖಲೆ ಕೋಶ' : 'Document vault'}
              </button>
            )}
            <button onClick={() => navigate('/scholarship/workspace')}>
              {isKn
                ? (signedIn ? 'ನನ್ನ ಕಾರ್ಯಕ್ಷೇತ್ರ' : 'ಸೈನ್ ಇನ್')
                : (signedIn ? 'My workspace' : 'Sign in')}
            </button>
          </div>
        </div>
        <Results
          {...{
            step,
            setStep,
            answers,
            update,
            reset,
            selected,
            open,
            view,
            setView,
            signedIn,
          }}
          edit={(i) => {
            setView({})
            setStep(i)
          }}
          apply={(id) => {
            const path = '/scholarship/apply/' + encodeURIComponent(id)
            if (!openTab(path, { answers, view, step, selected })) navigate(path)
          }}
        />
        <p className="sf-foot">
          <ShieldCheck size={17} />{' '}
          {isKn
            ? 'ಪುಟವನ್ನು ರಿಫ್ರೆಶ್ ಮಾಡಿದಾಗ, ಸೈನ್ ಔಟ್ ಆದಾಗ ಅಥವಾ 15 ನಿಮಿಷಗಳ ನಿಷ್ಕ್ರಿಯತೆಯ ನಂತರ ಹುಡುಕಾಟದ ಉತ್ತರಗಳು ಅಳಿಸಲ್ಪಡುತ್ತವೆ.'
            : 'Finder answers clear on refresh, sign out or after 15 minutes of inactivity.'}
        </p>
      </div>
    )
  }
  // Keep the authenticated session mounted while browsing. Finder answers
  // and selections stay in memory, never in the URL or browser storage.
  return (
    <ScholarEase
      intent={aid}
      vault={search === '?vault'}
      review={new URLSearchParams(search).get('review')}
      guest={answers}
      forget={reset}
      back={back}
      onResults={step === 3 ? results : undefined}
      renderFinder={workspace ? undefined : renderFinder}
    />
  )
}
