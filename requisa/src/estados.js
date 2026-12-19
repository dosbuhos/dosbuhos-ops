// What a requisición can do next, from where it is now.
//
// pendiente ──aprueba──▶ aprobada ──(factura ligada)──▶ comprada ──recibe──▶ recibida ──cierra──▶ cerrada
//     │                      │
//     ├──rechaza──▶ rechazada └──cancela──▶ cancelada
//     └──cancela──▶ cancelada
//
// The money check behind the app is "nothing left before someone with authority said yes,
// and everything that left has a factura". A requisición received after being rejected,
// or cancelled after it was paid for, breaks that trail, so the server refuses any move
// this table does not list. "comprada" is reached only by linking a factura, never by hand.
export const TRANSICIONES = {
  aprueba: { desde: ['pendiente'], a: 'aprobada' },
  rechaza: { desde: ['pendiente'], a: 'rechazada' },
  recibe: { desde: ['comprada'], a: 'recibida' },
  cierra: { desde: ['recibida'], a: 'cerrada' },
  cancela: { desde: ['pendiente', 'aprobada'], a: 'cancelada' },
};

const PALABRA = { aprueba: 'aprobar', rechaza: 'rechazar', recibe: 'recibir', cierra: 'cerrar', cancela: 'cancelar' };

// null when the move is allowed, otherwise the reason in staff Spanish.
export function puedeMover(estado, accion) {
  const t = TRANSICIONES[accion];
  if (!t) return 'Esa acción no existe';
  if (t.desde.includes(estado)) return null;
  return `No se puede ${PALABRA[accion]} una requisición ${estado}`;
}
