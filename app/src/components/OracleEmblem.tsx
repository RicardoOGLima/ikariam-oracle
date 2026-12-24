export function OracleEmblem({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="oracleGold" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5D384" />
          <stop offset="55%" stopColor="#D4A84F" />
          <stop offset="100%" stopColor="#9C7328" />
        </linearGradient>
      </defs>
      {/* Anel externo do astrolábio */}
      <circle cx="18" cy="18" r="15.5" stroke="url(#oracleGold)" strokeWidth="1.5" strokeOpacity="0.85" />
      <circle cx="18" cy="18" r="11.5" stroke="url(#oracleGold)" strokeWidth="1" strokeOpacity="0.35" strokeDasharray="3 3" />
      {/* Pontos cardeais */}
      <path d="M18 1.5V5M18 31V34.5M1.5 18H5M31 18H34.5" stroke="url(#oracleGold)" strokeWidth="1.5" strokeLinecap="round" />
      {/* Losango / ponta de lança do Oráculo */}
      <path
        d="M18 7.5L23.5 18L18 28.5L12.5 18L18 7.5Z"
        stroke="url(#oracleGold)"
        strokeWidth="1.5"
        fill="url(#oracleGold)"
        fillOpacity="0.14"
      />
      {/* Núcleo */}
      <circle cx="18" cy="18" r="2.6" fill="url(#oracleGold)" />
    </svg>
  );
}
