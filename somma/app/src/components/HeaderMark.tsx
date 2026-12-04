import sommaLogo from "@/assets/somma-logo.png";

interface HeaderMarkProps {
  height?: number;
  className?: string;
}

export function HeaderMark({ height = 44, className = "" }: HeaderMarkProps) {
  return (
    <img
      src={sommaLogo}
      alt="Somma · Academia de Servicio"
      className={className}
      style={{
        height: `${height}px`,
        width: "auto",
        objectFit: "contain",
        display: "block",
        filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.30))",
      }}
      data-testid="header-mark"
    />
  );
}
