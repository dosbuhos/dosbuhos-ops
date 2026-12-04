import { useState, useRef, type ReactNode } from "react";
import { downloadContent, useUploadContent, useConfirmImport, useGetAdminUsers, useGetAdminDashboard, useCreateAdminUser, useUpdateAdminUser, useDeleteAdminUser, useGetPracticalRequests, useVerifyPracticalSession, useRejectPracticalSession, getGetPracticalRequestsQueryKey, useGetInviteInfo, useRotateInvite, useGetAdminTableReading } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Save, Users, CheckCircle, BarChart3, RefreshCw, Download, Upload, AlertTriangle, UserPlus, Trash2, KeyRound, Pencil, Check, X, Clock, ClipboardCheck, Link2, Copy } from "lucide-react";
import { HeaderMark } from "@/components/HeaderMark";

const PRACTICAL_SESSION_LABELS: Record<string, string> = {
  "cata-1": "Cata Nv.1", "cata-2": "Cata Nv.2", "cata-3": "Cata Nv.3", "cata-simulacro": "Simulacro Cata",
  "servicio-cap-1": "Servicio Nv.1", "servicio-cap-2": "Servicio Nv.2", "servicio-cap-3": "Servicio Nv.3", "servicio-simulacro": "Simulacro Servicio",
  "menu-cap-1": "Menú Nv.1", "menu-cap-2": "Menú Nv.2", "menu-cap-3": "Menú Nv.3", "menu-simulacro": "Simulacro Menú",
};
const ALL_PRACTICAL_IDS = Object.keys(PRACTICAL_SESSION_LABELS);

type AdminTab = "stats" | "verificar" | "usuarios" | "content";

