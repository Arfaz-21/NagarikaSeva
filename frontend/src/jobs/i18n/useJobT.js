import { translations as en } from './en'
import { translations as kn } from './kn'

export function useJobT(language = 'en') {
  const t = (key) => {
    if (language === 'kn') {
      return kn[key] || en[key] || key
    }
    return en[key] || key
  }
  return { t }
}
