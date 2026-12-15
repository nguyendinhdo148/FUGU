import { useId } from "react";

/**
 * Maxim Concierge mascot: a small friendly robot (original drawing, transparent background).
 * Scales to any size; `className` sets the size.
 */
export const RobotLogo = ({ className, title }) => {
  const id = useId().replace(/:/g, "");
  const metal = `rb-metal-${id}`;
  const eye = `rb-eye-${id}`;
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={metal} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f8fb" />
          <stop offset="0.55" stopColor="#d5e1ea" />
          <stop offset="1" stopColor="#a9bccb" />
        </linearGradient>
        <radialGradient id={eye} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#7fdcff" />
          <stop offset="1" stopColor="#1590d6" />
        </radialGradient>
      </defs>

      {/* antenna */}
      <path d="M32 13.5V7.5" stroke="#1d2733" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="32" cy="6.2" r="4" fill={`url(#${eye})`} stroke="#1d2733" strokeWidth="2.2" />
      <circle cx="30.7" cy="4.9" r="1.1" fill="#fff" opacity="0.9" />

      {/* ears */}
      <rect x="5.5" y="25" width="8" height="15" rx="4" fill={`url(#${metal})`} stroke="#1d2733" strokeWidth="2.4" />
      <rect x="50.5" y="25" width="8" height="15" rx="4" fill={`url(#${metal})`} stroke="#1d2733" strokeWidth="2.4" />

      {/* head */}
      <rect x="10.5" y="13.5" width="43" height="39" rx="17" fill={`url(#${metal})`} stroke="#1d2733" strokeWidth="2.6" />
      <path d="M17 22c3-4.5 9-6 15-6" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity="0.85" fill="none" />
      <path d="M14 46.5c4 3 10.5 4.2 18 4.2s14-1.2 18-4.2" stroke="#5fb8e8" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.8" />

      {/* eyes */}
      <circle cx="23" cy="32" r="6.6" fill={`url(#${eye})`} stroke="#1d2733" strokeWidth="2" />
      <circle cx="41" cy="32" r="6.6" fill={`url(#${eye})`} stroke="#1d2733" strokeWidth="2" />
      <circle cx="23.4" cy="32.4" r="3.7" fill="#14181f" />
      <circle cx="41.4" cy="32.4" r="3.7" fill="#14181f" />
      <circle cx="22" cy="30.8" r="1.5" fill="#fff" />
      <circle cx="40" cy="30.8" r="1.5" fill="#fff" />
      <circle cx="24.8" cy="34" r="0.75" fill="#fff" />
      <circle cx="42.8" cy="34" r="0.75" fill="#fff" />

      {/* brows, cheeks, smile */}
      <path d="M19 23.2c1.6-1.3 4.4-1.6 6.4-0.6M45 23.2c-1.6-1.3-4.4-1.6-6.4-0.6" stroke="#1d2733" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <ellipse cx="17.3" cy="40.6" rx="2.4" ry="1.6" fill="#f59a9a" opacity="0.85" />
      <ellipse cx="46.7" cy="40.6" rx="2.4" ry="1.6" fill="#f59a9a" opacity="0.85" />
      <path d="M27.6 41.2c2.6 2.6 6.2 2.6 8.8 0" stroke="#1d2733" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
};
