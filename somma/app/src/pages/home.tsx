import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useContent } from "@/hooks/useContent";
import { useGetMyProgress, useGetLeaderboard, useGetRecentActivity, useLogin } from "@workspace/api-client-react";
import { ChevronRight, RefreshCw, Wine, BookOpen, Info, Award, Clock, Brain, ClipboardCheck, Star, Trophy, Medal, Shield, PlayCircle, Bell } from "lucide-react";
import sommaLogo from "@/assets/somma-logo.png";
import { READING_ARTICLE_IDS } from "@/pages/resources";

const GOLD = "#C9A66B";
const TEXT_PRIMARY = "#F7F5F2";
const TEXT_MUTED = "rgba(247,245,242,0.65)";
const TEXT_FAINT = "rgba(247,245,242,0.45)";
const TOTAL_PRACTICAL_SESSIONS = 12;

function PremiumCard({ children, className = "", style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`card-premium ${className}`}
      style={{
        padding: "14px",
        marginBottom: "14px",
        borderRadius: "14px",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function StatTile({ icon, value, label, "data-testid": testId }: { icon: ReactNode; value: ReactNode; label: string; "data-testid"?: string }) {
  return (
    <div
      data-testid={testId}
      style={{
        flex: 1,
        padding: "12px 8px",
        border: "1px solid rgba(201,166,107,0.20)",
        borderRadius: "12px",
        background: "rgba(8, 12, 20, 0.55)",
        textAlign: "center",
      }}
    >
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 4, color: GOLD }}>{icon}</div>
      <p style={{ fontSize: "16px", fontWeight: 600, color: TEXT_PRIMARY, lineHeight: 1, marginBottom: 4 }}>{value}</p>
      <p style={{ fontSize: "10px", color: TEXT_MUTED, letterSpacing: "0.04em" }}>{label}</p>
    </div>
  );
}

function isVideoLink(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return !!u.pathname.slice(1).split("/")[0];
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      if (u.pathname === "/watch") return !!u.searchParams.get("v");
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "v") {
        return !!parts[1];
      }
    }
    if (host.includes("vimeo.com")) {
      return u.pathname.split("/").filter(Boolean).some((p) => /^\d+$/.test(p));
    }
    return false;
  } catch {
    return false;
  }
}

