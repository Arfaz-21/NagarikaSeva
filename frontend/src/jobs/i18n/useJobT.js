import { useLanguage } from '../../context/AppContext'
import { translations as en } from './en'
import { translations as kn } from './kn'

export function useJobT(overrideLanguage) {
  const appLanguage = useLanguage()
  const language = overrideLanguage || appLanguage

  const t = (key) => {
    if (language === 'kn') {
      return kn[key] || en[key] || key
    }
    return en[key] || key
  }

  return { t, language }
}
