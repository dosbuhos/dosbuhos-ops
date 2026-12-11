// Pulso stores short handles in conversaciones.asignado (diana, luis, joseluis...); Zoho orders carry full
// names in orders.vendedor. This table is the only place the two are joined. Add a row when someone new
// starts appearing in either. 'unidades' decides whose numbers show under which unit in the KPI view.
export const PERSONAS = [
  {
    "clave": "eric",
    "nombre": "Eric Maycotte",
    "puesto": "Dirección",
    "zoho": "Eric Maycotte",
    "unidades": [
      "eventos",
      "vino"
    ]
  },
  {
    "clave": "diana",
    "nombre": "Diana González",
    "puesto": "Marketing y reservas",
    "zoho": "Diana Dos Buhos",
    "unidades": [
      "enoturismo",
      "restaurante"
    ]
  },
  {
    "clave": "luis",
    "nombre": "Luis Quezada",
    "puesto": "Embajador de Experiencias",
    "zoho": "",
    "unidades": [
      "eventos"
    ]
  },
  {
    "clave": "melanie",
    "nombre": "Melanie Harris",
    "puesto": "Eventos y comunidad",
    "zoho": "",
    "unidades": [
      "eventos"
    ]
  },
  {
    "clave": "michael",
    "nombre": "Michael Dunlop",
    "puesto": "Director de A y B",
    "zoho": "",
    "unidades": [
      "restaurante"
    ]
  },
  {
    "clave": "jess",
    "nombre": "Jess Chavarría",
    "puesto": "Servicio de piso",
    "zoho": "",
    "unidades": [
      "restaurante"
    ]
  },
  {
    "clave": "carlos",
    "nombre": "Carlos Tapia",
    "puesto": "Director Comercial",
    "zoho": "Carlos Tapia",
    "unidades": [
      "vino"
    ]
  },
  {
    "clave": "joseluis",
    "nombre": "José Luis Zamora",
    "puesto": "Ejecutivo de ventas",
    "zoho": "José Luis Zamora",
    "unidades": [
      "vino"
    ]
  },
  {
    "clave": "daniel",
    "nombre": "Daniel Domínguez",
    "puesto": "Embajador CDMX",
    "zoho": "Daniel Dominguez",
    "unidades": [
      "vino"
    ]
  },
  {
    "clave": "manuel",
    "nombre": "Manuel González",
    "puesto": "Ejecutivo de ventas",
    "zoho": "Manuel Gonzalez",
    "unidades": [
      "vino"
    ]
  },
  {
    "clave": "angeles",
    "nombre": "Ángeles Sánchez",
    "puesto": "Ventas (hasta feb 2025)",
    "zoho": "Ángeles Sánchez",
    "unidades": [
      "vino"
    ],
    "inactiva": true
  }
];
