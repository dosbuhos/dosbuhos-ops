// The layer that makes the ledger worth having: what the numbers say once a few thousand facturas are in.
// Every rule here produces a bandera — a question for a person — and never blocks or changes anything.
import { ivaEsperado } from './cfdi.js';

export const TIPOS = {
  iva_mal:        { sev: 'alta',  titulo: 'IVA que no cuadra con el producto' },
  ppd_sin_pago:   { sev: 'alta',  titulo: 'Factura a crédito sin complemento de pago' },
  sin_requisicion:{ sev: 'alta',  titulo: 'Compra sin requisición' },
  sin_cfdi:       { sev: 'media', titulo: 'Compra sin factura' },
  duplicado:      { sev: 'alta',  titulo: 'Posible compra duplicada' },
  precio_alza:    { sev: 'media', titulo: 'El precio subió' },
  cadencia:       { sev: 'media', titulo: 'Se está comprando más seguido' },
  fraccionamiento:{ sev: 'alta',  titulo: 'Compras partidas bajo el umbral' },
  proveedor_nuevo:{ sev: 'baja',  titulo: 'Proveedor nuevo' },
  cancelado:      { sev: 'alta',  titulo: 'Factura cancelada en el SAT' },
};

const money = (n) => `$${(Math.round(Number(n || 0) * 100) / 100).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`;
const pct = (n) => `${Math.round(Number(n || 0))}%`;
const dias = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

// --- per factura, at ingest time ----------------------------------------------------------------
// Cheap checks that need only the document in hand.
export function revisaCFDI(header, items) {
  const out = [];

  for (const it of items) {
    const esp = ivaEsperado(it.clave_prodserv);
    if (esp && it.iva_tasa !== null && it.iva_tasa !== undefined && Math.abs(it.iva_tasa - esp.tasa) > 0.001) {
      out.push({
        tipo: 'iva_mal', uuid: header.uuid, rfc: header.emisor_rfc, monto: it.importe,
        detalle: `"${it.descripcion}" (clave ${it.clave_prodserv}, ${esp.porque}) viene con IVA ${pct(it.iva_tasa * 100)} ` +
                 `y debería ser ${pct(esp.tasa * 100)}. Si está mal timbrada, el gasto puede no ser deducible: pedir refactura.`,
      });
      break; // one per factura is enough to make the point
    }
  }

  if (header.metodo_pago === 'PPD') {
    out.push({
      tipo: 'ppd_sin_pago', uuid: header.uuid, rfc: header.emisor_rfc, monto: header.total,
      detalle: `Timbrada como PPD (pago en parcialidades o diferido) con forma de pago ${header.forma_pago === '99' ? '"99 Por definir"' : header.forma_pago}. ` +
               `No comprueba el pago por sí sola: falta el complemento de pago del proveedor.`,
    });
  }

  return out;
}

// --- across the ledger ---------------------------------------------------------------------------
// `historial` is every past line for the same item, oldest first: { fecha, precio_base, importe, emisor_rfc }.
export function revisaPrecio(item, linea, historial, alzaPct = 8) {
  if (!historial.length || !linea.precio_base) return null;
  const previos = historial.filter((h) => h.precio_base > 0).slice(-6);
  if (previos.length < 2) return null;
  const media = previos.reduce((s, h) => s + h.precio_base, 0) / previos.length;
  if (media <= 0) return null;
  const subida = ((linea.precio_base - media) / media) * 100;
  if (subida < alzaPct) return null;
  const u = item.unidad_base || 'pza';
  return {
    tipo: 'precio_alza', item_id: item.id, rfc: linea.emisor_rfc, monto: linea.importe,
    detalle: `${item.nombre}: ${money(linea.precio_base)}/${u} contra un promedio de ${money(media)}/${u} ` +
             `en las últimas ${previos.length} compras. Subió ${pct(subida)}.`,
  };
}

// Is this being bought more often than it used to be? Compares the gap since the last purchase
// against the median gap, which survives one odd month better than an average.
export function revisaCadencia(item, fechas) {
  if (fechas.length < 4) return null;
  const gaps = [];
  for (let i = 1; i < fechas.length; i++) gaps.push(dias(fechas[i - 1], fechas[i]));
  const previos = gaps.slice(0, -1).sort((a, b) => a - b);
  const mediana = previos[Math.floor(previos.length / 2)];
  const ultimo = gaps[gaps.length - 1];
  if (!mediana || mediana < 2 || ultimo >= mediana * 0.6) return null;
  return {
    tipo: 'cadencia', item_id: item.id, monto: null,
    detalle: `${item.nombre} se compró a los ${ultimo} días de la compra anterior; lo normal han sido ${mediana} días. ` +
             `Puede ser consumo real, merma o una compra que ya estaba en almacén.`,
  };
}

// Several requisiciones from the same person, just under the threshold, inside a short window.
export function revisaFraccionamiento(reqs, umbral, ventanaDias) {
  const out = [];
  const porPersona = new Map();
  for (const r of reqs) {
    if (!porPersona.has(r.solicitante)) porPersona.set(r.solicitante, []);
    porPersona.get(r.solicitante).push(r);
  }
  for (const [quien, lista] of porPersona) {
    const cerca = lista.filter((r) => r.monto_estimado >= umbral * 0.8 && r.monto_estimado < umbral);
    if (cerca.length < 2) continue;
    for (let i = 1; i < cerca.length; i++) {
      if (dias(cerca[i - 1].creado_at, cerca[i].creado_at) <= ventanaDias) {
        out.push({
          tipo: 'fraccionamiento', requisicion_id: cerca[i].id, monto: cerca[i].monto_estimado + cerca[i - 1].monto_estimado,
          detalle: `${cerca[i].solicitante_nombre} levantó ${cerca.length} requisiciones de entre ${money(umbral * 0.8)} y ${money(umbral)} ` +
                   `en ${ventanaDias} días (${cerca.map((r) => r.folio).join(', ')}). Juntas pasan el umbral de ${money(umbral)}.`,
        });
        break;
      }
    }
  }
  return out;
}

// What a month cost, by category, with the share that had no requisición behind it.
export function resumenMes(lineas) {
  const porCat = new Map();
  let total = 0, sinReq = 0, sinCFDI = 0;
  for (const l of lineas) {
    total += l.importe;
    if (!l.requisicion_id) sinReq += l.importe;
    const k = l.categoria || 'sin clasificar';
    porCat.set(k, (porCat.get(k) || 0) + l.importe);
  }
  return {
    total,
    sin_requisicion: sinReq,
    sin_requisicion_pct: total ? (sinReq / total) * 100 : 0,
    sin_cfdi: sinCFDI,
    categorias: [...porCat.entries()].map(([nombre, monto]) => ({ nombre, monto, pct: total ? (monto / total) * 100 : 0 }))
      .sort((a, b) => b.monto - a.monto),
  };
}
