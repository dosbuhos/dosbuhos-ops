import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { UserRound, KeyRound, LogOut, Check, AlertTriangle, Shield } from "lucide-react";
import {
  useUpdateMe,
  useChangeMyPassword,
  getGetMeQueryKey,
} from "@workspace/api-client-react";
import { useAuth } from "@/hooks/useAuth";
import { PageHeader } from "@/components/PageHeader";

const GOLD = "#C9A66B";

type ApiErrorLike = {
  data?: { error?: string };
  response?: { data?: { error?: string } };
};

function errorMessage(err: unknown, fallback: string) {
  const e = err as ApiErrorLike;
  return e?.data?.error || e?.response?.data?.error || fallback;
}

const inputClass =
  "w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors";

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
      {children}
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-1">
      <span style={{ color: GOLD }}>{icon}</span>
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
    </div>
  );
}

function Feedback({ error, success }: { error: string; success: string }) {
  if (error) {
    return (
      <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/25 rounded-xl p-3">
        <AlertTriangle size={14} className="text-red-400 flex-shrink-0" />
        <p className="text-xs text-red-300">{error}</p>
      </div>
    );
  }
  if (success) {
    return (
      <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3">
        <Check size={14} className="text-emerald-400 flex-shrink-0" />
        <p className="text-xs text-emerald-300">{success}</p>
      </div>
    );
  }
  return null;
}

export default function ProfilePage() {
  const { user, isAdmin, logout } = useAuth();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const [name, setName] = useState(user?.name ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const updateMeMutation = useUpdateMe();
  const changePasswordMutation = useChangeMyPassword();

  const initials = (user?.name ?? "?")
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const profileDirty =
    name.trim() !== (user?.name ?? "") ||
    username.trim().toLowerCase() !== (user?.username ?? "");

  const handleSaveProfile = () => {
    setProfileError("");
    setProfileSuccess("");
    const trimmedName = name.trim();
    const trimmedUsername = username.trim().toLowerCase();
    if (!trimmedName) {
      setProfileError("El nombre no puede estar vacío.");
      return;
    }
    if (trimmedUsername.length < 3) {
      setProfileError("El usuario debe tener al menos 3 caracteres.");
      return;
    }
    const data: { name?: string; username?: string } = {};
    if (trimmedName !== user?.name) data.name = trimmedName;
    if (trimmedUsername !== user?.username) data.username = trimmedUsername;
    if (Object.keys(data).length === 0) return;

    updateMeMutation.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          setProfileSuccess("Perfil actualizado.");
        },
        onError: (err: unknown) => {
          setProfileError(errorMessage(err, "No se pudo actualizar el perfil."));
        },
      },
    );
  };

  const handleChangePassword = () => {
    setPasswordError("");
    setPasswordSuccess("");
    if (!currentPassword) {
      setPasswordError("Escribe tu contraseña actual.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Las contraseñas no coinciden.");
      return;
    }
    changePasswordMutation.mutate(
      { data: { currentPassword, newPassword } },
      {
        onSuccess: () => {
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
          setPasswordSuccess("Contraseña actualizada.");
        },
        onError: (err: unknown) => {
          setPasswordError(errorMessage(err, "No se pudo cambiar la contraseña."));
        },
      },
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <PageHeader eyebrow="Cuenta" title="Mi Perfil" />

      <div className="p-4 space-y-4 pb-28 max-w-lg mx-auto">
        {/* Identity card */}
        <SectionCard>
          <div className="flex items-center gap-4">
            <div
              className="flex items-center justify-center flex-shrink-0 rounded-full"
              style={{
                width: "56px",
                height: "56px",
                background: "rgba(201,166,107,0.14)",
                border: "1.5px solid rgba(201,166,107,0.45)",
                color: GOLD,
                fontSize: "18px",
                fontWeight: 700,
                letterSpacing: "0.04em",
              }}
              data-testid="profile-avatar"
            >
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-base font-semibold text-foreground truncate" data-testid="profile-name">
                {user?.name}
              </p>
              <p className="text-xs text-muted-foreground truncate">@{user?.username}</p>
              <span
                className="inline-flex items-center gap-1 mt-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                style={{
                  background: "rgba(201,166,107,0.10)",
                  border: "1px solid rgba(201,166,107,0.25)",
                  color: GOLD,
                }}
              >
                {isAdmin && <Shield size={10} />}
                {isAdmin ? "Administrador" : "Staff"}
              </span>
            </div>
          </div>
        </SectionCard>

        {/* Edit profile */}
        <SectionCard>
          <SectionTitle icon={<UserRound size={16} />} title="Datos de la cuenta" />
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Nombre</p>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              maxLength={80}
              className={inputClass}
              data-testid="input-profile-name"
            />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Usuario (para iniciar sesión)</p>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              maxLength={40}
              autoCapitalize="none"
              autoCorrect="off"
              className={inputClass}
              data-testid="input-profile-username"
            />
            <p className="text-[11px] text-muted-foreground mt-1.5">
              Si lo cambias, usarás el nuevo usuario la próxima vez que inicies sesión.
            </p>
          </div>
          <Feedback error={profileError} success={profileSuccess} />
          <button
            onClick={handleSaveProfile}
            disabled={!profileDirty || updateMeMutation.isPending}
            className="w-full rounded-xl py-2.5 text-sm font-semibold transition-colors disabled:opacity-40"
            style={{
              background: "rgba(201,166,107,0.14)",
              border: "1px solid rgba(201,166,107,0.40)",
              color: GOLD,
            }}
            data-testid="button-save-profile"
          >
            {updateMeMutation.isPending ? "Guardando..." : "Guardar cambios"}
          </button>
        </SectionCard>

        {/* Change password */}
        <SectionCard>
          <SectionTitle icon={<KeyRound size={16} />} title="Cambiar contraseña" />
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Contraseña actual</p>
            <input
              type="password"
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              className={inputClass}
              data-testid="input-current-password"
            />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Nueva contraseña</p>
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              autoComplete="new-password"
              className={inputClass}
              data-testid="input-new-password"
            />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Confirmar nueva contraseña</p>
            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              className={inputClass}
              data-testid="input-confirm-password"
            />
          </div>
          <Feedback error={passwordError} success={passwordSuccess} />
          <button
            onClick={handleChangePassword}
            disabled={changePasswordMutation.isPending}
            className="w-full rounded-xl py-2.5 text-sm font-semibold transition-colors disabled:opacity-40"
            style={{
              background: "rgba(201,166,107,0.14)",
              border: "1px solid rgba(201,166,107,0.40)",
              color: GOLD,
            }}
            data-testid="button-change-password"
          >
            {changePasswordMutation.isPending ? "Cambiando..." : "Cambiar contraseña"}
          </button>
        </SectionCard>

        {/* Admin panel shortcut */}
        {isAdmin && (
          <button
            onClick={() => setLocation("/admin")}
            className="w-full flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium text-left"
            style={{
              background: "rgba(201,166,107,0.07)",
              border: "1px solid rgba(201,166,107,0.18)",
              color: GOLD,
            }}
            data-testid="profile-admin-link"
          >
            <Shield size={18} className="flex-shrink-0" />
            Panel de Administración
          </button>
        )}

        {/* Logout */}
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium text-left"
          style={{
            background: "rgba(239,68,68,0.07)",
            border: "1px solid rgba(239,68,68,0.18)",
            color: "#f87171",
          }}
          data-testid="button-profile-logout"
        >
          <LogOut size={18} className="flex-shrink-0" />
          Cerrar Sesión
        </button>
      </div>
    </div>
  );
}
