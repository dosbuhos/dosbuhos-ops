interface SommaLogoProps {
  size?: number;
  tone?: "light" | "dark";
  showWordmark?: boolean;
  showDescriptor?: boolean;
  className?: string;
}

export function SommaLogo({
  size = 64,
  tone = "dark",
  showWordmark = true,
  showDescriptor = true,
  className = "",
}: SommaLogoProps) {
  const gold = "#C9A66B";
  const navy = "#0D1B2A";
  const light = "#F7F5F2";
  const monoColor = tone === "light" ? gold : navy;
  const wordColor = tone === "light" ? light : navy;
  const descColor = tone === "light" ? "rgba(247,245,242,0.65)" : "rgba(13,27,42,0.55)";

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 180 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Vector serif "S" — no font dependency */}
        <path
          d="M119.6 56.5c-3.4-7.4-12-12.5-23.6-12.5-15.6 0-27 9-27 22 0 11.5 7.6 17.4 22.6 21.6l11.4 3.2c10.4 2.9 14.4 6.7 14.4 13.4 0 8.6-7.6 14.6-19 14.6-11.4 0-19.6-5.4-22.4-14.6l-7.4 3c4 12.4 14.6 19.8 29.4 19.8 17 0 28.6-9.4 28.6-23 0-11.6-7.4-17.6-22.4-21.8l-11.6-3.2c-9.6-2.7-13.4-6.2-13.4-12.6 0-7.6 6.8-13 17.4-13 9.4 0 16 4.2 19 11.6Z"
          fill={monoColor}
        />
        {/* Sparkle accent */}
        <circle cx="138" cy="50" r="2.6" fill={gold} />
        <line x1="132" y1="50" x2="144" y2="50" stroke={gold} strokeWidth="1.2" opacity="0.6" />
        <line x1="138" y1="44" x2="138" y2="56" stroke={gold} strokeWidth="1.2" opacity="0.6" />
      </svg>

      {showWordmark && (
        <p
          className="font-serif tracking-[0.32em] mt-2"
          style={{
            color: wordColor,
            fontSize: Math.max(14, size * 0.32),
            lineHeight: 1,
            fontWeight: 500,
          }}
        >
          SOMMA
        </p>
      )}
      {showDescriptor && (
        <p
          className="uppercase tracking-[0.28em] mt-2"
          style={{
            color: descColor,
            fontSize: Math.max(9, size * 0.13),
            fontWeight: 500,
          }}
        >
          Academia de Servicio
        </p>
      )}
    </div>
  );
}
