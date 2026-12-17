-- The three programs that were already running get who they are done with and how they get out (17 Dec 2026).
UPDATE programas SET aliados = 'Un sommelier invitado al mes, de un restaurante que ya sirve Dos Búhos: guía la comparación y la comparte con su gente. De vez en cuando, una bodega vecina de Guanajuato para comparar lado a lado.',
  difusion = 'Cada mes: el sommelier invitado y nosotros anunciamos los viernes del mes en una colaboración de Instagram.' || char(10) ||
    'Cada semana: la agenda de Atención San Miguel (Que Pasa) y los grupos de residentes.' || char(10) ||
    'Siempre: en la lista de experiencias de los conserjes de hotel, con prepago y la comisión de 10% de las agencias.' || char(10) ||
    'Socios del Círculo: lugar con prioridad por WhatsApp.'
  WHERE titulo = 'Catas Contrapunto' AND aliados IS NULL;
UPDATE programas SET aliados = 'Los chefs de Cocina invitada y los productores de la cocina en los eventos de socios; restaurantes aliados para cenas fuera de la finca.',
  difusion = 'Cada evento: los socios lo saben primero por WhatsApp, 48 horas antes que nadie, con un lugar para un invitado que no es socio.' || char(10) ||
    'Fotos del evento en Instagram, etiquetando al aliado de la fecha.' || char(10) ||
    'Quien vino como invitado recibe la invitación a unirse al Círculo.'
  WHERE titulo = 'Eventos del Círculo' AND aliados IS NULL;
UPDATE programas SET aliados = 'VIP San Miguel, la VIP Club Card: que sus socios sepan del 10% pagando en efectivo.',
  difusion = 'Pedir a VIP San Miguel que lo comunique a sus socios por los medios que tenga, con la condición clara: 10% solo pagando en efectivo.' || char(10) ||
    'En la casa: el mesero lo dice al ver la tarjeta, antes de cobrar.'
  WHERE titulo = 'Tarjeta VIP San Miguel' AND aliados IS NULL;
