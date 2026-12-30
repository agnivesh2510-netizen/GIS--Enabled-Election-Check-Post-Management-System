import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Languages, Lock, MapPin } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useLanguage } from '../context/LanguageContext'
import kspEmblem from '../assets/img/ksp-emblem.png'
import { KarnatakaEmblem, KarnatakaPoliceEmblem } from '../components/OfficialEmblems'
import { Moon, Sun } from 'lucide-react'
import { t } from '../i18n'

const DEMO = [
  { email: 'admin@ecp.gov.in', password: 'Admin@12345', role: 'District Admin', name: 'Agnivesh Kolkar' },
  { email: 'senior@ecp.gov.in', password: 'Senior@12345', role: 'Senior Officer', name: 'Ramesh Gowda' },
  { email: 'supervisor@ecp.gov.in', password: 'Super@12345', role: 'Supervisory Officer', name: 'Kavitha Rao' },
  { email: 'officer@ecp.gov.in', password: 'Officer@12345', role: 'Check Post Officer', name: 'Manjunath S' },
]

export default function Login() {
  const { login, user } = useAuth()
  const { theme, setTheme } = useTheme()
  const { lang, toggle: toggleLanguage } = useLanguage()
  const navigate = useNavigate()
  const [email, setEmail] = useState('admin@ecp.gov.in')
  const [password, setPassword] = useState('Admin@12345')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(email.trim(), password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Sign in failed')
    } finally {
      setBusy(false)
    }
  }

  async function quickSignIn(account) {
    setEmail(account.email)
    setPassword(account.password)
    setBusy(true)
    setError('')
    try {
      await login(account.email, account.password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Sign in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ambient-canvas flex min-h-screen flex-col lg:flex-row">
      <div className="relative flex flex-col justify-between border-b border-white/[0.07] px-8 py-10 lg:w-[46%] lg:border-b-0 lg:border-r lg:px-14 lg:py-14 xl:w-[48%]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-medium tracking-wide text-slate-400">{t('Government of Karnataka · District Administration')}</span>
          <div className="inline-flex items-center rounded-xl border border-white/[0.1] bg-white/[0.045] p-0.5 lg:hidden">
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-label={t("Light mode")}
              className={`rounded-lg p-1.5 ${theme === 'light' ? 'bg-white/[0.14] text-white' : 'text-slate-400'}`}
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-label={t("Dark mode")}
              className={`rounded-lg p-1.5 ${theme === 'dark' ? 'bg-white/[0.14] text-white' : 'text-slate-400'}`}
            >
              <Moon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mx-auto my-10 w-full max-w-xl text-center lg:my-0">
          <div className="mb-8 flex items-center justify-center gap-6 sm:gap-10">
            <div className="flex flex-col items-center gap-2.5">
              <KarnatakaEmblem size="lg" framed />
              <span className="text-[11px] font-medium leading-tight text-slate-300">{t("Government of Karnataka")}</span>
            </div>
            <div className="h-16 w-px shrink-0 bg-white/[0.12]" aria-hidden="true" />
            <div className="flex flex-col items-center gap-2.5">
              <KarnatakaPoliceEmblem size="lg" framed />
              <span className="text-[11px] font-medium leading-tight text-slate-300">{t("Karnataka State Police")}</span>
            </div>
          </div>

          <p className="mb-2.5 text-xs font-medium tracking-wide text-sky-300/90">{t('Internal operations · Shivamogga District')}</p>
          <h1 className="mx-auto max-w-lg text-3xl font-semibold leading-[1.18] tracking-tight text-slate-50 sm:text-4xl lg:text-[38px]">
            {t("Election Check Post Management & GIS Command")}
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-slate-400">
            {t('Centralised check post mapping, vehicle inspection, document verification and incident tracking for the election period.')}
          </p>

          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-8 sm:gap-6">
            <div>
              <div className="font-display text-xl font-semibold tabular-nums text-slate-100">8</div>
              <div className="mt-1 text-xs text-slate-400">{t("Police stations")}</div>
            </div>
            <div>
              <div className="font-display text-xl font-semibold tabular-nums text-slate-100">16</div>
              <div className="mt-1 text-xs text-slate-400">{t("Database tables")}</div>
            </div>
            <div>
              <div className="font-display text-xl font-semibold tabular-nums text-slate-100">4</div>
              <div className="mt-1 text-xs text-slate-400">{t("Roles enforced")}</div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-500 lg:justify-start">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {t("Shivamogga, Karnataka")}
          </span>
          <span aria-hidden="true">·</span>
          <span>{t("Authorised personnel only")}</span>
          <span aria-hidden="true">·</span>
          <span>{t("Fictional demonstration data")}</span>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-6 sm:p-10 lg:p-14">
        <img
          src={kspEmblem}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 w-[620px] max-w-[110%] -translate-x-1/2 -translate-y-1/2 select-none opacity-[0.1] dark:opacity-[0.12]"
        />
        <div className="absolute right-10 top-8 hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={t("Change language")}
            title={lang === 'kn' ? 'Switch to English' : 'ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.045] px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 transition-colors hover:border-white/25 hover:text-white"
          >
            <Languages className="h-3.5 w-3.5" />
            {lang === 'kn' ? 'EN' : 'ಕನ್ನಡ'}
          </button>
          <div className="inline-flex items-center rounded-xl border border-white/[0.1] bg-white/[0.045] p-0.5">
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-label={t("Light mode")}
              className={`rounded-lg p-1.5 ${theme === 'light' ? 'bg-white/[0.14] text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-label={t("Dark mode")}
              className={`rounded-lg p-1.5 ${theme === 'dark' ? 'bg-white/[0.14] text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Moon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="relative z-10 w-full max-w-md space-y-6">
          <div className="glass-panel-elevated rounded-3xl p-7 sm:p-8">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-slate-50">{t("Officer sign in")}</h2>
              <p className="mt-1 text-xs text-slate-400">{t("Use your departmental account to continue.")}</p>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">{t("Official email")}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("officer@ecp.gov.in")}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  autoComplete="username"
                  required
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">{t("Password")}</span>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 pr-10 text-sm"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {error ? (
                <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">{error}</div>
              ) : null}

              <button type="submit" disabled={busy} className="btn-primary mt-2 w-full py-2.5">
                <Lock className="h-4 w-4" />
                {t(busy ? 'Signing in' : 'Sign in')}
                <ArrowRight className="ml-auto h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="glass-panel rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">{t("Demonstration roles")}</span>
              <span className="text-[11px] text-slate-500">{t("one click sign in")}</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMO.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => quickSignIn(account)}
                  disabled={busy}
                  className="group rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5 text-left transition-all hover:border-white/[0.14] hover:bg-white/[0.08]"
                >
                  <div className="truncate text-xs font-medium text-slate-100 group-hover:text-white">{t(account.role)}</div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-400">{account.name}</div>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              {t('Demonstration build for a hackathon. The Karnataka State Police emblem is shown as a visual reference only: this is not an official Karnataka State Police or Government of Karnataka system. Check posts are configured at real junctions and are not official election check posts. All records are fictional and nothing is connected to a government or police database.')}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
