// Lechuza (Eric, 18 Dec 2026): the image system for Dos Búhos promotions. Claude writes a zone-by-zone prompt for
// ChatGPT; ChatGPT makes the picture, editing on top of one of our real photos whenever the piece shows the estate
// (tested 18 Dec: from words alone it invented a mission church one time in two; with the photo attached it kept our
// chapel down to the rain spouts' shadows); Canva adds the headline, the logo and the bottle, always a real packshot
// cut-out. The system doc: https://claude.ai/artifact/Mh3su94tfjB4GGar1VLSdJ
// The photos live in the card app's press library (card/public in this repo), served at hola.dosbuhos.com.

const HOLA = 'https://hola.dosbuhos.com';

// The reference photos Lechuza attaches. k is the key Claude names; en says what is in the photo in the prompt's words;
// es is for the team; tiempo is when it is true (our vineyard photos are all July–September).
export const FOTOS = [
  { k: 'capilla', ruta: '/press/files/photos/01-estate/DosBuhos_Estate_Architecture_2016_5760px-02.jpg', es: 'La capilla de frente: espadaña de ladrillo, ventana cuadrilobulada, puerta de madera', en: 'our chapel seen straight on: a lime-washed square facade, a small brick bell gable with three arches and an iron cross, a quatrefoil stone window, an arched stone doorway with a wooden double door, two small niches', tiempo: 'todo el año' },
  { k: 'capilla-atardecer', ruta: '/press/files/photos/01-estate/DosBuhos_Estate_Chapel-Tower-at-Sunset_2025_3136px.jpg', es: 'La torre de la capilla y los cipreses al atardecer', en: 'our chapel tower and a row of cypresses at sunset', tiempo: 'todo el año' },
  { k: 'capilla-noche', ruta: '/press/files/photos/01-estate/DosBuhos_Estate_Chapel-at-Night_2023_4096px-02.jpg', es: 'La puerta de la capilla iluminada de noche', en: 'our chapel doorway lit at night', tiempo: 'todo el año' },
  { k: 'arco-fuente', ruta: '/press/files/photos/01-estate/DosBuhos_Estate_Arch-to-Fountain_2021_4608px.jpg', es: 'Un arco que enmarca la fuente del patio', en: 'a white arch framing our courtyard fountain on a lawn, a brick path leading to it', tiempo: 'todo el año' },
  { k: 'portal-patio', ruta: '/press/files/photos/01-estate/DosBuhos_Estate_Fachada-Patio_2022_2000px.jpg', es: 'Una puerta abierta al patio y su fuente', en: 'an open double door looking onto our patio, its fountain and the stepped white gable beyond', tiempo: 'todo el año' },
  { k: 'arcos-fuente', ruta: '/press/files/photos/01-estate/DosBuhos_Estate_Architecture_2020_6000px-02.jpg', es: 'Tres arcos y la fuente (horizontal)', en: 'three white arches behind a stone fountain on a lawn (landscape)', tiempo: 'todo el año' },
  { k: 'patio-sombrillas', ruta: '/press/files/photos/01-estate/DosBuhos_Estate_Patio-Sombrillas_2019_5184px.jpg', es: 'El patio con sombrillas amarillas', en: 'our patio with yellow umbrellas, a fountain and the white gable behind', tiempo: 'primavera y verano' },
  { k: 'bicicletas', ruta: '/press/files/photos/01-estate/DosBuhos_Estate_Bicicletas_2020_6000px.jpg', es: 'Bicicleta con flores junto al muro blanco', en: 'a bicycle with a basket of flowers against our white wall', tiempo: 'primavera y verano' },
  { k: 'entrada', ruta: '/press/files/photos/01-estate/DosBuhos_Estate_Entrance-Arch_2019_5040px.jpg', es: 'El arco de entrada con olivos', en: 'our entrance arch with olive trees on each side', tiempo: 'todo el año' },
  { k: 'bodega-arte-mesa', ruta: '/press/files/photos/09-art/DosBuhos_Art_Bodega-de-Arte-Art-Wall_2019_4800px.jpg', es: 'La mesa larga bajo los dos grandes dibujos, con velas', en: 'our Bodega de Arte: two large hanging canvases of red-chalk figure drawings above a long wooden trestle table with rush-seat chairs and candles', tiempo: 'todo el año' },
  { k: 'salon-arte', ruta: '/press/files/photos/09-art/DosBuhos_Art_Salon-De-Arte_2023_5749px.jpg', es: 'La Bodega de Arte con barricas y candil', en: 'our Bodega de Arte with large drawings, barrels, a round table and an iron chandelier', tiempo: 'todo el año' },
  { k: 'contemplo', ruta: '/press/files/photos/09-art/DosBuhos_Art_Contemplo-Tasting-Projection_2026_4096px.jpg', es: 'Cata dentro de la capilla con proyecciones', en: 'a tasting inside our projection chapel, dark, lit by projected light', tiempo: 'todo el año' },
  { k: 'cava-barricas', ruta: '/photos/ab-barrel-racks.jpg', es: 'Racks de barricas', en: 'racks of oak barrels in our cellar, warm light', tiempo: 'todo el año' },
  { k: 'barrica-monograma', ruta: '/photos/ab-barrel-monogram.jpg', es: 'Tapa de barrica con el monograma', en: 'a barrel head branded with our mirrored DD/BB monogram', tiempo: 'todo el año' },
  { k: 'anforas', ruta: '/press/files/photos/03-cellar-and-winemaking/DosBuhos_Cellar_Amphora_2025_4096px.jpg', es: 'Ánforas de barro', en: 'clay amphorae in our cellar', tiempo: 'todo el año' },
  { k: 'hilera-dorada', ruta: '/photos/harvest.jpg', es: 'Una hilera del viñedo a la hora dorada, con hojas y uva', en: 'a row of our vineyard at golden hour, vines in leaf with fruit, pickers far down the row', tiempo: 'julio a septiembre' },
  { k: 'letrero-tempranillo', ruta: '/press/files/photos/02-vineyard-and-harvest/DosBuhos_Vineyard_Tempranillo-Sign_2020_6000px.jpg', es: 'El letrero tallado del Tempranillo al atardecer', en: 'the hand-carved wooden Tempranillo row sign at sunset, vines in leaf behind', tiempo: 'julio a septiembre' },
  { k: 'granado', ruta: '/press/files/photos/10-nature-and-landscape/DosBuhos_Nature_Pomegranate-Tree_2023_3600px.jpg', es: 'El granado con fruta', en: 'our pomegranate tree heavy with red fruit', tiempo: 'agosto a octubre' },
  { k: 'olivo-capilla', ruta: '/press/files/photos/10-nature-and-landscape/DosBuhos_Nature_Olive-Tree-and-Chapel_2024_4000px.jpg', es: 'Rama de olivo en flor con la capilla detrás', en: 'an olive branch in flower, our chapel soft behind it', tiempo: 'primavera' },
  { k: 'huerta', ruta: '/press/files/photos/10-nature-and-landscape/DosBuhos_Nature_Huerta-Garden-Work_2024_4096px.jpg', es: 'La huerta trabajándose', en: 'our kitchen garden beds being worked', tiempo: 'todo el año' },
  { k: 'maridaje-mesa', ruta: '/press/files/photos/06-restaurant-and-food/DosBuhos_Food_Restaurante-Maridaje-5-Tiempos_2023_2540px.jpg', es: 'Una mesa de maridaje de cinco tiempos con nuestras botellas', en: 'a five-course pairing table in our garden with our bottles and glasses', tiempo: 'todo el año' },
  { k: 'angel', ruta: '/photos/seated-tasting-angel-full.jpg', es: 'Ángel guiando una cata sentada', en: 'Ángel, our sommelier, leading a seated tasting on the patio', tiempo: 'todo el año' },
  { k: 'gato-barrica', ruta: '/press/files/photos/11-animals/DosBuhos_Animals_Cat-on-Barrel_2024_3136px.jpg', es: 'El gato de la cava dormido en una barrica', en: 'the cellar cat asleep on top of a barrel', tiempo: 'todo el año' },
  { k: 'plantacion', ruta: '/photos/planting.jpg', es: 'La plantación del viñedo (archivo)', en: 'an archive photo of the family planting the vineyard', tiempo: 'archivo' },
];

