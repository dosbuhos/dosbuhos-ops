import { useMemo, useState, useRef } from "react";
import { useContent } from "@/hooks/useContent";
import { useSubmitQuiz, useCompletePracticalSession, useGetMyProgress, useRecordFlashcardSession, getGetMyProgressQueryKey, getGetLeaderboardQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, RotateCcw, CheckCircle, XCircle, CheckSquare, Square, Clock, Award, BookOpen, Wine, Users, UtensilsCrossed, BookMarked, MessageSquare, Target, Brain, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";

type PracticeMode = "menu" | "flashcards" | "quiz" | "quiz-service" | "quiz-active" | "quiz-food" | "review-wine" | "review-service" | "review-food" | "scripts" | "pocket-guide" | "sessions" | "daily-challenge";

const GOLD = "#C9A66B";
const TEXT_PRIMARY = "#F7F5F2";
const TEXT_MUTED = "rgba(247,245,242,0.60)";
const CARD_BG = "rgba(8,12,20,0.72)";
const BORDER = "rgba(201,166,107,0.20)";

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) & 0x7fffffff;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const DAILY_CHALLENGE_COUNT = 5;

function getDailyChallenge(questions: QuizQ[], retakeCount = 0): QuizQ[] {
  if (questions.length === 0) return [];
  const today = new Date().toDateString();
  let seed = 0;
  for (let i = 0; i < today.length; i++) seed = (seed * 31 + today.charCodeAt(i)) & 0x7fffffff;
  // Shuffle once per day, then use retakeCount as a sliding window offset.
  // This guarantees a different (non-overlapping) set on each retake.
  const shuffled = seededShuffle(questions, seed);
  const n = Math.min(DAILY_CHALLENGE_COUNT, shuffled.length);
  const offset = (retakeCount * n) % shuffled.length;
  const end = offset + n;
  return end <= shuffled.length
    ? shuffled.slice(offset, end)
    : [...shuffled.slice(offset), ...shuffled.slice(0, end - shuffled.length)];
}

function loadDailyRetakeCount(): number {
  try {
    const today = new Date().toDateString();
    const stored = localStorage.getItem("dosburros-daily-retake");
    if (!stored) return 0;
    const parsed = JSON.parse(stored) as { date: string; count: number };
    return parsed.date === today ? parsed.count : 0;
  } catch { return 0; }
}

function saveDailyRetakeCount(count: number): void {
  const today = new Date().toDateString();
  localStorage.setItem("dosburros-daily-retake", JSON.stringify({ date: today, count }));
}

const PRACTICAL_TRACKS = [
  {
    track: "catas",
    label: "Catas con Sommelier",
    icon: "🍷",
    coordinator: "Coordinado con el Sommelier",
    sessions: [
      { id: "cata-1", label: "Cata Nivel 1", description: "Introducción sensorial a los vinos de la casa. Se analizan vista, nariz y boca en 3-4 vinos guiados por el sommelier. Objetivo: desarrollar vocabulario básico de cata." },
      { id: "cata-2", label: "Cata Nivel 2", description: "Profundización en vocabulario y descripción enológica. Se practican comparaciones entre varietales y estilos para describir con precisión frente al cliente." },
      { id: "cata-3", label: "Cata Nivel 3", description: "Cata con maridaje real: cada vino se sirve con el platillo correspondiente del menú. Se analizan contrastes y complementos en tiempo real con orientación del sommelier." },
      { id: "cata-simulacro", label: "Simulacro de Cata", description: "Presentación de dos vinos frente al sommelier y compañeros como si fueran clientes. Se evalúa vocabulario, confianza y capacidad de recomendación." },
    ],
  },
  {
    track: "servicio",
    label: "Capacitación de Servicio",
    icon: "🤝",
    coordinator: "Coordinado con el Capitán de Meseros",
    sessions: [
      { id: "servicio-cap-1", label: "Servicio Nivel 1", description: "Revisión del protocolo completo de servicio: llegada del cliente, presentación, tiempos y despedida. Role-play de las situaciones más frecuentes." },
      { id: "servicio-cap-2", label: "Servicio Nivel 2", description: "Situaciones avanzadas: mesas difíciles, clientes impacientes, errores de cocina, cambios de orden. El capitán guía el role-play de cada escenario real." },
      { id: "servicio-cap-3", label: "Servicio Nivel 3", description: "Refinamiento de detalles: postura, tono de voz, lenguaje corporal y manejo de tiempos. La diferencia entre buen servicio y servicio memorable." },
      { id: "servicio-simulacro", label: "Simulacro de Servicio", description: "Turno completo supervisado por el capitán de meseros. Se evalúa el flujo total del servicio con comensales reales o en role-play de mesa completa." },
    ],
  },
  {
    track: "menu",
    label: "Capacitación de Menú",
    icon: "🍽️",
    coordinator: "Coordinado con el Chef",
    sessions: [
      { id: "menu-cap-1", label: "Menú Nivel 1", description: "El chef presenta cada platillo: ingredientes principales, técnica de preparación, origen de los productos y los puntos clave de conversación con el cliente." },
      { id: "menu-cap-2", label: "Menú Nivel 2", description: "Sesión conjunta con sommelier y chef: se analizan las combinaciones vino-platillo del menú y se practican las recomendaciones de maridaje específicas." },
      { id: "menu-cap-3", label: "Menú Nivel 3", description: "El arte de describir un platillo para que el cliente quiera pedirlo. Palabras clave para cada plato y cómo adaptar la descripción a distintos tipos de cliente." },
      { id: "menu-simulacro", label: "Simulacro de Menú", description: "Presentación completa del menú a un panel (chef, sommelier, capitán) como si fueran clientes. Se evalúa confianza, precisión y capacidad de seducir con las palabras." },
    ],
  },
];

interface FlashCard {
  front: string;
  back: string;
  category: "wine" | "food" | "service";
}

const WINE_FLASHCARDS: FlashCard[] = [
  { category: "wine", front: "Moscato Giallo Espumoso 2022 — ¿Qué tipo de vino es?", back: "Espumoso aromático de Línea 1524, con notas de azahar y durazno. Se sirve a 6-8°C en copa flauta." },
  { category: "wine", front: "Moscato Giallo 2022 — ¿Qué lo caracteriza?", back: "Blanco aromático tranquilo de Línea 1524, con notas de flores blancas y pera. Servir a 8-10°C." },
  { category: "wine", front: "Mosaico Blanco 2023 — ¿Qué uvas lo componen?", back: "Sauvignon Blanc, Semillón y Moscato Giallo — la mezcla de nuestras tres uvas blancas insignia." },
  { category: "wine", front: "Mosaico Tinto 2022 — ¿Qué uvas lo componen?", back: "Tempranillo y Syrah — una mezcla joven y frutal de Línea 1524." },
  { category: "wine", front: "Tempranillo 2021 (1524) — ¿Qué representa la Línea 1524?", back: "Homenaje a la llegada de las primeras vides a México — el legado vinícola del país." },
  { category: "wine", front: "Moscato Giallo Pet-Nat 2023 — ¿Qué significa \"Pet-Nat\"?", back: "Es la abreviatura de Pétillant Naturel — \"espumoso natural\" en francés. Es el método ancestral: el vino se embotella antes de terminar la fermentación y las burbujas nacen solas en la botella, sin intervención. Vivo y espontáneo. Se sirve a 6-8°C." },
  { category: "wine", front: "Sauvignon Blanc 2023 (Espontáneo) — ¿En qué se diferencia del Sauvignon Blanc de Dos Búhos?", back: "Mínima intervención, Línea Espontáneo — fermentación natural que deja hablar a la uva." },
  { category: "wine", front: "Anaranjado 2024 — ¿Qué es un \"vino naranja\"?", back: "Blanco vinificado con contacto de piel, con notas de naranja y té. Para el comensal curioso." },
  { category: "wine", front: "Cabernet Sauvignon 2023 (Espontáneo) — ¿Qué lo distingue del Gran Reserva?", back: "Mínima intervención, sin crianza extendida — estructura clásica con carácter natural." },
  { category: "wine", front: "Petite Sirah 2023 — ¿Qué es la maceración carbónica?", back: "Técnica que resalta la fruta fresca. Servir ligeramente frío, a 13-15°C." },
  { category: "wine", front: "Sauvignon Blanc 2022 (Dos Búhos) — ¿Por qué es especial?", back: "Es el vino con el que inició la historia de Dos Búhos — fresco, cítrico y de acidez alta." },
  { category: "wine", front: "Semillon–Sauvignon Blanc 2021 — ¿Qué aporta el semillón?", back: "Cuerpo y textura — el sauvignon blanc aporta la frescura. Equilibrio entre ambos." },
  { category: "wine", front: "Tempranillo Rosé 2024 — ¿Por qué es \"versátil\"?", back: "Marida con casi cualquier platillo del menú — el comodín de la carta." },
  { category: "wine", front: "Syrah joven 2024 — ¿Qué notas tiene?", back: "Mora, pimienta negra y violeta. Un tinto joven listo para disfrutarse desde ya." },
  { category: "wine", front: "Grenache Gran Reserva 2021 — ¿Qué notas tiene?", back: "Fresa madura, especias dulces y un toque terroso. Gran Reserva no significa pesado." },
  { category: "wine", front: "Tempranillo Gran Reserva 2022 — ¿En qué se diferencia del Tempranillo 2021?", back: "Crianza que aporta cuero, vainilla y tabaco — la expresión más seria del tempranillo de la casa." },
  { category: "wine", front: "Cabernet Franc Gran Reserva 2022 — ¿Qué nota lo distingue del Cabernet Sauvignon?", back: "Notas herbales y pimiento rojo asado — el cabernet \"diferente\"." },
  { category: "wine", front: "Cabernet Sauvignon Gran Reserva 2022 — ¿Cuánto se recomienda decantarlo?", back: "20-30 minutos — nunca servirlo sin decantar. Servir a 16-18°C." },
  { category: "wine", front: "Aglianico Gran Reserva 2023 — ¿Restricción de venta?", back: "Una botella por cliente — edición limitada. Menciónalo como parte de su exclusividad." },
  { category: "wine", front: "Selección Especial 2020 — ¿Qué tres varietales la componen?", back: "Cabernet Sauvignon, Cabernet Franc y Aglianico — la mezcla insignia de la casa." },
  { category: "wine", front: "Montepulciano — ¿Cuándo se ofrece?", back: "Como digestivo o con el postre. Fortificado con notas de pasas, nuez y caramelo." },
  { category: "wine", front: "Vin d'Orange Amère — ¿Qué tipo de bebida es?", back: "Aperitivo cítrico-amargo — servir frío antes de la comida." },
  { category: "wine", front: "Vermouth — ¿Cómo se sirve?", back: "Frío solo, con hielo, o en coctelería. Fortificado aromatizado con hierbas y especias." },
  { category: "wine", front: "¿Por qué se llama \"Línea Espontáneo\"?", back: "Fermentaciones sin intervención, mínima manipulación — celebra la autenticidad del vino natural." },
  { category: "wine", front: "¿Qué vino tiene venta limitada a una botella por cliente?", back: "Aglianico Gran Reserva 2023 — el tinto más robusto del menú, edición limitada." },
  { category: "wine", front: "Dos Búhos Chenin Blanc", back: "Vino blanco seco y mineral. Notas de pera, melón y piedra mojada. Ligero y refrescante — el más versátil de la carta. Ideal para quien busca algo fresco y elegante." },
  { category: "wine", front: "¿Con qué platillos brilla el Chenin Blanc?", back: "Ostiones, ceviche, aguachile de setas y ensaladas con vinagreta — su acidez y mineralidad lo hacen el blanco más versátil y gastronómico de la carta." },
  { category: "wine", front: "¿Qué premios internacionales ha ganado Dos Búhos?", back: "Oro Bacchus 2025 (Madrid) con Tempranillo y Vino Naranja · Doble Oro CMB (Concours Mondial de Bruxelles) 2024 con Grenache · Oro Los Angeles International Wine Awards 2025 con Moscato Giallo Pet Nat. Úsalos con cualquier cliente que dude de la calidad del vino mexicano." },
  { category: "wine", front: "¿De dónde viene el color del vino?", back: "De la piel de la uva, no del jugo. Blanco = solo jugo · Tinto = jugo + pieles · Rosado = pieles unas horas · Naranja = blanco fermentado con pieles, como tinto." },
  { category: "wine", front: "Los 9 estilos de vino — ¿para qué sirven?", back: "Más útil que memorizar uvas: espumoso, blanco ligero / con cuerpo / aromático, rosado, tinto ligero / medio / con cuerpo, y dulce o fortificado. Traduce el gusto del comensal a un estilo y tendrás la respuesta en segundos." },
  { category: "wine", front: "Sedimento o velo en un vino natural — ¿defecto?", back: "No — es la firma de un vino vivo de mínima intervención. Adelántate y cuéntalo con orgullo antes de que el comensal pregunte." },
  { category: "wine", front: "Las 5 claves de una etiqueta", back: "Productor, varietal, añada, región y alcohol. Al presentar la botella nombra productor, varietal y añada en una sola frase: 'el Grenache Gran Reserva 2021 de Dos Búhos'." },
  { category: "wine", front: "Las 5 características de todo vino", back: "Dulzor, acidez, taninos, alcohol y cuerpo. Ubica cualquier vino en estas cinco escalas y podrás describirlo como un sommelier. Casi todos los nuestros son secos." },
  { category: "wine", front: "Las 3 capas de aromas", back: "Primarios = la uva (fruta, flores) · Secundarios = la fermentación (levadura, pan — el Pet-Nat) · Terciarios = la crianza (vainilla, especias — las Gran Reserva)." },
  { category: "wine", front: "Temperaturas de servicio — resumen", back: "Espumoso 6–8°C · Blanco y rosado 8–12°C · Tinto ligero 14–16°C · Tinto con cuerpo 16–18°C. 'Ambiente' en México = demasiado caliente: 5–10 min de hielera lo arreglan." },
  { category: "wine", front: "¿Por qué servir solo 1/3 de copa de tinto?", back: "Para que el vino respire y libere aromas. Tinto = copa amplia, 1/3 · Blanco = copa cerrada, 1/2 · Espumoso = copa que proteja la burbuja. Siempre por el tallo." },
  { category: "wine", front: "¿Qué vinos se decantan y cuánto tiempo?", back: "Cabernet Sauvignon Gran Reserva y Aglianico: 20–30 minutos, vertiendo por la pared del decantador. Ofrécelo como una atención, no como un trámite." },
  { category: "wine", front: "El momento de oro para ofrecer la botella", back: "En la segunda copa del mismo vino: 'la botella ya les conviene y la abrimos aquí en la mesa'. Siempre desde el beneficio del comensal — y un 'no' se acepta con sonrisa." },
  { category: "wine", front: "¿Cómo hablar de precio con elegancia?", back: "Nunca te disculpes. Respalda con contexto: viñedo propio, cosecha a mano, levaduras nativas, producción limitada. Y respeta igual la copa sencilla que la Gran Reserva." },
  { category: "wine", front: "Historia Dos Búhos — lo esencial", back: "Familia de 4 generaciones · viñedo orgánico certificado por Oregon Tilth a 2,000 m en suelo volcánico · 100% cosecha propia (estate grown) · levaduras nativas · Oro Bacchus 2025 y Doble Oro CMB 2024 · en Nobu, Pujol y Quintonil — pero solo se compra aquí." },
];

