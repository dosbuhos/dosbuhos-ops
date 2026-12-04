import { useEffect, useState } from "react";
import { useContent } from "@/hooks/useContent";
import {
  useGetMyProgress,
  useCompleteLesson,
  useUncompleteLesson,
  getGetMyProgressQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  Circle,
  Zap,
  MessageSquare,
  AlertCircle,
  BookOpen,
  Grape,
  UtensilsCrossed,
  BookMarked,
  GlassWater,
  FlaskConical,
  Clock,
  Landmark,
} from "lucide-react";
import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import WineGuide, { WINES, WINE_LINES } from "@/components/WineGuide";

const GOLD = "#C9A66B";
const TEXT_PRIMARY = "#F7F5F2";
const TEXT_MUTED = "rgba(247,245,242,0.60)";
const BORDER = "rgba(201,166,107,0.20)";
const CARD_BG = "rgba(8,12,20,0.72)";

const WINE_MODULES = [
  "Brand Story",
  "Wine Basics",
  "How to Taste Wine",
  "Wine Service",
  "Food Pairing Basics",
  "Selling Without Pressure",
];

const MODULE_LABELS: Record<string, string> = {
  "Brand Story": "Historia Dos Búhos",
  "Wine Basics": "Fundamentos del Vino",
  "How to Taste Wine": "Cómo Catar Vino",
  "Wine Service": "Servicio del Vino",
  "Food Pairing Basics": "Maridaje Básico",
  "Selling Without Pressure": "Venta Natural",
};

type IconEl = React.ReactElement;

function moduleIcon(module: string, size = 18, color = GOLD): IconEl {
  const props = { size, strokeWidth: 1.5, style: { color } };
  switch (module) {
    case "Brand Story":           return <Landmark {...props} />;
    case "Wine Basics":           return <Grape {...props} />;
    case "How to Taste Wine":     return <FlaskConical {...props} />;
    case "Wine Service":          return <GlassWater {...props} />;
    case "Food Pairing Basics":   return <UtensilsCrossed {...props} />;
    case "Selling Without Pressure": return <MessageSquare {...props} />;
    default:                      return <BookOpen {...props} />;
  }
}

