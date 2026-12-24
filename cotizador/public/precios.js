// Velada · client prices (menus, bar, bites, spaces, charges). Used by the quoter (index.html) and by Ajustes, which compares
// them with the "Precios" tab of the accountants' sheet. A price change is made here, in code, once Eric approves it.
const P = {
  menus: {"342":"Menú Esencial","470":"Menú Selección","640":"Menú Reserva","412.29":"Parrillada de la huerta","637.18":"Parrillada fuego y bodega"},
  canapes: 205, botanera2h: 172.41, botanera5h: 202.4, copa: 120,
  bar:  [0,0,0,475,630,790,945,1100,1255],      // por persona, índice = horas (3..8)
  barGR:[0,0,0,675,890,1105,1320,1530,1745],
  barNA:[0,0,0,180,220,260,300,340,380],        // sin alcohol
  tourCopa: 150, botella: 499,
  servicio: 0.15, iva: 0.16,                    // servicio solo con factura completa; si no, propina del 15 % en efectivo, fuera del total
  // 21 dic 2026 (Eric): "Espacio incluido" (hotel style): with this switch on, no rent; the minimum is per guest for the first
  // 3 h by space and type of day (vd Fri–Sun, lj Mon–Thu), plus hx per guest for each hour after the third.
  incluido: { bodega: { vd: 1200, lj: 1100, hx: 125 }, garden: { vd: 1050, lj: 950, hx: 100 } },
  minimo: 32500, minimoPax: 900, minimoHoraExtra: 5000,   // 18 dic 2026: $900 por invitado, nunca menos de $32,500, hasta 3 h
          // consumo mínimo antes de IVA, hasta 3 h; +5,000 por hora adicional (sube de 30,000 el 13 dic 2026 para pagar el mínimo garantizado del equipo)
  cargoAdm: 0.04,                               // factura completa: cargo administrativo sobre el consumo (cubre la nómina del servicio)
  // Rents and whole-estate add-on from Melanie's event contract (Anexo A, 2026–2027, adopted 14 dic 2026).
  // Per-person-hour rates = whole-space price / (100 guests × included hours).
  // Extra hour prorated (17 dic 2026, replaces the contract's flat $15,000): whole-space price / included hours.
  espacios: { bodega:{lj:136,vd:179,clj:95000,cvd:125000,std:7,est:60000,xlj:13500,xvd:18000},
              garden:{lj:75, vd:124,clj:60000,cvd:99000, std:8,est:80000,xlj:7500, xvd:12400} },
  minPax: 30, minHrs: 3, cortesiaMax: 20,
};
if (typeof globalThis !== 'undefined') globalThis.VELADA_PRECIOS = P;   // src/worker.js reads the same list