const FOOD_FLASHCARDS: FlashCard[] = [
  { category: "food", front: "Un corte graso e intenso — ¿cómo lo maridas?", back: "Tinto de taninos firmes. Los taninos cortan la grasa y limpian el paladar entre cada bocado. Regla de oro: tanino + grasa = equilibrio. Di siempre el porqué en una frase." },
  { category: "food", front: "¿Cómo describes un corte premium al comensal?", back: "Palabras sensoriales: textura, marmoleo, punto de cocción y origen. 'Tierno, jugoso, con costra dorada.' Nunca inventes datos — describe lo que es verdad y propón el vino con razón." },
  { category: "food", front: "Ostiones al Natural — ¿cómo venderlos?", back: "Ostiones frescos con mignonette de vinagre de champagne y limón. El mar en boca. 'Son el mejor inicio de la noche — frescos, ligeros, y el maridaje con el Chenin Blanc es perfecto.'" },
  { category: "food", front: "¿Qué vino va con los Ostiones?", back: "Chenin Blanc siempre. La acidez del vino espeja la salinidad del ostión. La mineralidad del vino se une con el yodo del mar. El maridaje más clásico y elegante de la casa." },
  { category: "food", front: "Carpaccio de Res — descripción para el cliente", back: "Filete de res crudo, laminado muy finamente, con aceite de oliva extra virgen, alcaparras, parmesano y rúcula. Delicado, fresco, con texturas que se complementan en cada bocado." },
  { category: "food", front: "¿Qué vino va con el Carpaccio de Res?", back: "Grenache o Tempranillo joven. La ligereza del vino respeta la delicadeza del carpaccio. Evitar tintos muy tánicos — dominarían el platillo y lo harían desaparecer." },
  { category: "food", front: "Ensalada de la Huerta — ¿qué la hace especial?", back: "Ingredientes de origen local, de granjas cercanas a San Miguel de Allende. La filosofía farm-to-table en su expresión más pura: fresca, de temporada, con apoyo a productores regionales." },
  { category: "food", front: "¿Qué vino va con ensaladas con vinagreta?", back: "Chenin Blanc. La regla: el vino debe ser igual o más ácido que el aderezo. Si el vino es menos ácido, la vinagreta lo aplasta y sabe amargo. El Chenin siempre gana este duelo." },
  { category: "food", front: "Pulpo a la Brasa — ¿cómo describirlo?", back: "Pulpo mediterráneo cocido a baja temperatura por horas, luego braseado. Suave por dentro, con costra exterior. Con papas y pimentón ahumado. La técnica hace la diferencia." },
  { category: "food", front: "¿Qué vino va con el Pulpo a la Brasa?", back: "Grenache con sus notas de especias complementa el pimentón ahumado. Para versiones más ligeras o con limón, el Chenin Blanc también funciona muy bien." },
  { category: "food", front: "Cordero — ¿cómo describirlo y maridarlo?", back: "Rack de cordero, punto rosado, hierbas mediterráneas. Carne tierna con grasa aromática. Maridaje natural: Syrah — ambos tienen notas herbales y especiadas que se refuerzan mutuamente." },
  { category: "food", front: "¿Qué es el concepto farm-to-table del menú?", back: "Los ingredientes viajan de la granja a la mesa con el mínimo procesamiento. Proveedores locales de San Miguel de Allende. Temporalidad, frescura máxima y apoyo a la economía local." },
  { category: "food", front: "Risotto de Hongos — descripción y maridaje", back: "Arroz arbóreo cremoso con hongos silvestres de temporada, mantequilla, parmesano y trufa. Intenso, terroso, reconfortante. Marida con Tempranillo — sus notas terrosas se alinean perfectamente." },
  { category: "food", front: "Tabla de Quesos — ¿cómo guiar la selección?", back: "3-5 quesos de distintas leches y texturas. Ruta de maridaje: Grenache con frescos, Tempranillo con curados, Aglianico con los más añejos e intensos. Siempre de suave a intenso." },
  { category: "food", front: "Ceviche de Pescado — descripción y maridaje", back: "Pescado blanco fresco marinado en limón con cebolla morada, chile serrano y cilantro. Fresco, ácido, con picor suave. Maridaje ideal: Chenin Blanc. La acidez del vino sigue la del ceviche." },
  { category: "food", front: "¿Cómo describir un plato para que el cliente lo quiera pedir?", back: "Usa palabras sensoriales: textura + temperatura + sabor principal + origen especial. Ejemplo: 'Es tierno y cremoso por dentro, con costra dorada y crujiente, de res de libre pastoreo local.'" },
  { category: "food", front: "Sopa del Día — ¿cómo venderla bien?", back: "Pregunta al chef qué ingrediente especial tiene hoy. Ese es el gancho: 'Hoy tenemos sopa de huitlacoche con crema de epazote — un ingrediente muy especial, solo en temporada.'" },
  { category: "food", front: "Postre: Tarta de Chocolate — descripción y maridaje", back: "Chocolate negro 70%, ganache suave, base crocante de cacao y nuez, helado de vainilla de Papantla. Un vaso pequeño de Aglianico resalta el cacao y crea un finale memorable." },
  { category: "food", front: "¿Cómo manejar una restricción alimentaria?", back: "Siempre con solución, nunca con 'no'. Si alguien es vegetariano: 'Tenemos platillos perfectos: la ensalada de huerta, el risotto de hongos y la tabla de quesos.' Siempre 3+ opciones." },
  { category: "food", front: "¿Cómo recomendar un maridaje completo para una mesa?", back: "Pregunta los platillos principales. Propón: un blanco para empezar (ostiones, ensaladas), luego un tinto para los principales. 'Para los 4, una botella de cada uno queda perfecto.'" },
  { category: "food", front: "¿Congruente o contraste? — cómo decidir", back: "Pregúntate: ¿este plato necesita un eco (congruente: especias con especias) o un balance (contraste: acidez contra grasa)? Esa pregunta resuelve el 90% de los casos." },
  { category: "food", front: "La regla de las intensidades", back: "Un plato delicado se ahoga con un vino potente; un plato intenso apaga un vino ligero. Iguala intensidades — y que el vino sea igual o más ácido que el plato." },
  { category: "food", front: "Las 5 anclas del maridaje", back: "Fresco y ácido → Chenin Blanc · Graso e intenso → Aglianico · Ave rica y herbal → Cabernet Franc · Masa y especias → Syrah joven · Mesa variada → Tempranillo Rosé. Cada ancla enseña un principio: ajusta desde ahí." },
];

