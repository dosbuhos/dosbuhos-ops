import { useState, useEffect } from "react";
import { useContent } from "@/hooks/useContent";
import {
  useGetMyProgress,
  useCompleteResource,
  useUncompleteResource,
  getGetMyProgressQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  ExternalLink,
  Play,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  BookOpen,
  BookMarked,

} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import WineGuide, { WINES } from "@/components/WineGuide";
import ogImagesRaw from "@/data/og-images.json";

const OG_IMAGES = ogImagesRaw as Record<string, string | null>;

/* ── Types ──────────────────────────────────────────────────────────────── */

type ResourceItem = {
  id: string;
  title: string;
  category?: string;
  link?: string;
  duration?: string;
  whyWatch?: string;
  language?: string;
};

type VideoInfo =
  | { provider: "youtube"; id: string; thumbnailUrl: string; embedUrl: string }
  | { provider: "vimeo"; id: string; thumbnailUrl: string | null; embedUrl: string };

/* ── Design tokens ──────────────────────────────────────────────────────── */
const GOLD = "#C9A66B";
const TEXT_PRIMARY = "#F7F5F2";
const TEXT_MUTED = "rgba(247,245,242,0.60)";
const BORDER = "rgba(201,166,107,0.20)";
const CARD_BG = "rgba(8,12,20,0.72)";

/* ── Biblioteca de Lecturas — curated web articles ──────────────────────────
   Static curated collection. Ids are stable — they are stored in
   resource_completions, so never change an id once shipped.
   Category and in-category order are a deliberate pedagogical sequence —
   never sort alphabetically or by read time.
   The hook is a QUESTION, never a summary — do not add a synopsis,
   description, or key takeaway to the cards. */

type ReadingArticle = {
  id: string;
  title: string;
  source: string;
  link: string;
  hook: string; // always ends in a question — never replace with a summary
  readTime: number; // minutes
  language: "es" | "en";
};

type ReadingSection = {
  title: string;
  articles: ReadingArticle[];
};

