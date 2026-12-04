import { useEffect, useState } from "react";
import { useContent } from "@/hooks/useContent";
import {
  useGetMyProgress,
  useCompleteLesson,
  useUncompleteLesson,
  getGetMyProgressQueryKey,
  useGetMyTableReadingStats,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  Circle,
  Users,
  BookOpen,
  MessageSquare,
  Star,
  AlertCircle,
  Zap,
  ListChecks,
  Clock,
  Library,
  Eye,
} from "lucide-react";
import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";

const GOLD = "#C9A66B";
const TEXT_PRIMARY = "#F7F5F2";
const TEXT_MUTED = "rgba(247,245,242,0.60)";
const BORDER = "rgba(201,166,107,0.20)";
const CARD_BG = "rgba(8,12,20,0.72)";

const SERVICE_MODULES = [
  "Service Foundations",
  "Table Reading",
  "Menu Knowledge",
  "Floor Scripts",
  "Conflict Resolution",
  "Reputation Management",
  "Hospitality Library",
];

const MODULE_LABELS: Record<string, string> = {
  "Service Foundations": "Fundamentos del Servicio",
  "Table Reading": "Lectura de Mesa",
  "Menu Knowledge": "Conocimiento del Menú",
  "Floor Scripts": "Scripts de Piso",
  "Conflict Resolution": "Resolución de Conflictos",
  "Reputation Management": "Reputación y Reseñas",
  "Hospitality Library": "Biblioteca de Hospitalidad",
};

const LIBRARY_TIERS: { label: string; books: { key: string; title: string; author: string }[] }[] = [
  {
    label: "Nivel 1 · Hospitalidad Esencial",
    books: [
      { key: "Unreasonable Hospitality", title: "Hospitalidad Irrazonable", author: "Will Guidara" },
      { key: "Setting the Table", title: "Poniendo la Mesa", author: "Danny Meyer" },
      { key: "Be Our Guest", title: "Sé Nuestro Invitado", author: "Disney Institute" },
    ],
  },
  {
    label: "Nivel 2 · Habilidades de Servicio",
    books: [
      { key: "The Heart of Hospitality", title: "El Corazón de la Hospitalidad", author: "Micah Solomon" },
      { key: "Raving Fans", title: "Clientes Incondicionales", author: "Ken Blanchard y Sheldon Bowles" },
      { key: "The Simple Truths of Service", title: "Las Verdades Simples del Servicio", author: "Ken Blanchard y Barbara Glanz" },
    ],
  },
  {
    label: "Nivel 3 · Mentalidad",
    books: [
      { key: "The Fred Factor", title: "El Factor Fred", author: "Mark Sanborn" },
      { key: "Fish!", title: "Fish!", author: "Stephen C. Lundin" },
      { key: "The Power of Moments", title: "El Poder de los Momentos", author: "Chip y Dan Heath" },
    ],
  },
];

const BOOK_TITLES: Record<string, string> = Object.fromEntries(
  LIBRARY_TIERS.flatMap((t) => t.books.map((b) => [b.key, b.title]))
);

type IconEl = React.ReactElement;

function moduleIcon(module: string, size = 18, color = GOLD): IconEl {
  const props = { size, strokeWidth: 1.5, style: { color } };
  switch (module) {
    case "Service Foundations":   return <Users {...props} />;
    case "Table Reading":         return <Eye {...props} />;
    case "Menu Knowledge":        return <BookOpen {...props} />;
    case "Floor Scripts":         return <ListChecks {...props} />;
    case "Conflict Resolution":   return <MessageSquare {...props} />;
    case "Reputation Management": return <Star {...props} />;
    case "Hospitality Library":   return <Library {...props} />;
    default:                      return <BookOpen {...props} />;
  }
}