const SERVICE_FLASHCARDS: FlashCard[] = [
  { category: "service", front: "Protocolo de bienvenida — los primeros 30 segundos", back: "Contacto visual + sonrisa + saludo. 'Bienvenidos a Dos Búhos. Mi nombre es [nombre] y esta noche los atiendo yo.' Pausa. Luego presenta la carta. Los primeros 30 segundos definen todo." },
  { category: "service", front: "¿Cómo presentar el menú de vinos?", back: "No lo entregues y te vayas. Quédate: 'Puedo guiarlos con los vinos si me dicen qué van a comer.' Convierte el menú en una conversación, no en una lectura solitaria." },
  { category: "service", front: "¿Cómo manejar la queja de un cliente?", back: "1. Escucha sin interrumpir → 2. Disculpa genuina → 3. Di exactamente qué harás → 4. Hazlo de inmediato → 5. Regresa a verificar. Nunca discutas. Nunca pongas excusas." },
  { category: "service", front: "¿Cómo manejar un error de cocina?", back: "Infórmate primero. Ve antes de que pregunten: 'Su platillo tardará 5 minutos más — lo están preparando con cuidado.' Ofrece algo mientras esperan. La proactividad convierte el error en servicio." },
  { category: "service", front: "El cliente dice que el vino está malo. ¿Qué haces?", back: "Nunca discutas. Si tiene defecto real, cámbialo sin costo sin drama. Si está bien: 'Este vino tiene taninos muy presentes — ¿le gustaría probarlo con la comida? A menudo cambia totalmente.'" },
  { category: "service", front: "¿Cómo hacer una upsell natural de vino?", back: "Nunca 'el más caro'. 'Para el platillo que ordenaron, tengo el maridaje perfecto — ¿les cuento por qué?' La upsell exitosa suena como consejo de experto, no como venta." },
  { category: "service", front: "¿Cuándo y cómo re-servir vino?", back: "Re-sirve cuando la copa esté a 1/3. No preguntes — actúa. Si la botella terminó: '¿Continuamos con otra o prefieren algo diferente?' Nunca dejes la botella vacía sobre la mesa sin propuesta." },
  { category: "service", front: "¿Cómo manejar a un cliente impaciente?", back: "'Entiendo que llevan esperando — ya verifiqué y su orden sale en menos de 5 minutos.' La transparencia reduce la tensión. Actúa de inmediato. Regresa a informar. Nunca desaparezcas." },
  { category: "service", front: "¿Qué hacer si no sabes la respuesta a una pregunta?", back: "Nunca inventes. 'Excelente pregunta — permítame verificarlo con el sommelier.' La honestidad profesional genera más confianza que una respuesta incorrecta. Siempre regresa con la información." },
  { category: "service", front: "¿Cómo describir Dos Búhos a alguien que nunca lo ha visitado?", back: "'Bodega familiar mexicana, 4 generaciones, viñedos orgánicos a 2,000m en Guanajuato. Ganamos Oro en el Bacchus 2025 en Madrid y nuestros vinos están en Nobu y Pujol. Todo lo que sirves esta noche es de autor.'" },
  { category: "service", front: "¿Cómo manejar una mesa que habla demasiado alto?", back: "No confrontes directamente. Acércate con naturalidad y baja el tono de tu voz al hablar — muchas veces ellos lo siguen inconscientemente. Si persiste, avisa al capitán discretamente." },
  { category: "service", front: "Cierre de mesa — los últimos 5 minutos", back: "Ofrece café o digestivo. Si los ves listos, presenta la cuenta sin que la pidan. 'Ha sido un placer atenderlos. ¿Puedo hacer algo más antes de que se retiren?' La despedida define el recuerdo." },
  { category: "service", front: "¿Cómo manejar a un cliente que envía el platillo de regreso?", back: "Nunca cuestionas al cliente. '¿Cómo puedo ajustarlo para que quede perfecto?' → Lleva la información a cocina → Regresa en 3 min con solución. El cliente tiene razón. La cocina tiene opciones." },
  { category: "service", front: "¿Cómo comportarse durante el servicio sin mesa activa?", back: "Postura correcta, ojos en el salón. Anticipa: ¿quién necesita agua?, ¿quién terminó el plato?, ¿quién busca al mesero con la mirada? Nunca usar el celular. Siempre activo y presente." },
  { category: "service", front: "¿Cómo recibir a clientes VIP o frecuentes?", back: "Si conoces el nombre, úsalo: 'Sr. González, qué gusto verlo.' Si recuerdas su vino: 'El Tempranillo que tanto le gusta lo tenemos disponible.' Esos detalles son los que hacen que regresen." },
  { category: "service", front: "¿Cuál es la diferencia entre un mesero y un anfitrión?", back: "El mesero sirve. El anfitrión cuida. Un anfitrión anticipa la sed antes de que el cliente pida agua, nota que alguien se incomoda y actúa, hace que cada mesa sienta que tiene atención total." },
  { category: "service", front: "¿Cómo manejar una mesa de negocios?", back: "Discreción total. Mínima interrupción. Sirve silenciosamente, no comentes la conversación. Cuando necesiten algo, responde rápido y retírate. Tu presencia ideal es casi invisible." },
  { category: "service", front: "¿Cómo manejar una celebración (cumpleaños, aniversario)?", back: "Si sabes que hay una celebración: prepara algo especial sin que lo pidan (postre de la casa, servilleta especial). El momento que no esperaban es el que se quedan para siempre." },
  { category: "service", front: "Protocolo de servicio del vino — paso a paso", back: "1. Presentar etiqueta al anfitrión → 2. Abrir frente a la mesa → 3. Mostrar el corcho → 4. Servir pequeña muestra al anfitrión → 5. Servir todos los comensales → 6. Regresar al anfitrión." },
  { category: "service", front: "El estándar de excelencia Dos Búhos", back: "No es perfección técnica — es presencia, intención y calidez. Puede haber un error en la comida, pero si el servicio fue extraordinario, el cliente regresa. El servicio es el producto real." },
  { category: "service", front: "La regla 95/5 (Unreasonable Hospitality)", back: "Administra el 95% de la operación al centavo — y gasta el 5% 'tontamente': la copa invitada, el postre sorpresa, los dos minutos extra de historia. Eso es lo que los invitados cuentan al llegar a casa." },
  { category: "service", front: "Servicio vs. Hospitalidad (Setting the Table)", back: "Servicio = QUÉ entregas (técnica, medible con checklist). Hospitalidad = CÓMO haces sentir a la persona (diálogo). El servicio te hace competente; la hospitalidad te hace inolvidable." },
  { category: "service", front: "Satisfecho no es suficiente (Raving Fans)", back: "El cliente 'satisfecho' solo dice que no pasó nada malo — se irá con quien ofrezca algo mejor. Busca fans incondicionales: cumple siempre lo prometido y mejora 1% cada día." },
  { category: "service", front: "El Factor Fred", back: "Fred era un cartero que convirtió su ruta en servicio extraordinario. No existe trabajo ordinario — solo maneras ordinarias de hacerlo. Crea valor sin gastar dinero: atención genuina, una historia, un detalle." },
  { category: "service", front: "Picos y finales (The Power of Moments)", back: "Los invitados no recuerdan cada minuto — recuerdan los picos y el final. Crea un momento memorable por mesa y cuida la despedida tanto como la llegada." },
];

