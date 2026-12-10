import { useApp } from '../../context/AppContext'
import { translations as enTranslations } from './en.js'
import { translations as knTranslations } from './kn.js'

/**
 * Custom hook for translations in the Schemes module
 * Falls back to English when Kannada value is empty
 */
export const useT = () => {
  const { language } = useApp()

  const t = (key, params = {}) => {
    let enValue = enTranslations[key]
    let knValue = knTranslations[key]

    // Handle nested objects if context is provided
    if (params.context && typeof enValue === 'object') {
      enValue = enValue[params.context]
      knValue = knValue ? knValue[params.context] : undefined
    }

    let value = (language === 'kn' && knValue) ? knValue : (enValue || key)

    // Replace params like {count} or {name}
    if (typeof value === 'string') {
      Object.entries(params).forEach(([paramKey, paramValue]) => {
        value = value.replace(new RegExp(`{${paramKey}}`, 'g'), paramValue)
      })
    }

    return value
  }

  return { t, language }
}

/**
 * Non-hook version for use in services/utils
 */
export const getT = () => {
  const language = localStorage.getItem('language') || 'en'

  const t = (key, params = {}) => {
    let enValue = enTranslations[key]
    let knValue = knTranslations[key]

    if (params.context && typeof enValue === 'object') {
      enValue = enValue[params.context]
      knValue = knValue ? knValue[params.context] : undefined
    }

    let value = (language === 'kn' && knValue) ? knValue : (enValue || key)

    if (typeof value === 'string') {
      Object.entries(params).forEach(([paramKey, paramValue]) => {
        value = value.replace(new RegExp(`{${paramKey}}`, 'g'), paramValue)
      })
    }

    return value
  }

  return { t, language }
}

export default { useT, getT }
