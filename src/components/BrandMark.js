export default function BrandMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" fill="none" aria-hidden="true">
      <rect width="128" height="128" rx="28" fill="#141616" />
      <rect x="6" y="6" width="116" height="116" rx="22" stroke="#C5F36A" strokeOpacity="0.45" strokeWidth="3" />
      <path d="M64 24L100 44V84L64 104L28 84V44L64 24Z" stroke="#C5F36A" strokeWidth="6" strokeLinejoin="round" />
      <path d="M64 42L82 74H46L64 42Z" fill="#C5F36A" />
      <circle cx="64" cy="66" r="6" fill="#080909" />
    </svg>
  );
}
