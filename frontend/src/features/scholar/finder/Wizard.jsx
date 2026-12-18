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
  Check,
} from 'lucide-react'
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
export const bands = [
  'Up to ₹1 lakh',
  'Over ₹1 lakh to ₹2.5 lakh',
  'Over ₹2.5 lakh to ₹4.5 lakh',
  'Over ₹4.5 lakh to ₹8 lakh',
  'Over ₹8 lakh to ₹10 lakh',
  'Above ₹10 lakh',
]
export const categories = [
  'SC',
  'ST',
  'I',
  'II-A',
  'II-B',
  'III-A',
  'III-B',
  'General',
  'OBC',
  'Other',
]
const titles = [
  'What are you studying?',
  'What is your annual family income?',
  'What is your caste or category?',
]
const hints = [
  'Choose your current level of education.',
  'Use the total from all sources before deductions.',
  'Use the category on your certificate. EWS and minority status are separate.',
]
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
export const KN_LEVEL_TEXT = {
  '10th': '10ನೇ ತರಗತಿ',
  '12th': '12ನೇ ತರಗತಿ / ಪಿಯುಸಿ',
  Diploma: 'ಡಿಪ್ಲೊಮಾ / ಐಟಿಐ',
  UG: 'ಪದವಿ (UG)',
  PG: 'ಸ್ನಾತಕೋತ್ತರ ಪದವಿ (PG)',
  PhD: 'ಪಿಎಚ್‌ಡಿ / ಸಂಶೋಧನೆ',
  Other: 'ಇತರೆ / ವೃತ್ತಿಪರ',
}
export const knBand = (b) =>
  String(b)
    .replace(/\bUp to\b/gi, 'ವರೆಗೆ:')
    .replace(/\bBelow\b/gi, 'ಕಡಿಮೆ:')
    .replace(/\bAbove\b/gi, 'ಮೇಲ್ಪಟ್ಟು:')
    .replace(/\blakhs?\b/gi, 'ಲಕ್ಷ')
export function Select({ title, values, value, change, optionLabels }) {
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
export function Wizard({
  step,
  setStep,
  answers,
  update,
  children,
  browse,
  finish,
}) {
  const isKn = useLanguage() === 'kn'
  const key = ['level', 'band', 'category'][step]
  const choices = [
    isKn ? levels.map(([k, txt]) => [k, KN_LEVEL_TEXT[k] || txt]) : levels,
    bands.map((b, i) => [i, isKn ? knBand(b) : b]),
    categories.map((c) => [
      c,
      c.startsWith('I') ? (isKn ? 'ವರ್ಗ ' : 'Category ') + c : c,
    ]),
  ][step]
  return (
    <div className="sf-questions">
      <section className="sf-panel">
        <div className="sf-between">
          <strong className="sf-kicker">
            {isKn ? `ಹಂತ ${step + 1} / 3` : `Step ${step + 1} of 3`}
          </strong>
          {browse && (
            <button className="sf-link" onClick={browse}>
              {isKn ? 'ಎಲ್ಲಾ ಯೋಜನೆಗಳನ್ನು ನೋಡಿ' : 'Browse all schemes'}
            </button>
          )}
        </div>
        <div className="sf-progress" aria-hidden="true">
          {titles.map((t, i) => (
            <span key={t} className={i <= step ? 'filled' : ''}>
              {
                (isKn
                  ? ['ಶಿಕ್ಷಣ', 'ಆದಾಯ', 'ವರ್ಗ']
                  : ['Education', 'Income', 'Category'])[i]
              }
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
                if (finish && step === 2)
                  return finish({ ...answers, category: undefined })
                update(key, undefined)
                setStep(step + 1)
              }}
            >
              {isKn ? 'ಬಿಟ್ಟುಬಿಡಿ' : 'Skip'}
            </button>
            <button
              className="sf-main"
              disabled={answers[key] === undefined}
              onClick={() =>
                finish && step === 2 ? finish(answers) : setStep(step + 1)
              }
            >
              {step === 2
                ? isKn
                  ? 'ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಹುಡುಕಿ'
                  : finish
                    ? 'Show matching scholarships'
                    : 'Find scholarships'
                : isKn
                  ? 'ಮುಂದುವರಿಸಿ'
                  : 'Continue'}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>
      {!finish &&
        (children || (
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
        ))}
    </div>
  )
}
