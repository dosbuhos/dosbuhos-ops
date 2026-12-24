// The service order without amounts (24 dic 2026, Eric: Luis usually sends it to the team and has no reason to see the
// internal numbers). Same texts as the event page (public/orden.js), including what Eric or Melanie edited there.
import '../public/orden.js';
export function ordenSinMontos({ quote, evento, CFG, V }) {
  const C = quote.data && quote.data._calc, E = evento || {}; if (!C) return null;
  const P = V.pagos(C, CFG, { extras: E.extras || [], proveedor: (E.lino && E.lino.prov) || C.lino?.tier || 'premium', sinTransporte: (E.transporte && E.transporte.no) || [], comida: (E.comida && E.comida.modo) || 'auto' });
  return { kind: 'Orden de servicio', title: 'Orden de servicio', sub: [[C.cliente, C.evento].filter(Boolean).join(' · '), C.fecha, quote.estado === 'confirmada' ? '' : 'POR CONFIRMAR'].filter(Boolean).join(' · '),
    body: globalThis.ORDEN({ C, E, CFG, V, sinMontos: true }).cuerpo(P) };
}
