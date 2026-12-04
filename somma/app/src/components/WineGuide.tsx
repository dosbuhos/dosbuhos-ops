import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

/* ── Design tokens ──────────────────────────────────────────────────────── */
const GOLD = "#C9A66B";
const TEXT_PRIMARY = "#F7F5F2";
const TEXT_MUTED = "rgba(247,245,242,0.60)";
const BORDER = "rgba(201,166,107,0.20)";
const CARD_BG = "rgba(8,12,20,0.72)";

/* ── Wine data ──────────────────────────────────────────────────────────── */

export const WINE_LINES = [
  { key: "1524", label: "Línea 1524", blurb: "Celebra el legado vinícola e historia del vino en México — homenaje a la llegada de las primeras vides." },
  { key: "espontaneo", label: "Línea Espontáneo", blurb: "La autenticidad del vino natural: fermentaciones sin intervención y mínima manipulación." },
  { key: "dos-buhos", label: "Línea Dos Búhos", blurb: "Los vinos que mejor representan la esencia e identidad de nuestro viñedo, incluyendo nuestras etiquetas Gran Reserva." },
  { key: "fortificados", label: "Fortificados", blurb: "Aperitivos y digestivos de la casa — para abrir el apetito o cerrar la comida." },
];

export const WINES = [
  {
    id: "moscato-giallo-espumoso-2022", line: "1524", name: "Moscato Giallo Espumoso 2022", style: "Espumoso Aromático", color: "#E8C15A", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "Un espumoso ligero y floral, perfecto para abrir el apetito.",
    description: "Espumoso ligero y floral de Línea 1524. Burbujas finas con notas de azahar y durazno — la manera más elegante de empezar la comida.",
    flavors: ["Azahar", "Durazno", "Cítricos"],
    flavorColors: ["#E8D5B0", "#F0A868", "#F2C94C"],
    stats: { body: 2, acidity: 4, tannin: 0, sweetness: 3 },
    pairings: ["Aperitivo y botanas ligeras", "Mariscos frescos y ceviches", "Platillos ácidos y cítricos", "Quesos frescos y suaves"],
    serve: "6–8°C", glass: "Copa flauta",
  },
  {
    id: "moscato-giallo-2022", line: "1524", name: "Moscato Giallo 2022", style: "Blanco Aromático", color: "#E5C558", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "Aromático y suave, ideal para un blanco fácil de beber.",
    description: "Blanco aromático tranquilo de Línea 1524. Flores blancas, pera y un toque de miel ligera — suave y muy fácil de disfrutar.",
    flavors: ["Flores blancas", "Pera", "Miel ligera"],
    flavorColors: ["#E8D5B0", "#A8C5A0", "#E8B84B"],
    stats: { body: 2, acidity: 3, tannin: 0, sweetness: 2 },
    pairings: ["Ensaladas frescas y ligeras", "Quesos suaves y frescos", "Platillos vegetales delicados", "Pasta ligera con aceite o crema"],
    serve: "8–10°C", glass: "Copa de vino blanco",
  },
  {
    id: "mosaico-blanco-2023", line: "1524", name: "Mosaico Blanco 2023", style: "Blanco Mezcla", color: "#D4C25A", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "Mezcla de nuestras tres uvas blancas insignia, fresca y versátil.",
    description: "Sauvignon Blanc, Semillón y Moscato Giallo en una sola copa. Cítricos, hierba fresca y flores — la mezcla blanca insignia de Línea 1524.",
    flavors: ["Cítricos", "Hierba fresca", "Flores"],
    flavorColors: ["#F2C94C", "#7FA65A", "#E8D5B0"],
    stats: { body: 3, acidity: 4, tannin: 0, sweetness: 1 },
    pairings: ["Mariscos y pescados blancos", "Ensaladas verdes y vegetales frescos", "Pasta ligera", "Quesos suaves y tabla de quesos"],
    serve: "8–10°C", glass: "Copa de vino blanco",
  },
  {
    id: "mosaico-tinto-2022", line: "1524", name: "Mosaico Tinto 2022", style: "Tinto Mezcla", color: "#A63A3A", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "Mezcla joven y frutal, fácil de combinar.",
    description: "Tempranillo y Syrah en una mezcla joven de Línea 1524. Fruta roja y especias suaves — un tinto ligero que acompaña sin dominar.",
    flavors: ["Fruta roja", "Especias suaves"],
    flavorColors: ["#E05C5C", "#D4925A"],
    stats: { body: 3, acidity: 3, tannin: 3, sweetness: 1 },
    pairings: ["Platillos con tomate y hierbas", "Pasta con salsa roja", "Carnes ligeras a la plancha", "Charcutería y embutidos"],
    serve: "15–16°C", glass: "Copa borgoña",
  },
  {
    id: "tempranillo-2021", line: "1524", name: "Tempranillo 2021", style: "Tinto Medio", color: "#922B21", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "Nuestro tempranillo de entrada, homenaje a la historia vinícola de México.",
    description: "El tempranillo de Línea 1524 — cereza, ciruela y un toque de vainilla. Servido ligeramente fresco acompaña incluso platos fríos.",
    flavors: ["Cereza", "Ciruela", "Vainilla"],
    flavorColors: ["#E05C5C", "#6E3060", "#F5DEB3"],
    stats: { body: 3, acidity: 3, tannin: 3, sweetness: 1 },
    pairings: ["Pasta y pizza con salsa roja", "Carnes a la plancha", "Embutidos y charcutería", "Quesos semicurados"],
    serve: "14–16°C", glass: "Copa borgoña",
  },
  {
    id: "moscato-giallo-pet-nat-2023", line: "espontaneo", name: "Moscato Giallo Pet-Nat 2023", style: "Espumoso Ancestral", color: "#D9B44A", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "Método ancestral, sin intervención — vivo y espontáneo.",
    description: "Espumoso de método ancestral: la fermentación termina en botella, sin intervención. Manzana verde, levadura viva y cítricos.",
    flavors: ["Manzana verde", "Levadura viva", "Cítricos"],
    flavorColors: ["#A8C5A0", "#D9C79A", "#F2C94C"],
    stats: { body: 2, acidity: 4, tannin: 0, sweetness: 2 },
    pairings: ["Charcutería y quesos curados", "Platillos ácidos o picantes", "Fritos y tempuras", "Mariscos con cítrico"],
    serve: "6–8°C", glass: "Copa flauta",
  },
  {
    id: "sauvignon-blanc-2023-espontaneo", line: "espontaneo", name: "Sauvignon Blanc 2023 (Espontáneo)", style: "Blanco Natural", color: "#C9CE6A", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "Fermentación sin intervención que deja hablar a la uva.",
    description: "Blanco natural de mínima intervención. Hierba recién cortada, cítricos y notas salinas — la expresión más pura de la uva.",
    flavors: ["Hierba recién cortada", "Cítricos", "Notas salinas"],
    flavorColors: ["#7FA65A", "#F2C94C", "#B0C4D8"],
    stats: { body: 2, acidity: 4, tannin: 0, sweetness: 1 },
    pairings: ["Mariscos y ostiones", "Quesos de cabra y frescos", "Vegetales frescos y verdes", "Pasta ligera con aceite"],
    serve: "8–10°C", glass: "Copa de vino blanco",
  },
  {
    id: "anaranjado-2024", line: "espontaneo", name: "Anaranjado 2024", style: "Vino Naranja", color: "#D08A3E", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "Vino naranja de maceración, para el comensal curioso.",
    description: "Semillón macerado con sus hollejos — un blanco vinificado como tinto. Naranja, té, frutos secos y miel. Recomendación especial del sommelier.",
    flavors: ["Naranja", "Té", "Frutos secos", "Miel"],
    flavorColors: ["#D08A3E", "#A0936A", "#8B6914", "#E8B84B"],
    stats: { body: 3, acidity: 3, tannin: 2, sweetness: 1 },
    pairings: ["Platillos de especias cálidas (curry, mole)", "Quesos curados y fermentados", "Setas y vegetales asados", "Charcutería artesanal"],
    serve: "10–12°C", glass: "Copa de vino blanco",
  },
  {
    id: "cabernet-sauvignon-2023-espontaneo", line: "espontaneo", name: "Cabernet Sauvignon 2023 (Espontáneo)", style: "Tinto Natural", color: "#512B41", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "Estructura clásica, carácter natural.",
    description: "Cabernet de mínima intervención, sin crianza extendida. Grosella negra, un sutil pimiento verde y especias — estructura clásica con alma natural.",
    flavors: ["Grosella negra", "Pimiento verde", "Especias"],
    flavorColors: ["#1A1A6E", "#3D8B5A", "#8B3A1A"],
    stats: { body: 4, acidity: 3, tannin: 4, sweetness: 1 },
    pairings: ["Carnes rojas a la plancha o al horno", "Estofados y guisos", "Quesos curados e intensos", "Charcutería y embutidos"],
    serve: "16–18°C", glass: "Copa bordalesa",
  },
  {
    id: "petite-sirah-2023", line: "espontaneo", name: "Petite Sirah 2023", style: "Tinto de Maceración Carbónica", color: "#7B3FA0", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "Maceración carbónica que resalta la fruta fresca.",
    description: "Maceración carbónica: fruta roja fresca, violeta y especias, con taninos suaves. Se sirve ligeramente frío. Recomendación especial del sommelier.",
    flavors: ["Fruta roja fresca", "Violeta", "Especias"],
    flavorColors: ["#E05C5C", "#7B68EE", "#8B3A1A"],
    stats: { body: 3, acidity: 3, tannin: 2, sweetness: 1 },
    pairings: ["Charcutería y embutidos", "Carnes ligeras y aves", "Pizza y pasta con salsa", "Platillos con notas umami"],
    serve: "13–15°C", glass: "Copa borgoña",
  },
  {
    id: "sauvignon-blanc-2022", line: "dos-buhos", name: "Sauvignon Blanc 2022", style: "Blanco Fresco", color: "#C6CE5E", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "El blanco con el que nació Dos Búhos.",
    description: "El blanco varietal con el que arrancó la historia de Dos Búhos — vivo, con notas de maracuyá y hierba fresca. Por debajo de 8°C se apagan sus aromas.",
    flavors: ["Maracuyá", "Hierba fresca", "Cítricos"],
    flavorColors: ["#F0A868", "#7FA65A", "#F2C94C"],
    stats: { body: 2, acidity: 4, tannin: 0, sweetness: 1 },
    pairings: ["Pescados y mariscos", "Ceviches y aguachiles", "Ensaladas verdes y hierbas", "Quesos frescos"],
    serve: "8–10°C", glass: "Copa de vino blanco",
  },
  {
    id: "semillon-sauvignon-blanc-2021", line: "dos-buhos", name: "Semillon–Sauvignon Blanc 2021", style: "Blanco con Cuerpo", color: "#D4B84A", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "Cuerpo y frescura en equilibrio.",
    description: "El semillón aporta cuerpo y textura; el sauvignon blanc, frescura. Un blanco con más peso — no confundirlo con el Sauvignon Blanc 2022.",
    flavors: ["Cítricos", "Pera", "Notas cremosas"],
    flavorColors: ["#F2C94C", "#A8C5A0", "#E8D5B0"],
    stats: { body: 3, acidity: 4, tannin: 0, sweetness: 1 },
    pairings: ["Pasta cremosa o con mariscos", "Aves asadas o a la plancha", "Risotto y cereales", "Quesos de pasta blanda"],
    serve: "8–10°C", glass: "Copa de vino blanco",
  },
  {
    id: "tempranillo-rose-2024", line: "dos-buhos", name: "Tempranillo Rosé 2024", style: "Rosado Versátil", color: "#E58A9C", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "El comodín de la carta — va bien con casi todo el menú.",
    description: "Rosado fresco de uva tempranillo, el más versátil del menú. Fresa y frutos rojos frescos. No es 'solo de verano' — es un vino serio y versátil.",
    flavors: ["Fresa", "Frutos rojos", "Flores"],
    flavorColors: ["#F08080", "#E05C5C", "#FF9EBC"],
    stats: { body: 2, acidity: 4, tannin: 0, sweetness: 1 },
    pairings: ["Aperitivo y botanas", "Aves y carnes ligeras", "Mariscos y pescados", "Platillos frescos y verduras a la plancha"],
    serve: "10–12°C", glass: "Copa de vino blanco",
  },
  {
    id: "syrah-joven-2024", line: "dos-buhos", name: "Syrah joven 2024", style: "Tinto Joven Especiado", color: "#3B1F4E", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "Un tinto 'de entrada' con carácter, listo para disfrutarse desde ya.",
    description: "Tinto joven y especiado, sin guarda. Mora, pimienta negra y violeta — carácter desde la primera copa. No presentarlo como tinto de guarda.",
    flavors: ["Mora", "Pimienta negra", "Violeta"],
    flavorColors: ["#2D0B5E", "#1A1A1A", "#7B68EE"],
    stats: { body: 3, acidity: 3, tannin: 3, sweetness: 1 },
    pairings: ["Carnes asadas y a las brasas", "Chorizos y embutidos especiados", "Platillos con masa y salsa roja", "Aves a las brasas"],
    serve: "16–18°C", glass: "Copa borgoña",
  },
  {
    id: "grenache-gran-reserva-2021", line: "dos-buhos", name: "Grenache Gran Reserva 2021", style: "Tinto Gran Reserva Elegante", color: "#C0392B", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "Gran Reserva no significa pesado — significa cuidado en su elaboración.",
    description: "Gran Reserva elegante con fresa madura, especias dulces y un toque terroso. La respuesta perfecta para quien quiere 'Gran Reserva pero no muy fuerte'.",
    flavors: ["Fresa madura", "Especias dulces", "Toque terroso"],
    flavorColors: ["#F08080", "#D4925A", "#8B6914"],
    stats: { body: 3, acidity: 4, tannin: 3, sweetness: 1 },
    pairings: ["Pescados grasos (salmón, atún)", "Aves asadas o estofadas", "Cerdo con especias suaves", "Verduras asadas y de raíz"],
    serve: "14–16°C", glass: "Copa borgoña",
  },
  {
    id: "tempranillo-gran-reserva-2022", line: "dos-buhos", name: "Tempranillo Gran Reserva 2022", style: "Tinto Gran Reserva", color: "#7A1F2B", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "El 'hermano mayor' del Tempranillo 2021 de Línea 1524.",
    description: "La expresión más seria del tempranillo de la casa. Cuero, vainilla y tabaco, resultado de su crianza. Recomendación especial del sommelier.",
    flavors: ["Cuero", "Vainilla", "Tabaco"],
    flavorColors: ["#8B6914", "#F5DEB3", "#A0936A"],
    stats: { body: 4, acidity: 3, tannin: 4, sweetness: 1 },
    pairings: ["Cortes de carne roja a la plancha", "Cordero y caza", "Quesos curados e intensos", "Estofados y guisos largos"],
    serve: "16–18°C", glass: "Copa bordalesa",
  },
  {
    id: "cabernet-franc-gran-reserva-2022", line: "dos-buhos", name: "Cabernet Franc Gran Reserva 2022", style: "Tinto Gran Reserva Herbal", color: "#8E3B2F", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "El cabernet 'diferente' — carácter herbal elegante.",
    description: "Tinto Gran Reserva con carácter herbal: pimiento rojo asado y grosella. Ideal para quien busca algo distinto a un cabernet sauvignon clásico.",
    flavors: ["Pimiento rojo asado", "Grosella", "Notas herbales"],
    flavorColors: ["#C0392B", "#8B1A2A", "#3D8B5A"],
    stats: { body: 3, acidity: 4, tannin: 4, sweetness: 1 },
    pairings: ["Aves de caza y pato", "Conejo y cordero joven", "Platillos con hierbas aromáticas", "Carnes rojas con especias verdes"],
    serve: "16–18°C", glass: "Copa bordalesa",
  },
  {
    id: "cabernet-sauvignon-gran-reserva-2022", line: "dos-buhos", name: "Cabernet Sauvignon Gran Reserva 2022", style: "Tinto Gran Reserva Estructurado", color: "#4A2440", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "El tinto 'más serio' de la casa.",
    description: "El tinto más estructurado de la línea: cassis, cedro y chocolate amargo, con taninos pulidos por la crianza. Recomendación especial del sommelier.",
    flavors: ["Cassis", "Cedro", "Chocolate amargo"],
    flavorColors: ["#1A1A6E", "#6B4E0A", "#4A2C1A"],
    stats: { body: 5, acidity: 3, tannin: 5, sweetness: 1 },
    pairings: ["Cortes premium madurados", "Cordero y caza mayor", "Quesos muy curados", "Salsas y reducciones intensas"],
    serve: "16–18°C", glass: "Copa bordalesa", note: "Decantar 20–30 min",
  },
  {
    id: "aglianico-gran-reserva-2023", line: "dos-buhos", name: "Aglianico Gran Reserva 2023", style: "Tinto Gran Reserva Robusto", color: "#6E2233", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "El vino 'de ocasión especial' — edición limitada.",
    description: "El tinto más robusto del menú: cereza negra, especias y cuero. Venta limitada a una botella por cliente — menciónalo como parte de su exclusividad.",
    flavors: ["Cereza negra", "Especias", "Cuero"],
    flavorColors: ["#6B1A2A", "#8B3A1A", "#8B6914"],
    stats: { body: 5, acidity: 4, tannin: 5, sweetness: 1 },
    pairings: ["Carnes rojas robustas y de caza", "Cordero asado", "Guisos de especias intensas", "Quesos muy maduros"],
    serve: "16–18°C", glass: "Copa bordalesa", note: "1 botella por cliente",
  },
  {
    id: "seleccion-especial-2020", line: "dos-buhos", name: "Selección Especial 2020", style: "Mezcla Insignia", color: "#5E2A4D", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "Lo mejor de tres vinos en una sola copa.",
    description: "Cabernet Sauvignon, Cabernet Franc y Aglianico en la mezcla insignia de la casa. Fruta negra, especias y cedro. Recomendación especial del sommelier.",
    flavors: ["Fruta negra", "Especias", "Cedro"],
    flavorColors: ["#2D0B3E", "#8B3A1A", "#6B4E0A"],
    stats: { body: 5, acidity: 4, tannin: 5, sweetness: 1 },
    pairings: ["Cortes de res premium", "Caza mayor y cordero", "Ocasión especial y celebración", "Salsas de reducción complejas"],
    serve: "16–18°C", glass: "Copa bordalesa",
  },
  {
    id: "montepulciano", line: "fortificados", name: "Montepulciano", style: "Fortificado", color: "#8B4A2A", wineType: "red",
    origin: "San Miguel de Allende · Altura", tagline: "Perfecto como digestivo o con el postre.",
    description: "Fortificado con notas de pasas, nuez y caramelo. Se sirve en copa jerez u oporto — el cierre elegante de la comida.",
    flavors: ["Pasas", "Nuez", "Caramelo"],
    flavorColors: ["#6E3060", "#A0936A", "#C08A3E"],
    stats: { body: 4, acidity: 3, tannin: 3, sweetness: 3 },
    pairings: ["Postres de chocolate oscuro", "Frutas secas y nueces", "Quesos azules", "Digestivo al final de la comida"],
    serve: "12–14°C", glass: "Copa jerez / oporto",
  },
  {
    id: "vin-dorange-amere", line: "fortificados", name: "Vin d'Orange Amère", style: "Aperitivo Cítrico-Amargo", color: "#D97B2E", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "La manera perfecta de abrir el apetito con algo distinto.",
    description: "Aperitivo cítrico-amargo con naranja amarga, hierbas y especias. Se sirve frío antes de la comida.",
    flavors: ["Naranja amarga", "Hierbas", "Especias"],
    flavorColors: ["#D08A3E", "#7FA65A", "#8B3A1A"],
    stats: { body: 3, acidity: 3, tannin: 0, sweetness: 2 },
    pairings: ["Aperitivo antes de comer", "Botanas y snacks", "Charcutería ligera", "Aceitunas y encurtidos"],
    serve: "8–10°C", glass: "Copa de vino blanco",
  },
  {
    id: "vermouth", line: "fortificados", name: "Vermouth", style: "Aromatizado Fortificado", color: "#B0713A", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "Versátil como aperitivo o en coctelería.",
    description: "Fortificado aromatizado con hierbas, especias y cítricos. Se sirve frío solo, con hielo o en coctelería.",
    flavors: ["Hierbas", "Especias", "Cítricos"],
    flavorColors: ["#7FA65A", "#8B3A1A", "#F2C94C"],
    stats: { body: 3, acidity: 3, tannin: 0, sweetness: 2 },
    pairings: ["Aperitivo solo o con hielo", "Coctelería y mezclados", "Botanas y tapas", "Aceitunas y encurtidos"],
    serve: "Frío", glass: "Vaso bajo o copa con hielo",
  },
  {
    id: "chenin-blanc", line: "dos-buhos", name: "Chenin Blanc", style: "Blanco Seco", color: "#D4A94A", wineType: "white",
    origin: "San Miguel de Allende · Altura", tagline: "Floral, mineral y refrescante.",
    description: "El más versátil de la bodega. La altitud le da una acidez vibrante y una frescura que pocas regiones logran. Notas de manzana verde y flores blancas con un fondo mineral volcánico.",
    flavors: ["Manzana verde", "Cítrico", "Flor de manzanilla", "Mineral", "Miel"],
    flavorColors: ["#A8C5A0", "#F2C94C", "#E8D5B0", "#B0C4D8", "#E8B84B"],
    stats: { body: 2, acidity: 4, tannin: 0, sweetness: 1 },
    pairings: ["Mariscos y pescados blancos", "Vegetales frescos y asados", "Ceviches y aguachiles", "Queso fresco y suave"],
    serve: "8–10°C", glass: "Copa de vino blanco",
  },
];

