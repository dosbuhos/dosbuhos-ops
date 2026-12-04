// Seed data for the Lectura de Mesa scenario trainer.
// Scenario ids 1-18 are FROZEN: table_reading_attempts rows reference them.
// Never renumber or delete a scenario once attempts exist; add new ones with new ids.

export type TableReadingCategory = "wine_glass" | "plate_progress" | "body_language" | "occasion";

export interface TableReadingOption {
  textEs: string;
  textEn: string;
  correct: boolean;
  whyEs: string;
  whyEn: string;
}

export interface TableReadingScenario {
  id: number;
  category: TableReadingCategory;
  situationEs: string;
  situationEn: string;
  options: TableReadingOption[];
}

export const TABLE_READING_SCENARIOS: TableReadingScenario[] = [
  {
    "id": 1,
    "category": "wine_glass",
    "situationEs": "Copa de vino a 1/4, botella visible en la mesa, la pareja sigue conversando animadamente.",
    "situationEn": "Wine glass at 1/4, bottle visible on the table, couple still deep in conversation.",
    "options": [
      {
        "textEs": "¿Todo bien con el vino?",
        "textEn": "Is the wine okay?",
        "correct": false,
        "whyEs": "Pregunta cerrada, no invita a acción ni muestra que notaste el nivel de la copa.",
        "whyEn": "Closed question — doesn't show you noticed the glass level or invite a real decision."
      },
      {
        "textEs": "¿Le sirvo un poco más, o prefieren que les traiga la botella para que se sirvan con calma?",
        "textEn": "Shall I top that up, or would you like the bottle left so you can pour at your own pace?",
        "correct": true,
        "whyEs": "Reconoce el nivel de la copa, da dos opciones concretas y respeta que están conversando.",
        "whyEn": "Acknowledges the glass level, offers two concrete options, and respects that they're mid-conversation."
      },
      {
        "textEs": "¿Quieren otra botella?",
        "textEn": "Want another bottle?",
        "correct": false,
        "whyEs": "Salta directo a upsell sin leer si de verdad la necesitan todavía.",
        "whyEn": "Jumps straight to upsell without reading whether they actually need one yet."
      }
    ]
  },
  {
    "id": 2,
    "category": "wine_glass",
    "situationEs": "Copa completamente vacía, botella también vacía, el comensal está mirando la carta de vinos otra vez.",
    "situationEn": "Glass empty, bottle empty, guest is flipping back through the wine list.",
    "options": [
      {
        "textEs": "¿Le traigo algo más?",
        "textEn": "Can I get you anything else?",
        "correct": false,
        "whyEs": "Demasiado genérica para una señal tan clara.",
        "whyEn": "Too generic for such a clear signal."
      },
      {
        "textEs": "Veo que terminaron la botella — ¿seguimos con el mismo o le gustaría probar algo diferente para acompañar lo que sigue?",
        "textEn": "I see you've finished the bottle — shall we continue with the same, or would you like to try something different for what's next?",
        "correct": true,
        "whyEs": "Nombra lo que observaste, y conecta la sugerencia con el resto de la comida.",
        "whyEn": "Names what you observed and ties the suggestion to the rest of the meal."
      },
      {
        "textEs": "¿Otra copa?",
        "textEn": "Another glass?",
        "correct": false,
        "whyEs": "Funcional pero pierde la oportunidad de generar una venta más completa o mostrar atención.",
        "whyEn": "Functional but misses the chance for a fuller sale or to show real attentiveness."
      }
    ]
  },
  {
    "id": 3,
    "category": "wine_glass",
    "situationEs": "Copa a la mitad, el comensal la ha estado girando y oliendo varias veces sin tomar mucho.",
    "situationEn": "Glass half full, guest has been swirling and smelling it repeatedly without drinking much.",
    "options": [
      {
        "textEs": "¿Le gusta el vino?",
        "textEn": "Do you like the wine?",
        "correct": false,
        "whyEs": "Invita a un sí/no automático aunque el comportamiento sugiere curiosidad real.",
        "whyEn": "Invites an automatic yes/no even though the behavior suggests real curiosity."
      },
      {
        "textEs": "Veo que lo está explorando bien — ¿le platico un poco más sobre la variedad o el terruño? Es de nuestra parcela de altura.",
        "textEn": "I see you're really exploring it — want me to tell you a bit more about the varietal or the terroir? It's from our high-altitude block.",
        "correct": true,
        "whyEs": "Lee la curiosidad del gesto y ofrece contenido de valor en vez de solo preguntar si gusta.",
        "whyEn": "Reads the curiosity in the gesture and offers value-added content instead of just asking if they like it."
      },
      {
        "textEs": "¿Quiere que le traiga otro para comparar?",
        "textEn": "Want me to bring another to compare?",
        "correct": false,
        "whyEs": "Prematuro — mejor confirmar interés antes de sugerir una venta adicional.",
        "whyEn": "Premature — better to confirm interest before suggesting an additional sale."
      }
    ]
  },
  {
    "id": 4,
    "category": "wine_glass",
    "situationEs": "Mesa de cuatro, un comensal terminó su copa hace rato, los demás siguen a la mitad.",
    "situationEn": "Table of four, one guest finished their glass a while ago, the others are still halfway through.",
    "options": [
      {
        "textEs": "¿Alguien quiere más vino?",
        "textEn": "Does anyone want more wine?",
        "correct": false,
        "whyEs": "Pregunta general que no distingue quién realmente necesita atención.",
        "whyEn": "Generic question that doesn't distinguish who actually needs attention."
      },
      {
        "textEs": "[Al comensal con copa vacía] ¿Le sirvo un poco más del mismo?",
        "textEn": "[To the guest with the empty glass] Shall I top you up with the same?",
        "correct": true,
        "whyEs": "Dirige la atención a la persona específica en vez de generalizar a toda la mesa.",
        "whyEn": "Directs attention to the specific person instead of generalizing to the whole table."
      },
      {
        "textEs": "Voy a traer otra botella para la mesa.",
        "textEn": "I'll bring another bottle for the table.",
        "correct": false,
        "whyEs": "Asume necesidad grupal sin preguntar, puede sentirse invasivo o generar desperdicio.",
        "whyEn": "Assumes group need without asking — can feel pushy or lead to waste."
      }
    ]
  },
  {
    "id": 5,
    "category": "plate_progress",
    "situationEs": "Plato a la mitad, el comensal hizo una pausa larga con el tenedor abajo, mirando hacia otro lado.",
    "situationEn": "Plate half-eaten, guest paused for a while, fork down, looking away.",
    "options": [
      {
        "textEs": "¿Todo bien con la comida?",
        "textEn": "Is everything okay with the food?",
        "correct": false,
        "whyEs": "El clásico check-the-box que no da espacio a un comentario real.",
        "whyEn": "The classic box-checking line that leaves no room for a real comment."
      },
      {
        "textEs": "¿Cómo va el [nombre del platillo] — llegó como se lo imaginaba?",
        "textEn": "How's the [dish name] going — did it arrive the way you expected?",
        "correct": true,
        "whyEs": "Pregunta abierta y específica al platillo, invita a feedback real sin sonar a inspección.",
        "whyEn": "Open, dish-specific question that invites real feedback without sounding like an inspection."
      },
      {
        "textEs": "¿Le traigo algo más?",
        "textEn": "Can I bring you anything else?",
        "correct": false,
        "whyEs": "Ignora la pausa evidente y no aborda si hay un problema con el platillo.",
        "whyEn": "Ignores the obvious pause and doesn't address whether something's wrong with the dish."
      }
    ]
  },
  {
    "id": 6,
    "category": "plate_progress",
    "situationEs": "Plato prácticamente intacto, el comensal está enfocado en la conversación, no ha comido casi nada.",
    "situationEn": "Plate barely touched, guest is absorbed in conversation, has eaten almost nothing.",
    "options": [
      {
        "textEs": "¿No le gustó?",
        "textEn": "Didn't you like it?",
        "correct": false,
        "whyEs": "Suena acusatorio y asume un problema antes de dar espacio.",
        "whyEn": "Sounds accusatory and assumes a problem before giving space."
      },
      {
        "textEs": "Los dejo seguir platicando, solo quería avisarles que el plato sigue calientito por si gustan continuar.",
        "textEn": "I'll let you keep chatting — just wanted to mention the dish is still nice and warm whenever you're ready.",
        "correct": true,
        "whyEs": "Respeta el momento social, no interrumpe la conversación, pero deja una puerta abierta.",
        "whyEn": "Respects the social moment, doesn't interrupt the conversation, but leaves the door open."
      },
      {
        "textEs": "¿Se lo retiro?",
        "textEn": "Should I clear that?",
        "correct": false,
        "whyEs": "Prematuro, puede sentirse como que los está apurando.",
        "whyEn": "Premature — can feel like you're rushing them."
      }
    ]
  },
  {
    "id": 7,
    "category": "plate_progress",
    "situationEs": "Plato completamente vacío, limpio, comensal recostado en la silla.",
    "situationEn": "Plate completely empty and clean, guest leaning back in their chair.",
    "options": [
      {
        "textEs": "¿Todo bien?",
        "textEn": "Everything good?",
        "correct": false,
        "whyEs": "Desaprovecha una señal clarísima de satisfacción y cierre.",
        "whyEn": "Wastes a very clear signal of satisfaction and closure."
      },
      {
        "textEs": "Veo que le gustó — ¿le muestro la carta de postres o prefiere otra copa de vino antes?",
        "textEn": "Looks like that hit the spot — shall I bring the dessert menu, or would you like another glass of wine first?",
        "correct": true,
        "whyEs": "Reconoce la señal positiva y avanza la mesa hacia la siguiente decisión natural.",
        "whyEn": "Acknowledges the positive signal and moves the table toward the next natural decision."
      },
      {
        "textEs": "¿Le traigo la cuenta?",
        "textEn": "Shall I bring the check?",
        "correct": false,
        "whyEs": "Se salta pasos — deja de sugerir postre o más vino, perdiendo venta e ignorando el ritmo de la mesa.",
        "whyEn": "Skips steps — misses the dessert or wine upsell and ignores the table's pacing."
      }
    ]
  },
  {
    "id": 8,
    "category": "plate_progress",
    "situationEs": "Mesa compartiendo varios platillos para el centro, algunos ya casi vacíos, otros recién servidos.",
    "situationEn": "Table sharing several dishes family-style, some nearly empty, others just served.",
    "options": [
      {
        "textEs": "¿Cómo van con todo?",
        "textEn": "How's everything going?",
        "correct": false,
        "whyEs": "Muy vaga para una mesa con múltiples platillos en distintos momentos.",
        "whyEn": "Too vague for a table with multiple dishes at different stages."
      },
      {
        "textEs": "Veo que el [platillo] casi se termina — ¿les traigo otra ronda, o prefieren avanzar a lo que sigue?",
        "textEn": "Looks like the [dish] is nearly gone — should I bring another round, or move on to what's next?",
        "correct": true,
        "whyEs": "Identifica el platillo específico que necesita atención y da opciones claras.",
        "whyEn": "Identifies the specific dish that needs attention and gives clear options."
      },
      {
        "textEs": "¿Necesitan algo?",
        "textEn": "Need anything?",
        "correct": false,
        "whyEs": "No demuestra que estás leyendo la mesa, solo cumple el trámite de preguntar.",
        "whyEn": "Doesn't show you're reading the table — just goes through the motions of asking."
      }
    ]
  },
  {
    "id": 9,
    "category": "body_language",
    "situationEs": "Pareja inclinada hacia adelante, tomados de la mano, conversación íntima.",
    "situationEn": "Couple leaning in toward each other, holding hands, intimate conversation.",
    "options": [
      {
        "textEs": "Interrumpir y preguntar cómo va todo.",
        "textEn": "Interrupt and ask how everything's going.",
        "correct": false,
        "whyEs": "Rompe un momento claramente privado sin necesidad.",
        "whyEn": "Breaks a clearly private moment unnecessarily."
      },
      {
        "textEs": "Observar desde lejos, esperar una pausa natural o contacto visual antes de acercarse.",
        "textEn": "Observe from a distance, wait for a natural pause or eye contact before approaching.",
        "correct": true,
        "whyEs": "El mejor servicio a veces es saber no interrumpir; se lee el lenguaje corporal y se espera el momento.",
        "whyEn": "Sometimes the best service is knowing not to interrupt — read the body language and wait for the moment."
      },
      {
        "textEs": "Enviar a otro mesero a preguntar en su lugar.",
        "textEn": "Send another waiter to ask instead.",
        "correct": false,
        "whyEs": "No resuelve el problema de fondo, solo cambia quién interrumpe.",
        "whyEn": "Doesn't solve the underlying issue — just changes who does the interrupting."
      }
    ]
  },
  {
    "id": 10,
    "category": "body_language",
    "situationEs": "Comensal revisando el teléfono, mirando hacia la barra, postura relajada y recostada.",
    "situationEn": "Guest checking their phone, glancing toward the bar, relaxed and leaning back.",
    "options": [
      {
        "textEs": "Esperar a que ellos llamen al mesero.",
        "textEn": "Wait for them to flag down the waiter.",
        "correct": false,
        "whyEs": "Pierde la oportunidad — esta postura es una señal clara de disponibilidad para ser atendido.",
        "whyEn": "Misses the opportunity — this posture is a clear signal they're open to being approached."
      },
      {
        "textEs": "Acercarse con una pregunta específica basada en dónde va la mesa (vino, postre, cuenta).",
        "textEn": "Approach with a specific question based on where the table is in its progression (wine, dessert, check).",
        "correct": true,
        "whyEs": "La postura relajada es una invitación abierta; hay que aprovecharla con una pregunta útil, no una interrupción vacía.",
        "whyEn": "The relaxed posture is an open invitation — use it with a useful question, not an empty interruption."
      },
      {
        "textEs": "Preguntar si todo bien.",
        "textEn": "Ask if everything's good.",
        "correct": false,
        "whyEs": "Desperdicia una buena oportunidad de acercamiento con la pregunta más genérica posible.",
        "whyEn": "Wastes a good approach opportunity on the most generic possible question."
      }
    ]
  },
  {
    "id": 11,
    "category": "body_language",
    "situationEs": "Comensal buscando con la mirada por el restaurante, ligeramente incorporado en la silla.",
    "situationEn": "Guest scanning the room with their eyes, sitting slightly more upright.",
    "options": [
      {
        "textEs": "Ignorar hasta que levante la mano.",
        "textEn": "Ignore until they raise a hand.",
        "correct": false,
        "whyEs": "La señal ya está ahí — buscar con la mirada es una solicitud silenciosa de atención.",
        "whyEn": "The signal is already there — scanning the room is a silent request for attention."
      },
      {
        "textEs": "Acercarse de inmediato con: '¿En qué le puedo ayudar?'",
        "textEn": "Approach right away with: 'What can I help you with?'",
        "correct": true,
        "whyEs": "Responde a la señal corporal con prontitud, mostrando que el mesero está atento sin necesidad de que llamen.",
        "whyEn": "Responds promptly to the body-language cue, showing the waiter is attentive without needing to be flagged."
      },
      {
        "textEs": "Pasar cerca sin detenerse, para ver si lo llaman.",
        "textEn": "Walk by without stopping, to see if they call out.",
        "correct": false,
        "whyEs": "Genera fricción innecesaria; mejor detenerse directamente.",
        "whyEn": "Creates needless friction — better to stop directly."
      }
    ]
  },
  {
    "id": 12,
    "category": "body_language",
    "situationEs": "Comensal solo, con laptop abierta, tomando notas entre bocados.",
    "situationEn": "Solo diner with laptop open, taking notes between bites.",
    "options": [
      {
        "textEs": "Preguntar en qué trabaja para hacer conversación.",
        "textEn": "Ask what they're working on to make conversation.",
        "correct": false,
        "whyEs": "Puede sentirse invasivo; el comensal está en modo concentración, no socialización.",
        "whyEn": "Can feel intrusive — the guest is in focus mode, not socializing."
      },
      {
        "textEs": "Acercarse en silencio, servir o revisar rápido y discreto, sin exigir interacción larga.",
        "textEn": "Approach quietly, serve or check in briefly and discreetly, without demanding a long interaction.",
        "correct": true,
        "whyEs": "Lee que el comensal quiere eficiencia y espacio, no charla — el buen servicio se adapta al tipo de visita.",
        "whyEn": "Reads that the guest wants efficiency and space, not conversation — good service adapts to the type of visit."
      },
      {
        "textEs": "Evitar acercarse para no molestar.",
        "textEn": "Avoid approaching so as not to bother them.",
        "correct": false,
        "whyEs": "El extremo opuesto — puede terminar descuidando la mesa por completo.",
        "whyEn": "The opposite extreme — can end up neglecting the table entirely."
      }
    ]
  },
  {
    "id": 13,
    "category": "occasion",
    "situationEs": "Mesa con globos o un pastel pequeño en la mesa, ambiente de celebración evidente.",
    "situationEn": "Table with balloons or a small cake, clearly a celebration.",
    "options": [
      {
        "textEs": "¿Todo bien?",
        "textEn": "Everything good?",
        "correct": false,
        "whyEs": "Ignora por completo la ocasión especial frente a ti.",
        "whyEn": "Completely ignores the special occasion right in front of you."
      },
      {
        "textEs": "¡Qué bonito lo que están celebrando! ¿Les gustaría que les recomiende algo especial para brindar, o una copa de espumoso para el momento?",
        "textEn": "What a lovely occasion! Would you like a recommendation for a toast, or a glass of sparkling for the moment?",
        "correct": true,
        "whyEs": "Reconoce la ocasión y la conecta directamente con una sugerencia relevante de vino.",
        "whyEn": "Acknowledges the occasion and ties it directly to a relevant wine suggestion."
      },
      {
        "textEs": "Actuar como si no hubiera notado nada, por respeto a la privacidad.",
        "textEn": "Act as if you hadn't noticed, out of respect for privacy.",
        "correct": false,
        "whyEs": "En una celebración evidente, no reconocerla se siente frío, no respetuoso.",
        "whyEn": "In an obvious celebration, not acknowledging it feels cold, not respectful."
      }
    ]
  },
  {
    "id": 14,
    "category": "occasion",
    "situationEs": "Grupo de negocios, laptops y documentos sobre la mesa, tono formal.",
    "situationEn": "Business group, laptops and documents on the table, formal tone.",
    "options": [
      {
        "textEs": "¿Gustan que les recomiende algo del menú?",
        "textEn": "Would you like a menu recommendation?",
        "correct": false,
        "whyEs": "Genérica; no reconoce que el ritmo de esta mesa es distinto a uno social.",
        "whyEn": "Generic — doesn't recognize that this table's pace is different from a social one."
      },
      {
        "textEs": "Servicio discreto y eficiente, minimizando interrupciones, confirmando tiempos ('¿tienen algún horario límite que deba considerar para el servicio?').",
        "textEn": "Discreet, efficient service, minimizing interruptions, confirming timing ('is there a time limit I should keep in mind for pacing the service?').",
        "correct": true,
        "whyEs": "Lee el contexto formal y ajusta el ritmo de servicio a las necesidades del grupo de negocios.",
        "whyEn": "Reads the formal context and adjusts service pacing to the needs of the business group."
      },
      {
        "textEs": "Preguntar seguido si necesitan algo para mostrar atención.",
        "textEn": "Check in frequently to show attentiveness.",
        "correct": false,
        "whyEs": "En un contexto de negocios, demasiadas interrupciones se sienten intrusivas, no atentas.",
        "whyEn": "In a business context, too many check-ins feel intrusive rather than attentive."
      }
    ]
  },
  {
    "id": 15,
    "category": "occasion",
    "situationEs": "Familia con niños pequeños, uno de los niños inquieto en la silla.",
    "situationEn": "Family with young children, one child restless in their seat.",
    "options": [
      {
        "textEs": "¿Todo bien con la comida?",
        "textEn": "Is everything okay with the food?",
        "correct": false,
        "whyEs": "No responde a la dinámica real de la mesa — el reto ahí es el ritmo, no la comida.",
        "whyEn": "Doesn't respond to the table's real dynamic — the challenge here is pacing, not the food."
      },
      {
        "textEs": "¿Les parece si les traigo la siguiente ronda un poco más rápido para los pequeños?",
        "textEn": "Would it help if I brought the next round out a bit quicker for the little ones?",
        "correct": true,
        "whyEs": "Lee la inquietud del niño y ofrece una solución práctica de ritmo, mostrando atención real a la dinámica familiar.",
        "whyEn": "Reads the child's restlessness and offers a practical pacing solution, showing real attentiveness to the family dynamic."
      },
      {
        "textEs": "Ignorar y seguir el ritmo normal de servicio.",
        "textEn": "Ignore it and keep the normal service pace.",
        "correct": false,
        "whyEs": "Pierde la oportunidad de adaptar el servicio a una necesidad evidente.",
        "whyEn": "Misses the chance to adapt service to an obvious need."
      }
    ]
  },
  {
    "id": 16,
    "category": "occasion",
    "situationEs": "Comensal que ya visitó Dos Búhos antes, lo reconoces, pidió el mismo vino de su última visita.",
    "situationEn": "Guest who has visited Dos Búhos before, you recognize them, ordered the same wine as last time.",
    "options": [
      {
        "textEs": "¿Todo bien con el vino?",
        "textEn": "Is the wine okay?",
        "correct": false,
        "whyEs": "Trata a un cliente recurrente como si fuera la primera vez.",
        "whyEn": "Treats a returning guest as if it were their first time."
      },
      {
        "textEs": "Qué gusto tenerlos de vuelta — veo que volvieron por el [vino], ¿les gustaría que les cuente si hay algo nuevo de esa misma línea que puedan disfrutar?",
        "textEn": "So glad to have you back — I see you returned for the [wine], would you like to hear about anything new from that same line you might enjoy?",
        "correct": true,
        "whyEs": "Reconoce la relación existente y usa esa información para personalizar la sugerencia.",
        "whyEn": "Acknowledges the existing relationship and uses that history to personalize the suggestion."
      },
      {
        "textEs": "Tratar la mesa igual que cualquier otra sin mencionar que los recuerdas.",
        "textEn": "Treat the table just like any other without mentioning you remember them.",
        "correct": false,
        "whyEs": "Pierde la oportunidad de generar lealtad reconociendo al cliente recurrente.",
        "whyEn": "Misses the chance to build loyalty by acknowledging the returning guest."
      }
    ]
  },
  {
    "id": 17,
    "category": "wine_glass",
    "situationEs": "Comensal probó el vino recién servido, hizo una expresión de duda o cara extraña.",
    "situationEn": "Guest just tasted the newly poured wine and made a hesitant or odd facial expression.",
    "options": [
      {
        "textEs": "Seguir sirviendo a los demás sin decir nada.",
        "textEn": "Keep pouring for the others without saying anything.",
        "correct": false,
        "whyEs": "Ignora una señal directa de posible insatisfacción con el vino.",
        "whyEn": "Ignores a direct signal of possible dissatisfaction with the wine."
      },
      {
        "textEs": "¿Qué le parece? Si no es lo que esperaba, con gusto le muestro otra opción.",
        "textEn": "What do you think? If it's not quite what you expected, I'm happy to show you another option.",
        "correct": true,
        "whyEs": "Aborda la señal directamente, sin ser acusatorio, y ofrece una salida clara.",
        "whyEn": "Addresses the signal directly, without being accusatory, and offers a clear way out."
      },
      {
        "textEs": "¿No le gustó el vino?",
        "textEn": "You didn't like the wine?",
        "correct": false,
        "whyEs": "Suena a confrontación en vez de una oferta genuina de ayuda.",
        "whyEn": "Sounds confrontational rather than a genuine offer to help."
      }
    ]
  },
  {
    "id": 18,
    "category": "plate_progress",
    "situationEs": "Comensal pidió un platillo fuera de temporada o poco común en el menú, y a mitad de la comida hace una pausa larga mirando el plato.",
    "situationEn": "Guest ordered an unusual or off-menu-typical dish, and midway through pauses for a while staring at the plate.",
    "options": [
      {
        "textEs": "¿Todo bien?",
        "textEn": "Everything good?",
        "correct": false,
        "whyEs": "Genérica, especialmente inadecuada para un platillo que puede ser nuevo para el comensal.",
        "whyEn": "Generic — especially inadequate for a dish that may be new to the guest."
      },
      {
        "textEs": "¿Es su primera vez probando el [platillo]? Cuénteme qué le parece, con gusto le explico más si tiene curiosidad.",
        "textEn": "Is this your first time trying the [dish]? I'd love to hear what you think, and happy to explain more if you're curious.",
        "correct": true,
        "whyEs": "Reconoce que puede ser una experiencia nueva y abre espacio para curiosidad o duda genuina.",
        "whyEn": "Acknowledges it may be a new experience and opens space for genuine curiosity or hesitation."
      },
      {
        "textEs": "¿Le retiro el plato?",
        "textEn": "Should I clear the plate?",
        "correct": false,
        "whyEs": "Asume que la pausa significa que terminó, sin verificar si solo está procesando el sabor.",
        "whyEn": "Assumes the pause means they're done, without checking if they're just processing the flavor."
      }
    ]
  }
];
