export default function BrandMark({ size = 30 }) {
  return (
    <img
      src="/icons/icon-192.png"
      alt="TRENDPLAY"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.22),
        display: 'block',
        objectFit: 'cover'
      }}
    />
  );
}
