export default function BrandLogo({ size = 32 }) {
  return (
    <div
      className="rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm"
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
      }}
    >
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
        <path
          d="M4 6.5C4 5.11929 5.11929 4 6.5 4H17.5C18.8807 4 20 5.11929 20 6.5V14.5C20 15.8807 18.8807 17 17.5 17H10.5L5.5 21V17H6.5C5.11929 17 4 15.8807 4 14.5V6.5Z"
          fill="#FFFFFF"
        />
        <circle cx="9" cy="10.5" r="1.25" fill="#4F46E5" />
        <circle cx="12" cy="10.5" r="1.25" fill="#4F46E5" />
        <circle cx="15" cy="10.5" r="1.25" fill="#4F46E5" />
      </svg>
    </div>
  )
}