// Studio packshots we have; any other wine shows a glass of it, or no wine.
export const PACKSHOTS = [
  { k: 'anaranjado', vino: 'Anaranjado 2024', ruta: '/press/files/photos/05-bottles/packshots/DosBuhos_Bottles_Anaranjado_2024_7467px.jpg' },
  { k: 'espontaneo', vino: 'Espontáneo', ruta: '/press/files/photos/05-bottles/packshots/DosBuhos_Bottles_Buholais_NoDate_5000px.jpg' },
  { k: 'moscato-giallo', vino: 'Moscato Giallo 2024', ruta: '/press/files/photos/05-bottles/packshots/DosBuhos_Bottles_Moscato-Giallo_2024_7467px.jpg' },
  { k: 'tempranillo', vino: 'Tempranillo 2022', ruta: '/press/files/photos/05-bottles/packshots/DosBuhos_Bottles_Tempranillo_2022_7467px.jpg' },
];

/** The line that splits the team's notes from what is pasted into ChatGPT. */
export const SEPARADOR = '—— Pegar en ChatGPT ——';
/** What the Copiar button takes: only the prompt, so the headline never reaches ChatGPT (it would draw it). */
export const paraPegar = (texto) => { const t = String(texto || ''), i = t.indexOf(SEPARADOR); return i < 0 ? t : t.slice(i + SEPARADOR.length).trim(); };