const STAT_LABELS: Record<string, string> = { body: "Cuerpo", acidity: "Acidez", tannin: "Tanino" };

/* ── Sub-components ─────────────────────────────────────────────────────── */

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span style={{ fontSize: "10px", color: TEXT_MUTED, width: "52px", flexShrink: 0 }}>{label}</span>
      <div className="flex gap-0.5 flex-1">
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className="h-1.5 flex-1 rounded-full transition-colors"
            style={i < value ? { backgroundColor: color, opacity: 1 } : { background: "rgba(255,255,255,0.10)" }}
          />
        ))}
      </div>
    </div>
  );
}

export function WineCard({ wine }: { wine: typeof WINES[0] }) {
  const [open, setOpen] = useState(false);
  const isWhite = wine.wineType === "white";
  return (
    <div
      style={{
        background: CARD_BG,
        border: `1px solid ${BORDER}`,
        borderRadius: "14px",
        overflow: "hidden",
      }}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left"
        style={{ padding: "12px 14px" }}
      >
        <div className="flex items-center gap-3">
          <div
            style={{
              width: "4px",
              height: "36px",
              borderRadius: "9999px",
              backgroundColor: wine.color,
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-serif" style={{ fontSize: "15px", color: TEXT_PRIMARY, fontWeight: 500 }}>
                {wine.name}
              </p>
              {(wine as { note?: string }).note && (
                <span
                  style={{
                    fontSize: "9px",
                    background: "rgba(201,166,107,0.10)",
                    color: GOLD,
                    border: `1px solid rgba(201,166,107,0.25)`,
                    borderRadius: "9999px",
                    padding: "2px 7px",
                    fontWeight: 600,
                    letterSpacing: "0.04em",
                  }}
                >
                  {(wine as { note?: string }).note}
                </span>
              )}
            </div>
            <p style={{ fontSize: "11px", color: TEXT_MUTED }}>{wine.style} · {wine.serve}</p>
            <p style={{ fontSize: "11px", color: "rgba(247,245,242,0.45)", fontStyle: "italic", marginTop: "1px" }}>
              {wine.tagline}
            </p>
          </div>
          {open
            ? <ChevronUp size={15} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
            : <ChevronDown size={15} style={{ color: TEXT_MUTED, flexShrink: 0 }} />
          }
        </div>
      </button>

      {open && (
        <div
          style={{
            padding: "0 14px 14px",
            borderTop: `1px solid ${BORDER}`,
            paddingTop: "12px",
          }}
        >
          <p style={{ fontSize: "13px", lineHeight: 1.65, color: TEXT_PRIMARY, marginBottom: "12px" }}>
            {wine.description}
          </p>
          <p style={{ fontSize: "10px", color: TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
            Perfil de Sabores
          </p>
          <div className="flex flex-wrap gap-1.5" style={{ marginBottom: "12px" }}>
            {wine.flavors.map((f, i) => (
              <span
                key={f}
                style={{
                  fontSize: "11px",
                  padding: "3px 10px",
                  borderRadius: "9999px",
                  backgroundColor: wine.flavorColors[i] ?? wine.color,
                  color: "#fff",
                  fontWeight: 500,
                }}
              >
                {f}
              </span>
            ))}
          </div>
          <p style={{ fontSize: "10px", color: TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
            Estructura
          </p>
          <div className="space-y-1.5" style={{ marginBottom: "12px" }}>
            {Object.entries(STAT_LABELS)
              .filter(([k]) => !(isWhite && k === "tannin"))
              .map(([k, label]) => (
                <StatBar key={k} label={label} value={wine.stats[k as keyof typeof wine.stats]} color={wine.color} />
              ))}
          </div>
          <p style={{ fontSize: "10px", color: TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
            Maridajes
          </p>
          <div className="flex flex-wrap gap-1.5" style={{ marginBottom: "8px" }}>
            {wine.pairings.map((p) => (
              <span
                key={p}
                style={{
                  fontSize: "11px",
                  padding: "3px 10px",
                  borderRadius: "9999px",
                  border: `1px solid rgba(201,166,107,0.22)`,
                  background: "rgba(201,166,107,0.05)",
                  color: "rgba(247,245,242,0.75)",
                }}
              >
                {p}
              </span>
            ))}
          </div>
          <p style={{ fontSize: "10px", color: TEXT_MUTED }}>
            Servir en: <span style={{ fontWeight: 600, color: TEXT_PRIMARY }}>{wine.glass}</span>
          </p>
        </div>
      )}
    </div>
  );
}

/* ── Full catalog (read-through) ────────────────────────────────────────── */

export default function WineGuide() {
  return (
    <div>
      <div
        style={{
          background: "linear-gradient(135deg,rgba(201,166,107,0.08) 0%,rgba(8,12,20,0.72) 100%)",
          border: `1px solid rgba(201,166,107,0.28)`,
          borderRadius: "12px",
          padding: "12px 14px",
          marginBottom: "16px",
        }}
      >
        <p style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.10em", textTransform: "uppercase", color: GOLD, marginBottom: "6px" }}>
          Nuestras Líneas
        </p>
        <p style={{ fontSize: "12px", lineHeight: 1.65, color: TEXT_PRIMARY, margin: 0 }}>
          Cada una de nuestras líneas representa una forma distinta de entender el vino y de vivir la experiencia.
          Línea 1524 celebra el legado vinícola e historia del vino en México. Línea Espontáneo celebra la
          autenticidad del vino natural, con fermentaciones sin intervención y mínima manipulación. Línea Dos Búhos
          reúne los vinos que mejor representan la esencia e identidad de nuestro viñedo, incluyendo nuestras
          etiquetas Gran Reserva.
        </p>
      </div>
      <div className="space-y-5">
        {WINE_LINES.map((ln) => {
          const lineWines = WINES.filter((w) => w.line === ln.key);
          if (lineWines.length === 0) return null;
          return (
            <div key={ln.key}>
              <div style={{ marginBottom: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div style={{ width: "3px", height: "13px", borderRadius: "2px", background: GOLD, flexShrink: 0 }} />
                  <p style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: TEXT_PRIMARY, margin: 0 }}>
                    {ln.label} <span style={{ color: "rgba(201,166,107,0.60)", fontWeight: 600 }}>{lineWines.length}</span>
                  </p>
                </div>
                <p style={{ fontSize: "11px", color: TEXT_MUTED, marginTop: "3px" }}>{ln.blurb}</p>
              </div>
              <div className="space-y-2">
                {lineWines.map((wine) => (
                  <WineCard key={wine.id} wine={wine} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
