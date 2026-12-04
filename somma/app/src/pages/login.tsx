import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useLogin, useSignup } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/useAuth";
import { User, Lock, ChevronDown } from "lucide-react";
import heroImage from "@assets/image_1777597398562.png";
import sommaLogo from "@/assets/somma-logo.png";

type Mode = "login" | "signup";

const POSITIONS = ["Mesero/a", "Sommelier", "Bartender", "Hostess", "Cocina", "Gerente", "Otro"];
const GOAL_TYPES = [
  { value: "ventas", label: "Aumentar mis ventas de vino" },
  { value: "servicio", label: "Mejorar mi servicio al cliente" },
  { value: "vinos", label: "Aprender más sobre vinos" },
  { value: "carrera", label: "Crecer profesionalmente" },
  { value: "otro", label: "Otro" },
];

const compactInputClass =
  "w-full h-[32px] bg-black/[0.18] border border-[rgba(247,245,242,0.35)] rounded-[4px] pl-8 pr-3 text-[10px] text-[#F7F5F2] placeholder-[rgba(247,245,242,0.68)] focus:outline-none focus:border-[#C9A66B] focus:shadow-[0_0_0_1px_rgba(201,166,107,0.35)] transition-all";

const signupFieldClass =
  "w-full h-[34px] bg-black/[0.18] border border-[rgba(247,245,242,0.35)] rounded-[4px] px-3 text-[11px] text-[#F7F5F2] placeholder-[rgba(247,245,242,0.68)] focus:outline-none focus:border-[#C9A66B] focus:shadow-[0_0_0_1px_rgba(201,166,107,0.35)] transition-all";