const foto = (k) => FOTOS.find((f) => f.k === String(k || '').trim().toLowerCase());
const botella = (k) => PACKSHOTS.find((b) => b.k === String(k || '').trim().toLowerCase());
const urlDe = (x) => HOLA + x.ruta;

export const GUIA = `LECHUZA, el sistema de imagen de Dos Búhos. Tú escribes el prompt; ChatGPT hace la imagen; en Canva el equipo pone el titular, el logo y la botella.

ENFOQUES
- Enfoque 1, sin lugar: la imagen ocurre sobre papel, en un fondo de estudio o como lámina pintada. El prompt no nombra ningún lugar real ni dice "nuestro" de ningún edificio. Para todo lo que no necesita la finca.
- Enfoque 2, foto real: si la pieza muestra la finca (capilla, patios, Bodega de Arte, cava, viñedo), se adjunta una de las FOTOS de abajo y ChatGPT edita encima o recorta de ella. Nunca describas un lugar real sin su foto: de palabras, ChatGPT inventa iglesias y viñedos que no son nuestros.
- Las fotos del viñedo son de julio a septiembre (hojas y uva). De noviembre a abril no las uses.

TRUCOS (la bolsa de trucos: elige UNO por pieza, el que mejor dice la idea; no repitas el truco de las otras piezas del mes)
- Sombra: un objeto real y una sola luz dura; su sombra es otra cosa (la sombra de una copa es la espadaña del patio, recortada de la foto patio-sombrillas). Fondo de estudio liso, mucho aire. Probado: muy limpio, tipo Quintessa.
- Escala: un mundo de figuritas pintadas a escala HO (1:87) vive sobre la copa, el plato o la botella real: bañistas en el hielo, un mesero caminando el borde. Macro, todo nítido, jugado en serio. Probado: el más ingenioso.
- Anatomía: los ingredientes flotan en una columna sobre la copa o el plato, en el orden en que entran, cada uno con su sombra; la mitad derecha libre para que Canva ponga los nombres (uva de la casa, ajenjo, la fuente de cada cosa). Para maridajes, vermut, cocteles, platos con historia. Probado.
- Grabado: linóleo tallado a mano en dos tintas, tradición del Taller de Gráfica Popular: gubia visible, tinta dispareja, un color fuera de registro. Ideal para nuestras lechuzas. Probado: el más de la casa.
- Collage de gabinete: recortes de papel pegados en una hoja, foto cenital en mesa de copia; un recorte real como héroe (el plato, nuestra capilla recortada de su foto), una o dos láminas botánicas antiguas de lo que crece aquí (vid, granada, nopal, maíz, mezquite, olivo, lavanda, salvia, capuchina, flor de calabaza, xoconostle), un animal de la finca en grabado, hasta tres formas planas y un cambio de escala que hace el chiste. Referencia: Proyecto Bendita para Moxi. Probado, pero no lo uses en dos piezas seguidas.
- Bodegón de estudio: tres objetos y una idea sobre muro encalado y losa de cantera, barrica o mesa de encino; 100 mm f/11, nítido de frente a fondo. Para venta de vino, premios, club. Referencia: Quintessa, Food & Wine.
- Lámina naturalista: gouache y tinta como lámina de historia natural del siglo XIX, fondo de papel plano, un detalle surreal pintado con total seriedad (un maíz cuyas mazorcas son tamales).
- Sustitución: un objeto hace de otra cosa por su forma (una rodaja de naranja es el sol sobre la espadaña; un corcho es la torre; una copa vacía es una campana). Bodegón de estudio, una sola sustitución.
- Foto real, un solo cambio: nuestra foto (Enfoque 2) con UNA cosa imposible y apetecible (las velas encendidas a las 19:00, cinco copas en cada lugar). Nunca bebida o comida fuera de su recipiente.

TIPOGRAFÍA (dos familias, tres voces; se pone en Canva con las fuentes "Lechuza …" del kit)
- Editorial (Sombra, Anatomía, Bodegón, Lámina, Foto real): Bodoni Moda de titular, minúsculas, en dos líneas cortadas a mano, alineado a la izquierda sobre el espacio vacío, UNA palabra en itálica (la que importa: "del domingo").
- Cartel (Escala, Collage, Sustitución): Archivo extracondensada negra en mayúsculas, llenando el ancho, interlineado apretado.
- Grabado: Archivo extracondensada negra en mayúsculas en el color de la tinta del grabado, y la segunda línea en Bodoni itálica ("DOMINGO / de vermut").
- Datos, siempre: Archivo en mayúsculas pequeñas espaciadas (14 % de espacio entre letras), una línea, nunca centrada en párrafo.
- El logo firma abajo a la derecha; solo si la imagen llena la zona de abajo, va chico arriba.

PALETA (un fondo, un color que manda en 10–20 % de la imagen, hasta dos de la finca; sin degradados, sin blanco ni negro puros)
Fondos: cal #EEEAE2, papel crudo #E8DFCC, arena #E3CDB0, hoja de maíz #E9D9B5. Mandan: mostaza #D9A21B, terracota #C4502A, rosa #E8A6B8, naranja #D9822B, tinto #5B1A28, lila #C9A7E0. De la finca: cantera #8C7B68, ladrillo #9A5A44, olivo #8C8A70, nopal #5E7A4E, azul de altura #23396B, cielo #7FA7C9. Tinta #141210.

LUZ
- Mesa de copia (collage, lámina): dos luces suaves a 45° más una rasante débil desde arriba a la izquierda que levanta la fibra del papel y da sombras de 2–4 mm.
- Estudio suave (bodegón): softbox grande arriba a la izquierda a 45°, tarjeta blanca abajo a la derecha, bandera negra a la derecha.
- Sol del Bajío (bodegón con carácter): una luz dura como el sol de la 1 pm a 2,000 m, sombras nítidas y algo azules, sin relleno.
- Foto real: conserva su luz o nombra la hora ("febrero, 17:45, sol bajo del poniente"). Nunca niebla, bruma, brillo, destellos ni bokeh.
- Acabado: grano fino como Kodak Portra 400, mate.

REGLAS
- Botellas: ChatGPT dibuja la botella del tipo correcto a la medida exacta de MEDIDAS, con una etiqueta en blanco que envuelve el cuerpo (sin bordes visibles a los lados); nuestra etiqueta real, del PDF de imprenta, se envuelve encima después con su luz. Nunca se pega un recorte plano sobre la foto: queda fuera de escala y se nota. Si se está sirviendo, la botella va abierta y desnuda: sin cápsula ni aluminio en el cuello, el corcho y su bozal sobre la mesa. Sin botella, una copa de ese vino o nada de vino.
- Búhos, opcionales: solo nuestras dos lechuzas de las etiquetas (cara blanca en forma de corazón, ojos oscuros, lomo dorado pálido, sin penachos), en grabado. Nunca búhos cornudos ni de caricatura.
- Comida: la generada se ve falsa de cerca (la masa del tamal en la prueba de la Candelaria). Si la comida es el héroe, recórtala de una foto real de plato (adjunta); si no, que quede chica, envuelta o cerrada. La bebida y la comida siempre en su copa, vaso o plato: nada que se derrame, escurra o fluya fuera de él (la fuente que servía vermut se leyó como agua sucia).
- Personas: nunca generadas. Ángel o Lalo solo con su foto real ("angel") o sin cara (sus manos, su plato).
- "Dos Búhos" con acento y nunca traducido.
- Nunca: texto o letras en la imagen; viñedos, colinas, montañas, muros de piedra, torres o cúpulas que no estén en la foto adjunta; botellas o etiquetas; caras generadas; aspecto de render 3D, brillo, bruma, bokeh, destellos, degradados, sombras digitales; corazones, Cupido, diamantina, confeti, papel picado, calaveras, sombreros; bebida o comida fuera de su recipiente (chorros, derrames, charcos).
- Pieza completa: además del titular, la línea de datos y el cierre: precio por persona (el del programa; si no hay, [definir]), cómo reservar (dosbuhos.com · WhatsApp 415 124 7583), @vinedodosbuhos y EVITE EL EXCESO. Sin esas capas parece maqueta.
- Titular: en español y en inglés, 7 palabras o menos, seco, exacto, un poco divertido; nada cursi. Prohibidas: inolvidable, mágico, pasión, único, experiencia (y unforgettable, magic, passion, unique, experience).`;