const DAILY_FACTS: { type: "fact" | "quote"; text: string; source?: string }[] = [
  { type: "fact", text: "Más del 80% de la decisión del vino en restaurante la toma el mesero — no el cliente." },
  { type: "quote", text: "El vino correcto no existe — existe el vino correcto para este momento, esta persona, esta comida." },
  { type: "fact", text: "El Aglianico es una de las uvas más antiguas de Italia — lleva miles de años antes de que Roma fuera capital." },
  { type: "fact", text: "La altitud de 2,000 metros hace que las noches sean frías. Eso preserva la acidez natural de la uva mejor que cualquier intervención en bodega." },
  { type: "quote", text: "Una copa bien servida recuerda más que una botella mal servida." },
  { type: "fact", text: "Las levaduras nativas de nuestro viñedo no existen en ningún otro lugar del mundo. Cada cosecha es, literalmente, irrepetible." },
  { type: "fact", text: "Francia registra más de 10,000 variedades de uva. Dos Búhos elabora 24 vinos en 4 líneas — y cada uno tiene un propósito claro en el menú." },
  { type: "quote", text: "El cliente no compra vino — compra una experiencia, una historia, una sensación. Tú eres quien la cuenta." },
  { type: "fact", text: "El mercado de vino en México ha crecido más del 15% anual en los últimos 5 años. Conocer vino es cada vez más una habilidad de alto valor." },
  { type: "fact", text: "El suelo volcánico de San Miguel de Allende da a nuestros vinos una mineralidad que ningún otro suelo mexicano puede replicar." },
  { type: "quote", text: "El maridaje perfecto no es una regla — es una conversación entre el vino y el plato." },
  { type: "fact", text: "Un vino que huele a huevo o cerillo no está arruinado — bastan 5 minutos en decantador y los aromas desaparecen." },
  { type: "fact", text: "El Chenin Blanc es la uva blanca más versátil del mundo. Va desde secos y minerales hasta dulces y complejos." },
  { type: "quote", text: "El mejor sumiller del mundo no es el que más sabe — es el que mejor escucha a su cliente." },
  { type: "fact", text: "El color de un vino tinto viene de la piel de la uva, no del jugo. El jugo de casi todas las uvas es transparente." },
  { type: "fact", text: "Un sommelier entrenado puede identificar más de 10,000 aromas distintos en una copa de vino." },
  { type: "fact", text: "El Syrah y la Petite Sirah son uvas completamente distintas — no tienen relación genética." },
  { type: "quote", text: "Servir bien no es llenar la copa — es leer al cliente antes de que él te diga lo que necesita." },
  { type: "fact", text: "El primer vino de México fue producido en 1524, tres años después de la Conquista, para celebrar Misa." },
  { type: "fact", text: "México es uno de los países productores de vino más antiguos del continente americano." },
  { type: "fact", text: "Los taninos del vino tinto provienen de las pieles, semillas y tallos de la uva — no del jugo." },
  { type: "fact", text: "Una botella estándar de 750ml equivale aproximadamente al volumen de aire que puede soplar un soplador de vidrio en un solo aliento." },
  { type: "quote", text: "El cliente que no sabe de vinos no necesita una clase — necesita confianza. Dásela con una recomendación segura." },
  { type: "fact", text: "El Grenache es una de las uvas más plantadas del mundo — y una de las menos conocidas por el consumidor general." },
  { type: "fact", text: "La palabra 'tannin' viene del latín 'tannare', que significa curtir cuero. Los taninos del vino hacen exactamente eso: secar la boca." },
  { type: "fact", text: "La temperatura baja 6°C por cada 1,000 metros de altitud. A 2,000 metros, nuestras noches son hasta 12°C más frescas que en el Valle de Guadalupe." },
  { type: "fact", text: "El Tempranillo es la uva nacional de España — da origen al Rioja, al Ribera del Duero y a decenas de vinos icónicos." },
  { type: "quote", text: "La diferencia entre un buen mesero y uno excepcional es saber cuándo hablar y cuándo quedarse callado." },
  { type: "fact", text: "Los vinos orgánicos como los nuestros no usan herbicidas, pesticidas ni fertilizantes sintéticos — el viñedo se cuida como un ecosistema vivo." },
  { type: "fact", text: "El concepto de 'terroir' no tiene traducción exacta al español: es la combinación de suelo, clima, topografía y mano del viticultor." },
  { type: "fact", text: "El vino blanco con mariscos no es una regla absoluta — la razón de fondo es que la acidez del blanco espeja la acidez del limón y realza el sabor marino." },
  { type: "fact", text: "El Aglianico fue el vino favorito de la corte imperial romana — lo llamaban 'el vino de los reyes'." },
  { type: "quote", text: "No sirvas el vino — presenta el vino. Esa diferencia se nota en la propina." },
  { type: "fact", text: "San Miguel de Allende es Patrimonio Mundial de la UNESCO — eso le da a nuestra región una identidad cultural que ningún otro viñedo mexicano tiene." },
  { type: "fact", text: "Abrir una botella de vino frente al cliente es un ritual de confianza. Hacerlo con seguridad y sin prisa comunica profesionalismo." },
  { type: "fact", text: "El Cabernet Sauvignon es una cruza natural (no planeada) entre el Cabernet Franc y el Sauvignon Blanc — descubierta por análisis de ADN en 1997." },
  { type: "fact", text: "Tanino + grasa = equilibrio: un corte graso e intenso pide un tinto de taninos firmes — los taninos cortan la grasa y cada bocado vuelve a saber al primero." },
  { type: "quote", text: "Un vino ordinario bien contado se vende mejor que un gran vino sin historia." },
  { type: "fact", text: "El 'retronasal' es la razón por la que el vino sabe diferente cuando lo tragas vs cuando lo escupes — los aromas suben hacia la nariz desde atrás." },
  { type: "fact", text: "La acidez del vino actúa como limpiador del paladar — cada sorbo lo prepara para el siguiente bocado." },
  { type: "fact", text: "Dos Búhos es uno de los pocos productores de Aglianico en México — una uva que pocos viñedos del país se atreven a trabajar." },
  { type: "quote", text: "Cuando un cliente dice 'algo ligero', está diciendo 'no me abrumes'. El Grenache es la respuesta perfecta." },
  { type: "fact", text: "El Pinot Noir es la uva más difícil de cultivar del mundo — requiere condiciones tan específicas que casi ningún terroir la domina. No tenemos Pinot precisamente por eso." },
  { type: "fact", text: "Los vinos de altura desarrollan más acidez natural porque las temperaturas frías detienen el proceso de maduración lentamente — la uva guarda su frescura más tiempo en la vid." },
  { type: "fact", text: "México produce hoy más de 2 millones de cajas de vino al año — en 2000, eran menos de 200,000." },
  { type: "quote", text: "La copa vacía es tu oportunidad. Ofrecerla con una recomendación específica es lo que separa el servicio del arte." },
  { type: "fact", text: "La 'pimienta' característica del Syrah viene de un compuesto químico llamado rotundona — el mismo que da sabor picante a la pimienta negra real." },
  { type: "fact", text: "El vino envejece más rápido en botella pequeña y más lento en botella grande — por eso los coleccionistas buscan magnum (1.5L)." },
  { type: "fact", text: "Las flores de la vid son tan pequeñas y perfectas que se polinizan solas — sin necesidad de insectos. El vino es autosuficiente desde la raíz." },
  { type: "quote", text: "El cliente difícil no existe — existe el cliente que todavía no encuentra lo que busca. Ayúdalo a encontrarlo." },
  { type: "fact", text: "El proceso de fermentación convierte los azúcares de la uva en alcohol. Por eso uvas más dulces producen vinos más alcohólicos." },
  { type: "fact", text: "En cata profesional, se escupe el vino no por formalidad — sino para mantener el juicio claro cuando pruebas 50 vinos en un día." },
  { type: "fact", text: "Los vinos de nuestro viñedo son 'de lugar' — no se hacen dos cosechas iguales porque el clima y las condiciones son siempre distintos." },
  { type: "fact", text: "La temperatura ideal de servicio del vino tinto varía entre 14°C y 18°C según el estilo — nunca 'temperatura ambiente' en México donde el calor puede superar los 25°C." },
  { type: "quote", text: "Recomendar el vino más caro no es vender — es arriesgar. Recomendar el vino correcto es construir confianza." },
  { type: "fact", text: "El maridaje de un Chenin Blanc con aguachile funciona porque la acidez del vino espeja la acidez del limón y la frescura corta el picante." },
  { type: "fact", text: "Un vino con alta acidez parece 'más ligero' aunque tenga el mismo alcohol que uno con baja acidez — la percepción del cuerpo cambia." },
  { type: "fact", text: "La uva Grenache (Garnacha) llegó a España desde el sur de Francia en el siglo XIV. A México llegó con la viticultura moderna en el siglo XX." },
  { type: "quote", text: "El vino que más le gusta al cliente es el que tú le recomendaste con seguridad. La confianza vale más que el varietal." },
  { type: "fact", text: "El Aglianico necesita al menos 10 años para mostrar su mejor versión en botella. Nuestras versiones son joyas jóvenes con potencial inmenso." },
  { type: "fact", text: "Las uvas de nuestro viñedo se cosechan a mano — sin maquinaria — para seleccionar solo los racimos en su punto exacto de madurez." },
  { type: "fact", text: "El Syrah en el Ródano francés se llama Syrah. En Australia, la misma uva se llama Shiraz. Es exactamente la misma variedad." },
  { type: "quote", text: "Si sonríes al servir el vino, el cliente sonríe al probarlo. El servicio es contagioso." },
  { type: "fact", text: "El concepto de 'vino natural' implica mínima intervención en bodega — fermentación espontánea con levaduras nativas, sin sulfitos añadidos." },
  { type: "fact", text: "Un decantador cumple dos funciones: permite que el vino 'respire' (se oxigene) y separa el sedimento de los vinos con crianza." },
  { type: "fact", text: "El valle de San Miguel de Allende tiene más horas de sol al año que Burdeos, Rioja y Toscana — eso ayuda a madurar uvas de carácter intenso." },
  { type: "quote", text: "El vino es memoria. Cuando describes un vino con una historia, el cliente lo recuerda cada vez que lo prueba." },
  { type: "fact", text: "La barrica de roble no solo da sabor — también permite una micro-oxidación lenta que suaviza los taninos y redondea la textura del vino." },
  { type: "fact", text: "Las levaduras nativas (silvestres) viven en la piel de las uvas y en el aire del viñedo — son únicas a cada lugar y temporada." },
  { type: "fact", text: "El Cabernet Sauvignon domina más del 40% de los viñedos premium del mundo — es el estándar de referencia contra el que se miden los otros tintos." },
  { type: "quote", text: "Un error en el servicio bien manejado crea más lealtad que una noche perfecta sin contratiempos." },
  { type: "fact", text: "La 'nariz' de un vino no es solo el aroma inicial — incluye lo que se desarrolla en copa durante 10-15 minutos de reposo." },
  { type: "fact", text: "El frío bloquea temporalmente los aromas del vino. Si un cliente dice que 'no huele a nada', probablemente está demasiado frío." },
  { type: "fact", text: "Los romanos añadían miel, hierbas y hasta agua de mar a su vino. La pureza del vino moderno es un concepto relativamente nuevo." },
  { type: "quote", text: "La mejor recomendación no es la que más impresiona al cliente — es la que más le gusta cuando la prueba." },
  { type: "fact", text: "El Grenache tiene uno de los rangos más amplios de estilo entre todas las uvas: puede hacerse rosado ligero, tinto frutal o vino dulce tipo Banyuls." },
  { type: "fact", text: "Los vinos de Dos Búhos están disponibles exclusivamente en la bodega y en restaurantes de primer nivel — no en supermercados. Esa exclusividad es parte de tu argumento de venta." },
  { type: "fact", text: "Las costillas de cerdo piden vino con acidez y fruta para equilibrar la grasa — el Grenache y el Tempranillo son los perfectos compañeros." },
  { type: "quote", text: "La primera impresión de una mesa es tuya. La última también. Cuida los dos momentos y el resto fluye." },
  { type: "fact", text: "El ácido tartárico del vino (el principal) es casi exclusivo de la uva — prácticamente ningún otro fruto lo produce en cantidades significativas." },
  { type: "fact", text: "El suelo volcánico absorbe el calor del sol durante el día y lo libera de noche — eso crea un micro-clima perfecto para la maduración lenta y aromas complejos." },
  { type: "fact", text: "El término 'bouquet' en vino se reserva para los aromas que se desarrollan durante el envejecimiento — no los aromas primarios de la fruta fresca." },
  { type: "quote", text: "No tienes que saber todo de vino para recomendarlo bien. Tienes que saber lo suficiente para hacer sentir al cliente que confió en el experto correcto." },
  { type: "fact", text: "En México, el estado de Guanajuato es hoy una de las zonas vitivinícolas emergentes más interesantes — y San Miguel de Allende está a la vanguardia." },
  { type: "fact", text: "El cuerpo de un vino (ligero, medio, completo) está determinado principalmente por el alcohol y la concentración de extracto seco." },
  { type: "fact", text: "El Syrah desarrolla aromas de carne ahumada y aceitunas negras gracias a un proceso de fermentación de largo contacto con las pieles — no por añejamiento en madera." },
  { type: "quote", text: "Un cliente que quiere tinto pero 'sin que sea pesado' ya tomó su decisión — solo necesita que alguien le diga que el Grenache existe." },
  { type: "fact", text: "Los vinos de la bodega están presentes en Nobu, Pujol y Quintonil — tres de los restaurantes más reconocidos del mundo. Eso valida su calidad ante cualquier comensal exigente." },
  { type: "fact", text: "El concepto de 'acidez' en el vino no es un defecto — es la columna vertebral que le da frescura, estructura y capacidad de envejecimiento." },
  { type: "fact", text: "La vid es una planta de vid larga vida: algunas en Europa superan los 200 años. Las raíces viejas producen uvas más concentradas y complejas." },
  { type: "quote", text: "El cliente no recuerda el nombre del vino que bebió — recuerda cómo se sintió cuando lo probó. Tú eres responsable de esa sensación." },
  { type: "fact", text: "El Tempranillo madura antes que casi todas las uvas tintas — su nombre significa literalmente 'el madrugador' en español antiguo." },
  { type: "fact", text: "La temperatura de servicio de un vino blanco de calidad como el Chenin Blanc no debería ser menor a 8°C — muy frío bloquea sus aromas florales y minerales." },
  { type: "fact", text: "En el maridaje, la salsa manda sobre la proteína: el mismo pescado pide vinos distintos si va en crema o a la parrilla." },
  { type: "quote", text: "Ser mesero con conocimiento de vinos no es un lujo — es una ventaja competitiva que muy pocos tienen. Aprovéchala." },
  { type: "fact", text: "Decantar el Aglianico 30-45 minutos no es protocolo — es necesario. Sus taninos se abren y los aromas se despliegan de forma completamente diferente." },
  { type: "fact", text: "Los vinos de altura de México están ganando reconocimiento internacional: el Oro Bacchus 2025 en Madrid y el Doble Oro del Concours Mondial de Bruxelles 2024 son evidencia de que el mundo está prestando atención." },
  { type: "quote", text: "En Eleven Madison Park, el plato más recordado de una cena de lujo fue un hot dog callejero de $2 — servido en porcelana a unos comensales que iban a dejar Nueva York sin probarlo. El lujo no es el precio: es la atención.", source: "Unreasonable Hospitality · Will Guidara" },
  { type: "quote", text: "Sé irrazonable en la hospitalidad: administra el 95% de tu operación al centavo, y gasta el 5% en gestos 'tontos' que la gente contará al llegar a casa.", source: "Unreasonable Hospitality · Will Guidara" },
  { type: "quote", text: "El servicio es lo que entregas; la hospitalidad es cómo haces sentir a la persona. El servicio te hace competente. La hospitalidad te hace inolvidable.", source: "Setting the Table · Danny Meyer" },
  { type: "quote", text: "El camino al éxito está pavimentado con errores bien manejados. Un problema resuelto con generosidad crea más lealtad que una noche perfecta.", source: "Setting the Table · Danny Meyer" },
  { type: "quote", text: "En Disney, todos recogen la basura — desde el barrendero hasta el director. Cuando cada detalle importa para todos, la magia deja de ser suerte y se vuelve sistema.", source: "Be Our Guest · Disney Institute" },
  { type: "quote", text: "Los comensales quizá no notan cada detalle cuidado — pero sienten su suma. Y notan de inmediato el detalle descuidado.", source: "Be Our Guest · Disney Institute" },
  { type: "quote", text: "La verdadera anticipación es resolver lo que el comensal necesita antes de que lo pida: el agua que llega sola, la silla para el bolso, el cargador ofrecido a tiempo.", source: "The Heart of Hospitality · Micah Solomon" },
  { type: "quote", text: "En Ritz-Carlton, cada empleado puede gastar hasta $2,000 para resolver el problema de un huésped sin pedir permiso. La confianza en tu criterio es la base del gran servicio.", source: "The Heart of Hospitality · Micah Solomon" },
  { type: "quote", text: "Un cliente 'satisfecho' solo dice que no pasó nada malo. Los fans incondicionales se crean cumpliendo siempre lo prometido — y mejorando un 1% cada día.", source: "Raving Fans · Blanchard y Bowles" },
  { type: "quote", text: "Decide qué experiencia quieres dar, descubre qué quiere el cliente, y entrega eso más un 1%. La consistencia vale más que el gesto grandioso ocasional.", source: "Raving Fans · Blanchard y Bowles" },
  { type: "quote", text: "Johnny, un empacador de supermercado, ponía un 'pensamiento del día' en cada bolsa. Las filas en su caja se hicieron las más largas de la tienda. No necesitas permiso para dejar huella.", source: "The Simple Truths of Service · Blanchard y Glanz" },
  { type: "quote", text: "El servicio memorable rara vez cuesta dinero — cuesta intención. Una atención pequeña, hecha con constancia, se convierte en la razón por la que el cliente regresa.", source: "The Simple Truths of Service · Blanchard y Glanz" },
  { type: "quote", text: "Fred era un cartero común con una ruta común — y la convirtió en servicio extraordinario. No existe trabajo ordinario: solo maneras ordinarias de hacerlo.", source: "The Fred Factor · Mark Sanborn" },
  { type: "quote", text: "Todos los días puedes reinventarte: crear valor sin gastar dinero, construir relaciones y hacer de lo rutinario algo personal. Eso es ser un Fred.", source: "The Fred Factor · Mark Sanborn" },
  { type: "quote", text: "En el mercado de pescado de Pike Place aprendieron que aunque no elijas el trabajo del día, siempre eliges tu actitud. Y tu actitud es contagiosa para toda la mesa.", source: "Fish! · Stephen C. Lundin" },
  { type: "quote", text: "Estar presente es el regalo más raro del servicio: cuando atiendes una mesa, esa mesa es la única que existe.", source: "Fish! · Stephen C. Lundin" },
  { type: "quote", text: "El hotel Magic Castle es leyenda por una alberca pequeña y un teléfono rojo que sirve paletas heladas gratis. La gente no recuerda promedios — recuerda picos. Crea un pico por mesa.", source: "The Power of Moments · Chip y Dan Heath" },
  { type: "quote", text: "Los comensales juzgan la experiencia por su mejor momento y por el final. Cuida la despedida tanto como la bienvenida — es lo último que se llevan.", source: "The Power of Moments · Chip y Dan Heath" },
];

