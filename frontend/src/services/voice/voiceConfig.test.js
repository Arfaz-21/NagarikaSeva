import { expect, it } from 'vitest'
import { matchWakePhrase } from './voiceConfig'

it.each([
  ['Hey, Seva Mitra!', ''],
  ['SevaMitra, ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ ಬೇಕು', 'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ ಬೇಕು'],
  ['ಸೇವಾಮಿತ್ರ, ಉದ್ಯೋಗ ತೋರಿಸಿ', 'ಉದ್ಯೋಗ ತೋರಿಸಿ'],
  ['सेवा मित्र, छात्रवृत्ति दिखाओ', 'छात्रवृत्ति दिखाओ'],
  ['Sevamitra, my marks are 87.5%', 'my marks are 87.5%'],
])('preserves the command in %s', (text, remainder) => {
  expect(matchWakePhrase(text)).toMatchObject({ matched: true, remainder })
})

it('does not split a longer word', () => {
  expect(matchWakePhrase('SevamitraX')).toHaveProperty('matched', false)
})
