import { useState } from "react";
import { useContent } from "@/hooks/useContent";
import { Wine, UtensilsCrossed, ChevronDown, ChevronUp, Search } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

type ActiveTab = "dish-to-wine" | "wine-to-dish";

const GOLD = "#C9A66B";
const TEXT_PRIMARY = "#F7F5F2";
const TEXT_MUTED = "rgba(247,245,242,0.60)";
const CARD_BG = "rgba(8,12,20,0.72)";
const BORDER = "rgba(201,166,107,0.20)";

export default function PairingsPage() {
  const { wines, dishes, isLoading } = useContent();
  const [activeTab, setActiveTab] = useState<ActiveTab>("dish-to-wine");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setExpandedId(null);
    setSearch("");
    window.scrollTo(0, 0);
  };

  const filteredDishes = dishes.filter(d =>
    search === "" ||
    d.name.toLowerCase().includes(search.toLowerCase())
  );

  // Chenin Blanc is legacy (limited availability) — excluded from active pairing logic.
  const filteredWines = wines.filter(w =>
    w.id !== "chenin-blanc" && (
      search === "" ||
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.style.toLowerCase().includes(search.toLowerCase())
    )
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "linear-gradient(180deg,#0D1B2A 0%,#081019 100%)" }}>
        <div
          className="w-8 h-8 rounded-full animate-spin"
          style={{ border: `2px solid ${GOLD}`, borderTopColor: "transparent" }}
        />
      </div>
    );
  }

  const toggle = (id: string) => setExpandedId(e => e === id ? null : id);

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(180deg,#0D1B2A 0%,#081019 100%)" }}>
      <PageHeader eyebrow="Guía" title="Maridaje">
        {/* Tabs */}
        <div style={{ padding: "0 16px 14px" }}>
          <div
            style={{
              display: "flex",
              background: "rgba(0,0,0,0.30)",
              borderRadius: "10px",
              padding: "3px",
              gap: "3px",
            }}
          >
            <button
              onClick={() => handleTabChange("dish-to-wine")}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors"
              style={{
                background: activeTab === "dish-to-wine" ? "rgba(201,166,107,0.15)" : "transparent",
                color: activeTab === "dish-to-wine" ? GOLD : TEXT_MUTED,
                border: "none",
              }}
              data-testid="tab-dish-to-wine"
            >
              <UtensilsCrossed size={14} />
              Platillo → Vino
            </button>
            <button
              onClick={() => handleTabChange("wine-to-dish")}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors"
              style={{
                background: activeTab === "wine-to-dish" ? "rgba(201,166,107,0.15)" : "transparent",
                color: activeTab === "wine-to-dish" ? GOLD : TEXT_MUTED,
                border: "none",
              }}
              data-testid="tab-wine-to-dish"
            >
              <Wine size={14} />
              Vino → Platillo
            </button>
          </div>
        </div>
      </PageHeader>

      <div style={{ padding: "16px 16px 100px" }}>
        {/* Buscar */}
        <div style={{ position: "relative", marginBottom: "12px" }}>
          <Search size={15} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: TEXT_MUTED }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={activeTab === "dish-to-wine" ? "Buscar platillo..." : "Buscar vino..."}
            style={{
              width: "100%",
              background: CARD_BG,
              border: `1px solid ${BORDER}`,
              borderRadius: "12px",
              padding: "12px 16px 12px 40px",
              fontSize: "14px",
              color: TEXT_PRIMARY,
              outline: "none",
              boxSizing: "border-box",
            }}
            data-testid="input-search-pairing"
          />
        </div>

        {activeTab === "dish-to-wine" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {filteredDishes.length === 0 ? (
              <div style={{ textAlign: "center", padding: "48px 24px" }}>
                <UtensilsCrossed size={32} style={{ color: TEXT_MUTED, margin: "0 auto 12px" }} />
                <p style={{ fontSize: "14px", color: TEXT_MUTED }}>No se encontraron platillos</p>
              </div>
            ) : (
              filteredDishes.map((dish) => {
                const isExpanded = expandedId === dish.id;
                return (
                  <div
                    key={dish.id}
                    style={{ background: CARD_BG, border: `1px solid ${BORDER}`, borderRadius: "16px", overflow: "hidden" }}
                    data-testid={`dish-${dish.id}`}
                  >
                    <button
                      onClick={() => toggle(dish.id)}
                      style={{ width: "100%", padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", textAlign: "left", background: "none", border: "none", cursor: "pointer" }}
                    >
                      <div>
                        <p style={{ fontSize: "14px", fontWeight: 500, color: TEXT_PRIMARY }}>{dish.name}</p>
                        {dish.traits && dish.traits.length > 0 && (
                          <p style={{ fontSize: "10px", color: TEXT_MUTED, marginTop: "2px" }}>{dish.traits.join(" · ")}</p>
                        )}
                      </div>
                      {isExpanded
                        ? <ChevronUp size={16} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
                        : <ChevronDown size={16} style={{ color: TEXT_MUTED, flexShrink: 0 }} />}
                    </button>

                    {isExpanded && (
                      <div style={{ padding: "0 16px 16px", borderTop: `1px solid ${BORDER}`, paddingTop: "12px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                          {dish.primaryWines.length > 0 && (
                            <div>
                              <p style={{ fontSize: "10px", fontWeight: 600, color: GOLD, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "8px" }}>
                                Vinos Principales
                              </p>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                {dish.primaryWines.map((wine, i) => (
                                  <span
                                    key={i}
                                    style={{ fontSize: "12px", background: "rgba(201,166,107,0.10)", color: GOLD, border: `1px solid rgba(201,166,107,0.25)`, padding: "4px 10px", borderRadius: "9999px" }}
                                  >
                                    {wine}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {dish.secondaryWines && dish.secondaryWines.length > 0 && (
                            <div>
                              <p style={{ fontSize: "10px", color: TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
                                Alternativas
                              </p>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                {dish.secondaryWines.map((wine, i) => (
                                  <span
                                    key={i}
                                    style={{ fontSize: "12px", background: "rgba(247,245,242,0.07)", color: TEXT_MUTED, border: `1px solid rgba(247,245,242,0.12)`, padding: "4px 10px", borderRadius: "9999px" }}
                                  >
                                    {wine}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {dish.whyItWorks && (
                            <div style={{ background: "rgba(201,166,107,0.06)", border: `1px solid rgba(201,166,107,0.22)`, borderRadius: "12px", padding: "12px" }}>
                              <p style={{ fontSize: "10px", color: GOLD, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "4px" }}>
                                Por Qué Funciona
                              </p>
                              <p style={{ fontSize: "12px", color: TEXT_PRIMARY, lineHeight: 1.5 }}>{dish.whyItWorks}</p>
                            </div>
                          )}

                          {dish.guestScript && (
                            <div style={{ background: "rgba(201,166,107,0.04)", border: `1px solid rgba(201,166,107,0.18)`, borderRadius: "12px", padding: "12px" }}>
                              <p style={{ fontSize: "10px", color: GOLD, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "4px" }}>
                                Qué Decirle al Comensal
                              </p>
                              <p style={{ fontSize: "12px", fontStyle: "italic", color: TEXT_PRIMARY, lineHeight: 1.5 }}>"{dish.guestScript}"</p>
                            </div>
                          )}

                          {dish.altWhyItWorks && (
                            <div style={{ background: "rgba(247,245,242,0.03)", border: `1px solid rgba(247,245,242,0.10)`, borderRadius: "12px", padding: "12px" }} data-testid="card-alt-why">
                              <p style={{ fontSize: "10px", color: TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "4px" }}>
                                Alternativa · Por Qué Funciona
                              </p>
                              <p style={{ fontSize: "12px", color: TEXT_PRIMARY, lineHeight: 1.5 }}>{dish.altWhyItWorks}</p>
                            </div>
                          )}

                          {dish.altGuestScript && (
                            <div style={{ background: "rgba(247,245,242,0.03)", border: `1px solid rgba(247,245,242,0.10)`, borderRadius: "12px", padding: "12px" }} data-testid="card-alt-script">
                              <p style={{ fontSize: "10px", color: TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "4px" }}>
                                Alternativa · Qué Decirle al Comensal
                              </p>
                              <p style={{ fontSize: "12px", fontStyle: "italic", color: TEXT_PRIMARY, lineHeight: 1.5 }}>"{dish.altGuestScript}"</p>
                            </div>
                          )}

                          {dish.avoidWines && dish.avoidWines.length > 0 && (
                            <div>
                              <p style={{ fontSize: "10px", color: "#f87171", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
                                Evitar
                              </p>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                {dish.avoidWines.map((w, i) => (
                                  <span
                                    key={i}
                                    style={{ fontSize: "12px", background: "rgba(239,68,68,0.08)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.25)", padding: "4px 10px", borderRadius: "9999px" }}
                                  >
                                    {w}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === "wine-to-dish" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {filteredWines.length === 0 ? (
              <div style={{ textAlign: "center", padding: "48px 24px" }}>
                <Wine size={32} style={{ color: TEXT_MUTED, margin: "0 auto 12px" }} />
                <p style={{ fontSize: "14px", color: TEXT_MUTED }}>No se encontraron vinos</p>
              </div>
            ) : (
              filteredWines.map((wine) => {
                const isExpanded = expandedId === wine.id;
                return (
                  <div
                    key={wine.id}
                    style={{ background: CARD_BG, border: `1px solid ${BORDER}`, borderRadius: "16px", overflow: "hidden" }}
                    data-testid={`wine-${wine.id}`}
                  >
                    <button
                      onClick={() => toggle(wine.id)}
                      style={{ width: "100%", padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", textAlign: "left", background: "none", border: "none", cursor: "pointer" }}
                    >
                      <div>
                        <p style={{ fontSize: "14px", fontWeight: 500, color: TEXT_PRIMARY }}>{wine.name}</p>
                        <p style={{ fontSize: "10px", color: TEXT_MUTED, marginTop: "2px" }}>{wine.style}</p>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "11px", background: "rgba(247,245,242,0.07)", color: TEXT_MUTED, border: `1px solid rgba(247,245,242,0.12)`, padding: "2px 8px", borderRadius: "9999px", flexShrink: 0 }}>
                          {wine.body}
                        </span>
                        {isExpanded
                          ? <ChevronUp size={16} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
                          : <ChevronDown size={16} style={{ color: TEXT_MUTED, flexShrink: 0 }} />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div style={{ padding: "0 16px 16px", borderTop: `1px solid ${BORDER}`, paddingTop: "12px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                          <p style={{ fontSize: "12px", color: TEXT_MUTED, lineHeight: 1.6 }}>{wine.guestDescription}</p>

                          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                            {wine.acidity && (
                              <span style={{ fontSize: "11px", background: "rgba(247,245,242,0.07)", color: TEXT_PRIMARY, border: `1px solid rgba(247,245,242,0.12)`, padding: "4px 8px", borderRadius: "8px" }}>
                                Acidez: {wine.acidity}
                              </span>
                            )}
                            {wine.tannin && wine.tannin !== "Nulo" && (
                              <span style={{ fontSize: "11px", background: "rgba(247,245,242,0.05)", color: TEXT_MUTED, border: `1px solid rgba(247,245,242,0.10)`, padding: "4px 8px", borderRadius: "8px" }}>
                                Tanino: {wine.tannin}
                              </span>
                            )}
                            {wine.sweetness && (
                              <span style={{ fontSize: "11px", background: "rgba(201,166,107,0.08)", color: GOLD, border: `1px solid rgba(201,166,107,0.22)`, padding: "4px 8px", borderRadius: "8px" }}>
                                {wine.sweetness}
                              </span>
                            )}
                          </div>

                          {wine.flavors && wine.flavors.length > 0 && (
                            <div>
                              <p style={{ fontSize: "10px", color: TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
                                Aromas y Sabores
                              </p>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                {wine.flavors.map((f, i) => (
                                  <span
                                    key={i}
                                    style={{ fontSize: "11px", background: CARD_BG, border: `1px solid ${BORDER}`, padding: "3px 10px", borderRadius: "9999px", color: TEXT_PRIMARY }}
                                  >
                                    {f}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {wine.pairings && wine.pairings.length > 0 && (
                            <div>
                              <p style={{ fontSize: "10px", fontWeight: 600, color: GOLD, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
                                Maridajes
                              </p>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                {wine.pairings.map((p, i) => (
                                  <span
                                    key={i}
                                    style={{ fontSize: "11px", background: "rgba(201,166,107,0.08)", color: GOLD, border: `1px solid rgba(201,166,107,0.20)`, padding: "3px 10px", borderRadius: "9999px" }}
                                  >
                                    {p}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {wine.sellingNote && (
                            <div style={{ background: "rgba(201,166,107,0.04)", border: `1px solid rgba(201,166,107,0.18)`, borderRadius: "12px", padding: "12px" }}>
                              <p style={{ fontSize: "10px", color: GOLD, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "4px" }}>
                                Nota de Venta
                              </p>
                              <p style={{ fontSize: "12px", fontStyle: "italic", color: TEXT_PRIMARY, lineHeight: 1.5 }}>{wine.sellingNote}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
