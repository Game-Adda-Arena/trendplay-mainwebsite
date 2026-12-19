import { getStorageAssetUrl } from '@/lib/assets';

export default function BrandMark({ size = 34, showWordmark = false }) {
  const logoSrc = getStorageAssetUrl('brand/trendplay-logo.png');
  return (
    <img
      src={logoSrc}
      alt="TRENDPLAY"
      width={showWordmark ? 136 : size}
      height={size}
      style={{
        height: size,
        width: 'auto',
        borderRadius: Math.round(size * 0.2),
        display: 'block',
        objectFit: 'contain'
      }}
    />
  );
}
