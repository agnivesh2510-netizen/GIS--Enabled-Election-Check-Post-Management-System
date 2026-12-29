import React from 'react';
import karnatakaSealUrl from '../../assets/emblems/karnataka_seal.svg';
import karnatakaPoliceUrl from '../../assets/emblems/karnataka_state_police.webp';

/**
 * Shared light-frosted glass backing plate preserves the original colours,
 * fine linework, and dark navy typography of official emblems on dark UI surfaces
 * without modifying or recoloring the emblems themselves.
 */
const getFrameClasses = (size: 'xs' | 'sm' | 'md' | 'lg') =>
  size === 'lg'
    ? 'h-[112px] w-[112px] sm:h-[128px] sm:w-[128px] rounded-2xl p-2.5'
    : size === 'md'
      ? 'h-16 w-16 rounded-xl p-1.5'
      : size === 'sm'
        ? 'h-9 w-9 rounded-lg p-1'
        : 'h-8 w-8 rounded-lg p-0.5';

/**
 * Authentic Government of Karnataka Gandaberunda Emblem.
 * Source: Wikimedia Commons File:Seal_of_Karnataka.svg (original colors & proportions preserved).
 */
export const KarnatakaEmblem: React.FC<{
  size?: 'xs' | 'sm' | 'md' | 'lg';
  framed?: boolean;
  className?: string;
}> = ({ size = 'sm', framed = true, className = '' }) => {
  const imgDims =
    size === 'lg'
      ? 'h-full w-full'
      : size === 'md'
        ? 'h-full w-full'
        : 'h-full w-full';

  const img = (
    <img
      src={karnatakaSealUrl}
      alt="Official Government of Karnataka Gandaberunda Emblem"
      className={`${imgDims} object-contain shrink-0 select-none ${className}`}
      draggable={false}
    />
  );

  if (!framed) {
    const standalone =
      size === 'lg'
        ? 'h-24 w-28'
        : size === 'md'
          ? 'h-12 w-14'
          : 'h-8 w-9';
    return <div className={`inline-flex items-center justify-center ${standalone}`}>{img}</div>;
  }

  return (
    <div
      className={`inline-flex items-center justify-center emblem-plate shrink-0 ${getFrameClasses(
        size
      )}`}
      title="Government of Karnataka — Official State Emblem (Gandaberunda)"
    >
      {img}
    </div>
  );
};

/**
 * Authentic Karnataka State Police Emblem.
 * Source: Logopedia File:Karnataka-state-police.png (original colors, crest & navy typography preserved).
 */
export const KarnatakaPoliceEmblem: React.FC<{
  size?: 'xs' | 'sm' | 'md' | 'lg';
  framed?: boolean;
  className?: string;
}> = ({ size = 'sm', framed = true, className = '' }) => {
  const img = (
    <img
      src={karnatakaPoliceUrl}
      alt="Official Karnataka State Police Emblem"
      className={`h-full w-full object-contain shrink-0 select-none ${className}`}
      draggable={false}
    />
  );

  if (!framed) {
    const standalone =
      size === 'lg'
        ? 'h-24 w-24'
        : size === 'md'
          ? 'h-12 w-12'
          : 'h-8 w-8';
    return <div className={`inline-flex items-center justify-center ${standalone}`}>{img}</div>;
  }

  return (
    <div
      className={`inline-flex items-center justify-center emblem-plate shrink-0 ${getFrameClasses(
        size
      )}`}
      title="Karnataka State Police — Official Department Emblem"
    >
      {img}
    </div>
  );
};

/**
 * Balanced dual-emblem lockup for application header and dashboard sidebar.
 */
export const DualEmblemLockup: React.FC<{
  size?: 'xs' | 'sm';
  className?: string;
}> = ({ size = 'xs', className = '' }) => (
  <div className={`inline-flex items-center gap-2 shrink-0 ${className}`}>
    <KarnatakaEmblem size={size} framed />
    <span className="h-5 w-px bg-white/[0.14] shrink-0" aria-hidden="true" />
    <KarnatakaPoliceEmblem size={size} framed />
  </div>
);