function FlashcardDeck({ cards, onBack, onComplete }: { cards: FlashCard[]; onBack: () => void; onComplete?: (cardsViewed: number) => void }) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [maxSeen, setMaxSeen] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [swipeHint, setSwipeHint] = useState<"left" | "right" | null>(null);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isSwipeRef = useRef(false);

  const next = () => {
    setFlipped(false);
    const newIdx = Math.min(idx + 1, cards.length - 1);
    setMaxSeen(m => Math.max(m, newIdx));
    setTimeout(() => setIdx(newIdx), 100);
  };
  const prev = () => {
    setFlipped(false);
    setTimeout(() => setIdx(i => Math.max(i - 1, 0)), 100);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    isSwipeRef.current = false;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (absDx > 55 && absDx > absDy * 1.5) {
      isSwipeRef.current = true;
      if (dx < 0 && idx < cards.length - 1) {
        setSwipeHint("left");
        setTimeout(() => setSwipeHint(null), 300);
        next();
      } else if (dx > 0 && idx > 0) {
        setSwipeHint("right");
        setTimeout(() => setSwipeHint(null), 300);
        prev();
      }
    }
  };
  const reset = () => { setIdx(0); setFlipped(false); setCompleted(false); };
  const finish = () => {
    if (!completed) {
      setCompleted(true);
      onComplete?.(maxSeen + 1);
    }
    onBack();
  };

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 px-4">
        <p className="text-muted-foreground text-center">No hay tarjetas disponibles.<br/>Revisa que haya vinos en el contenido.</p>
        <button onClick={onBack} className="mt-4 text-primary text-sm">Volver</button>
      </div>
    );
  }

  const card = cards[idx];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-4 pt-4">
        <button onClick={finish} className="flex items-center gap-1 text-muted-foreground text-sm">
          <ChevronLeft size={16} /> Volver
        </button>
        <span className="text-xs text-muted-foreground">{idx + 1} / {cards.length}</span>
        <button onClick={reset} className="text-muted-foreground">
          <RotateCcw size={16} />
        </button>
      </div>

      {/* Tarjeta */}
      <div className="px-4">
        {(() => {
          const catLabels: Record<string, { label: string; icon: string; color: string; bg: string }> = {
            wine:    { label: "Vinos",           icon: "🍷", color: "text-primary",     bg: "bg-primary/5 border-primary/20" },
            food:    { label: "Menú & Maridaje", icon: "🍽️", color: "text-accent",       bg: "bg-accent/10 border-accent/25" },
            service: { label: "Servicio",        icon: "🤝", color: "text-primary",         bg: "bg-muted/40 border-border" },
          };
          const cat = catLabels[card.category] ?? catLabels.wine;
          return (
            <div style={{ position: "relative" }}>
              {/* Swipe hint arrows */}
              {idx > 0 && (
                <div
                  style={{
                    position: "absolute",
                    left: "-2px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    zIndex: 2,
                    fontSize: "18px",
                    opacity: swipeHint === "right" ? 0.9 : 0.22,
                    transition: "opacity 0.15s ease",
                    pointerEvents: "none",
                    userSelect: "none",
                  }}
                >
                  ←
                </div>
              )}
              {idx < cards.length - 1 && (
                <div
                  style={{
                    position: "absolute",
                    right: "-2px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    zIndex: 2,
                    fontSize: "18px",
                    opacity: swipeHint === "left" ? 0.9 : 0.22,
                    transition: "opacity 0.15s ease",
                    pointerEvents: "none",
                    userSelect: "none",
                  }}
                >
                  →
                </div>
              )}
              <div
                className="flip-card w-full h-52 cursor-pointer"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onClick={() => {
                  if (!isSwipeRef.current) setFlipped(f => !f);
                  isSwipeRef.current = false;
                }}
                data-testid="flashcard"
              >
                <div className={`flip-card-inner w-full h-full relative ${flipped ? "flipped" : ""}`}>
                  <div className="flip-card-front absolute inset-0 bg-card border border-border rounded-2xl p-6 flex flex-col items-center justify-center shadow-sm">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">{cat.icon} {cat.label}</p>
                    <p className="text-xl font-serif text-center text-foreground leading-snug">{card.front}</p>
                    <p className="text-xs text-muted-foreground mt-4">Toca para ver · Desliza para navegar</p>
                  </div>
                  <div className={`flip-card-back absolute inset-0 border rounded-2xl p-6 flex flex-col items-center justify-center shadow-sm ${cat.bg}`}>
                    <p className={`text-xs uppercase tracking-wider mb-3 ${cat.color}`}>{cat.icon} {cat.label}</p>
                    <p className="text-sm text-center text-foreground leading-relaxed whitespace-pre-line">{card.back}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Navegación */}
      <div className="flex gap-3 px-4">
        <button
          onClick={prev}
          disabled={idx === 0}
          className="flex-1 py-3 rounded-xl border border-border text-sm font-medium text-foreground disabled:opacity-40 hover:bg-muted/50 transition-colors"
        >
          Anterior
        </button>
        {idx < cards.length - 1 ? (
          <button
            onClick={next}
            className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
            data-testid="button-next-flashcard"
          >
            Siguiente
          </button>
        ) : (
          <button
            onClick={finish}
            className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
            data-testid="button-finish-flashcards"
          >
            Finalizar
          </button>
        )}
      </div>
    </div>
  );
}

interface QuizQ {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

const FOOD_QUIZ_ID = "food-maridaje";

const FOOD_QUIZ_QUESTIONS: QuizQ[] = [
  {
    id: "fq1",
    question: "Un corte de carne muy graso y marmoleado — ¿qué estilo de vino lo equilibra?",
    options: [
      "Un blanco ligero — refresca entre bocados",
      "Un rosado dulce — el azúcar suaviza la grasa",
      "Un tinto de taninos firmes — los taninos cortan la grasa y limpian el paladar",
      "Ninguno — los cortes grasos no se maridan",
    ],
    correctIndex: 2,
    explanation: "Tanino + grasa = equilibrio. Los taninos secan el paladar y cortan la grasa — cada bocado vuelve a saber al primero.",
  },
  {
    id: "fq2",
    question: "¿Por qué un blanco ácido y mineral es ideal para mariscos frescos y salinos?",
    options: [
      "Porque los mariscos solo se sirven con blancos",
      "La acidez espeja la salinidad y la mineralidad se une con el yodo del mar",
      "Porque el blanco oculta el sabor del marisco",
      "Porque es el vino más frío de la carta",
    ],
    correctIndex: 1,
    explanation: "Acidez con salinidad y mineral con yodo — el maridaje clásico de mar. Por eso un blanco como el Chenin Blanc brilla con mariscos.",
  },
  {
    id: "fq3",
    question: "Un platillo de carne cruda, delicado y en láminas finas — ¿qué vino eliges?",
    options: [
      "El tinto más potente — la carne siempre pide potencia",
      "Un blanco dulce para contrastar",
      "Un tinto ligero y joven — respeta la delicadeza sin dominarla",
      "Cualquier vino funciona con carne",
    ],
    correctIndex: 2,
    explanation: "Iguala intensidades: un plato delicado se ahoga con un vino potente. Un tinto ligero y joven lo acompaña sin borrarlo.",
  },
  {
    id: "fq4",
    question: "¿Por qué una ensalada con vinagreta pide un vino de acidez alta?",
    options: [
      "Porque las ensaladas siempre piden vino blanco",
      "El vino debe ser igual o más ácido que el aderezo — si no, la vinagreta lo aplasta",
      "Porque el vino ácido oculta el sabor del aderezo",
      "Porque es el vino más ligero de la carta",
    ],
    correctIndex: 1,
    explanation: "Si el vino es menos ácido que la vinagreta, la vinagreta aplasta al vino y lo hace saber amargo.",
  },
  {
    id: "fq5",
    question: "Un platillo picante — ¿qué estilo de vino lo acompaña mejor?",
    options: [
      "Algo fresco, frutal y servido bien frío — lo fresco alivia el picante",
      "Un tinto de taninos firmes — potencia contra potencia",
      "Un vino de alcohol alto — el alcohol apaga el chile",
      "Ninguno — el picante no se marida",
    ],
    correctIndex: 0,
    explanation: "El contraste manda: frescura y fruta alivian el picante. Los taninos y el alcohol alto lo amplifican — evítalos.",
  },
  {
    id: "fq6",
    question: "Platillos de hongos y sabores terrosos — ¿qué buscas en el vino?",
    options: [
      "Taninos muy firmes para dominar el umami",
      "Mucha dulzura para contrastar",
      "Notas terrosas o algo de crianza, con taninos suaves — eco de lo terroso",
      "Solo espumosos — las burbujas limpian el paladar",
    ],
    correctIndex: 2,
    explanation: "El umami de los hongos pide congruencia: vinos con notas terrosas y taninos suaves. Los muy tánicos aplastan lo delicado.",
  },
  {
    id: "fq7",
    question: "¿Qué significa 'igualar intensidades' al maridar?",
    options: [
      "Servir el vino a la misma temperatura del platillo",
      "Plato delicado con vino ligero; plato intenso con vino con cuerpo",
      "Que el vino cueste lo mismo que el platillo",
      "Usar siempre el mismo vino para toda la mesa",
    ],
    correctIndex: 1,
    explanation: "Un plato delicado se ahoga con un vino potente, y un plato intenso apaga a un vino ligero. El peso de ambos debe ir parejo.",
  },
  {
    id: "fq8",
    question: "Un cliente es vegetariano — ¿cómo respondes?",
    options: [
      "'Lo siento, nuestro menú está centrado en carnes.' Y le das la carta",
      "Con solución: le nombras de inmediato tres o más platillos perfectos para él",
      "Le recomiendas solo una opción, la más segura",
      "Le preguntas si puede hacer excepciones con mariscos",
    ],
    correctIndex: 1,
    explanation: "Siempre con solución, nunca con 'no'. Ofrece siempre 3 o más opciones para mostrar abundancia y conocimiento.",
  },
  {
    id: "fq9",
    question: "¿Qué distingue a nuestros vegetales y ensaladas?",
    options: [
      "Ingredientes importados de Europa para garantizar calidad",
      "Son orgánicos, locales y de temporada — farm to table en su expresión más pura",
      "Una receta fija que no cambia según la temporada",
      "Ingredientes congelados para mantener consistencia",
    ],
    correctIndex: 1,
    explanation: "Farm to table: orgánico, local y de temporada — cosechado en su punto. Por eso el menú vive y cambia.",
  },
  {
    id: "fq10",
    question: "Una tabla de quesos — ¿cuál es la ruta de maridaje correcta?",
    options: [
      "Todos los quesos con Cabernet Sauvignon — el más robusto aguanta cualquier queso",
      "Solo vinos blancos con quesos — la regla clásica",
      "Grenache con frescos, Tempranillo con curados, Aglianico con los más añejos — siempre de suave a intenso",
      "El Aglianico con todos — su intensidad complementa los sabores del queso",
    ],
    correctIndex: 2,
    explanation: "La tabla se recorre de menor a mayor intensidad. Los vinos acompañan la progresión: Grenache → Tempranillo → Aglianico.",
  },
  {
    id: "fq11",
    question: "Un platillo marinado en cítricos, fresco y ácido — ¿por qué funciona un blanco de acidez alta?",
    options: [
      "Porque los platillos fríos solo combinan con vinos blancos",
      "El blanco no tiene sabor propio y no compite",
      "La acidez del vino espeja la acidez del cítrico — espejear sabores refuerza ambos",
      "Porque es el vino más económico de la carta",
    ],
    correctIndex: 2,
    explanation: "Espejear acidez con acidez refuerza ambos sabores — y el vino nunca debe ser menos ácido que el plato.",
  },
  {
    id: "fq12",
    question: "¿Cómo describes un platillo para que el cliente lo quiera pedir?",
    options: [
      "Lees la descripción del menú tal como está escrita",
      "Mencionas el precio primero para establecer el valor",
      "Usas palabras sensoriales: textura + temperatura + sabor principal + origen especial",
      "Describes primero los ingredientes técnicos para demostrar conocimiento",
    ],
    correctIndex: 2,
    explanation: "Textura + temperatura + sabor principal + origen especial. Ej: 'tierno y cremoso, costra dorada, de res de libre pastoreo local.'",
  },
  {
    id: "fq13",
    question: "¿Qué manda más al elegir el vino: la proteína o la preparación y la salsa?",
    options: [
      "La proteína — carne es tinto, pescado es blanco, siempre",
      "El precio del platillo",
      "La preparación y la salsa — el mismo pescado cambia de vino si va en crema o a la parrilla",
      "El color del platillo",
    ],
    correctIndex: 2,
    explanation: "La salsa y la preparación definen la intensidad y el perfil del plato — maridas el conjunto, no la proteína sola.",
  },
  {
    id: "fq14",
    question: "¿Cómo recomiendas el maridaje para una mesa de 4 personas?",
    options: [
      "Propones una botella de cada vino para que elijan",
      "Preguntas los platillos principales y propones un blanco para entradas y un tinto para los principales",
      "Recomiendas solo el vino más caro para maximizar la venta",
      "Dejas que ellos decidan sin guiarlos — no quieres presionarlos",
    ],
    correctIndex: 1,
    explanation: "Pregunta platillos → propón: un blanco para las entradas frescas + un tinto para los principales. 'Una botella de cada uno queda perfecto para los 4.'",
  },
  {
    id: "fq15",
    question: "¿Cómo presentas la sopa o el platillo del día para venderlo bien?",
    options: [
      "Lo describes con el nombre y el precio",
      "Preguntas al chef qué ingrediente especial tiene — ese es el gancho para la recomendación",
      "Dices 'tenemos platillo del día' sin más detalles",
      "Evitas mencionarlo ya que los clientes rara vez lo piden",
    ],
    correctIndex: 1,
    explanation: "El ingrediente especial es el gancho. Ej: 'Sopa de huitlacoche con crema de epazote — solo en temporada.'",
  },
];

function QuizMode({ questions, quizId, section, onBack, onComplete, submitToServer = true }: {
  questions: QuizQ[];
  quizId: string;
  section: "wine" | "service" | "food";
  onBack: () => void;
  onComplete?: (missed: QuizQ[]) => void;
  submitToServer?: boolean;
}) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  // Snapshot the question set for the whole session. The `questions` prop can
  // change mid-summary (the daily challenge rotates its window when onComplete
  // fires), which would grade answers against questions that were never asked.
  const [sessionQuestions, setSessionQuestions] = useState<QuizQ[]>(questions);
  if (sessionQuestions.length === 0 && questions.length > 0) {
    setSessionQuestions(questions);
  }
  const submitMutation = useSubmitQuiz();
  const queryClient = useQueryClient();

  const retake = () => {
    // Pull the latest prop so the daily challenge serves its next rotation.
    setSessionQuestions(questions);
    setIdx(0);
    setAnswers([]);
    setSelected(null);
    setDone(false);
  };

  if (sessionQuestions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 space-y-4">
        <p className="text-muted-foreground text-center">No hay preguntas disponibles para este quiz.</p>
        <button onClick={onBack} className="bg-primary text-primary-foreground px-6 py-3 rounded-xl text-sm font-medium">Volver</button>
      </div>
    );
  }

  const q = sessionQuestions[idx];

  const handleSelect = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
  };

  const handleNext = () => {
    const newAnswers = [...answers, selected ?? -1];
    if (idx < sessionQuestions.length - 1) {
      setAnswers(newAnswers);
      setSelected(null);
      setIdx(i => i + 1);
    } else {
      setAnswers(newAnswers);
      setDone(true);
      const missed = sessionQuestions.filter((_, i) => newAnswers[i] !== sessionQuestions[i].correctIndex);
      if (submitToServer) {
        // Merge with previously missed questions from other quizzes in this
        // section: replace entries belonging to this session's questions, keep
        // the rest, and append the newly missed ones. Skipped for ad-hoc
        // sessions (daily challenge) whose questions mix sections and would
        // corrupt the review deck via colliding q-{i}-{j} ids.
        const sessionIds = new Set(sessionQuestions.map(qq => qq.id));
        let existing: QuizQ[] = [];
        try {
          existing = JSON.parse(localStorage.getItem(`dosburros-missed-${section}`) ?? "[]") as QuizQ[];
        } catch { existing = []; }
        const merged = [...existing.filter(qq => !sessionIds.has(qq.id)), ...missed];
        localStorage.setItem(`dosburros-missed-${section}`, JSON.stringify(merged));
        onComplete?.(merged);
      } else {
        onComplete?.(missed);
      }
      if (submitToServer) {
        submitMutation.mutate(
          { data: { quizId, answers: newAnswers, section } },
          { onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetMyProgressQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetLeaderboardQueryKey() });
          }}
        );
      }
    }
  };

  if (done) {
    const score = answers.filter((a, i) => a === sessionQuestions[i].correctIndex).length;
    const pct = Math.round((score / sessionQuestions.length) * 100);
    const missedCount = sessionQuestions.length - score;
    return (
      <div className="flex flex-col items-center min-h-screen px-6 pt-12 pb-6 space-y-6 bg-background overflow-y-auto">
        <div className={`w-24 h-24 rounded-full flex items-center justify-center ${pct >= 80 ? "bg-accent/25 border border-accent/40" : "bg-muted border border-border"}`}>
          <span className="text-3xl font-serif font-bold text-foreground">{pct}%</span>
        </div>
        <div className="text-center">
          <p className="font-serif text-xl">{pct >= 80 ? "¡Excelente!" : "Sigue Practicando"}</p>
          <p className="text-muted-foreground text-sm mt-1">{score} de {sessionQuestions.length} correctas</p>
          <p className="text-xs text-muted-foreground mt-0.5">Este es tu mejor resultado guardado</p>
        </div>

        <div className="w-full space-y-2">
          {sessionQuestions.map((q, i) => {
            const correct = answers[i] === q.correctIndex;
            return (
              <div key={i} className={`rounded-xl p-3 flex items-start gap-2 ${correct ? "bg-green-500/10 border border-green-500/25" : "bg-red-500/10 border border-red-500/25"}`}>
                {correct ? <CheckCircle size={16} className="text-green-400 flex-shrink-0 mt-0.5" /> : <XCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />}
                <div>
                  <p className="text-xs text-foreground leading-snug">{q.question}</p>
                  {!correct && <p className="text-xs text-green-400 mt-1 font-medium">Correcto: {q.options[q.correctIndex]}</p>}
                  {q.explanation && <p className="text-xs text-muted-foreground mt-1 italic">{q.explanation}</p>}
                </div>
              </div>
            );
          })}
        </div>

        <div className="w-full space-y-3">
          <button
            onClick={retake}
            className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-medium"
            data-testid="button-retake-quiz"
          >
            Retomar Quiz
          </button>
          {missedCount > 0 && (
            <button
              onClick={onBack}
              className="w-full border border-border text-foreground py-3 rounded-xl text-sm font-medium"
            >
              Volver — repasar {missedCount} error{missedCount !== 1 ? "es" : ""} después
            </button>
          )}
          {missedCount === 0 && (
            <button onClick={onBack} className="w-full border border-border text-foreground py-3 rounded-xl text-sm font-medium">
              Volver a Practicar
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="flex items-center justify-between px-4 pt-4">
        <button onClick={onBack} className="flex items-center gap-1 text-muted-foreground text-sm">
          <ChevronLeft size={16} /> Volver
        </button>
        <span className="text-xs text-muted-foreground">{idx + 1} / {sessionQuestions.length}</span>
      </div>

      <div className="w-full h-1 bg-muted mt-3">
        <div className="h-full bg-primary transition-all" style={{ width: `${((idx) / sessionQuestions.length) * 100}%` }} />
      </div>

      <div className="px-4 pt-6 space-y-5 pb-6">
        <p className="font-serif text-lg text-foreground leading-snug" data-testid="quiz-question">{q.question}</p>

        <div className="space-y-2">
          {q.options.map((opt, optIdx) => {
            let cls = "bg-card border-border text-foreground";
            if (selected !== null) {
              if (optIdx === q.correctIndex) cls = "bg-green-500/10 border-green-500/35 text-green-400";
              else if (optIdx === selected && optIdx !== q.correctIndex) cls = "bg-red-500/10 border-red-500/30 text-red-300";
            }
            return (
              <button
                key={optIdx}
                onClick={() => handleSelect(optIdx)}
                className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors text-sm ${cls}`}
                data-testid={`quiz-option-${optIdx}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className="space-y-3">
            {q.explanation && (
              <p className="text-xs text-muted-foreground italic">{q.explanation}</p>
            )}
            <button
              onClick={handleNext}
              className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-medium"
              data-testid="button-next-quiz"
            >
              {idx < sessionQuestions.length - 1 ? "Siguiente" : "Ver Resultados"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ReviewView({ questions, section, onBack }: { questions: QuizQ[]; section: "wine" | "service" | "food"; onBack: () => void }) {
  if (questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 space-y-4">
        <p className="text-muted-foreground text-center text-sm">No tienes errores guardados. ¡Toma el quiz primero!</p>
        <button onClick={onBack} className="bg-primary text-primary-foreground px-6 py-3 rounded-xl text-sm font-medium">Volver</button>
      </div>
    );
  }

  const label = section === "wine" ? "Vinos" : section === "food" ? "Menú & Maridaje" : "Servicio";

  return (
    <div className="min-h-screen bg-background">
      <div className="page-header px-5 pt-6 pb-4">
        <button onClick={onBack} className="flex items-center gap-1 text-foreground hover:text-foreground mb-4 text-sm transition-colors">
          <ChevronLeft size={16} /> Volver
        </button>
        <h1 className="text-foreground font-serif text-2xl">Repasar Errores</h1>
        <p className="text-foreground text-sm mt-1">
          {questions.length} {questions.length === 1 ? "pregunta" : "preguntas"} de {label} — respuestas correctas y explicaciones
        </p>
      </div>

      <div className="px-4 pt-5 pb-8 space-y-3">
        {questions.map((q, i) => (
          <div key={q.id ?? i} className="bg-card border border-border rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-serif text-foreground leading-snug mb-3">{q.question}</p>
            <div className="space-y-2">
              {q.options.map((opt, optIdx) => (
                <div
                  key={optIdx}
                  className={`px-3 py-2.5 rounded-xl text-sm ${
                    optIdx === q.correctIndex
                      ? "bg-green-500/10 border border-green-500/25 text-green-400 font-medium"
                      : "bg-muted/40 border border-border text-muted-foreground"
                  }`}
                >
                  {optIdx === q.correctIndex && <span className="mr-1.5">✓</span>}
                  {opt}
                </div>
              ))}
            </div>
            {q.explanation && (
              <p className="text-xs text-muted-foreground mt-3 leading-relaxed italic border-t border-border pt-3">
                {q.explanation}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

type PocketSection = "memoria" | "servicio" | "dialogo" | "problemas" | "postres";

const MEMORY_CARDS = [
  "Somos una bodega orgánica familiar de cuatro generaciones",
  "Certificados orgánicos por Oregon Tilth — uno de los pocos viñedos en México",
  "100% cosecha propia (estate grown) — cada botella nace de nuestro viñedo",
  "Viñedo a 2,000 metros sobre el nivel del mar",
  "Suelo volcánico de Palo Huérfano — mineralidad única",
  "Oro Bacchus 2025 (Madrid) · Doble Oro CMB 2024 · Oro Los Angeles 2025",
  "Vinos solo disponibles en la bodega",
  "Presencia en Nobu, Pujol, Quintonil, Rosewood, Arca",
];

function PocketGuideView({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<PocketSection>("servicio");

  const tabs: { id: PocketSection; label: string }[] = [
    { id: "memoria", label: "De Memoria" },
    { id: "servicio", label: "Servicio" },
    { id: "dialogo", label: "Diálogo" },
    { id: "problemas", label: "Problemas" },
    { id: "postres", label: "Postres" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="page-header px-5 pt-6 pb-4">
        <button onClick={onBack} className="flex items-center gap-1 text-foreground hover:text-foreground mb-4 text-sm transition-colors">
          <ChevronLeft size={16} /> Volver
        </button>
        <h1 className="text-foreground font-serif text-2xl">Guía de Bolsillo</h1>
        <p className="text-foreground text-sm mt-1">Lo que dices y haces en mesa</p>
      </div>

      <div className="sticky top-0 z-10 bg-background border-b border-border px-4">
        <div className="flex gap-1 overflow-x-auto no-scrollbar py-2">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                tab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-8 space-y-3">

        {tab === "memoria" && (
          <>
            <div className="bg-gradient-to-br from-primary to-[#081019] rounded-2xl p-5 shadow-md">
              <p className="text-xs text-primary-foreground/70 uppercase tracking-wider font-medium mb-2">
                Lo Que Debes Poder Decir de Memoria
              </p>
              <p className="text-primary-foreground/90 text-sm leading-relaxed">
                Estas son las seis frases que cualquier mesero o sommelier de Dos Búhos debe poder responder sin pensar. Si un cliente te pregunta, no dudes.
              </p>
            </div>

            <div className="space-y-2">
              {MEMORY_CARDS.map((card, i) => (
                <div
                  key={i}
                  className="bg-card border border-border rounded-2xl p-4 flex items-start gap-3"
                  data-testid={`card-memoria-${i}`}
                >
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-serif">
                    {i + 1}
                  </div>
                  <p className="font-serif text-base leading-snug pt-0.5">{card}</p>
                </div>
              ))}
            </div>

            <div className="bg-accent/10 border border-accent/25 rounded-2xl p-4 mt-4">
              <p className="text-xs text-amber-300 uppercase tracking-wider font-medium mb-1">💡 Consejo</p>
              <p className="text-sm text-amber-300 leading-relaxed">
                Practica diciéndolas en voz alta antes de cada turno. La fluidez al responder es lo que distingue al equipo de Dos Búhos.
              </p>
            </div>
          </>
        )}

        {tab === "servicio" && (
          <>
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Temperaturas de Servicio</p>
              </div>
              <div className="divide-y divide-border">
                {[
                  { estilo: "Espumoso", temp: "6–8 °C", como: "Hielera (agua + hielo) 20 min" },
                  { estilo: "Blanco", temp: "8–11 °C", como: "Hielera 15 min · refri 90 min" },
                  { estilo: "Naranja · Vermouth", temp: "11–13 °C", como: "Hielera 5 min" },
                  { estilo: "Tinto ligero", temp: "14–16 °C", como: "Grenache · Tempranillo · Rosé · Mosaico Tinto" },
                  { estilo: "Tinto pleno", temp: "16–18 °C", como: "Cabernet · Syrah · Aglianico" },
                ].map(row => (
                  <div key={row.estilo} className="px-4 py-3 grid grid-cols-[1fr_auto] gap-2">
                    <div>
                      <p className="text-sm font-medium text-foreground">{row.estilo}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{row.como}</p>
                    </div>
                    <span className="text-sm font-mono text-primary self-start pt-0.5">{row.temp}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Mecánica en Mesa</p>
              </div>
              <div className="px-4 py-3 space-y-3">
                {[
                  { n: "1", txt: "Presenta etiqueta a quien pidió. Di nombre, añada, un dato." },
                  { n: "2", txt: "Corta cápsula bajo el gollete. Limpia con trapo. Descorcha." },
                  { n: "3", txt: "Corcho en platillo a la derecha. Sirve 30 ml al anfitrión. Espera el sí." },
                  { n: "4", txt: "Sirve damas → caballeros → anfitrión, sentido del reloj." },
                ].map(s => (
                  <div key={s.n} className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">{s.n}</span>
                    <p className="text-sm text-foreground leading-relaxed">{s.txt}</p>
                  </div>
                ))}
                <div className="border-t border-border pt-3 space-y-1.5">
                  <p className="text-xs text-foreground"><span className="text-muted-foreground">Llena:</span> tinto 1/3 · blanco 1/2 · espumoso 2/3 (en dos tiempos)</p>
                  <p className="text-xs text-foreground"><span className="text-muted-foreground">Recarga:</span> sin pedir permiso si quedan menos de dos dedos</p>
                  <p className="text-xs text-foreground"><span className="text-muted-foreground">Copa:</span> siempre por el tallo · cambia copa al cambiar estilo</p>
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Cata, Decantación y Maridaje</p>
              </div>
              <div className="px-4 py-3 space-y-1.5">
                <p className="text-xs text-foreground"><span className="text-muted-foreground">Cata en 4 pasos:</span> Vista → Nariz → Boca → Final. Gira la copa y busca UNA fruta.</p>
                <p className="text-xs text-foreground"><span className="text-muted-foreground">Aromas:</span> primarios = uva · secundarios = fermentación · terciarios = crianza</p>
                <p className="text-xs text-foreground"><span className="text-muted-foreground">Decantar:</span> Cabernet GR y Aglianico, 20–30 min, vierte por la pared</p>
                <p className="text-xs text-foreground"><span className="text-muted-foreground">Espumoso:</span> gira la botella, no el tapón — suspiro, no estallido</p>
                <div className="border-t border-border pt-2 mt-2 space-y-1.5">
                  <p className="text-xs text-foreground"><span className="text-muted-foreground">Anclas:</span> Fresco/ácido→Chenin · Graso→Aglianico · Ave herbal→Cab Franc · Masa/especias→Syrah · Mesa variada→Rosé</p>
                  <p className="text-xs text-foreground"><span className="text-muted-foreground">Regla:</span> iguala intensidades · vino igual o más ácido que el plato</p>
                  <p className="text-xs text-foreground"><span className="text-muted-foreground">Botella:</span> ofrécela en la 2ª copa del mismo vino — beneficio del comensal</p>
                </div>
              </div>
            </div>
          </>
        )}

        {tab === "dialogo" && (
          <>
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Mesa llega · Primeras palabras</p>
              </div>
              <div className="divide-y divide-border">
                {[
                  { caso: "Sin comida ordenada", frase: '"¿Aperitivo o ya van directo a cenar? Si esperan, un Moscato Giallo Espumoso o el Moscato Giallo Pet-Nat abre apetito."' },
                  { caso: "Ya ordenaron comida", frase: '"¿Quieren vino para acompañar? Veo que pidieron X, tengo dos opciones que van perfecto."' },
                  { caso: "Visita / Bodega", frase: '"¿Quieren un flight de tres copas? Empezamos fresco y cerramos con tinto."' },
                  { caso: "Solo una copa en barra", frase: '"¿Tinto, blanco o algo distinto? Cuénteme qué tomó la última vez que le gustó."' },
                ].map(row => (
                  <div key={row.caso} className="px-4 py-3">
                    <p className="text-[10px] text-primary uppercase tracking-wider mb-1">{row.caso}</p>
                    <p className="text-sm text-foreground italic leading-relaxed">{row.frase}</p>
                  </div>
                ))}
              </div>
              <div className="px-4 py-2.5 bg-primary/5 border-t border-border">
                <p className="text-xs text-primary font-medium">Pregunta SIEMPRE antes de sugerir.</p>
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Qué recomendar según lo que dicen</p>
              </div>
              <div className="divide-y divide-border">
                {[
                  {
                    trigger: '"Sorpréndame" · "No sé de vinos"',
                    rec: 'Pregunta: "¿de la casa o algo distinto?" → De la casa: Tempranillo Gran Reserva 2022 · Sauvignon Blanc 2022. Distinto: Anaranjado 2024.',
                  },
                  { trigger: '"Algo ligero"', rec: "Tinto: Tempranillo Rosé 2024 · Mosaico Tinto 2022. Blanco: Sauvignon Blanc 2022 · Moscato Giallo Pet-Nat 2023." },
                  { trigger: '"Algo potente"', rec: "Cabernet Sauvignon Gran Reserva 2022 · Aglianico Gran Reserva 2023 · Syrah joven 2024 · Tempranillo Gran Reserva 2022." },
                  { trigger: '"Algo dulce"', rec: "Moscato Giallo Pet-Nat 2023 · Vermouth · Vin d'Orange Amère." },
                ].map(row => (
                  <div key={row.trigger} className="px-4 py-3">
                    <p className="text-sm font-medium text-foreground mb-1">{row.trigger}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{row.rec}</p>
                  </div>
                ))}
              </div>
              <div className="px-4 py-2.5 bg-primary/5 border-t border-border">
                <p className="text-xs text-primary font-medium">Cierra: "¿Una copa para probar antes?"</p>
              </div>
            </div>
          </>
        )}

        {tab === "problemas" && (
          <>
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">"Huele raro" — Diagnóstico rápido</p>
              </div>
              <div className="divide-y divide-border">
                {[
                  { olor: "Cartón mojado", causa: "TCA", accion: "Cambia la botella, sin discutir." },
                  { olor: "Manzana podrida", causa: "Oxidado", accion: "Cambia." },
                  { olor: "Huevo · cerillo", causa: "Reducido", accion: "Decanta 5 min." },
                  { olor: "Vinagre", causa: "Avinagrado", accion: "Cambia." },
                ].map(row => (
                  <div key={row.olor} className="px-4 py-3 flex items-start gap-3">
                    <div className="flex-1">
                      <p className="text-sm text-foreground">{row.olor}</p>
                      <p className="text-xs text-muted-foreground">{row.causa}</p>
                    </div>
                    <p className="text-xs text-primary font-medium text-right">{row.accion}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Otras situaciones</p>
              </div>
              <div className="divide-y divide-border">
                <div className="px-4 py-3">
                  <p className="text-sm font-medium text-foreground mb-1">"No me gusta" (sin defecto)</p>
                  <p className="text-xs text-muted-foreground leading-relaxed italic">"Sin problema. ¿Le pareció muy seco, muy ácido o muy fuerte?"</p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-sm font-medium text-foreground mb-1">Tinto demasiado caliente</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">5 min en cubitera SIN agua. Nunca con hielo directo.</p>
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Botella abierta — cuánto rinde</p>
              </div>
              <div className="divide-y divide-border">
                {[
                  { tipo: "Tinto", como: "Tapón al vacío + lugar fresco", cuanto: "3 días" },
                  { tipo: "Blanco", como: "Tapón + refrigerador", cuanto: "2 días" },
                  { tipo: "Espumoso", como: "Tapón de presión + refrigerador", cuanto: "24 hrs" },
                ].map(row => (
                  <div key={row.tipo} className="px-4 py-3 grid grid-cols-[auto_1fr_auto] gap-2 items-center">
                    <p className="text-sm font-medium text-foreground w-16">{row.tipo}</p>
                    <p className="text-xs text-muted-foreground">{row.como}</p>
                    <span className="text-xs text-primary font-medium">{row.cuanto}</span>
                  </div>
                ))}
              </div>
              <div className="px-4 py-2.5 bg-primary/5 border-t border-border">
                <p className="text-xs text-primary font-medium">Si dudas: pide al sommelier antes de discutir.</p>
              </div>
            </div>
          </>
        )}

        {tab === "postres" && (
          <>
            {/* Why this matters */}
            <div className="bg-accent/10 border border-accent/25 rounded-2xl p-4">
              <p className="text-xs text-accent font-semibold uppercase tracking-[0.16em] mb-1.5">¿Por qué los postres no se venden solos?</p>
              <p className="text-sm text-amber-300 leading-relaxed">
                El cliente llega al final de la cena con el presupuesto ya gastado en su cabeza. Tu trabajo es reencuadrar: el postre no es extra — es el cierre perfecto de la experiencia. Una mesa que termina con postre gasta 20-30% más y recuerda mejor la noche.
              </p>
            </div>

            {/* El momento exacto */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">El momento exacto para ofrecer</p>
              </div>
              <div className="px-4 py-3 space-y-3">
                {[
                  { n: "1", txt: "Retira los platos principales. Haz pausa de 30 segundos. No preguntes todavía." },
                  { n: "2", txt: "Regresa con la carta de postres en mano (no preguntando si quieren ver la carta — ponla directamente)." },
                  { n: "3", txt: "Di: 'Tenemos tres postres de la casa esta noche — les cuento cuál es el favorito.' Cuéntalo antes de que digan 'no, gracias'." },
                  { n: "4", txt: "Si están dudando, sugiere compartir: 'Para los dos uno alcanza — el pastel es bastante generoso.'", highlight: true },
                ].map(s => (
                  <div key={s.n} className={`flex gap-3 ${s.highlight ? "bg-primary/5 rounded-xl p-2.5 -mx-1" : ""}`}>
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">{s.n}</span>
                    <p className="text-sm text-foreground leading-relaxed">{s.txt}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Los postres */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Cómo describir cada postre</p>
              </div>
              <div className="divide-y divide-border">
                {[
                  {
                    nombre: "Tarta de Chocolate Negro",
                    gancho: "\"La que siempre se acaba primero.\"",
                    desc: "Chocolate 70% de Oaxaca, ganache suave, base de cacao y nuez, helado de vainilla de Papantla. Intensa pero no empalagosa.",
                    maridaje: "Una copa pequeña de Aglianico — el cacao del vino y el del postre se amplifican mutuamente.",
                  },
                  {
                    nombre: "Flan de Cajeta Artesanal",
                    gancho: "\"El que hace que los clientes vuelvan solo por esto.\"",
                    desc: "Cajeta de cabra de productores de Celaya, textura cremosa, ligero toque de mezcal. Sabor que evoca la región.",
                    maridaje: "Solo o con Moscato Pet-Nat — las burbujas suaves equilibran la dulzura de la cajeta.",
                  },
                  {
                    nombre: "Crème Brûlée de Lavanda",
                    gancho: "\"El ritual de la cuchara — a todos les encanta romper la costra.\"",
                    desc: "Crema francesa clásica infusionada con lavanda de Los Altos. El golpe de antorcha es en vivo. Floral y elegante.",
                    maridaje: "Vin d'Orange Dos Búhos — los cítricos del vermut refrescan el postre entre cucharadas.",
                  },
                  {
                    nombre: "Helados Artesanales",
                    gancho: "\"Para quien quiere algo ligero — perfecto para terminar sin pesadez.\"",
                    desc: "Dos bolas con sabores de temporada. Siempre uno de fruta local + uno más clásico. Pregunte al chef los sabores del día.",
                    maridaje: "Espumoso Rosé — fresco, festivo y visualmente impresionante al servirlo.",
                  },
                ].map(p => (
                  <div key={p.nombre} className="px-4 py-3 space-y-1.5">
                    <p className="text-sm font-medium text-foreground">{p.nombre}</p>
                    <p className="text-xs text-accent font-medium italic">{p.gancho}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
                    <p className="text-xs text-primary">🍷 Maridaje: {p.maridaje}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Objeciones frecuentes */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Respuestas a las objeciones más comunes</p>
              </div>
              <div className="divide-y divide-border">
                {[
                  { obj: "\"Ya estoy lleno/a.\"", resp: "\"Entiendo — nuestro flan de cajeta es pequeño y muy ligero. Si quiere algo para terminar sin pesadez, ese es el indicado. También puedo traerles uno para compartir.\"" },
                  { obj: "\"Estamos a dieta.\"", resp: "\"El crème brûlée de lavanda es el más delicado que tenemos — floral y con poco azúcar. O si prefieren, el helado de fruta de temporada es la opción más fresca.\"" },
                  { obj: "\"¿Cuánto tiempo tarda?\"", resp: "\"El flan y los helados salen en 3 minutos. La tarta de chocolate en 5. Nada que los retenga mucho tiempo.\"" },
                  { obj: "\"Ya pedimos la cuenta.\"", resp: "\"Perfecto, la traigo — mientras, ¿quieren ver los postres? Los agrego a la cuenta sin problema y saldrían todos juntos.\"" },
                  { obj: "\"No, gracias.\"", resp: "\"¡Claro! Cuando quieran la cuenta me avisan.\" — Nunca presiones. Una despedida cálida también los hace regresar." },
                ].map(row => (
                  <div key={row.obj} className="px-4 py-3">
                    <p className="text-[11px] text-primary uppercase tracking-wider mb-1 font-medium">Cliente dice:</p>
                    <p className="text-sm text-foreground font-medium mb-1.5">{row.obj}</p>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Tú respondes:</p>
                    <p className="text-sm text-foreground italic leading-relaxed">{row.resp}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Regla de oro */}
            <div className="bg-primary/8 border border-primary/20 rounded-2xl px-4 py-4">
              <p className="text-xs text-primary font-semibold uppercase tracking-wider mb-2">Regla de oro del postre</p>
              <p className="text-sm text-foreground leading-relaxed">
                Nunca preguntes "¿quieren postre?" — la respuesta automática es "no". En cambio: <span className="font-medium text-primary">"Les cuento los postres de esta noche."</span> Los describes antes de que puedan declinar. La historia vende. La pregunta no.
              </p>
            </div>
          </>
        )}

        {/* Link to full Maridaje page */}
        <Link
          to="/pairings"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "rgba(201,166,107,0.06)",
            border: "1px solid rgba(201,166,107,0.22)",
            borderRadius: "14px",
            padding: "14px 16px",
            textDecoration: "none",
          }}
        >
          <div>
            <p style={{ fontSize: "13px", fontWeight: 500, color: "#F7F5F2" }}>Guía completa de Maridaje</p>
            <p style={{ fontSize: "11px", color: "rgba(247,245,242,0.60)", marginTop: "2px" }}>Platillo → Vino y Vino → Platillo</p>
          </div>
          <ArrowRight size={16} style={{ color: "#C9A66B", flexShrink: 0 }} />
        </Link>

      </div>
    </div>
  );
}

function ScriptsView({ scripts, onBack }: { scripts: { id: string; question: string; simpleAnswer: string; polishedAnswer?: string; followUp?: string }[]; onBack: () => void }) {
  if (scripts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 space-y-4">
        <p className="text-muted-foreground text-center">No hay guiones disponibles.</p>
        <button onClick={onBack} className="bg-primary text-primary-foreground px-6 py-3 rounded-xl text-sm font-medium">Volver</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="page-header px-5 pt-6 pb-5">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-foreground hover:text-foreground mb-4 text-sm transition-colors"
        >
          <ChevronLeft size={16} /> Volver
        </button>
        <h1 className="text-foreground font-serif text-2xl">Guiones de Venta</h1>
        <p className="text-foreground text-sm mt-1">{scripts.length} situaciones comunes</p>
      </div>

      <div className="px-4 pt-5 pb-6 space-y-4">
        {scripts.map((script) => (
          <div
            key={script.id}
            className="bg-card border border-border rounded-2xl p-5 shadow-sm"
            data-testid={`script-${script.id}`}
          >
            <p className="font-serif text-base text-foreground leading-snug mb-3">"{script.question}"</p>

            <div className="space-y-3">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Respuesta simple</p>
                <p className="text-sm text-foreground leading-relaxed">{script.simpleAnswer}</p>
              </div>

              {script.polishedAnswer && script.polishedAnswer !== script.simpleAnswer && (
                <div className="border-t border-border pt-3">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Versión más elegante</p>
                  <p className="text-sm text-foreground italic leading-relaxed">"{script.polishedAnswer}"</p>
                </div>
              )}

              {script.followUp && (
                <div className="border-t border-border pt-3">
                  <p className="text-[10px] text-primary uppercase tracking-wider mb-1">Seguimiento</p>
                  <p className="text-sm text-primary leading-relaxed">{script.followUp}</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SessionsView({ onBack }: { onBack: () => void }) {
  const { data: progress } = useGetMyProgress();
  const completeMutation = useCompletePracticalSession();
  const queryClient = useQueryClient();

  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const completedSessions = progress?.practicalSessions ?? [];
  const pendingSessions = progress?.pendingPracticalSessions ?? [];
  const totalSessions = PRACTICAL_TRACKS.reduce((a, t) => a + t.sessions.length, 0);
  const doneCount = PRACTICAL_TRACKS.reduce((a, t) =>
    a + t.sessions.filter(s => completedSessions.includes(s.id)).length, 0
  );

  const handleRequest = (sessionId: string) => {
    if (completedSessions.includes(sessionId) || pendingSessions.includes(sessionId)) return;
    setSubmittingId(sessionId);
    completeMutation.mutate(
      { data: { sessionId } },
      {
        onSuccess: (updatedProgress) => {
          queryClient.setQueryData(getGetMyProgressQueryKey(), updatedProgress);
          queryClient.invalidateQueries({ queryKey: getGetLeaderboardQueryKey() });
        },
        onSettled: () => setSubmittingId(null),
      }
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="page-header px-5 pt-6 pb-4">
        <button onClick={onBack} className="flex items-center gap-1 text-foreground hover:text-foreground mb-4 text-sm transition-colors">
          <ChevronLeft size={16} /> Volver
        </button>
        <h1 className="text-foreground font-serif text-2xl">Catas, Capacitaciones y Simulacros</h1>
        <p className="text-foreground text-sm mt-1">{doneCount} de {totalSessions} sesiones completadas</p>
        <div className="h-1.5 bg-muted rounded-full mt-3 overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${Math.round((doneCount / totalSessions) * 100)}%` }} />
        </div>
      </div>

      <div className="px-4 pt-2 pb-8 space-y-6">
        <p className="text-xs text-muted-foreground leading-relaxed">
          Estas sesiones se realizan en coordinación con los jefes de área. Después de asistir a cada sesión presencial, solicita la verificación. Un administrador la confirmará antes de que cuente en tu progreso.
        </p>

        {PRACTICAL_TRACKS.map(track => {
          const trackDone = track.sessions.filter(s => completedSessions.includes(s.id)).length;
          const trackTotal = track.sessions.length;
          return (
            <div key={track.track}>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">{track.icon}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{track.label}</p>
                  <p className="text-xs text-muted-foreground">{track.coordinator} · {trackDone}/{trackTotal}</p>
                </div>
              </div>
              <div className="space-y-2">
                {track.sessions.map(session => {
                  const done = completedSessions.includes(session.id);
                  const isPending = pendingSessions.includes(session.id);
                  const busy = submittingId === session.id;
                  return (
                    <button
                      key={session.id}
                      onClick={() => handleRequest(session.id)}
                      disabled={done || isPending || busy}
                      className={`w-full text-left rounded-2xl border p-4 flex items-start gap-3 transition-colors ${
                        done
                          ? "bg-[rgba(201,166,107,0.10)] border-[rgba(201,166,107,0.25)]"
                          : isPending
                            ? "bg-[rgba(212,175,55,0.06)] border-[rgba(212,175,55,0.28)]"
                            : "bg-card border-border hover:border-primary/40 active:bg-muted/40"
                      }`}
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        {done
                          ? <CheckSquare size={18} className="text-[#C9A66B]" />
                          : isPending
                            ? <Clock size={18} className="text-amber-300" />
                            : <Square size={18} className="text-muted-foreground" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${done ? "text-[#D4B98A]" : isPending ? "text-amber-200" : "text-foreground"}`}>
                          {session.label}
                          {session.id.includes("simulacro") && (
                            <span className="ml-2 text-[10px] bg-accent/15 text-amber-300 px-1.5 py-0.5 rounded-full font-semibold uppercase tracking-wide">Simulacro</span>
                          )}
                        </p>
                        <p className={`text-xs mt-1 leading-relaxed ${done ? "text-[#D4B98A]" : isPending ? "text-amber-200/80" : "text-muted-foreground"}`}>
                          {session.description}
                        </p>
                        {done && (
                          <p className="text-[10px] text-[#C9A66B] mt-1.5 font-medium">✓ Verificada</p>
                        )}
                        {isPending && (
                          <p className="text-[10px] text-amber-300 mt-1.5 font-medium">⏳ Pendiente de verificación</p>
                        )}
                        {!done && !isPending && (
                          <p className="text-[10px] text-muted-foreground/60 mt-1.5">{busy ? "Enviando solicitud…" : "Toca para solicitar verificación"}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {doneCount === totalSessions && (
          <div className="bg-gradient-to-br from-primary/10 to-amber-500/10 border border-primary/20 rounded-2xl p-5 text-center">
            <Award size={32} className="text-primary mx-auto mb-2" />
            <p className="font-serif text-lg text-foreground">¡Sesiones Completas!</p>
            <p className="text-xs text-muted-foreground mt-1">Has completado todas las capacitaciones presenciales. Junto con las lecciones del app, ¡estás listo para la certificación!</p>
          </div>
        )}
      </div>
    </div>
  );
}

interface QuizPickerItem {
  id: string;
  title: string;
  questions: QuizQ[];
}

function QuizPickerView({ title, subtitle, groups, bestScores, onBack, onPick }: {
  title: string;
  subtitle: string;
  groups: { label: string | null; items: QuizPickerItem[] }[];
  bestScores: Record<string, number>;
  onBack: () => void;
  onPick: (item: QuizPickerItem) => void;
}) {
  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-4">
        <button onClick={onBack} className="flex items-center gap-1 text-muted-foreground text-sm" data-testid="button-quiz-picker-back">
          <ChevronLeft size={16} /> Volver
        </button>
      </div>
      <div className="px-4 pt-4 pb-8">
        <p className="font-serif text-2xl text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
        <div className="mt-5 space-y-5">
          {groups.map((group, gi) => (
            <div key={group.label ?? gi} className="space-y-2">
              {group.label && (
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest px-1">{group.label}</p>
              )}
              {group.items.map(item => {
                const best = bestScores[item.id];
                const attempted = best !== undefined;
                return (
                  <button
                    key={item.id}
                    onClick={() => onPick(item)}
                    className="w-full bg-card border border-border rounded-2xl px-4 py-3.5 flex items-center gap-3 text-left card-hover shadow-sm"
                    data-testid={`button-quiz-${item.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground leading-snug">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{item.questions.length} pregunta{item.questions.length !== 1 ? "s" : ""}</p>
                    </div>
                    {attempted ? (
                      <span
                        className="flex-shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full"
                        style={best >= 80
                          ? { background: "rgba(201,166,107,0.15)", color: GOLD, border: "1px solid rgba(201,166,107,0.35)" }
                          : { background: "rgba(247,245,242,0.06)", color: TEXT_MUTED, border: "1px solid rgba(247,245,242,0.12)" }}
                      >
                        {best}%
                      </span>
                    ) : (
                      <ArrowRight size={16} className="text-muted-foreground flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function loadMissed(section: "wine" | "service" | "food"): QuizQ[] {
  try {
    return JSON.parse(localStorage.getItem(`dosburros-missed-${section}`) ?? "[]") as QuizQ[];
  } catch { return []; }
}

export default function PracticePage() {
  const { quizzes, serviceQuizzes, scripts, isLoading } = useContent();
  const [mode, setMode] = useState<PracticeMode>("menu");
  const [activeQuiz, setActiveQuiz] = useState<(QuizPickerItem & { section: "wine" | "service" }) | null>(null);
  const { data: myProgress } = useGetMyProgress();
  const bestScores = (myProgress?.quizScores ?? {}) as Record<string, number>;
  const [missedWine, setMissedWine] = useState<QuizQ[]>(() => loadMissed("wine"));
  const [missedService, setMissedService] = useState<QuizQ[]>(() => loadMissed("service"));
  const [missedFood, setMissedFood] = useState<QuizQ[]>(() => loadMissed("food"));
  const [dailyRetakeCount, setDailyRetakeCount] = useState<number>(() => loadDailyRetakeCount());
  const queryClient = useQueryClient();
  const recordFlashcard = useRecordFlashcardSession();

  const handleWineComplete = (missed: QuizQ[]) => {
    setMissedWine(missed);
  };
  const handleServiceComplete = (missed: QuizQ[]) => {
    setMissedService(missed);
  };
  const handleFoodComplete = (missed: QuizQ[]) => {
    setMissedFood(missed);
  };
  const handleDailyChallengeComplete = () => {
    const next = dailyRetakeCount + 1;
    setDailyRetakeCount(next);
    saveDailyRetakeCount(next);
  };
  const handleFlashcardComplete = (cardsViewed: number) => {
    recordFlashcard.mutate({ data: { deckType: "wine", cardsViewed } }, {
      onSuccess: (updatedProgress) => {
        // Server returns fresh UserProgress — push to cache immediately (no second round-trip)
        queryClient.setQueryData(getGetMyProgressQueryKey(), updatedProgress);
        queryClient.invalidateQueries({ queryKey: getGetLeaderboardQueryKey() });
      },
    });
  };

  // Shuffle the combined deck ONCE per session (Fisher–Yates) so cards don't
  // always appear in the same Wine → Food → Service order. Memoized with an
  // empty dep so it stays stable across re-renders within the same mount.
  const allFlashCards: FlashCard[] = useMemo(() => {
    const deck = [...WINE_FLASHCARDS, ...FOOD_FLASHCARDS, ...SERVICE_FLASHCARDS];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }, []);

  const wineQuizQuestions: QuizQ[] = quizzes.flatMap(q =>
    (q.questions ?? []).map(qq => ({
      id: qq.id,
      question: qq.question,
      options: qq.options,
      correctIndex: qq.correctIndex,
      explanation: qq.explanation,
    }))
  );

  const serviceQuizQuestions: QuizQ[] = serviceQuizzes.flatMap(q =>
    (q.questions ?? []).map(qq => ({
      id: qq.id,
      question: qq.question,
      options: qq.options,
      correctIndex: qq.correctIndex,
      explanation: qq.explanation,
    }))
  );

  const toPickerItem = (q: (typeof quizzes)[number]): QuizPickerItem => ({
    id: q.id,
    title: q.title,
    questions: (q.questions ?? []).map(qq => ({
      id: qq.id,
      question: qq.question,
      options: qq.options,
      correctIndex: qq.correctIndex,
      explanation: qq.explanation,
    })),
  });

  const dailyChallengeQuestions = useMemo(
    () => getDailyChallenge([...wineQuizQuestions, ...serviceQuizQuestions, ...FOOD_QUIZ_QUESTIONS], dailyRetakeCount),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [quizzes, serviceQuizzes, dailyRetakeCount]
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (mode === "flashcards") return (
    <div className="min-h-screen bg-background">
      <FlashcardDeck cards={allFlashCards} onBack={() => setMode("menu")} onComplete={handleFlashcardComplete} />
    </div>
  );

  if (mode === "quiz") return (
    <QuizPickerView
      title="Quiz de Vinos"
      subtitle="Elige un tema — cada quiz guarda su mejor puntaje"
      groups={[{ label: null, items: quizzes.map(toPickerItem) }]}
      bestScores={bestScores}
      onBack={() => setMode("menu")}
      onPick={(item) => { setActiveQuiz({ ...item, section: "wine" }); setMode("quiz-active"); }}
    />
  );

  if (mode === "quiz-service") {
    const LIB_PREFIX = "Biblioteca — ";
    const all = serviceQuizzes.map(toPickerItem);
    const main = all.filter(i => !i.title.startsWith(LIB_PREFIX));
    const library = all
      .filter(i => i.title.startsWith(LIB_PREFIX))
      .map(i => ({ ...i, title: i.title.slice(LIB_PREFIX.length) }));
    return (
      <QuizPickerView
        title="Quiz de Servicio"
        subtitle="Elige un tema — cada quiz guarda su mejor puntaje"
        groups={[
          { label: null, items: main },
          ...(library.length > 0 ? [{ label: "Biblioteca de Hospitalidad", items: library }] : []),
        ]}
        bestScores={bestScores}
        onBack={() => setMode("menu")}
        onPick={(item) => { setActiveQuiz({ ...item, section: "service" }); setMode("quiz-active"); }}
      />
    );
  }

  if (mode === "quiz-active" && activeQuiz) return (
    <QuizMode
      questions={activeQuiz.questions}
      quizId={activeQuiz.id}
      section={activeQuiz.section}
      onBack={() => setMode(activeQuiz.section === "wine" ? "quiz" : "quiz-service")}
      onComplete={activeQuiz.section === "wine" ? handleWineComplete : handleServiceComplete}
    />
  );

  if (mode === "review-wine") return (
    <ReviewView
      questions={missedWine}
      section="wine"
      onBack={() => setMode("menu")}
    />
  );

  if (mode === "review-service") return (
    <ReviewView
      questions={missedService}
      section="service"
      onBack={() => setMode("menu")}
    />
  );

  if (mode === "quiz-food") return (
    <QuizMode
      questions={FOOD_QUIZ_QUESTIONS}
      quizId={FOOD_QUIZ_ID}
      section="food"
      onBack={() => setMode("menu")}
      onComplete={handleFoodComplete}
    />
  );

  if (mode === "review-food") return (
    <ReviewView
      questions={missedFood}
      section="food"
      onBack={() => setMode("menu")}
    />
  );

  if (mode === "sessions") return (
    <SessionsView onBack={() => setMode("menu")} />
  );

  if (mode === "scripts") return (
    <ScriptsView scripts={scripts} onBack={() => setMode("menu")} />
  );

  if (mode === "pocket-guide") return (
    <PocketGuideView onBack={() => setMode("menu")} />
  );

  if (mode === "daily-challenge") return (
    <QuizMode
      questions={dailyChallengeQuestions}
      quizId="daily-challenge"
      section="wine"
      onBack={() => setMode("menu")}
      onComplete={handleDailyChallengeComplete}
      submitToServer={false}
    />
  );

  return (
    <div className="min-h-screen bg-background">
      <PageHeader
        eyebrow="Herramientas"
        title="Práctica"
        progressLabel="Memoriza y evalúa tu conocimiento"
      />

      <div className="px-4 pt-5 pb-6 space-y-4">

        {/* Daily Challenge card */}
        {dailyChallengeQuestions.length > 0 && (
          <button
            data-testid="button-daily-challenge"
            onClick={() => setMode("daily-challenge")}
            className="w-full text-left animate-slide-in active:opacity-80 transition-opacity"
            style={{
              background: "linear-gradient(135deg,rgba(201,166,107,0.16) 0%,rgba(8,12,20,0.88) 100%)",
              border: "1px solid rgba(201,166,107,0.40)",
              borderRadius: "18px",
              padding: "18px 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Corner glow */}
            <div
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                width: "120px",
                height: "120px",
                background: "radial-gradient(circle,rgba(201,166,107,0.15) 0%,transparent 70%)",
                pointerEvents: "none",
              }}
            />
            <div style={{ position: "relative" }}>
              <p
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.10em",
                  textTransform: "uppercase",
                  color: GOLD,
                  marginBottom: "5px",
                }}
              >
                <Target size={10} style={{ display: "inline", marginRight: "5px", verticalAlign: "middle" }} />Desafío del Día
              </p>
              <p
                style={{
                  fontSize: "18px",
                  fontWeight: 500,
                  color: TEXT_PRIMARY,
                  fontFamily: "var(--app-font-serif)",
                  lineHeight: 1.2,
                  marginBottom: "4px",
                }}
              >
                {dailyChallengeQuestions.length} preguntas · ~3 min
              </p>
              <p style={{ fontSize: "11px", color: TEXT_MUTED }}>
                Vinos, servicio y maridaje · Se renueva al completar
              </p>
            </div>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                background: `linear-gradient(135deg,${GOLD} 0%,#B8924D 100%)`,
                color: "#0D1B2A",
                fontWeight: 700,
                fontSize: "12px",
                letterSpacing: "0.04em",
                padding: "9px 18px",
                borderRadius: "9999px",
                flexShrink: 0,
                whiteSpace: "nowrap",
              }}
            >
              Empezar
            </span>
          </button>
        )}

        <div className="pt-2 space-y-4">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest px-1">Quizzes</p>
          <div className="space-y-2">
          <button
            onClick={() => setMode("quiz")}
            className="w-full bg-card border border-border rounded-2xl p-5 flex items-start gap-4 text-left card-hover shadow-sm animate-slide-in animate-slide-in-delay-1"
            data-testid="button-quiz-wine"
          >
            <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <Wine size={22} className="text-accent" />
            </div>
            <div>
              <p className="font-medium text-foreground">Quiz de Vinos</p>
              <p className="text-xs text-muted-foreground mt-0.5">{quizzes.length} temas · {wineQuizQuestions.length} preguntas — opción múltiple</p>
            </div>
          </button>
          {missedWine.length > 0 && (
            <button
              onClick={() => setMode("review-wine")}
              className="w-full flex items-center gap-3 px-4 py-3 bg-red-500/10 border border-red-500/25 rounded-xl text-left hover:bg-red-500/15 transition-colors"
              data-testid="button-review-wine"
            >
              <XCircle size={16} className="text-red-400 flex-shrink-0" />
              <span className="text-sm text-red-300 font-medium">
                Repasar {missedWine.length} error{missedWine.length !== 1 ? "es" : ""} de Vinos
              </span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          <button
            onClick={() => setMode("quiz-service")}
            className="w-full bg-card border border-border rounded-2xl p-5 flex items-start gap-4 text-left card-hover shadow-sm animate-slide-in animate-slide-in-delay-2"
            data-testid="button-quiz-service"
          >
            <div className="w-12 h-12 bg-[rgba(201,166,107,0.15)] rounded-xl flex items-center justify-center flex-shrink-0">
              <Users size={22} style={{ color: "#C9A66B" }} />
            </div>
            <div>
              <p className="font-medium text-foreground">Quiz de Servicio</p>
              <p className="text-xs text-muted-foreground mt-0.5">{serviceQuizzes.length} temas · {serviceQuizQuestions.length} preguntas — escenarios reales</p>
            </div>
          </button>
          {missedService.length > 0 && (
            <button
              onClick={() => setMode("review-service")}
              className="w-full flex items-center gap-3 px-4 py-3 bg-red-500/10 border border-red-500/25 rounded-xl text-left hover:bg-red-500/15 transition-colors"
              data-testid="button-review-service"
            >
              <XCircle size={16} className="text-red-400 flex-shrink-0" />
              <span className="text-sm text-red-300 font-medium">
                Repasar {missedService.length} error{missedService.length !== 1 ? "es" : ""} de Servicio
              </span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          <button
            onClick={() => setMode("quiz-food")}
            className="w-full bg-card border border-border rounded-2xl p-5 flex items-start gap-4 text-left card-hover shadow-sm animate-slide-in animate-slide-in-delay-3"
            data-testid="button-quiz-food"
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(201,166,107,0.12)" }}>
              <UtensilsCrossed size={22} style={{ color: GOLD }} />
            </div>
            <div>
              <p className="font-medium text-foreground">Quiz de Menú & Maridaje</p>
              <p className="text-xs text-muted-foreground mt-0.5">{FOOD_QUIZ_QUESTIONS.length} preguntas — platillos, maridajes y técnica</p>
            </div>
          </button>
          {missedFood.length > 0 && (
            <button
              onClick={() => setMode("review-food")}
              className="w-full flex items-center gap-3 px-4 py-3 bg-red-500/10 border border-red-500/25 rounded-xl text-left hover:bg-red-500/15 transition-colors"
              data-testid="button-review-food"
            >
              <XCircle size={16} className="text-red-400 flex-shrink-0" />
              <span className="text-sm text-red-300 font-medium">
                Repasar {missedFood.length} error{missedFood.length !== 1 ? "es" : ""} de Maridaje
              </span>
            </button>
          )}
          </div>
        </div>

        <div className="pt-2 space-y-3">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest px-1">Memoriza</p>
          <button
            onClick={() => setMode("flashcards")}
            className="w-full bg-card border border-border rounded-2xl p-5 flex items-start gap-4 text-left card-hover shadow-sm animate-slide-in animate-slide-in-delay-2"
            data-testid="button-flashcards"
          >
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <BookOpen size={22} className="text-primary" />
            </div>
            <div>
              <p className="font-medium text-foreground">Flashcards de Vinos</p>
              <p className="text-xs text-muted-foreground mt-0.5">{allFlashCards.length} tarjetas — vinos, maridajes y conceptos clave</p>
            </div>
          </button>
        </div>

        <div className="pt-2 space-y-3">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest px-1">Guías de Consulta</p>
          <button
            onClick={() => setMode("pocket-guide")}
            className="w-full bg-card border border-border rounded-2xl p-5 flex items-start gap-4 text-left card-hover shadow-sm animate-slide-in animate-slide-in-delay-3"
            data-testid="button-pocket-guide"
          >
            <div className="w-12 h-12 bg-primary/8 rounded-xl flex items-center justify-center flex-shrink-0">
              <BookMarked size={22} className="text-primary" />
            </div>
            <div>
              <p className="font-medium text-foreground">Guía de Bolsillo</p>
              <p className="text-xs text-muted-foreground mt-0.5">Mecánica, diálogos, situaciones difíciles, postres</p>
            </div>
          </button>

          {scripts.length > 0 && (
            <button
              onClick={() => setMode("scripts")}
              className="w-full bg-card border border-border rounded-2xl p-5 flex items-start gap-4 text-left card-hover shadow-sm animate-slide-in animate-slide-in-delay-3"
              data-testid="button-scripts"
            >
              <div className="w-12 h-12 bg-primary/8 rounded-xl flex items-center justify-center flex-shrink-0">
                <MessageSquare size={22} className="text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground">Guiones de Venta</p>
                <p className="text-xs text-muted-foreground mt-0.5">{scripts.length} situaciones — cómo responder al cliente</p>
              </div>
            </button>
          )}
        </div>

        <div className="pt-2">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-3 px-1">Capacitación Presencial</p>
          <button
            onClick={() => setMode("sessions")}
            className="w-full bg-card border border-border rounded-2xl p-5 flex items-start gap-4 text-left card-hover shadow-sm"
            data-testid="button-sessions"
          >
            <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <Award size={20} className="text-amber-300" />
            </div>
            <div>
              <p className="font-medium text-foreground">Catas, Capacitaciones y Simulacros</p>
              <p className="text-xs text-muted-foreground mt-0.5">12 sesiones presenciales — cata, servicio y menú</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
