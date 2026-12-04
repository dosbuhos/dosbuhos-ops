-- Repair the curriculum row that 0002 only half-wrote.
--
-- 0002 built the row across several statements, each guarded on the exact
-- length the row should have had before it. On a Windows checkout git had
-- rewritten the migration's line endings from LF to CRLF, so every line was one
-- byte longer, the first guard already failed, and seven of the eight statements
-- silently matched no rows. The result was a 40,379-character fragment -- the
-- lessons, and nothing after them -- reported as a successful migration.
--
-- This one cannot be fooled the same way. Every guard measures the content with
-- carriage returns stripped, so it reads the same whether the file arrives as LF
-- or CRLF, and the last statement strips any CRs that came in with it. The
-- stored text ends up byte-identical to server-express/training-content.md
-- without its trailing newline either way: sha256 dd0323df1569fa34...
--
-- Safe to re-run, and safe if 0002 happened to land correctly: the delete only
-- removes a row of the wrong length, and every later guard misses once the row
-- is whole.

DELETE FROM content_versions
 WHERE id = 23 AND length(replace(content, char(13), '')) <> 274619;

INSERT OR IGNORE INTO content_versions (id, content, created_by, created_at) VALUES
(23, '# Dos Búhos Wine Training Content

## Lessons

### Lesson: Introducción al Vino
Module: Wine Basics
Explanation: El vino es una bebida fermentada hecha de uvas. Las levaduras nativas de nuestro viñedo convierten el azúcar en alcohol, dando a cada vino un carácter único. En Dos Búhos, todo empieza con el suelo volcánico y el clima de San Miguel de Allende a 2,000 metros de altura.
MentalShortcut: Fermentación = azúcar → alcohol | Levaduras nativas = carácter único | 2,000 m = frescura y mineralidad
SimplePhrase: "Son vinos de una familia en San Miguel de Allende — cuatro generaciones en el mismo viñedo."
PolishedPhrase: "Nuestros vinos nacen a 2,000 metros de altura en suelo volcánico familiar — las levaduras nativas del viñedo hacen que cada cosecha sea irrepetible."
ErrorToAvoid: No digas solo "es vino orgánico" — habla del origen y la historia, eso conecta emocionalmente con el comensal.
MiniExercise: El comensal pregunta ¿De dónde son sus vinos? → Responde en una frase usando la altitud, el suelo volcánico y la familia.

### Lesson: Cómo Se Hace el Vino
Module: Wine Basics
Explanation: Todo vino sigue el mismo camino: cosecha, prensado, fermentación, crianza y embotellado. La gran división es el color, y viene de la piel de la uva — no del jugo. Para un blanco se prensa la uva y se fermenta solo el jugo; para un tinto, el jugo fermenta junto con las pieles, que le dan color y taninos; el rosado toca las pieles apenas unas horas; y el naranja es un blanco fermentado con pieles, como si fuera tinto. En Dos Búhos la cosecha es a mano, la fermentación es con levaduras nativas del propio viñedo — nunca compradas — y la crianza depende del vino: acero para conservar frescura, barrica para aportar especias y estructura. Cuando entiendes el proceso, cada palabra de la carta empieza a tener sentido.
MentalShortcut: Color y taninos = piel de la uva | Blanco = solo jugo | Tinto = jugo + pieles | Naranja = blanco hecho como tinto | Acero = frescura, barrica = especias
SimplePhrase: "El color del vino viene de la piel de la uva — por eso el naranja es un blanco fermentado como tinto."
PolishedPhrase: "Aquí la cosecha es a mano y fermentamos con las levaduras nativas del viñedo — por eso cada cosecha tiene un carácter que no se puede repetir."
ErrorToAvoid: No digas que el vino blanco viene de uvas blancas y el tinto de uvas tintas como regla absoluta — el color viene del contacto con las pieles, no solo de la uva.
MiniExercise: Un comensal pregunta qué es un vino naranja → explícalo en una frase usando la idea de "un blanco fermentado con sus pieles".

### Lesson: Los Tipos de Vino
Module: Wine Basics
Explanation: Existen cinco tipos: Tinto (intenso, con taninos), Blanco (fresco, ácido), Rosado (equilibrio de ambos), Espumoso (burbujas, refrescante) y Naranja (blanco con maceración de pieles, más textura). No necesitas explicar los cinco — solo ayuda al cliente a elegir entre fresco o intenso.
MentalShortcut: Blanco = fresco | Tinto = intenso | Rosado = equilibrio | Espumoso = refrescante | Naranja = diferente
SimplePhrase: "¿Prefiere algo fresco y ligero, o algo más intenso?"
PolishedPhrase: "Tenemos desde blancos frescos y minerales hasta tintos con más estructura. ¿Busca algo ligero o algo más complejo?"
ErrorToAvoid: No digas "Tenemos muchos tipos de vino…" — siempre guía con dos opciones concretas: fresco o intenso.
MiniExercise: Cliente dice "No sé de vino." → ¿Qué pregunta le haces para guiarlo hacia el vino correcto?

### Lesson: Los Nueve Estilos de Vino
Module: Wine Basics
Explanation: Más útil que memorizar cientos de uvas es pensar en nueve estilos: espumoso, blanco ligero, blanco con cuerpo, blanco aromático, rosado, tinto ligero, tinto medio, tinto con cuerpo y vino dulce o fortificado. Casi cualquier vino del mundo cae en una de estas nueve casillas — y nuestra carta cubre la mayoría. El Pet-Nat es nuestro espumoso; el Sauvignon Blanc y el Chenin Blanc son blancos ligeros y minerales; el Semillon–Sauvignon Blanc es un blanco con más cuerpo; el Tempranillo Rosé es nuestro rosado; el Grenache es un tinto ligero y frutal; el Syrah y el Tempranillo van por el centro; y el Cabernet Sauvignon y el Aglianico son los tintos con cuerpo de la casa. Cuando un comensal describe lo que le gusta, tradúcelo a un estilo y tendrás la respuesta en segundos.
MentalShortcut: 9 estilos > 1,000 uvas | Espumoso = Pet-Nat | Blanco ligero = Chenin / Sauvignon Blanc | Tinto ligero = Grenache | Tinto con cuerpo = Cabernet / Aglianico
SimplePhrase: "Si le gustan los tintos suaves y frutales, el Grenache; si los prefiere con más cuerpo, el Cabernet."
PolishedPhrase: "Piense en estilos más que en uvas: tenemos desde un espumoso natural hasta tintos de guarda — dígame qué suele disfrutar y lo llevo al estilo exacto."
ErrorToAvoid: No respondas a "¿qué vino me recomiendas?" recitando toda la carta — identifica primero el estilo que busca el comensal y ofrece dos opciones dentro de él.
MiniExercise: Un comensal dice "me gustan los vinos suaves, nada muy fuerte" → nombra los tres vinos de nuestra carta que caen en los estilos ligeros y elige cuál ofrecer primero.

### Lesson: Vino Natural y Mínima Intervención
Module: Wine Basics
Explanation: Dos Búhos trabaja con mínima intervención: viñedo orgánico certificado, cosecha manual, fermentación con levaduras nativas y lo mínimo indispensable de aditivos. Esto significa que el vino expresa el lugar y el año — no una fórmula de laboratorio. También significa que a veces verás cosas que en un vino industrial no existen: un ligero velo o turbidez, sedimento en el fondo de la botella, burbujas suaves en un blanco joven, o diferencias notables entre una cosecha y otra. Nada de eso es un defecto — es la firma de un vino vivo y hecho a mano. Tu papel es adelantarte: si sirves un vino sin filtrar, menciónalo con orgullo antes de que el comensal pregunte. La transparencia convierte una posible duda en una historia que vale la pena contar.
MentalShortcut: Orgánico + levaduras nativas + mínimos aditivos = vino vivo | Sedimento o velo = firma, no defecto | Adelántate y cuéntalo con orgullo
SimplePhrase: "Este vino es de mínima intervención — puede tener un poco de sedimento natural, es señal de que está hecho a mano."
PolishedPhrase: "Trabajamos con viñedo orgánico y levaduras nativas, sin maquillaje de laboratorio — lo que hay en su copa es el viñedo y el año, tal cual fueron."
ErrorToAvoid: No pidas disculpas por el sedimento o la turbidez como si fuera un error — explícalo antes de servir y conviértelo en parte del valor del vino.
MiniExercise: Un comensal señala sedimento en su copa con cara de duda → responde en dos frases que lo tranquilicen y le den contexto del vino natural.

### Lesson: Cómo Leer una Etiqueta
Module: Wine Basics
Explanation: Una etiqueta bien leída responde cinco preguntas: quién lo hizo (el productor), de qué uva es (el varietal), de qué año es la cosecha (la añada), de dónde viene (la región) y cuánto alcohol tiene. En nuestras etiquetas verás Dos Búhos como productor, el varietal al frente — Chenin Blanc, Grenache, Aglianico — y la añada, que aquí importa más que en un vino industrial: como fermentamos con levaduras nativas, cada año sabe distinto de verdad. "Gran Reserva" en nuestra casa habla del cuidado y la crianza del vino, no de una categoría legal. Cuando presentes una botella en mesa, apóyate en la etiqueta: nombra productor, varietal y añada en una sola frase — eso es todo lo que el comensal necesita escuchar para sentir que está en buenas manos.
MentalShortcut: Productor + uva + añada + región + alcohol = las 5 claves | Añada aquí sí importa (levaduras nativas) | Gran Reserva = cuidado y crianza
SimplePhrase: "Este es nuestro Grenache Gran Reserva 2021 — cosecha de nuestro viñedo en San Miguel."
PolishedPhrase: "Le presento el Grenache Gran Reserva 2021 de Dos Búhos — cada añada es distinta porque fermentamos solo con levaduras nativas del viñedo."
ErrorToAvoid: No presentes la botella en silencio o diciendo solo "aquí está su vino" — nombra siempre productor, varietal y añada al mostrar la etiqueta.
MiniExercise: Toma cualquier botella de la casa y preséntala en voz alta en una sola frase: productor, varietal y añada.

### Lesson: Cómo Leer un Vino
Module: How to Taste Wine
Explanation: Para evaluar un vino sigue cuatro pasos: Vista (color y claridad), Nariz (aromas), Boca (acidez, taninos, cuerpo) y Conclusión (¿qué tan largo es el final?). Esto te permite describir cualquier vino con confianza al comensal.
MentalShortcut: Vista → Nariz → Boca → Final | Color = pista del estilo | Final largo = vino de calidad
SimplePhrase: "Este vino tiene aromas de cereza, es fresco en boca y deja un final largo."
PolishedPhrase: "El Grenache tiene un color rubí brillante, aromas de cereza y especias, y un final elegante que se queda. El primer sorbo va a sorprenderle."
ErrorToAvoid: No digas solo "huele bien" o "está rico" — menciona siempre al menos un aroma o sabor específico.
MiniExercise: Describe el Chenin Blanc en una frase para un comensal: incluye color, aroma y sensación en boca.

### Lesson: La Acidez en el Vino
Module: How to Taste Wine
Explanation: La acidez hace al vino refrescante y lo hace combinar mejor con los alimentos. Nuestros vinos de alta altitud tienen acidez natural alta — esto es una fortaleza, no un defecto. Alta acidez significa mayor versatilidad con la comida.
MentalShortcut: Acidez alta = refresca el paladar | Altitud = más acidez natural | Acidez + grasa = contraste perfecto
SimplePhrase: "Este blanco tiene mucha frescura — perfecto para limpiar el paladar entre bocado y bocado."
PolishedPhrase: "La acidez de este Chenin Blanc viene de nuestra altitud de 2,000 metros — limpia el paladar y hace que cada bocado sepa mejor."
ErrorToAvoid: No digas "es muy ácido" como si fuera defecto — la acidez es lo que hace versátil y refrescante al vino.
MiniExercise: El comensal pide un platillo fresco y ácido → ¿qué le dices sobre el Chenin Blanc y su acidez?

### Lesson: Taninos y Cuerpo
Module: How to Taste Wine
Explanation: Los taninos son la sensación de sequedad en el paladar — como el té muy cargado. Vienen de la piel de la uva. El "cuerpo" es el peso del vino en boca: ligero, medio o completo. Taninos altos y cuerpo completo son perfectos para equilibrar carnes grasas.
MentalShortcut: Taninos = sequedad en el paladar | Cuerpo = peso del vino en boca | Taninos + grasa de carne = equilibrio
SimplePhrase: "Este tinto es más serio en boca — tiene peso y estructura, perfecto para un corte con grasa."
PolishedPhrase: "El Aglianico tiene taninos firmes — esa sensación de sequedad elegante — que cortan la grasa de un corte intenso y elevan la experiencia a otro nivel."
ErrorToAvoid: No describes los taninos como algo negativo — son lo que hace funcionar el vino con carnes grasas e intensas.
MiniExercise: El comensal pide el corte más graso de la carta → proponle el Aglianico usando las palabras taninos y grasa en tu recomendación.

### Lesson: Las Cinco Características del Vino
Module: How to Taste Wine
Explanation: Todo vino del mundo se puede describir con cinco características: Dulzor (¿queda azúcar residual? — casi todos los nuestros son secos), Acidez (la frescura que te hace salivar), Taninos (la sequedad que viene de la piel de la uva — solo en tintos y naranjas), Alcohol (la calidez que sientes bajar por la garganta) y Cuerpo (el peso del vino en boca: ligero, medio o completo). Si puedes ubicar un vino en estas cinco escalas, puedes describir cualquier vino del mundo — no solo los nuestros. Es el mismo método que usan los sommeliers profesionales.
MentalShortcut: Dulzor = azúcar restante | Acidez = te hace salivar | Tanino = sequedad | Alcohol = calidez | Cuerpo = peso en boca
SimplePhrase: "Este vino es seco, fresco y de cuerpo ligero — muy fácil de tomar."
PolishedPhrase: "Es un vino seco con acidez brillante, taninos suaves y cuerpo medio — muy equilibrado y muy gastronómico."
ErrorToAvoid: No confundas "frutal" con "dulce" — un vino puede oler a fruta madura y ser completamente seco. Casi todos nuestros vinos son secos.
MiniExercise: Toma cualquier vino de nuestra carta y ubícalo en las cinco escalas: ¿seco o con dulzor? ¿acidez alta o media? ¿taninos firmes o suaves? ¿cuerpo ligero o completo?

### Lesson: Los Aromas del Vino
Module: How to Taste Wine
Explanation: Los aromas del vino vienen en tres capas: Primarios, que vienen de la uva (fruta, flores, hierbas); Secundarios, que vienen de la fermentación (levadura, pan, mantequilla — piensa en el Pet-Nat); y Terciarios, que vienen de la crianza (vainilla, especias, tabaco — piensa en las Gran Reserva). Para captarlos: gira la copa para liberar los aromas, acerca la nariz y busca UNA fruta que reconozcas. No hay respuestas incorrectas — si a ti te huele a guayaba, huele a guayaba. Con práctica pasarás de "huele rico" a "cereza, especias y un toque de vainilla".
MentalShortcut: Primarios = la uva (fruta/flor) | Secundarios = la fermentación (levadura/pan) | Terciarios = la crianza (vainilla/especias)
SimplePhrase: "Giren un poco la copa y busquen la fruta — este tiene mucha cereza."
PolishedPhrase: "Este Gran Reserva tiene tres capas de aromas: la fruta de la uva, la textura de las levaduras nativas y las especias de la crianza. Gire la copa y las va encontrando una por una."
ErrorToAvoid: No recites aromas memorizados — di lo que realmente percibes. La honestidad se nota y genera confianza con el comensal.
MiniExercise: Sirve (o imagina) el Grenache Gran Reserva 2021 → nombra un aroma primario, uno secundario y uno terciario.

### Lesson: Temperaturas de Servicio
Module: Wine Service
Explanation: La temperatura es el ajuste más fácil y más ignorado del servicio. Un vino demasiado frío esconde sus aromas; uno demasiado caliente sabe a alcohol y pierde elegancia. Nuestras referencias: espumosos como el Pet-Nat bien fríos, entre 6 y 8°C; blancos y rosados entre 8 y 12°C; tintos ligeros como el Grenache, el Tempranillo y el Rosé entre 14 y 16°C; y los tintos de cuerpo medio y alto — Cabernet, Syrah, Aglianico — entre 16 y 18°C. Ojo: "temperatura ambiente" en México casi siempre es demasiado caliente para un tinto. Si un tinto lleva toda la tarde en barra caliente, cinco o diez minutos en hielera lo devuelven a su punto. El truco profesional es tocar la botella con la mano antes de servir: fría para blancos, apenas fresca para tintos.
MentalShortcut: Espumoso 6–8°C | Blanco y rosado 8–12°C | Tinto ligero 14–16°C | Tinto con cuerpo 16–18°C | "Ambiente" en México = demasiado caliente
SimplePhrase: "Le doy unos minutos de frío a este tinto para servirlo en su punto exacto."
PolishedPhrase: "Los tintos se disfrutan más frescos de lo que la gente cree — a 16 grados el Cabernet muestra su fruta sin que el alcohol se imponga."
ErrorToAvoid: No sirvas un tinto caliente por miedo a enfriarlo — cinco minutos en hielera no es un insulto al vino, es servicio profesional.
MiniExercise: Ordena de más frío a menos frío: Pet-Nat, Chenin Blanc, Grenache, Aglianico — y di la temperatura aproximada de cada uno.

### Lesson: La Copa Correcta
Module: Wine Service
Explanation: La copa es una herramienta, no una decoración. Tres reglas la explican casi toda: primero, se toma siempre por el tallo — la mano en el cáliz calienta el vino y ensucia el cristal. Segundo, el tamaño del cáliz acompaña al vino: copas amplias para tintos, porque el espacio libera los aromas; copas más cerradas para blancos, porque conservan el frío y concentran la fruta; y copa alargada o de blanco para el espumoso, que protege las burbujas. Tercero, el nivel de servicio: un tercio de copa para tintos, la mitad para blancos — nunca hasta arriba. Servir poco no es tacañería: es dejarle espacio al vino para respirar y al comensal para girarlo. Una copa bien elegida y bien servida comunica profesionalismo antes de la primera palabra.
MentalShortcut: Siempre por el tallo | Tinto = copa amplia, 1/3 | Blanco = copa cerrada, 1/2 | Espumoso = copa que proteja la burbuja
SimplePhrase: "Le sirvo un tercio de copa para que el vino pueda respirar y liberar sus aromas."
PolishedPhrase: "Le dejo espacio en la copa a propósito — así puede girar el vino y encontrar los aromas antes del primer sorbo."
ErrorToAvoid: No llenes la copa hasta arriba pensando que es generosidad — ahoga los aromas y le quita elegancia al servicio.
MiniExercise: Un compañero nuevo te pregunta por qué no llenamos las copas → explícale la regla de 1/3 y 1/2 con la razón detrás.

### Lesson: Servicio del Vino
Module: Wine Service
Explanation: Protocolo correcto: presenta la etiqueta al anfitrión antes de abrir, abre sin golpear la mesa, vierte una muestra pequeña para su aprobación, sirve a todos antes de regresar al anfitrión. Copa de tinto: máximo 1/3. Copa de blanco: máximo 1/2. Temperatura: blancos 8-12°C, tintos ligeros (Grenache, Tempranillo, Rosé, Mosaico Tinto) 14-16°C, tintos de cuerpo medio-alto (Cabernet, Syrah, Aglianico) 16-18°C.
MentalShortcut: Presenta → abre → muestra → sirve todos → regresa | 1/3 copa = tinto | 1/2 copa = blanco
SimplePhrase: "¿Le muestro la etiqueta antes de abrirlo?"
PolishedPhrase: "Permítame presentarles el [nombre del vino] de Dos Búhos — ¿le parece bien si lo abrimos?"
ErrorToAvoid: No abras la botella sin mostrar la etiqueta al anfitrión primero — es la señal más visible de profesionalismo.
MiniExercise: Llega el vino a la mesa → describe los cinco pasos del protocolo correcto en orden.

### Lesson: Cómo Abrir y Servir una Botella
Module: Wine Service
Explanation: Abrir una botella frente al comensal es un pequeño ritual, y los rituales se practican. La secuencia: corta la cápsula por debajo del anillo del cuello con el filo del sacacorchos — nunca la arranques; limpia el corcho y la boca con un paño; inserta la espiral en el centro y gírala hasta dejar una vuelta fuera; apalanca en dos tiempos, con calma, buscando que el corcho salga con un suspiro y no con un estallido; limpia el cuello otra vez y deja el corcho a la vista del anfitrión. Al servir: la etiqueta siempre visible hacia el comensal, vierte sin apoyar la botella en la copa y termina con un pequeño giro de muñeca para que no gotee. Si un corcho se rompe, mantén la calma: reinserta la espiral en ángulo y sácalo — o cambia la botella sin drama. La seguridad tranquila vale más que la velocidad.
MentalShortcut: Corta bajo el anillo → limpia → espiral al centro → dos tiempos → suspiro, no estallido | Etiqueta visible | Giro de muñeca al final
SimplePhrase: "Con permiso, abro la botella aquí en la mesa para que la vean desde el corcho."
PolishedPhrase: "Permítame abrirla frente a ustedes — el corcho queda a su vista, y sirvo cuidando que la etiqueta siempre los acompañe."
ErrorToAvoid: No apoyes nunca la botella en el borde de la copa al servir — es el error que más rápido delata falta de entrenamiento.
MiniExercise: Practica la apertura completa con una botella vacía: cápsula, paño, espiral, dos tiempos y giro final — cronométrate sin sacrificar calma.

### Lesson: Espumosos y Decantación
Module: Wine Service
Explanation: Dos servicios especiales que debes dominar. El espumoso: nuestro Pet-Nat (Pétillant Naturel, método ancestral) se sirve bien frío, entre 6 y 8°C. Al abrirlo, quita el alambre o la chapa sin soltar nunca el tapón, inclina la botella a 45 grados, sujeta el tapón y gira la botella — no el tapón — hasta que salga con un suspiro discreto. El estallido de película desperdicia vino y burbujas. Sirve despacio, en dos tiempos, para que la espuma no se desborde. La decantación: los tintos con más estructura — el Cabernet Sauvignon Gran Reserva sobre todo, y el Aglianico si el comensal tiene tiempo — agradecen 20 a 30 minutos de aire; vierte el vino por la pared del decantador con la botella en ángulo. Decantar no es teatro: es abrir los aromas de un vino que estuvo años guardado. Ofrécelo como una atención, no como un trámite.
MentalShortcut: Pet-Nat = 6–8°C, gira la botella no el tapón, suspiro no estallido | Decantar = Cabernet y Aglianico, 20–30 min de aire | Vierte por la pared
SimplePhrase: "Le sugiero decantar este tinto unos veinte minutos — va a abrir muchísimo."
PolishedPhrase: "Si me permiten, decanto el Cabernet — veinte minutos de aire y los aromas de la crianza se abren por completo. Vale la pena la espera."
ErrorToAvoid: No abras el espumoso con estallido para "celebrar" — el descorche profesional es silencioso y conserva las burbujas que hacen especial al vino.
MiniExercise: Una mesa pide el Cabernet Sauvignon Gran Reserva y tienen prisa → ¿cómo ofreces la decantación y qué alternativa das si no quieren esperar?

### Lesson: Principios del Maridaje
Module: Food Pairing Basics
Explanation: El maridaje funciona por contraste o complemento. Contraste: vino ácido con plato graso limpia el paladar. Complemento: vino con sabores similares al plato. Regla de oro: el vino debe ser igual o más ácido que el plato. Nunca combines vino dulce con carne salada.
MentalShortcut: Ácido + graso = contraste | Similar + similar = complemento | Regla de oro: vino más ácido que el plato
SimplePhrase: "Para el salmón, el Chenin Blanc — su acidez equilibra la grasa del pescado."
PolishedPhrase: "La magia del maridaje es que el vino correcto hace que la comida sepa mejor — y la comida hace que el vino sepa mejor."
ErrorToAvoid: No recomiendes tu vino favorito personal — recomienda el que mejor funciona con el plato del comensal.
MiniExercise: El comensal pidió un platillo fresco, ácido y herbáceo → ¿qué vino recomiendas y por qué?

### Lesson: Congruente o Contraste
Module: Food Pairing Basics
Explanation: Todos los maridajes del mundo se reducen a dos caminos. El maridaje congruente une sabores parecidos para amplificarlos: un tinto especiado con un plato de especias, un blanco herbáceo con hierbas frescas — los sabores compartidos se suman y el conjunto se siente redondo. El maridaje por contraste une opuestos para equilibrarlos: la acidez corta la grasa, los taninos limpian la carne, lo fresco alivia lo picante. Ninguno es mejor; son herramientas distintas. Dos reglas protegen cualquier elección: iguala intensidades — un plato delicado se ahoga con un vino potente, y un plato intenso apaga a un vino ligero — y que el vino sea igual o más ácido que el plato. Cuando dudes frente a una mesa, pregúntate: ¿este plato necesita un eco (congruente) o un balance (contraste)? Esa pregunta resuelve el noventa por ciento de los casos.
MentalShortcut: Congruente = sabores que se suman | Contraste = opuestos que se equilibran | Iguala intensidades | Vino ≥ acidez del plato
SimplePhrase: "Este vino va por contraste: su frescura corta la grasa del plato y limpia el paladar."
PolishedPhrase: "Aquí el maridaje es congruente — las especias de la crianza del vino hacen eco con las del plato, y juntas se amplifican."
ErrorToAvoid: No maridas solo por color ("carne = tinto, pescado = blanco") — piensa en intensidad, acidez y grasa antes que en el color del vino.
MiniExercise: Piensa en un corte graso e intenso y en un platillo fresco y ácido → identifica cuál pide contraste, cuál pide congruencia, y qué vino le das a cada uno.

### Lesson: Maridaje con Vegetales y Hongos
Module: Food Pairing Basics
Explanation: Los platos vegetarianos y de hongos piden vinos con mineralidad, acidez y notas terrosas. Los hongos tienen umami — funcionan bien con vinos ligeros o con algo de crianza. Evita tintos muy tánicos que dominarían los sabores delicados.
MentalShortcut: Hongos + umami = Grenache | Vegetales ligeros = Chenin Blanc | Evitar: Cabernet o Aglianico
SimplePhrase: "Para los hongos, el Grenache — su frescura frutal va muy bien con los sabores terrosos."
PolishedPhrase: "Para un platillo de setas u hongos, el Chenin Blanc es una gran recomendación — la mineralidad volcánica complementa lo terroso sin dominarlo."
ErrorToAvoid: No recomiendes el Cabernet o el Aglianico con platillos vegetales — sus taninos opacarían los sabores delicados.
MiniExercise: El comensal pide un platillo vegetariano → ¿cuáles son los dos vinos que le propones y en qué orden de preferencia?

### Lesson: El Maridaje en Nuestro Menú
Module: Food Pairing Basics
Explanation: La teoría se vuelve útil cuando la conviertes en anclas. Aprende cinco tipos de platillo y de ahí improvisas todo lo demás: un platillo fresco y ácido con el Chenin Blanc — acidez con acidez, mineralidad con lo terroso; un corte graso e intenso con el Aglianico — taninos firmes que cortan la grasa de la carne; un ave o carne rica con notas herbales con el Cabernet Franc — su carácter herbal hace eco y acompaña la riqueza del plato; masa, horno y especias con el Syrah joven — fruta y especia que abrazan lo horneado; y para una mesa que comparte platillos distintos, el Tempranillo Rosé — el comodín que abraza casi todo. Cada ancla te enseña un principio: acidez con acidez, tanino con grasa, eco de sabores, y versatilidad cuando la mesa es variada. El menú cambia con las temporadas — las anclas no. Frente a cualquier platillo, pregúntate a cuál de estas cinco anclas se parece más y ajusta desde ahí.
MentalShortcut: Fresco y ácido → Chenin Blanc | Graso e intenso → Aglianico | Ave rica y herbal → Cabernet Franc | Masa y especias → Syrah joven | Mesa variada → Tempranillo Rosé
SimplePhrase: "Con lo que pidieron, tengo un vino exacto en mente — ¿les cuento por qué funciona?"
PolishedPhrase: "Para un platillo tan intenso, el Aglianico es la recomendación de la casa — sus taninos cortan la grasa y cada bocado vuelve a saber al primero."
ErrorToAvoid: No des la misma recomendación genérica a todas las mesas — cada ancla tiene una razón concreta; di siempre el porqué en una frase.
MiniExercise: Toma el menú de hoy y clasifica tres platillos en sus anclas: tipo de platillo, vino y el porqué en cinco palabras o menos.

### Lesson: Vender Sin Presionar
Module: Selling Without Pressure
Explanation: La mejor venta no se siente como venta. Empieza con preguntas para entender el gusto del comensal. Recomienda con una razón concreta de maridaje. El comensal decide — tú solo das el contexto y la orientación.
MentalShortcut: Pregunta primero → escucha → recomienda con razón | "Personalmente le recomendaría..." = venta consultiva
SimplePhrase: "¿Tienen preferencia por blancos o tintos? Con lo que van a ordenar, tengo una recomendación."
PolishedPhrase: "Con el plato que eligieron, personalmente les recomendaría el Aglianico — sus taninos van a equilibrar la intensidad del platillo de manera extraordinaria. ¿Les gustaría probarlo?"
ErrorToAvoid: No preguntes "¿Van a querer vino?" — siempre propón una recomendación específica con razón de maridaje.
MiniExercise: Una mesa pide un platillo intenso sin mencionar vino → ¿qué dices exactamente para proponer el tinto ideal sin presionar?

### Lesson: Leer la Mesa
Module: Selling Without Pressure
Explanation: Antes de recomendar, observa. Una mesa de celebración quiere que le propongas algo especial — es el momento del Pet-Nat o de una Gran Reserva. Una comida de negocios valora rapidez y seguridad: dos opciones concretas, cero cátedra. Una pareja explorando el menú suele agradecer una historia — el viñedo, la familia, la levadura nativa. Y el comensal que sabe de vino quiere conversación de igual a igual: pregúntale qué suele tomar y conecta con lo nuestro. Con los indecisos, la herramienta de oro es la elección guiada: nunca preguntes "¿qué vino quieren?" — ofrece dos caminos concretos ("¿algo fresco como nuestro Chenin, o un tinto suave como el Grenache?"). Leer la mesa es servicio antes que venta: la misma carta, contada distinto para cada mesa, es lo que convierte una cena en experiencia.
MentalShortcut: Celebración = propón lo especial | Negocios = 2 opciones, cero cátedra | Curiosos = cuenta la historia | Expertos = conversa de igual a igual | Indecisos = elección guiada
SimplePhrase: "¿Les provoca algo fresco como nuestro Chenin Blanc, o un tinto suave como el Grenache?"
PolishedPhrase: "Veo que están celebrando — si me permiten, el Pet-Nat de la casa es la forma perfecta de empezar: burbujas naturales de nuestro propio viñedo."
ErrorToAvoid: No uses el mismo discurso con todas las mesas — la mesa de negocios no quiere la historia completa y la pareja curiosa sí; leer mal el momento cansa al comensal.
MiniExercise: Describe cómo cambiaría tu recomendación del mismo Grenache para: una celebración, una comida de negocios y una pareja que pregunta por el viñedo.

### Lesson: Hablar de Precio con Elegancia
Module: Selling Without Pressure
Explanation: El precio solo incomoda cuando el mesero se incomoda primero. Nunca te disculpes por lo que cuesta un vino — respáldalo con su contexto: viñedo propio, cosecha a mano, levaduras nativas, producción limitada. Eso no es un discurso de venta, es la razón real del precio. Cuando la mesa pregunta por rangos, ofrece el abanico sin juzgar: "tenemos copas desde X y botellas que llegan hasta Y — ¿en qué rango se sienten cómodos?" — y trata el vino más accesible con el mismo respeto que la Gran Reserva: "nuestro Syrah joven es una de las mejores relaciones calidad-precio de la carta" vale oro. Un truco de casa: ancla en el centro. Si ofreces dos vinos, di primero el de mayor precio y deja que el comensal elija sin presión. Y jamás hagas sentir a nadie que eligió "lo barato" — el comensal que hoy toma la copa más sencilla es el que vuelve el mes que entra por la botella especial.
MentalShortcut: Nunca te disculpes por el precio | Precio = contexto (viñedo propio, cosecha a mano, producción limitada) | Ofrece el rango sin juzgar | Respeta igual la copa sencilla
SimplePhrase: "Tenemos opciones muy nobles en varios rangos — ¿prefieren empezar por copa o ver una botella?"
PolishedPhrase: "Es un vino de producción muy limitada — viñedo propio, cosecha a mano y solo unas cuantas barricas al año. En su categoría, es un precio muy honesto."
ErrorToAvoid: No bajes la voz ni pongas cara de disculpa al decir un precio — si tú lo dices con naturalidad, el comensal lo recibe con naturalidad.
MiniExercise: Un comensal pregunta "¿por qué cuesta eso la Gran Reserva?" → responde en dos frases usando producción limitada y viñedo propio, sin disculparte.

### Lesson: De la Copa a la Botella
Module: Selling Without Pressure
Explanation: El paso de copa a botella es la venta más natural del restaurante — cuando se hace en el momento correcto. La matemática simple: a partir de la segunda o tercera copa del mismo vino en una mesa, la botella ya conviene, y decirlo es un favor, no una venta: "van dos copas del Grenache — si piensan seguir, la botella les conviene y la abrimos aquí en la mesa". El segundo momento de oro es el rellenado: cuando la primera copa va a la mitad y la conversación fluye, ofrece la botella antes de que tengan que pedir la segunda copa. Hazlo siempre desde el beneficio del comensal — conviene, alcanza para todos, la abrimos frente a ustedes — y nunca desde la insistencia. Si dicen que no, sonríe y rellena la copa con el mismo gusto. La mesa que se sintió cuidada pide la botella la próxima vez sin que nadie la sugiera.
MentalShortcut: 2ª copa del mismo vino = momento botella | Ofrece en el rellenado, no al final | Argumenta beneficio del comensal, no venta | Un "no" se acepta con sonrisa
SimplePhrase: "Si van a seguir con el mismo vino, la botella les conviene más — ¿la abrimos?"
PolishedPhrase: "Veo que el Grenache les está gustando — si me permiten, con la botella salen ganando y además la abrimos y servimos aquí en la mesa."
ErrorToAvoid: No ofrezcas la botella cuando la mesa ya pidió la cuenta — el momento es en la segunda copa, cuando la decisión todavía mejora su experiencia.
MiniExercise: Una pareja va en su segunda copa de Chenin Blanc y sigue platicando → di exactamente la frase con la que ofreces la botella.

## Wines

### Wine: Moscato Giallo Espumoso 2022
Style: Espumoso aromático · Línea 1524
Body: Ligero
Acidity: Alta
Tannin: Nulo
Sweetness: Semidulce
Flavors: azahar, durazno, cítricos
Pairings: Aguachile Verde de Setas
GuestDescription: Espumoso ligero y floral con notas de azahar y durazno. Servir a 6-8°C en copa flauta.
SellingNote: "Un espumoso ligero y floral, perfecto para abrir el apetito."

### Wine: Moscato Giallo 2022
Style: Blanco aromático · Línea 1524
Body: Ligero
Acidity: Media
Tannin: Nulo
Sweetness: Semiseco
Flavors: flores blancas, pera, miel ligera
Pairings: Ensalada Capo Di Casa, Ensalada de Farro, Pizza Clásica
GuestDescription: Blanco aromático tranquilo, suave y fácil de beber. Servir a 8-10°C.
SellingNote: "Aromático y suave, ideal para un blanco fácil de beber."

### Wine: Mosaico Blanco 2023
Style: Blanco mezcla (Sauvignon Blanc–Semillon–Moscato Giallo) · Línea 1524
Body: Medio
Acidity: Alta
Tannin: Nulo
Sweetness: Seco
Flavors: cítricos, hierba fresca, flores
Pairings: Ensalada Capo Di Casa, Ensalada de Kale Toscano, Pizza Clásica
GuestDescription: Mezcla de nuestras tres uvas blancas insignia — fresca y versátil. Servir a 8-10°C.
SellingNote: "Mezcla de nuestras tres uvas blancas insignia, fresca y versátil."

### Wine: Mosaico Tinto 2022
Style: Tinto mezcla (Tempranillo–Syrah) · Línea 1524
Body: Medio
Acidity: Media
Tannin: Media
Sweetness: Seco
Flavors: fruta roja, especias suaves
Pairings: Gazpacho de Tomate y Pepino
GuestDescription: Mezcla joven y frutal, fácil de combinar. Servir a 15-16°C.
SellingNote: "Mezcla joven y frutal, fácil de combinar."

### Wine: Tempranillo 2021
Style: Tinto medio · Línea 1524
Body: Medio
Acidity: Media
Tannin: Media
Sweetness: Seco
Flavors: cereza, ciruela, vainilla
Pairings: Gazpacho de Tomate y Pepino
GuestDescription: Nuestro tempranillo de entrada, con notas de cereza, ciruela y vainilla. Servir a 14-16°C.
SellingNote: "Nuestro tempranillo de entrada, homenaje a la historia vinícola de México."

### Wine: Moscato Giallo Pet-Nat 2023
Style: Espumoso ancestral · Línea Espontáneo
Body: Ligero
Acidity: Alta
Tannin: Nulo
Sweetness: Semiseco
Flavors: manzana verde, levadura viva, cítricos
Pairings: Tabla de Quesos y Charcutería, Ensalada de Kale Toscano
GuestDescription: Pet-Nat es la abreviatura de Pétillant Naturel — "espumoso natural" en francés, el método ancestral: las burbujas nacen solas en la botella, sin intervención. Vivo y espontáneo. Servir a 6-8°C.
SellingNote: "Pet-Nat viene de Pétillant Naturel — método ancestral, sin intervención. Vivo y espontáneo."

### Wine: Sauvignon Blanc 2023 (Espontáneo)
Style: Blanco natural · Línea Espontáneo
Body: Ligero
Acidity: Alta
Tannin: Nulo
Sweetness: Seco
Flavors: hierba recién cortada, cítricos, notas salinas
Pairings: Gnocchi de Papa
GuestDescription: Blanco natural de mínima intervención. Servir a 8-10°C.
SellingNote: "Fermentación sin intervención que deja hablar a la uva."

### Wine: Anaranjado 2024
Style: Vino naranja (Semillón macerado con hollejo) · Línea Espontáneo
Body: Medio
Acidity: Media
Tannin: Baja
Sweetness: Seco
Flavors: naranja, té, frutos secos, miel
Pairings: Recomendación especial del sommelier — sin maridaje fijo en el menú actual
GuestDescription: Vino naranja de maceración con notas de naranja, té y frutos secos. Servir a 10-12°C.
SellingNote: "Vino naranja de maceración, para el comensal curioso."

### Wine: Cabernet Sauvignon 2023 (Espontáneo)
Style: Tinto natural · Línea Espontáneo
Body: Completo
Acidity: Media
Tannin: Alta
Sweetness: Seco
Flavors: grosella negra, pimiento verde sutil, especias
Pairings: Tabla de Quesos y Charcutería, Ensalada de Calabacín, Costillas de Cerdo
GuestDescription: Estructura clásica con carácter natural. Servir a 16-18°C.
SellingNote: "Estructura clásica, carácter natural."

### Wine: Petite Sirah 2023
Style: Tinto de maceración carbónica · Línea Espontáneo
Body: Medio
Acidity: Media
Tannin: Baja
Sweetness: Seco
Flavors: fruta roja fresca, violeta, especias
Pairings: Recomendación especial del sommelier — sin maridaje fijo en el menú actual
GuestDescription: Maceración carbónica que resalta la fruta fresca. Servir ligeramente frío, 13-15°C.
SellingNote: "Maceración carbónica que resalta la fruta fresca."

### Wine: Sauvignon Blanc 2022
Style: Blanco fresco · Línea Dos Búhos
Body: Ligero
Acidity: Alta
Tannin: Nulo
Sweetness: Seco
Flavors: maracuyá, hierba fresca, cítricos
Pairings: Salmón, Pizza Blanca
GuestDescription: El blanco con el que nació Dos Búhos — vivo, fresco y cítrico. Servir a 8-10°C (por debajo de 8°C se apagan sus aromas).
SellingNote: El blanco de todos los días — ligero, sin complicaciones y muy fácil de recomendar.

### Wine: Semillon–Sauvignon Blanc 2021
Style: Blanco con cuerpo · Línea Dos Búhos
Body: Medio
Acidity: Media-Alta
Tannin: Nulo
Sweetness: Seco
Flavors: cítricos, pera, notas cremosas
Pairings: Tabla de Mezcla de Vegetales, Ensalada de Farro, Pizza Casa Nostra
GuestDescription: Mezcla de semillón y sauvignon blanc — cuerpo y frescura en equilibrio. Servir a 8-10°C.
SellingNote: Un blanco con más peso — no confundirlo con el Sauvignon Blanc 2022, son perfiles distintos.

### Wine: Tempranillo Rosé 2024
Style: Rosado versátil · Línea Dos Búhos
Body: Ligero
Acidity: Media-Alta
Tannin: Baja
Sweetness: Seco
Flavors: fresa, frutos rojos frescos, flores
Pairings: Tabla de Mezcla de Vegetales, Ensalada de Calabacín, Tacos de Pato, Hamburguesa de Alcachofa, Pizza Mexa
GuestDescription: Rosado fresco de uva tempranillo — el comodín de la carta, va bien con casi todo el menú.
SellingNote: El más versátil del menú. No presentarlo como "solo de verano" — es un vino serio y versátil.

### Wine: Syrah joven 2024
Style: Tinto joven especiado · Línea Dos Búhos
Body: Medio
Acidity: Media
Tannin: Media
Sweetness: Seco
Flavors: mora, pimienta negra, violeta
Pairings: Pizza Casa Nostra
GuestDescription: Tinto joven con notas de mora y pimienta negra, listo para disfrutarse desde ya. Servir a 16-18°C.
SellingNote: Un tinto "de entrada" con carácter — no presentarlo como tinto de guarda.

### Wine: Grenache Gran Reserva 2021
Style: Tinto Gran Reserva elegante · Línea Dos Búhos
Body: Medio
Acidity: Media-Alta
Tannin: Media
Sweetness: Seco
Flavors: fresa madura, especias dulces, toque terroso
Pairings: Ejotes Salteados al Wok, Salmón
GuestDescription: Gran Reserva elegante con notas de fresa madura y especias dulces. Servir a 14-16°C.
SellingNote: "Gran Reserva" no significa pesado — significa cuidado en su elaboración.

### Wine: Tempranillo Gran Reserva 2022
Style: Tinto Gran Reserva · Línea Dos Búhos
Body: Completo
Acidity: Media
Tannin: Alta
Sweetness: Seco
Flavors: cuero, vainilla, tabaco
Pairings: Recomendación especial del sommelier — sin maridaje fijo en el menú actual
GuestDescription: La expresión más seria del tempranillo de la casa — cuero, vainilla y tabaco de su crianza. Servir a 16-18°C, no como un tempranillo joven.
SellingNote: El "hermano mayor" del Tempranillo 2021 de Línea 1524.

### Wine: Cabernet Franc Gran Reserva 2022
Style: Tinto Gran Reserva herbal · Línea Dos Búhos
Body: Medio
Acidity: Media-Alta
Tannin: Media-Alta
Sweetness: Seco
Flavors: pimiento rojo asado, grosella, notas herbales
Pairings: Tacos de Pato, Hamburguesa de Alcachofa
GuestDescription: Carácter herbal elegante — distinto a un cabernet sauvignon clásico. Servir a 16-18°C.
SellingNote: El cabernet "diferente" — ideal para quien busca algo distinto.

### Wine: Cabernet Sauvignon Gran Reserva 2022
Style: Tinto Gran Reserva estructurado · Línea Dos Búhos
Body: Completo
Acidity: Media
Tannin: Alta
Sweetness: Seco
Flavors: cassis, cedro, chocolate amargo
Pairings: Recomendación especial del sommelier — sin maridaje fijo en el menú actual
GuestDescription: El tinto más estructurado de la línea, con taninos pulidos por la crianza. Decantar 20-30 minutos y servir a 16-18°C.
SellingNote: Ideal para carnes rojas — nunca servirlo sin decantar.

### Wine: Aglianico Gran Reserva 2023
Style: Tinto Gran Reserva robusto · Línea Dos Búhos
Body: Completo
Acidity: Alta
Tannin: Alta
Sweetness: Seco
Flavors: cereza negra, especias, cuero', NULL, '2026-07-16T22:57:14.554975+00');

UPDATE content_versions SET content = content || char(10) || 'Pairings: Pizza Mexa (mencionar la disponibilidad limitada al recomendarlo)
GuestDescription: El tinto más robusto del menú — edición limitada, solo una botella por cliente. Servir a 16-18°C.
SellingNote: Vino de ocasión especial — siempre mencionar la limitante de una botella como parte de su exclusividad.

### Wine: Selección Especial 2020
Style: Mezcla insignia (Cabernet Sauvignon–Cabernet Franc–Aglianico) · Línea Dos Búhos
Body: Completo
Acidity: Media-Alta
Tannin: Alta
Sweetness: Seco
Flavors: fruta negra, especias, cedro
Pairings: Recomendación especial del sommelier — sin maridaje fijo en el menú actual
GuestDescription: Mezcla premium de tres varietales — la mezcla insignia de la casa. Servir a 16-18°C.
SellingNote: "Lo mejor de tres vinos en una sola copa" — no presentarla como igual a sus varietales por separado.

### Wine: Montepulciano
Style: Fortificado · Fortificados
Body: Completo
Acidity: Media
Tannin: Media
Sweetness: Semidulce
Flavors: pasas, nuez, caramelo
Pairings: Digestivo o con el postre
GuestDescription: Fortificado con notas de pasas, nuez y caramelo. Servir a 12-14°C en copa jerez/oporto.
SellingNote: Perfecto como digestivo o para acompañar el postre.

### Wine: Vin d''Orange Amère
Style: Aperitivo cítrico-amargo · Fortificados
Body: Medio
Acidity: Media
Tannin: Nulo
Sweetness: Semiseco
Flavors: naranja amarga, hierbas, especias
Pairings: Aperitivo antes de la comida
GuestDescription: Aperitivo cítrico-amargo con notas de naranja amarga, hierbas y especias. Servir frío a 8-10°C.
SellingNote: La manera perfecta de abrir el apetito con algo distinto.

### Wine: Vermouth
Style: Aromatizado fortificado · Fortificados
Body: Medio
Acidity: Media
Tannin: Nulo
Sweetness: Semiseco
Flavors: hierbas, especias, cítricos
Pairings: Aperitivo — solo, con hielo o en coctelería
GuestDescription: Fortificado aromatizado con hierbas y especias. Servir frío solo o en coctelería.
SellingNote: Versátil como aperitivo o en coctelería.

### Wine: Chenin Blanc
Style: Blanco seco
Body: Ligero-Medio
Acidity: Alta
Tannin: Nulo
Sweetness: Seco
Flavors: cítrico, manzana verde, flor de manzanilla, mineral, miel
Pairings: Aguachile, mariscos, pollo, vegetales, quesos frescos, Salmón
GuestDescription: Un blanco elegante con acidez vivaz y mineralidad volcánica. Fresco, aromático y versátil.
SellingNote: El vino más versátil de la bodega — perfecto para comensales indecisos o quienes prefieren vinos frescos.

## Dishes

### Dish: Tabla de Quesos y Charcutería
Traits: salado, graso, intenso, variado
PrimaryWines: Moscato Giallo Pet-Nat 2023
SecondaryWines: Cabernet Sauvignon 2023 (Espontáneo)
WhyItWorks: Las burbujas y la acidez viva del Pet-Nat limpian el paladar entre quesos y embutidos — cada bocado vuelve a saber a nuevo.
GuestScript: "Para la tabla, el Moscato Giallo Pet-Nat — sus burbujas refrescan entre cada bocado. Si prefieren tinto, el Cabernet Sauvignon Espontáneo."
AltWhyItWorks: El Cabernet Sauvignon Espontáneo tiene la estructura y los taninos para los curados más intensos — jamones y quesos añejos piden un tinto con carácter.
AltGuestScript: "Si prefieren tinto, el Cabernet Sauvignon Espontáneo — con la estructura justa para los curados más intensos de la tabla."
StaffNote: Oportunidad de ofrecer dos copas — un espumoso para abrir y un tinto para los curados.

### Dish: Tabla de Mezcla de Vegetales
Traits: fresco, herbáceo, ligero, variado
PrimaryWines: Tempranillo Rosé 2024
SecondaryWines: Semillon–Sauvignon Blanc 2021
WhyItWorks: El rosado versátil acompaña la variedad de vegetales sin dominarlos — frescura y fruta que van con todo.
GuestScript: "Para la tabla de vegetales, nuestro Tempranillo Rosé — fresco y versátil para tanta variedad."
AltWhyItWorks: El Semillon–Sauvignon Blanc aporta cuerpo y frescura — ideal cuando la tabla trae vegetales asados, que piden un blanco con más peso.
AltGuestScript: "Si prefieren blanco, el Semillon–Sauvignon Blanc — cuerpo y frescura, perfecto para los vegetales asados."
StaffNote: El rosado es la recomendación segura para mesas que comparten.

### Dish: Ejotes Salteados al Wok
Traits: umami, salteado, herbáceo
PrimaryWines: Grenache Gran Reserva 2021
WhyItWorks: La fruta madura y las especias dulces del Grenache complementan el umami del salteado sin taninos que amarguen los vegetales.
GuestScript: "Con los ejotes al wok, el Grenache Gran Reserva — su fruta madura abraza el sabor del salteado."
StaffNote: Buena puerta de entrada a la línea Gran Reserva con un platillo vegetal.

### Dish: Gazpacho de Tomate y Pepino
Traits: frío, ácido, fresco, ligero
PrimaryWines: Tempranillo 2021
SecondaryWines: Mosaico Tinto 2022
WhyItWorks: Un tinto ligero servido a 14-16°C acompaña la acidez del tomate — fruta roja con fruta roja.
GuestScript: "Con el gazpacho, el Tempranillo de Línea 1524 ligeramente fresco — fruta roja con fruta roja."
AltWhyItWorks: El Mosaico Tinto aporta fruta roja fresca que espeja el plato — un perfil aún más frutal y accesible, también servido ligeramente fresco.
AltGuestScript: "Como alternativa, el Mosaico Tinto ligeramente fresco — su fruta roja espeja el tomate del gazpacho."
StaffNote: Servir el tinto ligeramente fresco (14-16°C) para que funcione con un plato frío.

### Dish: Aguachile Verde de Setas
Traits: fresco, picante, herbáceo, ácido
PrimaryWines: Moscato Giallo Espumoso 2022
WhyItWorks: Las burbujas y el toque semidulce del espumoso calman el picante mientras la acidez espeja el aguachile.
GuestScript: "Para el aguachile, el Moscato Giallo Espumoso — las burbujas refrescan el picante y elevan los sabores."
StaffNote: Plato de entrada ideal para introducir la Línea 1524 con un espumoso.

### Dish: Ensalada de Calabacín
Traits: fresco, herbáceo, ligero
PrimaryWines: Tempranillo Rosé 2024
SecondaryWines: Cabernet Sauvignon 2023 (Espontáneo)
WhyItWorks: El rosado fresco espeja la ligereza del calabacín — frutal, ligero y sin dominar el plato.
GuestScript: "Con la ensalada de calabacín, el Tempranillo Rosé — fresco y frutal."
AltWhyItWorks: El Cabernet Sauvignon Espontáneo funciona si la mesa prefiere tinto — su carácter natural acompaña sin aplastar los sabores delicados.
AltGuestScript: "Si no toman rosado, el Cabernet Sauvignon Espontáneo — un tinto con carácter natural que respeta el plato."
StaffNote: Ofrecer primero el rosado; el tinto es la alternativa para quien no toma rosado.

### Dish: Ensalada Capo Di Casa
Traits: fresco, variado, ligero
PrimaryWines: Moscato Giallo 2022
SecondaryWines: Mosaico Blanco 2023
WhyItWorks: Los aromas florales del Moscato acompañan los ingredientes frescos sin competir con ellos.
GuestScript: "Para la Capo Di Casa, el Moscato Giallo — aromático, suave y muy fácil de disfrutar."
AltWhyItWorks: El Mosaico Blanco aporta frescura cítrica y versatilidad — la opción para quien prefiere un blanco menos aromático y más directo.
AltGuestScript: "Como alternativa, el Mosaico Blanco — fresco, cítrico y muy versátil con la ensalada."
StaffNote: Dos blancos de Línea 1524 — buena oportunidad para contar la historia de la línea.

### Dish: Ensalada de Farro
Traits: terroso, con cuerpo, granos
PrimaryWines: Moscato Giallo 2022
SecondaryWines: Semillon–Sauvignon Blanc 2021
WhyItWorks: El Moscato Giallo suaviza las notas terrosas del grano con su perfil aromático y amable.
GuestScript: "Con la ensalada de farro, el Moscato Giallo — su suavidad equilibra las notas terrosas del grano."
AltWhyItWorks: El Semillon–Sauvignon Blanc tiene el cuerpo justo para acompañar el farro sin perder frescura — un grano con peso pide un blanco con peso.
AltGuestScript: "Si buscan más cuerpo, el Semillon–Sauvignon Blanc — peso y frescura a la altura del farro."
StaffNote: Referencia del mini ejercicio de la lección del Semillon–Sauvignon Blanc 2021.

### Dish: Ensalada de Kale Toscano
Traits: amargo, herbáceo, fresco
PrimaryWines: Mosaico Blanco 2023
SecondaryWines: Moscato Giallo Pet-Nat 2023
WhyItWorks: La frescura cítrica del Mosaico Blanco suaviza el amargor del kale.
GuestScript: "Para el kale toscano, el Mosaico Blanco — fresco y cítrico contra el amargor de la hoja."
AltWhyItWorks: Las burbujas del Pet-Nat limpian el paladar y convierten una ensalada en una experiencia — la recomendación memorable para mesas curiosas.
AltGuestScript: "Si quieren algo diferente, el Moscato Giallo Pet-Nat — burbujas naturales que limpian el amargor de la hoja."
StaffNote: Si la mesa busca algo diferente, el Pet-Nat es una recomendación memorable.

### Dish: Salmón
Traits: graso, delicado, umami
PrimaryWines: Grenache Gran Reserva 2021
SecondaryWines: Sauvignon Blanc 2022
WhyItWorks: Un tinto ligero y elegante como el Grenache acompaña la grasa del salmón sin dominarlo — la prueba de que tinto con pescado sí funciona.
GuestScript: "Con el salmón, nuestro Grenache Gran Reserva — un tinto elegante que no domina al pescado."
AltWhyItWorks: El Sauvignon Blanc 2022 corta la grasa del salmón con su acidez — el maridaje clásico y refrescante.
AltGuestScript: "Si prefieren blanco, el Sauvignon Blanc 2022 — su acidez corta la grasa del salmón al estilo clásico."
StaffNote: Excelente ejemplo de que "tinto con pescado" sí funciona cuando el tinto es ligero.

### Dish: Gnocchi de Papa
Traits: suave, cremoso, reconfortante
PrimaryWines: Sauvignon Blanc 2023 (Espontáneo)
WhyItWorks: La acidez viva y las notas salinas del blanco natural cortan la suavidad cremosa del gnocchi.
GuestScript: "Con los gnocchi, el Sauvignon Blanc Espontáneo — su frescura natural equilibra lo cremoso del plato."
StaffNote: Oportunidad para presentar la Línea Espontáneo y el concepto de vino natural.

### Dish: Tacos de Pato
Traits: graso, intenso, dulce-salado
PrimaryWines: Cabernet Franc Gran Reserva 2022
SecondaryWines: Tempranillo Rosé 2024
WhyItWorks: El carácter herbal del Cabernet Franc contrasta con la grasa del pato y sus notas dulce-saladas.
GuestScript: "Para los tacos de pato, el Cabernet Franc Gran Reserva — sus notas herbales cortan la riqueza del pato."
AltWhyItWorks: El Tempranillo Rosé es la alternativa fresca — su acidez y su fruta limpian la riqueza del pato sin pelear con el dulce-salado.
AltGuestScript: "Si buscan algo más fresco, el Tempranillo Rosé — limpia la riqueza del pato en cada bocado."
StaffNote: Referencia del mini ejercicio de la lección del Cabernet Franc Gran Reserva 2022.

### Dish: Hamburguesa de Alcachofa
Traits: vegetal, umami, con cuerpo
PrimaryWines: Cabernet Franc Gran Reserva 2022
SecondaryWines: Tempranillo Rosé 2024
WhyItWorks: Las notas herbales del Cabernet Franc conversan con la alcachofa — un maridaje difícil que aquí funciona: herbal con herbal.
GuestScript: "Con la hamburguesa de alcachofa, el Cabernet Franc — herbal con herbal, una combinación que sorprende."
AltWhyItWorks: El Tempranillo Rosé es la opción ligera — frescura que no pelea con la alcachofa, famosa por ser difícil de maridar.
AltGuestScript: "Si prefieren algo ligero, el Tempranillo Rosé — fresco y amable con un plato difícil de maridar."
StaffNote: La alcachofa es difícil de maridar — este es un maridaje de autor para contar en la mesa.

### Dish: Costillas de Cerdo
Traits: graso, ahumado, intenso
PrimaryWines: Cabernet Sauvignon 2023 (Espontáneo)
WhyItWorks: La estructura y los taninos del Cabernet Espontáneo cortan la grasa de las costillas; su carácter natural acompaña el ahumado.
GuestScript: "Para las costillas, el Cabernet Sauvignon Espontáneo — estructura clásica con carácter natural."
StaffNote: Mencionar la historia de la Línea Espontáneo al servirlo.

### Dish: Pizza Blanca
Traits: cremoso, lácteo, suave
PrimaryWines: Sauvignon Blanc 2022
WhyItWorks: La acidez fresca del Sauvignon Blanc corta la crema y el queso de la pizza blanca.
GuestScript: "Con la pizza blanca, el Sauvignon Blanc 2022 — su frescura equilibra lo cremoso."
StaffNote: Recomendación sencilla y segura — el blanco de la casa con la pizza más suave.

### Dish: Pizza Clásica
Traits: tomate, ácido, quesos
PrimaryWines: Moscato Giallo 2022
SecondaryWines: Mosaico Blanco 2023
WhyItWorks: El Moscato Giallo, aromático y suave, refresca frente a la acidez del tomate sin competir con el queso.
GuestScript: "Para la clásica, el Moscato Giallo — aromático y suave frente al tomate."
AltWhyItWorks: El Mosaico Blanco es la alternativa cítrica y directa — la misma frescura frente al tomate, con un perfil menos floral.
AltGuestScript: "Como alternativa, el Mosaico Blanco — cítrico y fresco frente al tomate."
StaffNote: Propuesta distinta a lo esperado (blanco con pizza) — explicar la razón para generar confianza.

### Dish: Pizza Casa Nostra
Traits: intenso, especiado, con cuerpo
PrimaryWines: Syrah joven 2024
SecondaryWines: Semillon–Sauvignon Blanc 2021
WhyItWorks: Las especias del Syrah joven espejan los sabores intensos de la pizza — mora y pimienta negra con lo especiado.
GuestScript: "Con la casa nostra, el Syrah joven — mora y pimienta negra con los sabores intensos de la pizza."
AltWhyItWorks: El Semillon–Sauvignon Blanc es la alternativa fresca — cuerpo suficiente para la intensidad de la pizza y frescura para limpiar el paladar.
AltGuestScript: "Si prefieren blanco, el Semillon–Sauvignon Blanc — con cuerpo para la pizza y frescura para el paladar."
StaffNote: Referencia del mini ejercicio de la lección del Syrah joven 2024.

### Dish: Pizza Mexa
Traits: especiado, picante, intenso
PrimaryWines: Tempranillo Rosé 2024
SecondaryWines: Aglianico Gran Reserva 2023
WhyItWorks: El rosado fresco calma el picante — frío y frutal contra el chile.
GuestScript: "Para la Mexa, el Tempranillo Rosé bien fresco. Si buscan algo grande, el Aglianico Gran Reserva — edición limitada, una botella por cliente."
AltWhyItWorks: El Aglianico Gran Reserva es la opción robusta para quien busca contraste — taninos y estructura frente al picante. Recordar su disponibilidad limitada.
AltGuestScript: "Si buscan algo grande, el Aglianico Gran Reserva — edición limitada, una botella por cliente."
StaffNote: Siempre mencionar la disponibilidad limitada del Aglianico al recomendarlo.

## Guest Scripts

### Script: No sé nada de vino
Question: "No sé nada de vino, ¿qué me recomienda?"
SimpleAnswer: "No se preocupe — yo lo guío. Primero dígame: ¿qué va a ordenar de comer? Con eso, le encuentro el vino perfecto."
PolishedAnswer: "Perfecto — eso me da libertad de recomendarle algo especial. Nuestros vinos son de una familia que lleva cuatro generaciones trabajando la misma tierra en San Miguel de Allende, Guanajuato, a 2,000 metros de altura. Son únicos. ¿Va a ordenar algo de mar o algo de la tierra?"
FollowUp: "¿Prefiere algo fresco y ligero, o algo con más cuerpo y sabor intenso?"

### Script: ¿Qué debo ordenar?
Question: "¿Qué me recomienda pedir?"
SimpleAnswer: "Depende de sus gustos — ¿algo fresco o algo más robusto? Si quieren algo ligero, nuestras ensaladas son orgánicas y llegaron del campo esta mañana."
PolishedAnswer: "Nuestra cocina es farm to table — todos los ingredientes vienen directamente de productores locales. Si buscan algo fresco y ligero, nuestras ensaladas son 100% orgánicas: cosechadas esta mañana, el sabor lo van a notar. Para algo más sustancioso, los platillos de temporada usan lo mejor que la tierra ofrece hoy. ¿Tienen alguna preferencia o restricción alimenticia?"
FollowUp: "¿Y para maridar, prefieren algo fresco o algo con más cuerpo? Tengo una recomendación perfecta para lo que elijan."

### Script: ¿Qué es farm to table?
Question: "¿Qué significa que son farm to table?"
SimpleAnswer: "Significa que nuestros ingredientes vienen directamente de productores locales — sin intermediarios. Lo que llega a su plato fue cosechado muy recientemente."
PolishedAnswer: "Farm to table significa que cada ingrediente hace el camino más corto posible: del campo directo a su mesa. Trabajamos con productores locales que cultivan de manera orgánica — sin pesticidas, sin químicos. Nuestras ensaladas, por ejemplo, son cosechadas en el día. Los vegetales son de temporada — elegidos cuando están en su punto óptimo de sabor. Igual que nuestros vinos: la naturaleza decide cuándo algo está listo."
FollowUp: "¿Les gustaría que les cuente más sobre algún platillo específico?"

### Script: ¿Es dulce?
Question: "¿El vino es dulce?"
SimpleAnswer: "No — todos nuestros vinos son secos, pero algunos tienen fruta que se siente suave al paladar."
PolishedAnswer: "Nuestros vinos son todos secos — no tienen azúcar residual. Pero el Grenache, por ejemplo, tiene tanta fruta que al principio parece dulce. Es el vino favorito de quienes creen que no les gustan los vinos secos."
FollowUp: "¿Le gustan los vinos más bien frescos y ligeros, o prefiere algo con más cuerpo?"

### Script: ¿Qué es el vino natural?
Question: "¿Qué es el vino natural?"
SimpleAnswer: "Es vino hecho sin químicos ni aditivos — solo uvas y levaduras naturales."
PolishedAnswer: "El vino natural se hace con intervención mínima: sin pesticidas en el viñedo y sin aditivos en la bodega. Dos Búhos es orgánico certificado y usamos levaduras nativas — las que viven naturalmente en nuestro viñedo. Esto hace que cada cosecha sea única."
FollowUp: "¿Le interesa conocer más sobre cómo hacemos nuestros vinos?"

### Script: ¿Qué es el vino naranja?
Question: "¿Qué es el vino naranja?"
SimpleAnswer: "Es un vino blanco que fermenta con la piel de la uva, lo que le da un color ámbar y más textura."
PolishedAnswer: "El vino naranja u orange wine es en realidad un vino blanco — pero se macera con las pieles como si fuera un tinto. Eso le da ese color ámbar y una textura diferente, más tánica. Es una categoría antigua que está regresando. Si le gusta el té o los vinos con carácter, podría fascinarle."
FollowUp: "¿Ha probado alguna vez algo así? Le puedo traer una muestra si quiere conocerlo."

### Script: ¿Qué hace especial a Dos Búhos?
Question: "¿Qué hace especial a Dos Búhos?"
SimpleAnswer: "Somos una bodega familiar que lleva cuatro generaciones trabajando la misma tierra en San Miguel de Allende, Guanajuato, orgánica, a 2,000 metros de altura. Solo vendemos aquí."
PolishedAnswer: "Dos Búhos nació de una apuesta — una familia que lleva cuatro generaciones en el campo decidió hacer vino de manera distinta: orgánico certificado, a 2,000 metros de altura, en suelo volcánico único. Usamos levaduras nativas — las que viven en nuestro viñedo — lo que hace que cada botella sea irrepetible. Ganamos Oro en el Bacchus 2025 en Madrid y Doble Oro en el Concours Mondial de Bruxelles 2024 — dos de los concursos más importantes del mundo. Y nuestros vinos están en Nobu, Pujol y Quintonil — pero solo se compran aquí."
FollowUp: "¿Le gustaría llevarse una botella a casa? Es la única forma de seguir disfrutándolo."

### Script: ¿Por qué llevarse una botella?
Question: "¿Por qué debería llevarse una botella a casa?"
SimpleAnswer: "Porque estos vinos solo se consiguen aquí — no los va a encontrar en ninguna otra tienda."
PolishedAnswer: "Dos Búhos vende exclusivamente en la bodega y en restaurantes seleccionados. No está en supermercados ni tiendas en línea. La botella que se lleve hoy es la única forma de seguir disfrutando este vino en casa — y es un recuerdo que va a querer revivir."
FollowUp: "¿Le gustaría que le recomiende cuál llevarse según lo que más disfrutó hoy?"

### Script: ¿Por qué el tinto está fresco?
Question: "¿Por qué el vino tinto está frío? Yo lo tomo a temperatura ambiente."
SimpleAnswer: "Los tintos se disfrutan más frescos de lo que se cree — así la fruta se expresa sin que el alcohol se imponga."
PolishedAnswer: "Se lo servimos a unos 16 grados a propósito — la ''temperatura ambiente'' en México suele quedar demasiado caliente para el tinto. A esta temperatura la fruta se muestra y el vino gana elegancia. Y si lo prefiere menos frío, en la copa llega solo en un par de minutos."
FollowUp: "Pruébelo ahora y de nuevo en cinco minutos — va a notar cómo se abre."

### Script: ¿Me conviene copa o botella?
Question: "¿Pido otra copa o mejor una botella?"
SimpleAnswer: "Si van a seguir con el mismo vino, la botella les conviene más — y la abrimos aquí en la mesa."
PolishedAnswer: "Van dos copas del mismo vino en la mesa — a partir de ahí la botella ya les conviene: alcanza para todos, la abrimos frente a ustedes y se sirve en su punto. Y si prefieren variar, también los guío copa por copa."
FollowUp: "¿Abrimos la botella, o les propongo algo diferente para el siguiente tiempo?"

## Quizzes

### Quiz: Historia Dos Búhos
LessonId: historia-dos-buhos
Section: wine
Questions:
Q: ¿Qué había en esta región antes de que Dos Búhos plantara su viñedo?
Options: Varias bodegas ya establecidas | Ninguna bodega — no se hacía vino en la región | Una gran cooperativa vinícola | Solo bodegas industriales
Correct: 1
Explanation: Antes de Dos Búhos no existían bodegas en esta región. La familia apostó por plantar vid donde nadie hacía vino — no había camino trazado ni vecinos vinicultores a quienes preguntar.

Q: ¿Qué lugar ocupa Dos Búhos en la historia vinícola de la zona?
Options: Fue de las últimas bodegas en llegar | Una de las tres primeras bodegas de toda la zona | La única bodega que existe hasta hoy | Llegó cuando la región ya era famosa
Correct: 1
Explanation: Dos Búhos fue una bodega pionera: una de las tres primeras de toda la zona. Esa apuesta ayudó a abrir el camino de la región vinícola que hoy florece alrededor de San Miguel de Allende.

Q: ¿Quién adquirió el rancho en los años 70?
Options: Higinio Maycotte | Don Fortunato Maycotte | Diana Maycotte | Un socio de Napa
Correct: 1
Explanation: Don Fortunato Maycotte adquirió casi 400 hectáreas al pie de Los Picachos y del volcán Palo Huérfano en los años 70 — ahí empieza la historia.

Q: ¿Qué cultivos vivió el rancho antes de la vid?
Options: Maíz y trigo | Durazno y después hortaliza orgánica | Agave | Café de altura
Correct: 1
Explanation: Primero el durazno — hasta 55,000 árboles en su mejor momento — y después hortalizas orgánicas. Tres cultivos, la misma tierra, el mismo respeto.

Q: ¿En qué año plantaron Higinio y Diana el primer viñedo?
Options: 1995 | 2001 | 2006 | 2012
Correct: 2
Explanation: En 2006 hicieron la verdadera apuesta: plantar vid en una tierra donde nadie hacía vino, inspirados por familiares en Napa y un amigo italiano.

Q: ¿Cuántas generaciones de la familia Maycotte han trabajado esta tierra?
Options: 2 | 3 | 4 | 5
Correct: 2
Explanation: Cuatro generaciones, la misma tierra — del durazno a la hortaliza al vino, siempre con el mismo respeto por el lugar que es su casa.

Q: ¿Dónde estudió Diana Maycotte el oficio de la enología?
Options: En Burdeos, Francia | En Texas Tech y UC Davis | En la UNAM | Fue completamente autodidacta
Correct: 1
Explanation: Diana viajó a Texas Tech y a UC Davis para aprender enología, mientras Higinio se dedicaba a la vid.

Q: ¿Qué simboliza el búho del nombre Dos Búhos?
Options: La cosecha durante el día | Sabiduría y la noche fría que da carácter a la uva | Un ave en peligro de extinción | El escudo familiar desde los años 70
Correct: 1
Explanation: El búho es símbolo de sabiduría — y de la noche, cuando en el viñedo baja la temperatura y la uva desarrolla su carácter.

Q: ¿En qué concurso ganó Dos Búhos Doble Oro en 2024 con el Grenache?
Options: Decanter | Wine Spectator | Concours Mondial de Bruxelles (CMB) | James Beard
Correct: 2
Explanation: El Concours Mondial de Bruxelles (CMB) es uno de los concursos más prestigiosos del mundo. El Doble Oro 2024 con el Grenache — junto con el Oro Bacchus 2025 en Madrid y el Oro en Los Angeles 2025 — valida la calidad internacional de Dos Búhos.

Q: ¿Dónde se pueden comprar los vinos de Dos Búhos?
Options: En supermercados | Solo en la bodega y restaurantes seleccionados | En tiendas en línea | En cualquier vinatería
Correct: 1
Explanation: Nobu, Pujol y Quintonil sirven nuestros vinos, pero solo se compran aquí — esa exclusividad es parte del valor de llevarse una botella.

### Quiz: El Terroir de Dos Búhos
LessonId: el-terroir-nico
Section: wine
Questions:
Q: ¿Qué es el terroir?
Options: Una técnica de vinificación francesa | Todo lo que el vino hereda del lugar donde nace: clima, suelo, altitud | El nombre de una uva | La barrica donde envejece el vino
Correct: 1
Explanation: Terroir es geografía convertida en sabor: clima, suelo, altitud, orientación, lluvia, viento y temperatura del lugar donde nace el vino.

Q: ¿A qué altitud crece el viñedo de Dos Búhos?
Options: 500 metros | 1,000 metros | Casi 2,000 metros | 3,500 metros
Correct: 2
Explanation: Casi 2,000 metros sobre el nivel del mar — la altitud es la clave más importante de nuestro terroir.

Q: ¿Qué efecto tiene la altitud sobre la uva?
Options: Hace que madure más rápido | Las noches frías conservan la acidez y protegen los aromas | Aumenta el azúcar y el alcohol | Ninguno — solo importa el suelo
Correct: 1
Explanation: El sol del día madura la fruta; el frío de la noche conserva la acidez natural. Por eso nuestros vinos tienen fruta intensa y, a la vez, frescura, tensión y elegancia.

Q: ¿Qué tipo de suelo tienen los viñedos de Dos Búhos?
Options: Arcilloso | Arenoso | Volcánico | Calcáreo
Correct: 2
Explanation: Suelos de origen volcánico que aportan mineralidad única a los vinos, especialmente perceptible en el Chenin Blanc.

Q: ¿Qué volcán dormido custodia el viñedo?
Options: Popocatépetl | Palo Huérfano | Paricutín | Nevado de Toluca
Correct: 1
Explanation: El viñedo crece al pie del volcán dormido Palo Huérfano, rodeado por la sierra de Los Picachos, en San Miguel de Allende.

Q: ¿En qué se diferencia Dos Búhos de Valle de Guadalupe?
Options: En nada — el estilo es igual | Valle de Guadalupe es marítimo y cálido; Dos Búhos es un viñedo de altura, más fresco y preciso | Valle de Guadalupe está a mayor altitud | Dos Búhos produce vinos más dulces
Correct: 1
Explanation: Valle de Guadalupe es una región mediterránea, marítima y cálida que suele dar vinos amplios y maduros; Dos Búhos es un viñedo de altura: el sol da madurez y la noche da frescura.

Q: ¿Con qué región francesa se compara nuestro perfil de Chenin Blanc y Cabernet Franc?
Options: Champagne | Valle del Loira | Provenza | Alsacia
Correct: 1
Explanation: El Valle del Loira — Vouvray y Savennières para Chenin Blanc; Chinon y Bourgueil para Cabernet Franc — comparte nuestra búsqueda de frescura, precisión y expresión del lugar.

Q: ¿Cómo debemos presentar nuestro terroir al comensal?
Options: Como una copia de Francia | Como un terroir mexicano de altura con identidad propia | Como un segundo Valle de Guadalupe | Sin mencionarlo — es demasiado técnico
Correct: 1
Explanation: Las referencias francesas ayudan a ubicar el estilo, pero no somos una copia de Francia — somos un terroir mexicano de altura con identidad propia.

### Quiz: Nuestros Estilos de Vino
LessonId: guia-de-vinos-dos-buhos
Section: wine
Questions:
Q: ¿Qué caracteriza al Chenin Blanc de la casa?
Options: Dulce y con mucho cuerpo | Cítrico, mineral y versátil | Tánico y robusto | Espumoso y aromático
Correct: 1
Explanation: El Chenin Blanc es cítrico, mineral y versátil para casi todo el menú — el blanco más gastronómico de la carta.

Q: ¿Cuál es el vino más complejo y austero de la bodega?
Options: Grenache | Chenin Blanc | Aglianico | Syrah
Correct: 2
Explanation: El Aglianico es la uva más compleja de Dos Búhos: taninos firmes, alta acidez, aromas terrosos. Para el paladar aventurero.

Q: ¿Qué vino tiene notas naturales de pimienta negra?
Options: Chenin Blanc | Grenache | Syrah | Tempranillo
Correct: 2
Explanation: El Syrah tiene notas naturales de pimienta negra que se integran perfectamente con platos especiados e intensos.

### Quiz: Quiz de Líneas y Catálogo — Set 1: Identificación de Línea
LessonId: lineas-y-catalogo
Section: wine
Questions:
Q: ¿A qué línea pertenece el Aglianico Gran Reserva 2023?
Options: Línea 1524 | Línea Espontáneo | Línea Dos Búhos | Fortificados
Correct: 2
Explanation: El Aglianico Gran Reserva 2023 pertenece a la Línea Dos Búhos — los vinos que mejor representan la esencia del viñedo, incluyendo las etiquetas Gran Reserva.

Q: ¿Qué línea celebra la llegada de las primeras vides a México?
Options: Línea Dos Búhos | Línea 1524 | Línea Espontáneo | Fortificados
Correct: 1
Explanation: La Línea 1524 celebra el legado vinícola e historia del vino en México — homenaje a la llegada de las primeras vides al país.

Q: ¿Qué caracteriza a los vinos de Línea Espontáneo?
Options: Crianza extendida en barrica | Fermentaciones sin intervención y mínima manipulación | Solo vinos espumosos | Vinos fortificados
Correct: 1
Explanation: La Línea Espontáneo celebra la autenticidad del vino natural — fermentaciones sin intervención y mínima manipulación que dejan hablar a la uva.

### Quiz: Quiz de Líneas y Catálogo — Set 2: Servicio y Venta
LessonId: lineas-y-catalogo
Section: wine
Questions:
Q: ¿Cuántas botellas de Aglianico Gran Reserva 2023 puede vender un mesero por cliente?
Options: Una | Dos | Tres | Sin límite
Correct: 0
Explanation: El Aglianico Gran Reserva 2023 es edición limitada — solo una botella por cliente. Menciónalo como parte de su exclusividad, no como advertencia.

Q: ¿Se debe ofrecer Chardonnay como maridaje en el menú actual?
Options: Sí, es el blanco de la casa | Solo con pescados | No — no está en el catálogo vigente | Solo si el cliente lo pide
Correct: 2
Explanation: El Chardonnay no existe en el catálogo vigente de Dos Búhos — no se ofrece como maridaje en el menú actual.

Q: ¿A qué temperatura se sirve un tinto ligero como el Grenache, el Tempranillo, el Rosé o el Mosaico Tinto?
Options: 6-8°C | 10-12°C | 14-16°C | 18-20°C
Correct: 2
Explanation: Los tintos ligeros (Grenache, Tempranillo, Rosé, Mosaico Tinto) se sirven a 14-16°C; los de cuerpo medio-alto (Cabernet, Syrah, Aglianico) a 16-18°C.

### Quiz: Fundamentos del Vino
LessonId: introduccion-al-vino
Section: wine
Questions:
Q: ¿Qué convierte el azúcar de la uva en alcohol?
Options: Calor del sol | Levaduras | Agua | Oxígeno
Correct: 1
Explanation: Las levaduras son los microorganismos que realizan la fermentación, convirtiendo el azúcar en alcohol y CO2.

Q: ¿A qué altura están los viñedos de Dos Búhos?
Options: 500 metros | 1,000 metros | 2,000 metros | 3,000 metros
Correct: 2
Explanation: Los viñedos de Dos Búhos están a 2,000 metros de altura, lo que les da frescura y acidez única.

Q: ¿Qué tipo de levaduras usa Dos Búhos?
Options: Levaduras industriales | Levaduras importadas | Levaduras nativas | Levaduras químicas
Correct: 2
Explanation: Dos Búhos usa levaduras nativas — las que viven naturalmente en el viñedo — dando carácter único a cada cosecha.

### Quiz: Cómo Catar Vino
LessonId: como-leer-un-vino
Section: wine
Questions:
Q: ¿Cuál es el primer paso para evaluar un vino?
Options: Oler | Ver | Beber | Agitar
Correct: 1
Explanation: La vista (color y claridad) es el primer paso del análisis sensorial del vino.

Q: ¿Qué sensación producen los taninos?
Options: Dulzura | Frescura | Aspereza o sequedad | Picante
Correct: 2
Explanation: Los taninos producen una sensación de aspereza o sequedad en las encías y el paladar, similar al té muy cargado.

Q: ¿Qué describe el "cuerpo" de un vino?
Options: Su color | Su temperatura | Su peso en boca | Su aroma
Correct: 2
Explanation: El cuerpo describe la sensación de peso o densidad del vino en la boca — ligero, medio o completo.

### Quiz: Maridaje Básico
LessonId: principios-del-maridaje
Section: wine
Questions:
Q: ¿Qué estilo de vino se recomienda con un corte de carne graso e intenso?
Options: Un blanco ligero y fresco | Un tinto de taninos firmes como el Aglianico | Un rosado muy frío | Ninguno — la carne intensa no se marida
Correct: 1
Explanation: Los taninos firmes cortan la grasa de la carne y limpian el paladar entre bocados — por eso un tinto estructurado como el Aglianico eleva un corte intenso.

Q: ¿Por qué un blanco de acidez alta como el Chenin Blanc funciona con platillos frescos y ácidos?
Options: Porque es dulce | Porque su acidez espeja la acidez del plato y ambos se refuerzan | Porque no tiene taninos | Porque es rosado
Correct: 1
Explanation: Espejear acidez con acidez refuerza ambos sabores — y recuerda la regla de oro: el vino debe ser igual o más ácido que el plato.

Q: ¿Cuál es la regla de oro del maridaje?
Options: Vino tinto siempre con carne | Vino blanco siempre con pescado | El vino debe ser igual o más ácido que el plato | Vinos dulces con postres únicamente
Correct: 2
Explanation: El vino debe ser igual o más ácido que el plato para limpiar el paladar y complementar los sabores.

### Quiz: Elaboración del Vino
LessonId: como-se-hace-el-vino
Section: wine
Questions:
Q: ¿De dónde vienen el color y los taninos del vino tinto?
Options: Del jugo de la uva | De la piel de la uva | Del tipo de barrica | Del azúcar residual
Correct: 1
Explanation: El color y los taninos vienen del contacto del jugo con las pieles durante la fermentación — no del jugo, que es casi incoloro.

Q: ¿Qué es un vino naranja?
Options: Un vino hecho de naranjas | Un tinto muy ligero | Un blanco fermentado con sus pieles, como si fuera tinto | Un rosado con más azúcar
Correct: 2
Explanation: El naranja es un blanco fermentado en contacto con sus pieles — eso le da color, textura y carácter.

Q: ¿Qué aporta la crianza en barrica frente al acero?
Options: Frescura y acidez | Especias y estructura | Burbujas naturales | Un color más pálido
Correct: 1
Explanation: El acero conserva la frescura; la barrica aporta especias y estructura. Por eso cada vino de la casa se cría según su estilo.

Q: ¿Qué significa el sedimento o velo en un vino de mínima intervención?
Options: Que el vino está defectuoso | Que es la firma de un vino vivo hecho a mano | Que hay que devolverlo a bodega | Que le falta tiempo de crianza
Correct: 1
Explanation: Sedimento, velo o turbidez ligera no son defectos — son la firma de un vino vivo. Adelántate y cuéntalo con orgullo antes de que el comensal pregunte.

### Quiz: Estilos y Etiqueta
LessonId: los-nueve-estilos-de-vino
Section: wine
Questions:
Q: Un comensal quiere "tintos suaves y frutales, nada muy fuerte". ¿Qué vino ofreces primero?
Options: Aglianico | Cabernet Sauvignon | Grenache | Semillon–Sauvignon Blanc
Correct: 2
Explanation: El Grenache es nuestro tinto ligero y frutal — el estilo exacto que describe el comensal. Cabernet y Aglianico son los tintos con cuerpo.

Q: ¿Cuántos estilos de vino bastan para ubicar casi cualquier vino del mundo?
Options: Tres | Nueve | Veinticuatro | Más de cien
Correct: 1
Explanation: Nueve estilos — del espumoso al dulce o fortificado. Traduce el gusto del comensal a un estilo y tendrás la respuesta en segundos.

Q: Al presentar una botella en mesa, ¿qué tres datos nombras en una sola frase?
Options: Precio, alcohol y región | Productor, varietal y añada | Copa, temperatura y crianza | Uva, precio y puntaje
Correct: 1
Explanation: Productor, varietal y añada — "el Grenache Gran Reserva 2021 de Dos Búhos". Es todo lo que el comensal necesita escuchar para sentirse en buenas manos.

Q: ¿Por qué la añada importa más en Dos Búhos que en un vino industrial?
Options: Porque usamos añadas viejas | Porque fermentamos con levaduras nativas y cada año sabe distinto de verdad | Porque la ley lo exige | Porque el precio cambia cada año
Correct: 1
Explanation: Con levaduras nativas no hay fórmula de laboratorio — cada cosecha es irrepetible, y la añada de la etiqueta cuenta esa historia.

### Quiz: Cata Avanzada
LessonId: las-cinco-caracteristicas-del-vino
Section: wine
Questions:
Q: ¿Cuáles son las cinco características para describir cualquier vino del mundo?
Options: Color, aroma, sabor, precio y añada | Dulzor, acidez, taninos, alcohol y cuerpo | Uva, región, productor, añada y copa | Vista, nariz, boca, final y temperatura
Correct: 1
Explanation: Dulzor, acidez, taninos, alcohol y cuerpo — el mismo método que usan los sommeliers profesionales.

Q: ¿Por qué nuestros vinos tienen acidez natural alta?
Options: Por la crianza en barrica | Por la altitud de 2,000 metros | Por azúcar añadida | Por el contacto con las pieles
Correct: 1
Explanation: La altitud de San Miguel de Allende da acidez natural alta — una fortaleza que hace a nuestros vinos frescos y versátiles con la comida.

Q: ¿De dónde vienen los aromas terciarios como vainilla, especias y tabaco?
Options: De la uva | De la fermentación | De la crianza | Del descorche
Correct: 2
Explanation: Primarios = la uva (fruta, flores) · Secundarios = la fermentación (levadura, pan) · Terciarios = la crianza (vainilla, especias) — piensa en las Gran Reserva.

Q: ¿Un vino que huele a fruta madura es dulce?
Options: Sí, siempre | Solo si es blanco | No — puede ser completamente seco | Solo los rosados
Correct: 2
Explanation: No confundas "frutal" con "dulce": un vino puede oler a fruta madura y ser seco. Casi todos nuestros vinos son secos.

### Quiz: Servicio del Vino en Mesa
LessonId: temperaturas-de-servicio
Section: wine
Questions:
Q: Un tinto llevó toda la tarde en barra caliente. ¿Qué haces antes de servirlo?
Options: Servirlo así — es temperatura ambiente | Darle 5-10 minutos de hielera | Meterlo al congelador media hora | Cambiarlo por un blanco
Correct: 1
Explanation: "Temperatura ambiente" en México casi siempre es demasiado caliente. Cinco o diez minutos de hielera devuelven al tinto a su punto — es servicio profesional, no un insulto al vino.

Q: Al abrir un espumoso como el Pet-Nat, ¿qué giras?
Options: El tapón | La botella | El alambre | La cápsula
Correct: 1
Explanation: Sujeta el tapón y gira la botella a 45 grados hasta que salga con un suspiro discreto — el estallido desperdicia vino y burbujas.

Q: ¿Qué vinos de la casa agradecen 20-30 minutos de decantación?
Options: Chenin Blanc y Pet-Nat | Grenache y Tempranillo Rosé | Cabernet Sauvignon Gran Reserva y Aglianico | Todos los blancos
Correct: 2
Explanation: Los tintos con más estructura — Cabernet Gran Reserva sobre todo, y Aglianico si hay tiempo. Decantar no es teatro: abre los aromas de un vino guardado años.

Q: ¿Cuál es el error que más rápido delata falta de entrenamiento al servir?
Options: Servir un tercio de copa | Apoyar la botella en el borde de la copa | Mostrar la etiqueta | Terminar con giro de muñeca
Correct: 1
Explanation: Nunca apoyes la botella en la copa. Etiqueta visible hacia el comensal, vierte en el aire y termina con un pequeño giro de muñeca para que no gotee.

### Quiz: Maridaje en la Práctica
LessonId: congruente-o-contraste
Section: wine
Questions:
Q: ¿Qué es un maridaje congruente?
Options: Opuestos que se equilibran | Sabores parecidos que se suman y amplifican | Vino caro con plato caro | Tinto con carne, blanco con pescado
Correct: 1
Explanation: Congruente = sabores que hacen eco (especias con especias). Contraste = opuestos que se equilibran (acidez corta grasa). Ninguno es mejor: son herramientas distintas.

Q: ¿Cuál es el "comodín" para una mesa que comparte platillos distintos?
Options: Aglianico | Cabernet Franc | Tempranillo Rosé | Syrah joven
Correct: 2
Explanation: El Tempranillo Rosé abraza casi todo el menú — es el ancla para mesas variadas.

Q: ¿Qué vinos debes evitar con platillos vegetales delicados?
Options: Chenin Blanc y Grenache | Cabernet y Aglianico, por sus taninos | Rosé y Pet-Nat | Ningún vino se evita
Correct: 1
Explanation: Los taninos firmes de Cabernet y Aglianico opacarían los sabores delicados. Para vegetales y hongos: Chenin Blanc o Grenache.

Q: Un ave o carne rica con notas herbales — ¿qué vino marida y por qué?
Options: Syrah joven, por la fruta | Cabernet Franc, por su carácter herbal | Chenin Blanc, por la acidez | Pet-Nat, por las burbujas
Correct: 1
Explanation: El carácter herbal del Cabernet Franc hace eco con las hierbas y acompaña la riqueza del plato — un maridaje congruente, una de las cinco anclas.

### Quiz: Venta Natural
LessonId: vender-sin-presionar
Section: wine
Questions:
Q: ¿Qué pregunta debes evitar en mesa?'
 WHERE id = 23 AND length(replace(content, char(13), '')) = 39953;

UPDATE content_versions SET content = content || char(10) || 'Options: "¿Prefieren blancos o tintos?" | "¿Van a querer vino?" | "¿Celebran algo especial?" | "¿Les cuento por qué funciona este maridaje?"
Correct: 1
Explanation: "¿Van a querer vino?" invita al no. Siempre propón una recomendación específica con una razón concreta de maridaje.

Q: Con una mesa indecisa, ¿cuál es la herramienta de oro?
Options: Recitar toda la carta | La elección guiada: dos caminos concretos | Recomendar el más caro | Dejar la carta y volver en diez minutos
Correct: 1
Explanation: Nunca preguntes "¿qué vino quieren?" — ofrece dos opciones concretas: "¿algo fresco como el Chenin, o un tinto suave como el Grenache?"

Q: ¿Cuál es el momento ideal para ofrecer la botella?
Options: Cuando piden la cuenta | En la segunda copa del mismo vino | Al sentarse la mesa | Nunca — se espera a que la pidan
Correct: 1
Explanation: A partir de la segunda copa del mismo vino, la botella ya conviene — y decirlo es un favor desde el beneficio del comensal, no una venta.

Q: Un comensal pregunta "¿por qué cuesta eso la Gran Reserva?" ¿Cómo respondes?
Options: Disculpándote por el precio | Bajando la voz | Con contexto: viñedo propio, cosecha a mano, producción limitada | Sugiriendo algo más barato de inmediato
Correct: 2
Explanation: Nunca te disculpes por el precio — respáldalo con su contexto real. Si tú lo dices con naturalidad, el comensal lo recibe con naturalidad.

## Resources

### Resource: Bodega Dos Búhos — Recorrido en San Miguel de Allende
Id: dosbuhos-recorrido-sma
Category: Vinos de México
Link: https://www.youtube.com/watch?v=F3VZHRI4G6o
Duration: 13 minutos
Language: es
WhyWatch: Recorrido por la propia bodega Dos Búhos: el viñedo, la filosofía orgánica y el estilo de los vinos que sirves cada día. Visión imprescindible para contar la historia de la casa al comensal.

### Resource: Hugo D''Acosta — TEDxValleDeGuadalupe
Id: hugo-dacosta-tedx
Category: Vinos de México
Link: https://www.youtube.com/watch?v=HaexC0KrtiY
Duration: 22 minutos
Language: es
WhyWatch: El enólogo más influyente de México (Casa de Piedra, La Escuelita) explica la identidad del vino mexicano y por qué el Valle de Guadalupe es único. Permite hablar con autoridad del movimiento moderno del vino en México.

### Resource: Monte Xanic — Producción y Elaboración
Id: monte-xanic-produccion
Category: Vinos de México
Link: https://www.youtube.com/watch?v=1F0tH43_lRk
Duration: 9 minutos
Language: es
WhyWatch: Recorrido breve por la vinificación de una de las bodegas más prestigiadas del Valle de Guadalupe. Ideal para entender de forma concreta cómo se elabora un vino mexicano de alta gama.

### Resource: El Vino Mexicano — Historia y Tendencias
Id: vino-mexicano-historia-tendencias
Category: Vinos de México
Link: https://www.youtube.com/watch?v=16_ALUJFqfQ
Duration: 19 minutos
Language: es
WhyWatch: Mesa redonda con la sommelier in‑house de Grupo Xcaret y el enólogo de Monte Xanic. Combina la mirada de cómo se hace y cómo se sirve — el puente exacto que necesitas al recomendar vino mexicano.

### Resource: Cómo Catar un Vino — Las 4 Fases
Id: cata-4-fases
Category: Cata
Link: https://www.youtube.com/watch?v=ZRywAKfEW6E
Duration: 7 minutos
Language: es
WhyWatch: Explicación clara y didáctica de las cuatro fases del análisis sensorial — vista, olfato, boca y retronasal. Punto de partida obligado para todo el equipo de sala.

### Resource: Cómo Catar un Vino — Por un Sommelier Mexicano
Id: cata-sommelier-mexicano
Category: Cata
Link: https://www.youtube.com/watch?v=IS6a6DFaT0U
Duration: 6 minutos
Language: es
WhyWatch: Luis Morones, Director de Vinos de Grupo Presidente, guía las fases de cata con vocabulario y contexto mexicano. Especialmente útil para staff que sirve a comensales nacionales.

### Resource: Cómo Catar Vino en un Restaurante
Id: cata-en-restaurante
Category: Cata
Link: https://www.youtube.com/watch?v=Sz-uM41qv7o
Duration: 4 minutos
Language: es
WhyWatch: La sommelier Ángela Barreneche enfoca la cata específicamente al ritual de servicio en restaurante — copa, observación, agitado y aprobación al cliente. Práctico y aplicable de inmediato.

### Resource: ¿Qué es el Maridaje? Principios Básicos
Id: maridaje-principios-basicos
Category: Maridaje
Link: https://www.youtube.com/watch?v=fxJI__3r7cU
Duration: 7 minutos
Language: es
WhyWatch: PlusVino define con claridad los principios de maridaje — complemento, contraste, peso y región — en pocos minutos. El "por qué" detrás de cada recomendación que harás al comensal.

### Resource: Servicio de Vinos en Restaurante — Protocolo Profesional
Id: servicio-de-vinos-en-restaurante-protocolo-profesional
Category: Servicio
Link: https://www.youtube.com/watch?v=5CGidoHaimg
Duration: 6 minutos
Language: es
WhyWatch: Demostración formal del protocolo completo de servicio en mesa, impartida por la Escuela Superior de Hostelería de Sevilla. Tu referencia visual de cómo debe verse el servicio profesional.

### Resource: Cómo Descorchar una Botella con Sacacorchos Profesional
Id: servicio-descorchar-sacacorchos
Category: Servicio
Link: https://www.youtube.com/watch?v=_QOouhyNvCU
Duration: 4 minutos
Language: es
WhyWatch: La sumiller Sílvia Culell muestra paso a paso la técnica correcta de descorche con sacacorchos de dos tiempos. Limpio, profesional, sin errores frente al cliente.

### Resource: Cómo Decantar el Vino
Id: servicio-decantar
Category: Servicio
Link: https://www.youtube.com/watch?v=kECHPbw6X4o
Duration: 4 minutos
Language: es
WhyWatch: Sergi Figueras (Premio Nariz de Oro) explica cuándo y cómo decantar un vino para separar sedimentos y oxigenar. Conciso, didáctico y directamente aplicable al Aglianico y Cabernet de la casa.

### Resource: Cómo Abrir una Botella de Espumoso
Id: espumoso-abrir-botella
Category: Espumosos
Link: https://www.youtube.com/watch?v=xojIlOMsnWU
Duration: 4 minutos
Language: es
WhyWatch: Técnica segura para abrir cava o champagne sin que salte el corcho — girar la botella, inclinar 45° y liberar con el característico susurro. Indispensable para cumpleaños y celebraciones en sala.

### Resource: Cómo Abrir una Botella de Champagne — Por Moët & Chandon
Id: cmo-abrir-una-botella-de-champagne-por-mot-chandon
Category: Espumosos
Link: https://www.youtube.com/watch?v=DX4T70vxHBE
Duration: 5 minutos
Language: es
WhyWatch: Demostración directa por el equipo de Moët & Chandon — la referencia mundial. Cómo abrir un champagne con elegancia y sin riesgo, ideal cuando la mesa pide algo especial.

### Resource: Cómo se Elabora un Vino Tinto de Calidad
Id: enologia-elaboracion-tinto
Category: Enología
Link: https://www.youtube.com/watch?v=ASXcdqrPSzc
Duration: 13 minutos
Language: es
WhyWatch: Recorrido completo de la uva a la botella explicado por un enólogo divulgador en español. Todo el proceso de vinificación condensado para que el equipo entienda qué hay detrás de cada copa.

### Resource: Roble Americano vs Francés — Crianza en Barrica
Id: enologia-roble-americano-frances
Category: Enología
Link: https://www.youtube.com/watch?v=PnNfM0kWSKM
Duration: 18 minutos
Language: es
WhyWatch: Compara los dos robles más usados en crianza con criterio técnico y vocabulario profesional. Te permite argumentar las diferencias en barrica de los tintos de la casa con precisión.

### Resource: Manejo del Viñedo y Salud del Suelo — DOCa Rioja
Id: enologia-manejo-vinedo-rioja
Category: Enología
Link: https://www.youtube.com/watch?v=NEiM9suTJ3o
Duration: 7 minutos
Language: es
WhyWatch: La Universidad de La Rioja explica el vínculo suelo–viñedo–calidad. Base científica del concepto de terroir — útil para hablar con autoridad del suelo volcánico de Dos Búhos.

### Resource: Conoce la DOCa Rioja — Guía Oficial
Id: regiones-rioja-oficial
Category: Regiones
Link: https://www.youtube.com/watch?v=aOVUIXZxXdc
Duration: 14 minutos
Language: es
WhyWatch: Fuente primaria del Consejo Regulador: zonas (Alta, Alavesa, Oriental), uvas y clasificación crianza/reserva/gran reserva. Cero margen para imprecisiones cuando el cliente pregunte por un Rioja.

### Resource: Lo Esencial de los Vinos de Burdeos en 15 Minutos
Id: regiones-burdeos-15-min
Category: Regiones
Link: https://www.youtube.com/watch?v=Bx3_U3mqN6E
Duration: 16 minutos
Language: es
WhyWatch: Resume las dos orillas, los cinco crus clasificados y las uvas (cabernet, merlot) sin perderse en tecnicismos. Suficiente para hablar con propiedad de un Burdeos en carta.

### Resource: La DOCG Taburno en Campania — El Otro Aglianico
Id: regiones-campania-taburno
Category: Regiones
Link: https://www.youtube.com/watch?v=EGzNsCAbS_E
Duration: 6 minutos
Language: it
WhyWatch: Recorrido por la DOCG Taburno en Campania, la otra cara del Aglianico distinta a Taurasi — mismo origen, perfil diferente. Indispensable para entender el carácter territorial de la uva que sirves en la carta.

### Resource: Tempranillo — La Uva Consentida de España
Id: variedades-tempranillo
Category: Variedades
Link: https://www.youtube.com/watch?v=25L8s5XPxk0
Duration: 7 minutos
Language: es
WhyWatch: Perfil aromático, zonas (Rioja, Ribera del Duero, Toro) y maridajes típicos del tempranillo en menos de 8 minutos. Conecta directamente con el Tempranillo de Dos Búhos.

### Resource: Qué es el Vino Malbec — Mendoza y Maridajes
Id: variedades-malbec
Category: Variedades
Link: https://www.youtube.com/watch?v=5PNX64L-7Rk
Duration: 11 minutos
Language: es
WhyWatch: Recorrido por la uva insignia argentina, terruños de Mendoza (incluido Valle de Uco) y maridajes con asado. Material práctico para hablar de Mendoza con autoridad.

### Resource: Cabernet Franc — Todo lo que Necesitas Saber
Id: variedades-cabernet-franc-winefolly
Category: Variedades
Link: https://www.youtube.com/watch?v=W8XnGrOx6eI
Duration: 5 minutos
Language: en
WhyWatch: Wine Folly sintetiza en 5 minutos el perfil del Cabernet Franc: aromas de pimiento, violeta y hierbas frescas, acidez viva y tanino suave. Conecta directamente con el Cabernet Franc de Dos Búhos y sus maridajes.

### Resource: Chenin Blanc — Variedad en Foco, con Chris Martin DipWSET
Id: variedades-chenin-blanc-dipwset
Category: Variedades
Link: https://www.youtube.com/watch?v=-6ZyOjYlz8M
Duration: 10 minutos
Language: en
WhyWatch: Chris Martin DipWSET repasa en detalle la versatilidad del Chenin Blanc: seco y fresco en el Valle del Loira, generoso o ligeramente oxidativo según el origen. Base para explicar el estilo único del Chenin de Dos Búhos.

### Resource: Cata a Ciegas: Taurasi, el ''Barolo del Sur''
Id: variedades-aglianico-taurasi-tannico
Category: Variedades
Link: https://www.youtube.com/watch?v=cSB4syJg7sE
Duration: 12 minutos
Language: en
WhyWatch: Konstantin Baum, Master of Wine, cata a ciegas Taurasi y Aglianico del Vulture, las dos DOCG más importantes de esta uva en Italia. Estructura tánica firme, acidez marcada y capacidad de guarda — el mismo carácter que define el Aglianico que tienes en la carta.

### Resource: ¿Cuáles son los Defectos del Vino?
Id: defectos-cuales-son
Category: Defectos del Vino
Link: https://www.youtube.com/watch?v=zm6Xzo5xp6k
Duration: 6 minutos
Language: es
WhyWatch: Repaso claro de los principales defectos del vino — TCA, oxidación, reducción, refermentación — y cómo detectarlos en copa. Conocimiento esencial antes de servir la primera copa al comensal.

## Brand Story

### Brand Story Lesson: Los Orígenes de Dos Búhos
Content: En los años 70, Don Fortunato Maycotte adquiere casi 400 hectáreas al pie de Los Picachos y de Palo Huérfano, un volcán dormido, en San Miguel de Allende, Guanajuato. Por décadas, el rancho vive del durazno — hasta 55,000 árboles en su mejor momento. || En una fracción de esa tierra, la siguiente generación, Higinio y Diana Maycotte, continúa con los duraznos hasta que los árboles ya no dan fruto, y después con hortalizas — cultivadas de forma orgánica, por convicción y porque el rancho es su casa. Así trabajan hasta 2006, cuando hacen la verdadera apuesta: inspirados por familiares en Napa y un amigo italiano, deciden plantar vid en una tierra donde nadie hacía vino. Hay que dimensionar lo que eso significaba: en ese momento no existían bodegas en esta región — no había camino trazado, ni vecinos vinicultores a quienes preguntar. Dos Búhos fue una bodega pionera, una de las tres primeras de toda la zona, y esa apuesta ayudó a abrir el camino de la región vinícola que hoy florece alrededor de San Miguel de Allende. Higinio se dedica a la vid; Diana viaja a Texas Tech y a UC Davis para aprender el oficio de la enología. || Con los años, esa apuesta lleva a Dos Búhos a algunas de las mejores mesas de México: Nobu, Pujol, Quintonil, Rosewood, Arca. || Cuatro generaciones, la misma tierra — del durazno a la hortaliza al vino, siempre con el mismo respeto por el lugar que es su casa. De ahí el nombre: el búho como símbolo de sabiduría, y de la noche, cuando en el viñedo baja la temperatura y la uva desarrolla su carácter.
KeyPoints: Años 70: Don Fortunato Maycotte compra el rancho al pie de Los Picachos y Palo Huérfano | Tres cultivos, la misma tierra: durazno (55,000 árboles) → hortaliza orgánica → vid | 2006: Higinio y Diana plantan vid cuando NO existían bodegas en la región | Bodega pionera: una de las tres primeras bodegas de toda la zona | Diana estudia enología en Texas Tech y UC Davis; Higinio trabaja la vid | El búho simboliza sabiduría y la noche fría que define el carácter del vino

### Brand Story Lesson: El Terroir Único
Content: Terroir es una palabra francesa que resume todo lo que un vino hereda del lugar donde nace: clima, suelo, altitud, orientación, lluvia, viento y temperatura. En otras palabras: terroir es geografía convertida en sabor. || El terroir de Dos Búhos tiene una identidad muy particular. El viñedo crece en el altiplano mexicano, a los pies del volcán dormido Palo Huérfano y rodeado por la sierra de Los Picachos, sobre suelos de origen volcánico. Pero una de sus claves más importantes es la altitud: casi 2,000 metros sobre el nivel del mar. || Esa altura cambia la forma en que madura la uva. Aunque San Miguel de Allende está más cerca del ecuador que las grandes regiones vinícolas de Europa, la altitud enfría las noches. Durante el día, el sol permite madurar la fruta; por la noche, el frío conserva la acidez natural, protege los aromas y evita que el vino se vuelva pesado. Por eso nuestros vinos pueden tener fruta intensa, pero también frescura, tensión y elegancia. || Esta es una gran diferencia frente a la imagen tradicional del vino mexicano. Muchas personas piensan primero en Baja California, especialmente en Valle de Guadalupe: una región más mediterránea, marítima, cálida y seca, que suele producir vinos más amplios, maduros y generosos. || Dos Búhos funciona de otra manera. No es un viñedo costero ni desértico. Es un viñedo de altura. Aquí el sol da madurez, pero la noche da frescura. Esa combinación acerca nuestro perfil a varias regiones clásicas de Francia, famosas no solo por su fruta, sino por su equilibrio, acidez y capacidad de envejecimiento. || La comparación más clara es con el Valle del Loira, especialmente Vouvray, Montlouis y Savennières para Chenin Blanc, y Chinon, Bourgueil y Saumur-Champigny para Cabernet Franc. En esas regiones, la frescura es parte esencial del estilo: vinos con energía, acidez, precisión y expresión del lugar. || También hay una conexión conceptual con Borgoña, no por las uvas, sino por la importancia de la elegancia, la textura y la expresión de parcelas específicas. Un gran vino no tiene que ser enorme para ser serio; puede ser fresco, profundo y elegante al mismo tiempo. || Para nuestros Syrah, la referencia más útil es el norte del Ródano — Saint-Joseph, Crozes-Hermitage, Cornas y Côte-Rôtie — donde la Syrah se expresa con fruta negra, pimienta, estructura y frescura. No significa que Dos Búhos copie ese estilo; significa que nuestro clima de altura permite trabajar la Syrah desde la elegancia y la tensión, no solo desde la madurez y el alcohol. || Por eso Dos Búhos no debe explicarse como una rareza mexicana. México puede parecer inesperado como país productor de vino, pero nuestro clima tiene una lógica clara para la vid. En este rincón de Guanajuato, la altitud ayuda a producir vinos equilibrados, frescos y expresivos. || Dos Búhos no sabe “a Francia” ni busca parecer europeo. Sabe a su propio lugar: un viñedo mexicano de gran altitud, con sol intenso, noches frías, suelos volcánicos y una familia que ha cuidado esta tierra durante generaciones.
KeyPoints: Terroir = clima + suelo + altitud + historia | El día madura la fruta; la noche conserva la acidez | Baja California suele dar vinos más mediterráneos, solares y generosos | Dos Búhos, por su altitud, da vinos más frescos, precisos y equilibrados | Referencias francesas: Valle del Loira para Chenin Blanc y Cabernet Franc, Borgoña para elegancia y expresión del lugar, norte del Ródano para Syrah con estructura y frescura | No somos una copia de Francia — somos un terroir mexicano de altura con identidad propia

### Brand Story Lesson: Orgánico y Levaduras Nativas
Content: Dos Búhos está certificado como orgánico por Oregon Tilth — sin herbicidas, pesticidas ni fertilizantes químicos — y es uno de los pocos viñedos en México con esta certificación. Además, el cien por ciento de nuestras uvas es de cosecha propia (estate grown): cada botella nace de nuestro propio viñedo, nunca de uva comprada. Siendo orgánicos, esto es especialmente importante — solo controlando cada etapa del cultivo, desde la poda hasta la vendimia, podemos garantizar que la uva realmente es orgánica. El viñedo se cuida como esta tierra ha sido cuidada durante cuatro generaciones: con respeto, porque para la familia Maycotte el rancho nunca ha sido solo un negocio, sino su hogar. || Esa misma filosofía continúa en la bodega. Para nosotros, la mínima intervención no significa hacer menos; significa hacer más, pero con paciencia. En lugar de recurrir a aditivos para acelerar o corregir un vino, preferimos darle el tiempo y los cuidados necesarios para que alcance su mejor expresión de forma natural. || Por ejemplo, muchos productores agregan manoproteínas para aumentar la sensación de volumen y suavidad en los vinos blancos. En Dos Búhos logramos ese efecto mediante un prolongado trabajo sobre lías finas: meses de crianza y atención constante que aportan textura, complejidad y profundidad. De la misma manera, dejamos que el tiempo en barrica suavice e integre los taninos de forma gradual, en lugar de buscar resultados inmediatos mediante intervenciones enológicas. || Esto no significa elaborar vinos descuidados o inestables. Al contrario. Cada lote se monitorea cuidadosamente para producir vinos limpios, precisos y estables, utilizando únicamente las intervenciones que realmente aportan calidad. Trabajamos con bajos niveles de sulfitos porque creemos que, cuando la uva es sana y el proceso es cuidadoso, el vino necesita menos correcciones, no más. || Lo que termina de definir la personalidad de cada vino son las levaduras nativas: los microorganismos que transforman el azúcar de la uva en alcohol. En lugar de utilizar levaduras comerciales diseñadas para ofrecer resultados predecibles, permitimos que fermenten las levaduras que ya viven en la piel de la uva y en el ambiente del viñedo. Son parte del lugar, igual que el suelo volcánico, la altitud y el clima. Por eso cada cosecha conserva una identidad propia: refleja el año, el viñedo y el carácter irrepetible de Dos Búhos.
KeyPoints: Certificación orgánica por Oregon Tilth — uno de los pocos viñedos en México con esta certificación | 100% cosecha propia (estate grown) — controlar todo el cultivo es lo que garantiza lo orgánico | Mínima intervención = hacer más con paciencia, no recurrir a aditivos | Lías finas (textura y profundidad en blancos) + tiempo en barrica (taninos integrados) en lugar de intervenciones enológicas | Vinos limpios, precisos y estables con bajos niveles de sulfitos | Levaduras nativas del viñedo — cada cosecha conserva una identidad propia

### Brand Story Lesson: Reconocimiento y Exclusividad
Content: Dos Búhos ha sido reconocido en algunos de los concursos de vino más prestigiosos del mundo: Oro en el Bacchus 2025, en Madrid, con el Tempranillo y el Vino Naranja; Doble Oro en el CMB (Concours Mondial de Bruxelles) 2024 con el Grenache; y Oro en el Los Angeles International Wine Awards 2025 con el Moscato Giallo Pet Nat. No son los primeros reconocimientos para la bodega, pero sí los más importantes hasta ahora. || Nuestros vinos están en algunas de las mejores mesas de México: Nobu, Pujol, Quintonil, Rosewood, Arca. Pero aquí está lo importante: solo se venden de forma directa, en la bodega. No hay tiendas, no hay distribuidores, no hay comercio en línea. Cada botella que sale de aquí llega directo a la mano de alguien que sabe lo que tiene. Eso es exclusividad de verdad.
KeyPoints: Bacchus 2025 (Madrid): Oro — Tempranillo y Vino Naranja | CMB (Concours Mondial de Bruxelles) 2024: Doble Oro — Grenache | Los Angeles International Wine Awards 2025: Oro — Moscato Giallo Pet Nat | Presencia en Nobu, Pujol, Quintonil, Rosewood, Arca | Solo venta directa en la bodega — exclusividad real

## Service Training

### Service Lesson: El Rol del Anfitrión
Module: Service Foundations
Explanation: La experiencia de un comensal no empieza cuando prueba el primer platillo — empieza en la puerta. El anfitrión es dueño de ese primer momento, y su trabajo no es "asignar mesas": es hacer que cada persona que cruza la puerta sienta que la estábamos esperando. El servicio es técnica; la hospitalidad es hacer que la gente se sienta vista. Cualquiera puede señalar una mesa — hacer sentir a alguien genuinamente bienvenido requiere presencia e intención. Esta lección recorre el flujo del anfitrión en orden, desde antes de abrir hasta la gestión de la espera, porque cada eslabón sostiene al siguiente.
Format: steps
Steps: Estar en la entrada antes de que abra el restaurante — el primer cliente nunca debe llegar a una puerta sola | Verificar la lista de reservaciones y coordinar con el capitán — saber quién viene es el primer acto de hospitalidad | Asignar mesas estratégicamente — equilibrar la carga entre estaciones sin aislar ni saturar | Comunicar cada mesa asignada al capitán de inmediato — el mesero debe estar listo antes de que el cliente se siente | Acompañar personalmente a los comensales a su mesa — nunca solo señalarla | Gestionar la lista de espera con tiempos realistas y actualizaciones frecuentes — la incertidumbre molesta más que la espera | Recordar nombres y preferencias de clientes frecuentes — que regresar se sienta como volver a casa
BehaviorRules: El anfitrión es la primera impresión del restaurante — su actitud define el tono de toda la visita | Nunca abandonar la entrada durante el servicio sin que alguien cubra | No asignar mesas sin confirmar que el mesero de la estación está listo | El tiempo de espera comunicado nunca debe ser menor al real — es mejor sorprender positivamente | Si hay error en la asignación de mesa, resolverlo antes de que el cliente lo note
KeyPhrases: "Bienvenidos a Dos Búhos — ¿tienen reservación?" | "En este momento les asigno su mesa, por favor un momento" | "El tiempo estimado de espera es [X] minutos — ¿les gustaría tomar algo mientras esperan?" | "Con mucho gusto los acompaño a su lugar" | "Su mesa preferida está disponible hoy"
GuestImpact: La experiencia del comensal comienza mucho antes de sentarse. Un anfitrión organizado, cálido y anticipatorio convierte la llegada en el inicio de algo especial — no en un trámite. Incluso quienes trabajan en otras áreas deben entender esta dinámica para poder apoyar cuando sea necesario.

### Service Lesson: Llegada del Cliente
Module: Service Foundations
Explanation: Los primeros 30 segundos deciden el tono de las siguientes dos horas. Un comensal que entra y nadie lo mira empieza a escribir una historia negativa antes de sentarse — y pasaremos el resto de la noche tratando de reescribirla. Reconocer a alguien de inmediato, aunque estés ocupado, comunica lo más importante que un restaurante puede decir: te vimos, nos importas, estás en buenas manos. Esta secuencia es corta precisamente porque debe ser instintiva.
Format: steps
Steps: Saludar al cliente en menos de 30 segundos de su llegada — si estás ocupado, basta contacto visual y un gesto de "ya voy" | Hacer contacto visual y sonreír de forma genuina — la sonrisa se nota incluso en la voz | Preguntar si tienen reservación y confirmar los detalles | Acompañarlos a su mesa y ofrecer el asiento — "Por favor, con gusto los acomodo" | Entregar el menú abierto y con ambas manos — los detalles físicos comunican cuidado
BehaviorRules: Nunca ignorar a un cliente que acaba de llegar | No hacer esperar más de un minuto sin reconocerlos | No voltear antes de que el cliente esté sentado
KeyPhrases: "Bienvenidos a Dos Búhos, ¿tienen reservación?" | "Con mucho gusto, síganme por favor" | "¿Es su primera vez con nosotros?"
GuestImpact: La primera impresión determina el tono de toda la experiencia. Un saludo cálido y rápido comunica que son bienvenidos y esperados.

### Service Lesson: Primer Contacto y Presentación
Module: Service Foundations
Explanation: Decir tu nombre convierte una transacción en una relación. Cuando el comensal sabe con quién habla, deja de ser atendido por "el restaurante" y empieza a ser cuidado por una persona — y a las personas les compramos, les confiamos y las recordamos. El objetivo de este primer contacto no es recitar el menú ni apurar la orden: es abrir una conversación, dar la bienvenida al concepto de Dos Búhos y quitarle al cliente cualquier fricción de los primeros minutos, empezando por algo tan simple como el agua.
Format: steps
Steps: Presentarte por tu nombre — el cliente debe saber quién lo va a cuidar esta noche | Si es primera visita, explicar brevemente el concepto — vinos propios, cocina farm to table, sin apuro | Ofrecer agua de inmediato — nadie debería tener que pedirla | Preguntar si desean comenzar con algo de tomar o prefieren un momento — y respetar la respuesta | Proponer el vino de la casa o del día con una frase concreta de por qué vale la pena hoy
BehaviorRules: Siempre presentarse — el cliente debe saber con quién habla | No apresurarse en tomar la orden | Dar espacio para decidir pero estar disponible
KeyPhrases: "Mi nombre es [nombre] y estaré encantado de atenderles hoy" | "¿Es su primera vez con nosotros? Con gusto les explico el concepto" | "¿Empezamos con algo de tomar mientras revisan el menú?"
GuestImpact: Presentarse crea una relación personal que hace que los clientes se sientan cuidados, no procesados.

### Service Lesson: Lectura del Cliente
Module: Service Foundations
Explanation: En la hospitalidad de excelencia no existe la talla única: cada mesa quiere una experiencia distinta, y tu trabajo es descubrir cuál sin que te lo tengan que decir. La pareja que celebra un aniversario no quiere el mismo servicio que el grupo de amigos ruidoso ni que el comensal solo con un libro. Will Guidara lo llama estar presente: dejar de ejecutar un guión y empezar a observar de verdad. Estos no son pasos a seguir en orden — son señales que debes leer constantemente, en cada visita a la mesa.
Format: bullets
Steps: Lenguaje corporal — ¿están relajados y reclinados, o inclinados y con prisa? El cuerpo habla antes que la boca | Tono de la conversación — una charla íntima pide discreción; una mesa animada tolera más presencia | Señales de ocasión especial — ropa formal, un regalo sobre la mesa, nervios de primera cita | Nivel de formalidad que el cliente marca — espejea su estilo, no impongas el tuyo | Cuando haya duda, preguntar con tacto — una buena pregunta demuestra atención, no ignorancia
BehaviorRules: No asumir — observar y preguntar | Adaptar el servicio al ritmo del cliente, no al del restaurante | No interrumpir conversaciones íntimas | Releer la mesa en cada visita — el ánimo cambia durante la velada
KeyPhrases: "¿Celebran algo especial hoy?" | "¿Tienen tiempo para disfrutar con calma o prefieren ser más ágiles?" | "Estoy aquí cuando gusten — no tienen prisa"
GuestImpact: Cuando el servicio se adapta al cliente en lugar de seguir un guión rígido, el cliente lo siente y lo agradece. Sentirse leído es sentirse importante.

### Service Lesson: Flujo y Tiempos del Servicio
Module: Service Foundations
Explanation: El ritmo de una comida es invisible cuando es correcto y ensordecedor cuando falla. Platos que llegan encimados, una espera eterna entre tiempos, un mesero que aparece justo cuando nadie lo necesita y desaparece cuando sí — todo eso rompe la experiencia aunque la comida sea perfecta. Tu trabajo es dirigir una orquesta que el cliente nunca debe ver: coordinar cocina, barra y mesa para que cada cosa llegue exactamente cuando el comensal está listo para recibirla. El orden de esta secuencia importa.
Format: steps
Steps: Tomar la orden de bebidas primero — nadie debe mirar un menú con la mesa vacía | Servir las bebidas antes de tomar la orden de comida — el vino en la copa relaja la decisión | Confirmar que están listos antes de tomar la orden — "¿les doy un momento más?" nunca sobra | Coordinar los tiempos con cocina entre entradas y platos fuertes — el cliente marca el ritmo, no la cocina | Verificar cada plato al servirlo y estar atento sin ser invasivo — presente cuando te necesitan, invisible cuando no
BehaviorRules: Nunca apurar a los clientes | Coordinar tiempos con cocina antes de que se vuelva problema | No dejar mesas sin atención más de 5 minutos | Si un tiempo se va a retrasar, avisar antes de que pregunten
KeyPhrases: "¿Están listos para ordenar o necesitan un momento más?" | "Voy a revisar que su orden esté perfectamente" | "¿Cómo van con los tiempos — les acomoda el ritmo o prefieren que agilicemos?"
GuestImpact: El ritmo adecuado hace que la comida sea una experiencia, no una transacción. El comensal nunca debe sentir el mecanismo — solo el resultado.

### Service Lesson: Atención al Detalle
Module: Service Foundations
Explanation: La diferencia entre un buen servicio y uno memorable nunca está en los grandes gestos — está en los milímetros. Una copa que se rellena sin pedirlo, un plato vacío que desaparece sin interrumpir, una servilleta nueva que llega antes de notarse necesaria: cada detalle le dice al comensal "alguien está pensando en mí". Will Guidara construyó el mejor restaurante del mundo sobre esta idea: la excelencia es hacer mil cosas pequeñas bien, no una cosa grande. Estos son los detalles que vigilamos en cada mesa, todo el tiempo — no en orden, sino en paralelo.
Format: bullets
Steps: Las copas nunca vacías — ni de vino ni de agua; rellenar sin que lo pidan | Los platos vacíos desaparecen solos — retirar sin interrumpir la conversación | Servilletas y cubiertos siempre a la altura del siguiente tiempo | Verificar la satisfacción en cada plato — una pregunta a tiempo rescata una experiencia | Anticipar antes de que pidan — la salsa extra, el pan, la silla para la bolsa; verlo venir es el arte
BehaviorRules: Un buen mesero resuelve problemas antes de que se conviertan en quejas | La copa de vino nunca debe estar vacía más de 2 minutos | Escanear tus mesas cada vez que cruces el salón — los detalles se detectan mirando
KeyPhrases: "¿Me permiten retirar esto?" | "¿Cómo les está pareciendo el vino? ¿Les relleno la copa?" | "Veo que ya casi terminan — ¿les traigo la carta de postres o un último vino?"
GuestImpact: Los detalles son los que diferencian un servicio bueno de uno memorable. Son la diferencia entre "estuvo bien" y "tenemos que volver".

### Service Lesson: Despedida y Cierre
Module: Service Foundations
Explanation: La gente no recuerda una experiencia completa — recuerda el momento más intenso y el final. Puedes servir dos horas impecables y arruinarlas con una cuenta arrojada a la mesa o una despedida fría; o puedes sellar una noche buena con un cierre que convierta la visita en una relación. La despedida es tu última oportunidad de hacer sentir al comensal que fue un invitado y no una transacción — y es también el momento natural para extender la experiencia a casa con una botella. Nunca la trates como un trámite.
Format: steps
Steps: Presentar la cuenta solo cuando la pidan — nunca antes; la cuenta no invitada dice "ya vete" | Agradecer con sinceridad y por su nombre si lo conoces — la gratitud genérica no se siente | Ofrecer llevarse una botella de lo que disfrutaron — el recuerdo de la velada embotellado | Acompañarlos hacia la salida cuando sea posible — el cuidado no termina en la mesa | Invitarlos a regresar con calidez y algo concreto — la próxima temporada, un vino nuevo, un evento
BehaviorRules: Nunca dejar la cuenta en la mesa sin que la pidan | Asegurarse de que el cliente se sienta bienvenido a regresar | El cierre es tan importante como la bienvenida — es lo último que se llevan
KeyPhrases: "Fue un placer atenderles — esperamos verlos pronto" | "¿Les gustaría llevarse una botella de lo que disfrutaron?" | "Cualquier pregunta sobre los vinos, con gusto les ayudo"
GuestImpact: Un cierre cálido convierte una visita en el inicio de una relación. Los clientes que se despiden bien, regresan.

### Service Lesson: El Vicio de "¿Todo Bien?"
Module: Table Reading
Explanation: Hay una pregunta que se repite miles de veces al día en los restaurantes de todo el mundo: "¿todo bien?". Se pregunta en automático y se contesta en automático — "sí, gracias" — y no pasó nada: ni servicio, ni conversación, ni información. Es una casilla que se palomea, no una atención que se siente. Lo peor es que el comensal aprende a contestarla sin pensar, incluso cuando algo no está bien, porque una pregunta cerrada no deja espacio para decir otra cosa. En Dos Búhos rompemos ese vicio: ninguna visita a la mesa empieza con una frase genérica. Cada acercamiento nace de algo que viste — una copa, un plato, un gesto, una ocasión — y se convierte en una pregunta que solo tiene sentido en esa mesa y en ese momento. Una aclaración importante: el "¿quedó todo bien al final?" que usamos después de resolver un problema no es este vicio — ese seguimiento responde a una situación concreta y cierra una herida. El vicio es la pregunta vacía dicha por costumbre.
Format: bullets
Steps: "¿Todo bien?" es cerrada — invita a un "sí" automático y ahí muere la conversación | El comensal la reconoce como trámite — y los trámites no generan confianza ni lealtad | Las insatisfacciones reales casi nunca se confiesan ante un "¿todo bien?" — se confiesan cuando la pregunta demuestra que de verdad estás viendo | Una pregunta nacida de la observación dice "te estoy atendiendo a ti"; una genérica dice "estoy cumpliendo mi ronda" | La excepción legítima: el seguimiento tras resolver un problema — ahí "¿quedó todo bien al final?" responde a algo concreto
BehaviorRules: Nunca acercarse a una mesa sin haberla observado primero — aunque sean tres segundos | Desterrar "¿todo bien?", "¿cómo va todo?" y "¿necesitan algo?" como frases de apertura | Antes de hablar, nombra mentalmente lo que viste; si no viste nada, observa otra vez
KeyPhrases: En lugar de "¿todo bien?" → "¿Cómo va ese vino — le sirvo un poco más?" | En lugar de "¿cómo va todo?" → "Veo que el platillo los tiene contentos — ¿les traigo algo para acompañarlo?" | En lugar de "¿necesitan algo?" → "¿Les preparo la mesa para el siguiente tiempo?"
GuestImpact: El comensal distingue en segundos entre un mesero que cumple rondas y uno que lo está viendo. La pregunta genérica lo vuelve invisible; la pregunta observada lo vuelve protagonista.

### Service Lesson: Observar: Las Cuatro Señales
Module: Table Reading
Explanation: En Lectura del Cliente aprendiste que cada mesa quiere una experiencia distinta. Esta lección entrena el ojo: qué mirar exactamente, cada vez que cruzas el salón. La mesa habla todo el tiempo por cuatro canales — la copa, el plato, el cuerpo y la ocasión — y ninguno requiere preguntar nada todavía. Observar es un hábito silencioso: tres segundos de atención real antes de cada acercamiento. Una señal aislada es solo un dato; dos o tres señales juntas cuentan una historia, y esa historia es la que decide qué haces después.
Format: bullets
Steps: La copa — ¿a qué nivel está? ¿bajó rápido o lleva media hora igual? ¿la giran, la huelen, la ignoran? ¿la botella sigue viva o ya terminó? | El plato — ¿avanza o se detuvo? ¿los cubiertos descansan o siguen en la mano? ¿la pausa es de conversación o de duda frente al platillo? | El cuerpo — ¿reclinados y relajados, o inclinados y con prisa? ¿buscan con la mirada? ¿la conversación es íntima o abierta? | La ocasión — ¿hay un pastel, un regalo, globos? ¿laptops y documentos? ¿niños inquietos? ¿un cliente que ya conoces? | El conjunto — copa vacía + carta de vinos abierta no es lo mismo que copa vacía + prisa por la cuenta; lee la combinación, no la señal suelta
BehaviorRules: Escanea tus mesas en cada cruce del salón — la observación no es una visita extra, es un hábito de tránsito | Observa antes de acercarte, no mientras hablas | Las señales cambian durante la velada — la lectura de las 8:00 no sirve a las 9:30
KeyPhrases: Para ti, no para el comensal: "¿Qué veo en la copa?" | "¿Qué veo en el plato?" | "¿Qué me dice el cuerpo?" | "¿Qué me dice la ocasión?"
GuestImpact: Un equipo que observa detecta la necesidad antes de que se convierta en mano levantada. El comensal nunca ve el escaneo — solo siente que aquí nunca tiene que pedir nada dos veces.

### Service Lesson: Interpretar: Lo Que la Mesa Pide
Module: Table Reading
Explanation: Observar junta los datos; interpretar los convierte en una hipótesis: ¿qué necesita esta mesa exactamente ahora? Aquí es donde la lectura se vuelve criterio. La misma copa a la mitad significa cosas distintas si el comensal la está explorando con curiosidad o si la abandonó hace veinte minutos. Interpretar también decide el cómo: hay necesidades que se resuelven con un gesto silencioso — rellenar el agua, retirar un plato — y ahí aplica lo que ya entrenaste en Anticipar, No Reaccionar: no interrumpas para preguntar lo que puedes simplemente hacer. Pero cuando la señal es ambigua o la decisión le pertenece al comensal — ¿otra botella? ¿postre? ¿más tiempo? — la interpretación te dice qué preguntar. Nunca adivines en voz alta: interpreta en silencio y confirma con elegancia.
Format: steps
Steps: Junta las señales en una frase — "copa vacía, botella vacía, vuelve a mirar la carta": esa es tu lectura | Formula la hipótesis — ¿qué sugiere esta combinación? ¿quiere más vino, quiere cerrar, quiere que lo dejen en paz? | Decide gesto o pregunta — si la necesidad es obvia y no requiere decisión del comensal, actúa en silencio; si hay decisión de por medio, prepara la pregunta | Considera la ocasión antes del tono — la misma pregunta se dice distinto en una cita íntima que en una mesa de negocios | Mantén la hipótesis abierta — interpretas para acercarte mejor, no para asumir; la confirmación siempre es del comensal
BehaviorRules: Interpretar no es adivinar — es leer la combinación de señales y dejar que el comensal confirme | Si el gesto silencioso basta, no preguntes | Si dudas entre dos lecturas, elige la pregunta que funcione para ambas
KeyPhrases: Lectura: copa girada y olida → hipótesis: curiosidad por el vino | Lectura: plato intacto y conversación intensa → hipótesis: el momento social manda | Lectura: mirada buscando por el salón → hipótesis: necesita algo ahora
GuestImpact: La interpretación correcta hace que cada acercamiento se sienta oportuno en lugar de intrusivo. El comensal no sabe explicar por qué el servicio se sintió tan natural — la respuesta es que alguien estaba leyendo.

### Service Lesson: Preguntar: La Pregunta Dirigida
Module: Table Reading'
 WHERE id = 23 AND length(replace(content, char(13), '')) = 79852;

UPDATE content_versions SET content = content || char(10) || 'Explanation: El paso final convierte la lectura en palabras. Una pregunta dirigida tiene tres marcas: nace de lo que viste, es abierta, y le da al comensal una decisión real. Compárala con el vicio: "¿todo bien?" no nace de nada, se cierra con un "sí" y no ofrece nada. "Veo que terminaron la botella — ¿seguimos con el mismo o les gustaría probar algo diferente para lo que sigue?" nombra la observación, abre la conversación y pone dos opciones concretas sobre la mesa. Esa es la diferencia entre cumplir una ronda y ejercer el oficio. La pregunta dirigida además es la herramienta de venta más elegante que existe: no empuja — acompaña la decisión que la mesa ya estaba por tomar.
Format: steps
Steps: Nombra lo que viste — "veo que terminaron la botella", "veo que lo está explorando": la observación en voz alta es la prueba de atención | Haz la pregunta abierta — que no se pueda contestar con un "sí" seco: "¿cómo le pareció…?", "¿seguimos con… o prefieren…?" | Ofrece opciones concretas — dos caminos claros deciden más fácil que un "¿desean algo?" infinito | Conecta con lo que sigue — el siguiente tiempo, el postre, el brindis: la pregunta avanza la experiencia, no la detiene | Escucha la respuesta completa — la pregunta dirigida abre la puerta; tu presencia (ya lo sabes por Estar Presente) es lo que la mantiene abierta
BehaviorRules: Toda pregunta al comensal debe poder rastrearse a una observación — si no puedes decir qué viste, no estás listo para preguntar | Una pregunta por acercamiento — la mesa no es un interrogatorio | El upsell nunca abre: primero la lectura, luego la sugerencia
KeyPhrases: "Veo que terminaron la botella — ¿seguimos con el mismo o les gustaría probar algo diferente?" | "¿Cómo va el platillo — llegó como se lo imaginaba?" | "Veo que están celebrando — ¿les sugiero algo especial para brindar?"
GuestImpact: La pregunta dirigida es el momento en que el comensal siente que el servicio es para él y no para cualquiera. Es también donde la atención se convierte — sin presión — en la siguiente copa, el postre o la botella para llevar.

### Service Lesson: Nuestra Filosofía — Del Campo a la Mesa
Module: Menu Knowledge
Explanation: No puedes transmitir orgullo por algo que no entiendes. Dos Búhos no compra ingredientes: elige productores, respeta temporadas y cosecha ensaladas la misma mañana en que se sirven. Eso no es un dato de marketing — es la razón por la que un tomate aquí sabe distinto, y cuando tú lo cuentas con convicción, el comensal lo prueba distinto. Esta lección no es una secuencia de pasos: son las ideas que debes tener tan claras que salgan solas en la conversación.
Format: bullets
Steps: Dos Búhos es farm to table — los ingredientes vienen directamente de productores locales y orgánicos, no de un proveedor anónimo | Las ensaladas son 100% orgánicas y se cosechan el mismo día — frescura que se nota en el primer bocado | Vegetales y frutas son de temporada — se eligen cuando están en su punto óptimo, por eso el menú vive y cambia | Esta filosofía es un diferenciador real — pocos restaurantes pueden decirlo con verdad; nosotros sí | El orgullo se transmite — habla del origen de los ingredientes como hablas de nuestros vinos
BehaviorRules: Nunca describir los platillos como "lo de siempre" — cada ingrediente tiene una historia | Si el cliente pregunta el origen de un ingrediente, siempre responder con entusiasmo | No inventar información — si no sabes el origen exacto, di "nuestros ingredientes son todos locales y de temporada"
KeyPhrases: "Nuestra cocina es farm to table — los ingredientes llegan directamente del campo" | "Las ensaladas son orgánicas y cosechadas esta mañana" | "Trabajamos con productores locales para ofrecerles lo mejor de la temporada"
GuestImpact: Cuando el mesero explica el origen de los ingredientes, el comensal percibe mayor valor en el platillo y en la experiencia. El farm to table no es solo una filosofía — es un argumento de venta auténtico.

### Service Lesson: Cómo Presentar los Ingredientes al Comensal
Module: Menu Knowledge
Explanation: Las palabras crean valor antes de que el plato llegue a la mesa. "Ensalada" y "ensalada de arúgula orgánica cosechada esta mañana" son el mismo platillo — pero el comensal ya los probó distinto en su cabeza. Describir bien no es adornar: es contar la verdad con la precisión que merece. La regla de oro es elegir uno o dos detalles que enriquezcan, nunca un catálogo que abrume. Estos son los principios que aplican en cualquier descripción, en cualquier mesa.
Format: bullets
Steps: Ve más allá de la lista de ingredientes — cuenta la historia: de dónde viene, por qué está en el menú hoy | Usa las palabras que crean valor cuando sean verdad — "orgánico", "local", "de temporada", "cosechado hoy" | En las ensaladas, destaca siempre que son orgánicas y frescas del día | Elige uno o dos detalles por platillo — un dato bien puesto ilumina; diez datos aburren | Si preguntan por un ingrediente y no sabes, responde con lo que sí sabes y ofrece preguntar al chef — nunca un "no sé" seco
BehaviorRules: El lenguaje importa — "tomate orgánico de temporada" suena mejor que "tomate" | Hablar de los ingredientes con el mismo orgullo que de los vinos | No abrumar al cliente con datos — elegir uno o dos detalles que enriquezcan la descripción
KeyPhrases: "Este aguacate viene directamente de un productor local en la región" | "Las verduras de hoy son de temporada — verá la diferencia en el sabor" | "Todos nuestros ingredientes son seleccionados según lo mejor que ofrece la tierra en este momento"
GuestImpact: Una descripción que incluye origen y frescura eleva la percepción del platillo antes de que llegue a la mesa. El comensal llega expectante y valora más lo que recibe.

### Service Lesson: Recomendaciones con Orgullo
Module: Menu Knowledge
Explanation: "Todo está rico" no es una recomendación — es una evasión. Cuando un comensal pide tu opinión te está regalando su confianza, y la respuesta correcta es específica, honesta y con una razón: qué platillo, por qué hoy, y con qué vino. El mesero que recomienda bien deja de ser un tomador de órdenes y se convierte en asesor — y a los asesores se les cree, se les disfruta y se les compra más. Estos principios funcionan juntos, no en secuencia.
Format: bullets
Steps: Si buscan algo fresco y ligero, empieza por las ensaladas — y di siempre que son orgánicas y del día | Si quieren algo robusto, recomienda los platillos con ingredientes de temporada — están en su mejor momento | Completa la recomendación con el vino — un maridaje bien propuesto eleva la experiencia y el ticket | Lee el perfil antes de recomendar — ¿tienen prisa, celebran, quieren explorar? La recomendación correcta depende de la mesa | Da siempre la razón — "porque hoy llegó especialmente fresco" convence; "porque sí" no
BehaviorRules: Nunca recomendar sin conocer el menú | Siempre proponer algo específico — "nuestras ensaladas" no es una recomendación, "la ensalada de arúgula con vinagreta de limón, que hoy está particularmente fresca" sí lo es | Si el cliente tiene restricciones alimenticias, conocerlas antes de recomendar
KeyPhrases: "Si busca algo fresco y ligero, nuestras ensaladas son orgánicas — cosechadas esta mañana, el sabor lo va a notar desde el primer bocado" | "Para algo más sustancioso, el [platillo] hoy viene con [ingrediente de temporada] que está en su mejor momento" | "Nuestra cocina farm to table significa que lo que prueba hoy no lo encontrará igual en otra visita — la temporada lo hace único"
GuestImpact: Una recomendación específica, con razón y contexto, convierte al mesero en un asesor gastronómico. El comensal confía más, disfruta más y tiende a ordenar más.

### Service Lesson: La Bienvenida en 60 Segundos
Module: Floor Scripts
Explanation: Los primeros 60 segundos de una mesa, con las copas todavía vacías, son el momento de mayor apertura de toda la velada — y también el más fácil de desperdiciar con un "¿les traigo algo de tomar?" genérico. El script de bienvenida hace dos cosas a la vez: resuelve el agua sin fricción y abre la primera copa antes de que nadie haya visto la carta. El agua nunca se pregunta como sí-o-no — se ofrece como una elección entre dos síes: mineral o natural. Y jamás se sirve antes de ofrecer: el pre-pour decide por el cliente y regala la venta. Si alguien duda del agua embotellada, la línea de la finca lo resuelve con orgullo, no con disculpa.
Format: steps
Steps: Llegar a la mesa en los primeros 60 segundos, con las copas aún vacías — ese es tu momento | Ofrecer el agua como elección entre dos síes: "¿mineral o natural?" — nunca como pregunta de sí o no | No pre-servir nunca — la jarra solo si el cliente la pide, y entonces se sirve al instante y con gracia | Abrir la primera copa en la misma frase: Espumoso o Búho Spritz — antes de que miren la carta | Si dudan del agua, usar la línea de la finca: se embotella aquí y se abre en la mesa, etiqueta a la vista | El agua de los niños siempre es gratis — sin que la tengan que pedir
BehaviorRules: El agua es una elección entre dos síes, nunca un "¿quieren agua?" | Prohibido el pre-pour — servir sin ofrecer regala la decisión | La jarra nunca se niega ni se sirve con mala cara — se trae al instante | La primera copa se ofrece en los primeros 60 segundos, siempre
KeyPhrases: "Bienvenidos a Dos Búhos. ¿Les abro un agua de la casa para la mesa — mineral o natural? Y para empezar, ¿una copa de nuestro Espumoso o un Búho Spritz?" | "Es agua embotellada aquí en la finca — la abrimos en la mesa."
GuestImpact: La mesa siente que la recibieron con opciones, no con presión. La primera copa llega antes de la primera duda — y la velada arranca con el tono de la casa.

### Service Lesson: Vino al Tomar la Orden
Module: Floor Scripts
Explanation: El momento de tomar la orden es donde se gana o se pierde la venta de vino — no después, cuando los platos ya llegaron. La regla es simple: cada platillo ordenado se acompaña en voz alta con su maridaje impreso y su precio, en la misma frase. El precio no se esconde — nombrarlo elimina la incomodidad de preguntar y convierte la copa en una decisión fácil. Y hay tres conversiones que debes ver venir: dos copas del mismo estilo piden botella; la mesa curiosa o el comensal solo piden el flight; y la mesa de pizza pide la jarra o la botella antes de que alguien diga limonada.
Format: steps
Steps: Al ordenar cada platillo, nombra su maridaje impreso con el precio de la copa — en la misma frase, sin esperar a que pregunten | En cuanto una mesa ordena dos copas del mismo estilo, ofrece la botella — alcanza más y se queda en la mesa | Para la mesa curiosa, el comensal solo o quien "no conoce los vinos": el flight de tres vinos es la puerta de entrada a la finca | En la mesa de pizza, adelántate: jarra de Clericot o botella de Mosaico Tinto — antes de que pidan refrescos | Cierra siempre con pregunta de acción: "¿Se la traigo?" — no con silencio
BehaviorRules: El precio de la copa se dice sin rodeos — la transparencia vende | La conversión a botella se ofrece en el instante de la segunda copa del mismo estilo, no al final | Nunca dejar que una mesa de pizza ordene bebidas sin haber escuchado la sugerencia de la casa | El maridaje impreso en la carta es tu guión — úsalo en voz alta
KeyPhrases: "El salmón va muy bien con nuestra Grenache — la copa está en $180. ¿Se la traigo?" | "Si cada uno va a tomar un par de copas, les conviene la botella — y la dejamos en la mesa." | "Si quieren conocer la finca, el flight de tres vinos es la mejor manera de empezar." | "Para acompañar la pizza les recomiendo nuestra Jarra de Clericot, o una botella de Mosaico Tinto que va perfecta al horno."
GuestImpact: El comensal recibe una recomendación concreta con precio claro en el momento exacto de decidir. No siente venta — siente que alguien que conoce la casa le está facilitando la elección.

### Service Lesson: El Platillo Estrella del Día
Module: Floor Scripts
Explanation: Un mesero que recomienda el platillo más caro "porque es el más caro" pierde credibilidad en una frase. Pero un mesero que recomienda un corte excepcional porque su maridaje es genuinamente el mejor de la carta, vende más y construye confianza al mismo tiempo. La regla de oro: el platillo de ticket alto nunca se empuja por precio — se empuja por su historia de maridaje. El wagyu es el ejemplo perfecto: un corte graso e intenso que pide un tinto con estructura, y esa combinación se cuenta con orgullo genuino, no con presión. Y para saber qué empujar cada día, existe el ritual del check con el chef: cinco minutos antes de cada servicio para preguntar qué platillo conviene mover hoy — sea porque es la estrella de ticket alto, porque un ingrediente está en su punto perfecto, o porque algo necesita salir. El comensal nunca escucha la razón operativa: escucha una recomendación entusiasta de alguien que sabe lo que hoy está mejor.
Format: steps
Steps: Antes de cada servicio, cinco minutos con el chef: ¿qué platillo empujamos hoy y por qué? — ticket alto, ingrediente en su punto, o inventario que debe salir | Para cada platillo del día, definir en ese momento su vino: recomendación de platillo sin vino es media recomendación | El ticket alto se recomienda siempre por su maridaje, nunca por su precio: "el wagyu con nuestro Aglianico es la mejor combinación de la carta" convence; "es nuestro corte premium" no | Si algo necesita salir, se enmarca como oportunidad: "hoy el [platillo] está en su mejor momento — el chef lo recomienda especialmente" | La recomendación del día se dice en la toma de orden, con entusiasmo genuino — una vez por mesa, sin insistir
BehaviorRules: Nunca recomendar por precio — siempre por maridaje o por punto del ingrediente | El check diario con el chef es obligatorio antes de cada servicio, no opcional | La razón operativa (inventario, merma) jamás se menciona al comensal — la recomendación siempre es positiva | Todo platillo estrella se propone con su copa: platillo y vino viajan juntos
KeyPhrases: "Hoy les recomiendo especialmente el wagyu — es un corte graso e intenso, y con una copa de nuestro Aglianico es, honestamente, el mejor maridaje de toda la carta." | "El chef me pidió contarles que hoy el [platillo] está en su mejor momento — si les late, va perfecto con [vino]."
GuestImpact: El comensal recibe la recomendación del día de alguien que habló con la cocina esa misma tarde — se siente información privilegiada, no venta. Ordena mejor, gasta más y se va con la sensación de haber comido lo que había que comer hoy.

### Service Lesson: La Segunda Copa
Module: Floor Scripts
Explanation: Una copa vacía es una venta perdida — y peor: es un comensal que se quedó esperando. La segunda copa no se ofrece cuando la primera se terminó, sino cuando va en un tercio: ahí el cliente todavía está disfrutando y decir que sí es natural. Si esperas a la copa vacía, el momento pasó y la mesa ya cambió de tema. Lo mismo aplica al agua: cuando la botella va bajando, "¿les abro otra?" llega antes de que nadie tenga que buscar al mesero. Este momento no es un evento — es una vigilancia constante, en cada pasada por el salón.
Format: bullets
Steps: La segunda copa se ofrece cuando la copa va en un tercio — cada vez, sin excepción | "¿Les abro otra?" cuando la botella de agua va bajando — nunca esperar a que esté vacía | Las copas vacías son ventas perdidas — y comensales desatendidos | Escanear las copas de tus mesas en cada cruce por el salón — el momento correcto se detecta mirando
BehaviorRules: Nunca dejar que una copa llegue a vacía sin haber ofrecido la siguiente | El ofrecimiento es una pregunta corta y natural — no un discurso | Si la respuesta es no, se acepta con gracia y se vuelve a leer la mesa más tarde
KeyPhrases: "¿Les sirvo la segunda copa?" | "¿Les abro otra?"
GuestImpact: El comensal nunca tiene que buscar al mesero ni levantar la mano. Su copa se cuida sola — y esa sensación de estar atendido sin pedir nada es la definición de buen servicio.

### Service Lesson: Pizza y Ensalada al Centro
Module: Floor Scripts
Explanation: La arquitectura "al centro" es una de las jugadas más elegantes del piso: convierte un platillo en el momento compartido de la mesa y abre espacio para que cada quien ordene su plato fuerte. La pizza nunca se toma como plato único — se enmarca como el curso para compartir, y la pregunta que sigue abre la orden de principales. La ensalada funciona igual con su pregunta de dos tamaños: "¿la media para usted, o la grande al centro para la mesa?" convierte "una ensalada para la mesa" en una grande más platos fuertes. Misma arquitectura, mismo resultado: la mesa come mejor y el ticket crece sin que nadie sienta presión.
Format: steps
Steps: Cuando ordenan pizza, enmarcarla al centro: "¿la ponemos al centro para compartir?" — y en la misma frase abrir los principales | Con la ensalada, hacer siempre la pregunta de dos tamaños: media individual o grande al centro | Nunca cerrar la orden de una mesa que pidió "algo para compartir" sin haber preguntado por los platos fuertes | La frase "¿y de plato fuerte qué les preparo?" da por hecho el siguiente curso — con naturalidad, no con presión
BehaviorRules: La pizza se enmarca como curso compartido, no como plato único | La ensalada siempre lleva la pregunta de los dos tamaños | El "al centro" se propone con hospitalidad — es una mejor manera de comer, no una táctica
KeyPhrases: "¿La pizza la ponemos al centro para compartir, y de plato fuerte qué les preparo?" | "¿La ensalada media para usted, o la grande al centro para la mesa?"
GuestImpact: La mesa descubre una forma más generosa de comer — compartir el inicio y tener cada quien su plato. Se sienten bien atendidos, comen mejor y la experiencia se vuelve más abundante.

### Service Lesson: La Carta de Postres en la Mano
Module: Floor Scripts
Explanation: El momento de retirar los platos es una puerta que se abre una sola vez. Si preguntas "¿quieren postre?", la respuesta automática es no. En su lugar, la carta de postres se entrega física, en la mano — no se ofrece, se deja — y en la misma frase se nombran dos postres con detalle sensorial: uno con teatro (el que se flamea en la mesa) y uno con maridaje fortificado. La historia vende; la pregunta no. El fortificado convierte el postre en un cierre de dos ventas — y en el final memorable que el comensal se lleva a casa.
Format: steps
Steps: Al retirar los platos, dejar la carta de postres física en la mano del comensal — no preguntar si la quieren ver | Nombrar dos postres con detalle concreto — el que se flamea en la mesa siempre gana la atención | Ofrecer el maridaje fortificado junto con el postre — una copa de Vin d''Orange convierte el final en ceremonia | Nunca abrir con "¿quieren postre?" — describir antes de que puedan declinar
BehaviorRules: La carta de postres se entrega en la mano, siempre | Dos postres nombrados, mínimo — con sensorial, no con lista | El fortificado se ofrece como parte del postre, no como venta aparte
KeyPhrases: "Les dejo nuestra carta de postres. La tarta de limón la flameamos aquí en la mesa, y la panacota va muy bien con una copa de nuestro Vin d''Orange."
GuestImpact: El final de la comida se convierte en un momento — no en un trámite. El comensal que iba a pedir la cuenta termina compartiendo un postre flameado con una copa dulce, y esa es la escena que contará después.

### Service Lesson: El Último Sí — Carajillo y Café
Module: Floor Scripts
Explanation: Antes de imprimir la cuenta hay una última pregunta — y se hace en cada cuenta, sin excepciones. El carajillo o el café es el cierre natural de la sobremesa mexicana: no alarga la noche, la redondea. Es la venta más fácil del turno porque llega cuando el comensal está más contento, y es también el gesto que separa a un mesero que cobra de un anfitrión que despide. La regla es de disciplina pura: ninguna cuenta se imprime sin haber ofrecido el cierre.
Format: bullets
Steps: Antes de imprimir cualquier cuenta, ofrecer el carajillo o café — cada cuenta, sin excepción | El ofrecimiento es una frase corta y cálida — no un menú de cafetería | Si la mesa celebra o va con calma, el carajillo es la propuesta natural; si van de salida, el café espresso cierra igual de bien | La cuenta se imprime después del último sí o del último no — nunca antes
BehaviorRules: Ninguna cuenta se imprime sin haber ofrecido el cierre | El ofrecimiento se hace a toda la mesa, no solo a quien pidió la cuenta | Un "no, gracias" se recibe con la misma calidez que un sí
KeyPhrases: "¿Les preparo un carajillo o un café para cerrar?"
GuestImpact: La velada termina con un gesto de sobremesa, no con un ticket. El comensal siente que lo despidieron — no que lo cobraron.

### Service Lesson: Cortesía de Cumpleaños y Metas del Piso
Module: Floor Scripts
Explanation: La cortesía de cumpleaños es hospitalidad con arquitectura: el postre va por la casa — un regalo genuino, sin condiciones — y en la misma frase se abre la puerta a una copa de fortificado de paga que lo acompaña. El regalo abre la venta; nunca al revés. Y para que todo el sistema de scripts funcione, el equipo trabaja con metas visibles y revisión semanal: los números no son vigilancia, son el marcador del juego que jugamos juntos. El reconocimiento es público y el líder del mes sirve en el próximo evento del club — porque la excelencia se premia con más escenario, no solo con aplauso.
Format: bullets
Steps: En cumpleaños, el postre va por la casa — se anuncia como regalo, con generosidad genuina | En la misma frase se ofrece el fortificado que lo acompaña: Montepulciano o Vin d''Orange, $120 la copa | Metas por mesero, visibles en oficina: copas 0.55 por cubierto · botellas 0.75 por mesa · agua embotellada 65% de mesas · postres 35% · carajillo/café con espíritu 15% | Revisión cada viernes — con reconocimiento público al líder de la semana | El líder del mes sirve en el próximo evento del club — la excelencia gana escenario
BehaviorRules: El regalo de cumpleaños nunca se condiciona a una compra — primero el gesto, luego la invitación | El precio del fortificado se dice con naturalidad, como en todo el piso | Las metas se revisan en equipo, nunca como reproche individual
KeyPhrases: "El postre va por la casa. Si gustan, lo acompaña muy bien una copa de fortificado — Montepulciano o Vin d''Orange, $120."
GuestImpact: El festejado recibe un regalo real y la mesa un final de celebración. La casa gana una mesa que vuelve cada año — y un equipo que juega con marcador claro juega mejor.

### Service Lesson: Reconocer y Escuchar - Resolución de Conflictos
Module: Conflict Resolution
Explanation: Cuando algo sale mal, el cliente no busca primero una solución — busca ser escuchado. La mayoría de los conflictos se desactivan en este primer momento, antes de ofrecer nada, porque lo que enciende a una persona molesta no es el plato frío: es sentir que a nadie le importa. Escuchar bien es un trabajo activo de todo el cuerpo — los ojos, la postura, el silencio — y es lo más difícil de hacer cuando te sientes atacado. Recuerda: el reclamo no es contra ti, es contra la experiencia; tú eres quien puede arreglarla. Estas conductas ocurren todas a la vez mientras el cliente habla — no son pasos, son una sola forma de estar presente.
Format: bullets
Steps: Escucha sin interrumpir — deja que el cliente vacíe todo lo que trae; cada interrupción reinicia su enojo | Sostén el contacto visual — mirar a otro lado dice "no me importa" aunque estés escuchando | Cuida tu postura — brazos abiertos y cuerpo hacia el cliente; los brazos cruzados son una pared | Asiente mientras habla — pequeñas señales de "te sigo" bajan la tensión en tiempo real | Espera a que termine por completo antes de responder — el silencio de dos segundos antes de tu respuesta demuestra que pensaste, no que reaccionaste
BehaviorRules: Nunca interrumpir | Nunca ponerse a la defensiva | Nunca argumentar aunque el cliente esté equivocado — su experiencia es su verdad | Nunca mostrar frustración con el lenguaje corporal
KeyPhrases: "Entiendo perfectamente" | "Tiene toda la razón en expresarlo" | "Escucho exactamente lo que dice"
GuestImpact: El 70% de los conflictos se resuelven solo con escuchar bien. Un cliente que se siente escuchado baja la guardia — y un cliente que baja la guardia está listo para dejarse ayudar.

### Service Lesson: Tomar Responsabilidad
Module: Conflict Resolution
Explanation: Al cliente no le importa de quién fue el error — le importa quién lo va a resolver. Frente a la mesa, tú no eres "el mesero al que le tocó el problema": eres Dos Búhos completo, y señalar a la cocina o a un compañero solo le confirma al cliente que nadie está a cargo. Asumir la responsabilidad no es admitir culpa personal; es tomar el mando de la solución. Esa diferencia — entre defenderse y hacerse cargo — es exactamente lo que separa a un equipo profesional de uno mediocre. La secuencia importa: disculpa primero, diagnóstico después.
Format: steps
Steps: Discúlpate con sinceridad y sin excusas — "lamento mucho que haya pasado esto", punto; sin "es que" | Nombra el problema específico — repetirlo con tus palabras demuestra que lo entendiste de verdad | No culpes a la cocina ni a compañeros — frente al cliente no hay departamentos, hay un solo Dos Búhos | Hazte cargo tú — "voy a resolverlo" en primera persona, aunque la solución involucre a otros | Comprométete con una acción concreta y un cuándo — la vaguedad después de una disculpa la vuelve vacía
BehaviorRules: Nunca decir "no es mi culpa" o "fue la cocina" | Nunca minimizar el problema del cliente | Disculparse primero, preguntar después
KeyPhrases: "Lamento mucho que haya pasado esto" | "Tiene razón — eso no debió ocurrir" | "Voy a resolverlo ahora mismo"
GuestImpact: Asumir responsabilidad (aunque no sea tu error directo) demuestra profesionalismo y hace que el cliente sienta que su problema importa.

### Service Lesson: Ofrecer Solución Concreta
Module: Conflict Resolution
Explanation: Un error bien manejado genera más lealtad que una noche sin errores — Will Guidara construyó una carrera entera sobre esa verdad. Pero la disculpa solo abre la puerta: lo que el cliente recuerda es lo que hiciste después. Una solución vale por tres cosas: es específica (sabe exactamente qué va a pasar), es inmediata (empieza ahora, no "en un momento") y se verifica (regresaste a confirmar). Prometer de más y cumplir de menos destruye todo lo ganado; por eso esta secuencia termina siempre en el seguimiento.
Format: steps
Steps: Si la solución no es obvia, pregunta qué esperan — a veces piden mucho menos de lo que ibas a ofrecer | Propón una solución clara y específica — "le traigo uno nuevo en cinco minutos", no "déjeme ver qué hago" | Actúa de inmediato — cada minuto entre la promesa y la acción reabre la duda | Regresa a confirmar que quedó resuelto — el regreso es lo que convierte la solución en cuidado | Da un último seguimiento al final de la visita — "¿quedó todo bien al final?" cierra la herida por completo
BehaviorRules: No prometer lo que no puedes cumplir | Actuar con rapidez — cada minuto cuenta | Siempre regresar para verificar
KeyPhrases: "Lo que voy a hacer es..." | "¿Le parece bien si...?" | "Voy a traerle [solución] en este momento" | "Regreso en un momento para asegurarme de que todo esté perfecto"
GuestImpact: Una solución rápida y concreta convierte a un cliente insatisfecho en el cliente más leal. La gestión del problema bien hecha supera la experiencia sin problema.

### Service Lesson: No Negociables
Module: Conflict Resolution
Explanation: Hay líneas que en Dos Búhos no se cruzan nunca, sin importar el contexto, el cansancio o cuán equivocado esté el cliente. No son sugerencias ni buenas prácticas: son el piso mínimo sobre el que está parado todo lo demás. Existen para protegerte a ti tanto como al comensal — cuando la situación se pone difícil, no tienes que improvisar ni cargar solo con la decisión: la regla ya decidió por ti, y el manager existe precisamente para los casos serios. Conócelas de memoria; el momento en que las necesitas nunca avisa.
Format: bullets
Steps: Nunca discutas con un cliente — se puede ganar la discusión y perder al cliente, la mesa y la reseña | Nunca digas "eso no es posible" sin ofrecer una alternativa — el "no" seco cierra; el "lo que sí puedo hacer" abre | Toda queja seria se escala al manager de inmediato — escalar no es fallar, es proteger al cliente y al equipo | Nunca comentes negativamente de un cliente con compañeros — el salón escucha más de lo que crees | Discreción total, siempre — lo que pasa en una mesa no es anécdota para las demás
BehaviorRules: El cliente siempre tiene razón en su experiencia — aunque no en los hechos | Ningún mesero tiene autorización para rechazar una queja sin escalar | Todo conflicto serio va al manager inmediatamente
KeyPhrases: "Permítame llamar al encargado para asegurarme de que se resuelva correctamente" | "Déjeme ver qué más puedo hacer" | "Su satisfacción es lo más importante para nosotros"
GuestImpact: Los no negociables protegen tanto al cliente como al equipo. Definen el estándar mínimo de servicio en Dos Búhos.

### Service Lesson: Leer las Señales de un Cliente Feliz
Module: Reputation Management
Explanation: Un cliente genuinamente feliz emite señales todo el tiempo — el arte está en verlas y en respetar el momento. Actuar demasiado pronto interrumpe la experiencia que apenas se está construyendo; dejar pasar el pico la deja sin documentar. El momento correcto casi siempre llega al final: durante el café o el digestivo, cuando la velada ya se completó y la satisfacción está en su punto más alto. Y una regla por encima de todas: la observación debe ser invisible. En el instante en que el cliente siente que lo estás evaluando, la magia se rompe. Estas son señales para reconocer, no pasos para ejecutar.
Format: bullets
Steps: Lenguaje corporal expansivo — se reclinan, ríen, gesticulan con entusiasmo; el cuerpo celebra antes que las palabras | Comentarios espontáneos — "esto está delicioso", "qué vino tan increíble"; nadie los pidió, por eso valen | Repiten — "¿me trae otra copa?" es la señal de compra más honesta que existe | El momento es al final — café, digestivo, sobremesa; nunca durante la orden o el plato fuerte | Ante la duda, no actúes — un momento perdido se recupera; una intervención forzada no
BehaviorRules: Nunca interrumpir un momento de felicidad solo para pedir una reseña | La detección debe ser natural, no calculada — el cliente no debe sentir que lo estás vigilando | Si la experiencia tuvo algún tropiezo, no es el momento para el coaster aunque el cliente parezca recuperado | Los comentarios más valiosos son los que el cliente daría de forma genuina
KeyPhrases: "¿Qué les pareció la velada?" (como verificación — no como apertura para el coaster) | Observar la respuesta: ¿ojos brillantes? ¿sonrisa genuina? ¿cuerpo relajado? | Si la respuesta es un "sí, estuvo increíble" — ese es tu momento | "¿Celebran algo especial hoy?" — para contextualizar la experiencia y potenciar el recuerdo
GuestImpact: El 70% de las reseñas positivas se generan en los primeros 30 minutos después de la experiencia. Identificar a los clientes genuinamente felices y actuar en el momento correcto es la diferencia entre una reseña 5 estrellas y una experiencia que se quedó sin documentar.

### Service Lesson: El Coaster — Cómo Invitar una Reseña
Module: Reputation Management
Explanation: La generosidad va primero y la petición después — nunca al revés. El coaster funciona porque no es una solicitud de reseña disfrazada: es un regalo real (el digestivo de cortesía) que, si la noche lo merece, viene acompañado de una invitación discreta a compartir la experiencia. En el momento en que el gesto se siente transaccional — "le regalo esto para que me deje cinco estrellas" — se destruye a sí mismo. Por eso el orden de esta secuencia no es decorativo: la copa siempre antes que el coaster, la gratitud siempre antes que el QR, y la retirada siempre sin esperar respuesta.
Format: steps
Steps: Confirma que el cliente está genuinamente feliz y que la experiencia ya concluyó — si dudas, no procede | Acércate en un momento de calma — nunca mientras conversan entre ellos ni cuando piden la cuenta | Sirve primero el digestivo de cortesía — la copa va antes que el coaster, el regalo antes que cualquier otra cosa | Presenta el coaster como parte del gesto — "esto es un pequeño regalo de nuestra parte", con calidez y sin urgencia | Menciona la reseña como consecuencia, no como objetivo — "y si la experiencia estuvo a su gusto, nos haría mucho honor leer su opinión aquí" | Señala el QR brevemente y retírate — sin esperar, sin insistir, sin mirar si escanean | Si no escanean, está perfecto — el regalo cumplió su función igual
BehaviorRules: El digestivo cortesía siempre va primero — el coaster es el complemento, no al revés | Nunca decir "por favor déjenos una reseña" o "necesitamos reseñas" — suena a transacción, no a gratitud | Presentar el coaster con calidez, no con urgencia | Si el cliente pregunta adónde va el código, explicar: Google Reviews y TripAdvisor | No presentar el coaster a más de una mesa por noche sin autorización del manager | El coaster es una herramienta premium — tratarla como tal
KeyPhrases: "Queremos regalarles algo antes de que se vayan — un pequeño digestivo de nuestra bodega" | "Y si la velada estuvo a la altura de sus expectativas, nos haría mucho honor si lo compartieran aquí" | "El código lleva directo a Google y TripAdvisor — no toma más de dos minutos" | "Cualquier cosa que nos ayude a mejorar también es bienvenida — su opinión vale mucho para nosotros"
GuestImpact: Las reseñas en Google y TripAdvisor son el activo de reputación más valioso de un restaurante. Una reseña de 5 estrellas de un cliente real vale más que cualquier anuncio. El coaster convierte una experiencia memorable en un testimonio permanente que llega a miles de personas.

### Service Lesson: Prevenir la Reseña Negativa
Module: Reputation Management
Explanation: La mejor gestión de reputación ocurre antes de que el cliente saque el teléfono. Una reseña negativa casi nunca nace del error mismo — nace de un error que nadie vio, nadie reconoció y nadie intentó reparar. Por eso la ventana de intervención es corta y esta secuencia empieza con detección: el cliente insatisfecho rara vez se queja en voz alta; se apaga. Habla menos, toca menos el plato, responde con monosílabos. Detectarlo a tiempo y aplicar el protocolo con un gesto genuino al final convierte la mayoría de las experiencias dañadas en salidas dignas — y una salida digna no se publica.
Format: steps
Steps: Detecta las señales tempranas — silencio prolongado, plato apenas tocado, lenguaje corporal cerrado, monosílabos al verificar | Actúa antes de que llegue la cuenta — después de pagar, la historia ya se escribió | Aplica el protocolo de Resolución de Conflictos — escuchar, responsabilizarse, solución concreta | Una vez resuelto, ofrece el digestivo de cortesía como reconocimiento genuino — nunca como soborno: "queremos que su visita quede en un buen recuerdo" | Al cierre, si el cliente se recuperó de verdad, el manager evalúa si procede el coaster | Ante cualquier duda, sin coaster — un cliente que sale neutral es infinitamente mejor que uno que se sintió presionado | Registra el incidente internamente — lo que no se documenta, se repite
BehaviorRules: No esperar a que el cliente se queje — anticipar y actuar | El digestivo de cortesía no es un soborno — es un gesto humano de reconocimiento | Nunca presentar el coaster de reseñas después de un conflicto sin autorización del manager | Registrar internamente los incidentes para seguimiento | Un cliente que sale sin queja activa no escribirá reseña negativa — el objetivo es neutralizar, no convertir | La discreción es esencial: nunca comentar el incidente con otros compañeros en el salón
KeyPhrases: "Noto que quizás algo no estuvo del todo a su gusto — ¿me permite preguntarle qué pasó?" | "Lamento mucho que haya pasado esto — tiene toda la razón" | "Voy a resolverlo ahora mismo" | "Como muestra de nuestro sincero reconocimiento, queremos invitarles un digestivo de nuestra colección — sin costo, con todo nuestro aprecio" | "Esperamos que esto pueda ser un cierre a la altura de lo que merecen"
GuestImpact: El 88% de los consumidores lee reseñas antes de elegir un restaurante. Una reseña negativa visible puede costar entre 10 y 30 clientes potenciales. La prevención no es cuestión de imagen — es cuestión de impacto económico real. Un cliente que sale con una experiencia rescatada no solo evita la reseña negativa: tiene el 60% más de probabilidad de regresar que uno que nunca tuvo un problema.

### Service Lesson: La Regla 95/5
Module: Hospitality Library
Book: Unreasonable Hospitality
Explanation: Will Guidara dirigía Eleven Madison Park con una regla contraintuitiva: administra el 95% de tu operación hasta el último centavo — y gasta el 5% restante "tontamente". Ese 5% no es desperdicio: es la copa que invitas, los dos minutos extra contando la historia de la viña, el postre sorpresa en un cumpleaños. La disciplina del 95% es lo que te gana el derecho a la generosidad del 5%, y esa generosidad es lo único que los invitados van a contar cuando lleguen a casa. Nadie recomienda un restaurante porque el inventario cuadró — lo recomiendan porque algo los hizo sentir especiales. Estas ideas trabajan juntas, no en secuencia.
Format: bullets
Steps: El 95% es rigor — tiempos exactos, mesas impecables, cero desperdicio; sin esa base, la generosidad se vuelve caos | El 5% es magia deliberada — pequeños gestos que no estaban en el guión y que el invitado nunca olvida | La magia barata existe — un gesto memorable casi nunca es caro: cuesta atención, no dinero | La disciplina financia la generosidad — cuidar los detalles operativos es lo que nos permite regalar momentos | Si dudas entre eficiencia y un momento memorable, pregúntate: ¿qué va a recordar esta mesa mañana?
BehaviorRules: El 5% nunca es excusa para descuidar el 95% — primero lo impecable, luego lo mágico | Los gestos del 5% se comentan con el manager cuando implican costo — la intención es libre, el inventario no | La generosidad debe sentirse genuina, nunca calculada
KeyPhrases: "Esta copa va por nuestra cuenta — nos dio mucho gusto que celebraran con nosotros" | "Permítanme contarles la historia de este vino — tenemos dos minutos y vale la pena" | "Vimos que es su primera visita — queremos que se lleven un recuerdo de la casa"
GuestImpact: Los invitados no recuerdan la operación perfecta — recuerdan el momento en que alguien hizo algo que no tenía que hacer. El 5% bien invertido es la publicidad más poderosa que existe: una historia que el invitado cuenta por años.

### Service Lesson: Momentos Legendarios
Module: Hospitality Library
Book: Unreasonable Hospitality
Explanation: La historia más famosa de Unreasonable Hospitality es un hot dog de dos dólares. El equipo de Eleven Madison Park escuchó a una mesa de turistas lamentar que se irían de Nueva York sin probar un hot dog callejero — y Will salió a la calle, compró uno, y la cocina lo emplató como alta cocina. Esa mesa había comido en los mejores restaurantes del mundo; de lo único que hablaron fue del hot dog. La lección: la hospitalidad de talla única no existe — "one size fits one". El gesto legendario no se planea en una junta: nace de escuchar el comentario casual que el invitado suelta sin pensar. Esta es la secuencia para cazarlo.
Format: steps'
 WHERE id = 23 AND length(replace(content, char(13), '')) = 119648;

UPDATE content_versions SET content = content || char(10) || 'Steps: Escucha la conversación de la mesa con atención real — los invitados regalan pistas todo el tiempo: "es nuestra primera vez en San Miguel", "nunca he probado un vino naranja", "hoy es nuestro aniversario" | Captura el detalle — no lo dejes pasar; el comentario casual es la materia prima del momento legendario | Piensa qué gesto pequeño y personal responde a ESE detalle — una probadita del vino que mencionaron, una recomendación escrita a mano de lugares en San Miguel, un brindis por el aniversario | Coordina con tu capitán o manager si el gesto implica costo — la creatividad es tuya, la autorización es rápida | Entrégalo sin anunciarlo y sin esperar nada a cambio — el gesto pierde su magia si se siente como estrategia | Comparte la historia con el equipo después del servicio — los momentos legendarios se aprenden unos de otros
BehaviorRules: Un momento legendario por mesa correcta vale más que diez gestos genéricos | Nunca convertir el gesto en espectáculo — la discreción es parte del regalo | Si el detalle implica producto (una copa, un postre), siempre validar con el manager primero | Las mejores ideas vienen de escuchar, no de inventar
KeyPhrases: "Escuchamos que nunca han probado nuestro vino naranja — queremos que se lleven esa experiencia" | "Nos contaron que es su aniversario — este brindis va por ustedes" | "Como es su primera vez en San Miguel, les anotamos tres lugares que nos encantan"
GuestImpact: Un gesto personalizado convierte una buena cena en una historia que el invitado contará por años — y las historias traen invitados nuevos. El hot dog de dos dólares generó más lealtad que cualquier platillo de la carta.

### Service Lesson: Estar Presente
Module: Hospitality Library
Book: Unreasonable Hospitality
Explanation: El mejor consejo que Will Guidara recibió vino de su padre: estar presente. Un minuto completamente presente en una mesa vale más que cinco minutos distraído — mirando el salón, pensando en la comanda, revisando mentalmente la lista de pendientes. Los invitados detectan la distracción al instante, y también detectan lo contrario: esa sensación rara y valiosa de que, por un momento, son lo único que existe para ti. La presencia no requiere tiempo extra; requiere decidir dónde está tu cabeza. Es la habilidad más barata y más difícil de la hospitalidad. Estos son los hábitos que la construyen.
Format: bullets
Steps: Cuando estés en la mesa, está EN la mesa — los ojos, el cuerpo y la atención en las personas frente a ti, no en el salón | Termina la conversación antes de moverte — salir corriendo a media respuesta borra todo lo bueno del intercambio | Escucha para entender, no para responder — la mayoría escuchamos preparando nuestra siguiente frase; los grandes anfitriones escuchan de verdad | Una mesa a la vez — la multitarea es real en la operación, pero frente al invitado la mesa actual es la única que existe | Si tu cabeza está en otro lado, respira antes de acercarte — dos segundos de pausa cambian la calidad del contacto
BehaviorRules: Nunca mirar por encima del hombro del invitado mientras te habla | Nunca contestar con monosílabos automáticos ("ajá", "claro") sin haber escuchado | La prisa se maneja fuera de la vista del invitado — en la mesa, el tiempo se siente abundante
KeyPhrases: "Cuénteme — lo escucho" | "Muy buena pregunta, déjeme explicarle" | "No hay prisa alguna — estoy para servirles"
GuestImpact: La presencia es lo que hace que un invitado se sienta visto en lugar de procesado. Es gratis, no toma tiempo extra, y es la diferencia más perceptible entre un servicio correcto y uno que se siente humano.

### Service Lesson: El Lenguaje Crea Cultura
Module: Hospitality Library
Book: Unreasonable Hospitality
Explanation: En Eleven Madison Park nadie decía "cliente" — decían "invitado". No era cosmético: las palabras que usa un equipo moldean cómo piensa, y cómo piensa moldea cómo actúa. A un cliente se le cobra; a un invitado se le recibe. Un mesero "vende"; un anfitrión "ofrece" y "recomienda". Una mesa no "se voltea"; una velada "se completa". Guidara lo llamaba crear cultura a través del lenguaje: si quieres un equipo que trate a la gente como invitados de honor, empieza por hablar como una casa que recibe, no como un negocio que despacha. Estas son las palabras que usamos en Dos Búhos — dentro y fuera del salón.
Format: bullets
Steps: "Invitados", no "clientes" — recibimos personas, no procesamos transacciones | "Ofrecer" y "recomendar", no "vender" — el invitado siente la diferencia aunque no la nombre | "Con gusto" en lugar de "no hay problema" — lo primero es generosidad, lo segundo sugiere que pudo haber problema | "Permítame averiguarlo" en lugar de "no sé" — la primera frase abre una solución, la segunda cierra la puerta | El lenguaje interno también cuenta — cómo hablamos de los invitados en la cocina define cómo los tratamos en el salón
BehaviorRules: Nunca referirse a un invitado por su mesa como si fuera un objeto ("la 12 está molesta") — son personas, no números | Nunca usar jerga negativa sobre invitados, ni en privado — el salón escucha y la cultura se contagia | Corregirnos entre compañeros con humor y sin regaño — el lenguaje se entrena, no se impone
KeyPhrases: "Con mucho gusto" | "Permítame averiguarlo y le confirmo en un momento" | "Es un placer recibirlos de nuevo" | "¿Me permite ofrecerle una recomendación?"
GuestImpact: Los invitados perciben la cultura de un equipo en cada frase. Un lenguaje de casa que recibe — cálido, generoso, sin jerga transaccional — hace que la experiencia se sienta como hospitalidad genuina y no como comercio.

### Service Lesson: Hospitalidad entre Nosotros
Module: Hospitality Library
Book: Unreasonable Hospitality
Explanation: No puedes dar a los invitados lo que no te das a ti mismo ni a tus compañeros. Guidara insistía en que la hospitalidad es un deporte de equipo: la manera en que el mesero trata al lavaloza se nota — de formas invisibles pero reales — en la mesa. Un equipo que se cuida entre sí genera un salón donde se siente bien estar; un equipo tenso transmite tensión aunque todos sonrían. Y su otra regla de oro: hacer que cuidar sea lo normal — "make it cool to care". En Dos Búhos, la excelencia no es cursi ni exagerada; lo que no se vale es la indiferencia. Estos son los principios del equipo.
Format: bullets
Steps: Trata al compañero como tratarías al mejor invitado — el runner, el lavaloza y el sommelier son el mismo equipo con el mismo objetivo | Celebra los momentos legendarios de otros — cuando un compañero crea un gran momento, cuéntalo; el reconocimiento multiplica la conducta | Pide ayuda a tiempo y ofrécela antes de que te la pidan — un equipo que se anticipa entre sí se anticipa también al invitado | Los errores se corrigen en privado y con respeto — nadie da hospitalidad mientras se siente humillado | Cuidar es lo normal aquí — el que se esfuerza no es "intenso"; la indiferencia es lo que está fuera de lugar
BehaviorRules: Nunca corregir a un compañero frente a invitados | Nunca dejar que un compañero se hunda en el servicio — su mesa es tu mesa si hace falta | Los desacuerdos se resuelven después del servicio, nunca durante | El nuevo del equipo recibe la misma hospitalidad que el invitado más importante
KeyPhrases: "¿Te echo una mano con esa mesa?" | "Qué gran detalle tuviste con la mesa cuatro — cuéntalo en la junta" | "Yo te cubro, ve" | "¿Cómo vienes? ¿Necesitas algo?"
GuestImpact: Los invitados sienten la energía de un equipo aunque nunca vean lo que pasa detrás. Un equipo que se trata con hospitalidad produce un salón cálido de forma natural — y esa calidez es imposible de fingir mesa por mesa.

### Service Lesson: Servicio vs. Hospitalidad
Module: Hospitality Library
Book: Setting the Table
Explanation: Danny Meyer, fundador de Union Square Cafe y Shake Shack, construyó su imperio sobre una distinción simple: el servicio es la entrega técnica de un producto — la hospitalidad es cómo esa entrega hace sentir a la persona. El servicio es un monólogo: nosotros decidimos los estándares y los ejecutamos. La hospitalidad es un diálogo: escuchar al invitado y responder con algo hecho a su medida. Un plato puede llegar a tiempo, a la temperatura correcta, con la copa perfecta — y aun así la mesa puede irse sintiendo que fue una transacción. El servicio impecable te hace competente; la hospitalidad te hace inolvidable.
Format: bullets
Steps: Servicio = QUÉ entregas — tiempos, temperatura, técnica; se puede medir con checklist | Hospitalidad = CÓMO lo haces sentir — escucha, calidez, respuesta personal; se mide en la cara del invitado | El servicio sin hospitalidad es una transacción; la hospitalidad sin servicio es un caos bien intencionado — necesitamos ambos | El invitado perdona un error de servicio si la hospitalidad es genuina; rara vez perdona sentirse ignorado | Pregúntate en cada mesa: ¿estoy ejecutando pasos o estoy haciendo sentir algo?
BehaviorRules: Nunca sacrificar la calidez por la eficiencia — los dos caben en la misma mesa | Mirar a los ojos y usar el nombre del platillo o del vino, no señalar con la barbilla | Cada interacción técnica (servir, retirar, cobrar) es una oportunidad de diálogo, no un trámite
KeyPhrases: "¿Cómo van encontrando todo hasta ahora?" | "Me da gusto que les gustara — le cuento al chef, le va a encantar saberlo" | "¿Hay algo más que pueda hacer para que su tarde sea perfecta?"
GuestImpact: Los invitados no regresan por la técnica — regresan por cómo los hiciste sentir. La hospitalidad convierte una comida correcta en una relación.

### Service Lesson: La Regla del 51%
Module: Hospitality Library
Book: Setting the Table
Explanation: Danny Meyer contrata con una fórmula: 49% de habilidad técnica y 51% de calidez emocional. Al 49% se le puede entrenar — cargar charolas, describir vinos, tiempos de servicio. El 51% es quién eres: amabilidad optimista, curiosidad por aprender, ética de trabajo, empatía e integridad. En Dos Búhos aplicamos la misma regla, no solo al contratar sino al trabajar cada día: tu conocimiento del menú vale 49 — tu capacidad de hacer sentir bienvenido a un extraño vale 51. La buena noticia: el 51% también se ejercita, eligiendo empatía en cada mesa.
Format: bullets
Steps: Amabilidad optimista — la calidez que no depende de tu estado de ánimo ni del humor de la mesa | Curiosidad — querer aprender del vino, del menú, y de cada invitado que se sienta | Ética de trabajo — hacer lo impecable aunque nadie te esté viendo | Empatía — notar cómo se siente la mesa antes de que lo digan | Integridad — hacer lo correcto con el invitado y con el equipo, siempre
BehaviorRules: El mal día se queda en el locker — la mesa siempre recibe tu 51% | Si dominas la técnica pero la mesa no sonríe, el trabajo está a la mitad | Celebrar en el equipo los gestos de calidez tanto como la venta del día
KeyPhrases: "Bienvenidos a Dos Búhos — qué gusto tenerlos aquí" | "Excelente pregunta — es de mis cosas favoritas del menú, le cuento" | "Gracias por acompañarnos hoy — fue un gusto atenderles"
GuestImpact: El invitado percibe en segundos si quien lo atiende disfruta hacerlo. El 51% es la diferencia entre ser atendido y ser recibido.

### Service Lesson: Primero el Equipo
Module: Hospitality Library
Book: Setting the Table
Explanation: La "hospitalidad iluminada" de Danny Meyer ordena las prioridades de forma sorprendente: primero los empleados, luego los invitados, después la comunidad, los proveedores y al final los inversionistas. ¿Por qué el equipo antes que el invitado? Porque es imposible dar lo que no se tiene: un equipo que se siente cuidado, respetado y escuchado es el único que puede cuidar de verdad a un extraño. La hospitalidad que la mesa recibe es un reflejo directo de la hospitalidad que vivimos entre nosotros en la cocina, en el pase y en el briefing.
Format: bullets
Steps: Cuida a tus compañeros como quieres que cuiden a tus mesas — el estándar interno se vuelve el estándar externo | Un "gracias" al corredor y al lavaloza vale tanto como uno al capitán | Los conflictos entre nosotros se resuelven en privado y rápido — jamás frente al invitado | Pedir ayuda no es debilidad: es proteger la experiencia de la mesa | Reconoce en voz alta el buen trabajo de otros — la cultura se construye con lo que se celebra
BehaviorRules: Nadie es "solo" su puesto — todos somos anfitriones con tareas distintas | El nuevo del equipo recibe la misma paciencia que le darías a un invitado nuevo | Hablar bien del equipo frente al invitado, siempre — "nuestro chef", "mi compañera le trae"
KeyPhrases: "Yo te cubro esa mesa mientras sales del pico" | "Gran servicio hoy — esa mesa se fue feliz por ti" | "¿En qué te ayudo?"
GuestImpact: Los invitados perciben la energía interna del equipo aunque nadie diga una palabra — una brigada que se cuida entre sí transmite una calma y una alegría que se sienten en la mesa.

### Service Lesson: Errores Bien Manejados
Module: Hospitality Library
Book: Setting the Table
Explanation: Danny Meyer lo dice sin rodeos: "el camino al éxito está pavimentado de errores bien manejados". Los errores van a pasar — un plato frío, una reserva perdida, un vino equivocado. Lo que define a un gran restaurante no es la ausencia de errores, sino la calidad de su último capítulo: la mesa recordará mucho más cómo respondiste que lo que salió mal. Un error bien manejado puede generar más lealtad que una cena perfecta, porque le demuestra al invitado lo que valemos cuando las cosas se ponen difíciles. Escribe siempre un gran último capítulo.
Format: steps
Steps: Reconoce el error de inmediato — sin excusas ni culpas: "tiene toda la razón, esto no está bien" | Discúlpate con sinceridad y sin dramatizar — una disculpa genuina dura diez segundos | Corrige en el momento — repón el plato, ajusta la cuenta, trae la copa correcta; actúa antes de prometer | Da un paso extra que el invitado no espera — un detalle de la casa, la atención del capitán, un gesto que diga "nos importa" | Da seguimiento antes de que se vayan — "¿quedó todo bien al final?"; el último capítulo lo escribes tú | Comparte el error con el equipo después del servicio — sin castigo: cada error bien manejado es entrenamiento gratis
BehaviorRules: Jamás discutir con el invitado sobre quién tiene la razón — la experiencia rota se repara primero, lo demás después | Avisar siempre al capitán o manager cuando algo salió mal, aunque ya lo hayas resuelto | El error se admite una vez y se corrige rápido — no lo menciones cinco veces ni lo conviertas en el tema de la noche
KeyPhrases: "Tiene toda la razón — lo corrijo de inmediato" | "Lamento mucho esto; en un momento se lo traigo perfecto" | "Gracias por su paciencia — queremos que se vayan con el mejor sabor de boca"
GuestImpact: Las historias de lealtad más fuertes casi siempre empiezan con algo que salió mal — y alguien que respondió de forma extraordinaria. El invitado no cuenta el error: cuenta el rescate.

### Service Lesson: Coleccionar Puntos y Conectarlos
Module: Hospitality Library
Book: Setting the Table
Explanation: En Setting the Table, Danny Meyer describe la esencia del servicio personalizado en dos movimientos: coleccionar puntos y conectarlos. Coleccionar puntos es reunir información sobre el invitado — escuchar que celebra algo, notar que es su primera visita, recordar que la vez pasada pidió el Grenache. Conectar los puntos es usar esa información para crear un gesto a su medida. La información sin acción es trivia; la acción sin información es genérica. La magia sucede cuando el invitado siente que lo conocemos — no como cliente, sino como persona.
Format: steps
Steps: Observa desde el saludo — ¿vienen de celebración, de negocios, de descanso? La mesa te lo dice sin palabras | Escucha los detalles que sueltan sin pensar — nombres, ocasiones, gustos, "la última vez que vinimos…" | Registra los puntos — coméntalo al capitán, anótalo en el pase; la información compartida multiplica su valor | Conecta en el momento oportuno — usa el detalle para personalizar: la mesa de siempre, el vino que les gustó, un brindis por la ocasión | Pasa la información al siguiente turno o visita — la memoria del restaurante debe ser más larga que la memoria de una sola persona
BehaviorRules: Los detalles del invitado se usan para atenderlo mejor — jamás para incomodarlo; personalizar sin invadir | Si el invitado es recurrente, su historia viaja con él: comunica sus gustos al equipo antes de que llegue a la mesa | Nunca asumas — confirma con elegancia: "¿celebran algo especial hoy?"
KeyPhrases: "¡Qué gusto verlos de nuevo! ¿Les provoca el Grenache que tanto les gustó?" | "Escuchamos que hay algo que celebrar — permítannos hacerlo especial" | "Como es su primera visita, déjenme contarles cómo funciona nuestra carta"
GuestImpact: Ser recordado es una de las formas más poderosas de hospitalidad — el invitado que siente que lo conocen deja de comparar restaurantes: ya encontró el suyo.

### Service Lesson: La Consistencia Crea Magia
Module: Hospitality Library
Book: Be Our Guest
Explanation: Disney recibe millones de visitantes al año y su estándar es el mismo a las 9 de la mañana que a las 9 de la noche, en temporada alta o baja. Be Our Guest revela el secreto: la magia no es espontaneidad — es consistencia tan confiable que parece magia. El invitado que regresa a Dos Búhos espera revivir lo que le encantó la primera vez: el mismo recibimiento cálido, la misma copa impecable, la misma atención. La inconsistencia es el enemigo silencioso de la confianza: un gran día seguido de un día mediocre borra al gran día.
Format: bullets
Steps: El estándar no depende del día que llevas — el invitado de hoy merece lo mismo que el de ayer | Los rituales existen para protegernos: el saludo, la presentación del vino, la despedida — se cumplen siempre | La mesa 12 del martes tranquilo merece la misma excelencia que la terraza llena del sábado | La consistencia también es emocional — tu calidez no puede depender de tu humor | Si un estándar es imposible de cumplir hoy, avisa al capitán — ajustar en equipo es mejor que fallar en silencio
BehaviorRules: Los no negociables se cumplen en cada mesa, cada día, sin excepción | La última mesa de la noche recibe el mismo servicio que la primera | Nunca "hoy no alcanza el tiempo" sin avisar — los estándares se defienden en equipo
KeyPhrases: "Bienvenidos a Dos Búhos" — las mismas palabras cálidas, cada vez | "Permítame presentarle el vino" — el ritual completo, aunque sea la mesa veinte del día | "Los esperamos pronto" — la despedida nunca se recorta
GuestImpact: La consistencia es lo que convierte una buena experiencia en confianza — y la confianza es lo que convierte a un visitante en un invitado de casa.

### Service Lesson: Todo Habla
Module: Hospitality Library
Book: Be Our Guest
Explanation: En Disney existe un principio central: "everything speaks" — todo habla. Cada detalle que el invitado ve, huele o toca le está comunicando algo: la servilleta doblada dice "aquí hay cuidado"; la copa con marcas dice "aquí nadie revisa"; la silla coja, la carta manchada, el baño sin papel — todo cuenta una historia sobre nosotros antes de que digamos una palabra. Walt Disney hacía repintar los postes del parque cada noche porque entendía que el deterioro pequeño, tolerado, se vuelve el nuevo estándar. En Dos Búhos, el viñedo, la terraza y cada mesa hablan por nosotros.
Format: bullets
Steps: Camina tu estación como si fueras el invitado — ¿qué ve al sentarse? ¿qué toca primero? | Las copas se revisan a contraluz antes de llegar a la mesa — una marca de agua habla más fuerte que tu recomendación | La mesa se alinea, la carta se limpia, la silla se endereza — antes de que la mesa se siente | Lo que está roto se reporta hoy — el deterioro tolerado se vuelve invisible para nosotros pero no para el invitado | Tu presencia también habla: postura, uniforme, manos — eres parte del paisaje que el invitado lee
BehaviorRules: Nunca pasar junto a algo fuera de lugar sin corregirlo o reportarlo — "no es mi estación" no existe | Revisar tu apariencia antes de cada turno como revisas tu estación | El detalle que notaste y dejaste pasar es el detalle que el invitado notará
KeyPhrases: "Permítame cambiarle esta copa" — antes de que lo pida | "Le acomodo la mesa para que estén más cómodos" | "En un momento se lo reponemos" — cuando algo no está a la altura
GuestImpact: El invitado quizá no nota conscientemente la copa brillante ni la mesa alineada — pero siente el efecto acumulado: la sensación de estar en un lugar donde todo está cuidado, incluido él.

### Service Lesson: Conoce a Tu Invitado
Module: Hospitality Library
Book: Be Our Guest
Explanation: Disney lo llama "guestología": la ciencia de conocer a fondo a quién sirves — qué necesita, qué espera, qué emociones trae y qué se quiere llevar. No todos los invitados buscan lo mismo: la pareja de aniversario quiere intimidad y ritmo pausado; la mesa de negocios quiere eficiencia discreta; la familia con niños quiere flexibilidad sin juicio; el viajero solo quizá quiere conversación — o silencio. El error es atender a todos igual: la excelencia empieza por leer quién está sentado frente a ti y ajustar todo — ritmo, tono, recomendaciones — a esa lectura.
Format: steps
Steps: Identifica el tipo de visita en los primeros dos minutos — celebración, negocios, descanso, turismo, rutina | Ajusta el ritmo a la mesa — la pareja sin prisa no quiere el plato en ocho minutos; la mesa de negocios sí | Ajusta el tono — cálido y cercano con quien conversa; discreto y eficiente con quien trabaja | Ajusta la recomendación — el turista quiere probar lo local; el habitual quiere novedad o su favorito de siempre | Verifica tu lectura a mitad del servicio — ¿el ritmo va bien? ¿la mesa se ve cómoda? — y corrige sin que se note
BehaviorRules: La lectura de la mesa se comparte con el equipo — cocina y barra también ajustan su ritmo | Nunca imponer el mismo guión a todas las mesas — el guión es la base, la lectura es el arte | Si no puedes leer la mesa, pregunta con elegancia — "¿vienen celebrando algo o de paseo por San Miguel?"
KeyPhrases: "¿Tienen tiempo para disfrutar con calma o prefieren un servicio ágil?" | "¿Primera vez en San Miguel? Entonces déjenme recomendarles algo muy nuestro" | "Veo que están de celebración — nosotros nos encargamos del ritmo"
GuestImpact: Cuando el servicio se ajusta a lo que el invitado realmente necesita — sin que tenga que pedirlo — la experiencia se siente hecha a la medida, y eso es exactamente lo que es.

### Service Lesson: Siempre Estás en Escena
Module: Hospitality Library
Book: Be Our Guest
Explanation: En Disney nadie es "empleado": todos son "miembros del elenco", y el parque se divide en escenario y tras bambalinas. La regla es simple: si un invitado puede verte, estás en escena — y en escena, cada gesto es parte de la función. La conversación privada junto al pase, el bostezo en la esquina, el celular en el bolsillo que "solo revisé un segundo", la cara de fastidio tras una mesa difícil — el invitado lo ve todo, y todo comunica. No se trata de actuar falsedad: se trata de entender que tu presencia es parte de la experiencia que el invitado está pagando.
Format: bullets
Steps: Escenario = cualquier lugar donde un invitado pueda verte u oírte — la terraza, el salón, el pasillo a los baños | Las conversaciones personales, los desacuerdos y los descansos son de tras bambalinas — siempre | Tu expresión facial es escenografía: la mesa nueva no tiene la culpa de la mesa difícil | El celular no existe en escena | Cuando cruzas al escenario, respira y entra en personaje: anfitrión de Dos Búhos
BehaviorRules: Jamás quejarse de una mesa, un platillo o un compañero en un espacio donde un invitado pueda oír | Las emociones difíciles se procesan tras bambalinas con el equipo — en escena, calidez profesional | Caminar por el salón siempre con propósito y atención — disponible, nunca apurado ni ausente
KeyPhrases: "Con gusto, ahora mismo" — aunque vengas de la mesa más difícil de la semana | "Permítanme" — al cruzar entre mesas, siempre con elegancia | "¿Se les ofrece algo más?" — a cualquier mesa que cruces, sea tuya o no
GuestImpact: El invitado no distingue entre "mi mesero" y "el restaurante" — cada persona que ve construye o rompe la experiencia completa. En escena, todos somos Dos Búhos.

### Service Lesson: Experiencias, No Transacciones
Module: Hospitality Library
Book: Be Our Guest
Explanation: Disney no vende atracciones: vende la sensación de que los sueños se cumplen. Be Our Guest insiste en que la gente no paga por productos — paga por cómo la experiencia la hace sentir. En Dos Búhos no vendemos copas de vino ni platillos: ofrecemos una tarde en un viñedo a 2,000 metros, la historia de una familia y su tierra, la sensación de haber descubierto un lugar especial. Cada punto de contacto — la llegada, la primera copa, el paseo entre viñas, la despedida — es una escena de esa experiencia. El que piensa en transacciones entrega platos; el que piensa en experiencias crea recuerdos.
Format: steps
Steps: Piensa en la visita completa, no en tu parte — el invitado vive un solo viaje: llegada, mesa, vino, comida, despedida | Vende historias, no productos — el Tempranillo no es "un tinto": es la uva que llegó a México en 1524, viva en nuestra tierra | Crea pequeñas escenas — la presentación del vino, el momento del brindis, la recomendación del maridaje son teatro bien entendido | Cuida las transiciones — los momentos "muertos" (esperar la carta, esperar la cuenta) son donde la experiencia se cae | Termina con intención — la despedida es la última escena: que el cierre esté a la altura de la función
BehaviorRules: Nunca entregar un plato o una copa en silencio — cada entrega viene con una frase que la hace especial | El tiempo de espera se administra: si algo tarda, el invitado lo sabe antes de preguntar | La cuenta se entrega con la misma calidez que la bienvenida — la transacción es el final de la experiencia, no su resumen
KeyPhrases: "Este es nuestro Syrah joven — mora y pimienta, del lote que está viendo desde su mesa" | "Les recomiendo caminar por el viñedo antes del atardecer — es el mejor momento" | "Fue un gusto tenerlos — la próxima vez les toca probar la vendimia"
GuestImpact: El invitado olvidará cuánto costó la botella mucho antes de olvidar la tarde en que la bebió. Quien crea experiencias no compite en precio — compite en recuerdos, y ahí no hay competencia.

### Service Lesson: El Invitado Difícil
Module: Hospitality Library
Book: The Heart of Hospitality
Explanation: Micah Solomon, consultor de las mejores marcas de hospitalidad del mundo, tiene una regla de oro para los momentos tensos: el invitado molesto no es tu adversario — es una persona que esperaba algo y no lo recibió. Detrás de casi toda queja hay una expectativa rota, y detrás de casi todo tono áspero hay alguien que quiere ser escuchado. Tu trabajo no es ganar la discusión: es bajar la temperatura y recuperar la experiencia. La calma es contagiosa — igual que el enojo. El profesional decide cuál de las dos emociones va a dirigir la conversación.
Format: steps
Steps: Respira antes de responder — tu calma es la herramienta más poderosa de la mesa | Escucha completo sin interrumpir — la mitad del enojo se disuelve cuando la persona se siente escuchada | Valida la emoción aunque no compartas la versión — "entiendo perfectamente su molestia" no es admitir culpa, es abrir la puerta | Baja la voz y el ritmo — el volumen bajo obliga a la conversación a suavizarse | Ofrece acción inmediata, no explicaciones largas — el invitado molesto quiere solución, no historia | Si la situación te rebasa, trae al capitán sin dramatismo — "quiero que le atienda la persona indicada" es fortaleza, no derrota
BehaviorRules: Jamás igualar el tono del invitado — tú marcas la temperatura, no la sigues | Nunca tomarlo personal — la molestia es contra la situación, aunque suene contra ti | La mesa difícil recibe después el mejor seguimiento de la noche — la historia se voltea en el segundo acto
KeyPhrases: "Entiendo perfectamente y le ofrezco una disculpa — déjeme resolverlo ahora mismo" | "Gracias por decírmelo — prefiero mil veces saberlo y poder corregirlo" | "Su tarde nos importa; permítame compensar este momento"
GuestImpact: Un invitado molesto que fue escuchado y atendido con calma se convierte, con sorprendente frecuencia, en el más leal — porque ya sabe cómo respondemos cuando importa.

### Service Lesson: El Idioma de la Hospitalidad
Module: Hospitality Library
Book: The Heart of Hospitality
Explanation: Solomon documenta algo que los grandes hoteles saben hace décadas: las palabras que usas cambian la experiencia tanto como los hechos. Los Ritz-Carlton entrenan frases específicas porque el lenguaje correcto tranquiliza, eleva y da confianza — y el incorrecto, aunque sea bien intencionado, resta. "No" al inicio de una frase, "no se puede", "es política de la casa", "no es mi mesa" — cada una de estas expresiones cierra una puerta. El idioma de la hospitalidad abre puertas: dice lo que SÍ es posible, asume la responsabilidad y suena a solución incluso cuando la respuesta es no.
Format: bullets
Steps: Di lo que sí puedes — en vez de "ya no hay Aglianico", prueba "le tengo dos tintos que le van a encantar igual o más" | Elimina "no es mi mesa" — la frase correcta es "ahora mismo le atiendo" o "le traigo a su mesero de inmediato" | Sustituye "no hay problema" por "con muchísimo gusto" — servir jamás fue un problema | Evita "política de la casa" — explica la razón humana: "lo hacemos así para que el vino llegue perfecto a su copa" | Cierra las frases con acción — "se lo averiguo ahora mismo" en vez de "no sabría decirle"
BehaviorRules: Ninguna respuesta al invitado empieza con "no" — siempre hay una forma positiva de decir lo mismo | Las palabras de lujo son simples: "con gusto", "permítame", "es un placer" — sin rebuscamientos | Lo que se dice entre compañeros también entrena el oído — hablamos igual de bien tras bambalinas
KeyPhrases: "Con muchísimo gusto" | "Permítame averiguarlo — ahora mismo le confirmo" | "Le ofrezco esta alternativa que creo que le va a gustar todavía más"
GuestImpact: El invitado quizá no recuerde la frase exacta, pero recuerda la sensación: en este lugar todo fue fácil, posible y amable. Ese es el acento del idioma de la hospitalidad.

### Service Lesson: Recuperación del Servicio
Module: Hospitality Library
Book: The Heart of Hospitality
Explanation: Solomon enseña un principio contraintuitivo: un error bien recuperado genera MÁS lealtad que si nada hubiera fallado — los investigadores lo llaman "la paradoja de la recuperación del servicio". Pero solo funciona si la recuperación es inmediata, generosa y sin regateo. La fórmula del libro es italiana: reconoce rápido, discúlpate de verdad, repara con generosidad y da seguimiento. Lo que mata la recuperación es el modo defensivo: explicar por qué pasó, repartir culpas o hacer sentir al invitado que exagera. La mesa no quiere un juicio — quiere volver a estar bien.
Format: steps
Steps: Actúa en el primer segundo — la velocidad de tu reacción comunica cuánto te importa | Discúlpate sin peros — "lamento mucho esto" y punto; los "pero es que" borran la disculpa | Repara por encima de lo esperado — no solo repongas el plato: que llegue con algo extra que diga "nos importas" | Involucra al capitán cuando el momento lo amerite — la presencia de un líder eleva la recuperación | Da seguimiento antes de la despedida — "¿logramos componerle la tarde?" cierra el círculo | Registra lo aprendido — cada recuperación exitosa se comparte en el briefing para que el equipo entero la tenga lista
BehaviorRules: La recuperación nunca se regatea — en la duda entre hacer poco o hacer mucho, haz mucho | El invitado jamás debe pedir dos veces la solución — una vez es recuperación, dos veces es otro error | La causa del error se discute tras bambalinas después — frente al invitado solo existe la solución
KeyPhrases: "Lamento mucho esto — se lo cambio de inmediato y corre por nuestra cuenta" | "¿Me permite compensarles el momento con algo de la casa?" | "Antes de que se vayan — ¿quedó todo bien al final? Su opinión nos importa muchísimo"
GuestImpact: La mesa que vivió un problema resuelto con generosidad cuenta esa historia más veces que cualquier cena perfecta — la recuperación excelente es marketing que no se puede comprar.

### Service Lesson: Anticipar, No Reaccionar
Module: Hospitality Library
Book: The Heart of Hospitality
Explanation: Para Solomon, la diferencia entre buen servicio y servicio de clase mundial es una sola palabra: anticipación. El buen mesero responde rápido cuando le piden algo; el extraordinario hace que no haga falta pedirlo. El agua se rellena antes de llegar al fondo, la servilleta extra aparece cuando llega el platillo con salsa, la carta de postres llega cuando los platos se retiran — no cuando la mesa la pide. Anticipar es leer las siguientes dos jugadas de cada mesa: ¿qué van a necesitar en cinco minutos? La respuesta casi siempre está a la vista, para quien mira con atención.
Format: bullets
Steps: Escanea tus mesas cada vez que cruzas el salón — copas, pan, servilletas, caras: todo te dice qué sigue | La copa por debajo de un tercio se ofrece rellenar — sin esperar el gesto del invitado | El plato compartido pide platos individuales; el platillo con salsa pide servilletas extra — antes de que lleguen | El invitado que mira alrededor está buscando algo — llega tú antes que su mano se levante | Los tiempos se anticipan en cocina — si la mesa va lenta o rápida, el pase lo sabe por ti
BehaviorRules: Una mano levantada es una anticipación que fallamos — cada una se registra mentalmente para la próxima | Anticipar sin interrumpir: los gestos se hacen en silencio o con una frase breve | La anticipación se coordina — avisa al equipo lo que tu mesa va a necesitar si tú no puedes cubrirlo
KeyPhrases: "Le traje una servilleta extra — este platillo la va a pedir" | "¿Les relleno la copa antes de que llegue el plato fuerte?" | "Les dejo la carta de postres para que la vayan antojando con calma"
GuestImpact: El invitado no siempre sabe explicar por qué el servicio se sintió tan bueno — la respuesta es que nunca tuvo que pedir nada. La anticipación es el lujo invisible.

### Service Lesson: Lealtad que Se Construye
Module: Hospitality Library
Book: The Heart of Hospitality
Explanation: Solomon insiste: la lealtad no es producto de un momento espectacular sino de una relación construida visita tras visita. El invitado leal no regresa porque una vez lo sorprendimos — regresa porque confía en que siempre lo vamos a tratar bien, y porque siente que aquí es alguien, no una mesa más. Los ingredientes son constancia (nunca fallarle), reconocimiento (recordarlo, saludarlo por lo que le gusta) y pertenencia (hacerlo sentir de casa). Cada visita es un depósito o un retiro en esa cuenta de confianza — y la cuenta nunca está "ganada para siempre".
Format: bullets
Steps: Reconoce al invitado que regresa — "qué gusto verlos de nuevo" convierte la segunda visita en el inicio de una relación | Recuerda sus preferencias — la mesa que le gusta, el vino que pidió, cómo toma el café; y úsalo con naturalidad | Trata la décima visita con el mismo esmero que la primera — la lealtad muere de rutina antes que de errores | Haz sentir pertenencia — invítalo a la vendimia, cuéntale las novedades de la casa antes que a nadie | Agradece la lealtad en voz alta — "gracias por seguirnos acompañando" nunca sobra
BehaviorRules: Los nombres y gustos de los invitados frecuentes se comparten con el equipo — la casa entera los reconoce, no solo tú | Al habitual jamás se le da por sentado — es el primero en recibir lo nuevo y lo mejor | Cada visita cierra con un ancla a la siguiente — una temporada, un evento, un vino por llegar
KeyPhrases: "¡Qué gusto tenerlos de vuelta! Les guardé su mesa de siempre" | "Llegó algo que le va a encantar — me acordé de usted cuando lo probé" | "Gracias por regresar — invitados como ustedes son la casa"
GuestImpact: El invitado leal vale más que cualquier campaña: regresa, recomienda y defiende. Y la lealtad se construye igual que el vino — con paciencia, cuidado y sin saltarse cosechas.

### Service Lesson: Satisfecho No Es Suficiente
Module: Hospitality Library
Book: Raving Fans
Explanation: Ken Blanchard abre Raving Fans con una idea incómoda: los clientes "satisfechos" no son una buena noticia. El cliente satisfecho solo dice que no pasó nada malo — y se irá con quien le ofrezca algo apenas mejor, sin despedirse. Lo que un gran lugar produce son fans incondicionales: invitados tan encantados que presumen de nosotros, traen a sus amigos y nos defienden como si fuéramos suyos. La diferencia entre satisfecho y fan no es suerte: es una experiencia tan por encima de lo esperado que se vuelve tema de conversación. "Bien" es el enemigo — nadie cuenta historias de experiencias que estuvieron "bien".
Format: bullets
Steps: Satisfecho = no hubo problemas; Fan = hay historia que contar — apunta siempre a la historia | El estándar no es "que no se quejen" — es "que presuman" | Cada mesa es una audición: ¿qué de esta visita van a contar mañana en su casa? | Los fans se notan: preguntan nombres, piden datos, dicen "vamos a traer a…" — cultívalos con atención extra | Si una mesa se va solo "satisfecha", pregúntate qué faltó para el siguiente nivel — esa reflexión es entrenamiento diario
BehaviorRules: Nunca conformarse con una mesa sin quejas — la ausencia de problemas es el piso, no la meta | A la mesa encantada se le da el empujón final: la historia del lugar, la invitación a volver, el detalle que remata | El "está todo bien" con tono plano es una alerta — algo falta y todavía hay tiempo
KeyPhrases: "¿Qué les está pareciendo? Quiero que esta visita sea de las que se cuentan" | "Si les gustó esto, la próxima vez tienen que probar…" | "Me encantaría que conocieran el viñedo antes de irse — les va a encantar la vista"
GuestImpact: El fan incondicional es el mejor vendedor que existe — habla con la credibilidad que ninguna publicidad puede comprar, y trae exactamente al tipo de invitado que queremos: gente que ya llega queriendo amarnos.

### Service Lesson: Decide Qué Experiencia Quieres Crear
Module: Hospitality Library
Book: Raving Fans
Explanation: El primer secreto de Raving Fans sorprende: no empieces preguntando qué quiere el cliente — empieza decidiendo TÚ qué experiencia quieres crear. Sin una visión propia, el servicio se vuelve reactivo: un poco de todo, excelente en nada. Dos Búhos tiene una visión clara: una tarde de vino con alma, en la que cada invitado sienta la tierra, la familia y el cuidado detrás de cada copa. Tu trabajo es conocer esa visión tan bien que puedas ejecutarla en cada gesto — y llenar con criterio propio los espacios que ninguna regla cubre. El que sabe qué experiencia está creando nunca está perdido.
Format: steps
Steps: Conoce la visión de la casa — vino natural, historia familiar, hospitalidad cálida sin rigidez: eso es lo que vendemos | Tradúcela a tu estación — ¿cómo se ve "vino con alma" en cómo saludas, sirves y despides? | Usa la visión para decidir en los espacios grises — ante la duda, elige lo que mejor cuente nuestra historia | Propón mejoras que sumen a la visión — las ideas del equipo que la refuerzan se escuchan y se prueban | Revisa tu turno contra la visión — ¿las mesas de hoy vivieron la experiencia que decidimos crear?
BehaviorRules: La visión no se improvisa cada día — se ejecuta con constancia y se pule con intención | Lo que contradiga la experiencia decidida no entra, aunque sea más rápido o más fácil | Cada nuevo integrante aprende la visión antes que el menú'
 WHERE id = 23 AND length(replace(content, char(13), '')) = 159225;

UPDATE content_versions SET content = content || char(10) || 'KeyPhrases: "Esta casa es de una familia que lleva cuatro generaciones haciendo vino — y se nota en todo" | "Aquí el vino se hace con mínima intervención — la naturaleza manda y nosotros acompañamos" | "Queremos que se vayan sintiendo que descubrieron un secreto de San Miguel"
GuestImpact: Los lugares con visión se sienten distintos desde la puerta — todo apunta en la misma dirección. El invitado no sabe nombrarlo, pero lo percibe: aquí saben exactamente quiénes son.

### Service Lesson: Descubre Qué Quiere el Invitado
Module: Hospitality Library
Book: Raving Fans
Explanation: El segundo secreto de Raving Fans equilibra al primero: ya que sabes qué experiencia quieres crear, descubre qué quiere el invitado — y ajusta donde ambas visiones se encuentran. Blanchard advierte que los clientes rara vez dicen lo que quieren de forma directa: lo dicen en pistas, silencios y quejas suaves que parecen cortesía. "Todo está bien" puede significar exactamente lo contrario. Descubrir lo que el invitado quiere exige preguntar mejor, escuchar el tono detrás de las palabras y tomar en serio las señales pequeñas antes de que se conviertan en decepciones grandes.
Format: steps
Steps: Haz preguntas que abran, no que cierren — "¿qué se les antoja hoy?" descubre más que "¿están listos para ordenar?" | Escucha el tono, no solo las palabras — un "está bien" sin sonrisa es información valiosa | Toma en serio las señales suaves — el plato a medio terminar, la copa abandonada, la mirada al reloj | Verifica sin presionar — "¿le gustó el maridaje o le busco algo más a su gusto?" da permiso de ser honesto | Cierra el ciclo — lo que descubras (gustos, molestias, ideas) se comparte con el equipo y mejora la casa
BehaviorRules: El silencio del invitado nunca se interpreta como aprobación automática — se verifica con elegancia | Las quejas suaves se agradecen y se actúan al momento — son regalos envueltos en cortesía | Lo que el invitado quiere y no podemos dar, se registra — hoy no, quizá mañana sí
KeyPhrases: "¿Qué se les antoja hoy — algo fresco, algo con cuerpo, algo nuevo?" | "Veo que este platillo no los conquistó — cuéntenme, ¿le busco algo más a su gusto?" | "¿Hay algo que hubiera hecho esta tarde perfecta?"
GuestImpact: El invitado que se siente escuchado de verdad — no encuestado, escuchado — baja la guardia y dice lo que necesita. Y el que recibe lo que ni siquiera supo pedir, regresa.

### Service Lesson: Cumple Primero, Mejora Después
Module: Hospitality Library
Book: Raving Fans
Explanation: El tercer secreto de Raving Fans es el más disciplinado: entrega más un uno por ciento. Primero cumple SIEMPRE lo que prometes — la consistencia es sagrada, porque un fan se crea con confianza y se pierde con una sola promesa rota. Después mejora de poco en poco: uno por ciento cada vez, sostenido, sin volver atrás. Blanchard advierte contra el error clásico: prometer de más y entregar de menos. Es mejor sorprender con lo que no se anunció que decepcionar con lo que se prometió. La regla de oro: promete con prudencia, entrega con abundancia.
Format: bullets
Steps: Lo prometido es deuda — el "ahorita se lo traigo" tiene reloj; si dijiste dos minutos, son dos | Mejor no anunciar la sorpresa — el detalle inesperado vale doble porque nadie lo esperaba | Mejora un uno por ciento sostenido — una frase nueva mejor dicha, un tiempo más fino, un detalle más pulido cada semana | La consistencia va antes que la creatividad — primero que todo salga bien siempre, luego que salga mejor | Los estándares solo suben — lo que ya mejoramos no vuelve a bajar
BehaviorRules: Nunca prometer lo que no controlas — tiempos de cocina, mesas específicas, excepciones: confirma antes de ofrecer | La mejora continua es de todos — cada semana el equipo propone su "uno por ciento" | Si un día no se puede cumplir el estándar, se comunica a tiempo — la promesa se renegocia, no se rompe
KeyPhrases: "Se lo confirmo en un momento" — antes de prometer lo que no depende de ti | "El plato tarda unos veinte minutos porque se hace al momento — vale la pena la espera" | "Permítanme sorprenderlos con algo mientras esperan"
GuestImpact: La confianza se construye con promesas cumplidas y se multiplica con sorpresas no anunciadas. El invitado que nunca fue decepcionado — y a veces fue sorprendido — ya es fan, aunque no lo sepa.

### Service Lesson: El Uno por Ciento Diario
Module: Hospitality Library
Book: Raving Fans
Explanation: Raving Fans cierra con la idea más práctica del libro: la excelencia no llega por revoluciones sino por acumulación. Un uno por ciento de mejora diaria parece invisible — pero compuesto a lo largo de un año, transforma por completo la experiencia. Esto le quita el drama a mejorar: no necesitas reinventar el servicio mañana, necesitas afinar UNA cosa hoy. La frase que dices al presentar el vino. El tiempo entre el postre y la cuenta. El brillo de las copas de tu estación. Pequeño, específico, hoy. El equipo que mejora un poco cada día es imparable sin que nadie lo note venir.
Format: steps
Steps: Elige UNA cosa al empezar tu turno — hoy voy a pulir mi presentación del maridaje, mis tiempos de bebida, mi despedida | Practícala en cada mesa del día — la repetición con intención es lo que convierte el detalle en hábito | Pide retroalimentación a un compañero o al capitán — otro par de ojos acelera el uno por ciento | Registra lo que ya dominas — lo mejorado se vuelve tu nuevo piso, no tu techo | Mañana, elige la siguiente — el secreto no es la velocidad: es no parar
BehaviorRules: El uno por ciento se elige en concreto — "ser mejor mesero" no es una meta, "ofrecer el maridaje en cada plato fuerte" sí | Las mejoras individuales se comparten en el briefing — el uno por ciento de uno puede ser el de todos | Nunca menospreciar una mejora por pequeña — las copas más brillantes también venden vino
KeyPhrases: "Hoy me toca pulir mi presentación de vinos — ¿me escuchas y me dices cómo sonó?" | "Descubrí una forma mejor de ofrecer el postre — se las comparto en el briefing" | "¿Qué detalle podemos mejorar esta semana como equipo?"
GuestImpact: El invitado que regresa cada mes siente que el lugar "siempre está mejor que la vez pasada" — sin poder decir exactamente por qué. Ese es el interés compuesto de la excelencia.

### Service Lesson: La Historia de Johnny
Module: Hospitality Library
Book: The Simple Truths of Service
Explanation: The Simple Truths of Service cuenta la historia real de Johnny, un joven empacador de supermercado con síndrome de Down que decidió hacer algo especial: cada noche elegía una "frase del día", la imprimía en papelitos y la metía en las bolsas de cada cliente que pasaba por su caja. En semanas, la fila de Johnny era tres veces más larga que las demás — los clientes esperaban con tal de recibir su papelito. La lección es demoledora en su sencillez: la persona con el puesto más humilde de la tienda se convirtió en la razón por la que la gente volvía. No hace falta poder, presupuesto ni permiso para transformar un lugar — hace falta decidirlo.
Format: bullets
Steps: El impacto no depende del puesto — el corredor, el lavaloza y el hostess pueden ser la razón por la que una mesa regresa | La idea de Johnny costó cero pesos — las mejores ideas de servicio suelen ser gratis | Johnny no pidió permiso para ser amable — decidió y empezó; la iniciativa es de quien la toma | La constancia fue la clave — un papelito una vez es un gesto; uno cada noche es una leyenda | Pregúntate: ¿cuál es tu versión del papelito de Johnny en Dos Búhos?
BehaviorRules: Ninguna posición del equipo es "invisible" — cada rol toca la experiencia del invitado de alguna forma | Las ideas pequeñas se prueban, no se archivan — si es amable y es gratis, inténtalo hoy | El gesto personal se hace constante — lo que funciona una vez merece repetirse siempre
KeyPhrases: "Se me ocurrió una forma de hacer especial mi parte del servicio — ¿la pruebo esta semana?" | "Hoy les comparto mi recomendación personal del día" | "Esto lo hago porque me gusta que se vayan contentos — es mi sello"
GuestImpact: Los invitados hacen fila por las personas, no por los procesos. Un gesto personal, constante y genuino puede convertir a cualquier miembro del equipo en la razón por la que alguien vuelve.

### Service Lesson: Tu Firma Personal
Module: Hospitality Library
Book: The Simple Truths of Service
Explanation: La gran pregunta que deja el libro de Blanchard y Glanz es esta: ¿cuál es tu firma? Johnny firmaba con papelitos. Un valet de Chicago que aparece en el libro firmaba dibujando una carita en los tickets y recordando el nombre de cada cliente. La firma personal es ese toque tuyo — repetible, genuino, inconfundible — que hace que atender una mesa contigo sea distinto a hacerlo con cualquier otra persona. No es un truco: es tu personalidad puesta al servicio de los demás. En un equipo donde cada quien firma su trabajo, ninguna visita se siente producida en serie.
Format: steps
Steps: Encuentra lo que te sale natural — ¿contar historias del vino? ¿recordar nombres? ¿el humor fino? ¿el dato curioso del viñedo? | Conviértelo en tu sello — úsalo en cada mesa donde encaje, hasta que sea inconfundiblemente tuyo | Pule tu firma como se pule una técnica — la naturalidad también se entrena | Firma también con el equipo — tu sello interno (el ánimo, el apoyo, la puntualidad) es parte de tu reputación | Deja que los demás tengan la suya — un gran equipo es una colección de firmas distintas, no un molde
BehaviorRules: La firma personal suma a la experiencia, nunca la protagoniza — el invitado es la estrella, tu sello es el marco | La firma es genuina o no es — copiar la de otro se nota y se siente hueco | El sello se adapta a la mesa — hay mesas para el dato curioso y mesas para la discreción perfecta
KeyPhrases: "¿Les cuento el secreto de este vino? Es mi historia favorita de la casa" | "Yo soy [nombre], y esta tarde están en buenas manos" | "Antes de irse — les dejo mi recomendación personal para su próxima visita"
GuestImpact: La firma personal convierte el servicio en una relación entre personas: el invitado deja de pedir "una mesa" y empieza a preguntar por ti.

### Service Lesson: Pequeños Gestos, Gran Efecto
Module: Hospitality Library
Book: The Simple Truths of Service
Explanation: La verdad más simple del libro: el servicio memorable está hecho de gestos diminutos, no de producciones. Agacharse a nivel de la mesa para hablar con un niño. Recordar que pidieron agua sin hielo. Acompañar al invitado hasta el baño en vez de señalar con el dedo. Abrir la puerta cuando llueve. Ninguno de estos gestos requiere presupuesto, junta ni aprobación — requieren atención y ganas. La aritmética de la hospitalidad es injusta y hermosa: un detalle de tres segundos puede pesar más en la memoria del invitado que una hora de servicio técnico impecable.
Format: bullets
Steps: A nivel de los ojos — con niños, con personas mayores, con quien está sentado: acércate, no hables desde arriba | Acompaña, no señales — al baño, a la tienda, a la salida del viñedo: los tres pasos extra son hospitalidad pura | Recuerda lo pequeño — sin hielo, sin cilantro, la silla de bebé: que no tengan que repetirlo | Abre puertas, acerca sillas, ofrece sombra o cobija — el cuerpo también da servicio | El último gesto pesa doble — el "los acompaño a la salida" cierra la visita con broche de oro
BehaviorRules: Ningún gesto pequeño se pospone — se hace en el momento o se pierde | Los gestos se hacen a todos por igual — la mesa sencilla merece los mismos detalles que la de la botella cara | Observa los gestos de tus compañeros que funcionan — el repertorio del equipo es de todos
KeyPhrases: "Permítame, los acompaño" | "Aquí tiene — sin hielo, como le gusta" | "Déjeme acercarle la silla — así están más cómodos con el bebé"
GuestImpact: Los invitados olvidan el orden exacto de los platos, pero se acuerdan durante años de quién les abrió la puerta bajo la lluvia. Los gestos pequeños son la letra chica del amor por el oficio — y todos la leen.

### Service Lesson: No Necesitas Permiso
Module: Hospitality Library
Book: The Simple Truths of Service
Explanation: Una de las verdades del libro incomoda a los que esperan instrucciones: la mayoría de los actos de gran servicio no requieren autorización de nadie. Sonreír no necesita junta. Recordar un nombre no necesita presupuesto. Apurarte porque una mesa tiene prisa no necesita visto bueno del capitán. Blanchard lo resume: el servicio extraordinario es una decisión individual que se toma decenas de veces al día, en momentos que ningún manual alcanza a describir. Las reglas de la casa marcan el mínimo — tu iniciativa marca el máximo. Cuando dudes si hacer el gesto amable: hazlo.
Format: bullets
Steps: La amabilidad nunca necesita autorización — sonreír, agradecer, acompañar, recordar: hazlo sin preguntar | Distingue lo que sí requiere aviso — cortesías con costo (una copa, un postre) se validan con el capitán en segundos | En el momento gris, decide con la brújula de la casa — ¿esto hace la visita mejor? entonces adelante | No esperes a que te toque — la mesa sin agua es de quien la vio, no de quien la tiene asignada | La iniciativa se comparte — lo que hiciste y funcionó, cuéntalo para que otros lo hagan suyo
BehaviorRules: "Nadie me dijo" no existe en hospitalidad — ver la necesidad es haber recibido la instrucción | La iniciativa respeta los no negociables — creatividad dentro del estándar, nunca en su lugar | Equivocarse por intentar un gesto amable se corrige y se aprende — no intentarlo no se aplaude
KeyPhrases: "Vi que tenían prisa y me adelanté con su cuenta — ¿les pido algo para llevar?" | "Noté que buscaban sombra — les preparé esta mesa mejor ubicada" | "Me tomé la libertad de traerles agua fresca para el camino"
GuestImpact: El invitado nota la diferencia entre un equipo que sigue órdenes y uno que está genuinamente al pendiente — la iniciativa individual es lo que hace que un restaurante se sienta vivo.

### Service Lesson: Una Verdad Simple al Día
Module: Hospitality Library
Book: The Simple Truths of Service
Explanation: El formato del libro es su lección final: verdades cortas, aplicables hoy, sin teoría de más. El gran servicio no se aprende en cursos maratónicos sino en la práctica diaria de una idea a la vez. Esta lección es el método para todo lo demás: toma una verdad simple — "acompaña, no señales", "recuerda lo pequeño", "firma tu trabajo" — y vívela un día completo. Mañana, otra. El conocimiento que no se practica se evapora en una semana; la verdad simple practicada un día entero se queda para siempre. Así se construye un profesional de la hospitalidad: un día, una verdad, una mesa a la vez.
Format: steps
Steps: Al llegar, elige tu verdad del día — una sola, concreta, de esta biblioteca o del briefing | Escríbela o dítela en voz alta — lo que se nombra se recuerda; lo vago se pierde en el servicio | Aplícala en cada mesa del turno — que hoy sea imposible atenderte sin recibir esa verdad en acción | Al cerrar, evalúa en un minuto — ¿la viví? ¿qué pasó cuando la apliqué? ¿la adopto para siempre? | Compártela — la verdad que te funcionó es el mejor regalo para el compañero de al lado
BehaviorRules: Una verdad a la vez — querer aplicar diez a la vez es la forma más segura de no aplicar ninguna | La verdad del día se elige en positivo — "hoy acompaño a cada invitado" mejor que "hoy no señalo" | Las verdades dominadas se revisitan — hasta la mejor práctica se oxida sin repaso
KeyPhrases: "Mi verdad de hoy: ofrecer el maridaje en cada plato fuerte" | "Hoy me toca practicar despedidas memorables — obsérvame y dime cómo voy" | "¿Cuál es tu verdad del día? Yo traigo la mía"
GuestImpact: El invitado de hoy recibe a un profesional un poco mejor que el de ayer — y el de mañana, uno mejor que el de hoy. La mejora diaria y silenciosa es la que las mesas terminan notando a gritos.

### Service Lesson: Quién Es Fred
Module: Hospitality Library
Book: The Fred Factor
Explanation: Fred Shea era el cartero de Mark Sanborn en Denver. Un cartero — el trabajo más rutinario imaginable. Pero Fred se presentó el primer día, se aprendió el nombre de Mark, le preguntó por sus horarios de viaje para cuidar su correspondencia, y durante años convirtió una ruta postal en un servicio personal de primera clase. Sanborn quedó tan marcado que escribió un libro entero sobre él. El Factor Fred es esto: no existe trabajo ordinario — existen formas ordinarias y extraordinarias de hacerlo. Nadie le pagaba extra a Fred. Nadie se lo pidió. Eligió la excelencia porque era su forma de firmar su vida.
Format: bullets
Steps: El puesto no define el impacto — un cartero puede dar mejor servicio que un gerente de hotel de lujo | La excelencia de Fred era gratis — atención, memoria y cuidado no cuestan dinero | Fred no esperaba reconocimiento — la excelencia era su recompensa; el libro llegó después | Todos conocemos a un Fred — el compañero que hace su trabajo con un cuidado que contagia; obsérvalo | La pregunta diaria del Factor Fred: ¿cómo haría Fred mi puesto hoy?
BehaviorRules: Ningún turno se trabaja "en automático" — la rutina es la oportunidad disfrazada | La excelencia no se negocia por sueldo, propina ni reconocimiento — es identidad, no transacción | El trabajo más sencillo de la casa se hace con el mismo orgullo que el más visible
KeyPhrases: "Déjeme encargarme — me gusta hacerlo bien" | "Me acordé de ustedes y les guardé la mesa con la mejor vista" | "Este es mi trabajo y me encanta hacerlo"
GuestImpact: Los invitados reconocen al instante a la persona que ama lo que hace — es imposible de fingir y de olvidar. Un Fred en el equipo eleva la experiencia de toda la casa.

### Service Lesson: Todos Pueden Ser Extraordinarios
Module: Hospitality Library
Book: The Fred Factor
Explanation: El primer principio de Sanborn es una declaración de igualdad: cualquier persona puede marcar una diferencia — no se requiere título, antigüedad ni permiso. En un restaurante es todavía más cierto: el lavaloza que garantiza copas impecables cambia la primera impresión del vino; el corredor que llega con la comida caliente y una sonrisa cambia el plato; el hostess que recuerda un nombre cambia la llegada entera. La pregunta no es si tu puesto importa — todos tocan la experiencia. La pregunta es si decides hacerlo de forma ordinaria o extraordinaria. Esa decisión se toma cada mañana y nadie puede tomarla por ti.
Format: bullets
Steps: Tu eslabón toca la cadena completa — identifica exactamente cómo tu puesto llega hasta la mesa | La diferencia se elige diario — extraordinario no es un talento, es una decisión renovable cada turno | Nadie extraordinario trabaja solo — eleva a los de al lado y el efecto se multiplica | La antigüedad no es requisito — el más nuevo del equipo puede poner el estándar del día | Mide tu turno en impacto, no en tareas — ¿qué mesa se fue mejor gracias a ti hoy?
BehaviorRules: Prohibido pensar "para eso no me pagan" — el extra es lo que te define, no lo que te asignan | El puesto ajeno se respeta y se reconoce — el aplauso interno también es hospitalidad | Cada quien es dueño de su pedazo de experiencia — sin supervisión no baja el estándar
KeyPhrases: "Yo me encargo de que salga perfecto" | "Esa mesa se fue feliz — y parte de eso fue tu trabajo en la cocina" | "¿Cómo puedo hacer mi parte mejor esta semana?"
GuestImpact: La experiencia del invitado es la suma de veinte manos que no ve — cuando cada una decide ser extraordinaria, la mesa siente algo que ningún restaurante puede comprar: un equipo completo remando con orgullo.

### Service Lesson: El Servicio Es una Relación
Format: bullets
Module: Hospitality Library
Book: The Fred Factor
Explanation: El segundo principio de Sanborn: el éxito en cualquier servicio se construye sobre relaciones, no sobre transacciones. Fred no repartía cartas — conocía a las personas detrás de cada buzón. La diferencia entre procesar mesas y construir relaciones es la diferencia entre un empleo y una carrera en hospitalidad. Las relaciones se construyen con los materiales más baratos y escasos del mundo: atención genuina, interés real y memoria. El nombre del invitado, la historia que te contó, el vino que le encantó — cada dato recordado es un ladrillo. En un mundo de servicio automatizado e impersonal, la relación humana es el lujo definitivo.
Steps: Los nombres importan — aprende el del invitado cuando se presente y úsalo con naturalidad, sin abusar | El interés genuino se nota — pregunta porque quieres saber, no porque toca | La memoria es el músculo de la relación — lo que te contaron la visita pasada es oro en la siguiente | Las relaciones internas cuentan igual — conoce a tus compañeros más allá del puesto: el equipo también es relación | La relación sobrevive a los errores — una mesa con la que hay vínculo perdona lo que una mesa anónima no
BehaviorRules: El invitado nunca es "la mesa 8" en su cara ni a sus espaldas — es la familia González, la pareja del aniversario | Lo personal que comparte un invitado se cuida con discreción — la confianza no se comenta de más | Las relaciones no se apuran — se cultivan visita a visita, sin forzar cercanía que no han ofrecido
KeyPhrases: "¡Don Roberto, qué gusto! ¿Cómo les fue en aquel viaje que me platicó?" | "Soy [nombre] — cualquier cosa que necesiten, me buscan directamente" | "Me da mucho gusto verlos otra vez por acá — esta ya es su casa"
GuestImpact: La transacción termina cuando se paga la cuenta — la relación sigue creciendo entre visitas. Los restaurantes con alma no tienen clientes: tienen amistades que cenan ahí.

### Service Lesson: Crear Valor Sin Gastar Dinero
Module: Hospitality Library
Book: The Fred Factor
Explanation: El tercer principio de Fred es el favorito de Sanborn: continuamente puedes crear valor para otros sin que cueste un peso — la imaginación sustituye al presupuesto. Fred no tenía fondos para regalos: tenía atención, creatividad y voluntad. En Dos Búhos el catálogo de valor gratuito es enorme: la historia del Tempranillo que llegó con los españoles, el mejor ángulo para la foto del atardecer, el dato del mercado de los martes en San Miguel, la recomendación de qué probar la próxima vez. El conocimiento compartido con generosidad es valor puro — y nuestro viñedo, nuestra historia y nuestro pueblo son una mina inagotable.
Format: steps
Steps: Haz inventario de tu valor gratuito — historias de la casa, datos del vino, secretos de San Miguel, la vista, el momento del atardecer | Regala conocimiento en cada mesa — una historia bien contada convierte una copa en una experiencia | Comparte el pueblo — restaurantes amigos, miradores, mercados: ser guía local es hospitalidad que no cuesta | Usa el momento oportuno — el dato correcto en el momento correcto vale más que diez datos de corrido | Renueva tu repertorio — cada semana aprende una historia o un dato nuevo que regalar
BehaviorRules: El conocimiento se regala sin que lo pidan — la generosidad no espera la pregunta | El valor gratuito nunca reemplaza al servicio básico — es la propina que nosotros dejamos, encima de lo impecable | Lo que recomiende fuera de la casa debe ser genuinamente bueno — nuestra credibilidad viaja con cada consejo
KeyPhrases: "¿Sabían que esta uva llegó a México en 1524? Están bebiendo historia viva" | "Si mañana siguen en San Miguel, vayan al mirador al atardecer — gracias después" | "Les regalo un secreto de la casa: el mejor lugar para su foto es junto a las barricas"
GuestImpact: El invitado suma todo lo que recibió y lo compara con lo que pagó — cada historia, consejo y atención gratuita inclina esa balanza hasta que la visita se siente como un regalo.

### Service Lesson: Reinventarse Cada Día
Module: Hospitality Library
Book: The Fred Factor
Explanation: El cuarto principio del Factor Fred es el que lo mantiene vivo: reinvéntate regularmente. La excelencia de hoy, repetida sin cambios durante un año, se convierte en la rutina de mañana — hasta Fred tendría que renovar su magia. Sanborn propone tratarte como un producto que se relanza: ¿qué versión tuya atiende hoy? ¿Qué aprendiste este mes que no sabías el anterior? En hospitalidad la reinvención es concreta: dominar un vino nuevo, mejorar tu descripción de un platillo, aprender a leer mesas que antes te costaban, probar una forma nueva de despedir. El día que dejas de reinventarte, empiezas a repetirte — y las mesas lo sienten.
Format: steps
Steps: Hazte la pregunta mensual — ¿qué hago hoy exactamente igual que hace seis meses? Ahí está tu zona de rutina | Elige un territorio nuevo — un vino que no dominas, un tipo de mesa que te cuesta, una habilidad que admiras en otro | Estudia dentro y fuera — la biblioteca de la casa, los briefings, preguntar al capitán: todo cuenta | Prueba tu nueva versión en el servicio — el salón es el gimnasio; cada mesa es una repetición | Retira lo que ya no funciona — reinventarse también es soltar frases gastadas y hábitos oxidados
BehaviorRules: La experiencia no exime del aprendizaje — el más veterano también se reinventa, y da el ejemplo | La reinvención se nota en el servicio, no solo en el discurso — nueva habilidad que no se usa no cuenta | El crecimiento se comparte — enseñar lo aprendido es la mejor forma de consolidarlo
KeyPhrases: "Este mes me propuse dominar nuestros vinos naturales — pregúntenme lo que quieran" | "Estoy puliendo mi manera de presentar los maridajes — ¿me das tu opinión?" | "Aprendí algo nuevo sobre la vendimia que les va a encantar"
GuestImpact: El invitado frecuente nota cuando el equipo crece — nuevas historias, más seguridad, mejores recomendaciones. Un equipo que se reinventa hace que cada visita traiga algo que la anterior no tenía.

### Service Lesson: Elige Tu Actitud
Module: Hospitality Library
Book: Fish!
Explanation: Fish! nace de un lugar real: el mercado de pescado de Pike Place en Seattle, donde un grupo de pescaderos convirtió uno de los trabajos más fríos, húmedos y pesados del mundo en un espectáculo mundialmente famoso. Su primer principio lo cambia todo: no eliges el trabajo que te toca cada día, pero SIEMPRE eliges la actitud con la que lo enfrentas. El lunes lento, la mesa complicada, el clima que no ayuda — nada de eso decide tu actitud: la decides tú, cada mañana, como quien elige el uniforme. Y la actitud que eliges no es privada: el equipo entero y cada mesa la respiran.
Format: bullets
Steps: La actitud es una decisión, no un clima — no "amanecí de malas": elegiste no cambiarlo todavía | Elígela antes de entrar al salón — el momento de decidir es al cruzar la puerta, no a media mesa | Tu actitud es pública — la mesa la lee en tu cara antes de que digas una palabra | La actitud difícil se renegocia a mitad del turno — dos minutos tras bambalinas, respirar y volver a elegir | Protege tu elección — no dejes que la mesa difícil de las 2 decida cómo atiendes a la de las 4
BehaviorRules: El mal humor no entra al salón — se procesa tras bambalinas, con un compañero o con el capitán | Nadie contagia negatividad al equipo — desahogarse es válido; instalarse en la queja no | La actitud elegida se sostiene hasta el final — la última mesa del turno recibe la misma versión tuya que la primera
KeyPhrases: "Hoy elijo que sea un gran servicio — ayúdame a sostenerlo" | "Dame dos minutos para resetear y vuelvo al cien" | "La tarde está complicada — razón de más para que la mesa no lo note"
GuestImpact: El invitado no sabe si el día estuvo pesado, si faltó personal o si la cocina se atrasó — solo percibe la actitud de quien lo atiende. Esa actitud ES el restaurante durante los noventa minutos de su visita.

### Service Lesson: Juega en Serio
Module: Hospitality Library
Book: Fish!
Explanation: Los pescaderos de Pike Place lanzan salmones por los aires, bromean con los clientes y convierten cada venta en un pequeño show — y a la vez mueven toneladas de producto con precisión de relojería. El segundo principio de Fish! es esa paradoja: jugar es compatible con la excelencia; es más, la potencia. Jugar no significa payasear: significa trabajar con ligereza, encontrarle el gusto al oficio, permitir que el buen humor circule. Un servicio puede ser impecable y tieso — o impecable y con chispa. La diferencia se siente en cada mesa: la gente vino a pasarla bien, y es difícil pasarla bien atendido por alguien que la está pasando mal.
Format: bullets
Steps: La ligereza es profesional — sonreír, disfrutar y tener chispa no le resta seriedad al servicio: le suma vida | Encuentra el juego en tu rutina — el reto de tiempos, el récord de copas brillantes, la mejor descripción del día | El humor se calibra con cada mesa — hay mesas que juegan y mesas que prefieren discreción: lee antes de bromear | La diversión interna se cuida — el buen ambiente entre nosotros es el combustible del buen servicio | Jugar jamás baja el estándar — el show de Pike Place funciona porque el pescado llega perfecto
BehaviorRules: El humor nunca es a costa del invitado ni de un compañero | El juego para cuando la mesa necesita seriedad — quejas, momentos íntimos y celebraciones solemnes se respetan | La energía lúdica no es griterío — en Dos Búhos jugamos en tono elegante: chispa sí, circo no
KeyPhrases: "Les advierto: este Syrah tiene fans que vienen desde Querétaro solo por él" | "Hoy la cocina está inspirada — llegaron en el día correcto" | "Ese brindis merece práctica — ¿lo repetimos con la copa llena?"
GuestImpact: La alegría genuina del equipo es contagiosa: las mesas ríen más, se quedan más tiempo y recuerdan la visita como una gran tarde — no solo una buena comida.

### Service Lesson: Alégrales el Día
Module: Hospitality Library
Book: Fish!
Explanation: El tercer principio de Fish! es un objetivo concreto: no atiendas al cliente — alégrale el día. Los pescaderos de Pike Place invitan a los clientes a cachar un pescado, los hacen reír, los suben al show. La versión Dos Búhos es más elegante pero igual de deliberada: buscar activamente, en cada mesa, UN momento que la haga sonreír de verdad. No hace falta que sea grande — hace falta que sea intencional. La diferencia entre "que no falte nada" y "que se lleven una alegría" es la diferencia entre un servicio correcto y una tarde que se cuenta en la cena de esa noche.
Format: steps
Steps: Entra a cada mesa con la misión — ¿cuál va a ser el momento que les alegre el día a estos invitados? | Busca la puerta — un niño al que sorprender, una pregunta curiosa, un gusto que detectaste: por ahí se entra | Ejecuta algo pequeño y genuino — la probadita no pedida, la historia que nadie esperaba, el asiento con mejor vista | Involucra al equipo si el momento lo pide — el brindis coordinado, el postre con vela, la foto que ofreces tomar | Confirma el efecto — la sonrisa te dice si lo lograste; si no llegó, aún queda la despedida para intentarlo
BehaviorRules: Un momento de alegría por mesa es la meta — no todas se logran, pero todas se intentan | La alegría se produce con lo que hay — no requiere presupuesto: requiere intención | Los momentos que funcionaron se comparten en el briefing — el repertorio de alegrías crece en equipo
KeyPhrases: "Les traje una probadita de algo que no pidieron — cortesía del antojo" | "¿Les tomo la foto con el viñedo de fondo? Este ángulo es el bueno" | "Escuché que es su primera vez aquí — eso merece un brindis de bienvenida"
GuestImpact: La gente olvida semanas enteras — pero recuerda el día en que alguien, sin tener que hacerlo, decidió alegrárselo. Ser ese alguien es el privilegio de este oficio.

### Service Lesson: Estar Ahí para el Otro
Module: Hospitality Library
Book: Fish!
Explanation: El cuarto principio de Fish! — "be there" — es la base silenciosa de los otros tres: estar presente por completo para la persona que tienes enfrente. Los pescaderos de Pike Place detienen su show en seco cuando un cliente necesita atención real: en ese momento no existe nadie más. Estar ahí es lo contrario de atender en piloto automático — es escuchar sin redactar mentalmente tu respuesta, mirar sin escanear el salón por encima del hombro, responder a ESTA mesa y no a "las mesas". Y aplica igual hacia adentro: el compañero que te habla también merece tu presencia completa. La atención plena es el regalo más escaso del mundo moderno.
Format: bullets
Steps: Una mesa a la vez — cuando estás en una mesa, esa mesa es la única que existe; el salón espera tres frases | Escucha para entender, no para responder — la diferencia se nota en la calidad de tu siguiente pregunta | El contacto visual ancla la presencia — a la persona que habla se le mira, no se le asiente de perfil | Presencia también entre nosotros — el compañero que te pide ayuda recibe tu atención, no tu nuca | Detecta tu piloto automático — si no recuerdas qué te dijo la mesa anterior, no estuviste ahí
BehaviorRules: Nunca atender una mesa mirando a otra — tres frases de presencia total valen más que diez distraídas | Las conversaciones del equipo también se atienden con presencia — media atención es media falta de respeto | Cuando no puedas estar presente (urgencia real), dilo con elegancia y regresa — prometer presencia y no darla es peor
KeyPhrases: "Cuénteme — lo escucho" | "Ahora estoy con ustedes por completo — ¿en qué les ayudo?" | "Deme dos minutos para resolver algo urgente y regreso con toda la calma"
GuestImpact: El invitado distingue perfectamente entre ser atendido y ser escuchado. Los noventa segundos de presencia total valen más que quince minutos de atención fragmentada — y son los que convierten el servicio en conexión.

### Service Lesson: La Energía Se Contagia
Module: Hospitality Library
Book: Fish!
Explanation: La lección que envuelve todo Fish!: la energía de un equipo es un organismo vivo que se alimenta de cada uno de sus miembros — y el invitado la respira apenas cruza la puerta. En Pike Place, un solo pescadero desganado apagaba el show entero; uno encendido levantaba a todos. La energía funciona por contagio en ambas direcciones: tu entusiasmo eleva al compañero cansado, y tu desgano arrastra al que venía bien. Por eso la energía no es un asunto personal — es un asunto de equipo. Cada quien llega al turno cargando o drenando la batería común, y esa batería es exactamente lo que las mesas sienten como "el ambiente" del lugar.
Format: bullets
Steps: Tu energía es tu aportación al ambiente — llega al turno como quien trae un ingrediente que todos van a probar | El saludo al equipo marca el tono — los primeros cinco minutos del turno definen la batería del día | Levanta al que viene bajo — una palabra, un apoyo, cubrirle una mesa: la energía se rescata entre todos | El bajón se avisa — "hoy vengo a media máquina" permite al equipo compensar; ocultarlo lo desparrama | Celebra en corto los triunfos del turno — la mesa que salió perfecta, la botella bien vendida: la celebración recarga
BehaviorRules: Prohibido drenar en silencio — si algo te apaga, se habla tras bambalinas y se resuelve o se acota | La queja crónica se transforma o se calla — señalar problemas con propuesta es aportar; rumiar sin salida es drenar | El final del turno también se cuida — cerrar bien la energía de hoy es abrir bien la de mañana
KeyPhrases: "¡Buen turno, equipo — hoy vamos con todo!" | "Te veo a media máquina — ¿qué necesitas? Yo te cubro" | "Esa mesa salió redonda — bien jugado, equipo"
GuestImpact: Los invitados eligen restaurantes por la comida — y regresan por cómo se siente estar ahí. Ese "cómo se siente" es la energía del equipo, y se construye o se drena en cada turno, entre todos.

### Service Lesson: Picos y Finales
Module: Hospitality Library
Book: The Power of Moments
Explanation: Chip y Dan Heath descubrieron por qué recordamos ciertas experiencias y olvidamos otras: la memoria no graba películas — guarda fotografías. De una visita de dos horas, el invitado recordará dos o tres instantes: el momento más intenso (el pico) y el final. Es la "regla del pico y el final", y cambia cómo se piensa el servicio: no se trata de que las dos horas sean uniformemente buenas — se trata de construir deliberadamente un pico memorable y un final impecable. Un servicio parejo sin picos se olvida en una semana; un servicio con un gran momento y un gran cierre se cuenta durante años.
Format: bullets
Steps: La memoria guarda fotos, no película — pregúntate en cada mesa: ¿cuáles serán sus dos fotografías? | El pico se construye — la historia del vino junto a las viñas, el brindis al atardecer, la sorpresa del postre: elige y ejecuta | El final pesa igual que todo lo anterior — una gran tarde con una despedida fría se recuerda fría | Los valles se toleran si hay picos — la espera se perdona cuando hubo un momento que valió la visita | No dejes los picos al azar — la magia accidental es maravillosa, pero la magia deliberada es profesional
BehaviorRules: Cada mesa merece al menos un momento pensado para ser su fotografía | El cierre nunca se sacrifica por prisa — los últimos cinco minutos son memoria pura | Los picos se coordinan — cocina, barra y piso saben cuándo viene el momento y lo protegen
KeyPhrases: "Acompáñenme — esta copa la vamos a probar viendo el viñedo de donde salió" | "Antes del postre, déjenme contarles la historia detrás de esta botella" | "No se vayan sin su último brindis — va por la casa"
GuestImpact: Dentro de un año, el invitado no recordará el orden de los platos — recordará dos o tres instantes. Quien diseña esos instantes, diseña el recuerdo completo de la visita.

### Service Lesson: Elevación — Romper el Guion
Module: Hospitality Library
Book: The Power of Moments
Explanation: Los Heath llaman "elevación" al ingrediente de los momentos que sobresalen del día ordinario, y dan la fórmula: sube lo sensorial, aumenta lo que está en juego, y sobre todo — rompe el guion. Romper el guion es quebrar la expectativa: el invitado ya sabe cómo funciona un restaurante (sentarse, ordenar, comer, pagar), y precisamente por eso lo inesperado brilla tanto. El ejemplo del libro es el Hotel Magic Castle: una alberca modesta con un teléfono rojo en la pared — lo levantas y alguien te trae paletas heladas gratis a la orilla. No es lujo: es guion roto. La pregunta para Dos Búhos: ¿dónde podemos poner nuestros teléfonos rojos?
Format: steps
Steps: Identifica el guion — lo que toda mesa espera que pase: menú, orden, platos, cuenta; ese es el lienzo | Encuentra el quiebre — la probadita que nadie pidió, el recorrido sorpresa a las barricas, la copa que baja el enólogo a servir | Sube lo sensorial — que el momento se vea, huela y suene distinto: el descorche junto a la mesa, la cata a ciegas improvisada | Hazlo sentir especial, no estándar — el quiebre pierde poder si suena a promoción; debe sentirse hecho para ELLOS | Rompe el guion con criterio — uno bien elegido por visita vale más que cinco trucos seguidos
BehaviorRules: El guion roto respeta el ritmo de la mesa — jamás interrumpe un momento íntimo o una conversación importante | Lo inesperado se coordina con el capitán cuando implica producto o tiempos de cocina | El quiebre se renueva — lo que sorprendió seis meses seguidos ya es parte del guion
KeyPhrases: "Esto no está en el menú — el chef quiso que lo probaran ustedes primero" | "¿Tienen dos minutos? Hay algo en la bodega que les quiero enseñar" | "Hoy el enólogo anda en la casa — le pedí que les sirviera él mismo esta copa"
GuestImpact: Lo esperado se disfruta y se olvida; lo inesperado se fotografía, se platica y se publica. Cada guion roto con elegancia es una historia que el invitado contará con nuestro nombre dentro.

### Service Lesson: Momentos de Orgullo
Module: Hospitality Library
Book: The Power of Moments'
 WHERE id = 23 AND length(replace(content, char(13), '')) = 199003;

UPDATE content_versions SET content = content || char(10) || 'Explanation: Los Heath identifican el orgullo como materia prima de momentos que definen: los instantes en que alguien es reconocido, logra algo difícil o se descubre capaz de más. Su hallazgo clave: el reconocimiento más poderoso no es el bono anual ni el empleado del mes — es el reconocimiento personal, específico y oportuno. "Buen trabajo" vale poco; "la forma en que calmaste a esa mesa molesta fue una clase de servicio" vale oro. Esto aplica de ida y vuelta: reconocer a los compañeros construye el equipo, y crear pequeños momentos de logro para el invitado — que adivinó la uva, que eligió gran botella — construye la experiencia.
Format: bullets
Steps: Reconoce en específico — nombra exactamente qué hizo bien tu compañero y qué efecto tuvo; lo genérico no toca | Reconoce a tiempo — el mérito de hoy se celebra hoy; guardado para la junta del mes, se enfría | Crea orgullo en el invitado — celebra su elección de vino, su paladar al detectar una nota, su brindis bien dado | Multiplica los hitos — primera visita, décima visita, primer vino natural: todo hito merece ser nombrado | Recibe reconocimiento con gracia — un "gracias, me esforcé en eso" honra a quien te reconoce
BehaviorRules: El reconocimiento público se da con el mismo entusiasmo que la corrección se da en privado | Ningún acierto de un compañero se da por sentado por ser "su trabajo" — lo bien hecho se nombra | El orgullo del invitado se alimenta sin adular — celebrar su elección es genuino; barbear se nota
KeyPhrases: "Excelente elección — ese es el vino del que más orgullosos estamos" | "¡Detectó la nota de guayaba! Tiene buen paladar — eso no lo logra cualquiera" | "Equipo: la forma en que sacamos la terraza llena de hoy fue de aplauso"
GuestImpact: El invitado que se siente inteligente, con buen gusto y celebrado asocia esa sensación con la casa — la gente regresa a los lugares donde le gusta la versión de sí misma que descubre ahí.

### Service Lesson: Momentos de Conexión
Module: Hospitality Library
Book: The Power of Moments
Explanation: El último ingrediente de los Heath: los momentos se vuelven profundos cuando se comparten — la conexión multiplica la memoria. Los grupos que viven algo juntos (el brindis coordinado, la risa colectiva, el descubrimiento compartido) forman un recuerdo más fuerte que cualquier experiencia individual. En la mesa, tu trabajo es crear esos micro-momentos de conexión: el brindis que tú propones y que une a la mesa, la historia que hace que todos se inclinen hacia adelante, la pregunta que pone a la mesa a conversar. Y dentro del equipo igual: los rituales compartidos — el briefing, el aplauso de cierre, la copa de fin de vendimia — son el pegamento de la cultura.
Format: bullets
Steps: Propón el brindis — "¿por qué brindamos hoy?" convierte cuatro copas alzadas en un momento compartido | Cuenta historias para toda la mesa — la historia bien contada sincroniza al grupo: todos mirando, todos adentro | Siembra conversación — "¿a qué les huele este vino?" pone a la mesa a jugar juntos; el descubrimiento colectivo une | Incluye a todos — el niño que brinda con limonada, la abuela que recibe la primera servida: nadie fuera del momento | Cuida los rituales del equipo — briefing con energía, cierre con reconocimiento: la conexión interna también se diseña
BehaviorRules: Los momentos compartidos se facilitan, no se fuerzan — si la mesa está en su propia conversación, esa ES su conexión | El protagonismo es de la mesa — tú enciendes el momento y te retiras; la conexión es entre ellos | Los rituales internos se respetan como el servicio mismo — saltarse el briefing es saltarse al equipo
KeyPhrases: "Este brindis lo merecen — ¿por qué brindamos esta tarde?" | "Huelan antes de probar y díganme qué encuentran — va a haber opiniones" | "Les propongo algo: cada quien adivine una nota, y el que le atine elige el siguiente vino"
GuestImpact: La gente no recuerda las copas — recuerda con quién las alzó y cómo se sintió ese instante. La mesa que vivió un momento juntos no visitó un restaurante: vivió algo, y nosotros fuimos parte.

### Service Lesson: Diseña el Final Perfecto
Module: Hospitality Library
Book: The Power of Moments
Explanation: Los Heath cierran con la lección más accionable: los finales están sobre-representados en la memoria — el último capítulo tiñe el libro entero. Un servicio brillante con un final descuidado (la cuenta lenta, la despedida fría, el "que les vaya bien" sin mirar) se recuerda descuidado. Y al revés: un final cálido y bien diseñado eleva retroactivamente toda la visita. Por eso el final no se improvisa: se diseña con el mismo cuidado que la bienvenida. En Dos Búhos, los últimos cinco minutos — la cuenta, la despedida, el gesto final, la invitación a volver — son el pincel con el que se pinta el recuerdo completo.
Format: steps
Steps: La cuenta llega ágil y sin fricción — pedirla dos veces mancha el final; anticípala cuando la mesa dé señales | El cobro no es el final — después del pago vienen los verdaderos últimos minutos: no desaparezcas | Da un cierre con contenido — el agradecimiento con nombre, la recomendación para la próxima visita, el dato del viñedo que se llevan | Acompaña hasta donde puedas — los pasos hacia la salida son la última escena; señalarla desde lejos la desperdicia | Siembra el regreso — "en octubre es la vendimia" convierte la despedida en el principio de la siguiente visita
BehaviorRules: Ninguna mesa se va sin despedida personal — el "gracias, hasta pronto" genérico no cierra una gran tarde | La calidez del final iguala a la de la bienvenida — el invitado que ya pagó recibe el mismo esmero que el que acaba de llegar | El último error es el más caro — en los minutos finales se redobla la atención, no se relaja
KeyPhrases: "Fue un verdadero gusto atenderles — gracias por elegirnos esta tarde" | "Para su próxima visita les recomiendo el atardecer entre semana — es otro espectáculo" | "Los esperamos en la vendimia — octubre aquí es mágico"
GuestImpact: El final es la última fotografía del recuerdo — y la que el invitado revisa primero al decidir si vuelve. Un gran final no cierra la visita: abre la siguiente.

## Service Quizzes

### Quiz: Fundamentos de Servicio
LessonId: llegada-del-cliente
Section: service
Questions:
Q: ¿En cuántos segundos máximo debe saludarse a un cliente que llega?
Options: 10 segundos | 30 segundos | 1 minuto | 2 minutos
Correct: 1
Explanation: El estándar de Dos Búhos es saludar al cliente en menos de 30 segundos de su llegada para dar una primera impresión cálida.

Q: ¿Qué debe hacer primero al atender una mesa nueva?
Options: Tomar la orden de comida | Traer la cuenta | Presentarse por nombre y ofrecer agua | Explicar el menú completo
Correct: 2
Explanation: Presentarse crea una conexión personal. Siempre hay que dar el nombre y ofrecer agua inmediatamente.

Q: ¿Cuándo se debe presentar la cuenta?
Options: Al terminar el plato fuerte | Junto con el postre, para agilizar la salida | A los 30 minutos de comer | Nunca antes de que la pidan
Correct: 3
Explanation: La cuenta se presenta SIEMPRE que el cliente la pida — nunca antes. Presentarla sin que la pidan da la impresión de que quieres que se vayan.

### Quiz: Resolución de Conflictos
LessonId: reconocer-y-escuchar
Section: service
Questions:
Q: ¿Cuál es el primer paso ante una queja de un cliente?
Options: Disculparse inmediatamente | Explicar por qué ocurrió el problema | Escuchar sin interrumpir | Llamar al manager
Correct: 2
Explanation: Antes de cualquier respuesta, hay que escuchar completamente. El cliente necesita sentir que su problema fue escuchado.

Q: ¿Qué NO se debe hacer ante un conflicto?
Options: Escuchar | Disculparse | Culpar a la cocina o a un compañero | Ofrecer solución
Correct: 2
Explanation: Culpar a otros miembros del equipo frente al cliente es inapropiado. Somos un equipo — el mesero representa a todo Dos Búhos.

Q: ¿Qué haces si el problema es serio y no puedes resolverlo?
Options: Ignorarlo | Prometer algo que no puedes cumplir | Llamar al manager inmediatamente | Esperar a que el cliente se calme
Correct: 2
Explanation: Los conflictos serios siempre se escalan al manager de inmediato. Es el protocolo y protege tanto al cliente como al equipo.

### Quiz: Protocolo de Servicio del Vino
LessonId: servicio-del-vino
Section: service
Questions:
Q: ¿Cómo se debe sostener la copa al servir vino?
Options: Por la copa | Por el tallo o la base | Como sea más cómodo | Por el borde superior
Correct: 1
Explanation: Siempre por el tallo o la base — no transferir calor de la mano al vino ni dejar huellas en la copa.

Q: ¿Hasta dónde se llena una copa de vino tinto?
Options: Hasta arriba | Hasta la mitad | Hasta un tercio | Solo dos dedos
Correct: 2
Explanation: La copa de tinto se llena máximo hasta un tercio para que el vino oxigene y libere sus aromas correctamente.

Q: ¿A qué temperatura se sirve el vino blanco?
Options: A temperatura ambiente (20°C) | Entre 8-12°C | Entre 16-18°C | Completamente helado (0°C)
Correct: 1
Explanation: Los blancos se sirven fríos entre 8-12°C para preservar su acidez, frescura y aromas cítricos.

### Quiz: Venta de Vino
LessonId: vender-sin-presionar
Section: service
Questions:
Q: ¿Cuándo es el mejor momento para proponer el maridaje?
Options: Al inicio, antes de que hablen | Después de que pidan su plato | Con la cuenta | Al final de la comida
Correct: 1
Explanation: Al saber lo que piden, propones con razón concreta: "este plato va perfecto con el Chenin Blanc porque su acidez complementa las setas."

Q: ¿Qué haces si el cliente dice "no sé de vinos"?
Options: Recomendar el más caro | Darle la carta y alejarse | Preguntar qué sabores le gustan y traducirlos a vino | Decir que todos son buenos
Correct: 2
Explanation: "¿Te gustan los sabores intensos o suaves? ¿Prefieres algo fresco o con más cuerpo?" Cualquiera puede elegir vino con las preguntas correctas.

Q: ¿Cómo describes el precio sin que suene incómodo?
Options: Diciendo "es el más barato" | Diciendo "no es tan caro" | Hablando de las características y dejando que vean el menú | Evitando el tema completamente
Correct: 2
Explanation: Habla del vino con pasión y detalle. Si el cliente quiere saber el precio, lo verá en el menú. Tu trabajo es crear deseo primero.

### Quiz: Adaptación al Cliente
LessonId: adaptacion-al-cliente
Section: service
Questions:
Q: ¿Cómo reconoces que un cliente quiere servicio rápido?
Options: Preguntándole directamente siempre | Observando su lenguaje corporal y ritmo | Asumiendo que todos van rápido | Solo si lo dice en voz alta
Correct: 1
Explanation: Un cliente que mira el reloj, come rápido o responde con frases cortas indica que quiere eficiencia. Adáptate sin que te lo pida.

Q: ¿Cómo adaptas el vocabulario del vino con un cliente sin experiencia?
Options: Usando términos técnicos para sonar profesional | Evitando hablar de vino | Usando lenguaje cotidiano: "suave", "fresco", "intenso" | Dándole el menú sin explicar
Correct: 2
Explanation: Con clientes sin experiencia usa lenguaje cotidiano. "Es como beber una fruta roja fresca" comunica más que "taninos medios y fruta de bosque."

Q: ¿Qué haces al final de la comida para asegurar la satisfacción?
Options: Presentar la cuenta de inmediato | Desaparecer hasta que llamen | Acercarte y preguntar cómo estuvo todo | Solo intervenir si hay problemas obvios
Correct: 2
Explanation: Una visita de cierre con pregunta abierta — "¿Qué les pareció la velada?" — permite resolver cualquier insatisfacción antes de que se vayan y refuerza la conexión personal.


### Quiz: Conocimiento del Menú
LessonId: nuestra-filosofa-del-campo-a-la-mesa
Section: service
Questions:
Q: ¿Qué significa que Dos Búhos sea "farm to table"?
Options: Que el menú nunca cambia | Que los ingredientes vienen directamente de productores locales y orgánicos | Que toda la comida se cocina frente a la mesa | Que solo servimos ensaladas
Correct: 1
Explanation: Los ingredientes llegan directamente de productores locales y orgánicos, no de un proveedor anónimo. Por eso el menú vive y cambia con las temporadas.

Q: ¿Qué debes destacar siempre de nuestras ensaladas?
Options: Que son las más económicas del menú | Que llevan aderezos importados | Que son 100% orgánicas y cosechadas el mismo día | Que las porciones son muy grandes
Correct: 2
Explanation: Las ensaladas son 100% orgánicas y se cosechan la misma mañana en que se sirven — frescura que se nota desde el primer bocado.

Q: Al describir un platillo, ¿cuántos detalles conviene destacar?
Options: Todos los que sepas — más es mejor | Uno o dos que enriquezcan — un dato bien puesto ilumina, diez aburren | Ninguno — el plato habla por sí solo | Solo el precio y el tamaño
Correct: 1
Explanation: La regla de oro es elegir uno o dos detalles que enriquezcan, nunca un catálogo que abrume. "Arúgula orgánica cosechada esta mañana" crea valor antes de que el plato llegue.

Q: Un comensal te pide una recomendación. ¿Cuál es la respuesta correcta?
Options: "Todo está rico" | "Lo más caro es lo mejor" | Un platillo específico, con la razón y el vino que lo acompaña | Darle más tiempo con la carta
Correct: 2
Explanation: "Todo está rico" es una evasión. La recomendación correcta es específica, honesta y con razón: qué platillo, por qué hoy, y con qué vino. Así te vuelves asesor, no tomador de órdenes.

### Quiz: Scripts de Piso
LessonId: la-bienvenida-en-60-segundos
Section: service
Questions:
Q: ¿Cómo se ofrece el agua en la bienvenida?
Options: "¿Quieren agua?" — pregunta directa de sí o no | Se sirve de una vez para ahorrar tiempo | Como elección entre dos síes: "¿mineral o natural?" | Solo si el cliente la pide primero
Correct: 2
Explanation: El agua se ofrece como elección entre dos síes — mineral o natural. Nunca como pregunta de sí o no, y nunca pre-servida: el pre-pour decide por el cliente y regala la venta.

Q: ¿En qué momento se ofrece la segunda copa de vino?
Options: Cuando la copa está completamente vacía | Cuando la copa va en un tercio | Al servir el plato fuerte | Solo si el cliente la pide
Correct: 1
Explanation: La segunda copa se ofrece cuando la copa va en un tercio — el cliente todavía está disfrutando y decir que sí es natural. Una copa vacía es una venta perdida.

Q: ¿Cuándo conviene proponer la botella en lugar de copas?
Options: Solo en mesas de más de 6 personas | Al final de la comida, con el postre | En cuanto la mesa ordena dos copas del mismo estilo | Nunca — las copas siempre dejan más
Correct: 2
Explanation: La conversión a botella se ofrece en el instante en que una mesa ordena dos copas del mismo estilo: "les conviene la botella — y la dejamos en la mesa."

Q: ¿Cómo se menciona el maridaje al tomar la orden de un platillo?
Options: Se espera a que el cliente pregunte por el vino | Se nombra el maridaje impreso con el precio de la copa en la misma frase | Se recomienda siempre el vino más caro | Se deja la carta de vinos y se retira uno
Correct: 1
Explanation: Cada platillo ordenado se acompaña en voz alta con su maridaje impreso y su precio: la transparencia elimina la incomodidad de preguntar y facilita el sí.

Q: ¿A quién se le recomienda el flight de tres vinos?
Options: Solo a sommeliers y conocedores | A la mesa curiosa, al comensal solo o a quien no conoce los vinos | Únicamente a mesas que ya ordenaron botella | A nadie — el flight no se ofrece, se espera a que lo pidan
Correct: 1
Explanation: El flight es la puerta de entrada a la finca: "Si quieren conocer la finca, el flight de tres vinos es la mejor manera de empezar."

Q: ¿Qué se ofrece antes de imprimir cada cuenta?
Options: La carta de vinos para llevar | Un carajillo o un café — en cada cuenta, sin excepción | Un descuento para la próxima visita | Nada — la cuenta se imprime en cuanto la piden
Correct: 1
Explanation: Ninguna cuenta se imprime sin ofrecer el cierre: "¿Les preparo un carajillo o un café para cerrar?" Es la venta más fácil del turno y el gesto que redondea la sobremesa.

Q: ¿Cómo funciona la cortesía de cumpleaños?
Options: Se descuenta el 10% de la cuenta | El postre va por la casa y se ofrece una copa de fortificado de paga que lo acompaña | Todo el postre y la copa van por la casa | Se regala una botella para llevar
Correct: 1
Explanation: El postre va por la casa — un regalo genuino — y en la misma frase se abre la copa de fortificado de paga. El regalo abre la venta, nunca al revés.

Q: ¿Cómo se presenta la carta de postres?
Options: Se pregunta "¿quieren postre?" antes de traerla | Se deja física en la mano, nombrando dos postres con detalle | Se menciona solo si la mesa se ve con tiempo | Se incluye junto con la cuenta
Correct: 1
Explanation: La pregunta "¿quieren postre?" recibe un no automático. La carta se entrega en la mano y se nombran dos postres con detalle sensorial — la historia vende, la pregunta no.

Q: ¿Cómo se recomienda un platillo de ticket alto?
Options: Diciendo que es el más caro y exclusivo de la carta | Por su historia de maridaje — porque combina genuinamente mejor con un vino de la casa | Solo a las mesas que se ven dispuestas a gastar | No se recomienda — el cliente lo pide si le interesa
Correct: 1
Explanation: El ticket alto nunca se empuja por precio — se empuja por su maridaje. Un corte graso e intenso con un tinto estructurado es la mejor combinación de la carta, y esa historia convence sin presionar.

Q: ¿Qué hace el mesero antes de cada servicio respecto al menú del día?
Options: Nada — el menú es el mismo todos los días | Revisa los precios por si cambiaron | Cinco minutos con el chef: qué platillo empujar hoy, por qué, y con qué vino | Espera a que el gerente le diga qué vender
Correct: 2
Explanation: El check diario con el chef es obligatorio: qué conviene mover hoy — ticket alto, ingrediente en su punto o inventario que debe salir — y con qué vino se recomienda. La razón operativa nunca se menciona al comensal.

### Quiz: Manejo de Reseñas
LessonId: leer-las-seales-de-un-cliente-feliz
Section: service
Questions:
Q: ¿Cuál es el mejor momento para presentar el coaster de reseñas?
Options: Al tomar la orden | Durante el plato fuerte | Al final — café, digestivo o sobremesa, cuando la experiencia ya se completó | Al entregar el menú
Correct: 2
Explanation: El momento correcto casi siempre llega al final, cuando la velada se completó y la satisfacción está en su punto más alto. Nunca durante la orden o el plato fuerte.

Q: En la secuencia del coaster, ¿qué va primero?
Options: El código QR | Pedir la reseña directamente | El digestivo de cortesía — el regalo va antes que cualquier otra cosa | La cuenta
Correct: 2
Explanation: La copa siempre antes que el coaster: el gesto es un regalo real. Si se siente transaccional, se destruye a sí mismo.

Q: ¿Cómo se menciona la reseña al presentar el coaster?
Options: "Necesitamos reseñas, por favor" | Como consecuencia, no como objetivo: "si la experiencia estuvo a su gusto, nos haría honor leer su opinión" | Prometiendo un descuento a cambio | Insistiendo hasta que escaneen el QR
Correct: 1
Explanation: Nunca "por favor déjenos una reseña" — suena a transacción, no a gratitud. Se menciona como consecuencia natural, se señala el QR brevemente y te retiras sin esperar respuesta.

Q: ¿Cómo detectas a un cliente en riesgo de dejar reseña negativa?
Options: Siempre se queja en voz alta | Se apaga: habla menos, apenas toca el plato, responde con monosílabos | Pide la cuenta temprano | Pregunta por el chef
Correct: 1
Explanation: El cliente insatisfecho rara vez se queja: se apaga. Detectarlo a tiempo y actuar antes de que llegue la cuenta convierte una experiencia dañada en una salida digna — y una salida digna no se publica.

Q: Después de un conflicto resuelto, ¿cuándo procede el coaster?
Options: Siempre — el conflicto ya se resolvió | Nunca más para esa mesa | Solo si el manager lo autoriza y el cliente se recuperó de verdad | Inmediatamente después de la disculpa
Correct: 2
Explanation: Tras un conflicto, el manager evalúa si procede. Ante la duda, sin coaster: un cliente que sale neutral es infinitamente mejor que uno que se sintió presionado.

### Quiz: Biblioteca — Hospitalidad Irrazonable
LessonId: la-regla-95-5
Section: service
Questions:
Q: Según Will Guidara, ¿qué es la regla 95/5?
Options: 95% de técnica y 5% de carisma | Administrar el 95% al centavo y gastar el 5% "tontamente" en generosidad | Atender bien al 95% de las mesas | 95% de servicio y 5% de propina
Correct: 1
Explanation: La disciplina del 95% te gana el derecho a la generosidad del 5% — la copa invitada, el postre sorpresa. Eso es lo que los invitados cuentan al llegar a casa.

Q: ¿Qué enseña la historia del hot dog de dos dólares en Eleven Madison Park?
Options: Que la comida cara siempre gana | Que la hospitalidad es de talla única | Que "one size fits one": el gesto legendario nace de escuchar el comentario casual de la mesa | Que a los turistas les gusta la comida callejera
Correct: 2
Explanation: Una mesa lamentó irse de Nueva York sin probar un hot dog — y el equipo lo emplató como alta cocina. El gesto legendario no se planea en una junta: nace de escuchar.

Q: Según Guidara, ¿qué vale más en una mesa?
Options: Cinco minutos distraído | Un minuto completamente presente | Visitar la mesa diez veces | Hablar mucho con el invitado
Correct: 1
Explanation: Un minuto completamente presente vale más que cinco distraído. Los invitados detectan al instante dónde está tu cabeza. La presencia no requiere tiempo extra: requiere decidir.

Q: En Eleven Madison Park nadie decía "cliente". ¿Por qué?
Options: Por una regla del sindicato | Porque las palabras moldean cómo piensa el equipo: a un invitado se le recibe, a un cliente se le cobra | Porque sonaba anticuado | Por moda de la época
Correct: 1
Explanation: El lenguaje crea cultura: "invitados" no "clientes", "ofrecer" no "vender", "con gusto" en lugar de "no hay problema". Habla como una casa que recibe, no como un negocio que despacha.

### Quiz: Biblioteca — Poniendo la Mesa
LessonId: servicio-vs-hospitalidad
Section: service
Questions:
Q: Para Danny Meyer, ¿cuál es la diferencia entre servicio y hospitalidad?
Options: Son lo mismo bien hecho | Servicio = la entrega técnica; hospitalidad = cómo haces sentir a la persona | La hospitalidad es solo para clientes VIP | El servicio importa más que la hospitalidad
Correct: 1
Explanation: El servicio es un monólogo medible con checklist; la hospitalidad es un diálogo. El servicio te hace competente — la hospitalidad te hace inolvidable.

Q: ¿Qué es la regla del 51% de Danny Meyer?
Options: Llenar las copas al 51% | Contratar y trabajar con 51% de calidez emocional y 49% de habilidad técnica | Sugerir el 51% de propina | Dar el 51% del esfuerzo
Correct: 1
Explanation: Al 49% técnico se le puede entrenar; el 51% es quién eres: amabilidad optimista, curiosidad, ética de trabajo, empatía e integridad.

Q: En la "hospitalidad iluminada" de Meyer, ¿quién va primero?
Options: Los inversionistas | Los invitados | El equipo — es imposible dar lo que no se tiene | Los proveedores
Correct: 2
Explanation: Primero los empleados, luego los invitados, la comunidad, los proveedores y al final los inversionistas. Solo un equipo que se siente cuidado puede cuidar de verdad a un extraño.

Q: ¿Qué significa "coleccionar puntos y conectarlos"?
Options: Un programa de lealtad con puntos | Reunir información del invitado y usarla para crear un gesto a su medida | Sumar las propinas del turno | Contar las mesas atendidas
Correct: 1
Explanation: Coleccionar es escuchar los detalles (celebraciones, gustos, visitas pasadas); conectar es usarlos. La información sin acción es trivia; la acción sin información es genérica.

### Quiz: Biblioteca — Sé Nuestro Invitado
LessonId: la-consistencia-crea-magia
Section: service
Questions:
Q: Según Disney, ¿cuál es el secreto de la "magia"?
Options: Presupuestos enormes | Espontaneidad total | Consistencia tan confiable que parece magia | Tecnología avanzada
Correct: 2
Explanation: El estándar de Disney es el mismo a las 9 de la mañana que a las 9 de la noche. El invitado que regresa espera revivir lo que le encantó — la inconsistencia es el enemigo silencioso de la confianza.

Q: ¿Qué significa el principio "todo habla" (everything speaks)?
Options: Que hay que hablar mucho con el invitado | Que cada detalle que el invitado ve o toca comunica algo de nosotros | Que la música debe escucharse en todo el salón | Que el menú se describe completo
Correct: 1
Explanation: La servilleta doblada dice "aquí hay cuidado"; la copa con marcas dice "aquí nadie revisa". Todo cuenta una historia sobre nosotros antes de que digamos una palabra.

Q: ¿Cuándo estás "en escena" según Disney?
Options: Solo al tomar la orden | Siempre que un invitado pueda verte u oírte | Solo en el salón principal | Solo cuando el manager está presente
Correct: 1
Explanation: Si un invitado puede verte, estás en escena: las conversaciones privadas, el celular y la cara de fastidio son de tras bambalinas — siempre.

Q: Según Be Our Guest, ¿qué paga realmente la gente?
Options: Productos y porciones | Cómo la experiencia la hace sentir | La ubicación del restaurante | El tiempo del mesero
Correct: 1
Explanation: No vendemos copas ni platillos: ofrecemos una tarde en un viñedo a 2,000 metros, la historia de una familia y la sensación de haber descubierto un lugar especial.

### Quiz: Biblioteca — El Corazón de la Hospitalidad
LessonId: el-invitado-difcil
Section: service
Questions:
Q: Según Micah Solomon, ¿qué es el invitado molesto?
Options: Un adversario a vencer | Una persona que esperaba algo y no lo recibió | Alguien que busca comida gratis | Un caso perdido
Correct: 1
Explanation: Detrás de casi toda queja hay una expectativa rota. Tu trabajo no es ganar la discusión: es bajar la temperatura y recuperar la experiencia. La calma es contagiosa — igual que el enojo.

Q: Ya no queda una botella que el invitado quería. ¿Qué dice el idioma de la hospitalidad?
Options: "No hay, es política de la casa" | "No es mi mesa" | Decir lo que SÍ puedes: "le tengo dos tintos que le van a encantar igual o más" | "Vuelva la próxima semana"
Correct: 2
Explanation: El idioma de la hospitalidad abre puertas: dice lo que sí es posible y suena a solución incluso cuando la respuesta es no. "No se puede" y "política de la casa" cierran.

Q: ¿Qué dice la "paradoja de la recuperación del servicio"?
Options: Los errores siempre destruyen la lealtad | Un error bien recuperado genera MÁS lealtad que si nada hubiera fallado | Es mejor no mencionar los errores | La recuperación solo funciona con descuentos
Correct: 1
Explanation: Solo funciona si la recuperación es inmediata, generosa y sin regateo: reconoce rápido, discúlpate de verdad, repara por encima de lo esperado y da seguimiento.

Q: Para Solomon, ¿cuál es la diferencia entre buen servicio y servicio de clase mundial?
Options: El precio del menú | La anticipación: hacer que no haga falta pedirlo | La rapidez al caminar | El número de meseros
Correct: 1
Explanation: El buen mesero responde rápido cuando le piden algo; el extraordinario rellena el agua, trae la servilleta extra y acerca la carta de postres antes de que se lo pidan.

### Quiz: Biblioteca — Clientes Incondicionales
LessonId: satisfecho-no-es-suficiente
Section: service
Questions:
Q: Según Raving Fans, ¿por qué un cliente "satisfecho" no es suficiente?
Options: Porque no deja propina | Porque satisfecho solo significa que no pasó nada malo — se irá con quien ofrezca algo apenas mejor | Porque siempre deja mala reseña | Porque pide muchos descuentos
Correct: 1
Explanation: Lo que un gran lugar produce son fans incondicionales: invitados tan encantados que presumen de nosotros y traen a sus amigos.

Q: ¿Cuál es el primer secreto de Clientes Incondicionales?
Options: Preguntar primero qué quiere el cliente | Decidir TÚ qué experiencia quieres crear | Bajar los precios | Copiar a la competencia
Correct: 1
Explanation: Sin visión propia el servicio se vuelve reactivo. Dos Búhos la tiene clara: una tarde de vino con alma. El que sabe qué experiencia está creando nunca está perdido.

Q: ¿Por qué "todo está bien" puede ser una señal de alerta?
Options: Porque el cliente siempre miente | Porque los clientes rara vez dicen lo que quieren de forma directa — un "está bien" sin sonrisa es información valiosa | Porque significa que quieren la cuenta | No es señal de nada
Correct: 1
Explanation: El segundo secreto: descubre qué quiere el invitado. Escucha el tono detrás de las palabras y toma en serio las señales suaves — el plato a medio terminar, la copa abandonada.

Q: ¿Cuál es el tercer secreto de Raving Fans?
Options: Prometer de más para impresionar | Cumplir siempre lo prometido y mejorar un 1% cada vez | Bajar precios cada temporada | Sorprender con grandes espectáculos
Correct: 1
Explanation: Primero cumple SIEMPRE lo que prometes — la consistencia es sagrada. Después mejora de poco en poco: 1% sostenido transforma la experiencia en un año.

### Quiz: Biblioteca — Las Verdades Simples del Servicio
LessonId: la-historia-de-johnny
Section: service
Questions:
Q: ¿Quién era Johnny y qué hizo?
Options: Un chef famoso de Chicago | Un empacador de supermercado que metía una "frase del día" en cada bolsa — y su fila se volvió tres veces más larga | Un gerente de hotel de lujo | Un crítico gastronómico
Correct: 1
Explanation: La persona con el puesto más humilde de la tienda se convirtió en la razón por la que la gente volvía. No hace falta poder ni presupuesto para transformar un lugar — hace falta decidirlo.

Q: ¿Qué es la "firma personal" en el servicio?
Options: Firmar la cuenta del invitado | Ese toque tuyo — repetible, genuino, inconfundible — que hace distinto atender contigo | El uniforme del restaurante | Un autógrafo para los clientes
Correct: 1
Explanation: Johnny firmaba con papelitos; un valet firmaba recordando nombres. No es un truco: es tu personalidad puesta al servicio de los demás.

Q: Según el libro, ¿de qué está hecho el servicio memorable?
Options: De producciones espectaculares | De gestos diminutos: acompañar en vez de señalar, recordar el "sin hielo", hablar a nivel de los ojos | De descuentos generosos | De decoración de lujo
Correct: 1
Explanation: Un detalle de tres segundos puede pesar más en la memoria que una hora de servicio técnico impecable. No requieren presupuesto — requieren atención y ganas.

Q: ¿Qué actos de gran servicio requieren autorización?
Options: Todos — siempre pregunta primero | Solo las cortesías con costo; sonreír, recordar un nombre o apurarte nunca necesitan permiso | Solo los de mesas VIP | Los que pide el cliente
Correct: 1
Explanation: Las reglas de la casa marcan el mínimo — tu iniciativa marca el máximo. Cuando dudes si hacer el gesto amable: hazlo. Las cortesías con costo se validan con el capitán en segundos.

### Quiz: Biblioteca — El Factor Fred
LessonId: quin-es-fred
Section: service
Questions:
Q: ¿Quién era Fred, el del "Factor Fred"?
Options: Un chef con estrella Michelin | Un sommelier famoso | Un cartero que convirtió su ruta en un servicio personal de primera clase | El dueño de un hotel
Correct: 2
Explanation: Fred Shea era cartero. La lección: no existe trabajo ordinario — solo maneras ordinarias de hacerlo.

Q: Según El Factor Fred, ¿qué necesitas para crear valor para el invitado?
Options: Un presupuesto grande | Imaginación y atención genuina — no cuesta dinero | Permiso del gerente | Años de antigüedad
Correct: 1
Explanation: La imaginación sustituye al presupuesto: la historia del Tempranillo, el mejor ángulo para la foto del atardecer, un nombre recordado.

Q: Según el primer principio de Sanborn, ¿quién puede marcar la diferencia?
Options: Solo los gerentes | Solo los meseros con experiencia | Cualquier persona, sin título ni permiso — el lavaloza, el corredor y el hostess tocan la experiencia | Solo el dueño
Correct: 2
Explanation: Todos tocan la experiencia: las copas impecables cambian la primera impresión del vino; el nombre recordado cambia la llegada entera. Extraordinario no es un talento — es una decisión diaria.

Q: ¿Sobre qué se construye el éxito en el servicio según Fred?
Options: Sobre transacciones rápidas | Sobre relaciones: atención genuina, interés real y memoria | Sobre los descuentos | Sobre la publicidad
Correct: 1
Explanation: Fred no repartía cartas — conocía a las personas detrás de cada buzón. En un mundo de servicio automatizado e impersonal, la relación humana es el lujo definitivo.

### Quiz: Biblioteca — Fish!
LessonId: elige-tu-actitud
Section: service
Questions:
Q: Según Fish!, ¿qué eliges siempre, aunque no elijas el día que te toca?
Options: El horario | Las mesas que atiendes | Tu actitud | El menú del día
Correct: 2
Explanation: El lunes lento o la mesa complicada no deciden tu turno — tu actitud sí. Y la energía se contagia en ambas direcciones.

Q: ¿Qué demuestra el mercado de Pike Place sobre jugar en el trabajo?
Options: Que jugar baja el estándar | Que jugar es compatible con la excelencia — el show funciona porque el pescado llega perfecto | Que solo sirve para vender pescado | Que el humor no cabe en el servicio
Correct: 1
Explanation: Jugar no significa payasear: es trabajar con ligereza y chispa. Un servicio puede ser impecable y tieso — o impecable y con vida. El humor se calibra con cada mesa.

Q: ¿Cuál es el objetivo del principio "alégrales el día"?
Options: Que no falte nada en la mesa | Buscar activamente UN momento que haga sonreír de verdad a cada mesa | Servir lo más rápido posible | Vender más postres
Correct: 1
Explanation: No atiendas al cliente — alégrale el día. No hace falta que sea grande: hace falta que sea intencional. Es la diferencia entre un servicio correcto y una tarde que se cuenta en la cena.

Q: ¿Por qué la energía "no es un asunto personal" según Fish!?
Options: Porque el manager la controla | Porque se contagia en ambas direcciones: tu entusiasmo eleva al equipo y tu desgano lo arrastra — y las mesas la respiran | Porque depende del clima | Porque no afecta al servicio
Correct: 1
Explanation: Cada quien llega al turno cargando o drenando la batería común — y esa batería es lo que las mesas sienten como "el ambiente". El bajón se avisa para que el equipo compense.

### Quiz: Biblioteca — El Poder de los Momentos
LessonId: picos-y-finales
Section: service
Questions:
Q: Según The Power of Moments, ¿qué recuerdan los invitados de una experiencia?
Options: Cada minuto por igual | Los picos y el final | Solo el precio pagado | El tiempo exacto de espera
Correct: 1
Explanation: La memoria guarda los momentos pico y el cierre. Crea un momento memorable por mesa y cuida la despedida tanto como la llegada.

Q: ¿Qué es "romper el guion"?
Options: Cambiar el menú sin avisar | Quebrar la expectativa con lo inesperado — como el teléfono rojo de paletas gratis del Magic Castle | Saltarse los pasos del servicio | Improvisar sin criterio
Correct: 1
Explanation: El invitado ya sabe cómo funciona un restaurante — por eso lo inesperado brilla: la probadita no pedida, el recorrido sorpresa. Un quiebre bien elegido por visita vale más que cinco trucos.

Q: ¿Cuál es el reconocimiento más poderoso según los Heath?
Options: El bono anual | El empleado del mes | El personal, específico y oportuno: nombrar exactamente qué se hizo bien, hoy | Un aplauso general
Correct: 2
Explanation: "Buen trabajo" vale poco; "la forma en que calmaste a esa mesa fue una clase de servicio" vale oro. El mérito de hoy se celebra hoy.

Q: ¿Por qué se diseña el final de la visita con tanto cuidado?
Options: Para cobrar más rápido | Porque los finales están sobre-representados en la memoria: el último capítulo tiñe el libro entero | Porque es cuando se pide la reseña | Para liberar la mesa antes
Correct: 1
Explanation: Un servicio brillante con un final descuidado se recuerda descuidado. Los últimos cinco minutos — cuenta ágil, despedida con contenido, sembrar el regreso — pintan el recuerdo completo.'
 WHERE id = 23 AND length(replace(content, char(13), '')) = 238642;

-- Normalise: if this file arrived as CRLF, the row holds CRLF now. Strip it.
UPDATE content_versions SET content = replace(content, char(13), '') WHERE id = 23;