export const MEDIDAS = `MEDIDAS (sé exacto: es lo que hace que la imagen salga al primer intento)
- Cada objeto lleva su tamaño real en cm y su lugar en % del cuadro: dónde se apoya (desde arriba), dónde está su centro (desde la izquierda), cuánto mide de alto y de ancho. Los % se calculan desde un objeto ancla (la copa o la botella), así la escala entre objetos sale bien. Nunca "grande", "pequeño" ni "a escala".
- Botella de espumoso 75 cl, forma Champenoise: 30 cm de alto × 9 cm de ancho (alto = 3.33 × ancho); cuerpo recto hasta 18 cm, hombro en una curva larga sin esquina hasta 25 cm, cuello de 3 cm, anillo del labio de 3.2 cm.
- Botella Borgoña 75 cl: 29.5 × 8 cm, hombro caído. Botella Burdeos 75 cl: 30 × 7.5 cm, hombro marcado.
- Etiqueta de 750 ml: 9 cm de alto (tan alta como ancha es la botella; nunca se estira), envuelve dos tercios de la botella, su borde de abajo a 2.5 cm de la base.
- Flauta: 23 cm de alto, cáliz de 6.5 cm. Copa de blanco: 21 cm, cáliz de 8 cm. Copa de tinto: 23 cm, cáliz de 10 cm. Vaso old fashioned: 9 × 8.5 cm.
- Rosca de Reyes mediana: 40 cm de largo. Plato llano: 27 cm. Tamal: 12 cm.
- Pipeta de barrica (la de vidrio para sacar vino): tubo recto de 45 × 2.5 cm, del mismo diámetro de punta a punta y sin bulbo; arriba la boca abierta, cortada recta y sin estrechar, para taparla con el pulgar; abajo la punta roma y redondeada como un tubo de ensayo, con un orificio de 7 mm. Nunca afilada ni en aguja.`;

