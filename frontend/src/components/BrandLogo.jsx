export default function BrandLogo({ size = 32, className = '' }) {
  return (
    <img
      src="/favicon.svg"
      alt="Blanket Run logo"
      width={size}
      height={size}
      className={`shrink-0 rounded-lg object-contain select-none ${className}`}
      draggable={false}
    />
  )
}
