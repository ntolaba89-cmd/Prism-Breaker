export function PrismLogoLockup() {
  return (
    <div className="flex flex-col items-center gap-3 select-none">
      <svg
        width="68"
        height="58"
        viewBox="0 0 68 58"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="prismCyan" x1="8" y1="6" x2="58" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8CF0FF" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
          <linearGradient id="prismCoral" x1="34" y1="4" x2="62" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF94A8" />
            <stop offset="100%" stopColor="#FF4D6D" />
          </linearGradient>
        </defs>
        {/* Outer prism frame */}
        <path
          d="M34 4L61 49H7L34 4Z"
          fill="#091326"
          fillOpacity="0.88"
          stroke="url(#prismCyan)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Shatter facet lines */}
        <path
          d="M34 4L39 33L61 49"
          stroke="url(#prismCoral)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M34 4L24 37L7 49"
          stroke="#22D3EE"
          strokeWidth="1.75"
          strokeOpacity="0.85"
          strokeLinejoin="round"
        />
        {/* Core gold diamond shard */}
        <path
          d="M34 22L42 35L34 44L26 35L34 22Z"
          fill="#FBBF24"
          fillOpacity="0.92"
        />
        {/* Rebound vector beam */}
        <path
          d="M14 27L28 33"
          stroke="#8CF0FF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M40 31L58 19"
          stroke="#FF4D6D"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      <h1 className="font-display text-6xl sm:text-7xl md:text-8xl font-extrabold tracking-[0.06em] leading-none text-slate-50 drop-shadow-[0_4px_24px_rgba(34,211,238,0.28)]">
        <span className="text-[#22D3EE]">Prism</span>{' '}
        <span className="text-slate-50">Breaker</span>
      </h1>
    </div>
  );
}

export function LifePipIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8 1.5L13.5 8L8 14.5L2.5 8L8 1.5Z"
        fill={active ? '#FF4D6D' : 'transparent'}
        stroke={active ? '#FF94A8' : '#334155'}
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function BossEmblemIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M2 5.5L5 2.5H11L14 5.5V10.5L11 13.5H5L2 10.5V5.5Z"
        stroke="#FF4D6D"
        strokeWidth="1.6"
        fill="#2A0B14"
      />
      <circle cx="8" cy="8" r="2.2" fill="#FBBF24" />
    </svg>
  );
}

export function TrophyIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M7 4H17V10C17 12.7614 14.7614 15 12 15C9.23858 15 7 12.7614 7 10V4Z"
        stroke="#FBBF24"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M7 6H4V9C4 10.6569 5.34315 12 7 12" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      <path d="M17 6H20V9C20 10.6569 18.6569 12 17 12" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 15V19M8 20H16" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