const READING_SECTIONS: ReadingSection[] = [
  {
    title: "Fundamentos de la Cata",
    articles: [
      {
        id: "lectura-sommelier-vs-enologo",
        title: "¿Qué es un sommelier?",
        source: "Mariano Braga · sommelier, IWSC",
        link: "https://marianobraga.com/blog/que-es-un-sommelier/",
        hook: "Un huésped te pregunta si eres 'el sommelier' o 'el enólogo' — y no son lo mismo. ¿Sabrías explicar la diferencia en una frase?",
        readTime: 3,
        language: "es",
      },
      {
        id: "lectura-consejos-topicos-vino",
        title: "Consejos y tópicos del vino",
        source: "José Peñín · fundador, Guía Peñín",
        link: "https://guiapenin.wine/magazine-blog-jose-penin-consejos-topicos-vino",
        hook: "¿Por el pie o por el cáliz? Casi todo lo que la gente cree saber sobre cómo sostener una copa está mal — incluido lo que probablemente te enseñaron a ti.",
        readTime: 6,
        language: "es",
      },
      {
        id: "lectura-arte-cata-sensorial",
        title: "El arte de la cata: cómo desarrollar tus habilidades sensoriales",
        source: "El Regajal (bodega, Madrid)",
        link: "https://elregajal.es/el-arte-de-la-cata-de-vinos-como-desarrollar-tus-habilidades-sensoriales/",
        hook: "El olfato se entrena como un músculo. ¿Cuánto tiempo real le has dedicado al tuyo esta semana?",
        readTime: 5,
        language: "es",
      },
      {
        id: "lectura-cata-en-casa",
        title: "Cómo organizar una cata de vinos en casa: guía práctica",
        source: "Petit Celler",
        link: "https://www.petitceller.com/es/blog/vinos/como-organizar-una-cata-de-vinos-en-casa-guia-practica-para-principiantes",
        hook: "Los huéspedes que reservan una cata privada están, en el fondo, aprendiendo a ser buenos anfitriones ellos mismos. ¿Qué deberían llevarse de la experiencia?",
        readTime: 4,
        language: "es",
      },
      {
        id: "lectura-guia-penin-magazine",
        title: "Magazine / Flashes",
        source: "Guía Peñín",
        link: "https://guiapenin.wine/flashes",
        hook: "La guía de vino en español más consultada del mundo publica contenido nuevo cada semana. ¿Cuál fue la última tendencia de la que hablaron?",
        readTime: 3,
        language: "es",
      },
    ],
  },
  {
    title: "Cómo Servir el Vino",
    articles: [
      {
        id: "lectura-historia-sumiller-espanol",
        title: "Pequeña historia del sumiller español",
        source: "José Peñín · fundador, Guía Peñín",
        link: "https://guiapenin.wine/blog-jose-penin-pequena-historia-sumiller-espanol",
        hook: "Hace 50 años, ser sumiller en España era casi un oficio en extinción. ¿Qué cambió — y qué error de servicio clásico sigue repitiéndose hoy?",
        readTime: 7,
        language: "es",
      },
      {
        id: "lectura-servir-vino-correctamente",
        title: "Guía para principiantes: cómo servir vino correctamente",
        source: "En tu Copa",
        link: "https://entucopa.com/como-servir-vino-correctamente/",
        hook: "¿A qué temperatura exacta debería llegar un blanco a la mesa — y qué tan seguido se sirve más frío o más caliente de lo debido?",
        readTime: 5,
        language: "es",
      },
      {
        id: "lectura-protocolo-mesa",
        title: "¿Cómo servir el vino en una mesa? Nociones básicas de protocolo",
        source: "Vinos Cutanda",
        link: "https://www.vinoscutanda.com/blog/como-servir-el-vino-mesa-nociones-basicas-de-protocolo/",
        hook: "Un huésped detecta que la botella no está en buen estado. ¿Cuál es el protocolo — y qué no se debe decir en ese momento?",
        readTime: 4,
        language: "es",
      },
      {
        id: "lectura-como-decantar",
        title: "Guía paso a paso: ¿cómo decantar el vino?",
        source: "Copas de Vino",
        link: "https://copasdevino.store/decantadores/como-decantar-vino/",
        hook: "Nuestro Tempranillo Gran Reserva pasa tiempo en barrica antes de llegar a la copa. ¿Cuándo vale la pena decantarlo — y cuándo es puro teatro?",
        readTime: 4,
        language: "es",
      },
    ],
  },
  {
    title: "Historia del Vino: Orígenes",
    articles: [
      {
        id: "lectura-historia-sabores-vino",
        title: "Historia de los sabores del vino (I)",
        source: "José Peñín · autor, La Historia del Vino",
        link: "https://guiapenin.wine/blog-jose-penin-historia-sabores-vino-i",
        hook: "El vino que se bebía hace 3,000 años probablemente te sabría a defecto hoy. ¿Qué cambió entre entonces y la revolución enológica del siglo XIX?",
        readTime: 8,
        language: "es",
      },
      {
        id: "lectura-origen-historia-vino",
        title: "Origen e historia del vino: el nacimiento de esta bebida milenaria",
        source: "Carlos Serres (bodega, Rioja, 1896)",
        link: "https://carlosserres.com/origen-del-vino/",
        hook: "Georgia y Mesopotamia se disputan el título de cuna del vino. ¿Cuál sugiere la evidencia arqueológica que llegó primero?",
        readTime: 5,
        language: "es",
      },
      {
        id: "lectura-origen-vino-crisve",
        title: "Origen del vino y su apasionante historia",
        source: "Bodegas Crisve",
        link: "https://www.bodegascrisve.com/origen-del-vino-historia-tradicion-milenaria/",
        hook: "Antes de ser un bien de lujo en Egipto, el vino era una vasija de barro enterrada en Georgia hace 8,000 años. ¿Cómo hizo ese viaje?",
        readTime: 4,
        language: "es",
      },
    ],
  },
  {
    title: "Vino Natural, Orgánico y Biodinámico",
    articles: [
      {
        id: "lectura-manual-natural-organico",
        title: "Manual para entender el vino natural, biodinámico y orgánico",
        source: "Food & Wine en Español",
        link: "https://foodandwineespanol.com/mundo-liquido/diferencias-vino-natural-organico-biodinamico/",
        hook: "Un huésped pregunta si Dos Búhos es 'orgánico, biodinámico o natural' como si fueran sinónimos. No lo son — ¿podrías explicar la diferencia sin trabarte?",
        readTime: 6,
        language: "es",
      },
      {
        id: "lectura-como-es-vino-natural",
        title: "Orgánico, ecológico, biodinámico, vegano… ¿cómo es un vino natural?",
        source: "The Conversation",
        link: "https://theconversation.com/organico-ecologico-biodinamico-vegano-como-es-un-vino-natural-133449",
        hook: "Cada sello certifica algo distinto. ¿Cuál de ellos certifica menos de lo que la gente suele asumir?",
        readTime: 7,
        language: "es",
      },
      {
        id: "lectura-que-es-demeter",
        title: "Qué es Demeter",
        source: "Demeter España (certificadora oficial)",
        link: "https://www.demeter.es/que-es-demeter/",
        hook: "Dos Búhos es orgánico certificado, no biodinámico. ¿Sabrías explicar qué exige de más la certificación Demeter — y por qué nosotros no la tenemos?",
        readTime: 4,
        language: "es",
      },
    ],
  },
  {
    title: "Vino Naranja",
    articles: [
      {
        id: "lectura-vinos-de-georgia",
        title: "Vinos de Georgia: un viaje a la cuna del vino",
        source: "Mariano Braga · sommelier, IWSC",
        link: "https://marianobraga.com/blog/vinos-de-georgia/",
        hook: "Nuestro Moscato Giallo Pet Nat es, técnicamente, un vino naranja. ¿De dónde viene esa técnica — y por qué casi desaparece por un siglo?",
        readTime: 6,
        language: "es",
      },
      {
        id: "lectura-vino-enterrado-vice",
        title: "El mejor vino de la ex Unión Soviética está enterrado",
        source: "VICE en Español",
        link: "https://www.vice.com/es/article/georgias-best-wine-is-buried/",
        hook: "Durante el régimen soviético, elaborar vino naranja tradicional en Georgia podía llevarte a la cárcel. ¿Cómo sobrevivió la técnica?",
        readTime: 9,
        language: "es",
      },
      {
        id: "lectura-que-es-vino-naranja",
        title: "¿Qué es el vino naranja u orange wine?",
        source: "Vinissimus",
        link: "https://www.vinissimus.com/es/content/orange-wine/",
        hook: "Un huésped pregunta por qué le llamamos 'naranja' a un vino que no lleva naranjas. ¿Qué le respondes?",
        readTime: 4,
        language: "es",
      },
    ],
  },
  {
    title: "Las Uvas de Dos Búhos",
    articles: [
      {
        id: "lectura-uva-chenin-blanc",
        title: "Chenin Blanc",
        source: "Un Buen Vino",
        link: "https://unbuenvino.com/variedades-de-uva/blancas/chenin-blanc/",
        hook: "Nuestra Chenin Blanc viene de una uva con casi mil años de historia en el Loira. ¿Qué la hizo cruzar el océano hasta Sudáfrica — y hasta San Miguel?",
        readTime: 4,
        language: "es",
      },
      {
        id: "lectura-uva-aglianico",
        title: "Aglianico: la noble uva del sur de Italia",
        source: "Vinario",
        link: "https://vinario.wine/aglianico-la-noble-uva-del-sur-de-italia/",
        hook: "Le llaman 'el Barolo del sur de Italia' a la uva de nuestro vino insignia. ¿Qué tiene el suelo volcánico que la hace tan distinta?",
        readTime: 5,
        language: "es",
      },
      {
        id: "lectura-luces-sombras-tempranillo",
        title: "Luces y sombras de la tempranillo",
        source: "José Peñín · fundador, Guía Peñín",
        link: "http://jpenin.guiapenin.wine/blog/art%C3%ADculos/2019/abril/blog-para-expertos-luces-y-sombras-de-la-tempranillo/",
        hook: "La tempranillo se plantó por toda España en los años 80 casi por moda. ¿En qué zonas pierde su identidad — y en cuáles brilla de verdad?",
        readTime: 7,
        language: "es",
      },
      {
        id: "lectura-uva-garnacha",
        title: "Garnacha, el tesoro mediterráneo que conquista al mundo",
        source: "Familia Martínez Bujanda (Rioja)",
        link: "https://familiamartinezbujanda.com/garnacha/",
        hook: "Nuestro Espumoso Rosado lleva garnacha, una uva que empezó en Aragón y terminó definiendo el Ródano francés. ¿Cómo hizo ese viaje?",
        readTime: 5,
        language: "es",
      },
    ],
  },
  {
    title: "Vino Mexicano: Historia y Renacimiento",
    articles: [
      {
        id: "lectura-vino-guanajuato",
        title: "Vino de Guanajuato: conoce más sobre el vino de esta región",
        source: "Excélsior",
        link: "https://www.excelsior.com.mx/estilo-de-vida/vino-guanajuato-conoce-mas-sobre-vino-que-produce-region",
        hook: "Guanajuato no siempre fue sinónimo de vino. ¿Qué papel está jugando el enoturismo en que eso esté cambiando justo ahora?",
        readTime: 4,
        language: "es",
      },
      {
        id: "lectura-historia-vino-guanajuato",
        title: "¿Conoces la historia del vino en Guanajuato?",
        source: "Milenio",
        link: "https://www.milenio.com/politica/comunidad/la-historia-del-vino-en-guanajuato-siglos-de-tradicion",
        hook: "Miguel Hidalgo plantaba vides en Dolores más de 400 años antes de que existiera Dos Búhos. ¿Qué tan directa es esa línea histórica?",
        readTime: 5,
        language: "es",
      },
      {
        id: "lectura-ruta-vino-guanajuato",
        title: "La Ruta del Vino de Guanajuato: cinco siglos de historia",
        source: "National Geographic Viajes",
        link: "https://viajes.nationalgeographic.com.es/promociones/ruta-vino-guanajuato-recorrido-por-cinco-siglos-historia_19453",
        hook: "En 1524, un edicto real obligaba a plantar vides en la Nueva España. ¿Cómo se llega de ahí a que San Miguel sea hoy Ciudad Patrimonio?",
        readTime: 6,
        language: "es",
      },
      {
        id: "lectura-sma-mejor-region",
        title: "San Miguel de Allende: mejor región vinícola de México",
        source: "Quadratín Bajío",
        link: "https://bajio.quadratin.com.mx/los-vinedos-de-san-miguel-de-allende-son-visita-obligada-durante-vacaciones/",
        hook: "San Miguel ganó en 2026 el título de mejor región vinícola de México. ¿Qué tuvo que ver la altitud y la oscilación térmica — las mismas de nuestro viñedo — en ese resultado?",
        readTime: 4,
        language: "es",
      },
      {
        id: "lectura-guia-penin-mexico-vinetur",
        title: "La Guía Peñín reúne cerca de 400 catas del vino mexicano",
        source: "Vinetur",
        link: "https://www.vinetur.com/20260525101278/la-guia-penin-reune-cerca-de-400-catas-del-vino-mexicano.html",
        hook: "La guía de vino en español más consultada del mundo ahora dedica una edición entera solo a México. ¿Qué dice esto del momento que vive Dos Búhos?",
        readTime: 3,
        language: "es",
      },
    ],
  },
  {
    title: "Maridaje",
    articles: [
      {
        id: "lectura-principios-maridaje",
        title: "Los principios básicos del maridaje",
        source: "Viña Somoza",
        link: "https://vinosomoza.com/principios-basicos-del-maridaje/",
        hook: "Hay cuatro principios detrás de cualquier buen maridaje. ¿Podrías nombrar los cuatro sin buscarlo?",
        readTime: 5,
        language: "es",
      },
      {
        id: "lectura-abc-maridaje",
        title: "El ABC del maridaje: guía práctica",
        source: "Vinetur",
        link: "https://www.vinetur.com/2023052073450/el-abc-del-maridaje-guia-practica-para-elegir-el-vino-ideal-para-cada-comida.html",
        hook: "Acidez, azúcar, alcohol, taninos: cuatro variables que deciden casi cualquier maridaje. ¿Cuál de las cuatro sueles olvidar?",
        readTime: 5,
        language: "es",
      },
      {
        id: "lectura-que-es-maridaje-braga",
        title: "¿Qué es un maridaje?",
        source: "Mariano Braga · sommelier, IWSC",
        link: "https://marianobraga.com/blog/que-es-un-maridaje/",
        hook: "El maridaje no es solo vino con comida — también aplica a sake, cerveza, incluso agua. ¿Por qué vale la pena pensarlo así de amplio?",
        readTime: 4,
        language: "es",
      },
      {
        id: "lectura-maridaje-vino-debe-ceder",
        title: "Maridaje: cuando el vino debe ceder",
        source: "Mariano Braga · sommelier, IWSC",
        link: "https://marianobraga.com/blog/maridaje-cuando-el-vino-debe-ceder/",
        hook: "A veces la mejor decisión de un sommelier es servir la botella menos protagónica de la carta. ¿Por qué eso es más criterio, no menos?",
        readTime: 6,
        language: "es",
      },
    ],
  },
  {
    title: "Hospitalidad y Servicio de Excelencia",
    articles: [
      {
        id: "lectura-filosofia-servicio-elbulli",
        title: "El mundo y la filosofía de servicio",
        source: "Fundación elBulli",
        link: "https://www.caixabanklab.com/elbullifoundation/es/filosofia-de-servicio-restaurante/",
        hook: "Un principio de elBulli: el personal debe probar todo lo que recomienda. ¿Aplicamos eso mismo con nuestros propios vinos en la sala?",
        readTime: 5,
        language: "es",
      },
      {
        id: "lectura-lujo-silencioso",
        title: "¿Qué es el lujo silencioso? La nueva era de la alta gama",
        source: "Sivarious",
        link: "https://sivarious.com/gestion/la-nueva-era-de-la-alta-gama-en-hoteles-el-lujo-silencioso-20250414-0404/",
        hook: "El lujo silencioso se anticipa sin ser invasivo. ¿Cómo se ve eso en una mesa real — no como concepto, sino como gesto concreto?",
        readTime: 4,
        language: "es",
      },
      {
        id: "lectura-entrevista-olvera-letras-libres",
        title: "Entrevista a Enrique Olvera: 'Ir hacia delante sin perder el pasado'",
        source: "Letras Libres",
        link: "https://letraslibres.com/revista/entrevista-a-enrique-olvera-ir-hacia-delante-sin-perder-el-pasado",
        hook: "En 2001, Pujol era un restaurante al que casi nadie iba. ¿Qué decisión — no de menú, sino de filosofía — lo cambió todo?",
        readTime: 12,
        language: "es",
      },
      {
        id: "lectura-olvera-25-anos-pujol-milenio",
        title: "Enrique Olvera: 25 años construyendo la historia de Pujol",
        source: "Milenio",
        link: "https://www.milenio.com/estilo/gastronomia/enrique-olvera-25-anos-construyendo-historia-pujol",
        hook: "'El producto y el tiempo son los dos factores que determinan la cocina', dice Olvera. ¿Qué significa eso para cómo servimos el vino, y no solo la comida?",
        readTime: 6,
        language: "es",
      },
      {
        id: "lectura-aman-hospitality-ehl",
        title: "Inside Aman Hospitality: The Art of Service & Seclusion",
        source: "EHL Insights",
        link: "https://insights.ehl.edu/aman-hospitality",
        hook: "Sin lobby, sin señalización, un servicio que se anticipa sin invadir. ¿Cómo construyó Aman esa sensación desde su primera propiedad en 1988?",
        readTime: 8,
        language: "en",
      },
    ],
  },
  {
    title: "Enoturismo",
    articles: [
      {
        id: "lectura-claves-exito-enoturismo",
        title: "Claves para que una bodega tenga éxito en el enoturismo",
        source: "Campo Galego",
        link: "https://www.campogalego.es/claves-para-que-una-bodega-tenga-exito-en-su-apuesta-por-el-enoturismo",
        hook: "La mayoría de los visitantes no recuerda la ficha técnica de un vino. Recuerda a la persona que se la contó. ¿Qué hace que alguien vuelva meses después?",
        readTime: 4,
        language: "es",
      },
      {
        id: "lectura-experiencias-gastronomicas-bodega",
        title: "12 inolvidables experiencias gastronómicas en bodega",
        source: "Evadium Explora",
        link: "https://blog.evadium.com/experiencias-visitas-bodega-comida/",
        hook: "Tour, restaurante y hospedaje pueden sentirse como tres visitas distintas — o como una sola. ¿Qué marca la diferencia?",
        readTime: 5,
        language: "es",
      },
      {
        id: "lectura-acevin-50-buenas-practicas",
        title: "50 Buenas Prácticas en Enoturismo Sostenible",
        source: "ACEVIN / Rutas del Vino de España",
        link: "https://rutadelvinoriojaoriental.com/wp-content/uploads/2017/03/50-Buenas-Pr%C3%A1cticas-Enoturismo-Sostenible-Rutas-del-Vino-de-Espa%C3%B1a.pdf",
        hook: "50 ejemplos reales de bodegas españolas, documentados por el organismo oficial de turismo. ¿Cuáles ya hacemos en Dos Búhos — y cuáles nos faltan?",
        readTime: 10,
        language: "es",
      },
      {
        id: "lectura-acevin-guia-el-correo-del-vino",
        title: "ACEVIN publica una guía de Buenas Prácticas en Enoturismo Sostenible",
        source: "El Correo del Vino",
        link: "https://elcorreodelvino.com/acevin-publica-una-guia-de-buenas-practicas-en-enoturismo-sostenible/",
        hook: "Más de 3 millones de personas visitan bodegas en España cada año. ¿Qué tan en serio nos estamos tomando el enoturismo aquí, en comparación?",
        readTime: 3,
        language: "es",
      },
    ],
  },
];