export default function AdminPage() {
  const [tab, setTab] = useState<AdminTab>("stats");
  const [contentText, setContentText] = useState<string>("");
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "previewed" | "confirming" | "done" | "error">("idle");
  const [uploadResult, setUploadResult] = useState<{ lessonCount: number; wineCount: number; dishCount: number } | null>(null);
  const [uploadError, setUploadError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [downloading, setDownloading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useGetAdminDashboard({ query: { enabled: tab === "stats" } as any });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: users, isLoading: usersLoading, refetch: refetchUsers } = useGetAdminUsers({ query: { enabled: tab === "stats" || tab === "usuarios" || tab === "verificar" } as any });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: inviteInfo, refetch: refetchInvite } = useGetInviteInfo({ query: { enabled: tab === "usuarios" } as any });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: tableReading } = useGetAdminTableReading({ query: { enabled: tab === "stats" } as any });
  const rotateInviteMutation = useRotateInvite();
  const [inviteCopied, setInviteCopied] = useState(false);
  const inviteUrl = inviteInfo?.code
    ? new URL(`${import.meta.env.BASE_URL}registro?invite=${encodeURIComponent(inviteInfo.code)}`, window.location.origin).toString()
    : "";
  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2000);
    } catch {
      setInviteCopied(false);
    }
  };
  const handleRotateInvite = () => {
    rotateInviteMutation.mutate(undefined, {
      onSuccess: () => { refetchInvite(); setInviteCopied(false); },
    });
  };
  const { data: practicalRequests, refetch: refetchRequests } = useGetPracticalRequests();
  const verifyMutation = useVerifyPracticalSession();
  const rejectMutation = useRejectPracticalSession();
  const pendingCount = practicalRequests?.length ?? 0;

  const handleVerifyPractical = (userId: number, sessionId: string) => {
    verifyMutation.mutate(
      { data: { userId, sessionId } },
      {
        onSuccess: () => {
          refetchRequests();
          refetchUsers();
          queryClient.invalidateQueries({ queryKey: getGetPracticalRequestsQueryKey() });
        },
      },
    );
  };
  const handleRejectPractical = (userId: number, sessionId: string) => {
    rejectMutation.mutate(
      { data: { userId, sessionId } },
      {
        onSuccess: () => {
          refetchRequests();
          refetchUsers();
          queryClient.invalidateQueries({ queryKey: getGetPracticalRequestsQueryKey() });
        },
      },
    );
  };

  const createUserMutation = useCreateAdminUser();
  const updateUserMutation = useUpdateAdminUser();
  const deleteUserMutation = useDeleteAdminUser();
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUser, setNewUser] = useState({ username: "", password: "", name: "", role: "staff" as "staff" | "admin", position: "" });
  const [userActionError, setUserActionError] = useState("");
  const [userActionSuccess, setUserActionSuccess] = useState("");
  const [editingUser, setEditingUser] = useState<{ id: number; name: string; role: "staff" | "admin"; position: string } | null>(null);
  const [resetPasswordFor, setResetPasswordFor] = useState<{ id: number; name: string } | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const flashSuccess = (msg: string) => {
    setUserActionSuccess(msg);
    setUserActionError("");
    setTimeout(() => setUserActionSuccess(""), 2500);
  };
  const handleCreateUser = () => {
    setUserActionError("");
    if (!newUser.username.trim() || !newUser.password || !newUser.name.trim()) {
      setUserActionError("Usuario, contraseña y nombre son obligatorios"); return;
    }
    if (newUser.password.length < 6) { setUserActionError("La contraseña debe tener al menos 6 caracteres"); return; }
    createUserMutation.mutate(
      { data: { username: newUser.username.trim().toLowerCase(), password: newUser.password, name: newUser.name.trim(), role: newUser.role, position: newUser.position.trim() || undefined } },
      {
        onSuccess: () => {
          flashSuccess(`Usuario @${newUser.username.trim().toLowerCase()} creado`);
          setNewUser({ username: "", password: "", name: "", role: "staff", position: "" });
          setShowCreateUser(false);
          refetchUsers();
          queryClient.invalidateQueries();
        },
        onError: (err: unknown) => {
          const e = err as { response?: { status?: number; data?: { error?: string } } };
          setUserActionError(e?.response?.data?.error || "No se pudo crear el usuario");
        },
      },
    );
  };
  const handleSaveEdit = () => {
    if (!editingUser) return;
    setUserActionError("");
    updateUserMutation.mutate(
      { id: editingUser.id, data: { name: editingUser.name.trim(), role: editingUser.role, position: editingUser.position.trim() } },
      {
        onSuccess: () => {
          flashSuccess(`${editingUser.name} actualizado`);
          setEditingUser(null);
          refetchUsers();
          queryClient.invalidateQueries();
        },
        onError: (err: unknown) => {
          const e = err as { response?: { data?: { error?: string } } };
          setUserActionError(e?.response?.data?.error || "No se pudo actualizar");
        },
      },
    );
  };
  const handleResetPassword = () => {
    if (!resetPasswordFor) return;
    if (newPassword.length < 6) { setUserActionError("La contraseña debe tener al menos 6 caracteres"); return; }
    updateUserMutation.mutate(
      { id: resetPasswordFor.id, data: { password: newPassword } },
      {
        onSuccess: () => {
          flashSuccess(`Contraseña restablecida para ${resetPasswordFor.name}`);
          setResetPasswordFor(null);
          setNewPassword("");
        },
        onError: () => setUserActionError("No se pudo cambiar la contraseña"),
      },
    );
  };
  const handleDeleteUser = (id: number, name: string) => {
    if (!confirm(`¿Eliminar a ${name}? Esta acción no se puede deshacer.`)) return;
    deleteUserMutation.mutate(
      { id },
      {
        onSuccess: () => {
          flashSuccess(`${name} eliminado`);
          refetchUsers();
          queryClient.invalidateQueries();
        },
        onError: (err: unknown) => {
          const e = err as { response?: { data?: { error?: string } } };
          setUserActionError(e?.response?.data?.error || "No se pudo eliminar");
        },
      },
    );
  };
  const uploadMutation = useUploadContent();
  const confirmMutation = useConfirmImport();
  const queryClient = useQueryClient();

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const data = await downloadContent();
      const blob = new Blob([data], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "training-content.md";
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const handleUpload = () => {
    if (!contentText.trim()) {
      setUploadError("El contenido no puede estar vacío");
      return;
    }
    setUploadState("uploading");
    setUploadError("");
    uploadMutation.mutate(
      { data: { content: contentText } },
      {
        onSuccess: (data) => {
          setUploadResult({ lessonCount: data.lessonCount, wineCount: data.wineCount, dishCount: data.dishCount });
          setUploadState("previewed");
        },
        onError: () => {
          setUploadError("Error al validar el contenido. Verifica el formato Markdown.");
          setUploadState("error");
        },
      }
    );
  };

  const handleConfirm = () => {
    setUploadState("confirming");
    confirmMutation.mutate(
      { data: { content: contentText } },
      {
        onSuccess: () => {
          setUploadState("done");
          setContentText("");
          queryClient.invalidateQueries();
          setTimeout(() => setUploadState("idle"), 3000);
        },
        onError: () => {
          setUploadError("Error al confirmar el contenido");
          setUploadState("error");
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="page-header px-5 pt-5 pb-4">
        <HeaderMark height={100} className="mb-3" />
        <p className="text-foreground text-xs uppercase tracking-widest mb-1">Panel</p>
        <h1 className="text-foreground font-serif text-3xl">Administración</h1>

        <div className="mt-4 flex bg-black/20 rounded-xl p-1 gap-1 overflow-x-auto">
          {([
            { id: "stats", label: "Equipo", icon: <BarChart3 size={14} /> },
            { id: "verificar", label: "Verificar", icon: <ClipboardCheck size={14} /> },
            { id: "usuarios", label: "Usuarios", icon: <Users size={14} /> },
            { id: "content", label: "Contenido", icon: <Save size={14} /> },
          ] as { id: AdminTab; label: string; icon: ReactNode }[]).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                tab === t.id ? "bg-black/30 text-foreground shadow-sm" : "text-foreground hover:text-foreground"
              }`}
              data-testid={`admin-tab-${t.id}`}
            >
              {t.icon}
              {t.label}
              {t.id === "verificar" && pendingCount > 0 && (
                <span className="absolute -top-1 -right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-amber-400 text-[9px] font-bold text-black" data-testid="badge-pending-count">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4">
        {tab === "stats" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Resumen del Equipo</p>
              <button
                onClick={() => { refetchStats(); }}
                className="text-muted-foreground hover:text-foreground transition-colors"
                data-testid="button-refresh-stats"
              >
                <RefreshCw size={14} />
              </button>
            </div>

            {statsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <>
                {/* Tarjetas resumen */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 mb-1">
                      <Users size={14} className="text-primary" />
                      <span className="text-xs text-muted-foreground">Personal</span>
                    </div>
                    <p className="text-2xl font-serif font-semibold text-foreground" data-testid="stat-total-users">
                      {stats?.totalStaff ?? 0}
                    </p>
                  </div>
                  <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle size={14} className="text-emerald-400" />
                      <span className="text-xs text-muted-foreground">Nivel 3+</span>
                    </div>
                    <p className="text-2xl font-serif font-semibold text-foreground" data-testid="stat-active-users">
                      {stats?.staffAtLevel3Plus ?? 0}
                    </p>
                  </div>
                  <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
                    <span className="text-xs text-muted-foreground">Prog. Vinos</span>
                    <p className="text-2xl font-serif font-semibold text-foreground mt-1">
                      {stats?.averageWineProgress ?? 0}%
                    </p>
                  </div>
                  <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
                    <span className="text-xs text-muted-foreground">Prog. Servicio</span>
                    <p className="text-2xl font-serif font-semibold text-foreground mt-1">
                      {stats?.averageServiceProgress ?? 0}%
                    </p>
                  </div>
                </div>

                {/* Áreas débiles */}
                {stats?.topWeakAreas && stats.topWeakAreas.length > 0 && (
                  <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
                    <p className="text-xs text-accent uppercase tracking-wider mb-2">Áreas de Oportunidad</p>
                    <div className="flex flex-wrap gap-1.5">
                      {stats.topWeakAreas.map((area, i) => (
                        <span key={i} className="text-xs bg-accent/15 text-accent px-2.5 py-1 rounded-full">{area}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Lectura de Mesa */}
                {tableReading && (
                  <div className="bg-card border border-border rounded-2xl p-4 shadow-sm" data-testid="card-table-reading">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs text-accent uppercase tracking-wider">Lectura de Mesa · Escenarios</p>
                      <span className="text-[10px] text-muted-foreground">
                        {tableReading.participants} {tableReading.participants === 1 ? "participante" : "participantes"}
                      </span>
                    </div>
                    {(() => {
                      const CAT_LABELS: Record<string, string> = {
                        wine_glass: "Copa",
                        plate_progress: "Plato",
                        body_language: "Cuerpo",
                        occasion: "Ocasión",
                      };
                      return (
                        <>
                          <div className="flex flex-wrap gap-1.5 mb-3">
                            {tableReading.teamByCategory.map((c) => {
                              const acc = c.firstAttempts > 0 ? Math.round((c.firstCorrect / c.firstAttempts) * 100) : null;
                              return (
                                <span key={c.category} className="text-[10px] bg-muted/40 border border-border text-muted-foreground px-2 py-0.5 rounded-full">
                                  {CAT_LABELS[c.category] ?? c.category}:{" "}
                                  <span className={acc === null ? "" : acc >= 80 ? "text-emerald-300 font-semibold" : acc >= 60 ? "text-amber-300 font-semibold" : "text-red-300 font-semibold"}>
                                    {acc === null ? "—" : `${acc}%`}
                                  </span>
                                </span>
                              );
                            })}
                          </div>
                          <p className="text-[10px] text-muted-foreground mb-2">
                            Acierto al primer intento por categoría · {tableReading.totalScenarios} escenarios
                          </p>
                          <div className="space-y-1.5">
                            {tableReading.users.map((u) => {
                              const acc = u.firstAttempts > 0 ? Math.round((u.firstCorrect / u.firstAttempts) * 100) : null;
                              return (
                                <div key={u.userId} className="flex items-center justify-between gap-2 py-1 border-t border-border/60 first:border-t-0" data-testid={`table-reading-user-${u.userId}`}>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs text-foreground truncate">{u.name}</p>
                                    {u.totalAttempts > 0 && u.weakestCategory && acc !== null && acc < 100 && (
                                      <p className="text-[10px] text-muted-foreground">Refuerzo: {CAT_LABELS[u.weakestCategory] ?? u.weakestCategory}</p>
                                    )}
                                  </div>
                                  {u.totalAttempts === 0 ? (
                                    <span className="text-[10px] text-muted-foreground italic flex-shrink-0">Sin intentos</span>
                                  ) : (
                                    <div className="flex items-center gap-2.5 flex-shrink-0">
                                      <span className="text-[10px] text-muted-foreground">
                                        {u.mastered}/{tableReading.totalScenarios}
                                      </span>
                                      <span className={`text-[11px] font-semibold ${acc !== null && acc >= 80 ? "text-emerald-300" : acc !== null && acc >= 60 ? "text-amber-300" : "text-red-300"}`}>
                                        {acc === null ? "—" : `${acc}%`}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* Progreso por empleado */}
                {!usersLoading && users && users.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Por Empleado</p>
                    {users.map((u) => (
                      <div key={u.user.id} className="bg-card border border-border rounded-2xl p-4 shadow-sm" data-testid={`stat-user-${u.user.id}`}>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div>
                            <p className="font-medium text-sm text-foreground">{u.user.name}</p>
                            <p className="text-xs text-muted-foreground">@{u.user.username}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Nivel {u.wine.level}</span>
                            {u.lastActivity && (
                              <span className="text-[10px] text-muted-foreground">{new Date(u.lastActivity).toLocaleDateString("es-MX")}</span>
                            )}
                          </div>
                        </div>
                        {/* Progress bars */}
                        <div className="space-y-2">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-muted-foreground">Vinos</span>
                              <span className="text-xs font-medium">{u.wine.completionPct}%</span>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-primary rounded-full" style={{ width: `${u.wine.completionPct}%` }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs text-muted-foreground">Servicio</span>
                              <span className="text-xs font-medium">{u.service.completionPct}%</span>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${u.service.completionPct}%` }} />
                            </div>
                          </div>
                        </div>

                        {/* Quiz scores */}
                        {(() => {
                          const hasQuizzes = Object.keys(u.quizScores ?? {}).length > 0;
                          return (
                            <div className="pt-2 border-t border-border">
                              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">Mejor Puntaje en Quiz</p>
                              {!hasQuizzes ? (
                                <span className="text-[11px] text-muted-foreground italic">Sin intentos aún</span>
                              ) : (
                                <div className="flex gap-3">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] text-muted-foreground">Vinos:</span>
                                    <span className={`text-[11px] font-semibold ${u.wine.quizAverage >= 80 ? "text-emerald-400" : u.wine.quizAverage >= 60 ? "text-amber-300" : "text-red-400"}`}>
                                      {u.wine.quizAverage > 0 ? `${u.wine.quizAverage}%` : "—"}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] text-muted-foreground">Servicio:</span>
                                    <span className={`text-[11px] font-semibold ${u.service.quizAverage >= 80 ? "text-emerald-400" : u.service.quizAverage >= 60 ? "text-amber-300" : "text-red-400"}`}>
                                      {u.service.quizAverage > 0 ? `${u.service.quizAverage}%` : "—"}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Practical sessions */}
                        {(() => {
                          const done = (u.practicalSessions ?? []);
                          const pending = (u.pendingPracticalSessions ?? []);
                          const doneCount = ALL_PRACTICAL_IDS.filter(id => done.includes(id)).length;
                          return (
                            <div className="pt-2 border-t border-border">
                              <div className="flex items-center justify-between mb-1.5">
                                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Capacitaciones Presenciales</p>
                                <span className={`text-[10px] font-semibold ${doneCount === ALL_PRACTICAL_IDS.length ? "text-emerald-400" : "text-muted-foreground"}`}>
                                  {doneCount} / {ALL_PRACTICAL_IDS.length}
                                </span>
                              </div>
                              {doneCount === 0 && pending.length === 0 ? (
                                <span className="text-[11px] text-muted-foreground italic">Ninguna completada</span>
                              ) : (
                                <div className="flex flex-wrap gap-1">
                                  {ALL_PRACTICAL_IDS.map(id => {
                                    const isVerified = done.includes(id);
                                    const isPending = pending.includes(id);
                                    return (
                                      <span
                                        key={id}
                                        className={`text-[10px] px-1.5 py-0.5 rounded-full border ${
                                          isVerified
                                            ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                                            : isPending
                                              ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                                              : "bg-muted/40 text-muted-foreground border-border opacity-50"
                                        }`}
                                      >
                                        {isVerified ? "✓ " : isPending ? "⏳ " : ""}{PRACTICAL_SESSION_LABELS[id]}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Flashcard sessions */}
                        <div className="pt-2 border-t border-border flex items-center justify-between">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Sesiones de Flashcards</p>
                          <span className={`text-[11px] font-semibold ${(u.flashcardCount ?? 0) >= 5 ? "text-emerald-400" : (u.flashcardCount ?? 0) > 0 ? "text-amber-300" : "text-muted-foreground"}`}>
                            {u.flashcardCount ?? 0} sesión{(u.flashcardCount ?? 0) !== 1 ? "es" : ""}
                          </span>
                        </div>

                        {u.weakAreas.length > 0 && (
                          <div className="pt-2 border-t border-border flex flex-wrap gap-1.5">
                            {u.weakAreas.slice(0, 3).map((a, i) => (
                              <span key={i} className="text-[10px] bg-red-500/10 text-red-300 border border-red-500/30 px-2 py-0.5 rounded-full">{a}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Actividad reciente */}
                {stats?.recentActivity && stats.recentActivity.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Actividad Reciente</p>
                    {stats.recentActivity.slice(0, 10).map((act, i) => (
                      <div key={i} className="bg-card border border-border rounded-xl px-4 py-3 flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-foreground"><span className="font-medium">{act.userName}</span> — {act.action}</p>
                        </div>
                        <p className="text-[10px] text-muted-foreground flex-shrink-0">{new Date(act.timestamp).toLocaleDateString("es-MX")}</p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === "verificar" && (
          <div className="space-y-6">
            {/* Solicitudes pendientes */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Solicitudes Pendientes</p>
                <button
                  onClick={() => refetchRequests()}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-refresh-requests"
                >
                  <RefreshCw size={14} />
                </button>
              </div>

              {(!practicalRequests || practicalRequests.length === 0) ? (
                <div className="bg-card border border-border rounded-2xl p-6 text-center">
                  <CheckCircle size={28} className="text-emerald-400/70 mx-auto mb-2" />
                  <p className="text-sm text-foreground">No hay solicitudes pendientes</p>
                  <p className="text-xs text-muted-foreground mt-1">Cuando el personal solicite verificación de una sesión, aparecerá aquí.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {practicalRequests.map((r) => {
                    const busy = verifyMutation.isPending || rejectMutation.isPending;
                    return (
                      <div
                        key={`${r.userId}-${r.sessionId}`}
                        className="bg-card border border-[rgba(212,175,55,0.28)] rounded-2xl p-4"
                        data-testid={`request-${r.userId}-${r.sessionId}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{r.userName}</p>
                            <p className="text-xs text-muted-foreground">@{r.username}</p>
                            <div className="mt-1.5 flex items-center gap-1.5">
                              <Clock size={12} className="text-amber-300 flex-shrink-0" />
                              <span className="text-xs text-amber-200">{PRACTICAL_SESSION_LABELS[r.sessionId] ?? r.sessionId}</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1">
                              {new Date(r.requestedAt).toLocaleDateString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                            </p>
                          </div>
                          <div className="flex flex-col gap-2 flex-shrink-0">
                            <button
                              onClick={() => handleVerifyPractical(r.userId, r.sessionId)}
                              disabled={busy}
                              className="flex items-center gap-1 bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50 hover:bg-emerald-500/25 transition-colors"
                              data-testid={`approve-${r.userId}-${r.sessionId}`}
                            >
                              <Check size={13} /> Aprobar
                            </button>
                            <button
                              onClick={() => handleRejectPractical(r.userId, r.sessionId)}
                              disabled={busy}
                              className="flex items-center gap-1 bg-red-500/10 text-red-300 border border-red-500/30 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50 hover:bg-red-500/20 transition-colors"
                              data-testid={`reject-${r.userId}-${r.sessionId}`}
                            >
                              <X size={13} /> Rechazar
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Marcar directamente */}
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Marcar Directamente</p>
              <p className="text-[11px] text-muted-foreground mb-3 leading-relaxed">
                Confirma una sesión sin solicitud previa. Toca una capacitación no verificada para marcarla como verificada.
              </p>
              {usersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (!users || users.length === 0) ? (
                <p className="text-xs text-muted-foreground italic">No hay personal.</p>
              ) : (
                <div className="space-y-2">
                  {users.map((u) => {
                    const verified = u.practicalSessions ?? [];
                    const pending = u.pendingPracticalSessions ?? [];
                    const verifiedCount = ALL_PRACTICAL_IDS.filter((id) => verified.includes(id)).length;
                    return (
                      <div key={u.user.id} className="bg-card border border-border rounded-2xl p-4" data-testid={`direct-user-${u.user.id}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{u.user.name}</p>
                            <p className="text-xs text-muted-foreground">@{u.user.username}</p>
                          </div>
                          <span className={`text-[10px] font-semibold flex-shrink-0 ${verifiedCount === ALL_PRACTICAL_IDS.length ? "text-emerald-400" : "text-muted-foreground"}`}>
                            {verifiedCount}/{ALL_PRACTICAL_IDS.length}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_PRACTICAL_IDS.map((id) => {
                            const isVerified = verified.includes(id);
                            const isPending = pending.includes(id);
                            return (
                              <button
                                key={id}
                                onClick={() => { if (!isVerified) handleVerifyPractical(u.user.id, id); }}
                                disabled={isVerified || verifyMutation.isPending}
                                className={`text-[10px] px-2 py-1 rounded-full border transition-colors ${
                                  isVerified
                                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30 cursor-default"
                                    : isPending
                                      ? "bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20"
                                      : "bg-muted/40 text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                                }`}
                                data-testid={`direct-${u.user.id}-${id}`}
                              >
                                {isVerified ? "✓ " : isPending ? "⏳ " : "+ "}{PRACTICAL_SESSION_LABELS[id]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "usuarios" && (
          <div className="space-y-4">
            <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <Link2 size={14} className="text-primary" />
                <p className="text-sm font-medium text-foreground">Invitación de equipo</p>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Comparte este enlace con tu equipo. Cualquiera con el enlace puede crear su cuenta; no necesitas registrarlos manualmente.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 bg-background border border-border rounded-xl px-3 py-2.5 text-xs text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                  data-testid="input-invite-url"
                />
                <button
                  onClick={handleCopyInvite}
                  disabled={!inviteUrl}
                  className="flex items-center gap-1.5 text-xs bg-primary text-primary-foreground rounded-xl px-3 py-2.5 hover:bg-primary/90 transition-colors disabled:opacity-60 whitespace-nowrap"
                  data-testid="button-copy-invite"
                >
                  {inviteCopied ? <Check size={13} /> : <Copy size={13} />}
                  {inviteCopied ? "Copiado" : "Copiar"}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] text-muted-foreground">
                  Código: <span className="font-mono text-foreground">{inviteInfo?.code ?? "…"}</span>
                </p>
                <button
                  onClick={handleRotateInvite}
                  disabled={rotateInviteMutation.isPending}
                  className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground border border-border rounded-lg px-2.5 py-1.5 transition-colors disabled:opacity-60"
                  data-testid="button-rotate-invite"
                >
                  <RefreshCw size={11} className={rotateInviteMutation.isPending ? "animate-spin" : ""} />
                  Generar enlace nuevo
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Cuentas de Personal</p>
              <button
                onClick={() => { setShowCreateUser(true); setUserActionError(""); }}
                className="flex items-center gap-1.5 text-xs bg-primary text-primary-foreground rounded-lg px-3 py-2 hover:bg-primary/90 transition-colors"
                data-testid="button-add-user"
              >
                <UserPlus size={12} />
                Agregar
              </button>
            </div>

            {userActionSuccess && (
              <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3">
                <CheckCircle size={14} className="text-emerald-400 flex-shrink-0" />
                <p className="text-xs text-emerald-300">{userActionSuccess}</p>
              </div>
            )}
            {userActionError && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/25 rounded-xl p-3">
                <AlertTriangle size={14} className="text-red-400 flex-shrink-0" />
                <p className="text-xs text-red-300">{userActionError}</p>
              </div>
            )}

            {showCreateUser && (
              <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-3">
                <p className="text-sm font-medium text-foreground">Crear nuevo usuario</p>
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5">Nombre completo</p>
                  <input
                    type="text"
                    value={newUser.name}
                    onChange={e => setNewUser(u => ({ ...u, name: e.target.value }))}
                    placeholder="Ej. Juan Pérez"
                    className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                    data-testid="input-new-user-name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">Usuario</p>
                    <input
                      type="text"
                      value={newUser.username}
                      onChange={e => setNewUser(u => ({ ...u, username: e.target.value.toLowerCase() }))}
                      placeholder="usuario"
                      className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                      data-testid="input-new-user-username"
                    />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">Contraseña</p>
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={newUser.password}
                      onChange={e => setNewUser(u => ({ ...u, password: e.target.value }))}
                      placeholder="mín. 6"
                      className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                      data-testid="input-new-user-password"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">Puesto (opcional)</p>
                    <input
                      type="text"
                      value={newUser.position}
                      onChange={e => setNewUser(u => ({ ...u, position: e.target.value }))}
                      placeholder="ej. Mesera"
                      className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                    />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">Rol</p>
                    <select
                      value={newUser.role}
                      onChange={e => setNewUser(u => ({ ...u, role: e.target.value as "staff" | "admin" }))}
                      className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                      data-testid="select-new-user-role"
                    >
                      <option value="staff">Personal</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setShowCreateUser(false); setUserActionError(""); }}
                    className="flex-1 py-2.5 rounded-xl border border-border text-sm text-foreground hover:bg-muted/50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleCreateUser}
                    disabled={createUserMutation.isPending}
                    className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                    data-testid="button-confirm-create-user"
                  >
                    {createUserMutation.isPending && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                    Crear
                  </button>
                </div>
              </div>
            )}

            {usersLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="space-y-2">
                {users?.map(u => {
                  const isEditing = editingUser?.id === u.user.id;
                  return (
                    <div key={u.user.id} className="bg-card border border-border rounded-2xl p-4 shadow-sm" data-testid={`user-row-${u.user.id}`}>
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <input
                            type="text"
                            value={editingUser.name}
                            onChange={e => setEditingUser(p => p ? { ...p, name: e.target.value } : p)}
                            className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm"
                            placeholder="Nombre"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={editingUser.position}
                              onChange={e => setEditingUser(p => p ? { ...p, position: e.target.value } : p)}
                              className="bg-background border border-border rounded-lg px-3 py-2 text-sm"
                              placeholder="Puesto"
                            />
                            <select
                              value={editingUser.role}
                              onChange={e => setEditingUser(p => p ? { ...p, role: e.target.value as "staff" | "admin" } : p)}
                              className="bg-background border border-border rounded-lg px-3 py-2 text-sm"
                            >
                              <option value="staff">Personal</option>
                              <option value="admin">Administrador</option>
                            </select>
                          </div>
                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={() => setEditingUser(null)}
                              className="flex-1 py-2 rounded-lg border border-border text-xs hover:bg-muted/50"
                            >
                              Cancelar
                            </button>
                            <button
                              onClick={handleSaveEdit}
                              disabled={updateUserMutation.isPending}
                              className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-60"
                              data-testid={`button-save-user-${u.user.id}`}
                            >
                              Guardar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-sm text-foreground truncate">{u.user.name}</p>
                              <p className="text-xs text-muted-foreground">@{u.user.username}</p>
                              {u.createdAt && (
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                  Se unió el {new Date(u.createdAt).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" })}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {u.createdAt && Date.now() - new Date(u.createdAt).getTime() < 7 * 24 * 60 * 60 * 1000 && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30" data-testid={`badge-new-${u.user.id}`}>
                                  Nuevo
                                </span>
                              )}
                              <span className={`text-[10px] px-2 py-0.5 rounded-full ${u.user.role === "admin" ? "bg-accent/10 text-accent border border-accent/25" : "bg-muted text-muted-foreground border border-border"}`}>
                                {u.user.role === "admin" ? "Admin" : "Personal"}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-1.5 mt-3">
                            <button
                              onClick={() => setEditingUser({ id: u.user.id, name: u.user.name, role: u.user.role as "staff" | "admin", position: u.user.position ?? "" })}
                              className="flex-1 flex items-center justify-center gap-1 text-[11px] py-2 rounded-lg border border-border text-foreground hover:bg-muted/50 transition-colors"
                              data-testid={`button-edit-user-${u.user.id}`}
                            >
                              <Pencil size={11} />
                              Editar
                            </button>
                            <button
                              onClick={() => { setResetPasswordFor({ id: u.user.id, name: u.user.name }); setNewPassword(""); }}
                              className="flex-1 flex items-center justify-center gap-1 text-[11px] py-2 rounded-lg border border-border text-foreground hover:bg-muted/50 transition-colors"
                              data-testid={`button-reset-password-${u.user.id}`}
                            >
                              <KeyRound size={11} />
                              Contraseña
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u.user.id, u.user.name)}
                              className="flex items-center justify-center text-[11px] py-2 px-3 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/15 transition-colors"
                              data-testid={`button-delete-user-${u.user.id}`}
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
                {(!users || users.length === 0) && (
                  <p className="text-xs text-muted-foreground text-center py-8">Aún no hay usuarios.</p>
                )}
              </div>
            )}

            {resetPasswordFor && (
              <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-4">
                <div className="bg-card rounded-2xl p-5 w-full max-w-sm space-y-3 shadow-xl">
                  <p className="text-sm font-medium text-foreground">Nueva contraseña para {resetPasswordFor.name}</p>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="mín. 6 caracteres"
                    className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50"
                    data-testid="input-reset-password"
                    autoFocus
                  />
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => { setResetPasswordFor(null); setNewPassword(""); }}
                      className="flex-1 py-2.5 rounded-xl border border-border text-sm hover:bg-muted/50"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleResetPassword}
                      disabled={updateUserMutation.isPending}
                      className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
                      data-testid="button-confirm-reset-password"
                    >
                      Cambiar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "content" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Actualizar Contenido</p>
                <p className="text-xs text-muted-foreground mt-1">Sube una nueva versión del archivo de capacitación</p>
              </div>
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground border border-border rounded-lg px-3 py-2 transition-colors"
                data-testid="button-download-content"
              >
                <Download size={12} />
                Descargar actual
              </button>
            </div>

            {uploadState === "done" ? (
              <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-6 text-center">
                <CheckCircle size={24} className="text-emerald-400 mx-auto mb-2" />
                <p className="font-medium text-emerald-300">Contenido actualizado con éxito</p>
                <p className="text-xs text-emerald-400 mt-1">Los cambios ya están activos</p>
              </div>
            ) : (uploadState === "previewed" || uploadState === "confirming") && uploadResult ? (
              <div className="space-y-3">
                <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-4">
                  <p className="text-xs text-emerald-300 uppercase tracking-wider mb-2">Vista Previa — Validado</p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-lg font-serif font-bold text-emerald-300">{uploadResult.lessonCount}</p>
                      <p className="text-[10px] text-emerald-400">Lecciones</p>
                    </div>
                    <div>
                      <p className="text-lg font-serif font-bold text-emerald-300">{uploadResult.wineCount}</p>
                      <p className="text-[10px] text-emerald-400">Vinos</p>
                    </div>
                    <div>
                      <p className="text-lg font-serif font-bold text-emerald-300">{uploadResult.dishCount}</p>
                      <p className="text-[10px] text-emerald-400">Platillos</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setUploadState("idle")}
                    className="flex-1 py-3 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleConfirm}
                    disabled={confirmMutation.isPending}
                    className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
                    data-testid="button-confirm-content"
                  >
                    {confirmMutation.isPending ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <CheckCircle size={14} />
                    )}
                    Confirmar y Publicar
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground px-1 mb-2">Pega el nuevo contenido Markdown aquí:</p>
                  <textarea
                    ref={textareaRef}
                    value={contentText}
                    onChange={(e) => {
                      setContentText(e.target.value);
                      if (uploadState === "error") setUploadState("idle");
                    }}
                    className="w-full h-[50vh] bg-card border border-border rounded-2xl p-4 text-xs text-foreground font-mono resize-none focus:outline-none focus:border-primary/50 transition-colors leading-relaxed"
                    placeholder="# Dos Búhos Wine Training Content&#10;&#10;## Lessons&#10;..."
                    data-testid="textarea-content"
                    spellCheck={false}
                  />
                </div>

                {uploadError && (
                  <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/25 rounded-xl p-3">
                    <AlertTriangle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-red-300">{uploadError}</p>
                  </div>
                )}

                <button
                  onClick={handleUpload}
                  disabled={uploadState === "uploading" || !contentText.trim()}
                  className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-60 hover:bg-primary/90 transition-colors"
                  data-testid="button-upload-content"
                >
                  {uploadState === "uploading" ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  Validar Contenido
                </button>

                <p className="text-xs text-muted-foreground text-center">
                  El contenido se validará antes de publicarse. Usa el formato Markdown del archivo original.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
