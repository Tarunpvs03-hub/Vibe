export default function BrandLogo({ size = 32 }) {
  return (
    <div
      className="rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm"
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)',
      }}
    >
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
        <path
          d="M4.5 6.5L10.75 18.5C11.28 19.52 12.72 19.52 13.25 18.5L19.5 6.5"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="7.5" r="2" fill="#CCFBF1" />
      </svg>
    </div>
  )
}