function dayOfYearIndex(arrayLen: number): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const day = Math.floor(diff / oneDay);
  return day % arrayLen;
}

function ProgressBar({ value, max = 100, className = "" }: { value: number; max?: number; className?: string }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div
      className={`overflow-hidden rounded-full ${className}`}
      style={{ height: "5px", background: "rgba(255,255,255,0.08)" }}
    >
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{
          width: `${pct}%`,
          background: "linear-gradient(90deg, #B8924F 0%, #D4B074 50%, #C9A66B 100%)",
        }}
      />
    </div>
  );
}

function LevelBadge({ level, levelName }: { level: number; levelName: string }) {
  return (
    <span
      style={{
        fontSize: "9px",
        fontWeight: 500,
        padding: "3px 8px",
        borderRadius: "9999px",
        background: "rgba(201,166,107,0.10)",
        color: GOLD,
        border: "1px solid rgba(201,166,107,0.25)",
        letterSpacing: "0.02em",
        whiteSpace: "nowrap",
      }}
    >
      Nivel {level} · {levelName}
    </span>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "ahora";
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? "hace 1 día" : `hace ${days} días`;
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? "hace 1 semana" : `hace ${weeks} semanas`;
}

const ACTIVITY_LAST_SEEN_KEY = "activity_last_seen";

export default function HomePage() {
  const { user, isAdmin, setToken } = useAuth();
  const { resources } = useContent();
  const { data: progress } = useGetMyProgress();
  const { data: leaderboard } = useGetLeaderboard();
  const { data: activity } = useGetRecentActivity();
  const [, setLocation] = useLocation();
  const [showActivity, setShowActivity] = useState(false);
  const [activityLastSeen, setActivityLastSeen] = useState<string>(
    () => localStorage.getItem(ACTIVITY_LAST_SEEN_KEY) ?? "",
  );
  const [factIdx, setFactIdx] = useState(() => dayOfYearIndex(DAILY_FACTS.length));
  const [factSpinning, setFactSpinning] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [adminUser, setAdminUser] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);

  const adminLoginMutation = useLogin();

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    adminLoginMutation.mutate(
      { data: { username: adminUser.trim(), password: adminPass } },
      {
        onSuccess: (data) => {
          if (data.user.role !== "admin") {
            setAdminError("Esta cuenta no tiene permisos de administrador.");
            return;
          }
          setToken(data.token);
          setAdminUser("");
          setAdminPass("");
          setAdminOpen(false);
          setLocation("/admin");
        },
        onError: () => {
          setAdminError("Usuario o contraseña incorrectos.");
        },
      },
    );
  };

  // Video lessons progress: count resources whose link is a YouTube/Vimeo video
  // and intersect with the user's completedResources set.
  const videoResourceIds = resources
    .filter((r) => isVideoLink(r.link))
    .map((r) => r.id);
  const totalVideos = videoResourceIds.length;
  const completedResourceSet = new Set(progress?.completedResources ?? []);
  const completedVideos = videoResourceIds.filter((id) => completedResourceSet.has(id)).length;
  const videoCompletionPct = totalVideos > 0
    ? Math.min(100, Math.round((completedVideos / totalVideos) * 100))
    : 0;

  // Lecturas progress: static curated article ids from the Biblioteca de Lecturas,
  // intersected with the user's completedResources set.
  const totalLecturas = READING_ARTICLE_IDS.length;
  const completedLecturas = READING_ARTICLE_IDS.filter((id) => completedResourceSet.has(id)).length;
  const lecturaCompletionPct = totalLecturas > 0
    ? Math.min(100, Math.round((completedLecturas / totalLecturas) * 100))
    : 0;

  const todayFact = DAILY_FACTS[factIdx];

  const nextFact = () => {
    setFactSpinning(true);
    setTimeout(() => setFactSpinning(false), 450);
    setFactIdx(i => (i + 1) % DAILY_FACTS.length);
  };

  const initials = (user?.name ?? "?")
    .split(" ")
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const myEntry = leaderboard?.find((e) => e.name === user?.name);

  const hasUnreadActivity = Boolean(
    activity && activity.length > 0 && activity[0].timestamp > activityLastSeen,
  );

  const openActivity = () => {
    setShowActivity(true);
    const newest = activity && activity.length > 0 ? activity[0].timestamp : new Date().toISOString();
    localStorage.setItem(ACTIVITY_LAST_SEEN_KEY, newest);
    setActivityLastSeen(newest);
  };

  return (
    <div
      style={{
        background: "linear-gradient(180deg, #0D1B2A 0%, #081019 100%)",
        minHeight: "100%",
      }}
    >
      <div style={{ padding: "12px 14px 90px" }}>
        {/* Top action row — bell + avatar */}
        <div
          className="flex items-center justify-end"
          style={{ gap: "10px", marginBottom: "8px" }}
        >
          <button
            type="button"
            onClick={openActivity}
            aria-label="Actividad del equipo"
            title="Actividad del equipo"
            data-testid="button-notifications"
            style={{
              position: "relative",
              width: "34px",
              height: "34px",
              borderRadius: "9999px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: hasUnreadActivity ? GOLD : TEXT_MUTED,
              background: "rgba(8,12,20,0.55)",
              border: hasUnreadActivity
                ? "1px solid rgba(201,166,107,0.45)"
                : "1px solid rgba(201,166,107,0.18)",
            }}
          >
            <Bell size={15} strokeWidth={1.6} />
            {hasUnreadActivity && (
              <span
                data-testid="badge-activity-unread"
                style={{
                  position: "absolute",
                  top: "6px",
                  right: "7px",
                  width: "7px",
                  height: "7px",
                  borderRadius: "9999px",
                  background: GOLD,
                  border: "1px solid #081019",
                }}
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => setLocation("/perfil")}
            aria-label="Mi perfil"
            title="Mi perfil"
            data-testid="button-profile"
            style={{
              width: "34px",
              height: "34px",
              borderRadius: "9999px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: GOLD,
              background: "rgba(8,12,20,0.85)",
              border: "1px solid rgba(201,166,107,0.55)",
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.04em",
            }}
          >
            {initials}
          </button>
        </div>

        {/* Brand mark — centered, prominent */}
        <header
          className="flex items-center justify-center"
          style={{ marginBottom: "20px", paddingTop: "4px" }}
        >
          <img
            src={sommaLogo}
            alt="Somma · Academia de Servicio"
            style={{
              height: "92px",
              width: "auto",
              objectFit: "contain",
              filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.35))",
            }}
            data-testid="header-logo"
          />
        </header>

        {/* Welcome */}
        <div style={{ marginBottom: "16px" }}>
          <p
            style={{
              fontSize: "11px",
              color: TEXT_MUTED,
              marginBottom: "2px",
              letterSpacing: "0.02em",
            }}
          >
            Bienvenido
          </p>
          <h1
            className="font-serif"
            style={{
              fontSize: "20px",
              color: TEXT_PRIMARY,
              lineHeight: 1.15,
              letterSpacing: "-0.01em",
            }}
            data-testid="text-user-name"
          >
            {user?.name}
          </h1>
        </div>

        {/* Mi Progreso */}
        <PremiumCard>
          <h2
            className="font-serif"
            style={{ fontSize: "14px", color: TEXT_PRIMARY, marginBottom: "12px" }}
          >
            Mi Progreso
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div>
              <div className="flex items-center justify-between" style={{ marginBottom: "6px" }}>
                <div className="flex items-center gap-2">
                  <Wine size={13} style={{ color: GOLD }} />
                  <span style={{ fontSize: "12px", color: TEXT_PRIMARY }}>Vinos</span>
                </div>
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: "12px", fontWeight: 600, color: TEXT_PRIMARY }}>
                    {progress?.wine.completionPct ?? 0}%
                  </span>
                  {progress && <LevelBadge level={progress.wine.level} levelName={progress.wine.levelName} />}
                </div>
              </div>
              <ProgressBar value={progress?.wine.completionPct ?? 0} />
            </div>
            <div>
              <div className="flex items-center justify-between" style={{ marginBottom: "6px" }}>
                <div className="flex items-center gap-2">
                  <BookOpen size={13} style={{ color: GOLD }} />
                  <span style={{ fontSize: "12px", color: TEXT_PRIMARY }}>Servicio</span>
                </div>
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: "12px", fontWeight: 600, color: TEXT_PRIMARY }}>
                    {progress?.service.completionPct ?? 0}%
                  </span>
                  {progress && <LevelBadge level={progress.service.level} levelName={progress.service.levelName} />}
                </div>
              </div>
              <ProgressBar value={progress?.service.completionPct ?? 0} />
            </div>
            {totalVideos > 0 && (
              <div data-testid="progress-videos">
                <div className="flex items-center justify-between" style={{ marginBottom: "6px" }}>
                  <div className="flex items-center gap-2">
                    <PlayCircle size={13} style={{ color: GOLD }} />
                    <span style={{ fontSize: "12px", color: TEXT_PRIMARY }}>Videos</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span style={{ fontSize: "10px", color: TEXT_MUTED }}>
                      {completedVideos}/{totalVideos}
                    </span>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: TEXT_PRIMARY }}>
                      {videoCompletionPct}%
                    </span>
                  </div>
                </div>
                <ProgressBar value={videoCompletionPct} />
              </div>
            )}
            {totalLecturas > 0 && (
              <div data-testid="progress-lecturas">
                <div className="flex items-center justify-between" style={{ marginBottom: "6px" }}>
                  <div className="flex items-center gap-2">
                    <BookOpen size={13} style={{ color: GOLD }} />
                    <span style={{ fontSize: "12px", color: TEXT_PRIMARY }}>Lecturas</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span style={{ fontSize: "10px", color: TEXT_MUTED }}>
                      {completedLecturas}/{totalLecturas}
                    </span>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: TEXT_PRIMARY }}>
                      {lecturaCompletionPct}%
                    </span>
                  </div>
                </div>
                <ProgressBar value={lecturaCompletionPct} />
              </div>
            )}
          </div>

          {/* ── Practice stats row: Quiz / Prácticas / Flashcards ── */}
          <div
            style={{
              borderTop: "1px solid rgba(201,166,107,0.12)",
              marginTop: "14px",
              paddingTop: "12px",
              display: "flex",
              gap: "8px",
            }}
          >
            <StatTile
              data-testid="stat-quiz"
              icon={<Star size={16} strokeWidth={1.6} />}
              value={(() => {
                if (!progress) return "0%";
                // Aggregate quiz proficiency: each section's quizAverage is
                // already averaged over ALL of that section's quizzes
                // (unattempted = 0), so the tile shows the mean of both.
                const w = progress.wine.quizAverage ?? 0;
                const s = progress.service.quizAverage ?? 0;
                return `${Math.round((w + s) / 2)}%`;
              })()}
              label="Quiz"
            />
            <StatTile
              data-testid="stat-practicas"
              icon={<ClipboardCheck size={16} strokeWidth={1.6} />}
              value={`${progress ? progress.practicalSessions.length : 0}/${TOTAL_PRACTICAL_SESSIONS}`}
              label="Prácticas"
            />
            <StatTile
              data-testid="stat-flashcards"
              icon={<Brain size={16} strokeWidth={1.6} />}
              value={progress?.flashcardCount ?? 0}
              label="Flashcards"
            />
          </div>
        </PremiumCard>

        {/* Nivel del Equipo */}
        {leaderboard && leaderboard.length > 0 && (() => {
          const totalMembers = leaderboard.length;
          const activeMembers = leaderboard.filter(e => e.score > 0).length;

          // Composite score (40% lessons + 30% quiz + 30% practicals) — same formula as the server
          const teamScoreAvg = Math.round(leaderboard.reduce((s, e) => s + e.score, 0) / totalMembers);

          // Team quiz average over ALL members (members with no attempts
          // count as 0), consistent with the aggregate quiz semantics.
          const teamQuizAvg = Math.round(
            leaderboard.reduce((s, e) => s + e.bestQuizScore, 0) / totalMembers
          );
          const wineAvg = Math.round(leaderboard.reduce((s, e) => s + e.wineProgress, 0) / totalMembers);
          const serviceAvg = Math.round(leaderboard.reduce((s, e) => s + e.serviceProgress, 0) / totalMembers);
          const practicalsAvg = Math.round(
            leaderboard.reduce((s, e) => s + (e.practicalsDone / 12) * 100, 0) / totalMembers
          );

          const teamLevelName = teamScoreAvg >= 80 ? "Sommelier" : teamScoreAvg >= 60 ? "Avanzado" : teamScoreAvg >= 40 ? "Intermedio" : teamScoreAvg >= 20 ? "En Formación" : "Iniciando";

          return (
            <PremiumCard data-testid="card-team-progress">
              <div className="flex items-center justify-between" style={{ marginBottom: "12px" }}>
                <h2 className="font-serif" style={{ fontSize: "14px", color: TEXT_PRIMARY }}>
                  Nivel del Equipo
                </h2>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    padding: "3px 8px",
                    borderRadius: "9999px",
                    background: "rgba(201,166,107,0.12)",
                    color: GOLD,
                    border: "1px solid rgba(201,166,107,0.28)",
                    letterSpacing: "0.06em",
                  }}
                >
                  {teamLevelName}
                </span>
              </div>

              {/* Main composite progress bar */}
              <div style={{ marginBottom: "10px" }}>
                <div className="flex items-center justify-between" style={{ marginBottom: "5px" }}>
                  <span style={{ fontSize: "11px", color: TEXT_MUTED }}>Capacitación integral</span>
                  <span style={{ fontSize: "12px", fontWeight: 600, color: TEXT_PRIMARY }}>{teamScoreAvg}%</span>
                </div>
                <div style={{ height: "6px", borderRadius: "9999px", background: "rgba(201,166,107,0.12)", overflow: "hidden" }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${teamScoreAvg}%`,
                      borderRadius: "9999px",
                      background: `linear-gradient(90deg, ${GOLD}99, ${GOLD})`,
                      transition: "width 0.6s ease",
                    }}
                  />
                </div>
              </div>

              {/* Section mini-bars — 3 columns */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginBottom: "10px" }}>
                <div>
                  <div className="flex items-center justify-between" style={{ marginBottom: "3px" }}>
                    <div className="flex items-center gap-1">
                      <Wine size={10} style={{ color: GOLD, opacity: 0.7 }} />
                      <span style={{ fontSize: "9px", color: TEXT_MUTED }}>Vinos</span>
                    </div>
                    <span style={{ fontSize: "9px", fontWeight: 600, color: TEXT_PRIMARY }}>{wineAvg}%</span>
                  </div>
                  <div style={{ height: "4px", borderRadius: "9999px", background: "rgba(201,166,107,0.10)", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${wineAvg}%`, borderRadius: "9999px", background: GOLD, opacity: 0.65 }} />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between" style={{ marginBottom: "3px" }}>
                    <div className="flex items-center gap-1">
                      <BookOpen size={10} style={{ color: GOLD, opacity: 0.7 }} />
                      <span style={{ fontSize: "9px", color: TEXT_MUTED }}>Servicio</span>
                    </div>
                    <span style={{ fontSize: "9px", fontWeight: 600, color: TEXT_PRIMARY }}>{serviceAvg}%</span>
                  </div>
                  <div style={{ height: "4px", borderRadius: "9999px", background: "rgba(201,166,107,0.10)", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${serviceAvg}%`, borderRadius: "9999px", background: GOLD, opacity: 0.65 }} />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between" style={{ marginBottom: "3px" }}>
                    <div className="flex items-center gap-1">
                      <ClipboardCheck size={10} style={{ color: GOLD, opacity: 0.7 }} />
                      <span style={{ fontSize: "9px", color: TEXT_MUTED }}>Presenciales</span>
                    </div>
                    <span style={{ fontSize: "9px", fontWeight: 600, color: TEXT_PRIMARY }}>{practicalsAvg}%</span>
                  </div>
                  <div style={{ height: "4px", borderRadius: "9999px", background: "rgba(201,166,107,0.10)", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${practicalsAvg}%`, borderRadius: "9999px", background: GOLD, opacity: 0.65 }} />
                  </div>
                </div>
              </div>

              {/* Footer stats */}
              <div className="flex items-center justify-between" style={{ paddingTop: "8px", borderTop: "1px solid rgba(201,166,107,0.12)" }}>
                <div className="flex items-center gap-1">
                  <Star size={11} style={{ color: GOLD, opacity: 0.8 }} />
                  <span style={{ fontSize: "10px", color: TEXT_MUTED }}>
                    Quiz promedio: <span style={{ color: TEXT_PRIMARY, fontWeight: 600 }}>{teamQuizAvg > 0 ? `${teamQuizAvg}%` : "—"}</span>
                  </span>
                </div>
                <span style={{ fontSize: "10px", color: TEXT_MUTED }}>
                  {activeMembers}/{totalMembers} miembros activos
                </span>
              </div>
            </PremiumCard>
          );
        })()}

        {/* Tabla de Honor */}
        {leaderboard && leaderboard.length > 0 && (() => {
          const leader = leaderboard[0];
          const topQuiz = [...leaderboard].sort((a, b) => b.bestQuizScore - a.bestQuizScore)[0];
          const topPractical = [...leaderboard].sort((a, b) => b.practicalsDone - a.practicalsDone)[0];

          const rankIcon = (rank: number) => {
            if (rank === 1) return <Trophy size={13} style={{ color: GOLD }} />;
            if (rank === 2) return <Medal size={13} style={{ color: TEXT_MUTED }} />;
            if (rank === 3) return <Medal size={13} style={{ color: GOLD, opacity: 0.65 }} />;
            return <span style={{ fontSize: "11px", color: TEXT_MUTED, fontWeight: 600 }}>#{rank}</span>;
          };

          return (
            <PremiumCard>
              <div className="flex items-center justify-between" style={{ marginBottom: "12px" }}>
                <h2 className="font-serif" style={{ fontSize: "14px", color: TEXT_PRIMARY }}>
                  Tabla de Honor
                </h2>
                {myEntry && (
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 500,
                      padding: "3px 8px",
                      borderRadius: "9999px",
                      background: "rgba(201,166,107,0.10)",
                      color: GOLD,
                      border: "1px solid rgba(201,166,107,0.25)",
                    }}
                  >
                    Tu posición: #{myEntry.rank}
                  </span>
                )}
              </div>

              {/* Top 3 highlight tiles */}
              <div className="grid grid-cols-3" style={{ gap: "8px", marginBottom: "14px" }}>
                <div
                  style={{
                    padding: "10px 8px",
                    borderRadius: "12px",
                    border: "1px solid rgba(201,166,107,0.45)",
                    background: "rgba(201,166,107,0.08)",
                    textAlign: "center",
                  }}
                  data-testid="card-most-advanced"
                >
                  <Trophy size={14} style={{ color: GOLD, margin: "0 auto 4px" }} />
                  <p style={{ fontSize: "9px", fontWeight: 600, color: GOLD, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "3px" }}>
                    Más Avanzado
                  </p>
                  <p style={{ fontSize: "12px", color: TEXT_PRIMARY, fontWeight: 500 }} className="truncate">
                    {leader.name.split(" ")[0]}
                  </p>
                  <p style={{ fontSize: "10px", color: TEXT_MUTED, marginTop: "2px" }}>
                    {leader.overallProgress}%
                  </p>
                </div>
                <div
                  style={{
                    padding: "10px 8px",
                    borderRadius: "12px",
                    border: "1px solid rgba(201,166,107,0.20)",
                    background: "rgba(8,12,20,0.55)",
                    textAlign: "center",
                  }}
                  data-testid="card-best-quiz"
                >
                  <Star size={14} style={{ color: GOLD, margin: "0 auto 4px" }} />
                  <p style={{ fontSize: "9px", fontWeight: 600, color: TEXT_MUTED, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "3px" }}>
                    Mejor Quiz
                  </p>
                  <p style={{ fontSize: "12px", color: TEXT_PRIMARY, fontWeight: 500 }} className="truncate">
                    {topQuiz.name.split(" ")[0]}
                  </p>
                  <p style={{ fontSize: "10px", color: TEXT_MUTED, marginTop: "2px" }}>
                    {topQuiz.bestQuizScore > 0 ? `${topQuiz.bestQuizScore}%` : "—"}
                  </p>
                </div>
                <div
                  style={{
                    padding: "10px 8px",
                    borderRadius: "12px",
                    border: "1px solid rgba(201,166,107,0.20)",
                    background: "rgba(8,12,20,0.55)",
                    textAlign: "center",
                  }}
                  data-testid="card-presenciales"
                >
                  <ClipboardCheck size={14} style={{ color: GOLD, margin: "0 auto 4px" }} />
                  <p style={{ fontSize: "9px", fontWeight: 600, color: TEXT_MUTED, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "3px" }}>
                    Presenciales
                  </p>
                  <p style={{ fontSize: "12px", color: TEXT_PRIMARY, fontWeight: 500 }} className="truncate">
                    {topPractical.name.split(" ")[0]}
                  </p>
                  <p style={{ fontSize: "10px", color: TEXT_MUTED, marginTop: "2px" }}>
                    {topPractical.practicalsDone}/12
                  </p>
                </div>
              </div>

              {/* Ranked list */}
              <div>
                {leaderboard.map((entry, idx) => {
                  const isMe = entry.name === user?.name;
                  const maxScore = leaderboard[0].score || 1;
                  return (
                    <div
                      key={entry.userId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "10px 0",
                        borderBottom:
                          idx < leaderboard.length - 1
                            ? "1px solid rgba(255,255,255,0.05)"
                            : "none",
                      }}
                    >
                      <div style={{ width: "20px", display: "flex", justifyContent: "center", flexShrink: 0 }}>
                        {rankIcon(entry.rank)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="flex items-center gap-1.5" style={{ marginBottom: "5px" }}>
                          <p
                            className="truncate"
                            style={{
                              fontSize: "12px",
                              fontWeight: 500,
                              color: isMe ? GOLD : TEXT_PRIMARY,
                            }}
                          >
                            {entry.name.split(" ")[0]}
                            {isMe ? " (tú)" : ""}
                          </p>
                          {entry.certified && (
                            <Award size={10} style={{ color: GOLD, flexShrink: 0 }} />
                          )}
                        </div>
                        <div
                          style={{
                            height: "3px",
                            background: "rgba(255,255,255,0.06)",
                            borderRadius: "9999px",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            className="transition-all duration-700"
                            style={{
                              height: "100%",
                              borderRadius: "9999px",
                              width: `${Math.max(4, (entry.score / maxScore) * 100)}%`,
                              background: isMe || entry.rank === 1 ? GOLD : "rgba(247,245,242,0.30)",
                            }}
                          />
                        </div>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <p style={{ fontSize: "12px", fontWeight: 600, color: TEXT_PRIMARY }}>
                          {Math.round(entry.score)}
                        </p>
                        <p style={{ fontSize: "9px", color: TEXT_MUTED }}>pts</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p style={{ fontSize: "9px", color: TEXT_FAINT, marginTop: "10px", textAlign: "center" }}>
                Puntos: 40% avance · 30% quizzes · 30% presenciales
              </p>
            </PremiumCard>
          );
        })()}

        {/* Certification badge */}
        {progress?.certifiedAt && (() => {
          const certDate = new Date(progress.certifiedAt);
          const monthsSince = (Date.now() - certDate.getTime()) / (1000 * 60 * 60 * 24 * 30);
          const needsRefresher = monthsSince >= 6;
          return (
            <PremiumCard
              data-testid="card-certification"
              style={
                needsRefresher
                  ? { border: "1px solid rgba(201,166,107,0.55)", background: "rgba(201,166,107,0.08)" }
                  : { border: "1px solid rgba(201,166,107,0.45)" }
              }
            >
              <div className="flex items-start" style={{ gap: "12px" }}>
                <div
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "9999px",
                    background: "rgba(201,166,107,0.10)",
                    border: "1px solid rgba(201,166,107,0.40)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Award size={20} style={{ color: GOLD }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: "9px", color: GOLD, fontWeight: 600, letterSpacing: "0.20em", textTransform: "uppercase", marginBottom: "3px" }}>
                    Certificado Somma
                  </p>
                  <p className="font-serif" style={{ fontSize: "14px", color: TEXT_PRIMARY }}>
                    {user?.name}
                  </p>
                  <p style={{ fontSize: "11px", color: TEXT_MUTED, marginTop: "2px" }}>
                    Certificado el {certDate.toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })}
                  </p>
                </div>
              </div>

              {needsRefresher ? (
                <div style={{ marginTop: "14px", paddingTop: "14px", borderTop: "1px solid rgba(201,166,107,0.40)" }}>
                  <div className="flex items-start" style={{ gap: "8px", marginBottom: "12px" }}>
                    <Clock size={14} style={{ color: GOLD, flexShrink: 0, marginTop: "2px" }} />
                    <p style={{ fontSize: "11px", color: GOLD, lineHeight: 1.45, fontWeight: 500 }}>
                      Han pasado más de 6 meses desde tu certificación. Es momento de tu Refresher para confirmar que sigues al nivel.
                    </p>
                  </div>
                  <Link href="/practice">
                    <button
                      style={{
                        width: "100%",
                        padding: "11px 0",
                        borderRadius: "10px",
                        fontSize: "12px",
                        fontWeight: 600,
                        letterSpacing: "0.04em",
                        color: "#0D1B2A",
                        background: "linear-gradient(180deg, #D4B074 0%, #C9A66B 100%)",
                        boxShadow: "0 4px 12px rgba(201,166,107,0.25), inset 0 1px 0 rgba(255,255,255,0.25)",
                      }}
                    >
                      Tomar Refresher de 6 Meses
                    </button>
                  </Link>
                </div>
              ) : (
                <div className="flex" style={{ gap: "8px", marginTop: "12px" }}>
                  <div style={{ flex: 1, padding: "8px", borderRadius: "10px", background: "rgba(201,166,107,0.08)", textAlign: "center" }}>
                    <p style={{ fontSize: "10px", color: TEXT_MUTED }}>Vinos</p>
                    <p style={{ fontSize: "13px", color: TEXT_PRIMARY, fontWeight: 600 }}>{progress.wine.completionPct}%</p>
                  </div>
                  <div style={{ flex: 1, padding: "8px", borderRadius: "10px", background: "rgba(201,166,107,0.08)", textAlign: "center" }}>
                    <p style={{ fontSize: "10px", color: TEXT_MUTED }}>Servicio</p>
                    <p style={{ fontSize: "13px", color: TEXT_PRIMARY, fontWeight: 600 }}>{progress.service.completionPct}%</p>
                  </div>
                  <div style={{ flex: 1, padding: "8px", borderRadius: "10px", background: "rgba(201,166,107,0.08)", textAlign: "center" }}>
                    <p style={{ fontSize: "10px", color: TEXT_MUTED }}>Quiz</p>
                    <p style={{ fontSize: "13px", color: TEXT_PRIMARY, fontWeight: 600 }}>
                      {Math.round(((progress.wine.quizAverage ?? 0) + (progress.service.quizAverage ?? 0)) / 2)}%
                    </p>
                  </div>
                </div>
              )}
            </PremiumCard>
          );
        })()}

        {/* Dato del Día */}
        {todayFact && (
          <PremiumCard data-testid="card-dato-del-dia">
            <div className="flex items-center justify-between" style={{ marginBottom: "8px" }}>
              <p style={{ fontSize: "10px", color: TEXT_MUTED, letterSpacing: "0.14em", textTransform: "uppercase" }}>
                {todayFact.type === "quote" ? "Reflexión del Día" : "¿Sabías esto?"}
              </p>
              <button
                onClick={nextFact}
                data-testid="button-next-fact"
                aria-label="Otro dato"
                title="Ver otro dato"
                style={{
                  width: "26px",
                  height: "26px",
                  borderRadius: "9999px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: TEXT_MUTED,
                  background: "transparent",
                  border: "1px solid rgba(201,166,107,0.18)",
                }}
              >
                <RefreshCw size={12} className={factSpinning ? "animate-spin" : ""} />
              </button>
            </div>
            <p
              className={todayFact.type === "quote" ? "font-serif italic" : ""}
              style={{
                fontSize: todayFact.type === "quote" ? "14px" : "13px",
                color: TEXT_PRIMARY,
                lineHeight: 1.55,
              }}
            >
              {todayFact.type === "quote" ? `"${todayFact.text}"` : todayFact.text}
            </p>
            {todayFact.source && (
              <p style={{ fontSize: "10px", color: GOLD, marginTop: "8px", letterSpacing: "0.02em" }}>
                — {todayFact.source}
              </p>
            )}
            <p style={{ fontSize: "9px", color: TEXT_FAINT, marginTop: "8px", textAlign: "right" }}>
              {factIdx + 1} / {DAILY_FACTS.length}
            </p>
          </PremiumCard>
        )}

        {/* Cómo Funciona */}
        <PremiumCard style={{ padding: 0, overflow: "hidden" }}>
          <button
            onClick={() => setShowHowItWorks((v) => !v)}
            aria-expanded={showHowItWorks}
            aria-controls="how-it-works-panel"
            className="flex items-center justify-between"
            style={{ width: "100%", padding: "12px 14px", textAlign: "left", background: "transparent" }}
            data-testid="button-how-it-works"
          >
            <div className="flex items-center" style={{ gap: "10px" }}>
              <Info size={14} style={{ color: TEXT_MUTED }} />
              <span style={{ fontSize: "13px", color: TEXT_PRIMARY, fontWeight: 500 }}>
                ¿Cómo funciona este sistema?
              </span>
            </div>
            <ChevronRight
              size={15}
              style={{
                color: TEXT_MUTED,
                transform: showHowItWorks ? "rotate(90deg)" : "none",
                transition: "transform 0.2s",
              }}
            />
          </button>

          {showHowItWorks && (
            <div id="how-it-works-panel" style={{ padding: "12px 14px 14px", borderTop: "1px solid rgba(201,166,107,0.16)" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {[
                  { section: "Vinos", desc: "Tu programa de formación: empieza con la historia de Dos Búhos y sigue con fundamentos, cata, servicio, maridaje y venta. Al final encuentras la guía de nuestros vinos." },
                  { section: "Aprender", desc: "Videos de capacitación y una biblioteca de artículos seleccionados por tema para seguir creciendo." },
                  { section: "Servicio", desc: "El protocolo en mesa, cómo manejar conflictos y cómo vender sin presionar. Igual de importante que saber de vino." },
                  { section: "Maridajes", desc: "Una guía rápida de referencia: busca el platillo y descubre qué vino recomendar." },
                  { section: "Práctica", desc: "Flashcards, quizzes, guiones de venta y la guía de bolsillo. Para repasar antes del turno o cuando tienes un momento libre." },
                ].map((item) => (
                  <div key={item.section} className="flex" style={{ gap: "12px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 600, color: GOLD, width: "60px", flexShrink: 0, paddingTop: "1px" }}>
                      {item.section}
                    </span>
                    <p style={{ fontSize: "11px", color: TEXT_MUTED, lineHeight: 1.5, flex: 1 }}>
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                <p style={{ fontSize: "11px", color: TEXT_MUTED, lineHeight: 1.5 }}>
                  Tu avance se guarda automáticamente. El sistema recuerda exactamente dónde quedaste.
                </p>
              </div>
            </div>
          )}
        </PremiumCard>

        {/* Acceso Administrador */}
        <div style={{ marginTop: "20px" }}>
          {isAdmin ? (
            <Link href="/admin">
              <button
                className="flex items-center justify-between"
                style={{
                  width: "100%",
                  padding: "11px 14px",
                  borderRadius: "12px",
                  background: "rgba(8,12,20,0.55)",
                  border: "1px solid rgba(201,166,107,0.20)",
                }}
                data-testid="button-admin-panel"
              >
                <div className="flex items-center" style={{ gap: "8px" }}>
                  <Shield size={13} style={{ color: GOLD }} />
                  <span style={{ fontSize: "11px", color: TEXT_MUTED }}>Panel de administración</span>
                </div>
                <ChevronRight size={13} style={{ color: TEXT_MUTED }} />
              </button>
            </Link>
          ) : !adminOpen ? (
            <button
              onClick={() => setAdminOpen(true)}
              data-testid="button-show-admin-login"
              style={{
                width: "100%",
                padding: "8px 0",
                fontSize: "11px",
                color: TEXT_FAINT,
                textAlign: "center",
                background: "transparent",
              }}
            >
              Acceso administrador
            </button>
          ) : (
            <PremiumCard>
              <form onSubmit={handleAdminLogin} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div className="flex items-center justify-between" style={{ marginBottom: "2px" }}>
                  <p style={{ fontSize: "10px", color: TEXT_MUTED, letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 600 }}>
                    Acceso administrador
                  </p>
                  <button
                    type="button"
                    onClick={() => { setAdminOpen(false); setAdminError(null); }}
                    style={{ fontSize: "11px", color: TEXT_MUTED, background: "transparent" }}
                    data-testid="button-cancel-admin-login"
                  >
                    Cerrar
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Usuario"
                  value={adminUser}
                  onChange={(e) => setAdminUser(e.target.value)}
                  autoComplete="username"
                  className="admin-input"
                  data-testid="input-admin-user"
                />
                <input
                  type="password"
                  placeholder="Contraseña"
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                  autoComplete="current-password"
                  className="admin-input"
                  data-testid="input-admin-pass"
                />
                {adminError && (
                  <p style={{ fontSize: "11px", color: "#E5734A" }} data-testid="text-admin-error">
                    {adminError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={adminLoginMutation.isPending || !adminUser || !adminPass}
                  style={{
                    width: "100%",
                    padding: "9px 0",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#0D1B2A",
                    background: "linear-gradient(180deg, #D4B074 0%, #C9A66B 100%)",
                    borderRadius: "8px",
                    opacity: adminLoginMutation.isPending || !adminUser || !adminPass ? 0.5 : 1,
                    transition: "opacity 0.2s",
                  }}
                  data-testid="button-admin-login"
                >
                  {adminLoginMutation.isPending ? "Verificando…" : "Entrar al panel"}
                </button>
                <p style={{ fontSize: "10px", color: TEXT_FAINT, textAlign: "center", paddingTop: "2px" }}>
                  Cambiar a la cuenta admin cerrará tu sesión actual.
                </p>
              </form>
            </PremiumCard>
          )}
        </div>
      </div>

      {/* Team activity bottom sheet */}
      {showActivity && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 60 }}
          role="dialog"
          aria-modal="true"
          aria-label="Actividad del equipo"
        >
          <div
            onClick={() => setShowActivity(false)}
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(4,7,12,0.62)",
              backdropFilter: "blur(2px)",
            }}
            data-testid="activity-backdrop"
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              maxHeight: "70dvh",
              display: "flex",
              flexDirection: "column",
              background: "linear-gradient(180deg, #0F1E30 0%, #0A1421 100%)",
              borderTop: "1px solid rgba(201,166,107,0.30)",
              borderRadius: "18px 18px 0 0",
              padding: "14px 16px calc(14px + env(safe-area-inset-bottom))",
            }}
            data-testid="activity-panel"
          >
            <div className="flex items-center" style={{ gap: "8px", marginBottom: "10px" }}>
              <Bell size={14} style={{ color: GOLD }} />
              <h2 className="font-serif" style={{ fontSize: "15px", color: TEXT_PRIMARY, flex: 1 }}>
                Actividad del equipo
              </h2>
              <button
                type="button"
                onClick={() => setShowActivity(false)}
                style={{ fontSize: "11px", color: TEXT_MUTED, background: "transparent", padding: "4px 6px" }}
                data-testid="button-close-activity"
              >
                Cerrar
              </button>
            </div>
            <div style={{ overflowY: "auto", minHeight: 0 }}>
              {activity && activity.length > 0 ? (
                activity.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "10px",
                      padding: "10px 0",
                      borderBottom:
                        idx < activity.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none",
                    }}
                    data-testid={`activity-item-${item.id}`}
                  >
                    <span
                      style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "9999px",
                        background: GOLD,
                        opacity: 0.7,
                        marginTop: "6px",
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: "12px", color: TEXT_PRIMARY, lineHeight: 1.45 }}>
                        <span style={{ fontWeight: 600, color: item.userName === user?.name ? GOLD : TEXT_PRIMARY }}>
                          {item.userName === user?.name ? "Tú" : item.userName.split(" ")[0]}
                        </span>{" "}
                        {item.message}
                      </p>
                      <p style={{ fontSize: "10px", color: TEXT_FAINT, marginTop: "2px" }}>
                        {timeAgo(item.timestamp)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p
                  style={{ fontSize: "12px", color: TEXT_MUTED, textAlign: "center", padding: "24px 0" }}
                  data-testid="text-activity-empty"
                >
                  Aún no hay actividad del equipo. ¡Sé el primero en completar una lección!
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
