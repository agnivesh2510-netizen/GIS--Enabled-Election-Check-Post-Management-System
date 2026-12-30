import { createContext, Fragment, useContext, useMemo, useState } from 'react'
import { getLang, setLang } from '../i18n'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(getLang())

  const value = useMemo(
    () => ({
      lang,
      setLang: (next) => {
        setLang(next)
        setLangState(next === 'kn' ? 'kn' : 'en')
      },
      toggle: () => {
        const next = lang === 'kn' ? 'en' : 'kn'
        setLang(next)
        setLangState(next)
      },
    }),
    [lang],
  )

  return (
    <LanguageContext.Provider value={value}>
      <Fragment key={lang}>{children}</Fragment>
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider')
  return ctx
}