export const CHATGPT = `CÓMO SE LE PIDE A CHATGPT (guía de OpenAI para sus modelos de imagen, probada en la bodega)
- Si ChatGPT contesta que lo tomó como edición y no genera nada (pasa seguido con prompts largos), responder solo: "Generate it now, text to image, from the description above." Sale a la primera.
- Un chat nuevo por pieza. En un chat largo ChatGPT se pierde y deja de corregir; si una corrección no sale en dos intentos, chat nuevo con la última imagen adjunta como Image 1 y el prompt completo con la corrección incluida.
- Bloques con título (USE, SCENE, LAYOUT, SUBJECTS, LIGHT, CAMERA, NEVER, CHECK) y la escala declarada una vez: "1% del alto del cuadro = X cm". Cada objeto con su medida real y su lugar en % del cuadro.
- Para editar: "Change only X. Keep everything else exactly the same", y la lista de lo que se conserva. Una corrección por vez.
- Varias imágenes adjuntas: numeradas y con su papel ("Image 1 is the scene to keep; Image 2 is the bottle to place into it, on the right at…").
- Lo que debe quedar exacto (nuestra etiqueta, el logo, el titular) no lo dibuja ChatGPT: deja el espacio o la etiqueta en blanco y se compone encima. La guía de OpenAI pide lo mismo: si una parte debe quedar idéntica, se compone.
- CHECK con medidas que se pueden comprobar ("la botella mide 3.33 veces su ancho, el labio al 22%"), no adjetivos.`;