const ALL_READING_ARTICLES = READING_SECTIONS.flatMap((s) => s.articles);
export const READING_ARTICLE_IDS = ALL_READING_ARTICLES.map((a) => a.id);

/* ── Video helpers ──────────────────────────────────────────────────────── */

function getYouTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      if (u.pathname === "/watch") return u.searchParams.get("v");
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "v")
        return parts[1] ?? null;
    }
    return null;
  } catch { return null; }
}

function getVimeoId(url: string): string | null {
  try {
    const u = new URL(url);
    if (!u.hostname.includes("vimeo.com")) return null;
    const parts = u.pathname.split("/").filter(Boolean);
    return parts.find((p) => /^\d+$/.test(p)) ?? null;
  } catch { return null; }
}

function detectVideo(url: string | undefined): VideoInfo | null {
  if (!url) return null;
  const ytId = getYouTubeId(url);
  if (ytId)
    return {
      provider: "youtube", id: ytId,
      thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
    };
  const vimeoId = getVimeoId(url);
  if (vimeoId)
    return {
      provider: "vimeo", id: vimeoId, thumbnailUrl: null,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?title=0&byline=0&portrait=0`,
    };
  return null;
}

/* ── Compact thumbnail card ── */
function VideoCard({
  resource,
  completed,
  onToggle,
  marking,
  featured = false,
  nextResource,
  onPlayNext,
  forceOpen,
}: {
  resource: ResourceItem;
  completed: boolean;
  onToggle: () => void;
  marking: boolean;
  featured?: boolean;
  nextResource?: ResourceItem;
  onPlayNext?: () => void;
  forceOpen?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const video = detectVideo(resource.link);

  useEffect(() => {
    if (forceOpen) {
      setOpen(true);
      setTimeout(() => setPlaying(true), 150);
    }
  }, [forceOpen]);

  return (
    <div
      style={{
        background: CARD_BG,
        border: completed ? "1px solid rgba(201,166,107,0.14)" : `1px solid ${BORDER}`,
        borderRadius: "14px",
        overflow: "hidden",
      }}
      data-testid={`resource-${resource.id}`}
    >
      {/* Collapsed row */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full text-left"
        style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px 10px 10px" }}
      >
        {/* Thumbnail */}
        <div
          style={{
            width: featured ? "88px" : "72px",
            height: featured ? "60px" : "48px",
            borderRadius: "8px",
            overflow: "hidden",
            flexShrink: 0,
            background: "#000",
            position: "relative",
          }}
        >
          {video?.thumbnailUrl ? (
            <img
              src={video.thumbnailUrl}
              alt=""
              loading="lazy"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: completed ? "brightness(0.5) saturate(0.35)" : "none",
                transition: "filter 0.3s ease",
              }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                background: "linear-gradient(135deg,#0D1B2A,#081019)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Play size={16} style={{ color: GOLD, opacity: 0.7 }} />
            </div>
          )}
          {/* Play overlay */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: completed ? "rgba(0,0,0,0.40)" : "rgba(0,0,0,0.22)",
            }}
          >
            {completed ? (
              <div
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "9999px",
                  background: "rgba(201,166,107,0.80)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Check size={11} style={{ color: "#fff" }} />
              </div>
            ) : (
              <div
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "9999px",
                  background: "rgba(201,166,107,0.80)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Play size={10} fill="#0D1B2A" style={{ color: "#0D1B2A", marginLeft: "1px" }} />
              </div>
            )}
          </div>
          {/* Duration pill */}
          {resource.duration && (
            <span
              style={{
                position: "absolute",
                bottom: "4px",
                right: "4px",
                fontSize: "9px",
                fontWeight: 600,
                color: "#fff",
                background: "rgba(0,0,0,0.72)",
                borderRadius: "4px",
                padding: "1px 5px",
                letterSpacing: "0.02em",
                lineHeight: 1.5,
                pointerEvents: "none",
              }}
            >
              {resource.duration}
            </span>
          )}
          {/* Language badge */}
          {resource.language && resource.language !== "es" && (
            <span
              style={{
                position: "absolute",
                top: "4px",
                left: "4px",
                fontSize: "8px",
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: "#fff",
                background: "rgba(0,0,0,0.72)",
                borderRadius: "3px",
                padding: "1px 4px",
                lineHeight: 1.5,
                pointerEvents: "none",
              }}
            >
              {resource.language.toUpperCase()}
            </span>
          )}
        </div>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="flex items-start gap-1.5">
            <p
              style={{
                fontSize: "13px",
                fontWeight: 500,
                color: TEXT_PRIMARY,
                lineHeight: 1.35,
                flex: 1,
                minWidth: 0,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {resource.title}
            </p>
            {completed && (
              <span
                style={{
                  flexShrink: 0,
                  fontSize: "9px",
                  fontWeight: 600,
                  color: "#C9A66B",
                  background: "rgba(201,166,107,0.10)",
                  border: "1px solid rgba(201,166,107,0.25)",
                  borderRadius: "9999px",
                  padding: "2px 6px",
                  letterSpacing: "0.04em",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "3px",
                  marginTop: "1px",
                }}
                data-testid={`resource-${resource.id}-badge`}
              >
                <Check size={8} /> Visto
              </span>
            )}
          </div>
          <div className="flex items-center gap-2" style={{ marginTop: "3px" }}>
            {resource.duration && (
              <p style={{ fontSize: "10px", color: TEXT_MUTED }}>{resource.duration}</p>
            )}
            {resource.category && (
              <p style={{ fontSize: "10px", color: "rgba(201,166,107,0.70)" }}>{resource.category}</p>
            )}
          </div>
          {resource.language && resource.language !== "es" && (
            <p style={{ fontSize: "9px", color: TEXT_MUTED, marginTop: "3px", lineHeight: 1.45 }}>
              Video en {resource.language === "en" ? "inglés" : "italiano"} — activa la traducción automática de subtítulos en YouTube (⚙️ → Subtítulos/CC → Traducir automáticamente → Español).
            </p>
          )}
        </div>

        {open
          ? <ChevronUp size={14} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
          : <ChevronDown size={14} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
        }
      </button>

      {/* Expanded */}
      {open && (
        <div style={{ borderTop: `1px solid ${BORDER}`, padding: "12px" }}>
          {/* Video area */}
          {video && (
            <div
              style={{
                position: "relative",
                width: "100%",
                aspectRatio: "16/9",
                borderRadius: "10px",
                overflow: "hidden",
                background: "#000",
                marginBottom: "10px",
              }}
            >
              {playing ? (
                <iframe
                  src={`${video.embedUrl}&autoplay=1`}
                  title={resource.title}
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  loading="lazy"
                  data-testid={`resource-${resource.id}-iframe`}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  className="absolute inset-0 group w-full"
                  aria-label={`Reproducir ${resource.title}`}
                  data-testid={`resource-${resource.id}-play`}
                >
                  {video.thumbnailUrl ? (
                    <img
                      src={video.thumbnailUrl}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  ) : (
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,#0D1B2A,#081019)" }} />
                  )}
                  <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.32)" }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span
                      className="group-hover:scale-105 transition-transform flex items-center justify-center"
                      style={{
                        width: "46px", height: "46px", borderRadius: "9999px",
                        background: `linear-gradient(135deg,${GOLD},#B8924D)`,
                        boxShadow: "0 4px 18px rgba(0,0,0,0.40)",
                      }}
                    >
                      <Play size={18} fill="#0D1B2A" style={{ color: "#0D1B2A", marginLeft: "2px" }} />
                    </span>
                  </div>
                </button>
              )}
            </div>
          )}

          {resource.whyWatch && (
            <p style={{ fontSize: "13px", color: TEXT_MUTED, lineHeight: 1.6, marginBottom: "10px" }}>
              {resource.whyWatch}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {resource.link && (
              <a
                href={resource.link}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex", alignItems: "center", gap: "4px",
                  fontSize: "11px", color: TEXT_MUTED, padding: "5px 10px",
                  borderRadius: "8px", border: `1px solid ${BORDER}`, textDecoration: "none",
                }}
              >
                <ExternalLink size={10} /> Abrir en YouTube
              </a>
            )}
            {completed ? (
              <button
                type="button"
                onClick={onToggle}
                disabled={marking}
                aria-label="Quitar marca de visto"
                data-testid={`unmark-resource-${resource.id}`}
                style={{
                  display: "inline-flex", alignItems: "center", gap: "5px",
                  fontSize: "11px", color: "#C9A66B", padding: "5px 12px",
                  borderRadius: "8px", background: "rgba(201,166,107,0.08)",
                  border: "1px solid rgba(201,166,107,0.25)", fontWeight: 500,
                  opacity: marking ? 0.6 : 1,
                }}
              >
                <CheckCircle2 size={11} />
                <span data-testid={`resource-${resource.id}-done`}>
                  {marking ? "Quitando..." : "Visto"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggle}
                disabled={marking}
                data-testid={`mark-resource-${resource.id}`}
                style={{
                  display: "inline-flex", alignItems: "center", gap: "5px",
                  fontSize: "11px", fontWeight: 600, color: "#0D1B2A",
                  padding: "5px 12px", borderRadius: "8px",
                  background: `linear-gradient(135deg,${GOLD},#B8924D)`,
                  opacity: marking ? 0.6 : 1,
                }}
              >
                <Check size={11} />
                {marking ? "Guardando..." : "Marcar como visto"}
              </button>
            )}
          </div>

          {/* Siguiente video prompt */}
          {playing && nextResource && onPlayNext && (
            <button
              type="button"
              onClick={onPlayNext}
              data-testid={`next-resource-${resource.id}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                width: "100%",
                marginTop: "10px",
                padding: "10px 12px",
                borderRadius: "10px",
                background: "rgba(201,166,107,0.07)",
                border: `1px solid rgba(201,166,107,0.24)`,
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "9999px",
                  background: `linear-gradient(135deg,${GOLD},#B8924D)`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Play size={12} fill="#0D1B2A" style={{ color: "#0D1B2A", marginLeft: "1px" }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: "9px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: GOLD, marginBottom: "2px" }}>
                  Siguiente
                </p>
                <p
                  style={{
                    fontSize: "12px",
                    fontWeight: 500,
                    color: TEXT_PRIMARY,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {nextResource.title}
                </p>
              </div>
              <ChevronRight size={14} style={{ color: GOLD, flexShrink: 0 }} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Article card — compact/expandable, mirrors VideoCard ───────────────── */
function ArticleCard({
  article,
  completed,
  onRead,
  marking,
}: {
  article: ReadingArticle;
  completed: boolean;
  onRead: () => void;
  marking: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ogImage = OG_IMAGES[article.link] ?? null;

  return (
    <div
      style={{
        background: CARD_BG,
        border: completed ? "1px solid rgba(201,166,107,0.14)" : `1px solid ${BORDER}`,
        borderRadius: "14px",
        overflow: "hidden",
      }}
      data-testid={`article-${article.id}`}
    >
      {/* Collapsed row — toggle only */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full text-left"
        style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px 10px 10px" }}
      >
        {/* Thumbnail */}
        <div
          style={{
            width: "72px",
            height: "48px",
            borderRadius: "8px",
            overflow: "hidden",
            flexShrink: 0,
            position: "relative",
            background: "#0D1B2A",
          }}
        >
          {ogImage ? (
            <img
              src={ogImage}
              alt=""
              loading="lazy"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: completed ? "brightness(0.5) saturate(0.35)" : "none",
              }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                background: "linear-gradient(135deg,#0D1B2A,#081019)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <BookOpen size={16} style={{ color: GOLD, opacity: 0.7 }} />
            </div>
          )}
          {/* Completed overlay (only when ogImage exists — fallback already looks muted) */}
          {completed && ogImage && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "rgba(0,0,0,0.45)",
              }}
            >
              <div
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "9999px",
                  background: "rgba(201,166,107,0.85)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Check size={11} style={{ color: "#fff" }} />
              </div>
            </div>
          )}
        </div>

        {/* Title + caption */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="flex items-start gap-1.5">
            <p
              style={{
                fontSize: "13px",
                fontWeight: 500,
                color: TEXT_PRIMARY,
                lineHeight: 1.35,
                flex: 1,
                minWidth: 0,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {article.title}
            </p>
            {completed && (
              <span
                style={{
                  flexShrink: 0,
                  fontSize: "9px",
                  fontWeight: 600,
                  color: "#C9A66B",
                  background: "rgba(201,166,107,0.10)",
                  border: "1px solid rgba(201,166,107,0.25)",
                  borderRadius: "9999px",
                  padding: "2px 6px",
                  letterSpacing: "0.04em",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "3px",
                  marginTop: "1px",
                }}
                data-testid={`article-${article.id}-badge`}
              >
                <Check size={8} /> Leído
              </span>
            )}
          </div>
          <p style={{ fontSize: "10px", color: TEXT_MUTED, marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {article.source}
          </p>
          <div className="flex items-center gap-2" style={{ marginTop: "2px" }}>
            <p style={{ fontSize: "10px", color: TEXT_MUTED }}>{article.readTime} min</p>
            {article.language === "en" && (
              <span
                style={{
                  fontSize: "8.5px",
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  color: GOLD,
                  border: `1px solid rgba(201,166,107,0.40)`,
                  borderRadius: "4px",
                  padding: "1px 4px",
                }}
              >
                EN
              </span>
            )}
          </div>
        </div>

        {/* Chevron — always shown (Leído badge already visible in title row) */}
        {open
          ? <ChevronUp size={14} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
          : <ChevronDown size={14} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
        }
      </button>

      {/* Expanded body */}
      {open && (
        <div
          style={{ borderTop: `1px solid ${BORDER}`, padding: "12px 14px" }}
          data-testid={`article-body-${article.id}`}
        >
          <p style={{ fontSize: "11px", color: TEXT_MUTED, marginBottom: "8px" }}>
            {article.source}
          </p>
          <p
            style={{
              fontFamily: "var(--app-font-serif)",
              fontStyle: "italic",
              fontSize: "16.5px",
              fontWeight: 500,
              color: "rgba(247,245,242,0.94)",
              lineHeight: 1.5,
              marginBottom: "12px",
            }}
          >
            {article.hook}
          </p>
          {article.language === "en" && (
            <p style={{ fontSize: "11px", color: TEXT_MUTED, lineHeight: 1.6, marginBottom: "12px" }}>
              Artículo en inglés — activa la traducción de la página en tu navegador (Chrome: ⋮ → Traducir a → Español · Safari: Aa → Traducir · Firefox: ícono 🌐 en la barra de dirección).
            </p>
          )}
          {/* Action row */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <a
              href={article.link}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: 600,
                color: GOLD,
                background: "rgba(201,166,107,0.10)",
                border: "1px solid rgba(201,166,107,0.30)",
                borderRadius: "8px",
                padding: "7px 12px",
                textDecoration: "none",
                letterSpacing: "0.02em",
              }}
              data-testid={`article-link-${article.id}`}
            >
              <ExternalLink size={12} />
              Abrir en la web
            </a>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onRead(); }}
              disabled={marking}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: 600,
                color: completed ? GOLD : TEXT_MUTED,
                background: completed ? "rgba(201,166,107,0.10)" : "transparent",
                border: completed ? "1px solid rgba(201,166,107,0.30)" : `1px solid ${BORDER}`,
                borderRadius: "8px",
                padding: "7px 12px",
                cursor: marking ? "default" : "pointer",
                letterSpacing: "0.02em",
              }}
              data-testid={`article-toggle-${article.id}`}
            >
              {completed
                ? <><Check size={12} /> Leído</>
                : marking
                  ? "Guardando..."
                  : "Marcar como leído"
              }
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main page ──────────────────────────────────────────────────────────── */

export default function ResourcesPage() {
  const { resources, isLoading } = useContent();
  const { data: progress } = useGetMyProgress();
  const completeResource = useCompleteResource();
  const uncompleteResource = useUncompleteResource();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState("videos");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [activeResourceId, setActiveResourceId] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  const completedResources = new Set(progress?.completedResources ?? []);

  const handleToggle = async (resource: ResourceItem) => {
    if (pendingId) return;
    const isCurrentlyCompleted = completedResources.has(resource.id);
    setPendingId(resource.id);
    setToggleError(null);
    try {
      if (isCurrentlyCompleted) {
        await uncompleteResource.mutateAsync({ resourceId: resource.id });
      } else {
        const isVideo = detectVideo(resource.link) !== null;
        await completeResource.mutateAsync({
          data: { resourceId: resource.id, resourceType: isVideo ? "video" : "article" },
        });
      }
      await queryClient.invalidateQueries({ queryKey: getGetMyProgressQueryKey() });
    } catch {
      setToggleError(
        isCurrentlyCompleted
          ? "No se pudo quitar la marca. Intenta de nuevo."
          : "No se pudo guardar. Intenta de nuevo.",
      );
    } finally {
      setPendingId(null);
    }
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

  /* Build category groups from dynamic data */
  const categoryGroups: Record<string, typeof resources> = {};
  resources.forEach((r) => {
    const cat = r.category ?? "General";
    if (!categoryGroups[cat]) categoryGroups[cat] = [];
    categoryGroups[cat].push(r);
  });

  const categories = Object.keys(categoryGroups);
  const allVideos = resources.filter((r) => detectVideo(r.link) !== null);

  /* Completed counts */
  const totalVideos = allVideos.length;
  const completedVideos = allVideos.filter((r) => completedResources.has(r.id)).length;

  /* Tabs list — fixed four-tab structure */
  const tabs = [
    { id: "videos", label: "Videos" },
    { id: "lecturas", label: "Lecturas" },
    { id: "guia", label: "Guía" },
  ];

  /* Count all non-video resources from categories (future-proof) */
  const allArticles = resources.filter((r) => detectVideo(r.link) === null);

  return (
    <div
      className="min-h-screen"
      style={{ background: "linear-gradient(180deg,#0D1B2A 0%,#081019 100%)" }}
    >
      <PageHeader
        eyebrow="Biblioteca"
        title="Aprender"
        progressLabel={totalVideos > 0 ? `${completedVideos}/${totalVideos} videos vistos` : undefined}
      >
        {/* ── Tab navigation ── */}
        <div
          className="no-scrollbar"
          style={{
            display: "flex",
            gap: "0",
            overflowX: "auto",
            padding: "0 14px",
          }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  flexShrink: 0,
                  padding: "8px 14px",
                  fontSize: "12px",
                  fontWeight: active ? 600 : 400,
                  color: active ? GOLD : TEXT_MUTED,
                  background: "transparent",
                  border: "none",
                  borderBottom: active ? `2px solid ${GOLD}` : "2px solid transparent",
                  borderRadius: "0",
                  letterSpacing: "0.02em",
                  transition: "color 0.15s, border-color 0.15s",
                  whiteSpace: "nowrap",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </PageHeader>

      {/* ── Error banner ── */}
      {toggleError && (
        <div
          role="alert"
          style={{
            margin: "12px 16px 0",
            fontSize: "12px",
            color: "#fca5a5",
            background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.25)",
            borderRadius: "10px",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
          }}
          data-testid="resource-toggle-error"
        >
          <span>{toggleError}</span>
          <button
            type="button"
            onClick={() => setToggleError(null)}
            style={{ fontSize: "11px", color: "rgba(252,165,165,0.80)", textDecoration: "underline" }}
          >
            Cerrar
          </button>
        </div>
      )}

      {/* ── Tab content ── */}
      <div style={{ padding: "16px 14px 90px" }}>

        {/* ── VIDEOS TAB ── all videos grouped by category */}
        {activeTab === "videos" && (
          <div>
            {/* Overview bar */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
              <p style={{ fontSize: "12px", color: TEXT_MUTED }}>
                {allVideos.length} videos · {categories.filter(c => (categoryGroups[c] ?? []).some(r => detectVideo(r.link) !== null)).length} categorías
              </p>
              <p style={{ fontSize: "12px", color: TEXT_MUTED }}>
                {completedVideos}/{totalVideos} vistos
              </p>
            </div>

            <div className="space-y-6">
              {categories.map((cat) => {
                const catVideos = (categoryGroups[cat] ?? []).filter(r => detectVideo(r.link) !== null);
                if (catVideos.length === 0) return null;
                const completedCount = catVideos.filter(r => completedResources.has(r.id)).length;
                return (
                  <div key={cat}>
                    {/* Category section header */}
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div style={{ width: "3px", height: "14px", borderRadius: "2px", background: GOLD, flexShrink: 0 }} />
                        <h3 style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: TEXT_PRIMARY, margin: 0 }}>
                          {cat}
                        </h3>
                      </div>
                      <span style={{ fontSize: "11px", color: TEXT_MUTED }}>{completedCount}/{catVideos.length}</span>
                    </div>
                    <div className="space-y-2">
                      {catVideos.map((resource, rIdx) => {
                        const nextRes = catVideos[rIdx + 1];
                        return (
                          <VideoCard
                            key={resource.id}
                            resource={resource}
                            completed={completedResources.has(resource.id)}
                            onToggle={() => handleToggle(resource)}
                            marking={pendingId === resource.id}
                            nextResource={nextRes}
                            onPlayNext={nextRes ? () => { setActiveResourceId(nextRes.id); setTimeout(() => setActiveResourceId(null), 500); } : undefined}
                            forceOpen={activeResourceId === resource.id}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {allVideos.length === 0 && (
                <div className="text-center" style={{ padding: "48px 0" }}>
                  <Play size={28} style={{ color: TEXT_MUTED, margin: "0 auto 10px" }} />
                  <p style={{ fontSize: "13px", color: TEXT_MUTED }}>No hay videos disponibles</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── LECTURAS TAB ── curated article library */}
        {activeTab === "lecturas" && (
          <div className="space-y-6">
            {/* Intro + read counter */}
            <div>
              <p style={{ fontSize: "12px", color: TEXT_MUTED, lineHeight: 1.6, marginBottom: "6px" }}>
                Una selección curada de artículos para complementar los videos de capacitación — todos de acceso libre.
              </p>
              <p style={{ fontSize: "11px", color: GOLD, letterSpacing: "0.03em" }} data-testid="lecturas-counter">
                {ALL_READING_ARTICLES.filter((a) => completedResources.has(a.id)).length} de {ALL_READING_ARTICLES.length} artículos leídos
              </p>
            </div>

            <div className="space-y-6">
            {READING_SECTIONS.map((section) => {
              const readInSection = section.articles.filter((a) => completedResources.has(a.id)).length;
              return (
                <div key={section.title}>
                  {/* Non-clickable category header — mirrors Videos style */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <div style={{ width: "3px", height: "14px", borderRadius: "2px", background: GOLD, flexShrink: 0 }} />
                      <h3 style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: TEXT_PRIMARY, margin: 0 }}>
                        {section.title}
                      </h3>
                    </div>
                    <span style={{ fontSize: "11px", color: readInSection === section.articles.length ? GOLD : TEXT_MUTED }}>
                      {readInSection}/{section.articles.length}
                    </span>
                  </div>
                  {/* Articles always visible */}
                  <div className="space-y-2">
                    {section.articles.map((article) => (
                      <ArticleCard
                        key={article.id}
                        article={article}
                        completed={completedResources.has(article.id)}
                        onRead={() => handleToggle(article)}
                        marking={pendingId === article.id}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
            </div>

            {/* Non-video resources from categories (future-proof) */}
            {allArticles.length > 0 && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                  <div style={{ width: "3px", height: "14px", borderRadius: "2px", background: GOLD, flexShrink: 0 }} />
                  <p style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: TEXT_PRIMARY, margin: 0 }}>
                    Artículos
                  </p>
                </div>
                <div className="space-y-2">
                  {allArticles.map((resource) => (
                    <div
                      key={resource.id}
                      style={{ background: CARD_BG, border: `1px solid ${BORDER}`, borderRadius: "14px", overflow: "hidden" }}
                    >
                      <a
                        href={resource.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", textDecoration: "none" }}
                        onClick={() => { if (!completedResources.has(resource.id)) handleToggle(resource); }}
                      >
                        <div style={{ width: "36px", height: "36px", borderRadius: "8px", background: "rgba(201,166,107,0.08)", border: `1px solid rgba(201,166,107,0.20)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <FileText size={16} style={{ color: GOLD }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontSize: "13px", fontWeight: 500, color: TEXT_PRIMARY, lineHeight: 1.35 }}>{resource.title}</p>
                          {resource.category && <p style={{ fontSize: "10px", color: "rgba(201,166,107,0.70)", marginTop: "2px" }}>{resource.category}</p>}
                        </div>
                        <ExternalLink size={13} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Closing note */}
            <p style={{ fontSize: "11px", color: TEXT_MUTED, lineHeight: 1.6, textAlign: "center", padding: "4px 8px 0" }}>
              Esta selección se actualizará conforme encontremos más recursos de calidad. Si encuentras un artículo valioso, compártelo con el equipo para sumarlo aquí.
            </p>
          </div>
        )}

        {activeTab === "guia" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "rgba(201,166,107,0.12)", border: `1px solid rgba(201,166,107,0.30)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <BookMarked size={16} strokeWidth={1.5} style={{ color: GOLD }} />
              </div>
              <div>
                <p style={{ fontSize: "14px", fontWeight: 600, color: TEXT_PRIMARY, margin: 0 }}>Guía de Vinos Dos Búhos</p>
                <p style={{ fontSize: "11px", color: TEXT_MUTED, marginTop: "2px" }}>{WINES.length} vinos · referencia rápida para consultar en servicio</p>
              </div>
            </div>
            <WineGuide />
          </div>
        )}
      </div>
    </div>
  );
}