export default function WinePage() {
  const { lessons, brandStory, isLoading } = useContent();
  const { data: progress } = useGetMyProgress();
  const completeMutation = useCompleteLesson();
  const uncompleteMutation = useUncompleteLesson();
  const queryClient = useQueryClient();
  const [selectedLesson, setSelectedLesson] = useState<string | null>(null);
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const [showCatalog, setShowCatalog] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [selectedLesson, activeModule, showCatalog]);

  /* Historia de Dos Búhos renders as the first wine module — brand story
     chapters are mapped into the lesson shape so the timeline and detail
     views treat them like any other lesson. */
  const allLessons = [
    ...brandStory.map((b) => ({
      id: b.id,
      title: b.title,
      module: "Brand Story",
      explanation: b.content,
      mentalShortcut: b.keyPoints ?? [],
      simplePhrase: "",
      polishedPhrase: "",
      errorToAvoid: "",
      miniExercise: "",
      restaurantExample: "",
      guestPhrase: "",
    })),
    ...lessons,
  ];

  /* Only count completions that belong to a lesson that still exists —
     stale ids from removed lessons must not inflate the totals. */
  const wineLessonIds = new Set(allLessons.map((l) => l.id));
  const completedLessons = (progress?.completedLessons ?? []).filter((id) =>
    wineLessonIds.has(id)
  );

  const currentLesson = allLessons.find((l) => l.id === selectedLesson);

  const handleComplete = () => {
    if (!selectedLesson) return;
    completeMutation.mutate(
      { data: { lessonId: selectedLesson, section: "wine" } },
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

  /* ── Catalog — Nuestros Vinos (read-through reference) ──────────────── */
  if (showCatalog) {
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
            onClick={() => setShowCatalog(false)}
            className="flex items-center gap-1.5 mb-4 text-sm transition-opacity hover:opacity-70"
            style={{ color: GOLD }}
            data-testid="button-back-catalog"
          >
            <ChevronLeft size={16} /> Vinos
          </button>
          <div className="flex items-center gap-3">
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
              <BookMarked size={16} strokeWidth={1.5} style={{ color: GOLD }} />
            </div>
            <div>
              <h1
                className="font-serif"
                style={{ fontSize: "22px", color: TEXT_PRIMARY, lineHeight: 1.2 }}
              >
                Nuestros Vinos
              </h1>
              <p style={{ fontSize: "12px", color: TEXT_MUTED, marginTop: "2px" }}>
                {WINES.length} vinos · guía de referencia para consultar cuando la necesites
              </p>
            </div>
          </div>
        </div>
        <div className="px-4 pt-5 pb-8">
          <WineGuide />
        </div>
      </div>
    );
  }

  /* ── Lesson detail ──────────────────────────────────────────────────── */
  if (selectedLesson && currentLesson) {
    const isCompleted = completedLessons.includes(selectedLesson);
    const orderedLessons = WINE_MODULES.flatMap((m) =>
      allLessons.filter((l) => l.module === m)
    );
    const currentIdx = orderedLessons.findIndex((l) => l.id === selectedLesson);
    const nextLesson = currentIdx >= 0 ? (orderedLessons[currentIdx + 1] ?? null) : null;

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
              Vinos
            </button>
            <span style={{ fontSize: "10px", color: TEXT_MUTED }}>›</span>
            <span style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: GOLD }}>
              {MODULE_LABELS[currentLesson.module] ?? currentLesson.module}
            </span>
          </div>
          <h1
            className="font-serif"
            style={{ fontSize: "22px", color: TEXT_PRIMARY, lineHeight: 1.25 }}
          >
            {currentLesson.title}
          </h1>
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
                marginTop: "8px",
                fontSize: "10px",
                fontWeight: 600,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: uncompleteMutation.isPending ? TEXT_MUTED : "#C9A66B",
                background: "rgba(201,166,107,0.10)",
                border: "1px solid rgba(201,166,107,0.25)",
                borderRadius: "9999px",
                padding: "3px 10px",
                cursor: uncompleteMutation.isPending ? "default" : "pointer",
              }}
            >
              <CheckCircle size={10} />
              {uncompleteMutation.isPending ? "Desmarcando..." : "Completada"}
            </button>
          )}
        </div>

        {/* Content */}
        <div className="px-4 pt-5 pb-8 space-y-4">
          {/* Explanation */}
          <div
            style={{
              background: CARD_BG,
              border: `1px solid ${BORDER}`,
              borderRadius: "14px",
              padding: "16px",
            }}
          >
            <div className="flex items-center gap-2 mb-3">
              <BookOpen size={14} style={{ color: TEXT_MUTED }} />
              <p
                style={{
                  fontSize: "10px",
                  fontWeight: 600,
                  letterSpacing: "0.09em",
                  textTransform: "uppercase",
                  color: TEXT_MUTED,
                }}
              >
                Explicación
              </p>
            </div>
            <p style={{ fontSize: "14px", lineHeight: 1.65, color: TEXT_PRIMARY, whiteSpace: "pre-line" }}>
              {currentLesson.explanation}
            </p>
          </div>

          {/* Mental shortcut */}
          {currentLesson.mentalShortcut && currentLesson.mentalShortcut.length > 0 && (
            <div
              style={{
                background: "rgba(201,166,107,0.06)",
                border: `1px solid rgba(201,166,107,0.28)`,
                borderRadius: "14px",
                padding: "16px",
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <Zap size={14} style={{ color: GOLD }} />
                <p
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    color: GOLD,
                  }}
                >
                  Cómo Pensarlo Fácil
                </p>
              </div>
              <ul className="space-y-2">
                {currentLesson.mentalShortcut.map((shortcut, i) => (
                  <li key={i} className="flex items-start gap-2" style={{ fontSize: "14px", color: GOLD }}>
                    <span style={{ fontWeight: 700, flexShrink: 0 }}>→</span>
                    {shortcut}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* What to say */}
          {(currentLesson.simplePhrase || currentLesson.polishedPhrase || currentLesson.guestPhrase) && (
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
                  Qué Decir al Cliente
                </p>
              </div>
              {currentLesson.simplePhrase ? (
                <div className="space-y-3">
                  <div>
                    <p style={{ fontSize: "10px", color: TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "4px" }}>
                      Versión simple
                    </p>
                    <p style={{ fontSize: "14px", fontStyle: "italic", lineHeight: 1.6, color: TEXT_PRIMARY }}>
                      "{currentLesson.simplePhrase}"
                    </p>
                  </div>
                  {currentLesson.polishedPhrase && (
                    <div style={{ borderTop: `1px solid ${BORDER}`, paddingTop: "12px" }}>
                      <p style={{ fontSize: "10px", color: TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "4px" }}>
                        Versión más elegante
                      </p>
                      <p style={{ fontSize: "14px", fontStyle: "italic", lineHeight: 1.6, color: TEXT_PRIMARY }}>
                        "{currentLesson.polishedPhrase}"
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ fontSize: "14px", fontStyle: "italic", lineHeight: 1.6, color: TEXT_PRIMARY }}>
                  "{currentLesson.restaurantExample || currentLesson.guestPhrase}"
                </p>
              )}
            </div>
          )}

          {/* Error to avoid */}
          {currentLesson.errorToAvoid && (
            <div
              style={{
                background: "rgba(239,68,68,0.06)",
                border: "1px solid rgba(239,68,68,0.22)",
                borderRadius: "14px",
                padding: "16px",
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle size={14} style={{ color: "#f87171" }} />
                <p
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                    color: "#f87171",
                  }}
                >
                  Error a Evitar
                </p>
              </div>
              <p style={{ fontSize: "14px", lineHeight: 1.65, color: "#fca5a5" }}>
                {currentLesson.errorToAvoid}
              </p>
            </div>
          )}

          {/* Mini exercise */}
          {currentLesson.miniExercise && (
            <div
              style={{
                background: "rgba(201,166,107,0.06)",
                border: `1px solid rgba(201,166,107,0.22)`,
                borderRadius: "14px",
                padding: "16px",
              }}
            >
              <p
                style={{
                  fontSize: "10px",
                  fontWeight: 600,
                  letterSpacing: "0.09em",
                  textTransform: "uppercase",
                  color: GOLD,
                  marginBottom: "8px",
                }}
              >
                Mini Ejercicio
              </p>
              <p style={{ fontSize: "14px", lineHeight: 1.65, color: TEXT_PRIMARY }}>
                {currentLesson.miniExercise}
              </p>
            </div>
          )}

          {/* CTA */}
          <button
            onClick={
              isCompleted
                ? () =>
                    nextLesson
                      ? (() => { window.scrollTo(0, 0); setSelectedLesson(nextLesson.id); })()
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
    const moduleLessons = allLessons.filter((l) => l.module === activeModule);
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
            <ChevronLeft size={16} /> Vinos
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
        <div className="px-4 pt-5 pb-6 space-y-2.5">
          {activeModule === "Wine Basics" && (
            <div
              style={{
                background: "rgba(201,166,107,0.05)",
                border: `1px solid rgba(201,166,107,0.20)`,
                borderRadius: "14px",
                padding: "14px 16px",
                marginBottom: "4px",
              }}
              className="animate-slide-in"
            >
              <p style={{ fontSize: "10px", fontWeight: 600, color: GOLD, letterSpacing: "0.09em", textTransform: "uppercase", marginBottom: "6px" }}>
                Antes que nada · Actitud
              </p>
              <p style={{ fontSize: "13px", lineHeight: 1.65, color: TEXT_PRIMARY }}>
                El cliente no espera que sepamos todo. Espera que seamos{" "}
                <strong style={{ fontWeight: 600 }}>honestos, atentos</strong> y que cuidemos su experiencia.
              </p>
              <p style={{ fontSize: "13px", lineHeight: 1.65, color: TEXT_PRIMARY, marginTop: "8px" }}>
                Un buen servicio cubre cualquier duda técnica. Un mal servicio arruina hasta el mejor vino.
              </p>
            </div>
          )}

          {moduleLessons.map((lesson, idx) => {
            const done = completedLessons.includes(lesson.id);
            const wordCount = lesson.explanation?.split(/\s+/).length ?? 60;
            const readMin = Math.max(1, Math.ceil(wordCount / 180));
            return (
              <button
                key={lesson.id}
                onClick={() => setSelectedLesson(lesson.id)}
                className="w-full text-left animate-slide-in transition-opacity active:opacity-70"
                style={{
                  animationDelay: `${idx * 0.05}s`,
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
          })}
        </div>
      </div>
    );
  }

  /* ── Main module list view (REDESIGNED) ─────────────────────────────── */
  const completionPct = progress?.wine.completionPct ?? 0;
  const totalLessons = WINE_MODULES.reduce(
    (acc, m) => acc + allLessons.filter((l) => l.module === m).length,
    0
  );
  const totalCompleted = completedLessons.length;

  // Find the next module/lesson to continue with
  let heroModule: string | null = null;
  let heroLesson: (typeof allLessons)[0] | null = null;
  for (const m of WINE_MODULES) {
    const mLessons = allLessons.filter((l) => l.module === m);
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
        title="Vinos"
        progressPct={completionPct}
        progressLabel={`${totalCompleted}/${totalLessons} lecciones · ${completionPct}% completado`}
      />

      <div style={{ padding: "18px 16px 90px" }}>
        {/* ── Hero — Continue Learning card ── */}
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
                Programa de Vinos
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
            data-testid={`hero-continue`}
          >
            <div
              style={{
                background: "linear-gradient(135deg,rgba(201,166,107,0.12) 0%,rgba(8,12,20,0.88) 100%)",
                border: `1px solid rgba(201,166,107,0.35)`,
                borderRadius: "18px",
                overflow: "hidden",
                position: "relative",
                minHeight: "150px",
              }}
            >
              {/* Atmospheric corner glow */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  width: "180px",
                  height: "180px",
                  background: "radial-gradient(circle,rgba(201,166,107,0.18) 0%,transparent 70%)",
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
                    {allLessons.filter((l) => l.module === heroModule && completedLessons.includes(l.id)).length}/
                    {allLessons.filter((l) => l.module === heroModule).length} lecciones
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
            {WINE_MODULES.map((module, idx) => {
              const mLessons = allLessons.filter((l) => l.module === module);
              if (mLessons.length === 0) return null;
              const completedCount = mLessons.filter((l) => completedLessons.includes(l.id)).length;
              const allDone = completedCount === mLessons.length;
              const inProgress = completedCount > 0 && !allDone;
              const isNext = module === heroModule;
              const isLast = idx === WINE_MODULES.length - 1;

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
                    {/* Step circle */}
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
                          ? `rgba(201,166,107,0.14)`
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
                    {/* Connector line */}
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
                      marginTop: "0px",
                      marginBottom: isLast ? "0" : "8px",
                      animationDelay: `${idx * 0.06}s`,
                    }}
                    data-testid={`module-${module}`}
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
                        </div>
                        <p style={{ fontSize: "11px", color: TEXT_MUTED, marginTop: "2px" }}>
                          {inProgress
                            ? `${completedCount}/${mLessons.length} lecciones`
                            : `${mLessons.length} lecciones`}
                          {" · ~"}{mLessons.length * 3} min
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

        {/* ── Nuestros Vinos — reference catalog card ── */}
        <div style={{ marginTop: "22px" }}>
          <p
            style={{
              fontSize: "10px",
              fontWeight: 600,
              letterSpacing: "0.10em",
              textTransform: "uppercase",
              color: GOLD,
              marginBottom: "8px",
            }}
          >
            Guía de Referencia
          </p>
          <button
            onClick={() => setShowCatalog(true)}
            className="w-full text-left animate-slide-in active:opacity-80 transition-opacity"
            data-testid="module-catalog"
          >
            <div
              style={{
                background: "linear-gradient(135deg,rgba(201,166,107,0.10) 0%,rgba(8,12,20,0.88) 100%)",
                border: `1px solid rgba(201,166,107,0.32)`,
                borderRadius: "16px",
                padding: "16px",
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "10px",
                  background: "rgba(201,166,107,0.12)",
                  border: `1px solid rgba(201,166,107,0.30)`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <BookMarked size={18} strokeWidth={1.5} style={{ color: GOLD }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: "15px", fontWeight: 500, color: TEXT_PRIMARY, marginBottom: "2px" }}>
                  Nuestros Vinos
                </p>
                <p style={{ fontSize: "11px", color: TEXT_MUTED, lineHeight: 1.5 }}>
                  {WINES.length} vinos en {WINE_LINES.filter((ln) => WINES.some((w) => w.line === ln.key)).length} líneas — notas de cata, estructura y maridajes. Para consultar, no para memorizar.
                </p>
              </div>
              <ChevronRight size={16} style={{ color: GOLD, flexShrink: 0 }} />
            </div>
          </button>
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