const PLANTILLA = `LECHUZA · <programa> · Trick: <truco>

TASK
Make one image for a Bodega Dos Búhos poster. Vertical 4:5. If you can only make 2:3, add plain <ground> at the top and bottom for cropping. No text, letters, numbers or logos anywhere: our team sets the type later.

SOURCE
<Enfoque 1: "There is no location in this image. Everything happens on one sheet of paper | on a seamless studio sweep | as a painted natural-history plate. No sky, horizon, landscape, building or vineyard. Create a brand-new image from this description; there is nothing to edit.">
<Enfoque 2: "The attached photo is a real photograph of <qué hay en la foto, con las palabras de FOTOS> (photo key: <clave>). <Use it as the base | Cut the <elemento> out of it>. Keep the architecture, trees, horizon and paving exactly as photographed. Change only what is listed below. Add no buildings and no faces.">

STYLE
<3 a 5 líneas de la receta del truco, con la idea en una frase>

LAYOUT, ZONE BY ZONE (percent of the final 4:5 frame)
- Zone A, top 0–33%: empty <ground>, texture only. The headline goes here: no piece, circle, leaf, flame or cross rises into it.
- Zone B, 33–85%: <la imagen>.
- Zone C, bottom 85–100%: quiet <ground>. Detail line and logo go here.
- Keep 7% clear at the left and right edges.

THE PIECES (position, size, material)
1. Hero: <qué, en qué % desde la izquierda y desde arriba, qué % de la altura, material y borde>
2. <apoyo>
3. <apoyo>
4. <opcional: una de nuestras lechuzas, o un recorte>
<Bottle: "Leave an empty, evenly lit vertical space <w>% wide and <h>% tall at <x>%, <y>%, with a soft contact shadow, where our real bottle will be pasted. Do not draw a bottle." | "No bottle in this image.">

LIGHT
<receta>

CAMERA OR TECHNIQUE
<lente y ángulo, o mesa de copia cenital>

PALETTE
Ground <hex>. Lead <hex>: the only strong colour, 10–20% of the picture. Support <hex>, <hex>. Ink #141210. No gradients, no pure white or black.

FINISH
Fine even grain, matte, the hand visible (cut edges, paper fibre, brush).

NEVER
<la lista NUNCA en inglés, más lo que esta pieza tienta: p. ej. hearts, roses en San Valentín>

CHECK BEFORE YOU SHOW ME
1. Zone A is empty. 2. There are no letters anywhere. 3. Nothing from NEVER is in the image. 4. <la comprobación de esta pieza; en Enfoque 2: the building matches the attached photo detail for detail>. If a check fails, regenerate before showing me. Show one image and no commentary.`;

const lista = () => `FOTOS (clave · qué es · cuándo es verdad):\n${FOTOS.map((f) => `- ${f.k} · ${f.es} · ${f.tiempo}`).join('\n')}\n\nPACKSHOTS (clave · vino):\n${PACKSHOTS.map((b) => `- ${b.k} · ${b.vino}`).join('\n')}\nNo hay recorte de: Rosado, Espumoso rosé, Mosaico Blanco y Tinto, Chenin Blanc, Aglianico, Vin d'Orange Amère.`;

