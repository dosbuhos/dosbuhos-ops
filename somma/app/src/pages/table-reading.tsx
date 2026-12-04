import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  useGetTableReadingScenarios,
  useGetMyTableReadingStats,
  useSubmitTableReadingAttempt,
  getGetMyTableReadingStatsQueryKey,
  type TableReadingScenario,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  Eye,
  Wine,
  UtensilsCrossed,
  PersonStanding,
  Sparkles,
  CheckCircle,
  ArrowRight,
  RotateCcw,
  X,
} from "lucide-react";

const GOLD = "#C9A66B";
const TEXT_PRIMARY = "#F7F5F2";
const TEXT_MUTED = "rgba(247,245,242,0.60)";
const BORDER = "rgba(201,166,107,0.20)";
const CARD_BG = "rgba(8,12,20,0.72)";

const CORRECT_BG = "rgba(96,168,128,0.10)";
const CORRECT_BORDER = "rgba(120,190,150,0.40)";
const CORRECT_TEXT = "#A8D8BC";
const WRONG_BG = "rgba(190,90,90,0.10)";
const WRONG_BORDER = "rgba(214,120,120,0.38)";
const WRONG_TEXT = "#E3AFAF";

type Category = "wine_glass" | "plate_progress" | "body_language" | "occasion";

const CATEGORY_META: Record<Category, { es: string; en: string; icon: typeof Wine }> = {
  wine_glass: { es: "La Copa", en: "The Glass", icon: Wine },
  plate_progress: { es: "El Plato", en: "The Plate", icon: UtensilsCrossed },
  body_language: { es: "El Cuerpo", en: "Body Language", icon: PersonStanding },
  occasion: { es: "La Ocasión", en: "The Occasion", icon: Sparkles },
};
const CATEGORY_ORDER: Category[] = ["wine_glass", "plate_progress", "body_language", "occasion"];

const LANG_KEY = "table_reading_lang";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface RoundItem {
  scenario: TableReadingScenario;
  /** Shuffled display order: displayIndex -> original option index */
  optionOrder: number[];
}

