import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  MapPin,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ActionButton, LanguageToggle, ThemeToggle } from '../ui/GlassPrimitives';
import {
  KarnatakaEmblem,
  KarnatakaPoliceEmblem,
} from '../ui/OfficialEmblems';

export const AuthScreen: React.FC = () => {
  const { db, login, loginByEmail, pushToast, t } = useApp();
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('admin.demo@smg-ecpms.example');
  const [password, setPassword] = useState('DemoPass#2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const demoUsers = [
    db.users.find((u) => u.roleCode === 'DISTRICT_ADMIN'),
    db.users.find((u) => u.roleCode === 'CHECKPOST_OFFICER'),
    db.users.find((u) => u.roleCode === 'SUPERVISORY_OFFICER'),
    db.users.find((u) => u.roleCode === 'READ_ONLY_VIEWER'),
  ].filter(Boolean) as typeof db.users;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError(t.auth.errorEmptyEmail);
      return;
    }
    if (password.length < 4) {
      setError(t.auth.errorEmptyPass);
      return;
    }
    const found = loginByEmail(email);
    if (!found) {
      setError(t.auth.errorNotFound);
    }
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError(t.auth.errorInvalidEmail);
      return;
    }
    setResetSent(true);
    pushToast(t.auth.resetTitle, email, 'info');
  };

  return (
    <div className="min-h-screen ambient-canvas flex flex-col lg:flex-row">
      {/* Left official identity column */}
      <div className="relative lg:w-[46%] xl:w-[48%] px-8 py-10 lg:px-14 lg:py-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/[0.07]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-slate-400 tracking-wide">
            {t.brand.districtHeader}
          </span>
          <div className="lg:hidden flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="my-10 lg:my-0 w-full max-w-xl mx-auto text-center"
        >
          {/* Official dual emblems: Karnataka Govt (left) & Karnataka State Police (right) */}
          <div className="flex items-center justify-center gap-6 sm:gap-10 mb-8">
            <div className="flex flex-col items-center gap-2.5">
              <KarnatakaEmblem size="lg" framed />
              <span className="text-[11px] font-medium text-slate-300 leading-tight">
                {t.brand.govtKarnataka}
              </span>
            </div>

            <div className="h-16 w-px bg-white/[0.12] shrink-0" aria-hidden="true" />

            <div className="flex flex-col items-center gap-2.5">
              <KarnatakaPoliceEmblem size="lg" framed />
              <span className="text-[11px] font-medium text-slate-300 leading-tight">
                {t.brand.ksp}
              </span>
            </div>
          </div>

          <p className="text-xs font-medium text-sky-300/90 tracking-wide mb-2.5">
            {t.brand.internalOps}
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-[38px] font-semibold text-slate-50 leading-[1.18] tracking-tight mx-auto max-w-lg">
            {t.auth.heroTitle}
          </h1>
          <p className="mt-4 text-[15px] text-slate-400 leading-relaxed max-w-md mx-auto">
            {t.auth.heroSubtitle}
          </p>

          <div className="mt-10 grid grid-cols-3 gap-4 sm:gap-6 pt-8 border-t border-white/[0.08]">
            <div>
              <div className="text-xl font-semibold font-display tabular-nums text-slate-100">
                {db.checkPosts.length}
              </div>
              <div className="mt-1 text-xs text-slate-400">{t.auth.statCheckPosts}</div>
            </div>
            <div>
              <div className="text-xl font-semibold font-display tabular-nums text-slate-100">
                15
              </div>
              <div className="mt-1 text-xs text-slate-400">{t.auth.statSchema}</div>
            </div>
            <div>
              <div className="text-xl font-semibold font-display tabular-nums text-slate-100">
                4
              </div>
              <div className="mt-1 text-xs text-slate-400">{t.auth.statRoles}</div>
            </div>
          </div>
        </motion.div>

        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {t.brand.districtLocation}
          </span>
          <span aria-hidden="true">·</span>
          <span>{t.brand.authorizedOnly}</span>
          <span aria-hidden="true">·</span>
          <span>{t.brand.demoDataset}</span>
        </div>
      </div>

      {/* Right Liquid Glass auth column */}
      <div className="relative flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="hidden lg:flex items-center gap-2.5 absolute top-8 right-10">
          <ThemeToggle />
          <LanguageToggle />
        </div>

        <div className="w-full max-w-md space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="glass-panel-elevated rounded-3xl p-7 sm:p-8"
          >
            <AnimatePresence mode="wait">
              {mode === 'login' ? (
                <motion.div
                  key="login"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.16 }}
                >
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-slate-50">{t.auth.signInTitle}</h2>
                    <p className="mt-1 text-xs text-slate-400">{t.auth.signInSubtitle}</p>
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-slate-300">
                        {t.auth.emailLabel}
                      </span>
                      <input
                        type="text"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="officer.demo@smg-ecpms.example"
                        className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                        autoComplete="username"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-300">
                          {t.auth.passwordLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setMode('forgot');
                            setResetSent(false);
                            setError('');
                          }}
                          className="text-xs text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
                        >
                          {t.auth.forgotPassword}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="glass-input w-full rounded-xl px-3.5 py-2.5 pr-10 text-sm"
                          autoComplete="current-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </label>

                    {error && (
                      <div className="rounded-xl bg-rose-500/10 border border-rose-400/20 px-3.5 py-2.5 text-xs text-rose-200">
                        {error}
                      </div>
                    )}

                    <ActionButton type="submit" variant="primary" className="w-full py-2.5 mt-2">
                      <Lock className="w-4 h-4" />
                      {t.auth.signInButton}
                      <ArrowRight className="w-4 h-4 ml-auto" />
                    </ActionButton>
                  </form>
                </motion.div>
              ) : (
                <motion.div
                  key="forgot"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.16 }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 mb-5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    {t.auth.backToSignIn}
                  </button>

                  <h2 className="text-xl font-semibold text-slate-50">{t.auth.resetTitle}</h2>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    {t.auth.resetSubtitle}
                  </p>

                  {resetSent ? (
                    <div className="mt-6 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-4 flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                      <div className="text-xs text-emerald-100 leading-relaxed font-mono">
                        {email}
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleResetSubmit} className="mt-5 space-y-4">
                      <label className="block space-y-1.5">
                        <span className="text-xs font-medium text-slate-300">
                          {t.auth.resetEmailLabel}
                        </span>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@department.example"
                          className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                        />
                      </label>
                      {error && (
                        <div className="rounded-xl bg-rose-500/10 border border-rose-400/20 px-3.5 py-2.5 text-xs text-rose-200">
                          {error}
                        </div>
                      )}
                      <ActionButton type="submit" variant="primary" className="w-full py-2.5">
                        {t.auth.resetButton}
                      </ActionButton>
                    </form>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Role quick-select for evaluation */}
          <div className="glass-panel rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3 gap-2">
              <span className="text-xs font-medium text-slate-300">{t.auth.demoRolesTitle}</span>
              <span className="text-[11px] text-slate-500">{t.auth.oneClickEval}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {demoUsers.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => login(user.id)}
                  className="text-left rounded-xl px-3 py-2.5 bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] hover:border-white/[0.14] transition-all cursor-pointer group"
                >
                  <div className="text-xs font-medium text-slate-100 group-hover:text-white truncate">
                    {t.roles[user.roleCode]}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">{user.name}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
