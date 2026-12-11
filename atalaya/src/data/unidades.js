// The four units Eric chose (Dec 2026): the ones with real money. Pulso's other areas (proveedor, prensa,
// operador, otro) are deliberately off the board. 'areas' are the values in Pulso's conversaciones.area;
// mayoreo rides with vino because it is wholesale wine. Plain data: edit this list, nothing else.
export const UNIDADES = [
  {
    "slug": "eventos",
    "codigo": "EV",
    "nombre": "Eventos y bodas",
    "color": "#8C4A2F",
    "areas": [
      "eventos"
    ],
    "ingreso": "cotizaciones",
    "liga": "/reservaciones/#mensajes"
  },
  {
    "slug": "enoturismo",
    "codigo": "EN",
    "nombre": "Enoturismo y visitas",
    "color": "#3A5A8C",
    "areas": [
      "enoturismo"
    ],
    "ingreso": "reservas",
    "liga": "/reservaciones/#mensajes"
  },
  {
    "slug": "restaurante",
    "codigo": "RS",
    "nombre": "Restaurante",
    "color": "#2F5D50",
    "areas": [
      "restaurante"
    ],
    "ingreso": "pos",
    "liga": "/reservaciones/#ventas"
  },
  {
    "slug": "vino",
    "codigo": "VM",
    "nombre": "Vino y mayoreo",
    "color": "#6B4E8C",
    "areas": [
      "vino",
      "mayoreo"
    ],
    "ingreso": "zoho",
    "liga": "/spark/"
  }
];
