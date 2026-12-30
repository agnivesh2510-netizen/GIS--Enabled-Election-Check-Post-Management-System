import kn from './kn.js'

const STORAGE_KEY = 'ecp_lang'

function readStored() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value === 'kn' ? 'kn' : 'en'
  } catch {
    return 'en'
  }
}

let current = typeof window === 'undefined' ? 'en' : readStored()

if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('lang', current === 'kn' ? 'kn' : 'en')
}

export function getLang() {
  return current
}

export function setLang(lang) {
  current = lang === 'kn' ? 'kn' : 'en'
  try {
    window.localStorage.setItem(STORAGE_KEY, current)
  } catch {
    /* storage disabled, keep the in-memory choice */
  }
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('lang', current === 'kn' ? 'kn' : 'en')
  }
}

/**
 * Translate an English UI string. Unknown strings fall back to English, so a
 * missing entry never breaks a screen.
 */
export function t(text) {
  if (current !== 'kn' || typeof text !== 'string') return text
  const hit = kn[text]
  return hit === undefined ? text : hit
}

/** Translate a value that is rendered with underscores turned into spaces. */
export function tEnum(value) {
  if (!value) return value
  const spaced = String(value).replaceAll('_', ' ')
  return t(spaced)
}
