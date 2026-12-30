import karnatakaSeal from '../assets/emblems/karnataka_seal.svg'
import karnatakaPolice from '../assets/emblems/karnataka_state_police.webp'
import { t } from '../i18n'

const FRAME = {
  lg: 'h-[104px] w-[104px] sm:h-[116px] sm:w-[116px] rounded-2xl p-2.5',
  md: 'h-16 w-16 rounded-xl p-1.5',
  sm: 'h-9 w-9 rounded-lg p-1',
  xs: 'h-8 w-8 rounded-lg p-0.5',
}

export function KarnatakaEmblem({ size = 'sm', framed = true, className = '' }) {
  const img = (
    <img
      src={karnatakaSeal}
      alt={t("Government of Karnataka emblem")}
      className={`h-full w-full object-contain shrink-0 select-none ${className}`}
      draggable={false}
    />
  )
  if (!framed) {
    const standalone = size === 'lg' ? 'h-24 w-28' : size === 'md' ? 'h-12 w-14' : 'h-8 w-9'
    return <div className={`inline-flex items-center justify-center ${standalone}`}>{img}</div>
  }
  return (
    <div
      className={`inline-flex items-center justify-center emblem-plate shrink-0 ${FRAME[size]}`}
      title="Government of Karnataka — state emblem"
    >
      {img}
    </div>
  )
}

export function KarnatakaPoliceEmblem({ size = 'sm', framed = true, className = '' }) {
  const img = (
    <img
      src={karnatakaPolice}
      alt={t("Karnataka State Police emblem")}
      className={`h-full w-full object-contain shrink-0 select-none ${className}`}
      draggable={false}
    />
  )
  if (!framed) {
    const standalone = size === 'lg' ? 'h-24 w-28' : size === 'md' ? 'h-12 w-14' : 'h-8 w-9'
    return <div className={`inline-flex items-center justify-center ${standalone}`}>{img}</div>
  }
  return (
    <div
      className={`inline-flex items-center justify-center emblem-plate shrink-0 ${FRAME[size]}`}
      title={t("Karnataka State Police")}
    >
      {img}
    </div>
  )
}

export function DualEmblemLockup({ size = 'xs', className = '' }) {
  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <KarnatakaEmblem size={size} framed />
      <span className="h-6 w-px bg-white/[0.12]" aria-hidden="true" />
      <KarnatakaPoliceEmblem size={size} framed />
    </div>
  )
}
