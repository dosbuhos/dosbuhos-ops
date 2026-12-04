import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Home, Wine, BookOpen, UtensilsCrossed, Brain, BookMarked } from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const navItems: NavItem[] = [
    { href: "/", label: "Inicio", icon: <Home size={18} strokeWidth={1.6} /> },
    { href: "/wine", label: "Vinos", icon: <Wine size={18} strokeWidth={1.6} /> },
    { href: "/service", label: "Servicio", icon: <BookOpen size={18} strokeWidth={1.6} /> },
    { href: "/pairings", label: "Maridaje", icon: <UtensilsCrossed size={18} strokeWidth={1.6} /> },
    { href: "/resources", label: "Aprender", icon: <BookMarked size={18} strokeWidth={1.6} /> },
    { href: "/practice", label: "Práctica", icon: <Brain size={18} strokeWidth={1.6} /> },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location === "/";
    return location.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col w-full max-w-md mx-auto relative">
      <main className="flex-1 overflow-y-auto overflow-x-hidden pb-20">
        {children}
      </main>

      {/* Bottom Navigation — Somma Navy with champagne gold active state */}
      <nav
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-50"
        style={{
          background: "linear-gradient(180deg, #0D1B2A 0%, #08111C 100%)",
          borderTop: "1px solid rgba(201, 166, 107, 0.15)",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          boxShadow: "0 -8px 24px rgba(0,0,0,0.18)",
        }}
        data-testid="bottom-nav"
      >
        <div className="flex items-center justify-around h-16">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link key={item.href} href={item.href}>
                <button
                  className="flex flex-col items-center gap-1 px-2 py-1 min-w-[44px] transition-colors relative"
                  style={{
                    color: active ? "#C9A66B" : "rgba(247,245,242,0.55)",
                  }}
                  data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  {/* Active indicator — thin gold line above */}
                  {active && (
                    <span
                      className="absolute -top-[1px] left-1/2 -translate-x-1/2 w-6 h-[2px] rounded-full"
                      style={{ background: "#C9A66B" }}
                    />
                  )}
                  {item.icon}
                  <span
                    className="text-[10px] leading-none tracking-wide"
                    style={{ fontWeight: active ? 600 : 400 }}
                  >
                    {item.label}
                  </span>
                </button>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
