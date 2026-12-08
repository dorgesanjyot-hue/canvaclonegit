export default function Logo({ size = 34, light = false }) {
  return (
    <span className="site-logo" style={{ color: light ? '#ffffff' : '#0f172a' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="brandLogoGrad" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00C4CC" />
            <stop offset="55%" stopColor="#5B42F3" />
            <stop offset="100%" stopColor="#8B2CF5" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#brandLogoGrad)" />
        <path
          d="M41.5 23.5C39.2 20.8 35.8 19.2 32 19.2C24.9 19.2 19.2 24.9 19.2 32C19.2 39.1 24.9 44.8 32 44.8C36.1 44.8 39.7 42.9 42 39.9"
          stroke="#FFFFFF"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d="M45 15L46.6 19.4L51 21L46.6 22.6L45 27L43.4 22.6L39 21L43.4 19.4L45 15Z"
          fill="#FACC15"
        />
      </svg>
      <span>
        Canva<span style={{ color: light ? '#a5f3fc' : '#7d2ae8' }}>Clone</span>
      </span>
    </span>
  );
}