/** What Claude is asked for the "Imagen con IA" text; with the version already written, a different direction. */
export function pedirImagen(anterior = '', usados = []) {
  const otra = String(anterior || '').trim()
    ? `\n\nYA EXISTE ESTA VERSIÓN. Escribe otra con un truco y una idea distintos (no repitas su "Truco" ni su idea):\n${String(anterior).split(SEPARADOR)[0].trim().slice(0, 800)}`
    : '';
  const ya = [...new Set((usados || []).filter(Boolean))].slice(0, 12);
  const mes = ya.length ? `\n\nTRUCOS YA USADOS EN OTRAS PIEZAS DEL MES: ${ya.join(', ')}. Elige otro, salvo que ninguno sirva a esta idea.` : '';
  return `${GUIA}\n\n${MEDIDAS}\n\n${CHATGPT}\n\n${lista()}\n\nEscribe UNA dirección para la imagen principal de esta experiencia, en el sistema Lechuza. Elige el truco que mejor dice la idea y, si la pieza muestra la finca, el Enfoque 2 con la foto que corresponda a la fecha. Primero las notas para el equipo, en español; luego la línea separadora exacta; luego el prompt para ChatGPT, en inglés, con los once bloques de la plantilla en ese orden y sin nada después.

Formato exacto, nada más:
Truco: <Sombra | Escala | Anatomía | Grabado | Collage de gabinete | Bodegón de estudio | Lámina naturalista | Sustitución | Foto real, un solo cambio> · <Enfoque 1: sin lugar | Enfoque 2: foto real>
La idea: <una frase en español: el giro>
Adjuntar en ChatGPT: <la clave de UNA foto de FOTOS, o "nada">
En Canva: <la clave del PACKSHOT que se pega, o "sin botella">
Tipografía en Canva: <Editorial | Cartel | Grabado> · <qué palabra va en itálica, o cómo se cortan las líneas>
Titular ES: <7 palabras o menos>
Titular EN: <7 words or fewer>
Línea de datos: <fecha · hora · lo que incluye · Reserva en dosbuhos.com; sin inventar precios>
Cierre: <precio por persona del programa o [definir] · Reserva en dosbuhos.com · WhatsApp 415 124 7583 · @vinedodosbuhos · EVITE EL EXCESO>
${SEPARADOR}
${PLANTILLA}

Escribe el prompt completo, sin corchetes ni opciones sin elegir, de 450 a 750 palabras.${otra}${mes}`;
}

/**
 * Turn Claude's answer into what Pulso keeps: the photo and the packshot named by key get their real address (never one
 * Claude made up), and an unknown key says so instead of sending the team to a broken link.
 */
export function armarImagen(texto) {
  let t = String(texto || '').trim();
  t = t.replace(/^(Adjuntar en ChatGPT:)[ \t]*(.*)$/m, (m, a, v) => {
    const k = v.replace(/[`"*]/g, '').split(/[\s·,(]/)[0]; if (!k || /^nada$/i.test(k)) return `${a} nada`;
    const f = foto(k); return f ? `${a} ${f.k} · ${urlDe(f)}` : `${a} ${v.trim()} (no está en el índice de Lechuza: elige una foto de hola.dosbuhos.com/press/library)`;
  });
  t = t.replace(/^(En Canva:)[ \t]*(.*)$/m, (m, a, v) => {
    const k = v.replace(/[`"*]/g, '').split(/[\s·,(]/)[0]; if (!k || /^sin$/i.test(k)) return `${a} sin botella`;
    const b = botella(k); return b ? `${a} recorte de ${b.vino} · ${urlDe(b)}` : `${a} ${v.trim()}`;
  });
  return t;
}

/** The address of the photo the text asks to attach, if any (for the "Abrir la foto" button). */
export const fotoDe = (texto) => { const m = /^Adjuntar en ChatGPT:.*?(https:\/\/hola\.dosbuhos\.com\/\S+)/m.exec(String(texto || '')); return m ? m[1] : ''; };

/** The trick a Lechuza text was written with ("Truco: Escala · …", or the older "Dirección: A · Collage de gabinete · …"). */
export const trucoDe = (texto) => { const m = /^(?:Truco|Dirección):\s*(?:[A-C]\s*·\s*)?([^·\n]+)/m.exec(String(texto || '')); return m ? m[1].trim() : ''; };