export default function TableReadingPage() {
  const { data: scenariosData, isLoading } = useGetTableReadingScenarios();
  const { data: stats } = useGetMyTableReadingStats();
  const submitMutation = useSubmitTableReadingAttempt();
  const queryClient = useQueryClient();

  const [lang, setLang] = useState<"es" | "en">(() =>
    localStorage.getItem(LANG_KEY) === "en" ? "en" : "es"
  );
  const [view, setView] = useState<"home" | "play" | "done">("home");
  const [roundCategory, setRoundCategory] = useState<Category | null>(null);
  const [round, setRound] = useState<RoundItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [chosenDisplay, setChosenDisplay] = useState<number | null>(null);
  const [roundCorrect, setRoundCorrect] = useState(0);

  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, idx]);

  const scenarios = useMemo(() => scenariosData?.scenarios ?? [], [scenariosData]);
  const mastered = useMemo(
    () => new Set(stats?.masteredScenarioIds ?? []),
    [stats]
  );

  const refreshStats = () => {
    queryClient.invalidateQueries({ queryKey: getGetMyTableReadingStatsQueryKey() });
  };

  const startRound = (category?: Category) => {
    const pool = category ? scenarios.filter((s) => s.category === category) : scenarios;
    if (pool.length === 0) return;
    setRoundCategory(category ?? null);
    // Unmastered scenarios first, shuffled within each group.
    const pending = shuffle(pool.filter((s) => !mastered.has(s.id)));
    const done = shuffle(pool.filter((s) => mastered.has(s.id)));
    const ordered = [...pending, ...done];
    setRound(
      ordered.map((scenario) => ({
        scenario,
        optionOrder: shuffle(scenario.options.map((_, i) => i)),
      }))
    );
    setIdx(0);
    setChosenDisplay(null);
    setRoundCorrect(0);
    setView("play");
  };

  const exitToHome = () => {
    refreshStats();
    setView("home");
  };

  const current = round[idx];
  const currentCorrectDisplay =
    current !== undefined
      ? current.optionOrder.findIndex((oi) => current.scenario.options[oi].correct)
      : -1;

  const handleChoose = (displayIndex: number) => {
    if (!current || chosenDisplay !== null) return;
    const originalIndex = current.optionOrder[displayIndex];
    setChosenDisplay(displayIndex);
    if (current.scenario.options[originalIndex].correct) {
      setRoundCorrect((c) => c + 1);
    }
    submitMutation.mutate({
      data: { scenarioId: current.scenario.id, choiceIndex: originalIndex },
    });
  };

  const handleNext = () => {
    if (idx + 1 >= round.length) {
      refreshStats();
      setView("done");
    } else {
      setIdx((i) => i + 1);
      setChosenDisplay(null);
    }
  };

  const langToggle = (
    <div
      style={{
        display: "inline-flex",
        border: `1px solid ${BORDER}`,
        borderRadius: "9999px",
        overflow: "hidden",
        flexShrink: 0,
      }}
      role="group"
      aria-label="Idioma de los escenarios"
    >
      {(["es", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          style={{
            fontSize: "10px",
            fontWeight: 700,
            letterSpacing: "0.08em",
            padding: "4px 10px",
            textTransform: "uppercase",
            color: lang === l ? "#0D1B2A" : TEXT_MUTED,
            background: lang === l ? GOLD : "transparent",
            border: "none",
            cursor: "pointer",
          }}
          data-testid={`button-lang-${l}`}
        >
          {l}
        </button>
      ))}
    </div>
  );

  /* ── Home ─────────────────────────────────────────────────────────────── */
  if (view === "home") {
    const total = stats?.totalScenarios ?? scenarios.length ?? 18;
    const masteredCount = mastered.size;
    const pct = total > 0 ? Math.round((masteredCount / total) * 100) : 0;

    return (
      <div style={{ minHeight: "100dvh" }}>
        <div
          style={{
            background: "linear-gradient(180deg, rgba(201,166,107,0.10), transparent)",
            borderBottom: `1px solid ${BORDER}`,
            padding: "16px 18px 18px",
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <Link
              to="/service"
              className="flex items-center gap-1.5 text-sm transition-opacity hover:opacity-70"
              style={{ color: GOLD, textDecoration: "none" }}
              data-testid="link-back-service"
            >
              <ChevronLeft size={16} /> Servicio
            </Link>
            {langToggle}
          </div>
          <div className="flex items-center gap-3">
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "rgba(201,166,107,0.12)",
                border: "1px solid rgba(201,166,107,0.30)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Eye size={16} strokeWidth={1.5} style={{ color: GOLD }} />
            </div>
            <div>
              <h1 className="font-serif" style={{ fontSize: "22px", color: TEXT_PRIMARY, lineHeight: 1.2 }}>
                Entrenador de Escenarios
              </h1>
              <p style={{ fontSize: "12px", color: TEXT_MUTED, marginTop: "2px" }}>
                Lectura de Mesa · {total} situaciones reales
              </p>
            </div>
          </div>
        </div>

        <div className="px-4 pt-5 pb-8 space-y-4" style={{ maxWidth: "560px", margin: "0 auto" }}>
          <div
            style={{
              background: CARD_BG,
              border: `1px solid ${BORDER}`,
              borderRadius: "14px",
              padding: "16px",
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <p
                style={{
                  fontSize: "10px",
                  fontWeight: 600,
                  letterSpacing: "0.10em",
                  textTransform: "uppercase",
                  color: GOLD,
                }}
              >
                Escenarios Dominados
              </p>
              <p style={{ fontSize: "13px", fontWeight: 600, color: TEXT_PRIMARY }} data-testid="text-mastered-count">
                {masteredCount}/{total}
              </p>
            </div>
            <div
              style={{
                height: "5px",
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
            <p style={{ fontSize: "11px", color: TEXT_MUTED, marginTop: "8px", lineHeight: 1.5 }}>
              Un escenario se domina al responderlo bien al menos una vez. Observa la escena, elige
              tu acercamiento y aprende del porqué.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {CATEGORY_ORDER.map((cat) => {
              const meta = CATEGORY_META[cat];
              const Icon = meta.icon;
              const catScenarios = scenarios.filter((s) => s.category === cat);
              const catMastered = catScenarios.filter((s) => mastered.has(s.id)).length;
              const catDone = catScenarios.length > 0 && catMastered === catScenarios.length;
              return (
                <button
                  key={cat}
                  onClick={() => startRound(cat)}
                  disabled={catScenarios.length === 0}
                  className="text-left transition-opacity active:opacity-70"
                  style={{
                    background: catDone ? "rgba(201,166,107,0.06)" : CARD_BG,
                    border: catDone ? "1px solid rgba(201,166,107,0.30)" : `1px solid ${BORDER}`,
                    borderRadius: "14px",
                    padding: "14px",
                    cursor: "pointer",
                  }}
                  data-testid={`button-category-${cat}`}
                >
                  <Icon size={18} strokeWidth={1.5} style={{ color: GOLD, marginBottom: "8px" }} />
                  <p style={{ fontSize: "13px", fontWeight: 600, color: TEXT_PRIMARY }}>
                    {lang === "en" ? meta.en : meta.es}
                  </p>
                  <p style={{ fontSize: "11px", color: catDone ? GOLD : TEXT_MUTED, marginTop: "2px" }}>
                    {catMastered}/{catScenarios.length} {catDone ? "· dominado" : "dominados"}
                  </p>
                </button>
              );
            })}
          </div>

          <button
            onClick={() => startRound()}
            disabled={isLoading || scenarios.length === 0}
            className="w-full transition-opacity active:opacity-80"
            style={{
              background: `linear-gradient(135deg,${GOLD},#B8924D)`,
              color: "#0D1B2A",
              fontSize: "14px",
              fontWeight: 700,
              borderRadius: "14px",
              padding: "14px",
              border: "none",
              cursor: "pointer",
              opacity: isLoading ? 0.6 : 1,
            }}
            data-testid="button-start-all"
          >
            {isLoading ? "Cargando…" : masteredCount > 0 ? "Entrenar todo" : "Comenzar"}
          </button>

          <p style={{ fontSize: "10px", color: "rgba(247,245,242,0.35)", textAlign: "center", lineHeight: 1.6 }}>
            Los intentos quedan registrados para tu seguimiento.
            <br />
            Primero la lección, luego el ojo.
          </p>
        </div>
      </div>
    );
  }

  /* ── Done ─────────────────────────────────────────────────────────────── */
  if (view === "done") {
    const totalRound = round.length;
    const pct = totalRound > 0 ? Math.round((roundCorrect / totalRound) * 100) : 0;
    return (
      <div style={{ minHeight: "100dvh" }} className="flex items-center justify-center px-6">
        <div
          style={{
            background: CARD_BG,
            border: `1px solid ${BORDER}`,
            borderRadius: "18px",
            padding: "28px 24px",
            maxWidth: "420px",
            width: "100%",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "9999px",
              background: "rgba(201,166,107,0.12)",
              border: "1px solid rgba(201,166,107,0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 14px",
            }}
          >
            <Eye size={24} strokeWidth={1.5} style={{ color: GOLD }} />
          </div>
          <p
            style={{
              fontSize: "10px",
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: GOLD,
              marginBottom: "6px",
            }}
          >
            Ronda Completada
          </p>
          <h2 className="font-serif" style={{ fontSize: "30px", color: TEXT_PRIMARY }} data-testid="text-round-score">
            {roundCorrect}/{totalRound}
          </h2>
          <p style={{ fontSize: "13px", color: TEXT_MUTED, marginTop: "6px", lineHeight: 1.5 }}>
            {pct === 100
              ? "Lectura impecable. Ese es el ojo que buscamos en el salón."
              : pct >= 70
              ? "Buena lectura. Repasa los porqués de las que fallaste."
              : "La lectura se entrena mirando. Vuelve a intentarlo — los porqués son la lección."}
          </p>
          <div className="space-y-2.5" style={{ marginTop: "20px" }}>
            <button
              onClick={() => startRound(roundCategory ?? undefined)}
              className="w-full transition-opacity active:opacity-80"
              style={{
                background: `linear-gradient(135deg,${GOLD},#B8924D)`,
                color: "#0D1B2A",
                fontSize: "13px",
                fontWeight: 700,
                borderRadius: "12px",
                padding: "12px",
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
              data-testid="button-retry"
            >
              <RotateCcw size={14} /> Repetir ronda
            </button>
            <button
              onClick={exitToHome}
              className="w-full transition-opacity active:opacity-70"
              style={{
                background: "transparent",
                color: GOLD,
                fontSize: "13px",
                fontWeight: 600,
                borderRadius: "12px",
                padding: "12px",
                border: `1px solid ${BORDER}`,
                cursor: "pointer",
              }}
              data-testid="button-back-home"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── Play ─────────────────────────────────────────────────────────────── */
  if (!current) {
    return null;
  }

  const meta = CATEGORY_META[current.scenario.category as Category];
  const answered = chosenDisplay !== null;

  return (
    <div style={{ minHeight: "100dvh" }}>
      <div
        style={{
          borderBottom: `1px solid ${BORDER}`,
          padding: "14px 18px",
        }}
      >
        <div className="flex items-center justify-between">
          <button
            onClick={exitToHome}
            className="flex items-center gap-1 text-sm transition-opacity hover:opacity-70"
            style={{ color: TEXT_MUTED, background: "none", border: "none", cursor: "pointer" }}
            data-testid="button-exit-round"
            aria-label="Salir de la ronda"
          >
            <X size={16} /> Salir
          </button>
          <div className="flex items-center gap-2">
            <span
              style={{
                fontSize: "10px",
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: GOLD,
                background: "rgba(201,166,107,0.10)",
                border: "1px solid rgba(201,166,107,0.28)",
                borderRadius: "9999px",
                padding: "3px 9px",
              }}
            >
              {lang === "en" ? meta.en : meta.es}
            </span>
            {langToggle}
          </div>
        </div>
        <div className="flex items-center gap-2" style={{ marginTop: "12px" }}>
          <p style={{ fontSize: "11px", color: TEXT_MUTED, flexShrink: 0 }} data-testid="text-round-progress">
            {idx + 1} / {round.length}
          </p>
          <div
            style={{
              flex: 1,
              height: "4px",
              background: "rgba(255,255,255,0.08)",
              borderRadius: "9999px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${((idx + (answered ? 1 : 0)) / round.length) * 100}%`,
                borderRadius: "9999px",
                background: `linear-gradient(90deg,${GOLD},#B8924D)`,
                transition: "width 0.4s ease",
              }}
            />
          </div>
        </div>
      </div>

      <div className="px-4 pt-5 pb-8 space-y-3" style={{ maxWidth: "560px", margin: "0 auto" }}>
        <div
          style={{
            background: CARD_BG,
            border: `1px solid ${BORDER}`,
            borderRadius: "14px",
            padding: "18px",
          }}
        >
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
            La Escena
          </p>
          <p
            className="font-serif"
            style={{ fontSize: "17px", fontStyle: "italic", color: TEXT_PRIMARY, lineHeight: 1.55 }}
            data-testid="text-situation"
          >
            {lang === "en" ? current.scenario.situationEn : current.scenario.situationEs}
          </p>
        </div>

        <p style={{ fontSize: "11px", color: TEXT_MUTED, padding: "0 2px" }}>
          ¿Cuál es tu acercamiento?
        </p>

        <div className="space-y-2.5">
          {current.optionOrder.map((originalIndex, displayIndex) => {
            const option = current.scenario.options[originalIndex];
            const isChosen = chosenDisplay === displayIndex;
            const isCorrectOption = displayIndex === currentCorrectDisplay;
            const showCorrect = answered && isCorrectOption;
            const showWrong = answered && isChosen && !isCorrectOption;

            return (
              <button
                key={originalIndex}
                onClick={() => handleChoose(displayIndex)}
                disabled={answered}
                className="w-full text-left transition-opacity"
                style={{
                  background: showCorrect ? CORRECT_BG : showWrong ? WRONG_BG : CARD_BG,
                  border: showCorrect
                    ? `1px solid ${CORRECT_BORDER}`
                    : showWrong
                    ? `1px solid ${WRONG_BORDER}`
                    : `1px solid ${BORDER}`,
                  borderRadius: "14px",
                  padding: "14px 16px",
                  cursor: answered ? "default" : "pointer",
                  opacity: answered && !isChosen && !isCorrectOption ? 0.5 : 1,
                }}
                data-testid={`option-${displayIndex}`}
              >
                <div className="flex items-start gap-2.5">
                  {showCorrect ? (
                    <CheckCircle size={17} style={{ color: CORRECT_TEXT, flexShrink: 0, marginTop: "1px" }} />
                  ) : showWrong ? (
                    <X size={17} style={{ color: WRONG_TEXT, flexShrink: 0, marginTop: "1px" }} />
                  ) : (
                    <span
                      style={{
                        width: "17px",
                        height: "17px",
                        borderRadius: "9999px",
                        border: `1.5px solid ${TEXT_MUTED}`,
                        flexShrink: 0,
                        marginTop: "1px",
                        display: "inline-block",
                      }}
                    />
                  )}
                  <p style={{ fontSize: "13.5px", color: TEXT_PRIMARY, lineHeight: 1.5, flex: 1 }}>
                    {lang === "en" ? option.textEn : option.textEs}
                  </p>
                </div>
                {answered && (isChosen || isCorrectOption) && (
                  <p
                    style={{
                      fontSize: "12px",
                      lineHeight: 1.55,
                      color: showCorrect ? CORRECT_TEXT : WRONG_TEXT,
                      marginTop: "8px",
                      paddingLeft: "28px",
                    }}
                  >
                    {lang === "en" ? option.whyEn : option.whyEs}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {answered && (
          <button
            onClick={handleNext}
            className="w-full transition-opacity active:opacity-80"
            style={{
              background: `linear-gradient(135deg,${GOLD},#B8924D)`,
              color: "#0D1B2A",
              fontSize: "14px",
              fontWeight: 700,
              borderRadius: "14px",
              padding: "14px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              marginTop: "6px",
            }}
            data-testid="button-next"
          >
            {idx + 1 >= round.length ? "Ver resumen" : "Siguiente"} <ArrowRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
