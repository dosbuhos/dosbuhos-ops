import { useState } from "react";
import { useLocation } from "wouter";
import { LogOut, Shield, UserRound } from "lucide-react";
import sommaFullLogo from "@assets/image_1777641202587.png";
import { useAuth } from "@/hooks/useAuth";

const GOLD = "#C9A66B";
const TEXT_PRIMARY = "#F7F5F2";
const TEXT_MUTED = "rgba(247,245,242,0.60)";
const BORDER = "rgba(201,166,107,0.20)";

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  progressPct?: number;
  progressLabel?: string;
  children?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  progressPct,
  progressLabel,
  children,
}: PageHeaderProps) {
  const { user, isAdmin, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const initials = (user?.name ?? "?")
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const roleName = user?.role === "admin" ? "Administrador" : "Staff";

  return (
    <>
      <div
        style={{
          background: "linear-gradient(180deg,#0D1B2A 0%,#091724 100%)",
          borderBottom: `1px solid ${BORDER}`,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Atmospheric corner glow */}
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: "180px",
            height: "120px",
            background: "radial-gradient(ellipse,rgba(201,166,107,0.10) 0%,transparent 70%)",
            pointerEvents: "none",
          }}
        />

        {/* ── Brand bar: logo left · avatar right ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 16px 12px",
            position: "relative",
          }}
        >
          {/* SOMMA horizontal logo — compact */}
          <img
            src={sommaFullLogo}
            alt="Somma · Academia de Servicio"
            style={{
              height: "100px",
              width: "auto",
              objectFit: "contain",
              display: "block",
              mixBlendMode: "screen",
              filter: "brightness(0.98)",
            }}
            data-testid="header-mark"
          />

          {/* User avatar — tappable → user menu */}
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Menú de usuario"
            data-testid="avatar-button"
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "9999px",
              background: "rgba(201,166,107,0.12)",
              border: `1.5px solid rgba(201,166,107,0.45)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.04em",
              color: GOLD,
              flexShrink: 0,
              userSelect: "none",
              cursor: "pointer",
              transition: "background 0.15s",
            }}
          >
            {initials}
          </button>
        </div>

        {/* ── Page info ── */}
        <div style={{ padding: "2px 18px 18px", position: "relative" }}>
          <p
            style={{
              fontSize: "10px",
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: GOLD,
              marginBottom: "2px",
            }}
          >
            {eyebrow}
          </p>
          <h1
            className="font-serif"
            style={{ fontSize: "28px", color: TEXT_PRIMARY, lineHeight: 1.1 }}
          >
            {title}
          </h1>

          {progressPct !== undefined && (
            <div
              style={{
                height: "6px",
                background: "rgba(255,255,255,0.08)",
                borderRadius: "9999px",
                overflow: "hidden",
                marginTop: "14px",
                marginBottom: "6px",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${progressPct}%`,
                  borderRadius: "9999px",
                  background: `linear-gradient(90deg,${GOLD},#B8924D)`,
                  transition: "width 0.6s ease",
                }}
              />
            </div>
          )}

          {(progressPct !== undefined || progressLabel) && (
            <p style={{ fontSize: "11px", color: TEXT_MUTED, marginTop: progressPct === undefined ? "6px" : 0 }}>
              {progressLabel ?? `${progressPct}% completado`}
            </p>
          )}
        </div>

        {/* Footer slot */}
        {children}
      </div>

      {/* ── User menu bottom sheet ── */}
      {menuOpen && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => setMenuOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.65)",
              zIndex: 200,
              backdropFilter: "blur(2px)",
            }}
          />

          {/* Sheet */}
          <div
            style={{
              position: "fixed",
              bottom: 0,
              left: 0,
              right: 0,
              background: "linear-gradient(160deg,#0D1B2A 0%,#111827 100%)",
              border: `1px solid ${BORDER}`,
              borderBottom: "none",
              borderRadius: "20px 20px 0 0",
              padding: "8px 24px 48px",
              zIndex: 201,
              boxShadow: "0 -8px 40px rgba(0,0,0,0.60)",
            }}
          >
            {/* Drag handle */}
            <div
              style={{
                width: "36px",
                height: "4px",
                background: "rgba(201,166,107,0.30)",
                borderRadius: "9999px",
                margin: "12px auto 20px",
              }}
            />

            {/* User info */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "9999px",
                  background: "rgba(201,166,107,0.14)",
                  border: `1.5px solid rgba(201,166,107,0.40)`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "14px",
                  fontWeight: 700,
                  color: GOLD,
                  flexShrink: 0,
                }}
              >
                {initials}
              </div>
              <div>
                <p style={{ fontSize: "16px", fontWeight: 600, color: TEXT_PRIMARY, marginBottom: "2px" }}>
                  {user?.name}
                </p>
                <p style={{ fontSize: "12px", color: TEXT_MUTED }}>
                  {roleName} · Somma
                </p>
              </div>
            </div>

            {/* Divider */}
            <div
              style={{
                height: "1px",
                background: "linear-gradient(90deg, transparent, rgba(201,166,107,0.25), transparent)",
                marginBottom: "16px",
              }}
            />

            {/* Profile link */}
            <button
              onClick={() => { setMenuOpen(false); setLocation("/perfil"); }}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "14px 16px",
                borderRadius: "12px",
                background: "rgba(201,166,107,0.07)",
                border: `1px solid rgba(201,166,107,0.18)`,
                color: TEXT_PRIMARY,
                fontSize: "14px",
                fontWeight: 500,
                cursor: "pointer",
                marginBottom: "10px",
                textAlign: "left",
              }}
              data-testid="profile-link"
            >
              <UserRound size={18} style={{ flexShrink: 0, color: GOLD }} />
              Mi Perfil
            </button>

            {/* Admin link (only for admins) */}
            {isAdmin && (
              <button
                onClick={() => { setMenuOpen(false); setLocation("/admin"); }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "14px 16px",
                  borderRadius: "12px",
                  background: "rgba(201,166,107,0.07)",
                  border: `1px solid rgba(201,166,107,0.18)`,
                  color: GOLD,
                  fontSize: "14px",
                  fontWeight: 500,
                  cursor: "pointer",
                  marginBottom: "10px",
                  textAlign: "left",
                }}
                data-testid="admin-panel-link"
              >
                <Shield size={18} style={{ flexShrink: 0 }} />
                Panel de Administración
              </button>
            )}

            {/* Logout */}
            <button
              onClick={() => { setMenuOpen(false); logout(); }}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "14px 16px",
                borderRadius: "12px",
                background: "rgba(239,68,68,0.07)",
                border: "1px solid rgba(239,68,68,0.18)",
                color: "#f87171",
                fontSize: "14px",
                fontWeight: 500,
                cursor: "pointer",
                textAlign: "left",
              }}
              data-testid="logout-button"
            >
              <LogOut size={18} style={{ flexShrink: 0 }} />
              Cerrar Sesión
            </button>
          </div>
        </>
      )}
    </>
  );
}