export default function ServicePage() {
  const { serviceTraining, isLoading } = useContent();
  const { data: progress } = useGetMyProgress();
  const { data: tableReadingStats } = useGetMyTableReadingStats();
  const completeMutation = useCompleteLesson();
  const uncompleteMutation = useUncompleteLesson();
  const queryClient = useQueryClient();
  const [selectedLesson, setSelectedLesson] = useState<string | null>(null);
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const [openBook, setOpenBook] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [selectedLesson, activeModule]);

  const completedLessons = progress?.completedLessons ?? [];
  const currentLesson = serviceTraining.find((l) => l.id === selectedLesson);

  /* Auto-expand the first book with pending lessons when opening the library */
  useEffect(() => {
    if (activeModule !== "Hospitality Library" || serviceTraining.length === 0) return;
    const done = new Set(progress?.completedLessons ?? []);
    const orderedBooks = LIBRARY_TIERS.flatMap((t) => t.books.map((b) => b.key));
    const firstPending = orderedBooks.find((key) => {
      const bookLessons = serviceTraining.filter((l) => l.book === key);
      return bookLessons.length > 0 && bookLessons.some((l) => !done.has(l.id));
    });
    setOpenBook(firstPending ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModule, serviceTraining.length, progress !== undefined]);

  const handleComplete = () => {
    if (!selectedLesson) return;
    completeMutation.mutate(
      { data: { lessonId: selectedLesson, section: "service" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMyProgressQueryKey() });
        },
      }
    );
  };

  const handleUncomplete = () => {
    if (!selectedLesson) return;
    uncompleteMutation.mutate(
      { lessonId: selectedLesson },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMyProgressQueryKey() });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "linear-gradient(180deg,#0D1B2A 0%,#081019 100%)" }}
      >
        <div
          className="w-8 h-8 rounded-full animate-spin"
          style={{ border: `2px solid ${GOLD}`, borderTopColor: "transparent" }}
        />
      </div>
    );
  }

  /* ── Lesson detail ──────────────────────────────────────────────────── */
  if (selectedLesson && currentLesson) {
    const isCompleted = completedLessons.includes(selectedLesson);
    const orderedLessons = SERVICE_MODULES.flatMap((m) =>
      serviceTraining.filter((l) => l.module === m)
    );
    const currentIdx = orderedLessons.findIndex((l) => l.id === selectedLesson);
    const nextLesson = currentIdx >= 0 ? (orderedLessons[currentIdx + 1] ?? null) : null;
    const moduleLessons = currentLesson.book
      ? serviceTraining.filter((l) => l.book === currentLesson.book)
      : serviceTraining.filter((l) => l.module === currentLesson.module);
    const lessonPos = moduleLessons.findIndex((l) => l.id === selectedLesson);

    return (
      <div
        className="min-h-screen"
        style={{ background: "linear-gradient(180deg,#0D1B2A 0%,#081019 100%)" }}
      >
        {/* Header */}
        <div
          style={{
            background: "linear-gradient(180deg,#0D1B2A 0%,#0A1420 100%)",
            borderBottom: `1px solid ${BORDER}`,
            padding: "16px 18px 18px",
          }}
        >
          <button
            onClick={() => setSelectedLesson(null)}
            className="flex items-center gap-1.5 mb-3 text-sm transition-opacity hover:opacity-70"
            style={{ color: GOLD }}
            data-testid="button-back-lesson"
          >
            <ChevronLeft size={16} /> Volver al Módulo
          </button>
          <div className="flex items-center gap-1.5" style={{ marginBottom: "6px" }}>
            <button
              onClick={() => { setSelectedLesson(null); setActiveModule(null); }}
              style={{ fontSize: "10px", color: TEXT_MUTED, background: "none", border: "none", padding: 0, cursor: "pointer" }}
            >
              Servicio
            </button>
            <span style={{ fontSize: "10px", color: TEXT_MUTED }}>›</span>
            <span style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: GOLD }}>
              {currentLesson.book
                ? (BOOK_TITLES[currentLesson.book] ?? currentLesson.book)
                : (MODULE_LABELS[currentLesson.module] ?? currentLesson.module)}
            </span>
          </div>
          <h1
            className="font-serif"
            style={{ fontSize: "22px", color: TEXT_PRIMARY, lineHeight: 1.25, marginBottom: "10px" }}
          >
            {currentLesson.title}
          </h1>

          {/* Lesson progress bar */}
          {moduleLessons.length > 1 && (
            <div style={{ marginBottom: "6px" }}>
              <div className="flex justify-between" style={{ marginBottom: "5px" }}>
                <p style={{ fontSize: "10px", color: TEXT_MUTED }}>
                  Lección {lessonPos + 1} de {moduleLessons.length}
                </p>
                {isCompleted && (
                  <button
                    type="button"
                    onClick={handleUncomplete}
                    disabled={uncompleteMutation.isPending}
                    title="Toca para desmarcar como completada"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "10px",
                      fontWeight: 600,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: uncompleteMutation.isPending ? TEXT_MUTED : "#C9A66B",
                      background: "rgba(201,166,107,0.10)",
                      border: "1px solid rgba(201,166,107,0.25)",
                      borderRadius: "9999px",
                      padding: "2px 8px",
                      cursor: uncompleteMutation.isPending ? "default" : "pointer",
                    }}
                  >
                    <CheckCircle size={9} />
                    {uncompleteMutation.isPending ? "Desmarcando..." : "Completada"}
                  </button>
                )}
              </div>
              <div
                style={{
                  height: "3px",
                  background: "rgba(255,255,255,0.08)",
                  borderRadius: "9999px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${((lessonPos + 1) / moduleLessons.length) * 100}%`,
                    borderRadius: "9999px",
                    background: `linear-gradient(90deg,${GOLD},#B8924D)`,
                    transition: "width 0.6s ease",
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="px-4 pt-5 pb-8 space-y-4">
          {/* Explanation */}
          {currentLesson.explanation && (
            <div
              style={{
                background: CARD_BG,
                border: `1px solid ${BORDER}`,
                borderRadius: "14px",
                padding: "16px",
              }}
              data-testid="card-explanation"
            >
              <div className="flex items-center gap-2 mb-3">
                <BookOpen size={14} style={{ color: GOLD }} />
                <p
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    color: GOLD,
                  }}
                >
                  Explicación
                </p>
              </div>
              <p style={{ fontSize: "14px", lineHeight: 1.7, color: TEXT_PRIMARY }}>
                {currentLesson.explanation}
              </p>
            </div>
          )}

          {/* Steps / Key Points */}
          {currentLesson.steps && currentLesson.steps.length > 0 && (
            <div
              style={{
                background: CARD_BG,
                border: `1px solid ${BORDER}`,
                borderRadius: "14px",
                padding: "16px",
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <ListChecks size={14} style={{ color: TEXT_MUTED }} />
                <p
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    color: TEXT_MUTED,
                  }}
                >
                  {currentLesson.format === "bullets" ? "Puntos Clave" : "Pasos"}
                </p>
              </div>
              {currentLesson.format === "bullets" ? (
                <ul className="space-y-3">
                  {currentLesson.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span
                        style={{
                          width: "6px",
                          height: "6px",
                          borderRadius: "9999px",
                          background: GOLD,
                          flexShrink: 0,
                          marginTop: "8px",
                        }}
                      />
                      <p style={{ fontSize: "14px", lineHeight: 1.6, color: TEXT_PRIMARY }}>
                        {step}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <ol className="space-y-3">
                  {currentLesson.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span
                        style={{
                          width: "22px",
                          height: "22px",
                          borderRadius: "9999px",
                          background: "rgba(201,166,107,0.12)",
                          border: `1px solid rgba(201,166,107,0.30)`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                          fontSize: "11px",
                          fontWeight: 700,
                          color: GOLD,
                        }}
                      >
                        {i + 1}
                      </span>
                      <p style={{ fontSize: "14px", lineHeight: 1.6, color: TEXT_PRIMARY, paddingTop: "2px" }}>
                        {step}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}

          {/* Behavior Rules */}
          {currentLesson.behaviorRules && currentLesson.behaviorRules.length > 0 && (
            <div
              style={{
                background: "rgba(201,166,107,0.05)",
                border: "1px solid rgba(201,166,107,0.22)",
                borderRadius: "14px",
                padding: "16px",
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <Zap size={14} style={{ color: "#C9A66B" }} />
                <p
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    color: "#C9A66B",
                  }}
                >
                  Reglas de Comportamiento
                </p>
              </div>
              <ul className="space-y-2">
                {currentLesson.behaviorRules.map((rule, i) => (
                  <li key={i} className="flex items-start gap-2" style={{ fontSize: "14px", color: "#D4B98A" }}>
                    <span style={{ fontWeight: 700, flexShrink: 0, color: "#C9A66B" }}>→</span>
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Key Phrases */}
          {currentLesson.keyPhrases && currentLesson.keyPhrases.length > 0 && (
            <div
              style={{
                background: "rgba(201,166,107,0.04)",
                border: `1px solid rgba(201,166,107,0.20)`,
                borderRadius: "14px",
                padding: "16px",
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare size={14} style={{ color: GOLD }} />
                <p
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    color: GOLD,
                  }}
                >
                  Frases Clave
                </p>
              </div>
              <ul className="space-y-3">
                {currentLesson.keyPhrases.map((phrase, i) => (
                  <li
                    key={i}
                    style={{
                      fontSize: "14px",
                      fontStyle: "italic",
                      lineHeight: 1.6,
                      color: TEXT_PRIMARY,
                      paddingLeft: "8px",
                      borderLeft: `2px solid rgba(201,166,107,0.40)`,
                    }}
                  >
                    "{phrase}"
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Guest Impact */}
          {currentLesson.guestImpact && (
            <div
              style={{
                background: "rgba(201,166,107,0.06)",
                border: `1px solid rgba(201,166,107,0.22)`,
                borderRadius: "14px",
                padding: "16px",
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle size={14} style={{ color: GOLD }} />
                <p
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    color: GOLD,
                  }}
                >
                  Impacto en el Comensal
                </p>
              </div>
              <p style={{ fontSize: "14px", lineHeight: 1.65, color: TEXT_PRIMARY }}>
                {currentLesson.guestImpact}
              </p>
            </div>
          )}

          {/* CTA */}
          <button
            onClick={
              isCompleted
                ? () =>
                    nextLesson
                      ? (() => { window.scrollTo(0, 0); setSelectedLesson(nextLesson.id); if (nextLesson.book) setOpenBook(nextLesson.book); })()
                      : (() => { setActiveModule(currentLesson.module); setSelectedLesson(null); })()
                : handleComplete
            }
            disabled={completeMutation.isPending}
            className="w-full flex items-center justify-center gap-2 transition-opacity"
            style={{
              height: "52px",
              borderRadius: "14px",
              fontWeight: 600,
              fontSize: "14px",
              letterSpacing: "0.03em",
              background: isCompleted
                ? "rgba(201,166,107,0.12)"
                : `linear-gradient(135deg,${GOLD} 0%,#B8924D 100%)`,
              color: isCompleted ? GOLD : "#0D1B2A",
              border: isCompleted ? `1px solid rgba(201,166,107,0.40)` : "none",
              opacity: completeMutation.isPending ? 0.6 : 1,
            }}
            data-testid="button-complete-lesson"
          >
            {completeMutation.isPending ? (
              <div
                className="w-4 h-4 rounded-full animate-spin"
                style={{ border: "2px solid #0D1B2A", borderTopColor: "transparent" }}
              />
            ) : isCompleted ? (
              nextLesson ? (
                <>Siguiente Lección <ChevronRight size={18} /></>
              ) : (
                <><CheckCircle size={18} /> Volver al Módulo</>
              )
            ) : (
              "Marcar como Completada"
            )}
          </button>
        </div>
      </div>
    );
  }

  /* ── Module detail (lesson list) ────────────────────────────────────── */
  if (activeModule) {
    const moduleLessons = serviceTraining.filter((l) => l.module === activeModule);
    const completedCount = moduleLessons.filter((l) => completedLessons.includes(l.id)).length;
    const pct = moduleLessons.length > 0 ? Math.round((completedCount / moduleLessons.length) * 100) : 0;

    return (
      <div
        className="min-h-screen"
        style={{ background: "linear-gradient(180deg,#0D1B2A 0%,#081019 100%)" }}
      >
        {/* Header */}
        <div
          style={{
            background: "linear-gradient(180deg,#0D1B2A 0%,#0A1420 100%)",
            borderBottom: `1px solid ${BORDER}`,
            padding: "16px 18px 18px",
          }}
        >
          <button
            onClick={() => setActiveModule(null)}
            className="flex items-center gap-1.5 mb-4 text-sm transition-opacity hover:opacity-70"
            style={{ color: GOLD }}
            data-testid="button-back-module"
          >
            <ChevronLeft size={16} /> Servicio
          </button>
          <div className="flex items-center gap-3 mb-3">
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "rgba(201,166,107,0.12)",
                border: `1px solid rgba(201,166,107,0.30)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {moduleIcon(activeModule, 16, GOLD)}
            </div>
            <div>
              <h1
                className="font-serif"
                style={{ fontSize: "22px", color: TEXT_PRIMARY, lineHeight: 1.2 }}
              >
                {MODULE_LABELS[activeModule] ?? activeModule}
              </h1>
              <p style={{ fontSize: "12px", color: TEXT_MUTED, marginTop: "2px" }}>
                {completedCount}/{moduleLessons.length} lecciones completadas
              </p>
            </div>
          </div>
          {/* Progress bar */}
          <div
            style={{
              height: "4px",
              background: "rgba(255,255,255,0.08)",
              borderRadius: "9999px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${pct}%`,
                borderRadius: "9999px",
                background: `linear-gradient(90deg,${GOLD},#B8924D)`,
                transition: "width 0.6s ease",
              }}
            />
          </div>
        </div>

        {/* Module complete banner — shown when all lessons are done */}
        {pct === 100 && (
          <div
            style={{
              margin: "16px 16px 0",
              background: "rgba(201,166,107,0.08)",
              border: "1px solid rgba(201,166,107,0.28)",
              borderRadius: "14px",
              padding: "14px 16px",
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <CheckCircle size={20} style={{ color: GOLD, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: "13px", fontWeight: 600, color: GOLD, marginBottom: "2px" }}>
                Módulo completado
              </p>
              <p style={{ fontSize: "12px", color: TEXT_MUTED }}>
                Puedes repasar cualquier lección a continuación.
              </p>
            </div>
            <Link
              to="/practice"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "11px",
                fontWeight: 600,
                color: GOLD,
                background: "rgba(201,166,107,0.12)",
                border: "1px solid rgba(201,166,107,0.32)",
                borderRadius: "9999px",
                padding: "5px 12px",
                textDecoration: "none",
                flexShrink: 0,
                whiteSpace: "nowrap",
              }}
            >
              Ir al Quiz
            </Link>
          </div>
        )}

        {/* Lesson list */}
        {(() => {
          const renderLessonCard = (lesson: (typeof serviceTraining)[number], idx: number) => {
            const done = completedLessons.includes(lesson.id);
            const wordCount = (lesson.explanation ?? "").split(/\s+/).filter(Boolean).length || 60;
            const readMin = Math.max(1, Math.ceil(wordCount / 180));
            return (
              <button
                key={lesson.id}
                onClick={() => setSelectedLesson(lesson.id)}
                className="w-full text-left animate-slide-in transition-opacity active:opacity-70"
                style={{
                  animationDelay: `${Math.min(idx, 8) * 0.05}s`,
                  background: done ? "rgba(201,166,107,0.04)" : CARD_BG,
                  border: done
                    ? "1px solid rgba(201,166,107,0.18)"
                    : `1px solid ${BORDER}`,
                  borderRadius: "14px",
                  padding: "14px 16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
                data-testid={`lesson-${lesson.id}`}
              >
                {done ? (
                  <CheckCircle size={20} style={{ color: "#C9A66B", flexShrink: 0 }} />
                ) : (
                  <Circle size={20} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontSize: "14px",
                      fontWeight: 500,
                      color: TEXT_PRIMARY,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {lesson.title}
                  </p>
                  <div className="flex items-center gap-2" style={{ marginTop: "3px" }}>
                    <Clock size={10} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
                    <p style={{ fontSize: "10px", color: TEXT_MUTED }}>~{readMin} min</p>
                    {done && (
                      <button
                        type="button"
                        title="Toca para desmarcar como completada"
                        onClick={(e) => {
                          e.stopPropagation();
                          uncompleteMutation.mutate(
                            { lessonId: lesson.id },
                            { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetMyProgressQueryKey() }) }
                          );
                        }}
                        disabled={uncompleteMutation.isPending && uncompleteMutation.variables?.lessonId === lesson.id}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "3px",
                          fontSize: "9px",
                          fontWeight: 600,
                          letterSpacing: "0.04em",
                          color: "#C9A66B",
                          background: "rgba(201,166,107,0.10)",
                          border: "1px solid rgba(201,166,107,0.25)",
                          borderRadius: "9999px",
                          padding: "2px 6px",
                          cursor: "pointer",
                        }}
                      >
                        <CheckCircle size={8} />
                        {uncompleteMutation.isPending && uncompleteMutation.variables?.lessonId === lesson.id
                          ? "..."
                          : "Completada"}
                      </button>
                    )}
                  </div>
                </div>
                <ChevronRight size={16} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
              </button>
            );
          };

          if (activeModule === "Hospitality Library") {
            return (
              <div className="px-4 pt-5 pb-6">
                {LIBRARY_TIERS.map((tier) => {
                  const tierBooks = tier.books.filter((b) =>
                    serviceTraining.some((l) => l.book === b.key)
                  );
                  if (tierBooks.length === 0) return null;
                  return (
                    <div key={tier.label} style={{ marginBottom: "24px" }}>
                      <p
                        style={{
                          fontSize: "10px",
                          fontWeight: 600,
                          letterSpacing: "0.10em",
                          textTransform: "uppercase",
                          color: GOLD,
                          marginBottom: "10px",
                        }}
                      >
                        {tier.label}
                      </p>
                      <div className="space-y-2.5">
                        {tierBooks.map((book) => {
                          const bookLessons = serviceTraining.filter((l) => l.book === book.key);
                          const bookDone = bookLessons.filter((l) =>
                            completedLessons.includes(l.id)
                          ).length;
                          const bookComplete = bookDone === bookLessons.length;
                          const isOpen = openBook === book.key;
                          const panelId = `book-panel-${book.key.replace(/[^a-zA-Z0-9]+/g, "-")}`;
                          return (
                            <div
                              key={book.key}
                              style={{
                                background: "rgba(255,255,255,0.03)",
                                border: `1px solid ${isOpen ? "rgba(201,166,107,0.35)" : BORDER}`,
                                borderRadius: "12px",
                                overflow: "hidden",
                              }}
                            >
                              <button
                                onClick={() => setOpenBook(isOpen ? null : book.key)}
                                aria-expanded={isOpen}
                                aria-controls={panelId}
                                className="w-full text-left transition-opacity hover:opacity-80"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "12px",
                                  padding: "13px 14px",
                                  background: "none",
                                  border: "none",
                                  cursor: "pointer",
                                }}
                                data-testid={`book-toggle-${book.key}`}
                              >
                                {bookComplete ? (
                                  <CheckCircle size={18} style={{ color: GOLD, flexShrink: 0 }} />
                                ) : (
                                  <BookOpen
                                    size={18}
                                    strokeWidth={1.5}
                                    style={{ color: bookDone > 0 ? GOLD : TEXT_MUTED, flexShrink: 0 }}
                                  />
                                )}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <p
                                    className="font-serif"
                                    style={{
                                      fontSize: "16px",
                                      fontStyle: "italic",
                                      color: TEXT_PRIMARY,
                                      lineHeight: 1.25,
                                    }}
                                  >
                                    {book.title}
                                  </p>
                                  <p style={{ fontSize: "10px", color: TEXT_MUTED, marginTop: "2px" }}>
                                    {book.author}
                                  </p>
                                  <div
                                    style={{
                                      marginTop: "7px",
                                      height: "3px",
                                      borderRadius: "2px",
                                      background: "rgba(255,255,255,0.08)",
                                      overflow: "hidden",
                                    }}
                                  >
                                    <div
                                      style={{
                                        height: "100%",
                                        width: `${bookLessons.length > 0 ? (bookDone / bookLessons.length) * 100 : 0}%`,
                                        borderRadius: "2px",
                                        background: "linear-gradient(90deg,#C9A66B,#E8D5AE)",
                                        transition: "width 0.3s ease",
                                      }}
                                    />
                                  </div>
                                </div>
                                <div className="flex items-center gap-2" style={{ flexShrink: 0 }}>
                                  <p
                                    style={{
                                      fontSize: "10px",
                                      fontWeight: 600,
                                      color: bookComplete ? GOLD : TEXT_MUTED,
                                    }}
                                  >
                                    {bookDone}/{bookLessons.length}
                                  </p>
                                  <ChevronRight
                                    size={16}
                                    style={{
                                      color: isOpen ? GOLD : TEXT_MUTED,
                                      transform: isOpen ? "rotate(90deg)" : "none",
                                      transition: "transform 0.2s ease",
                                    }}
                                  />
                                </div>
                              </button>
                              {isOpen && (
                                <div
                                  id={panelId}
                                  className="space-y-2.5"
                                  style={{
                                    padding: "2px 12px 12px",
                                    borderTop: `1px solid ${BORDER}`,
                                    paddingTop: "12px",
                                  }}
                                >
                                  {bookLessons.map(renderLessonCard)}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          }

          return (
            <div className="px-4 pt-5 pb-6 space-y-2.5">
              {moduleLessons.map(renderLessonCard)}
              {activeModule === "Table Reading" && (
                <Link
                  to="/table-reading"
                  className="block animate-slide-in transition-opacity active:opacity-70"
                  style={{
                    background: "rgba(201,166,107,0.07)",
                    border: "1px solid rgba(201,166,107,0.32)",
                    borderRadius: "14px",
                    padding: "16px",
                    textDecoration: "none",
                    marginTop: "14px",
                  }}
                  data-testid="link-table-reading-trainer"
                >
                  <div className="flex items-center gap-3">
                    <div
                      style={{
                        width: "40px",
                        height: "40px",
                        borderRadius: "12px",
                        background: "rgba(201,166,107,0.14)",
                        border: "1px solid rgba(201,166,107,0.35)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Eye size={19} strokeWidth={1.5} style={{ color: GOLD }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: "14px", fontWeight: 600, color: TEXT_PRIMARY }}>
                        Entrenador de Escenarios
                      </p>
                      <p style={{ fontSize: "11px", color: TEXT_MUTED, marginTop: "2px" }}>
                        18 situaciones reales para poner a prueba tu lectura
                      </p>
                    </div>
                    <div className="flex items-center gap-2" style={{ flexShrink: 0 }}>
                      {tableReadingStats && (
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 600,
                            color: GOLD,
                            background: "rgba(201,166,107,0.12)",
                            border: "1px solid rgba(201,166,107,0.30)",
                            borderRadius: "9999px",
                            padding: "3px 9px",
                          }}
                        >
                          {tableReadingStats.masteredScenarioIds.length}/{tableReadingStats.totalScenarios}
                        </span>
                      )}
                      <ChevronRight size={16} style={{ color: GOLD }} />
                    </div>
                  </div>
                </Link>
              )}
            </div>
          );
        })()}
      </div>
    );
  }

  /* ── Main module list (redesigned to match Vinos) ───────────────────── */
  const completionPct = progress?.service.completionPct ?? 0;
  const totalLessons = SERVICE_MODULES.reduce(
    (acc, m) => acc + serviceTraining.filter((l) => l.module === m).length,
    0
  );
  const totalCompleted = SERVICE_MODULES.reduce(
    (acc, m) =>
      acc +
      serviceTraining.filter((l) => l.module === m && completedLessons.includes(l.id)).length,
    0
  );

  // Hero: find first undone lesson
  let heroModule: string | null = null;
  let heroLesson: (typeof serviceTraining)[0] | null = null;
  for (const m of SERVICE_MODULES) {
    const mLessons = serviceTraining.filter((l) => l.module === m);
    const firstUndone = mLessons.find((l) => !completedLessons.includes(l.id));
    if (firstUndone) {
      heroModule = m;
      heroLesson = firstUndone;
      break;
    }
  }
  const allComplete = !heroModule;

  return (
    <div
      className="min-h-screen"
      style={{ background: "linear-gradient(180deg,#0D1B2A 0%,#081019 100%)" }}
    >
      <PageHeader
        eyebrow="Capacitación"
        title="Servicio"
        progressPct={completionPct}
        progressLabel={`${totalCompleted}/${totalLessons} lecciones · ${completionPct}% completado`}
      />

      <div style={{ padding: "18px 16px 90px" }}>
        {/* ── Hero Continue card ── */}
        {allComplete ? (
          <div
            style={{
              background: "linear-gradient(135deg,rgba(201,166,107,0.14) 0%,rgba(8,12,20,0.85) 100%)",
              border: `1px solid rgba(201,166,107,0.40)`,
              borderRadius: "18px",
              padding: "22px 20px",
              marginBottom: "24px",
              display: "flex",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <CheckCircle size={32} style={{ color: GOLD, flexShrink: 0 }} />
            <div>
              <p style={{ fontSize: "12px", fontWeight: 600, color: GOLD, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "4px" }}>
                ¡Completado!
              </p>
              <p style={{ fontSize: "18px", fontWeight: 500, color: TEXT_PRIMARY, fontFamily: "var(--app-font-serif)" }}>
                Programa de Servicio
              </p>
              <p style={{ fontSize: "12px", color: TEXT_MUTED, marginTop: "3px" }}>
                Has terminado todos los módulos.
              </p>
            </div>
          </div>
        ) : (
          <button
            onClick={() => heroLesson && setSelectedLesson(heroLesson.id)}
            className="w-full text-left animate-slide-in active:opacity-80 transition-opacity"
            style={{ marginBottom: "24px" }}
            data-testid="hero-continue"
          >
            <div
              style={{
                background: "linear-gradient(135deg,#0D1B2A 0%,#1A2D1A 40%,#0D1B2A 100%)",
                border: `1px solid rgba(201,166,107,0.35)`,
                borderRadius: "18px",
                overflow: "hidden",
                position: "relative",
                minHeight: "150px",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  width: "180px",
                  height: "180px",
                  background: "radial-gradient(circle,rgba(201,166,107,0.15) 0%,transparent 70%)",
                  pointerEvents: "none",
                }}
              />
              <div style={{ padding: "20px 20px 18px", position: "relative" }}>
                <p
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    letterSpacing: "0.10em",
                    textTransform: "uppercase",
                    color: GOLD,
                    marginBottom: "6px",
                  }}
                >
                  Continuar Aprendiendo
                </p>
                <h2
                  className="font-serif"
                  style={{ fontSize: "20px", color: TEXT_PRIMARY, lineHeight: 1.2, marginBottom: "6px" }}
                >
                  {MODULE_LABELS[heroModule!] ?? heroModule}
                </h2>
                {heroLesson && (
                  <p style={{ fontSize: "12px", color: TEXT_MUTED, marginBottom: "16px" }}>
                    {heroLesson.title}
                  </p>
                )}
                <div className="flex items-center justify-between">
                  <p style={{ fontSize: "11px", color: TEXT_MUTED }}>
                    {serviceTraining.filter(
                      (l) => l.module === heroModule && completedLessons.includes(l.id)
                    ).length}
                    /{serviceTraining.filter((l) => l.module === heroModule).length} lecciones
                  </p>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: `linear-gradient(135deg,${GOLD} 0%,#B8924D 100%)`,
                      color: "#0D1B2A",
                      fontWeight: 700,
                      fontSize: "12px",
                      letterSpacing: "0.04em",
                      padding: "7px 16px",
                      borderRadius: "9999px",
                    }}
                  >
                    Continuar <ChevronRight size={14} />
                  </span>
                </div>
              </div>
            </div>
          </button>
        )}

        {/* ── Ruta de Aprendizaje ── */}
        <div style={{ marginBottom: "6px" }}>
          <p
            style={{
              fontSize: "10px",
              fontWeight: 600,
              letterSpacing: "0.10em",
              textTransform: "uppercase",
              color: GOLD,
              marginBottom: "4px",
            }}
          >
            Ruta de Aprendizaje
          </p>
          <h2
            className="font-serif"
            style={{ fontSize: "18px", color: TEXT_PRIMARY, marginBottom: "18px" }}
          >
            Tu programa completo
          </h2>

          {/* Vertical timeline */}
          <div style={{ position: "relative" }}>
            {SERVICE_MODULES.map((module, idx) => {
              const mLessons = serviceTraining.filter((l) => l.module === module);
              const completedCount = mLessons.filter((l) => completedLessons.includes(l.id)).length;
              const allDone = mLessons.length > 0 && completedCount === mLessons.length;
              const inProgress = completedCount > 0 && !allDone;
              const isNext = module === heroModule;
              const isLast = idx === SERVICE_MODULES.length - 1;

              return (
                <div key={module} style={{ display: "flex", gap: "0" }}>
                  {/* Timeline spine */}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      width: "36px",
                      flexShrink: 0,
                    }}
                  >
                    <button
                      onClick={() => setActiveModule(module)}
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "9999px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: allDone
                          ? "rgba(201,166,107,0.12)"
                          : isNext
                          ? "rgba(201,166,107,0.14)"
                          : "rgba(255,255,255,0.05)",
                        border: allDone
                          ? "1.5px solid rgba(201,166,107,0.45)"
                          : isNext
                          ? `1.5px solid ${GOLD}`
                          : "1.5px solid rgba(255,255,255,0.12)",
                        flexShrink: 0,
                        transition: "all 0.2s ease",
                        zIndex: 1,
                      }}
                      aria-label={MODULE_LABELS[module]}
                    >
                      {allDone ? (
                        <CheckCircle size={15} style={{ color: "#C9A66B" }} />
                      ) : isNext ? (
                        moduleIcon(module, 14, GOLD)
                      ) : (
                        moduleIcon(module, 14, "rgba(247,245,242,0.30)")
                      )}
                    </button>
                    {!isLast && (
                      <div
                        style={{
                          width: "1.5px",
                          flex: 1,
                          minHeight: "28px",
                          background: allDone
                            ? "rgba(201,166,107,0.30)"
                            : "rgba(255,255,255,0.08)",
                          margin: "4px 0",
                        }}
                      />
                    )}
                  </div>

                  {/* Module card */}
                  <button
                    onClick={() => setActiveModule(module)}
                    className="text-left animate-slide-in active:opacity-70 transition-opacity"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      marginLeft: "10px",
                      background: isNext ? "rgba(201,166,107,0.06)" : CARD_BG,
                      border: isNext
                        ? `1px solid rgba(201,166,107,0.28)`
                        : allDone
                        ? "1px solid rgba(201,166,107,0.14)"
                        : `1px solid ${BORDER}`,
                      borderRadius: "14px",
                      padding: "12px 14px",
                      alignSelf: "flex-start",
                      marginBottom: isLast ? "0" : "8px",
                      animationDelay: `${idx * 0.06}s`,
                    }}
                    data-testid={`module-${module.replace(/\s+/g, "-").toLowerCase()}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p
                            style={{
                              fontSize: "14px",
                              fontWeight: 500,
                              color: allDone ? "#C9A66B" : isNext ? TEXT_PRIMARY : TEXT_MUTED,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {MODULE_LABELS[module] ?? module}
                          </p>
                          {isNext && !allDone && (
                            <span
                              style={{
                                fontSize: "9px",
                                fontWeight: 700,
                                letterSpacing: "0.08em",
                                textTransform: "uppercase",
                                color: "#0D1B2A",
                                background: GOLD,
                                borderRadius: "9999px",
                                padding: "2px 8px",
                                flexShrink: 0,
                              }}
                            >
                              {completedCount === 0 ? "Empieza aquí" : "En progreso"}
                            </span>
                          )}
                          {allDone && (
                            <span
                              style={{
                                fontSize: "9px",
                                fontWeight: 600,
                                letterSpacing: "0.06em",
                                textTransform: "uppercase",
                                color: "#C9A66B",
                                background: "rgba(201,166,107,0.10)",
                                border: "1px solid rgba(201,166,107,0.25)",
                                borderRadius: "9999px",
                                padding: "2px 8px",
                                flexShrink: 0,
                              }}
                            >
                              Completado
                            </span>
                          )}
                          {module === "Table Reading" && !allDone && !isNext && (
                            <span
                              style={{
                                fontSize: "9px",
                                fontWeight: 700,
                                letterSpacing: "0.08em",
                                textTransform: "uppercase",
                                color: GOLD,
                                background: "rgba(201,166,107,0.12)",
                                border: "1px solid rgba(201,166,107,0.40)",
                                borderRadius: "9999px",
                                padding: "2px 8px",
                                flexShrink: 0,
                              }}
                            >
                              Nuevo
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize: "11px", color: TEXT_MUTED, marginTop: "2px" }}>
                          {mLessons.length > 0
                            ? (module === "Hospitality Library"
                              ? `${new Set(mLessons.map((l) => l.book).filter(Boolean)).size} libros · ${
                                  inProgress ? `${completedCount}/${mLessons.length}` : mLessons.length
                                } lecciones`
                              : module === "Table Reading"
                              ? `${
                                  inProgress ? `${completedCount}/${mLessons.length}` : mLessons.length
                                } lecciones + entrenador de escenarios`
                              : (inProgress
                                ? `${completedCount}/${mLessons.length} lecciones · ~${mLessons.length * 3} min`
                                : `${mLessons.length} lecciones · ~${mLessons.length * 3} min`))
                            : "Sin lecciones disponibles"}
                        </p>
                      </div>
                      <ChevronRight size={15} style={{ color: isNext ? GOLD : TEXT_MUTED, flexShrink: 0 }} />
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom coda — fills remaining space, reinforces brand */}
        <div style={{ paddingTop: "28px", textAlign: "center" }}>
          <div
            style={{
              height: "1px",
              background: "linear-gradient(90deg, transparent, rgba(201,166,107,0.22), transparent)",
              marginBottom: "18px",
            }}
          />
          <p
            style={{
              fontSize: "9px",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "rgba(247,245,242,0.20)",
            }}
          >
            Somma · Academia de Servicio
          </p>
        </div>
      </div>
    </div>
  );
}