const signupLabelClass =
  "block text-[9px] font-medium uppercase tracking-[0.18em] text-[rgba(247,245,242,0.7)] mb-1";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [, setLocation] = useLocation();
  const { setToken } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);

  const [name, setName] = useState("");
  const [position, setPosition] = useState("");
  const [goalType, setGoalType] = useState("");
  const [goalText, setGoalText] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  // Read an invite code from the shareable link (?invite=CODE) and open signup.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("invite");
    if (code) setInviteCode(code);
    if (code || window.location.pathname.endsWith("/registro")) {
      setMode("signup");
    }
  }, []);

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const loginMutation = useLogin();
  const signupMutation = useSignup();
  const isPending = loginMutation.isPending || signupMutation.isPending;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    loginMutation.mutate(
      { data: { username: username.trim(), password } },
      {
        onSuccess: (data) => { setToken(data.token, remember); setLocation("/"); },
        onError: () => { setError("Usuario o contraseña incorrectos"); },
      },
    );
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    if (!name.trim()) {
      setError("Por favor ingresa tu nombre");
      return;
    }
    if (!inviteCode.trim()) {
      setError("Necesitas un código de invitación para registrarte. Pídelo a tu gerente.");
      return;
    }
    signupMutation.mutate(
      {
        data: {
          username: username.trim(),
          password,
          name: name.trim(),
          position: position || undefined,
          goalType: goalType || undefined,
          goalText: goalText.trim() || undefined,
          inviteCode: inviteCode.trim(),
        },
      },
      {
        onSuccess: (data) => { setToken(data.token); setLocation("/"); },
        onError: (err: unknown) => {
          const e = err as { response?: { status?: number; data?: { error?: string } } };
          if (e?.response?.status === 409) {
            setError("Ese usuario ya existe. Elige otro nombre.");
          } else if (e?.response?.status === 403) {
            setError("Código de invitación inválido. Verifica el enlace que te compartieron.");
          } else {
            setError(e?.response?.data?.error || "No pudimos crear tu cuenta. Intenta de nuevo.");
          }
        },
      },
    );
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setInfo("");
    setPassword("");
  };

  return (
    <div
      className="relative min-h-[100dvh] w-full mx-auto overflow-hidden"
      style={{
        maxWidth: "430px",
        backgroundColor: "#0A0907",
        backgroundImage: `url(${heroImage})`,
        backgroundSize: "auto 75%",
        backgroundPosition: "center 30px",
        backgroundRepeat: "no-repeat",
        color: "#F7F5F2",
      }}
      data-testid="login-hero"
    >
      {/* Subtle full-page gradient overlay (NOT a solid blackout) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.20) 35%, rgba(0,0,0,0.36) 58%, rgba(0,0,0,0.70) 100%)",
        }}
      />

      {/* Language selector — top right, no background */}
      <div
        className="absolute z-10 flex items-center gap-1"
        style={{ top: "34px", right: "32px" }}
      >
        <span
          className="text-[11px] font-medium select-none"
          style={{ color: "#F7F5F2", opacity: 0.95 }}
          data-testid="lang-indicator"
          aria-label="Idioma actual: Español"
        >
          Español
        </span>
        <ChevronDown size={12} strokeWidth={1.8} style={{ color: "#F7F5F2", opacity: 0.95 }} />
      </div>

      {/* Main composition */}
      <div className="relative z-[1] flex flex-col items-center w-full px-4 pb-16">
        {/* Logo — small, crisp, no shadow filter */}
        <img
          src={sommaLogo}
          alt="Somma · Academia de Servicio"
          className="block mx-auto select-none"
          draggable={false}
          data-testid="brand-logo"
          style={{
            width: "145px",
            maxWidth: "145px",
            height: "auto",
            objectFit: "contain",
            marginTop: "70px",
          }}
        />

        {/* Headline */}
        <h1
          className="font-serif text-center"
          style={{
            color: "#F7F5F2",
            fontSize: "28px",
            lineHeight: 1.08,
            fontWeight: 500,
            maxWidth: "300px",
            margin: "20px auto 0",
          }}
        >
          Formamos equipos<br />excepcionales.
        </h1>

        {/* Supporting text — gold, small */}
        <p
          className="text-center"
          data-testid="hero-copy"
          style={{
            color: "#C9A66B",
            fontSize: "10.5px",
            lineHeight: 1.45,
            fontWeight: 400,
            maxWidth: "300px",
            margin: "12px auto 0",
          }}
        >
          Excelencia en servicio. Pasión por los detalles.
          <br />
          Resultados que se sienten y se recuerdan.
        </p>

        {/* Login card — compact glass, pushed below the plate */}
        <div
          className="mx-auto"
          style={{
            width: "100%",
            maxWidth: "340px",
            marginTop: mode === "login" ? "260px" : "120px",
            padding: "18px 18px 16px",
            background: "rgba(8, 8, 8, 0.46)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            border: "1px solid rgba(201,166,107,0.28)",
            borderRadius: "5px",
            boxShadow: "0 14px 36px rgba(0,0,0,0.40)",
          }}
        >
          <p
            className="text-center"
            style={{
              color: "#C9A66B",
              fontSize: "12px",
              fontWeight: 500,
              marginBottom: "14px",
            }}
          >
            {mode === "login" ? "Inicia sesión" : "Crea tu cuenta"}
          </p>

          {mode === "login" ? (
            <form onSubmit={handleLogin}>
              {/* Username */}
              <div className="relative" style={{ marginBottom: "9px" }}>
                <User
                  size={13}
                  strokeWidth={1.6}
                  className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: "rgba(247,245,242,0.78)" }}
                  aria-hidden="true"
                />
                <label htmlFor="username-input" className="sr-only">Usuario</label>
                <input
                  id="username-input"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={compactInputClass}
                  placeholder="Usuario"
                  autoComplete="username"
                  data-testid="input-username"
                  required
                />
              </div>

              {/* Password */}
              <div className="relative" style={{ marginBottom: "9px" }}>
                <Lock
                  size={13}
                  strokeWidth={1.6}
                  className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: "rgba(247,245,242,0.78)" }}
                  aria-hidden="true"
                />
                <label htmlFor="password-input" className="sr-only">Contraseña</label>
                <input
                  id="password-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={compactInputClass}
                  placeholder="Contraseña"
                  autoComplete="current-password"
                  data-testid="input-password"
                  required
                />
              </div>

              {/* Recordarme + ¿Olvidaste? */}
              <div
                className="flex items-center justify-between"
                style={{ margin: "12px 0 13px" }}
              >
                <label
                  className="inline-flex items-center gap-1.5 cursor-pointer select-none"
                  style={{ color: "#F7F5F2", fontSize: "9.5px" }}
                >
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="appearance-none rounded-[2px] checked:bg-[#C9A66B] checked:border-[#C9A66B] transition-colors cursor-pointer"
                    style={{
                      width: "11px",
                      height: "11px",
                      border: "1px solid rgba(247,245,242,0.7)",
                      backgroundColor: "transparent",
                    }}
                    data-testid="checkbox-remember"
                  />
                  Recordarme
                </label>
                <button
                  type="button"
                  onClick={() => setInfo("Contacta a tu administrador para restablecer tu contraseña.")}
                  className="underline transition-colors"
                  style={{ color: "#C9A66B", fontSize: "8.5px", opacity: 0.95 }}
                  data-testid="link-forgot"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>

              {error && (
                <p
                  className="text-center text-red-300 bg-red-900/20 border border-red-900/30 rounded py-1.5"
                  style={{ fontSize: "10px", marginBottom: "8px" }}
                  data-testid="error-login"
                >
                  {error}
                </p>
              )}
              {info && !error && (
                <p
                  className="text-center bg-white/[0.04] border border-white/10 rounded py-1.5"
                  style={{ fontSize: "10px", color: "rgba(247,245,242,0.85)", marginBottom: "8px" }}
                  data-testid="info-login"
                >
                  {info}
                </p>
              )}

              {/* Entrar button */}
              <button
                type="submit"
                disabled={isPending}
                className="w-full transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                style={{
                  height: "34px",
                  borderRadius: "4px",
                  background: "linear-gradient(180deg, #D7B872 0%, #C9A66B 100%)",
                  color: "#111111",
                  fontSize: "10.5px",
                  fontWeight: 500,
                  border: "none",
                  boxShadow: "0 6px 14px rgba(201,166,107,0.22)",
                }}
                data-testid="button-login"
              >
                {isPending && (
                  <div className="w-3 h-3 border-2 border-[#111] border-t-transparent rounded-full animate-spin" />
                )}
                Entrar
              </button>

              {/* Acceso administrador */}
              <div
                className="flex items-center justify-center"
                style={{ marginTop: "14px" }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setUsername("");
                    setPassword("");
                    const el = document.getElementById("username-input") as HTMLInputElement | null;
                    el?.focus();
                  }}
                  className="inline-flex items-center justify-center gap-1 transition-colors"
                  style={{ color: "#C9A66B", fontSize: "8.5px", opacity: 0.95 }}
                  data-testid="link-admin"
                >
                  <Lock size={10} strokeWidth={1.6} />
                  Acceso administrador
                </button>
              </div>

              {/* Discreet signup access */}
              <div
                className="text-center"
                style={{ marginTop: "12px" }}
              >
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="hover:underline transition-colors"
                  style={{ fontSize: "9px", color: "rgba(247,245,242,0.55)" }}
                  data-testid="tab-signup"
                >
                  ¿Aún no tienes cuenta? Crear una
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-2.5">
              <div>
                <label className={signupLabelClass}>Código de invitación</label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className={signupFieldClass}
                  placeholder="Ej. SOMMA-XXXXXX"
                  autoCapitalize="characters"
                  data-testid="input-invite-code"
                  required
                />
              </div>
              <div>
                <label className={signupLabelClass}>Nombre completo</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={signupFieldClass}
                  placeholder="Ej. María González"
                  autoComplete="name"
                  data-testid="input-name"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={signupLabelClass}>Usuario</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase())}
                    className={signupFieldClass}
                    placeholder="usuario"
                    autoComplete="username"
                    data-testid="input-username"
                    minLength={3}
                    maxLength={40}
                    required
                  />
                </div>
                <div>
                  <label className={signupLabelClass}>Contraseña</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={signupFieldClass}
                    placeholder="mín. 6"
                    autoComplete="new-password"
                    data-testid="input-password"
                    minLength={6}
                    required
                  />
                </div>
              </div>
              <div>
                <label className={signupLabelClass}>Tu puesto</label>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className={signupFieldClass}
                  data-testid="input-position"
                >
                  <option value="">Selecciona tu puesto</option>
                  {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className={signupLabelClass}>Tu meta principal</label>
                <select
                  value={goalType}
                  onChange={(e) => setGoalType(e.target.value)}
                  className={signupFieldClass}
                  data-testid="input-goal-type"
                >
                  <option value="">¿Qué te interesa más?</option>
                  {GOAL_TYPES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                </select>
              </div>
              {goalType && (
                <div>
                  <label className={signupLabelClass}>Cuéntanos más (opcional)</label>
                  <textarea
                    value={goalText}
                    onChange={(e) => setGoalText(e.target.value)}
                    rows={2}
                    maxLength={500}
                    className="w-full bg-black/[0.18] border border-[rgba(247,245,242,0.35)] rounded-[4px] px-3 py-2 text-[11px] text-[#F7F5F2] placeholder-[rgba(247,245,242,0.68)] focus:outline-none focus:border-[#C9A66B] focus:shadow-[0_0_0_1px_rgba(201,166,107,0.35)] resize-none transition-all"
                    placeholder="Ej. Quiero vender 5 botellas más al mes"
                    data-testid="input-goal-text"
                  />
                </div>
              )}
              {error && (
                <p
                  className="text-center text-red-300 bg-red-900/20 border border-red-900/30 rounded py-1.5"
                  style={{ fontSize: "10px" }}
                  data-testid="error-signup"
                >
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={isPending}
                className="w-full transition-all disabled:opacity-60 flex items-center justify-center gap-2 mt-1"
                style={{
                  height: "35px",
                  borderRadius: "4px",
                  background: "linear-gradient(180deg, #D7B872 0%, #C9A66B 100%)",
                  color: "#111111",
                  fontSize: "11px",
                  fontWeight: 500,
                  border: "none",
                  boxShadow: "0 6px 14px rgba(201,166,107,0.22)",
                }}
                data-testid="button-signup"
              >
                {isPending && (
                  <div className="w-3 h-3 border-2 border-[#111] border-t-transparent rounded-full animate-spin" />
                )}
                Crear cuenta
              </button>
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="hover:underline transition-colors"
                  style={{ fontSize: "9px", color: "rgba(247,245,242,0.55)" }}
                  data-testid="tab-login"
                >
                  Volver a iniciar sesión
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Bottom values — fixed at bottom, delicate */}
      <p
        className="absolute left-0 right-0 text-center select-none px-3 whitespace-nowrap"
        style={{
          bottom: "24px",
          color: "#C9A66B",
          fontSize: "8px",
          letterSpacing: "3.2px",
          lineHeight: 1.8,
          fontWeight: 400,
        }}
        data-testid="footer-tagline"
      >
        CONOCIMIENTO
        <span style={{ margin: "0 4px" }}>·</span>
        DISCIPLINA
        <span style={{ margin: "0 4px" }}>·</span>
        PASIÓN
        <span style={{ margin: "0 4px" }}>·</span>
        EXCELENCIA
      </p>
    </div>
  );
}
